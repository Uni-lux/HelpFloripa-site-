// Presentes desenhados pelo app (de mentira), dentro da rede (27/12/2026): lista, abas, escolha de quem envia, ver e aceitar um presente, voltar.
// Uso: node seed.mjs && node t-presentes-app.mjs [claro]
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), A = U.ana, E = U.bruno;
const app=({uid})=>{ localStorage.setItem("hf-msgs-nativa","1"); if(top!==window){window.HFNativo=top.HFNativo;return;}
 const nada=async()=>({}); const N=window.__n={t:{},mostrar:[],visivel:false,msg:"",avisos:[]}; window.HFNativo={telaLado(){},msgLado(){}};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{ChamadaNativa:{estado:async()=>({disponivel:true,uid}),entrar:async()=>({uid}),sair:nada,config:nada,pendentes:async()=>({lista:[]}),feito:nada},
 HFNotif:{envio:nada,toque:nada,limpar:nada,conversa:nada,sessao:nada,estado:async()=>({nativo:2,telaCheia:true}),emLigacao:nada,addListener:()=>({remove(){}})},
 MensagensNativas:{preparar:async()=>({ok:true,conversa:true}),estado:nada,filtrar:nada,topo:nada,desligar:async()=>{N.msg=""},mostrar:async(o)=>{N.msg=o.conversa?"c:"+o.conversa:"lista"},esconder:async()=>{N.msg=""},conversa:async({m})=>{if(m.aviso)N.avisos.push(String(m.aviso.t||m.aviso))},midia:async()=>({cancelado:true})},
 TelasNativas:{preparar:async()=>({ok:true,copia:false,v:4}),vidro:async({sim})=>{N.vidro=sim},transparente:nada,esconder:async()=>{N.visivel=false},desligar:async()=>{N.visivel=false},mostrar:async(o)=>{if(!N.t[o.tela])throw new Error("sem tela");N.mostrar.push(o);N.visivel=true},
 receber:async({m})=>{m=JSON.parse(JSON.stringify(m));if(m.aviso)N.avisos.push(m.aviso);if(!m.b&&!m.ordem&&!m.topo)return;const t=N.t[m.tela]||={b:{},ordem:[]};Object.assign(t.b,m.b||{});for(const k of["ordem","topo"])if(k in m)t[k]=m[k]}}}};};
