// As seis vitrines desenhadas pelo app (de mentira) dentro da rede (01/01/2027): abrem na tela do app, categoria, busca, perfil, lugar e a volta.
// Uso: node seed.mjs && node t-vitrines-app.mjs [claro]   → saida/vitrine-<nome>-modelo.json (o que o app recebe)
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { writeFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
const app=({uid})=>{ localStorage.setItem("hf-msgs-nativa","1"); if(top!==window){window.HFNativo=top.HFNativo;return;}
 const nada=async()=>({}); const N=window.__n={t:{},mostrar:[],visivel:false,msg:"",avisos:[]}; window.HFNativo={telaLado(){},msgLado(){}};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{ChamadaNativa:{estado:async()=>({disponivel:true,uid}),entrar:async()=>({uid}),sair:nada,config:nada,pendentes:async()=>({lista:[]}),feito:nada},
 HFNotif:{envio:nada,toque:nada,limpar:nada,conversa:nada,sessao:nada,estado:async()=>({nativo:2,telaCheia:true}),emLigacao:nada,addListener:()=>({remove(){}})},
 MensagensNativas:{preparar:async()=>({ok:true,conversa:true}),estado:nada,filtrar:nada,topo:nada,desligar:async()=>{N.msg=""},mostrar:async(o)=>{N.msg=o.conversa?"c:"+o.conversa:"lista"},esconder:async()=>{N.msg=""},conversa:async({m})=>{if(m.aviso)N.avisos.push(String(m.aviso.t||m.aviso))},midia:async()=>({cancelado:true})},
 TelasNativas:{preparar:async()=>({ok:true,copia:false,v:4}),vidro:async({sim})=>{N.vidro=sim},transparente:nada,esconder:async()=>{N.visivel=false},desligar:async()=>{N.visivel=false},mostrar:async(o)=>{if(!N.t[o.tela])throw new Error("sem tela");N.mostrar.push(o);N.visivel=true},
 receber:async({m})=>{m=JSON.parse(JSON.stringify(m));if(m.aviso)N.avisos.push(m.aviso);if(!m.b&&!m.ordem&&!m.topo)return;const t=N.t[m.tela]||={b:{},ordem:[]};Object.assign(t.b,m.b||{});for(const k of["ordem","topo"])if(k in m)t[k]=m[k]}}}};};
