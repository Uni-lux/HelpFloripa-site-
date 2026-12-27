// Sugestões no meio do Diário (como no Instagram), Explorar sem "Ativos recentemente" e "Online agora" no Mensagens
// (como o chat do antigo Facebook) (10/11/2026, pedido do dono).
// Uso: node seed.mjs && node t-sugestoes-online.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const foto = (n) => "data:image/jpeg;base64," + readFileSync(`saida/fotos-pub/${n}.jpg`).toString("base64");
const min = (m) => Timestamp.fromMillis(Date.now() - m * 60000);
// Ana segue só o Bruno; Dani e Edu online, Fabi escondeu o online (null), Gui e Helê fora há 2 dias.
for (const d of (await db.collection("relacoes").where("seguidorId", "==", U.ana).get()).docs) await d.ref.delete();
await db.doc(`relacoes/${U.ana}_${U.bruno}`).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: min(999) });
await db.doc(`relacoes/${U.dani}_${U.ana}`).set({ tipo: "seguir", seguidorId: U.dani, alvoId: U.ana, criadoEm: min(999) });
const on = { [U.bruno]: min(1), [U.dani]: min(2), [U.edu]: min(3), [U.fabi]: null, [U.gui]: min(2880), [U.hele]: min(2880) };
for (const [u, t] of Object.entries(on)) await db.doc(`perfis_publicos/${u}`).set({ ultimoAcesso: t }, { merge: true });
// conversa da Ana com o Edu (contato pela conversa, sem seguir)
const convEdu = [U.ana, U.edu].sort().join("_");
await db.doc(`conversas/${convEdu}`).set({ participantes: [U.ana, U.edu].sort(), ultimaMensagem: "Até amanhã!", ultimaMensagemRemetenteId: U.edu, atualizadoEm: min(30) });
// publicações para o Diário ter mais de 4
for (const d of (await db.collection("diario").where("tags", "array-contains", "sugexp").get()).docs) await d.ref.delete();
const fotos = ["praia", "montanha", "ponte", "cozinha", "praia", "montanha"];
for (let i = 0; i < 6; i++) await db.doc(`diario/sg${i}`).set({ autorId: [U.bruno, U.gui, U.hele, U.fabi, U.edu, U.dani][i], nome: "Pessoa " + i, tipo: "foto", texto: `Publicação ${i} #sugexp`, tags: ["sugexp"], mediaUrl: foto(fotos[i]), mediaTipo: "image", criadoEm: min(10 + i * 7) });