for(const d of (await db.collection("presentes").get()).docs) await d.ref.delete(); await db.doc(`pref_publicas/${A}`).delete();
const base={de:E,deNome:"Bruno Reparos",para:A,paraNome:"Ana Souza",mensagem:"Você fez a diferença."};
await db.doc("presentes/pa1").set({...base,tipo:"mimo",mimo:"cafe",status:"pendente",criadoEm:Timestamp.now()}); await db.doc("presentes/pa2").set({...base,tipo:"pix",valor:50,mensagem:"",status:"aceito",criadoEm:Timestamp.fromMillis(Date.now()-9e7)});
await db.doc("presentes/pa3").set({...base,de:A,deNome:"Ana Souza",para:E,paraNome:"Bruno Reparos",tipo:"mimo",mimo:"rosa",mensagem:"",status:"pendente",criadoEm:Timestamp.now()});
const ok=(c,t)=>{console.log(c?"  ✔":"  ✘",t);if(!c)process.exitCode=1;},w=(ms)=>new Promise(r=>setTimeout(r,ms)),ate=async(f,ms=10000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch{}await w(60);}return false;},erros=[];
const {browser,ctx}=await navegador({mobile:true,rede:true}); await ctx.addInitScript(app,{uid:A}); await ctx.addInitScript((c)=>{localStorage.setItem("hf-chat-config",JSON.stringify({tema:c?"claro":"escuro"}));window.__hfFuncoesEmulador=5001;},process.argv.includes("claro"));
const p=await entrar(ctx,"ana","feed.html"); p.on("pageerror",e=>erros.push(e.message)); const q=(r)=>p.frame({url:r}),pr=/presentes\.html/,Q=(f,a)=>q(pr).evaluate(f,a);
try{
 await p.waitForFunction(()=>window.__hfShell&&document.querySelector("iframe[data-id=perfil]")?.dataset.carregou,null,{timeout:60000}); await w(1500);
 await p.evaluate(()=>{document.querySelector("iframe[data-id=mural]")?.contentWindow.location.replace("about:blank");}); // o Firebase de teste aceita poucas conexões
 const tela=()=>p.evaluate(()=>window.__n.visivel&&!window.__n.vidro?window.__n.mostrar.at(-1).tela:""), T=()=>p.evaluate(()=>window.__n.t.presentes||null);
 const partes=async()=>{const t=await T();return [...(t.topo?[["topo",t.topo]]:[]),...(t.ordem||[]).flatMap(l=>l[2]).map(x=>[x[2],t.b[x[2]]]).filter(x=>x[1])];};
 const textos=async()=>JSON.stringify((await partes()).filter(x=>x[0]!=="topo").map(x=>x[1].l));
 const tocar=async(nome)=>{for(const [b,x] of await partes())for(const c of x.l)if(c[0]==="b"&&String(c[7]).startsWith(nome)){await p.evaluate(o=>window.__hfTelasApp(o),{acao:"toque",b,n:c[6],nome:c[7],y:0});return true;}return false;};
 await q(/feed/).evaluate(()=>window.__hfIrPagina("presentes.html"));
 ok(await ate(async()=>await tela()==="presentes"),"Presentes abrem na tela do app"); ok(await ate(async()=>/Um café/.test(await textos())&&/Esperando você/.test(await textos())&&/R\$.50,00 em dinheiro/.test(await textos())),"lista no desenho, com o que espera você em cima");
 ok(await tocar("Enviados")&&await ate(async()=>/Uma rosa/.test(await textos())&&!/Um café/.test(await textos())),"trocar para Enviados"); await tocar("Recebidos"); await ate(async()=>/Um café/.test(await textos()));
 ok(await tocar("Um café")&&await ate(()=>Q(()=>!!document.querySelector(".pr-ver .ent-pe")))&&await ate(()=>p.evaluate(()=>window.__n.vidro===true||!window.__n.visivel)),"tocar abre o presente por cima");
 await Q(()=>[...document.querySelectorAll(".pr-ver .ent-btn")].find(b=>b.textContent==="Aceitar").click()); ok(await ate(async()=>(await db.doc("presentes/pa1").get()).data().status==="aceito"),"aceitar grava"); ok(await ate(()=>Q(()=>!document.querySelector(".pr-ver .ent-pe")&&/guardado/.test(document.querySelector(".pr-ver").textContent))),"e a tela acompanha");
 await p.goBack({timeout:1500}).catch(()=>{}); ok(await ate(async()=>await tela()==="presentes")&&await ate(async()=>!/Esperando você/.test(await textos())),"voltar cai na lista, sem nada esperando");
 ok(await tocar("Enviar um presente")&&await ate(()=>Q(()=>!!document.querySelector("#prBusca"))),"o + abre o envio"); await w(400); ok(await Q(()=>{const c=document.querySelector(".ent-folha-corpo"),b=document.querySelector("#prMandar").getBoundingClientRect();return c.scrollWidth<=c.clientWidth&&b.bottom<=innerHeight;}),"cabe na largura, com o botão à vista");
 await p.goBack({timeout:1500}).catch(()=>{}); ok(await ate(async()=>await tela()==="presentes"),"sair sem mexer não pergunta");
 await p.goBack({timeout:1500}).catch(()=>{}); ok(await ate(async()=>await tela()==="diario"),"mais um voltar: Diário"); ok(!erros.length,"nenhum erro "+erros.join(" | "));
}catch(e){ok(false,e.message.split("\n")[0]);}
for(const x of ["pa1","pa2","pa3"]) await db.doc("presentes/"+x).delete(); await browser.close(); process.exit();
