// =====================================================
// Rede social do Help Floripa: base comum
// Usada por usuarios.html (perfil), feed.html, notificacoes.html,
// configuracoes.html e negocios.html.
// - Ícones, tema, utilitários, painéis (folhas), estado da conta.
// - Seguir, bloquear, restringir, lista de pessoas.
// - Curtidas (coração) e comentários das publicações.
// - Nova publicação (foto ou texto).
// - Barra inferior, avisos (notificações) e presença online.
// =====================================================
import { comReserva } from "./leitura-segura.js?v=1";
import { gravarNaRede } from "./gravar-rede.js?v=1";
import { montarBarra, marcarBarra, anotarAvatarBarra } from "./barra-rede.js?v=40";
import { pedirLocalizacao, posicaoDe, rotuloPosicao } from "./perto.js?v=3";
import { comRitmo, comRitmoNovo, cabeNoDia } from "./ritmo.js?v=9";
import { garantirConversa, idConversa, decidirSolicitacao, aceitaAoEscrever } from "./conversa-acesso.js?v=8";
import { editarImagem, editarFotos, ligarOrdem, dataUrlParaBlob } from "./editor-imagem.js?v=13";
import { guardarFotosPub, lerFotosPub, apagarFotosPub } from "./fotos-guardadas.js?v=1";
import { conferirEmail, emailPendente, MSG_EMAIL, midiaSegura } from "./seguranca.js?v=8";
import { ouvirReclamacoes, TEXTO_RECLAMACAO, linkReclamacao } from "./avisos-reclamacoes.js?v=18";
import { ouvirItensEquipe, TEXTO_EQUIPE, linkEquipe } from "./avisos-equipe.js?v=3";
import "./painel-avisos.js?v=94";
import { pintarVideoDaCapa } from "./capa-perfil.js?v=1";
import { docComValidade, docsComValidade, docsPorIds, esquecer } from "./leituras.js?v=10";
import { docRapido } from "./rapido.js?v=2";
import { resumoPublico, temPublico } from "./publico-alvo.js?v=1";
import { avisoLocal } from "./aviso-local.js?v=1";
import { contarNovas, marcarEntregue } from "./mensagens-novas.js?v=4";
import { sincronizarMensagens } from "./sincronia-msgs.js?v=6"; // mensagens baixadas em segundo plano (WhatsApp)
import { escolherPublico } from "./publico-tela.js?v=9";
import { avisoPlano } from "./planos-base.js?v=18";
import { lerReacoesFlash } from "./flash-avisos.js?v=4";
import { fontesDoSino, ouvirFonte } from "./sino-fontes.js?v=2";
import { casca, irPagina } from "./quadro-rede.js?v=7";
import { palavrasBusca } from "./pessoas.js?v=12"; // o sino abre o painel de notificações na própria página
import { registrarGosto, PESO } from "./gosto.js?v=2";
import { confirmarHF } from "./confirmar.js?v=33";
import { seletorDuracao, fimEscolhido, fimDaEnquete, encerrada, faltaTexto, dataCurta, resumoResultado, guardarInfoEnquete, enquetesEncerradas, textoEnqueteFim, linhaChave, MAX_PUB_MIN, lerContasEnquete, resultadoFinal, sortearFatia, pedacoDaEnquete } from "./enquetes.js?v=7";
import { definirLeitor, proteger, ehProtegido } from "./protecao.js?v=5";
import "./sem-menu-imagem.js?v=15"; // segurar a foto não abre o menu de baixar/compartilhar
import "./fotos-suaves.js?v=2"; // fotos entram suaves
import { formatarTexto, organizarHashtags, hashtagsDe, limparTitulo, partesDoTexto, MAX_TITULO, MAX_TAGS, MAX_TAG_LEN } from "./texto-pub.js?v=3";
import { modelosDe, layoutDe, desenhoModelo, abrirVisorFotos } from "./pub-modelos.js?v=5";
import { criarPlayerAudio } from "./audio-ondas.js?v=8";
import { ehVideo as ehVideoArq, naMemoria, duracaoVideo, subirVideo, erroVideo, partesDoVideo, MAX_PARTES, PARTE_S, comCapa, quadroDoVideo, capaValida } from "./video-arquivo.js?v=7";
import { enviarEmSegundoPlano } from "./envio-fundo.js?v=3";
import { escolherCapa } from "./capa-video.js?v=1";
import { limparTexto, ehTrava, AVISO_TRAVA, arquivoPerigoso, AVISO_ARQUIVO } from "./anti-trava.js?v=1";

// ---------- ícones ----------
const SIMBOLOS = `<symbol id="i-presente" viewBox="0 0 24 24"><rect x="3.5" y="8" width="17" height="4" rx="1.2"/><path d="M5.5 12v7.5h13V12M12 8v11.5"/><path d="M12 8c-1.2-3.4-5.6-3.6-5.6-1.1C6.4 8 9 8 12 8zm0 0c1.2-3.4 5.6-3.6 5.6-1.1C17.6 8 15 8 12 8z"/></symbol>
  <symbol id="i-troca" viewBox="0 0 24 24"><path d="M4 8.5h13.5M14 5l3.5 3.5L14 12M20 15.5H6.5M10 12l-3.5 3.5L10 19"/></symbol>
  <symbol id="i-mao" viewBox="0 0 24 24"><path d="M8 11.5V6.2a1.4 1.4 0 0 1 2.8 0V11M10.8 10.5V4.9a1.4 1.4 0 0 1 2.8 0v5.6M13.6 10.5V5.9a1.4 1.4 0 0 1 2.8 0v5.6M16.4 11.5V9a1.4 1.4 0 0 1 2.8 0v5.3A6.7 6.7 0 0 1 12.5 21h-.7a6 6 0 0 1-4.9-2.6l-2.8-4a1.5 1.5 0 0 1 2.3-1.9L8 14"/></symbol>
  <symbol id="i-cama" viewBox="0 0 24 24"><path d="M3 18.5v-12M3 15h18v3.5M21 15v-2.5a3 3 0 0 0-3-3h-7.5V15"/><circle cx="6.8" cy="11.8" r="1.8"/></symbol>
  <symbol id="i-casa" viewBox="0 0 24 24"><path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 01-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 014 19z"/></symbol>
<symbol id="i-fio" viewBox="0 0 24 24"><path d="M3 15c3-6 6 4 9-2s6 4 9-2"/><circle cx="12" cy="13" r="1.6" fill="currentColor"/></symbol>
<symbol id="i-curtir" viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.700 3.500 9.500A4.800 4.800 0 0 1 12 6.400a4.800 4.800 0 0 1 8.500 3.100c0 6.200-8.500 11-8.500 11z"/></symbol>
<symbol id="i-curtir-c" viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.700 3.500 9.500A4.800 4.800 0 0 1 12 6.400a4.800 4.800 0 0 1 8.500 3.100c0 6.200-8.500 11-8.500 11z" fill="currentColor"/></symbol>
<symbol id="i-fone" viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 18.5h3"/></symbol>
<symbol id="i-coracao" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.6-7.5 10-7.5 10z"/></symbol>
<symbol id="i-bloquear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></symbol>
<symbol id="i-restringir" viewBox="0 0 24 24"><path d="M12 3.5l7 3v5.2c0 4.2-2.9 7.6-7 8.8-4.1-1.2-7-4.6-7-8.8V6.5z"/><path d="M9 12h6"/></symbol>
<symbol id="i-pessoa-menos" viewBox="0 0 24 24"><circle cx="10" cy="8.5" r="3.8"/><path d="M3.5 20c1-3.4 3.6-5.3 6.5-5.3 1.4 0 2.7.4 3.8 1.2M15 16h6"/></symbol>
<symbol id="i-enviar" viewBox="0 0 24 24"><path d="M21 3.5L10.5 14M21 3.5l-6.5 17-4-6.5-6.5-4z"/></symbol>
<symbol id="i-tacha" viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/></symbol>
<symbol id="i-trofeu" viewBox="0 0 24 24"><path d="M8 4.5h8v5a4 4 0 01-8 0z"/><path d="M8 6.5H5.2a2.6 2.6 0 002.9 3.4M16 6.5h2.8a2.6 2.6 0 01-2.9 3.4M12 13.5v3.5M8.5 20h7M9.5 20l.6-3h3.8l.6 3"/></symbol>
<symbol id="i-caixa" viewBox="0 0 24 24"><path d="M5 4.5h14a1.5 1.5 0 011.5 1.5v10a1.5 1.5 0 01-1.5 1.5h-6.5L8 21v-3.5H5A1.5 1.5 0 013.5 16V6A1.5 1.5 0 015 4.5z"/><path d="M10 9.2a2 2 0 113 1.7c-.6.4-1 .8-1 1.5M12 14.6h.01"/></symbol>
<symbol id="i-mascara" viewBox="0 0 24 24"><path d="M3 8.5c3-1.6 6-2 9-2s6 .4 9 2c0 4.6-2.2 8-5 8-1.8 0-2.6-1.6-4-1.6S9.8 16.5 8 16.5c-2.8 0-5-3.4-5-8z"/><path d="M7 11c.8-.7 2-.7 2.8 0M14.2 11c.8-.7 2-.7 2.8 0"/></symbol>
<symbol id="i-relogio" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
<symbol id="i-rascunho" viewBox="0 0 24 24"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 13h6M9 16.5h4"/></symbol>
<symbol id="i-salvo" viewBox="0 0 24 24"><path d="M6.5 4.5h11v15.5L12 16l-5.5 4z"/></symbol>
<symbol id="i-fotos" viewBox="0 0 24 24"><rect x="7" y="7" width="13" height="13" rx="2.2"/><path d="M4 16V6.2A2.2 2.2 0 016.2 4H16"/></symbol>
<symbol id="i-pontos" viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/></symbol>
<symbol id="i-qr" viewBox="0 0 24 24"><rect x="4" y="4" width="6.2" height="6.2" rx="1.6"/><rect x="13.8" y="4" width="6.2" height="6.2" rx="1.6"/><rect x="4" y="13.8" width="6.2" height="6.2" rx="1.6"/><path d="M13.8 13.8h2.2v2.4M20 13.8v2.6M13.8 20h.1M17.4 17.6V20H20"/></symbol>
<symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
<symbol id="i-rosa" viewBox="0 0 24 24"><path d="M12 13.2c-2.7 0-4.6-2-4.6-4.5 0-1.6.8-2.9 1.9-3.7.3 1.1 1.3 1.9 2.7 1.9s2.4-.8 2.7-1.9c1.1.8 1.9 2.1 1.9 3.7 0 2.5-1.9 4.5-4.6 4.5z" fill="currentColor" stroke="none"/><path d="M12 13.2V21M12 17.2c-1.4-1.9-3.4-2.2-5-1.6 1 1.9 3.1 2.5 5 1.6zM12 16.2c1.2-1.5 2.9-1.7 4.2-1.2-.8 1.5-2.5 2-4.2 1.2z"/></symbol>
<symbol id="i-teia" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.6"/><circle cx="5" cy="6" r="1.8"/><circle cx="19" cy="6" r="1.8"/><circle cx="5" cy="18" r="1.8"/><circle cx="19" cy="18" r="1.8"/><path d="M9.8 10.6L6.5 7.2M14.2 10.6l3.3-3.4M9.8 13.4l-3.3 3.4M14.2 13.4l3.3 3.4"/></symbol>
<symbol id="i-loja" viewBox="0 0 24 24"><path d="M4 9.5l1.5-5h13l1.5 5M4 9.5h16M4 9.5c0 1.5 1.2 2.5 2.7 2.5S9.3 11 9.3 9.5c0 1.5 1.2 2.5 2.7 2.5s2.7-1 2.7-2.5c0 1.5 1.2 2.5 2.6 2.5S20 11 20 9.5M5.5 12v7.5h13V12M10 19.5v-4h4v4"/></symbol>
<symbol id="i-whats" viewBox="0 0 24 24"><path d="M20.5 11.7a8.5 8.5 0 01-12.6 7.5L3.5 20.5l1.3-4.2A8.5 8.5 0 1120.5 11.7z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a4.5 4.5 0 01-2.4-2.4l.8-1-1-2z"/></symbol>
<symbol id="i-lupa" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></symbol>
<symbol id="i-chat" viewBox="0 0 24 24"><path d="M20.5 11.6c0 4.3-3.8 7.6-8.5 7.6-1.2 0-2.3-.2-3.3-.6L4 20l1.2-3.6c-1.1-1.3-1.7-3-1.7-4.8C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.6z" style="fill:var(--cheio,none)"/></symbol>
<symbol id="i-sino" viewBox="0 0 24 24"><path d="M18 9.5a6 6 0 00-12 0c0 6.5-2.5 8-2.5 8h17S18 16 18 9.5z"/><path d="M10.2 20.5a2 2 0 003.6 0"/></symbol>
<symbol id="i-fechar" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
<symbol id="i-voltar" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-avancar" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
<symbol id="i-camera" viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 016.5 6h1.8l1.5-2h4.4l1.5 2h1.8A2.5 2.5 0 0120 8.5v9a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 17.5z"/><circle cx="12" cy="13" r="3.6"/></symbol>
<symbol id="i-config" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></symbol>
<symbol id="i-republicar" viewBox="0 0 24 24"><path d="M17 3.5l3 3-3 3"/><path d="M4 11.5v-1a4 4 0 014-4h12"/><path d="M7 20.5l-3-3 3-3"/><path d="M20 12.5v1a4 4 0 01-4 4H4"/></symbol>
<symbol id="i-compartilhar" viewBox="0 0 24 24"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v5.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V13"/></symbol>
<symbol id="i-lapis" viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></symbol>
<symbol id="i-grade" viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></symbol>
<symbol id="i-bussola" viewBox="0 0 24 24"><g style="stroke-width:var(--grosso)"><circle cx="10.8" cy="10.8" r="7"/><path d="M16 16l4.5 4.5"/></g></symbol>
<symbol id="i-mais" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
<symbol id="i-criar" viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/><path d="M19 15v4M17 17h4"/></symbol>
<symbol id="i-imagem" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/></symbol>
<symbol id="i-reels" viewBox="0 0 24 24"><rect x="4.5" y="2.5" width="15" height="19" rx="3"/><path d="M7.6 6.2v.01M7.6 10.1v.01M7.6 14v.01M7.6 17.9v.01M16.4 6.2v.01M16.4 10.1v.01M16.4 14v.01M16.4 17.9v.01" stroke-width="2.1"/><path d="M10.6 9.4v5.2l4-2.6z" fill="currentColor" stroke-linejoin="round"/></symbol>
<symbol id="i-alvo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/></symbol>
<symbol id="i-som" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" stroke-linejoin="round"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/></symbol>
<symbol id="i-mudo" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" stroke-linejoin="round"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></symbol>
<symbol id="i-hashtag" viewBox="0 0 24 24"><path d="M9.5 4l-2 16M16.5 4l-2 16M4.5 9h16M3.5 15h16"/></symbol>
<symbol id="i-video" viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></symbol>
<symbol id="i-lixo" viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></symbol>
<symbol id="i-enquete" viewBox="0 0 24 24"><rect x="2.8" y="3.3" width="18.4" height="17.4" rx="3.6"/><circle cx="7.9" cy="8.9" r="2.1"/><path d="M6.9 8.95l.75.75 1.35-1.45" stroke-width="1.5"/><path d="M12.2 8.9h5.3"/><circle cx="7.9" cy="15.1" r="2.1"/><path d="M12.2 15.1h3.5"/></symbol>
<symbol id="i-graf" viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></symbol>
<symbol id="i-raio" viewBox="0 0 24 24"><path d="M13.4 2.6L5.2 13.3a.6.6 0 00.5 1h5.1l-1.2 6.9c-.1.6.7.9 1 .4l8.2-10.7a.6.6 0 00-.5-1h-5.1l1.2-6.9c.1-.6-.7-.9-1-.4z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-tesoura" viewBox="0 0 24 24"><circle cx="6.5" cy="6.5" r="2.8"/><circle cx="6.5" cy="17.5" r="2.8"/><path d="M8.8 8.2L20 17M8.8 15.8L20 7"/></symbol><symbol id="i-raio-off" viewBox="0 0 24 24"><path d="M13.4 2.6L5.2 13.3a.6.6 0 00.5 1h5.1l-1.2 6.9c-.1.6.7.9 1 .4l8.2-10.7a.6.6 0 00-.5-1h-5.1l1.2-6.9c.1-.6-.7-.9-1-.4z"/><path d="M3.5 3.5l17 17"/></symbol>
<symbol id="i-figurinha" viewBox="0 0 24 24"><path d="M20 12.5V7a3 3 0 00-3-3H7a3 3 0 00-3 3v10a3 3 0 003 3h5.5z"/><path d="M12.5 20c0-4.1 3.4-7.5 7.5-7.5"/><path d="M9 9.5v.1M15 9.5v.1M8.8 14c1.6 1.4 3.4 1.6 4.7.9"/></symbol>
<symbol id="i-local" viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></symbol>
<symbol id="i-estrela" viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-selo" viewBox="0 0 24 24"><path d="M12 2.5l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 21.5l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z" fill="currentColor" stroke="none"/><path d="M8.3 12.2l2.5 2.5 5-5.2" stroke="#fff" stroke-width="2.2"/></symbol>
<symbol id="i-sair" viewBox="0 0 24 24"><path d="M15 4h3.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H15M10 16.5L14.5 12 10 7.5M14.5 12H4"/></symbol>
<symbol id="i-cadeado" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3"/></symbol>
<symbol id="i-lua" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></symbol>
<symbol id="i-varinha" viewBox="0 0 24 24"><path d="M4 20l11-11M13 7l2-2 4 4-2 2"/><path d="M8 3v3M6.5 4.5h3M19 13v3M17.5 14.5h3M4 9v2M3 10h2"/></symbol><symbol id="i-desfazer" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></symbol><symbol id="i-mic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></symbol><symbol id="i-olho" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></symbol>
<symbol id="i-destaque" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.4l1.25 3.35 3.35 1.25-3.35 1.25L12 16.6l-1.25-3.35L7.4 12l3.35-1.25z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-pincel" viewBox="0 0 24 24"><path d="M14.5 4.5l5 5L10 19c-1.2 1.2-3.6 1.6-6 1 .6-2.4-.2-4.8 1-6z"/><path d="M13 6l5 5"/></symbol>
<symbol id="i-calendario" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></symbol>
<symbol id="i-olho-off" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A9.7 9.7 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 01-3.2 3.8M6.4 7.6C4 9.3 2.5 12 2.5 12S6 18.5 12 18.5c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 004.2 4.2"/></symbol>
<symbol id="i-pessoa" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8"/><path d="M5 20c1-3.4 3.8-5.3 7-5.3s6 1.9 7 5.3"/></symbol>
<symbol id="i-ajuda" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 014.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"/></symbol>
<symbol id="i-doc" viewBox="0 0 24 24"><path d="M7 3.5h7l4 4V19a1.5 1.5 0 01-1.5 1.5h-9.5A1.5 1.5 0 015.5 19V5A1.5 1.5 0 017 3.5z"/><path d="M14 3.5V8h4M8.5 12.5h7M8.5 16h5"/></symbol>
<symbol id="i-chave" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l2.5 2.5M14 9l2 2"/></symbol>
<symbol id="i-pessoa-mais" viewBox="0 0 24 24"><circle cx="10" cy="8.5" r="3.8"/><path d="M3.5 20c1-3.4 3.6-5.3 6.5-5.3 1.4 0 2.7.4 3.8 1.2M18 13v6M15 16h6"/></symbol>
<symbol id="i-servicos" viewBox="0 0 24 24"><rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3.5 12.5h17"/></symbol>
<symbol id="i-registros" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 8.3h8M12 8.3v8.4"/></symbol>
<symbol id="i-feed" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5" style="fill:var(--cheio,none)"/><g style="stroke:var(--miolo,currentColor)"><path d="M8 8.4h.01" stroke-width="2.6"/><path d="M11.4 8.4H16M8 12.3h8M8 16h5"/></g></symbol>
<symbol id="i-maleta" viewBox="0 0 24 24"><rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3.5 12.5h17"/></symbol>
<symbol id="i-alerta" viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5h.01"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></symbol>
<symbol id="i-delivery" viewBox="0 0 24 24"><path d="M3 10h18M4 10a8 8 0 0116 0M2 14h20M4 14l1 6h14l1-6"/></symbol>
<symbol id="i-lojinha" viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 016 0v2"/></symbol>
<symbol id="i-imoveis" viewBox="0 0 24 24"><path d="M4 11.5L12 4l8 7.5M6 10v9.5h12V10M10 19.5v-5h4v5"/></symbol>
<symbol id="i-saude" viewBox="0 0 24 24"><path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/></symbol>
<symbol id="i-automotivo" viewBox="0 0 24 24"><path d="M5 13l1.6-4.4A2 2 0 018.5 7.3h7a2 2 0 011.9 1.3L19 13"/><rect x="3.5" y="13" width="17" height="4.5" rx="1.5"/><path d="M6.5 17.5v1.5M17.5 17.5v1.5M7 15.2h1.5M15.5 15.2H17"/></symbol>
<symbol id="i-comunidade" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.6" style="fill:var(--cheio,none)"/><path d="M2.8 19.6c.3-3.6 2.7-5.8 6.2-5.8s5.9 2.2 6.2 5.8z" style="fill:var(--cheio,none)"/><path d="M15.6 4.7a3.5 3.5 0 0 1 0 6.6M17.6 14.3c2.2.7 3.5 2.6 3.7 5.3"/></symbol>
<symbol id="i-envelope" viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></symbol>`;
if (!document.getElementById("hfSprite")) {
  const d = document.createElement("div");
  d.innerHTML = `<svg id="hfSprite" width="0" height="0" style="position:absolute" aria-hidden="true">${SIMBOLOS}</svg>`;
  document.body.prepend(d.firstChild);
}

// ---------- preferências (compartilhadas com as mensagens) ----------
export const CHAVE_CONFIG = "hf-chat-config";
export const config = { tema: "sistema", sons: true, mostrarOnline: true, confirmacaoLeitura: true };
try { Object.assign(config, JSON.parse(localStorage.getItem(CHAVE_CONFIG) || "{}")); } catch {}
const temaSistema = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
export function aplicarTema() {
  const escuro = config.tema === "escuro" || (config.tema === "sistema" && !!temaSistema?.matches);
  document.documentElement.dataset.theme = escuro ? "dark" : "light";
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = escuro ? "#000000" : "#ffffff";
}
export function salvarConfig() {
  try {
    const atual = JSON.parse(localStorage.getItem(CHAVE_CONFIG) || "{}");
    localStorage.setItem(CHAVE_CONFIG, JSON.stringify({ ...atual, tema: config.tema, sons: config.sons, mostrarOnline: config.mostrarOnline, confirmacaoLeitura: config.confirmacaoLeitura }));
  } catch {}
  aplicarTema();
}
// "Mostrar online" e "Confirmação de leitura" valem para a conta inteira (todos os aparelhos):
// ficam em usuarios/{uid}.privacidade, que só a própria pessoa lê.
export async function salvarPrivacidadeConta() {
  salvarConfig();
  if (!refUsuario) return;
  await fb.setDoc(refUsuario, { privacidade: { mostrarOnline: config.mostrarOnline !== false, confirmacaoLeitura: config.confirmacaoLeitura !== false } }, { merge: true });
}
temaSistema?.addEventListener?.("change", aplicarTema);
// O menu lateral também troca o tema: acompanha a mudança.
window.addEventListener("storage", (e) => { if (e.key === CHAVE_CONFIG) { try { Object.assign(config, JSON.parse(e.newValue || "{}")); } catch {} aplicarTema(); } });
aplicarTema();

// ---------- utilitários ----------
export const $ = (id) => document.getElementById(id);
export const ms = (ts) => ts?.toMillis?.() ?? 0;
export const paraData = (ts) => ts?.toDate?.() ?? (ts instanceof Date ? ts : null);
export const LIMITE_DOC = 900000;
export function el(tag, cls, texto) { const e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
export function icone(nome, classe = "i s") {
  const ns = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(ns, "svg");
  s.setAttribute("class", classe);
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS(ns, "use");
  u.setAttribute("href", "#i-" + nome);
  s.appendChild(u);
  return s;
}
export function iniciais(nome) {
  const p = String(nome || "?").trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
// Fotos e vídeos só do próprio site (seguranca.js).
export const urlSegura = (u) => midiaSegura(u);
export function pintarAvatar(alvo, foto, nome) {
  alvo.replaceChildren();
  const url = urlSegura(foto);
  if (url) {
    const img = document.createElement("img");
    img.src = url; img.alt = ""; img.loading = "lazy";
    img.onerror = () => { alvo.textContent = iniciais(nome); };
    alvo.appendChild(img);
  } else {
    alvo.textContent = iniciais(nome);
  }
}
export function pintarCapa(alvo, url) {
  alvo.querySelector("img")?.remove();
  const u = urlSegura(url);
  alvo.classList.toggle("sem-foto", !u);
  // Sem capa: um ícone de foto no meio (26/12/2026, pedido do dono).
  alvo.querySelector(".capa-vazia")?.remove();
  if (u) { const img = document.createElement("img"); img.src = u; img.alt = ""; alvo.prepend(img); }
  else { const v = el("span", "capa-vazia"); v.setAttribute("aria-hidden", "true"); v.appendChild(icone("imagem", "i")); alvo.prepend(v); }
  pintarVideoDaCapa(alvo, u || "");
}
export function nomeCidade(v) {
  if (v === "florianopolis") return "Florianópolis";
  if (v === "saojose") return "São José";
  return v || "";
}
export const numero = (n) => {
  n = Number(n) || 0;
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " mi";
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(".", ",").replace(",0", "") + " mil";
  return n.toLocaleString("pt-BR");
};
export function tempoRelativo(d) {
  if (!d) return "";
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
export function dataCompleta(d) {
  return d ? d.toLocaleString("pt-BR", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
}
export function toast(texto, aoClicar) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  if (window.__hfFlashAviso?.(texto)) return; // editor do Flash do app
  if (window.__hfTelaApp?.cobre()) { window.__hfTelaApp.aviso(texto, aoClicar); return; }
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = String(texto ?? "").replace(/(R\$|\d)\s+(?=\S)/g, "$1\u00a0"); // número junto da palavra seguinte ("1 pessoa", "R$ 15")
  t.addEventListener("click", () => { t.remove(); aoClicar?.(); });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4500);
}
export function erroAmigavel(e) {
  if (e?.code === "limite-diario" || e?.semRede || (e?.servidor && e.message)) return e.message;
  if (e?.code === "permission-denied") return emailPendente(eu) ? MSG_EMAIL : "Sem permissão para fazer isso.";
  if (e?.code === "unavailable" || /client is offline/i.test(String(e?.message || ""))) return "Sem internet. Isto aparece assim que a conexão voltar.";
  return e?.message && !e.code ? e.message : "Algo deu errado. Tente novamente.";
}
let audioCtx = null;
export function tocarSom() {
  if (config.sons === false) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // o navegador só deixa tocar depois de um toque na página
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    [[880, 0], [1320, .09]].forEach(([f, a]) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t + a);
      g.gain.exponentialRampToValueAtTime(.12, t + a + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + a + .18);
      o.connect(g).connect(audioCtx.destination);
      o.start(t + a); o.stop(t + a + .2);
    });
  } catch {}
}
// url = para onde a notificação do sistema leva (aba escondida); aoClicar = o que o aviso da página faz.
// Em ligação (19/12/2026): o aviso de mensagem cobria os botões da tela da chamada (dava para tocar nele em vez de
// Encerrar) e o som tocava por cima da conversa. Com a tela da ligação aberta não aparece; minimizada, aparece sem som.
function emLigacao() {
  const aberta = () => !!document.querySelector(".hfl:not(.minimizada)");
  try { const R = window.top.__hfLig; return { emChamada: !!R?.emChamada || aberta(), telaAberta: aberta() || !!R?.emChamada?.document?.querySelector(".hfl:not(.minimizada)") }; }
  catch { return { emChamada: aberta(), telaAberta: aberta() }; }
}
export function notificar(titulo, corpo, aoClicar, url) {
  const lig = emLigacao();
  if (lig.telaAberta) return;
  if (!lig.emChamada) tocarSom();
  if (document.hidden && "Notification" in window && Notification.permission === "granted") {
    avisoLocal(titulo, corpo, { url: url || "notificacoes.html" }).then((saiu) => { if (!saiu) toast(`${titulo}: ${corpo}`, aoClicar); });
    return;
  }
  toast(`${titulo}: ${corpo}`, aoClicar);
}

// ---------- folhas (painéis) ----------
export const pilha = [];
export function abrirFolha(id) {
  const f = $(id);
  if (!pilha.includes(id)) pilha.push(id);
  f.style.zIndex = String(5000 + pilha.length * 2); // de 2 em 2: o visor do flash aberto por cima de uma folha fica no meio (stories.js)
  f.classList.add("aberta");
  if (f.classList.contains("eh-pagina")) return; // perfil de outra pessoa: é a página, não uma janela
  document.body.classList.add("travado");
  setTimeout(() => f.querySelector("[autofocus], input:not([disabled]), textarea, button")?.focus({ preventScroll: true }), 60);
}
export function fecharFolha(id) {
  const f = $(id);
  if (!f) return;
  // A folha pode perguntar antes (ex.: "Sair da publicação?"). false = continua aberta.
  if (f.antesDeFechar && !f._liberada && f.classList.contains("aberta")) {
    const r = f.antesDeFechar();
    if (r === false) return;
    if (r && typeof r.then === "function") { r.then((ok) => { if (ok) { f._liberada = true; try { fecharFolha(id); } finally { f._liberada = false; } } }); return; }
  }
  f.classList.remove("aberta");
  const i = pilha.indexOf(id);
  if (i >= 0) pilha.splice(i, 1);
  if (!pilha.some((x) => !$(x)?.classList.contains("eh-pagina"))) document.body.classList.remove("travado");
  f.dispatchEvent(new Event("fechada"));
}
export function ligarFolha(f) {
  if (f.dataset.ligada) return;
  f.dataset.ligada = "1";
  f.addEventListener("click", (e) => { if ((e.target === f && !f.classList.contains("eh-pagina")) || e.target.closest("[data-fechar]")) fecharFolha(f.id); });
}
document.querySelectorAll(".folha").forEach(ligarFolha);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && pilha.length && !document.querySelector(".hfe-fundo, .hf-aval-fundo")) fecharFolha(pilha[pilha.length - 1]);
});
// Cria uma folha quando a página não tem (lista, opções, comentários, publicar).
export function criarFolha(id, { titulo = "", classe = "", corpoClasse = "folha-corpo", rodape = false } = {}) {
  if ($(id)) return $(id);
  const f = el("div", "folha " + classe);
  f.id = id; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-labelledby", "t_" + id);
  const cx = el("div", "folha-caixa");
  const topo = el("div", "folha-topo");
  const h = el("h2", null, titulo); h.id = "t_" + id;
  const x = el("button", "icone-btn"); x.type = "button"; x.dataset.fechar = ""; x.setAttribute("aria-label", "Fechar"); x.appendChild(icone("fechar", "i"));
  topo.append(h, x);
  const corpo = el("div", corpoClasse); corpo.id = "c_" + id;
  cx.append(topo, corpo);
  if (rodape) { const r = el("div", "folha-rodape"); r.id = "r_" + id; cx.appendChild(r); }
  f.appendChild(cx);
  document.body.appendChild(f);
  ligarFolha(f);
  return f;
}
// Lista e opções: mesmos ids que o perfil sempre usou.
function garantirLista() {
  if ($("folhaLista")) return;
  const f = criarFolha("folhaLista", { titulo: "Lista" });
  f.querySelector("h2").id = "tLista"; f.setAttribute("aria-labelledby", "tLista");
  f.querySelector(".folha-corpo").id = "listaCorpo";
}
function garantirOpcoes() {
  if ($("folhaOpcoes")) return;
  const f = criarFolha("folhaOpcoes", { titulo: "Opções", corpoClasse: "folha-corpo opcoes" });
  f.querySelector("h2").id = "tOpcoes"; f.setAttribute("aria-labelledby", "tOpcoes");
  f.querySelector(".folha-corpo").id = "opcoesCorpo";
}
export function abrirLista(titulo) {
  garantirLista();
  $("tLista").textContent = titulo;
  const corpo = $("listaCorpo");
  corpo.replaceChildren();
  abrirFolha("folhaLista");
  return corpo;
}
export function abrirOpcoes(titulo, opcoes, nota = "") {
  // Com a tela do app por cima (tela-nativa.js), o menu é o do app.
  if (window.__hfTelaApp?.cobre()) { window.__hfTelaApp.menu(titulo, opcoes, nota); return; }
  garantirOpcoes();
  $("tOpcoes").textContent = titulo;
  const corpo = $("opcoesCorpo");
  corpo.replaceChildren();
  opcoes.filter(Boolean).forEach((o) => {
    const b = document.createElement("button");
    b.type = "button";
    if (o.perigo) b.className = "perigo";
    if ("marcado" in o) { b.className = "op-escolha"; b.setAttribute("aria-pressed", String(!!o.marcado)); } // uma escolha entre várias: bolinha marcada
    const t = document.createElement("span");
    t.textContent = o.rotulo;
    if (o.sub) { const sm = document.createElement("small"); sm.textContent = o.sub; t.appendChild(sm); }
    if ("marcado" in o) { const r = document.createElement("i"); r.className = "op-bola"; b.append(t, r); } else b.append(icone(o.icone, "i"), t);
    b.addEventListener("click", async () => { fecharFolha("folhaOpcoes"); await o.fn(); });
    corpo.appendChild(b);
  });
  if (nota) { const p = document.createElement("p"); p.className = "op-nota"; p.textContent = nota; corpo.appendChild(p); }
  abrirFolha("folhaOpcoes");
}

// ---------- estado da conta ----------
export let fb = {}, authFns = {}, storageFns = null;
export let eu = null, refUsuario = null, dados = {};
export const perfis = new Map();
export let meusSeguindo = new Set();
export let meusBloqueios = new Set();   // quem eu bloqueei
export let bloqueadoPor = new Set();    // quem me bloqueou
export let restritos = new Set();       // quem eu restringi
export const escondido = (uid) => meusBloqueios.has(uid) || bloqueadoPor.has(uid);
// Silenciados: continua seguindo, mas as publicações e os flashes da pessoa não aparecem no Diário (usuarios.silenciados).
export let silenciados = new Set();
export const silenciado = (uid) => silenciados.has(uid);
export async function alternarSilenciar(uid, nome = "") {
  const ja = silenciados.has(uid);
  try {
    await fb.setDoc(refUsuario, { silenciados: ja ? fb.arrayRemove(uid) : fb.arrayUnion(uid) }, { merge: true });
    if (ja) silenciados.delete(uid); else silenciados.add(uid);
    dados.silenciados = [...silenciados];
    toast(ja ? `${nome || "Pessoa"} voltou a aparecer no seu Diário` : `${nome || "Pessoa"} silenciada: você continua seguindo, mas não vê as publicações e os flashes no Diário`);
    return !ja;
  } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); return ja; }
}
// Ganchos que cada página pode trocar.
export const ganchos = {
  // Na rede, o perfil abre por cima e esta página (comentários, rolagem, flash) fica como está; fora dela, troca de página.
  async abrirPerfil(uid, { aoFechar } = {}) {
    if (!uid) return; const S = casca();
    if (uid !== eu?.uid && S?.abrirPerfil) { try { if (await S.abrirPerfil(uid, window, { aoFechar })) return; } catch {} }
    window.__hfNavegando = true; location.href = uid === eu?.uid ? "usuarios.html" : `usuarios.html?perfil=${encodeURIComponent(uid)}`;
  },
  aposSeguir: () => {},
  aposBloqueio: () => {}
};

// Consulta com ordem por data. Precisa de um índice no Firebase; enquanto ele não existir,
// usa a consulta simples (sem ordem) para a página não ficar vazia.
export async function lerOrdenado(ordenada, simples) {
  try { return await fb.getDocs(ordenada); }
  catch (e) { if (e?.code !== "failed-precondition") throw e; console.warn("Índice do Firebase ainda não criado:", e.message); return fb.getDocs(simples); }
}

export function obterPerfil(uid) {
  if (!uid) return Promise.resolve({});
  // Nome e foto de outras pessoas: a cópia do aparelho vale por 30 min (o próprio perfil sempre do servidor).
  if (!perfis.has(uid)) perfis.set(uid, (uid === eu?.uid ? fb.getDoc(fb.doc(fb.db, "perfis_publicos", uid)) : docComValidade(fb, ["perfis_publicos", uid], 30 * 60000, { velho: 3 * 864e5 })).then((s) => (s.exists() ? s.data() : {})).catch(() => ({})));
  return perfis.get(uid);
}
// Conteúdo de outra pessoa que ligou "Proteger minhas fotos e publicações": some ao imprimir e ganha a marca d'água
// com o @ de quem vê (protecao.js). `midias` = onde vai a marca d'água (elemento, lista ou função que devolve).
export function protegerSe(uid, bloco, midias) {
  if (!uid || !bloco || uid === eu?.uid) return Promise.resolve(false);
  return obterPerfil(uid).then((p) => {
    if (!ehProtegido(p)) return false;
    proteger(bloco, { midias: typeof midias === "function" ? midias() : midias });
    return true;
  }).catch(() => false);
}
export { proteger, ehProtegido };
// Roda fn uma vez, quando o elemento chega perto da tela (contadores de cada publicação
// só são lidos para o que a pessoa realmente vê).
const vigiaTela = "IntersectionObserver" in window ? new IntersectionObserver((itens) => itens.forEach((i) => {
  if (!i.isIntersecting) return;
  vigiaTela.unobserve(i.target); const fn = i.target.__aoAparecer; delete i.target.__aoAparecer; fn?.();
}), { rootMargin: "900px 0px" }) : null;
export function quandoVisivel(elemento, fn) {
  if (!vigiaTela) { fn(); return; }
  elemento.__aoAparecer = fn;
  vigiaTela.observe(elemento);
}

// Funções do Storage (fotos e vídeos). Uma busca só; devolve null se estiver desligado ou não carregar.
let buscaStorage = null;
export function ligarStorage() {
  return buscaStorage ||= (async () => {
    await window.firebaseStoragePronto;
    if (window.firebaseStorage) try { storageFns = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js"); } catch { storageFns = null; }
    if (!storageFns) buscaStorage = null; // tenta de novo na próxima vez
    return storageFns;
  })();
}
const noMaximo = (promessa, msMax) => Promise.race([promessa, new Promise((r) => setTimeout(r, msMax))]);

// Salva uma imagem: no Storage se estiver ativo, senão dentro do documento.
export async function salvarImagem(dataUrl, caminho) {
  if (!storageFns) await noMaximo(ligarStorage(), 8000);
  if (storageFns && window.firebaseStorage) {
    try {
      // Nome único a cada envio: a foto trocada nunca aparece velha, e o aparelho guarda cada foto em cache por 1 ano.
      const r = storageFns.ref(window.firebaseStorage, caminho.replace(/(\.[a-z0-9]+)$/i, `_${Date.now().toString(36)}$1`));
      await storageFns.uploadBytes(r, dataUrlParaBlob(dataUrl), { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" });
      return await storageFns.getDownloadURL(r);
    } catch (e) { console.warn("Storage indisponível, salvando no documento:", e); }
  }
  if (dataUrl.length > LIMITE_DOC) throw new Error("Imagem grande demais. Tente outra foto.");
  return dataUrl;
}

// Conecta ao Firebase, confere o login e carrega a conta.
// sincronizar: mantém o perfil público em dia (feito pelo perfil).
export async function iniciarRede({ sincronizar = false } = {}) {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseAuth || !window.firebaseDb) throw new Error("Não foi possível conectar ao Help Floripa. Abra esta página pelo Help Floripa e verifique sua internet.");
  const [auth, firestore] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);
  authFns = auth;
  fb = { ...comReserva(firestore), db: window.firebaseDb };
  // O Storage carrega junto, sem segurar a página: se demorar, ele entra depois (salvarImagem espera por ele).
  const storageVindo = ligarStorage();
  const usuario = await new Promise((ok) => {
    const parar = auth.onAuthStateChanged(window.firebaseAuth, (u) => { parar(); ok(u); });
  });
  if (!usuario) { if (window.__hfIrLogin) { window.__hfIrLogin(); throw new Error("Entre na sua conta."); } location.href = "login.html?redirect=" + encodeURIComponent(location.pathname.split("/").pop() + location.search); throw new Error("Entre na sua conta."); }
  await noMaximo(storageVindo, 1500);
  eu = usuario;
  refUsuario = fb.doc(fb.db, "usuarios", eu.uid);
  const refPub = fb.doc(fb.db, "perfis_publicos", eu.uid);
  // Conta e perfil público: da cópia do aparelho na hora (rapido.js) e do servidor por trás. As gravações que dependem
  // dos dados (sincronizar o público, palavras de busca, e-mail novo) só rodam com a versão do servidor.
  const montar = (snap, pubSnap) => {
    const novo = snap?.exists() ? snap.data() : {};
    for (const k of Object.keys(dados || {})) if (!(k in novo)) delete dados[k];
    Object.assign(dados, novo);
    dados.nome = dados.nome || eu.displayName || "Usuário";
    dados.email = eu.email || dados.email || "";
    dados.cidade = dados.cidade || dados.cidadeNome || "";
    juntarVistosDaConta(dados.vistos);
    if (dados.privacidade) {
      config.mostrarOnline = dados.privacidade.mostrarOnline !== false;
      config.confirmacaoLeitura = dados.privacidade.confirmacaoLeitura !== false;
      salvarConfig();
    }
    // Privacidade do social e do duo ficam no perfil público: lê ANTES de sincronizar,
    // senão a leitura pega só os campos da gravação pendente e volta tudo para o padrão.
    const pub = pubSnap?.exists() ? pubSnap.data() : {};
    if (pub.socialVisibilidade) dados.socialVisibilidade = pub.socialVisibilidade;
    // Duo no perfil (duo-modo.js): "Só a rosinha" e a gaveta ficam na conta; no público pode estar o valor parecido
    // (rosa/gaveta-fixa → foto, gaveta → clicavel) enquanto as regras novas não forem publicadas.
    const RESERVA_DUO = { gaveta: "clicavel", "gaveta-fixa": "foto", rosa: "foto" };
    if (pub.duoCapa && RESERVA_DUO[dados.duoCapa] !== pub.duoCapa) dados.duoCapa = pub.duoCapa;
    if (!dados.nickname && pub.nickname) dados.nickname = pub.nickname;
    // Proteção de conteúdo (protecao.js): a opção da pessoa e o @ dela para a marca d'água no que ela vê dos outros.
    dados.protegido = pub.protegido === true;
    definirLeitor({ nick: dados.nickname, nome: dados.nome });
    return pub;
  };
  const gravacoes = (snap, pubSnap, pub) => {
    // E-mail trocado pelo link de confirmação: atualiza a cópia guardada na conta.
    const salvo = snap?.exists() ? snap.data().email : "";
    if (eu.email && snap?.exists() && salvo && salvo !== eu.email) fb.setDoc(refUsuario, { email: eu.email }, { merge: true }).catch(() => {});
    // Perfil público em dia com a conta (pelo servidor, functions/perfil.js): só manda o que está diferente.
    if (sincronizar) {
      const conta = { nome: dados.nome, cidade: dados.cidade || "", fotoPerfil: dados.fotoPerfil || "", fotoCapa: dados.fotoCapa || "", bio: dados.bio || "" };
      if (dados.uf && dados.cidadeIbge) Object.assign(conta, { uf: dados.uf, cidadeIbge: dados.cidadeIbge });
      if (!pub.nickname && dados.nickname) conta.nickname = dados.nickname;
      const dif = Object.fromEntries(Object.entries(conta).filter(([k, v]) => (pub[k] ?? "") !== v));
      // Palavras da busca antigas ou faltando: mandar o nome faz o servidor calcular de novo.
      if (pubSnap?.exists() && JSON.stringify(pub.busca || []) !== JSON.stringify(palavrasBusca(pub.nome || dados.nome, pub.nickname || dados.nickname))) dif.nome = dados.nome;
      if (Object.keys(dif).length) import("./funcoes.js?v=9").then((m) => m.salvarPerfil(dif))
        .catch((e) => console.warn("Perfil público não sincronizado:", e?.message || e));
    }
    // Social privado nas regras: acerta o "publico" dos vínculos 1× por sessão (social-vis.js).
    import("./social-vis.js?v=2").then((m) => m.sincronizarNaSessao(fb.db, eu.uid)).catch(() => {});
  };
  // undefined = a versão do servidor ainda não chegou; null = o perfil público não pôde ser lido.
  let fU, fP, feito = false, inicial = true;
  const talvez = () => {
    if (feito || fU === undefined || fP === undefined) return;
    feito = true;
    if (inicial) return; // tudo já veio do servidor na primeira leitura: as gravações rodam lá embaixo
    const pubF = montar(fU, fP);
    gravacoes(fU, fP, pubF);
    restritos = new Set(Array.isArray(dados.restritos) ? dados.restritos : []);
    silenciados = new Set(Array.isArray(dados.silenciados) ? dados.silenciados : []);
    try { window.dispatchEvent(new CustomEvent("hf:dados-conta")); } catch {}
  };
  // Sem internet e sem cópia no aparelho (ex.: Notas dentro do Mensagens, que guarda só na memória): a página abre com os
  // dados do login e lê a conta quando a internet voltar (antes aparecia "Failed to get document because the client is
  // offline" e a página parava).
  const semRede = (e) => e?.code === "unavailable" || navigator.onLine === false || /offline/i.test(String(e?.message || ""));
  let semConta = false;
  const [snap, pubSnap] = await Promise.all([
    docRapido(fb, refUsuario, (s) => { fU = s; talvez(); }).catch((e) => { if (!semRede(e)) throw e; semConta = true; return null; }),
    docRapido(fb, refPub, (s) => { fP = s; talvez(); }).catch(() => null),
  ]);
  if (semConta) addEventListener("online", () => {
    Promise.all([fb.getDoc(refUsuario), fb.getDoc(refPub).catch(() => null)])
      .then(([u, p]) => { fU = u; fP = p; feito = false; talvez(); }).catch(() => {});
  }, { once: true });
  if (snap && !snap.metadata?.fromCache) fU = snap;
  if (!pubSnap?.metadata?.fromCache) fP = pubSnap;
  const pub = montar(snap, pubSnap);
  if (fU !== undefined && fP !== undefined) { feito = true; gravacoes(snap, pubSnap, pub); }
  inicial = false;
  talvez();
  conferirEmail(eu);
  await carregarPrivacidade().catch((e) => console.warn("Bloqueios:", e));
  // Nome ou foto mudaram desde a última vez: as publicações antigas passam a mostrar os de agora.
  setTimeout(() => atualizarMinhasPublicacoes().catch((e) => console.warn("Publicações com o nome novo:", e)), 2500);
  return { eu, dados };
}

// Nome e foto que vão junto na publicação, no comentário e na republicação: os do perfil público de AGORA (as regras só
// aceitam estes; a conta pode estar um instante à frente dele). foto só se for um link. Sem resposta: os da conta.
async function autorAgora() {
  const doc = (n, f) => ({ nome: String(n || ""), foto: urlSegura(f).startsWith("https://") ? f : "" });
  const s = await noMaximo(fb.getDoc(fb.doc(fb.db, "perfis_publicos", eu.uid)).catch(() => null), 5000);
  if (!s || (!s.exists() && s.metadata.fromCache)) return doc(dados.nome, dados.fotoPerfil);
  return s.exists() ? doc(s.data().nome, s.data().fotoPerfil) : { nome: "", foto: "" };
}

// Cada publicação guarda o nome e a foto de quando foi feita (o Flash, os cartões enviados no Mensagens, a grade e a
// lista de quem comentou usam essa cópia). Quando a pessoa muda o nome ou a foto, as publicações dela recebem os novos.
// Roda uma vez por mudança (marca no aparelho) e só grava nas que estão diferentes.
const assinaturaPerfil = () => `${dados.nome || ""}|${String(dados.fotoPerfil || "").length}:${String(dados.fotoPerfil || "").slice(-24)}`;
export async function atualizarMinhasPublicacoes({ forcar = false } = {}) {
  if (!eu || !dados.nome) return 0;
  const chave = "hf-pub-perfil-" + eu.uid, assin = assinaturaPerfil();
  try { if (!forcar && localStorage.getItem(chave) === assin) return 0; } catch {}
  // Os do perfil público (só eles as regras aceitam). Ainda diferentes dos da conta: fica para a próxima vez.
  const pub = (await fb.getDoc(fb.doc(fb.db, "perfis_publicos", eu.uid))).data();
  if (!pub?.nome || pub.nome !== dados.nome || (pub.fotoPerfil || "") !== (dados.fotoPerfil || "")) return 0;
  const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.where("autorId", "==", eu.uid), fb.limit(300)));
  const foto = dados.fotoPerfil || "";
  const velhas = snap.docs.filter((d) => { const p = d.data(); if (p.guardado) return false; return (p.nome || "") !== dados.nome || (p.fotoPerfil || "") !== foto; });
  let ok = 0, falhou = 0;
  // Uma por uma (não em lote): uma publicação perto do limite de 1 MB não pode impedir as outras.
  for (let i = 0; i < velhas.length; i += 10) {
    const r = await Promise.allSettled(velhas.slice(i, i + 10).map((d) => fb.updateDoc(d.ref, { nome: dados.nome, fotoPerfil: foto })));
    r.forEach((x) => (x.status === "fulfilled" ? ok++ : falhou++));
  }
  if (!falhou) { try { localStorage.setItem(chave, assin); } catch {} }
  return ok;
}

// ---------- bloqueios e restrições ----------
// Seguiu/bloqueou depois que uma leitura começou: a resposta atrasada do servidor não desfaz a mudança na tela.
let mexeuRede = 0;
export async function carregarPrivacidade() {
  const col = fb.collection(fb.db, "bloqueios");
  // Válidos por 10 min no aparelho (quem você bloqueia muda na hora; as regras do Firestore valem sempre). Depois disso,
  // até 3 dias, a página abre com a cópia e a versão do servidor entra por trás (antes cada abertura do app esperava a
  // internet aqui antes de mostrar qualquer coisa).
  const VELHO = 3 * 864e5, desde = Date.now();
  const [meus, deles] = await Promise.all([
    docsComValidade(fb, "bloq-meus-" + eu.uid, fb.query(col, fb.where("bloqueadorId", "==", eu.uid)), 10 * 60000,
      { velho: VELHO, aoAtualizar: (s) => { if (mexeuRede < desde) meusBloqueios = new Set(s.docs.map((d) => d.data().bloqueadoId)); } }).catch(() => null),
    docsComValidade(fb, "bloq-deles-" + eu.uid, fb.query(col, fb.where("bloqueadoId", "==", eu.uid)), 10 * 60000,
      { velho: VELHO, aoAtualizar: (s) => { bloqueadoPor = new Set(s.docs.map((d) => d.data().bloqueadorId)); } }).catch(() => null)
  ]);
  meusBloqueios = new Set(meus ? meus.docs.map((d) => d.data().bloqueadoId) : []);
  bloqueadoPor = new Set(deles ? deles.docs.map((d) => d.data().bloqueadorId) : []);
  restritos = new Set(Array.isArray(dados.restritos) ? dados.restritos : []);
  silenciados = new Set(Array.isArray(dados.silenciados) ? dados.silenciados : []);
}
export async function removerSeguidor(uid, nome) {
  if (!await confirmarHF({ titulo: `Remover ${nome || "esta pessoa"}?`, texto: "Ela deixa de seguir você e não será avisada.", ok: "Remover", icone: "pessoa" })) return false;
  try {
    await fb.deleteDoc(fb.doc(fb.db, "relacoes", `${uid}_${eu.uid}`));
    ganchos.aposSeguir();
    toast("Seguidor removido");
    return true;
  } catch (e) { toast("Não foi possível remover: " + erroAmigavel(e)); return false; }
}
export async function bloquear(uid, nome) {
  if (!await confirmarHF({ titulo: `Bloquear ${nome || "esta pessoa"}?`, texto: "Vocês deixam de se seguir. Ela não consegue abrir seu perfil, seguir você nem enviar mensagens, e suas publicações deixam de aparecer para ela. Ela não será avisada.", ok: "Bloquear", icone: "bloquear" })) return false;
  try {
    await fb.setDoc(fb.doc(fb.db, "bloqueios", `${eu.uid}_${uid}`), { bloqueadorId: eu.uid, bloqueadoId: uid, criadoEm: fb.serverTimestamp() });
    const ids = [eu.uid, uid].sort();
    await Promise.all([
      fb.deleteDoc(fb.doc(fb.db, "relacoes", `${eu.uid}_${uid}`)).catch(() => {}),
      fb.deleteDoc(fb.doc(fb.db, "relacoes", `${uid}_${eu.uid}`)).catch(() => {}),
      fb.deleteDoc(fb.doc(fb.db, "vinculos", `${ids[0]}_${ids[1]}`)).catch(() => {})
    ]);
    meusBloqueios.add(uid); mexeuRede = Date.now();
    meusSeguindo.delete(uid);
    ganchos.aposSeguir(); ganchos.aposBloqueio();
    toast(`${nome || "Conta"} bloqueada`);
    return true;
  } catch (e) { toast("Não foi possível bloquear: " + erroAmigavel(e)); return false; }
}
export async function desbloquear(uid) {
  try {
    await fb.deleteDoc(fb.doc(fb.db, "bloqueios", `${eu.uid}_${uid}`));
    meusBloqueios.delete(uid); mexeuRede = Date.now();
    ganchos.aposBloqueio();
    toast("Conta desbloqueada");
    return true;
  } catch (e) { toast("Não foi possível desbloquear: " + erroAmigavel(e)); return false; }
}
export async function alternarRestricao(uid, nome) {
  const restringir = !restritos.has(uid);
  if (restringir && !await confirmarHF({ titulo: `Restringir ${nome || "esta pessoa"}?`, texto: "As mensagens dela vão para \"Restritas\", sem notificação, e ela não vê quando você leu. Ela não será avisada.", ok: "Restringir", icone: "alerta" })) return false;
  try {
    await fb.setDoc(refUsuario, { restritos: restringir ? fb.arrayUnion(uid) : fb.arrayRemove(uid) }, { merge: true });
    if (restringir) restritos.add(uid); else restritos.delete(uid);
    dados.restritos = [...restritos];
    ganchos.aposBloqueio();
    toast(restringir ? "Conta restrita" : "Restrição removida");
    return true;
  } catch (e) { toast("Não foi possível alterar: " + erroAmigavel(e)); return false; }
}

// ---------- seguir ----------
export let meusSeguindoPronto = Promise.resolve();
export let seguindoCerto = false; // já se sabe quem você segue?
// Seguiu ou deixou de seguir em outra aba da rede (o perfil por cima das Notificações...): os botões daqui acompanham.
addEventListener("storage", (e) => {
  if (e.key !== "hf-seguiu" || !e.newValue || !eu) return;
  try { const x = JSON.parse(e.newValue); if (x.eu !== eu.uid) return; mexeuRede = Date.now(); if (x.on) meusSeguindo.add(x.uid); else meusSeguindo.delete(x.uid); } catch { return; }
  document.querySelectorAll("[data-seguir]").forEach((b) => b.pintar?.()); window.dispatchEvent(new CustomEvent("hf:seguindo"));
});
export function carregarMeusSeguindo() {
  // Quem você segue: cópia do aparelho por 15 min (seguir/deixar de seguir atualiza a cópia na hora).
  // Passou dos 15 min: abre com a cópia (até 3 dias) e a lista do servidor entra por trás.
  const desde = Date.now();
  // Resposta vazia sem internet não quer dizer "não segue ninguém": aí não se sabe (seguindoCerto), e a lista não mostra "Seguir" para quem você já segue.
  const usar = (snap) => { if (snap.empty && snap.metadata?.fromCache) return; meusSeguindo = new Set(snap.docs.map((d) => d.data().alvoId)); seguindoCerto = true; };
  meusSeguindoPronto = docsComValidade(fb, "seguindo-" + eu.uid, fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where("seguidorId", "==", eu.uid), fb.limit(500)), 15 * 60000,
    { velho: 3 * 864e5, aoAtualizar: (s) => { if (mexeuRede >= desde) return; usar(s); try { window.dispatchEvent(new CustomEvent("hf:seguindo")); } catch {} } })
    .then(usar)
    .catch((e) => console.warn("Quem você segue:", e));
  return meusSeguindoPronto;
}
export async function alternarSeguir(uid) {
  const ref = fb.doc(fb.db, "relacoes", `${eu.uid}_${uid}`);
  mexeuRede = Date.now();
  if (meusSeguindo.has(uid)) { await fb.deleteDoc(ref); meusSeguindo.delete(uid); }
  else { await fb.setDoc(ref, { tipo: "seguir", seguidorId: eu.uid, alvoId: uid, criadoEm: fb.serverTimestamp() }); meusSeguindo.add(uid); }
  try { localStorage.setItem("hf-seguiu", JSON.stringify({ eu: eu.uid, uid, on: meusSeguindo.has(uid), em: Date.now() })); } catch {}
  ganchos.aposSeguir();
  return meusSeguindo.has(uid);
}
// aoSeguindo: já segue = em vez de deixar de seguir na hora, abre as opções (perfil de outra pessoa).
export function botaoSeguir(uid, { meSegue = false, mini = true, aoSeguindo = null } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.seguir = uid;
  b.pintar = () => {
    const sigo = meusSeguindo.has(uid);
    b.className = `btn ${mini ? "mini " : ""}${sigo ? "seguindo" : "pri"}`;
    b.textContent = sigo ? "Seguindo" : (meSegue ? "Seguir de volta" : "Seguir");
  };
  b.pintar();
  b.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (aoSeguindo && meusSeguindo.has(uid)) { aoSeguindo(); return; }
    b.disabled = true;
    try { await alternarSeguir(uid); }
    catch (err) { toast("Não foi possível seguir: " + erroAmigavel(err)); }
    finally { b.disabled = false; document.querySelectorAll("[data-seguir]").forEach((x) => x.pintar?.()); }
  });
  return b;
}
// Nome e sobrenome em listas e publicações (17/11/2026, pedido dele): "Bianca suelane da Silva Dantas" → "Bianca Dantas".
// O nome inteiro continua no perfil e no title (passar o dedo/mouse mostra).
export const nomeCurto = (n) => { const ps = String(limparTexto(n) || "").trim().split(/\s+/).filter(Boolean); return ps.length <= 2 ? ps.join(" ") : `${ps[0]} ${ps[ps.length - 1]}`; };
export function linhaPessoa({ uid, nome, foto, sub, quando, nova, meSegue, aoClicar, semSeguir, acoes }) {
  const l = document.createElement("div");
  l.className = "linha" + (nova ? " nova" : "");
  l.tabIndex = 0;
  l.setAttribute("role", "button");
  const av = document.createElement("div");
  av.className = "avatar";
  pintarAvatar(av, foto, nome);
  const t = document.createElement("div");
  t.className = "txt";
  const s = document.createElement("strong");
  s.textContent = nome === "Você" ? nome : nomeCurto(nome) || "Usuário"; if (nome) s.title = nome;
  t.appendChild(s);
  if (sub) { const sm = document.createElement("small"); sm.textContent = sub; t.appendChild(sm); }
  l.append(av, t);
  if (quando) { const q = document.createElement("span"); q.className = "quando"; q.textContent = quando; l.appendChild(q); }
  if ((uid && uid !== eu.uid && !semSeguir) || acoes?.length) {
    const box = document.createElement("div");
    box.className = "acoes-linha";
    if (uid && uid !== eu.uid && !semSeguir) box.appendChild(botaoSeguir(uid, { meSegue }));
    (acoes || []).forEach((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn mini ${a.classe || "sec"}`;
      b.textContent = a.rotulo;
      b.addEventListener("click", async (e) => { e.stopPropagation(); b.disabled = true; try { await a.fn(b, l); } finally { b.disabled = false; } });
      box.appendChild(b);
    });
    l.appendChild(box);
  }
  const abrir = aoClicar || (() => ganchos.abrirPerfil(uid));
  l.addEventListener("click", abrir);
  l.addEventListener("keydown", (e) => { if (e.target === l && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(); } });
  return l;
}
// Pessoas marcadas/mencionadas como nas redes: até 3 fotinhas empilhadas (+N no resto) e "com Ana, Bruno e mais 2".
// Tocar abre a lista (cada pessoa leva ao perfil). Usado no Diário (todos os tipos), na tela da publicação, nos Reels
// e no Flash (menções). opc = { titulo, prefixo, classe, aoAbrir(), aoFechar() }
export function pessoasEmPilha(uids, opc = {}) {
  const lista = [...new Set((uids || []).filter(Boolean))].slice(0, 10);
  const b = el("button", "pilha-pessoas" + (opc.classe ? " " + opc.classe : "")); b.type = "button";
  if (!lista.length) { b.hidden = true; return b; }
  const rostos = el("span", "pilha-rostos");
  lista.slice(0, 3).forEach((u) => { const a = el("span", "avatar"); rostos.appendChild(a); obterPerfil(u).then((p) => pintarAvatar(a, p.fotoPerfil, p.nome)).catch(() => pintarAvatar(a, "", "?")); });
  if (lista.length > 3) rostos.appendChild(el("span", "pilha-mais", "+" + (lista.length - 3)));
  const tx = el("span", "pilha-tx");
  const pref = opc.prefixo ?? "com";
  const pintarTx = (nomes) => {
    tx.replaceChildren();
    if (pref) tx.appendChild(document.createTextNode(pref + " "));
    const mostra = nomes.slice(0, lista.length > 2 ? 1 : 2);
    mostra.forEach((n, i) => { if (i) tx.appendChild(document.createTextNode(" e ")); tx.appendChild(el("b", null, n)); });
    const resto = Math.max(opc.total || 0, lista.length) - mostra.length;
    if (resto > 0) { tx.appendChild(document.createTextNode(" e ")); tx.appendChild(el("b", null, resto === 1 ? "mais 1 pessoa" : `mais ${resto} pessoas`)); }
  };
  pintarTx(lista.map(() => "..."));
  Promise.all(lista.slice(0, 2).map((u) => obterPerfil(u).then((p) => String(p.nome || "Usuário").split(" ")[0]).catch(() => "Usuário"))).then(pintarTx);
  b.setAttribute("aria-label", `${opc.titulo || "Pessoas marcadas"}: ${lista.length}`);
  b.append(rostos, tx);
  b.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (opc.aoTocar) { opc.aoTocar(); return; }
    opc.aoAbrir?.();
    const corpo = abrirLista(opc.titulo || (lista.length === 1 ? "Pessoa marcada" : `${lista.length} pessoas marcadas`));
    const f = $("folhaLista");
    if (opc.aoFechar) { const volta = () => { f?.removeEventListener("fechada", volta); opc.aoFechar(); }; f?.addEventListener("fechada", volta); }
    const ps = await Promise.all(lista.map((u) => obterPerfil(u).then((p) => ({ uid: u, ...p })).catch(() => ({ uid: u }))));
    // opc.ocultos: menções ocultas (só o autor recebe a lista com elas): olho cortado + "Oculta · só você vê", no fim.
    const ocultos = new Set(opc.ocultos || []);
    if (ocultos.size) ps.sort((x, y) => ocultos.has(x.uid) - ocultos.has(y.uid));
    ps.forEach((p) => {
      const l = linhaPessoa({ uid: p.uid, nome: p.nome || "Usuário", foto: p.fotoPerfil, sub: p.nickname ? "@" + p.nickname : "", aoClicar: () => { fecharFolha("folhaLista"); opc.aoPerfil?.(); (opc.abrirPerfil || ganchos.abrirPerfil)(p.uid); } });
      if (ocultos.has(p.uid)) {
        l.classList.add("linha-oculta");
        const sm = l.querySelector(".txt small") || l.querySelector(".txt").appendChild(document.createElement("small"));
        sm.replaceChildren(icone("olho-off", "i xs"), document.createTextNode(` Oculta · só você vê${p.nickname ? " · @" + p.nickname : ""}`));
        l.setAttribute("aria-label", `${p.nome || "Usuário"}: menção oculta, só você vê`);
      }
      corpo.appendChild(l);
    });
  });
  return b;
}
export async function compartilharPerfil(uid, nome) {
  const url = `${location.origin}${location.pathname.replace(/[^/]*$/, "")}usuarios.html?perfil=${encodeURIComponent(uid)}`;
  try {
    if (navigator.share) { await navigator.share({ title: `${nome || "Perfil"} no Help Floripa`, url }); return; }
    await navigator.clipboard.writeText(url);
    toast("Link do perfil copiado");
  } catch (e) { if (e?.name !== "AbortError") toast("Não foi possível compartilhar."); }
}

// =====================================================
// Curtidas e comentários das publicações. Desde 26/12/2026 a rede social usa CORAÇÃO (um toque; estrelas só nos negócios):
// curtir grava nota 5 e descurtir apaga; as notas de 1 a 5 de antes valem todas como uma curtida (o que conta é o total).
// curtidas/{postId}_{uid}        { postId, uid, postAutorId, nota (1 a 5), criadoEm, atualizadoEm? }
// comentarios/{auto}             { postId, postAutorId, autorId, nome, foto, texto, respostaA?, respostaAutorId?, criadoEm, editadoEm?, oculto? }
// comentarios_ocultos/{id}       { dados (o comentário inteiro), autorId, postAutorId, por, em } — oculto vira esqueleto
// curtidas_comentarios/{cId}_{uid} { comentarioId, uid, criadoEm }
// =====================================================
const cacheEstrelas = new Map();   // postId -> { media, n, minha }
const cacheNComent = new Map();    // postId -> n
// Estrelas e nº de comentários de cada publicação: guardados no aparelho por 5 min
// (voltar ao diário não lê tudo de novo). O que a própria pessoa faz atualiza na hora.
const CONTADORES = "hf-contadores", CONT_VALIDADE = 5 * 60000;
let contadores = null;
function contador(k) {
  if (!contadores) { try { contadores = JSON.parse(localStorage.getItem(CONTADORES) || "{}") || {}; } catch { contadores = {}; } }
  const c = contadores[k];
  return c && Date.now() - c.em < CONT_VALIDADE ? c.v : undefined;
}
// O último número conhecido (até 3 dias): aparece já no primeiro desenho; o de agora entra por trás.
const CONT_VELHO = 3 * 86400000;
const contadorVelho = (k) => { contador(k); return contadores[k]?.v; };
let gravandoCont = 0;
function guardarContador(k, v) {
  contador(k); contadores[k] = { v, em: Date.now() };
  clearTimeout(gravandoCont);
  gravandoCont = setTimeout(() => {
    const agora = Date.now();
    contadores = Object.fromEntries(Object.entries(contadores).filter(([, c]) => agora - c.em < CONT_VELHO).sort((a, b) => a[1].em - b[1].em).slice(-600));
    try { localStorage.setItem(CONTADORES, JSON.stringify(contadores)); } catch {}
  }, 300);
}
async function precisaEmail() {
  if (!emailPendente(eu)) return false;
  if (await conferirEmail(eu)) return false;
  toast(MSG_EMAIL);
  return true;
}
// ---------- curtidas das publicações ----------
// diario_notas/{postId} = { total, soma, n1..n5 }: o resumo muda junto com cada nota (mesma gravação) e as
// regras conferem a conta. Uma leitura mostra a média e a distribuição, com 10 ou 1 milhão de notas.
// Publicação sem resumo (de antes): conta no servidor quantas notas de cada (5 contagens, sem ler as notas).
const refResumo = (postId) => fb.doc(fb.db, "diario_notas", postId);
function resumoDe(d) {
  const dist = [1, 2, 3, 4, 5].map((k) => Math.max(0, Math.round(Number(d?.["n" + k]) || 0)));
  const total = dist.reduce((a, b) => a + b, 0);
  const soma = dist.reduce((a, q, i) => a + q * (i + 1), 0);
  return { total, soma, dist, media: total ? soma / total : 0 };
}
async function contarNotas(postId) {
  const col = fb.collection(fb.db, "curtidas");
  const c = await Promise.all([1, 2, 3, 4, 5].map((n) => fb.getCountFromServer(fb.query(col, fb.where("postId", "==", postId), fb.where("nota", "==", n))).then((x) => x.data().count)));
  return resumoDe({ n1: c[0], n2: c[1], n3: c[2], n4: c[3], n5: c[4] });
}
// Nota que acabou de mudar: o servidor sobe o resumo um instante depois. Por 20 s, se o servidor ainda mostrar o
// resumo de antes, a tela usa o resumo já com a nota nova (esperados).
const esperados = new Map(); // postId -> { velho: {total, soma}, novo, ate }
function comEsperado(postId, r) {
  const e = esperados.get(postId);
  if (!e) return r;
  if (Date.now() > e.ate) { esperados.delete(postId); return r; }
  if (r.total === e.velho.total && r.soma === e.velho.soma) return { ...e.novo, comResumo: r.comResumo };
  esperados.delete(postId); // o servidor já contou
  return r;
}
function ajustarResumoLocal(postId, antes, nota) {
  const base = cacheEstrelas.get(postId) || contador("r:" + postId);
  if (!base?.dist) return;
  const dist = [...base.dist];
  if (antes) dist[antes - 1] = Math.max(0, dist[antes - 1] - 1);
  if (nota) dist[nota - 1]++;
  const novo = resumoDe({ n1: dist[0], n2: dist[1], n3: dist[2], n4: dist[3], n5: dist[4] });
  const velho = resumoDe({ n1: base.dist[0], n2: base.dist[1], n3: base.dist[2], n4: base.dist[3], n5: base.dist[4] });
  esperados.set(postId, { velho: { total: velho.total, soma: velho.soma }, novo, ate: Date.now() + 20000 });
  guardarContador("r:" + postId, { ...novo, comResumo: base.comResumo !== false });
}
export async function lerResumoEstrelas(postId) {
  const s = await fb.getDoc(refResumo(postId)).catch(() => null);
  return comEsperado(postId, s?.exists() ? { ...resumoDe(s.data()), comResumo: true } : { ...(await contarNotas(postId).catch(() => resumoDe({}))), comResumo: false });
}
// Vários resumos de uma vez (Principais): 30 por consulta. Sem resumo (publicação antiga) = sem notas.
// Os que estão guardados no aparelho há menos de 5 min (os mesmos de infoEstrelas, "r:") não vão ao servidor:
// voltar ao Diário ou abrir o Explorar logo depois não lê tudo de novo.
export async function lerResumosEstrelas(ids) {
  const r = new Map(), falta = [];
  for (const id of ids) { const g = contador("r:" + id); if (g?.comResumo) r.set(id, g); else if (!contador("rn:" + id)) falta.push(id); }
  await Promise.all(Array.from({ length: Math.ceil(falta.length / 30) }, (_, k) => falta.slice(k * 30, k * 30 + 30)).map(async (lote) => {
    try {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "diario_notas"), fb.where(fb.documentId(), "in", lote)));
      s.docs.forEach((d) => { const x = comEsperado(d.id, { ...resumoDe(d.data()), comResumo: true }); r.set(d.id, x); guardarContador("r:" + d.id, x); });
      // Sem resumo no servidor (ninguém curtiu): anotado, senão a mesma pergunta voltava a cada abertura e segurava a lista.
      if (!s.metadata?.fromCache) { const tem = new Set(s.docs.map((d) => d.id)); lote.forEach((id) => { if (!tem.has(id)) guardarContador("rn:" + id, 1); }); }
    } catch {}
  }));
  return r;
}
// Curtidas (com a sua), comentários e republicações de várias publicações DE UMA VEZ, antes de elas aparecerem (26/12/2026, relato do dono: "vou
// descendo e as curtidas vão surgindo devagarinho"; cada barra lia os próprios números quando chegava perto da tela).
const adiantando = new Map(); // postId → promessa
const SEMPRE_COM_RESUMO = Date.UTC(2026, 11, 11); // publicação de depois disso sem diario_notas = nenhuma curtida (quem conta é o servidor)
export function adiantarNumeros(posts) {
  const lista = posts.filter((p) => p?.id && !p._previa && !adiantando.has(p.id) && !(cacheEstrelas.has(p.id) && cacheNComent.has(p.id) && contasRepub.has(p.id)));
  if (!lista.length) return Promise.resolve();
  const ids = lista.map((p) => p.id);
  const curtidas = Promise.all([
    lerResumosEstrelas(ids),
    docsPorIds(fb, "curtidas", ids.map((id) => `${id}_${eu.uid}`), 30 * 60000).catch(() => null)
  ]).then(([res, minhas]) => Promise.all(lista.map(async (p) => {
    let r = res.get(p.id); const nova = (p.criadoEm?.toMillis?.() || 0) > SEMPRE_COM_RESUMO;
    if (!r) { if (!nova) return; r = comEsperado(p.id, { ...resumoDe({}), comResumo: true }); guardarContador("r:" + p.id, r); }
    if (!minhas || cacheEstrelas.has(p.id)) return;
    const m = minhas.get(`${p.id}_${eu.uid}`), minha = Number(m?.nota ?? m?.data?.()?.nota) || 0;
    cacheEstrelas.set(p.id, { media: r.media, n: r.total, dist: r.dist, comResumo: r.comResumo, minha }); guardarContador("m:" + p.id, minha);
  }))).catch(() => {});
  const tudo = Promise.all(ids.map((id) => {
    const um = Promise.all([curtidas, contarComentarios(id), contarRepublicacoes(id).catch(() => 0)]).finally(() => { if (adiantando.get(id) === um) adiantando.delete(id); });
    adiantando.set(id, um); return um;
  }));
  return tudo.then(() => {}, () => {});
}
export async function infoEstrelas(postId, { recarregar = false } = {}) {
  if (!recarregar && cacheEstrelas.has(postId)) return cacheEstrelas.get(postId);
  const guardado = recarregar ? undefined : contador("r:" + postId);
  const ref = fb.doc(fb.db, "curtidas", `${postId}_${eu.uid}`);
  const [res, minha] = await Promise.all([
    guardado ? guardado : lerResumoEstrelas(postId).then((r) => { guardarContador("r:" + postId, r); return r; }),
    // A sua nota: muda só quando você mesmo dá estrelas (a cópia do aparelho se atualiza na hora).
    (recarregar ? fb.getDoc(ref) : docComValidade(fb, ["curtidas", ref.id], 30 * 60000)).then((s) => (s.exists() ? Number(s.data().nota) || 0 : 0)).catch(() => 0)
  ]);
  const r = { media: res.media, n: res.total, dist: res.dist, comResumo: res.comResumo, minha };
  cacheEstrelas.set(postId, r); guardarContador("m:" + postId, minha);
  return r;
}
// De onde a pessoa está vendo (estatísticas do autor): principais, seguindo, amigos, perfil, link, tag, salvos.
export let origemAtual = "perfil";
export const definirOrigem = (o) => { origemAtual = o; };
// Alcance: marca uma vez por publicação (no aparelho e no servidor) que esta conta viu.
// As vistas vão EM LOTE: ficam numa fila e saem juntas numa gravação só (writeBatch) a cada 6 s, com 20 na fila ou
// quando a página some (troca de aba, fecha, vai para o fundo). Antes era um envio por publicação enquanto a pessoa
// rolava. O documento é o mesmo (diario/{id}/vistas/{uid}), então as regras e as estatísticas não mudam.
// "Já vi" é da CONTA (não do aparelho): as últimas 400 vistas ficam em usuarios/{uid}.vistos (lista de ids, gravada
// quando a página some) e no aparelho em hf-vistas-<uid>. Assim o celular e o computador sabem o que a pessoa já viu
// (o Diário desce o que já foi visto) e não tentam gravar de novo uma vista que já existe (a regra recusaria).
const MAX_VISTOS = 400;
const chaveVistos = () => "hf-vistas-" + (eu?.uid || "");
const lerVistasGuardadas = () => {
  try {
    const l = JSON.parse(localStorage.getItem(chaveVistos()) || "null");
    if (Array.isArray(l)) return l;
    // Antes era uma lista só por aparelho ("hf-vistas"): passa para a primeira conta que abrir.
    const velha = JSON.parse(localStorage.getItem("hf-vistas") || "[]");
    localStorage.removeItem("hf-vistas");
    return Array.isArray(velha) ? velha : [];
  } catch { return []; }
};
const guardarVistas = (l) => { try { localStorage.setItem(chaveVistos(), JSON.stringify(l.slice(-800))); } catch {} };
let vistasFeitas = new Set(), vistosDaConta = [], vistosNovos = 0;
function juntarVistosDaConta(lista) {
  const local = lerVistasGuardadas();
  vistosDaConta = Array.isArray(lista) ? lista.filter((x) => typeof x === "string") : [];
  const juntos = [...new Set([...vistosDaConta, ...local])];
  for (const id of juntos) vistasFeitas.add(id);
  if (juntos.length !== local.length) guardarVistas(juntos);
}
export const jaVisto = (id) => vistasFeitas.has(id);
// Grava na conta as vistas novas (junta com o que já estava lá, vindo de outro aparelho): quando a página some e, no
// máximo uma vez por minuto, junto com os lotes (no celular a página pode morrer sem avisar).
let vistosGravadosEm = 0;
function gravarVistosNaConta() {
  if (!vistosNovos || !eu || !refUsuario) return;
  vistosNovos = 0; vistosGravadosEm = Date.now();
  const lista = [...new Set([...vistosDaConta, ...lerVistasGuardadas()])].slice(-MAX_VISTOS);
  vistosDaConta = lista;
  fb.setDoc(refUsuario, { vistos: lista }, { merge: true }).catch(() => {});
}
const filaVistas = new Map(); // postId → origem
let tFilaVistas = null;
const ESPERA_VISTAS = 6000, LOTE_VISTAS = 20;
export function marcarVista(post) {
  if (!post?.id || !eu || post.autorId === eu.uid || vistasFeitas.has(post.id)) return;
  // Página preparada de antemão (prerender ao deslizar/tocar na barra): só conta quando ela aparece de verdade.
  if (document.prerendering) { document.addEventListener("prerenderingchange", () => marcarVista(post), { once: true }); return; }
  // Outra aba da rede (outro quadro) pode ter marcado esta mesma publicação há pouco.
  const guardadas = lerVistasGuardadas();
  if (guardadas.includes(post.id)) { vistasFeitas.add(post.id); return; }
  vistasFeitas.add(post.id);
  guardarVistas([...guardadas, post.id]);
  vistosNovos++;
  filaVistas.set(post.id, origemAtual);
  if (filaVistas.size >= LOTE_VISTAS) enviarVistas();
  else if (!tFilaVistas) tFilaVistas = setTimeout(enviarVistas, ESPERA_VISTAS);
}
function enviarVistas() {
  clearTimeout(tFilaVistas); tFilaVistas = null;
  if (!filaVistas.size || !eu || !fb.writeBatch) return;
  const itens = [...filaVistas]; filaVistas.clear();
  const ref = (id) => fb.doc(fb.db, "diario", id, "vistas", eu.uid);
  const dados = (origem) => ({ criadoEm: fb.serverTimestamp(), origem });
  // O lote é tudo ou nada: se uma vista já existia (vista em outro aparelho), a regra recusa o lote inteiro. Aí ele é
  // dividido ao meio até sobrar só a recusada (com 1 repetida em 20 são ~9 envios, e não 20 um por um).
  const mandar = (parte) => {
    const lote = fb.writeBatch(fb.db);
    for (const [id, origem] of parte) lote.set(ref(id), dados(origem));
    return lote.commit().catch((e) => {
      if (parte.length < 2 || e?.code !== "permission-denied") return;
      const m = Math.ceil(parte.length / 2);
      return Promise.all([mandar(parte.slice(0, m)), mandar(parte.slice(m))]);
    });
  };
  mandar(itens);
  if (Date.now() - vistosGravadosEm > 60000) gravarVistosNaConta();
}
addEventListener("pagehide", () => { enviarVistas(); gravarVistosNaConta(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { enviarVistas(); gravarVistosNaConta(); } });
// Na rede (rede.html) a aba escondida não fica "hidden": manda ao trocar de aba também (a conta, com 10+ novas).
addEventListener("hf:gaveta", () => { if (window.__hfGavetaAberta === false) { enviarVistas(); if (vistosNovos >= 10) gravarVistosNaConta(); } });
// Dá, troca ou tira (nota 0) as estrelas. Desde 09/12/2026 o servidor sobe o resumo (diario_notas) sozinho
// (functions/contadores.js): o aparelho grava só a nota, com srv: true. Com as regras de antes (srv recusado),
// grava a nota e o resumo juntos, como era.
// Publicações em que você mexeu agora há pouco (curtir, comentar, salvar, republicar): o mesmo cartão guardado em outra aba do Diário é refeito.
const mexidas = new Map();
export const mexeuNaPub = (id) => { mexidas.set(id, Date.now()); };
export const mexidaDepoisDe = (id, t) => (mexidas.get(id) || 0) > t;
export async function darEstrelas(post, nota) {
  mexeuNaPub(post.id);
  const ref = fb.doc(fb.db, "curtidas", `${post.id}_${eu.uid}`);
  if (nota && await precisaEmail()) return infoEstrelas(post.id);
  const velha = await fb.getDoc(ref).catch(() => null);
  const antes = velha?.exists() ? Number(velha.data().nota) || 0 : 0;
  const jaSrv = velha?.exists() && velha.data().srv === true;
  if (antes === nota) return infoEstrelas(post.id, { recarregar: true });
  const novo = async () => {
    if (!nota) {
      // Nota antiga (sem srv): marca antes de tirar, para o servidor descontar do resumo.
      if (!jaSrv) await fb.updateDoc(ref, { srv: true, atualizadoEm: fb.serverTimestamp() });
      await fb.deleteDoc(ref);
    } else if (antes) await comRitmoNovo(fb, eu.uid, "est", (l) => { l.set(ref, { nota, srv: true, atualizadoEm: fb.serverTimestamp() }, { merge: true }); }, { existe: true }); // limite por dia: ritmo.js
    else await comRitmoNovo(fb, eu.uid, "est", (l) => { l.set(ref, { postId: post.id, uid: eu.uid, postAutorId: post.autorId, nota, srv: true, criadoEm: fb.serverTimestamp(), origem: origemAtual }); });
  };
  const antigo = async () => {
    const lote = fb.writeBatch(fb.db);
    if (!nota) lote.delete(ref);
    else if (antes) lote.update(ref, { nota, atualizadoEm: fb.serverTimestamp() });
    else lote.set(ref, { postId: post.id, uid: eu.uid, postAutorId: post.autorId, nota, criadoEm: fb.serverTimestamp(), origem: origemAtual });
    const conta = { total: fb.increment((nota ? 1 : 0) - (antes ? 1 : 0)), soma: fb.increment(nota - antes) };
    if (antes) conta["n" + antes] = fb.increment(-1);
    if (nota) conta["n" + nota] = fb.increment(1);
    lote.set(refResumo(post.id), conta, { merge: true });
    await lote.commit();
  };
  try { await novo(); }
  catch (e) { if (e?.code !== "permission-denied" || jaSrv) throw e; await antigo(); }
  // O resumo vem do servidor um instante depois: guarda a conta já com a nota nova para a tela não voltar atrás.
  ajustarResumoLocal(post.id, antes, nota);
  if (nota && !antes) registrarGosto(post, PESO.estrela(nota), eu.uid);
  return infoEstrelas(post.id, { recarregar: true });
}
export async function contarComentarios(postId, { recarregar = false } = {}) {
  if (!recarregar && cacheNComent.has(postId)) return cacheNComent.get(postId);
  const guardado = recarregar ? undefined : contador("c:" + postId);
  if (guardado !== undefined) { cacheNComent.set(postId, guardado); return guardado; }
  const n = await fb.getCountFromServer(fb.query(fb.collection(fb.db, "comentarios"), fb.where("postId", "==", postId))).then((s) => s.data().count).catch(() => 0);
  cacheNComent.set(postId, n); guardarContador("c:" + postId, n);
  return n;
}

// Curtir (coração): um toque curte, outro tira. Muda na tela na hora e grava por trás; tocar várias vezes seguidas grava só o
// que ficou por último. Na sua publicação, tocar no número abre quem curtiu.
export const ehCurtida = (i) => (i?.minha || 0) > 0;
export function botaoCurtir(post, botao) {
  const meu = post.autorId === eu.uid;
  const b = botao("curtir", "Curtir", "Curtir", "acao curtir");
  const usos = b.querySelector("svg use");
  let on = false, n = 0, salvo = false, gravando = false, lido = false;
  const pintar = () => {
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
    usos?.setAttribute("href", on ? "#i-curtir-c" : "#i-curtir");
    // Ajustes → "Ocultar o número de curtidas": só o autor vê quantas.
    b.contar(post.ocultarNotas && !meu ? 0 : n);
    b.setAttribute("aria-label", (on ? "Descurtir" : "Curtir") + (n && !(post.ocultarNotas && !meu) ? ` (${n} ${n === 1 ? "curtida" : "curtidas"})` : ""));
  };
  const receber = (i) => { on = salvo = ehCurtida(i); n = Math.max(i.n || 0, on ? 1 : 0); lido = true; pintar(); };
  const gravar = async () => {
    if (gravando) return on;
    gravando = true;
    try {
      while (on !== salvo) { const quer = on; const i = await darEstrelas(post, quer ? 5 : 0); salvo = ehCurtida(i); if (quer && !salvo) { on = false; n = Math.max(0, n - 1); pintar(); break; } if (on === salvo) { n = Math.max(i.n || 0, on ? 1 : 0); pintar(); } }
      return on;
    } catch (e) { on = salvo; n = Math.max(0, n + (salvo ? 1 : -1)); pintar(); toast("Não foi possível curtir: " + erroAmigavel(e)); return false; }
    finally { gravando = false; }
  };
  const mudar = async (quer) => {
    if (!lido) { try { receber(await infoEstrelas(post.id)); } catch {} }
    if (quer === on) return on;
    on = quer; n = Math.max(0, n + (quer ? 1 : -1)); pintar();
    return gravar();
  };
  pintar();
  // Na sua publicação o número vem sempre do servidor (nos outros vale a cópia de até 5 min): é você que quer ver chegar.
  // O último número conhecido já entra no primeiro desenho; se a página pediu todos juntos (adiantarNumeros), o de agora vem dali.
  const chegou = (i) => { if (!gravando && on === salvo) receber(i); };
  const antes = cacheEstrelas.get(post.id) || (contadorVelho("r:" + post.id) && { n: contadorVelho("r:" + post.id).total, minha: contadorVelho("m:" + post.id) || 0 });
  if (antes) { chegou(antes); lido = cacheEstrelas.has(post.id); }
  const juntos = adiantando.get(post.id);
  if (juntos) juntos.then(() => infoEstrelas(post.id)).then(chegou).catch(() => {});
  if (!juntos || (meu && !post._previa)) quandoVisivel(b, () => infoEstrelas(post.id, { recarregar: meu && !post._previa }).then(chegou).catch(() => {}));
  b.addEventListener("click", (e) => {
    if (meu && e.target.closest?.(".n")) { abrirQuemCurtiu(post); return; }
    const quer = !on; if (quer) b.pular(); mudar(quer);
  });
  b.pular = () => { b.classList.remove("pulo"); void b.offsetWidth; b.classList.add("pulo"); navigator.vibrate?.(10); setTimeout(() => b.classList.remove("pulo"), 450); };
  b.curtir = () => mudar(true); // toque duplo: nunca tira
  b.recarregar = () => infoEstrelas(post.id, { recarregar: true }).then(receber);
  return b;
}

// Quem curtiu a sua publicação (só o autor abre): primeiro quem você segue, depois quem é da sua rede (seguido por quem
// você segue ou por seus seguidores), depois os demais. Vai carregando sozinho ao rolar.
export async function abrirQuemCurtiu(post) {
  const f = criarFolha("folhaCurtidas", { titulo: "Curtidas", corpoClasse: "folha-corpo pad" });
  const corpo = $("c_folhaCurtidas");
  const lista = el("div", "est-quem"), fimLista = el("div", "est-fim", "Carregando..."); fimLista.setAttribute("aria-hidden", "true");
  corpo.replaceChildren(lista, fimLista);
  $("t_folhaCurtidas").textContent = "Curtidas";
  abrirFolha("folhaCurtidas");
  const titulo = $("t_folhaCurtidas");
  infoEstrelas(post.id, { recarregar: true }).then((r) => { if (r.n && titulo) titulo.textContent = `${r.n.toLocaleString("pt-BR")} ${r.n === 1 ? "curtida" : "curtidas"}`; }).catch(() => {});
  const rede = await minhaRede();
  let fase = 0, ultimo = null, acabou = false, carregando = false;
  const mostrados = new Set();
  const col = fb.collection(fb.db, "curtidas"), base = [fb.where("postId", "==", post.id)];
  async function porGrupo(uids) {
    const out = [];
    for (let i = 0; i < uids.length && i < 300; i += 30) {
      const s = await fb.getDocs(fb.query(col, ...base, fb.where("uid", "in", uids.slice(i, i + 30)))).catch(() => ({ docs: [] }));
      out.push(...s.docs.map((d) => d.data()));
    }
    return out;
  }
  async function linhas(curtidas, daRede) {
    const novas = curtidas.filter((d) => d.uid && Number(d.nota) > 0 && !mostrados.has(d.uid) && !escondido(d.uid));
    novas.forEach((d) => mostrados.add(d.uid));
    const perfis = await Promise.all(novas.map((d) => (d.uid === eu.uid ? Promise.resolve({ nome: "Você", fotoPerfil: dados.fotoPerfil }) : obterPerfil(d.uid).catch(() => ({})))));
    const pontes = await Promise.all(novas.map((d) => (rede.has(d.uid) && !meusSeguindo.has(d.uid) ? obterPerfil(rede.get(d.uid)).then((p) => String(p.nome || "alguém").split(" ")[0]).catch(() => "alguém") : "")));
    novas.forEach((d, i) => {
      const quem = d.uid === eu.uid ? "" : meusSeguindo.has(d.uid) ? "Você segue" : pontes[i] ? `Seguido por ${pontes[i]}` : "";
      const nick = perfis[i].nickname ? "@" + perfis[i].nickname : "";
      const l = linhaPessoa({ uid: d.uid, nome: perfis[i].nome || "Usuário", foto: perfis[i].fotoPerfil, sub: [nick, quem].filter(Boolean).join(" · "), semSeguir: d.uid === eu.uid });
      if (daRede) l.classList.add("da-rede");
      lista.appendChild(l);
    });
    return novas.length;
  }
  async function carregarMais() {
    if (carregando || acabou) return;
    carregando = true;
    try {
      let n = 0;
      if (fase === 0) { n += await linhas(await porGrupo([...meusSeguindo]), true); fase = 1; }
      if (fase === 1 && n < 15) { n += await linhas(await porGrupo([...rede.keys()].filter((u) => !meusSeguindo.has(u))), true); fase = 2; }
      while (fase === 2 && n < 15 && !acabou) {
        const s = await fb.getDocs(fb.query(col, ...base, ...(ultimo ? [fb.startAfter(ultimo)] : []), fb.limit(30)));
        ultimo = s.docs.at(-1) || ultimo;
        n += await linhas(s.docs.map((d) => d.data()), false);
        if (s.size < 30) acabou = true;
      }
      if (acabou && !lista.children.length) lista.appendChild(el("div", "lista-vazia", "Ninguém curtiu ainda."));
    } catch (e) { lista.appendChild(el("div", "lista-vazia", "Não foi possível carregar: " + erroAmigavel(e))); acabou = true; }
    finally { carregando = false; }
    fimLista.textContent = acabou ? "" : "Carregando...";
    // Ainda cabe na tela: carrega mais sem esperar rolar.
    if (!acabou && fimLista.getBoundingClientRect().top < innerHeight + 200) carregarMais();
  }
  const vigia = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) carregarMais(); }, { rootMargin: "300px" });
  vigia.observe(fimLista);
  f.addEventListener("fechada", () => vigia.disconnect(), { once: true });
}
// Sua rede (2º grau): quem é seguido por quem você segue ou por seus seguidores → uid de quem liga vocês.
// Custa caro (até 2 consultas de 150 relações): guardada no aparelho por 6 h (hf-rede-<uid>, só os uids).
let redeCache = null;
const REDE_VALIDADE = 6 * 3600e3;
export async function minhaRede() {
  if (redeCache) return redeCache;
  const chave = "hf-rede-" + eu.uid;
  try {
    const g = JSON.parse(localStorage.getItem(chave) || "null");
    if (g && Date.now() - g.em < REDE_VALIDADE && Array.isArray(g.pares)) return (redeCache = new Map(g.pares));
  } catch {}
  const r = new Map();
  let falhou = false;
  try {
    const seguidores = await docsComValidade(fb, "seguidores-" + eu.uid, fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where("alvoId", "==", eu.uid), fb.limit(500)), 15 * 60000).then((s) => s.docs.map((d) => d.data().seguidorId)).catch(() => []);
    const ponte = [...new Set([...meusSeguindo].slice(0, 30).concat(seguidores.slice(0, 30)))].filter((u) => u !== eu.uid);
    for (let i = 0; i < ponte.length; i += 30) {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where("seguidorId", "in", ponte.slice(i, i + 30)), fb.limit(150))).catch(() => ({ docs: [], falhou: true }));
      if (s.falhou) falhou = true;
      for (const d of s.docs) {
        const { seguidorId, alvoId } = d.data();
        if (alvoId === eu.uid || r.has(alvoId)) continue;
        r.set(alvoId, seguidorId);
      }
    }
    if (!falhou) try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), pares: [...r].slice(0, 300) })); } catch {}
  } catch {}
  redeCache = r;
  return r;
}

// Toque duplo na foto ou no vídeo: um coração grande no meio e a curtida vai na hora (nunca tira).
export function coracaoNaFoto(alvo, curtir) {
  // (no Diário desenhado pelo app, o coração por cima é dele)
  if (alvo && !document.documentElement.classList.contains("app-cobre") && !alvo.querySelector(":scope > .coracao-pulo")) {
    const c = el("span", "coracao-pulo"); c.setAttribute("aria-hidden", "true"); c.appendChild(icone("curtir-c", "i"));
    alvo.appendChild(c); setTimeout(() => c.remove(), 950);
  }
  navigator.vibrate?.(12);
  return Promise.resolve(curtir()).catch(() => false);
}

// ---------- várias fotos numa publicação ----------
// midias: lista de fotos (2 a 20); mediaUrl continua sendo a primeira (telas antigas mostram ela).
export function fotosDoPost(post) {
  if (post.mediaTipo === "video") return [];
  const lista = Array.isArray(post.midias) && post.midias.length > 1 ? post.midias : [post.mediaUrl];
  return lista.map((u) => urlSegura(u)).filter(Boolean);
}
// Fotos lado a lado (deslizar), com pontinhos e "1/3". Toque simples e duplo separados.
export function carrosselFotos(urls, { alt = "Foto da publicação", aoToque, aoToqueDuplo } = {}) {
  const box = el("div", "carrossel" + (urls.length > 1 ? " varias" : ""));
  const trilho = el("div", "car-trilho"); trilho._hfPagina = true;
  urls.forEach((u, i) => {
    const img = document.createElement("img"); img.src = u; img.alt = urls.length > 1 ? `${alt} (${i + 1} de ${urls.length})` : alt; img.loading = i ? "lazy" : "eager"; img.decoding = "async"; img.draggable = false;
    trilho.appendChild(img);
  });
  box.appendChild(trilho);
  if (urls.length > 1) {
    const cont = el("span", "car-cont", `1/${urls.length}`);
    const pontos = el("div", "car-pontos");
    const ps = urls.map((_, i) => { const p = el("i", i ? "" : "on"); pontos.appendChild(p); return p; });
    const seta = (dir) => { const b = el("button", "car-seta " + (dir < 0 ? "esq" : "dir")); b.type = "button"; b.setAttribute("aria-label", dir < 0 ? "Foto anterior" : "Próxima foto"); b.appendChild(icone(dir < 0 ? "voltar" : "avancar", "i s")); b.addEventListener("click", (e) => { e.stopPropagation(); trilho.scrollBy({ left: dir * trilho.clientWidth, behavior: "smooth" }); }); return b; };
    const esq = seta(-1), dir = seta(1);
    box.append(cont, pontos, esq, dir);
    const atual = () => Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth));
    const pintar = () => { const i = Math.min(urls.length - 1, atual()); cont.textContent = `${i + 1}/${urls.length}`; ps.forEach((p, k) => { p.classList.toggle("on", k === i); if (ps.length > 7) { const de = Math.min(ps.length - 7, Math.max(0, i - 3)), ate = de + 6; p.hidden = k < de || k > ate; p.classList.toggle("p", (k === de && de > 0) || (k === ate && ate < ps.length - 1)); } }); esq.hidden = i === 0; dir.hidden = i === urls.length - 1; };
    trilho.addEventListener("scroll", () => requestAnimationFrame(pintar), { passive: true });
    pintar();
    box.indice = atual;
  }
  // Um toque espera um instante para ver se vem o segundo (toque duplo).
  let ultimo = 0, timer = null;
  trilho.addEventListener("click", (e) => {
    const agora = Date.now();
    if (agora - ultimo < 320) { clearTimeout(timer); ultimo = 0; aoToqueDuplo?.(e); return; }
    ultimo = agora;
    clearTimeout(timer);
    timer = setTimeout(() => aoToque?.(e), aoToqueDuplo ? 300 : 0);
  });
  return box;
}

// ---------- publicações salvas (usuarios/{uid}.salvos: só a própria pessoa vê) ----------
let salvos = null;
const listaSalvos = () => { if (!salvos) salvos = Array.isArray(dados?.salvos) ? dados.salvos.slice(-300) : []; return salvos; };
export const estaSalvo = (id) => listaSalvos().includes(id);
export const idsSalvos = () => listaSalvos().slice().reverse(); // mais recentes primeiro
// Coleções dos salvos (usuarios/{uid}.colecoes = [{ id, nome, ids: [postId...] }], só a própria pessoa vê; sem regra nova).
let colecoes = null;
export const listaColecoes = () => (colecoes ||= (Array.isArray(dados?.colecoes) ? dados.colecoes : []).filter((c) => c && c.id && Array.isArray(c.ids)).map((c) => ({ id: String(c.id), nome: String(c.nome || "Coleção").slice(0, 40), ids: c.ids.slice(-300) })).slice(0, 30));
export async function gravarColecoes(lista) {
  const antes = listaColecoes();
  colecoes = lista;
  try { await fb.setDoc(refUsuario, { colecoes: lista }, { merge: true }); if (dados) dados.colecoes = lista; return true; }
  catch (e) { colecoes = antes; toast("Não foi possível salvar a coleção: " + erroAmigavel(e)); return false; }
}
function tirarDasColecoes(postId) {
  const l = listaColecoes();
  if (l.some((c) => c.ids.includes(postId))) gravarColecoes(l.map((c) => ({ ...c, ids: c.ids.filter((x) => x !== postId) })));
}
export async function novaColecao(nome) {
  const n = String(nome || "").trim().replace(/\s+/g, " ").slice(0, 40);
  if (!n) return null;
  if (listaColecoes().length >= 30) { toast("Você chegou ao limite de 30 coleções."); return null; }
  if (listaColecoes().some((c) => c.nome.toLowerCase() === n.toLowerCase())) { toast("Já existe uma coleção com esse nome."); return null; }
  const c = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome: n, ids: [] };
  return (await gravarColecoes([...listaColecoes(), c])) ? c : null;
}
// "Salvar em": marcar/desmarcar as coleções da publicação (salva também em Todos os salvos).
export function escolherColecao(post, aoMudar) {
  const corpo = abrirLista("Salvar em");
  const pintar = () => {
    const l = listaColecoes();
    const linhas = l.map((c) => {
      const dentro = c.ids.includes(post.id);
      const b = el("button", "col-linha" + (dentro ? " dentro" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(dentro));
      const ic = el("span", "col-ic"); ic.appendChild(icone("salvo", "i s"));
      const tx = el("span", "col-tx"); tx.append(el("strong", null, c.nome), el("small", null, `${c.ids.length} ${c.ids.length === 1 ? "item" : "itens"}`));
      const ok = el("span", "col-ok"); ok.appendChild(icone("check", "i xs"));
      b.append(ic, tx, ok);
      b.addEventListener("click", async () => {
        if (!estaSalvo(post.id)) await alternarSalvo(post);
        const nova = listaColecoes().map((x) => (x.id !== c.id ? x : { ...x, ids: dentro ? x.ids.filter((i) => i !== post.id) : [...x.ids, post.id] }));
        if (await gravarColecoes(nova)) { pintar(); aoMudar?.(); toast(dentro ? `Removida de “${c.nome}”` : `Salva em “${c.nome}”`); }
      });
      return b;
    });
    const form = el("form", "col-nova");
    const campo = document.createElement("input"); campo.maxLength = 40; campo.placeholder = "Nova coleção (ex.: Ideias, Lugares, Receitas)"; campo.setAttribute("aria-label", "Nome da nova coleção");
    const bt = el("button", "btn pri mini"); bt.type = "submit"; bt.append(icone("mais", "i xs"), document.createTextNode("Criar"));
    form.append(campo, bt);
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); bt.disabled = true;
      const c = await novaColecao(campo.value);
      if (c) {
        if (!estaSalvo(post.id)) await alternarSalvo(post);
        await gravarColecoes(listaColecoes().map((x) => (x.id === c.id ? { ...x, ids: [post.id] } : x)));
        toast(`Salva em “${c.nome}”`); pintar(); aoMudar?.();
      }
      bt.disabled = false;
    });
    corpo.replaceChildren(el("p", "col-sub", "Organize o que você salvou. Só você vê suas coleções."), ...linhas, form);
  };
  pintar();
}
export async function alternarSalvo(post) {
  mexeuNaPub(post.id);
  const ja = estaSalvo(post.id);
  salvos = ja ? listaSalvos().filter((x) => x !== post.id) : [...listaSalvos(), post.id];
  try {
    if (!ja) await cabeNoDia(fb, eu.uid, "salv");
    await fb.setDoc(refUsuario, { salvos: ja ? fb.arrayRemove(post.id) : fb.arrayUnion(post.id) }, { merge: true });
    // Registro para o autor contar quantos salvaram (ele não vê quem). Sem as regras novas, só não conta.
    const reg = fb.doc(fb.db, "salvamentos", `${post.id}_${eu.uid}`);
    (ja ? fb.deleteDoc(reg) : comRitmoNovo(fb, eu.uid, "salv", (l) => { l.set(reg, { postId: post.id, uid: eu.uid, postAutorId: post.autorId, criadoEm: fb.serverTimestamp() }); })).catch(() => {});
    if (!ja) registrarGosto(post, PESO.salvar, eu.uid);
    if (ja) tirarDasColecoes(post.id);
    toast(ja ? "Removida dos salvos" : listaColecoes().length ? "Salva · toque para pôr numa coleção" : "Salva no seu Perfil → Salvos · toque para criar uma coleção", ja ? null : () => escolherColecao(post));
    return !ja;
  } catch (e) {
    salvos = ja ? [...listaSalvos(), post.id] : listaSalvos().filter((x) => x !== post.id);
    toast("Não foi possível salvar: " + erroAmigavel(e));
    return ja;
  }
}

// ---------- enquete (publicação ou flash) ----------
// Votos em enquete_votos/{tipo}_{id}_{uid} (anônima: enquete_anon); a contagem fica em 10 pedaços
// (enquete_contas/{alvo}_{fatia}, enquetes.js) que sobem +1 junto com o voto.
// As porcentagens aparecem para o autor (sempre) e para os outros só quando a enquete acaba; quem votou vê a
// opção dele marcada e quando sai o resultado (que também chega nas notificações). A contagem só é lida
// quando vai aparecer: votar ou passar pela enquete não gasta leitura. Enquete antiga sem fim: mostra depois do voto.
// Voto único (as regras não deixam trocar nem tirar) e só até o fim (enquete.fimEm; enquete antiga não tem fim).
// O autor vê quem votou em cada opção. Quando acaba, o dono e quem votou recebem o resultado nas notificações.
// Enquete antiga (sem prazo): termina 7 dias depois de publicada (o maior prazo de hoje). Assim o resultado só aparece
// no fim para quem votou, como nas novas, em vez de mostrar números parciais.
export const DIAS_ENQUETE_ANTIGA = 7;
// Cores da enquete e da caixa de perguntas no Flash (quem cria escolhe; "branco" é o padrão e não vai gravado).
export const CORES_FIG = [["branco", "Branco", "#ffffff"], ["escuro", "Escuro", "#151b21"], ["azul", "Azul", "#00adee"], ["rosa", "Rosa", "#ff3d7f"],
  ["laranja", "Laranja", "#ff8a00"], ["verde", "Verde", "#22b573"], ["roxo", "Roxo", "#8e2de2"]];
export const temaFig = (cor) => (CORES_FIG.some(([k]) => k === cor) && cor !== "branco" ? " tema-" + cor : "");
export function blocoEnquete(item, { tipo = "d", escura = false } = {}) {
  let e = item?.enquete;
  if (!e?.pergunta || !Array.isArray(e.opcoes) || e.opcoes.length < 2) return null;
  // Cópia com o prazo implícito (não mexe na publicação: o voto continua indo SEM fimEm, como a regra pede).
  let implicito = false;
  if (!e.fimEm) { const c = ms(item.agendadoPara || item.criadoEm); if (c) { e = { ...e, fimEm: { toMillis: () => c + DIAS_ENQUETE_ANTIGA * 864e5 } }; implicito = true; } }
  // Teste (quiz): a enquete com a resposta certa marcada (`certa`). Quem responde descobre na hora se acertou.
  const teste = Number.isInteger(e.certa) && e.certa >= 0 && e.certa < e.opcoes.length;
  const box = el("div", "enquete" + (teste ? " teste" : "") + (escura ? " escura" + temaFig(e.cor) : ""));
  const cab = el("div", "enq-cab");
  const tit = el("span", "enq-tit"); tit.append(icone(teste ? "trofeu" : "enquete", "i xs"), el("span", null, teste ? "Teste" : "Enquete"));
  const prazo = el("span", "enq-prazo");
  cab.append(tit, prazo);
  const perg = el("strong", "enq-perg", e.pergunta);
  const lista = el("div", "enq-opcoes"); lista.setAttribute("role", "group"); lista.setAttribute("aria-label", e.pergunta);
  const rod = el("div", "enq-rodape");
  const rodTx = el("span", "enq-rod-tx");
  rod.appendChild(rodTx);
  box.append(cab, perg, lista, rod);
  const alvo = `${tipo}_${item.id}`;
  // Anônima: o voto fica em enquete_anon (ninguém lista); a contagem, nos mesmos pedaços.
  const anon = e.anonima === true;
  const ref = fb.doc(fb.db, anon ? "enquete_anon" : "enquete_votos", `${alvo}_${eu.uid}`);
  const souAutor = item.autorId === eu.uid;
  const fim = fimDaEnquete(e);
  if (anon) { const a = el("span", "enq-anon"); a.append(icone("mascara", "i xs"), document.createTextNode("Anônima")); a.title = "Ninguém vê quem votou, nem quem criou a enquete"; tit.after(a); box.classList.add("anonima"); }
  if (souAutor && !anon) {
    const ver = el("button", "enq-ver"); ver.type = "button"; ver.append(icone("pessoa-mais", "i xs"), document.createTextNode("Ver votos"));
    ver.addEventListener("click", (ev) => { ev.stopPropagation(); verVotosEnquete(item, alvo, contas); });
    rod.appendChild(ver);
  }
  let meu = null, contas = e.opcoes.map(() => 0), temContas = false, lendo = null, tentou = false, pronto = false, ocupado = false, relogio = null;
  const precisaContas = () => souAutor || encerrada(e) || (meu !== null && (!fim || teste));
  // Quem criou vê os votos chegando: sempre lido na hora. Encerrada: o resultado final, guardado de vez.
  const lerContas = (fresco = false) => (tentou = true, lendo ||= (encerrada(e) ? resultadoFinal(fb, fb.db, alvo, e.opcoes.length)
    : lerContasEnquete(fb, fb.db, alvo, e.opcoes.length, { fresco: fresco || souAutor }))
    .then((c) => { contas = c; temContas = true; }).catch(() => {}).finally(() => { lendo = null; if (box.isConnected) pintar(); }));
  const pintar = () => {
    const acabou = encerrada(e);
    // Terminou com a enquete na tela: busca o resultado final.
    if (acabou && pronto && !temContas && !lendo && !tentou) lerContas();
    const total = contas.reduce((a, n) => a + n, 0), mostrar = pronto && temContas && precisaContas();
    const maior = Math.max(...contas);
    box.classList.toggle("votou", meu !== null);
    box.classList.toggle("acabou", acabou);
    box.classList.toggle("resultado", mostrar);
    prazo.replaceChildren();
    if (fim) { prazo.append(icone(acabou ? "check" : "relogio", "i xs"), document.createTextNode(acabou ? "Encerrada" : faltaTexto(fim).replace(/^termina/, "Termina"))); prazo.title = (acabou ? "Terminou " : "Termina ") + dataCurta(fim); }
    prazo.hidden = !fim || teste;
    const revela = teste && (meu !== null || souAutor || acabou);
    box.classList.toggle("revelado", revela);
    lista.replaceChildren(...e.opcoes.map((o, i) => {
      const lider = !teste && mostrar && total && contas[i] === maior;
      const b = el("button", "enq-op" + (meu === i ? " minha" : "") + (lider ? " lider" : "")); b.type = "button";
      b.setAttribute("aria-pressed", String(meu === i));
      if (meu !== null || acabou) b.setAttribute("aria-disabled", "true");
      const pct = total ? Math.round((contas[i] / total) * 100) : 0;
      const barra = el("i", "enq-barra"); barra.style.width = mostrar ? `${pct}%` : "0%";
      const rot = el("span", "enq-rot");
      if (teste) {
        const certa = revela && i === e.certa, errada = revela && meu === i && i !== e.certa;
        if (certa) b.classList.add("certa"); if (errada) b.classList.add("errada");
        const lt = el("span", "enq-letra"); if (certa) lt.appendChild(icone("check", "i xs")); else if (errada) lt.appendChild(icone("fechar", "i xs")); else lt.textContent = "ABCD"[i];
        rot.appendChild(lt);
      } else if (meu === i) rot.appendChild(icone("check", "i xs"));
      else if (!mostrar && meu === null) rot.appendChild(el("span", "enq-radio"));
      rot.appendChild(el("span", "enq-txt", o));
      if (acabou && lider) { const t = el("span", "enq-venc"); t.append(icone("trofeu", "i xs")); t.title = "Mais votada"; rot.appendChild(t); }
      b.append(barra, rot);
      if (mostrar) { const p = el("span", "enq-pct", `${pct}%`); p.title = `${contas[i]} ${contas[i] === 1 ? "voto" : "votos"}`; b.appendChild(p); }
      b.addEventListener("click", (ev) => { ev.stopPropagation(); votar(i); });
      return b;
    }));
    const votos = temContas ? `${numero(total)} ${total === 1 ? "voto" : "votos"} · ` : "";
    const acertos = total ? Math.round((contas[e.certa] / total) * 100) : 0;
    const resps = `${numero(total)} ${total === 1 ? "resposta" : "respostas"}`;
    if (teste) rodTx.textContent = !pronto ? "Carregando..."
      : souAutor ? (temContas ? (total ? `${resps} · ${acertos}% acertaram` : "Ninguém respondeu ainda") : "Carregando...")
      : meu === null ? (acabou ? `Resposta certa: ${"ABCD"[e.certa]}` : escura ? "Uma chance só" : "Toque na resposta que você acha certa (uma chance)")
      : meu === e.certa ? `Você acertou!${temContas && total ? ` · ${acertos}% acertaram` : ""}`
      : `Não foi dessa vez · a certa era a ${"ABCD"[e.certa]}${temContas && total ? ` · ${acertos}% acertaram` : ""}`;
    else rodTx.textContent = (!pronto && (souAutor || acabou)) /* quem só vai votar já lê o convite, sem "Carregando" */ || (precisaContas() && !temContas && lendo) ? "Carregando..."
      : acabou ? `Resultado final${temContas ? " · " + votos.slice(0, -3) : ""}`
      : meu !== null && !mostrar ? escura ? `Voto registrado · resultado ${fim ? "em " + dataCurta(fim) : "no fim"}` : `Voto registrado${anon ? " (anônimo)" : ""} · o resultado sai ${fim ? "em " + dataCurta(fim) : "no fim"} e você recebe uma notificação`
      : souAutor && temContas && !total ? "Nenhum voto ainda"
      : souAutor && temContas ? `${votos.slice(0, -3)} · só você vê${escura ? "" : " até acabar"}`
      : meu !== null ? `${votos}seu voto foi registrado${anon ? " (anônimo)" : ""}`
      : escura ? votos.slice(0, -3) // no Flash a figurinha fala por si
      : anon ? `${votos}voto anônimo: ninguém vê em quem você votou`
      : `${votos}toque para votar (um voto, sem troca)`;
    // Contagem regressiva enquanto estiver na tela
    clearTimeout(relogio);
    if (fim && !acabou) relogio = setTimeout(() => { if (box.isConnected) pintar(); }, Math.min(30000, Math.max(1000, fim - Date.now() + 200)));
  };
  let carregando = null;
  function carregar() { return (carregando ||= carregarJa()); }
  async function carregarJa() {
    // O autor e a enquete encerrada já leem a contagem junto; os outros, só depois de votar.
    const junto = souAutor || encerrada(e) ? lerContas() : null;
    meu = await fb.getDoc(ref).then((d) => (d.exists() ? Number(d.data().opcao) : null)).catch(() => null);
    pronto = true;
    if (!junto && precisaContas()) lerContas();
    pintar();
  }
  async function votar(i) {
    // Tocou antes de terminar de carregar (a enquete acabou de aparecer): espera e vota (antes o toque era perdido).
    if (!pronto) { if (ocupado) return; ocupado = true; await carregar().catch(() => {}); ocupado = false; }
    if (ocupado || !pronto) return;
    if (encerrada(e)) { toast(teste ? "Este teste já terminou." : "Esta enquete já terminou. Veja o resultado final."); return; }
    if (meu !== null) { toast(teste ? "Você já respondeu este teste." : "Você já votou nesta enquete. O voto não pode ser trocado."); return; }
    if (await precisaEmail()) return;
    ocupado = true;
    meu = i;
    pintar();
    try {
      // Desde 09/12/2026 o servidor sobe a contagem (functions/contadores.js): o voto vai sozinho, com srv: true,
      // e o pedaço sorteado. Com as regras de antes (srv recusado): voto e contagem juntos, como era.
      const fatia = sortearFatia();
      const voto = { alvo, tipo, itemId: item.id, uid: eu.uid, opcao: i, fatia, ...(e.fimEm && !implicito ? { fimEm: e.fimEm } : {}), criadoEm: fb.serverTimestamp() };
      // autorId (13/11/2026): com ele só o autor da enquete (e quem votou) vê em quem cada um votou. As regras de antes
      // não conhecem o campo: recusado, vai sem ele.
      const comAutor = !anon && item.autorId ? { autorId: item.autorId } : {};
      const gravarVoto = (v) => { const lote = fb.writeBatch(fb.db); lote.set(ref, v); lote.set(fb.doc(fb.db, "enquete_contas", pedacoDaEnquete(alvo, fatia)), { ["n" + i]: fb.increment(1) }, { merge: true }); return lote.commit(); };
      const recusado = (er) => { if (er?.code !== "permission-denied") throw er; };
      await fb.setDoc(ref, { ...voto, ...comAutor, srv: true }).catch(async (er) => {
        recusado(er);
        if (comAutor.autorId) await gravarVoto({ ...voto, ...comAutor }).catch((er2) => { recusado(er2); return gravarVoto(voto); });
        else await gravarVoto(voto);
      });
      // A contagem sobe no servidor um instante depois: se ainda vier igual, soma o seu voto na tela e confere de novo.
      if (precisaContas()) {
        const soma = () => contas.reduce((a, n) => a + n, 0);
        const t0 = temContas ? soma() : null;
        lerContas(true).then(() => {
          if (t0 !== null && soma() === t0) { contas = contas.map((n, k) => (k === i ? n + 1 : n)); pintar(); }
          setTimeout(() => { if (box.isConnected) lerContas(true); }, 3000);
        });
      }
      if (teste) {
        const acertou = i === e.certa;
        box.classList.remove("acertou", "errou"); void box.offsetWidth; box.classList.add(acertou ? "acertou" : "errou");
        navigator.vibrate?.(acertou ? [12, 60, 12] : 30);
      } else {
        if (fim) guardarInfoEnquete(alvo, item);
        navigator.vibrate?.(8);
        if (fim) toast(`Voto registrado. Quando a enquete terminar, o resultado chega nas suas notificações.`);
      }
    } catch (err) {
      meu = null; pintar();
      toast(err?.code === "permission-denied" ? (encerrada(e) ? "Esta enquete já terminou." : "Enquetes começam a funcionar quando as regras novas forem publicadas.") : "Não foi possível votar: " + erroAmigavel(err));
    } finally { ocupado = false; }
  }
  pintar();
  quandoVisivel(box, carregar);
  box.recarregar = () => { carregando = null; return carregar(); };
  return box;
}
// ---------- caixa de perguntas (publicação ou flash) ----------
// item.caixa = { pergunta, anonima }. Quem vê escreve e envia; o autor vê as respostas (anônimas sem nome).
// caixa_respostas/{id}: { alvo, tipo, itemId, autorId, uid?, texto, anonima, criadoEm };
// anônima: quem respondeu só fica em caixa_autoria/{id} (só a moderação lê).
export function blocoCaixa(item, { tipo = "d", escura = false } = {}) {
  const c = item?.caixa;
  if (!c?.pergunta) return null;
  const alvo = `${tipo}_${item.id}`;
  const souAutor = item.autorId === eu.uid;
  const box = el("div", "caixa-perg" + (escura ? " escura" + temaFig(c.cor) : "") + (c.anonima ? " anonima" : ""));
  const cab = el("div", "cx-cab");
  const tit = el("span", "cx-tit"); tit.append(icone("caixa", "i xs"), el("span", null, "Caixa de perguntas"));
  cab.appendChild(tit);
  if (c.anonima) { const a = el("span", "enq-anon"); a.append(icone("mascara", "i xs"), document.createTextNode("Anônima")); a.title = "Quem responde não aparece para o autor"; cab.appendChild(a); }
  box.append(cab, el("strong", "cx-perg", c.pergunta));
  ["pointerdown", "pointerup", "click", "dblclick"].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
  if (souAutor) {
    const ver = el("button", "cx-ver"); ver.type = "button";
    const n = el("strong", null, "…"), rot = el("span", null, "respostas");
    ver.append(icone("caixa", "i s"), n, rot, icone("avancar", "i xs"));
    ver.addEventListener("click", () => verRespostasCaixa(item, alvo, () => contar()));
    const contar = () => fb.getCountFromServer(fb.query(fb.collection(fb.db, "caixa_respostas"), fb.where("autorId", "==", eu.uid), fb.where("alvo", "==", alvo)))
      .then((x) => { const k = x.data().count; n.textContent = numero(k); rot.textContent = k === 1 ? "resposta · ver" : "respostas · ver"; })
      .catch(() => { n.textContent = ""; rot.textContent = "Ver respostas"; });
    quandoVisivel(box, contar);
    box.append(ver, el("small", "cx-nota", c.anonima ? "Respostas anônimas: você não vê quem respondeu." : "Você vê o nome de quem respondeu."));
    return box;
  }
  const form = el("form", "cx-form");
  const campo = document.createElement("textarea"); campo.rows = 1; campo.maxLength = 300; campo.placeholder = "Escreva sua resposta..."; campo.setAttribute("aria-label", "Sua resposta");
  const env = el("button", "cx-enviar"); env.type = "submit"; env.disabled = true; env.setAttribute("aria-label", "Enviar resposta"); env.appendChild(icone("enviar", "i s"));
  form.append(campo, env);
  const nota = el("small", "cx-nota", c.anonima ? "Anônima: seu nome não aparece para quem perguntou." : "Seu nome aparece para quem perguntou.");
  const ajustar = () => { campo.style.height = "auto"; campo.style.height = Math.min(120, campo.scrollHeight) + "px"; env.disabled = !campo.value.trim(); };
  campo.addEventListener("input", ajustar);
  campo.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const texto = campo.value.trim().slice(0, 300);
    if (!texto) return;
    if (await precisaEmail()) return;
    env.disabled = true;
    try {
      // Só o uid (o nome e a foto vêm do perfil de quem respondeu); anônima: nem ele, fica em caixa_autoria para a moderação.
      const r = fb.doc(fb.collection(fb.db, "caixa_respostas"));
      await gravarNaRede(() => comRitmoNovo(fb, eu.uid, "cx", (lote) => {
        lote.set(r, { alvo, tipo, itemId: item.id, autorId: item.autorId, texto, anonima: !!c.anonima, criadoEm: fb.serverTimestamp(), ...(c.anonima ? {} : { uid: eu.uid }) });
        if (c.anonima) lote.set(fb.doc(fb.db, "caixa_autoria", r.id), { uid: eu.uid, criadoEm: fb.serverTimestamp() });
      }), toast);
      campo.value = ""; ajustar();
      box.classList.add("enviada");
      nota.textContent = c.anonima ? "Resposta enviada sem o seu nome ✓ Pode mandar outra." : "Resposta enviada ✓ Pode mandar outra.";
      navigator.vibrate?.(8);
    } catch (err) {
      toast(err?.code === "permission-denied" ? "Esta caixa de perguntas não está mais recebendo respostas." : err?.code === "limite-diario" ? err.message : "Não foi possível enviar: " + erroAmigavel(err));
    } finally { env.disabled = !campo.value.trim(); }
  });
  box.append(form, nota);
  return box;
}
// Respostas da caixa (só o autor), organizadas: cartão com a pergunta e os números, filtro Todas | Novas, busca
// (com muitas respostas) e as respostas por dia (Hoje, Ontem, data), cada uma num balão com as ações embaixo.
// "Nova" = chegou depois da última vez que você abriu esta caixa (guardado no aparelho, hf-cx-visto-<uid>).
export async function verRespostasCaixa(item, alvo, aoMudar) {
  const corpo = abrirLista("Respostas");
  const chave = "hf-cx-visto-" + eu.uid;
  let vistos = {}; try { vistos = JSON.parse(localStorage.getItem(chave) || "{}") || {}; } catch {}
  const desde = Number(vistos[alvo] || 0);
  try {
    vistos[alvo] = Date.now();
    const ks = Object.keys(vistos); if (ks.length > 200) ks.sort((x, y) => vistos[x] - vistos[y]).slice(0, ks.length - 200).forEach((k) => delete vistos[k]);
    localStorage.setItem(chave, JSON.stringify(vistos));
  } catch {}
  const anon = !!item.caixa.anonima;
  const topo = el("div", "cxr-topo" + (anon ? " anonima" : ""));
  const selo = el("span", "cxr-selo"); selo.append(icone(anon ? "mascara" : "caixa", "i xs"), document.createTextNode(anon ? "Caixa de perguntas · anônima" : "Caixa de perguntas"));
  const nums = el("div", "cxr-nums");
  topo.append(selo, el("strong", "cxr-perg", item.caixa.pergunta), nums);
  const filtros = el("div", "cxr-filtros"); filtros.setAttribute("role", "tablist");
  const busca = el("input", "cxr-busca"); busca.type = "search"; busca.placeholder = "Procurar nas respostas"; busca.setAttribute("aria-label", "Procurar nas respostas"); busca.hidden = true;
  const lista = el("div", "cxr-lista");
  corpo.replaceChildren(topo, el("div", "lista-vazia", "Carregando..."));
  let todas = [], filtro = "todas";
  const nova = (r) => !!desde && ms(r.criadoEm) > desde;
  const dia = (t) => {
    const d = new Date(ms(t) || Date.now()), h = new Date(); h.setHours(0, 0, 0, 0);
    const k = Math.round((h - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return k <= 0 ? "Hoje" : k === 1 ? "Ontem" : d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", ...(d.getFullYear() !== h.getFullYear() ? { year: "numeric" } : {}) });
  };
  const pintarNums = () => {
    const n = todas.length, nn = todas.filter(nova).length;
    nums.replaceChildren(el("span", "cxr-num", `${numero(n)} ${n === 1 ? "resposta" : "respostas"}`));
    if (nn) nums.appendChild(el("span", "cxr-num novas", `${numero(nn)} ${nn === 1 ? "nova" : "novas"}`));
    nums.appendChild(el("span", "cxr-num sutil", anon ? "Você não vê quem respondeu" : "Você vê o nome de quem respondeu"));
    filtros.replaceChildren(...[["todas", `Todas · ${numero(n)}`], ["novas", `Novas · ${numero(nn)}`]].map(([k, rot]) => {
      const b = el("button", "cxr-filtro" + (filtro === k ? " on" : ""), rot); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(filtro === k));
      b.addEventListener("click", () => { filtro = k; pintarNums(); pintarLista(); });
      return b;
    }));
    busca.hidden = n < 8;
  };
  function itemResposta(r) {
    const l = el("article", "cxr-item" + (nova(r) ? " nova" : ""));
    const av = el("div", "avatar");
    if (r.anonima) { av.classList.add("anonimo"); av.appendChild(icone("mascara", "i s")); } else pintarAvatar(av, r.foto, r.nome);
    const tx = el("div", "cxr-corpo");
    const quem = el("div", "cxr-quem");
    quem.append(el("strong", null, r.anonima ? "Anônimo" : r.nome || "Usuário"), el("span", null, new Date(ms(r.criadoEm) || Date.now()).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })));
    if (nova(r)) quem.appendChild(el("b", "cxr-nova", "Nova"));
    const balao = el("p", "cxr-texto", r.texto);
    const acoes = el("div", "cxr-acoes");
    const acao = (ic, rot, fn, extra = "") => { const b = el("button", "cxr-acao" + extra); b.type = "button"; b.append(icone(ic, "i xs"), el("span", null, rot)); b.addEventListener("click", fn); acoes.appendChild(b); return b; };
    if (!r.anonima && r.uid) {
      // Responder no chat (como no Instagram): abre a conversa com a pessoa com o cartão da pergunta e da resposta pronto;
      // ela escreve a mensagem lá. Antes ia um texto "💬 Sobre a sua resposta..." solto.
      acao("chat", "Responder", () => responderNoChat(r.uid, cartaoRespostaCaixa(item.caixa, r, alvo)));
    }
    // Pôr a resposta no seu flash (como no Instagram): pergunta + resposta, sem o nome de quem respondeu.
    acao("raio", "No flash", () => import("./stories.js?v=262").then((m) => m.compartilharRespostaNoFlash({ pergunta: item.caixa.pergunta, texto: r.texto, cor: item.caixa.cor || "" }))).title = "Compartilhar esta resposta no seu flash";
    acao("lixo", "Apagar", async () => {
      if (!(await confirmarHF({ titulo: "Apagar esta resposta?", texto: "Ela some da sua caixa de perguntas.", ok: "Apagar", icone: "lixo" }))) return;
      try { await fb.deleteDoc(fb.doc(fb.db, "caixa_respostas", r.id)); todas = todas.filter((x) => x.id !== r.id); pintarNums(); pintarLista(); aoMudar?.(); } catch (e) { toast("Não foi possível apagar: " + erroAmigavel(e)); }
    }, " perigo");
    tx.append(quem, balao, acoes);
    l.append(av, tx);
    if (!r.anonima && r.uid) av.addEventListener("click", () => ganchos.abrirPerfil(r.uid));
    return l;
  }
  function pintarLista() {
    const q = semAcentoCx(busca.value.trim());
    const l = todas.filter((r) => (filtro !== "novas" || nova(r)) && (!q || semAcentoCx(`${r.texto} ${r.nome || ""}`).includes(q)));
    if (!l.length) { lista.replaceChildren(el("div", "lista-vazia", q ? "Nenhuma resposta com esse texto." : filtro === "novas" ? "Nenhuma resposta nova desde a última vez que você abriu." : "Ainda sem respostas.")); return; }
    const blocos = []; let ult = "";
    l.forEach((r) => { const d = dia(r.criadoEm); if (d !== ult) { blocos.push(el("p", "cxr-dia", d)); ult = d; } blocos.push(itemResposta(r)); });
    lista.replaceChildren(...blocos);
  }
  busca.addEventListener("input", pintarLista);
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "caixa_respostas"), fb.where("autorId", "==", eu.uid), fb.where("alvo", "==", alvo), fb.limit(200)));
    todas = (await comPerfilDeQuemRespondeu(s.docs.map((d) => ({ id: d.id, ...d.data() })))).filter((r) => !r.uid || !escondido(r.uid)).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    if (!todas.length) { pintarNums(); corpo.replaceChildren(topo, el("div", "lista-vazia", "Ainda sem respostas. Quando alguém responder, aparece aqui e nas suas notificações.")); return; }
    pintarNums(); pintarLista();
    corpo.replaceChildren(topo, filtros, busca, lista);
  } catch (err) { corpo.replaceChildren(topo, el("div", "lista-vazia", "Não foi possível carregar: " + erroAmigavel(err))); }
}
// Nome e foto de quem respondeu: sempre os do perfil público (o que veio gravado na resposta não vale). Em lote.
export async function comPerfilDeQuemRespondeu(lista) {
  const uids = [...new Set(lista.filter((r) => !r.anonima && r.uid).map((r) => r.uid))];
  const ps = uids.length ? await docsPorIds(fb, "perfis_publicos", uids, 30 * 60000).catch(() => new Map()) : new Map();
  return lista.map((r) => { const p = (r.uid && ps.get(r.uid)) || {}; return { ...r, nome: r.anonima ? "" : p.nome || "Usuário", foto: p.fotoPerfil || "" }; });
}
const semAcentoCx = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Resultado de uma enquete que terminou (vem das notificações): barras, a mais votada e o seu voto.
export function abrirResultadoEnquete(x) {
  const corpo = abrirLista("Resultado da enquete");
  const r = resumoResultado(x.opcoes, x.contas);
  const box = el("div", "enquete resultado acabou er-folha");
  const cab = el("div", "enq-cab");
  const tit = el("span", "enq-tit"); tit.append(icone("enquete", "i xs"), el("span", null, x.souAutor ? "Sua enquete" : `Enquete de ${String(x.nome || "Usuário").split(" ")[0]}`));
  const pz = el("span", "enq-prazo"); pz.append(icone("check", "i xs"), document.createTextNode("Encerrada"));
  cab.append(tit, pz);
  const lista = el("div", "enq-opcoes");
  x.opcoes.forEach((o, i) => {
    const pct = r.total ? Math.round((x.contas[i] / r.total) * 100) : 0, lider = r.vencedoras.includes(i);
    const b = el("div", "enq-op" + (lider ? " lider" : "") + (x.minha === i ? " minha" : ""));
    const barra = el("i", "enq-barra"); barra.style.width = `${pct}%`;
    const rot = el("span", "enq-rot");
    if (x.minha === i) rot.appendChild(icone("check", "i xs"));
    rot.appendChild(el("span", "enq-txt", o));
    if (lider) rot.appendChild(el("span", "enq-venc")).appendChild(icone("trofeu", "i xs"));
    b.append(barra, rot, el("span", "enq-pct", `${pct}%`));
    lista.appendChild(b);
  });
  const rod = el("div", "enq-rodape"); rod.appendChild(el("span", "enq-rod-tx", `Resultado final · ${numero(r.total)} ${r.total === 1 ? "voto" : "votos"} · terminou ${dataCurta(x.quando)}`));
  box.append(cab, el("strong", "enq-perg", x.pergunta), lista, rod);
  const resumo = el("p", "er-resumo", r.total ? (r.vencedoras.length > 1 ? "Deu empate." : `“${x.opcoes[r.vencedoras[0]]}” foi a mais votada.`) + (x.minha != null && !x.souAutor ? (r.vencedoras.includes(x.minha) ? " Você votou na vencedora!" : ` Você votou em “${x.opcoes[x.minha]}”.`) : "") : "Ninguém votou nesta enquete.");
  corpo.append(box, resumo);
  const acoes = el("div", "er-acoes");
  if (x.itemTipo === "d") {
    const ver = el("button", "btn pri"); ver.type = "button"; ver.textContent = "Ver publicação";
    ver.addEventListener("click", () => { irPagina(`feed.html?post=${encodeURIComponent(x.itemId)}`); });
    acoes.appendChild(ver);
  } else acoes.appendChild(el("small", "er-nota", "Era uma enquete de flash, que já saiu do ar."));
  if (!x.souAutor && x.uid) { const pf = el("button", "btn sec"); pf.type = "button"; pf.textContent = "Ver perfil"; pf.addEventListener("click", () => ganchos.abrirPerfil(x.uid)); acoes.appendChild(pf); }
  corpo.appendChild(acoes);
}
// Quem votou em cada opção (só o autor da enquete abre).
// Votos de uma enquete sua: com as regras novas só dá para listar os que têm o seu autorId (em quem cada um votou fica
// só com você); com as de antes, a consulta de sempre.
export function votosDaEnquete(alvo) {
  const col = fb.collection(fb.db, "enquete_votos");
  return fb.getDocs(fb.query(col, fb.where("alvo", "==", alvo), fb.limit(300)))
    .catch((e) => { if (e?.code !== "permission-denied") throw e; return fb.getDocs(fb.query(col, fb.where("alvo", "==", alvo), fb.where("autorId", "==", eu.uid), fb.limit(300))); });
}
async function verVotosEnquete(item, alvo, contas) {
  const e = item.enquete;
  const corpo = abrirLista("Votos da enquete");
  corpo.appendChild(el("div", "lista-vazia", "Carregando..."));
  try {
    const s = await votosDaEnquete(alvo);
    const votos = s.docs.map((d) => d.data()).filter((v) => !escondido(v.uid)).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    const perfisV = await Promise.all(votos.map((v) => obterPerfil(v.uid).catch(() => ({}))));
    // Números pela contagem em pedaços (a lista mostra as 300 pessoas mais recentes).
    const porOpcao = Array.isArray(contas) && contas.some((n) => n > 0) ? contas.slice() : e.opcoes.map((_, i) => votos.filter((v) => Number(v.opcao) === i).length);
    const total = porOpcao.reduce((a, n) => a + n, 0);
    const r = resumoResultado(e.opcoes, porOpcao);
    const topo = el("div", "vv-topo");
    topo.append(el("strong", null, e.pergunta), el("small", null, `${numero(total)} ${total === 1 ? "voto" : "votos"}${encerrada(e) ? " · resultado final" : fimDaEnquete(e) ? " · " + faltaTexto(fimDaEnquete(e)) : ""}`));
    corpo.replaceChildren(topo);
    if (!total) { corpo.appendChild(el("div", "lista-vazia", "Ninguém votou ainda.")); return; }
    e.opcoes.forEach((o, i) => {
      const dela = votos.map((v, k) => [v, perfisV[k]]).filter(([v]) => Number(v.opcao) === i);
      const pct = Math.round((porOpcao[i] / total) * 100);
      const g = el("div", "vv-grupo" + (r.vencedoras.includes(i) ? " lider" : ""));
      const cab = el("div", "vv-cab");
      const nm = el("span", "vv-op", o);
      if (r.vencedoras.includes(i) && encerrada(e)) nm.prepend(icone("trofeu", "i xs"));
      cab.append(nm, el("span", "vv-n", `${numero(porOpcao[i])} · ${pct}%`));
      const b = el("div", "vv-barra"); const f = el("i"); f.style.width = `${pct}%`; b.appendChild(f);
      g.append(cab, b);
      if (porOpcao[i] > dela.length) g.appendChild(el("small", "vv-mais", dela.length ? `Mostrando as ${dela.length} pessoas mais recentes` : "Quem votou aqui não está entre as 300 pessoas mais recentes"));
      dela.forEach(([v, p]) => g.appendChild(linhaPessoa({ uid: v.uid, nome: p.nome, foto: p.fotoPerfil, sub: p.nickname ? "@" + p.nickname : "", quando: tempoRelativo(paraData(v.criadoEm)), semSeguir: true })));
      corpo.appendChild(g);
    });
  } catch (err) { corpo.replaceChildren(el("div", "lista-vazia", "Não foi possível carregar os votos: " + erroAmigavel(err))); }
}

// Barra da publicação, logo abaixo da foto: ações numa linha só, a curtida (coração) primeiro.
// ---------- republicar (como o repost do Instagram) ----------
// republicacoes/{postId}_{uid}: a publicação aparece para quem segue quem republicou, com "Fulano republicou".
let meusRepublicados = null, lendoRepub = null;
const contasRepub = new Map();
export const republicou = (postId) => !!meusRepublicados?.has(postId);
export function carregarMeusRepublicados() {
  if (meusRepublicados) return Promise.resolve(meusRepublicados);
  if (!eu) return Promise.resolve(new Set());
  return (lendoRepub ||= docsComValidade(fb, "repub-" + eu.uid, fb.query(fb.collection(fb.db, "republicacoes"), fb.where("uid", "==", eu.uid), fb.limit(300)), 10 * 60000)
    .then((s) => (meusRepublicados = new Set(s.docs.map((d) => d.data().postId))))
    .catch(() => (meusRepublicados = new Set())));
}
export async function contarRepublicacoes(postId) {
  const c = contasRepub.get(postId);
  if (c && Date.now() - c.em < 5 * 60000) return c.n;
  const s = await fb.getCountFromServer(fb.query(fb.collection(fb.db, "republicacoes"), fb.where("postId", "==", postId)));
  const n = s.data().count;
  contasRepub.set(postId, { n, em: Date.now() }); guardarContador("p:" + postId, n);
  return n;
}
export async function alternarRepublicar(post) {
  mexeuNaPub(post.id);
  if (!post?.id || post.autorId === eu.uid) return false;
  await carregarMeusRepublicados();
  const ref = fb.doc(fb.db, "republicacoes", `${post.id}_${eu.uid}`);
  const tinha = meusRepublicados.has(post.id);
  try {
    if (tinha) { await fb.deleteDoc(ref); meusRepublicados.delete(post.id); toast("Republicação desfeita"); }
    else {
      const nome = (await autorAgora()).nome;
      await comRitmoNovo(fb, eu.uid, "rep", (l) => { l.set(ref, { postId: post.id, uid: eu.uid, postAutorId: post.autorId, nome, criadoEm: fb.serverTimestamp() }); });
      meusRepublicados.add(post.id);
      registrarGosto(post, PESO.republicar, eu.uid);
      toast("Republicado: aparece para quem segue você");
    }
    esquecer("q:repub-" + eu.uid); esquecer("repub-" + eu.uid);
    contasRepub.delete(post.id);
    return true;
  } catch (e) {
    toast(e?.code === "permission-denied" ? "Republicar começa a funcionar quando a atualização do sistema for publicada." : "Não foi possível republicar: " + erroAmigavel(e));
    return false;
  }
}
export async function verQuemRepublicou(post) {
  const corpo = abrirLista("Quem republicou");
  corpo.appendChild(el("div", "lista-vazia", "Carregando..."));
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "republicacoes"), fb.where("postId", "==", post.id), fb.limit(100)));
    const quem = s.docs.map((d) => d.data()).filter((r) => !escondido(r.uid)).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    corpo.replaceChildren();
    if (!quem.length) { corpo.appendChild(el("div", "lista-vazia", "Ninguém republicou ainda. A sua própria publicação não dá para republicar (como no Instagram): aqui aparece quem republicou para os seguidores.")); return; }
    for (const r of quem) {
      const p = await obterPerfil(r.uid);
      corpo.appendChild(linhaPessoa({ uid: r.uid, nome: p.nome || r.nome || "Usuário", foto: p.fotoPerfil, sub: tempoRelativo(paraData(r.criadoEm)) }));
    }
  } catch (e) { corpo.replaceChildren(el("div", "lista-vazia", "Não foi possível carregar: " + erroAmigavel(e))); }
}

export function barraInteracao(post, { aoComentar } = {}) {
  const barra = el("div", "interacoes");
  const botao = (nome, rotulo, texto, classe = "acao") => {
    const b = el("button", classe); b.type = "button"; b.setAttribute("aria-label", rotulo);
    const ic = el("span", "ic"); ic.appendChild(icone(nome, "i s"));
    b.append(ic, el("span", "rot", texto));
    // Número pequeno no canto do ícone (comentários, republicações): o nome cabe com 5 ações lado a lado.
    b.contar = (n) => { let c = ic.querySelector(".n"); if (!n) { c?.remove(); return; } if (!c) { c = el("b", "n"); ic.appendChild(c); } c.textContent = numero(n); };
    return b;
  };
  const bC = botaoCurtir(post, botao);
  const bM = botao("chat", "Comentar", "Comentar", "acao comentar");
  const bE = botao("enviar", "Enviar para alguém", "Enviar", "acao enviar");
  const bS = botao("compartilhar", "Compartilhar", "Compartilhar", "acao compartilhar");
  const bG = botao("salvo", "Salvar", "Salvar", "acao salvar");
  const bR = botao("republicar", "Republicar", "Republicar", "acao republicar");
  const meu = post.autorId === eu?.uid;
  const pintarRepub = (n = bR._n) => {
    bR._n = n;
    const on = !meu && republicou(post.id);
    bR.classList.toggle("on", on); bR.setAttribute("aria-pressed", String(on));
    bR.lastChild.textContent = meu ? "Republicações" : on ? "Republicado" : "Republicar";
    bR.contar(n);
    bR.setAttribute("aria-label", meu ? "Quem republicou" : on ? "Desfazer republicação" : "Republicar para os seus seguidores");
  };
  pintarRepub(0);
  carregarMeusRepublicados().then(() => pintarRepub()).catch(() => {});
  const pintarSalvo = () => {
    const sv = estaSalvo(post.id);
    bG.classList.toggle("on", sv); bG.setAttribute("aria-pressed", String(sv));
    bG.setAttribute("aria-label", sv ? "Remover dos salvos" : "Salvar");
    bG.lastChild.textContent = sv ? "Salvo" : "Salvar";
  };
  pintarSalvo();
  // Conversar com a publicação à esquerda (curtir, comentar, republicar, enviar); guardar e levar para fora à direita (compartilhar, salvar).
  const acoes = el("div", "acoes-post"); acoes.append(bC, bM, bR, bE, bS, bG);
  barra.append(acoes);
  const pintarN = (n) => {
    bM.lastChild.textContent = "Comentar"; bM.contar(n);
    bM.setAttribute("aria-label", n ? `Comentários (${n})` : "Comentar");
  };
  if (contadorVelho("c:" + post.id)) pintarN(contadorVelho("c:" + post.id));
  if (contadorVelho("p:" + post.id)) pintarRepub(contadorVelho("p:" + post.id));
  const numeros = () => { contarComentarios(post.id).then(pintarN); contarRepublicacoes(post.id).then((n) => pintarRepub(n)).catch(() => {}); };
  const juntos = adiantando.get(post.id);
  if (juntos) juntos.then(numeros, numeros); else quandoVisivel(barra, numeros);
  bR.addEventListener("click", async () => {
    if (meu) { verQuemRepublicou(post); return; }
    bR.classList.add("pulo"); setTimeout(() => bR.classList.remove("pulo"), 400);
    const antes = republicou(post.id);
    const ok = await alternarRepublicar(post);
    if (ok) pintarRepub(Math.max(0, (bR._n || 0) + (antes ? -1 : 1)));
  });
  const comentar = () => { registrarGosto(post, PESO.abrir, eu.uid); return aoComentar ? aoComentar() : abrirComentarios(post, { aoMudar: pintarN }); };
  bM.addEventListener("click", comentar);
  bE.addEventListener("click", () => enviarParaAmigos(post));
  bS.addEventListener("click", () => compartilharPublicacao(post));
  bG.addEventListener("click", async () => {
    bG.classList.add("pulo"); setTimeout(() => bG.classList.remove("pulo"), 400);
    await alternarSalvo(post); pintarSalvo();
  });
  barra.atualizarComentarios = pintarN;
  barra.curtir = bC;
  return barra;
}

export async function listarComentarios(postId) {
  const snap = await fb.getDocs(fb.query(fb.collection(fb.db, "comentarios"), fb.where("postId", "==", postId), fb.limit(300)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).filter((c) => !escondido(c.autorId)).sort((a, b) => ms(a.criadoEm) - ms(b.criadoEm));
}
// Comentário oculto pelo dono da publicação: o comentário vira esqueleto (sem texto, nome, foto, mídia) e o conteúdo vai,
// na mesma gravação, para comentarios_ocultos/{id} (só quem escreveu, o dono da publicação e a moderação leem).
// Com as regras de antes (permission-denied) cai no jeito antigo: só marca oculto (o conteúdo continua no comentário).
const CAMPOS_ESQ_COMENT = ["postId", "postAutorId", "autorId", "respostaA", "respostaAutorId", "criadoEm"];
async function ocultarComentario(id) {
  const ref = fb.doc(fb.db, "comentarios", id);
  const atual = (await fb.getDoc(ref)).data();
  if (!atual) return;
  const esq = { oculto: true }; CAMPOS_ESQ_COMENT.forEach((k) => { if (k in atual) esq[k] = atual[k]; });
  try {
    const b = fb.writeBatch(fb.db);
    b.set(fb.doc(fb.db, "comentarios_ocultos", id), { dados: atual, autorId: atual.autorId, postAutorId: atual.postAutorId, por: eu.uid, em: fb.serverTimestamp() });
    b.set(ref, esq);
    await b.commit();
  } catch (e) {
    if (e?.code !== "permission-denied" || atual.oculto) throw e;
    await fb.updateDoc(ref, { oculto: true });
  }
}
async function mostrarComentario(c) {
  const ref = fb.doc(fb.db, "comentarios", c.id);
  if (!c._guardado) { await fb.updateDoc(ref, { oculto: false }); return; }
  const oc = await fb.getDoc(fb.doc(fb.db, "comentarios_ocultos", c.id));
  if (!oc.exists()) { await fb.updateDoc(ref, { oculto: false }); return; }
  const dados = { ...oc.data().dados }; delete dados.oculto;
  const b = fb.writeBatch(fb.db);
  b.set(ref, dados); b.delete(oc.ref);
  await b.commit();
}
// Quem escreveu e o dono da publicação veem o conteúdo do esqueleto; o dono passa os ocultos antigos para o jeito novo.
async function completarOcultos(itens, dono) {
  await Promise.all(itens.filter((c) => c.oculto && (dono || c.autorId === eu.uid)).map(async (c) => {
    if (!("texto" in c)) {
      try {
        const oc = await fb.getDoc(fb.doc(fb.db, "comentarios_ocultos", c.id));
        if (oc.exists()) Object.assign(c, oc.data().dados || {}, { oculto: true, _guardado: true });
      } catch {}
    } else if (dono) {
      ocultarComentario(c.id).then(() => { c._guardado = true; }).catch(() => {});
    }
  }));
}
// Reações dos comentários (curtidas_comentarios/{comentarioId}_{uid}; sem "reacao" = curtida antiga, conta ❤️).
export const REACOES = ["❤️", "👍", "😂", "😮", "😢", "👏"];
async function reacoesDosComentarios(ids) {
  const r = new Map(ids.map((id) => [id, { n: 0, eu: null, por: new Map(), quem: [] }]));
  for (let i = 0; i < ids.length; i += 30) {
    const lote = ids.slice(i, i + 30);
    try {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "curtidas_comentarios"), fb.where("comentarioId", "in", lote)));
      s.docs.forEach((d) => {
        const x = r.get(d.data().comentarioId); if (!x) return;
        const e = REACOES.includes(d.data().reacao) ? d.data().reacao : "❤️";
        x.n++; x.por.set(e, (x.por.get(e) || 0) + 1);
        x.quem.push({ uid: d.data().uid, e, em: ms(d.data().criadoEm) });
        if (d.data().uid === eu.uid) x.eu = e;
      });
    } catch {}
  }
  return r;
}
// Quem pode comentar (escolha do autor da publicação). As regras do servidor conferem a mesma coisa.
export const QUEM_COMENTA = { todos: "Todos", seguidores: "Só seguidores", mutuos: "Seguidores que você segue", ninguem: "Ninguém (comentários desativados)" };
const quemComentaDe = (post) => (post.comentariosOcultos === true ? "ninguem" : (QUEM_COMENTA[post.quemComenta] ? post.quemComenta : "todos"));
async function possoComentar(post) {
  const q = quemComentaDe(post);
  if (post.autorId === eu.uid || q === "todos") return { ok: true };
  if (q === "ninguem") return { ok: false, msg: "Os comentários desta publicação estão desativados." };
  const sigo = meusSeguindo.has(post.autorId);
  if (q === "seguidores") return sigo ? { ok: true } : { ok: false, msg: "Só seguidores podem comentar. Siga para comentar." };
  const meSegue = sigo && (await fb.getDoc(fb.doc(fb.db, "relacoes", `${post.autorId}_${eu.uid}`)).then((x) => x.exists()).catch(() => false));
  return meSegue ? { ok: true } : { ok: false, msg: "Só seguidores que o autor segue de volta podem comentar." };
}

// Comentários no estilo das redes sociais: o fixado no topo (o primeiro comentário fica fixado sozinho, até o
// autor escolher outro), depois os com mais engajamento (reações + respostas). Reações com emoji, respostas em
// fio, e o autor da publicação oculta, apaga, fixa e escolhe quem pode comentar.
// Foto do comentário: até 1080 px no lado maior, JPEG, cabendo dentro do documento (até ~650 KB).
async function reduzirFoto(arquivo) {
  if (!/^image\//.test(arquivo?.type || "")) throw new Error("Escolha uma foto.");
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("Não foi possível ler esta foto.")); i.src = url; });
    let lado = 1080, q = 0.82, saida = "";
    for (let k = 0; k < 6; k++) {
      const esc = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * esc); c.height = Math.round(img.naturalHeight * esc);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      saida = c.toDataURL("image/jpeg", q);
      if (saida.length <= 650000) return saida;
      q -= 0.1; lado = Math.round(lado * 0.85);
    }
    throw new Error("Foto grande demais.");
  } finally { URL.revokeObjectURL(url); }
}
export function montarComentarios(alvo, post, { aoMudar } = {}) {
  alvo.replaceChildren();
  const dono = post.autorId === eu.uid;
  const config = el("div", "coment-config");
  const aviso = el("div", "coment-aviso"); aviso.hidden = true;
  const lista = el("div", "comentarios");
  lista.appendChild(el("div", "lista-vazia", "Carregando comentários..."));
  const form = el("form", "novo-comentario");
  const resp = el("div", "respondendo"); resp.hidden = true;
  const respTx = el("span");
  const respX = el("button", "icone-btn"); respX.type = "button"; respX.setAttribute("aria-label", "Cancelar resposta"); respX.appendChild(icone("fechar", "i xs"));
  resp.append(respTx, respX);
  const linhaForm = el("div", "linha-form");
  const meuAv = el("div", "avatar"); pintarAvatar(meuAv, dados.fotoPerfil, dados.nome);
  const tx = el("textarea"); tx.maxLength = 500; tx.rows = 1; tx.placeholder = "Comentar...";
  tx.setAttribute("aria-label", "Seu comentário");
  const env = el("button", "coment-enviar"); env.type = "submit"; env.setAttribute("aria-label", "Publicar comentário"); env.appendChild(icone("enviar", "i s")); env.disabled = true;
  // Um campo só, como nos apps de conversa: o texto e, dentro dele, os ícones de foto, áudio, figurinha (e enquete do autor).
  const campoForm = el("div", "cf-campo");
  linhaForm.append(meuAv, campoForm, env);
  // Anexo do comentário (foto, áudio, figurinha ou enquete do autor) e as ferramentas embaixo do campo.
  const anexoBox = el("div", "coment-anexo"); anexoBox.hidden = true;
  const emojis = el("div", "coment-emojis");
  ["❤️", "🙌", "🔥", "👏", "😍", "😂", "😮", "🙏"].forEach((e) => { const b = el("button", null, e); b.type = "button"; b.setAttribute("aria-label", "Pôr " + e); b.addEventListener("click", () => { const i = tx.selectionStart ?? tx.value.length; tx.setRangeText(e, i, tx.selectionEnd ?? i, "end"); tx.focus(); ajustar(); }); emojis.appendChild(b); });
  const ferr = el("div", "coment-ferr");
  const bt = (ic, nome, fn, cls = "") => { const b = el("button", "cf-bt " + cls); b.type = "button"; b.title = nome; b.append(icone(ic, "i s"), el("span", null, nome)); b.addEventListener("click", fn); ferr.appendChild(b); return b; };
  const arqFoto = el("input"); arqFoto.type = "file"; arqFoto.accept = "image/*"; arqFoto.hidden = true;
  bt("imagem", "Foto", () => arqFoto.click());
  const btAudio = bt("mic", "Áudio", () => gravarAudio());
  bt("figurinha", "Figurinha", () => escolherFigurinha());
  if (dono) bt("enquete", "Enquete", () => editarEnquete(), "so-autor");
  const gravando = el("div", "coment-gravando"); gravando.hidden = true;
  campoForm.append(tx, ferr);
  form.append(resp, anexoBox, gravando, emojis, linhaForm, arqFoto);
  alvo.append(config, aviso, lista, form);
  let respondendo = null, anexo = null;
  const ajustar = () => { tx.style.height = "auto"; tx.style.height = Math.min(140, tx.scrollHeight) + "px"; env.disabled = !tx.value.trim() && !anexo; linhaForm.classList.toggle("com-algo", !env.disabled); };
  // Prévia do anexo antes de publicar (com X para tirar).
  function pintarAnexo() {
    anexoBox.replaceChildren(); anexoBox.hidden = !anexo;
    if (!anexo) { ajustar(); return; }
    const x = el("button", "icone-btn ca-x"); x.type = "button"; x.setAttribute("aria-label", "Tirar"); x.appendChild(icone("fechar", "i xs"));
    x.addEventListener("click", () => { anexo = null; pintarAnexo(); });
    let corpo;
    if (anexo.enquete) {
      corpo = el("div", "ca-enq"); corpo.append(el("span", "ca-rot", "Enquete no comentário"), el("strong", null, anexo.enquete.pergunta), el("small", null, anexo.enquete.opcoes.join(" · ")));
    } else if (anexo.midia.tipo === "audio") {
      corpo = el("div", "ca-audio"); corpo.appendChild(criarPlayerAudio({ fonte: anexo.midia.url, duracao: anexo.midia.dur, carregarJa: true }));
    } else { corpo = el("img", "ca-img" + (anexo.midia.tipo === "figurinha" ? " fig" : "")); corpo.src = anexo.midia.url; corpo.alt = ""; }
    anexoBox.append(corpo, x);
    ajustar();
  }
  // Foto: reduzida no aparelho (até 1080 px, JPEG) para caber dentro do comentário.
  arqFoto.addEventListener("change", async () => {
    const f = arqFoto.files?.[0]; arqFoto.value = "";
    if (!f) return;
    try { anexo = { midia: { tipo: "imagem", url: await reduzirFoto(f) } }; pintarAnexo(); tx.focus(); }
    catch (e) { toast(e.message || "Não foi possível usar esta foto."); }
  });
  // Áudio (até 60 s): toca no microfone, fala e toca em "Pronto".
  let gravador = null;
  async function gravarAudio() {
    if (gravador) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { toast("Este navegador não grava áudio."); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast("Permita o uso do microfone para gravar o áudio."); return; }
    const partes = [];
    try { gravador = new MediaRecorder(stream, { audioBitsPerSecond: 16000 }); } catch { gravador = new MediaRecorder(stream); }
    let cancelado = false;
    const inicio = Date.now();
    const tempo = el("span", "cg-tempo", "0:00"), ponto = el("i", "cg-ponto");
    const cancelar = el("button", "cg-cancelar", "Cancelar"); cancelar.type = "button";
    const pronto = el("button", "btn pri mini", "Pronto"); pronto.type = "button";
    gravando.replaceChildren(ponto, el("span", "cg-tx", "Gravando"), tempo, cancelar, pronto); gravando.hidden = false; btAudio.classList.add("ativo");
    const timer = setInterval(() => { const s = Math.floor((Date.now() - inicio) / 1000); tempo.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (s >= 60) parar(); }, 250);
    const parar = (c = false) => { cancelado = c; clearInterval(timer); if (gravador?.state === "recording") gravador.stop(); };
    cancelar.addEventListener("click", () => parar(true));
    pronto.addEventListener("click", () => parar(false));
    gravador.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
    gravador.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const tipo = (gravador.mimeType || "audio/webm").replace(/\s+/g, "");
      gravador = null; gravando.hidden = true; btAudio.classList.remove("ativo");
      if (cancelado || !partes.length) return;
      const dur = Math.max(1, Math.min(60, Math.round((Date.now() - inicio) / 1000)));
      const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(new Blob(partes, { type: tipo })); });
      if (url.length > 690000) { toast("Áudio grande demais. Grave até 60 segundos."); return; }
      anexo = { midia: { tipo: "audio", url, dur } }; pintarAnexo();
    };
    gravador.start();
  }
  // Figurinhas: as do Help Floripa e as suas (as mesmas do Mensagens, guardadas no aparelho).
  async function escolherFigurinha() {
    const corpo = abrirLista("Figurinhas");
    const grade = el("div", "coment-figs"); corpo.appendChild(grade);
    grade.appendChild(el("div", "lista-vazia", "Carregando..."));
    try {
      const F = await import("./figurinhas.js?v=2");
      const [pac, minhas] = await Promise.all([F.pacoteHelp(), F.minhasFigurinhas(eu.uid)]);
      const suas = minhas.filter((m) => !m.pacote).slice(0, 40);
      grade.replaceChildren();
      const sec = (titulo, itens, pacote) => {
        if (!itens.length) return;
        grade.appendChild(el("strong", "cfg-tit", titulo));
        const g = el("div", "cfg-grade");
        itens.forEach((it) => {
          const b = el("button", "cfg-fig"); b.type = "button"; b.setAttribute("aria-label", it.texto || "Figurinha");
          const im = el("img"); im.src = it.url; im.alt = ""; im.loading = "lazy"; b.appendChild(im);
          b.addEventListener("click", async () => {
            try { const url = await F.paraDataUrl(it.url); if (url.length > 300000) throw new Error("Figurinha grande demais."); anexo = { midia: { tipo: "figurinha", url } }; F.usarFigurinha(eu.uid, it.url, pacote); fecharFolha("folhaLista"); pintarAnexo(); }
            catch (e) { toast(e.message || "Não foi possível usar esta figurinha."); }
          });
          g.appendChild(b);
        });
        grade.appendChild(g);
      };
      sec("Suas figurinhas", suas, false);
      sec(pac.nome || "Help Floripa", pac.itens || [], true);
      if (!grade.children.length) grade.appendChild(el("div", "lista-vazia", "Nenhuma figurinha ainda."));
    } catch { grade.replaceChildren(el("div", "lista-vazia", "Não foi possível abrir as figurinhas.")); }
  }
  // Enquete no comentário (só o autor da publicação, como no Instagram): pergunta e 2 a 4 opções.
  function editarEnquete() {
    const corpo = abrirLista("Enquete no comentário");
    const w = el("div", "coment-enq-ed");
    const atual = anexo?.enquete || { pergunta: "", opcoes: ["", ""] };
    const perg = el("input", "pe-pergunta"); perg.maxLength = 120; perg.placeholder = "Pergunte algo para quem comenta..."; perg.value = atual.pergunta;
    const ops = el("div", "ce-ops");
    const lista = [...atual.opcoes];
    const pintarOps = () => {
      ops.replaceChildren(...lista.map((o, i) => {
        const l = el("div", "pe-opcao"); const inp = el("input"); inp.maxLength = 60; inp.placeholder = `Opção ${i + 1}`; inp.value = o;
        inp.addEventListener("input", () => { lista[i] = inp.value; });
        l.appendChild(inp);
        if (lista.length > 2) { const x = el("button", "pe-x", "×"); x.type = "button"; x.addEventListener("click", () => { lista.splice(i, 1); pintarOps(); }); l.appendChild(x); }
        return l;
      }));
      if (lista.length < 4) { const m = el("button", "pe-mais"); m.type = "button"; m.append(icone("mais", "i xs"), document.createTextNode("Adicionar opção")); m.addEventListener("click", () => { lista.push(""); pintarOps(); }); ops.appendChild(m); }
    };
    pintarOps();
    const ok = el("button", "btn pri", "Pôr no comentário"); ok.type = "button";
    ok.addEventListener("click", () => {
      const pergunta = perg.value.trim().slice(0, 120), opcoes = lista.map((o) => o.trim().slice(0, 60)).filter(Boolean);
      if (!pergunta) { perg.focus(); toast("Escreva a pergunta."); return; }
      if (opcoes.length < 2) { toast("Escreva pelo menos 2 opções."); return; }
      anexo = { enquete: { pergunta, opcoes } }; fecharFolha("folhaLista"); pintarAnexo();
    });
    w.append(el("p", "pa-sub", "Aparece nos comentários da sua publicação. Cada pessoa vota uma vez e todos veem o resultado."), perg, ops, ok);
    corpo.appendChild(w);
    setTimeout(() => perg.focus(), 120);
  }
  tx.addEventListener("input", ajustar);
  const cancelarResposta = () => { respondendo = null; resp.hidden = true; tx.placeholder = "Comentar..."; };
  respX.addEventListener("click", cancelarResposta);

  // Configuração do autor: quem pode comentar.
  const pintarConfig = async () => {
    config.replaceChildren();
    const q = quemComentaDe(post);
    if (dono) {
      const b = el("button", "coment-quem"); b.type = "button";
      b.append(el("span", null, { todos: "Todos podem comentar", seguidores: "Só seguidores podem comentar", mutuos: "Só quem você segue de volta comenta", ninguem: "Comentários desativados" }[q]), icone("avancar", "i xs"));
      b.addEventListener("click", () => abrirOpcoes("Quem pode comentar", Object.entries(QUEM_COMENTA).map(([k, rot]) => ({
        rotulo: rot + (k === q ? "  ✓" : ""), icone: k === "ninguem" ? "bloquear" : k === "todos" ? "teia" : "pessoa-mais",
        sub: k === "mutuos" ? "Quem segue você e você segue de volta" : k === "ninguem" ? "Ninguém comenta; os comentários ficam escondidos" : "",
        fn: async () => {
          try {
            await fb.updateDoc(fb.doc(fb.db, "diario", post.id), { quemComenta: k, comentariosOcultos: k === "ninguem" });
            post.quemComenta = k; post.comentariosOcultos = k === "ninguem";
            toast(k === "ninguem" ? "Comentários desativados" : `Agora: ${rot.toLowerCase()}`);
            pintarConfig().then(pintar);
          } catch (e) {
            // Regras de antes: só dá para desativar/ativar tudo.
            if (e?.code === "permission-denied" && (k === "ninguem" || k === "todos")) {
              try { await fb.updateDoc(fb.doc(fb.db, "diario", post.id), { comentariosOcultos: k === "ninguem" }); post.comentariosOcultos = k === "ninguem"; toast(k === "ninguem" ? "Comentários desativados" : "Comentários ativados"); pintarConfig().then(pintar); return; } catch {}
            }
            toast(e?.code === "permission-denied" ? "Essa opção começa a funcionar quando as regras novas forem publicadas." : "Não foi possível alterar: " + erroAmigavel(e));
          }
        }
      }))));
      config.appendChild(b);
      if (q === "ninguem") config.appendChild(el("span", "coment-nota", "Só você vê os comentários desta publicação."));
    }
    const pode = await possoComentar(post);
    form.hidden = !pode.ok;
    aviso.hidden = pode.ok || dono;
    aviso.textContent = pode.ok ? "" : pode.msg;
  };

  let reacoes = new Map();
  const pintar = async () => {
    let itens = [];
    try { itens = await listarComentarios(post.id); } catch { lista.replaceChildren(el("div", "lista-vazia", "Não foi possível carregar os comentários.")); return; }
    await completarOcultos(itens, dono);
    if (cacheNComent.get(post.id) !== itens.length) mexeuNaPub(post.id);
    cacheNComent.set(post.id, itens.length); guardarContador("c:" + post.id, itens.length);
    const fechados = quemComentaDe(post) === "ninguem" && !dono;
    const visiveis = itens.filter((c) => dono || c.autorId === eu.uid || !c.oculto);
    aoMudar?.(fechados ? 0 : visiveis.filter((c) => !c.oculto).length);
    if (fechados) { lista.replaceChildren(); return; }
    if (!visiveis.length) { lista.replaceChildren(el("div", "lista-vazia coment-vazio", "Ainda não há comentários. Comece a conversa.")); return; }
    const porId = new Map(itens.map((c) => [c.id, c]));
    const raiz = (c) => { let x = c, k = 0; while (x.respostaA && porId.has(x.respostaA) && k++ < 20) x = porId.get(x.respostaA); return x; };
    reacoes = await reacoesDosComentarios(visiveis.map((c) => c.id));
    const raizes = visiveis.filter((c) => raiz(c) === c);
    const respostasDe = new Map(raizes.map((r) => [r.id, visiveis.filter((c) => c !== r && raiz(c) === r)]));
    // Fixado: o escolhido pelo autor; sem escolha, o primeiro comentário. "" = o autor tirou o fixado.
    const primeiro = raizes.slice().sort((a, b) => ms(a.criadoEm) - ms(b.criadoEm))[0];
    const fixoId = post.comentarioFixo === "" ? null : (post.comentarioFixo && raizes.some((r) => r.id === post.comentarioFixo) ? post.comentarioFixo : primeiro?.id);
    const engaj = (c) => (reacoes.get(c.id)?.n || 0) + 2 * (respostasDe.get(c.id)?.length || 0);
    raizes.sort((a, b) => (b.id === fixoId) - (a.id === fixoId) || engaj(b) - engaj(a) || ms(b.criadoEm) - ms(a.criadoEm));
    lista.replaceChildren();
    raizes.forEach((r) => {
      const fixo = r.id === fixoId;
      const bloco = el("div", "fio-coment" + (fixo ? " fixado" : ""));
      bloco.appendChild(linhaComentario(r, null, { fixo, autoFixo: fixo && !post.comentarioFixo }));
      const respostas = respostasDe.get(r.id).sort((a, b) => ms(a.criadoEm) - ms(b.criadoEm));
      if (respostas.length) {
        const sub = el("div", "respostas");
        const mostrar = (todas) => {
          sub.replaceChildren();
          (todas ? respostas : respostas.slice(0, 2)).forEach((c) => sub.appendChild(linhaComentario(c, c.respostaA !== r.id ? porId.get(c.respostaA) : null)));
          if (!todas && respostas.length > 2) { const mais = el("button", "ver-respostas", `Ver mais ${respostas.length - 2} ${respostas.length - 2 === 1 ? "resposta" : "respostas"}`); mais.type = "button"; mais.addEventListener("click", () => mostrar(true)); sub.appendChild(mais); }
        };
        mostrar(false);
        bloco.appendChild(sub);
      }
      lista.appendChild(bloco);
    });
  };

  // A reação aparece na hora; se o servidor recusar, volta como estava.
  const reagindo = new Set();
  async function reagir(c, emoji, pintarReacao) {
    if (reagindo.has(c.id)) return;
    reagindo.add(c.id);
    const ref = fb.doc(fb.db, "curtidas_comentarios", `${c.id}_${eu.uid}`);
    const antes = reacoes.get(c.id)?.eu || null, nova = antes === emoji ? null : emoji;
    const por = (e) => {
      const r = reacoes.get(c.id) || { n: 0, eu: null, por: new Map(), quem: [] };
      if (r.eu) { r.por.set(r.eu, Math.max(0, (r.por.get(r.eu) || 1) - 1)); r.n = Math.max(0, r.n - 1); }
      if (e) { r.por.set(e, (r.por.get(e) || 0) + 1); r.n++; }
      r.eu = e;
      r.quem = (r.quem || []).filter((q) => q.uid !== eu.uid);
      if (e) r.quem.unshift({ uid: eu.uid, e, em: Date.now() });
      reacoes.set(c.id, r); pintarReacao();
    };
    try {
      if (nova && await precisaEmail()) return;
      por(nova);
      if (!nova) await fb.deleteDoc(ref);
      else if (antes) await comRitmoNovo(fb, eu.uid, "est", (l) => { l.set(ref, { reacao: nova }, { merge: true }); }, { existe: true });
      else await comRitmoNovo(fb, eu.uid, "est", (l) => { l.set(ref, { comentarioId: c.id, uid: eu.uid, reacao: nova, comentarioAutorId: c.autorId, criadoEm: fb.serverTimestamp() }); });
    } catch (e) { por(antes); toast("Não foi possível reagir: " + erroAmigavel(e)); }
    finally { reagindo.delete(c.id); }
  }

  // Quem reagiu: cada pessoa com o emoji que escolheu; filtro por emoji (Todas · ❤️ 3 · 😂 1 ...).
  async function quemReagiu(c) {
    const corpo = abrirLista("Reações");
    const r = reacoes.get(c.id) || { quem: [], por: new Map() };
    const chips = el("div", "est-chips");
    const box = el("div");
    corpo.append(chips, box);
    const perfisR = new Map(await Promise.all(r.quem.map(async (q) => [q.uid, await obterPerfil(q.uid).catch(() => ({}))])));
    let filtroE = "";
    const pintarLista = () => {
      chips.replaceChildren(...["", ...REACOES.filter((e) => r.por.get(e) > 0)].map((e) => {
        const b = el("button", null, e ? `${e} ${numero(r.por.get(e))}` : `Todas ${numero(r.quem.length)}`); b.type = "button";
        b.setAttribute("aria-pressed", String(filtroE === e));
        b.addEventListener("click", () => { filtroE = e; pintarLista(); });
        return b;
      }));
      const lista = r.quem.filter((q) => !filtroE || q.e === filtroE).filter((q) => !escondido(q.uid))
        .sort((a, b) => (b.uid === eu.uid) - (a.uid === eu.uid) || meusSeguindo.has(b.uid) - meusSeguindo.has(a.uid) || b.em - a.em);
      box.replaceChildren();
      if (!lista.length) { box.appendChild(el("div", "lista-vazia", "Ninguém reagiu ainda.")); return; }
      lista.forEach((q) => {
        const p = perfisR.get(q.uid) || {};
        const linha = linhaPessoa({ uid: q.uid, nome: q.uid === eu.uid ? "Você" : (p.nome || "Usuário"), foto: p.fotoPerfil, sub: p.nickname ? "@" + p.nickname : "", semSeguir: q.uid === eu.uid });
        const emo = el("span", "reagiu-emoji", q.e); linha.querySelector(".avatar")?.after(emo);
        box.appendChild(linha);
      });
    };
    pintarLista();
  }

  function seletorReacao(c, ancora, pintarReacao) {
    document.querySelector(".reacao-pop")?.remove();
    const pop = el("div", "reacao-pop"); pop.setAttribute("role", "menu");
    REACOES.forEach((e, k) => {
      const b = el("button", (reacoes.get(c.id)?.eu === e ? "eu" : ""), e); b.type = "button"; b.style.setProperty("--k", k);
      b.setAttribute("aria-label", "Reagir com " + e);
      b.addEventListener("click", (ev) => { ev.stopPropagation(); pop.remove(); reagir(c, e, pintarReacao); });
      pop.appendChild(b);
    });
    document.body.appendChild(pop);
    const r = ancora.getBoundingClientRect(), rp = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - rp.width - 8)) + "px";
    pop.style.top = Math.max(8, r.top - rp.height - 8) + "px";
    const fora = (ev) => { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener("pointerdown", fora, true); } };
    setTimeout(() => document.addEventListener("pointerdown", fora, true), 0);
  }

  function linhaComentario(c, paraQuem, { fixo = false, autoFixo = false } = {}) {
    const meu = c.autorId === eu.uid;
    const linha = el("div", "comentario" + (c.oculto ? " oculto" : ""));
    linha.dataset.id = c.id;
    const av = el("div", "avatar"); pintarAvatar(av, c.foto, c.nome);
    av.addEventListener("click", () => ganchos.abrirPerfil(c.autorId));
    const col = el("div", "col");
    const topo = el("div", "coment-topo");
    const nm = el("button", "coment-nome", nomeCurto(c.nome) || "Usuário"); nm.title = c.nome || ""; nm.type = "button"; nm.addEventListener("click", () => ganchos.abrirPerfil(c.autorId));
    topo.appendChild(nm);
    if (c.autorId === post.autorId) topo.appendChild(el("span", "selo-autor", "Autor"));
    if (paraQuem) topo.appendChild(el("span", "para", `↪ ${paraQuem.nome || "usuário"}`));
    topo.appendChild(el("span", "coment-quando", tempoRelativo(paraData(c.criadoEm)) + (c.editadoEm ? " · editado" : "")));
    if (c.oculto) topo.appendChild(el("span", "etiqueta", meu && !dono ? "Oculto pelo autor" : "Oculto"));
    obterPerfil(c.autorId).then((p) => { if ((p.desativadaAte?.toMillis?.() ?? 0) > Date.now()) { linha.remove(); return; } if (p.nome) { nm.textContent = nomeCurto(p.nome); nm.title = p.nome; } if (p.nome || p.fotoPerfil) pintarAvatar(av, p.fotoPerfil || c.foto, p.nome || c.nome); });
    const mais = el("button", "coment-mais"); mais.type = "button"; mais.setAttribute("aria-label", "Opções do comentário"); mais.appendChild(icone("pontos", "i xs"));
    const texto = comMencoes(el("p", "coment-texto"), c.texto);
    if (!c.texto) texto.hidden = true;
    const extra = conteudoComentario(c);
    const acoes = el("div", "coment-acoes");
    // Coração à direita (um toque), com o número embaixo (toque = quem reagiu); os outros emojis aparecem na linha de baixo.
    const lado = el("div", "coment-lado");
    const bReagir = el("button", "coment-reagir"); bReagir.type = "button";
    const resumo = el("button", "coment-reacoes"); resumo.type = "button"; resumo.setAttribute("aria-label", "Ver quem reagiu");
    const emos = el("button", "coment-emos"); emos.type = "button"; emos.setAttribute("aria-label", "Ver as reações");
    const pintarReacao = () => {
      const r = reacoes.get(c.id) || { n: 0, eu: null, por: new Map() };
      bReagir.replaceChildren(r.eu && r.eu !== "❤️" ? el("span", "emo", r.eu) : icone("coracao", "i"));
      bReagir.classList.toggle("ativo", r.eu === "❤️");
      bReagir.setAttribute("aria-pressed", String(!!r.eu));
      bReagir.setAttribute("aria-label", r.eu ? `Tirar a reação ${r.eu}` : "Curtir o comentário (segure para ver outras reações)");
      const top = [...r.por.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e]) => e);
      resumo.hidden = !r.n; resumo.textContent = numero(r.n);
      emos.hidden = !top.some((e) => e !== "❤️"); emos.replaceChildren(...top.map((e) => el("span", null, e)));
    };
    lado.append(bReagir, resumo);
    pintarReacao();
    // Toque: curtir (ou tirar a reação); segurar / clique direito: escolher o emoji.
    let segurar = null, abriu = false;
    bReagir.addEventListener("pointerdown", () => { abriu = false; segurar = setTimeout(() => { abriu = true; navigator.vibrate?.(12); seletorReacao(c, bReagir, pintarReacao); }, 420); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => bReagir.addEventListener(ev, () => clearTimeout(segurar)));
    bReagir.addEventListener("contextmenu", (e) => { e.preventDefault(); abriu = true; seletorReacao(c, bReagir, pintarReacao); });
    bReagir.addEventListener("click", () => { if (abriu) { abriu = false; return; } const r = reacoes.get(c.id); reagir(c, r?.eu || "❤️", pintarReacao); });
    resumo.addEventListener("click", () => quemReagiu(c));
    emos.addEventListener("click", () => quemReagiu(c));
    if (!form.hidden || dono) { const b = el("button", "coment-responder", "Responder"); b.type = "button"; b.addEventListener("click", () => { respondendo = c; respTx.textContent = `Respondendo a ${nm.textContent}`; resp.hidden = false; tx.placeholder = `Responder a ${nm.textContent}...`; tx.focus(); }); acoes.appendChild(b); }
    acoes.append(mais, emos);
    // Segurar o comentário abre as opções dele, como nos apps.
    let seg = null, segX = 0, segY = 0;
    const engolir = (x) => { x.stopPropagation(); x.preventDefault(); };
    linha.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || e.target.closest("button, a, textarea, input, .hf-audio, .coment-enq")) return;
      segX = e.clientX; segY = e.clientY; clearTimeout(seg);
      seg = setTimeout(() => { navigator.vibrate?.(12); linha.addEventListener("click", engolir, true); setTimeout(() => linha.removeEventListener("click", engolir, true), 900); menu(); }, 480);
    });
    linha.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - segX, e.clientY - segY) > 10) clearTimeout(seg); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => linha.addEventListener(ev, () => clearTimeout(seg)));
    // Menu ⋯: o que cada um pode fazer.
    const menu = () => abrirOpcoes("Comentário", [
      dono && !c.respostaA && { rotulo: fixo ? "Tirar do topo" : "Fixar no topo", icone: "tacha", fn: async () => {
        const novo = fixo ? "" : c.id;
        try { await fb.updateDoc(fb.doc(fb.db, "diario", post.id), { comentarioFixo: novo }); post.comentarioFixo = novo; toast(novo ? "Comentário fixado no topo" : "Comentário tirado do topo"); pintar(); }
        catch (e) { toast(e?.code === "permission-denied" ? "Fixar começa a funcionar quando as regras novas forem publicadas." : "Não foi possível: " + erroAmigavel(e)); }
      } },
      meu && !c.oculto && { rotulo: "Editar", icone: "lapis", fn: () => editar() },
      dono && !meu && { rotulo: c.oculto ? "Mostrar comentário" : "Ocultar comentário", sub: c.oculto ? "" : "Só você e quem escreveu continuam vendo", icone: c.oculto ? "olho" : "restringir", fn: async () => {
        try { if (c.oculto) await mostrarComentario(c); else await ocultarComentario(c.id); toast(c.oculto ? "Comentário visível" : "Comentário oculto"); pintar(); }
        catch (e) { toast("Não foi possível alterar: " + erroAmigavel(e)); }
      } },
      !meu && { rotulo: "Denunciar", sub: "Ofensa, golpe, spam...", icone: "alerta", perigo: true, fn: () => abrirDenunciaComentario(c) },
      (meu || dono) && { rotulo: "Apagar comentário", icone: "lixo", perigo: true, fn: async () => {
        if (!await confirmarHF({ titulo: "Apagar este comentário?", texto: "Ele some para todo mundo. Não dá para desfazer.", ok: "Apagar", icone: "lixo" })) return;
        try {
          if (c._guardado) { const b = fb.writeBatch(fb.db); b.delete(fb.doc(fb.db, "comentarios", c.id)); b.delete(fb.doc(fb.db, "comentarios_ocultos", c.id)); await b.commit(); }
          else await fb.deleteDoc(fb.doc(fb.db, "comentarios", c.id));
          toast("Comentário apagado"); pintar();
        } catch (e) { toast("Não foi possível apagar: " + erroAmigavel(e)); }
      } }
    ]);
    mais.addEventListener("click", menu);
    function editar() {
      const ed = el("textarea", "editar"); ed.maxLength = 500; ed.value = c.texto;
      const ok = el("button", "btn pri mini", "Salvar"); ok.type = "button";
      const no = el("button", "btn sec mini", "Cancelar"); no.type = "button";
      const ae = el("div", "acoes-editar"); ae.append(ok, no);
      texto.replaceWith(ed); acoes.hidden = true; col.appendChild(ae);
      ed.focus();
      no.addEventListener("click", () => { ed.replaceWith(texto); ae.remove(); acoes.hidden = false; });
      ok.addEventListener("click", async () => {
        const novo = ed.value.trim();
        if (!novo && !c.midia && !c.enquete) { ed.focus(); return; }
        if (ehTrava(novo)) { toast(AVISO_TRAVA); return; }
        ok.disabled = true;
        try { await fb.updateDoc(fb.doc(fb.db, "comentarios", c.id), { texto: novo, editadoEm: fb.serverTimestamp() }); toast("Comentário editado"); pintar(); }
        catch (e) { toast("Não foi possível salvar: " + erroAmigavel(e)); ok.disabled = false; }
      });
    }
    if (fixo) { const f = el("div", "coment-fixo"); f.append(icone("tacha", "i xs"), document.createTextNode(autoFixo ? "Primeiro comentário" : `Fixado por ${dono ? "você" : "o autor"}`)); col.appendChild(f); }
    col.append(topo, texto);
    if (extra) col.appendChild(extra);
    col.appendChild(acoes);
    linha.append(av, col, lado);
    return linha;
  }
  // Foto, áudio, figurinha ou enquete do comentário.
  function conteudoComentario(c) {
    const m = c.midia;
    if (m?.url && midiaSegura(m.url, m.tipo === "audio" ? "audio" : "imagem")) {
      if (m.tipo === "audio") { const w = el("div", "coment-audio"); w.appendChild(criarPlayerAudio({ chave: "c_" + c.id, fonte: m.url, duracao: m.dur || 0 })); return w; }
      const im = el("img", m.tipo === "figurinha" ? "coment-fig" : "coment-foto"); im.src = m.url; im.alt = m.tipo === "figurinha" ? "Figurinha" : "Foto do comentário"; im.loading = "lazy";
      if (m.tipo === "imagem") im.addEventListener("click", () => abrirVisorFotos([m.url], 0, carrosselFotos));
      return im;
    }
    if (c.enquete?.pergunta && Array.isArray(c.enquete.opcoes)) return enqueteComentario(c);
    return null;
  }
  function enqueteComentario(c) {
    const e = c.enquete;
    const w = el("div", "coment-enq");
    const cab = el("div", "ce-cab"); cab.append(icone("enquete", "i xs"), el("span", null, "Enquete do autor"));
    const ops = el("div", "ce-ops");
    const rod = el("small", "ce-rod", "Carregando...");
    w.append(cab, el("strong", "ce-perg", e.pergunta), ops, rod);
    let contas = e.opcoes.map(() => 0), meu = null;
    const pintar = () => {
      const total = contas.reduce((a, b) => a + b, 0), mostrar = meu !== null || c.autorId === eu.uid;
      const maior = Math.max(...contas);
      ops.replaceChildren(...e.opcoes.map((o, i) => {
        const b = el("button", "ce-op" + (meu === i ? " minha" : "") + (mostrar && total && contas[i] === maior ? " lider" : "")); b.type = "button";
        const pct = total ? Math.round((contas[i] / total) * 100) : 0;
        const barra = el("i", "ce-barra"); barra.style.width = mostrar ? pct + "%" : "0%";
        b.append(barra, el("span", "ce-txt", o));
        if (mostrar) b.appendChild(el("span", "ce-pct", pct + "%"));
        if (meu !== null) b.setAttribute("aria-disabled", "true");
        b.addEventListener("click", () => votar(i));
        return b;
      }));
      rod.textContent = `${numero(total)} ${total === 1 ? "voto" : "votos"}` + (meu !== null ? " · você votou" : c.autorId === eu.uid ? " · você vê os votos chegando" : " · toque para votar");
    };
    async function votar(i) {
      if (meu !== null) return;
      if (await precisaEmail()) return;
      meu = i; contas[i]++; pintar();
      try { await fb.setDoc(fb.doc(fb.db, "comentario_votos", `${c.id}_${eu.uid}`), { comentarioId: c.id, uid: eu.uid, opcao: i, autorId: c.autorId, srv: true, criadoEm: fb.serverTimestamp() }); }
      catch (err) { meu = null; contas[i]--; pintar(); toast(err?.code === "permission-denied" ? "Não foi possível votar nesta enquete." : "Não foi possível votar: " + erroAmigavel(err)); }
    }
    // Quem votou em quê só a própria pessoa e o autor leem; os números vêm de comentario_contas (o servidor soma).
    Promise.all([
      fb.getDoc(fb.doc(fb.db, "comentario_votos", `${c.id}_${eu.uid}`)).catch(() => null),
      fb.getDoc(fb.doc(fb.db, "comentario_contas", c.id)).catch(() => null),
    ]).then(([v, k]) => {
      const n = k?.exists() ? k.data() : {};
      contas = e.opcoes.map((_, j) => Math.max(0, Number(n["n" + j]) || 0));
      const op = v?.exists() ? v.data().opcao : null;
      if (Number.isInteger(op) && op < contas.length) {
        meu = op;
        // Voto acabou de entrar e o servidor ainda não somou: conta o seu.
        if (!contas[op]) contas[op] = 1;
      }
      pintar();
    }).catch(() => pintar());
    pintar(); rod.textContent = "Carregando...";
    return w;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const texto = tx.value.trim();
    if (!texto && !anexo) return;
    if (ehTrava(texto)) { toast(AVISO_TRAVA); return; }
    if (await precisaEmail()) return;
    env.disabled = true;
    try {
      // A foto mostrada vem do perfil; aqui só um link curto (nunca a imagem inteira).
      const { nome, foto } = await autorAgora();
      const doc = { postId: post.id, postAutorId: post.autorId, autorId: eu.uid, nome, foto, texto: texto.slice(0, 500), criadoEm: fb.serverTimestamp() };
      if (respondendo) { doc.respostaA = respondendo.id; doc.respostaAutorId = respondendo.autorId; }
      if (anexo?.midia) doc.midia = { ...anexo.midia };
      if (anexo?.enquete) doc.enquete = { ...anexo.enquete };
      try { await gravarNaRede(() => comRitmo(fb, eu.uid, "com", (lote) => lote.set(fb.doc(fb.collection(fb.db, "comentarios")), doc)), toast); }
      catch (e1) {
        if (e1?.code === "permission-denied" && anexo) { toast(anexo.enquete ? "Enquete no comentário começa a funcionar quando as regras novas forem publicadas." : "Foto, áudio e figurinha nos comentários começam a funcionar quando as regras novas forem publicadas."); return; }
        throw e1;
      }
      registrarGosto(post, PESO.comentar, eu.uid);
      tx.value = ""; anexo = null; pintarAnexo(); ajustar();
      cancelarResposta();
      await pintar();
    } catch (err) { toast(err?.code === "permission-denied" ? "Você não pode comentar nesta publicação." : "Não foi possível comentar: " + erroAmigavel(err)); }
    finally { env.disabled = !tx.value.trim() && !anexo; }
  });
  // A publicação pode ter vindo da cópia do aparelho: lê de novo as escolhas do autor (quem comenta, fixado).
  fb.getDoc(fb.doc(fb.db, "diario", post.id)).then((d) => {
    if (d.exists()) { const x = d.data(); post.quemComenta = x.quemComenta; post.comentarioFixo = x.comentarioFixo; post.comentariosOcultos = x.comentariosOcultos; }
  }).catch(() => {}).then(() => pintarConfig()).then(pintar);
  return { recarregar: pintar, focar: () => { if (!form.hidden) tx.focus(); } };
}
export function abrirComentarios(post, { aoMudar } = {}) {
  const f = criarFolha("folhaComentarios", { titulo: "Comentários", corpoClasse: "folha-corpo pad" });
  const corpo = $("c_folhaComentarios");
  corpo.replaceChildren();
  const area = el("div"); f._post = post;
  corpo.append(area);
  // O número vai no título; o teclado só abre quando a pessoa toca no campo.
  const tit = f.querySelector("h2"), n0 = el("small", "coment-total"); tit?.querySelector(".coment-total")?.remove(); tit?.append(n0);
  montarComentarios(area, post, { aoMudar: (n) => { n0.textContent = n ? numero(n) : ""; aoMudar?.(n); } });
  abrirFolha("folhaComentarios");
  return f;
}

export const linkPublicacao = (post) => `${location.origin}${location.pathname.replace(/[^/]*$/, "")}feed.html?post=${encodeURIComponent(post.id)}`;
// Compartilhar: no seu flash (como no Instagram), pelo Mensagens ou o link (outros apps).
export async function compartilharPublicacao(post) {
  abrirOpcoes("Compartilhar", [
    post.mediaTipo !== "video" && { rotulo: "Adicionar ao seu flash", icone: "raio", fn: () => { registrarGosto(post, PESO.compartilhar, eu.uid); import("./stories.js?v=262").then((m) => m.compartilharNoFlash(post)); } },
    { rotulo: "Enviar pelo Mensagens", icone: "enviar", fn: () => enviarParaAmigos(post) },
    { rotulo: "Compartilhar link", icone: "compartilhar", fn: () => compartilharLink(post) }
  ]);
}
async function compartilharLink(post) {
  const url = linkPublicacao(post);
  registrarGosto(post, PESO.compartilhar, eu.uid);
  try {
    if (navigator.share) { await navigator.share({ title: `Publicação de ${post.nome || "Help Floripa"}`, text: String(post.texto || "").slice(0, 120), url }); return; }
    await navigator.clipboard.writeText(url);
    toast("Link da publicação copiado");
  } catch (e) { if (e?.name !== "AbortError") toast("Não foi possível compartilhar."); }
}
// Enviar a publicação para alguém pelo Mensagens (vai como cartão; tocar abre a publicação).
export async function enviarParaAmigos(post) {
  const corpo = abrirLista("Enviar para");
  const busca = el("input", "busca-enviar"); busca.type = "search"; busca.placeholder = "Buscar pessoas"; busca.setAttribute("aria-label", "Buscar pessoas");
  const box = el("div");
  corpo.append(busca, box);
  box.appendChild(el("div", "lista-vazia", "Carregando..."));
  // Primeiro com quem você conversou por último, depois quem você segue.
  const conv = await fb.getDocs(fb.query(fb.collection(fb.db, "conversas"), fb.where("participantes", "array-contains", eu.uid), fb.limit(40))).catch(() => ({ docs: [] }));
  const recentes = conv.docs.map((d) => d.data()).sort((a, b) => ms(b.atualizadoEm) - ms(a.atualizadoEm)).map((c) => (c.participantes || []).find((u) => u !== eu.uid)).filter(Boolean);
  const uids = [...new Set([...recentes, ...meusSeguindo])].filter((u) => u && !escondido(u)).slice(0, 80);
  await docsPorIds(fb, "perfis_publicos", uids.filter((u) => !perfis.has(u)), 30 * 60000).then((m) => m.forEach((p, u) => { if (p && !perfis.has(u)) perfis.set(u, Promise.resolve(p)); })).catch(() => {});
  const pessoas = await Promise.all(uids.map(async (u) => ({ uid: u, ...(await obterPerfil(u).catch(() => ({}))) })));
  const pintarLista = () => {
    const t = busca.value.trim().toLowerCase();
    box.replaceChildren();
    const l = pessoas.filter((p) => !t || String(p.nome || "").toLowerCase().includes(t) || String(p.nickname || "").toLowerCase().includes(t));
    if (!l.length) { box.appendChild(el("div", "lista-vazia", t ? "Ninguém encontrado." : "Siga pessoas ou converse com alguém para enviar.")); return; }
    l.forEach((p) => box.appendChild(linhaPessoa({ uid: p.uid, nome: p.nome, foto: p.fotoPerfil, sub: p.nickname ? "@" + p.nickname : "", semSeguir: true,
      acoes: [{ rotulo: "Enviar", classe: "pri", fn: async (b) => { if (b.dataset.enviado) return; await mandarPublicacao(post, p.uid); b.dataset.enviado = "1"; b.textContent = "Enviado ✓"; b.classList.replace("pri", "sec"); } }],
      aoClicar: () => {} })));
  };
  busca.addEventListener("input", pintarLista);
  pintarLista();
}
// Cartão da resposta da caixa de perguntas (vai no Mensagens): alvo = "f_ID" (flash) ou "d_ID" (publicação).
export function cartaoRespostaCaixa(caixa, r, alvo) {
  const [itemTipo, itemId] = [String(alvo || "").slice(0, 1), String(alvo || "").slice(2)];
  return { tipo: "caixa", pergunta: String(caixa?.pergunta || "").slice(0, 120), resposta: String(r?.texto || "").slice(0, 300),
    ...(CORES_FIG.some(([k]) => k === caixa?.cor) ? { cor: caixa.cor } : {}),
    ...(/^[fd]$/.test(itemTipo) && /^[A-Za-z0-9]{1,64}$/.test(itemId) ? { itemTipo, itemId } : {}), autorId: eu.uid };
}
// Responder no chat: abre a conversa com a pessoa (na gaveta do Mensagens, por cima da página: fechar volta para onde
// estava, inclusive o flash) com o cartão pronto para ir junto; a pessoa escreve e envia lá.
export async function responderNoChat(uid, cartao) {
  if (!uid || uid === eu.uid) return;
  if (await precisaEmail()) return;
  const id = idConversa(eu.uid, uid);
  try { await garantirConversa(fb, eu.uid, uid, { soAbrir: true }); }
  catch (e) { toast(e?.code === "conversa-fechada" ? e.message : "Não foi possível abrir a conversa: " + erroAmigavel(e)); return; }
  try { sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId: id, cartao })); } catch {}
  // Abre a página de Mensagens de vez (antes abria a gaveta por cima). As janelas abertas por cima (ex.: Atividade do
  // flash) fecham antes, esperando o passo delas sair do histórico; o flash fica aberto e o "voltar" traz ele de novo.
  irParaPagina(`mensagens.html?conversa=${encodeURIComponent(id)}&volta=1`);
}
export function irParaPagina(url) {
  const abertas = pilha.slice();
  const antes = history.state?.hfCamadas || 0;
  abertas.forEach((f) => fecharFolha(f));
  const ir = () => irPagina(url);
  if (!abertas.length || antes <= 1) { ir(); return; }
  let feito = false;
  const seguir = () => { if (feito) return; feito = true; removeEventListener("popstate", seguir); setTimeout(ir, 0); };
  addEventListener("popstate", seguir); setTimeout(seguir, 500);
}
// Manda uma mensagem na conversa com a pessoa (cria a conversa se ainda não existe), como o Mensagens faz.
export async function mandarMensagem(uid, msg, resumo, { servico = null, contexto = null } = {}) {
  if (await precisaEmail()) throw new Error("e-mail");
  // Nova conversa vira solicitação quando a pessoa escolheu assim (conversa-acesso.js); "só quem eu sigo" recusa.
  // contexto {tipo, titulo}: conversa com um negócio (vale a escolha "mensagens dos negócios" de quem recebe).
  const { id, ref, dados: dc } = await garantirConversa(fb, eu.uid, uid, { servico, contexto });
  // Responder a uma solicitação que você recebeu = aceitar (as regras só deixam escrever depois de aceitar).
  if (aceitaAoEscrever(dc, eu.uid)) await decidirSolicitacao(fb, eu.uid, id, true).catch(() => {});
  await comRitmo(fb, eu.uid, "msg", (lote) => {
    lote.set(fb.doc(fb.collection(fb.db, "conversas", id, "mensagens")), { remetenteId: eu.uid, texto: "", ...msg, criadoEm: fb.serverTimestamp() });
    // Resumo da conversa, no mesmo envio da mensagem (as regras conferem que os dois vão juntos).
    // vistoEm: quem envia já "leu" até aqui (senão a próxima resposta contaria as suas mensagens como não lidas).
    lote.set(ref, { ultimaMensagem: String(resumo || msg.texto || "").slice(0, 120), ultimaMensagemRemetenteId: eu.uid, atualizadoEm: fb.serverTimestamp(), vistoEm: { [eu.uid]: fb.serverTimestamp() }, falaram: { [eu.uid]: true }, ...(contexto ? { contexto } : {}) }, { merge: true });
  });
}
async function mandarPublicacao(post, uid) {
  try {
    const foto = fotosDoPost(post)[0] || "";
    const cartao = { tipo: "publicacao", titulo: String(post.texto || `Publicação de ${post.nome || "alguém"}`).slice(0, 120), sub: post.nome ? `Publicação de ${String(post.nome).slice(0, 60)}` : "", link: `feed.html?post=${post.id}`, ...(foto.startsWith("https://") ? { foto } : {}) };
    await mandarMensagem(uid, { tipoArquivo: "cartao", cartao }, "Publicação");
    registrarGosto(post, PESO.enviar, eu.uid);
    toast("Publicação enviada");
  } catch (e) { if (e?.message !== "e-mail") toast("Não foi possível enviar: " + erroAmigavel(e)); throw e; }
}

// =====================================================
// Nova publicação
// =====================================================
let pubMidia = null;
// Tudo vai para o Diário (foto, vídeo, texto, enquete ou caixa de perguntas). Vídeo só com o Storage ligado.
function pintarDestino() {
  if (!$("pubVideo")) return;
  pintarTipo();
  if (!pubAgenda) $("pubEnviar").textContent = "Publicar";
}
export function abrirCompositor({ aoPublicar, inicio = "", texto = "", local = null } = {}) {
  if (!$("folhaPublicar")) {
    const f = criarFolha("folhaPublicar", { titulo: "Nova publicação", corpoClasse: "folha-corpo pad", rodape: true });
    $("c_folhaPublicar").innerHTML = `
      <div class="pub-autor"><div class="avatar" id="pubAvatar"></div><div class="pub-quem"><strong id="pubNome"></strong><div class="pub-quem-linha"><span class="pub-publico" id="pubPublicoBtn" role="status" aria-live="polite"><svg class="i"><use href="#i-alvo"/></svg><span id="pubPublicoTxt">Público: Todos</span></span></div></div></div>
      <div class="pub-tipos" id="pubTipos" role="tablist" aria-label="Tipo de publicação">
        <button type="button" class="pub-tipo" id="pubTipoTexto" data-tipo="texto" role="tab"><svg class="i"><use href="#i-registros"/></svg><span>Texto</span></button>
        <button type="button" class="pub-tipo" id="pubTipoFoto" data-tipo="foto" role="tab"><svg class="i"><use href="#i-imagem"/></svg><span>Foto</span></button>
        <button type="button" class="pub-tipo" id="pubTipoVideo" data-tipo="video" role="tab"><svg class="i"><use href="#i-reels"/></svg><span>Vídeo</span></button>
        <button type="button" class="pub-tipo" id="pubEnqueteBtn" data-tipo="enquete" role="tab"><svg class="i"><use href="#i-enquete"/></svg><span>Enquete</span></button>
        <button type="button" class="pub-tipo" id="pubCaixaBtn" data-tipo="caixa" role="tab"><svg class="i"><use href="#i-caixa"/></svg><span>Perguntas</span></button>
      </div>
      <p class="pub-tipo-dica" id="pubTipoDica" hidden></p>
      <div class="pub-recuperado" id="pubRecuperado" hidden></div>
      <label class="pub-titulo-campo"><input type="text" id="pubTitulo" maxlength="90" placeholder="Título (opcional)" aria-label="Título da publicação" autocomplete="off" enterkeyhint="next" /><span class="cont" id="pubTituloCont">0/90</span></label>
      <div class="pub-campo">
        <textarea class="pub-texto" id="pubTexto" maxlength="1000" placeholder="No que você está pensando? Escreva, adicione uma foto ou faça uma enquete..." aria-label="Texto da publicação"></textarea>
        <span class="cont" id="pubCont">0/1000</span>
      </div>
      <div class="pub-txt-barra">
        <button type="button" class="pub-fmt" id="pubFormatar" title="Corrige acentos, abreviações, erros comuns, concordância e pontuação e leva as #hashtags para o fim"><svg class="i"><use href="#i-varinha"/></svg><span>Corrigir e formatar</span></button>
        <button type="button" class="pub-fmt desfazer" id="pubDesfazerFmt" hidden><svg class="i"><use href="#i-desfazer"/></svg><span>Desfazer</span></button>
        <span class="pub-tags-prev" id="pubTagsPrev" hidden></span>
      </div>
      <div class="pub-previa" id="pubPrevia" hidden></div>
      <div class="pub-extras" id="pubMarcados" hidden></div>
      <div class="pub-extras" id="pubAgenda" hidden></div>
      <div class="pub-extras" id="pubLocalBox" hidden></div>
      <div class="pub-enquete" id="pubEnquete" hidden></div>
      <div class="pub-enquete pub-caixa" id="pubCaixa" hidden></div>
      <section class="pub-modelos" id="pubModelosBox" hidden>
        <div class="pub-modelos-topo"><span class="pub-add-tit">Modelo</span><button type="button" class="pub-ver-previa" id="pubVerPrevia"><svg class="i"><use href="#i-olho"/></svg>Ver como vai ficar</button></div>
        <div class="pub-modelos-lista" id="pubModelos" role="radiogroup" aria-label="Modelo da publicação"></div>
      </section>
      <div class="pub-add">
        <span class="pub-add-tit">Adicionar à publicação</span>
        <div class="pub-ferr-grade">
          <button type="button" class="pub-ferr" id="pubFoto" aria-label="Adicionar foto" title="Foto"><span class="ic"><svg class="i"><use href="#i-imagem"/></svg></span><span>Foto</span></button>
          <button type="button" class="pub-ferr" id="pubVideo" aria-label="Adicionar vídeo (até 5 min)" title="Vídeo (até 5 min)"><span class="ic"><svg class="i"><use href="#i-video"/></svg></span><span>Vídeo</span></button>
          <button type="button" class="pub-ferr" id="pubMarcar" aria-label="Marcar pessoas" title="Marcar pessoas"><span class="ic"><svg class="i"><use href="#i-pessoa-mais"/></svg></span><span>Marcar</span></button>
          <button type="button" class="pub-ferr" id="pubHashtag" aria-label="Adicionar hashtag" title="Hashtag"><span class="ic"><svg class="i"><use href="#i-hashtag"/></svg></span><span>Hashtag</span></button>
          <button type="button" class="pub-ferr" id="pubLocal" aria-label="Adicionar local" title="Adicionar local"><span class="ic"><svg class="i"><use href="#i-local"/></svg></span><span>Local</span></button>
          <button type="button" class="pub-ferr" id="pubAgendar" aria-label="Agendar publicação" title="Agendar"><span class="ic"><svg class="i"><use href="#i-relogio"/></svg></span><span>Agendar</span></button>
          <button type="button" class="pub-ferr" id="pubPublicoFerr" aria-label="Público da publicação" title="Público"><span class="ic"><svg class="i"><use href="#i-alvo"/></svg></span><span>Público</span></button>
          <button type="button" class="pub-ferr" id="pubAjustes" aria-label="Configurações da publicação" title="Configurações"><span class="ic"><svg class="i"><use href="#i-config"/></svg></span><span>Ajustes</span></button>
          <button type="button" class="pub-ferr" id="pubRascunhos" aria-label="Rascunhos" title="Rascunhos"><span class="ic"><svg class="i"><use href="#i-rascunho"/></svg></span><span>Rascunhos</span></button>
        </div>
      </div>
      <input type="file" id="pubArquivoFoto" accept="image/*" multiple hidden />
      <input type="file" id="pubArquivoVideo" accept="video/*" hidden />`;
    $("r_folhaPublicar").innerHTML = `
      <button type="button" class="btn sec" id="pubSalvarRascunho">Salvar rascunho</button>
      <button type="button" class="btn pri" id="pubEnviar">Publicar</button>`;
    ligarCompositor();
    f.addEventListener("fechada", () => { if (!$("pubEnviar").disabled) limparPublicacao(); });
    // Fechar com algo escrito pergunta antes (salvar rascunho, descartar ou continuar).
    f.antesDeFechar = perguntarSaida;
  }
  pintarAvatar($("pubAvatar"), dados.fotoPerfil, dados.nome);
  $("pubNome").textContent = dados.nome || "Você";
  $("folhaPublicar").aoPublicar = aoPublicar;
  pintarExtras();
  abrirFolha("folhaPublicar");
  recuperarAutomatico();
  // Atalhos do campo de publicar: já abre com a foto, o vídeo, a enquete ou a caixa de perguntas.
  if (["foto", "video", "enquete", "caixa"].includes(inicio)) mudarTipo(inicio);
  else if (inicio === "local" && !pubLocal) $("pubLocal").click();
  // Vindo da página de uma #hashtag ou de um lugar (Explorar): já começa com a hashtag no texto / o lugar marcado.
  if (texto && !$("pubTexto").value.trim()) { $("pubTexto").value = texto; $("pubTexto").dispatchEvent(new Event("input")); }
  if (local && Number.isFinite(Number(local.lat)) && !pubLocal) { pubLocal = { nome: String(local.nome || "").slice(0, 80), lat: Number(local.lat), lng: Number(local.lng) }; pintarExtras(); }
}
// "Compartilhar" de outro app (app do Android, recebido.js): o formulário abre com as fotos, o vídeo ou o texto que vieram.
export async function abrirCompositorCom({ texto = "", arquivos = [] }, { aoPublicar } = {}) {
  abrirCompositor({ aoPublicar });
  await fotosVindo;
  if (temConteudo()) {
    // Havia uma publicação não terminada: nada dela se perde nem se mistura sem a pessoa decidir.
    const some = !!(pubEnquete || pubCaixa); // enquete e perguntas não cabem num rascunho
    const nova = await confirmarHF({ titulo: "Você tem uma publicação não terminada",
      texto: some ? "Para começar com o que você escolheu, ela será descartada (enquetes e perguntas não ficam em Rascunhos)." : "Ela vai para os Rascunhos e uma nova começa com o que você escolheu.",
      ok: some ? "Descartar e começar a nova" : "Começar a nova", cancelar: "Continuar a anterior", icone: "info", cor: "normal" });
    if (!nova) { toast("O que você escolheu ficou de fora. Para usar, escolha de novo."); return; }
    if (!some && !(await salvarRascunho())) return;
    limparPublicacao();
  }
  const fotos = arquivos.filter((a) => !ehVideoArq(a)), video = fotos.length ? null : arquivos[0];
  if (video && !storageFns) await noMaximo(ligarStorage(), 8000);
  if (video && !storageFns) { toast("O envio de vídeos não respondeu agora. Confira a internet e tente de novo."); return; }
  mudarTipo(video ? "video" : fotos.length ? "foto" : "texto", { abrir: false });
  const max = limiteTexto(), t = String(texto || "").trim();
  if (t) {
    $("pubTexto").value = t.slice(0, max); $("pubTexto").dispatchEvent(new Event("input"));
    if (t.length > max) toast(`O texto tem ${t.length} letras: entraram as primeiras ${max}.`);
  }
  const sobra = arquivos.length - (fotos.length || (video ? 1 : 0));
  if (sobra) toast(video ? "Um vídeo por publicação: entrou o primeiro." : "Fotos e vídeo não vão juntos no Diário: entraram as fotos.");
  if (!arquivos.length) return;
  const campo = $(video ? "pubArquivoVideo" : "pubArquivoFoto"), dt = new DataTransfer();
  (video ? [video] : fotos).forEach((a) => dt.items.add(a));
  campo.files = dt.files; campo.dispatchEvent(new Event("change"));
}
// @usuário vira link para o perfil (o @ é procurado em nicknames/ ao clicar).
// #hashtag: minúsculas, letras/números/_, até 30 (as mesmas das regras). Guardadas sem o # em diario.tags.
export function tagsDoTexto(texto) {
  return [...new Set(hashtagsDe(texto).map((t) => t.toLowerCase()))].slice(0, MAX_TAGS);
}
// Pode marcar/mencionar a pessoa? Configurações → "Quem pode me marcar" (pref_publicas/{uid}.permiteMarcar:
// todos, seguindo = só quem ela segue, ninguem). Sem a preferência (ou sem as regras novas), pode.
export async function podeMarcar(uid) {
  if (!uid || uid === eu?.uid) return true;
  try {
    const p = await fb.getDoc(fb.doc(fb.db, "pref_publicas", uid));
    const v = p.exists() ? p.data().permiteMarcar : "todos";
    if (v === "ninguem") return false;
    if (v === "seguindo") return (await fb.getDoc(fb.doc(fb.db, "relacoes", `${uid}_${eu.uid}`))).exists();
    return true;
  } catch { return true; }
}
// Publicação apagada: os SEUS flashes que compartilhavam ela saem junto (os de outras pessoas o visor pula,
// porque a publicação não existe mais). Duas igualdades: não precisa de índice composto.
export async function apagarFlashesDaPublicacao(postId) {
  try {
    const x = await fb.getDocs(fb.query(fb.collection(fb.db, "stories"), fb.where("autorId", "==", eu.uid), fb.where("postDe.postId", "==", postId), fb.limit(50)));
    await Promise.all(x.docs.map((d) => { fb.deleteDoc(fb.doc(fb.db, "stories_restritos", d.id)).catch(() => {}); return fb.deleteDoc(d.ref).catch(() => {}); }));
    return x.size;
  } catch { return 0; }
}
// @usuário do texto -> uid (nicknames/{nick}); no máximo 10. Quem não aceita ser marcado por você fica de fora.
export async function uidsMencionados(texto) {
  const nicks = [...new Set([...String(texto || "").matchAll(/(^|[^\w@#])@([a-z0-9._]{3,20})/gi)].map((m) => m[2].toLowerCase().replace(/\.+$/, "")))].slice(0, 10);
  const r = await Promise.all(nicks.map((n) => fb.getDoc(fb.doc(fb.db, "nicknames", n)).then((s) => (s.exists() ? s.data().uid : null)).catch(() => null)));
  const uids = r.filter((u) => typeof u === "string" && /^[A-Za-z0-9]{1,64}$/.test(u));
  const ok = await Promise.all(uids.map(podeMarcar));
  return uids.filter((_, i) => ok[i]);
}
export function comMencoes(alvo, texto, abrirPerfil = null) {
  alvo.replaceChildren();
  const re = /(^|[^\w@#])(?:@([a-z0-9._]{3,20})|#([\p{L}\p{N}_]{1,30}))/giu;
  let ultimo = 0, m;
  const t = String(limparTexto(texto) || ""); // anti-trava: texto que chega sempre limpo
  while ((m = re.exec(t))) {
    const ini = m.index + m[1].length;
    if (ini > ultimo) alvo.appendChild(document.createTextNode(t.slice(ultimo, ini)));
    if (m[3]) {
      const tag = m[3].toLowerCase();
      const a = document.createElement("a");
      a.href = `feed.html?tag=${encodeURIComponent(tag)}`; a.className = "hashtag"; a.textContent = "#" + m[3];
      a.addEventListener("click", (e) => e.stopPropagation());
      alvo.appendChild(a);
      ultimo = ini + 1 + m[3].length;
      continue;
    }
    const nick = m[2].toLowerCase().replace(/\.+$/, "");
    const a = document.createElement("a");
    a.href = "#"; a.className = "mencao"; a.textContent = "@" + nick;
    a.addEventListener("click", async (e) => {
      e.preventDefault(); e.stopPropagation();
      try { const s = await fb.getDoc(fb.doc(fb.db, "nicknames", nick)); if (s.exists()) (abrirPerfil || ganchos.abrirPerfil)(s.data().uid); else toast(`@${nick} não existe.`); }
      catch { toast("Não foi possível abrir o perfil."); }
    });
    alvo.appendChild(a);
    ultimo = ini + 1 + nick.length;
  }
  if (ultimo < t.length) alvo.appendChild(document.createTextNode(t.slice(ultimo)));
  return alvo;
}

// Denunciar um comentário (denuncias.js, carregado só quando precisa).
async function abrirDenunciaComentario(c) {
  const { abrirDenuncia } = await import("./denuncias.js?v=35");
  const p = await obterPerfil(c.autorId);
  abrirDenuncia({ fb, eu, tipo: "comentario", alvoId: c.autorId, itemId: c.id, trecho: c.texto || "", nomeAlvo: p.nome || c.nome || "",
    aoBloquear: () => bloquear(c.autorId, p.nome || c.nome) });
}

// Editar o texto de uma publicação própria (as regras marcam editadoEm).
export function editarPublicacao(post, aoSalvar) {
  const f = criarFolha("folhaEditarPost", { titulo: "Editar publicação", corpoClasse: "folha-corpo pad", rodape: true });
  if (!$("edPostTexto")) {
    $("c_folhaEditarPost").innerHTML = `<label class="pub-titulo-campo"><input type="text" id="edPostTitulo" maxlength="90" placeholder="Título (opcional)" aria-label="Título da publicação" autocomplete="off" /><span class="cont" id="edPostTitCont">0/90</span></label><textarea class="pub-texto" id="edPostTexto" maxlength="1000" aria-label="Texto da publicação"></textarea><div class="pub-txt-barra"><button type="button" class="pub-fmt" id="edPostFormatar"><svg class="i"><use href="#i-varinha"/></svg><span>Corrigir e formatar</span></button><span class="cont" id="edPostCont">0/1000</span></div>`;
    $("edPostTitulo").addEventListener("input", () => { $("edPostTitCont").textContent = `${$("edPostTitulo").value.length}/90`; });
    $("edPostFormatar").addEventListener("click", async () => { const t = $("edPostTexto"); if (!t.value.trim()) return; const { revisarTexto } = await import("./corretor-tela.js?v=15"); const n = await revisarTexto(t.value, { modo: "pub", titulo: "Corrigir e formatar", depois: (x) => formatarTexto(x).slice(0, t.maxLength) }); if (n === null) return; if (n === t.value) { toast("O texto já está certinho."); return; } t.value = n; t.dispatchEvent(new Event("input")); toast("Texto corrigido."); });
    $("r_folhaEditarPost").innerHTML = `<button type="button" class="btn sec" data-fechar>Cancelar</button><button type="button" class="btn pri" id="edPostSalvar">Salvar</button>`;
    $("edPostTexto").addEventListener("input", () => { $("edPostCont").textContent = `${$("edPostTexto").value.length}/1000`; });
  }
  $("edPostTexto").value = post.texto || "";
  $("edPostTexto").maxLength = post.estilo === "casada" ? 500 : 1000;
  $("edPostTitulo").value = post.titulo || ""; $("edPostTitCont").textContent = `${(post.titulo || "").length}/90`;
  $("edPostCont").textContent = `${(post.texto || "").length}/${$("edPostTexto").maxLength}`;
  const salvar = $("edPostSalvar").cloneNode(true);
  $("edPostSalvar").replaceWith(salvar);
  salvar.addEventListener("click", async () => {
    // As #hashtags continuam indo para o fim (e as tags da busca acompanham).
    const texto = organizarHashtags($("edPostTexto").value.trim()), titulo = limparTitulo($("edPostTitulo").value);
    if (ehTrava(texto + " " + ($("edPostTitulo").value || ""))) { toast(AVISO_TRAVA); return; }
    const mudouTitulo = titulo !== (post.titulo || "");
    if (texto === (post.texto || "") && !mudouTitulo) { fecharFolha("folhaEditarPost"); return; }
    if (!texto && !post.mediaUrl && !post.enquete && !post.caixa) { toast("A publicação não pode ficar vazia."); return; }
    salvar.disabled = true;
    try {
      const campos = { texto, editadoEm: fb.serverTimestamp(), tags: tagsDoTexto(texto) };
      if (mudouTitulo) campos.titulo = titulo || fb.deleteField();
      try { await gravarNaRede(() => fb.updateDoc(fb.doc(fb.db, "diario", post.id), campos), toast); }
      catch (e) {
        if (e?.code !== "permission-denied" || !mudouTitulo) throw e;
        // Regras do ar sem o título: grava o texto e avisa.
        delete campos.titulo; await fb.updateDoc(fb.doc(fb.db, "diario", post.id), campos);
        toast("O título começa a funcionar quando as regras novas forem publicadas.");
      }
      post.texto = texto; post.tags = campos.tags; if ("titulo" in campos) { if (titulo) post.titulo = titulo; else delete post.titulo; }
      post.editadoEm = { toMillis: () => Date.now(), toDate: () => new Date() };
      fecharFolha("folhaEditarPost");
      toast("Publicação editada");
      aoSalvar?.(post);
    } catch (e) { toast("Não foi possível salvar: " + erroAmigavel(e)); }
    finally { salvar.disabled = false; }
  });
  abrirFolha("folhaEditarPost");
  setTimeout(() => $("edPostTexto").focus(), 150);
}

// Encolhe as fotos (lado e qualidade) até todas juntas caberem num documento.
async function caberNoDocumento(fotos, limite = 860000) {
  const total = () => fotos.reduce((a, f) => a + f.length, 0);
  if (total() <= limite) return fotos;
  const carregar = (u) => new Promise((ok, falha) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => falha(new Error("Não foi possível preparar a foto.")); im.src = u; });
  const imgs = await Promise.all(fotos.map(carregar));
  for (const [lado, q] of [[1080, 0.72], [960, 0.66], [840, 0.6], [720, 0.55], [600, 0.5], [480, 0.45]]) {
    fotos = imgs.map((im) => {
      const e = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement("canvas"); cv.width = Math.round(im.naturalWidth * e); cv.height = Math.round(im.naturalHeight * e);
      const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
      return cv.toDataURL("image/jpeg", q);
    });
    if (total() <= limite) return fotos;
  }
  throw new Error("As fotos ficaram grandes demais juntas. Tente com menos fotos.");
}
// Extras da publicação: pessoas marcadas, data agendada e rascunho aberto.
let pubLocal = null;
// Público da publicação (idade, gênero, lugar, seguidores): diario.publico. null = todos.
let pubPublico = null;
export const ajudaPublico = () => ({ el, icone, toast, fb, uid: eu?.uid, dados, salvarConta: (c) => fb.setDoc(refUsuario, c, { merge: true }), posicaoDe, pedirLocalizacao, rotuloPosicao });
// ⋯ da sua publicação → "Público da publicação": muda depois de publicar.
export async function editarPublicoDoPost(post, aoMudar) {
  const v = await escolherPublico(post.publico || null, ajudaPublico());
  if (v === undefined) return;
  try {
    await fb.updateDoc(fb.doc(fb.db, "diario", post.id), { publico: v });
    post.publico = v || null; aoMudar?.(post);
    toast(v ? `Público: ${resumoPublico(v)}` : "Agora a publicação é para todos");
  } catch (e) { toast(e?.code === "permission-denied" ? "O público da publicação começa a funcionar quando as regras novas forem publicadas." : "Não foi possível mudar: " + erroAmigavel(e)); }
}
let pubMarcados = [], pubAgenda = null, pubRascunhoId = null, pubEnquete = null, pubCaixa = null;
// ---------- Tipos de publicação ----------
// Cada tipo tem as suas regras (firestore.rules → tipoOk) e as suas ferramentas no formulário:
//   texto: texto obrigatório (até 1.000); UMA imagem opcional, "casada" com o texto (estilo 'casada', até 500 letras)
//   foto: de 1 a 20 fotos, legenda opcional · video: um vídeo de até 5 min (precisa do Storage), também nos Reels
//   enquete / caixa: a enquete ou a caixa de perguntas, com uma imagem opcional
// Ajustes de todos: quem pode comentar e ocultar o número de curtidas; enquete: prazo e votação anônima;
// caixa: respostas anônimas. diario.tipo não muda depois de publicar.
export const TIPOS_PUB = {
  texto: { nome: "Texto", fotos: 1, ph: "Escreva o seu texto. Use #hashtags e @nome...", dica: "Até 1.000 letras. Pode ter uma imagem, que fica casada com o texto (aí até 500 letras)." },
  foto: { nome: "Foto", fotos: 20, ph: "Escreva uma legenda...", dica: "De 1 a 20 fotos, com legenda. Arraste para ver todas." },
  video: { nome: "Vídeo", fotos: 0, ph: "Escreva uma legenda...", dica: "Um vídeo de até 5 minutos. Aparece no Diário e em Vídeos." },
  enquete: { nome: "Enquete", fotos: 1, ph: "Conte mais sobre a enquete (opcional)...", dica: "De 2 a 4 opções, com prazo. Votação anônima se quiser. Pode ter uma imagem." },
  caixa: { nome: "Perguntas", fotos: 1, ph: "Conte mais (opcional)...", dica: "As pessoas escrevem a resposta e só você vê. Respostas anônimas se quiser." }
};
let pubTipo = "texto", trocandoImagem = false;
let pubLayout = "", textoAntesFmt = null, tFmt = 0;
// O que está no formulário, no formato de uma publicação (para os modelos e a prévia).
function postDoCompositor() {
  const fotos = pubMidia?.tipo === "image" ? pubMidia.fotos : [];
  const texto = $("pubTexto").value.trim();
  let enquete = null; try { enquete = pubEnquete ? { ...pubEnquete, opcoes: (pubEnquete.opcoes || []).map((o) => String(o || "").trim()).filter(Boolean) } : null; } catch {}
  return {
    id: "previa", _previa: true, autorId: eu?.uid, nome: dados?.nome || "Você", fotoPerfil: dados?.fotoPerfil || "", titulo: limparTitulo($("pubTitulo").value) || "",
    texto: organizarHashtags(texto), mediaUrl: pubMidia?.tipo === "video" ? pubMidia.previa : (fotos[0] || ""), mediaTipo: pubMidia?.tipo === "video" ? "video" : fotos.length ? "image" : "",
    ...(fotos.length > 1 ? { midias: fotos } : {}), ...(pubTipo === "texto" && fotos.length ? { estilo: "casada" } : {}),
    ...(pubTipo === "enquete" && enquete?.pergunta ? { enquete: { ...enquete, opcoes: enquete.opcoes.length >= 2 ? enquete.opcoes : ["Opção 1", "Opção 2"] } } : {}),
    ...(pubTipo === "caixa" && pubCaixa ? { caixa: pubCaixa } : {}), tipo: pubTipo, layout: pubLayout, criadoEm: null
  };
}
// Modelos do tipo (e do que já foi escolhido): botões com o desenho de cada um.
function pintarModelos() {
  const box = $("pubModelosBox"); if (!box) return;
  const p = postDoCompositor();
  // Foto ou vídeo ainda não escolhidos, enquete ainda sem pergunta: os modelos de texto (Citação...) não valem aqui.
  const lista = pubTipo !== "texto" && !p.mediaUrl && !p.enquete ? [] : modelosDe(p);
  box.hidden = !lista.length;
  if (!lista.length) { $("pubModelos").replaceChildren(); return; }
  const atual = layoutDe(p);
  $("pubModelos").replaceChildren(...lista.map(([k, nome, sub]) => {
    const b = el("button", "pub-modelo" + (k === atual ? " ativo" : "")); b.type = "button"; b.dataset.modelo = k;
    b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(k === atual)); b.title = sub;
    b.innerHTML = desenhoModelo(k);
    b.append(el("span", null, nome));
    b.addEventListener("click", () => { pubLayout = k; if (pubTipo === "texto" && pubMidia?.tipo === "image") mostrarPreviaPublicacao(); else pintarModelos(); guardarAutomatico(); });
    return b;
  }));
}
// "Vão para o fim": as hashtags que a pessoa escreveu (sempre ficam no fim da descrição ao publicar).
function pintarTagsPrev() {
  const box = $("pubTagsPrev"); if (!box) return;
  const tags = hashtagsDe($("pubTexto").value);
  box.hidden = !tags.length;
  if (!tags.length) { box.replaceChildren(); return; }
  const longa = new RegExp(`#[\\p{L}\\p{N}_]{${MAX_TAG_LEN + 1},}`, "u").test($("pubTexto").value);
  const aviso = tags.length > MAX_TAGS ? `Só as ${MAX_TAGS} primeiras hashtags valem` : longa ? `Cada hashtag vai com até ${MAX_TAG_LEN} letras` : "Vão para o fim:";
  box.replaceChildren(el("small", null, aviso), ...tags.slice(0, MAX_TAGS).map((t) => el("b", null, "#" + t)));
  box.classList.toggle("demais", tags.length > MAX_TAGS || longa);
}
// Prévia: o cartão de verdade (o mesmo do Diário), quando a página tem o Diário; senão os modelos já dizem.
function verPrevia() {
  const p = postDoCompositor();
  if (!p.texto && !p.mediaUrl && !p.enquete && !p.caixa) { toast("Escreva algo ou adicione uma foto para ver a prévia."); return; }
  const corpo = abrirLista("Como vai ficar");
  const w = el("div", "pub-previa-post");
  const card = ganchos.cartaoPrevia ? ganchos.cartaoPrevia(p) : null;
  if (card) { w.appendChild(card); w.appendChild(el("p", "pub-previa-nota", "Prévia: curtidas, comentários e votos funcionam depois de publicar.")); }
  else w.appendChild(el("div", "lista-vazia", "A prévia aparece no Diário."));
  corpo.appendChild(w);
}

// ---------- rascunho automático (no aparelho) ----------
// Tudo o que a pessoa escreve vai sendo guardado no aparelho; se ela sair do app, trocar de aba ou o celular fechar a
// página, a publicação volta na próxima vez que abrir o formulário (e o Diário avisa que tem uma publicação guardada).
const chaveAuto = () => `hf-pub-auto-${eu?.uid || ""}`;
let tAuto = 0, fotosAuto = "", fotosVindo = null; // fotosVindo: as do rascunho automático ainda estão sendo lidas do aparelho
function temConteudo() {
  return !!($("pubTexto")?.value.trim() || $("pubTitulo")?.value.trim() || pubMidia || (pubEnquete && (String(pubEnquete.pergunta || "").trim() || (pubEnquete.opcoes || []).some((o) => String(o || "").trim())))
    || (pubCaixa && String(pubCaixa.pergunta || "").trim() && pubCaixa.pergunta !== "Me faça uma pergunta"));
}
function estadoAuto() {
  return { titulo: $("pubTitulo").value, texto: $("pubTexto").value, tipo: pubTipo, layout: pubLayout,
    fotos: pubMidia?.tipo === "image" ? pubMidia.fotos.slice(0, MAX_FOTOS) : [], video: pubMidia?.tipo === "video",
    enquete: pubEnquete ? { pergunta: pubEnquete.pergunta || "", opcoes: pubEnquete.opcoes || [], anonima: !!pubEnquete.anonima } : null,
    caixa: pubCaixa ? { pergunta: pubCaixa.pergunta || "", anonima: !!pubCaixa.anonima } : null,
    local: pubLocal || null, em: Date.now() };
}
function guardarAutomatico(ja = false) {
  clearTimeout(tAuto);
  const fazer = () => {
    if (fotosVindo) return;
    if (!$("folhaPublicar")?.classList.contains("aberta") || !eu?.uid) return;
    if (!temConteudo()) { esquecerAutomatico(); return; }
    const { fotos, ...e } = estadoAuto();
    try { localStorage.setItem(chaveAuto(), JSON.stringify({ ...e, fotos: [], nFotos: fotos.length })); } catch {}
    // As fotos vão para o banco do aparelho, só quando mudam (20 fotos a cada letra pesaria).
    const marca = fotos.map((f) => f.length + f.slice(-24)).join(); if (marca !== fotosAuto) { fotosAuto = marca; if (fotos.length) guardarFotosPub(eu.uid, fotos); else apagarFotosPub(eu.uid); }
  };
  if (ja) fazer(); else tAuto = setTimeout(fazer, 600);
}
function esquecerAutomatico() { clearTimeout(tAuto); try { localStorage.removeItem(chaveAuto()); } catch {} if (fotosAuto) { fotosAuto = ""; apagarFotosPub(eu?.uid || "x"); } }
export function publicacaoGuardada() {
  try { const e = JSON.parse(localStorage.getItem(chaveAuto()) || "null"); return e && (e.texto?.trim() || e.titulo?.trim() || e.fotos?.length || e.nFotos || e.enquete?.pergunta || e.semFotos) && Date.now() - (e.em || 0) < 30 * 864e5 ? e : null; } catch { return null; }
}
function resumoGuardada(e) {
  const t = (e.titulo || e.texto || e.enquete?.pergunta || "").replace(/\s+/g, " ").trim();
  return t ? `“${t.slice(0, 60)}${t.length > 60 ? "…" : ""}”` : e.fotos?.length || e.nFotos ? `${e.fotos?.length || e.nFotos} foto(s)` : "sem texto";
}
// Abre o formulário vazio e há uma publicação guardada no aparelho: volta com ela e avisa.
function recuperarAutomatico() {
  const e = publicacaoGuardada();
  if (!e || temConteudo()) return;
  pubMidia = null; pubEnquete = null; pubCaixa = null;
  mudarTipo(TIPOS_PUB[e.tipo] && !(e.tipo === "video") ? e.tipo : "texto", { abrir: false });
  $("pubTitulo").value = e.titulo || ""; $("pubTituloCont").textContent = `${$("pubTitulo").value.length}/${MAX_TITULO}`;
  $("pubTexto").value = e.texto || "";
  if (e.fotos?.length) pubMidia = { tipo: "image", fotos: e.fotos.slice(0, maxFotosPub()) };
  else if (e.nFotos) { // as fotos estão no banco do aparelho: chegam logo depois
    fotosAuto = "lendo";
    fotosVindo = lerFotosPub(eu.uid).then((l) => {
      fotosVindo = null;
      if (pubMidia || !$("folhaPublicar")?.classList.contains("aberta") || !publicacaoGuardada()) return;
      if (!l.length) { toast("As fotos desta publicação não ficaram guardadas. Escolha de novo."); return; }
      pubMidia = { tipo: "image", fotos: l.slice(0, maxFotosPub()) }; mostrarPreviaPublicacao(); pintarTipo(); fotosAuto = ""; guardarAutomatico(true);
    });
  }
  if (e.tipo === "enquete" && e.enquete) { pubEnquete = { ...pubEnquete, ...e.enquete, duracao: pubEnquete?.duracao || { dur: 1440 } }; pintarEnqueteCompositor(); }
  if (e.tipo === "caixa" && e.caixa) { pubCaixa = { ...e.caixa }; pintarCaixaCompositor(); }
  if (e.local) pubLocal = e.local;
  pubLayout = e.layout || "";
  $("pubTexto").dispatchEvent(new Event("input"));
  mostrarPreviaPublicacao(); pintarExtras(); pintarTipo();
  const box = $("pubRecuperado");
  box.replaceChildren();
  const tx = el("span"); tx.append(icone("rascunho", "i s"), el("span", null, `Continuando a publicação que você não terminou (${tempoRelativo(new Date(e.em))})` + (e.semFotos || e.video ? ". Escolha a foto ou o vídeo de novo." : ".")));
  const desc = el("button", "pub-rec-desc", "Descartar"); desc.type = "button";
  desc.addEventListener("click", async () => {
    if (!await confirmarHF({ titulo: "Descartar a publicação?", texto: "O que você escreveu some deste aparelho.", ok: "Descartar", icone: "lixo" })) return;
    limparPublicacao(); toast("Publicação descartada");
  });
  box.append(tx, desc); box.hidden = false;
}
// Fechar o formulário com algo feito: "Sair da publicação?" (Salvar rascunho · Descartar · Continuar editando).
// Assinatura do que está no formulário (para saber se já foi salvo como rascunho e não mudou depois).
const assinaturaForm = () => { const e = estadoAuto(); delete e.em; return JSON.stringify(e); };
let salvoComo = "";
function perguntarSaida() {
  if (!temConteudo() || $("pubEnviar").disabled) return true;
  // Acabou de salvar o rascunho e não mexeu depois: fecha sem perguntar (o rascunho está em Rascunhos).
  if (salvoComo && salvoComo === assinaturaForm()) { esquecerAutomatico(); return true; }
  guardarAutomatico(true);
  return new Promise((ok) => {
    let decidiu = false;
    const fim = (v) => { if (decidiu) return; decidiu = true; ok(v); };
    abrirOpcoes("Sair da publicação?", [
      { rotulo: "Salvar rascunho", sub: "Fica em Rascunhos para terminar depois", icone: "rascunho", fn: async () => { const salvou = await salvarRascunho(); if (salvou) { esquecerAutomatico(); limparPublicacao(); } fim(salvou !== false); } },
      { rotulo: "Descartar", sub: "Apaga o que você escreveu", icone: "lixo", perigo: true, fn: () => { limparPublicacao(); fim(true); } },
      { rotulo: "Continuar editando", icone: "lapis", fn: () => fim(false) }
    ]);
    // Fechou a pergunta sem escolher (voltar, tocar fora): continua editando.
    const fo = $("folhaOpcoes");
    const aoFechar = () => { fo.removeEventListener("fechada", aoFechar); setTimeout(() => fim(false), 0); };
    fo?.addEventListener("fechada", aoFechar);
  });
}
// O Diário avisa quando tem uma publicação guardada no aparelho (a pessoa saiu do app no meio).
export function avisarPublicacaoGuardada(abrir) {
  const e = publicacaoGuardada();
  if (!e || document.querySelector(".pub-guardada")) return;
  const c = el("div", "pub-guardada"); c.setAttribute("role", "status");
  const tx = el("div", "pg-tx"); tx.append(el("strong", null, "Publicação não terminada"), el("small", null, resumoGuardada(e) + " · " + tempoRelativo(new Date(e.em))));
  const ir = el("button", "btn pri mini", "Continuar"); ir.type = "button";
  const x = el("button", "icone-btn"); x.type = "button"; x.setAttribute("aria-label", "Descartar a publicação guardada"); x.appendChild(icone("fechar", "i s"));
  const ic = el("span", "pg-ic"); ic.appendChild(icone("rascunho", "i"));
  c.append(ic, tx, ir, x);
  ir.addEventListener("click", () => { c.remove(); (abrir || abrirCompositor)(); });
  x.addEventListener("click", async () => { if (!await confirmarHF({ titulo: "Descartar a publicação?", texto: "O que você escreveu some deste aparelho.", ok: "Descartar", icone: "lixo" })) return; esquecerAutomatico(); c.remove(); });
  document.body.appendChild(c);
  setTimeout(() => c.classList.add("dentro"), 30);
}
const AJUSTES_PADRAO = () => ({ quemComenta: dados.diarioConfig?.quemComenta || "todos", ocultarNotas: false });
let pubAjustes = null;
const maxFotosPub = () => TIPOS_PUB[pubTipo].fotos;
function pintarTipo() {
  if (!$("pubTipos")) return;
  $("pubTipos").querySelectorAll(".pub-tipo").forEach((b) => { const on = b.dataset.tipo === pubTipo; b.classList.toggle("ativo", on); b.setAttribute("aria-selected", String(on)); });
  $("pubTipoVideo").hidden = !storageFns;
  const t = TIPOS_PUB[pubTipo];
  $("folhaPublicar").dataset.tipo = pubTipo; // a ordem do formulário muda com o tipo (rede.css): a foto, o vídeo ou a enquete vêm antes do texto
  $("pubTipoDica").textContent = t.dica;
  $("pubTexto").placeholder = t.ph;
  $("pubFoto").hidden = !t.fotos; $("pubVideo").hidden = pubTipo !== "video";
  const rot = $("pubFoto").lastElementChild; rot.textContent = t.fotos > 1 ? "Fotos" : "Imagem";
  $("pubFoto").setAttribute("aria-label", t.fotos > 1 ? `Adicionar foto (até ${t.fotos})` : pubTipo === "texto" ? "Adicionar uma imagem casada com o texto" : "Adicionar uma imagem");
  $("pubFoto").classList.toggle("ativo", pubMidia?.tipo === "image");
  $("pubVideo").classList.toggle("ativo", pubMidia?.tipo === "video");
  $("pubAjustes").classList.toggle("ativo", !!pubAjustes && (pubAjustes.ocultarNotas || pubAjustes.quemComenta !== AJUSTES_PADRAO().quemComenta));
  $("pubCont").textContent = `${$("pubTexto").value.length}/${limiteTexto()}`;
  pintarModelos();
}
// Texto com imagem casada: até 500 letras (o cartão foi desenhado para isso).
const MAX_VIDEO_DIARIO = 300; // segundos (15/12/2026: era 60; a pedido dele, até 5 minutos)
const limiteTexto = () => (pubTipo === "texto" && pubMidia?.tipo === "image" ? 500 : 1000);
function mudarTipo(t, { abrir = true } = {}) {
  if (!TIPOS_PUB[t] || (t === "video" && !storageFns)) return;
  const saiu = [];
  if (pubMidia?.tipo === "video" && t !== "video") { if (pubMidia.previa?.startsWith("blob:")) URL.revokeObjectURL(pubMidia.previa); pubMidia = null; saiu.push("o vídeo saiu"); }
  if (pubMidia?.tipo === "image") {
    if (!TIPOS_PUB[t].fotos) { pubMidia = null; saiu.push("as fotos saíram"); }
    else if (pubMidia.fotos.length > TIPOS_PUB[t].fotos) { pubMidia.fotos = pubMidia.fotos.slice(0, TIPOS_PUB[t].fotos); saiu.push("ficou só a primeira foto"); }
  }
  // Só avisa quando sai algo que a pessoa escreveu (trocar de tipo com a enquete/caixa vazia não avisa nada).
  const enqueteEscrita = (e) => !!e && (!!String(e.pergunta || "").trim() || (e.opcoes || []).some((o) => String(o || "").trim()));
  const caixaEscrita = (c) => !!c && !!String(c.pergunta || "").trim() && String(c.pergunta).trim() !== "Me faça uma pergunta";
  if (t !== "enquete" && pubEnquete) { if (enqueteEscrita(pubEnquete)) saiu.push("a enquete saiu"); pubEnquete = null; pintarEnqueteCompositor(); }
  if (t !== "caixa" && pubCaixa) { if (caixaEscrita(pubCaixa)) saiu.push("a caixa de perguntas saiu"); pubCaixa = null; pintarCaixaCompositor(); }
  pubTipo = t;
  if (t === "enquete" && !pubEnquete) { pubEnquete = { pergunta: "", opcoes: ["", ""], duracao: { dur: 1440 } }; pintarEnqueteCompositor(); if (abrir) $("pubEnquete").querySelector(".pe-pergunta")?.focus(); }
  if (t === "caixa" && !pubCaixa) { pubCaixa = { pergunta: "Me faça uma pergunta", anonima: false }; pintarCaixaCompositor(); if (abrir) $("pubCaixa").querySelector(".pe-pergunta")?.select(); }
  if ($("pubTexto").value.length > limiteTexto()) { $("pubTexto").value = $("pubTexto").value.slice(0, limiteTexto()); saiu.push(`o texto foi cortado em ${limiteTexto()} letras`); }
  $("pubTexto").maxLength = limiteTexto();
  mostrarPreviaPublicacao();
  pintarTipo();
  if (saiu.length) toast(`${TIPOS_PUB[t].nome}: ${saiu.join(", ")}.`);
  if (abrir && t === "foto" && !pubMidia) $("pubArquivoFoto").click();
  if (abrir && t === "video" && !pubMidia) $("pubArquivoVideo").click();
}
// Ajustes da publicação (cada tipo mostra os seus).
function abrirAjustesPub() {
  pubAjustes ||= AJUSTES_PADRAO();
  const corpo = abrirLista(`Ajustes · ${TIPOS_PUB[pubTipo].nome}`);
  const w = el("div", "pub-ajustes");
  const sec = (titulo, sub) => { const s = el("section", "pa-sec"); if (titulo) s.append(el("strong", null, titulo)); if (sub) s.appendChild(el("p", "pa-sub", sub)); w.appendChild(s); return s; };
  const qc = sec("Quem pode comentar");
  const chips = el("div", "pa-chips");
  [["todos", "Todos"], ["seguidores", "Seguidores"], ["mutuos", "Quem eu sigo de volta"], ["ninguem", "Ninguém"]].forEach(([v, n]) => {
    const b = el("button", "pa-chip", n); b.type = "button"; b.setAttribute("aria-pressed", String(pubAjustes.quemComenta === v));
    b.addEventListener("click", () => { pubAjustes.quemComenta = v; chips.querySelectorAll(".pa-chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); pintarTipo(); });
    chips.appendChild(b);
  });
  qc.appendChild(chips);
  const ve = sec("");
  ve.appendChild(linhaChave(pubAjustes, "ocultarNotas", { titulo: "Ocultar o número de curtidas", sub: "Só você vê quantas e quem curtiu." }));
  ve.addEventListener("change", () => pintarTipo());
  if (pubTipo === "enquete" && pubEnquete) {
    const se = sec("");
    se.appendChild(linhaChave(pubEnquete, "anonima", { titulo: "Votação anônima", sub: "Ninguém vê quem votou, nem você" }));
    se.addEventListener("change", () => pintarEnqueteCompositor());
  }
  if (pubTipo === "caixa" && pubCaixa) {
    const sc = sec("");
    sc.appendChild(linhaChave(pubCaixa, "anonima", { titulo: "Respostas anônimas", sub: "Você não vê quem respondeu" }));
    sc.addEventListener("change", () => pintarCaixaCompositor());
  }
  const regras = el("details", "pub-regras-box"); regras.appendChild(el("summary", null, `O que cabe em ${TIPOS_PUB[pubTipo].nome}`)); w.appendChild(regras);
  const ul = el("ul", "pub-regras");
  ({
    texto: ["Texto obrigatório, até 1.000 letras.", "Uma imagem casada com o texto (aí até 500 letras).", "Sem enquete, caixa de perguntas ou vídeo junto."],
    foto: ["De 1 a 20 fotos (retrato 4:5, quadrado ou paisagem).", "Legenda opcional, até 1.000 letras.", "Sem enquete, caixa de perguntas ou vídeo junto."],
    video: ["Um vídeo de até 5 minutos e 200 MB.", "Legenda opcional. Aparece também em Vídeos."],
    enquete: ["Pergunta e de 2 a 4 opções.", "Prazo de 1 hora a 7 dias.", "Uma imagem opcional; sem caixa de perguntas junto.", "Uma pessoa, um voto (não dá para mudar)."],
    caixa: ["Uma pergunta para as pessoas responderem.", "As respostas chegam só para você.", "Uma imagem opcional; sem enquete junto."]
  })[pubTipo].forEach((x) => ul.appendChild(el("li", null, x)));
  ul.appendChild(el("li", null, "O tipo não muda depois de publicar."));
  regras.appendChild(ul);
  corpo.appendChild(w);
}
// Cartão do texto com imagem casada (o mesmo no formulário, no Diário, no perfil e no Explorar):
// a imagem em cima, num quadro com as bordas do cartão, se fundindo com o fundo; o texto embaixo em letra grande,
// com aspas e a barra na cor do site. Um modelo só, para todos os textos com imagem.
export function blocoCasado(texto, url, { curto = false, layout = "topo", verMais = false } = {}) {
  // Modelos (diario.layout): "topo" (imagem em cima se fundindo), "lado" (imagem do lado) e "fundo" (texto por cima).
  const c = el("figure", "casada" + (layout === "lado" || layout === "fundo" ? " " + layout : ""));
  const f = el("div", "casada-foto");
  const im = document.createElement("img"); im.src = url; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
  f.appendChild(im);
  const t = comMencoes(el("blockquote", "casada-texto"), texto || "");
  if ((texto || "").length > 180) t.classList.add("menor");
  if (curto) t.classList.add("curto");
  c.append(f, t);
  // "ver mais / ver menos" (10/11/2026, pedido dele): texto longo fica recolhido em 7 linhas. Só mede com o cartão à
  // vista (escondido, a altura é 0 e tudo pareceria caber).
  if (verMais && !curto && ((texto || "").length > 200 || (texto || "").split("\n").length > 6)) {
    t.classList.add("recolhido");
    const vm = el("button", "ver-mais casada-ver", "ver mais"); vm.type = "button"; vm.setAttribute("aria-expanded", "false");
    vm.addEventListener("click", (e) => {
      e.stopPropagation();
      const abrir = t.classList.contains("recolhido");
      t.classList.toggle("recolhido", !abrir); vm.textContent = abrir ? "ver menos" : "ver mais"; vm.setAttribute("aria-expanded", String(abrir));
      if (!abrir) c.closest(".post-card")?.scrollIntoView?.({ block: "nearest" });
    });
    c.appendChild(vm);
    const conferir = () => {
      if (!t.isConnected || !t.clientHeight) return false;
      if (t.classList.contains("recolhido") && t.scrollHeight <= t.clientHeight + 2) { t.classList.remove("recolhido"); vm.remove(); }
      return true;
    };
    if (typeof ResizeObserver === "function") { const ro = new ResizeObserver(() => { if (conferir()) ro.disconnect(); }); ro.observe(t); }
  }
  return c;
}
// Enquete no compositor: pergunta e de 2 a 4 opções.
function pintarEnqueteCompositor() {
  const box = $("pubEnquete");
  box.hidden = !pubEnquete;
  if (!pubEnquete) { box.replaceChildren(); return; }
  pubEnquete.duracao ||= { dur: 1440 };
  box.replaceChildren();
  const cab = el("div", "pe-cab"); cab.append(icone("enquete", "i xs"), el("strong", null, "Enquete"));
  const tirar = el("button", "pe-tirar", "Tirar"); tirar.type = "button";
  tirar.addEventListener("click", () => { pubEnquete = null; pintarEnqueteCompositor(); mudarTipo("texto", { abrir: false }); });
  cab.appendChild(tirar);
  const perg = el("input", "pe-pergunta"); perg.type = "text"; perg.maxLength = 120; perg.placeholder = "Faça uma pergunta..."; perg.value = pubEnquete.pergunta; perg.setAttribute("aria-label", "Pergunta da enquete");
  perg.addEventListener("input", () => { pubEnquete.pergunta = perg.value; });
  box.append(cab, perg);
  pubEnquete.opcoes.forEach((o, i) => {
    const l = el("div", "pe-opcao");
    const inp = el("input"); inp.type = "text"; inp.maxLength = 40; inp.placeholder = `Opção ${i + 1}`; inp.value = o; inp.setAttribute("aria-label", `Opção ${i + 1}`);
    inp.addEventListener("input", () => { pubEnquete.opcoes[i] = inp.value; });
    l.appendChild(inp);
    if (pubEnquete.opcoes.length > 2) { const x = el("button", "pe-x", "×"); x.type = "button"; x.setAttribute("aria-label", `Tirar a opção ${i + 1}`); x.addEventListener("click", () => { pubEnquete.opcoes.splice(i, 1); pintarEnqueteCompositor(); }); l.appendChild(x); }
    box.appendChild(l);
  });
  if (pubEnquete.opcoes.length < 4) { const mais = el("button", "pe-mais"); mais.type = "button"; mais.append(icone("mais", "i xs"), document.createTextNode("Adicionar opção")); mais.addEventListener("click", () => { pubEnquete.opcoes.push(""); pintarEnqueteCompositor(); box.querySelectorAll(".pe-opcao input").item(pubEnquete.opcoes.length - 1)?.focus(); }); box.appendChild(mais); }
  box.appendChild(linhaChave(pubEnquete, "anonima", { titulo: "Votação anônima", sub: "Ninguém vê quem votou, nem você" }));
  // Duração: 1 h, 6 h, 12 h, 1 dia (padrão) ou personalizado (até 7 dias a partir de quando a publicação aparece).
  box.appendChild(seletorDuracao(pubEnquete.duracao, { maxMin: MAX_PUB_MIN, base: () => (pubAgenda && pubAgenda > new Date() ? pubAgenda.getTime() : Date.now()) }));
  pintarModelos();
}
function enqueteDoCompositor() {
  if (!pubEnquete) return null;
  const pergunta = pubEnquete.pergunta.trim().slice(0, 120), opcoes = pubEnquete.opcoes.map((o) => o.trim().slice(0, 40)).filter(Boolean);
  if (!pergunta) throw new Error("Escreva a pergunta da enquete.");
  if (opcoes.length < 2) throw new Error("A enquete precisa de pelo menos 2 opções.");
  const base = pubAgenda && pubAgenda > new Date() ? pubAgenda.getTime() : Date.now();
  const fim = fimEscolhido(pubEnquete.duracao, { maxMin: MAX_PUB_MIN, base });
  return { pergunta, opcoes, fimEm: fb.Timestamp.fromMillis(fim), ...(pubEnquete.anonima ? { anonima: true } : {}) };
}
// Caixa de perguntas no compositor: a pergunta e se as respostas são anônimas.
function pintarCaixaCompositor() {
  const box = $("pubCaixa");
  box.hidden = !pubCaixa;
  if (!pubCaixa) { box.replaceChildren(); return; }
  const cab = el("div", "pe-cab"); cab.append(icone("caixa", "i xs"), el("strong", null, "Caixa de perguntas"));
  const tirar = el("button", "pe-tirar", "Tirar"); tirar.type = "button";
  tirar.addEventListener("click", () => { pubCaixa = null; pintarCaixaCompositor(); mudarTipo("texto", { abrir: false }); });
  cab.appendChild(tirar);
  const perg = el("input", "pe-pergunta"); perg.type = "text"; perg.maxLength = 120; perg.placeholder = "Ex.: Me faça uma pergunta"; perg.value = pubCaixa.pergunta; perg.setAttribute("aria-label", "Texto da caixa de perguntas");
  perg.addEventListener("input", () => { pubCaixa.pergunta = perg.value; });
  box.replaceChildren(cab, perg, el("small", "pe-dica", "Só você vê as respostas."),
    linhaChave(pubCaixa, "anonima", { titulo: "Respostas anônimas", sub: "Você não vê quem respondeu" }));
}
function caixaDoCompositor() {
  if (!pubCaixa) return null;
  const pergunta = pubCaixa.pergunta.trim().slice(0, 120);
  if (!pergunta) throw new Error("Escreva o texto da caixa de perguntas.");
  return { pergunta, anonima: !!pubCaixa.anonima };
}
// Guarda a enquete nos dados da própria conta: quando terminar, o resultado vem nas notificações.
export function registrarEnquete(alvo, enquete) {
  const fim = fimDaEnquete(enquete);
  if (!fim) return;
  const lista = (Array.isArray(dados.enquetes) ? dados.enquetes : []).filter((x) => x?.a !== alvo && x.f > Date.now() - 30 * 864e5);
  lista.push({ a: alvo, p: enquete.pergunta, o: enquete.opcoes, f: fim, ...(enquete.anonima ? { an: true } : {}) });
  dados.enquetes = lista.slice(-40);
  fb.setDoc(refUsuario, { enquetes: dados.enquetes }, { merge: true }).catch(() => {});
}
function pintarExtras() {
  $("pubMarcar")?.classList.toggle("ativo", pubMarcados.length > 0);
  $("pubLocal")?.classList.toggle("ativo", !!pubLocal);
  $("pubAgendar")?.classList.toggle("ativo", !!pubAgenda);
  const m = $("pubMarcados");
  m.replaceChildren();
  m.hidden = !pubMarcados.length;
  if (pubMarcados.length) {
    m.appendChild(el("span", "rot", "Com:"));
    pubMarcados.forEach((p, i) => {
      const c = el("span", "chip-extra"); c.append(document.createTextNode(p.nome));
      const x = el("button", null, "×"); x.type = "button"; x.setAttribute("aria-label", `Tirar ${p.nome}`);
      x.addEventListener("click", () => { pubMarcados.splice(i, 1); pintarExtras(); });
      c.appendChild(x); m.appendChild(c);
    });
  }
  const a = $("pubAgenda");
  a.replaceChildren();
  a.hidden = !pubAgenda;
  if (pubAgenda) {
    const c = el("span", "chip-extra agenda"); c.append(icone("relogio", "i xs"), document.createTextNode(`Agendada para ${pubAgenda.toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`));
    const x = el("button", null, "×"); x.type = "button"; x.setAttribute("aria-label", "Tirar o agendamento");
    x.addEventListener("click", () => { pubAgenda = null; pintarExtras(); });
    c.appendChild(x); a.appendChild(c);
  }
  const lb = $("pubLocalBox");
  lb.replaceChildren();
  lb.hidden = !pubLocal;
  if (pubLocal) {
    const c = el("span", "chip-extra local"); c.append(icone("local", "i xs"), document.createTextNode(pubLocal.nome));
    const x = el("button", null, "×"); x.type = "button"; x.setAttribute("aria-label", "Tirar o local");
    x.addEventListener("click", () => { pubLocal = null; pintarExtras(); });
    c.appendChild(x); lb.appendChild(c);
  }
  $("pubEnviar").textContent = pubAgenda ? "Agendar" : "Publicar";
  const bp = $("pubPublicoBtn");
  if (bp) { const t = resumoPublico(pubPublico); $("pubPublicoTxt").textContent = `Público: ${t}`; bp.classList.toggle("ativo", !!pubPublico); bp.title = t; $("pubPublicoFerr")?.classList.toggle("ativo", !!pubPublico); }
  pintarDestino();
}
// ---------- Adicionar local (como no Instagram) ----------
// O local vai na publicação como { nome, lat, lng }. Da localização atual o ponto é arredondado para ~1 km
// (mostra o bairro, não a sua casa); de um lugar buscado, ~100 m. Nomes e pontos vêm do OpenStreetMap.
const LOCAIS_RECENTES = "hf-locais";
const nomeDoLugar = (a = {}, nomeLugar = "") => [nomeLugar || a.suburb || a.neighbourhood || a.quarter || a.village, a.city || a.town || a.municipality].filter(Boolean).filter((x, i, l) => l.indexOf(x) === i).join(", ");
async function nominatim(caminho) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 7000);
  try { const r = await fetch(`https://nominatim.openstreetmap.org/${caminho}&accept-language=pt-BR&addressdetails=1`, { signal: ctrl.signal }); return await r.json(); }
  catch { return null; } finally { clearTimeout(t); }
}
function locaisRecentes() { try { return JSON.parse(localStorage.getItem(LOCAIS_RECENTES) || "[]").slice(0, 6); } catch { return []; } }
function guardarLocal(l) { try { localStorage.setItem(LOCAIS_RECENTES, JSON.stringify([l, ...locaisRecentes().filter((x) => x.nome !== l.nome)].slice(0, 6))); } catch {} }
// Escolher um lugar (busca, localização atual, cidade do perfil, recentes). Sem "aoEscolher": vai para a publicação
// que está sendo escrita; com ele (figurinha de localização do Flash), o lugar escolhido vai para quem chamou.
export function escolherLocal(aoEscolher) {
  const corpo = abrirLista("Adicionar local");
  const usar = (l) => {
    const v = { nome: String(l.nome).slice(0, 80), lat: Number(l.lat), lng: Number(l.lng) };
    guardarLocal(v); fecharFolha("folhaLista");
    if (aoEscolher) { aoEscolher(v); return; }
    pubLocal = v; pintarExtras();
  };
  const linha = (ic, titulo, sub, fn) => {
    const b = el("button", "linha-local"); b.type = "button";
    const i = el("span", "ll-ic"); i.appendChild(icone(ic, "i s"));
    const t = el("span", "ll-tx"); t.append(el("b", null, titulo)); if (sub) t.appendChild(el("small", null, sub));
    b.append(i, t); b.addEventListener("click", fn); return b;
  };
  const busca = el("input", "busca-enviar"); busca.type = "search"; busca.placeholder = "Buscar um lugar, bairro ou cidade"; busca.setAttribute("aria-label", "Buscar local"); busca.autocomplete = "off";
  const res = el("div", "lista-locais");
  const fixos = el("div", "lista-locais");
  fixos.appendChild(linha("local", "Usar minha localização atual", "Mostra o bairro, não o endereço exato", async () => {
    try {
      toast("Localizando...");
      const p = await pedirLocalizacao();
      const j = await nominatim(`reverse?format=jsonv2&lat=${p.lat}&lon=${p.lng}&zoom=16`);
      const nome = nomeDoLugar(j?.address) || (await rotuloPosicao(p)) || "Perto de mim";
      usar({ nome, lat: Number(p.lat.toFixed(2)), lng: Number(p.lng.toFixed(2)) });
    } catch (e) { toast(e?.message || "Não deu para pegar a sua localização."); }
  }));
  // A cidade do perfil (sem GPS).
  posicaoDe(dados).then(async (p) => {
    if (!p) return;
    const nome = String(dados.cidade || "").split("/")[0].trim() || (await rotuloPosicao(p));
    if (nome) fixos.appendChild(linha("casa", nome, "Sua cidade (do perfil)", () => usar({ nome, lat: Number(p.lat.toFixed(2)), lng: Number(p.lng.toFixed(2)) })));
  }).catch(() => {});
  const recentes = locaisRecentes();
  const recBox = el("div", "lista-locais");
  if (recentes.length) { recBox.appendChild(el("p", "pub-dica", "Usados recentemente")); recentes.forEach((l) => recBox.appendChild(linha("relogio", l.nome, "", () => usar(l)))); }
  let tempo = 0;
  busca.addEventListener("input", () => {
    clearTimeout(tempo);
    const q = busca.value.trim();
    if (q.length < 3) { res.replaceChildren(); recBox.hidden = false; return; }
    recBox.hidden = true;
    tempo = setTimeout(async () => {
      res.replaceChildren(el("p", "pub-dica", "Procurando..."));
      const lista = (await nominatim(`search?format=jsonv2&limit=6&countrycodes=br&q=${encodeURIComponent(q)}`)) || [];
      if (busca.value.trim() !== q) return;
      res.replaceChildren(...(lista.length ? lista.map((x) => {
        const nome = nomeDoLugar(x.address, x.name) || String(x.display_name || "").split(",").slice(0, 2).join(",").trim();
        const sub = [x.address?.state, x.address?.country].filter(Boolean).join(", ");
        return linha("local", nome, sub, () => usar({ nome, lat: Number(Number(x.lat).toFixed(3)), lng: Number(Number(x.lon).toFixed(3)) }));
      }) : [el("p", "pub-dica", "Nenhum lugar encontrado. Tente outro nome.")]));
    }, 450);
  });
  corpo.append(busca, res, fixos, recBox);
  setTimeout(() => busca.focus({ preventScroll: true }), 120);
}
function limparPublicacao() {
  $("pubTexto").value = ""; $("pubTitulo").value = ""; $("pubTituloCont").textContent = `0/${MAX_TITULO}`;
  pubLayout = ""; salvoComo = ""; esquecerAutomatico(); $("pubRecuperado").hidden = true; $("pubDesfazerFmt").hidden = true; textoAntesFmt = null;
  if (pubMidia?.previa?.startsWith("blob:")) URL.revokeObjectURL(pubMidia.previa);
  pubMidia = null; edicoes.clear();
  pubMarcados = []; pubAgenda = null; pubLocal = null; pubPublico = null; pubRascunhoId = null; pubEnquete = null; pintarEnqueteCompositor(); pubCaixa = null; pintarCaixaCompositor();
  pubTipo = "texto"; pubAjustes = null; $("pubTexto").maxLength = 1000; pintarTipo();
  $("pubPrevia").hidden = true;
  $("pubPrevia").replaceChildren();
  pintarExtras(); pintarTagsPrev(); pintarModelos();
}
// Marcar pessoas (até 10): quem você segue primeiro; a busca procura qualquer pessoa.
async function escolherMarcados() {
  const corpo = abrirLista("Marcar pessoas");
  const busca = el("input", "busca-enviar"); busca.type = "search"; busca.placeholder = "Buscar pessoas"; busca.setAttribute("aria-label", "Buscar pessoas");
  const box = el("div");
  corpo.append(busca, box);
  const seguindo = await Promise.all([...meusSeguindo].filter((u) => !escondido(u)).slice(0, 60).map(async (u) => ({ uid: u, ...(await obterPerfil(u).catch(() => ({}))) })));
  let tempo = null;
  const pintar = (lista) => {
    box.replaceChildren();
    if (!lista.length) { box.appendChild(el("div", "lista-vazia", busca.value.trim() ? "Ninguém encontrado." : "Busque pelo nome ou @.")); return; }
    lista.filter((p) => p.uid && p.uid !== eu.uid).forEach((p) => {
      const ja = pubMarcados.some((x) => x.uid === p.uid);
      box.appendChild(linhaPessoa({ uid: p.uid, nome: p.nome, foto: p.fotoPerfil || p.foto, sub: p.nickname ? "@" + p.nickname : "", semSeguir: true, aoClicar: () => {},
        acoes: [{ rotulo: ja ? "Marcado ✓" : "Marcar", classe: ja ? "sec" : "pri", fn: async (b) => {
          const i = pubMarcados.findIndex((x) => x.uid === p.uid);
          if (i >= 0) pubMarcados.splice(i, 1);
          else {
            if (pubMarcados.length >= 10) { toast("No máximo 10 pessoas."); return; }
            if (!(await podeMarcar(p.uid))) { toast(`${String(p.nome || "Essa pessoa").split(" ")[0]} não aceita ser marcada por você.`); return; }
            pubMarcados.push({ uid: p.uid, nome: String(p.nome || "Usuário").split(" ")[0] });
          }
          const marcado = i < 0;
          b.textContent = marcado ? "Marcado ✓" : "Marcar"; b.classList.toggle("pri", !marcado); b.classList.toggle("sec", marcado);
          pintarExtras();
        } }] }));
    });
  };
  pintar(seguindo);
  busca.addEventListener("input", () => {
    clearTimeout(tempo);
    const t = busca.value.trim();
    if (!t) { pintar(seguindo); return; }
    tempo = setTimeout(async () => {
      const { buscarPessoas } = await import("./pessoas.js?v=12");
      const achados = await buscarPessoas(fb, t, { limite: 20 }).catch(() => []);
      pintar(achados.map((p) => ({ uid: p.uid, nome: p.nome, fotoPerfil: p.fotoPerfil, nickname: p.nickname })));
    }, 250);
  });
}
// Agendar: data e hora (de 10 minutos a 60 dias).
function escolherAgenda() {
  const corpo = abrirLista("Agendar publicação");
  const minimo = new Date(Date.now() + 10 * 60000), maximo = new Date(Date.now() + 59 * 864e5);
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const atual = iso(pubAgenda || new Date(Date.now() + 3600e3));
  const campo = (tipo, rotulo, valor) => { const l = el("label", "ag-campo"), i = el("input"); i.type = tipo; i.value = valor; i.setAttribute("aria-label", rotulo); l.append(el("span", null, rotulo), i); l.campo = i; return l; };
  const dia = campo("date", "Dia", atual.slice(0, 10)), hora = campo("time", "Hora", atual.slice(11));
  dia.campo.min = iso(minimo).slice(0, 10); dia.campo.max = iso(maximo).slice(0, 10);
  const ok = el("button", "btn pri", "Agendar"); ok.type = "button";
  const nota = el("p", "pub-dica", "Até lá, só você vê, no seu perfil.");
  const caixa = el("div", "ag-caixa"), linha = el("div", "ag-linha"); linha.append(dia, hora);
  ok.addEventListener("click", () => {
    const d = new Date(`${dia.campo.value}T${hora.campo.value}`);
    if (!(d > minimo - 60000 && d < maximo)) { toast("Escolha de 10 minutos a 59 dias a partir de agora."); return; }
    pubAgenda = d; pintarExtras(); fecharFolha("folhaLista");
  });
  caixa.append(linha, nota, ok); corpo.appendChild(caixa);
}
// Rascunhos: rascunhos/{uid}/itens (texto e fotos; só você vê).
async function salvarRascunho() {
  const texto = $("pubTexto").value.trim();
  const fotos = pubMidia?.tipo === "image" ? pubMidia.fotos.slice(0, MAX_FOTOS) : [];
  if (!texto && !fotos.length && !$("pubTitulo").value.trim()) { toast("Escreva algo ou adicione uma foto para salvar o rascunho."); return false; }
  const b = $("pubSalvarRascunho"); b.disabled = true;
  try {
    // Não cabem juntas no rascunho: sobem para o Storage e ele guarda os links (as fotos continuam com a mesma qualidade).
    let cabem = fotos;
    if (fotos.reduce((a, f) => a + f.length, 0) > 860000) {
      if (!storageFns) await noMaximo(ligarStorage(), 8000);
      if (storageFns && window.firebaseStorage) { const agora = Date.now(); cabem = await Promise.all(fotos.map((f, i) => (/^https:/.test(f) ? f : salvarImagem(f, `diario/${eu.uid}/${agora}-r${i}.jpg`)))); }
      cabem = await caberNoDocumento(cabem, 860000);
    }
    const ref = pubRascunhoId ? fb.doc(fb.db, "rascunhos", eu.uid, "itens", pubRascunhoId) : fb.doc(fb.collection(fb.db, "rascunhos", eu.uid, "itens"));
    // O título vai junto no texto do rascunho (primeira linha) — sem campo novo nas regras.
    const titulo = limparTitulo($("pubTitulo").value);
    await gravarNaRede(() => fb.setDoc(ref, { texto: (titulo ? `${titulo}\n\n${texto}` : texto).slice(0, 5000), fotos: cabem, atualizadoEm: fb.serverTimestamp() }), toast);
    pubRascunhoId = ref.id;
    salvoComo = assinaturaForm(); esquecerAutomatico();
    toast("Rascunho salvo. Abra em Rascunhos (ícone de folha) quando quiser.");
    return true;
  } catch (e) {
    // Sem as regras ou sem internet: fica guardado no aparelho (volta quando abrir o formulário de novo).
    guardarAutomatico(true);
    toast(e?.code === "permission-denied" ? "Guardado neste aparelho: volta quando você abrir Nova publicação." : "Sem conexão: guardado neste aparelho. Volta quando você abrir Nova publicação.");
    return true;
  }
  finally { b.disabled = false; }
}
async function abrirRascunhos() {
  const corpo = abrirLista("Rascunhos");
  corpo.appendChild(el("div", "lista-vazia", "Carregando..."));
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "rascunhos", eu.uid, "itens"), fb.limit(30)));
    if (s.empty && s.metadata.fromCache) { corpo.replaceChildren(el("div", "lista-vazia", "Sem conexão: não deu para carregar os rascunhos.")); return; }
    const itens = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.atualizadoEm) - ms(a.atualizadoEm));
    corpo.replaceChildren();
    if (!itens.length) { corpo.appendChild(el("div", "lista-vazia", "Nenhum rascunho ainda.")); return; }
    itens.forEach((r) => {
      const l = el("div", "rascunho");
      const th = el("div", "th"); if (r.fotos?.[0]) th.style.backgroundImage = `url("${r.fotos[0]}")`; else th.appendChild(icone("rascunho", "i"));
      const tx = el("div", "tx"); tx.append(el("strong", null, (r.texto || "Sem texto").slice(0, 80)), el("small", null, `${r.fotos?.length ? r.fotos.length + " foto(s) · " : ""}${tempoRelativo(paraData(r.atualizadoEm))}`));
      const abrir = el("button", "btn pri mini", "Abrir"); abrir.type = "button";
      const apagar = el("button", "icone-btn"); apagar.type = "button"; apagar.setAttribute("aria-label", "Apagar rascunho"); apagar.appendChild(icone("lixo", "i s"));
      abrir.addEventListener("click", () => {
        $("pubTexto").value = r.texto || ""; $("pubCont").textContent = `${(r.texto || "").length}/1000`;
        pubMidia = null;
        mudarTipo(r.fotos?.length > 1 || (r.fotos?.length && (r.texto || "").length > 500) ? "foto" : "texto", { abrir: false });
        pubMidia = r.fotos?.length ? { tipo: "image", fotos: [...r.fotos].slice(0, maxFotosPub()) } : null;
        $("pubTexto").value = r.texto || "";
        pubRascunhoId = r.id;
        mostrarPreviaPublicacao(); fecharFolha("folhaLista");
      });
      apagar.addEventListener("click", async () => { if (!await confirmarHF({ titulo: "Apagar este rascunho?", ok: "Apagar", icone: "lixo" })) return; await fb.deleteDoc(fb.doc(fb.db, "rascunhos", eu.uid, "itens", r.id)).catch(() => {}); l.remove(); if (pubRascunhoId === r.id) pubRascunhoId = null; });
      l.append(th, tx, abrir, apagar);
      corpo.appendChild(l);
    });
  } catch (e) { corpo.replaceChildren(el("div", "lista-vazia", e?.code === "permission-denied" ? "Rascunhos começam a funcionar quando as regras novas forem publicadas." : "Não foi possível abrir: " + erroAmigavel(e))); }
}
export const MAX_FOTOS = 20; // 26/12/2026, pedido do dono (eram 4)
// Original e edição de cada foto do formulário (imagem pronta → { arquivo, estado }): abrir de novo continua de onde parou, sem perder qualidade.
const edicoes = new Map();
const opcoesEditor = () => ({
  titulo: "Editar foto", formatos: [{ rotulo: "4:5", proporcao: 4 / 5 }, { rotulo: "1:1", proporcao: 1 }, { rotulo: "16:9", proporcao: 16 / 9 }, { rotulo: "Original", proporcao: 0 }],
  formato: pubMidia?.fotos?.map((u) => edicoes.get(u)?.estado?.prop).find((p) => p !== undefined), larguraSaida: 1080, qualidade: 0.82, limiteBytes: LIMITE_DOC
});
function depoisDasFotos() {
  // Texto longo + imagem: o cartão casado vai até 500 letras.
  if (pubTipo === "texto" && $("pubTexto").value.length > 500) toast("Com imagem, o texto vai até 500 letras. Encurte o texto ou mude para Foto.");
  $("pubTexto").maxLength = Math.max(limiteTexto(), $("pubTexto").value.length);
  mostrarPreviaPublicacao(); pintarTipo(); guardarAutomatico();
}
// Tocou numa foto do formulário: o editor abre com todas, naquela.
async function editarFotosPub(i) {
  const fotos = pubMidia?.fotos; if (!fotos?.length) return;
  try {
    const itens = await Promise.all(fotos.map(async (u) => edicoes.get(u) || { arquivo: u.startsWith("data:") ? dataUrlParaBlob(u) : await (await fetch(u)).blob() }));
    const r = await editarFotos(itens, { ...opcoesEditor(), comecar: i }); if (!r || !pubMidia) return;
    edicoes.clear(); pubMidia.fotos = r.map((x) => { edicoes.set(x.dataUrl, { arquivo: x.arquivo, estado: x.estado }); return x.dataUrl; }); depoisDasFotos();
  } catch (e) { toast("Não deu para abrir a foto: " + erroAmigavel(e)); }
}
function mostrarPreviaPublicacao() {
  // Foto ou vídeo escolhido: a publicação passa a ser do Diário.
  pintarDestino();
  const box = $("pubPrevia");
  box.replaceChildren();
  box.classList.toggle("varias", pubMidia?.tipo === "image" && pubMidia.fotos.length > 1);
  box.classList.remove("casada-previa", "vazia");
  if (!pubMidia) {
    // Foto ou vídeo ainda sem arquivo: quadro grande para escolher (a galeria só abre quando a pessoa toca aqui).
    if (pubTipo === "foto" || pubTipo === "video") {
      const v = pubTipo === "video";
      const b = el("button", "pub-escolher"); b.type = "button"; b.id = "pubEscolher";
      const ic = el("span", "ic"); ic.append(icone(v ? "reels" : "imagem"));
      b.append(ic, el("strong", null, v ? "Escolher o vídeo" : "Escolher as fotos"), el("small", null, v ? "Até 5 minutos" : "Até 20 fotos"));
      b.addEventListener("click", () => $(v ? "pubArquivoVideo" : "pubArquivoFoto").click());
      box.classList.add("vazia");
      box.append(b);
      box.hidden = false;
      return;
    }
    box.hidden = true; return;
  }
  // Texto com imagem: a prévia é o próprio cartão casado (muda enquanto a pessoa escreve).
  if (pubMidia.tipo === "image" && pubTipo === "texto") {
    box.classList.add("casada-previa");
    const c = blocoCasado(partesDoTexto($("pubTexto").value).corpo || "Escreva o seu texto...", pubMidia.fotos[0], { layout: layoutDe(postDoCompositor()) });
    const x = el("button", "icone-btn"); x.type = "button"; x.setAttribute("aria-label", "Tirar a imagem");
    x.appendChild(icone("fechar", "i s"));
    x.addEventListener("click", () => { pubMidia = null; $("pubTexto").maxLength = 1000; mostrarPreviaPublicacao(); });
    const tr = el("button", "pub-casada-trocar"); tr.type = "button"; tr.append(icone("imagem", "i xs"), document.createTextNode("Trocar imagem"));
    tr.addEventListener("click", () => { trocandoImagem = true; $("pubArquivoFoto").click(); });
    box.append(c, x, tr);
    box.hidden = false;
    return;
  }
  if (pubMidia.tipo === "image") {
    // Miniaturas: tocar edita, segurar e arrastar muda a ordem, "x" tira; e o quadrado de adicionar mais.
    const ordem = pubMidia.fotos.map((u) => ({ u }));
    ordem.forEach((o, i) => {
      const f = o.u, it = el("div", "pub-foto"), ab = el("button", "pub-foto-abrir"); ab.type = "button"; ab.setAttribute("aria-label", `Editar a foto ${i + 1}`);
      const im = document.createElement("img"); im.src = f; im.alt = ""; im.decoding = "async"; im.draggable = false; ab.appendChild(im);
      ab.addEventListener("click", () => { if (!it._levou) editarFotosPub(i); });
      const x = el("button", "icone-btn"); x.type = "button"; x.setAttribute("aria-label", `Tirar a foto ${i + 1}`);
      x.appendChild(icone("fechar", "i s"));
      x.addEventListener("click", () => { pubMidia.fotos.splice(i, 1); if (!pubMidia.fotos.length) pubMidia = null; mostrarPreviaPublicacao(); pintarTipo(); });
      it.append(ab, x);
      ligarOrdem(it, box, ordem, o, () => { pubMidia.fotos = ordem.map((q) => q.u); mostrarPreviaPublicacao(); guardarAutomatico(); });
      if (pubMidia.fotos.length > 1) it.appendChild(el("span", "pub-foto-n", String(i + 1)));
      box.appendChild(it);
    });
    if (pubMidia.fotos.length < maxFotosPub()) {
      const mais = el("button", "pub-foto-mais"); mais.type = "button"; mais.setAttribute("aria-label", "Adicionar outra foto");
      mais.append(icone("mais", "i"), el("span", null, `${pubMidia.fotos.length}/${maxFotosPub()}`));
      mais.addEventListener("click", () => $("pubArquivoFoto").click());
      box.appendChild(mais);
    }
    box.hidden = false;
    return;
  }
  const m = document.createElement(pubMidia.tipo === "video" ? "video" : "img");
  m.src = pubMidia.previa;
  if (pubMidia.tipo === "video") { m.controls = true; m.playsInline = true; m.preload = "metadata"; } else m.alt = "Prévia";
  const x = el("button", "icone-btn"); x.type = "button"; x.setAttribute("aria-label", "Remover mídia");
  x.appendChild(icone("fechar", "i s"));
  x.addEventListener("click", () => { pubMidia = null; mostrarPreviaPublicacao(); });
  box.append(m, x);
  if (pubMidia.tipo === "video") {
    // Capa do vídeo (a foto que aparece no perfil, no Explorar e enquanto ele carrega): um quadro do começo, ou o que a
    // pessoa escolher deslizando pelo vídeo.
    const midiaAtual = pubMidia;
    const capa = el("button", "pub-capa"); capa.type = "button"; capa.setAttribute("aria-label", "Escolher a capa do vídeo");
    const mini = el("span", "pub-capa-mini");
    capa.append(mini, el("span", "pub-capa-txt", "Capa"), el("small", null, "Trocar"));
    const pintarCapaPrevia = () => { if (midiaAtual.capaData) { mini.style.backgroundImage = `url("${midiaAtual.capaData}")`; m.poster = midiaAtual.capaData; } };
    pintarCapaPrevia();
    if (!midiaAtual.capaData && !midiaAtual._fazendoCapa) {
      midiaAtual._fazendoCapa = true;
      quadroDoVideo(midiaAtual.arquivo, Math.min(1, (midiaAtual.duracao || 3) / 3)).then((c) => { if (c && !midiaAtual.capaData) { midiaAtual.capaData = c; midiaAtual.capaT = Math.min(1, (midiaAtual.duracao || 3) / 3); pintarCapaPrevia(); } });
    }
    capa.addEventListener("click", async () => {
      m.pause?.();
      const r = await escolherCapa(midiaAtual.arquivo, { t: midiaAtual.capaT ?? 0.5 });
      if (r?.data) { midiaAtual.capaData = r.data; midiaAtual.capaT = r.t; pintarCapaPrevia(); toast("Capa escolhida"); }
    });
    box.appendChild(capa);
  }
  box.hidden = false;
}
function ligarCompositor() {
  $("pubPublicoFerr").addEventListener("click", async () => {
    const v = await escolherPublico(pubPublico, ajudaPublico());
    if (v !== undefined) { pubPublico = v; pintarExtras(); }
  });
  // O campo cresce com o texto (até 45% da tela; depois rola por dentro).
  const crescer = () => { const t = $("pubTexto"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, Math.round(innerHeight * 0.45)) + "px"; };
  $("pubTexto").addEventListener("input", () => {
    $("pubCont").textContent = `${$("pubTexto").value.length}/${limiteTexto()}`; crescer(); if (pubTipo === "texto" && pubMidia?.tipo === "image") mostrarPreviaPublicacao();
    pintarTagsPrev(); pintarModelos(); guardarAutomatico();
    if (textoAntesFmt !== null && !tFmt) { textoAntesFmt = null; $("pubDesfazerFmt").hidden = true; }
  });
  $("pubTitulo").addEventListener("input", () => { $("pubTituloCont").textContent = `${$("pubTitulo").value.length}/${MAX_TITULO}`; guardarAutomatico(); });
  $("pubTitulo").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("pubTexto").focus(); } });
  // Formatar texto: arruma e deixa as #hashtags no fim; "Desfazer" volta como estava.
  // Corrigir e formatar (12/11/2026): o corretor (corretor.js) mostra as correções para aceitar uma a uma e depois o
  // formatarTexto arruma espaços e leva as #hashtags para o fim. "Desfazer" volta como estava.
  $("pubFormatar").addEventListener("click", async () => {
    const t = $("pubTexto"), antes = t.value, tit = $("pubTitulo");
    if (!antes.trim() && !tit.value.trim()) { toast("Escreva o texto primeiro."); return; }
    const { revisarTexto } = await import("./corretor-tela.js?v=15");
    const { corrigirTexto } = await import("./corretor.js?v=15");
    const novo = antes.trim() ? await revisarTexto(antes, { modo: "pub", titulo: "Corrigir e formatar", depois: (x) => formatarTexto(x).slice(0, t.maxLength || 1000) }) : antes;
    if (novo === null) return;
    const titNovo = limparTitulo(corrigirTexto(tit.value, { modo: "chat" }).texto).replace(/^\p{Ll}/u, (l) => l.toUpperCase());
    if (novo === antes && titNovo === tit.value) { toast("O texto já está certinho."); return; }
    textoAntesFmt = { texto: antes, titulo: tit.value };
    tFmt = 1; t.value = novo; tit.value = titNovo; t.dispatchEvent(new Event("input")); tit.dispatchEvent(new Event("input")); tFmt = 0;
    $("pubDesfazerFmt").hidden = false;
    t.classList.add("formatado"); setTimeout(() => t.classList.remove("formatado"), 700);
    toast("Texto corrigido e organizado.");
  });
  $("pubDesfazerFmt").addEventListener("click", () => {
    if (!textoAntesFmt) return;
    const { texto, titulo } = textoAntesFmt; textoAntesFmt = null;
    tFmt = 1; $("pubTexto").value = texto; $("pubTitulo").value = titulo; $("pubTexto").dispatchEvent(new Event("input")); $("pubTitulo").dispatchEvent(new Event("input")); tFmt = 0;
    $("pubDesfazerFmt").hidden = true;
  });
  $("pubVerPrevia").addEventListener("click", verPrevia);
  $("pubEnquete").addEventListener("input", () => { pintarModelos(); guardarAutomatico(); });
  $("pubCaixa").addEventListener("input", () => guardarAutomatico());
  // Saiu do app, trocou de aba ou a página vai fechar: guarda na hora.
  document.addEventListener("visibilitychange", () => { if (document.hidden) guardarAutomatico(true); });
  addEventListener("pagehide", () => guardarAutomatico(true));
  addEventListener("beforeunload", (e) => { if ($("folhaPublicar")?.classList.contains("aberta") && temConteudo() && !$("pubEnviar").disabled) { guardarAutomatico(true); if (window.top.Capacitor?.isNativePlatform?.()) return; /* no app já ficou guardada: sem a pergunta do Android */ e.preventDefault(); e.returnValue = ""; } });
  $("pubFoto").addEventListener("click", () => $("pubArquivoFoto").click());
  $("pubVideo").addEventListener("click", () => $("pubArquivoVideo").click());
  $("pubMarcar").addEventListener("click", escolherMarcados);
  // Trocar o tipo só troca (04/11/2026): não abre a galeria nem o teclado sozinho. Para escolher a foto/vídeo há o
  // quadro "Toque para escolher" (pubPrevia) e o botão Imagem/Fotos embaixo; na enquete, toque na pergunta.
  $("pubTipos").querySelectorAll(".pub-tipo").forEach((b) => b.addEventListener("click", () => mudarTipo(b.dataset.tipo, { abrir: false })));
  $("pubAjustes").addEventListener("click", abrirAjustesPub);
  $("pubHashtag").addEventListener("click", () => {
    const t = $("pubTexto"), i = t.selectionStart ?? t.value.length;
    const antes = t.value.slice(0, i), ins = (antes && !/\s$/.test(antes) ? " " : "") + "#";
    if (t.value.length + ins.length > t.maxLength) return;
    t.setRangeText(ins, i, t.selectionEnd ?? i, "end"); t.focus(); t.dispatchEvent(new Event("input"));
  });
  $("pubAgendar").addEventListener("click", escolherAgenda);
  $("pubLocal").addEventListener("click", () => escolherLocal());
  $("pubRascunhos").addEventListener("click", abrirRascunhos);
  $("pubSalvarRascunho").addEventListener("click", salvarRascunho);
  // Quantas fotos ainda cabem (o seletor do app do Android usa para limitar; app-nativo.js).
  const vagasFotoPub = () => {
    const tem = pubMidia?.tipo === "image" && !trocandoImagem ? pubMidia.fotos.length : 0;
    return Math.max(1, (pubTipo === "texto" && !tem ? 1 : maxFotosPub()) - tem);
  };
  $("pubArquivoFoto").addEventListener("click", () => { $("pubArquivoFoto").dataset.max = vagasFotoPub(); });
  // Desistiu de "Trocar imagem": a próxima foto não é mais uma troca.
  $("pubArquivoFoto").addEventListener("cancel", () => { trocandoImagem = false; });
  let preparandoFoto = 0, preparandoDesde = 0; // com prazo: se o editor sumir sem responder, Publicar não fica travado
  $("pubArquivoFoto").addEventListener("change", async () => {
    let arquivos = [...($("pubArquivoFoto").files || [])];
    $("pubArquivoFoto").value = "";
    if (!arquivos.length) return;
    // Várias de uma vez (como no Instagram): cada uma passa pelo enquadramento; o que passa do limite fica de fora.
    const cabe = vagasFotoPub();
    if (arquivos.length > cabe && pubTipo !== "texto") { toast(`Você escolheu ${arquivos.length}: ${cabe === 1 ? "entra 1" : `entram ${cabe}`} (até ${maxFotosPub()} fotos por publicação).`); }
    arquivos = arquivos.slice(0, cabe);
    // Enquanto a foto é enquadrada e comprimida, Publicar espera (antes saía o texto sem a foto).
    preparandoFoto++; preparandoDesde = Date.now();
    try {
      // Cópia na memória na hora: cada foto espera a sua vez no enquadramento e, no Android, a permissão de ler pode acabar antes.
      arquivos = await Promise.all(arquivos.map((a) => a.arrayBuffer().then((b) => new File([b], a.name || "foto.jpg", { type: a.type, lastModified: a.lastModified })).catch(() => a)));
      await prepararFotosPub(arquivos);
    } finally { preparandoFoto = Math.max(0, preparandoFoto - 1); }
  });
  // Todas juntas no editor (editor-imagem.js); as que já estavam no formulário ficam de fora: tocar nelas edita.
  async function prepararFotosPub(arquivos) {
    const bons = []; for (const a of arquivos) { if (await arquivoPerigoso(a)) toast(AVISO_ARQUIVO); else bons.push(a); }
    if (!bons.length) { trocandoImagem = false; return; }
    try {
      const r = await editarFotos(bons, opcoesEditor()); if (!r) { trocandoImagem = false; return; }
      // No Texto, uma 2ª imagem muda para Foto; "Trocar imagem" troca a que estava.
      if (pubTipo === "texto" && pubMidia?.tipo === "image" && pubMidia.fotos.length && !trocandoImagem) { mudarTipo("foto", { abrir: false }); toast(`Mudou para Foto: até ${maxFotosPub()} fotos, com legenda.`); }
      trocandoImagem = false;
      if (pubMidia?.tipo !== "image" || maxFotosPub() === 1) pubMidia = { tipo: "image", fotos: [] };
      for (const x of r.slice(0, Math.max(0, maxFotosPub() - pubMidia.fotos.length))) { edicoes.set(x.dataUrl, { arquivo: x.arquivo, estado: x.estado }); pubMidia.fotos.push(x.dataUrl); }
      if (r.ruins) toast(r.ruins === 1 ? "Uma foto não abriu e ficou de fora." : `${r.ruins} fotos não abriram e ficaram de fora.`);
      depoisDasFotos();
    } catch (e) { toast(erroAmigavel(e)); }
  }
  $("pubArquivoVideo").addEventListener("change", async () => {
    let arquivo = $("pubArquivoVideo").files?.[0];
    $("pubArquivoVideo").value = "";
    if (!arquivo) return;
    if (arquivo.size > 200 * 1024 * 1024) { toast("O vídeo deve ter até 200 MB."); return; }
    // Cópia na memória na hora (no Android a permissão de ler o arquivo acaba antes de publicar) e com o tipo certo.
    try { arquivo = await naMemoria(arquivo); } catch (e) { toast(erroVideo(e)); return; }
    // Vídeo: até 5 minutos. Sem conseguir ler a duração (formato que o navegador não abre), segue assim mesmo.
    const dur = await duracaoVideo(arquivo);
    if (dur > MAX_VIDEO_DIARIO + 1) {
      // Mais de 5 minutos: no Diário não cabe, mas o Flash publica em partes de 1 min (como os stories do Instagram).
      const n = partesDoVideo(dur).length, mmss = `${Math.floor(dur / 60)}:${String(Math.round(dur % 60)).padStart(2, "0")}`;
      if (typeof window.__hfFlashComVideo !== "function" || dur > MAX_PARTES * PARTE_S + 3) { toast(`O vídeo tem ${mmss} min. No Diário, vídeos de até 5 minutos.`); return; }
      const ok = await confirmarHF({ titulo: "Vídeo de mais de 5 minutos", texto: `O vídeo tem ${mmss} min. No Diário vão vídeos de até 5 minutos, mas no Flash ele vai inteiro, em ${n} partes de até 1 minuto (uma depois da outra).`, ok: `Publicar no Flash em ${n} partes`, cancelar: "Escolher outro", icone: "info", cor: "normal" });
      if (!ok) return;
      const f = $("folhaPublicar"); if (f) { f._liberada = true; try { fecharFolha("folhaPublicar"); } finally { f._liberada = false; } }
      window.__hfFlashComVideo(arquivo);
      return;
    }
    pubMidia = { tipo: "video", arquivo, previa: URL.createObjectURL(arquivo), duracao: Math.round(dur) };
    mostrarPreviaPublicacao();
  });
  $("pubEnviar").addEventListener("click", async () => {
    if (preparandoFoto && Date.now() - preparandoDesde < 60000) { toast("Espere a foto terminar de carregar."); return; }
    // As #hashtags vão SEMPRE para o fim da descrição (organizadas numa linha só).
    const texto = organizarHashtags($("pubTexto").value.trim());
    if (ehTrava(texto + " " + ($("pubTitulo").value || ""))) { toast(AVISO_TRAVA); return; }
    const titulo = limparTitulo($("pubTitulo").value);
    if (!texto && !titulo && !pubMidia && !pubEnquete && !pubCaixa) { toast("Escreva algo ou adicione uma foto."); return; }
    // As regras de cada tipo (as mesmas do firestore.rules).
    const tipo = pubTipo;
    const casada = tipo === "texto" && pubMidia?.tipo === "image";
    if (tipo === "texto" && !texto) { toast(pubMidia ? "Escreva o texto que vai com a imagem." : titulo ? "Escreva a descrição embaixo do título." : "Escreva o seu texto."); return; }
    if (casada && texto.length > 500) { toast(`Com imagem, o texto vai até 500 letras (tem ${texto.length}). Encurte ou mude para Foto.`); return; }
    if (tipo === "foto" && pubMidia?.tipo !== "image") { toast("Adicione pelo menos uma foto."); return; }
    if (tipo === "video" && pubMidia?.tipo !== "video") { toast("Escolha o vídeo."); return; }
    let enquete = null, caixa = null;
    try { enquete = enqueteDoCompositor(); caixa = caixaDoCompositor(); } catch (e) { toast(e.message); return; }
    if (await precisaEmail()) return;
    const btn = $("pubEnviar");
    // Tudo o que foi escolhido fica guardado aqui: com foto ou vídeo, o formulário fecha na hora e o envio continua em
    // segundo plano (envio-fundo.js), com a barrinha de andamento no alto (como no TikTok).
    const ctx = {
      texto, titulo, tipo, casada, enquete, caixa,
      midia: pubMidia ? { ...pubMidia, fotos: pubMidia.fotos ? pubMidia.fotos.slice(0, MAX_FOTOS) : undefined } : null,
      marcados: pubMarcados.map((p) => p.uid), local: pubLocal ? { ...pubLocal } : null, publico: pubPublico ? { ...pubPublico } : null,
      layout: pubLayout, ajustes: pubAjustes || AJUSTES_PADRAO(), agenda: pubAgenda && pubAgenda > new Date() ? fb.Timestamp.fromDate(pubAgenda) : null,
      rascunhoId: pubRascunhoId, aoPublicar: $("folhaPublicar").aoPublicar
    };
    const feito = {}; // o que já foi enviado (no "Tentar de novo" não manda de novo)
    if (ctx.midia) {
      // Capa do vídeo: a escolhida ou um quadro do começo (feita aqui, antes de fechar, com o arquivo à mão).
      if (ctx.midia.tipo === "video" && !ctx.midia.capaData) ctx.midia.capaData = await quadroDoVideo(ctx.midia.arquivo, Math.min(1, (ctx.midia.duracao || 3) / 3)).catch(() => "");
      const mini = ctx.midia.tipo === "video" ? ctx.midia.capaData : ctx.midia.fotos?.[0];
      esquecerAutomatico();
      limparPublicacao();
      fecharFolha("folhaPublicar");
      enviarEmSegundoPlano((andar) => publicarDiario(ctx, feito, andar).catch((e) => { if (!e?.amigavel && e?.code !== "limite-diario") console.error(e); throw new Error(e?.amigavel || e?.code === "limite-diario" ? e.message : erroAmigavel(e)); }), {
        titulo: ctx.agenda ? "Agendando" : ctx.midia.tipo === "video" ? "Publicando o vídeo" : ctx.midia.fotos?.length > 1 ? `Publicando ${ctx.midia.fotos.length} fotos` : "Publicando a foto",
        miniatura: mini || "", numero: ctx.midia.fotos?.length || 0,
        sucesso: ctx.agenda ? "Agendada!" : "Publicado!",
        aoTerminar: (r) => { if (r?.aviso) toast(r.aviso); if (r?.post) ctx.aoPublicar?.(r.post); }
      });
      return;
    }
    btn.disabled = true; btn.textContent = "Publicando...";
    try {
      const r = await gravarNaRede(() => publicarDiario(ctx, feito, () => {}), toast);
      esquecerAutomatico();
      btn.disabled = false;
      limparPublicacao();
      fecharFolha("folhaPublicar");
      toast(r.aviso || "Publicado!");
      if (r.post) ctx.aoPublicar?.(r.post);
    } catch (e) {
      if (e?.code !== "limite-diario" && !e?.amigavel) console.error(e);
      toast(e?.amigavel ? e.message : "Não foi possível publicar: " + erroAmigavel(e));
    } finally { btn.disabled = false; btn.textContent = pubAgenda ? "Agendar" : "Publicar"; }
  });
}

// Publica (ou agenda) o que estava no formulário. `feito` guarda o que já subiu: tentar de novo não envia outra vez.
// Devolve { post, aviso }. Erros que a pessoa precisa resolver vêm com `amigavel`.
async function publicarDiario(ctx, feito, andar) {
  const amigavel = (m) => Object.assign(new Error(m), { amigavel: true });
  const { texto, titulo, tipo, casada, enquete, caixa, agenda } = ctx;
  let mediaUrl = feito.mediaUrl || "", mediaTipo = feito.mediaTipo || "", midias = feito.midias || null;
  if (ctx.midia && !feito.mediaUrl) {
    if (ctx.midia.tipo === "image") {
      // Sem Storage, as fotos vão dentro do documento (limite de ~1 MB): várias fotos encolhem para caber.
      let fotos = ctx.midia.fotos.slice(0, MAX_FOTOS);
      if (fotos.length > 1 && !(storageFns && window.firebaseStorage)) fotos = await caberNoDocumento(fotos);
      const agora = Date.now();
      feito.urls = feito.urls || [];
      const comArq = !!(storageFns && window.firebaseStorage);
      for (let i = feito.urls.length; i < fotos.length; i++) {
        andar(i / fotos.length * 0.9, fotos.length > 1 ? `Enviando a foto ${i + 1} de ${fotos.length}` : "Enviando a foto");
        const u = /^https:/.test(fotos[i]) ? fotos[i] : await salvarImagem(fotos[i], `diario/${eu.uid}/${agora}-${i}.jpg`); // link = rascunho, que já subiu
        // O envio falhou e a foto voltaria para dentro do documento: com várias não cabe. Tentar de novo continua desta.
        if (comArq && fotos.length > 1 && u.startsWith("data:")) throw amigavel(`A foto ${i + 1} não subiu. Confira a internet e tente de novo.`);
        feito.urls.push(u);
      }
      mediaUrl = feito.urls[0]; mediaTipo = "image";
      if (feito.urls.length > 1) midias = feito.urls.slice();
    } else if (ctx.midia.tipo === "video") {
      // A capa (um quadro do vídeo, em JPEG) sobe antes e vai no fim do link do vídeo (video-arquivo.js `comCapa`).
      if (feito.capa === undefined) {
        feito.capa = "";
        if (ctx.midia.capaData && storageFns && window.firebaseStorage) feito.capa = await salvarImagem(ctx.midia.capaData, `diario/${eu.uid}/${Date.now()}_capa.jpg`).catch(() => "");
        if (!capaValida(feito.capa)) feito.capa = "";
      }
      if (!feito.video) {
        try {
          feito.video = await subirVideo(storageFns, `diario/${eu.uid}/${Date.now()}`, ctx.midia.arquivo, (f) => andar(0.03 + f * 0.92, `Enviando o vídeo · ${Math.round(f * 100)}%`));
        } catch (e) { throw amigavel(erroVideo(e)); }
      }
      mediaUrl = comCapa(feito.video, feito.capa); mediaTipo = "video";
    }
    feito.mediaUrl = mediaUrl; feito.mediaTipo = mediaTipo; feito.midias = midias;
  }
  andar(0.96, "Publicando no Diário");
  const { nome, foto } = await autorAgora();
  // Quem foi mencionado com @ também fica marcado (a publicação aparece no perfil da pessoa e ela é avisada).
  const mencionados = await uidsMencionados(texto);
  const tags = tagsDoTexto(texto), marcados = [...new Set([...ctx.marcados, ...mencionados])].filter((u) => u && u !== eu.uid).slice(0, 10);
  const ajustes = ctx.ajustes;
  const extras = { ...(tags.length ? { tags } : {}), ...(marcados.length ? { marcados } : {}), ...(agenda ? { agendadoPara: agenda } : {}), ...(enquete ? { enquete } : {}), ...(caixa ? { caixa } : {}), ...(ctx.local ? { local: { ...ctx.local } } : {}), ...(ctx.publico ? { publico: { ...ctx.publico } } : {}),
    tipo, ...(casada ? { estilo: "casada" } : {}), ...(ajustes.quemComenta !== "todos" ? { quemComenta: ajustes.quemComenta } : {}), ...(ajustes.ocultarNotas ? { ocultarNotas: true } : {}),
    ...(titulo ? { titulo } : {}) };
  const modelo = layoutDe({ texto, titulo, mediaUrl, mediaTipo, midias, enquete, caixa, estilo: casada ? "casada" : "", layout: ctx.layout });
  if (ctx.layout && modelo) extras.layout = modelo;
  // Campos que as regras do ar ainda não conhecem (tipo, modelo, título...): se recusar, publica sem eles e com o
  // título junto no texto; se ainda recusar, publica só o básico (como sempre).
  const NOVOS_PUB = ["tipo", "estilo", "titulo", "layout", "publico", "quemComenta", "ocultarNotas"];
  const extrasMeio = Object.fromEntries(Object.entries(extras).filter(([k]) => !NOVOS_PUB.includes(k)));
  const textoMeio = titulo ? `${titulo}\n\n${texto}`.slice(0, 1000) : texto;
  // Região de quem publica (Diário e Explorar priorizam a sua cidade e o seu estado).
  const regiao = /^[A-Z]{2}$/.test(dados.uf || "") ? { autorUf: dados.uf, ...(Number.isInteger(dados.cidadeIbge) ? { autorIbge: dados.cidadeIbge } : {}) } : {};
  const quando = (a) => a.toDate().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  // Agendada: fica guardada em agendadas/{id} (só você lê) e entra no Diário na hora marcada (agendadas.js).
  if (agenda) {
    const guardada = { autorId: eu.uid, nome, fotoPerfil: foto, texto, mediaUrl, mediaTipo, ...(midias ? { midias } : {}), ...extras, ...regiao };
    delete guardada.agendadoPara;
    const { agendar } = await import("./agendadas.js?v=8");
    let aRef;
    try { aRef = await agendar(fb, eu.uid, guardada, agenda); }
    catch (e) {
      if (e?.code === "permission-denied") throw amigavel("Agendar começa a funcionar quando as regras novas forem publicadas. Publique agora ou salve como rascunho.");
      throw e;
    }
    if (ctx.rascunhoId) fb.deleteDoc(fb.doc(fb.db, "rascunhos", eu.uid, "itens", ctx.rascunhoId)).catch(() => {});
    return { post: { ...guardada, id: aRef.id, agendadoPara: agenda, _agendada: true }, aviso: `Agendada para ${quando(agenda)}. Até lá, só você vê (no seu perfil).` };
  }
  const gravar = (novos) => comRitmo(fb, eu.uid, "pub", (lote) => {
    const r = feito.id ? fb.doc(fb.db, "diario", feito.id) : fb.doc(fb.collection(fb.db, "diario"));
    feito.id = r.id; // tentar de novo usa o mesmo documento (nunca duas publicações iguais)
    lote.set(r, { autorId: eu.uid, nome, fotoPerfil: foto, texto: novos === "meio" ? textoMeio : texto, mediaUrl, mediaTipo, ...(novos && midias ? { midias } : {}), ...(novos === true ? { ...extras, ...regiao } : novos === "meio" ? { ...extrasMeio, ...regiao } : {}), criadoEm: fb.serverTimestamp() });
    return r;
  });
  let ref, semNovos = false, meio = false;
  try { ref = await gravar(true); }
  catch (e0) {
    if (e0?.code !== "permission-denied") throw e0;
    if (!ctx.publico) try { ref = await gravar("meio"); meio = true; } catch (e) { if (e?.code !== "permission-denied") throw e; }
  }
  if (!ref) {
    // Regras antigas no servidor: publica sem os campos novos.
    if (!midias && !Object.keys(extras).length && !Object.keys(regiao).length) throw Object.assign(new Error("sem permissão"), { code: "permission-denied" });
    if (midias?.length > 4) throw amigavel("Mais de 4 fotos começam a funcionar quando as regras novas forem publicadas. Publique com até 4 por enquanto.");
    if (enquete) throw amigavel("Enquetes começam a funcionar quando as regras novas forem publicadas. Tire a enquete para publicar agora.");
    if (caixa) throw amigavel("A caixa de perguntas começa a funcionar quando as regras novas forem publicadas. Tire a caixa para publicar agora.");
    // Sem a regra o público iria para todos: não publica (a pessoa escolheu quem vê).
    if (ctx.publico) throw amigavel("O público da publicação começa a funcionar quando as regras novas forem publicadas. Volte para \"Todos\" para publicar agora.");
    ref = await gravar(false); semNovos = true;
  }
  if (enquete && !semNovos) registrarEnquete("d_" + ref.id, enquete);
  if (ctx.rascunhoId) fb.deleteDoc(fb.doc(fb.db, "rascunhos", eu.uid, "itens", ctx.rascunhoId)).catch(() => {});
  // Quem pode comentar vai junto na publicação; com as regras antigas, vai depois (como antes).
  if (semNovos && ajustes.quemComenta !== "todos") fb.updateDoc(ref, { quemComenta: ajustes.quemComenta }).catch(() => {});
  const post = { id: ref.id, autorId: eu.uid, nome: dados.nome, fotoPerfil: foto, texto: meio ? textoMeio : texto, mediaUrl, mediaTipo, ...(!semNovos && midias ? { midias } : {}), ...(semNovos ? {} : meio ? extrasMeio : extras), criadoEm: fb.Timestamp.now(), _meuNovo: true };
  lembrarMeuNovo(post);
  return { post, aviso: semNovos && (midias || Object.keys(extras).length) ? "Publicado. Várias fotos, hashtags, marcações e o local começam a funcionar quando as regras novas forem publicadas." : "" };
}
// Publicações que você acabou de fazer (nesta aba, por 30 min): o Diário mostra no topo em qualquer filtro (como no
// Instagram, que mostra a sua publicação em cima logo depois de publicar), até no "Seguindo".
const meusNovos = [];
function lembrarMeuNovo(p) { meusNovos.unshift(p); meusNovos.splice(3); }
export const minhasRecentes = () => meusNovos.filter((p) => Date.now() - (p.criadoEm?.toMillis?.() || 0) < 30 * 60e3);

// =====================================================
// Barra inferior da rede
// =====================================================
// Os 5 itens (Diário, Explorar, Comunidade, Mensagens, Perfil) vêm do barra-rede.js, o mesmo da página da Comunidade.
export function montarBarraRede(ativo) { montarBarra(ativo); }
export { marcarBarra };
export function pintarBarraRede() {
  const av = $("barraAvatar");
  if (av) pintarAvatar(av, dados.fotoPerfil, dados.nome);
  if (dados.nome) anotarAvatarBarra(dados.fotoPerfil, dados.nome);
}

// =====================================================
// Avisos (notificações): seguidores, pedidos do social, curtidas,
// comentários e mensagens. Alimenta o contador e a página de avisos.
// =====================================================
export const avisos = { seguidores: [], vinculos: [], curtidas: [], comentarios: [], respostas: [], reacoes: [], marcacoes: [], republicacoes: [], flash: [], enquetes: [], caixas: [], mensagens: [], reclamacoes: [], equipe: [], planos: [], chegou: [] }; // chegou: as fontes que já responderam (a lista só troca a cópia do aparelho quando todas vieram)
export let avisosVistosEm = 0;
const ouvintesAvisos = new Set();
export function aoMudarAvisos(fn) { ouvintesAvisos.add(fn); fn(avisos); }
function avisar() {
  const novos = contarNovos();
  const b = $("badgeAvisos");
  if (b) { b.hidden = !novos; b.textContent = novos > 99 ? "99+" : String(novos); }
  const bm = $("badgeMensagens");
  // Mensagens não lidas + respostas do suporte e avisos da equipe ainda não abertos.
  const nm = avisos.mensagens.reduce((t, c) => t + (c.n || 1), 0) + avisos.equipe.filter((x) => x.naoLida).length;
  if (bm) { bm.hidden = !nm; bm.textContent = nm > 99 ? "99+" : String(nm); }
  ouvintesAvisos.forEach((fn) => fn(avisos));
  if (donoDoSino) hubSino()?.publicar(window, avisos, avisosVistosEm);
}
export function contarNovos() {
  const t = (x) => x.quando > avisosVistosEm;
  // Preferências de notificação (usuarios.prefNotif): categoria desligada não conta no sino.
  const on = (c) => (dados.prefNotif || {})[c] !== false;
  const n = (c, l) => (on(c) ? l : 0);
  return n("seguidores", avisos.seguidores.filter(t).length) + n("social", avisos.vinculos.filter((v) => v.pendente || t(v)).length)
    + n("publicacoes", avisos.curtidas.filter(t).length + avisos.comentarios.filter(t).length + avisos.respostas.filter(t).length + avisos.marcacoes.filter(t).length + avisos.republicacoes.filter(t).length + avisos.flash.filter(t).length)
    + n("enquetes", avisos.enquetes.filter(t).length)
    + n("negocios", avisos.reclamacoes.filter(t).length + avisos.planos.filter(t).length)
    + avisos.equipe.filter((x) => x.naoLida && t(x)).length;
}
// Preferências mudaram (painel do sino ou página de notificações): refaz o número.
addEventListener("hf:prefs-notif", (e) => { dados.prefNotif = e.detail || {}; if (eu) avisar(); });
// O painel de notificações (painel-avisos.js) marcou tudo como visto: zera o contador desta página.
addEventListener("hf:avisos-vistos", () => { avisosVistosEm = Date.now(); if (eu) avisar(); });
export function marcarAvisosVistos() {
  avisosVistosEm = Date.now();
  try { localStorage.setItem("hf-sino-" + eu.uid, JSON.stringify({ n: 0, visto: Date.now(), em: Date.now() })); } catch {} // o sino do topo fica zerado
  fb.setDoc(refUsuario, { notificacoesVistasEm: fb.serverTimestamp() }, { merge: true }).catch(() => {});
  hubSino()?.marcarVistos(avisosVistosEm);
  avisar();
}
const TIPOS_VINCULO = { duo: "Duo", namoro: "Namorado(a)", casamento: "Cônjuge", melhor_amigo: "Melhor amigo(a)", amigo: "Amigo(a)", irmao: "Irmão(ã)", pai_mae: "Pai/Mãe", filho: "Filho(a)", primo: "Primo(a)", tio: "Tio(a)", sobrinho: "Sobrinho(a)", avo: "Avô/Avó", neto: "Neto(a)", parceiro: "Parceiro(a) de trabalho" };
export const rotuloVinculo = (t) => TIPOS_VINCULO[t] || "Vínculo";
let avisosLigados = false;
let recarregarSoltos = null;
// Notificações: seguidores, estrelas, comentários, social, reclamações e suporte já chegam ao vivo; o "puxar" relê só o
// que não é ao vivo (plano, enquetes que terminaram e contagens do Flash). Nas abas da rede que só recebem, não lê nada.
export const atualizarAvisos = () => (recarregarSoltos ? recarregarSoltos() : Promise.resolve());
// Dentro da rede numa página só (rede.html), só uma aba ouve o sino e repassa para as outras (rede-app.js S.sino).
const hubSino = () => casca()?.sino || null;
let donoDoSino = false;
export function ouvirAvisos(opc = {}) {
  if (avisosLigados) return;
  avisosLigados = true;
  avisosVistosEm = ms(dados.notificacoesVistasEm);
  const hub = hubSino();
  if (hub && hub.temDono()) {
    hub.assinar(window, {
      receber: (est, vistos) => { window.__hfSinoRecebido = (window.__hfSinoRecebido || 0) + 1; for (const k of Object.keys(avisos)) avisos[k] = Array.isArray(est[k]) ? est[k] : []; avisosVistosEm = Math.max(avisosVistosEm, vistos || 0); avisar(); },
      aoVistos: (t) => { avisosVistosEm = Math.max(avisosVistosEm, t); avisar(); },
      assumir: () => ligarAvisos(opc),
    });
    addEventListener("pagehide", () => hub.largar(window));
    return;
  }
  ligarAvisos(opc);
}
function ligarAvisos({ notificarNovos = true } = {}) {
  const hub = hubSino();
  if (hub) {
    hub.virarDono(window); donoDoSino = true; window.__hfSinoDono = true;
    addEventListener("pagehide", () => hub.largar(window));
    addEventListener("hf:sino-vistos", (e) => { avisosVistosEm = Math.max(avisosVistosEm, e.detail || 0); avisar(); });
  }
  const perfilDe = async (uid) => { const p = await obterPerfil(uid); return { nome: p.nome || "Usuário", foto: p.fotoPerfil || "" }; };
  const ok = (uid) => uid && uid !== eu.uid && !escondido(uid) && !restritos.has(uid);
  // Cada fonte traz só as 30 mais novas (sino-fontes.js; sem o índice, a consulta de antes).
  const F = fontesDoSino(fb, eu.uid);
  const chegou = (k) => { if (!avisos.chegou.includes(k)) avisos.chegou = [...avisos.chegou, k]; };
  const tratador = (tratar, k) => {
    let primeira = true;
    return async (snap) => {
      const antes = new Set();
      if (!primeira) snap.docChanges().filter((c) => c.type === "added" && !c.doc.metadata.hasPendingWrites).forEach((c) => antes.add(c.doc.id));
      await tratar(snap, primeira ? null : antes);
      primeira = false; chegou(k);
      avisar();
    };
  };
  const erro = (k) => (e) => { console.warn("Avisos indisponíveis:", e); chegou(k); avisar(); };
  const ouvir = (fonte, tratar) => ouvirFonte(fb, fb.db, F[fonte], tratador(tratar, fonte), erro(fonte));
  const ouvirQ = (q, tratar) => fb.onSnapshot(q, tratador(tratar, "vinculos"), erro("vinculos"));
  // Seguidores
  ouvir("seguidores", async (snap, novos) => {
    const l = await Promise.all(snap.docs.map(async (d) => ({ id: d.id, uid: d.data().seguidorId, quando: ms(d.data().criadoEm), ...(await perfilDe(d.data().seguidorId)) })));
    avisos.seguidores = l.filter((x) => ok(x.uid));
    if (novos && notificarNovos) avisos.seguidores.filter((x) => novos.has(x.id)).forEach((x) => notificar("Novo seguidor", `${x.nome} começou a seguir você`, () => ganchos.abrirPerfil(x.uid)));
  });
  // Curtidas nas minhas publicações
  ouvir("curtidas", async (snap, novos) => {
    const l = await Promise.all(snap.docs.filter((d) => Number(d.data().nota) > 0).map(async (d) => ({ id: d.id, uid: d.data().uid, postId: d.data().postId, nota: Number(d.data().nota), quando: Math.max(ms(d.data().criadoEm), ms(d.data().atualizadoEm)), ...(await perfilDe(d.data().uid)) })));
    avisos.curtidas = l.filter((x) => ok(x.uid));
    if (novos && notificarNovos) avisos.curtidas.filter((x) => novos.has(x.id)).forEach((x) => notificar("Nova curtida", `${x.nome} curtiu a sua publicação`, () => { irPagina("notificacoes.html"); }));
  });
  // Comentários nas minhas publicações
  ouvir("comentarios", async (snap, novos) => {
    avisos.comentarios = snap.docs.map((d) => { const c = d.data({ serverTimestamps: "estimate" }); return { id: d.id, uid: c.autorId, postId: c.postId, texto: c.texto, nome: c.nome || "Usuário", foto: c.foto || "", quando: ms(c.criadoEm) }; }).filter((x) => ok(x.uid));
    if (novos && notificarNovos) avisos.comentarios.filter((x) => novos.has(x.id)).forEach((x) => notificar("Novo comentário", `${x.nome}: ${x.texto}`, () => { irPagina("notificacoes.html"); }));
  });
  // (Reações nos seus comentários saíram do sino: aparecem no próprio comentário.)
  // Publicações em que me marcaram
  ouvir("marcacoes", async (snap, novos) => {
    const l = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).filter((p) => (p.agendadoPara?.toMillis?.() ?? 0) <= Date.now());
    avisos.marcacoes = (await Promise.all(l.map(async (p) => ({ id: p.id, uid: p.autorId, postId: p.id, quando: ms(p.criadoEm), ...(await perfilDe(p.autorId)) })))).filter((x) => ok(x.uid));
    if (novos && notificarNovos) avisos.marcacoes.filter((x) => novos.has(x.id)).forEach((x) => notificar("Marcaram você", `${x.nome} marcou você numa publicação`, () => { irPagina("notificacoes.html"); }));
  });
  // Quem republicou as minhas publicações
  ouvir("republicacoes", async (snap, novos) => {
    const l = await Promise.all(snap.docs.map(async (d) => { const r = d.data({ serverTimestamps: "estimate" }); return { id: d.id, uid: r.uid, postId: r.postId, quando: ms(r.criadoEm), ...(await perfilDe(r.uid)) }; }));
    avisos.republicacoes = l.filter((x) => ok(x.uid));
    if (novos && notificarNovos) avisos.republicacoes.filter((x) => novos.has(x.id)).forEach((x) => notificar("Republicaram você", `${x.nome} republicou sua publicação`, () => { irPagina("notificacoes.html"); }));
  });
  // Respostas aos meus comentários (em qualquer publicação)
  ouvir("respostas", async (snap, novos) => {
    avisos.respostas = snap.docs.map((d) => { const c = d.data({ serverTimestamps: "estimate" }); return { id: d.id, uid: c.autorId, postId: c.postId, texto: c.texto, nome: c.nome || "Usuário", foto: c.foto || "", quando: ms(c.criadoEm) }; }).filter((x) => ok(x.uid));
    if (novos && notificarNovos) avisos.respostas.filter((x) => novos.has(x.id)).forEach((x) => notificar("Nova resposta", `${x.nome}: ${x.texto}`, () => { irPagina("notificacoes.html"); }));
  });
  // Pedidos do social (recebidos) e pedidos aceitos (enviados por mim)
  ouvirQ(fb.query(fb.collection(fb.db, "vinculos"), fb.where("participantes", "array-contains", eu.uid), fb.limit(60)), async (snap, novos) => {
    const rel = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).map((v) => {
      const outro = (v.participantes || []).find((x) => x !== eu.uid);
      return { ...v, outro, pendente: v.status !== "aceito" };
    }).filter((v) => !escondido(v.outro) && ((v.pendente && v.para === eu.uid) || (!v.pendente && v.de === eu.uid)));
    avisos.vinculos = await Promise.all(rel.map(async (v) => ({
      id: v.id, uid: v.outro, pendente: v.pendente, tipoParaMim: v.pendente ? v.tipoPara : v.tipoDe,
      quando: ms(v.pendente ? v.criadoEm : v.aceitoEm), ...(await perfilDe(v.outro))
    })));
    if (novos && notificarNovos) avisos.vinculos.filter((x) => novos.has(x.id) && x.pendente).forEach((x) => notificar("Novo pedido no social", `${x.nome} quer adicionar você como ${rotuloVinculo(x.tipoParaMim).toLowerCase()}`, () => { irPagina("notificacoes.html"); }));
  });
  // Reclamações: recebidas, respondidas e resolvidas.
  // Só avisa o que acontecer DEPOIS que a página abriu e ainda não foi visto, uma vez cada.
  // (As respostas chegam um pouco depois da primeira leitura; sem essa regra, as antigas
  // pareciam novas e o aviso voltava a cada página aberta.)
  const abertaEm = Date.now();
  const recAvisadas = new Set();
  ouvirReclamacoes(fb, fb.db, eu.uid, (itens) => {
    // Avaliação boa do negócio saiu do sino (fica no Meus negócios); avaliação de você como cliente continua.
    chegou("reclamacoes"); avisos.reclamacoes = itens.filter((x) => (!x.uid || !escondido(x.uid)) && !(x.tipo === "avaliacao" && !x.cliente));
    if (notificarNovos) avisos.reclamacoes
      .filter((x) => x.quando > abertaEm && x.quando > avisosVistosEm && !recAvisadas.has(x.id + ":" + x.quando))
      .forEach((x) => {
        recAvisadas.add(x.id + ":" + x.quando);
        notificar(x.tipo === "avaliacao" ? "Nova avaliação" : x.tipo === "reclamacao" ? "Nova reclamação" : x.tipo === "reclamacao-resp" ? "Reclamação respondida" : "Reclamação resolvida",
          `${x.nome} ${TEXTO_RECLAMACAO[x.tipo](x)}`, () => { irPagina(linkReclamacao(x, eu.uid)); });
      });
    avisar();
  });
  // Plano do negócio perto de vencer ou vencido há pouco (uma leitura, guardada 10 min).
  avisoPlano(fb, eu.uid).then((x) => { avisos.planos = x ? [x] : []; avisar(); }).catch(() => {});
  // Flash: contagens regressivas que terminaram (as estrelas e reações ficam na Atividade do flash)
  lerReacoesFlash(fb, fb.db, eu.uid).then(async (l) => { avisos.flash = (await Promise.all(l.map(async (x) => ({ ...x, ...(await perfilDe(x.uid)) })))).filter((x) => ok(x.uid)); avisar(); }).catch(() => {});
  // Avisos da equipe e respostas do suporte (Suporte Help Floripa)
  let primeiraEquipe = true;
  const equipeAvisadas = new Set();
  ouvirItensEquipe(fb, fb.db, eu.uid, (itens) => {
    if (!primeiraEquipe && notificarNovos) itens.filter((x) => x.naoLida && x.quando > avisosVistosEm && !equipeAvisadas.has(x.id + ":" + x.quando)).forEach((x) => {
      notificar(x.tipo === "aviso" ? "Aviso da equipe Help Floripa" : "Suporte Help Floripa", x.tipo === "aviso" ? x.titulo : `${TEXTO_EQUIPE(x)}: ${x.detalhe}`, () => { irPagina(linkEquipe(x)); });
    });
    itens.forEach((x) => equipeAvisadas.add(x.id + ":" + x.quando));
    primeiraEquipe = false;
    chegou("equipe"); avisos.equipe = itens;
    avisar();
  });
  // (Respostas da caixa de perguntas saíram do sino: ficam na própria caixa, com "N novas".)
  // Enquetes que terminaram (minhas e em que votei): confere ao abrir e a cada 3 min.
  const enqAvisadas = (() => { try { return new Set(JSON.parse(localStorage.getItem("hf-enq-avisadas") || "[]")); } catch { return new Set(); } })();
  const lerEnquetes = async () => {
    const l = await enquetesEncerradas(fb, fb.db, eu.uid, dados).catch(() => []);
    avisos.enquetes = (await Promise.all(l.map(async (x) => ({ ...x, ...(x.souAutor ? { nome: "Sua enquete", foto: dados.fotoPerfil || "" } : await perfilDe(x.uid)) })))).filter((x) => x.souAutor || ok(x.uid));
    if (notificarNovos) avisos.enquetes.filter((x) => x.quando > avisosVistosEm && !enqAvisadas.has(x.id)).forEach((x) => {
      enqAvisadas.add(x.id);
      const t = textoEnqueteFim(x);
      notificar(x.souAutor ? "Sua enquete terminou" : "Enquete encerrada", t.detalhe, () => { irPagina(`notificacoes.html?enquete=${encodeURIComponent(x.alvo)}`); });
    });
    chegou("enquetes"); avisos.enquetes.forEach((x) => enqAvisadas.add(x.id));
    try { localStorage.setItem("hf-enq-avisadas", JSON.stringify([...enqAvisadas].slice(-200))); } catch {}
    avisar();
  };
  lerEnquetes();
  setInterval(lerEnquetes, 3 * 60000);
  // Puxar para atualizar nas Notificações: o resto já chega ao vivo; só estes três são lidos de vez em quando.
  recarregarSoltos = () => Promise.all([
    avisoPlano(fb, eu.uid).then((x) => { avisos.planos = x ? [x] : []; }).catch(() => {}),
    lerReacoesFlash(fb, fb.db, eu.uid).then(async (l) => { avisos.flash = (await Promise.all(l.map(async (x) => ({ ...x, ...(await perfilDe(x.uid)) })))).filter((x) => ok(x.uid)); }).catch(() => {}),
    lerEnquetes(),
  ]).then(() => avisar());
  // Mensagens não lidas
  const vistas = new Map();
  let primeiraConv = true, vezConv = 0;
  fb.onSnapshot(fb.query(fb.collection(fb.db, "conversas"), fb.where("participantes", "array-contains", eu.uid), fb.limit(300)), { includeMetadataChanges: true }, async (snap) => {
    // A cópia do aparelho chega antes da resposta do servidor: o que veio com a página fechada não é aviso novo.
    const semAviso = primeiraConv;
    if (!snap.metadata.fromCache) primeiraConv = false;
    if (vezConv && !snap.docChanges().length) return; // só mudou o estado da conexão
    const minhaVez = ++vezConv;
    const lista = await Promise.all(snap.docs.map(async (d) => {
      const c = d.data({ serverTimestamps: "estimate" });
      const outro = (c.participantes || []).find((x) => x !== eu.uid);
      const lido = Math.max(ms(c.lidoEm?.[eu.uid]), ms(c.vistoEm?.[eu.uid]), ms(c.ocultaPara?.[eu.uid]));
      const naoLida = ok(outro) && !!c.ultimaMensagemRemetenteId && c.ultimaMensagemRemetenteId !== eu.uid && ms(c.atualizadoEm) > lido && !(c.pedido?.status === "pendente" && c.pedido.de !== eu.uid);
      // Quantas mensagens novas (o número das Mensagens e "enviou 26 mensagens" no sino).
      if (ok(outro)) marcarEntregue(fb, fb.db, eu.uid, { id: d.id, ...c });
      const n = naoLida ? await contarNovas(fb, fb.db, eu.uid, { id: d.id, ...c }) : 0;
      return { id: d.id, uid: outro, ultimaMensagem: c.ultimaMensagem || "", quando: ms(c.atualizadoEm), naoLida, n, silenciada: !!c.silenciadaPara?.[eu.uid], ...(naoLida ? await perfilDe(outro) : {}) };
    }));
    if (minhaVez !== vezConv) return; // já chegou uma lista mais nova
    lista.forEach((c) => {
      const antes = vistas.get(c.id);
      if (!semAviso && notificarNovos && c.naoLida && !c.silenciada && (antes === undefined || c.quando > antes)) notificar(`Mensagem de ${c.nome}`, c.ultimaMensagem, () => { irPagina(`mensagens.html?conversa=${encodeURIComponent(c.id)}`); }, `mensagens.html?conversa=${encodeURIComponent(c.id)}`);
      vistas.set(c.id, c.quando);
    });
    sincronizarMensagens(fb, fb.db, eu.uid, lista.filter((c) => ok(c.uid)).map((c) => ({ id: c.id, quando: c.quando })));
    avisos.mensagens = lista.filter((c) => c.naoLida);
    avisar();
  }, (e) => console.warn("Mensagens indisponíveis:", e));
}

// =====================================================
// Presença (online / visto por último nas mensagens)
// =====================================================
export function marcarPresenca() {
  if (!eu || document.hidden) return;
  fb.setDoc(fb.doc(fb.db, "perfis_publicos", eu.uid), { uid: eu.uid, ultimoAcesso: config.mostrarOnline === false ? null : fb.serverTimestamp() }, { merge: true }).catch(() => {});
}
// O sinal de tempos em tempos é o do presenca.js (firebase.js), um só para todas as páginas. Aqui, só ao mudar a configuração.

export { editarImagem, conferirEmail, emailPendente, MSG_EMAIL, confirmarHF };

// Topo de app com "voltar" (Configurações, Notificações): volta para a página anterior do site; sem ela, segue o link.
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[data-voltar]");
  if (!a || e.defaultPrevented) return;
  let doSite = false;
  try { const r = new URL(document.referrer); doSite = r.origin === location.origin && !/\/(login|cadastre-se|conta|verificar-email)\.html$/.test(r.pathname); } catch {} // do login: voltar cairia nele de novo
  if (doSite && history.length > 1) { e.preventDefault(); history.back(); }
});
