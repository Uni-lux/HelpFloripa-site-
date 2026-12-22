// Função aberta appCheckFalha: limite por endereço e teto do dia (auditoria de 21/12/2026). Uso: FUNCOES=1 ./emulador.sh
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "../functions/node_modules/firebase-admin/lib/app/index.js"; import { getFirestore, FieldValue } from "../functions/node_modules/firebase-admin/lib/firestore/index.js";
import { anotarFalha, podeAnotar, POR_ENDERECO, JANELA_MS, MAX_ENDERECOS, TETO_DIA, diaBrasilia } from "../functions/appcheck-falhas.js";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
let falhas = 0; const ok = (c, m) => { console.log(c ? "  ✔" : "  ✘", m); if (!c) falhas++; };
const ref = db.doc(`servidor_appcheck/${diaBrasilia()}`), total = async () => (await ref.get()).get("total") || 0;
await ref.delete();
const chamar = () => fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/appCheckFalha", { method: "POST", headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.77" }, body: JSON.stringify({ data: { acao: "anotar", motivo: "tempo", pagina: "ajuda" } }) });
const rs = []; for (let i = 0; i < 45; i++) rs.push(await chamar()); // uma por vez: o emulador abre um processo para cada chamada simultânea
ok(rs.every((r) => r.ok), "45 chamadas do mesmo endereço: todas respondem sem erro");
const n = await total(); ok(n > 0 && n <= 2 * POR_ENDERECO, `mas só até ${2 * POR_ENDERECO} são gravadas: ${POR_ENDERECO} em cada uma das 2 cópias da função (${n})`);
const t0 = 1e12; let c = 0; for (let i = 0; i < 50; i++) if (podeAnotar("198.51.100.1", t0)) c++;
ok(c === POR_ENDERECO && podeAnotar("198.51.100.2", t0) && podeAnotar("198.51.100.1", t0 + JANELA_MS), "outro endereço não é afetado; passada a janela, volta a valer");
for (let i = 0; i < MAX_ENDERECOS + 10; i++) podeAnotar("x" + i, t0 + JANELA_MS);
ok(!podeAnotar("novo", t0 + JANELA_MS) && podeAnotar("novo", t0 + 3 * JANELA_MS), "milhares de endereços: para de anotar e a memória não cresce sem fim");
await ref.set({ total: TETO_DIA });
await anotarFalha(db, FieldValue, null, { motivo: "tempo" }, "192.0.2.9");
ok(await total() === TETO_DIA, `teto do dia (${TETO_DIA}): nada mais é gravado`);
await ref.delete();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
