// "Mensagem" no perfil de alguém aberto de dentro das Notificações, com as telas do app (de mentira): a conversa abre na aba Mensagens (27/12/2026).
// Uso: node seed.mjs && node t-mensagem-perfil.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), A = U.ana, E = U.edu, id=[A,E].sort().join("_");
await db.recursiveDelete(db.doc("conversas/"+id)); await db.doc(`relacoes/${A}_${E}`).set({tipo:"seguir",seguidorId:A,alvoId:E,criadoEm:Timestamp.now()});
await db.doc(`relacoes/${E}_${A}`).set({tipo:"seguir",seguidorId:E,alvoId:A,criadoEm:Timestamp.now()});
const app=({uid})=>{ localStorage.setItem("hf-msgs-nativa","1"); if(top!==window){window.HFNativo=top.HFNativo;return;}
 const nada=async()=>({}); const N=window.__n={t:{},mostrar:[],visivel:false,msg:"",avisos:[]}; window.HFNativo={telaLado(){},msgLado(){}};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{ChamadaNativa:{estado:async()=>({disponivel:true,uid}),entrar:async()=>({uid}),sair:nada,config:nada,pendentes:async()=>({lista:[]}),feito:nada},
 HFNotif:{envio:nada,toque:nada,limpar:nada,conversa:nada,sessao:nada,estado:async()=>({nativo:2,telaCheia:true}),emLigacao:nada,addListener:()=>({remove(){}})},
 MensagensNativas:{preparar:async()=>({ok:true,conversa:true}),estado:nada,filtrar:nada,topo:nada,desligar:async()=>{N.msg=""},mostrar:async(o)=>{N.msg=o.conversa?"c:"+o.conversa:"lista"},esconder:async()=>{N.msg=""},conversa:async({m})=>{if(m.aviso)N.avisos.push(String(m.aviso.t||m.aviso))},midia:async()=>({cancelado:true})},
 TelasNativas:{preparar:async()=>({ok:true,copia:false,v:4}),vidro:async({sim})=>{N.vidro=sim},transparente:nada,esconder:async()=>{N.visivel=false},desligar:async()=>{N.visivel=false},mostrar:async(o)=>{if(!N.t[o.tela])throw new Error("sem tela");N.mostrar.push(o);N.visivel=true},
 receber:async({m})=>{m=JSON.parse(JSON.stringify(m));if(m.aviso)N.avisos.push(m.aviso);if(!m.b&&!m.ordem&&!m.topo)return;const t=N.t[m.tela]||={b:{},ordem:[]};Object.assign(t.b,m.b||{});for(const k of["ordem","topo"])if(k in m)t[k]=m[k]}}}};};
