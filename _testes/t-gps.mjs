// O GPS (gps.js) sem navegador: viagens simuladas com tremido, antena, salto, túnel, ruas de ida e volta. Uso: node t-gps.mjs
import { readFileSync } from "node:fs";
const { criarFiltro, criarTrajeto, metrosEntre, giro } = await import("data:text/javascript;base64," + readFileSync(new URL("../gps.js", import.meta.url)).toString("base64"));
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log(c ? "  ✔" : "  ✘", m); };
let semente = 7; const ac = () => (semente = (semente * 16807) % 2147483647) / 2147483647, ruido = (m) => (ac() + ac() + ac() - 1.5) * m * 1.15;
const LA = -27.5954, LO = -48.548, ky = 110574, kx = 111320 * Math.cos(LA * Math.PI / 180);
const ponto = (x, y) => ({ lat: LA + y / ky, lng: LO + x / kx }), T0 = 1e12;
const leitura = (x, y, acc, m = acc * .5, extra = {}) => { const p = ponto(x + ruido(m), y + ruido(m)); return { latitude: p.lat, longitude: p.lng, accuracy: acc, speed: null, heading: null, ...extra }; };
{ // parado 5 minutos
  const f = criarFiltro(), pos = []; for (let s = 0; s < 300; s++) { const r = f.entrar(leitura(0, 0, 12), T0 + s * 1000, T0 + s * 1000); if (r) pos.push(r); }
  let andou = 0; for (let i = 1; i < pos.length; i++) andou += metrosEntre(pos[i - 1], pos[i]);
  ok(andou < 30 && metrosEntre(pos.at(-1), ponto(0, 0)) < 12, `parado 5 min: o ponto fica no lugar (andou ${andou.toFixed(0)} m)`);
  ok(pos.filter((p) => p.parado).length > pos.length * .9, "e sabe que está parado"); }
for (const [nome, v, comVel] of [["a pé", 1.3, false], ["bicicleta", 5, false], ["carro na cidade", 14, true], ["carro na rodovia", 30, true], ["carro sem velocidade no aparelho", 16, false]]) {
  const f = criarFiltro(); let pior = 0, soma = 0, n = 0, rumoRuim = 0, nr = 0;
  for (let s = 0; s < 120; s++) { const r = f.entrar(leitura(v * s, 0, 8, 4, comVel ? { speed: v, heading: 90 } : {}), T0 + s * 1000, T0 + s * 1000); if (!r || s < 15) continue; const e = metrosEntre(r, ponto(v * s, 0)); pior = Math.max(pior, e); soma += e; n++; nr++; if (r.rumo == null || Math.abs(giro(90, r.rumo)) > 45) rumoRuim++; }
  ok(n > 95 && soma / n < 9 && pior < 22 && rumoRuim / nr < .1, `${nome}: erro médio ${(soma / n).toFixed(1)} m, pior ${pior.toFixed(1)} m, rumo certo em ${(100 - rumoRuim / nr * 100).toFixed(0)}%`);
}
for (const erro of [-180000, 90000, 4000000]) { // relógio do aparelho errado: a hora do satélite não bate com a dele
  const f = criarFiltro(); let n = 0, u = null; for (let s = 0; s < 30; s++) { const r = f.entrar(leitura(14 * s, 0, 8, 2, { speed: 14, heading: 90 }), T0 + s * 1000, T0 + s * 1000 + erro); if (r) { n++; u = r; } }
  ok(n >= 28 && metrosEntre(u, ponto(14 * 29, 0)) < 20 && Math.abs(u.t - (T0 + 29000 + erro)) < 1500, `relógio do aparelho ${erro / 1000} s errado: o GPS funciona igual (${n} de 30)`);
}
{ // o relógio é acertado no meio, e leitura guardada
  const f = criarFiltro(); let depois = 0; for (let s = 0; s < 40; s++) { const r = f.entrar(leitura(14 * s, 0, 8, 2, { speed: 14, heading: 90 }), T0 + s * 1000, T0 + s * 1000 + (s < 20 ? 0 : 300000)); if (r && s >= 20) depois++; }
  ok(depois >= 16, `relógio acertado no meio da corrida: volta em 3 leituras (${depois} de 20)`);
  const g = criarFiltro(); ok(g.entrar(leitura(5000, 0, 8, 2), T0 - 90000, T0) === null && g.emDuvida(), "1ª leitura guardada de antes: espera outra");
  const r = g.entrar(leitura(0, 0, 8, 2), T0 + 1000, T0 + 1000); ok(r && metrosEntre(r, ponto(0, 0)) < 15, "e vale a de agora"); }
{ // leituras ruins no meio de uma viagem
  const f = criarFiltro(), ir = (s, c) => f.entrar(c, T0 + s * 1000, T0 + s * 1000); for (let s = 0; s < 20; s++) ir(s, leitura(12 * s, 0, 6, 2, { speed: 12, heading: 90 }));
  ok(ir(20, leitura(700, 500, 600)) === null, "antena de celular (600 m) não passa na frente do GPS");
  ok(ir(21, leitura(12 * 21 + 900, 0, 8, 1, { speed: 12 })) === null, "salto de 900 m em 1 s é ignorado");
  const v = ir(22, leitura(12 * 22, 0, 6, 1, { speed: 12, heading: 90 })); ok(v && metrosEntre(v, ponto(264, 0)) < 15, "e a leitura boa seguinte continua a viagem");
  ok(f.entrar(leitura(0, 0, 5), T0 + 10000, T0 + 23000) === null, "leitura fora de ordem é ignorada"); ok(f.entrar(leitura(0, 0, 5), T0 + 22000 - 60000, T0 + 23000) === null, "leitura guardada de antes é ignorada");
  ok([null, {}, { latitude: null, longitude: null }, { latitude: 0, longitude: 0, accuracy: 5 }, { latitude: NaN, longitude: 1 }, { latitude: 200, longitude: 1 }].every((c) => ir(24, c) === null), "leitura vazia ou quebrada é ignorada");
  let r = null; for (let s = 25; s < 29; s++) r = ir(s, leitura(5000 + 12 * s, 0, 8, 1, { speed: 12 })) || r; ok(r && metrosEntre(r, ponto(5000 + 12 * 28, 0)) < 40, "lugar novo confirmado por leituras seguidas é aceito"); }
{ // túnel de 40 s a 80 km/h
  const f = criarFiltro(); for (let s = 0; s < 20; s++) f.entrar(leitura(22 * s, 0, 6, 2, { speed: 22 }), T0 + s * 1000, T0 + s * 1000);
  ok(f.entrar(leitura(900, 400, 500, 2), T0 + 30000, T0 + 30000) === null, "dentro do túnel, a antena (500 m de erro) não leva o carrinho pelo bairro");
  const r = f.entrar(leitura(22 * 60, 0, 10, 2, { speed: 22 }), T0 + 60000, T0 + 60000); ok(r && metrosEntre(r, ponto(1320, 0)) < 20, "saiu do túnel: a 1ª leitura já vale"); }
