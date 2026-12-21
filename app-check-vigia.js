// =====================================================
// Vigia do App Check (13/12/2026). Sem dependências do rede.js. Ligado pelo firebase.js.
// Ao abrir a página, pede a prova do site (Fraud Defense, invisível). Se NÃO conseguir:
//  1) avisa o servidor (função appCheckFalha, uma vez por sessão e motivo) → o painel mostra quantas falhas houve;
//  2) só se o "Exigir" já estiver ligado (o banco recusa uma leitura que todo mundo pode fazer, ou APP_CHECK_EXIGIDO no
//     firebase.js): recarrega a página UMA vez sozinho e, se ainda falhar, mostra "Atualize o app" em vez de uma tela vazia.
// Com o Exigir desligado, a pessoa não percebe nada (só o aviso para a equipe).
// Testes: window.__hfTesteAppCheck = { falhar: "codigo" | "", exigido: true|false } simula sem o Google.
// =====================================================
const K_RECARGA = "hf-ac-recarregou";
const K_RELATADO = "hf-ac-relatado";
const VERSAO_FB = "10.12.2";
const sessao = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
  del: (k) => { try { sessionStorage.removeItem(k); } catch {} },
};
const codigo = (e) => String(e?.code || e?.name || "outro").toLowerCase().replace(/^appcheck\//, "").replace(/[^a-z0-9-]/g, "-").slice(0, 40) || "outro";
const pagina = () => (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
const comoApp = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } };

// Pede a prova (no máximo 20 s). Devolve "" quando deu certo ou o código do motivo.
async function provar(appCheck) {
  try {
    const { getToken } = await import(`https://www.gstatic.com/firebasejs/${VERSAO_FB}/firebase-app-check.js`);
    const r = await Promise.race([getToken(appCheck, false), new Promise((_, nao) => setTimeout(() => nao({ code: "tempo" }), 20000))]);
    return r?.token ? "" : "sem-token";
  } catch (e) { return codigo(e); }
}

// O Exigir está ligado no banco? Um @ qualquer pode ser lido por todo mundo (até sem login): se o servidor recusa, é o App Check.
async function bancoExige(db) {
  if (!db) return false;
  try {
    const fs = await import(`https://www.gstatic.com/firebasejs/${VERSAO_FB}/firebase-firestore.js`);
    await fs.getDocFromServer(fs.doc(db, "nicknames", "__teste_app_check"));
    return false;
  } catch (e) { return /permission/.test(String(e?.code || "")); }
}

function relatar(motivo) {
  const ja = (sessao.get(K_RELATADO) || "").split(",");
  if (ja.includes(motivo)) return;
  sessao.set(K_RELATADO, [...ja.filter(Boolean), motivo].join(","));
  setTimeout(() => {
    import("./funcoes.js?v=9")
      .then((m) => m.chamarFuncao("appCheckFalha", "anotar", { motivo, pagina: pagina(), app: comoApp() }, 15000))
      .catch(() => {});
  }, 2500);
}

function recarregar() {
  let alvo = window;
  try { if (window.top !== window && window.top.location.origin === location.origin) alvo = window.top; } catch {}
  alvo.location.reload();
}

function mostrarAviso() {
  if (document.getElementById("hfAcAviso")) return;
  const css = document.createElement("style");
  css.textContent = `#hfAcAviso{position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-width:460px;margin:0 auto;
    background:#111;color:#fff;border:1px solid rgba(0,173,238,.55);border-radius:16px;padding:14px 14px 12px;box-shadow:0 12px 40px rgba(0,0,0,.55);
    font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
    #hfAcAviso strong{display:block;font-size:15px;margin-bottom:4px}
    #hfAcAviso p{margin:0 0 12px;color:#c9d3da}
    #hfAcAviso .hfac-bts{display:flex;gap:8px;justify-content:flex-end}
    #hfAcAviso button{min-height:40px;padding:0 16px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;font:inherit;font-weight:600;cursor:pointer}
    #hfAcAviso button.pri{background:#00ADEE;border-color:#00ADEE;color:#001018}
    #hfAcAviso button.pri:hover{background:#0087C2}`;
  const a = document.createElement("div");
  a.id = "hfAcAviso"; a.setAttribute("role", "alertdialog"); a.setAttribute("aria-live", "assertive"); a.setAttribute("data-sem-voltar", "");
  a.innerHTML = `<strong>Atualize o app para continuar</strong>
    <p>Não conseguimos confirmar este aparelho com o Help Floripa. Toque em <b>Atualizar</b>. Se usa bloqueador de anúncios
    ou um navegador que bloqueia o reCAPTCHA, libere o helpfloripa.com.br.</p>
    <div class="hfac-bts"><button type="button" data-ac="fechar">Agora não</button><button type="button" class="pri" data-ac="atualizar">Atualizar</button></div>`;
  a.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ac === "atualizar") recarregar(); else a.remove();
  });
  document.head.appendChild(css);
  (document.body || document.documentElement).appendChild(a);
}

export async function vigiarAppCheck(appCheck, { db, exigido = false } = {}) {
  const teste = window.__hfTesteAppCheck || null;
  if (!appCheck && !teste) return;
  if (navigator.onLine === false) return; // sem internet não é falha do App Check
  const motivo = teste ? (teste.falhar || "") : await provar(appCheck);
  if (!motivo) { sessao.del(K_RECARGA); document.getElementById("hfAcAviso")?.remove(); return; }
  if (navigator.onLine === false) return;
  console.warn("[App Check] sem a prova do site:", motivo);
  relatar(motivo);
  const exige = teste && "exigido" in teste ? !!teste.exigido : (exigido || (await bancoExige(db)));
  if (!exige) return;
  if (!sessao.get(K_RECARGA)) { sessao.set(K_RECARGA, String(Date.now())); setTimeout(recarregar, 800); return; }
  mostrarAviso();
}
