// =====================================================
// Configurações da conta (configuracoes.html)
// Conta, endereço, aparência, privacidade, notificações,
// contas bloqueadas e restritas, sair e excluir a conta.
// =====================================================
import { ligarTelaNativa } from "./tela-nativa.js?v=22";
import { gravarNaRede } from "./gravar-rede.js?v=1";
import { avisoHF } from "./confirmar.js?v=32";
import { CATEGORIAS_PUSH, pushDisponivel, precisaInstalar, estadoPush, ativarPush, desativarPush, salvarPrefPush, enviarTeste, ehApp, telaCheiaLiberada, abrirAjusteTelaCheia, abrirAjusteSom } from "./push.js?v=20";
import {
  $, pintarAvatar, toast, erroAmigavel, abrirFolha, fecharFolha, abrirLista, config, salvarConfig, aplicarTema,
  fb, authFns, eu, refUsuario, dados, perfis, meusBloqueios, restritos, obterPerfil, linhaPessoa,
  desbloquear, alternarRestricao, marcarPresenca, iniciarRede, montarBarraRede, pintarBarraRede, ouvirAvisos, salvarPrivacidadeConta, confirmarHF, abrirOpcoes, pilha
} from "./rede.js?v=278";
import { MOTIVOS_DESATIVAR, desativarConta, pedirExclusao, reautenticar, provedor } from "./conta.js?v=25";
import { ligarEditarPerfil, abrirEditar, formatarTel } from "./editar-perfil.js?v=40";
import { camposEndereco, textoCidade } from "./endereco.js?v=1";
import { salvarPerfil, emailDaConta } from "./funcoes.js?v=9";
import { senhaForte, primeiroProblema, ligarSenhaForte } from "./senha-forte.js?v=2";
import { montarArmazenamento, resumoLinha, CSS_ARMAZENAMENTO } from "./dados-aparelho.js?v=7";
import { lerModoDuo, montarModoDuo, valorDuo, salvarModoDuo } from "./duo-modo.js?v=13";

function pintarConfig() {
  pintarAvatar($("cfgAvatar"), dados.fotoPerfil, dados.nome);
  $("cfgNome").textContent = dados.nome || "Você";
  $("cfgSelo").toggleAttribute("hidden", !dados.verificado); // .hidden não funciona em SVG
  $("cfgEmail").textContent = [dados.nickname && "@" + dados.nickname, dados.email || eu?.email].filter(Boolean).join(" · ");
  $("cfgVerificacaoTxt").textContent = dados.verificado ? "Verificado" : (dados.solicitacaoVerificacao ? "Em análise" : "");
  const estPush = estadoPush(eu.uid, dados);
  $("cfgNotifTxt").textContent = { ligado: "Ligadas", desligado: "Desligadas", bloqueado: "Bloqueadas" }[estPush] || "";
  $("cfgNotifTxt2").textContent = TEXTO_PUSH[estPush] || "";
  $("cfgBloqueadosTxt").textContent = meusBloqueios.size || "";
  $("cfgRestritosTxt").textContent = restritos.size || "";
  document.querySelectorAll("#cfgSocialVis [data-valor]").forEach((b) => b.classList.toggle("on", b.dataset.valor === (dados.socialVisibilidade || "todos")));
  const modoDuo = lerModoDuo(dados.duoCapa);
  document.querySelectorAll("#cfgDuoCapa [data-valor]").forEach((b) => b.classList.toggle("on", b.dataset.valor === modoDuo.estilo));
  $("cfgDuoClique").checked = modoDuo.clique;
  $("cfgDuoCliqueLinha").hidden = !["gaveta", "bolinha"].includes(modoDuo.estilo);
  $("cfgCelularTxt").textContent = formatarTel(dados.telefone) || "Adicionar";
  $("cfgMeuEmailTxt").textContent = eu?.email || dados.email || "";
  $("cfgNascTxt").textContent = /^\d{4}-\d{2}-\d{2}$/.test(dados.dataNascimento || "") ? dados.dataNascimento.split("-").reverse().join("/") : "Adicionar";
  $("cfgEnderecoTxt").textContent = resumoEndereco(dados.endereco) || "Privado";
  document.querySelectorAll("#cfgTema [data-valor]").forEach((b) => b.classList.toggle("on", b.dataset.valor === config.tema));
  $("cfgOnline").checked = config.mostrarOnline !== false;
  $("cfgSons").checked = config.sons !== false;
  $("cfgLeitura").checked = config.confirmacaoLeitura !== false;
  $("cfgProtegido").checked = dados.protegido === true;
  // Gênero (privado: ninguém vê; só decide se a pessoa está no público de uma publicação com filtro de gênero)
  const gen = ["f", "m", "o"].includes(dados.genero) ? dados.genero : "";
  document.querySelectorAll("#cfgGenero [data-valor]").forEach((b) => b.classList.toggle("on", b.dataset.valor === gen));
  // Diário e Flash
  const qc = dados.diarioConfig?.quemComenta || "todos";
  document.querySelectorAll("#cfgComenta [data-valor]").forEach((b) => b.classList.toggle("on", b.dataset.valor === qc));
  $("cfgPermiteFlash").checked = (permiteFlash ?? dados.permiteFlash) !== false;
  const pm = permiteMarcar || dados.permiteMarcar || "todos";
  document.querySelectorAll("#cfgMarcar [data-valor]").forEach((b) => b.classList.toggle("on", b.dataset.valor === pm));
  pintarResumos();
}
// ---------- menu e páginas (23/12/2026): mesmo estilo das Configurações do Mensagens ----------
// Cada página é um passo no histórico (state.cfgPag): o voltar do celular e a seta vão da página para o menu.
const embutido = document.documentElement.classList.contains("embutido"); // aberta dentro do Mensagens (painel)
const PAGS = { conta: "Dados da conta", seguranca: "Senha e e-mail", privacidade: "Privacidade", notificacoes: "Notificações", aparencia: "Aparência", publicacoes: "Publicações e Flash", termos: "Termos e privacidade", encerrar: "Desativar ou excluir" };
let pagAtual = "", rolagemMenu = 0;
function mostrarPag(k) {
  k = Object.hasOwn(PAGS, k || "") ? k : "";
  if (!pagAtual && k) rolagemMenu = scrollY;
  const voltou = pagAtual && !k;
  pagAtual = k;
  $("cfgvTitulo").textContent = PAGS[k] || "Configurações";
  $("cfgvInicio").hidden = !!k;
  document.querySelectorAll(".cfgv-pag").forEach((p) => { p.hidden = p.dataset.pag !== k; });
  scrollTo(0, voltou ? rolagemMenu : 0);
  if (!k) pintarResumos();
  telaApp?.ir(voltou ? rolagemMenu : 0);
}
let telaApp = null; // no app do Android a página é desenhada por ele (tela-nativa.js)
function irPag(k) { if (!Object.hasOwn(PAGS, k) || k === pagAtual) return; mostrarPag(k); history.pushState({ ...(history.state || {}), hfCamadas: undefined, cfgPag: k }, "", location.pathname + location.search); }
addEventListener("popstate", (e) => { if ((e.state?.cfgPag || "") !== pagAtual) mostrarPag(e.state?.cfgPag || ""); });
document.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => irPag(b.dataset.ir)));
// A seta do topo: da página para o menu; do menu, para onde a pessoa estava (rede.js) ou, no Mensagens, fecha o painel.
document.querySelector(".topo [data-voltar]").addEventListener("click", (e) => {
  if (pagAtual) { e.preventDefault(); e.stopImmediatePropagation(); if (history.state?.cfgPag) history.back(); else mostrarPag(""); return; }
  if (embutido) { e.preventDefault(); e.stopImmediatePropagation(); fecharNoMensagens(); }
});
// Escolha entre várias opções: a linha mostra o valor de agora e abre a lista (antes eram botões espremidos lado a lado).
document.querySelectorAll("[data-escolha]").forEach((b) => b.addEventListener("click", () => {
  const box = $(b.dataset.escolha);
  abrirOpcoes(b.querySelector("b").textContent, [...box.querySelectorAll("[data-valor]")].map((o) => ({ rotulo: o.textContent, sub: o.dataset.sub, marcado: o.classList.contains("on"), fn: () => o.click() })), b.dataset.nota);
}));
// Liga/desliga que muda algo além do nome: a lista mostra só "Ligado"; a explicação aparece ao abrir.
document.querySelectorAll("[data-chave]").forEach((b) => b.addEventListener("click", () => {
  const c = $(b.dataset.chave);
  const por = (v) => () => { if (c.checked === v) return; c.checked = v; c.dispatchEvent(new Event("change")); pintarResumos(); };
  abrirOpcoes(b.querySelector("b").textContent, [{ rotulo: "Ligado", marcado: c.checked, fn: por(true) }, { rotulo: "Desligado", marcado: !c.checked, fn: por(false) }], b.dataset.nota);
}));
function pintarResumos() {
  document.querySelectorAll("[data-val-chave]").forEach((v) => { v.textContent = $(v.dataset.valChave).checked ? "Ligado" : "Desligado"; });
  document.querySelectorAll("[data-val]").forEach((v) => { v.textContent = $(v.dataset.val).querySelector(".on")?.textContent || ""; });
  const val = (id) => $(id).querySelector(".on")?.textContent || "";
  $("resTema").textContent = val("cfgTema") || "Automático";
}