const {browser,ctx}=await navegador({mobile:true,rede:true}); await ctx.addInitScript(app,{uid:A});
const p=await entrar(ctx,"ana","feed.html"); p.on("pageerror",e=>console.log("ERRO",e.message)); p.on("console",m=>/warn|error/.test(m.type())&&!/Firestore|net::/.test(m.text())&&console.log("·",m.text().slice(0,200)));
const w=ms=>new Promise(r=>setTimeout(r,ms)); const q=r=>p.frame({url:r});
const est=async(t)=>console.log(t,JSON.stringify(await p.evaluate(()=>({tela:__n.visivel&&__n.mostrar.at(-1).tela,vidro:__n.vidro,msg:__n.msg,atual:__hfShell.atual,url:location.search,h:history.state,len:history.length,frames:[...document.querySelectorAll("iframe")].map(f=>f.dataset.id+":"+f.className.replace("hf-quadro","")+":"+f.contentWindow.location.pathname+f.contentWindow.location.search),avisos:__n.avisos}))));
const ok=(c,t)=>{console.log(c?"  ✔":"  ✘",t);if(!c)process.exitCode=1;}; const ate=async(f,ms=12000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch{}await w(60);}return false;};
await p.waitForFunction(()=>window.__hfShell&&["mensagens","perfil"].every(k=>document.querySelector(`iframe[data-id=${k}]`)?.dataset.carregou),null,{timeout:60000}); await w(2500);
await p.evaluate(()=>{document.querySelector('iframe[data-id=mural]').contentWindow.location.replace('about:blank');}); // o Firebase de teste aceita poucas conexões
const N=()=>p.evaluate(()=>({tela:__n.visivel&&__n.mostrar.at(-1).tela,msg:__n.msg,avisos:__n.avisos,espera:!!document.querySelector(".hf-flash-espera")}));
const sino=async()=>{await q(/feed/).evaluate(()=>window.__hfIrPagina("notificacoes.html"));return ate(()=>q(/notificacoes/).evaluate(()=>!!document.querySelector(".nt2-item .nt2-bt")),15000);};
const irPerfil=()=>q(/notificacoes/).evaluate(()=>[...document.querySelectorAll(".nt2-item")].find(x=>/come.ou a seguir/.test(x.innerText)&&/Edu/.test(x.innerText)).click());
const botao=()=>q(/usuarios/).evaluate(()=>[...document.querySelectorAll("#folhaPerfil button")].find(b=>b.textContent==="Mensagem").click());
const temBotao=()=>q(/usuarios/).evaluate(()=>[...document.querySelectorAll("#folhaPerfil button")].some(b=>b.textContent==="Mensagem"));
try{
 ok(await sino(),"Notificações abrem");
 ok(await q(/notificacoes/).evaluate(()=>/Seguindo/.test([...document.querySelectorAll(".nt2-item")].find(x=>/Edu/.test(x.innerText)).innerText)),"quem você já segue aparece como Seguindo");
 await irPerfil(); ok(await ate(temBotao)&&await ate(async()=>(await N()).tela==="outro"),"perfil por cima");
 await db.doc(`relacoes/${E}_${A}`).delete(); // ele não segue: vai como solicitação
 let t=Date.now(); await botao(); ok(await ate(async()=>(await N()).msg==="c:"+id),`Mensagem abre a conversa (${Date.now()-t} ms)`); await w(600);
 ok(/usuarios\.html/.test(await p.evaluate(()=>document.querySelector("iframe[data-id=perfil]").contentWindow.location.pathname))&&!(await N()).espera&&await p.evaluate(()=>__hfShell.atual)==="mensagens","na aba Mensagens; o Perfil continua no lugar dele");
 ok(!(await db.doc("conversas/"+id).get()).exists,"só abrir não manda a solicitação");
 await q(/\/mensagens\.html/).evaluate(()=>{document.getElementById("texto").value="Oi, tudo bem?";document.getElementById("texto").dispatchEvent(new Event("input"));}); await w(300); await q(/\/mensagens\.html/).evaluate(()=>document.getElementById("btnEnviar").click());
 ok(await ate(async()=>{const d=(await db.doc("conversas/"+id).get()).data();return d?.pedido?.status==="pendente"&&d.pedido.de===A&&/tudo bem/.test(d.ultimaMensagem);}),"enviar manda como solicitação (ele não segue você)");
 // De novo, sem internet: não fica calado, e o Perfil ainda abre.
 await q(/\/mensagens\.html/).evaluate(()=>document.getElementById("btnFecharConversa").click()); await w(800); await db.recursiveDelete(db.doc("conversas/"+id));
 await p.evaluate(()=>__hfShell.ir("diario")); await w(800); await db.doc(`relacoes/${E}_${A}`).set({tipo:"seguir",seguidorId:E,alvoId:A,criadoEm:Timestamp.now()});
 await sino(); await irPerfil(); ok(await ate(temBotao),"o perfil abre de novo"); await db.doc(`relacoes/${E}_${A}`).delete(); await w(300);
 await ctx.setOffline(true); await botao(); ok(await ate(async()=>(await N()).msg==="c:"+id||(await N()).avisos.some(x=>/internet não respondeu|Não foi possível abrir/.test(x))||await q(/\/mensagens\.html/).evaluate(()=>/internet não respondeu|Não foi possível abrir/.test(document.querySelector(".toast")?.textContent||"")),16000),"sem internet: abre com a cópia do aparelho ou avisa"); ok(await ate(async()=>!(await N()).espera,3000),"e sai do \"abrindo\"");
 await ctx.setOffline(false);
}catch(e){ok(false,e.message.split("\n")[0]);}
await db.recursiveDelete(db.doc("conversas/"+id)); await browser.close(); process.exit();
