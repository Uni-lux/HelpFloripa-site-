// A internet cai depois de o banco gravar e antes da resposta: o Firebase repete a gravação, que volta "recusada" porque já existe. A mensagem
// não pode sair duas vezes nem aparecer como não enviada (ritmo.js). Banco de mentira; não precisa do emulador. Uso: node t-ritmo-repetida.mjs
const { comRitmo } = await import("../ritmo.js?v=1");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
function banco({ aplica, recusas }) {
  const docs = new Map(); let n = 0, commits = 0;
  return { docs, commits: () => commits, db: {}, doc: (_, ...p) => ({ path: p.join("/") }), novo: () => "conversas/a_b/mensagens/m" + ++n, increment: (x) => x, serverTimestamp: () => 0,
    getDoc: async (r) => ({ exists: () => docs.has(r.path), data: () => docs.get(r.path) || {} }), getDocFromServer: async (r) => ({ exists: () => docs.has(r.path) }),
    writeBatch() { const l = []; return { set(r, d) { l.push([r.path, d]); }, async commit() { commits++; const recusa = recusas-- > 0; if (!recusa || aplica) l.forEach(([k, d]) => docs.set(k, d)); if (recusa) throw Object.assign(new Error("x"), { code: "permission-denied" }); } }; } };
}
const msgs = (b) => [...b.docs.keys()].filter((k) => k.startsWith("conversas/")).length;
let b = banco({ aplica: true, recusas: 9 }); await comRitmo(b, "u1", "msg", (l) => { l.set({ path: b.novo() }, {}); return 1; }).then((r) => ok(r === 1 && msgs(b) === 1 && b.commits() === 1, "gravada e respondida como recusada: vale como enviada, uma vez só"), () => ok(false, "não devia falhar"));
b = banco({ aplica: false, recusas: 1 }); await comRitmo(b, "u2", "msg", (l) => { l.set({ path: b.novo() }, {}); return 2; }).then((r) => ok(r === 2 && msgs(b) === 1 && b.commits() === 2, "recusada de verdade uma vez: tenta de novo e sai uma"), () => ok(false, "não devia falhar"));
b = banco({ aplica: false, recusas: 9 }); await comRitmo(b, "u3", "msg", (l) => { l.set({ path: b.novo() }, {}); }).then(() => ok(false, "devia falhar"), (e) => ok(e.code === "permission-denied" && msgs(b) === 0, "recusada sempre (bloqueio): diz que não foi"));