// ---------- dentro do Mensagens ----------
const pai = () => { try { return embutido ? window.parent : null; } catch { return null; } };
function fecharNoMensagens() { try { pai().__hfFecharConta(); } catch {} }
const contaMudou = () => { try { pai()?.__hfContaMudou?.({ nome: dados.nome, nickname: dados.nickname, fotoPerfil: dados.fotoPerfil || "" }); } catch {} };
// O Mensagens pede uma parte: "" (menu), "editar", "endereco", "notificacoes" ou uma página do menu.
let soUma = "";
async function abrirParte(k) {
  soUma = ["editar", "endereco"].includes(k) ? k : "";
  document.documentElement.classList.toggle("so-uma", !!soUma);
  while (pilha.length) { const n = pilha.length; fecharFolha(pilha[n - 1]); if (pilha.length === n) break; }
  if (k === "editar") abrirEditar();
  else if (k === "endereco") abrirEndereco();
  else { mostrarPag(k === "avisos" ? "notificacoes" : k); if (k === "avisos") $("cfgNotifNavegador").click(); }
}
// Aberta só para editar o perfil ou o endereço: fechou ou salvou = volta para o Mensagens.
["folhaEditar", "folhaEndereco"].forEach((id) => $(id).addEventListener("fechada", () => { if (!embutido || !soUma) return;
  soUma = "";
  try { pai().__hfFecharConta(true); } catch {}
  const t0 = Date.now(), ver = () => { if ((history.state?.hfCamadas || 0) > 0 && Date.now() - t0 < 1200) { setTimeout(ver, 50); return; } try { pai().__hfPassoDaConta(); } catch {} };
  setTimeout(ver, 80);
}));
// Esc no computador: fecha a janela aberta (rede.js); sem janela, volta uma página ou fecha o painel.
if (embutido) document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pilha.length && !document.querySelector(".hf-confirma, .hfc, .hfe-fundo")) document.querySelector(".topo [data-voltar]").click(); }, true);
if (embutido) document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]"); if (!a || e.defaultPrevented) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || a.target === "_blank" || a.hasAttribute("download")) return;
  e.preventDefault();
  try { pai().__hfIrDaConta(u.pathname.split("/").pop() + u.search + u.hash); } catch { window.top.location.href = u.href; }
});
// "Editar perfil" de qualquer lugar desta página (ex.: requisitos do selo) abre aqui mesmo.
document.addEventListener("click", (e) => { const a = e.target.closest?.('a[href*="acao=editar"]'); if (a) { e.preventDefault(); e.stopImmediatePropagation(); while (pilha.length) { const n = pilha.length; fecharFolha(pilha[n - 1]); if (pilha.length === n) break; } abrirEditar(); } }, true);
ligarEditarPerfil({ aoSalvar: () => { pintarConfig(); contaMudou(); } });

