// Perfil público e @ pelo servidor (functions/perfil.js, função "perfil"): criar no cadastro (nome e @ obrigatórios,
// @ ocupado recusado), trocar o @ (o novo é reservado e o antigo liberado juntos), palavras da busca, nome, bio, local
// (estado e código do IBGE), fotos (só do site), privacidade do social, duo, atendimento (o tempo de resposta não vem
// do site) e desativar/reativar a conta (quem está suspenso não mexe).
// Uso: FUNCOES=1 ./emulador.sh (porta 5001). Cria duas contas novas (não mexe nas do seed).
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const marca = Date.now().toString(36);
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  const cred = await createUserWithEmailAndPassword(a, `${k}-${marca}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const fn = httpsCallable(f, "perfil", { timeout: 120000 });
  const chamar = async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
  chamar.uid = cred.user.uid;
  return chamar;
}
const [p1, p2] = await Promise.all(["pf1", "pf2"].map(cliente));
const pub = async (uid) => (await db.doc(`perfis_publicos/${uid}`).get()).data();
const nickDe = async (n) => (await db.doc(`nicknames/${n}`).get());
const N1 = "pf1_" + marca.slice(-6), N2 = "pf2_" + marca.slice(-6), N3 = "pf1b_" + marca.slice(-6);
const salvar = (c, d) => c("salvar", d);

console.log("Criar (cadastro)");
let r = await salvar(p1, { nome: "Paula Fernandes" });
ok(!r.ok && /@usuário/.test(r.msg), "criar sem @ é recusado");
r = await salvar(p1, { nome: "P", nickname: N1 }); ok(!r.ok && /nome/.test(r.msg), "nome curto demais é recusado");
r = await salvar(p1, { nome: "Lia <img src=x onerror=alert(1)> Duarte", nickname: N1 }); ok(!r.ok && r.code === "functions/invalid-argument" && /sinais/.test(r.msg) && !(await nickDe(N1)).exists, "nome com código (< > { }) é recusado e o @ não fica reservado");
r = await salvar(p1, { nome: "Paula Fernandes", nickname: "Com Espaço" }); ok(!r.ok && /@/.test(r.msg), "@ com espaço é recusado");
r = await salvar(p1, { nome: "Paula Fernandes", nickname: N1, cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, fotoPerfil: "" });
let p = await pub(p1.uid);
ok(r.ok && p?.nome === "Paula Fernandes" && p.nickname === N1 && p.uf === "SC" && p.cidadeIbge === 4205407 && p.criadoEm && p.atualizadoEm, "perfil criado com nome, @, estado e cidade");
ok(JSON.stringify(p.busca) === JSON.stringify(["paula", "fernandes", N1]), "palavras da busca calculadas pelo servidor");
ok((await nickDe(N1)).get("uid") === p1.uid, "@ reservado para a conta");
r = await salvar(p2, { nome: "Pedro Fontes", nickname: N1 }); ok(!r.ok && r.code === "functions/already-exists" && /em uso/.test(r.msg), "@ de outra pessoa é recusado");
ok(!(await db.doc(`perfis_publicos/${p2.uid}`).get()).exists, "e o perfil da outra pessoa não é criado");
r = await salvar(p2, { nome: "Pedro Fontes", nickname: N2 }); ok(r.ok, "a outra pessoa cria com outro @");

console.log("Trocar o @");
r = await salvar(p1, { nickname: N3 }); p = await pub(p1.uid);
ok(r.ok && p.nickname === N3 && (await nickDe(N3)).get("uid") === p1.uid && !(await nickDe(N1)).exists, "o novo @ é reservado e o antigo liberado juntos");
ok(p.busca.includes(N3) && !p.busca.includes(N1), "a busca acompanha o @ novo");
r = await salvar(p1, { nickname: N2 }); ok(!r.ok && /em uso/.test(r.msg), "não pega o @ de outra pessoa");
ok((await pub(p1.uid)).nickname === N3 && (await nickDe(N2)).get("uid") === p2.uid, "e nada muda");

console.log("Nome, bio e local");
r = await salvar(p1, { nome: "Paula Fernandes Lima", bio: "Linha 1\n\n\n\nLinha 2" }); p = await pub(p1.uid);
ok(r.ok && p.nome === "Paula Fernandes Lima" && p.bio === "Linha 1\n\nLinha 2" && p.busca.includes("lima"), "nome e bio (quebras de linha guardadas, no máximo 2)");
r = await salvar(p1, { bio: "x".repeat(900) }); ok(r.ok && (await pub(p1.uid)).bio.length === 400, "bio cortada em 400");
r = await salvar(p1, { uf: "XX" }); ok(!r.ok && /Estado/.test(r.msg), "estado inexistente é recusado");
r = await salvar(p1, { uf: "SC", cidadeIbge: 3550308 }); ok(!r.ok && /estado/.test(r.msg), "cidade de outro estado é recusada");
r = await salvar(p1, { cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308 }); p = await pub(p1.uid);
ok(r.ok && p.uf === "SP" && p.cidadeIbge === 3550308 && p.cidade === "São Paulo", "muda para São Paulo");
r = await salvar(p1, { cidade: "", uf: "", cidadeIbge: null }); p = await pub(p1.uid);
ok(r.ok && p.uf === "" && p.cidadeIbge === null, "limpa o local");

console.log("Fotos");
const JPG = "data:image/jpeg;base64,/9j/4AAQ" + "A".repeat(100);
r = await salvar(p1, { fotoPerfil: JPG }); ok(r.ok && (await pub(p1.uid)).fotoPerfil === JPG, "foto do site (data:image) aceita");
r = await salvar(p1, { fotoPerfil: "https://exemplo.com/foto.jpg" }); ok(!r.ok && /não veio/.test(r.msg), "foto de outro site é recusada");
const st = (pasta, uid) => `https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/${pasta}%2F${uid}_abc.jpg?alt=media&token=1`;
r = await salvar(p1, { fotoCapa: st("fotosCapa", p1.uid) }); ok(r.ok && (await pub(p1.uid)).fotoCapa === st("fotosCapa", p1.uid), "capa na própria pasta do Storage aceita");
r = await salvar(p1, { fotoPerfil: st("fotosPerfil", p2.uid) }); ok(!r.ok, "foto da pasta de OUTRA pessoa é recusada");
r = await salvar(p1, { fotoPerfil: "data:image/jpeg;base64," + "A".repeat(910000) }); ok(!r.ok && /grande/.test(r.msg), "foto grande demais é recusada");
await db.doc(`perfis_publicos/${p1.uid}`).set({ fotoPerfil: "http://antiga.com/f.jpg" }, { merge: true });
r = await salvar(p1, { fotoPerfil: "http://antiga.com/f.jpg", bio: "Oi" }); ok(r.ok, "foto antiga que não mudou não trava a edição");

console.log("Privacidade, duo e atendimento");
r = await salvar(p1, { socialVisibilidade: "qualquer" }); ok(!r.ok, "privacidade estranha é recusada");
r = await salvar(p1, { socialVisibilidade: "amigos", duoCapa: "gaveta" }); p = await pub(p1.uid);
ok(r.ok && p.socialVisibilidade === "amigos" && p.duoCapa === "gaveta", "privacidade do social e duo");
r = await salvar(p1, { duoCapa: "piscando" }); ok(!r.ok, "duo estranho é recusado");
await db.doc(`perfis_publicos/${p1.uid}`).set({ atendimento: { resposta: { media: 12, n: 30 } } }, { merge: true });
const volta = Date.now() + 5 * 864e5;
r = await salvar(p1, { atendimento: { horario: { dias: [1, 2, 3, 4, 5], inicio: "08:00", fim: "18:00" }, semana: ["", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-17:00", ""], almoco: "12:00-13:00", ausente: true, mensagem: "Férias", volta, resposta: { media: 0, n: 999 } } });
p = await pub(p1.uid);
ok(r.ok && p.atendimento.semana[1] === "08:00-18:00" && p.atendimento.almoco === "12:00-13:00" && p.atendimento.ausente === true && p.atendimento.volta instanceof Timestamp && Math.abs(p.atendimento.volta.toMillis() - volta) < 1000, "atendimento completo (data de volta vira data)");
ok(p.atendimento.resposta?.media === 12 && p.atendimento.resposta.n === 30, "o tempo de resposta não vem do site (fica o de antes)");
r = await salvar(p1, { atendimento: { semana: ["", "25:00-26:00", "", "", "", "", ""] } }); ok(!r.ok && /semana/.test(r.msg), "hora inválida é recusada");
r = await salvar(p1, { atendimento: { semana: ["", "", "", "", "", "", "", ""] } }); ok(!r.ok, "semana com 8 dias é recusada");
r = await salvar(p1, { atendimento: { almoco: "12h-13h" } }); ok(!r.ok, "almoço fora do formato é recusado");
r = await salvar(p1, { atendimento: { volta: Date.now() + 900 * 864e5 } }); ok(!r.ok && /volta/.test(r.msg), "volta daqui a mais de 1 ano é recusada");
r = await salvar(p1, {}); ok(r.ok && r.mudou === false, "nada mudou = nada gravado");

console.log("Desativar e reativar");
const ate = Date.now() + 3 * 864e5;
r = await p1("desativar", { ate }); p = await pub(p1.uid);
ok(r.ok && Math.abs(p.desativadaAte.toMillis() - ate) < 1000 && p.ultimoAcesso === null, "desativada até a data (online escondido)");
r = await p1("desativar", { ate: Date.now() - 1000 }); ok(!r.ok, "data no passado é recusada");
await db.doc(`sancoes/${p1.uid}`).set({ tipo: "suspensao", ate: Timestamp.fromMillis(Date.now() + 864e5) });
r = await p1("desativar", { ate: null }); ok(!r.ok && /suspensa/.test(r.msg), "suspensa pela equipe não reativa sozinha");
await db.doc(`sancoes/${p1.uid}`).delete();
r = await p1("desativar", { ate: null }); ok(r.ok && (await pub(p1.uid)).desativadaAte === null, "reativa");
r = await p1("voar"); ok(!r.ok, "ação desconhecida é recusada");

// Limpeza
for (const c of [p1, p2]) { const d = await pub(c.uid); if (d?.nickname) await db.doc(`nicknames/${d.nickname}`).delete(); await db.doc(`perfis_publicos/${c.uid}`).delete(); }
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
