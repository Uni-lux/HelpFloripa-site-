// App Check nas funções (functions/index.js conferirApp): "nao" deixa tudo passar, "anotar" deixa passar e registra,
// "exigir" recusa quem chega sem a prova do site — menos o Help, que nunca é recusado. E o site sem chave continua igual.
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
process.env.GCLOUD_PROJECT ||= "demo-hf";
process.env.FUNCTIONS_EMULATOR = "true";
import { readFileSync } from "node:fs";
const { conferirApp } = await import("../functions/index.js");
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const recusa = (fn) => { try { fn(); return null; } catch (e) { return e; } };
const sem = { data: { acao: "salvar" }, auth: { uid: "u1" } }, com = { ...sem, app: { appId: "x" } };
ok(!recusa(() => conferirApp("perfil", sem, "nao")), "modo nao: sem a prova passa");
ok(!recusa(() => conferirApp("perfil", sem, "anotar")), "modo anotar: sem a prova passa (só registra)");
const e = recusa(() => conferirApp("perfil", sem, "exigir"));
ok(e?.code === "failed-precondition" && /Recarregue/.test(e.message), "modo exigir: sem a prova é recusado com aviso em português");
ok(!recusa(() => conferirApp("perfil", com, "exigir")), "modo exigir: com a prova passa");
ok(!recusa(() => conferirApp("help", sem, "exigir")), "Help nunca é recusado (emergência)");
const env = readFileSync(new URL("../functions/.env", import.meta.url), "utf8");
ok(/^APP_CHECK=anotar$/m.test(env), "functions/.env começa em anotar (só registra no log, ninguém é recusado)");
const fb = readFileSync(new URL("../firebase.js", import.meta.url), "utf8");
ok(/const CHAVE_APP_CHECK = "6L[^"]+";/.test(fb) && /ReCaptchaEnterpriseProvider\(CHAVE_APP_CHECK\)/.test(fb), "firebase.js liga o App Check com o Fraud Defense (chave do site colada)");
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