// Quem pode marcar/mencionar (pref_publicas/{uid}: os outros leem antes de marcar). Cópia em usuarios/{uid}.
let permiteMarcar = null, permiteFlash = null;
async function lerPermiteMarcar() {
  try { const d = await fb.getDoc(fb.doc(fb.db, "pref_publicas", eu.uid)); permiteMarcar = d.exists() ? d.data().permiteMarcar || "todos" : null; permiteFlash = d.exists() ? d.data().permiteFlash !== false : null; } catch {}
  pintarConfig();
}
// Permitir que outras pessoas ponham as suas publicações no flash delas (pref_publicas.permiteFlash).
$("cfgPermiteFlash").addEventListener("change", async () => {
  const v = $("cfgPermiteFlash").checked, antes = permiteFlash;
  permiteFlash = v; dados.permiteFlash = v;
  fb.setDoc(refUsuario, { permiteFlash: v }, { merge: true }).catch(() => {});
  try { await fb.setDoc(fb.doc(fb.db, "pref_publicas", eu.uid), { permiteFlash: v, atualizadoEm: fb.serverTimestamp() }, { merge: true }); toast("Salvo"); }
  catch (e) { permiteFlash = antes; pintarConfig(); toast(e?.code === "permission-denied" ? "Essa escolha começa a funcionar quando as regras novas forem publicadas." : "Não foi possível salvar: " + erroAmigavel(e)); }
});
document.querySelectorAll("#cfgMarcar [data-valor]").forEach((b) => b.addEventListener("click", async () => {
  const v = b.dataset.valor, antes = permiteMarcar;
  permiteMarcar = v; dados.permiteMarcar = v; pintarConfig();
  fb.setDoc(refUsuario, { permiteMarcar: v }, { merge: true }).catch(() => {});
  try { await fb.setDoc(fb.doc(fb.db, "pref_publicas", eu.uid), { permiteMarcar: v, atualizadoEm: fb.serverTimestamp() }, { merge: true }); toast("Salvo"); }
  catch (e) { permiteMarcar = antes; pintarConfig(); toast(e?.code === "permission-denied" ? "Essa escolha começa a funcionar quando as regras novas forem publicadas." : "Não foi possível salvar: " + erroAmigavel(e)); }
}));
document.querySelectorAll("#cfgGenero [data-valor]").forEach((b) => b.addEventListener("click", async () => {
  const v = b.dataset.valor;
  dados.genero = v || null; pintarConfig();
  try { await fb.setDoc(refUsuario, { genero: v || fb.deleteField() }, { merge: true }); toast("Salvo"); }
  catch (e) { toast("Não foi possível salvar: " + erroAmigavel(e)); }
}));
document.querySelectorAll("#cfgComenta [data-valor]").forEach((b) => b.addEventListener("click", async () => {
  const v = b.dataset.valor;
  dados.diarioConfig = { ...(dados.diarioConfig || {}), quemComenta: v }; pintarConfig();
  try { await fb.setDoc(refUsuario, { diarioConfig: { quemComenta: v } }, { merge: true }); toast("Salvo: vale para as próximas publicações"); }
  catch (e) { toast("Não foi possível salvar: " + erroAmigavel(e)); }
}));
$("cfgFlash").addEventListener("click", () => import("./stories.js?v=249").then((m) => {
  m.abrirConfigFlash();
  const f = $("folhaLista"); const volta = () => { f?.removeEventListener("fechada", volta); setTimeout(pintarConfig, 60); }; f?.addEventListener("fechada", volta);
}));
$("cfgInsights").addEventListener("click", () => import("./insights.js?v=241").then((m) => m.abrirInsights()));
$("cfgGosto").addEventListener("click", async () => {
  if (!await confirmarHF({ titulo: "Recomeçar o seu Para você?", texto: "O Diário esquece o que aprendeu sobre o seu gosto neste aparelho e volta a mostrar o que está em alta.", ok: "Recomeçar", icone: "alerta", cor: "normal" })) return;
  try { localStorage.removeItem("hf-gosto"); } catch {}
  toast("Pronto: o Para você recomeçou");
});

// Verificação: tela completa (verificacao.js) com situação, requisitos e o pedido em passos.
function solicitarVerificacao() { import("./verificacao.js?v=235").then((m) => m.abrirVerificacao({ aoMudar: pintarConfig })); }

async function abrirContas(tipo) {
  const bloqueados = tipo === "bloqueados";
  const corpo = abrirLista(bloqueados ? "Contas bloqueadas" : "Contas restritas");
  const uids = [...(bloqueados ? meusBloqueios : restritos)];
  if (!uids.length) {
    const v = document.createElement("div");
    v.className = "lista-vazia";
    v.textContent = bloqueados ? "Você não bloqueou ninguém." : "Você não restringiu ninguém.";
    corpo.appendChild(v);
  }
  const lista = await Promise.all(uids.map(obterPerfil));
  uids.forEach((u, i) => corpo.appendChild(linhaPessoa({
    uid: u, nome: lista[i].nome, foto: lista[i].fotoPerfil, sub: lista[i].nickname ? "@" + lista[i].nickname : "", semSeguir: true,
    aoClicar: bloqueados ? () => {} : undefined,
    acoes: [{ rotulo: bloqueados ? "Desbloquear" : "Remover", fn: async (_b, linha) => {
      const ok = bloqueados ? await desbloquear(u) : await alternarRestricao(u, lista[i].nome);
      if (ok) { linha.remove(); pintarConfig(); }
    } }]
  })));
}

