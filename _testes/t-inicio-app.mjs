// Início desenhado pelo app (de mentira) dentro da rede (01/01/2027): partes, toques, o que abre por cima e a volta.
// Uso: node seed.mjs && node t-inicio-app.mjs [claro]   → saida/inicio-modelo.json (o que o app recebe)
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const app=({uid})=>{ localStorage.setItem("hf-msgs-nativa","1"); if(top!==window){window.HFNativo=top.HFNativo;return;}
 const nada=async()=>({}); const N=window.__n={t:{},mostrar:[],visivel:false,msg:"",avisos:[]}; window.HFNativo={telaLado(){},msgLado(){}};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{ChamadaNativa:{estado:async()=>({disponivel:true,uid}),entrar:async()=>({uid}),sair:nada,config:nada,pendentes:async()=>({lista:[]}),feito:nada},
 HFNotif:{envio:nada,toque:nada,limpar:nada,conversa:nada,sessao:nada,estado:async()=>({nativo:2,telaCheia:true}),emLigacao:nada,addListener:()=>({remove(){}})},
 MensagensNativas:{preparar:async()=>({ok:true,conversa:true}),estado:nada,filtrar:nada,topo:nada,desligar:async()=>{N.msg=""},mostrar:async(o)=>{N.msg=o.conversa?"c:"+o.conversa:"lista"},esconder:async()=>{N.msg=""},conversa:async({m})=>{if(m.aviso)N.avisos.push(String(m.aviso.t||m.aviso))},midia:async()=>({cancelado:true})},
 TelasNativas:{preparar:async()=>({ok:true,copia:false,v:4}),vidro:async({sim})=>{N.vidro=sim},transparente:nada,esconder:async()=>{N.visivel=false},desligar:async()=>{N.visivel=false},mostrar:async(o)=>{if(!N.t[o.tela])throw new Error("sem tela");N.mostrar.push(o);N.visivel=true},
 receber:async({m})=>{m=JSON.parse(JSON.stringify(m));if(m.aviso)N.avisos.push(m.aviso);if(!m.b&&!m.ordem&&!m.topo)return;const t=N.t[m.tela]||={b:{},ordem:[]};Object.assign(t.b,m.b||{});for(const k of["ordem","topo"])if(k in m)t[k]=m[k]}}}};};
const claro=process.argv.includes("claro");
const ok=(c,t)=>{console.log(c?"  ✔":"  ✘",t);if(!c)process.exitCode=1;},w=(ms)=>new Promise(r=>setTimeout(r,ms)),ate=async(f,ms=10000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch{}await w(60);}return false;};
const tema=(c)=>localStorage.setItem("hf-chat-config",JSON.stringify({tema:c?"claro":"escuro"}));
const {browser,ctx}=await navegador({mobile:true,rede:true}),erros=[]; await ctx.addInitScript(app,{uid:U.ana}); await ctx.addInitScript(tema,claro);
const p=await entrar(ctx,"ana","rede.html?aba=inicio"); p.on("pageerror",e=>erros.push(e.message));
await p.waitForFunction(()=>window.__hfShell&&document.querySelector("iframe[data-id=inicio]")?.dataset.carregou,null,{timeout:25000});
const q=()=>p.frame({url:/index\.html/}),Q=(f,a)=>q().evaluate(f,a);
const nome=()=>p.evaluate(()=>window.__n.visivel?window.__n.mostrar.at(-1).tela:""),vidro=()=>p.evaluate(()=>!!window.__n.vidro);
const partes=async()=>{const t=await p.evaluate(()=>window.__n.t.inicio||null);return t?[...(t.topo?[["topo",t.topo]]:[]),...(t.ordem||[]).flatMap(l=>l[2]).map(x=>[x[2],t.b[x[2]]]).filter(x=>x[1])]:[];};
const textos=async()=>(await partes()).flatMap(x=>x[1].l.filter(y=>y[0]==="t").map(y=>y[5])).join(" ");
const tocar=async(n)=>{for(const [b,x] of await partes())for(const c of x.l)if(c[0]==="b"&&String(c[7]).includes(n)){await p.evaluate(o=>window.__hfTelasApp(o),{acao:"toque",b,n:c[6],nome:c[7],y:0});return true;}return false;};
ok(await ate(async()=>await nome()==="inicio",25000),"o Início abre na tela do app");
ok(await ate(async()=>{const t=await textos();return /Freelances/.test(t)&&/Automotivo/.test(t)&&/Corrida/.test(t)&&/Bruno/.test(t)&&/Anuncie aqui/.test(t)&&/Como funciona/.test(t);},15000),"classes, atalhos, cartões, anúncios e linhas no desenho");
const d=await partes(),t=await textos(); (await import("node:fs")).writeFileSync(`saida/inicio-modelo${claro?"-claro":""}.json`,JSON.stringify(await p.evaluate(()=>window.__n.t.inicio)));
ok(/num só lugar/.test(t),"o título inteiro (sem letra transparente)");
const tipos={};d.forEach(x=>x[1].l.forEach(y=>tipos[y[0]]=(tipos[y[0]]||0)+1)); console.log("   ",JSON.stringify(tipos),d.length,"blocos",JSON.stringify(d).length,"bytes");
ok(tipos.h>=3&&tipos.h===tipos.j,"fileiras que rolam para o lado"); ok(d.some(x=>x[1].l.some(y=>y[0]==="h"&&y[7]===1)),"anúncios passam um por vez com o dedo");
ok(!d.some(x=>x[1].l.some(y=>y[0]==="i"&&/\.svg/.test(JSON.stringify(y)))),"nenhuma imagem SVG (o app não abre)");
ok(!/Encontre/.test(t),"Como funciona fechado não aparece por cima do resto"); await tocar("Como funciona"); ok(await ate(async()=>/Encontre/.test(await textos())),"e abre ao tocar"); await tocar("Como funciona"); ok(await ate(async()=>!/Encontre/.test(await textos())),"e fecha");
ok(await tocar("O que você procura")&&await ate(async()=>await vidro()&&await Q(()=>!document.getElementById("buscaInicio").hidden)),"a busca abre por cima");
await Q(()=>history.back()); ok(await ate(async()=>!await vidro()&&await Q(()=>document.getElementById("buscaInicio").hidden)&&await nome()==="inicio"),"e fecha no voltar");
await w(400); ok(await tocar("Todo o Brasil")&&await ate(vidro),"escolher o lugar abre por cima"); await Q(()=>history.back()); ok(await ate(async()=>!await vidro()),"e fecha"); await w(400);
ok(await tocar("enu")&&await ate(()=>Q(()=>document.body.classList.contains("gaveta-aberta")))&&await ate(vidro),"o menu abre por cima"); await Q(()=>history.back()); ok(await ate(async()=>!await vidro()&&!await Q(()=>document.body.classList.contains("gaveta-aberta"))),"e fecha"); await w(400);
await p.evaluate(()=>window.__hfShell.ir("comunidade")); ok(await ate(async()=>await nome()!=="inicio"),"trocar de aba tira o Início da frente"); await w(800);
await p.evaluate(()=>window.__hfShell.ir("inicio")); ok(await ate(async()=>await nome()==="inicio"),"e ele volta");
ok(await tocar("Freelances")&&await ate(async()=>await nome()!=="inicio"&&!!p.frame({url:/servicos\.html/})||/servicos/.test(p.url()),15000),"tocar em Freelances abre a vitrine");
ok(!erros.length,"sem erro "+erros.join(" | ")); await browser.close(); process.exit();
