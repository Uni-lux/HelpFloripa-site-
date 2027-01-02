// Reclamações (01/01/2027): abre com a última lista guardada mesmo com o servidor lento, e é desenhada pelo app (de mentira) dentro da rede.
// Uso: node seed.mjs && node dados-reclamacoes.mjs && node t-reclamacoes-app.mjs [rapido] [app] [claro] (sem parte = as duas)
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const app=({uid})=>{ localStorage.setItem("hf-msgs-nativa","1"); if(top!==window){window.HFNativo=top.HFNativo;return;}
 const nada=async()=>({}); const N=window.__n={t:{},mostrar:[],visivel:false,msg:"",avisos:[]}; window.HFNativo={telaLado(){},msgLado(){}};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{ChamadaNativa:{estado:async()=>({disponivel:true,uid}),entrar:async()=>({uid}),sair:nada,config:nada,pendentes:async()=>({lista:[]}),feito:nada},
 HFNotif:{envio:nada,toque:nada,limpar:nada,conversa:nada,sessao:nada,estado:async()=>({nativo:2,telaCheia:true}),emLigacao:nada,addListener:()=>({remove(){}})},
 MensagensNativas:{preparar:async()=>({ok:true,conversa:true}),estado:nada,filtrar:nada,topo:nada,desligar:async()=>{N.msg=""},mostrar:async(o)=>{N.msg=o.conversa?"c:"+o.conversa:"lista"},esconder:async()=>{N.msg=""},conversa:async({m})=>{if(m.aviso)N.avisos.push(String(m.aviso.t||m.aviso))},midia:async()=>({cancelado:true})},
 TelasNativas:{preparar:async()=>({ok:true,copia:false,v:4}),vidro:async({sim})=>{N.vidro=sim},transparente:nada,esconder:async()=>{N.visivel=false},desligar:async()=>{N.visivel=false},mostrar:async(o)=>{if(!N.t[o.tela]?.ordem?.length)throw new Error("sem tela");N.mostrar.push(o);N.visivel=true},
 receber:async({m})=>{m=JSON.parse(JSON.stringify(m));if(m.aviso)N.avisos.push(m.aviso);if(!m.b&&!m.ordem&&!m.topo)return;if(!/^[a-z]{1,20}$/.test(m.tela)){N.recusou=m.tela;return;}/* igual ao TelasPlugin.receber */const t=N.t[m.tela]||={b:{},ordem:[]};Object.assign(t.b,m.b||{});for(const k of["ordem","topo"])if(k in m)t[k]=m[k]}}}};};
