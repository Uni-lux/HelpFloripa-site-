// =====================================================
// Salão (Social, 16/11/2026): a galeria da vida da pessoa.
// Momentos com foto, lembranças (linha da vida) e os destaques do Flash. Cada momento tem "quem vê"
// (todos, seguidores, amigos = os dois se seguem, ou só eu), conferido nas regras (match /momentos).
// Sem dependências: usado pelo social.html (o Salão inteiro) e pelo perfil (cartão com a prévia).
// =====================================================
export const CATEGORIAS = {
  conquista: ["Conquista", "trofeu", "#f5b301"], viagem: ["Viagem", "aviao", "#00adee"], familia: ["Família", "casa", "#f59e0b"],
  amor: ["Amor", "coracao", "#ff4d6d"], amizade: ["Amizade", "pessoas", "#2fbf71"], trabalho: ["Trabalho", "maleta", "#94a3b8"],
  estudo: ["Estudo", "livro", "#b066ff"], pet: ["Pet", "pata", "#c98a4b"], festa: ["Festa", "festa", "#ff7aa8"],
  fe: ["Fé", "vela", "#facc15"], esporte: ["Esporte", "bola", "#22c55e"], outro: ["Outro", "estrela", "#38bdf8"]
};
export const catDe = (k) => CATEGORIAS[k] || CATEGORIAS.outro;
export const VER_MOMENTO = {
  todos: ["Todos", "Qualquer pessoa com conta"],
  seguidores: ["Seguidores", "Só quem segue você"],
  amigos: ["Amigos", "Quem você segue e segue você"],
  eu: ["Só eu", "Guardado só para você"]
};
export const MAX_MOMENTOS = 80;
// Limites do salão (16/11/2026, pedido dele): uma galeria escolhida a dedo, não um álbum sem fim.
// Conferidos no aparelho (as regras não contam documentos). Lembrança com foto conta como foto.
export const LIMITES_SALAO = { fotos: 24, lembrancas: 20, exposicao: 8 };
export const contarSalao = (lista) => ({
  fotos: lista.filter((m) => fotoOk(m.foto)).length,
  lembrancas: lista.filter((m) => m.tipo === "lembranca" && !fotoOk(m.foto)).length,
  exposicao: lista.filter((m) => m.fixado && fotoOk(m.foto)).length
});
// Modelos da galeria (16/11/2026): o dono escolhe e quem visita vê igual (pref_publicas.salaoModelo; conta guarda também).
export const MODELOS_GALERIA = {
  mosaico: { nome: "Mosaico", texto: "Uma foto grande e as outras em volta." },
  grade: { nome: "Grade", texto: "Todas do mesmo tamanho, em quadrados." },
  revista: { nome: "Revista", texto: "Uma larga, duas lado a lado, como num editorial." },
  polaroid: { nome: "Polaroid", texto: "Fotos reveladas, com moldura e legenda." },
  filme: { nome: "Filme", texto: "Uma faixa de cinema que desliza para o lado." }
};
export const modeloGaleria = (v) => (MODELOS_GALERIA[v] ? v : "mosaico");
// Desenho pequeno de cada modelo (para os botões de escolher).
export const DESENHO_MODELO = {
  mosaico: '<rect x="1" y="1" width="27" height="21" rx="2.5"/><rect x="30" y="1" width="15" height="10" rx="2"/><rect x="30" y="12" width="15" height="10" rx="2"/><rect x="1" y="24" width="14" height="9" rx="2"/><rect x="17" y="24" width="28" height="9" rx="2"/>',
  grade: '<rect x="1" y="1" width="14" height="10" rx="1.5"/><rect x="16" y="1" width="14" height="10" rx="1.5"/><rect x="31" y="1" width="14" height="10" rx="1.5"/><rect x="1" y="12" width="14" height="10" rx="1.5"/><rect x="16" y="12" width="14" height="10" rx="1.5"/><rect x="31" y="12" width="14" height="10" rx="1.5"/><rect x="1" y="23" width="14" height="10" rx="1.5"/><rect x="16" y="23" width="14" height="10" rx="1.5"/><rect x="31" y="23" width="14" height="10" rx="1.5"/>',
  revista: '<rect x="1" y="1" width="44" height="15" rx="2.5"/><rect x="1" y="18" width="21" height="15" rx="2"/><rect x="24" y="18" width="21" height="15" rx="2"/>',
  polaroid: '<g transform="rotate(-6 12 16)"><rect x="3" y="3" width="18" height="24" rx="1.5"/><rect x="5.5" y="5.5" width="13" height="13" rx=".8"/></g><g transform="rotate(5 34 16)"><rect x="25" y="4" width="18" height="24" rx="1.5"/><rect x="27.5" y="6.5" width="13" height="13" rx=".8"/></g>',
  filme: '<rect x="0" y="3" width="46" height="2.5"/><rect x="0" y="28.5" width="46" height="2.5"/><rect x="2" y="8" width="12" height="18" rx="1.5"/><rect x="17" y="8" width="12" height="18" rx="1.5"/><rect x="32" y="8" width="12" height="18" rx="1.5"/>'
};
export const LIMITE_FOTO = 170000; // letras do JPEG em data: (a regra aceita até 240 mil)

