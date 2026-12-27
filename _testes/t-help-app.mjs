// Help e pets desenhados pelo app (de mentira), dentro da rede (27/12/2026): HELP e telefones, abas, abrir um pedido, um pet, cadastrar, segurar = Help rápido, voltar.
// Uso: node seed.mjs && node t-help-app.mjs [claro]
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
const T0=()=>Timestamp.now(),la=-27.5954,lo=-48.548,{geohash}=await import("../functions/alertas-base.js"),g=geohash(la,lo,4);
for(const c of ["sos","pets"]) for(const d of (await db.collection(c).get()).docs) await db.recursiveDelete(d.ref);
await db.doc("sos/ha1").set({uid:E,nome:"Bruno Reparos",tipo:"saude",texto:"Tontura na praça",lat:la+.004,lng:lo,precisao:10,geo4:g,publico:true,equipe:true,escalarMin:0,avisados:[A],status:"aberto",ajudanteId:"",criadoEm:T0(),atualizadoEm:T0()});
await db.doc("pets/hp1").set({donoId:A,donoNome:"Ana Souza",nome:"Pipoca",especie:"cao",raca:"SRD",cores:["caramelo"],porte:"M",sexo:"f",sinais:"",microchip:"",visivel:true,status:"casa",geo4:g,cidade:"",uf:"",criadoEm:T0(),atualizadoEm:T0()});
const ok=(c,t)=>{console.log(c?"  ✔":"  ✘",t);if(!c)process.exitCode=1;},w=(ms)=>new Promise(r=>setTimeout(r,ms)),ate=async(f,ms=12000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch{}await w(60);}return false;},erros=[];
const {browser,ctx}=await navegador({mobile:true,rede:true}); await ctx.grantPermissions(["geolocation"]); await ctx.setGeolocation({latitude:la,longitude:lo}); await ctx.addInitScript(app,{uid:A}); await ctx.addInitScript((c)=>{localStorage.setItem("hf-chat-config",JSON.stringify({tema:c?"claro":"escuro"}));window.__hfFuncoesEmulador=5001;},process.argv.includes("claro"));
const p=await entrar(ctx,"ana","feed.html"); p.on("pageerror",e=>erros.push(e.message+" "+(e.stack||"").split("\n").slice(1,4).join(" "))); const q=(r)=>p.frame({url:r}),pr=/alertas\.html/,Q=(f,a)=>q(pr).evaluate(f,a);
try{
 await p.waitForFunction(()=>window.__hfShell&&document.querySelector("iframe[data-id=perfil]")?.dataset.carregou,null,{timeout:60000}); await w(1500);
 await p.evaluate(()=>{document.querySelector("iframe[data-id=mural]")?.contentWindow.location.replace("about:blank");}); // o Firebase de teste aceita poucas conexões
 const tela=()=>p.evaluate(()=>window.__n.visivel&&!window.__n.vidro?window.__n.mostrar.at(-1).tela:""), T=()=>p.evaluate(()=>window.__n.t.help||null);
 const partes=async()=>{const t=await T();return [...(t.topo?[["topo",t.topo]]:[]),...(t.ordem||[]).flatMap(l=>l[2]).map(x=>[x[2],t.b[x[2]]]).filter(x=>x[1])];};
 const textos=async()=>JSON.stringify((await partes()).filter(x=>x[0]!=="topo").map(x=>x[1].l));
 const tocar=async(nome,acao="toque")=>{for(const [b,x] of await partes())for(const c of x.l)if(c[0]==="b"&&String(c[7]).startsWith(nome)){await p.evaluate(o=>window.__hfTelasApp(o),{acao,b,n:c[6],nome:c[7],y:0});return true;}return false;};
 const voltar=()=>p.goBack({timeout:1500}).catch(()=>{});
 await q(/feed/).evaluate(()=>window.__hfIrPagina("alertas.html"));
 ok(await ate(async()=>await tela()==="help"),"Help abre na tela do app"); ok(await ate(async()=>{const t=await textos();return /HELP/.test(t)&&/190/.test(t)&&/Mal-estar ou saúde/.test(t)&&/Rede de Help/.test(t);}),"HELP, telefones, rede e o pedido do Social no desenho");
 ok(await tocar("Mal-estar ou saúde")&&await ate(()=>Q(()=>!!document.querySelector("#alVouAjudar")))&&await ate(()=>p.evaluate(()=>window.__n.vidro===true||!window.__n.visivel)),"tocar abre o pedido por cima, com Vou ajudar"); await voltar(); ok(await ate(async()=>await tela()==="help"),"voltar cai na lista");
 ok(await tocar("Pedir ajuda")&&await ate(()=>Q(()=>!!document.querySelector("#alSosEnviar"))),"HELP abre o pedido"); await w(400); ok(await Q(()=>{const c=document.querySelector(".ent-folha-corpo"),b=document.querySelector("#alSosEnviar").getBoundingClientRect();return c.scrollWidth<=c.clientWidth&&b.bottom<=innerHeight;}),"cabe na largura, com o botão à vista"); await voltar(); await ate(async()=>await tela()==="help");
 ok(await tocar("Pedir ajuda","segurar")&&await ate(()=>Q(()=>!!document.querySelector(".al-rapido")))&&await ate(()=>p.evaluate(()=>window.__n.vidro===true||!window.__n.visivel)),"segurar conta 5 segundos para cancelar"); await Q(()=>document.querySelector("#alRapidoCancelar").click()); ok(await ate(async()=>await tela()==="help")&&(await db.collection("sos").where("uid","==",A).get()).empty,"cancelar volta sem enviar");
 ok(await tocar("Perdidos")&&await ate(async()=>/Pipoca/.test(await textos())&&!/HELP/.test(await textos())),"aba Perdidos com o seu pet"); ok(await tocar("Pipoca")&&await ate(()=>Q(()=>!!document.querySelector(".al-rg"))),"tocar abre o RG"); await voltar(); await ate(async()=>await tela()==="help");
 ok(await tocar("Cadastrar meu pet")&&await ate(()=>Q(()=>!!document.querySelector(".pc #pcNome")))&&await ate(()=>p.evaluate(()=>window.__n.vidro===true||!window.__n.visivel)),"cadastrar abre por cima"); await voltar(); ok(await ate(async()=>await tela()==="help"),"voltar fecha só o cadastro");
 await voltar(); ok(await ate(async()=>await tela()==="diario"),"mais um voltar: Diário"); ok(!erros.length,"nenhum erro "+erros.join(" | "));
}catch(e){ok(false,e.message.split("\n")[0]);}
await db.doc("sos/ha1").delete(); await db.doc("pets/hp1").delete(); await browser.close(); process.exit();