ok(giro(350, 10) === 20 && giro(10, 350) === -20, "virar de 350° para 10° são 20°, não uma volta");
{ // rota que vai 1 km e volta pela mesma rua
  const ida = []; for (let x = 0; x <= 1000; x += 100) ida.push(ponto(x, 0)); const volta = []; for (let x = 1000; x >= 0; x -= 100) volta.push(ponto(x, 6));
  const t = criarTrajeto([...ida, ...volta].map((p) => [p.lat, p.lng])); let recuou = 0, pulou = 0, s0 = 0;
  for (let s = 0; s < 200; s++) { const d = Math.min(2006, 10 * s), x = d <= 1000 ? d : 2006 - d, y = d <= 1000 ? 0 : 6, q = ponto(x + ruido(5), y + ruido(5)); const r = t.casar({ ...q, precisao: 8 }, T0 + s * 1000); if (r.s < s0 - 25) recuou++; if (r.s > s0 + 120) pulou++; s0 = r.s; }
  ok(!recuou && !pulou && s0 > 1950, `ida e volta na mesma rua: não recua nem pula (recuou ${recuou}, pulou ${pulou}, terminou em ${s0.toFixed(0)} de ${t.total.toFixed(0)} m)`);
  const m = criarTrajeto([...ida, ...volta].map((p) => [p.lat, p.lng])); ok(m.casar({ ...ponto(500, 3), precisao: 8, rumo: 270, vel: 10 }).s > 1400, "abriu no meio da volta: o rumo diz em que mão está"); }
{ // saiu do caminho
  const t = criarTrajeto([[LA, LO], [ponto(2000, 0).lat, ponto(2000, 0).lng]]); let refez = 0, f1 = false; for (let s = 0; s < 40; s++) if (t.casar({ ...ponto(12 * s, s === 15 ? 90 : 0), precisao: 8 }, T0 + s * 1000).fora) refez++;
  ok(!refez, "uma leitura torta não refaz a rota"); let quando = 0; for (let s = 40; s < 70 && !f1; s++) { f1 = t.casar({ ...ponto(480, 12 * (s - 40)), precisao: 8 }, T0 + s * 1000).fora; quando = s - 40; }
  ok(f1 && quando <= 11, `virou numa rua errada: percebe em ${quando} s`);
  const r = t.restante(500); ok(Math.abs(metrosEntre({ lat: r[0][0], lng: r[0][1] }, ponto(500, 0))) < 2 && r.length === 2, "a linha que sobra começa no carro"); }