$("cfgEditar").addEventListener("click", () => abrirEditar());
$("cfgVerificacao").addEventListener("click", solicitarVerificacao);
$("cfgTema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-valor]");
  if (!b) return;
  config.tema = b.dataset.valor;
  salvarConfig();
  pintarConfig();
});
// Online e leitura valem para a conta inteira (todos os aparelhos).
async function salvarPrivacidade() {
  try { await salvarPrivacidadeConta(); toast("Salvo"); }
  catch (e) { toast("Não foi possível salvar: " + erroAmigavel(e)); }
}
$("cfgOnline").addEventListener("change", () => { config.mostrarOnline = $("cfgOnline").checked; marcarPresenca(); salvarPrivacidade(); });
$("cfgSons").addEventListener("change", () => { config.sons = $("cfgSons").checked; salvarConfig(); });
$("cfgLeitura").addEventListener("change", () => { config.confirmacaoLeitura = $("cfgLeitura").checked; salvarPrivacidade(); });
// Proteger minhas fotos e publicações (protecao.js): fica no perfil público, gravado pelo servidor (functions/perfil.js).
$("cfgProtegido").addEventListener("change", async () => {
  const valor = $("cfgProtegido").checked, antes = dados.protegido === true;
  dados.protegido = valor;
  try {
    await salvarPerfil({ protegido: valor });
    perfis.delete(eu.uid);
    toast(valor ? "Proteção ligada" : "Proteção desligada");
  } catch (err) { dados.protegido = antes; pintarConfig(); toast("Não foi possível salvar: " + erroAmigavel(err)); }
});
$("cfgBloqueados").addEventListener("click", () => abrirContas("bloqueados"));
$("cfgRestritos").addEventListener("click", () => abrirContas("restritos"));
$("cfgSocialVis").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-valor]");
  if (!b) return;
  const antes = dados.socialVisibilidade;
  dados.socialVisibilidade = b.dataset.valor;
  pintarConfig();
  try {
    await salvarPerfil({ socialVisibilidade: b.dataset.valor });
    perfis.delete(eu.uid);
    // Esconde (ou mostra de novo) os vínculos para quem é de fora, nas regras (social-vis.js).
    import("./social-vis.js?v=2").then((m) => m.sincronizarSocial(fb.db, eu.uid, { socialVisibilidade: b.dataset.valor })).catch(() => {});
    toast("Privacidade do social atualizada");
  } catch (err) { dados.socialVisibilidade = antes; pintarConfig(); toast("Não foi possível salvar: " + erroAmigavel(err)); }
});
// Seu duo no perfil (duo-modo.js): gaveta, bolinha, só a rosinha ou nada; e se tocar abre o perfil.
async function mudarDuo(valor) {
  if (valor === valorDuo(dados.duoCapa)) return;
  const antes = dados.duoCapa;
  dados.duoCapa = valor;
  pintarConfig();
  try {
    await salvarModoDuo(fb, eu.uid, valor);
    perfis.delete(eu.uid);
    toast("Salvo");
  } catch (err) { dados.duoCapa = antes; pintarConfig(); toast("Não foi possível salvar: " + erroAmigavel(err)); }
}
$("cfgDuoCapa").addEventListener("click", (e) => {
  const b = e.target.closest("[data-valor]");
  if (!b) return;
  const atual = lerModoDuo(dados.duoCapa);
  mudarDuo(montarModoDuo(b.dataset.valor, atual.estilo === "gaveta" || atual.estilo === "bolinha" ? atual.clique : true));
});
$("cfgDuoClique").addEventListener("change", (e) => mudarDuo(montarModoDuo(lerModoDuo(dados.duoCapa).estilo, e.target.checked)));

