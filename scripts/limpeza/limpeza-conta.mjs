// =====================================================
// Apagar UMA conta e tudo dela (o mesmo caminho para a limpeza automática de 30 dias, limpar-contas.mjs, e para o
// "Apagar conta" do painel dos donos, Cloud Function apagarConta). Admin SDK (ignora as regras).
// criarLimpeza({ db, auth, FieldValue, pegarBucket, simular }) → { limpar(uid) }
//   pegarBucket: async () => bucket do Storage ou null (sem Storage, os arquivos ficam como estão).
// Na hora de publicar as Functions, este arquivo é copiado para functions/ (predeploy do firebase.json).
// =====================================================
export function criarLimpeza({ db, auth, FieldValue, pegarBucket = async () => null, simular = false }) {
  async function apagarConsulta(q) {
    let n = 0;
    for (;;) {
      const s = await q.limit(400).get();
      if (s.empty) return n;
      const lote = db.batch();
      s.docs.forEach((d) => lote.delete(d.ref));
      if (!simular) await lote.commit();
      n += s.size;
      if (simular || s.size < 400) return n;
    }
  }

  // Pastas do Storage com arquivos da pessoa (as mesmas do storage.rules). Sem Storage ativo, não faz nada.
  async function apagarArquivos(uid, conversas) {
    let bucket;
    try { bucket = await pegarBucket(); if (!bucket || !(await bucket.exists())[0]) return 0; }
    catch (e) { console.warn("Storage indisponível:", e.message); return 0; }
    const prefixos = [`fotosPerfil/${uid}`, `fotosCapa/${uid}`, `negocios/${uid}_`, `anuncios/${uid}_`, `diario/${uid}/`, `stories/${uid}/`,
      `comunidade/${uid}/`, `suporte/${uid}/`, `negociacoes/${uid}/`, `documentos/${uid}/`, ...conversas.map((c) => `mensagens/${c}/${uid}/`)];
    let n = 0;
    for (const prefix of prefixos) {
      const [arquivos] = await bucket.getFiles({ prefix }).catch(() => [[]]);
      // "fotosPerfil/UID" também pegaria "fotosPerfil/UIDxyz...": fica só o próprio uid seguido de "." ou "_".
      const meus = arquivos.filter((f) => prefix.endsWith("/") || prefix.endsWith("_") || /^[._]/.test(f.name.slice(prefix.length)));
      n += meus.length;
      if (!simular) await Promise.all(meus.map((f) => f.delete().catch(() => {})));
    }
    return n;
  }

  async function limpar(uid) {
    const r = {};
    const col = (n) => db.collection(n);
    const apagar = async (nome, q) => { r[nome] = (r[nome] || 0) + await apagarConsulta(q); };
    // publicações e o que pendura nelas
    const posts = await col("diario").where("autorId", "==", uid).get();
    for (const p of posts.docs) {
      await apagar("comentarios", col("comentarios").where("postId", "==", p.id));
      await apagar("republicacoes", col("republicacoes").where("postId", "==", p.id));
      // A publicação sai antes das notas: assim o servidor (contadores.js) não recria o resumo ao apagar cada nota.
      if (!simular) await p.ref.delete();
      await apagar("curtidas", col("curtidas").where("postId", "==", p.id));
      if (!simular) await col("diario_notas").doc(p.id).delete();
    }
    await apagar("diario", col("diario").where("autorId", "==", uid));
    await apagar("comentarios", col("comentarios").where("autorId", "==", uid));
    await apagar("comentarios_ocultos", col("comentarios_ocultos").where("autorId", "==", uid));
    await apagar("comentarios_ocultos", col("comentarios_ocultos").where("postAutorId", "==", uid));
    // Estrelas que a pessoa deu em publicações de outros: tira do resumo da publicação (diario_notas) também.
    // As com srv: true o servidor desconta sozinho ao apagar (functions/contadores.js); as de antes, aqui.
    const dadas = await col("curtidas").where("uid", "==", uid).get();
    for (const c of dadas.docs) {
      const { postId, nota, srv } = c.data(); const n = Number(nota) || 0;
      if (!postId || n < 1 || n > 5 || simular || srv === true) continue;
      const resumo = col("diario_notas").doc(postId);
      if ((await resumo.get()).exists) await resumo.update({ total: FieldValue.increment(-1), soma: FieldValue.increment(-n), ["n" + n]: FieldValue.increment(-1) });
    }
    await apagar("curtidas", col("curtidas").where("uid", "==", uid));
    await apagar("curtidas_comentarios", col("curtidas_comentarios").where("uid", "==", uid));
    await apagar("comentario_votos", col("comentario_votos").where("uid", "==", uid));
    await apagar("republicacoes", col("republicacoes").where("uid", "==", uid));
    // Flashes (no ar e do arquivo), com quem viu e as reações, e os destaques do perfil.
    const flashes = await col("stories").where("autorId", "==", uid).get();
    for (const f of flashes.docs) { await apagar("stories_vistos", f.ref.collection("vistos")); await apagar("stories_reacoes", f.ref.collection("reacoes")); }
    await apagar("stories", col("stories").where("autorId", "==", uid));
    await apagar("stories_restritos", col("stories_restritos").where("autorId", "==", uid));
    await apagar("destaques", col("destaques").where("uid", "==", uid));
    // Links do perfil (todas as redes).
    await apagar("contatos_perfil", col("contatos_perfil").where("uid", "==", uid));
    // Notas pessoais (notas.html) e rascunhos do Diário.
    await apagar("notas", db.collection(`notas/${uid}/itens`));
    await apagar("rascunhos", db.collection(`rascunhos/${uid}/itens`));
    // Publicações agendadas (ainda não publicadas) e o conteúdo escondido guardado (guardados/).
    await apagar("agendadas", col("agendadas").where("autorId", "==", uid));
    await apagar("guardados", col("guardados").where("dono", "==", uid));
    // Pedidos do chat montados pelo servidor (os que a pessoa fez e os que o negócio dela recebeu).
    await apagar("pedidos_chat", col("pedidos_chat").where("clienteId", "==", uid));
    await apagar("pedidos_chat", col("pedidos_chat").where("donoId", "==", uid));
    // Lembretes de contagem regressiva (os que a pessoa pediu e os pedidos nos flashes dela).
    await apagar("contagem_lembretes", col("contagem_lembretes").where("uid", "==", uid));
    await apagar("contagem_lembretes", col("contagem_lembretes").where("autorId", "==", uid));
    // Votos das enquetes (públicos e anônimos): tira da contagem (o pedaço enquete_contas/{alvo}_{fatia} do voto;
    // votos antigos sem fatia: enquete_contas/{alvo}) e apaga o voto.
    for (const nomeCol of ["enquete_votos", "enquete_anon"]) {
      const votos = await col(nomeCol).where("uid", "==", uid).get();
      for (const v of votos.docs) {
        const { alvo, opcao, fatia, srv } = v.data();
        // Voto com srv: true: o servidor desconta sozinho ao apagar (functions/contadores.js).
        if (simular || srv === true || !alvo || !Number.isInteger(opcao)) continue;
        const c = col("enquete_contas").doc(Number.isInteger(fatia) ? `${alvo}_${fatia}` : alvo);
        if ((await c.get()).exists) await c.update({ ["n" + opcao]: FieldValue.increment(-1) });
      }
      await apagar(nomeCol, col(nomeCol).where("uid", "==", uid));
    }
    // Caixa de perguntas: respostas que a pessoa deu (com nome e anônimas) e as que recebeu.
    await apagar("caixa_respostas", col("caixa_respostas").where("uid", "==", uid));
    await apagar("caixa_respostas", col("caixa_respostas").where("autorId", "==", uid));
    const autorias = await col("caixa_autoria").where("uid", "==", uid).get();
    for (const a of autorias.docs) { if (!simular) { await col("caixa_respostas").doc(a.id).delete(); await a.ref.delete(); } }
    r.caixa_autoria = autorias.size;
    // Estatísticas dos negócios: as visitas que a pessoa fez e os números dos negócios dela.
    await apagar("neg_visitas", col("neg_visitas").where("uid", "==", uid));
    await apagar("neg_stats", col("neg_stats").where("donoId", "==", uid));
    await apagar("relacoes", col("relacoes").where("seguidorId", "==", uid));
    await apagar("relacoes", col("relacoes").where("alvoId", "==", uid));
    await apagar("bloqueios", col("bloqueios").where("bloqueadorId", "==", uid));
    await apagar("bloqueios", col("bloqueios").where("bloqueadoId", "==", uid));
    // Retrato dos dois no Social (vinculos_retrato tem o mesmo id do vínculo).
    const vins = await col("vinculos").where("participantes", "array-contains", uid).get();
    for (const v of vins.docs) if (!simular) await col("vinculos_retrato").doc(v.id).delete().catch(() => {});
    await apagar("vinculos", col("vinculos").where("participantes", "array-contains", uid));
    await apagar("momentos", col("momentos").where("uid", "==", uid)); // Salão (momentos e lembranças)
    for (const c of ["uid", "autorId"]) await apagar("momentos_curtidas", col("momentos_curtidas").where(c, "==", uid)); // curtidas dadas e recebidas
    await apagar("veiculos", col("veiculos").where("donoId", "==", uid)); // veículos (placa) e o índice dos à venda
    await apagar("veiculos_venda", col("veiculos_venda").where("donoId", "==", uid));
    if (!simular) await col("servidor_ligacoes").doc(uid).delete().catch(() => {}); // limite de ligações sem resposta
    if (!simular) await col("servidor_limites").doc(uid).delete().catch(() => {}); // contadores do dia (função "roubos")
    if (!simular) for (const c of ["ritmo", "ritmo_rede"]) await col(c).doc(uid).delete().catch(() => {}); // limites do dia (ritmo.js)
    if (!simular) await col("servidor_arquivos").doc(uid).delete().catch(() => {}); // envios de arquivos do dia (conferir-arquivo.js)
    await apagar("documentos", col("documentos").where("uid", "==", uid)); // arquivos das conversas e das Notas (functions/arquivos.js)
    if (!simular) await col("documentos_uso").doc(uid).delete().catch(() => {});
    await apagar("desaparecidos", col("desaparecidos").where("autorId", "==", uid)); // avisos de desaparecimento (com as pistas)
    await apagar("negocios", col("negocios").where("donoId", "==", uid));
    await apagar("anuncios", col("anuncios").where("donoId", "==", uid));
    await apagar("comunidade", col("comunidade").where("donoId", "==", uid));
    // mensagens que a pessoa enviou (a conversa continua para a outra pessoa)
    const convs = await col("conversas").where("participantes", "array-contains", uid).get();
    for (const c of convs.docs) await apagar("mensagens", c.ref.collection("mensagens").where("remetenteId", "==", uid));
    // Arquivos no Firebase Storage (quando ligado): fotos, vídeos, áudios e anexos da pessoa.
    r.arquivos = await apagarArquivos(uid, convs.docs.map((c) => c.id));
    // avaliações e reclamações ficam, sem nome e foto
    const anon = [];
    for (const [nome, campo] of [["avaliacoes", "autorId"], ["queixas", "autorId"]]) {
      const s = await col(nome).where(campo, "==", uid).get();
      s.docs.forEach((d) => anon.push(d.ref.update(nome === "avaliacoes" ? { autorNome: "Ex-usuário", autorFoto: "" } : { autorNome: "Ex-usuário" })));
      r["anonimizadas_" + nome] = s.size;
    }
    if (!simular) await Promise.all(anon);
    // O nome sai também da busca das reclamações (fila do reclamacoes-indice.js, refeita em até 5 min).
    if (!simular && (await col("notas").doc("rec_" + uid).get()).exists) await col("notas").doc("rec_estado").set({ fila: FieldValue.arrayUnion("p:" + uid) }, { merge: true });
    // perfil, @usuário, dados da conta
    // Todos os @ que apontam para esta conta. NÃO procurar pelo usuarios/{uid}: ele pode já ter sido apagado direto no
    // banco, e o @ ficava ocupado para sempre.
    await apagar("nicknames", col("nicknames").where("uid", "==", uid));
    // Animais (aparecem nas buscas) e o pedido de verificação (tem a foto do documento).
    await apagar("pets", col("pets").where("donoId", "==", uid));
    await apagar("pets_achados", col("pets_achados").where("autorId", "==", uid));
    if (!simular) {
      await col("verificacoes").doc(uid).delete();
      await col("pref_publicas").doc(uid).delete();
      await col("perfis_publicos").doc(uid).delete();
      await col("usuarios").doc(uid).delete();
      await col("cotas").doc(uid).delete();
      await col("suporte_abertos").doc(uid).delete();
      try { await auth.deleteUser(uid); r.login = "apagado"; }
      catch (e) { r.login = e.code === "auth/user-not-found" ? "já não existia" : "erro: " + e.code; if (r.login.startsWith("erro")) throw e; }
      await col("exclusoes").doc(uid).delete();
    }
    return r;
  }
  return { limpar };
}
