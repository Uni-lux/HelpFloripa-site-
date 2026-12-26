// =====================================================
// Editar perfil: foto, capa, nome, @, bio, cidade, telefone e redes. Um formulário só, aberto no Perfil, nas Configurações
// gerais e nas do Mensagens (23/12/2026, pedido do dono: editar ali mesmo, sem ir para a página do perfil).
// ligarEditarPerfil({ aoSalvar({campo}|{tudo}), publicacoesAtualizadas(), prefMudou(), cabecalho() }): o que cada página redesenha.
// =====================================================
import {
  $, urlSegura, pintarAvatar, nomeCidade, toast, erroAmigavel, abrirFolha, fecharFolha, ligarFolha, abrirOpcoes, confirmarHF,
  fb, authFns, eu, refUsuario, dados, perfis, salvarImagem, editarImagem, atualizarMinhasPublicacoes, pintarCapa, ligarStorage
} from "./rede.js?v=263";
import { montarCapa, capaComVideo } from "./capa-perfil.js?v=1";
import { camposEndereco } from "./endereco.js?v=1";
import { salvarPerfil } from "./funcoes.js?v=9";
import { lerLinks, gravarLinks, montarEditorLinks, TIPOS_LINK } from "./links-perfil.js?v=4";

const HTML = `
  <div class="folha cheia" id="folhaEditar" role="dialog" aria-modal="true" aria-labelledby="tEditar">
    <div class="folha-caixa">
      <div class="folha-topo"><h2 id="tEditar">Editar perfil</h2><button type="button" class="icone-btn" data-fechar aria-label="Fechar"><svg class="i"><use href="#i-fechar"/></svg></button></div>
      <div class="folha-corpo pad">
        <div class="ed-capa" id="edCapa">
          <button type="button" class="pf-editar-capa" id="edTrocarCapa"><svg class="i xs"><use href="#i-camera"/></svg>Alterar capa</button>
        </div>
        <div class="ed-foto">
          <div class="avatar" id="edAvatar"></div>
          <div class="acoes">
            <button type="button" class="btn sec mini" id="edTrocarFoto"><svg class="i xs"><use href="#i-camera"/></svg>Alterar foto</button>
            <button type="button" class="btn sec mini" id="edRemoverFoto">Remover</button>
          </div>
        </div>
        <input type="file" id="edArquivoFoto" accept="image/*" hidden />
        <input type="file" id="edCameraFoto" accept="image/*" capture="user" hidden />
        <input type="file" id="edArquivoCapa" accept="image/*" hidden />
        <input type="file" id="edFotosCapa" accept="image/*" multiple data-max="4" hidden />
        <input type="file" id="edVideoCapa" accept="video/*" data-max-mb="60" hidden />

        <div class="campo"><label for="edNome">Nome completo</label><input id="edNome" maxlength="50" autocomplete="name" placeholder="Nome e sobrenome" /></div>
        <div class="campo">
          <label for="edUsuario">Nome de usuário</label>
          <div class="prefixo"><span>@</span><input id="edUsuario" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" /></div>
          <div class="ajuda"><span id="edUsuarioStatus">3 a 20 caracteres: letras minúsculas, números, ponto e _</span></div>
        </div>
        <div class="campo">
          <label for="edBio">Bio</label>
          <textarea id="edBio" maxlength="280" placeholder="Conte o que você faz, seus serviços e onde atende"></textarea>
          <div class="ajuda"><span>Aparece no seu perfil público</span><span id="edBioCont">0/280</span></div>
        </div>
        <div class="ed-dupla">
          <div class="campo">
            <label for="edPronomes">Pronomes <small>(opcional)</small></label>
            <select id="edPronomes">
              <option value="">Não mostrar</option><option>ele/dele</option><option>ela/dela</option><option>elu/delu</option><option>ele/ela</option><option value="outro">Outro…</option>
            </select>
            <input id="edPronomesOutro" maxlength="24" placeholder="Escreva os seus pronomes" hidden />
          </div>
          <div class="campo">
            <label for="edProfissao">Profissão ou ramo <small>(opcional)</small></label>
            <input id="edProfissao" maxlength="40" list="edProfissoes" autocomplete="off" placeholder="Ex.: Engenheiro, Artista, CEO" />
            <datalist id="edProfissoes"><option value="Artista"></option><option value="Advogado(a)"></option><option value="Arquiteto(a)"></option><option value="Atleta"></option><option value="Autônomo(a)"></option><option value="CEO"></option><option value="Criador(a) de conteúdo"></option><option value="Designer"></option><option value="Desenvolvedor(a)"></option><option value="Empreendedor(a)"></option><option value="Engenheiro(a)"></option><option value="Estudante"></option><option value="Fotógrafo(a)"></option><option value="Influenciador(a) digital"></option><option value="Médico(a)"></option><option value="Músico(a)"></option><option value="Professor(a)"></option><option value="Vendedor(a)"></option></datalist>
          </div>
        </div>
        <div class="campo ed-campo-in">
          <span class="ed-rot">LinkedIn <small>(opcional)</small></span>
          <div id="edLinkedin" class="ed-linkedin"></div>
          <div class="ajuda"><span>Aparece junto da profissão: tocar nela abre o seu perfil do LinkedIn</span></div>
        </div>
        <div id="edLocal"></div>
        <div class="campo">
          <label for="edTelefone">Telefone</label>
          <input id="edTelefone" type="tel" inputmode="tel" maxlength="15" autocomplete="tel" placeholder="(48) 99999-9999" />
          <div class="ajuda"><span>Privado: só você e a equipe do Help Floripa veem. Serve para a equipe falar com você sobre a sua conta (segurança e suporte) e ajuda a barrar contas falsas. Para mostrar no perfil, use o WhatsApp em “Redes e contatos”.</span></div>
        </div>
        <div class="campo"><label for="edEmail">E-mail</label><input id="edEmail" disabled /></div>
        <div class="ed-links" id="edLinks">
          <h3 class="ed-sec">Redes e contatos</h3>
          <p class="ed-sec-sub">Aparecem como ícones embaixo da bio. Em cada uma, escolha quem vê: Todos, Seguidores ou Amigos (vocês se seguem). Em branco, não aparece.</p>
          <div id="edLinksLista" class="ed-redes"></div>
        </div>
      </div>
      <div class="folha-rodape">
        <button type="button" class="btn sec" data-fechar>Cancelar</button>
        <button type="button" class="btn pri" id="edSalvar">Salvar alterações</button>
      </div>
    </div>
  </div>
`;
document.body.insertAdjacentHTML("beforeend", HTML);
ligarFolha(document.getElementById("folhaEditar"));