// ---------- Endereço (fica só em usuarios/{uid}, que as regras deixam só o dono ler) ----------
function resumoEndereco(e) {
  if (!e || !(e.rua || e.cidade)) return "";
  const local = [e.bairro, textoCidade(e)].filter(Boolean).join(" · ");
  return local || "Cadastrado";
}
// Campos do endereço (componente comum: Estado, Cidade do IBGE, CEP que preenche o resto...).
let endCampos = null;
async function abrirEndereco() {
  const e = dados.endereco || {};
  $("endCampos").replaceChildren();
  endCampos = camposEndereco($("endCampos"), {
    campos: ["cep", "uf", "cidade", "bairro", "rua", "numero", "complemento", "referencia"],
    obrigatorios: ["uf", "cidade", "rua"],
    valor: e.cidade ? e : { uf: dados.uf, cidade: dados.cidade, cidadeIbge: dados.cidadeIbge },
    dicaCep: "Digite o CEP para preencher rua, bairro e cidade"
  });
  // Marcado quando o perfil ainda não tem cidade ou já usa a mesma do endereço.
  $("endUsarPerfil").checked = !dados.cidadeIbge || !e.cidadeIbge || dados.cidadeIbge === e.cidadeIbge;
  $("endRemover").hidden = !dados.endereco;
  abrirFolha("folhaEndereco");
}
$("endSalvar").addEventListener("click", async () => {
  if (!endCampos) return;
  const msg = endCampos.validar();
  if (msg) { toast(msg); return; }
  const e = endCampos.ler();
  const btn = $("endSalvar");
  btn.disabled = true;
  try {
    const local = { cidade: e.cidade, uf: e.uf, cidadeIbge: e.cidadeIbge };
    const usarNoPerfil = $("endUsarPerfil").checked;
    await gravarNaRede(() => fb.setDoc(refUsuario, { endereco: { ...e, atualizadoEm: fb.serverTimestamp() }, ...(usarNoPerfil ? local : {}) }, { merge: true }), toast);
    if (usarNoPerfil) {
      await salvarPerfil(local);
      Object.assign(dados, local);
      perfis.delete(eu.uid);
    }
    dados.endereco = e;
    pintarConfig();
    fecharFolha("folhaEndereco");
    toast("Endereço salvo com segurança");
  } catch (err) { toast("Não foi possível salvar: " + erroAmigavel(err)); }
  finally { btn.disabled = false; }
});
$("endRemover").addEventListener("click", async () => {
  if (!(await confirmarHF({ titulo: "Remover seu endereço?", texto: "O endereço sai da sua conta. A cidade do seu perfil continua.", ok: "Remover", icone: "lixo" }))) return;
  try {
    await gravarNaRede(() => fb.updateDoc(refUsuario, { endereco: fb.deleteField() }), toast);
    delete dados.endereco;
    pintarConfig();
    fecharFolha("folhaEndereco");
    toast("Endereço removido");
  } catch (err) { toast("Não foi possível remover: " + erroAmigavel(err)); }
});
$("cfgEndereco").addEventListener("click", abrirEndereco);

// ---------- notificações com o app fechado (push.js, Cloud Functions da Etapa B) ----------
const TEXTO_PUSH = {
  ligado: "Ligadas neste aparelho",
  desligado: "Toque para ligar",
  bloqueado: ehApp() ? "Bloqueadas nas configurações do Android" : "Bloqueadas nas configurações do navegador",
  instalar: "No iPhone: instale o app na tela de início",
  indisponivel: "Ainda não disponíveis"
};
function pintarPush() {
  const est = estadoPush(eu.uid, dados);
  const ligado = est === "ligado";
  $("pushEste").checked = ligado;
  $("pushEste").disabled = !["ligado", "desligado"].includes(est);
  $("pushEsteTxt").textContent = TEXTO_PUSH[est];
  const aviso = {
    bloqueado: ehApp()
      ? "O Android está bloqueando as notificações do Help Floripa. Abra Configurações do celular › Apps › Help Floripa › Notificações e permita."
      : "O navegador está bloqueando as notificações do Help Floripa. Abra as configurações do site no navegador (o cadeado ao lado do endereço) e permita as notificações.",
    instalar: "No iPhone e no iPad as notificações só funcionam com o Help Floripa instalado: toque em Compartilhar › Adicionar à Tela de Início e abra pelo ícone.",
    indisponivel: pushDisponivel() ? "" : "As notificações com o app fechado ainda estão sendo ligadas no servidor do Help Floripa. Enquanto isso, os avisos aparecem no sino com o Help Floripa aberto."
  }[est] || "";
  $("pushAviso").hidden = !aviso; $("pushAvisoTxt").textContent = aviso;
  const pref = dados.pushPref || {};
  const box = $("pushCats");
  box.replaceChildren(...CATEGORIAS_PUSH.map(([k, nome]) => {
    const l = document.createElement("label"); l.className = "cfg-item";
    const tx = document.createElement("span"); tx.className = "txt"; tx.textContent = nome;
    const sw = document.createElement("span"); sw.className = "switch";
    const inp = document.createElement("input"); inp.type = "checkbox"; inp.checked = pref[k] !== false; inp.dataset.cat = k;
    inp.addEventListener("change", async () => {
      try { await salvarPrefPush(fb, eu.uid, dados, { [k]: inp.checked }); toast(`${nome}: ${inp.checked ? "vai avisar" : "não vai avisar"}`); }
      catch (e) { inp.checked = !inp.checked; toast("Não foi possível salvar: " + erroAmigavel(e)); }
    });
    sw.append(inp, document.createElement("span"));
    l.append(tx, sw);
    return l;
  }));
  box.classList.toggle("off", !ligado);
  const n = (dados.pushTokens || []).length;
  $("pushAparelhos").textContent = n > 1 ? `Vale para os seus ${n} aparelhos` : "";
  $("pushTeste").disabled = !ligado;
  pintarTelaCheia();
  pintarConfig();
}
// Android 14+: aviso para permitir a ligação em tela cheia (some quando a pessoa volta do ajuste com a permissão dada)
function pintarTelaCheia() { telaCheiaLiberada().then((v) => { $("pushTelaCheia").hidden = v !== false; }).catch(() => {}); }
$("pushTelaCheia").addEventListener("click", () => abrirAjusteTelaCheia());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !$("pushTelaCheia").hidden) pintarTelaCheia(); });
$("cfgNotifNavegador").addEventListener("click", () => { pintarPush(); abrirFolha("folhaPush"); });
// Armazenamento e dados: o que está guardado no aparelho para funcionar sem internet (dados-aparelho.js).
{
  const st = document.createElement("style"); st.textContent = CSS_ARMAZENAMENTO; document.head.appendChild(st);
  const linha = () => { if (eu?.uid) resumoLinha(eu.uid).then((t) => { $("cfgArmTxt").textContent = t; }).catch(() => {}); };
  setTimeout(linha, 1500);
  $("cfgAjusteAndroid").addEventListener("click", () => abrirAjusteSom());
  $("cfgArmazenamento").addEventListener("click", () => {
    abrirFolha("folhaArmazenamento");
    montarArmazenamento($("armCorpo"), eu?.uid, { confirmar: confirmarHF, aviso: toast }).finally(linha);
  });
}
$("pushEste").addEventListener("change", async () => {
  const quer = $("pushEste").checked;
  $("pushEste").disabled = true;
  try {
    const est = quer ? await ativarPush(fb, eu.uid, dados) : await desativarPush(fb, eu.uid, dados);
    if (quer && est === "ligado") toast("Notificações ligadas neste aparelho");
    else if (quer && est === "bloqueado") toast(ehApp() ? "O Android bloqueou as notificações do Help Floripa." : "O navegador bloqueou as notificações.");
    else if (!quer) toast("Notificações desligadas neste aparelho");
  } catch (e) { toast("Não foi possível ligar: " + erroAmigavel(e)); }
  pintarPush();
});
$("pushTeste").addEventListener("click", async () => {
  const b = $("pushTeste"); b.disabled = true; const antes = b.textContent; b.textContent = "Enviando...";
  try { await enviarTeste(); toast("Enviado! A notificação chega em alguns segundos."); }
  catch (e) { toast(e?.code === "functions/not-found" || e?.code === "functions/internal" || e?.code === "functions/unavailable" ? "O envio ainda não está ligado no servidor." : "Não foi possível enviar: " + (e?.message || erroAmigavel(e))); }
  finally { b.textContent = antes; b.disabled = false; }
});
// ---------- celular, e-mail e nascimento (Dados da conta) ----------
$("cfgCelular").addEventListener("click", () => { $("celNumero").value = formatarTel(dados.telefone); abrirFolha("folhaCelular"); });
$("celNumero").addEventListener("input", () => { $("celNumero").value = formatarTel($("celNumero").value); });
async function salvarDado(botao, folha, campos) {
  const b = $(botao); b.disabled = true;
  try { await gravarNaRede(() => fb.setDoc(refUsuario, campos, { merge: true }), toast); Object.assign(dados, campos); pintarConfig(); fecharFolha(folha); toast("Salvo"); }
  catch (e) { toast(e?.semRede ? e.message : "Não foi possível salvar: " + erroAmigavel(e)); }
  finally { b.disabled = false; }
}
$("celSalvar").addEventListener("click", () => {
  const telefone = formatarTel($("celNumero").value), n = telefone.replace(/\D/g, "").length;
  if (n < 10) { toast("Confira o número: DDD + número, como (48) 99999-9999."); $("celNumero").focus(); return; }
  salvarDado("celSalvar", "folhaCelular", { telefone });
});
$("cfgMeuEmail").addEventListener("click", () => irPag("seguranca"));
// A data só se preenche uma vez (conta antiga sem ela): a idade decide a verificação e quem vê cada publicação.
$("cfgNasc").addEventListener("click", () => {
  if (dados.dataNascimento) { avisoHF({ titulo: "Data de nascimento", texto: "Ela fica só para você. Se estiver errada, abra um chamado no Suporte para corrigir.", icone: "info" }); return; }
  const d = new Date(); d.setFullYear(d.getFullYear() - 16); $("nascData").max = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; $("nascData").min = "1910-01-01";
  $("nascData").value = ""; abrirFolha("folhaNasc");
});
$("nascSalvar").addEventListener("click", () => {
  const v = $("nascData").value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v > $("nascData").max || v < $("nascData").min) { toast("Escolha a sua data de nascimento (a partir de 16 anos)."); return; }
  salvarDado("nascSalvar", "folhaNasc", { dataNascimento: v });
});