const arg=process.argv.slice(2),faz=(k)=>!arg.some((x)=>/rapido|app|preta/.test(x))||arg.includes(k),claro=arg.includes("claro");
const ok=(c,t)=>{console.log(c?"  ✔":"  ✘",t);if(!c)process.exitCode=1;},w=(ms)=>new Promise(r=>setTimeout(r,ms)),ate=async(f,ms=10000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{if(await f())return true;}catch{}await w(60);}return false;};
const tema=(c)=>localStorage.setItem("hf-chat-config",JSON.stringify({tema:c?"claro":"escuro"})), LENTO=/:8085\//;
if(faz("rapido")){
 const {browser,ctx}=await navegador({mobile:true}); await ctx.addInitScript(tema,claro); const p=await entrar(ctx,"bruno","sobre.html"),erros=[]; p.on("pageerror",e=>erros.push(e.message));
 const medir=async(u,s)=>{const t=Date.now();await p.goto(BASE+u,{waitUntil:"commit"});await p.waitForSelector(s,{timeout:25000});return Date.now()-t;};
 await p.waitForTimeout(1500); await medir("reclamacoes.html","#listaRec .rec-card:not(.rq-sk)"); await p.waitForFunction(()=>/recebida/.test(document.getElementById("mpTx").textContent)); await w(2500);
 await ctx.route(LENTO,async(r)=>{await w(6000);r.continue().catch(()=>{});});
 const t2=await medir("reclamacoes.html","#listaRec .rec-card:not(.rq-sk)"); ok(t2<2500,`2ª visita com o servidor 6 s atrasado: ${t2} ms`);
 ok(/5 recebidas/.test(await p.textContent("#mpTx"))&&await p.locator("#listaRec .rec-card").count()===9,"já com o painel e as 9");
 const t3=await medir("reclamacoes.html?aba=recebidas","#painelPessoa .rq-anel"); ok(t3<2500&&/60%/.test(await p.textContent("#ppResumo")),`o seu painel também: ${t3} ms`);
 await p.goto(BASE+`reclamacoes.html?pessoa=${U.fabi}`); await w(1200); ok(await p.locator(".rq-sk").count()===3&&await p.isHidden("#painelPessoa"),"outra pessoa ainda carregando: esqueleto, sem dizer que não tem reclamações");
 await ctx.unroute(LENTO); ok(await ate(async()=>/Responde todas/.test(await p.textContent("#ppResumo")),25000),"e o perfil dela chega");
 ok(!erros.length,"sem erro "+erros.join(" | ")); await browser.close();
}
if(faz("app")){
 const {browser,ctx}=await navegador({mobile:true,rede:true}),erros=[]; await ctx.addInitScript(app,{uid:U.bruno}); await ctx.addInitScript(tema,claro);
 const p=await entrar(ctx,"bruno","feed.html"); p.on("pageerror",e=>erros.push(e.message)); const q=(r)=>p.frame({url:r}),R=/reclamacoes\.html/,Q=(f,a)=>q(R).evaluate(f,a);
 await p.waitForFunction(()=>window.__hfShell&&document.querySelector("iframe[data-id=perfil]")?.dataset.carregou,null,{timeout:60000}); await w(1500);
 await p.evaluate(()=>{document.querySelector("iframe[data-id=mural]")?.contentWindow.location.replace("about:blank");}); // o Firebase de teste aceita poucas conexões
 const nome=()=>p.evaluate(()=>window.__n.visivel?window.__n.mostrar.at(-1).tela:""),vidro=()=>p.evaluate(()=>!!window.__n.vidro),partes=async(k)=>{const t=await p.evaluate((k)=>window.__n.t[k]||null,k);return t?[...(t.topo?[["topo",t.topo]]:[]),...(t.ordem||[]).flatMap(l=>l[2]).map(x=>[x[2],t.b[x[2]]]).filter(x=>x[1])]:[];};
 const textos=async(k)=>(await partes(k)).flatMap(x=>x[1].l.filter(y=>y[0]==="t").map(y=>y[5])).join(" ");
 const tocar=async(k,n)=>{for(const [b,x] of await partes(k))for(const c of x.l)if(c[0]==="b"&&String(c[7]).startsWith(n)){await p.evaluate(o=>window.__hfTelasApp(o),{acao:"toque",b,n:c[6],nome:c[7],y:0});return true;}return false;};
 await q(/feed/).evaluate(()=>window.__hfIrPagina("reclamacoes.html"));
 ok(await ate(async()=>await nome()==="reclamacoes",20000),"abre na tela do app"); ok(await ate(async()=>{const t=await textos("reclamacoes");return /gera confiança/.test(t)&&/Atraso ou prazo/.test(t)&&/5 recebidas/.test(t)&&/Como funciona/.test(t);}),"capa, painel e cartões no desenho");
 const d=await partes("reclamacoes"); (await import("node:fs")).writeFileSync(`saida/reclamacoes-modelo${claro?"-claro":""}.json`,JSON.stringify(await p.evaluate(()=>window.__n.t.reclamacoes))); ok(d.some(x=>x[1].l.some(y=>y[0]==="p"))&&!/HELP FLORIPA/.test(await textos("reclamacoes")),"ícones desenhados e sem o rodapé");
 ok(await tocar("reclamacoes","Resolvidas")&&await ate(async()=>!/Marcou e não veio/.test(await textos("reclamacoes"))&&/tomada da cozinha/.test(await textos("reclamacoes"))),"filtrar por situação"); await tocar("reclamacoes","Todas");await ate(async()=>/Marcou e não veio/.test(await textos("reclamacoes")));
 ok(await tocar("reclamacoes","Reclamação de Ana Souza para Você")&&await ate(vidro)&&await Q(()=>!document.getElementById("recModal").hidden),"tocar no cartão abre a reclamação por cima"); await Q(()=>history.back()); ok(await ate(async()=>!await vidro()&&await Q(()=>document.getElementById("recModal").hidden))&&await nome()==="reclamacoes","voltar fecha só ela");
 ok(await tocar("reclamacoes","Buscar")&&await ate(vidro),"a busca abre por cima"); await Q(()=>history.back()); await ate(async()=>!await vidro()); await w(400);
 ok(await tocar("reclamacoes","Seu painel")&&await ate(async()=>await nome()==="reclamacoesoutra"&&/Responde algumas/.test(await textos("reclamacoesoutra"))&&/Almeida Auto/.test(await textos("reclamacoesoutra"))),"o seu painel é outra tela do app");
 ok(await tocar("topo","x")===false&&await tocar("reclamacoesoutra","Voltar")&&await ate(async()=>await nome()==="reclamacoes"),"a seta de cima volta para a lista");
 await w(400); ok(await tocar("reclamacoes","Voltar")&&await ate(async()=>!p.frame({url:R})||await nome()!=="reclamacoes"),"e de novo sai da página"); await w(1800);
 await q(/feed/).evaluate((u)=>window.__hfIrPagina("reclamacoes.html?pessoa="+u),U.fabi); ok(await ate(async()=>await nome()==="reclamacoesoutra"&&/Fabiana/.test(await textos("reclamacoesoutra"))&&/Responde todas/.test(await textos("reclamacoesoutra")),20000)&&!/Responde algumas/.test(await textos("reclamacoesoutra")),"link direto de outra pessoa, sem o desenho da anterior"); if(process.exitCode) console.log(await nome(),(await textos("reclamacoesoutra")).slice(0,300), await p.evaluate(()=>[...document.querySelectorAll("iframe")].map(f=>f.contentWindow.location.href)));
 ok(!erros.length,"sem erro "+erros.join(" | ")); await browser.close();
}
// A cópia da lista chega antes de o login confirmar: a página ainda está escondida e os blocos saíam vazios, só com o título na tela (print do dono, 01/01/2027).
if(faz("preta")){
 const {browser,ctx}=await navegador({mobile:true,rede:true}); await ctx.addInitScript(app,{uid:U.bruno}); await ctx.addInitScript(tema,claro);
 const p=await entrar(ctx,"bruno","rede.html?aba=inicio"),q=(r)=>p.frame({url:r}); await ate(()=>q(/index\.html/).evaluate(()=>!!window.__hfIrPagina),30000); await w(1500);
 const abrir=()=>q(/index\.html/).evaluate(()=>window.__hfIrPagina("reclamacoes.html")), blocos=()=>p.evaluate(()=>{const t=window.__n.t.reclamacoes;if(!t)return null;const l=(t.ordem||[]).flatMap(x=>x[2]).map(x=>t.b[x[2]]);return {n:l.length,textos:l.flatMap(x=>x?.l||[]).filter(x=>x[0]==="t").length,topo:t.topo?.l?.length||0,vis:window.__n.visivel};});
 await abrir(); await ate(async()=>(await blocos())?.n>8,20000); await w(2500); await p.evaluate(()=>history.back()); await w(2200);
 await ctx.route(/auth-guard\.js/,async(r)=>{const x=await r.fetch();r.fulfill({response:x,body:(await x.text()).replace('document.documentElement.classList.remove("hf-auth-checking");','setTimeout(()=>document.documentElement.classList.remove("hf-auth-checking"),1200);')});}); await ctx.route(LENTO,async(r)=>{await w(7000);r.continue().catch(()=>{});});
 let pior=999,visto=0; await abrir(); const t0=Date.now(); while(Date.now()-t0<5500){const b=await blocos(); if(b?.vis){visto++;pior=Math.min(pior,b.textos);} await w(60);}
 const f=await blocos(); ok(visto>10&&f.n>8&&pior>20,`login e servidor lentos: nunca fica só o título (menor número de textos na tela: ${pior})`); await browser.close();
}
process.exit();