let g = {};
export function ligarEditarPerfil(ganchos) { g = ganchos || {}; }

// Telefone no padrão do site: (48) 99999-9999 (tira o +55 do cadastro antigo).
export function formatarTel(v) {
  const d = String(v || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (!d) return "";
  return d.length <= 2 ? `(${d}` : d.length <= 6 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// ======================================================
// Foto de perfil e capa (com editor de moldura)
// ======================================================
const OPCOES_IMAGEM = {
  foto: { titulo: "Foto de perfil", dica: "O círculo mostra exatamente como sua foto aparece. Deixe o rosto dentro da linha tracejada.", proporcao: 1, circulo: true, larguraSaida: 480, qualidade: 0.86, limiteBytes: 250000 },
  capa: { titulo: "Foto de capa", dica: "A moldura mostra a capa inteira. O círculo tracejado marca onde sua foto de perfil fica por cima.", proporcao: 3, extra: "avatar-capa", larguraSaida: 1500, qualidade: 0.8, limiteBytes: 500000 }
};
// Capa: a moldura tem o formato da capa NESTA tela, com a foto de perfil e o nome no lugar onde ficam.
function opcoesCapa() {
  const base = { ...OPCOES_IMAGEM.capa };
  const raiz = g.cabecalho?.() || document.querySelector(".pf2");
  const capa = raiz?.querySelector(".pf-capa");
  const r = capa?.getBoundingClientRect();
  if (!r || r.width < 50 || r.height < 50) return base;
  const fr = (el) => { const b = el?.getBoundingClientRect(); return b && b.width ? { x: (b.left - r.left) / r.width, y: (b.top - r.top) / r.height, w: b.width / r.width, h: b.height / r.height } : null; };
  const marcas = [];
  const foto = fr(raiz.querySelector(".pf-anel") || raiz.querySelector(".pf-avatar-wrap"));
  if (foto) marcas.push({ forma: "circulo", rotulo: "Sua foto", ...foto });
  const ident = raiz.querySelector(".pf-ident");
  const t = fr(ident);
  if (t) marcas.push({ forma: "texto", rotulo: "Nome e bio", ...t, h: Math.min(t.h, 1 - t.y) });
  return { ...base, proporcao: Math.max(1.3, Math.min(3.2, r.width / r.height)), extra: "", marcas, escurecerBaixo: true,
    dica: "A moldura é a sua capa como aparece no perfil. A foto e o nome ficam por cima, nas marcas tracejadas: deixe o principal livre." };
}
let edRascunho = null; // alterações pendentes no "Editar perfil"
let salvarDireto = false;

// Foto de perfil: escolher o que fazer antes de abrir a galeria do celular (igual às Configurações do Mensagens).
// direto = vale na hora (lápis da foto grande); sem isso fica no rascunho do "Editar perfil" até Salvar.
export function abrirOpcoesFoto(direto) {
  const tem = !!urlSegura(direto ? dados.fotoPerfil : edRascunho?.fotoPerfil);
  abrirOpcoes("Foto de perfil", [
    matchMedia("(pointer: coarse)").matches && { rotulo: "Tirar foto", sub: "Com a câmera do celular", icone: "camera", gesto: true, fn: () => { salvarDireto = !!direto; $("edCameraFoto").click(); } },
    { rotulo: "Escolher da galeria", sub: "Depois você ajusta o recorte", icone: "imagem", gesto: true, fn: () => escolherImagem("foto", direto) },
    tem && { rotulo: "Remover foto", icone: "lixo", perigo: true, fn: () => removerFoto(direto) }
  ]);
}
async function removerFoto(direto) {
  if (!direto) { edRascunho.fotoPerfil = ""; pintarEditor(); return; }
  if (!(await confirmarHF({ titulo: "Remover a foto de perfil?", texto: "No lugar dela aparecem as iniciais do seu nome. Dá para pôr outra quando quiser.", ok: "Remover foto", cancelar: "Voltar", icone: "lixo" }))) return;
  try { await guardarImagem("fotoPerfil", ""); toast("Foto de perfil removida"); }
  catch (e) { console.error(e); toast("Não foi possível remover a foto: " + erroAmigavel(e)); }
}
// Capa: uma foto, de 2 a 4 fotos num modelo ou um vídeo curto (capa-perfil.js).
export function abrirOpcoesCapa(direto) {
  const tem = !!urlSegura(direto ? dados.fotoCapa : edRascunho?.fotoCapa), abrir = (id) => () => { salvarDireto = !!direto; $(id).click(); };
  abrirOpcoes("Capa do perfil", [
    { rotulo: "Uma foto", icone: "imagem", gesto: true, fn: abrir("edArquivoCapa") },
    { rotulo: "De 2 a 4 fotos", icone: "fotos", gesto: true, fn: abrir("edFotosCapa") },
    window.firebaseStorage && { rotulo: "Vídeo curto", icone: "video", gesto: true, fn: abrir("edVideoCapa") },
    tem && { rotulo: "Remover capa", icone: "lixo", perigo: true, fn: () => removerCapa(direto) }
  ]);
}
async function removerCapa(direto) {
  if (!direto) { edRascunho.fotoCapa = ""; pintarEditor(); return; }
  if (!(await confirmarHF({ titulo: "Remover a capa?", texto: "Dá para pôr outra quando quiser.", ok: "Remover capa", cancelar: "Voltar", icone: "lixo" }))) return;
  try { await guardarImagem("fotoCapa", ""); toast("Capa removida"); }
  catch (e) { console.error(e); toast("Não foi possível remover a capa: " + erroAmigavel(e)); }
}
async function usarCapa(valor, direto) {
  if (!direto) { edRascunho.fotoCapa = valor; pintarEditor(); return; }
  if (valor.startsWith("data:")) { toast("Salvando..."); valor = await salvarImagem(valor, `fotosCapa/${eu.uid}.jpg`); }
  await guardarImagem("fotoCapa", valor); toast("Capa atualizada");
}
async function fotosDaCapa(input) {
  const arqs = [...(input.files || [])], direto = salvarDireto; input.value = "";
  if (!arqs.length) return;
  if (arqs.length === 1) { toast("Escolha de 2 a 4 fotos. Para uma só, use “Uma foto”."); return; }
  try {
    if (arqs.length > 4) toast("Entraram as 4 primeiras fotos.");
    const d = await montarCapa(arqs, opcoesCapa()); if (d) await usarCapa(d, direto);
  } catch (e) { console.error(e); toast("Não foi possível salvar a capa: " + erroAmigavel(e)); }
}
let subindoCapa = false;
async function videoDaCapaNovo(input) {
  const f = input.files?.[0], direto = salvarDireto; input.value = "";
  if (!f || subindoCapa) return;
  if (f.size > 60 * 1048576) { toast("Esse vídeo passa de 60 MB. Escolha um mais curto."); return; }
  subindoCapa = true;
  let V;
  try {
    V = await import("./video-arquivo.js?v=7");
    const arq = await V.naMemoria(f);
    const q = await (await import("./capa-video.js?v=1")).escolherCapa(arq, { titulo: "Onde a capa começa" }); if (!q) return;
    const st = await ligarStorage(); if (!st) throw new Error("sem internet para enviar o vídeo");
    toast("Enviando o vídeo...");
    const foto = await salvarImagem(q.data, `fotosCapa/${eu.uid}.jpg`);
    const link = capaComVideo(foto, await V.subirVideo(st, `diario/${eu.uid}/capa_${Date.now().toString(36)}`, arq, (x) => toast(`Enviando o vídeo... ${Math.round(x * 100)}%`)), q.t);
    if (!link) throw new Error("o envio não terminou");
    await usarCapa(link, direto);
  } catch (e) { console.error(e); toast("Não foi possível usar o vídeo: " + (e?.code && V ? V.erroVideo(e) : erroAmigavel(e))); }
  finally { subindoCapa = false; }
}
// O perfil público primeiro: se o servidor recusar, a conta não fica diferente dele.
async function guardarImagem(campo, url) {
  await salvarPerfil({ [campo]: url });
  await fb.setDoc(refUsuario, { [campo]: url }, { merge: true });
  dados[campo] = url;
  perfis.delete(eu.uid);
  if (campo === "fotoPerfil") atualizarMinhasPublicacoes().catch(() => {});
  g.aoSalvar?.({ campo });
}
export function escolherImagem(tipo, direto) {
  salvarDireto = !!direto;
  $(tipo === "foto" ? "edArquivoFoto" : "edArquivoCapa").click();
}
async function aoEscolherImagem(tipo, input) {
  const arquivo = input.files?.[0];
  input.value = "";
  if (!arquivo) return;
  try {
    const dataUrl = await editarImagem(arquivo, tipo === "capa" ? opcoesCapa() : OPCOES_IMAGEM[tipo]);
    if (!dataUrl) return;
    if (salvarDireto) {
      toast("Salvando...");
      const url = await salvarImagem(dataUrl, `${tipo === "foto" ? "fotosPerfil" : "fotosCapa"}/${eu.uid}.jpg`);
      await guardarImagem(tipo === "foto" ? "fotoPerfil" : "fotoCapa", url);
      toast(tipo === "foto" ? "Foto de perfil atualizada" : "Capa atualizada");
    } else {
      edRascunho[tipo === "foto" ? "fotoPerfil" : "fotoCapa"] = dataUrl;
      pintarEditor();
    }
  } catch (e) {
    console.error(e);
    toast("Não foi possível salvar a imagem: " + erroAmigavel(e));
  }
}
$("edArquivoFoto").addEventListener("change", () => aoEscolherImagem("foto", $("edArquivoFoto")));
$("edCameraFoto").addEventListener("change", () => aoEscolherImagem("foto", $("edCameraFoto")));
$("edArquivoCapa").addEventListener("change", () => aoEscolherImagem("capa", $("edArquivoCapa")));
$("edFotosCapa").addEventListener("change", () => fotosDaCapa($("edFotosCapa")));
$("edVideoCapa").addEventListener("change", () => videoDaCapaNovo($("edVideoCapa")));

// ======================================================
// Editar perfil
// ======================================================
const NICK_RE = /^[a-z0-9._]{3,20}$/;
let nickDisponivel = true, timerNick = null;

let edLocal = null;
// Aberto pelas Configurações do Mensagens (&volta=1): fechou ou salvou, volta para elas (antes a aba Mensagens ficava no Perfil).
export function voltarDepoisDeEditar() {
  $("folhaEditar").addEventListener("fechada", () => {
    const t0 = Date.now();
    const ver = () => { if ((history.state?.hfCamadas || 0) > 0 && Date.now() - t0 < 1200) { setTimeout(ver, 60); return; } if (!window.__hfNavegando) history.back(); };
    setTimeout(ver, 120);
  }, { once: true });
}
export function abrirEditar(foco) {
  edRascunho = { fotoPerfil: dados.fotoPerfil || "", fotoCapa: dados.fotoCapa || "" };
  $("edNome").value = dados.nome || "";
  $("edUsuario").value = dados.nickname || "";
  $("edBio").value = dados.bio || "";
  $("edBioCont").textContent = `${$("edBio").value.length}/280`;
  // Estado + cidade da lista do IBGE (cidade antiga em texto é convertida na hora).
  $("edLocal").replaceChildren();
  edLocal = camposEndereco($("edLocal"), { campos: ["uf", "cidade"], obrigatorios: [], valor: { cidade: nomeCidade(dados.cidade || dados.cidadeNome), uf: dados.uf, cidadeIbge: dados.cidadeIbge } });
  $("edTelefone").value = formatarTel(dados.telefone);
  if (!$("edTelefone")._fmt) { $("edTelefone")._fmt = 1; $("edTelefone").addEventListener("input", () => { $("edTelefone").value = formatarTel($("edTelefone").value); }); }
  $("edEmail").value = dados.email || eu.email || "";
  nickDisponivel = true;
  mostrarStatusNick("3 a 20 caracteres: letras minúsculas, números, ponto e _");
  pintarEditor();
  // Links: o que está guardado (contatos_perfil ou a cópia na conta).
  edLinks = montarEditorLinks($("edLinksLista"), dados.linksPerfil || {}, { boxLinkedin: $("edLinkedin") });
  if (!dados.linksPerfil) lerLinks(fb, eu.uid, { proprio: true, dados }).then((l) => { if (Object.keys(l).length && $("folhaEditar").classList.contains("aberta")) edLinks = montarEditorLinks($("edLinksLista"), l, { boxLinkedin: $("edLinkedin") }); }).catch(() => {});
  // Pronomes e profissão (opcionais)
  const pron = dados.pronomes || "";
  const conhecido = ["", "ele/dele", "ela/dela", "elu/delu", "ele/ela"].includes(pron);
  $("edPronomes").value = conhecido ? pron : "outro";
  $("edPronomesOutro").value = conhecido ? "" : pron; $("edPronomesOutro").hidden = conhecido;
  $("edProfissao").value = dados.profissao || "";
  abrirFolha("folhaEditar");
  if (foco === "links") setTimeout(() => { $("edLinks").scrollIntoView({ behavior: "smooth", block: "start" }); edLinks.focar(); }, 160);
}
let edLinks = null;
$("edPronomes").addEventListener("change", () => { const o = $("edPronomes").value === "outro"; $("edPronomesOutro").hidden = !o; if (o) $("edPronomesOutro").focus(); });
function pintarEditor() {
  pintarAvatar($("edAvatar"), edRascunho.fotoPerfil, $("edNome").value || dados.nome);
  const capa = $("edCapa");
  pintarCapa(capa, edRascunho.fotoCapa);
  $("edRemoverFoto").hidden = !edRascunho.fotoPerfil;
}
function mostrarStatusNick(texto, classe = "") {
  const s = $("edUsuarioStatus");
  s.textContent = texto;
  s.className = classe;
}
$("edTrocarFoto").addEventListener("click", () => abrirOpcoesFoto(false));
$("edTrocarCapa").addEventListener("click", () => abrirOpcoesCapa(false));
$("edRemoverFoto").addEventListener("click", () => { edRascunho.fotoPerfil = ""; pintarEditor(); });
$("edBio").addEventListener("input", () => { $("edBioCont").textContent = `${$("edBio").value.length}/280`; });
$("edUsuario").addEventListener("input", () => {
  const campo = $("edUsuario");
  campo.value = campo.value.toLowerCase().replace(/[^a-z0-9._]/g, "");
  const nick = campo.value;
  clearTimeout(timerNick);
  if (nick === (dados.nickname || "")) { nickDisponivel = true; mostrarStatusNick("Este é o seu nome de usuário atual"); return; }
  if (!NICK_RE.test(nick)) { nickDisponivel = false; mostrarStatusNick("Use de 3 a 20 caracteres: letras minúsculas, números, ponto e _", "erro"); return; }
  nickDisponivel = false;
  mostrarStatusNick("Verificando...");
  timerNick = setTimeout(async () => {
    try {
      const s = await fb.getDoc(fb.doc(fb.db, "nicknames", nick));
      if ($("edUsuario").value !== nick) return;
      nickDisponivel = !s.exists() || s.data().uid === eu.uid;
      mostrarStatusNick(nickDisponivel ? `@${nick} está disponível` : `@${nick} já está em uso`, nickDisponivel ? "ok" : "erro");
    } catch { mostrarStatusNick("Não foi possível verificar agora", "erro"); }
  }, 450);
});

$("edSalvar").addEventListener("click", async () => {
  const nome = $("edNome").value.trim();
  const nick = $("edUsuario").value.trim();
  const bio = $("edBio").value.trim();
  const erroLocal = edLocal?.validar();
  if (erroLocal) { toast(erroLocal); return; }
  const { uf, cidade, cidadeIbge } = edLocal ? edLocal.ler() : { uf: dados.uf || "", cidade: dados.cidade || "", cidadeIbge: dados.cidadeIbge || null };
  const telefone = formatarTel($("edTelefone").value);
  const telDig = telefone.replace(/\D/g, "").length;
  if (telDig && telDig < 10) { toast("Confira o telefone: DDD + número, como (48) 99999-9999."); $("edTelefone").focus(); return; }
  if (String(nome).split(/\s+/).filter((p) => /\p{L}{2,}/u.test(p)).length < 2) { toast("Escreva o seu nome completo (nome e sobrenome)."); $("edNome").focus(); return; }
  let linksNovos;
  try { linksNovos = edLinks.ler(); } catch (e) { toast(e.message); return; }
  const l0 = dados.linksPerfil || {};
  const linksMudaram = TIPOS_LINK.some((t) => (l0[t]?.valor || "") !== linksNovos[t].valor || (linksNovos[t].valor && (l0[t]?.ver || "") !== linksNovos[t].ver));
  const pronomes = ($("edPronomes").value === "outro" ? $("edPronomesOutro").value : $("edPronomes").value).replace(/\s+/g, " ").trim().slice(0, 24);
  const profissao = $("edProfissao").value.replace(/\s+/g, " ").trim().slice(0, 40);
  const extrasMudaram = pronomes !== (dados.pronomes || "") || profissao !== (dados.profissao || "");
  if (nick && (!NICK_RE.test(nick) || !nickDisponivel)) { toast("Escolha um nome de usuário disponível."); $("edUsuario").focus(); return; }
  const btn = $("edSalvar");
  btn.disabled = true; btn.textContent = "Salvando...";
  try {
    const publico = { uid: eu.uid, nome, bio, cidade, uf, cidadeIbge };
    const privado = { nome, bio, cidade, uf, cidadeIbge, telefone, pronomes, profissao };
    // Fotos novas
    for (const [campo, pasta] of [["fotoPerfil", "fotosPerfil"], ["fotoCapa", "fotosCapa"]]) {
      const novo = edRascunho[campo] || "";
      if (novo === (dados[campo] || "")) continue;
      const url = novo.startsWith("data:") ? await salvarImagem(novo, `${pasta}/${eu.uid}.jpg`) : novo;
      publico[campo] = url; privado[campo] = url;
    }
    // Perfil público e @ pelo servidor (functions/perfil.js): reserva o @ novo e libera o antigo na mesma gravação.
    const nickAntigo = dados.nickname || "";
    if (nick && nick !== nickAntigo) publico.nickname = nick;
    const { uid: _u, ...paraServidor } = publico;
    const r = await salvarPerfil(paraServidor);
    if (publico.nickname) privado.nickname = r?.nickname || nick;
    await fb.setDoc(refUsuario, privado, { merge: true });
    try { if (authFns.updateProfile && nome !== eu.displayName) await authFns.updateProfile(eu, { displayName: nome }); } catch {}
    let avisoLinks = "";
    if (linksMudaram) {
      const r = await gravarLinks(fb, eu.uid, linksNovos);
      dados.linksPerfil = Object.fromEntries(Object.entries(linksNovos).filter(([, v]) => v.valor));
      if (r === "sem-regras") avisoLinks = " · as redes aparecem para os outros depois da publicação das regras";
    }
    // Pronomes e profissão ficam em pref_publicas (todos com conta leem); sem as regras novas, só você vê.
    if (extrasMudaram) {
      try { await fb.setDoc(fb.doc(fb.db, "pref_publicas", eu.uid), { pronomes, profissao, atualizadoEm: fb.serverTimestamp() }, { merge: true }); g.prefMudou?.(); }
      catch (e) { if (e?.code === "permission-denied") avisoLinks = " · pronomes, profissão e redes aparecem para os outros depois da publicação das regras"; else throw e; }
    }
    Object.assign(dados, privado);
    perfis.delete(eu.uid);
    // As publicações antigas passam a mostrar o nome e a foto novos (Flash, Mensagens, grade, comentários).
    atualizarMinhasPublicacoes().then(() => g.publicacoesAtualizadas?.()).catch(() => {});
    g.aoSalvar?.({ tudo: true });
    fecharFolha("folhaEditar");
    toast("Perfil atualizado" + avisoLinks);
  } catch (e) {
    console.error(e);
    toast("Não foi possível salvar: " + erroAmigavel(e));
  } finally {
    btn.disabled = false; btn.textContent = "Salvar alterações";
  }
});