// ---------- senha e e-mail ----------
const erroSenha = (e) => (e?.texto ? e.texto : e?.code === "auth/wrong-password" || e?.code === "auth/invalid-credential" ? "Senha atual incorreta."
  : e?.code === "auth/weak-password" ? "A nova senha é fraca. Siga os requisitos da lista embaixo do campo."
  : e?.code === "auth/too-many-requests" ? "Muitas tentativas. Espere alguns minutos e tente de novo."
  : e?.code === "auth/email-already-in-use" ? "Esse e-mail já é usado por outra conta."
  : e?.code === "auth/invalid-email" ? "Digite um e-mail válido."
  : e?.code === "auth/requires-recent-login" ? "Por segurança, saia e entre de novo antes de trocar."
  : "Não foi possível concluir: " + erroAmigavel(e));
const usuarioAtual = () => window.firebaseAuth.currentUser;
const credencial = (senha) => authFns.EmailAuthProvider.credential(usuarioAtual().email, senha);

const dadosSenha = () => ({ nome: dados.nome, nick: dados.nickname || dados.nick, email: usuarioAtual()?.email || dados.email, telefone: dados.telefone, nascimento: dados.dataNascimento });
let regrasSenha = null;
$("cfgSenha").addEventListener("click", () => {
  const google = provedor(usuarioAtual()) === "google.com";
  $("senhaGoogle").hidden = !google; $("formSenha").hidden = google; $("senhaSalvar").hidden = google;
  ["senhaAtual", "senhaNova", "senhaConfirma"].forEach((id) => { $(id).value = ""; });
  regrasSenha = ligarSenhaForte({ campo: $("senhaNova"), lista: $("senhaRegras"), dados: dadosSenha });
  abrirFolha("folhaSenha");
});
$("senhaSalvar").addEventListener("click", async () => {
  const atual = $("senhaAtual").value, nova = $("senhaNova").value;
  if (!atual) { toast("Digite sua senha atual."); $("senhaAtual").focus(); return; }
  if (!senhaForte(nova, dadosSenha())) { regrasSenha?.mostrarFaltas(); toast(primeiroProblema(nova, dadosSenha())); $("senhaNova").focus(); return; }
  if (nova !== $("senhaConfirma").value) { toast("As senhas novas não são iguais."); $("senhaConfirma").focus(); return; }
  if (nova === atual) { toast("A nova senha precisa ser diferente da atual."); return; }
  const b = $("senhaSalvar"); b.disabled = true;
  try {
    await authFns.reauthenticateWithCredential(usuarioAtual(), credencial(atual));
    await authFns.updatePassword(usuarioAtual(), nova);
    fecharFolha("folhaSenha");
    toast("Senha alterada. Use a nova senha da próxima vez que entrar.");
  } catch (e) { toast(erroSenha(e)); }
  finally { b.disabled = false; }
});
$("senhaEsqueci").addEventListener("click", async () => {
  const email = usuarioAtual()?.email;
  if (!email) { toast("Sua conta não tem e-mail cadastrado."); return; }
  try { await emailDaConta("senha", { email }, () => authFns.sendPasswordResetEmail(window.firebaseAuth, email)); toast(`Enviamos um link para ${email} criar uma nova senha.`); }
  catch (e) { toast(erroSenha(e)); }
});