process.env.FIRESTORE_EMULATOR_HOST||="127.0.0.1:8085"; initializeApp({projectId:"demo-hf"}); const db=getFirestore(),T=Timestamp.now(),l=db.batch();
const CAT={servicos:["limpeza","manicure"],delivery:["pizza","acai"],lojinha:["roupas","casa"],saude:["medico","dentista"],automotivo:["mecanica","guincho"]};
for(const t in CAT)for(let i=0;i<10;i++)l.set(db.doc(`negocios/va${i}_${t}`),{donoId:`va${i}${t}`,tipo:t,nome:`Perfil ${t} ${i}`,categoria:CAT[t][i%2],categorias:[CAT[t][i%2]],descricao:"x",bairro:"Centro",cidade:"Florianópolis",uf:"SC",cidadeIbge:4205407,status:"ativo",telefone:"48999990000",fotos:[],itens:[{nome:"Item "+i,preco:20}],criadoEm:T,atualizadoEm:T});
await l.commit();
const claro=process.argv.includes("claro");
const ok=(c,t)=>{console.log(c?"  ✔":"  ✘",t);if(!c)process.exitCode=1;},w=(ms)=>new Promise(r=>setTimeout(r,ms)),ate=async(f,ms=10000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch{}await w(60);}return false;};
const {browser,ctx}=await navegador({mobile:true,rede:true}),erros=[]; await ctx.addInitScript(app,{uid:U.ana}); await ctx.addInitScript((c)=>{localStorage.setItem("hf-chat-config",JSON.stringify({tema:c?"claro":"escuro"}));localStorage.setItem("hf-busca-local","{}");localStorage.setItem("hf-local-manual","1");},claro);
const p=await entrar(ctx,"ana","rede.html?aba=inicio"); p.on("pageerror",e=>erros.push(e.message));
await p.waitForFunction(()=>window.__hfShell&&document.querySelector("iframe[data-id=inicio]")?.dataset.carregou,null,{timeout:25000});
let V="servicos"; const q=()=>p.frames().filter(f=>f.url().includes("/"+V+".html")).at(-1),Q=(f,a)=>q().evaluate(f,a);
const nome=()=>p.evaluate(()=>window.__n.visivel?window.__n.mostrar.at(-1).tela:""),vidro=()=>p.evaluate(()=>!!window.__n.vidro);
const partes=async(n=V)=>{const t=await p.evaluate((n)=>window.__n.t[n]||null,n);return t?[...(t.topo?[["topo",t.topo]]:[]),...(t.ordem||[]).flatMap(l=>l[2]).map(x=>[x[2],t.b[x[2]]]).filter(x=>x[1])]:[];};
const textos=async()=>(await partes()).flatMap(x=>x[1].l.filter(y=>y[0]==="t").map(y=>y[5])).join(" ");
const tocar=async(t,n=V)=>{for(const [b,x] of await partes(n))for(const c of x.l)if(c[0]==="b"&&String(c[7]).includes(t)){await p.evaluate(o=>window.__hfTelasApp(o),{acao:"toque",b,n:c[6],nome:c[7],y:0});return true;}return false;};
ok(await ate(async()=>await nome()==="inicio",25000),"começa no Início");
const ROT={servicos:"Freelances",delivery:"Delivery",shopping:"Shopping",imoveis:"Imóveis",saude:"Saúde",automotivo:"Automotivo"};
for(V in ROT){
  const foi=await ate(()=>tocar(ROT[V],"inicio")); const chegou=await ate(async()=>await nome()===V,20000); await w(900); const t=await textos(),d=await partes();
  ok(foi&&chegou&&/Filtros/.test(t)&&/Todos/.test(t)&&/Como funciona/.test(t)&&(V==="imoveis"||/Perfil|Item/.test(t)),`${ROT[V]}: aberta na tela do app, com filtros e cartões (${d.length} partes)`);
  ok(d.some(x=>x[1].l.some(y=>y[0]==="h")),"  e com a fileira que rola para o lado");
  writeFileSync(`saida/vitrine-${V}-modelo.json`,JSON.stringify(await p.evaluate((n)=>window.__n.t[n],V)));
  if(V==="servicos"){
    ok(await tocar("Limpeza")&&await ate(async()=>/Resultados/.test(await textos())),"categoria filtra no desenho"); await tocar("Todos"); await ate(async()=>!/Resultados/.test(await textos()));
    ok(await tocar("Filtros")&&await ate(vidro),"filtros abrem por cima"); await Q(()=>history.back()); ok(await ate(async()=>!await vidro()&&await nome()===V),"e fecham"); await w(400);
    ok(await tocar("Todo o Brasil")&&await ate(vidro),"o lugar abre por cima"); await Q(()=>history.back()); ok(await ate(async()=>!await vidro()&&await nome()===V),"e fecha"); await w(400);
    ok(await tocar("Ver Perfil")&&await ate(()=>Q(()=>!!document.querySelector(".vt-modal"))),"o cartão abre o perfil"); await Q(()=>history.back()); ok(await ate(async()=>await Q(()=>!document.querySelector(".vt-modal"))&&await nome()===V),"e volta para a tela do app"); await w(400);
    await q().locator("#searchInput").evaluate((e)=>e.focus()); ok(await ate(async()=>await nome()!==V),"escrevendo na busca, quem aparece é a página");
    await Q(()=>{const i=document.getElementById("searchInput");i.value="Perfil servicos 3";i.dispatchEvent(new Event("input",{bubbles:true}));i.blur();}); ok(await ate(async()=>await nome()===V&&/servicos 3/.test(await textos())&&!/servicos 4/.test(await textos())),"terminou: o resultado volta no desenho");
  }
  await p.goBack(); ok(await ate(async()=>await nome()==="inicio"),"  voltar leva ao Início"); await w(500);
}
ok(!erros.length,"sem erro "+erros.join(" | ")); await browser.close(); process.exit();