const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "feed.html");
if (process.env.CLARO !== "1") await p.emulateMedia({ colorScheme: "dark" });
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.evaluate(() => { try { localStorage.removeItem("hf-sug-dispensados"); } catch {} });
// 1) Diário: bloco de sugestões depois da 4ª publicação
await p.waitForSelector(".feed-sug:not([hidden]) .sug-cartao, .feed-sug:not([hidden]) .sug-linha", { timeout: 30000 });
const antes = await p.evaluate(() => { const b = document.querySelector(".feed-sug"); let n = 0; for (let x = b.previousElementSibling; x; x = x.previousElementSibling) if (!x.matches(".feed-em-dia")) n++; return n; }); console.log(await p.evaluate(() => [...document.querySelector("#listaFeed").children].map((x) => x.className.split(" ")[0]).join(",")));
ok(antes >= 4, "sugestões entram depois da 4ª publicação (" + antes + " antes)");
const nomes = await p.locator(".feed-sug .sug-nome").allTextContents();
ok(!nomes.some((n) => /Bruno/.test(n)), "quem você já segue não é sugerido");
ok(await p.locator(".feed-sug .sug-motivo.segue").count() >= 1, "motivo 'Segue você' (Dani)");
ok(await p.locator(".feed-sug .sug-on").count() >= 1, "bolinha verde em quem está online");
await p.locator(".feed-sug").scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
await p.screenshot({ path: "saida/so-01-diario-sugestoes.png" });
const n0 = await p.locator(".feed-sug .sug-cartao, .feed-sug .sug-linha").count();
await p.locator(".feed-sug .sug-tirar").first().click(); await p.waitForTimeout(400);
ok(await p.locator(".feed-sug .sug-cartao, .feed-sug .sug-linha").count() === n0 - 1, "X tira a sugestão");
// 2) Explorar: sem "Ativos recentemente" e sem sugestões (ficam só no Diário, 12/11/2026)
await p.evaluate(() => window.__hfMostrarTopo?.()); await p.waitForTimeout(300);
await p.goto("http://127.0.0.1:5057/feed.html?aba=explorar"); await p.waitForTimeout(4000);
ok(await p.locator("#titPessoas").isHidden() && await p.locator("#listaPessoas").isHidden(), "Explorar sem 'Ativos recentemente'");
ok(!(await p.locator("#painelExplorar").textContent()).includes("Ativos recentemente"), "texto 'Ativos recentemente' sumiu");
ok(await p.locator("#painelExplorar .sug-cartao, #painelExplorar .sug-linha").count() === 0, "Explorar sem sugestões (ficam no Diário)");
await p.locator("#btnBuscaExp").click(); await p.locator("#buscaPessoas").fill("ed"); await p.waitForTimeout(1500);
ok(await p.locator("#expBusca").isVisible() && await p.locator("#listaPessoas .linha").count() >= 1, "busca mostra os resultados");
await p.locator("#buscaPessoas").fill(""); await p.waitForTimeout(500);
// 3) Mensagens: a lista de conversas só com a bolinha verde; o "Online agora" fica no "+" (Nova conversa)
await p.goto("http://127.0.0.1:5057/mensagens.html");
await p.waitForSelector(".conv-item.on", { timeout: 25000 });
ok(await p.locator("#listaConversas .online-agora, .side > .online-agora:not([hidden])").count() === 0, "a lista de conversas não tem a fileira Online agora");
ok(await p.locator(".conv-item.on").count() >= 1, "bolinha verde na conversa de quem está online");
await p.screenshot({ path: "saida/so-03-mensagens-lista.png" });
await p.locator("#btnNovaConversa").click();
// A fileira "Online agora" saiu (16/11/2026): lista única, online primeiro com a bolinha verde e "N online".
await p.waitForSelector("#painelNova #listaPessoas .pes-item.on", { timeout: 15000 }); await p.waitForTimeout(800);
ok(await p.locator("#painelNova #onlineAgora:not([hidden])").count() === 0, "Nova conversa sem a fileira separada");
const linhas = await p.locator("#listaPessoas .pes-item").evaluateAll((els) => els.map((e) => ({ on: e.classList.contains("on"), nome: e.querySelector(".conv-nome").textContent })));
const nOn = linhas.filter((x) => x.on).length, primeiroOff = linhas.findIndex((x) => !x.on);
ok(nOn >= 2 && (primeiroOff === -1 || primeiroOff === nOn), "online primeiro → " + linhas.map((x) => (x.on ? "●" : "") + x.nome).join(", "));
ok(/^(Eduardo|Bruno)/.test(linhas[0].nome), "os seus contatos online vêm antes → " + linhas[0].nome);
const onNomes = linhas.filter((x) => x.on).map((x) => x.nome);
ok(onNomes.some((x) => /Dani/.test(x)) && !onNomes.some((x) => /Fabi|Gui|Hel/.test(x)), "online de todo o site; quem escondeu ou saiu há 2 dias não aparece como online");
ok((await p.locator("#listaPessoas .pes-secao").textContent()).includes(`${nOn} online`), "título com o número de online");
await p.screenshot({ path: "saida/so-04-nova-conversa.png" });
await p.locator("#listaPessoas .pes-item", { hasText: "Eduardo" }).first().click();
await p.waitForTimeout(1500);
ok(/Edu/.test(await p.locator("#topNome").textContent()), "tocar abre a conversa");
ok(!erros.length, "sem erros" + (erros.length ? ": " + erros.join(" | ") : ""));
await A.browser.close(); process.exit();