$("cfgEmailTrocar").addEventListener("click", () => {
  const google = provedor(usuarioAtual()) === "google.com";
  $("emailGoogle").hidden = !google; $("formEmail").hidden = google; $("emailSalvar").hidden = google;
  $("emailAtual").value = usuarioAtual()?.email || ""; $("emailNovo").value = ""; $("emailSenha").value = "";
  abrirFolha("folhaEmail");
});
$("emailSalvar").addEventListener("click", async () => {
  const novo = $("emailNovo").value.trim().toLowerCase(), senha = $("emailSenha").value;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novo)) { toast("Digite um e-mail válido."); $("emailNovo").focus(); return; }
  if (novo === (usuarioAtual()?.email || "").toLowerCase()) { toast("Esse já é o seu e-mail."); return; }
  if (!senha) { toast("Digite sua senha atual."); $("emailSenha").focus(); return; }
  const b = $("emailSalvar"); b.disabled = true;
  try {
    await authFns.reauthenticateWithCredential(usuarioAtual(), credencial(senha));
    await emailDaConta("trocar", { novo }, () => authFns.verifyBeforeUpdateEmail(usuarioAtual(), novo));
    fecharFolha("folhaEmail");
    toast(`Enviamos um link para ${novo}. A troca acontece quando você abrir o link (veja também o spam).`);
  } catch (e) { toast(erroSenha(e)); }
  finally { b.disabled = false; }
});

// A mesma janela "Sair da conta?" do menu e das mensagens.
$("cfgSair").addEventListener("click", () => import("./confirmar.js?v=32").then((m) => m.sairDaConta()));

// ---------- baixar meus dados (LGPD) ----------
// Relatório para ler (HTML, abre em qualquer navegador e salva em PDF) ou arquivo técnico (JSON).
function baixarArquivo(conteudo, tipo, nome) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function baixarDados(formato) {
  const b = $("cfgBaixarDados"); b.disabled = true;
  toast("Juntando seus dados... pode levar alguns segundos.");
  try {
    const m = await import("./meus-dados.js?v=10");
    const pacote = await m.juntarDados(fb, eu.uid, obterPerfil);
    const dia = new Date().toISOString().slice(0, 10);
    if (formato === "json") baixarArquivo(m.jsonDos(pacote.dados), "application/json", `meus-dados-help-floripa-${dia}.json`);
    else baixarArquivo(m.relatorioHTML(pacote, eu.uid), "text/html;charset=utf-8", `meus-dados-help-floripa-${dia}.html`);
    toast(formato === "json" ? "Pronto! O arquivo técnico foi baixado." : "Pronto! Abra o arquivo baixado para ver seus dados.");
  } catch (e) { console.error(e); toast("Não foi possível juntar os dados: " + erroAmigavel(e)); }
  finally { b.disabled = false; }
}
$("cfgBaixarDados").addEventListener("click", () => abrirOpcoes("Baixar meus dados", [
  { rotulo: "Relatório para ler", sub: "Página organizada, com fotos e conversas. Abre em qualquer navegador e salva em PDF", icone: "doc", fn: () => baixarDados("html") },
  { rotulo: "Arquivo técnico (JSON)", sub: "Os mesmos dados, para levar a outro serviço", icone: "grade", fn: () => baixarDados("json") }
]));

// ---------- desativar ----------
let desDias = 7;
$("desMotivos").replaceChildren(...MOTIVOS_DESATIVAR.map(([v, rotulo], i) => {
  const l = document.createElement("label"); l.className = "conta-op";
  const r = document.createElement("input"); r.type = "radio"; r.name = "desMotivo"; r.value = v; if (i === 0) r.checked = true;
  const t = document.createElement("span"); t.textContent = rotulo;
  l.append(r, t); return l;
}));
const dataLonga = (d) => d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
function pintarPrazo() {
  const auto = document.querySelector('input[name="desModo"]:checked').value === "automatica";
  $("desPrazo").hidden = !auto; $("desPrazoTxt").hidden = !auto;
  document.querySelectorAll("#desPrazo [data-dias]").forEach((b) => b.classList.toggle("on", Number(b.dataset.dias) === desDias));
  $("desPrazoTxt").textContent = `Sua conta volta a aparecer em ${dataLonga(new Date(Date.now() + desDias * 864e5))}.`;
}
document.querySelectorAll('input[name="desModo"]').forEach((r) => r.addEventListener("change", pintarPrazo));
$("desPrazo").addEventListener("click", (e) => { const b = e.target.closest("[data-dias]"); if (b) { desDias = Number(b.dataset.dias); pintarPrazo(); } });
$("cfgDesativar").addEventListener("click", () => { pintarPrazo(); abrirFolha("folhaDesativar"); });
$("desConfirmar").addEventListener("click", async () => {
  const motivo = document.querySelector('input[name="desMotivo"]:checked')?.value || "outro";
  const auto = document.querySelector('input[name="desModo"]:checked').value === "automatica";
  const reativarEm = auto ? new Date(Date.now() + desDias * 864e5) : null;
  const b = $("desConfirmar"); b.disabled = true;
  try {
    if (!(await reautenticar(authFns, usuarioAtual(), { titulo: "Desativar conta", texto: "Digite sua senha para confirmar a desativação." }))) return;
    toast("Desativando sua conta...");
    await desativarConta(fb, eu.uid, { motivo, detalhe: $("desDetalhe").value.trim(), reativarEm });
    await authFns.signOut(window.firebaseAuth).catch(() => {});
    await avisoHF({ titulo: "Conta desativada", icone: "check", texto: auto ? `Sua conta foi desativada. A partir de ${dataLonga(reativarEm)}, ela volta assim que você entrar. Se quiser voltar antes, é só entrar e reativar.` : "Sua conta foi desativada. Para reativar, é só entrar de novo." });
    (embutido ? window.top : window).location.href = "login.html";
  } catch (e) { console.error(e); toast(erroSenha(e)); }
  finally { b.disabled = false; }
});

