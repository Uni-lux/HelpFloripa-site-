// Perfil público pelo servidor na TELA: cadastro completo pela página (perfil + @ criados pela função "perfil"),
// @ já usado por outra pessoa (a conta não fica pela metade), e no Editar perfil a troca do @ (o antigo é liberado)
// junto com o nome, a bio e a cidade.
// Uso: FUNCOES=1 ./emulador.sh, servidor-csp.mjs e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
import { navegador, BASE, USUARIOS, garantirImagem } from "./nav.mjs";
garantirImagem("saida/capa-teste.jpg");
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
initializeApp({ projectId: "demo-hf" });
const db = getFirestore();
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const marca = Date.now().toString(36).slice(-6);
const SENHA = "Faro!Lua_7391";
const escolherCidade = async (p, raiz, uf, digitar) => { await p.selectOption(`${raiz} select`, uf); await p.waitForTimeout(400); await p.locator(`${raiz} input[role=combobox]`).fill(digitar); await p.waitForTimeout(300); await p.locator(`${raiz} .hf-end-lista li`).first().click(); };
const erros = [];

async function cadastrar(nick, email) {
  const { browser, ctx } = await navegador({ mobile: true });
  const p = await ctx.newPage(); p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(BASE + "cadastre-se.html");
  await p.waitForSelector("#cadLocal select", { state: "attached" });
  // Cadastro em 3 passos (15/12/2026): Sobre você → Contato e cidade → Senha.
  await p.fill("#nome", "Teresa Lopes"); await p.fill("#nick", nick); await p.dispatchEvent("#nick", "input");
  await p.evaluate(() => { const i = document.getElementById("nascimento"); i.value = "1990-05-01"; i.dispatchEvent(new Event("input", { bubbles: true })); });
  await p.waitForFunction(() => /disponível|em uso/.test(document.getElementById("nickStatus").textContent), null, { timeout: 10000 }).catch(() => {});
  await p.click("#continuar"); await p.waitForSelector("#email", { state: "visible" });
  await p.fill("#email", email); await p.fill("#telefone", "48999990000");
  await escolherCidade(p, "#cadLocal", "SC", "florian");
  await p.click("#continuar"); await p.waitForSelector("#senha", { state: "visible" });
  await p.fill("#senha", SENHA); await p.fill("#confirmar", SENHA);
  await p.click(".cad-termos .ct-caixa"); await p.waitForTimeout(600);
  return { browser, p };
}

console.log("Cadastro pela página");
const NICK = "teresa" + marca, EMAIL = `teresa${marca}@teste.com`;
let { browser, p } = await cadastrar(NICK, EMAIL);
await p.click("#criar");
await p.waitForURL(/verificar-email/, { timeout: 25000 }).catch(() => {});
const uid = (await getAuth().getUserByEmail(EMAIL).catch(() => null))?.uid;
const pub = uid ? (await db.doc(`perfis_publicos/${uid}`).get()).data() : null;
ok(!!uid && /verificar-email/.test(p.url()), "conta criada e vai para confirmar o e-mail");
ok(pub?.nome === "Teresa Lopes" && pub.nickname === NICK && pub.uf === "SC" && pub.cidadeIbge === 4205407 && pub.busca?.includes(NICK), "perfil público criado pelo servidor (nome, @, cidade, busca)");
ok((await db.doc(`nicknames/${NICK}`).get()).get("uid") === uid, "@ reservado");
ok((await db.doc(`usuarios/${uid}`).get()).get("nickname") === NICK, "conta com o @");
await browser.close();

console.log("@ escolhido por outra pessoa no meio do cadastro");
const NICK2 = "ocupado" + marca, EMAIL2 = `outra${marca}@teste.com`;
({ browser, p } = await cadastrar(NICK2, EMAIL2));
await db.doc(`nicknames/${NICK2}`).set({ uid: USUARIOS.bruno }); // alguém pegou depois da conferência da tela
await p.click("#criar"); await p.waitForTimeout(6000);
const aviso = (await p.textContent("#avisoCadastro")).trim();
ok(/acabou de ser escolhido/.test(aviso), `aviso do @ ocupado ("${aviso.slice(0, 70)}")`);
ok(!(await getAuth().getUserByEmail(EMAIL2).catch(() => null)), "a conta de login é desfeita");
await db.doc(`nicknames/${NICK2}`).delete();
await browser.close();

console.log("Editar perfil: troca do @, nome, bio e cidade");
await getAuth().updateUser(uid, { emailVerified: true });
({ browser } = await navegador({ mobile: true }));
const ctx = browser.contexts()[0];
p = await ctx.newPage(); p.on("pageerror", (e) => erros.push(e.message));
await p.goto(BASE + "login.html");
await p.waitForFunction(() => !!window.__login, null, { timeout: 20000 });
await p.evaluate(([e, s]) => window.__login(e, s), [EMAIL, SENHA]);
await p.goto(BASE + "usuarios.html?acao=editar");
await p.waitForSelector("#edLocal select", { timeout: 25000 }); await p.waitForTimeout(1500);
const NICK3 = "teresa2" + marca;
await p.fill("#edNome", "Teresa Lopes Silva"); await p.fill("#edBio", "Costureira em Floripa");
await p.fill("#edUsuario", NICK3); await p.dispatchEvent("#edUsuario", "input"); await p.waitForTimeout(1500);
await escolherCidade(p, "#edLocal", "SC", "sao jo");
await p.setInputFiles("#edArquivoFoto", "saida/capa-teste.jpg");
await p.waitForSelector(".hfe-btn.pri", { timeout: 10000 }); await p.waitForTimeout(600);
await p.click(".hfe-btn.pri"); await p.waitForTimeout(1200);
await p.click("#edSalvar"); await p.waitForTimeout(4000);
const pub2 = (await db.doc(`perfis_publicos/${uid}`).get()).data();
ok(pub2.nickname === NICK3 && pub2.nome === "Teresa Lopes Silva" && pub2.bio === "Costureira em Floripa" && pub2.cidadeIbge === 4216602, "perfil público com o @ novo, nome, bio e cidade");
ok(/^data:image\/jpeg;base64,/.test(pub2.fotoPerfil || "") && (await db.doc(`usuarios/${uid}`).get()).get("fotoPerfil") === pub2.fotoPerfil, "foto de perfil nova no perfil público e na conta");
ok(pub2.busca.includes("silva") && pub2.busca.includes(NICK3) && !pub2.busca.includes(NICK), "busca com o nome e o @ novos");
ok((await db.doc(`nicknames/${NICK3}`).get()).get("uid") === uid && !(await db.doc(`nicknames/${NICK}`).get()).exists, "@ novo reservado e o antigo liberado");
ok((await db.doc(`usuarios/${uid}`).get()).get("nickname") === NICK3, "conta com o @ novo");
const toast = await p.evaluate(() => document.querySelector(".toast")?.textContent || "");
ok(/Perfil atualizado/.test(toast), `aviso "Perfil atualizado" (${toast.slice(0, 50)})`);
await browser.close();
ok(!erros.length, "sem erro nas páginas" + (erros.length ? ": " + erros.join(" | ") : ""));

// Limpeza
await db.doc(`nicknames/${NICK3}`).delete(); await db.doc(`perfis_publicos/${uid}`).delete(); await db.doc(`usuarios/${uid}`).delete(); await getAuth().deleteUser(uid);
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
