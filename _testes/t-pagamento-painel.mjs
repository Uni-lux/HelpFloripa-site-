// Painel → Planos → "A resolver": pagamento que caiu e não ligou plano aparece para os donos, com o motivo, e some da fila
// quando resolvido. Uso: FUNCOES=1 ./emulador.sh; node seed.mjs && node t-pagamento-painel.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
let falhas = 0; const ok = (c, m) => { console.log(c ? "  ✔" : "  ✘", m); if (!c) falhas++; };
const oc = (motivo, valor) => ({ motivo, valor, moeda: "BRL", meio: "pix", em: Timestamp.now(), situacao: "aberta" });
const ref = db.doc("planos_pedidos/pedPainelOc1");
await ref.set({ uid: U.bruno, nome: "Bruno", email: "bruno@teste.com", plano: "plus", meses: 1, valor: 29.9, txid: "HFOC", status: "cancelado", criadoEm: Timestamp.now(), ocorrencias: { 9001: oc("encerrado", 29.9), 9002: oc("valor", 10) } });
const { browser, ctx } = await navegador({ mobile: true });
const a = await entrar(ctx, "admin", "admin.html#planos");
await a.waitForSelector(".ad-chip", { timeout: 30000 }); const chip = a.locator(".ad-chip", { hasText: "A resolver" });
await chip.waitFor({ timeout: 15000 });
ok(/\(2\)/.test(await chip.textContent()) && (await a.textContent(".ad-kpis")).includes("Pagamentos a resolver"), "aba A resolver (2) e o número em destaque");
await chip.click();
const c = a.locator("[data-item='ocorrencia:9001']"), t = await c.textContent();
ok(t.includes("Pago depois de cancelado") && t.includes("29,90") && t.includes("9001"), "cartão: motivo, valor e número do pagamento no Mercado Pago");
await a.screenshot({ path: "saida/oc-painel.png" });
await c.locator(".ad-bt", { hasText: "Já devolvi" }).click(); await a.locator(".ad-modal button[type=submit], .ad-modal .pri").last().click();
await a.waitForFunction(() => /A resolver \(1\)/.test(document.querySelector("#principal")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
ok((await ref.get()).get("ocorrencias")["9001"].situacao === "devolvida" && /A resolver \(1\)/.test(await a.textContent("#principal")), "devolvido: gravado e a fila desce para 1");
ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "cabe na tela do celular");
await browser.close(); await ref.delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