// ---------- excluir (30 dias para recuperar) ----------
$("cfgExcluir").addEventListener("click", () => { $("excEntendi").checked = false; $("excConfirmar").disabled = true; abrirFolha("folhaExcluir"); });
$("excEntendi").addEventListener("change", () => { $("excConfirmar").disabled = !$("excEntendi").checked; });
$("excluirParaDesativar").addEventListener("click", () => { fecharFolha("folhaExcluir"); pintarPrazo(); abrirFolha("folhaDesativar"); });
$("excConfirmar").addEventListener("click", async () => {
  const b = $("excConfirmar"); b.disabled = true;
  try {
    if (!(await reautenticar(authFns, usuarioAtual(), { titulo: "Excluir conta", texto: "Digite sua senha para pedir a exclusão da conta." }))) return;
    toast("Agendando a exclusão...");
    await pedirExclusao(fb, eu.uid, { motivo: $("excMotivo").value.trim() });
    const quando = new Date(Date.now() + 30 * 864e5).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
    await authFns.signOut(window.firebaseAuth).catch(() => {});
    await avisoHF({ titulo: "Exclusão agendada", icone: "check", texto: `Sua conta será excluída em ${quando}. Até lá, ela fica desativada e você pode recuperá-la entrando de novo.` });
    (embutido ? window.top : window).location.href = "index.html";
  } catch (e) { console.error(e); toast(erroSenha(e)); }
  finally { b.disabled = !$("excEntendi").checked; }
});

(async function iniciar() {
  try { await iniciarRede(); }
  catch (e) {
    document.documentElement.classList.remove("so-uma"); // dentro do Mensagens a seta de voltar continua à mão
    $("cfgCarregando").textContent = "Não deu para carregar agora. Confira a internet e abra de novo.";
    toast(e.message || "Não foi possível carregar."); return;
  }
  if (!embutido) { montarBarraRede(""); pintarBarraRede(); }
  ouvirAvisos({ notificarNovos: false });
  pintarConfig();
  lerPermiteMarcar();
  $("cfgConteudo").hidden = false;
  $("cfgCarregando").hidden = true;
  aplicarTema();
  // configuracoes.html#notificacoes (Mensagens → Configurações → Escolher o que avisa): abre direto.
  // #diario, #privacidade...: a página do assunto. #editar e #endereco: o formulário.
  const h = location.hash.slice(1);
  if (h) history.replaceState(history.state, "", location.pathname + location.search);
  if (embutido) { await abrirParte((() => { try { return pai().__hfParteConta; } catch {} })() ?? h); window.__hfAbrirConta = abrirParte; }
  else if (h === "notificacoes") { irPag("notificacoes"); $("cfgNotifNavegador").click(); }
  else if (h === "endereco") abrirEndereco();
  else if (h === "editar") abrirEditar();
  else if (h) irPag(h === "diario" ? "publicacoes" : h); // com o menu por trás: a seta volta para ele
  else mostrarPag(history.state?.cfgPag || "");
  // Atalho do painel: só para quem está na equipe (as regras protegem o painel de qualquer forma). O que já se sabe deste aparelho (a mesma cópia do menu)
  // vale antes de desenhar: ele entrava depois e empurrava o resto da lista a cada vez que a página abria.
  const chEq = "hf-equipe-" + eu.uid, lerEq = () => { try { return JSON.parse(localStorage.getItem(chEq) || "null"); } catch { return null; } };
  $("cfgEquipe").hidden = lerEq()?.eh !== true;
  fb.getDoc(fb.doc(fb.db, "admins", eu.uid)).then((s) => { const eh = s.exists(); if (!eh && s.metadata.fromCache) return; $("cfgEquipe").hidden = !eh; try { const g = lerEq(); if (eh || g) localStorage.setItem(chEq, JSON.stringify({ ...(g || {}), eh, ehEm: Date.now() })); } catch {} }).catch(() => {});
  if (!embutido && !location.search) {
    telaApp = ligarTelaNativa({
      nome: "config", topo: () => document.querySelector("header.topo"), pronta: () => !$("cfgConteudo").hidden, menuDaPagina: (t, ops, nota) => abrirOpcoes(t, ops, nota),
      blocos: () => [...(pagAtual ? document.querySelector(`.cfgv-pag[data-pag="${pagAtual}"]`) : $("cfgvInicio")).children],
    });
    window.__hfTelaPronta = true;
  }
  if (ehApp()) { $("linhaSonsCfg").hidden = true; $("cfgAjusteAndroid").hidden = false; } // no app, o som é o da notificação do Android
})();