const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
export const deISO = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || "") ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : null);
// Quando o momento aconteceu (a data escolhida ou, sem ela, quando foi posto no salão).
export const quando = (m) => deISO(m.data)?.getTime() ?? ms(m.criadoEm);
export const ordenar = (lista) => [...lista].sort((a, b) => Number(!!b.fixado) - Number(!!a.fixado) || quando(b) - quando(a));

// Você segue a pessoa? Ela segue você? (relacoes/{seguidor}_{alvo})
export async function relacaoCom(fb, eu, uid) {
  if (eu === uid) return { euSigo: true, meSegue: true };
  const tem = (id) => fb.getDoc(fb.doc(fb.db, "relacoes", id)).then((s) => s.exists()).catch(() => false);
  const [euSigo, meSegue] = await Promise.all([tem(`${eu}_${uid}`), tem(`${uid}_${eu}`)]);
  return { euSigo, meSegue };
}
// As consultas que a pessoa pode fazer (uma por "quem vê": a regra confere cada uma).
function niveis(eu, uid, rel) {
  if (eu === uid) return [null];
  const l = ["todos"];
  if (rel.euSigo) l.push("seguidores");
  if (rel.euSigo && rel.meSegue) l.push("amigos");
  return l;
}
export async function lerMomentos(fb, eu, uid, rel, { limite = 60 } = {}) {
  const col = fb.collection(fb.db, "momentos");
  const res = await Promise.all(niveis(eu, uid, rel).map((v) => fb.getDocs(fb.query(col, fb.where("uid", "==", uid), ...(v ? [fb.where("ver", "==", v)] : []), fb.limit(limite)))
    .then((s) => s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))).catch(() => [])));
  const mapa = new Map(res.flat().map((m) => [m.id, m]));
  return ordenar([...mapa.values()]);
}
export async function contarMomentos(fb, eu, uid, rel) {
  const col = fb.collection(fb.db, "momentos");
  const ns = await Promise.all(niveis(eu, uid, rel).map((v) => fb.getCountFromServer(fb.query(col, fb.where("uid", "==", uid), ...(v ? [fb.where("ver", "==", v)] : []))).then((r) => r.data().count).catch(() => 0)));
  return ns.reduce((a, b) => a + b, 0);
}
export function lerDestaquesFlash(fb, uid) {
  return fb.getDocs(fb.query(fb.collection(fb.db, "destaques"), fb.where("uid", "==", uid), fb.limit(30)))
    .then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.atualizadoEm || b.criadoEm) - ms(a.atualizadoEm || a.criadoEm)))
    .catch(() => []);
}
export const fotoOk = (u) => typeof u === "string" && /^(data:image\/jpeg;base64,|https:\/\/firebasestorage\.googleapis\.com\/)/.test(u) ? u : "";

// Foto reduzida para o salão (JPEG, até LIMITE_FOTO letras).
export function reduzirFotoSalao(arquivo, limite = LIMITE_FOTO) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let lado = 1280, q = 0.82, saida = "";
      for (let i = 0; i < 10; i++) {
        const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        saida = c.toDataURL("image/jpeg", q);
        if (saida.length <= limite) break;
        if (q > 0.62) q -= 0.08; else lado = Math.round(lado * 0.8);
      }
      saida.length <= limite ? ok(saida) : erro(new Error("grande"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error("imagem")); };
    img.src = url;
  });
}

// ---------- botão do Meu diário no perfil (25/12/2026, pedido do dono: "compactado, apenas um ícone") ----------
// Um ícone na fileira de botões, igual ao ⋯ (antes era um cartão com fotos, que ocupava meia tela e lia as fotos dos momentos).
const ICONE_DIARIO = '<path d="M12 6.6C10 5.1 7 4.5 3.5 4.8v13.3C7 17.8 10 18.4 12 19.9c2-1.5 5-2.1 8.5-1.8V4.8C17 4.5 14 5.1 12 6.6z"/><path d="M12 6.6v13.3"/>';

/** Põe (ou atualiza) o botão dentro do .pf-corpo. "nome" = primeiro nome de quem é o perfil. No perfil dos outros só aparece se há algo para ver. */
export async function salaoNoPerfil(fb, corpo, eu, uid, nome) {
  const acoes = corpo?.querySelector(".pf-acoes"); if (!acoes || !uid || !fb) return;
  const meu = eu === uid; let ha = meu;
  if (!meu) {
    const rel = await relacaoCom(fb, eu, uid);
    const [total, dqs] = await Promise.all([contarMomentos(fb, eu, uid, rel), lerDestaquesFlash(fb, uid)]);
    ha = total > 0 || dqs.length > 0;
  }
  if (!acoes.isConnected) return;
  let a = acoes.querySelector(".pf-salao");
  if (!ha) { a?.remove(); return; }
  if (!a) {
    a = document.createElement("a"); a.className = "btn sec icone pf-salao"; a.innerHTML = `<svg class="i s" viewBox="0 0 24 24" aria-hidden="true">${ICONE_DIARIO}</svg>`;
    acoes.insertBefore(a, acoes.lastElementChild); // antes do ⋯
  }
  a.href = meu ? "social.html" : `social.html?uid=${encodeURIComponent(uid)}`;
  a.title = meu ? "Meu diário" : `Diário de ${nome || "Usuário"}`; a.setAttribute("aria-label", a.title);
}
