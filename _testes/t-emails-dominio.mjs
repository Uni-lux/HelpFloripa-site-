// Link dos e-mails com o domínio fora da lista do Firebase ("Domain not allowlisted by project", 19/12/2026). Sem emulador.
import { gerarLink, linkDoSite, dominioRecusado } from "../functions/emails-conta.js";
let ok=0, falha=0; const c=(n,v)=>{ v?ok++:falha++; console.log((v?"ok ":"FALHOU ")+n); };
const volta="https://helpfloripa.com.br/login.html?email=a%40b.com";
const fb=(o)=>{ if(o?.url){const e=new Error("Domain not allowlisted by project"); e.code="auth/unauthorized-continue-uri"; throw e;} return Promise.resolve("https://x.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=ABC&apiKey=k&lang=pt-BR"); };
const l = linkDoSite(await gerarLink(fb, volta), "https://helpfloripa.com.br", volta);
const u=new URL(l);
c("domínio recusado: gera sem o voltar-para", u.searchParams.get("oobCode")==="ABC");
c("vai para a página do site", u.pathname==="/conta-acao.html" && u.origin==="https://helpfloripa.com.br");
c("continueUrl posto pelo site", u.searchParams.get("continueUrl")===volta);
c("sem apiKey", !u.searchParams.has("apiKey"));
const bom=(o)=>Promise.resolve("https://x/__/auth/action?mode=resetPassword&oobCode=Z&continueUrl="+encodeURIComponent(o.url));
const l2=new URL(linkDoSite(await gerarLink(bom, volta), "https://helpfloripa.com.br", volta));
c("domínio aceito: usa o do Firebase", l2.searchParams.get("continueUrl")===volta && l2.searchParams.get("oobCode")==="Z");
let outro; try { await gerarLink(()=>{throw Object.assign(new Error("USER_NOT_FOUND"),{code:"auth/user-not-found"})}, volta);} catch(e){outro=e}
c("outro erro não é engolido", outro?.code==="auth/user-not-found");
c("dominioRecusado não pega erro comum", !dominioRecusado(new Error("internal")));
console.log(ok, "ok,", falha, "falhas"); process.exit(falha?1:0);
