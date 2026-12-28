// =====================================================
// Vitrine de negócios do Help Floripa
// Na página:  <script type="module" src="vitrine.js?tipo=servicos"></script>
// Tipos: servicos | delivery | lojinha | imoveis | saude | automotivo
// Negócios: coleção "negocios" (um perfil de cada tipo por pessoa).
// Imóveis:  coleção "anuncios" (vários imóveis por pessoa).
// Links diretos: pagina.html?negocio=ID  ·  imoveis.html?anuncio=ID
// =====================================================

import { valorBR } from "./valor-br.js?v=1"; // vírgula ou ponto nos centavos
import { confirmarHF } from "./confirmar.js?v=32";
import { respostaDoPerfil } from "./servidor.js?v=8";
import { relogioDe } from "./fuso.js?v=1";
import { garantirConversa } from "./conversa-acesso.js?v=8";
import { buscarNoServidor } from "./busca.js?v=1";
import { fotoSegura, conferirEmail, emailPendente, mostrarAvisoEmail, MSG_EMAIL } from "./seguranca.js?v=8";
import { estrelas, pintarEstrelas, lerResumo, lerResumos, abrirDetalhamento, media, avaliarNegocio } from "./avaliacoes.js?v=34";
import { abrirQueixa } from "./queixas.js?v=56";
import { docComValidade, docsComValidade, docsPorIds, esquecer } from "./leituras.js?v=9";
import { lerCopia, guardarCopia, textoDaCopia } from "./copia-lista.js?v=1";
import { anelNegocio, esquecerFlashesNegocio } from "./flash-negocio.js?v=32";
import { ligarPuxar } from "./puxar-atualizar.js?v=29";
import { prepararAoTocar, escolherVitrine } from "./deslizar-flash.js?v=30";
import { ligarTopoQueSome } from "./barra-rede.js?v=38"; // topo e barra de baixo acompanham o dedo, como na rede
import { ligarQuadro, casca } from "./quadro-rede.js?v=6"; // a barra leva direto para a rede (rede.html)
ligarTopoQueSome(); ligarQuadro();
// A classe desta página fica à vista nas abas (Saúde e Automotivo começavam fora da tela).
{ const a = document.querySelector(".classes [aria-current=page]"), n = a?.closest(".classes"); if (n) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }
import { fundoSuave } from "./fotos-suaves.js?v=1"; // fotos dos cartões entram suaves (o brilho fica até a foto chegar)
import { camposEndereco, textoCidade, cidadesDe, NOME_UF, semAcento, cidadePorCodigo } from "./endereco.js?v=1";
import { comoChegar } from "./como-chegar.js?v=16";
import { posicaoDe, minhaPosicao, comDistancia, textoDistancia, pedirLocalizacao, rotuloPosicao, esquecerPosicao, posicaoGuardada } from "./perto.js?v=3";
import { lerLocal, salvarLocal, marcarManual, escolherLocal, atualizarPeloGps, aoMudarLocal, escolhaManual } from "./local-escolhido.js?v=3";
import { lerPlano, nivelPlano, seloPlano, nomePlano, negocioPausado, mostraSelo, classePlano, LIMITES_GRATIS, guardarPlano } from "./planos-base.js?v=18";
import { estaOnline } from "./presenca.js?v=2";
import { ordenarJusto, relevancia } from "./relevancia.js?v=5";
import { porCapa, capaDaArea, categoriaDaCapa } from "./capa-tipo.js?v=1";
import { PROFISSOES_SAUDE, CATEGORIAS_SAUDE, SITE_CONSELHO, MODALIDADES_SAUDE, PUBLICO_SAUDE, PUBLICO_VET, nomeProfissao, conselhoDe, ehVet, textoRegistro, textoValor, AVISO_EMERGENCIA, AVISO_REGISTRO } from "./saude-dados.js?v=1";
import { usarEstat, registrarVisita, registrarAcao, registrarItem, chaveItem as chaveEstat, chaveAnuncio } from "./estat-negocio.js?v=2";
// Plano de quem anuncia: todo plano pago tem o selo e os espaços de destaque (1 a cada 5: Premium, depois Pro e Plus).
const planosDonos = new Map();
const nivelDe = (n) => nivelPlano(planosDonos.get(n?.donoId));
// Sem plano: só o perfil principal do dono aparece (planos-base.js). Anúncios seguem o perfil Imóveis do dono.
const principalImoveis = new Map(); // donoId -> tipo principal (lido do perfil Imóveis)
// Perfil grátis (dono sem plano ativo): até 3 itens, 1 foto, sem capa, sem links e sem promoção; pedidos,
// orçamentos e agendamentos só pelo chat e WhatsApp. O resto continua guardado e volta quando a pessoa assina.
function versaoGratis(n) {
  return { ...n, itens: (n.itens || []).filter((i) => i?.nome).slice(0, LIMITES_GRATIS.itens), fotos: (n.fotos || []).slice(0, LIMITES_GRATIS.fotos), capa: "", instagram: "", site: "", promocao: null, _gratis: true };
}
const comLimites = (n) => (n && !n._gratis && n.tipo !== "imovel" && planosDonos.has(n.donoId) && !nivelPlano(planosDonos.get(n.donoId)) ? versaoGratis(n) : n);
const pausadoNaVitrine = (x) => x?.donoId !== eu?.uid && negocioPausado(x?.tipo === "imovel" ? { tipo: "imovel", principal: principalImoveis.get(x.donoId) ?? negociosImoveis.get(x.donoId)?.principal } : x, planosDonos.get(x?.donoId));
// Nível do plano (Premium 3 > Pro 2 > Plus 1). A ordem padrão é a justa (relevancia.js); proPrimeiro fica para os empates.
const destaqueDe = (n) => nivelDe(n);
const proPrimeiro = (f) => (a, b) => (destaqueDe(b.n || b) - destaqueDe(a.n || a)) || f(a, b);

const PARAMS = new URL(import.meta.url).searchParams;
const TIPO_PAGINA = PARAMS.get("tipo");
const TIPO = TIPO_PAGINA || "servicos";

export const CORES_TIPO = { servicos: "#00adee", delivery: "#ff7a1a", lojinha: "#b066ff", imoveis: "#2fbf71", saude: "#0fb5a6", automotivo: "#f5b301", comunidade: "#e5487f" };
export const NOMES_TIPO = { servicos: "Freelances", delivery: "Delivery", lojinha: "Lojinha", imoveis: "Imóveis", saude: "Saúde", automotivo: "Automotivo", comunidade: "Comunidade" };
export const PAGINA_TIPO = { servicos: "servicos.html", delivery: "delivery.html", lojinha: "shopping.html", imoveis: "imoveis.html", saude: "saude.html", automotivo: "automotivo.html", comunidade: "comunidade.html" };
// Áreas de atuação dos Freelances, em grupos. [nome, palavras que a busca também encontra].
// As chaves antigas (limpeza, reformas, beleza, transporte, pets, outros) continuam valendo.
export const GRUPOS_SERV = [
  { nome: "Casa e reparos", areas: {
    limpeza: ["Limpeza e faxina", "faxina diarista faxineira passadeira limpeza pos obra higienizacao sofa"],
    reformas: ["Reformas e obras", "pedreiro obra azulejo piso gesso drywall construcao telhado"],
    eletrica: ["Eletricista", "eletrica tomada chuveiro disjuntor instalacao iluminacao"],
    hidraulica: ["Encanador", "hidraulica vazamento desentupimento caixa d agua torneira"],
    pintura: ["Pintura", "pintor parede textura grafiato"],
    montagem: ["Montagem de móveis", "montador marceneiro marcenaria moveis planejados"],
    marido: ["Marido de aluguel", "pequenos reparos consertos gerais instalacoes"],
    jardim: ["Jardinagem e piscina", "jardineiro paisagismo poda grama piscineiro"],
    climatizacao: ["Ar-condicionado", "refrigeracao climatizacao instalacao limpeza de ar"],
    eletro: ["Conserto de eletrodomésticos", "maquina de lavar geladeira fogao microondas tecnico"]
  } },
  { nome: "Beleza e bem-estar", areas: {
    beleza: ["Beleza e estética", "cabeleireiro cabelo manicure unha maquiagem sobrancelha barbeiro depilacao cilios estetica saude"],
    saude: ["Saúde e terapias", "massagem fisioterapia psicologo nutricionista enfermagem terapeuta"],
    fitness: ["Personal e esportes", "personal trainer academia yoga pilates treino"]
  } },
  { nome: "Aulas e cursos", areas: {
    aulas: ["Aulas particulares", "reforco escolar professor matematica vestibular enem"],
    idiomas: ["Idiomas", "ingles espanhol frances traducao professor de idioma"],
    musica: ["Música", "pianista piano violao guitarra musico banda cantor aula de musica"]
  } },
  { nome: "Eventos e arte", areas: {
    fotografia: ["Foto e vídeo", "fotografo fotografia filmagem video drone ensaio"],
    eventos: ["Festas e eventos", "decoracao garcom recreacao dj animador cerimonial"],
    culinaria: ["Culinária e buffet", "cozinheira chef buffet bolo doces confeitaria salgados marmita"],
    costura: ["Costura e artesanato", "costureira ajustes bainha artesanato croche"]
  } },
  { nome: "Transporte", areas: {
    transporte: ["Motorista e transporte", "motorista transporte van escolar transfer viagem"],
    mudancas: ["Mudanças e fretes", "mudanca frete carreto caminhao"],
    entregas: ["Entregas e motoboy", "motoboy entregador entrega rapida"]
  } },
  { nome: "Cuidados e pets", areas: {
    pets: ["Pets", "banho e tosa passeador adestrador pet sitter cachorro gato veterinario"],
    baba: ["Babá", "baba cuidadora de criancas"],
    idosos: ["Cuidador de idosos", "cuidadora acompanhante idoso"]
  } },
  { nome: "Tecnologia e escritório", areas: {
    tecnologia: ["Informática e celular", "computador notebook formatacao conserto de celular tecnico de informatica"],
    digital: ["Design e marketing", "designer logo social media sites programacao marketing digital"],
    consultoria: ["Contabilidade e consultoria", "contador mei imposto de renda advogado consultor"]
  } }
];
const AREAS_SERV = Object.assign({}, ...GRUPOS_SERV.map((g) => g.areas));
export const PALAVRAS_SERV = Object.fromEntries(Object.entries(AREAS_SERV).map(([k, [, p]]) => [k, p]));
// Automotivo: oficinas, auto elétrica, peças... (uma categoria por perfil, "Outra (escrever)" vira filtro próprio).
// [nome, palavras que a busca também encontra]
export const AREAS_AUTO = {
  mecanica: ["Oficina mecânica", "mecanico oficina revisao troca de oleo freio embreagem suspensao motor injecao"],
  eletrica: ["Auto elétrica", "eletrica bateria alternador motor de arranque farol lampada som alarme injecao eletronica"],
  funilaria: ["Funilaria e pintura", "funileiro lanternagem pintura amassado martelinho de ouro polimento"],
  pneus: ["Pneus e alinhamento", "borracharia pneu alinhamento balanceamento geometria estepe"],
  lavagem: ["Lava-jato e estética", "lavagem lava car estetica automotiva polimento higienizacao vitrificacao enceramento"],
  guincho: ["Guincho e socorro", "reboque socorro mecanico pane chupeta pane seca plataforma"],
  pecas: ["Peças e acessórios", "autopecas pecas acessorios oleo filtro bateria pastilha"],
  arcondicionado: ["Ar-condicionado", "ar condicionado automotivo gas higienizacao compressor"],
  vidros: ["Vidros, películas e chaves", "vidraceiro parabrisa insulfilm pelicula chaveiro chave codificada"],
  som: ["Som e multimídia", "som automotivo multimidia alarme rastreador camera de re"],
  motos: ["Motos", "moto motocicleta oficina de moto pecas de moto"],
  revenda: ["Compra e venda de veículos", "revenda seminovos usados carro a venda concessionaria"],
  aluguel: ["Aluguel de veículos", "locadora aluguel de carro locacao"],
  despachante: ["Despachante e vistoria", "despachante vistoria transferencia licenciamento detran documento"],
  autoescola: ["Autoescola", "cfc habilitacao cnh aulas de direcao instrutor"]
};
export const CATEGORIAS_AUTO = { ...Object.fromEntries(Object.entries(AREAS_AUTO).map(([k, [nome]]) => [k, nome])), outros: "Outros" };
export const PALAVRAS_AUTO = Object.fromEntries(Object.entries(AREAS_AUTO).map(([k, [, p]]) => [k, p]));
// Automotivo funciona como os Freelances: serviços com preço, "a partir de" e pedido de orçamento.
export const comOrcamento = (t) => t === "servicos" || t === "automotivo";
export const CATEGORIAS = {
  servicos: { ...Object.fromEntries(Object.entries(AREAS_SERV).map(([k, [nome]]) => [k, nome])), outros: "Outros" },
  delivery: { hamburguer: "Hambúrguer", pizza: "Pizza", sushi: "Sushi", doces: "Doces", bebidas: "Bebidas", outros: "Outros" },
  lojinha: { roupas: "Moda e roupas", calcados: "Calçados", acessorios: "Acessórios", beleza: "Beleza", eletronicos: "Eletrônicos", casa: "Casa e decoração", mercado: "Mercado", artesanato: "Artesanato", infantil: "Infantil", esportes: "Esportes", outros: "Outros" },
  imoveis: { apartamento: "Apartamento", casa: "Casa", kitnet: "Kitnet", terreno: "Terreno", comercial: "Comercial", outros: "Outros" },
  saude: CATEGORIAS_SAUDE,
  automotivo: CATEGORIAS_AUTO
};
export const FINALIDADE = { aluguel: "Aluguel", venda: "Venda", temporada: "Temporada" };
// Opções usadas no formulário (usuarios.html) e na vitrine.
export const DIAS = { seg: "Seg", ter: "Ter", qua: "Qua", qui: "Qui", sex: "Sex", sab: "Sáb", dom: "Dom" };
export const PAGAMENTOS = { pix: "Pix", credito: "Crédito", debito: "Débito", dinheiro: "Dinheiro", vale: "Vale-refeição" };
export const UNIDADES_SERV = { fixo: "preço fixo", hora: "por hora", m2: "por m²", diaria: "por diária", visita: "por visita", km: "por km", combinar: "a combinar" };
// Automotivo: como atende e diferenciais próprios (mesmos campos `atendimento` e `diferenciais` dos Freelances).
export const MODOS_AUTO = { local: "Na oficina/loja", domicilio: "Vai até você", leva: "Busca e leva o carro" };
export const DIFERENCIAIS_AUTO = { urgencia: "Atendo emergências", orcamentoGratis: "Orçamento grátis", garantia: "Dou garantia", nota: "Emito nota fiscal", cartao: "Parcelo no cartão", agendamento: "Atendo com hora marcada" };
export const DIFERENCIAIS_SERV = { urgencia: "Atendo urgências", orcamentoGratis: "Orçamento grátis", garantia: "Dou garantia", nota: "Emito nota/recibo", material: "Levo o material" };
export const CONDICAO = { novo: "Novo", seminovo: "Seminovo", usado: "Usado" };
export const SECOES_CARDAPIO = ["Destaques", "Lanches", "Pizzas", "Pratos", "Porções", "Combos", "Bebidas", "Sobremesas"];
export const CARACT_IMOVEL = { piscina: "Piscina", churrasqueira: "Churrasqueira", varanda: "Varanda / sacada", elevador: "Elevador", portaria: "Portaria 24h", academia: "Academia", salao: "Salão de festas", ar: "Ar-condicionado", servico: "Área de serviço", quintal: "Quintal", vistaMar: "Vista para o mar", internet: "Internet inclusa", acessivel: "Acessível" };
export const CONDICOES_IMOVEL = { caucao: "Caução", fiador: "Fiador", seguro: "Seguro-fiança", semFiador: "Sem fiador", financiamento: "Aceita financiamento", fgts: "Aceita FGTS", permuta: "Aceita permuta", pets: "Aceita pets" };
export const ANUNCIANTE = { proprietario: "Proprietário(a)", corretor: "Corretor(a)", imobiliaria: "Imobiliária" };
const TEXTOS = {
  servicos: { titulo: "Profissionais da <span>comunidade</span>", sub: "Autônomos de todo o Brasil.", criar: "Criar meu perfil de freelancer", vazio: "Nenhum profissional por aqui ainda" },
  delivery: { titulo: "Cardápios da <span>vizinhança</span>", sub: "Direto com quem faz.", criar: "Cadastrar meu delivery", vazio: "Nenhum delivery cadastrado ainda" },
  lojinha: { titulo: "Lojinhas <span>locais</span>", sub: "Produtos de quem vende perto de você.", criar: "Abrir minha lojinha", vazio: "Nenhuma lojinha aberta ainda" },
  imoveis: { titulo: "Imóveis <span>anunciados</span>", sub: "Direto com o anunciante.", criar: "Anunciar imóvel", vazio: "Nenhum imóvel anunciado ainda" },
  saude: { titulo: "Profissionais de <span>saúde</span>", sub: "Com o registro do conselho à vista.", criar: "Criar meu perfil de saúde", vazio: "Nenhum profissional de saúde por aqui ainda" },
  automotivo: { titulo: "Oficinas e serviços <span>automotivos</span>", sub: "Peça o orçamento pelo chat.", criar: "Criar meu perfil no Automotivo", vazio: "Ninguém do Automotivo por aqui ainda" }
};
const MODOS = { domicilio: "Vai até você", local: "No local", online: "Online" };
const TEXTO_CONTATO = { servicos: "Pedir orçamento", delivery: "Fazer pedido", lojinha: "Falar com a loja", imoveis: "Tenho interesse", saude: "Agendar consulta", automotivo: "Pedir orçamento" };

// ---------- utilitários ----------
// Fotos só do próprio site (seguranca.js): evita imagens de terceiros que rastreiam visitantes.
const urlSegura = (u) => fotoSegura(u);
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
export const moeda = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number(v) % 1 ? 2 : 0 }) : "");
const el = (tag, cls, texto) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; };
const ICONES = {
  chat: '<path d="M20.5 11.6c0 4.3-3.8 7.6-8.5 7.6-1.2 0-2.3-.2-3.3-.6L4 20l1.2-3.6c-1.1-1.3-1.7-3-1.7-4.8C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.6z"/>',
  whats: '<path d="M20.5 11.7a8.5 8.5 0 01-12.6 7.5L3.5 20.5l1.3-4.2A8.5 8.5 0 1120.5 11.7z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a4.5 4.5 0 01-2.4-2.4l.8-1-1-2z"/>',
  filtro: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  relogio: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>',
  moto: '<circle cx="6" cy="17" r="2.6"/><circle cx="18" cy="17" r="2.6"/><path d="M8.6 17h6.8M14 7h3l2.5 7.5M12 11h5M6 14.4L9 9h4"/>',
  sacola: '<path d="M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 016 0v2"/>',
  cama: '<path d="M3 18v-7h18v7M3 14h18M6 11V8h5v3"/>',
  banho: '<path d="M4 12h16v2a5 5 0 01-5 5H9a5 5 0 01-5-5zM6 12V6a2 2 0 014 0"/>',
  carro: '<path d="M5 16l1.5-5h11l1.5 5M4 16h16v3H4zM7 19v1M17 19v1"/>',
  area: '<path d="M4 4h16v16H4zM4 9h5V4M20 15h-5v5"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  foto: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  casa: '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 19z"/>',
  lapis: '<path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z"/>',
  cnh: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M14 10h4M14 13h3"/>',
  selo: '<path d="M12 3l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/>',
  avancar: '<path d="M9 5l7 7-7 7"/>',
  cartao: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  estrela: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  menos: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lixo: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>',
  site: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z"/>',
  rota: '<path d="M12 3l8.5 8.5L12 20l-8.5-8.5z"/><path d="M9.5 13v-2.5h5M13 8.5l1.5 2-1.5 2"/>',
  compartilhar: '<path d="M12 15V4M8 8l4-4 4 4M5 12v6.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V12"/>',
  cupom: '<path d="M4 7.5A1.5 1.5 0 015.5 6h13A1.5 1.5 0 0120 7.5V10a2 2 0 000 4v2.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 16.5V14a2 2 0 000-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  copiar: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5"/>',
  verificado: '<path d="M12 2.8l2.3 1.7 2.9.1.9 2.8 2.3 1.8-.9 2.8.9 2.8-2.3 1.8-.9 2.8-2.9.1L12 21.2l-2.3-1.7-2.9-.1-.9-2.8-2.3-1.8.9-2.8-.9-2.8 2.3-1.8.9-2.8 2.9-.1z"/><path d="M8.6 12.2l2.3 2.3 4.6-4.8"/>',
  saude: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  automotivo: '<path d="M5 13l1.6-4.4A2 2 0 018.5 7.3h7a2 2 0 011.9 1.3L19 13"/><rect x="3.5" y="13" width="17" height="4.5" rx="1.5"/><path d="M6.5 17.5v1.5M17.5 17.5v1.5M7 15.2h1.5M15.5 15.2H17"/>',
  guincho: '<path d="M3 16.5V11h7l2 3h4V8l4 5v3.5H3z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/><path d="M16 8L9 4M9 4v4"/>',
  online: '<rect x="3.5" y="5" width="17" height="11.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/><path d="M10.5 8.8v4.4l3.6-2.2z"/>',
  estetoscopio: '<path d="M6 3.5v5a4 4 0 008 0v-5"/><path d="M10 12.5v2.5a4.5 4.5 0 009 0v-2"/><circle cx="19" cy="11" r="2"/>',
  escudo: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
  // modos de exibição da lista
  "m-linhas": '<rect x="3" y="4.5" width="7.5" height="6" rx="1.5"/><rect x="12.5" y="4.5" width="7.5" height="6" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="6" rx="1.5"/><rect x="12.5" y="13.5" width="7.5" height="6" rx="1.5"/><path d="M22 6.5v2M22 15.5v2"/>',
  "m-1": '<rect x="3.5" y="4" width="17" height="6.5" rx="1.5"/><rect x="3.5" y="13.5" width="17" height="6.5" rx="1.5"/>',
  "m-2": '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  "m-3": '<rect x="3.5" y="3.5" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="3.5" width="4.5" height="4.5" rx="1"/><rect x="16" y="3.5" width="4.5" height="4.5" rx="1"/><rect x="3.5" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="16" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="3.5" y="16" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="16" width="4.5" height="4.5" rx="1"/><rect x="16" y="16" width="4.5" height="4.5" rx="1"/>'
};
function icone(nome, cls = "vi s") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("class", cls);
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONES[nome] || "";
  return s;
}
function avatar(foto, nome, cls = "vt-avatar") {
  const d = el("div", cls);
  const u = urlSegura(foto);
  if (u) { const i = document.createElement("img"); i.src = u; i.alt = ""; i.loading = "lazy"; i.onerror = () => { d.textContent = iniciais(nome); }; d.appendChild(i); }
  else d.textContent = iniciais(nome);
  return d;
}
function toast(t) {
  if (window.__hfTelaApp?.cobre()) { window.__hfTelaApp.aviso(t); return; } // tela do app por cima: o aviso daqui ficava escondido
  document.querySelectorAll(".vt-toast").forEach((x) => x.remove());
  const d = el("div", "vt-toast", String(t ?? "").replace(/(R\$|\d)\s+(?=\S)/g, "$1\u00a0"));
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3500);
}
function linkWhats(numeroBruto, texto, aoClicar = null) {
  const numero = String(numeroBruto || "").replace(/\D/g, "");
  if (numero.length < 10) return null;
  const a = el("a", "vt-btn whats");
  a.href = `https://wa.me/${numero.startsWith("55") ? numero : "55" + numero}?text=${encodeURIComponent(texto)}`;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.append(icone("whats"), document.createTextNode("WhatsApp"));
  a.addEventListener("click", (e) => { e.stopPropagation(); aoClicar?.(); });
  return a;
}
// Horário de cada dia (domingo a sábado): "HH:MM-HH:MM" ou "" (fechado). Vale para todos os tipos.
export const NOMES_DIA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const semanaDe = (n) => (Array.isArray(n?.semana) && n.semana.length === 7 && n.semana.some(Boolean) ? n.semana : null);
const faixaMin = (s) => { const r = /^(\d\d):(\d\d)-(\d\d):(\d\d)$/.exec(s || ""); return r ? [Number(r[1]) * 60 + Number(r[2]), Number(r[3]) * 60 + Number(r[4])] : null; };
const horaTxt = (s) => String(s || "").replace("-", " às ");
// Aberto agora e a próxima mudança ("fecha às 23:00", "abre amanhã às 11:00").
export function situacaoHorario(n, agora = relogioDe(ufDe(n))) {
  const sem = semanaDe(n);
  if (!sem) return null;
  const d = agora.getDay(), m = agora.getHours() * 60 + agora.getMinutes();
  const hoje = faixaMin(sem[d]), ontem = faixaMin(sem[(d + 6) % 7]);
  if (ontem && ontem[1] <= ontem[0] && m < ontem[1]) return { aberto: true, texto: `Fecha às ${sem[(d + 6) % 7].split("-")[1]}` };
  if (hoje && (hoje[1] > hoje[0] ? m >= hoje[0] && m < hoje[1] : m >= hoje[0])) return { aberto: true, texto: `Fecha às ${sem[d].split("-")[1]}` };
  if (hoje && m < hoje[0]) return { aberto: false, texto: `Abre hoje às ${sem[d].split("-")[0]}` };
  for (let i = 1; i <= 7; i++) {
    const k = (d + i) % 7;
    if (sem[k]) return { aberto: false, texto: `Abre ${i === 1 ? "amanhã" : NOMES_DIA[k].toLowerCase()} às ${sem[k].split("-")[0]}` };
  }
  return { aberto: false, texto: "Fechado" };
}
function abertoAgora(n) {
  const sit = situacaoHorario(n);
  if (sit) return sit.aberto;
  if (!n.horaAbre || !n.horaFecha) return null;
  const [ha, ma] = n.horaAbre.split(":").map(Number), [hf, mf] = n.horaFecha.split(":").map(Number);
  if ([ha, ma, hf, mf].some((x) => !Number.isFinite(x))) return null;
  const agora = relogioDe(ufDe(n)), m = agora.getHours() * 60 + agora.getMinutes(), a = ha * 60 + ma, f = hf * 60 + mf;
  if (Array.isArray(n.dias) && n.dias.length && !n.dias.includes(["dom", "seg", "ter", "qua", "qui", "sex", "sab"][agora.getDay()])) return false;
  return f > a ? m >= a && m < f : m >= a || m < f; // atravessa a meia-noite
}
// Áreas de atuação do profissional (aceita cadastro antigo com uma categoria só).
export const nomeCategoria = (n) => (n.categoria === "outros" && n.categoriaPersonalizada ? n.categoriaPersonalizada : CATEGORIAS[n.tipo]?.[n.categoria] || NOMES_TIPO[n.tipo]);
// Nome de uma categoria do perfil/anúncio: "outros" mostra o que a pessoa escreveu (Pianista, Chácara...).
export const nomeCat = (n, k) => (k === "outros" && n.categoriaPersonalizada ? n.categoriaPersonalizada : CATEGORIAS[n.tipo === "imovel" ? "imoveis" : n.tipo]?.[k] || k);
// Filtro/grupo de uma categoria: a personalizada vira "c:Nome" (um filtro só dela).
const chaveCat = (n, k) => (k === "outros" && n.categoriaPersonalizada ? "c:" + n.categoriaPersonalizada : k);
export const categoriasDe = (n) => (Array.isArray(n.categorias) && n.categorias.length ? n.categorias : n.categoria ? [n.categoria] : []);
const precoImovel = (a) => (moeda(a.preco) ? moeda(a.preco) + (a.finalidade === "aluguel" ? "/mês" : a.finalidade === "temporada" ? "/dia" : "") : "Consultar");
const tituloImovel = (a) => a.titulo || `${(a.categoria && nomeCat(a, a.categoria)) || "Imóvel"} para ${(FINALIDADE[a.finalidade] || "negociar").toLowerCase()}`;
const fotoPequena = (u) => { const s = urlSegura(u); return s && s.length < 220000 ? s : ""; };

// ---------- conversa com cartão do que o cliente quer ----------
export function cartaoDeNegocio(n) {
  const cats = categoriasDe(n).map((c) => CATEGORIAS[n.tipo]?.[c] && nomeCat(n, c)).filter(Boolean);
  return {
    tipo: n.tipo, titulo: n.nome || NOMES_TIPO[n.tipo],
    sub: n.tipo === "saude" ? [nomeProfissao(n.saude), textoRegistro(n.saude)].filter(Boolean).join(" · ") : [NOMES_TIPO[n.tipo], cats.slice(0, 2).join(", ")].filter(Boolean).join(" · "),
    preco: comOrcamento(n.tipo) && moeda(n.precoDesde) ? `a partir de ${moeda(n.precoDesde)}` : n.tipo === "saude" ? textoValor(n.saude, moeda) : "",
    foto: fotoPequena(n.foto) || fotoPequena((n.fotos || [])[0]),
    link: `${PAGINA_TIPO[n.tipo]}?negocio=${encodeURIComponent(n.id || "")}&de=mensagens`
  };
}
export function cartaoDeAnuncio(a) {
  return {
    tipo: "imoveis", titulo: tituloImovel(a),
    sub: [FINALIDADE[a.finalidade], [a.bairro, textoCidade(a)].filter(Boolean).join(", ")].filter(Boolean).join(" · "),
    preco: precoImovel(a), foto: fotoPequena((a.fotos || [])[0]),
    link: `imoveis.html?anuncio=${encodeURIComponent(a.id || "")}&de=mensagens`
  };
}
// Abre (ou cria) a conversa, marca o assunto e deixa o cartão pronto para ir junto na mensagem.
export async function prepararConversa(fbx, euX, uid, cartao) {
  if (!euX) { location.href = "login.html"; return; }
  if (uid === euX.uid) { toast("Esse é o seu próprio perfil."); return; }
  if (emailPendente(euX)) { mostrarAvisoEmail(euX); toast(MSG_EMAIL); return; }
  const ids = [euX.uid, uid].sort();
  const id = `${ids[0]}_${ids[1]}`;
  const contexto = cartao ? { tipo: cartao.tipo, titulo: cartao.titulo } : null;
  // Na rede social: a aba Mensagens abre já e confere lá (solicitação, só quem segue). Antes o botão esperava a internet calado e depois trocava a página
  // do Perfil pela do Mensagens, escondida atrás da tela do app: com a conexão lenta, tocar não fazia nada (vídeo do dono, 27/12/2026).
  const S = casca();
  if (S?.abrirConversa) {
    if (cartao) { try { sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId: id, cartao, contexto })); } catch {} }
    if (S.abrirConversa(id)) return;
  }
  try {
    // Cria a conversa (vira solicitação se a pessoa escolheu assim; negócio aberto fala direto).
    // Conversa que já existe: o assunto só muda quando o cartão for ENVIADO (mensagens-app.js). Antes, abrir e desistir já
    // mandava a conversa da outra pessoa para a aba Negócios.
    await garantirConversa(fbx, euX.uid, uid, { contexto, soAbrir: true });
    if (cartao) { try { sessionStorage.setItem("hf-cartao-pendente", JSON.stringify({ conversaId: id, cartao, contexto })); } catch {} }
    const url = `mensagens.html?conversa=${encodeURIComponent(id)}`;
    // Nas páginas do site a conversa abre na gaveta de mensagens (sem sair da página).
    if (window.hfAbrirChat) window.hfAbrirChat(url); else location.href = url;
  } catch (e) { toast(e?.code === "conversa-fechada" ? e.message : "Não foi possível abrir a conversa."); }
}

// ---------- carrinho (delivery e lojinha) ----------
// Fica no aparelho do cliente, um carrinho por negócio.
// Chave de cada linha: "índice:nome" e, se tiver, "|t=tamanho" e "|c=cor".
const chaveCarrinho = (n) => `hf-carrinho-${n.id || n.donoId + "_" + n.tipo}`;
const chaveItem = (i, idx, tam = "", cor = "") => `${idx}:${i.nome}` + (tam ? `|t=${tam}` : "") + (cor ? `|c=${cor}` : "");
function lerChave(n, chave) {
  const [base, ...vars] = String(chave).split("|");
  const p = base.indexOf(":");
  const idx = parseInt(base.slice(0, p), 10);
  const i = (n.itens || [])[idx];
  if (!i || i.nome !== base.slice(p + 1)) return null;
  const v = {};
  vars.forEach((x) => { const [k, ...r] = x.split("="); v[k] = r.join("="); });
  return { i, idx, tam: v.t || "", cor: v.c || "" };
}
function lerCarrinho(n) {
  try { const c = JSON.parse(localStorage.getItem(chaveCarrinho(n)) || "{}"); return c && typeof c === "object" ? c : {}; } catch { return {}; }
}
function gravarCarrinho(n, c) {
  try { if (Object.keys(c).length) localStorage.setItem(chaveCarrinho(n), JSON.stringify(c)); else localStorage.removeItem(chaveCarrinho(n)); } catch {}
}
function mudarCarrinho(n, chave, q) {
  const c = lerCarrinho(n);
  if (q > 0) c[chave] = q; else delete c[chave];
  gravarCarrinho(n, c);
}
const estoqueDe = (i) => (Number.isInteger(i.estoque) ? i.estoque : null);
const limiteItem = (i) => (estoqueDe(i) ?? 99);
// Quantas unidades ainda cabem nesta linha, somando as variações do mesmo produto.
function maxDaLinha(n, carrinho, chave) {
  const x = lerChave(n, chave);
  if (!x) return 0;
  const outras = Object.entries(carrinho).filter(([k]) => k !== chave && lerChave(n, k)?.idx === x.idx).reduce((s, [, q]) => s + q, 0);
  return Math.max(0, limiteItem(x.i) - outras);
}
const unidadesNoCarrinho = (n) => Object.entries(lerCarrinho(n)).filter(([k]) => lerChave(n, k)).reduce((s, [, q]) => s + q, 0);
function resumoPedido(n, carrinho, modo = "entrega") {
  const linhas = Object.entries(carrinho).map(([chave, q]) => {
    const x = lerChave(n, chave);
    if (!x || !(q > 0)) return null;
    const variacao = [x.tam, x.cor].filter(Boolean).join(", ");
    return { chave, idx: x.idx, item: x.i, nome: String(x.i.nome).slice(0, 60) + (variacao ? ` (${variacao})` : ""), qtd: Math.min(q, limiteItem(x.i)), preco: Number(x.i.preco) > 0 ? Number(x.i.preco) : 0 };
  }).filter(Boolean);
  const subtotal = linhas.reduce((s, l) => s + l.qtd * l.preco, 0);
  const taxa = n.tipo === "delivery" && modo === "entrega" && Number(n.taxaEntrega) > 0 ? Number(n.taxaEntrega) : 0;
  return { linhas, subtotal, taxa, total: subtotal + taxa, unidades: linhas.reduce((s, l) => s + l.qtd, 0), aCombinar: linhas.some((l) => !l.preco) };
}
const reais = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const opcoesRecebimento = (n) => {
  if (n.tipo === "delivery") return Array.isArray(n.opcoesEntrega) && n.opcoesEntrega.length ? n.opcoesEntrega : ["entrega"];
  return Array.isArray(n.entrega) && n.entrega.length ? n.entrega : ["entrega", "retirada"];
};
const pagamentosDe = (n) => (Array.isArray(n.pagamentos) && n.pagamentos.length ? n.pagamentos.filter((k) => PAGAMENTOS[k]) : ["pix", "credito", "debito", "dinheiro"]);
function textoPedidoWhats(n, r, extra) {
  const l = [`Olá! Quero fazer um pedido em "${n.nome}" (vi no Help Floripa):`, ""];
  r.linhas.forEach((x) => l.push(`${x.qtd}x ${x.nome} — ${x.preco ? reais(x.qtd * x.preco) : "a combinar"}`));
  l.push("");
  if (r.taxa) l.push(`Entrega: ${reais(r.taxa)}`);
  l.push(`Total: ${reais(r.total)}${r.aCombinar ? " + itens a combinar" : ""}`);
  if (extra.modo) l.push(extra.modo === "retirada" ? "Vou retirar no local." : `Entregar em: ${extra.endereco || "(combinar)"}`);
  if (extra.pagamento) l.push(`Pagamento: ${PAGAMENTOS[extra.pagamento] || extra.pagamento}${extra.troco ? ` (troco para ${reais(extra.troco)})` : ""}`);
  if (extra.cupom) l.push(textoCupom(extra.cupom));
  if (extra.obs) l.push("", `Obs.: ${extra.obs}`);
  return l.join("\n");
}
function controleQtd(qtd, max, aoMudar, rotuloAdd = "Adicionar") {
  const box = el("div", "vd-qtd" + (qtd ? " ativo" : ""));
  if (!qtd) {
    const add = el("button", "vd-add");
    add.type = "button";
    add.append(icone("mais"), document.createTextNode(rotuloAdd));
    add.addEventListener("click", (e) => { e.stopPropagation(); aoMudar(1); });
    box.appendChild(add);
    return box;
  }
  const menos = el("button"); menos.type = "button"; menos.setAttribute("aria-label", "Tirar um"); menos.appendChild(icone(qtd === 1 ? "lixo" : "menos"));
  menos.addEventListener("click", (e) => { e.stopPropagation(); aoMudar(qtd - 1); });
  const mais = el("button"); mais.type = "button"; mais.setAttribute("aria-label", "Mais um"); mais.appendChild(icone("mais"));
  mais.disabled = qtd >= max;
  mais.addEventListener("click", (e) => { e.stopPropagation(); if (qtd < max) aoMudar(qtd + 1); else toast("Não há mais unidades disponíveis."); });
  box.append(menos, el("strong", null, String(qtd)), mais);
  return box;
}
// Grupo de opções em forma de chips (uma ou várias).
function chipsEscolha(opcoes, { multi = false, valor = multi ? [] : "", aoMudar } = {}) {
  const box = el("div", "vd-chips");
  let atual = multi ? new Set(valor) : valor;
  Object.entries(opcoes).forEach(([v, t]) => {
    const b = el("button", "vd-chip", t);
    b.type = "button";
    const marcado = () => (multi ? atual.has(v) : atual === v);
    b.classList.toggle("on", marcado());
    b.addEventListener("click", () => {
      if (multi) { atual.has(v) ? atual.delete(v) : atual.add(v); } else atual = atual === v ? "" : v;
      box.querySelectorAll(".vd-chip").forEach((x, i) => x.classList.toggle("on", multi ? atual.has(Object.keys(opcoes)[i]) : atual === Object.keys(opcoes)[i]));
      aoMudar?.(multi ? [...atual] : atual);
    });
    box.appendChild(b);
  });
  return box;
}
// ---------- cupom / promoção no pedido e no orçamento ----------
// Ao copiar o cupom no perfil ele fica guardado no aparelho e já entra no pedido daquele negócio.
const chaveCupom = (n) => `hf-cupom-${n.id || n.donoId + "_" + n.tipo}`;
const normCupom = (v) => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
function guardarCupom(n, codigo) { try { sessionStorage.setItem(chaveCupom(n), codigo); } catch {} }
function cupomGuardado(n) { try { return sessionStorage.getItem(chaveCupom(n)) || ""; } catch { return ""; } }
// "Termina hoje", "Termina amanhã", "Faltam 3 dias" (até 7 dias) ou "Válida até 20 de outubro".
export function prazoPromo(ate) {
  const fim = new Date(ate?.toMillis?.() ?? ate);
  const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((dia(fim) - dia(new Date())) / 864e5);
  if (dias <= 0) return `Termina hoje às ${fim.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  if (dias === 1) return "Termina amanhã";
  if (dias <= 7) return `Faltam ${dias} dias`;
  return "Válida até " + fim.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
}
// Bloco do pedido: promoção sem código entra sozinha; com código, a pessoa digita (ou já vem do "Copiar").
function blocoCupom(n, estado) {
  const promo = promoAtiva(n);
  estado.cupom = null;
  if (!promo) return null;
  const box = el("div", "vd-cupom-ped");
  if (promo.codigo && normCupom(cupomGuardado(n)) === promo.codigo) estado.cupom = { codigo: promo.codigo, titulo: promo.titulo };
  if (!promo.codigo) estado.cupom = { codigo: "", titulo: promo.titulo };
  const pintar = () => {
    box.replaceChildren();
    box.classList.toggle("ok", !!estado.cupom);
    const ic = el("span", "ic"); ic.appendChild(icone(estado.cupom ? "check" : "cupom", "vi"));
    const tx = el("div", "tx");
    box.append(ic, tx);
    if (estado.cupom) {
      tx.append(el("small", null, promo.codigo ? "Cupom aplicado" : "Promoção do negócio"), el("strong", null, promo.titulo),
        el("span", "nota", promo.codigo ? `Código ${promo.codigo} · vai junto no pedido` : "Vai junto no pedido. O negócio confirma o desconto na conversa."));
      if (promo.codigo) {
        const x = el("button", "vd-link"); x.type = "button"; x.textContent = "Remover";
        x.addEventListener("click", () => { estado.cupom = null; guardarCupom(n, ""); pintar(); });
        box.appendChild(x);
      }
      return;
    }
    tx.append(el("small", null, "Tem um cupom?"), el("span", "nota", `${promo.titulo} · ${prazoPromo(promo.ate)}`));
    const linha = el("div", "vd-cupom-linha");
    const i = document.createElement("input");
    i.className = "vd-input"; i.placeholder = "Código do cupom"; i.maxLength = 20; i.autocapitalize = "characters"; i.autocomplete = "off"; i.spellcheck = false;
    i.addEventListener("input", () => { i.value = normCupom(i.value); });
    const ap = el("button", "vt-btn sec"); ap.type = "button"; ap.textContent = "Aplicar";
    const aplicar = () => {
      const c = normCupom(i.value);
      if (!c) { toast("Digite o código do cupom."); i.focus(); return; }
      if (c !== promo.codigo) { toast("Cupom inválido ou vencido. Confira o código no perfil do negócio."); i.select(); return; }
      estado.cupom = { codigo: promo.codigo, titulo: promo.titulo };
      guardarCupom(n, promo.codigo);
      toast("Cupom aplicado");
      pintar();
    };
    ap.addEventListener("click", aplicar);
    i.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } });
    linha.append(i, ap);
    tx.appendChild(linha);
  };
  pintar();
  return box;
}
const cupomDoEstado = (c) => (c ? { codigo: String(c.codigo || "").slice(0, 20), titulo: String(c.titulo || "").slice(0, 60) } : null);
const textoCupom = (c) => (c ? (c.codigo ? `Cupom: ${c.codigo} (${c.titulo})` : `Promoção: ${c.titulo}`) : "");
function campoVd(rotulo, ...filhos) {
  const c = el("div", "vd-campo");
  c.append(el("label", null, rotulo), ...filhos);
  return c;
}
// Endereço salvo nas Configurações (só o próprio usuário consegue ler).
async function enderecoSalvo(fbx, euX) {
  if (!fbx || !euX) return null;
  try { const s = await fbx.getDoc(fbx.doc(fbx.db, "usuarios", euX.uid)); return s.exists() ? s.data().endereco || null : null; } catch { return null; }
}
const enderecoEmTexto = (e) => (e ? [[e.rua, e.numero].filter(Boolean).join(", "), e.complemento, e.bairro, e.referencia ? `ref.: ${e.referencia}` : ""].filter(Boolean).join(" · ") : "");

// Janela do pedido: lista com as unidades, soma, entrega ou retirada, pagamento e envio.
function abrirPedido(n, opcoes, aoMudar) {
  const fbx = opcoes.fb || fb, euX = opcoes.eu || eu;
  const { caixa, sair } = novaJanela(n.tipo, "Seu pedido");
  caixa.classList.add("vd-pedido");
  const ct = el("div", "conteudo");
  caixa.appendChild(ct);
  const receb = opcoesRecebimento(n);
  const estado = { modo: receb[0], pagamento: "", troco: null, endereco: "", obs: "", cupom: null };
  let caixaCupom = null;
  const pintar = () => {
    const carrinho = lerCarrinho(n);
    const r = resumoPedido(n, carrinho, estado.modo);
    ct.replaceChildren();
    const cab = el("div", "vd-cab");
    cab.append(el("h3", null, "Seu pedido"), el("div", "vt-sub", n.nome || NOMES_TIPO[n.tipo]));
    ct.appendChild(cab);
    if (!r.linhas.length) {
      ct.appendChild(el("p", "vt-sub", "Seu carrinho está vazio."));
      const v = el("button", "vt-btn sec"); v.type = "button"; v.textContent = n.tipo === "delivery" ? "Voltar ao cardápio" : "Voltar à loja"; v.addEventListener("click", sair);
      ct.appendChild(v);
      return;
    }
    const ul = el("ul", "vd-pedido-lista");
    r.linhas.forEach((x) => {
      const li = el("li");
      const tx = el("div", "tx");
      tx.append(el("strong", null, x.nome), el("small", null, x.preco ? `${reais(x.preco)} cada` : "preço a combinar"));
      li.append(controleQtd(x.qtd, maxDaLinha(n, carrinho, x.chave), (q) => { mudarCarrinho(n, x.chave, q); aoMudar?.(); pintar(); }), tx, el("span", "vl", x.preco ? reais(x.qtd * x.preco) : "—"));
      ul.appendChild(li);
    });
    ct.appendChild(ul);

    // entrega ou retirada
    if (receb.length > 1) {
      ct.appendChild(campoVd("Como você quer receber?", chipsEscolha(Object.fromEntries(receb.map((k) => [k, k === "entrega" ? "Entrega" : "Retirar no local"])), { valor: estado.modo, aoMudar: (v) => { estado.modo = v || receb[0]; pintar(); } })));
    } else ct.appendChild(el("p", "vd-dica", receb[0] === "retirada" ? "Este negócio trabalha só com retirada no local." : "Pedido para entrega."));
    if (estado.modo === "entrega") {
      const end = document.createElement("textarea");
      end.className = "vd-obs curto";
      end.maxLength = 200;
      end.placeholder = "Rua, número, bairro e ponto de referência";
      end.value = estado.endereco;
      end.addEventListener("input", () => { estado.endereco = end.value; });
      const usar = el("button", "vd-link");
      usar.type = "button";
      usar.append(icone("pin"), document.createTextNode("Usar meu endereço salvo"));
      usar.addEventListener("click", async () => {
        const e = await enderecoSalvo(fbx, euX);
        if (!e) { toast("Você ainda não salvou um endereço. Cadastre em Configurações > Endereço."); return; }
        estado.endereco = enderecoEmTexto(e); end.value = estado.endereco;
      });
      const c = campoVd("Endereço de entrega", end, usar);
      c.appendChild(el("small", "vd-nota", "O endereço vai só para a loja, dentro desta conversa."));
      ct.appendChild(c);
    }
    // pagamento
    const pags = pagamentosDe(n);
    if (!pags.includes(estado.pagamento)) estado.pagamento = pags[0];
    ct.appendChild(campoVd("Forma de pagamento", chipsEscolha(Object.fromEntries(pags.map((k) => [k, PAGAMENTOS[k]])), { valor: estado.pagamento, aoMudar: (v) => { estado.pagamento = v || pags[0]; pintar(); } })));
    if (estado.pagamento === "dinheiro") {
      const tr = document.createElement("input");
      tr.className = "vd-input"; tr.inputMode = "decimal"; tr.placeholder = "Ex.: 100 (deixe vazio se não precisa)";
      tr.value = estado.troco ? String(estado.troco) : "";
      tr.addEventListener("input", () => { const v = valorBR(tr.value); estado.troco = v > 0 ? v : null; });
      ct.appendChild(campoVd("Troco para quanto?", tr));
    }

    // O bloco do cupom é montado uma vez e reaproveitado (o pedido se redesenha a cada mudança).
    if (caixaCupom === null) caixaCupom = blocoCupom(n, estado) || false;
    if (caixaCupom) ct.appendChild(caixaCupom);
    const tot = el("div", "vd-totais");
    const linha = (a, b, cls) => { const d = el("div", cls || ""); d.append(el("span", null, a), el("span", null, b)); tot.appendChild(d); };
    linha(`Subtotal (${r.unidades} ${r.unidades === 1 ? "item" : "itens"})`, reais(r.subtotal));
    if (n.tipo === "delivery") linha(estado.modo === "retirada" ? "Retirada" : "Entrega", estado.modo === "retirada" ? "Sem taxa" : r.taxa ? reais(r.taxa) : "Grátis");
    linha("Total", reais(r.total) + (r.aCombinar ? " + a combinar" : ""), "total");
    ct.appendChild(tot);
    const minimo = Number(n.pedidoMinimo) > 0 ? Number(n.pedidoMinimo) : 0;
    if (minimo && r.subtotal < minimo) ct.appendChild(el("p", "vd-aviso", `Pedido mínimo: ${reais(minimo)}. Faltam ${reais(minimo - r.subtotal)}.`));
    const obsCampo = document.createElement("textarea");
    obsCampo.className = "vd-obs";
    obsCampo.maxLength = 300;
    obsCampo.placeholder = n.tipo === "delivery" ? "Observações: sem cebola, ponto da carne, interfone..." : "Observações: presente, horário para retirar...";
    obsCampo.value = estado.obs;
    obsCampo.addEventListener("input", () => { estado.obs = obsCampo.value; });
    ct.appendChild(obsCampo);
    const barra = el("div", "vd-acoes");
    const validar = () => {
      if (minimo && r.subtotal < minimo) { toast(`O pedido mínimo é ${reais(minimo)}.`); return false; }
      if (estado.modo === "entrega" && estado.endereco.trim().length < 6) { toast("Informe o endereço de entrega."); return false; }
      return true;
    };
    const extra = () => ({ ...estado, obs: estado.obs.trim(), endereco: estado.modo === "entrega" ? estado.endereco.trim() : "" });
    const env = el("button", "vt-btn pri");
    env.type = "button";
    env.append(icone("chat"), document.createTextNode("Enviar pedido"));
    env.addEventListener("click", async () => {
      if (!validar() || env.disabled) return;
      if (!euX) { location.href = "login.html"; return; }
      // O cartão do pedido é montado pelo servidor com os preços do cardápio (função "pedidos"); o aparelho manda só
      // qual item, quantos e as escolhas. As regras do chat só aceitam o cartão que o servidor montou.
      const ex = extra();
      const linhas = Object.entries(lerCarrinho(n)).map(([chave, q]) => { const x = lerChave(n, chave); return x && q > 0 ? { i: x.idx, qtd: q, tam: x.tam, cor: x.cor } : null; }).filter(Boolean);
      env.disabled = true;
      let cartao;
      try {
        const { chamarFuncao } = await import("./funcoes.js?v=9");
        cartao = (await chamarFuncao("pedidos", "criar", { negocioId: n.id || `${n.donoId}_${n.tipo}`, linhas, modo: ex.modo, endereco: ex.endereco, pagamento: ex.pagamento, troco: ex.troco, obs: ex.obs, cupom: ex.cupom?.codigo || (ex.cupom ? "-" : "") }))?.cartao;
        if (!cartao) throw new Error("sem cartão");
      } catch (e) {
        env.disabled = false;
        toast(e?.servidor ? e.message : "Não foi possível montar o pedido agora. Tente de novo.");
        return;
      }
      contarAcao(n, "pedido", opcoes.origem);
      gravarCarrinho(n, {});
      document.querySelectorAll(".vt-modal").forEach((m) => m.remove());
      (opcoes.aoMensagem || conversar)(n.donoId, cartao);
    });
    barra.appendChild(env);
    const w = linkWhats(n.whatsapp, "", () => contarAcao(n, "whats", opcoes.origem));
    if (w) {
      w.addEventListener("click", (e) => {
        if (!validar()) { e.preventDefault(); return; }
        w.href = w.href.split("?")[0] + "?text=" + encodeURIComponent(textoPedidoWhats(n, resumoPedido(n, lerCarrinho(n), estado.modo), extra()));
      });
      barra.appendChild(w);
    }
    ct.appendChild(barra);
    const limpar = el("button", "vd-limpar", "Esvaziar carrinho");
    limpar.type = "button";
    limpar.addEventListener("click", async () => { if (await confirmarHF({ titulo: "Esvaziar o carrinho?", texto: "Todos os itens saem do carrinho.", ok: "Esvaziar", icone: "carrinho" })) { gravarCarrinho(n, {}); aoMudar?.(); pintar(); } });
    ct.appendChild(limpar);
  };
  pintar();
}

// ---------- produto da lojinha (estilo marketplace) ----------
function precoComDesconto(i) {
  const box = el("div", "vd-preco-prod");
  const p = Number(i.preco), a = Number(i.precoAntigo);
  if (a > p && p > 0) {
    box.append(el("s", null, moeda(a)), el("strong", null, moeda(p)), el("span", "desc", `-${Math.round((1 - p / a) * 100)}%`));
  } else box.appendChild(el("strong", null, moeda(p) || "Consultar"));
  return box;
}
export function abrirProduto(n, idx, opcoes = {}) {
  const i = (n.itens || [])[idx];
  if (!i) return;
  const euX = opcoes.eu || eu;
  const proprio = opcoes.proprio ?? (!!euX && n.donoId === euX.uid);
  const { caixa, sair } = novaJanela(n.tipo, i.nome);
  caixa.classList.add("vd-produto");
  usarEstat(opcoes.fb || fb, euX);
  if (!proprio) registrarItem(negEstat(n), chaveEstat(i.nome), opcoes.origem || origemPadrao());
  const foto = el("div", "vd-prod-foto");
  if (urlSegura(i.foto)) fundoSuave(foto, i.foto); else { foto.classList.add("vazia"); foto.appendChild(icone("foto", "vi")); }
  const est = estoqueDe(i);
  if (est === 0) foto.appendChild(el("span", "vd-selo", "Esgotado"));
  caixa.appendChild(foto);
  const ct = el("div", "conteudo");
  const cab = el("div", "vd-cab");
  const linhaTopo = [CONDICAO[i.condicao] || "", i.marca ? `Marca ${i.marca}` : ""].filter(Boolean).join(" · ");
  if (linhaTopo) cab.appendChild(el("small", "vd-condicao", linhaTopo));
  cab.append(el("h3", null, i.nome), precoComDesconto(i));
  if (est !== null && est > 0) cab.appendChild(el("span", "vt-tag " + (est === 1 ? "" : "neutra"), est === 1 ? "Última unidade" : `${est} disponíveis`));
  ct.appendChild(cab);
  // Carro/moto (18/11/2026): a placa fica oculta; o selo diz que ela foi registrada e conferida contra os alertas de roubo.
  if (i.veiculo?.conferido) {
    const sv = el("div", "vd-vei-selo");
    sv.append(icone("escudo"), el("span"));
    sv.lastChild.append(el("strong", null, "Placa registrada e conferida"), el("small", null, "Sem alerta de roubo ou furto no Help Floripa quando foi anunciado. Antes de pagar, confira o documento (CRLV) e faça a vistoria."));
    ct.appendChild(sv);
  }

  const escolha = { tam: "", cor: "" };
  const tams = Array.isArray(i.tamanhos) ? i.tamanhos.filter(Boolean) : [];
  const cores = Array.isArray(i.cores) ? i.cores.filter(Boolean) : [];
  if (tams.length) ct.appendChild(campoVd("Tamanho", chipsEscolha(Object.fromEntries(tams.map((t) => [t, t])), { aoMudar: (v) => { escolha.tam = v; pintarAcoes(); } })));
  if (cores.length) ct.appendChild(campoVd("Cor", chipsEscolha(Object.fromEntries(cores.map((t) => [t, t])), { aoMudar: (v) => { escolha.cor = v; pintarAcoes(); } })));

  if (i.descricao) { ct.appendChild(titulo4("Descrição")); ct.appendChild(el("p", "texto", i.descricao)); }
  const ficha = String(i.ficha || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const fichaLinhas = [
    ...(i.veiculo ? [["Veículo", i.veiculo.tipo === "moto" ? "Moto" : "Carro"], ...(i.veiculo.marca ? [["Marca", i.veiculo.marca]] : []), ...(i.veiculo.modelo ? [["Modelo", i.veiculo.modelo]] : []), ...(i.veiculo.ano ? [["Ano", i.veiculo.ano]] : []), ...(i.veiculo.cor ? [["Cor", i.veiculo.cor]] : [])] : []),
    ...(i.marca ? [["Marca", i.marca]] : []), ...(CONDICAO[i.condicao] ? [["Estado", CONDICAO[i.condicao]]] : []),
    ...(tams.length ? [["Tamanhos", tams.join(", ")]] : []), ...(cores.length ? [["Cores", cores.join(", ")]] : []),
    ...ficha.map((l) => { const p = l.indexOf(":"); return p > 0 ? [l.slice(0, p).trim(), l.slice(p + 1).trim()] : ["", l]; })
  ];
  if (fichaLinhas.length) {
    ct.appendChild(titulo4("Ficha técnica"));
    const tb = el("dl", "vd-ficha");
    fichaLinhas.forEach(([k, v]) => { tb.append(el("dt", null, k || "•"), el("dd", null, v)); });
    ct.appendChild(tb);
  }
  // loja
  const loja = el("button", "vd-loja-mini");
  loja.type = "button";
  loja.append(avatar(n.foto, n.nome), el("div", null, ""), icone("avancar"));
  loja.children[1].append(el("small", null, "Vendido por"), el("strong", null, n.nome || "Loja"), estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId, fbx: opcoes.fb || fb }));
  loja.addEventListener("click", () => { sair(); abrirDetalhe(n, opcoes); });
  ct.appendChild(loja);

  const barra = el("div", "vd-acoes");
  ct.appendChild(barra);
  const pintarAcoes = () => {
    barra.replaceChildren();
    if (proprio) { barra.appendChild(el("p", "vd-dica", "Pré-visualização do seu produto.")); return; }
    // Perfil grátis: sem carrinho; a pessoa fala com a loja.
    if (opcoes.semPedido ?? n._gratis) {
      const b = el("button", "vt-btn pri"); b.type = "button"; b.append(icone("chat"), document.createTextNode("Perguntar pelo chat"));
      b.addEventListener("click", () => { sair(); (opcoes.aoMensagem || ((uid, c) => prepararConversa(opcoes.fb || fb, opcoes.eu || eu, uid, c)))(n.donoId, cartaoDeNegocio(n)); });
      barra.appendChild(b); return;
    }
    if (est === 0) { const b = el("button", "vt-btn sec", "Produto esgotado"); b.type = "button"; b.disabled = true; barra.appendChild(b); return; }
    const falta = (tams.length && !escolha.tam) || (cores.length && !escolha.cor);
    const chave = chaveItem(i, idx, escolha.tam, escolha.cor);
    const carrinho = lerCarrinho(n);
    const noCarrinho = carrinho[chave] || 0;
    const add = el("button", "vt-btn sec");
    add.type = "button";
    add.append(icone("sacola"), document.createTextNode(noCarrinho ? `No carrinho (${noCarrinho})` : "Adicionar"));
    const colocar = () => {
      if (falta) { toast(`Escolha ${tams.length && !escolha.tam ? "o tamanho" : "a cor"}.`); return false; }
      if (maxDaLinha(n, carrinho, chave) <= noCarrinho) { toast("Não há mais unidades disponíveis."); return false; }
      mudarCarrinho(n, chave, noCarrinho + 1);
      return true;
    };
    add.addEventListener("click", () => { if (colocar()) { toast("Adicionado ao carrinho"); pintarAcoes(); opcoes.aoMudarCarrinho?.(); } });
    const comprar = el("button", "vt-btn pri");
    comprar.type = "button";
    comprar.textContent = "Comprar";
    comprar.addEventListener("click", () => { if (noCarrinho || colocar()) { opcoes.aoMudarCarrinho?.(); sair(); abrirPedido(n, opcoes, opcoes.aoMudarCarrinho); } });
    barra.append(add, comprar);
  };
  pintarAcoes();
  caixa.appendChild(ct);
}

// ---------- pedido de orçamento (serviços) ----------
const PERIODOS = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
const QUANDO = { urgente: "Urgente (hoje)", agendar: "Agendar", flexivel: "Sou flexível" };
export function abrirOrcamento(n, opcoes = {}, preIdx = null) {
  const fbx = opcoes.fb || fb, euX = opcoes.eu || eu;
  if (!euX) { location.href = "login.html"; return; }
  const { caixa, sair } = novaJanela(n.tipo === "automotivo" ? "automotivo" : "servicos", "Pedir orçamento");
  caixa.classList.add("vd-pedido");
  const ct = el("div", "conteudo");
  caixa.appendChild(ct);
  const itens = (n.itens || []).map((i, idx) => ({ i, idx })).filter(({ i }) => i?.nome);
  const opServ = itens.length ? Object.fromEntries(itens.map(({ i, idx }) => [String(idx), i.nome])) : Object.fromEntries(categoriasDe(n).map((k) => [k, nomeCat(n, k)]));
  const estado = { servicos: preIdx !== null && opServ[String(preIdx)] ? [String(preIdx)] : (Object.keys(opServ).length === 1 ? Object.keys(opServ) : []), descricao: "", quando: "", data: "", periodo: "", local: "" };
  const modos = n.atendimento || [];

  const cab = el("div", "vd-cab");
  cab.append(el("h3", null, "Pedir orçamento"), linhaNegocioMini(n));
  ct.appendChild(cab);
  if (Object.keys(opServ).length) ct.appendChild(campoVd(itens.length ? "Qual serviço você precisa?" : "Área do serviço", chipsEscolha(opServ, { multi: true, valor: estado.servicos, aoMudar: (v) => { estado.servicos = v; } })));
  const desc = document.createElement("textarea");
  desc.className = "vd-obs";
  desc.maxLength = 600;
  desc.placeholder = n.tipo === "automotivo" ? "Veículo (marca, modelo e ano) e o que está acontecendo: barulho, luz no painel, o que já foi feito..." : "Descreva o que precisa: tamanho do local, quantidade, problema, o que já tentou...";
  desc.addEventListener("input", () => { estado.descricao = desc.value; });
  ct.appendChild(campoVd("Descreva o serviço", desc));

  const quandoBox = el("div");
  const opQuando = { ...QUANDO };
  const pintarQuando = () => {
    quandoBox.replaceChildren(campoVd("Para quando?", chipsEscolha(opQuando, { valor: estado.quando, aoMudar: (v) => { estado.quando = v; pintarQuando(); } })));
    if (estado.quando === "urgente" && !(n.diferenciais || []).includes("urgencia")) quandoBox.appendChild(el("p", "vd-nota", n.tipo === "automotivo" ? "Este perfil não marcou que atende emergências, mas você pode perguntar." : "Este profissional não marcou que atende urgências, mas você pode perguntar."));
    if (estado.quando === "agendar") {
      const d = document.createElement("input");
      d.type = "date"; d.className = "vd-input"; d.dataset.titulo = "Para qual dia?";
      const hoje = new Date(); d.min = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      d.value = estado.data;
      d.addEventListener("change", () => { estado.data = d.value; });
      const g = el("div", "vd-duas");
      g.append(campoVd("Dia", d), campoVd("Período", chipsEscolha(PERIODOS, { valor: estado.periodo, aoMudar: (v) => { estado.periodo = v; } })));
      quandoBox.appendChild(g);
    }
  };
  pintarQuando();
  ct.appendChild(quandoBox);

  if (modos.includes("domicilio") || modos.includes("leva") || !modos.length) {
    const loc = document.createElement("input");
    loc.className = "vd-input"; loc.maxLength = 80; loc.placeholder = "Bairro e cidade (ex.: Trindade, Florianópolis)";
    loc.addEventListener("input", () => { estado.local = loc.value; });
    const usar = el("button", "vd-link");
    usar.type = "button";
    usar.append(icone("pin"), document.createTextNode("Usar o bairro do meu endereço"));
    usar.addEventListener("click", async () => {
      const e = await enderecoSalvo(fbx, euX);
      if (!e) { toast("Você ainda não salvou um endereço. Cadastre em Configurações > Endereço."); return; }
      estado.local = [e.bairro, e.cidade].filter(Boolean).join(", "); loc.value = estado.local;
    });
    const c = campoVd("Onde vai ser?", loc, usar);
    c.appendChild(el("small", "vd-nota", "Mande só o bairro agora. O endereço completo você passa depois de combinar."));
    ct.appendChild(c);
  } else if (modos.includes("online")) ct.appendChild(el("p", "vd-dica", "Atendimento online."));
  else if (modos.includes("local")) ct.appendChild(el("p", "vd-dica", n.tipo === "automotivo" ? "Atendimento na oficina/loja." : "Atendimento no local do profissional."));

  const cupomOrc = blocoCupom(n, estado);
  if (cupomOrc) ct.appendChild(cupomOrc);
  const montar = () => {
    const nomes = estado.servicos.map((k) => opServ[k]).filter(Boolean);
    return {
      cupom: cupomDoEstado(estado.cupom),
      servicos: nomes.slice(0, 12), descricao: estado.descricao.trim().slice(0, 600),
      quando: { tipo: estado.quando, data: estado.quando === "agendar" ? estado.data : "", periodo: estado.quando === "agendar" ? estado.periodo : "" },
      local: estado.local.trim().slice(0, 80),
      modo: modos.includes("domicilio") ? "domicilio" : modos[0] || ""
    };
  };
  const validar = () => {
    if (Object.keys(opServ).length > 1 && !estado.servicos.length) { toast("Escolha o serviço que você precisa."); return false; }
    if (estado.descricao.trim().length < 10) { toast("Descreva o serviço em poucas palavras."); desc.focus(); return false; }
    if (!estado.quando) { toast("Diga para quando você precisa."); return false; }
    if (estado.quando === "agendar" && !estado.data) { toast("Escolha o dia."); return false; }
    return true;
  };
  const barra = el("div", "vd-acoes");
  const env = el("button", "vt-btn pri");
  env.type = "button";
  env.append(icone("chat"), document.createTextNode("Enviar pedido de orçamento"));
  env.addEventListener("click", () => {
    if (!validar()) return;
    const s = montar();
    const cartao = { ...cartaoDeNegocio(n), titulo: `Orçamento · ${n.nome || "Freelances"}`, sub: s.servicos.join(", "), preco: QUANDO[s.quando.tipo] || "", solicitacao: s };
    contarAcao(n, "orcamento", opcoes.origem);
    document.querySelectorAll(".vt-modal").forEach((m) => m.remove());
    (opcoes.aoMensagem || conversar)(n.donoId, cartao);
  });
  barra.appendChild(env);
  const w = linkWhats(n.whatsapp, "", () => contarAcao(n, "whats", opcoes.origem));
  if (w) {
    w.addEventListener("click", (e) => {
      if (!validar()) { e.preventDefault(); return; }
      const s = montar();
      const txt = [`Olá! Vi seu perfil "${n.nome}" no Help Floripa e gostaria de um orçamento.`, "",
        s.servicos.length ? `Serviço: ${s.servicos.join(", ")}` : "", `Descrição: ${s.descricao}`,
        `Quando: ${textoQuando(s.quando)}`, s.local ? `Local: ${s.local}` : "", textoCupom(s.cupom)].filter(Boolean).join("\n");
      w.href = w.href.split("?")[0] + "?text=" + encodeURIComponent(txt);
    });
    barra.appendChild(w);
  }
  ct.appendChild(barra);
  setTimeout(() => desc.focus({ preventScroll: true }), 80);
}
export function textoQuando(q) {
  if (!q?.tipo) return "";
  if (q.tipo !== "agendar") return QUANDO[q.tipo] || "";
  let dia = "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.data || "")) { const [a, m, d] = q.data.split("-").map(Number); dia = new Date(a, m - 1, d).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }); }
  return ["Agendar", dia, PERIODOS[q.periodo] || ""].filter(Boolean).join(" · ");
}
function linhaNegocioMini(n) {
  const d = el("div", "vd-neg-mini");
  d.append(avatar(n.foto, n.nome), el("span", null, n.nome || NOMES_TIPO[n.tipo]));
  return d;
}

// ---------- estrelas dos negócios ----------
// Resumo das notas de cada perfil de negócio (notas/neg_{id}); imóveis usam o perfil de imóveis do anunciante.
const notasNeg = new Map();
// Conta do dono desativada: o conteúdo fica escondido até ocultoAte (conta.js).
const oculto = (x) => (x?.ocultoAte?.toMillis?.() ?? 0) > Date.now();
const idNegocio = (n) => n.id || `${n.donoId}_${n.tipo}`;
// Capa própria do perfil (campo novo) ou a primeira foto.
const capaDe = (n) => urlSegura(n.capa) || urlSegura((n.fotos || []).find(urlSegura));
// Promoção no ar faz parte dos planos: sem plano ativo do dono (ou enquanto o plano não foi lido) não aparece.
// Saúde não tem promoção nem cupom (como nas plataformas de saúde: os conselhos limitam esse tipo de anúncio).
export const promoAtiva = (n) => (n?.tipo !== "saude" && n?.promocao?.titulo && (n.promocao.ate?.toMillis?.() ?? 0) > Date.now() && nivelPlano(planosDonos.get(n.donoId)) ? n.promocao : null);
const cnpjTxt = (c) => (/^\d{14}$/.test(c || "") ? c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : "");
// De onde a pessoa abriu o perfil (estatísticas do negócio).
const origemPadrao = () => (TIPO_PAGINA ? (filtroAtual().termo ? "busca" : "vitrine") : "outro");
const negEstat = (n, tipo = n.tipo) => ({ id: idNegocio({ ...n, tipo }), donoId: n.donoId, tipo });
const contarAcao = (n, acao, origem) => { if (!(eu && n.donoId === eu.uid)) registrarAcao(negEstat(n), acao, origem || origemPadrao()); };
function estrelasNeg(negId, { compacto = false, nome = "", donoId = "", fbx = null } = {}) {
  const f = fbx || fb;
  const abrir = () => lerResumo(f, "neg_" + negId).then((r) => abrirDetalhamento({
    fbx: f, titulo: nome || "Avaliações", sub: "Notas dadas pelos clientes depois do atendimento", geral: r,
    alvoId: donoId || negId.split("_")[0], filtroTipos: ["negocio"], negocioId: negId
  }));
  const el = estrelas(notasNeg.get(negId) || null, { compacto, aoClicar: abrir });
  if (!notasNeg.has(negId) && f) lerResumo(f, "neg_" + negId).then((r) => { notasNeg.set(negId, r); pintarEstrelas(el, r, { compacto }); });
  return el;
}

// ---------- estado ----------
let fb = null, eu = null, todos = [];
let semServidor = false; // a 1ª página veio vazia da cópia do aparelho (sem internet): não é "nenhum cadastrado ainda"
const donos = new Map();
const negociosImoveis = new Map(); // donoId -> perfil de imóveis (anunciante)
const conversar = (uid, cartao) => prepararConversa(fb, eu, uid, cartao);

export async function buscarAnuncios(fbx, donoId) {
  const snap = await fbx.getDocs(fbx.query(fbx.collection(fbx.db, "anuncios"), fbx.where("donoId", "==", donoId), fbx.limit(40)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a) => a.ativo !== false && !oculto(a))
    .sort((a, b) => (b.atualizadoEm?.toMillis?.() ?? 0) - (a.atualizadoEm?.toMillis?.() ?? 0));
}
// Cadastro antigo: o próprio perfil de imóveis tinha os dados de um imóvel.
// Sem plano, o anunciante mostra 1 anúncio de imóvel: o mais antigo (o mesmo em todo lugar).
const umAnuncioGratis = (lista) => [...lista].sort((a, b) => (a.criadoEm?.toMillis?.() ?? 0) - (b.criadoEm?.toMillis?.() ?? 0)).slice(0, LIMITES_GRATIS.anuncios);
function umAnuncioGratisPorDono(lista) {
  const porDono = new Map();
  lista.forEach((a) => porDono.set(a.donoId, [...(porDono.get(a.donoId) || []), a]));
  return [...porDono.values()].flatMap(umAnuncioGratis);
}
const negocioComoAnuncio = (n) => ({ ...n, id: "n_" + n.id, legado: true, titulo: n.titulo || "", categoria: n.categoria });

// Nome do criador leva ao perfil dele.
function linkCriador(uid, dono, aoPerfil) {
  const a = el("a", "vt-dono");
  a.href = `usuarios.html?perfil=${encodeURIComponent(uid)}`;
  a.append(avatar(dono.fotoPerfil, dono.nome), document.createTextNode("por "), el("strong", null, dono.nome || "Usuário"));
  a.title = "Ver perfil de quem criou";
  a.addEventListener("click", (e) => {
    e.stopPropagation();
    if (aoPerfil) { e.preventDefault(); document.querySelectorAll(".vt-modal").forEach((m) => m.remove()); aoPerfil(uid); }
  });
  return a;
}

function botoes(donoId, { texto, whats, textoWhats, cartao, editarHref, acao, neg = null }) {
  const box = el("div", "vt-botoes");
  if (eu && donoId === eu.uid) {
    const ed = el("a", "vt-btn sec");
    ed.href = editarHref;
    ed.append(icone("lapis"), document.createTextNode("Editar"));
    ed.addEventListener("click", (e) => e.stopPropagation());
    box.appendChild(ed);
    return box;
  }
  const w = linkWhats(whats, textoWhats, () => neg && contarAcao(neg, "whats"));
  const m = el("button", "vt-btn " + (w ? "sec" : "pri"));
  m.type = "button";
  m.append(icone("chat"), document.createTextNode(texto));
  m.addEventListener("click", (e) => { e.stopPropagation(); if (acao) acao(); else { if (neg) contarAcao(neg, "mensagem"); conversar(donoId, cartao); } });
  box.appendChild(m);
  if (w) box.appendChild(w);
  return box;
}
const botoesNegocio = (n) => botoes(n.donoId, {
  texto: n.tipo === "delivery" ? "Ver cardápio" : n._gratis ? "Conversar" : TEXTO_CONTATO[n.tipo], whats: n.whatsapp, cartao: cartaoDeNegocio(n),
  acao: comOrcamento(n.tipo) && !n._gratis ? () => abrirOrcamento(n) : n.tipo === "delivery" ? () => abrirDetalhe(n) : null,
  textoWhats: `Olá! Vi "${n.nome}" no Help Floripa.`, editarHref: `negocios.html?tipo=${n.tipo}`, neg: n
});

// ---------- cartões por tipo ----------
function cabecalhoCartao(n, extras) {
  const topo = el("div", "vt-topo");
  const txt = el("div", "vt-topo-tx");
  txt.appendChild(el("h3", "vt-nome", n.nome || NOMES_TIPO[n.tipo]));
  const sub = el("div", "vt-sub");
  extras.forEach((x) => x && sub.appendChild(x));
  if (n.cidade) { const s = el("span", "vt-local"); s.append(icone("pin"), document.createTextNode(textoCidade(n))); sub.appendChild(s); }
  txt.appendChild(sub);
  topo.append(avatar(n.foto, n.nome), txt);
  return topo;
}

function cartaoServico(n) {
  const c = el("article", "vt-card vt-servico");
  const cats = categoriasDe(n);
  c.appendChild(cabecalhoCartao(n, [estrelasNeg(idNegocio(n), { nome: n.nome, donoId: n.donoId })]));
  const areas = el("div", "vt-areas");
  cats.slice(0, 3).forEach((k) => areas.appendChild(el("span", "vt-tag", nomeCat(n, k))));
  if (cats.length > 3) areas.appendChild(el("span", "vt-tag neutra", `+${cats.length - 3}`));
  (n.diferenciais || []).filter((k) => k === "urgencia" || k === "orcamentoGratis").forEach((k) => { const t = el("span", "vt-tag " + (k === "urgencia" ? "urgente" : "ok")); t.append(icone("check", "vi s"), document.createTextNode(DIFERENCIAIS_SERV[k])); areas.appendChild(t); });
  if (Array.isArray(n.cnh) && n.cnh.length) { const t = el("span", "vt-tag cnh"); t.append(icone("cnh"), document.createTextNode(`CNH ${n.cnh.join(" · ")}`)); areas.appendChild(t); }
  if (areas.children.length) c.appendChild(areas);
  const linha = el("div", "vt-linha-preco");
  if (moeda(n.precoDesde)) { const p = el("div", "vt-preco-desde"); p.append(el("small", null, "a partir de"), el("strong", null, moeda(n.precoDesde))); linha.appendChild(p); }
  const modos = el("div", "vt-modos");
  (n.atendimento || []).forEach((k) => MODOS[k] && modos.appendChild(el("span", "vt-tag neutra", MODOS[k])));
  if (modos.children.length) linha.appendChild(modos);
  if (linha.children.length) c.appendChild(linha);
  if (n.descricao) c.appendChild(el("p", "vt-desc", n.descricao));
  const itens = (n.itens || []).filter((i) => i?.nome).slice(0, 3);
  if (itens.length) {
    const ul = el("ul", "vt-lista-serv");
    itens.forEach((i) => {
      const li = el("li");
      const un = i.unidade && !["fixo", "combinar"].includes(i.unidade) && moeda(i.preco) ? ` ${UNIDADES_SERV[i.unidade]}` : "";
      li.append(el("span", null, i.nome), el("span", null, i.unidade === "combinar" ? "a combinar" : (moeda(i.preco) || "a combinar") + un));
      ul.appendChild(li);
    });
    c.appendChild(ul);
  }
  const rodape = el("div", "vt-rodape");
  rodape.append(linkCriador(n.donoId, donos.get(n.donoId) || {}), botoesNegocio(n));
  c.appendChild(rodape);
  return c;
}

function cartaoDelivery(n) {
  const c = el("article", "vt-card vt-delivery");
  const capa = el("div", "capa");
  porCapa(capa, capaDe(n), "delivery", n.categoria);
  const aberto = abertoAgora(n);
  if (aberto !== null) capa.appendChild(el("span", "vt-tag " + (aberto ? "ok" : "off"), aberto ? "Aberto agora" : "Fechado"));
  capa.appendChild(avatar(n.foto, n.nome, "vt-avatar logo"));
  const corpo = el("div", "corpo");
  const cab = el("div");
  cab.append(el("h3", "vt-nome", n.nome || "Delivery"));
  const sub = el("div", "vt-sub");
  sub.append(estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), el("span", "vt-tag", nomeCategoria(n)));
  if (n.cidade) { const s = el("span", "vt-local"); s.append(icone("pin"), document.createTextNode(textoCidade(n))); sub.appendChild(s); }
  cab.appendChild(sub);
  corpo.appendChild(cab);
  const infos = el("div", "vt-infos");
  if (n.tempoMin || n.tempoMax) { const s = el("span"); s.append(icone("relogio"), el("strong", null, `${n.tempoMin || "?"}–${n.tempoMax || "?"} min`)); infos.appendChild(s); }
  { const s = el("span"); s.append(icone("moto"), el("strong", null, Number(n.taxaEntrega) > 0 ? moeda(n.taxaEntrega) : "Entrega grátis")); infos.appendChild(s); }
  if (moeda(n.pedidoMinimo)) { const s = el("span"); s.append(icone("sacola"), document.createTextNode("mín. "), el("strong", null, moeda(n.pedidoMinimo))); infos.appendChild(s); }
  corpo.appendChild(infos);
  const itens = (n.itens || []).filter((i) => i?.nome).slice(0, 6);
  if (itens.length) {
    const cardapio = el("div", "vt-cardapio");
    itens.forEach((i) => {
      const p = el("div", "vt-prato");
      const f = el("div", "ft");
      if (urlSegura(i.foto)) fundoSuave(f, i.foto);
      p.append(f, el("small", null, i.nome), el("strong", null, moeda(i.preco)));
      cardapio.appendChild(p);
    });
    corpo.appendChild(cardapio);
  } else if (n.descricao) corpo.appendChild(el("p", "vt-desc", n.descricao));
  const rodape = el("div", "vt-rodape");
  rodape.append(linkCriador(n.donoId, donos.get(n.donoId) || {}), botoesNegocio(n));
  corpo.appendChild(rodape);
  c.append(capa, corpo);
  return c;
}

function cartaoLoja(n) {
  const c = el("article", "vt-card vt-loja");
  const extras = [el("span", "vt-tag", CATEGORIAS.lojinha[n.categoria] || "Lojinha")];
  (n.entrega || []).forEach((k) => extras.push(el("span", "vt-tag neutra", k === "entrega" ? "Entrega" : "Retirada")));
  c.appendChild(cabecalhoCartao(n, extras));
  const grade = el("div", "vt-produtos");
  const itens = (n.itens || []).filter((i) => i?.nome).slice(0, 3);
  itens.forEach((i) => {
    const p = el("div", "vt-produto");
    if (urlSegura(i.foto)) fundoSuave(p, i.foto);
    if (moeda(i.preco)) p.appendChild(el("span", null, moeda(i.preco)));
    p.title = i.nome;
    grade.appendChild(p);
  });
  if (!itens.length) { const v = el("div", "vt-produto vazio", "Produtos em breve"); v.style.cssText = "grid-column: 1 / -1; aspect-ratio: auto; min-height: 80px"; grade.appendChild(v); }
  c.appendChild(grade);
  if (n.descricao) c.appendChild(el("p", "vt-desc", n.descricao));
  const rodape = el("div", "vt-rodape");
  rodape.append(linkCriador(n.donoId, donos.get(n.donoId) || {}), botoesNegocio(n));
  c.appendChild(rodape);
  return c;
}

function specsImovel(a) {
  const specs = el("div", "vt-specs");
  [["cama", a.quartos, "quartos"], ["banho", a.banheiros, "banheiros"], ["carro", a.vagas, "vagas"], ["area", a.area ? `${a.area}` : "", "m²"]].forEach(([ic, v, rot]) => {
    const d = el("div");
    const s = el("strong");
    s.append(icone(ic), document.createTextNode(v === 0 || v ? String(v) : "–"));
    d.append(s, document.createTextNode(rot));
    specs.appendChild(d);
  });
  return specs;
}

const CARTAO = { servicos: cartaoServico, delivery: cartaoDelivery, lojinha: cartaoLoja };

// ---------- janela de detalhe ----------
function novaJanela(tipo, rotulo) {
  const fundo = el("div", "vt-modal vitrine");
  fundo.dataset.tipo = tipo;
  fundo.setAttribute("role", "dialog");
  fundo.setAttribute("aria-modal", "true");
  fundo.setAttribute("aria-label", rotulo);
  const caixa = el("div", "caixa vd");
  const fechar = el("button", "fechar");
  fechar.type = "button";
  fechar.setAttribute("aria-label", "Fechar");
  fechar.appendChild(icone("fechar", "vi"));
  caixa.appendChild(fechar);
  fundo.appendChild(caixa);
  const sair = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (e) => { if (e.key === "Escape") sair(); };
  fundo.addEventListener("click", (e) => { if (e.target === fundo) sair(); });
  fechar.addEventListener("click", sair);
  document.addEventListener("keydown", tecla);
  document.body.appendChild(fundo);
  requestAnimationFrame(() => fechar.focus());
  return { fundo, caixa, sair };
}
const titulo4 = (t) => el("h4", null, t);
function fatosBox(lista) {
  const fatos = el("div", "vd-fatos");
  lista.forEach(([ic, valor, rotulo]) => {
    if (valor === "" || valor == null) return;
    const f = el("div", "vd-fato");
    f.append(icone(ic, "vi"), el("strong", null, String(valor)), el("small", null, rotulo));
    fatos.appendChild(f);
  });
  return fatos.children.length ? fatos : null;
}
function barraContato({ proprio, aoEditar, editarHref, sair, texto, whats, textoWhats, aoMensagem, donoId, cartao, aoContar = () => {}, contaMensagem = true }) {
  const barra = el("div", "vd-acoes");
  if (proprio) {
    if (aoEditar) { const b = el("button", "vt-btn pri"); b.type = "button"; b.append(icone("lapis"), document.createTextNode("Editar")); b.addEventListener("click", () => { sair(); aoEditar(); }); barra.appendChild(b); }
    else { const a = el("a", "vt-btn pri"); a.href = editarHref; a.append(icone("lapis"), document.createTextNode("Editar")); barra.appendChild(a); }
    return barra;
  }
  const w = linkWhats(whats, textoWhats, () => aoContar("whats"));
  const m = el("button", "vt-btn " + (w ? "sec" : "pri"));
  m.type = "button";
  m.append(icone("chat"), document.createTextNode(texto));
  m.addEventListener("click", () => { if (contaMensagem) aoContar("mensagem"); aoMensagem(donoId, cartao); });
  barra.appendChild(m);
  if (w) barra.appendChild(w);
  return barra;
}

// ---------- perfil completo do negócio ----------
// opcoes: { fb, eu, dono, proprio, aoMensagem(uid, cartao), aoEditar(n), aoPerfil(uid) }
export function abrirDetalhe(n, opcoes = {}) {
  if (!opcoes._comPlano && n?.tipo) lembrarVisto(n.tipo, idNegocio(n));
  // Precisa do plano do dono para saber o que mostrar (perfil grátis tem limites): lê antes, se ainda não sabe.
  if (n?.donoId && !planosDonos.has(n.donoId) && !opcoes._comPlano) {
    lerPlano(opcoes.fb || fb, n.donoId).catch(() => null).then((pl) => { planosDonos.set(n.donoId, pl); abrirDetalhe(n, { ...opcoes, _comPlano: true }); });
    return;
  }
  n = comLimites(n);
  const semPedido = !!n._gratis;
  const tipo = n.tipo || TIPO;
  const fbx = opcoes.fb || fb, euX = opcoes.eu || eu;
  const dono = opcoes.dono || donos.get(n.donoId) || {};
  const proprio = opcoes.proprio ?? (!!euX && n.donoId === euX.uid);
  const aoMensagem = opcoes.aoMensagem || ((uid, cartao) => prepararConversa(fbx, euX, uid, cartao));
  const { caixa, sair } = novaJanela(tipo, n.nome || "Negócio");
  const fotos = (n.fotos || []).filter(urlSegura);
  // Estatísticas: a visita (uma por pessoa no dia) e cada ação do cliente.
  usarEstat(fbx, euX);
  const origem = opcoes.origem || origemPadrao();
  const neg = negEstat(n, tipo);
  const contar = (acao) => { if (!proprio) registrarAcao(neg, acao, origem); };
  if (!proprio) registrarVisita(neg, origem);

  const capa = el("div", "vd-capa");
  porCapa(capa, capaDe(n), tipo, categoriaDaCapa(n));
  const logo = avatar(n.foto, n.nome, "vt-avatar vd-logo");
  capa.appendChild(logo);
  caixa.appendChild(capa);
  // Flash do negócio: anel na foto (o dono escolhe, ao publicar o flash, em quais negócios ele aparece).
  if (euX) anelNegocio(fbx, euX, logo, { ...n, tipo, id: n.id || idNegocio({ ...n, tipo }) }, {
    aoMensagem: proprio ? null : () => aoMensagem(n.donoId, cartaoDeNegocio({ ...n, tipo })),
    aoPerfil: opcoes.aoPerfil || null
  });
  const ct = el("div", "conteudo");
  if (proprio) {
    const aviso = el("div", "vd-previa");
    aviso.append(el("span", null, "Pré-visualização: é assim que os outros veem seu perfil de negócio."));
    if (semPedido) aviso.append(el("span", null, ` Perfil grátis: aparecem até ${LIMITES_GRATIS.itens} itens e ${LIMITES_GRATIS.fotos} foto, sem capa, links e pedidos pelo Help Floripa. Com um plano, tudo volta.`));
    ct.appendChild(aviso);
  }
  const cab = el("div", "vd-cab");
  cab.appendChild(el("h3", null, n.nome || NOMES_TIPO[tipo]));
  const tags = el("div", "vt-sub");
  if (tipo === "servicos") categoriasDe(n).forEach((k) => tags.appendChild(el("span", "vt-tag", nomeCat(n, k))));
  else if (tipo === "saude") {
    tags.appendChild(el("span", "vt-tag", nomeProfissao(n.saude)));
    (n.saude?.especialidades || []).slice(0, 4).forEach((e) => tags.appendChild(el("span", "vt-tag neutra", e)));
  } else if (tipo !== "imoveis") tags.appendChild(el("span", "vt-tag", nomeCategoria(n)));
  else tags.appendChild(el("span", "vt-tag", ANUNCIANTE[n.tipoAnunciante] || "Anunciante"));
  const sitH = situacaoHorario(n);
  if (sitH) tags.appendChild(el("span", "vt-tag " + (sitH.aberto ? "ok" : "off"), sitH.aberto ? "Aberto agora" : "Fechado"));
  else if (tipo === "delivery") { const ab = abertoAgora(n); if (ab !== null) tags.appendChild(el("span", "vt-tag " + (ab ? "ok" : "off"), ab ? "Aberto agora" : "Fechado")); }
  if (n.cidade) { const s2 = el("span", "vt-local"); s2.append(icone("pin"), document.createTextNode([n.bairro, textoCidade(n)].filter(Boolean).join(", "))); tags.appendChild(s2); }
  const notaCab = el("div", "vd-nota-cab");
  notaCab.appendChild(estrelasNeg(idNegocio({ ...n, tipo }), { nome: n.nome, donoId: n.donoId, fbx }));
  cab.append(tags, notaCab, linkCriador(n.donoId, dono, opcoes.aoPerfil));
  // Confiança: responsável com perfil verificado e CNPJ informado.
  const conf0 = el("div", "vd-selos");
  if (dono.verificado) { const v = el("span", "vd-selo-ok"); v.append(icone("verificado"), document.createTextNode("Responsável verificado")); v.title = "A identidade de quem criou este perfil foi conferida pela equipe do Help Floripa."; conf0.appendChild(v); }
  // Tempo de resposta (média das conversas do dono).
  const resp = respostaDe({ donoId: n.donoId }) || respostaDoPerfil(dono);
  if (resp) { const r = el("span", "vd-selo-resp" + (resp.media <= 60 ? " rapido" : "")); r.append(icone("relogio"), document.createTextNode(resp.media <= 60 ? `Responde rápido · ${tempoResposta(resp.media)}` : `Responde em ${tempoResposta(resp.media)}`)); r.title = "Tempo médio de resposta nas conversas do Help Floripa."; conf0.appendChild(r); }
  if (cnpjTxt(n.cnpj)) { const c = el("span", "vd-selo-cnpj"); c.append(icone("cartao"), document.createTextNode(`CNPJ ${cnpjTxt(n.cnpj)}`)); conf0.appendChild(c); }
  cab.appendChild(conf0); conf0.hidden = !conf0.children.length;
  // Selo do plano pago (lido do plano da conta, guardado 10 min).
  lerPlano(fbx || fb, n.donoId).then((pl) => {
    const antes = planosDonos.has(n.donoId);
    planosDonos.set(n.donoId, pl);
    if (!antes) pintarPromo();
    if (!mostraSelo(pl)) return;
    const pr = el("span", "vd-selo-pro"); pr.append(seloPlano(pl), document.createTextNode(`Negócio ${nomePlano(pl.plano)}`));
    pr.title = `Este negócio assina o plano ${nomePlano(pl.plano)} do Help Floripa.`;
    conf0.prepend(pr); conf0.hidden = false;
  }).catch(() => {});
  ct.appendChild(cab);
  // Saúde: registro no conselho com o link para conferir, como atende e o aviso de emergência.
  if (tipo === "saude") ct.appendChild(blocoSaude(n));

  // Promoção ou cupom com prazo (só com o plano do dono ativo: aparece quando o plano é lido).
  const lugarPromo = el("div", "vd-promo-lugar"); lugarPromo.style.display = "contents";
  ct.appendChild(lugarPromo);
  const pintarPromo = () => {
  const promo = promoAtiva(n);
  lugarPromo.replaceChildren();
  if (promo) {
    const p = el("div", "vd-promo");
    const ic = el("span", "ic"); ic.appendChild(icone("cupom", "vi"));
    const tx = el("div", "tx");
    tx.append(el("small", null, "Promoção"), el("strong", null, promo.titulo));
    if (promo.texto) tx.appendChild(el("p", null, promo.texto));
    tx.appendChild(el("span", "ate", prazoPromo(promo.ate)));
    p.append(ic, tx);
    if (promo.codigo) {
      const b = el("button", "vd-cupom"); b.type = "button";
      b.append(el("span", null, promo.codigo), el("small", null, "Copiar"), icone("copiar"));
      b.setAttribute("aria-label", `Copiar o cupom ${promo.codigo}`);
      b.addEventListener("click", async () => {
        guardarCupom(n, promo.codigo);
        const usar = n.tipo === "delivery" || n.tipo === "lojinha" ? "Ele já entra no seu pedido." : comOrcamento(n.tipo) ? "Ele já entra no seu pedido de orçamento." : n.tipo === "saude" ? "Ele já entra no seu pedido de agendamento." : "Mostre ao falar com o anunciante.";
        try { await navigator.clipboard.writeText(promo.codigo); toast(`Cupom ${promo.codigo} copiado. ${usar}`); } catch { toast(`Cupom ${promo.codigo}. ${usar}`); }
        contar("cupom");
      });
      p.appendChild(b);
    }
    lugarPromo.appendChild(p);
  }
  };
  pintarPromo();

  // Atalhos: Instagram, site, como chegar e compartilhar.
  const links = el("div", "vd-links");
  const linkExt = (ic, rot, href, acao) => {
    const a = el("a", "vd-link"); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.append(icone(ic), el("span", null, rot));
    a.addEventListener("click", () => contar(acao));
    links.appendChild(a);
    return a;
  };
  if (/^[A-Za-z0-9._]{1,30}$/.test(n.instagram || "")) linkExt("instagram", "@" + n.instagram, `https://instagram.com/${n.instagram}`, "instagram");
  if (/^https?:\/\/\S{3,}$/.test(n.site || "")) linkExt("site", "Site", n.site, "site");
  if (n.rua) {
    const end = [[n.rua, n.numero].filter(Boolean).join(", "), n.bairro, textoCidade(n), n.uf].filter(Boolean).join(", ");
    comoChegar(linkExt("rota", "Como chegar", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(end)}`, "rota"),
      { endereco: end, geo: n.geo, perto: () => posicaoDe({ cidade: n.cidade, uf: n.uf, cidadeIbge: n.cidadeIbge }), nome: n.nome || "Destino", sub: [[n.rua, n.numero].filter(Boolean).join(", "), n.bairro].filter(Boolean).join(" · "), toast });
  }
  // Presente: um lanche ou produto desta loja para alguém (presentes.html).
  // Vale-presente (12/11/2026): nos outros perfis (serviço, saúde, oficina, imóveis), um valor para usar ali.
  if (neg.donoId !== window.firebaseAuth?.currentUser?.uid && neg.id) {
    const comItens = (tipo === "delivery" || tipo === "lojinha") && (n.itens || []).some((i) => Number(i.preco) > 0);
    const a = el("a", "vd-link vd-presente"); a.href = `presentes.html?negocio=${encodeURIComponent(neg.id)}${comItens ? "" : "&tipo=vale"}`;
    const sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("class", "i s"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("aria-hidden", "true");
    sv.innerHTML = '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19v-1a1 1 0 00-1-1h-17a1 1 0 00-1 1zM12 7v13.5M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7zM12 7c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7z"/>';
    a.append(sv, el("span", null, "Dar de presente"));
    links.appendChild(a);
  }
  {
    const b = el("button", "vd-link"); b.type = "button";
    b.append(icone("compartilhar"), el("span", null, "Compartilhar"));
    b.addEventListener("click", async () => {
      // Link curto (helpfloripa.com.br/@nome/tipo) quando o dono tem @; vai junto a arte com a foto, o QR e o link.
      const nick = String(dono.nickname || "").toLowerCase();
      const slug = { servicos: "servicos", delivery: "delivery", lojinha: "loja", imoveis: "imoveis", saude: "saude", automotivo: "automotivo" }[tipo];
      const url = /^[a-z0-9._]{3,30}$/.test(nick) && slug ? `${location.origin}/@${nick}/${slug}` : new URL(`${PAGINA_TIPO[tipo]}?negocio=${encodeURIComponent(neg.id)}`, location.href).href;
      b.disabled = true;
      try {
        const { compartilharPerfil } = await import("./qr.js?v=2");
        const r = await compartilharPerfil({ nome: n.nome || NOMES_TIPO[tipo], rotulo: NOMES_TIPO[tipo], cor: CORES_TIPO[tipo], url, foto: urlSegura(n.foto), arquivo: `${slug || "perfil"}-help-floripa.png` });
        if (r === "copiado") toast("Link copiado");
        if (r) contar("compartilhar");
      } catch { toast("Não foi possível compartilhar agora."); }
      finally { b.disabled = false; }
    });
    links.appendChild(b);
  }
  ct.appendChild(links);

  const listaDias = (d) => (Array.isArray(d) && d.length ? (d.length === 7 ? "Todos os dias" : Object.keys(DIAS).filter((k) => d.includes(k)).map((k) => DIAS[k]).join(", ")) : "");
  const listaPag = (p) => (Array.isArray(p) && p.length ? p.filter((k) => PAGAMENTOS[k]).map((k) => PAGAMENTOS[k]).join(", ") : "");
  const fatos = {
    servicos: () => [["sacola", moeda(n.precoDesde) || "A combinar", "a partir de"], ["relogio", sitH ? "" : [listaDias(n.dias), n.horario].filter(Boolean).join(" · "), "atendimento"],
      ["casa", (n.atendimento || []).filter((k) => MODOS[k]).map((k) => MODOS[k]).join(" · "), "como atende"],
      ["pin", n.regiao || "", "região"], ["selo", Number(n.experiencia) > 0 ? `${n.experiencia} ${Number(n.experiencia) === 1 ? "ano" : "anos"}` : "", "experiência"],
      ["cnh", Array.isArray(n.cnh) && n.cnh.length ? n.cnh.join(" · ") : "", "CNH"], ["carro", n.veiculo || "", "veículo"],
      ["cartao", listaPag(n.pagamentos), "pagamento"]],
    delivery: () => [["relogio", sitH ? "" : [listaDias(n.dias), n.horaAbre && n.horaFecha ? `${n.horaAbre}–${n.horaFecha}` : ""].filter(Boolean).join(" · "), "funcionamento"],
      ["moto", n.tempoMin || n.tempoMax ? `${n.tempoMin || "?"}–${n.tempoMax || "?"} min` : "", "tempo de entrega"],
      ["moto", Number(n.taxaEntrega) > 0 ? moeda(n.taxaEntrega) : "Grátis", "taxa de entrega"], ["sacola", moeda(n.pedidoMinimo), "pedido mínimo"],
      ["casa", opcoesRecebimento(n).map((k) => (k === "entrega" ? "Entrega" : "Retirada")).join(" · "), "como receber"],
      ["cartao", listaPag(n.pagamentos), "pagamento"]],
    lojinha: () => [["moto", (n.entrega || []).map((k) => (k === "entrega" ? "Entrega" : "Retirada")).join(" · "), "como receber"],
      ["sacola", (n.itens || []).filter((i) => i?.nome).length || "", "produtos"], ["cartao", listaPag(n.pagamentos), "pagamento"]],
    imoveis: () => [["selo", n.creci || "", "CRECI"]],
    automotivo: () => [["sacola", moeda(n.precoDesde) || "A combinar", "a partir de"], ["relogio", sitH ? "" : [listaDias(n.dias), n.horario].filter(Boolean).join(" · "), "atendimento"],
      ["guincho", (n.atendimento || []).filter((k) => MODOS_AUTO[k]).map((k) => MODOS_AUTO[k]).join(" · "), "como atende"],
      ["pin", n.regiao || "", "região"], ["selo", Number(n.experiencia) > 0 ? `${n.experiencia} ${Number(n.experiencia) === 1 ? "ano" : "anos"}` : "", "experiência"],
      ["cartao", listaPag(n.pagamentos), "pagamento"]],
    saude: () => {
      const sd = n.saude || {}, pub = ehVet(sd) ? PUBLICO_VET : PUBLICO_SAUDE;
      const conv = [sd.particular ? "Particular" : "", ...(sd.convenios || [])].filter(Boolean);
      return [["sacola", [Number(sd.valorConsulta) > 0 ? moeda(sd.valorConsulta) : "", Number(sd.duracao) > 0 ? `${sd.duracao} min` : ""].filter(Boolean).join(" · "), ehVet(sd) ? "consulta veterinária" : "consulta"],
        ["cartao", conv.join(", "), "convênios e particular"],
        ["casa", (sd.modalidades || []).filter((k) => MODALIDADES_SAUDE[k]).map((k) => MODALIDADES_SAUDE[k]).join(" · "), "como atende"],
        ["selo", (sd.publico || []).filter((k) => pub[k]).map((k) => pub[k]).join(", "), ehVet(sd) ? "animais que atende" : "atende"],
        ["chat", (sd.idiomas || []).join(", "), "idiomas"],
        ["check", sd.acessivel ? "Local com acessibilidade" : "", "acessibilidade"],
        ["selo", String(sd.formacao || ""), "formação"],
        ["relogio", sitH ? "" : [listaDias(n.dias), n.horario].filter(Boolean).join(" · "), "atendimento"]];
    }
  }[tipo]();
  if (comOrcamento(tipo) && Array.isArray(n.diferenciais) && n.diferenciais.length) {
    const d = el("div", "vd-diferenciais");
    const difs = tipo === "automotivo" ? DIFERENCIAIS_AUTO : DIFERENCIAIS_SERV;
    n.diferenciais.filter((k) => difs[k]).forEach((k) => { const t = el("span", "vt-tag" + (k === "urgencia" ? " urgente" : "")); t.append(icone("check"), document.createTextNode(difs[k])); d.appendChild(t); });
    if (d.children.length) ct.appendChild(d);
  }
  // Endereço do local (só quando o negócio informou rua): aparece primeiro.
  const endLocal = [[n.rua, n.numero].filter(Boolean).join(", "), n.complemento, n.bairro, textoCidade(n)].filter(Boolean).join(" · ");
  const fb1 = fatosBox([...(n.rua ? [["pin", endLocal, "endereço"]] : []), ...fatos]);
  if (fb1) ct.appendChild(fb1);
  if (n.descricao) { ct.appendChild(titulo4("Sobre")); ct.appendChild(el("p", "texto", n.descricao)); }
  if (sitH) {
    ct.appendChild(titulo4(tipo === "servicos" || tipo === "saude" || tipo === "automotivo" ? "Horário de atendimento" : "Horário de funcionamento"));
    const h = el("div", "vd-horario");
    const st = el("div", "vd-horario-agora " + (sitH.aberto ? "ok" : "off"));
    st.append(el("i"), el("strong", null, sitH.aberto ? "Aberto agora" : "Fechado agora"), el("span", null, sitH.texto));
    h.appendChild(st);
    const hoje = new Date().getDay();
    [1, 2, 3, 4, 5, 6, 0].forEach((k) => {
      const l = el("div", "vd-horario-dia" + (k === hoje ? " hoje" : ""));
      l.append(el("span", null, NOMES_DIA[k] + (k === hoje ? " (hoje)" : "")), el("strong", n.semana[k] ? null : "fechado", n.semana[k] ? horaTxt(n.semana[k]) : "Fechado"));
      h.appendChild(l);
    });
    ct.appendChild(h);
  }

  const itens = (n.itens || []).filter((i) => i?.nome);
  const orcar = (idx = null) => (proprio || semPedido ? null : abrirOrcamento(n, { ...opcoes, fb: fbx, eu: euX, aoMensagem, origem }, idx));
  const agendar = (idx = null) => (proprio || semPedido ? null : abrirAgendamento(n, { ...opcoes, fb: fbx, eu: euX, aoMensagem, origem }, idx));
  if (tipo === "saude" && itens.length) {
    // Consultas e procedimentos com preço e duração; "Agendar" já leva o escolhido.
    ct.appendChild(titulo4(ehVet(n.saude) ? "Consultas e serviços" : "Consultas e procedimentos"));
    const ul = el("div", "vd-servicos");
    (n.itens || []).forEach((i, idx) => {
      if (!i?.nome) return;
      const li = el("div", "vd-serv");
      const tx = el("div", "tx");
      tx.appendChild(el("strong", null, i.nome));
      if (i.duracao) tx.appendChild(el("small", null, `⏱ ${i.duracao}`));
      if (i.descricao) tx.appendChild(el("p", null, i.descricao));
      const pr = el("div", "pr");
      pr.append(el("strong", null, moeda(i.preco) || "Consultar"));
      if (!proprio && !semPedido) {
        const b = el("button", "vd-pedir", "Agendar"); b.type = "button";
        b.addEventListener("click", () => { registrarItem(neg, chaveEstat(i.nome), origem); agendar(idx); });
        pr.appendChild(b);
      }
      li.append(tx, pr);
      ul.appendChild(li);
    });
    ct.appendChild(ul);
  } else if (comOrcamento(tipo) && itens.length) {
    // serviços agrupados por área de atuação, cada um com como cobra, duração e o que inclui
    const cats = categoriasDe(n);
    const comIdx = (n.itens || []).map((i, idx) => ({ i, idx })).filter(({ i }) => i?.nome);
    const grupos = [...cats, ""].map((k) => [k, comIdx.filter(({ i }) => (i.categoria || "") === k || (!k && !cats.includes(i.categoria || "")))]).filter(([, l]) => l.length);
    ct.appendChild(titulo4("Serviços e preços"));
    grupos.forEach(([k, lista]) => {
      if (grupos.length > 1) ct.appendChild(el("div", "vd-subtitulo", k ? nomeCat(n, k) : "Outros serviços"));
      const ul = el("div", "vd-servicos");
      lista.forEach(({ i, idx }) => {
        const li = el("div", "vd-serv");
        const tx = el("div", "tx");
        tx.appendChild(el("strong", null, i.nome));
        const meta = [i.duracao ? `⏱ ${i.duracao}` : ""].filter(Boolean).join(" · ");
        if (meta) tx.appendChild(el("small", null, meta));
        if (i.descricao) tx.appendChild(el("p", null, i.descricao));
        const pr = el("div", "pr");
        const unidade = i.unidade && i.unidade !== "fixo" && i.unidade !== "combinar" ? UNIDADES_SERV[i.unidade] : "";
        pr.append(el("strong", null, i.unidade === "combinar" ? "A combinar" : moeda(i.preco) || "A combinar"));
        if (unidade && moeda(i.preco)) pr.appendChild(el("small", null, unidade));
        if (!proprio && !semPedido) {
          const b = el("button", "vd-pedir", "Pedir");
          b.type = "button";
          b.addEventListener("click", () => { if (!proprio) registrarItem(neg, chaveEstat(i.nome), origem); orcar(idx); });
          pr.appendChild(b);
        }
        li.append(tx, pr);
        ul.appendChild(li);
      });
      ct.appendChild(ul);
    });
  } else if ((tipo === "delivery" || tipo === "lojinha") && itens.length) {
    const comIdx = (n.itens || []).map((i, idx) => ({ i, idx })).filter(({ i }) => i?.nome);
    ct.appendChild(titulo4(tipo === "delivery" ? "Cardápio" : "Produtos"));
    if (!proprio && semPedido) ct.appendChild(el("p", "vd-dica", "Para pedir, fale com o negócio pelo chat ou pelo WhatsApp aqui embaixo."));
    else if (!proprio) ct.appendChild(el("p", "vd-dica", tipo === "delivery" ? "Toque em Adicionar para montar seu pedido. O total vai somando lá embaixo." : "Toque no produto para ver tamanhos, cores e detalhes."));
    const area = el("div", "vd-cardapio-area");
    ct.appendChild(area);
    const barraCarrinho = el("div", "vd-carrinho");
    barraCarrinho.hidden = true;
    const pintarBarraCarrinho = () => {
      if (proprio) return;
      const r = resumoPedido(n, lerCarrinho(n));
      barraCarrinho.hidden = !r.unidades;
      caixa.classList.toggle("com-carrinho", !!r.unidades);
      if (!r.unidades) return;
      barraCarrinho.replaceChildren();
      const info = el("div", "tx");
      const bloco = el("div");
      bloco.append(el("small", null, r.unidades === 1 ? "1 item no carrinho" : `${r.unidades} itens no carrinho`), el("strong", null, reais(r.total) + (r.aCombinar ? " +" : "")));
      info.append(icone("sacola"), el("span", "n", String(r.unidades)), bloco);
      const ver = el("button", "vt-btn pri");
      ver.type = "button";
      ver.append(document.createTextNode("Ver pedido"), icone("avancar"));
      ver.addEventListener("click", () => abrirPedido(n, { ...opcoes, fb: fbx, eu: euX, aoMensagem, origem }, pintarItens));
      barraCarrinho.append(info, ver);
    };
    const opcoesProduto = () => ({ ...opcoes, fb: fbx, eu: euX, aoMensagem, proprio, aoMudarCarrinho: pintarItens, origem, semPedido });
    const pintarItens = () => {
      const carrinho = lerCarrinho(n);
      area.replaceChildren();
      if (tipo === "delivery") {
        // cardápio por seções, cada prato em linha (texto à esquerda, foto à direita)
        const secoes = [...new Set(comIdx.map(({ i }) => i.secao || "Cardápio"))];
        if (secoes.length > 1) {
          const nav = el("div", "vd-secoes");
          secoes.forEach((sName, k) => { const b = el("button", "vd-chip", sName); b.type = "button"; b.addEventListener("click", () => area.querySelectorAll(".vd-secao-tit")[k]?.scrollIntoView({ behavior: "smooth", block: "start" })); nav.appendChild(b); });
          area.appendChild(nav);
        }
        secoes.forEach((sName) => {
          if (secoes.length > 1) area.appendChild(el("div", "vd-secao-tit", sName));
          const box = el("div", "vd-pratos");
          comIdx.filter(({ i }) => (i.secao || "Cardápio") === sName).forEach(({ i, idx }) => {
            const est = estoqueDe(i);
            const row = el("div", "vd-prato" + (est === 0 ? " esgotado" : ""));
            const tx = el("div", "tx");
            tx.appendChild(el("strong", null, i.nome));
            if (i.descricao) tx.appendChild(el("p", null, i.descricao));
            tx.appendChild(precoComDesconto(i));
            const lado = el("div", "lado");
            if (urlSegura(i.foto)) { const f = el("div", "ft"); fundoSuave(f, i.foto); lado.appendChild(f); }
            else lado.classList.add("sem-foto");
            if (!proprio && !semPedido && est !== 0) {
              const chave = chaveItem(i, idx);
              lado.appendChild(controleQtd(carrinho[chave] || 0, limiteItem(i), (q) => { if (q > 0) registrarItem(neg, chaveEstat(i.nome), origem); mudarCarrinho(n, chave, q); pintarItens(); }));
            } else if (est === 0) lado.appendChild(el("span", "vd-selo-inline", "Esgotado"));
            row.append(tx, lado);
            box.appendChild(row);
          });
          area.appendChild(box);
        });
      } else {
        // lojinha: grade de produtos estilo marketplace
        const g = el("div", "vd-itens lojinha");
        comIdx.forEach(({ i, idx }) => {
          const card = cartaoProduto(n, i, idx, { mostrarLoja: false });
          card.addEventListener("click", () => abrirProduto(n, idx, opcoesProduto()));
          if (proprio) {
            const est = estoqueDe(i);
            const v = el("button", "vd-vendi");
            v.type = "button";
            v.append(icone(est === null || est <= 1 ? "lixo" : "check"), document.createTextNode(est === null ? "Tirar da loja" : est <= 1 ? "Vendido · remover" : "Vendi 1"));
            v.addEventListener("click", (e) => { e.stopPropagation(); marcarVendido(idx); });
            card.appendChild(v);
          }
          g.appendChild(card);
        });
        area.appendChild(g);
      }
      pintarBarraCarrinho();
    };
    async function marcarVendido(idx) {
      const item = (n.itens || [])[idx];
      if (!item) return;
      const est = estoqueDe(item);
      const novos = [...n.itens];
      if (est === null || est <= 1) {
        const msg = est === 1 ? `"${item.nome}" foi vendido? Era a última unidade, então ele sai da loja.` : `Tirar "${item.nome}" da loja?`;
        if (!(await confirmarHF({ titulo: est === 1 ? "Última unidade vendida?" : "Tirar da loja?", texto: msg, ok: est === 1 ? "Sim, vendido" : "Tirar", icone: est === 1 ? "check" : "lixo", cor: est === 1 ? "normal" : "perigo" }))) return;
        novos.splice(idx, 1);
      } else novos[idx] = { ...item, estoque: est - 1 };
      try {
        // Pelo servidor (functions/negocios.js), que confere os itens de novo.
        const { acaoNegocios } = await import("./funcoes.js?v=9");
        await acaoNegocios("parcial", { tipo: n.tipo, campos: { itens: novos } });
        n.itens = novos;
        toast(est !== null && est > 1 ? `Venda registrada. Restam ${est - 1}.` : "Produto removido da loja.");
        sair();
        abrirDetalhe(n, opcoes);
        if (TIPO_PAGINA) renderizar();
      } catch { toast("Não foi possível atualizar o produto."); }
    }
    ct.appendChild(barraCarrinho);
    pintarItens();
  }

  if (tipo === "imoveis") {
    // perfil do anunciante: lista todos os imóveis dele
    ct.appendChild(titulo4("Imóveis disponíveis"));
    const grade = el("div", "vd-imoveis");
    grade.appendChild(el("p", "vt-sub", "Carregando imóveis..."));
    ct.appendChild(grade);
    buscarAnuncios(fbx, n.donoId).then((lista) => {
      if (n.preco || n.quartos) lista.push(negocioComoAnuncio(n));
      if (semPedido) lista = umAnuncioGratis(lista);
      grade.replaceChildren();
      if (!lista.length) { grade.appendChild(el("p", "vt-sub", proprio ? "Você ainda não anunciou imóveis. Use Editar para anunciar." : "Nenhum imóvel disponível no momento.")); return; }
      lista.forEach((a) => grade.appendChild(miniImovel(a, () => { sair(); abrirAnuncio({ ...a, donoId: n.donoId }, { ...opcoes, anunciante: n }); })));
    }).catch(() => { grade.replaceChildren(el("p", "vt-sub", "Não foi possível carregar os imóveis.")); });
  } else {
    const galeria = tipo === "delivery" ? [] : fotos;
    if (galeria.length) {
      ct.appendChild(titulo4(comOrcamento(tipo) ? "Trabalhos realizados" : tipo === "saude" ? "O local de atendimento" : "Fotos"));
      const g = el("div", "vd-galeria");
      galeria.forEach((f, i) => { const im = document.createElement("img"); im.src = f; im.alt = `Foto ${i + 1}`; im.loading = "lazy"; g.appendChild(im); });
      ct.appendChild(g);
    }
  }

  ct.appendChild(barraContato({
    proprio, sair, aoEditar: opcoes.aoEditar ? () => opcoes.aoEditar(n) : null, editarHref: `negocios.html?tipo=${tipo}`,
    texto: tipo === "imoveis" ? "Falar com o anunciante" : semPedido ? "Conversar pelo chat" : TEXTO_CONTATO[tipo], whats: n.whatsapp,
    textoWhats: `Olá! Vi "${n.nome}" no Help Floripa.`, aoMensagem: semPedido ? aoMensagem : comOrcamento(tipo) ? () => orcar() : tipo === "saude" ? () => agendar() : aoMensagem, donoId: n.donoId, cartao: cartaoDeNegocio(n),
    aoContar: contar, contaMensagem: semPedido || (!comOrcamento(tipo) && tipo !== "saude")
  }));
  // Avaliar e reclamar: abertos pelo cliente (uma nota por cliente; reclamação com limite justo).
  if (!proprio && euX && fbx) {
    const conf = el("div", "vd-confianca");
    const autor = { nome: euX.displayName || "", foto: euX.photoURL || "" };
    const bA = el("button", "vt-btn sec"); bA.type = "button";
    bA.append(icone("estrela"), document.createTextNode("Avaliar"));
    bA.addEventListener("click", () => avaliarNegocio(fbx, euX, n, { autor, aoAvaliar: (nota, editou) => {
      toast(editou ? "Avaliação atualizada" : "Obrigado pela avaliação!");
      contar("avaliar");
      lerResumo(fbx, "neg_" + idNegocio(n), { recarregar: true }).then((r) => { notasNeg.set(idNegocio(n), r); const e = notaCab.querySelector(".hf-estrelas"); if (e) pintarEstrelas(e, r); });
    } }));
    const bR = el("button", "vt-btn sec reclamar"); bR.type = "button";
    bR.append(icone("alerta"), document.createTextNode("Reclamar"));
    bR.addEventListener("click", () => abrirQueixa(fbx, euX, n, { autor, aoAbrir: (id) => { toast("Reclamação enviada. O negócio tem 7 dias para responder."); setTimeout(() => { location.href = `reclamacoes.html?negocio=${encodeURIComponent(id)}`; }, 1200); } }));
    // Golpe ou perfil falso não precisa de conversa: vai para a equipe analisar.
    const bD = el("button", "vd-denunciar", "Denunciar golpe ou perfil falso"); bD.type = "button";
    bD.addEventListener("click", async () => {
      const { abrirDenuncia } = await import("./denuncias.js?v=33");
      abrirDenuncia({ fb: fbx, eu: euX, tipo: "negocio", alvoId: n.donoId, itemId: idNegocio(n), trecho: [n.nome, n.descricao].filter(Boolean).join(" · "), nomeAlvo: n.nome || "", podeBloquear: false });
    });
    conf.append(bA, bR, el("small", null, "Só avalia ou reclama quem conversou com o negócio pelo chat."), bD);
    ct.appendChild(conf);
  }
  // barra do carrinho fica colada no rodapé, no lugar dos botões de contato
  const bc = ct.querySelector(".vd-carrinho");
  if (bc) ct.insertBefore(bc, ct.lastChild);
  caixa.appendChild(ct);
}

// Registro do conselho (com link para conferir), formas de atendimento e avisos de saúde.
function blocoSaude(n) {
  const sd = n.saude || {}, box = el("div", "vd-saude");
  const reg = textoRegistro(sd), cons = conselhoDe(sd);
  const l1 = el("div", "vd-saude-reg");
  const ic = el("span", "ic"); ic.appendChild(icone("escudo", "vi"));
  const tx = el("div", "tx");
  tx.append(el("small", null, cons ? "Registro profissional" : "Profissão"), el("strong", null, reg || (cons ? `${cons} não informado` : nomeProfissao(sd))));
  if (reg) tx.appendChild(el("span", null, AVISO_REGISTRO));
  l1.append(ic, tx);
  if (reg && SITE_CONSELHO[cons]) {
    const a = el("a", "vd-saude-conf"); a.href = SITE_CONSELHO[cons]; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.append(document.createTextNode(`Conferir no ${cons === "CRM" ? "CFM" : cons}`), icone("avancar"));
    l1.appendChild(a);
  }
  box.appendChild(l1);
  const mods = (sd.modalidades || []).filter((k) => MODALIDADES_SAUDE[k]);
  if (mods.length) {
    const m = el("div", "vd-saude-mod");
    mods.forEach((k) => { const t = el("span", "vt-tag " + k); t.append(icone(k === "online" ? "online" : k === "domicilio" ? "casa" : "estetoscopio"), document.createTextNode(MODALIDADES_SAUDE[k])); m.appendChild(t); });
    box.appendChild(m);
  }
  const av = el("p", "vd-saude-urg"); av.append(icone("alerta"), document.createTextNode(AVISO_EMERGENCIA));
  box.appendChild(av);
  return box;
}
// Pedido de agendamento (vai como cartão na conversa, igual ao orçamento): o que, para quem, como, convênio e quando.
export function abrirAgendamento(n, opcoes = {}, preIdx = null) {
  const fbx = opcoes.fb || fb, euX = opcoes.eu || eu;
  if (!euX) { location.href = "login.html"; return; }
  const sd = n.saude || {}, vet = ehVet(sd);
  const { caixa } = novaJanela("saude", "Agendar consulta");
  caixa.classList.add("vd-pedido");
  const ct = el("div", "conteudo");
  caixa.appendChild(ct);
  const itens = (n.itens || []).map((i, idx) => ({ i, idx })).filter(({ i }) => i?.nome);
  const opServ = itens.length ? Object.fromEntries(itens.map(({ i, idx }) => [String(idx), i.nome])) : { consulta: vet ? "Consulta veterinária" : "Consulta" };
  const mods = (sd.modalidades || []).filter((k) => MODALIDADES_SAUDE[k]);
  const conv = [...(sd.particular || !(sd.convenios || []).length ? ["Particular"] : []), ...(sd.convenios || [])];
  const estado = { servicos: preIdx !== null && opServ[String(preIdx)] ? [String(preIdx)] : Object.keys(opServ).length === 1 ? Object.keys(opServ) : [], quem: vet ? "pet" : "eu", nomeQuem: "", modo: mods.length === 1 ? mods[0] : "", convenio: conv.length === 1 ? conv[0] : "", quando: "", data: "", periodo: "", descricao: "", local: "" };
  const cab = el("div", "vd-cab");
  cab.append(el("h3", null, "Agendar consulta"), linhaNegocioMini(n));
  ct.appendChild(cab);
  ct.appendChild(el("p", "vd-dica", "Escolha o que precisa e quando prefere. O profissional responde pelo chat com o horário disponível."));
  if (Object.keys(opServ).length > 1) ct.appendChild(campoVd("Qual atendimento?", chipsEscolha(opServ, { multi: true, valor: estado.servicos, aoMudar: (v) => { estado.servicos = v; } })));
  const quemBox = el("div");
  const pintarQuem = () => {
    const ops = vet ? { pet: "Meu pet" } : { eu: "Para mim", outra: "Para outra pessoa" };
    quemBox.replaceChildren(campoVd(vet ? "Para qual animal?" : "Para quem?", ...(vet ? [] : [chipsEscolha(ops, { valor: estado.quem, aoMudar: (v) => { estado.quem = v; pintarQuem(); } })])));
    if (vet || estado.quem === "outra") {
      const i = document.createElement("input"); i.className = "vd-input"; i.maxLength = 60; i.value = estado.nomeQuem;
      i.placeholder = vet ? "Nome, espécie e idade (ex.: Thor, cachorro, 4 anos)" : "Nome e idade (ex.: minha mãe, 72 anos)";
      i.addEventListener("input", () => { estado.nomeQuem = i.value; });
      quemBox.lastChild.appendChild(i);
    }
  };
  pintarQuem();
  ct.appendChild(quemBox);
  const modoBox = el("div");
  const pintarModo = () => {
    if (!mods.length) return;
    modoBox.replaceChildren(campoVd("Como prefere ser atendido?", chipsEscolha(Object.fromEntries(mods.map((k) => [k, MODALIDADES_SAUDE[k]])), { valor: estado.modo, aoMudar: (v) => { estado.modo = v; pintarModo(); } })));
    if (estado.modo === "domicilio") {
      const loc = document.createElement("input"); loc.className = "vd-input"; loc.maxLength = 80; loc.value = estado.local;
      loc.placeholder = "Bairro e cidade (ex.: Trindade, Florianópolis)";
      loc.addEventListener("input", () => { estado.local = loc.value; });
      const c = campoVd("Onde?", loc);
      c.appendChild(el("small", "vd-nota", "Mande só o bairro agora. O endereço completo você passa depois de combinar."));
      modoBox.appendChild(c);
    }
  };
  pintarModo();
  ct.appendChild(modoBox);
  if (conv.length > 1) ct.appendChild(campoVd("Particular ou convênio?", chipsEscolha(Object.fromEntries(conv.map((c) => [c, c])), { valor: estado.convenio, aoMudar: (v) => { estado.convenio = v; } })));
  const quandoBox = el("div");
  const opQuando = { primeira: "Primeiro horário livre", agendar: "Escolher o dia", flexivel: "Sou flexível" };
  const pintarQuando = () => {
    quandoBox.replaceChildren(campoVd("Quando?", chipsEscolha(opQuando, { valor: estado.quando, aoMudar: (v) => { estado.quando = v; pintarQuando(); } })));
    if (estado.quando === "agendar") {
      const d = document.createElement("input");
      d.type = "date"; d.className = "vd-input"; d.dataset.titulo = "Qual dia?";
      const hoje = new Date(); d.min = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      d.value = estado.data;
      d.addEventListener("change", () => { estado.data = d.value; });
      const g = el("div", "vd-duas");
      g.append(campoVd("Dia", d), campoVd("Período", chipsEscolha(PERIODOS, { valor: estado.periodo, aoMudar: (v) => { estado.periodo = v; } })));
      quandoBox.appendChild(g);
    }
  };
  pintarQuando();
  ct.appendChild(quandoBox);
  const desc = document.createElement("textarea");
  desc.className = "vd-obs"; desc.maxLength = 400;
  desc.placeholder = vet ? "Ex.: primeira consulta, vacinas atrasadas, está sem comer há 2 dias..." : "Ex.: primeira consulta, retorno, quero tirar uma dúvida sobre...";
  desc.addEventListener("input", () => { estado.descricao = desc.value; });
  const cDesc = campoVd("Algo que o profissional precisa saber? (opcional)", desc);
  cDesc.appendChild(el("small", "vd-nota", "Não mande exames, documentos ou detalhes muito pessoais agora: combine isso direto com o profissional."));
  ct.appendChild(cDesc);
  const urg = el("p", "vd-saude-urg"); urg.append(icone("alerta"), document.createTextNode(AVISO_EMERGENCIA));
  ct.appendChild(urg);
  const cupom = blocoCupom(n, estado);
  if (cupom) ct.appendChild(cupom);
  const montar = () => {
    const nomes = estado.servicos.map((k) => opServ[k]).filter(Boolean);
    const quem = vet ? `Pet: ${estado.nomeQuem.trim()}` : estado.quem === "outra" ? `Para: ${estado.nomeQuem.trim() || "outra pessoa"}` : "Para mim";
    return {
      cupom: cupomDoEstado(estado.cupom),
      servicos: nomes.slice(0, 12), descricao: estado.descricao.trim().slice(0, 400),
      quando: { tipo: estado.quando === "agendar" ? "agendar" : "flexivel", data: estado.quando === "agendar" ? estado.data : "", periodo: estado.quando === "agendar" ? estado.periodo : "" },
      local: estado.modo === "domicilio" ? estado.local.trim().slice(0, 80) : "", modo: estado.modo === "consultorio" ? "local" : estado.modo,
      saude: { quem: quem.slice(0, 80), convenio: String(estado.convenio || "").slice(0, 40), atendimento: MODALIDADES_SAUDE[estado.modo] || "", primeiro: estado.quando === "primeira" }
    };
  };
  const validar = () => {
    if (Object.keys(opServ).length > 1 && !estado.servicos.length) { toast("Escolha o atendimento."); return false; }
    if ((vet || estado.quem === "outra") && estado.nomeQuem.trim().length < 2) { toast(vet ? "Conte qual é o animal." : "Diga para quem é a consulta."); return false; }
    if (mods.length > 1 && !estado.modo) { toast("Escolha como prefere ser atendido."); return false; }
    if (conv.length > 1 && !estado.convenio) { toast("Escolha particular ou o convênio."); return false; }
    if (!estado.quando) { toast("Diga quando prefere."); return false; }
    if (estado.quando === "agendar" && !estado.data) { toast("Escolha o dia."); return false; }
    return true;
  };
  const textoQuandoS = (s) => (s.saude.primeiro ? "Primeiro horário livre" : textoQuando(s.quando));
  const barra = el("div", "vd-acoes");
  const env = el("button", "vt-btn pri"); env.type = "button";
  env.append(icone("chat"), document.createTextNode("Enviar pedido de agendamento"));
  env.addEventListener("click", () => {
    if (!validar()) return;
    const s = montar();
    const cartao = { ...cartaoDeNegocio(n), titulo: `Agendamento · ${n.nome || "Saúde"}`, sub: (s.servicos.join(", ") || "Consulta"), preco: textoQuandoS(s), solicitacao: s };
    contarAcao(n, "orcamento", opcoes.origem);
    document.querySelectorAll(".vt-modal").forEach((m) => m.remove());
    (opcoes.aoMensagem || conversar)(n.donoId, cartao);
  });
  barra.appendChild(env);
  const w = linkWhats(n.whatsapp, "", () => contarAcao(n, "whats", opcoes.origem));
  if (w) {
    w.addEventListener("click", (e) => {
      if (!validar()) { e.preventDefault(); return; }
      const s = montar();
      const txt = [`Olá! Vi seu perfil "${n.nome}" no Help Floripa e gostaria de agendar.`, "",
        s.servicos.length ? `Atendimento: ${s.servicos.join(", ")}` : "", s.saude.quem, s.saude.atendimento ? `Como: ${s.saude.atendimento}` : "",
        s.saude.convenio ? `Pagamento: ${s.saude.convenio}` : "", `Quando: ${textoQuandoS(s)}`, s.local ? `Local: ${s.local}` : "", s.descricao ? `Obs.: ${s.descricao}` : "", textoCupom(s.cupom)].filter(Boolean).join("\n");
      w.href = w.href.split("?")[0] + "?text=" + encodeURIComponent(txt);
    });
    barra.appendChild(w);
  }
  ct.appendChild(barra);
}

function miniImovel(a, aoClicar) {
  const b = el("button", "vd-mini-imovel");
  b.type = "button";
  const f = el("div", "ft");
  porCapa(f, urlSegura((a.fotos || [])[0]), "imoveis", a.categoria);
  f.appendChild(el("span", "vt-tag", FINALIDADE[a.finalidade] || "Imóvel"));
  const tx = el("div", "tx");
  tx.append(el("strong", null, precoImovel(a)), el("span", null, tituloImovel(a)));
  const det = [a.quartos ? `${a.quartos} qto` : "", a.area ? `${a.area} m²` : "", a.bairro || ""].filter(Boolean).join(" · ");
  if (det) tx.appendChild(el("small", null, det));
  b.append(f, tx);
  b.addEventListener("click", aoClicar);
  return b;
}

// ---------- detalhe de um imóvel ----------
// opcoes: { fb, eu, dono, anunciante, aoMensagem, aoPerfil, aoEditar }
export function abrirAnuncio(a, opcoes = {}) {
  lembrarVisto("anuncios", a?.id);
  const fbx = opcoes.fb || fb, euX = opcoes.eu || eu;
  const dono = opcoes.dono || donos.get(a.donoId) || {};
  const anunciante = opcoes.anunciante || negociosImoveis.get(a.donoId) || {};
  const proprio = !!euX && a.donoId === euX.uid;
  const aoMensagem = opcoes.aoMensagem || ((uid, cartao) => prepararConversa(fbx, euX, uid, cartao));
  const { caixa, sair } = novaJanela("imoveis", tituloImovel(a));
  const fotos = (a.fotos || []).filter(urlSegura);
  // Estatísticas do perfil de imóveis do anunciante: visita + qual imóvel foi visto.
  usarEstat(fbx, euX);
  const negIm = { id: `${a.donoId}_imoveis`, donoId: a.donoId, tipo: "imoveis" };
  const origemAn = opcoes.origem || origemPadrao();
  const contarIm = (acao) => { if (!proprio) registrarAcao(negIm, acao, origemAn); };
  if (!proprio) { registrarVisita(negIm, origemAn); if (a.id && !a.legado) registrarItem(negIm, chaveAnuncio(a.id), origemAn); }
  const g = el("div", "vd-fotos");
  if (!fotos.length) { const s = el("div", "vd-sem-foto"); s.appendChild(capaDaArea("imoveis", a.categoria)); g.appendChild(s); }
  fotos.forEach((f, i) => { const im = document.createElement("img"); im.src = f; im.alt = `Foto ${i + 1}`; g.appendChild(im); });
  caixa.appendChild(g);
  if (fotos.length > 1) caixa.appendChild(el("div", "vd-fotos-n", `${fotos.length} fotos · deslize para ver`));
  const ct = el("div", "conteudo");
  const cab = el("div", "vd-cab");
  const preco = el("div", "vd-preco", precoImovel(a));
  const tags = el("div", "vt-sub");
  tags.appendChild(el("span", "vt-tag", FINALIDADE[a.finalidade] || "Imóvel"));
  tags.appendChild(el("span", "vt-tag neutra", (CATEGORIAS.imoveis[a.categoria] && nomeCat(a, a.categoria)) || "Imóvel"));
  if (a.mobiliado) tags.appendChild(el("span", "vt-tag neutra", "Mobiliado"));
  const local = [a.bairro, textoCidade(a)].filter(Boolean).join(", ");
  if (local) { const s = el("span", "vt-local"); s.append(icone("pin"), document.createTextNode(local)); tags.appendChild(s); }
  cab.append(preco, el("h3", null, tituloImovel(a)), tags);
  ct.appendChild(cab);
  ct.appendChild(specsImovel(a));
  const custo = (Number(a.preco) || 0) + (a.finalidade === "aluguel" ? (Number(a.condominio) || 0) + (Number(a.iptu) || 0) : 0);
  const fatos = fatosBox([
    ["pin", a.rua ? [[a.rua, a.numero].filter(Boolean).join(", "), a.complemento].filter(Boolean).join(" · ") : "", "endereço"],
    ["casa", moeda(a.condominio), "condomínio"], ["cartao", moeda(a.iptu), "IPTU / mês"],
    ["sacola", a.finalidade === "aluguel" && custo > Number(a.preco) ? moeda(custo) : "", "total por mês"],
    ["cama", Number(a.suites) > 0 ? String(a.suites) : "", Number(a.suites) === 1 ? "suíte" : "suítes"],
    ["area", a.andar || "", "andar"], ["relogio", a.disponivel || "", "disponível"],
    ["cama", a.finalidade === "temporada" && Number(a.hospedes) > 0 ? `até ${a.hospedes}` : "", "hóspedes"],
    ["selo", a.mobiliado ? "Sim" : "", "mobiliado"]
  ]);
  if (fatos) ct.appendChild(fatos);
  const listaChips = (titulo, chaves, nomes) => {
    const ok = (Array.isArray(chaves) ? chaves : []).filter((k) => nomes[k]);
    if (!ok.length) return;
    ct.appendChild(titulo4(titulo));
    const d = el("div", "vd-caract");
    ok.forEach((k) => { const t = el("span"); t.append(icone("check", "vi s"), document.createTextNode(nomes[k])); d.appendChild(t); });
    ct.appendChild(d);
  };
  listaChips("Características", a.caracteristicas, CARACT_IMOVEL);
  listaChips("Condições", a.condicoes, CONDICOES_IMOVEL);
  if (a.descricao) { ct.appendChild(titulo4("Descrição")); ct.appendChild(el("p", "texto", a.descricao)); }

  // anunciante
  ct.appendChild(titulo4("Anunciante"));
  const box = el("div", "vd-anunciante");
  const info = el("div", "tx");
  info.append(linkCriador(a.donoId, dono, opcoes.aoPerfil));
  const papel = [ANUNCIANTE[anunciante.tipoAnunciante], anunciante.creci ? `CRECI ${anunciante.creci}` : ""].filter(Boolean).join(" · ");
  if (papel) info.appendChild(el("small", null, papel));
  info.appendChild(estrelasNeg(`${a.donoId}_imoveis`, { nome: anunciante.nome || "Anunciante", donoId: a.donoId, fbx }));
  box.appendChild(info);
  ct.appendChild(box);
  // outros imóveis do mesmo anunciante
  const outros = el("div", "vd-imoveis linha");
  ct.appendChild(outros);
  buscarAnuncios(fbx, a.donoId).then((lista) => {
    const resto = lista.filter((x) => x.id !== a.id);
    if (!resto.length) return;
    outros.before(titulo4("Outros imóveis deste anunciante"));
    resto.forEach((x) => outros.appendChild(miniImovel(x, () => { sair(); abrirAnuncio(x, opcoes); })));
  }).catch(() => {});

  ct.appendChild(barraContato({
    proprio, sair, aoEditar: opcoes.aoEditar ? () => opcoes.aoEditar(anunciante) : null, editarHref: "negocios.html?tipo=imoveis",
    texto: "Tenho interesse", whats: a.whatsapp || anunciante.whatsapp, textoWhats: `Olá! Tenho interesse no imóvel "${tituloImovel(a)}" que vi no Help Floripa.`,
    aoMensagem, donoId: a.donoId, cartao: cartaoDeAnuncio(a), aoContar: contarIm
  }));
  if (proprio && a.id && !a.legado) {
    // Fechou negócio? Um toque apaga o anúncio.
    const rotulo = a.finalidade === "venda" ? "Vendido" : "Alugado";
    const fim = el("button", "vt-btn sec");
    fim.type = "button";
    fim.append(icone("check"), document.createTextNode(`${rotulo} · apagar`));
    fim.addEventListener("click", async () => {
      if (!(await confirmarHF({ titulo: `Imóvel ${rotulo.toLowerCase()}?`, texto: "O anúncio será apagado e sai da vitrine.", ok: `${rotulo} · apagar`, icone: "check" }))) return;
      try {
        await fbx.deleteDoc(fbx.doc(fbx.db, "anuncios", a.id));
        toast(`Imóvel marcado como ${rotulo.toLowerCase()} e removido.`);
        sair();
        todos = todos.filter((x) => x.id !== a.id);
        if (TIPO_PAGINA) renderizar();
        opcoes.aoMudar?.();
      } catch { toast("Não foi possível apagar o anúncio."); }
    });
    ct.lastChild.appendChild(fim);
  }
  caixa.appendChild(ct);
}

// ---------- montagem na página ----------
function montarSecao() {
  const main = document.querySelector("main") || document.body;
  const sec = el("section", "vitrine");
  sec.dataset.tipo = TIPO;
  sec.id = "vitrine";
  const cont = el("div", "vt-contagem");
  cont.id = "vtContagem";
  const grade = el("div", "vt-grade");
  grade.id = "vtGrade";
  // Esqueletos no formato do cartão (capa, foto, nome e detalhes) até a lista chegar.
  for (let i = 0; i < 6; i++) { const sk = el("div", "vt-esqueleto"); sk.setAttribute("aria-hidden", "true"); sk.append(el("i", "sk-capa"), el("i", "sk-av"), el("i", "sk-l1"), el("i", "sk-l2"), el("i", "sk-l3")); grade.appendChild(sk); }
  const dest = el("div", "vt-destaques");
  dest.id = "vtDestaques";
  sec.append(dest, cont, grade);
  const cta = main.querySelector(".cta-strip");
  const lugar = document.getElementById("vitrineAqui");
  if (lugar) lugar.replaceWith(sec);
  if (cta) {
    if (!lugar) main.insertBefore(sec, cta);
    const link = cta.querySelector("a");
    if (link) link.href = `negocios.html?tipo=${TIPO}`;
    if (link && !lugar) link.textContent = TEXTOS[TIPO].criar;
  } else if (!lugar) main.appendChild(sec);
}

function filtroAtual() {
  const chip = document.querySelector("#filterChips .chip.active");
  return { cat: chip?.dataset.filter || "todos", termo: semAcento(document.getElementById("searchInput")?.value || "") };
}
function passaCategoria(n, cat) {
  if (cat === "todos") return true;
  const cats = TIPO === "servicos" ? categoriasDe(n) : [n.categoria];
  if (cat.startsWith("c:")) return cats.includes("outros") && (n.categoriaPersonalizada || "") === cat.slice(2);
  // Saúde: "Enfermagem" junta enfermeiros e técnicos de enfermagem.
  if (TIPO === "saude" && cat === "enfermagem") return cats.includes("enfermeiro") || cats.includes("tecEnfermagem");
  return cats.includes(cat) || n.finalidade === cat;
}
// ---------- filtro de local: Estado → Cidade (→ Bairro nos imóveis) ----------
// Guardado no aparelho. Perfis antigos sem estado: a cidade em texto é comparada pelo nome
// (as contas antigas são todas de SC, então "Florianópolis" sem estado conta como SC).
// Lugar escolhido: o MESMO do início ("Você está em", local-escolhido.js, chave hf-busca-local). Mudar aqui muda lá.
let filtroLocal = lerLocal();
let perfilEu = {};
let nomesSC = null;
const nomeSemUf = (c) => semAcento(String(c || "").replace(/\s*[\/,-]\s*[A-Za-z]{2}\s*$/, ""));
function ufDe(n) {
  if (n.uf) return n.uf;
  const m = String(n.cidade || "").match(/[\/,-]\s*([A-Za-z]{2})\s*$/);
  if (m && NOME_UF[m[1].toUpperCase()]) return m[1].toUpperCase();
  return nomesSC?.has(nomeSemUf(n.cidade)) ? "SC" : "";
}
function passaLocal(n) {
  const f = filtroLocal;
  if (!f.uf) return true;
  if (ufDe(n) !== f.uf) return false;
  if (f.cidadeIbge && !(n.cidadeIbge ? Number(n.cidadeIbge) === Number(f.cidadeIbge) : nomeSemUf(n.cidade) === semAcento(f.cidade))) return false;
  return true;
}
const rotuloLocal = () => (!filtroLocal.uf ? "Todo o Brasil" : filtroLocal.cidadeIbge ? textoCidade(filtroLocal) : NOME_UF[filtroLocal.uf]);
function pintarBotaoLocal() {
  const b = document.getElementById("vtLocalBtn"); if (!b) return;
  b.querySelector("span").textContent = rotuloLocal();
  b.classList.toggle("on", !!filtroLocal.uf);
  b.setAttribute("aria-label", `Você está em: ${rotuloLocal()}. Tocar para mudar`);
}
function montarFiltroLocal() {
  const chips = document.getElementById("filterChips");
  if (!chips || document.getElementById("vtLocalBtn")) return;
  const b = el("button", "vt-local-btn"); b.type = "button"; b.id = "vtLocalBtn"; b.setAttribute("aria-haspopup", "dialog");
  b.append(icone("pin"), el("span"), icone("avancar"));
  chips.parentNode.insertBefore(b, chips);
  b.addEventListener("click", abrirFiltroLocal);
  pintarBotaoLocal();
  if (filtroLocal.uf) cidadesDe("SC").then((l) => { nomesSC = new Set(l.map((c) => semAcento(c.nome))); renderizar(); }).catch(() => {});
}
// A mesma folha "Onde você está?" do início: localização atual, cidade do perfil, todo o Brasil ou Estado/Cidade.
// Cor da página (a vitrine fica dentro da .vitrine; folhas abertas no body levam a cor junto).
function coresDaPagina() {
  const cs = getComputedStyle(document.getElementById("vitrine") || document.querySelector(".vitrine") || document.body);
  return { accent: cs.getPropertyValue("--vc").trim(), ink: cs.getPropertyValue("--vc-ink").trim() };
}
async function abrirFiltroLocal() {
  const f = await escolherLocal({ perfil: perfilEu, pedirLocalizacao, esquecerPosicao, cores: coresDaPagina() });
  if (f === null) return;
  await aplicarLocal();
}
// Lugar novo (escolhido aqui, lido do GPS ou mudado em outra página): posição, busca no servidor e lista refeitas.
async function aplicarLocal() {
  filtroLocal = lerLocal();
  if (filtroLocal.uf && !nomesSC) { try { nomesSC = new Set((await cidadesDe("SC")).map((c) => semAcento(c.nome))); } catch {} }
  pintarBotaoLocal();
  if (!fb) return renderizar();
  await definirPosicao(await minhaPosicao(perfilEu).catch(() => null));
  if (localNoServidor) {
    todos = []; negociosImoveis.clear(); cursorNeg = cursorAn = null; maisNeg = maisAn = false;
    try { await carregarLote(true); chipsDinamicos(); } catch (e) { console.warn("Vitrine:", e); }
  }
  renderizar();
}
aoMudarLocal(() => { if (document.getElementById("vtGrade")) aplicarLocal(); }); // carregada em outra página (perfil, conversa) não há lista para refazer

// ---------- Perto de você ----------
// Posição da pessoa (GPS guardado no aparelho ou o centro da cidade do perfil) e a distância de cada item.
let posEu = null, rotuloEu = "";
const kmDe = (n) => (Number.isFinite(n?._km) ? n._km : Infinity);
// Longe demais (outro estado) o número não ajuda: o cartão já diz a cidade.
const distDe = (n) => (posEu && Number.isFinite(n?._km) && n._km <= 300 ? textoDistancia(n._km, n._aprox) : "");
function seloDist(f, n) {
  const t = distDe(n);
  if (!t) return;
  const s = el("span", "vt-dist"); s.append(icone("pin", "vi s"), document.createTextNode(t));
  f.appendChild(s);
}
async function definirPosicao(p) {
  posEu = p;
  rotuloEu = p ? await rotuloPosicao(p) : "";
  if (p) await comDistancia(todos, p);
}
// "Mais perto" sem posição nenhuma: pede a localização (com a cidade do perfil já dá para ordenar).
async function garantirPosicao(ordem) {
  if (ordem !== "perto" || posEu) return;
  try { await definirPosicao(await pedirLocalizacao()); } catch (e) { toast(e?.message || "Ative a localização para ver o que está mais perto."); }
}

// ---------- Filtros (gaveta) ----------
// Opções de cada página, como nos apps de entrega e de imóveis. Ficam guardadas no aparelho;
// os filtros ligados aparecem como etiquetas com "x" logo abaixo da barra.
const nota4 = (n) => { const r = notaDe(n); return !!r?.total && media(r) >= 4; };
const FILTROS = {
  servicos: [
    ["agora", "Atendendo agora", (n) => situacaoHorario(n)?.aberto === true],
    ["nota4", "Nota 4 ou mais", nota4],
    ["promo", "Com promoção", (n) => !!promoAtiva(n)],
    ["urgencia", "Atende urgência", (n) => (n.diferenciais || []).includes("urgencia")],
    ["orcamento", "Orçamento grátis", (n) => (n.diferenciais || []).includes("orcamentoGratis")],
    ["domicilio", "Vai até você", (n) => (n.atendimento || []).includes("domicilio")],
    ["online", "Atende online", (n) => (n.atendimento || []).includes("online")],
    ["garantia", "Dá garantia", (n) => (n.diferenciais || []).includes("garantia")]
  ],
  automotivo: [
    ["agora", "Aberto agora", (n) => situacaoHorario(n)?.aberto === true],
    ["nota4", "Nota 4 ou mais", nota4],
    ["promo", "Com promoção", (n) => !!promoAtiva(n)],
    ["urgencia", "Atende emergência", (n) => (n.diferenciais || []).includes("urgencia")],
    ["orcamento", "Orçamento grátis", (n) => (n.diferenciais || []).includes("orcamentoGratis")],
    ["domicilio", "Vai até você", (n) => (n.atendimento || []).includes("domicilio")],
    ["leva", "Busca e leva o carro", (n) => (n.atendimento || []).includes("leva")],
    ["garantia", "Dá garantia", (n) => (n.diferenciais || []).includes("garantia")],
    ["cartao", "Parcela no cartão", (n) => (n.diferenciais || []).includes("cartao")],
    ["pix", "Aceita Pix", (n) => (n.pagamentos || []).includes("pix")]
  ],
  delivery: [
    ["aberto", "Aberto agora", (n) => abertoAgora(n) === true],
    ["gratis", "Entrega grátis", (n) => !(Number(n.taxaEntrega) > 0)],
    ["rapido", "Até 40 min", (n) => Number(n.tempoMax || n.tempoMin) > 0 && Number(n.tempoMax || n.tempoMin) <= 40],
    ["promo", "Com cupom ou promoção", (n) => !!promoAtiva(n)],
    ["nota4", "Nota 4 ou mais", nota4],
    ["retirada", "Retirada no local", (n) => (n.opcoesEntrega || []).includes("retirada")],
    ["pix", "Aceita Pix", (n) => !Array.isArray(n.pagamentos) || !n.pagamentos.length || n.pagamentos.includes("pix")]
  ],
  lojinha: [
    ["promo", "Com cupom ou promoção", (n) => !!promoAtiva(n)],
    ["desconto", "Produtos com desconto", (n) => (n.itens || []).some((i) => Number(i?.precoAntigo) > Number(i?.preco) && Number(i?.preco) > 0)],
    ["entrega", "Faz entrega", (n) => (n.entrega || ["entrega"]).includes("entrega")],
    ["retirada", "Retirada", (n) => (n.entrega || ["retirada"]).includes("retirada")],
    ["nota4", "Nota 4 ou mais", nota4],
    ["pix", "Aceita Pix", (n) => !Array.isArray(n.pagamentos) || !n.pagamentos.length || n.pagamentos.includes("pix")]
  ],
  saude: [
    ["online", "Atende online", (n) => (n.saude?.modalidades || []).includes("online")],
    ["domicilio", "Atende em casa", (n) => (n.saude?.modalidades || []).includes("domicilio")],
    ["consultorio", "Consultório", (n) => (n.saude?.modalidades || []).includes("consultorio")],
    ["convenio", "Aceita convênio", (n) => (n.saude?.convenios || []).length > 0],
    ["particular", "Particular", (n) => !!n.saude?.particular],
    ["agora", "Atendendo agora", (n) => situacaoHorario(n)?.aberto === true],
    ["nota4", "Nota 4 ou mais", nota4],
    ["registro", "Com registro informado", (n) => !!textoRegistro(n.saude)],
    ["acessivel", "Local acessível", (n) => !!n.saude?.acessivel],
    ["criancas", "Atende crianças", (n) => (n.saude?.publico || []).some((k) => k === "criancas" || k === "bebes")],
    ["promo", "Com promoção", (n) => !!promoAtiva(n)]
  ],
  imoveis: [
    ["mobiliado", "Mobiliado", (a) => !!a.mobiliado],
    ["pets", "Aceita pets", (a) => (a.condicoes || []).includes("pets")],
    ["vaga", "Com vaga", (a) => Number(a.vagas) > 0],
    ["fotos", "Com fotos", (a) => (a.fotos || []).some((f) => urlSegura(f))],
    ["piscina", "Piscina", (a) => (a.caracteristicas || []).includes("piscina")],
    ["vistaMar", "Vista para o mar", (a) => (a.caracteristicas || []).includes("vistaMar")],
    ["semFiador", "Sem fiador", (a) => (a.condicoes || []).includes("semFiador")]
  ]
};
// Grupos da gaveta (título, ícone, chaves de FILTROS). O que não estiver num grupo vai para "Mais opções".
const GRUPOS_FILTRO = {
  servicos: [["Disponibilidade", "relogio", ["agora", "online", "domicilio", "urgencia"]], ["Confiança", "escudo", ["nota4", "garantia"]], ["Preço e ofertas", "cupom", ["orcamento", "promo"]]],
  automotivo: [["Disponibilidade", "relogio", ["agora", "urgencia", "domicilio", "leva"]], ["Confiança", "escudo", ["nota4", "garantia"]], ["Preço e pagamento", "cupom", ["orcamento", "promo", "cartao", "pix"]]],
  delivery: [["Agora", "relogio", ["aberto", "rapido"]], ["Entrega e pagamento", "moto", ["gratis", "retirada", "pix"]], ["Ofertas e avaliação", "cupom", ["promo", "nota4"]]],
  lojinha: [["Ofertas", "cupom", ["promo", "desconto"]], ["Entrega e pagamento", "sacola", ["entrega", "retirada", "pix"]], ["Avaliação", "estrela", ["nota4"]]],
  saude: [["Como atende", "estetoscopio", ["online", "domicilio", "consultorio", "agora"]], ["Pagamento", "cartao", ["convenio", "particular", "promo"]], ["Confiança", "escudo", ["registro", "nota4"]], ["Acessibilidade", "casa", ["acessivel", "criancas"]]],
  imoveis: [["Comodidades", "casa", ["mobiliado", "pets", "vaga", "piscina", "vistaMar"]], ["Condições", "escudo", ["semFiador", "fotos"]]]
};
// Faixas de preço por página: [valor, rótulo]. Freelances = "a partir de"; Saúde = consulta; Imóveis = preço do anúncio.
const PRECOS_FILTRO = {
  servicos: ["Preço a partir de, até", [[0, "Qualquer"], [50, "R$ 50"], [100, "R$ 100"], [200, "R$ 200"], [500, "R$ 500"]]],
  automotivo: ["Preço a partir de, até", [[0, "Qualquer"], [50, "R$ 50"], [100, "R$ 100"], [300, "R$ 300"], [1000, "R$ 1.000"]]],
  saude: ["Consulta até", [[0, "Qualquer"], [100, "R$ 100"], [200, "R$ 200"], [300, "R$ 300"], [500, "R$ 500"]]],
  imoveis: ["Preço até", [[0, "Qualquer"], [1500, "R$ 1.500"], [2500, "R$ 2.500"], [4000, "R$ 4.000"], [500000, "R$ 500 mil"], [1000000, "R$ 1 milhão"]]]
};
const precoFiltro = (n) => (comOrcamento(TIPO) ? Number(n.precoDesde) : TIPO === "saude" ? Number(n.saude?.valorConsulta) : Number(n.preco));
const CHAVE_FILTROS = `hf-filtros-${TIPO}`;
const FILTROS_VAZIO = () => ({ liga: [], quartos: 0, precoMax: 0, raio: 0, bairro: "" });
let filtrosX = FILTROS_VAZIO();
try { const f = JSON.parse(localStorage.getItem(CHAVE_FILTROS) || "null"); if (f) filtrosX = { liga: Array.isArray(f.liga) ? f.liga : [], quartos: Number(f.quartos) || 0, precoMax: Number(f.precoMax) || 0, raio: Number(f.raio) || 0, bairro: typeof f.bairro === "string" ? f.bairro : "" }; } catch {}
const opcoesFiltro = () => FILTROS[TIPO] || [];
const filtrosLigados = (f = filtrosX) => f.liga.filter((k) => opcoesFiltro().some((o) => o[0] === k)).length + (f.quartos ? 1 : 0) + (f.precoMax ? 1 : 0) + (f.raio ? 1 : 0) + (f.bairro ? 1 : 0);
function passaExtras(n, f = filtrosX) {
  for (const k of f.liga) { const o = opcoesFiltro().find((x) => x[0] === k); if (o && !o[2](n)) return false; }
  if (f.raio && posEu && !(kmDe(n) <= f.raio)) return false;
  if (f.precoMax && PRECOS_FILTRO[TIPO] && !(precoFiltro(n) > 0 && precoFiltro(n) <= f.precoMax)) return false;
  if (f.bairro && semAcento(n.bairro || "") !== semAcento(f.bairro)) return false;
  if (TIPO === "imoveis" && f.quartos && !(Number(n.quartos) >= f.quartos)) return false;
  return true;
}
function guardarFiltros() { try { localStorage.setItem(CHAVE_FILTROS, JSON.stringify(filtrosX)); } catch {} }
function montarBotaoFiltros() {
  const chips = document.getElementById("filterChips");
  if (!chips || document.getElementById("vtFiltrosBtn") || !opcoesFiltro().length) return;
  const b = el("button", "vt-filtros-btn"); b.type = "button"; b.id = "vtFiltrosBtn"; b.setAttribute("aria-haspopup", "dialog");
  b.append(icone("filtro"), el("span", null, "Filtros"), el("b"));
  chips.parentNode.insertBefore(b, chips);
  b.addEventListener("click", abrirFiltros);
  const ativos = el("div", "vt-ativos"); ativos.id = "vtAtivos"; ativos.hidden = true;
  chips.parentNode.insertAdjacentElement("afterend", ativos);
  pintarFiltrosAtivos();
}
function pintarFiltrosAtivos() {
  const b = document.getElementById("vtFiltrosBtn"), box = document.getElementById("vtAtivos");
  if (!b || !box) return;
  const n = filtrosLigados();
  b.classList.toggle("on", !!n);
  b.querySelector("b").textContent = n ? String(n) : "";
  b.setAttribute("aria-label", n ? `Filtros, ${n} ligados` : "Filtros");
  box.replaceChildren();
  const pilula = (rot, tirar) => { const p = el("button", "vt-ativo"); p.type = "button"; p.append(el("span", null, rot), icone("fechar")); p.setAttribute("aria-label", `Tirar o filtro ${rot}`); p.addEventListener("click", () => { tirar(); guardarFiltros(); pintarFiltrosAtivos(); renderizar(); }); box.appendChild(p); };
  filtrosX.liga.forEach((k) => { const o = opcoesFiltro().find((x) => x[0] === k); if (o) pilula(o[1], () => { filtrosX.liga = filtrosX.liga.filter((x) => x !== k); }); });
  if (filtrosX.quartos) pilula(`${filtrosX.quartos}+ quartos`, () => { filtrosX.quartos = 0; });
  if (filtrosX.precoMax) pilula(`Até ${moeda(filtrosX.precoMax)}`, () => { filtrosX.precoMax = 0; });
  if (filtrosX.raio) pilula(`Até ${filtrosX.raio} km`, () => { filtrosX.raio = 0; });
  if (filtrosX.bairro) pilula(filtrosX.bairro, () => { filtrosX.bairro = ""; });
  if (n > 1) { const l = el("button", "vt-ativo limpar", "Limpar tudo"); l.type = "button"; l.addEventListener("click", () => { filtrosX = FILTROS_VAZIO(); guardarFiltros(); pintarFiltrosAtivos(); renderizar(); }); box.appendChild(l); }
  box.hidden = !n;
}
// Ordenação da página (a mesma das abas em cima da lista), para escolher também dentro dos filtros.
function ordemDaPagina() {
  if (comOrcamento(TIPO)) return [ORDENS_SERV, () => ordemServ, (k) => { ordemServ = k; }];
  if (TIPO === "saude") return [ORDENS_SAUDE, () => ordemSaude, (k) => { ordemSaude = k; }];
  if (TIPO === "delivery") return [ORDENS_DELIVERY, () => ordemDelivery, (k) => { ordemDelivery = k; }];
  if (TIPO === "lojinha") return [ORDENS_PRODUTO, () => ordemProduto, (k) => { ordemProduto = k; }];
  return [ORDENS_IMOVEL, () => ordemImovel, (k) => { ordemImovel = k; }];
}
// Gaveta de filtros: onde você está, distância, ordenar, opções em grupos (com quantos têm cada uma), preço,
// quartos e bairro (Imóveis). O botão de baixo mostra quantos resultados ficam, ao vivo.
function abrirFiltros() {
  if (document.getElementById("vtFiltrosPop")) return;
  const rasc = { ...filtrosX, liga: [...filtrosX.liga] };
  const [ordens, ordemAtual, mudarOrdem] = ordemDaPagina();
  let ordemRasc = ordemAtual();
  const fundo = el("div", "vt-local-fundo vt-filtros-fundo vf"); fundo.id = "vtFiltrosPop";
  // A gaveta fica fora da .vitrine: leva junto a cor da página.
  const cor = coresDaPagina();
  if (cor.accent) fundo.style.setProperty("--vc", cor.accent);
  if (cor.ink) fundo.style.setProperty("--vc-ink", cor.ink);
  const cx = el("div", "vf-pop"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.setAttribute("aria-label", "Filtros");
  const topo = el("div", "vf-topo");
  const tt = el("div", "vf-tit"); const sub = el("small");
  tt.append(el("strong", null, "Filtros"), sub);
  const x = el("button", "vf-x"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.dataset.fechar = ""; x.appendChild(icone("fechar"));
  topo.append(el("span", "vf-alca"), tt, x);
  const corpo = el("div", "vf-corpo");
  const rod = el("div", "vf-rod");
  const limpar = el("button", "vf-limpar", "Limpar tudo"); limpar.type = "button";
  const aplicar = el("button", "vf-aplicar"); aplicar.type = "button";
  rod.append(limpar, aplicar);
  const sec = (titulo, ic, extra) => {
    const d = el("section", "vf-sec");
    const h = el("h4"); const i = el("span", "vf-ic"); i.appendChild(icone(ic, "vi s")); h.append(i, el("span", null, titulo));
    if (extra) h.appendChild(extra);
    d.appendChild(h); resto.appendChild(d); return d;
  };
  // 1) Onde você está: escolhido AQUI MESMO (sem abrir outra janela). Montado uma vez para não perder o que a pessoa
  // digita; o resto da gaveta é redesenhado embaixo. Cada mudança vale na hora para o início e todas as vitrines.
  const secLocal = el("section", "vf-sec vf-local");
  const resto = el("div");
  corpo.append(secLocal, resto);
  {
    const h = el("h4"); const i = el("span", "vf-ic"); i.appendChild(icone("pin", "vi s")); h.append(i, el("span", null, "Onde você está"));
    const onde = el("div", "vf-onde");
    const ondeTx = el("span", "vf-onde-tx"); const ondeNome = el("strong"), ondeSub = el("small");
    ondeTx.append(ondeNome, ondeSub); onde.append(icone("pin", "vi"), ondeTx);
    const pintarOnde = (sub) => {
      ondeNome.textContent = rotuloLocal();
      ondeSub.textContent = sub || (!filtroLocal.uf ? "Mostrando de todas as cidades" : !escolhaManual() && posEu?.origem === "gps" ? "Pela sua localização" : "Escolhido por você");
    };
    const ops = el("div", "vf-chips vf-local-ops");
    const op = (rot, ic) => { const b = el("button", "vf-chip"); b.type = "button"; b.append(icone(ic, "vi s"), el("span", null, rot)); ops.appendChild(b); return b; };
    const bGps = op("Usar minha localização", "rota");
    const cidPerfil = perfilEu?.uf && perfilEu?.cidade ? perfilEu : null;
    const bPerfil = cidPerfil ? op("Minha cidade", "casa") : null;
    const bBrasil = op("Todo o Brasil", "pin");
    const campos = el("div", "vf-campos");
    const aviso = el("small", "vf-aviso"); aviso.hidden = true;
    let salvando = 0;
    const salvarAqui = async (f, { gps = false } = {}) => {
      aviso.hidden = true;
      if (!gps && f.uf) esquecerPosicao();
      marcarManual(!gps); salvarLocal(f);
      const meu = ++salvando;
      pintarOnde("Atualizando...");
      await aplicarLocal();
      if (meu !== salvando) return;
      pintarOnde(); pintar();
    };
    let local = null;
    local = camposEndereco(campos, {
      campos: ["uf", "cidade"], obrigatorios: [], valor: filtroLocal, rotuloCidade: "Cidade (opcional)",
      aoMudar: () => {
        const v = local?.ler(); if (!v) return;
        if (v.cidadeIbge && Number(v.cidadeIbge) !== Number(filtroLocal.cidadeIbge)) salvarAqui({ uf: v.uf, cidade: v.cidade, cidadeIbge: v.cidadeIbge });
        else if (!v.cidadeIbge && v.uf !== (filtroLocal.uf || "")) salvarAqui(v.uf ? { uf: v.uf } : {});
      }
    });
    campos.querySelectorAll(".opcional").forEach((o) => o.remove());
    // Atualizar: mostra onde a pessoa está e preenche Estado/Cidade; ela pode trocar se quiser.
    bGps.addEventListener("click", async () => {
      const t = bGps.querySelector("span"); t.textContent = "Localizando..."; bGps.disabled = true;
      try {
        const p = await pedirLocalizacao();
        const c = p?.cidadeIbge ? await cidadePorCodigo(p.cidadeIbge) : null;
        if (!c) throw new Error("Não achamos a sua cidade. Escolha abaixo.");
        await local.definir({ uf: c.uf, cidade: c.cidade, cidadeIbge: c.cidadeIbge });
        await salvarAqui({ uf: c.uf, cidade: c.cidade, cidadeIbge: c.cidadeIbge }, { gps: true });
      } catch (e) { aviso.textContent = e?.message || "Não deu para pegar a sua localização."; aviso.hidden = false; }
      t.textContent = "Usar minha localização"; bGps.disabled = false;
    });
    bPerfil?.addEventListener("click", async () => {
      const f = cidPerfil.cidadeIbge ? { uf: cidPerfil.uf, cidade: cidPerfil.cidade, cidadeIbge: Number(cidPerfil.cidadeIbge) } : { uf: cidPerfil.uf };
      await local.definir(f); salvarAqui(f);
    });
    bBrasil.addEventListener("click", async () => { await local.definir({}); salvarAqui({}); });
    secLocal.append(h, onde, ops, campos, aviso);
    pintarOnde();
  }
  const chip = (rot, on, mudar, n = null) => {
    const c = el("button", "vf-chip" + (on ? " on" : "")); c.type = "button"; c.setAttribute("aria-pressed", String(on));
    if (on) c.appendChild(icone("check", "vi s"));
    c.appendChild(el("span", null, rot));
    if (n !== null) c.appendChild(el("em", null, String(n)));
    if (n === 0 && !on) c.classList.add("zero");
    c.addEventListener("click", () => { mudar(); pintar(); });
    return c;
  };
  // Lista da página sem os filtros da gaveta (categoria, lugar e busca já valem): base das contagens.
  const { cat, termo } = filtroAtual();
  const base = () => todos.filter((n) => passaCategoria(n, cat) && passaLocal(n) && (!termo || textoBusca(n).includes(termo)));
  const pintar = () => {
    const rolagem = corpo.scrollTop;
    resto.replaceChildren();
    const lista = base();
    const com = (f) => lista.filter((n) => passaExtras(n, f)).length;
    // 2) Distância (com GPS é exata; com a cidade, aproximada)
    if (posEu) {
      const s1 = sec("Distância", "rota", el("small", "vf-dica", posEu.origem === "gps" ? `de ${rotuloEu || "você"}` : "aproximada, pelo centro da cidade"));
      const g = el("div", "vf-seg");
      [[0, "Qualquer"], [2, "2 km"], [5, "5 km"], [10, "10 km"], [25, "25 km"], [50, "50 km"]].forEach(([v, rot]) => g.appendChild(chip(rot, rasc.raio === v, () => { rasc.raio = v; })));
      s1.appendChild(g);
    }
    // 3) Ordenar por
    const s2 = sec("Ordenar por", "filtro");
    const go = el("div", "vf-chips");
    Object.entries(ordens).forEach(([k, [rot]]) => go.appendChild(chip(rot, ordemRasc === k, () => { ordemRasc = k; })));
    s2.appendChild(go);
    // 4) Opções em grupos, com quantos resultados cada uma deixaria
    const usadas = new Set();
    const grupos = [...(GRUPOS_FILTRO[TIPO] || [])];
    const sobra = opcoesFiltro().map((o) => o[0]).filter((k) => !grupos.some((g) => g[2].includes(k)));
    if (sobra.length) grupos.push(["Mais opções", "mais", sobra]);
    grupos.forEach(([titulo, ic, chaves]) => {
      const ops = chaves.map((k) => opcoesFiltro().find((o) => o[0] === k)).filter(Boolean).filter((o) => !usadas.has(o[0]));
      if (!ops.length) return;
      const sx = sec(titulo, ic);
      const g = el("div", "vf-chips");
      ops.forEach(([k, rot]) => {
        usadas.add(k);
        const on = rasc.liga.includes(k);
        const n = com({ ...rasc, liga: on ? rasc.liga : [...rasc.liga, k] });
        g.appendChild(chip(rot, on, () => { rasc.liga = on ? rasc.liga.filter((y) => y !== k) : [...rasc.liga, k]; }, n));
      });
      sx.appendChild(g);
    });
    // 5) Preço
    if (PRECOS_FILTRO[TIPO]) {
      const [tit, faixas] = PRECOS_FILTRO[TIPO];
      const sp = sec(tit, "cupom");
      const g = el("div", "vf-chips");
      faixas.forEach(([v, rot]) => g.appendChild(chip(rot, rasc.precoMax === v, () => { rasc.precoMax = v; })));
      sp.appendChild(g);
    }
    // 6) Imóveis: quartos e bairro (os bairros que têm anúncio no lugar escolhido)
    if (TIPO === "imoveis") {
      const sq = sec("Quartos", "cama");
      const g = el("div", "vf-seg");
      [[0, "Todos"], [1, "1+"], [2, "2+"], [3, "3+"], [4, "4+"]].forEach(([v, rot]) => g.appendChild(chip(rot, rasc.quartos === v, () => { rasc.quartos = v; })));
      sq.appendChild(g);
      const bairros = new Map();
      lista.forEach((a) => { const b = String(a.bairro || "").trim(); if (b) bairros.set(semAcento(b), [b, (bairros.get(semAcento(b))?.[1] || 0) + 1]); });
      if (bairros.size > 1 || rasc.bairro) {
        const sb = sec("Bairro", "casa");
        const gb = el("div", "vf-chips");
        gb.appendChild(chip("Todos", !rasc.bairro, () => { rasc.bairro = ""; }));
        [...bairros.values()].sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([b, q]) => gb.appendChild(chip(b, semAcento(rasc.bairro) === semAcento(b), () => { rasc.bairro = semAcento(rasc.bairro) === semAcento(b) ? "" : b; }, q)));
        sb.appendChild(gb);
      }
    }
    const total = com(rasc), n = filtrosLigados(rasc);
    sub.textContent = n ? `${n} ${n === 1 ? "filtro ligado" : "filtros ligados"}` : `${lista.length} ${lista.length === 1 ? "resultado" : "resultados"} em ${rotuloLocal()}`;
    aplicar.textContent = total ? `Ver ${total} ${total === 1 ? "resultado" : "resultados"}` : "Nenhum resultado";
    aplicar.disabled = !total && n > 0;
    limpar.disabled = !n;
    corpo.scrollTop = rolagem;
  };
  cx.append(topo, corpo, rod); fundo.appendChild(cx); document.body.appendChild(fundo);
  const fechar = () => { fundo.remove(); document.removeEventListener("keydown", tecla); document.getElementById("vtFiltrosBtn")?.focus(); };
  const tecla = (e) => { if (e.key === "Escape") fechar(); };
  document.addEventListener("keydown", tecla);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  x.addEventListener("click", fechar);
  limpar.addEventListener("click", () => { Object.assign(rasc, FILTROS_VAZIO()); pintar(); });
  aplicar.addEventListener("click", async () => {
    filtrosX = rasc; guardarFiltros(); pintarFiltrosAtivos();
    const mudouOrdem = ordemRasc !== ordemAtual();
    mudarOrdem(ordemRasc); fechar();
    if (mudouOrdem) await garantirPosicao(ordemRasc);
    renderizar(); document.getElementById("vitrine")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  pintar();
  setTimeout(() => cx.querySelector(".vf-local-ops .vf-chip")?.focus({ preventScroll: true }), 60);
}

function textoBusca(n) {
  const cats = TIPO === "servicos" ? categoriasDe(n) : [n.categoria];
  return [n.nome, n.titulo, n.descricao, n.cidade, n.uf, NOME_UF[n.uf], n.bairro, n.regiao, n.categoriaPersonalizada, ...cats.map((c) => CATEGORIAS[TIPO]?.[c]), ...(TIPO === "servicos" ? cats.map((c) => PALAVRAS_SERV[c]) : TIPO === "automotivo" ? cats.map((c) => PALAVRAS_AUTO[c]) : []),
    ...(n.itens || []).map((i) => [i?.nome, i?.descricao, i?.secao, i?.marca].join(" ")), n.veiculo, donos.get(n.donoId)?.nome,
    ...(n.saude ? [nomeProfissao(n.saude), conselhoDe(n.saude), ...(n.saude.especialidades || []), ...(n.saude.convenios || []), n.saude.formacao] : [])].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Carrossel horizontal com título (arrasta com o dedo; setas no computador).
// Fileira no estilo dos apps de música: título grande, frase embaixo (`sub`), "›" para ver tudo (`mais`) e, quando
// é uma fileira personalizada, a foto de quem originou ("Parecido com" + nome: `foto` + `pre`).
function carrossel(titulo, itens, classe = "", { sub = "", mais = null, foto = null, pre = "" } = {}) {
  const sec = el("div", "vt-carrossel " + classe);
  const topo = el("div", "vt-car-topo");
  const tit = el("div", "vt-car-tit");
  if (foto) { tit.classList.add("com-foto"); tit.appendChild(foto); }
  const tx = el("div", "vt-car-tx");
  if (pre) tx.appendChild(el("small", "vt-car-pre", pre));
  tx.appendChild(el("h3", null, titulo));
  if (sub) tx.appendChild(el("p", "vt-car-sub", sub));
  tit.appendChild(tx);
  topo.appendChild(tit);
  const setas = el("div", "vt-setas");
  const trilho = el("div", "vt-trilho");
  [["voltar", -1], ["avancar", 1]].forEach(([ic, dir]) => {
    const b = el("button");
    b.type = "button";
    b.setAttribute("aria-label", dir < 0 ? "Anteriores" : "Próximos");
    b.appendChild(icone(ic === "voltar" ? "avancar" : "avancar"));
    if (dir < 0) b.classList.add("esq");
    b.addEventListener("click", () => trilho.scrollBy({ left: dir * trilho.clientWidth * 0.85, behavior: "smooth" }));
    setas.appendChild(b);
  });
  topo.appendChild(setas);
  if (mais) {
    const m = el("button", "vt-car-mais"); m.type = "button"; m.setAttribute("aria-label", `Ver tudo: ${titulo}`);
    m.appendChild(icone("avancar")); m.addEventListener("click", mais); topo.appendChild(m);
  }
  itens.forEach((x) => trilho.appendChild(x));
  sec.append(topo, trilho);
  return sec;
}

// ---------- Fileiras personalizadas (como o início dos apps de música, com a cara da Help Floripa) ----------
// Vistos por você: guardado só no aparelho, por tipo de página.
const chaveVistos = (tipo) => `hf-vistos-${tipo}`;
function lembrarVisto(tipo, id) {
  if (!id) return;
  try {
    const l = JSON.parse(localStorage.getItem(chaveVistos(tipo)) || "[]").filter((x) => x !== id);
    localStorage.setItem(chaveVistos(tipo), JSON.stringify([id, ...l].slice(0, 12)));
  } catch {}
}
const vistosDe = (tipo) => { try { return JSON.parse(localStorage.getItem(chaveVistos(tipo)) || "[]"); } catch { return []; } };
const NOME_LISTA = { servicos: ["profissional", "profissionais"], delivery: ["restaurante", "restaurantes"], lojinha: ["produto", "produtos"], saude: ["profissional", "profissionais"], automotivo: ["perfil", "perfis"], imoveis: ["imóvel", "imóveis"] };
const quantos = (n) => `${n} ${NOME_LISTA[TIPO]?.[n === 1 ? 0 : 1] || (n === 1 ? "item" : "itens")}`;
const recenteMs = (x) => tsMs(x.criadoEm || x.atualizadoEm);
// Fileiras que toda vitrine ganha antes das categorias: Vistos por você, Parecido com (o último visto), Em promoção,
// "Perto de você" é até 100 km: antes entrava quem estava a 2.600 km quando não havia ninguém por perto.
const PERTO_KM = 100;
const ehPerto = (x) => kmDe(x) <= PERTO_KM;
// Perto de você e Chegaram agora. `idDe`/`catsDe` dizem como achar o item e a categoria dele.
function fileirasDaPagina(lista, { tile, tipoVistos, idDe, catsDe, nomeDe, fotoDe, promo = true }) {
  const out = [];
  const porId = new Map(lista.map((x) => [idDe(x), x]));
  const vistos = vistosDe(tipoVistos).map((id) => porId.get(id)).filter(Boolean);
  if (vistos.length) out.push(carrossel("Vistos por você", vistos.slice(0, 10).map(tile), "top-cat", { sub: "Para voltar rápido em quem você já olhou." }));
  const base = vistos[0];
  if (base) {
    const cats = new Set(catsDe(base));
    const parecidos = lista.filter((x) => x !== base && catsDe(x).some((c) => cats.has(c))).slice(0, 40);
    const parecidosJ = justo(parecidos).slice(0, 10);
    if (parecidosJ.length >= 2) out.push(carrossel(nomeDe(base), parecidosJ.map(tile), "top-cat", { pre: "Parecido com", foto: fotoDe(base) }));
  }
  if (promo) {
    const comPromo = justo(lista.filter((x) => promoAtiva(x)));
    if (comPromo.length) out.push(carrossel("Em promoção", comPromo.slice(0, 10).map(tile), "top-cat", { sub: "Cupons e ofertas de quem anuncia aqui." }));
  }
  if (posEu) {
    const perto = lista.filter(ehPerto).sort((a, b) => kmDe(a) - kmDe(b)).slice(0, 10);
    if (perto.length >= 2) out.push(carrossel("Perto de você", perto.map(tile), "top-cat", { sub: posEu.origem === "gps" ? `Os mais perto de ${rotuloEu || "você"}.` : `Pela sua cidade: ${rotuloEu || rotuloLocal()}.`, mais: async () => { await mudarOrdemPagina("perto"); } }));
  }
  const mes = Date.now() - 30 * 864e5;
  const novos = lista.filter((x) => recenteMs(x) > mes).sort((a, b) => recenteMs(b) - recenteMs(a)).slice(0, 10);
  if (novos.length >= 2) out.push(carrossel("Chegaram agora", novos.map(tile), "top-cat", { sub: "Novos no Help Floripa nos últimos 30 dias." }));
  return out;
}
// "›" do Perto de você: ordena a lista toda pelo mais perto e desce até ela.
async function mudarOrdemPagina(k) {
  const [ordens, , mudar] = ordemDaPagina();
  if (!ordens[k]) return;
  mudar(k); await garantirPosicao(k); renderizar();
  document.getElementById("vtGrade")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function tornarClicavel(c, abrir, rotulo) {
  c.tabIndex = 0;
  c.setAttribute("role", "button");
  c.setAttribute("aria-label", rotulo);
  c.addEventListener("click", abrir);
  c.addEventListener("keydown", (e) => { if (e.target === c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(); } });
  return c;
}

// ---------- Freelances: destaques de cada categoria + grade compacta ----------
const notaDe = (n) => notasNeg.get(TIPO === "imoveis" ? `${n.donoId}_imoveis` : idNegocio(n));
const tsMs = (t) => t?.toMillis?.() ?? 0;
// Média ajustada: com poucas notas, puxa para 3,5 (um 5,0 com 1 nota não passa quem tem 4,8 com 30).
function pontuacao(n) { const r = notaDe(n); if (!r?.total) return 0; return (media(r) * r.total + 3.5 * 2) / (r.total + 2); }
// Peso no revezamento: nota alta aparece mais; sem nota ainda entra, com peso pequeno.
function pesoServ(n) { const r = notaDe(n); if (!r?.total) return 1; const m = media(r); return 1 + (m * m * (1 + Math.log1p(r.total))) / 5; }
// ---------- ordem justa (relevancia.js): todos passam pelo topo; 1 espaço a cada 5 é de quem tem plano ----------
// Perfil completo: foto, descrição, bairro, capa/fotos e itens/preço (o que um cliente procura antes de chamar).
function completoDe(n) {
  const tem = [urlSegura(n.foto) || (n.fotos || []).some(urlSegura), String(n.descricao || "").length >= 40, !!n.bairro,
    !!(urlSegura(n.capa) || (n.fotos || []).filter(urlSegura).length > 1), !!((n.itens || []).length || n.precoDesde || n.preco || n.saude?.profissao)];
  return tem.filter(Boolean).length / tem.length;
}
function dadosRel(n, extra = {}) {
  const r = notaDe(n);
  return {
    id: n.id, media: r?.total ? media(r) : 0, total: r?.total || 0, resposta: respostaDe(n)?.media, completo: completoDe(n),
    atualizadoEm: tsMs(n.atualizadoEm), criadoEm: tsMs(n.criadoEm || n.atualizadoEm), km: kmDe(n),
    mesmaCidade: !!filtroLocal.cidadeIbge && Number(n.cidadeIbge) === Number(filtroLocal.cidadeIbge),
    nivel: nivelDe(n), verificado: !!donos.get(n.donoId)?.verificado,
    fator: TIPO === "delivery" && n.tipo === "delivery" && abertoAgora(n) === false ? 0.75 : 1, ...extra
  };
}
const sementeRel = () => eu?.uid || "visitante";
// marcar = quantos do começo contam como "vistos no topo" (a pessoa vê menos quem já viu muito).
const justo = (lista, marcar = 0) => ordenarJusto(lista, dadosRel, { dono: (n) => n.donoId, semente: sementeRel(), marcar });
const justoProd = (lista, marcar = 0) => ordenarJusto(lista, (x) => dadosRel(x.n, { id: `${x.n.id}:${x.idx}` }), { dono: (x) => x.n.donoId, semente: sementeRel(), marcar });
const pesoJusto = (n) => relevancia(dadosRel(n), { semente: sementeRel() });
// Ordena a lista pela ordem escolhida: a 3ª posição de cada ordem (quando existe) ordena a lista toda (a justa).
const ordenarPor = (ordens, k, lista) => (ordens[k]?.[2] ? ordens[k][2](lista) : [...lista].sort(ordens[k][1]));
const ehJusta = (ordens, k) => !!ordens[k]?.[2];
const MAIS_AVALIADOS = (nota) => ["Mais bem avaliados", (a, b) => nota(b) - nota(a)];
const ORDENS_SERV = {
  melhores: ["Relevância", proPrimeiro((a, b) => pontuacao(b) - pontuacao(a) || (notaDe(b)?.total || 0) - (notaDe(a)?.total || 0)), (l) => justo(l, 8)],
  nota: MAIS_AVALIADOS((n) => pontuacao(n) + (notaDe(n)?.total || 0) / 1e4),
  novos: ["Novos", (a, b) => tsMs(b.criadoEm || b.atualizadoEm) - tsMs(a.criadoEm || a.atualizadoEm)],
  preco: ["Menor preço", (a, b) => (Number(a.precoDesde) || Infinity) - (Number(b.precoDesde) || Infinity)],
  maior: ["Maior preço", (a, b) => (Number(b.precoDesde) || 0) - (Number(a.precoDesde) || 0)],
  perto: ["Mais perto", (a, b) => kmDe(a) - kmDe(b)]
};
let ordemServ = "melhores";
let pararGiro = null;
// ---------- Freelances: bolinhas dos profissionais (como as Lojas do Shopping), em abas como o Início ----------
// Online agora (bolinha verde) · Destaques (plano e nota) · Novos · Perto de você. O anel tem a cor do plano.
let abaBolhas = "";
const onlineAgora = (n) => estaOnline(donos.get(n.donoId)?.ultimoAcesso);
function bolhaPro(n) {
  const c = el("button", "fl-bolha");
  c.type = "button";
  const padrao = { servicos: "Freelancer", delivery: "Delivery", lojinha: "Loja", saude: "Profissional", automotivo: "Automotivo", imoveis: "Anunciante" }[TIPO] || "Perfil";
  const k = mostraSelo(planosDonos.get(n.donoId)) ? planosDonos.get(n.donoId).plano : "";
  if (k) c.classList.add("pl-" + k);
  const anel = el("span", "fl-anel");
  anel.appendChild(avatar(n.foto, n.nome));
  if (onlineAgora(n)) { const o = el("i", "fl-bolha-on"); o.title = "Online agora"; anel.appendChild(o); }
  const r = notaDe(n);
  const sub = el("small", null, r?.total ? `★ ${media(r).toFixed(1).replace(".", ",")}` : "Novo");
  c.append(anel, el("span", "fl-bolha-nome", String(n.nome || padrao).split(/\s+/).slice(0, 2).join(" ")), sub);
  c.setAttribute("aria-label", `${n.nome}${onlineAgora(n) ? ", online agora" : ""}`);
  c.addEventListener("click", () => abrirDetalhe(n));
  return c;
}
function bolhasProfissionais(lista) {
  const abas = [
    ["online", "Online agora", justo(lista.filter(onlineAgora))],
    ["destaques", "Destaques", justo(lista)],
    ["novos", "Novos", [...lista].sort(ORDENS_SERV.novos[1])],
    ["perto", "Perto de você", lista.filter(ehPerto).sort(ORDENS_SERV.perto[1])]
  ].filter(([, , l]) => l.length);
  if (!abas.length) return null;
  if (!abas.some(([k]) => k === abaBolhas)) abaBolhas = abas[0][0];
  const sec = el("section", "fl-bolhas");
  const topo = el("div", "fl-bolhas-abas"); topo.setAttribute("role", "tablist");
  const trilho = el("div", "fl-bolhas-trilho");
  const pintar = () => {
    topo.querySelectorAll("button").forEach((b) => { const on = b.dataset.k === abaBolhas; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    trilho.replaceChildren(...abas.find(([k]) => k === abaBolhas)[2].slice(0, 20).map(bolhaPro));
    trilho.scrollLeft = 0;
  };
  abas.forEach(([k, rot, l]) => {
    const b = el("button", "fl-aba" + (k === "online" ? " online" : "")); b.type = "button"; b.dataset.k = k; b.setAttribute("role", "tab");
    if (k === "online") b.appendChild(el("i", "fl-aba-on"));
    b.append(document.createTextNode(rot));
    if (k === "online") b.appendChild(el("b", null, String(l.length)));
    b.addEventListener("click", () => { abaBolhas = k; pintar(); });
    topo.appendChild(b);
  });
  sec.append(topo, trilho);
  pintar();
  return sec;
}
// Destaques das páginas sem um próprio (Delivery, Saúde): ordem justa (relevancia.js), a mesma da lista.
function secaoDestaques(lista, titulo, tile) {
  if (lista.length < 3) return null;
  return carrossel(titulo, justo(lista, 6).slice(0, 10).map(tile), "top-cat");
}
// Imóveis: as bolinhas são dos anunciantes (perfil Imóveis de quem tem anúncio na lista).
const anunciantesDe = (anuncios) => [...new Map(anuncios.map((a) => [a.donoId, negociosImoveis.get(a.donoId)]).filter(([, n]) => n)).values()];
const SEM_MOVIMENTO = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Nome do cartão com o selo Pro ao lado (quando a conta tem o plano).
// Tempo médio de resposta do dono (perfis_publicos.atendimento.resposta, calculado no Mensagens a cada resposta, com
// pelo menos 3): selo "Responde rápido" nos cartões (até 1 h) e "Responde em ~X" no perfil do negócio.
// Com as funções do servidor, vale o tempo calculado lá (respostaServ, que o dono não consegue gravar): servidor.js.
const respostaDe = (n) => respostaDoPerfil(donos.get(n?.donoId));
const tempoResposta = (min) => (min < 1 ? "menos de 1 min" : min < 60 ? `~${Math.round(min)} min` : min < 1440 ? `~${Math.round(min / 60)} h` : "~1 dia");
function seloRapido(n) {
  const r = respostaDe(n);
  if (!r || r.media > 60) return document.createTextNode("");
  const s = el("span", "vt-rapido"); s.title = `Costuma responder em ${tempoResposta(r.media)}`;
  s.append(icone("relogio", "vi s"), document.createTextNode("Responde rápido"));
  return s;
}
function nomeComSelo(n, padrao) {
  const s = el("strong", "nm", n.nome || padrao);
  if (mostraSelo(planosDonos.get(n.donoId))) { s.classList.add("com-pro"); s.append(" ", seloPlano(planosDonos.get(n.donoId))); }
  return s;
}
// Cartão base de todas as vitrines (mesmo modelo dos Freelances). Perfis (Freelances, Saúde, Delivery) viram
// "cartão de visita": capa curta, foto no centro com o anel da cor do plano e a bolinha de online. Itens (Imóveis,
// produtos) usam a foto grande do item (`item: true`). Na capa só UMA etiqueta à esquerda e o selo do plano à direita;
// rodapé com o preço e a seta. Nada fica por cima de outra coisa.
function tagCartao(cls, ic, texto) {
  const t = el("span", "cv-tag " + cls);
  if (ic) t.appendChild(icone(ic, "vi s"));
  t.appendChild(el("span", null, texto));
  return t;
}
function cartaoVisita({ donoId, capa, capaPadrao = "", tag = null, foto = null, online = false, nome, linhas = [], extras = [], preco, item = false, classes = "", canto = null }) {
  const c = el("article", "vt-fl vt-cv" + (item ? " cv-item" : "") + (classes ? " " + classes : ""));
  const plano = donoId ? planosDonos.get(donoId) : null;
  const kPlano = mostraSelo(plano) ? plano.plano : "";
  if (kPlano) c.classList.add("pl-" + kPlano);
  const cp = el("div", "cv-capa");
  const url = urlSegura(capa) || capaPadrao;
  if (url) fundoSuave(cp, url); else cp.classList.add("sem-capa");
  if (tag) cp.appendChild(tag);
  if (kPlano) cp.appendChild(el("span", "cv-plano", kPlano.toUpperCase()));
  if (canto) cp.appendChild(canto);
  const corpo = el("div", "cv-corpo");
  if (foto) {
    const f = el("div", "cv-foto");
    f.appendChild(foto);
    if (online) { const o = el("span", "fl-online"); o.title = "Online agora"; o.setAttribute("aria-label", "Online agora"); f.appendChild(o); c.classList.add("online"); }
    corpo.appendChild(f);
  } else c.classList.add("sem-foto");
  corpo.appendChild(el("strong", "nm", nome));
  linhas.filter(Boolean).forEach((x) => corpo.appendChild(x));
  const ex = extras.filter((x) => x && x.nodeType === 1);
  if (ex.length) { const d = el("div", "cv-extras"); d.append(...ex); corpo.appendChild(d); }
  const rod = el("div", "cv-rodape");
  const pr = el("span", "cv-preco");
  if (preco?.el) pr.appendChild(preco.el);
  else { if (preco?.rot) pr.appendChild(el("small", null, preco.rot)); pr.appendChild(el("b", preco?.cls || null, preco?.valor || "")); }
  const cta = el("span", "fl-cta"); cta.setAttribute("aria-hidden", "true"); cta.appendChild(icone("avancar", "vi s"));
  rod.append(pr, cta);
  c.append(cp, corpo, rod);
  return c;
}
const linhaCv = (cls, texto, ic = "") => {
  if (!texto) return null;
  const l = el("span", cls);
  if (ic) l.appendChild(icone(ic, "vi s"));
  l.appendChild(el("span", null, texto));
  return l;
};
// Onde: distância em km (quando há) + cidade; "Na sua cidade" sozinho não repete a cidade.
function ondeCv(n, local = "") {
  const dist = distDe(n), cidade = local || (textoCidade(n) || "").split("/")[0];
  const t = /\d/.test(dist) ? [dist, cidade].filter(Boolean).join(" · ") : cidade || dist;
  return linhaCv("cv-onde", t, "pin");
}
const estrelasCv = (n) => estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId });
const estaOnlineDono = (n) => estaOnline(donos.get(n.donoId)?.ultimoAcesso);

// Freelances: cartão de visita.
function cartaoPro(n, destaqueEm = "") {
  const promo = promoAtiva(n);
  const cat0 = CATEGORIAS[n.tipo] || CATEGORIAS.servicos, auto = n.tipo === "automotivo", modos = auto ? MODOS_AUTO : MODOS;
  const tag = destaqueEm ? tagCartao("dest", "selo", `Destaque em ${cat0[destaqueEm] || NOMES_TIPO[n.tipo] || "Freelances"}`)
    : (n.diferenciais || []).includes("urgencia") ? tagCartao("urg", "relogio", auto ? "Emergência" : "Urgência")
    : promo ? tagCartao("promo", "cupom", promo.codigo ? "Cupom" : "Promoção") : null;
  const cats = categoriasDe(n).map((k) => cat0[k] && nomeCat(n, k)).filter(Boolean);
  const area = cats[0] ? (cats.length > 1 ? `${cats[0]} +${cats.length - 1}` : cats[0]) : nomeCategoria(n);
  const c = cartaoVisita({
    donoId: n.donoId, capa: capaDe(n), tag, foto: avatar(n.foto, n.nome, "vt-avatar"), online: estaOnlineDono(n),
    nome: n.nome || (auto ? "Automotivo" : "Freelancer"), linhas: [linhaCv("cv-area", area), estrelasCv(n), ondeCv(n)],
    extras: [seloRapido(n), ...(n.atendimento || []).filter((k) => modos[k]).slice(0, 2).map((k) => el("span", "cv-modo", k === "online" ? "Atende online" : modos[k]))],
    preco: moeda(n.precoDesde) ? { rot: "a partir de", valor: moeda(n.precoDesde) } : { rot: "Preço", valor: "a combinar" }
  });
  return tornarClicavel(c, () => abrirDetalhe(n), `Ver ${n.nome}`);
}
const cartaoTop = (n, cat) => cartaoPro(n, cat);
// Saúde: foto do local (ou a capa da classe), avatar, nome com selo, nota, profissão + registro e a consulta.
function cartaoSaude(n) {
  const sd = n.saude || {};
  const c = comCorPlano(el("article", "vt-del vt-free vt-saude"), n.donoId);
  const f = el("div", "ft");
  porCapa(f, capaDe(n), "saude", categoriaDaCapa(n));
  const mods = (sd.modalidades || []).filter((k) => k === "online" || k === "domicilio");
  if (mods.length) f.appendChild(el("span", "st saude-mod", mods.map((k) => (k === "online" ? "Online" : "Em casa")).join(" · ")));
  seloPromo(f, n);
  f.appendChild(avatar(n.foto, n.nome, "vt-avatar logo"));
  const tx = el("div", "tx");
  tx.append(nomeComSelo(n, "Profissional de saúde"), estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), seloRapido(n));
  const esp = (sd.especialidades || [])[0];
  tx.appendChild(el("small", null, [nomeProfissao(sd), esp].filter(Boolean).join(" · ")));
  const reg = textoRegistro(sd);
  if (reg) { const r = el("small", "reg"); r.append(icone("escudo"), document.createTextNode(reg.split(" · ")[0])); tx.appendChild(r); }
  tx.appendChild(el("span", "tx-taxa", textoValor(sd, moeda) || textoCidade(n) || "Agende pelo chat"));
  seloDist(f, n);
  c.append(f, tx);
  return tornarClicavel(c, () => abrirDetalhe(n), `Ver ${n.nome}`);
}
function linhaSaude(n) {
  const sd = n.saude || {};
  return linhaCompacta({
    donoId: n.donoId, classe: "pro", midia: avatar(n.foto, n.nome), titulo: n.nome || "Profissional de saúde",
    sub: [estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), [distDe(n), nomeProfissao(sd), (sd.especialidades || [])[0], textoCidade(n)].filter(Boolean).join(" · ")],
    direita: el("span", "pr", Number(sd.valorConsulta) > 0 ? moeda(sd.valorConsulta) : (sd.convenios || []).length ? "Convênios" : "Agendar"),
    abrir: () => abrirDetalhe(n), rotulo: `Ver ${n.nome}`
  });
}
const ORDENS_SAUDE = {
  melhores: ["Relevância", proPrimeiro((a, b) => pontuacao(b) - pontuacao(a) || (notaDe(b)?.total || 0) - (notaDe(a)?.total || 0)), (l) => justo(l, 8)],
  nota: MAIS_AVALIADOS((n) => pontuacao(n) + (notaDe(n)?.total || 0) / 1e4),
  perto: ["Mais perto", (a, b) => kmDe(a) - kmDe(b)],
  preco: ["Menor valor", (a, b) => (Number(a.saude?.valorConsulta) || Infinity) - (Number(b.saude?.valorConsulta) || Infinity)],
  novos: ["Novos", (a, b) => tsMs(b.criadoEm || b.atualizadoEm) - tsMs(a.criadoEm || a.atualizadoEm)]
};
let ordemSaude = "melhores";

// Destaques: um lugar por categoria. Começa pelo melhor de cada uma e, de tempos em tempos,
// revezam os mais bem avaliados daquela categoria (peso pela nota; quem ainda não apareceu
// ganha prioridade). Pausa quando a pessoa mexe no trilho ou ele sai da tela.
function secaoDestaquesServ(lista) {
  const porCat = Object.keys(CATEGORIAS.servicos).map((cat) => ({
    cat, cands: justo(lista.filter((n) => categoriasDe(n).includes(cat)), 1).slice(0, 6)
  })).filter((x) => x.cands.length);
  if (!porCat.length) return null;
  porCat.sort((a, b) => pontuacao(b.cands[0]) - pontuacao(a.cands[0]));
  const slots = porCat.map(({ cat, cands }) => {
    const s = el("div", "vt-slot");
    s.appendChild(cartaoTop(cands[0], cat));
    return { el: s, cands, item: cands[0], criar: (n) => cartaoTop(n, cat), desde: Date.now(), vezes: new Map([[cands[0].id, 1]]) };
  });
  const sec = carrossel("Destaques de cada categoria", slots.map((s) => s.el), "top-cat");
  sec.querySelector(".vt-car-topo").insertAdjacentElement("afterend", el("p", "vt-car-sub", "Os mais bem avaliados de cada área"));
  girar(sec.querySelector(".vt-trilho"), slots, pesoJusto);
  return sec;
}
function girar(trilho, slots, peso = pesoServ) {
  pararGiro?.();
  if (SEM_MOVIMENTO || !slots.some((s) => s.cands.length > 1)) return;
  let pausaAte = 0, naTela = false;
  const pausar = () => { pausaAte = Date.now() + 6000; };
  ["pointerdown", "touchstart", "wheel", "focusin", "scroll"].forEach((ev) => trilho.addEventListener(ev, pausar, { passive: true }));
  const io = new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }, { threshold: 0.3 });
  // Só observa depois que o trilho entrou na página (observar antes deixa "fora da tela" para sempre).
  requestAnimationFrame(() => io.observe(trilho));
  const tempo = (n) => 5000 + 900 * (notaDe(n)?.total ? media(notaDe(n)) : 0); // 5 s a ~9,5 s na tela
  const relogio = setInterval(() => {
    if (!naTela || document.hidden || Date.now() < pausaAte) return;
    const r = trilho.getBoundingClientRect();
    const visiveis = slots.filter((s) => { const b = s.el.getBoundingClientRect(); return b.right > r.left + 24 && b.left < r.right - 24; });
    const s = visiveis.filter((x) => x.cands.length > 1 && Date.now() - x.desde >= tempo(x.item)).sort((a, b) => a.desde - b.desde)[0];
    if (!s) return;
    const naTelaIds = new Set(visiveis.map((x) => x.item.id));
    const opcoes = s.cands.filter((n) => n !== s.item && !naTelaIds.has(n.id));
    if (!opcoes.length) { s.desde = Date.now(); return; }
    const p = opcoes.map((n) => peso(n) / (1 + (s.vezes.get(n.id) || 0)));
    let sorteio = Math.random() * p.reduce((a, b) => a + b, 0), novo = opcoes[opcoes.length - 1];
    for (let k = 0; k < opcoes.length; k++) { sorteio -= p[k]; if (sorteio <= 0) { novo = opcoes[k]; break; } }
    s.el.classList.add("sai");
    setTimeout(() => {
      s.item = novo; s.desde = Date.now();
      s.vezes.set(novo.id, (s.vezes.get(novo.id) || 0) + 1);
      s.el.replaceChildren(s.criar(novo));
      s.el.classList.remove("sai"); s.el.classList.add("entra");
      setTimeout(() => s.el.classList.remove("entra"), 650);
    }, 420);
  }, 1600);
  pararGiro = () => { clearInterval(relogio); io.disconnect(); pararGiro = null; };
}

// ---------- Imóveis: grade compacta (3 por fileira no celular) ----------
const ORDENS_IMOVEL = {
  relevancia: ["Relevância", proPrimeiro((a, b) => tsMs(b.atualizadoEm || b.criadoEm) - tsMs(a.atualizadoEm || a.criadoEm)), (l) => justo(l, 8)],
  recentes: ["Recentes", (a, b) => tsMs(b.atualizadoEm || b.criadoEm) - tsMs(a.atualizadoEm || a.criadoEm)],
  melhores: MAIS_AVALIADOS((a) => pontuacao(a)),
  menor: ["Menor preço", (a, b) => (Number(a.preco) || Infinity) - (Number(b.preco) || Infinity)],
  maior: ["Maior preço", (a, b) => (Number(b.preco) || 0) - (Number(a.preco) || 0)],
  perto: ["Mais perto", (a, b) => kmDe(a) - kmDe(b)]
};
let ordemImovel = "relevancia";
function cartaoImovelMini(a) {
  const c = comCorPlano(el("article", "vt-imo"), a.donoId);
  const f = el("div", "ft");
  porCapa(f, urlSegura((a.fotos || []).find(urlSegura)), "imoveis", a.categoria);
  f.appendChild(el("span", "tag", FINALIDADE[a.finalidade] || "Imóvel"));
  const nFotos = (a.fotos || []).filter(urlSegura).length;
  if (nFotos > 1) { const s = el("span", "nf"); s.append(icone("foto", "vi s"), document.createTextNode(String(nFotos))); f.appendChild(s); }
  const p = el("span", "pr", moeda(a.preco) || "Consultar");
  if (moeda(a.preco) && a.finalidade === "aluguel") p.appendChild(el("small", null, "/mês"));
  if (moeda(a.preco) && a.finalidade === "temporada") p.appendChild(el("small", null, "/dia"));
  f.appendChild(p);
  const tx = el("div", "tx");
  tx.appendChild(el("strong", "nm", tituloImovel(a)));
  const local = a.bairro || a.cidade;
  if (local) { const s = el("span", "loc"); s.append(icone("pin", "vi s"), document.createTextNode(local)); tx.appendChild(s); }
  const sp = el("div", "sp");
  [["cama", a.quartos], ["carro", a.vagas], ["area", a.area ? `${a.area}m²` : ""]].forEach(([ic, v]) => {
    if (!v) return;
    const s = el("span"); s.append(icone(ic, "vi s"), document.createTextNode(String(v))); sp.appendChild(s);
  });
  if (sp.children.length) tx.appendChild(sp);
  seloDist(f, a);
  c.append(f, tx);
  return tornarClicavel(c, () => abrirAnuncio(a), `Ver ${tituloImovel(a)}`);
}
// Título e ordenação da lista (Freelances e Imóveis usam o mesmo modelo).
function topoLista(titulo, total, ordens, atual, aoMudar) {
  const cab = el("div", "vt-lista-topo");
  const tit = el("h3", "vt-titulo-lista", titulo);
  tit.appendChild(el("span", "vt-conta", String(total)));
  const ord = el("div", "vt-ordem");
  ord.setAttribute("role", "group"); ord.setAttribute("aria-label", "Ordenar");
  Object.entries(ordens).forEach(([k, [rot]]) => {
    const b = el("button", null, rot); b.type = "button";
    b.setAttribute("aria-pressed", k === atual ? "true" : "false");
    b.addEventListener("click", () => aoMudar(k));
    ord.appendChild(b);
  });
  cab.append(tit, ord);
  return cab;
}

// ---------- modos de exibição (a pessoa escolhe; fica salvo neste aparelho, por página) ----------
const MODOS_VER = [["linhas", "Por categoria"], ["1", "1 por linha"], ["2", "2 por linha"], ["3", "3 por linha"]];
const chaveModo = "hf-vt-modo-" + TIPO;
let modoVer = (() => { try { const m = localStorage.getItem(chaveModo); return MODOS_VER.some(([k]) => k === m) ? m : "linhas"; } catch { return "linhas"; } })();
function botoesModo() {
  const g = el("div", "vt-modos-ver");
  g.setAttribute("role", "group"); g.setAttribute("aria-label", "Como mostrar");
  MODOS_VER.forEach(([k, rot]) => {
    const b = el("button"); b.type = "button";
    b.title = rot; b.setAttribute("aria-label", rot);
    b.setAttribute("aria-pressed", k === modoVer ? "true" : "false");
    b.appendChild(icone("m-" + k, "vi"));
    b.addEventListener("click", () => {
      modoVer = k;
      try { localStorage.setItem(chaveModo, k); } catch {}
      renderizar();
    });
    g.appendChild(b);
  });
  return g;
}
// Monta os itens no modo escolhido. "Por categoria": uma fileira por categoria, rolando para o lado.
// Filtrando por uma categoria ou buscando, "por categoria" vira grade de 3.
function mostrarItens(grade, itens, { tile, linha, grupos, nomeGrupo, filtrando, reordenar = null }) {
  const modo = modoVer === "linhas" && filtrando ? "3" : modoVer;
  if (modo === "linhas") {
    grade.classList.add("vt-linhas");
    const mapa = new Map();
    itens.forEach((x) => [].concat(grupos(x)).filter(Boolean).forEach((g) => { if (!mapa.has(g)) mapa.set(g, []); mapa.get(g).push(x); }));
    [...mapa].sort((a, b) => b[1].length - a[1].length).forEach(([g, lista]) => {
      const chip = document.querySelector(`#filterChips [data-filter="${CSS.escape(g)}"]`);
      const mais = chip && lista.length > 2 ? () => { chip.click(); document.getElementById("vitrine")?.scrollIntoView({ behavior: "smooth", block: "start" }); } : null;
      // Cada fileira de categoria é um "topo" próprio: ordem justa dentro dela (1 espaço pago a cada 5).
      const fila = reordenar ? reordenar(lista, 4) : lista;
      grade.appendChild(carrossel(nomeGrupo(g), fila.slice(0, 30).map(tile), "linha-cat", { sub: quantos(lista.length), mais }));
    });
    return;
  }
  grade.classList.add("vt-cols", "c" + modo);
  itens.forEach((x) => grade.appendChild(modo === "1" ? linha(x) : tile(x)));
}
// Título com contagem + ordenação + modos de exibição.
function barraLista(titulo, total, ordens, atual, aoMudar) {
  const cab = topoLista(titulo, total, ordens, atual, aoMudar);
  const linhaBotoes = el("div", "vt-ferramentas");
  linhaBotoes.append(cab.querySelector(".vt-ordem"), botoesModo());
  cab.appendChild(linhaBotoes);
  return cab;
}

// ---------- cartões que faltavam: versões em linha e delivery compacto ----------
const precoMin = (n) => { const v = (n.itens || []).map((i) => Number(i?.preco)).filter((x) => x > 0); return v.length ? Math.min(...v) : NaN; };
// Cor do plano de quem anuncia (borda do cartão/linha; nas bolinhas, o anel): igual em todas as vitrines.
function comCorPlano(c, donoId) { if (donoId) c.classList.add(classePlano(planosDonos.get(donoId))); return c; }
function linhaCompacta({ classe = "", midia, titulo, sub = [], direita, abrir, rotulo, donoId }) {
  const c = comCorPlano(el("article", "vt-row " + classe), donoId);
  c.appendChild(midia);
  const tx = el("div", "tx");
  tx.appendChild(el("strong", "nm", titulo));
  sub.filter(Boolean).forEach((x) => tx.appendChild(typeof x === "string" ? el("small", null, x) : x));
  c.appendChild(tx);
  if (direita) c.appendChild(direita);
  return tornarClicavel(c, abrir, rotulo);
}
function linhaPro(n) {
  const cats = categoriasDe(n).map((k) => (CATEGORIAS[n.tipo] || CATEGORIAS.servicos)[k] && nomeCat(n, k)).filter(Boolean);
  return linhaCompacta({
    classe: "pro", donoId: n.donoId, midia: avatar(n.foto, n.nome), titulo: n.nome || NOMES_TIPO[n.tipo] || "Freelancer",
    sub: [estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), [distDe(n), cats.slice(0, 2).join(" · "), textoCidade(n)].filter(Boolean).join(" · ")],
    direita: el("span", "pr", moeda(n.precoDesde) ? `desde ${moeda(n.precoDesde)}` : "a combinar"),
    abrir: () => abrirDetalhe(n), rotulo: `Ver ${n.nome}`
  });
}
function linhaImovel(a) {
  const f = el("div", "th");
  porCapa(f, urlSegura((a.fotos || []).find(urlSegura)), "imoveis", a.categoria);
  f.appendChild(el("span", "tag", FINALIDADE[a.finalidade] || "Imóvel"));
  const specs = [a.quartos ? `${a.quartos} ${Number(a.quartos) === 1 ? "quarto" : "quartos"}` : "", a.vagas ? `${a.vagas} ${Number(a.vagas) === 1 ? "vaga" : "vagas"}` : "", a.area ? `${a.area} m²` : ""].filter(Boolean).join(" · ");
  const pr = el("span", "pr", moeda(a.preco) || "Consultar");
  if (moeda(a.preco) && a.finalidade === "aluguel") pr.appendChild(el("small", null, "/mês"));
  return linhaCompacta({
    classe: "imo", donoId: a.donoId, midia: f, titulo: tituloImovel(a), sub: [[distDe(a), [a.bairro, textoCidade(a)].filter(Boolean).join(", ")].filter(Boolean).join(" · "), specs], direita: pr,
    abrir: () => abrirAnuncio(a), rotulo: `Ver ${tituloImovel(a)}`
  });
}
function linhaProduto({ n, i, idx }) {
  const f = el("div", "th");
  if (urlSegura(i.foto)) fundoSuave(f, i.foto); else f.appendChild(icone("foto", "vi"));
  return linhaCompacta({
    classe: "prod" + (estoqueDe(i) === 0 ? " esgotado" : ""), donoId: n.donoId, midia: f, titulo: i.nome,
    sub: [estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), n.nome || "Loja"],
    direita: precoComDesconto(i), abrir: () => abrirProduto(n, idx), rotulo: `Ver ${i.nome}`
  });
}
function tileDelivery(n) {
  const c = comCorPlano(el("article", "vt-del"), n.donoId);
  const ab = abertoAgora(n);
  if (ab === false) c.classList.add("fechado");
  const f = el("div", "ft");
  const prato = (n.itens || []).find((i) => urlSegura(i?.foto));
  porCapa(f, urlSegura(prato?.foto), "delivery", n.categoria);
  if (ab !== null) f.appendChild(el("span", "st " + (ab ? "on" : "off"), ab ? "Aberto" : "Fechado"));
  seloPromo(f, n);
  f.appendChild(avatar(n.foto, n.nome, "vt-avatar logo"));
  const tx = el("div", "tx");
  tx.append(nomeComSelo(n, "Delivery"), estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), seloRapido(n));
  const info = [nomeCategoria(n), n.tempoMin || n.tempoMax ? `${n.tempoMin || "?"}–${n.tempoMax || "?"} min` : ""].filter(Boolean).join(" · ");
  if (info) tx.appendChild(el("small", null, info));
  tx.appendChild(el("span", "tx-taxa" + (Number(n.taxaEntrega) > 0 ? "" : " gratis"), Number(n.taxaEntrega) > 0 ? `Entrega ${moeda(n.taxaEntrega)}` : "Entrega grátis"));
  seloDist(f, n);
  c.append(f, tx);
  return tornarClicavel(c, () => abrirDetalhe(n), `Ver ${n.nome}`);
}
const ORDENS_PRECO = (preco, nota, km = kmDe, ordenar = justo) => ({
  melhores: ["Relevância", proPrimeiro((a, b) => nota(b) - nota(a)), (l) => ordenar(l, 8)],
  nota: MAIS_AVALIADOS(nota),
  menor: ["Menor preço", (a, b) => (preco(a) || Infinity) - (preco(b) || Infinity)],
  maior: ["Maior preço", (a, b) => (preco(b) || 0) - (preco(a) || 0)],
  perto: ["Mais perto", (a, b) => km(a) - km(b)]
});
const ORDENS_DELIVERY = ORDENS_PRECO(precoMin, (n) => pontuacao(n));
const ORDENS_PRODUTO = ORDENS_PRECO((x) => Number(x.i.preco) || NaN, (x) => pontuacao(x.n), (x) => kmDe(x.n), justoProd);
let ordemDelivery = "melhores", ordemProduto = "melhores";

// Imóveis em destaque: imóveis de quem tem as melhores notas como anunciante (e os mais novos),
// revezando nos lugares do trilho, como os destaques dos Freelances.
function secaoDestaquesImoveis(lista) {
  if (lista.length < 2) return null;
  const agora = Date.now();
  const peso = (a) => pesoJusto(a) * ((agora - tsMs(a.atualizadoEm || a.criadoEm)) / 864e5 < 7 ? 1.5 : 1) * ((a.fotos || []).some(urlSegura) ? 1.3 : 1);
  const pool = justo(lista, 6).slice(0, 24);
  const vezes = new Map();
  const slots = pool.slice(0, Math.min(6, pool.length)).map((a) => {
    const s = el("div", "vt-slot");
    s.appendChild(cartaoImovelMini(a));
    vezes.set(a.id, 1);
    return { el: s, cands: pool, item: a, criar: cartaoImovelMini, desde: Date.now(), vezes };
  });
  const sec = carrossel("Imóveis em destaque", slots.map((s) => s.el), "top-imo");
  sec.querySelector(".vt-car-topo").insertAdjacentElement("afterend", el("p", "vt-car-sub", "Bem avaliados e novos"));
  girar(sec.querySelector(".vt-trilho"), slots, peso);
  return sec;
}

// Delivery: linha estilo app de comida (logo, nome, categoria, tempo e taxa)
function linhaDelivery(n) {
  const c = comCorPlano(el("article", "vt-linha-loja"), n.donoId);
  const ab = abertoAgora(n);
  if (ab === false) c.classList.add("fechado");
  c.appendChild(avatar(n.foto, n.nome, "vt-avatar logo"));
  const tx = el("div", "tx");
  tx.appendChild(el("strong", null, n.nome || "Delivery"));
  const linhaSub = el("div", "vt-sub");
  linhaSub.append(estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }), el("small", null, [nomeCategoria(n), textoCidade(n)].filter(Boolean).join(" · ")));
  tx.appendChild(linhaSub);
  const info = el("div", "vt-infos");
  if (n.tempoMin || n.tempoMax) { const s = el("span"); s.append(icone("relogio", "vi s"), document.createTextNode(`${n.tempoMin || "?"}–${n.tempoMax || "?"} min`)); info.appendChild(s); }
  const taxa = Number(n.taxaEntrega) > 0 ? moeda(n.taxaEntrega) : "Grátis";
  { const s = el("span", Number(n.taxaEntrega) > 0 ? "" : "gratis"); s.append(icone("moto", "vi s"), document.createTextNode(taxa)); info.appendChild(s); }
  if (ab !== null) info.appendChild(el("span", ab ? "aberto" : "fechado-tx", ab ? "Aberto" : "Fechado"));
  tx.appendChild(info);
  const pratos = (n.itens || []).filter((i) => i?.nome && urlSegura(i.foto)).slice(0, 3);
  c.appendChild(tx);
  if (pratos.length) {
    const mini = el("div", "mini");
    pratos.forEach((i) => { const f = el("span"); fundoSuave(f, i.foto); mini.appendChild(f); });
    c.appendChild(mini);
  }
  return c;
}
// Shopping: loja em bolinha (como stories)
// Selo no canto da foto do cartão quando o negócio tem promoção no ar.
function seloPromo(f, n) {
  const p = promoAtiva(n);
  if (!p) return;
  const s = el("span", "vt-promo-tag");
  s.append(icone("cupom", "vi s"), document.createTextNode(p.codigo ? "Cupom" : "Promoção"));
  f.appendChild(s);
}
function bolhaLoja(n) {
  const c = el("button", "vt-bolha-loja");
  c.dataset.plano = classePlano(planosDonos.get(n.donoId)).slice(6);
  c.type = "button";
  c.append(avatar(n.foto, n.nome), el("span", null, n.nome || "Loja"), estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }));
  if (promoAtiva(n)) { c.classList.add("com-promo"); c.appendChild(el("em", "vt-bolha-promo", promoAtiva(n).codigo ? "Cupom" : "Promoção")); }
  c.addEventListener("click", () => abrirDetalhe(n));
  return c;
}
// Shopping: cartão de produto (estilo marketplace)
function cartaoProduto(n, i, idx, { mostrarLoja = true } = {}) {
  const c = comCorPlano(el("article", "vt-prod"), n.donoId);
  const est = estoqueDe(i);
  if (est === 0) c.classList.add("esgotado");
  const f = el("div", "ft");
  if (urlSegura(i.foto)) fundoSuave(f, i.foto); else f.appendChild(icone("foto", "vi"));
  const p = Number(i.preco), a = Number(i.precoAntigo);
  if (est === 0) f.appendChild(el("span", "selo", "Esgotado"));
  else if (a > p && p > 0) f.appendChild(el("span", "selo desc", `-${Math.round((1 - p / a) * 100)}%`));
  else if (est === 1) f.appendChild(el("span", "selo", "Última unidade"));
  if (i.condicao && i.condicao !== "novo" && CONDICAO[i.condicao]) f.appendChild(el("span", "selo cond", CONDICAO[i.condicao]));
  const tx = el("div", "tx");
  tx.appendChild(el("strong", "nome", i.nome));
  tx.appendChild(precoComDesconto(i));
  tx.appendChild(estrelasNeg(idNegocio(n), { compacto: true, nome: n.nome, donoId: n.donoId }));
  const nt = Array.isArray(i.tamanhos) ? i.tamanhos.length : 0, nc = Array.isArray(i.cores) ? i.cores.length : 0;
  const extras = [nt ? (nt === 1 ? `Tam. ${i.tamanhos[0]}` : `${nt} tamanhos`) : "", nc ? (nc === 1 ? i.cores[0] : `${nc} cores`) : ""].filter(Boolean).join(" · ");
  if (extras) tx.appendChild(el("small", null, extras));
  if (mostrarLoja) {
    const loja = el("span", "loja");
    loja.append(icone("sacola", "vi s"), el("span", "ln", n.nome || "Loja"));
    if ((n.entrega || []).includes("entrega")) loja.appendChild(el("em", null, "entrega"));
    tx.appendChild(loja);
  }
  c.append(f, tx);
  return c;
}

function renderizar() {
  const grade = document.getElementById("vtGrade");
  const dest = document.getElementById("vtDestaques");
  const cont = document.getElementById("vtContagem");
  const { cat, termo } = filtroAtual();
  // O lugar escolhido não conta como filtro: as fileiras (destaques, categorias...) continuam, só que daquele lugar.
  const filtrando = cat !== "todos" || !!termo || filtrosLigados() > 0;
  pararGiro?.();
  grade.replaceChildren();
  dest.replaceChildren();
  grade.className = "vt-grade tipo-" + TIPO;
  cont.textContent = ""; // a contagem vai junto do título da lista
  const lista = todos.filter((n) => passaCategoria(n, cat) && passaLocal(n) && (!termo || textoBusca(n).includes(termo)) && passaExtras(n));
  pintarVerMais(filtrando);
  const vazio = () => {
    const v = el("div", "vt-vazio");
    if (!todos.length && semServidor) {
      v.append(el("strong", null, "Não deu para carregar"), "Confira sua internet e tente de novo.");
      const b = el("button", "vt-criar", "Tentar de novo"); b.type = "button"; b.addEventListener("click", () => { b.disabled = true; b.textContent = "Carregando..."; atualizarVitrine(); });
      v.append(document.createElement("br"), b); grade.appendChild(v); return;
    }
    if (todos.length && !filtrando) { // há lojas, mas nenhuma pôs produto ainda (não é filtro da pessoa)
      v.append(el("strong", null, "Nenhum produto anunciado ainda"), "As lojas ainda estão montando as vitrines."); grade.appendChild(v); return;
    }
    v.append(el("strong", null, todos.length ? "Nada encontrado com esse filtro" : TEXTOS[TIPO].vazio), todos.length ? (filtrosLigados() ? "Tire algum filtro ou tente outra categoria." : "Tente outra categoria ou palavra.") : "Seja o primeiro: crie seu perfil de negócio pelo seu perfil.");
    if (todos.length && filtrosLigados()) { const l = el("button", "vt-criar"); l.type = "button"; l.textContent = "Limpar filtros"; l.addEventListener("click", () => { filtrosX = FILTROS_VAZIO(); guardarFiltros(); pintarFiltrosAtivos(); renderizar(); }); v.append(document.createElement("br"), l); }
    if (!todos.length) { const a = el("a", "vt-criar"); a.href = `negocios.html?tipo=${TIPO}`; a.append(icone("mais"), document.createTextNode(TEXTOS[TIPO].criar)); v.append(document.createElement("br"), a); }
    grade.appendChild(v);
  };
  const titulo = (t) => (filtrando ? "Resultados" : t);

  if (TIPO === "lojinha") {
    // Lojas no topo (bolinhas) e os produtos de todas as lojas.
    const bolhasLojas = !filtrando && bolhasProfissionais(lista);
    if (bolhasLojas) dest.appendChild(bolhasLojas);
    else if (lista.length) dest.appendChild(carrossel("Lojas", lista.map(bolhaLoja), "lojas"));
    const produtos = [];
    lista.forEach((n) => (n.itens || []).forEach((i, idx) => {
      if (!i?.nome) return;
      const alvo = [i.nome, i.descricao, i.marca, n.nome, ...(i.cores || []), ...(i.tamanhos || [])].join(" ");
      if (termo && !semAcento(alvo).includes(termo) && !semAcento(n.nome).includes(termo)) return;
      produtos.push({ n, i, idx });
    }));
    if (!produtos.length) return vazio();
    // Destaques: 1 produto (com foto e em estoque) de cada loja em destaque.
    if (!filtrando && lista.length >= 2) {
      const lojas = justo(lista, 6).slice(0, 10);
      const escolhidos = lojas.map((n) => produtos.find((p) => p.n === n && urlSegura(p.i.foto) && estoqueDe(p.i) !== 0) || produtos.find((p) => p.n === n && estoqueDe(p.i) !== 0)).filter(Boolean);
      if (escolhidos.length >= 2) dest.appendChild(carrossel("Destaques das lojas", escolhidos.map(({ n, i, idx }) => tornarClicavel(cartaoProduto(n, i, idx), () => abrirProduto(n, idx), `Ver ${i.nome}`)), "top-cat"));
    }
    // Em promoção (produtos com preço riscado) e Perto de você (produtos das lojas mais perto), como no início.
    if (!filtrando) {
      const tileP = ({ n, i, idx }) => tornarClicavel(cartaoProduto(n, i, idx), () => abrirProduto(n, idx), `Ver ${i.nome}`);
      const emEstoque = produtos.filter((p) => estoqueDe(p.i) !== 0);
      const promo = emEstoque.filter((p) => Number(p.i.precoAntigo) > Number(p.i.preco) && Number(p.i.preco) > 0).slice(0, 10);
      if (promo.length) dest.appendChild(carrossel("Em promoção", promo.map(tileP), "top-cat", { sub: "Produtos com preço baixado pelas lojas." }));
      if (posEu) {
        const perto = emEstoque.filter((p) => ehPerto(p.n)).sort((a, b) => kmDe(a.n) - kmDe(b.n)).slice(0, 10);
        if (perto.length >= 2) dest.appendChild(carrossel("Perto de você", perto.map(tileP), "top-cat", { sub: "Das lojas mais perto de você.", mais: () => mudarOrdemPagina("perto") }));
      }
    }
    // Esgotados sempre no fim (a ordem justa vale entre os que têm estoque).
    const comEstoque = produtos.filter((p) => estoqueDe(p.i) !== 0), esgotados = produtos.filter((p) => estoqueDe(p.i) === 0);
    produtos.splice(0, produtos.length, ...(ehJusta(ORDENS_PRODUTO, ordemProduto) ? [...justoProd(comEstoque, 8), ...esgotados] : [...produtos].sort((a, b) => ORDENS_PRODUTO[ordemProduto][1](a, b) || (estoqueDe(a.i) === 0) - (estoqueDe(b.i) === 0))));
    grade.appendChild(barraLista(titulo("Todos os produtos"), produtos.length, ORDENS_PRODUTO, ordemProduto, (k) => { ordemProduto = k; garantirPosicao(k).then(renderizar); }));
    mostrarItens(grade, produtos, {
      filtrando, reordenar: ehJusta(ORDENS_PRODUTO, ordemProduto) && justoProd, linha: linhaProduto,
      tile: ({ n, i, idx }) => tornarClicavel(cartaoProduto(n, i, idx), () => abrirProduto(n, idx), `Ver ${i.nome}`),
      grupos: ({ n }) => (n.categoria === "outros" && n.categoriaPersonalizada ? "c:" + n.categoriaPersonalizada : n.categoria || "outros"),
      nomeGrupo: (g) => (g.startsWith("c:") ? g.slice(2) : CATEGORIAS.lojinha[g] || "Outros")
    });
    return;
  }

  if (!lista.length) return vazio();

  if (TIPO === "servicos") {
    // 1) Destaques de cada categoria (revezando)  2) Todos, no modo escolhido
    const bolhas = !filtrando && bolhasProfissionais(lista);
    if (bolhas) dest.appendChild(bolhas);
    const top = !filtrando && secaoDestaquesServ(lista);
    if (top) dest.appendChild(top);
    if (!filtrando) dest.append(...fileirasDaPagina(lista, { tile: (n) => cartaoPro(n), tipoVistos: "servicos", idDe: idNegocio, catsDe: (n) => categoriasDe(n), nomeDe: (n) => n.nome || "Freelancer", fotoDe: (x) => avatar(x.foto, x.nome, "vt-avatar") }));
    grade.appendChild(barraLista(titulo("Todos os profissionais"), lista.length, ORDENS_SERV, ordemServ, (k) => { ordemServ = k; garantirPosicao(k).then(renderizar); }));
    mostrarItens(grade, ordenarPor(ORDENS_SERV, ordemServ, lista), {
      filtrando, reordenar: ehJusta(ORDENS_SERV, ordemServ) && justo, tile: (n) => cartaoPro(n), linha: linhaPro, grupos: (n) => categoriasDe(n).map((k) => chaveCat(n, k)), nomeGrupo: (g) => (g.startsWith("c:") ? g.slice(2) : CATEGORIAS.servicos[g] || "Outros")
    });
  } else if (TIPO === "automotivo") {
    // Como os Freelances (cartão de visita), agrupado pela categoria (uma por perfil).
    const bolhas = !filtrando && bolhasProfissionais(lista);
    if (bolhas) dest.appendChild(bolhas);
    const top = !filtrando && secaoDestaques(lista, "Destaques do Automotivo", (n) => cartaoPro(n));
    if (top) dest.appendChild(top);
    if (!filtrando) dest.append(...fileirasDaPagina(lista, { tile: (n) => cartaoPro(n), tipoVistos: "automotivo", idDe: idNegocio, catsDe: (n) => [n.categoria], nomeDe: (n) => n.nome || "Automotivo", fotoDe: (x) => avatar(x.foto, x.nome, "vt-avatar") }));
    const socorro = lista.filter((n) => (n.diferenciais || []).includes("urgencia") || n.categoria === "guincho");
    if (!filtrando && socorro.length >= 2) dest.appendChild(carrossel("Socorro e emergência", justo(socorro).slice(0, 10).map((n) => cartaoPro(n)), "top-cat", { sub: "Guincho e quem atende emergências." }));
    grade.appendChild(barraLista(titulo("Todos do Automotivo"), lista.length, ORDENS_SERV, ordemServ, (k) => { ordemServ = k; garantirPosicao(k).then(renderizar); }));
    mostrarItens(grade, ordenarPor(ORDENS_SERV, ordemServ, lista), {
      filtrando, reordenar: ehJusta(ORDENS_SERV, ordemServ) && justo, tile: (n) => cartaoPro(n), linha: linhaPro,
      grupos: (n) => chaveCat(n, n.categoria || "outros"), nomeGrupo: (g) => (g.startsWith("c:") ? g.slice(2) : CATEGORIAS.automotivo[g] || "Outros")
    });
  } else if (TIPO === "saude") {
    // Online agora / atendendo agora em cima; depois todos, agrupados pela profissão.
    const bolhas = !filtrando && bolhasProfissionais(lista);
    if (bolhas) dest.appendChild(bolhas);
    const top = !filtrando && secaoDestaques(lista, "Profissionais em destaque", cartaoSaude);
    if (top) dest.appendChild(top);
    if (!filtrando) dest.append(...fileirasDaPagina(lista, { tile: cartaoSaude, tipoVistos: "saude", idDe: idNegocio, catsDe: (n) => [n.saude?.profissao || n.categoria], nomeDe: (n) => n.nome || "Profissional", fotoDe: (x) => avatar(x.foto, x.nome, "vt-avatar"), promo: false }));
    const online = lista.filter((n) => (n.saude?.modalidades || []).includes("online"));
    if (!filtrando && online.length >= 2) dest.appendChild(carrossel("Atendem online", justo(online).slice(0, 10).map(cartaoSaude), "online"));
    grade.appendChild(barraLista(titulo("Todos os profissionais"), lista.length, ORDENS_SAUDE, ordemSaude, (k) => { ordemSaude = k; garantirPosicao(k).then(renderizar); }));
    mostrarItens(grade, ordenarPor(ORDENS_SAUDE, ordemSaude, lista), {
      filtrando, reordenar: ehJusta(ORDENS_SAUDE, ordemSaude) && justo, tile: cartaoSaude, linha: linhaSaude,
      grupos: (n) => chaveCat(n, n.categoria || n.saude?.profissao || "outros"), nomeGrupo: (g) => (g.startsWith("c:") ? g.slice(2) : CATEGORIAS.saude[g] || "Outros")
    });
  } else if (TIPO === "delivery") {
    const bolhas = !filtrando && bolhasProfissionais(lista);
    if (bolhas) dest.appendChild(bolhas);
    const top = !filtrando && secaoDestaques(lista, "Destaques do delivery", tileDelivery);
    if (top) dest.appendChild(top);
    if (!filtrando) dest.append(...fileirasDaPagina(lista, { tile: tileDelivery, tipoVistos: "delivery", idDe: idNegocio, catsDe: (n) => [n.categoria], nomeDe: (n) => n.nome || "Delivery", fotoDe: (x) => avatar(x.foto, x.nome, "vt-avatar") }));
    const abertos = lista.filter((n) => abertoAgora(n) === true);
    if (!filtrando && abertos.length) dest.appendChild(carrossel("Abertos agora", abertos.slice(0, 10).map((n) => tornarClicavel(cartaoDelivery(n), () => abrirDetalhe(n), `Ver ${n.nome}`)), "abertos"));
    // Relevância já conta "fechado agora" (fator do dadosRel); nas outras ordens, os abertos vêm antes no empate.
    const ordem = ehJusta(ORDENS_DELIVERY, ordemDelivery) ? ordenarPor(ORDENS_DELIVERY, ordemDelivery, lista) : [...lista].sort((a, b) => ORDENS_DELIVERY[ordemDelivery][1](a, b) || (abertoAgora(b) === true) - (abertoAgora(a) === true));
    grade.appendChild(barraLista(titulo("Todos os restaurantes"), lista.length, ORDENS_DELIVERY, ordemDelivery, (k) => { ordemDelivery = k; garantirPosicao(k).then(renderizar); }));
    mostrarItens(grade, ordem, {
      filtrando, reordenar: ehJusta(ORDENS_DELIVERY, ordemDelivery) && justo, tile: tileDelivery, linha: (n) => tornarClicavel(linhaDelivery(n), () => abrirDetalhe(n), `Ver ${n.nome}`),
      grupos: (n) => chaveCat(n, n.categoria || "outros"), nomeGrupo: (g) => (g.startsWith("c:") ? g.slice(2) : CATEGORIAS.delivery[g] || "Outros")
    });
  } else {
    const bolhas = !filtrando && bolhasProfissionais(anunciantesDe(lista));
    if (bolhas) dest.appendChild(bolhas);
    const top = !filtrando && secaoDestaquesImoveis(lista);
    if (top) dest.appendChild(top);
    if (!filtrando) dest.append(...fileirasDaPagina(lista, { tile: cartaoImovelMini, tipoVistos: "anuncios", idDe: (a) => a.id, catsDe: (a) => [a.categoria], nomeDe: tituloImovel, fotoDe: (a) => avatar((a.fotos || []).find(urlSegura), tituloImovel(a), "vt-avatar"), promo: false }));
    grade.appendChild(barraLista(titulo("Todos os imóveis"), lista.length, ORDENS_IMOVEL, ordemImovel, (k) => { ordemImovel = k; garantirPosicao(k).then(renderizar); }));
    mostrarItens(grade, ordenarPor(ORDENS_IMOVEL, ordemImovel, lista), {
      filtrando, reordenar: ehJusta(ORDENS_IMOVEL, ordemImovel) && justo, tile: cartaoImovelMini, linha: linhaImovel, grupos: (a) => chaveCat(a, a.categoria || "outros"), nomeGrupo: (g) => (g.startsWith("c:") ? g.slice(2) : CATEGORIAS.imoveis[g] || "Outros")
    });
  }
}

function ligarFiltros() {
  montarFiltroLocal();
  montarBotaoFiltros();
  const chips = document.getElementById("filterChips");
  if (chips) {
    if (!chips.querySelector('[data-filter="outros"]')) {
      const b = el("button", "chip", "Outros"); b.type = "button"; b.dataset.filter = "outros"; chips.appendChild(b);
      b.addEventListener("click", () => { chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === b)); });
    }
    chips.addEventListener("click", (e) => { if (e.target.closest(".chip")) setTimeout(renderizar, 0); });
  }
  let esperaBusca = null;
  document.getElementById("searchInput")?.addEventListener("input", () => { renderizar(); clearTimeout(esperaBusca); esperaBusca = setTimeout(buscarNaVitrine, 400); });
  document.getElementById("searchForm")?.addEventListener("submit", () => setTimeout(() => { renderizar(); buscarNaVitrine(); document.getElementById("vitrine")?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 0));
}

// Cria filtros para as categorias personalizadas que existem ("Outro" escrito pela pessoa: Pianista, Chácara...).
// No Shopping e nos Freelances também para as categorias fixas que têm alguém (as áreas sem filtro na página).
function chipsDinamicos() {
  const chips = document.getElementById("filterChips");
  if (!chips) return;
  const existentes = new Set([...chips.querySelectorAll("[data-filter]")].map((c) => c.dataset.filter));
  const novos = [];
  todos.forEach((n) => {
    const cats = TIPO === "servicos" ? categoriasDe(n) : [n.categoria];
    if (cats.includes("outros") && n.categoriaPersonalizada) novos.push(["c:" + n.categoriaPersonalizada, n.categoriaPersonalizada]);
    if ((TIPO === "lojinha" || TIPO === "saude" || TIPO === "automotivo") && n.categoria !== "outros" && CATEGORIAS[TIPO][n.categoria] && !(TIPO === "saude" && /^(enfermeiro|tecEnfermagem)$/.test(n.categoria))) novos.push([n.categoria, CATEGORIAS[TIPO][n.categoria]]);
    if (TIPO === "servicos") cats.forEach((k) => { if (k !== "outros" && CATEGORIAS.servicos[k]) novos.push([k, CATEGORIAS.servicos[k]]); });
  });
  const outros = chips.querySelector('[data-filter="outros"]');
  new Map(novos).forEach((rotulo, f) => {
    if (existentes.has(f)) return;
    const b = el("button", "chip"); // categoria que veio de quem anuncia: ícone genérico em cima do nome, como as outras
    b.innerHTML = '<svg class="i s" aria-hidden="true"><use href="#i-outros"/></svg>'; b.append(rotulo);
    b.type = "button"; b.dataset.filter = f; b.dataset.dyn = "1";
    b.addEventListener("click", () => chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === b)));
    chips.insertBefore(b, outros || null);
  });
}

// Vitrine em lotes: carrega 48 por vez (os atualizados mais recentemente primeiro) e busca
// mais quando a pessoa pede. Antes eram 300 perfis inteiros, com fotos, a cada visita.
const LOTE = 48;
let cursorNeg = null, cursorAn = null, maisNeg = false, maisAn = false, carregandoMais = false;
// Site nacional: com Estado/Cidade escolhidos, a busca já vem filtrada do servidor (os 48 mais recentes DAQUELA cidade,
// não os 48 do Brasil inteiro filtrados no aparelho). Precisa dos índices tipo+uf+atualizadoEm e tipo+cidadeIbge+atualizadoEm
// (firestore.indexes.json); enquanto o índice não existe, cai na busca geral, como antes.
let localNoServidor = true;
const filtroServidor = () => (!localNoServidor ? [] : filtroLocal.cidadeIbge ? [fb.where("cidadeIbge", "==", filtroLocal.cidadeIbge)] : filtroLocal.uf ? [fb.where("uf", "==", filtroLocal.uf)] : []);
const chaveLocal = () => filtroLocal.cidadeIbge || filtroLocal.uf || "";
// A 1ª página veio vazia da cópia do aparelho (sem internet): não é "nenhum cadastrado ainda".
async function lote(col, tipo, cursor, { geral = false } = {}) {
  const c = fb.collection(fb.db, col);
  const consulta = (onde) => fb.query(c, fb.where("tipo", "==", tipo), ...onde, fb.orderBy("atualizadoEm", "desc"), ...(cursor ? [fb.startAfter(cursor)] : []), fb.limit(LOTE));
  // A primeira página vale por 10 min no aparelho; as seguintes ("Ver mais") vêm do servidor.
  const buscar = (q, chave) => (cursor ? fb.getDocs(q) : docsComValidade(fb, chave, q, 10 * 60000));
  try {
    const onde = geral ? [] : filtroServidor();
    let snap;
    try { snap = await buscar(consulta(onde), `vitrine-${col}-${tipo}${onde.length ? "-" + chaveLocal() : ""}`); }
    catch (e) {
      if (!onde.length || e?.code !== "failed-precondition") throw e;
      console.warn("Índice por local ainda não criado; filtrando no aparelho:", e.message);
      localNoServidor = false;
      snap = await buscar(consulta([]), `vitrine-${col}-${tipo}`);
    }
    if (!cursor && !geral) semServidor = !snap.size && !!snap.metadata?.fromCache;
    return { docs: snap.docs, mais: snap.size === LOTE, cursor: snap.docs.at(-1) || cursor };
  } catch (e) {
    // Sem o índice (tipo + atualizadoEm) ainda criado: busca simples, sem lotes.
    if (e?.code !== "failed-precondition") throw e;
    console.warn("Índice do Firebase ainda não criado:", e.message);
    const snap = await fb.getDocs(fb.query(c, fb.where("tipo", "==", tipo), fb.limit(300)));
    return { docs: snap.docs, mais: false, cursor: null };
  }
}
window.addEventListener("online", () => setTimeout(() => { if (semServidor && !todos.length) atualizarVitrine(); }, 1500));
async function carregarLote(primeira = false) {
  const novos = [];
  if (primeira || maisNeg) {
    const r = await lote("negocios", TIPO, cursorNeg);
    cursorNeg = r.cursor; maisNeg = r.mais;
    // Com o local filtrado no servidor, a 1ª página também traz os mais recentes gerais (perfis antigos sem Estado
    // gravado continuam aparecendo; o filtro do aparelho decide o que mostra).
    if (primeira && filtroServidor().length) r.docs = [...r.docs, ...(await lote("negocios", TIPO, null, { geral: true }).catch(() => ({ docs: [] }))).docs];
    const negocios = r.docs.map((d) => ({ id: d.id, ...d.data() })).filter((n) => n.nome && n.oculto !== true && !oculto(n));
    if (TIPO === "imoveis") {
      negocios.forEach((n) => negociosImoveis.set(n.donoId, n));
      negocios.filter((n) => n.preco || n.quartos).forEach((n) => novos.push(negocioComoAnuncio(n)));
    } else novos.push(...negocios);
  }
  if (TIPO === "imoveis" && (primeira || maisAn)) {
    const r = await lote("anuncios", "imovel", cursorAn);
    cursorAn = r.cursor; maisAn = r.mais;
    if (primeira && filtroServidor().length) r.docs = [...r.docs, ...(await lote("anuncios", "imovel", null, { geral: true }).catch(() => ({ docs: [] }))).docs];
    novos.push(...r.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a) => a.ativo !== false && !oculto(a)));
  }
  if (primeira && daCopia && semServidor) return 0; // sem internet: fica a lista guardada
  return incorporar(novos, primeira && daCopia);
}
// Junta perfis/anúncios novos à lista (sem repetidos), com donos, notas e distância. Devolve quantos entraram.
// troca = estava na tela a cópia do aparelho: a lista do servidor toma o lugar dela só quando nomes, planos e notas já chegaram.
let daCopia = false;
async function incorporar(novos, troca = false) {
  if (troca) {
    await Promise.all([lerResumos(fb, novos.map((n) => "neg_" + (TIPO === "imoveis" ? `${n.donoId}_imoveis` : idNegocio(n)))).then((r) => { for (const [k, v] of Object.entries(r)) notasNeg.set(k.slice(4), v); }), carregarDonos(novos.map((n) => n.donoId), true)]);
    principalImoveis.clear(); todos = []; daCopia = false;
  }
  // Sem repetidos (a busca por local e a geral podem trazer o mesmo perfil).
  const ja = new Set(todos.map((x) => x.id));
  const add = novos.filter((x) => !ja.has(x.id) && (ja.add(x.id), true));
  todos.push(...add);
  todos.sort((a, b) => (b.atualizadoEm?.toMillis?.() ?? 0) - (a.atualizadoEm?.toMillis?.() ?? 0));
  const idsNotas = [...new Set(add.map((n) => (TIPO === "imoveis" ? `${n.donoId}_imoveis` : idNegocio(n))))].filter((i) => !notasNeg.has(i));
  const [r] = await Promise.all([lerResumos(fb, idsNotas.map((i) => "neg_" + i)), carregarDonos(add.map((n) => n.donoId))]);
  idsNotas.forEach((i) => notasNeg.set(i, r["neg_" + i]));
  // Anúncios de quem está sem plano: lê o perfil Imóveis do dono para saber se ele é o principal.
  const semPerfil = [...new Set(add.filter((x) => x.tipo === "imovel" && !negociosImoveis.has(x.donoId) && !principalImoveis.has(x.donoId) && !nivelPlano(planosDonos.get(x.donoId))).map((x) => x.donoId))];
  await Promise.all(semPerfil.map(async (id) => {
    const s = await docComValidade(fb, ["negocios", `${id}_imoveis`], DONOS_VALIDADE).catch(() => null);
    principalImoveis.set(id, s?.exists() ? s.data().principal || null : null);
  }));
  if (posEu) await comDistancia(add, posEu);
  if (add.some(pausadoNaVitrine)) todos = todos.filter((x) => !pausadoNaVitrine(x));
  todos = todos.map(comLimites); // depois da distância: a versão grátis é uma cópia e leva o _km junto
  // Imóveis de quem está sem plano: só o anúncio mais antigo aparece.
  if (TIPO === "imoveis") {
    const livres = new Set(umAnuncioGratisPorDono(todos.filter((x) => x.tipo === "imovel" && !nivelPlano(planosDonos.get(x.donoId)))).map((x) => x.id));
    todos = todos.filter((x) => x.tipo !== "imovel" || nivelPlano(planosDonos.get(x.donoId)) || livres.has(x.id));
  }
  return add.length;
}
// Busca nacional (busca.js): o que foi digitado também é perguntado ao Firebase, além dos perfis já carregados.
async function buscarNaVitrine() {
  const termo = (document.getElementById("searchInput")?.value || "").trim();
  if (termo.length < 3 || !fb) return;
  const [negs, ans] = await Promise.all([
    buscarNoServidor(fb, "negocios", termo, [fb.where("tipo", "==", TIPO)]),
    TIPO === "imoveis" ? buscarNoServidor(fb, "anuncios", termo, [fb.where("tipo", "==", "imovel")]) : []
  ]);
  const novos = [], ok = negs.filter((n) => n.nome && n.oculto !== true && !oculto(n));
  if (TIPO === "imoveis") {
    ok.forEach((n) => negociosImoveis.set(n.donoId, n));
    ok.filter((n) => n.preco || n.quartos).forEach((n) => novos.push(negocioComoAnuncio(n)));
    novos.push(...ans.filter((a) => a.ativo !== false && !oculto(a)));
  } else novos.push(...ok);
  if (await incorporar(novos).catch(() => 0)) { chipsDinamicos(); renderizar(); }
}
const temMais = () => maisNeg || (TIPO === "imoveis" && maisAn);
// Botão no fim da lista: "Ver mais" (sem filtro) ou "Procurar em mais perfis" (com filtro/busca).
function pintarVerMais(filtrando) {
  const grade = document.getElementById("vtGrade");
  if (!grade) return;
  let w = document.getElementById("vtMais");
  if (!w) {
    w = el("div", "vt-mais"); w.id = "vtMais";
    const b = el("button", "vt-mais-bt"); b.type = "button"; b.id = "vtMaisBt";
    b.addEventListener("click", async () => {
      if (carregandoMais) return;
      carregandoMais = true; b.disabled = true; b.textContent = "Carregando...";
      try { await carregarLote(false); chipsDinamicos(); renderizar(); }
      catch (e) { console.warn(e); toast("Não foi possível carregar mais. Tente de novo."); }
      finally { carregandoMais = false; b.disabled = false; pintarVerMais(!!filtroAtual().termo || filtroAtual().cat !== "todos"); }
    });
    w.appendChild(b); grade.after(w);
  }
  w.hidden = !temMais();
  const b = document.getElementById("vtMaisBt");
  if (b && !carregandoMais) b.textContent = filtrando ? "Procurar em mais perfis" : "Ver mais";
}

const DONOS_VALIDADE = 5 * 60000; // nome, foto e "online agora" de quem anuncia: cópia do aparelho por 5 min
// Plano e perfil público dos donos em lote (de 30 em 30 numa consulta só): com 50 perfis eram 100 leituras soltas.
async function carregarDonos(ids, deNovo = false) {
  const u = [...new Set(ids)].filter(Boolean);
  const semPlano = u.filter((id) => deNovo || !planosDonos.has(id)), semPerfil = u.filter((id) => deNovo || !donos.has(id));
  const [pl, pf] = await Promise.all([
    semPlano.length ? docsPorIds(fb, "planos", semPlano, 10 * 60000).catch(() => new Map()) : new Map(),
    semPerfil.length ? docsPorIds(fb, "perfis_publicos", semPerfil, DONOS_VALIDADE).catch(() => new Map()) : new Map()
  ]);
  semPlano.forEach((id) => { const p = pl.get(id) ?? null; planosDonos.set(id, p); guardarPlano(id, p); });
  semPerfil.forEach((id) => donos.set(id, pf.get(id) || {}));
}

// Puxar para atualizar (como no Instagram): pergunta ao servidor SÓ o que mudou depois do mais recente que já está na
// tela (atualizadoEm >), e junta com a lista. Sem novidade = 1 leitura (2 nos Imóveis); antes relia a lista inteira (~50).
// O que mudou entra no lugar da versão antiga (ou sai, se foi escondido/apagado o nome); o resto fica como está.
// O carimbo do servidor tem microssegundos: compara pelo próprio Timestamp (em milissegundos o mais recente voltaria toda vez).
const valorTs = (t) => (t && typeof t.seconds === "number" ? t.seconds * 1e9 + (t.nanoseconds || 0) : 0);
const maisRecente = (filtro) => todos.filter(filtro).reduce((m, x) => (valorTs(x.atualizadoEm) > valorTs(m) ? x.atualizadoEm : m), null);
async function novidades(col, tipo, desde) {
  const c = fb.collection(fb.db, col);
  const marco = desde ? new fb.Timestamp(desde.seconds, desde.nanoseconds || 0) : fb.Timestamp.fromMillis(0);
  const q = fb.query(c, fb.where("tipo", "==", tipo), fb.where("atualizadoEm", ">", marco), fb.orderBy("atualizadoEm", "desc"), fb.limit(LOTE));
  return (await fb.getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}
async function atualizarVitrine() {
  if (!fb || !eu) return;
  esquecerFlashesNegocio();
  // Sem nada na tela (falhou antes): carrega do zero.
  if (!todos.length) { try { await carregarLote(true); } catch (e) { console.warn("Vitrine:", e); } chipsDinamicos(); renderizar(); return; }
  const ehNeg = (x) => !(TIPO === "imoveis" && x.tipo === "imovel");
  const desdeNeg = maisRecente(ehNeg), desdeAn = TIPO === "imoveis" ? maisRecente((x) => !ehNeg(x)) : null;
  let negs = [], ans = [];
  try {
    [negs, ans] = await Promise.all([
      novidades("negocios", TIPO, desdeNeg),
      TIPO === "imoveis" ? novidades("anuncios", "imovel", desdeAn) : []
    ]);
  } catch (e) { console.warn("Vitrine:", e); toast("Não deu para atualizar agora. Tente de novo."); return; }
  if (!negs.length && !ans.length) return; // nada novo: nenhuma leitura a mais
  // Ids que mudaram saem da lista (a versão nova entra pelo incorporar, já com dono, nota, distância e limites).
  const mudou = new Set([...negs.map((n) => n.id), ...negs.map((n) => "n_" + n.id), ...ans.map((a) => a.id)]);
  todos = todos.filter((x) => !mudou.has(x.id));
  negs.forEach((n) => { notasNeg.delete(idNegocio(n)); donos.delete(n.donoId); planosDonos.delete(n.donoId); });
  ans.forEach((a) => { donos.delete(a.donoId); planosDonos.delete(a.donoId); });
  const novos = [];
  const okNeg = negs.filter((n) => n.nome && n.oculto !== true && !oculto(n));
  if (TIPO === "imoveis") {
    okNeg.forEach((n) => negociosImoveis.set(n.donoId, n));
    okNeg.filter((n) => n.preco || n.quartos).forEach((n) => novos.push(negocioComoAnuncio(n)));
  } else novos.push(...okNeg);
  novos.push(...ans.filter((a) => a.ativo !== false && !oculto(a)));
  try { await incorporar(novos); } catch (e) { console.warn("Vitrine:", e); }
  // A 1ª página guardada no aparelho ficou velha: a próxima visita pergunta ao servidor.
  ["negocios-" + TIPO, "anuncios-imovel"].forEach((k) => { esquecer("q:vitrine-" + k); if (chaveLocal()) esquecer("q:vitrine-" + k + "-" + chaveLocal()); });
  chipsDinamicos();
  renderizar();
}

const chaveCopia = () => `vit|${eu.uid}|${TIPO}|${chaveLocal()}`;
// O que muda o desenho da lista (a hora do último acesso muda sempre: conta só se está online).
const retratoDaLista = () => textoDaCopia([todos.map(({ _km, _aprox, ...x }) => [x, Math.round(_km ?? -1)]), todos.map((x) => { const { ultimoAcesso, ...d } = donos.get(x.donoId) || {}; return [d, estaOnlineDono(x)]; }), todos.map((x) => planosDonos.get(x.donoId) ?? null), todos.map((x) => notasNeg.get(TIPO === "imoveis" ? `${x.donoId}_imoveis` : idNegocio(x)) ?? null), !!posEu]);
async function abrirCopia() {
  if (new URLSearchParams(location.search).size) return ""; // link para um perfil ou busca: espera a lista de verdade
  const c = await lerCopia(chaveCopia(), (s, n) => new fb.Timestamp(s, n)); if (!Array.isArray(c?.todos) || !c.todos.length || todos.length) return "";
  todos = c.todos; daCopia = true; posEu = c.pos || null; rotuloEu = c.rotulo || "";
  for (const [m, l] of [[donos, c.donos], [planosDonos, c.planos], [notasNeg, c.notas], [negociosImoveis, c.neg]]) for (const [k, v] of l || []) m.set(k, v);
  chipsDinamicos(); renderizar(); return retratoDaLista();
}
function guardarLista() {
  if (!todos.length || semServidor || daCopia) return; const l = todos.slice(0, LOTE), d = new Set(l.map((x) => x.donoId)), so = (m) => [...m].filter(([k, v]) => v !== undefined && d.has(k));
  const notas = [...notasNeg].filter(([, v]) => v !== undefined);
  guardarCopia(chaveCopia(), textoDaCopia({ todos: l, donos: so(donos), planos: so(planosDonos), neg: so(negociosImoveis), notas, pos: posEu, rotulo: rotuloEu }));
}
async function iniciar() {
  // As outras classes no topo da vitrine: dedo parado em cima = a página começa a carregar por trás.
  prepararAoTocar(escolherVitrine);
  montarSecao();
  ligarFiltros();
  // Busca vinda da página inicial: pagina.html?q=termo
  const termoInicial = new URLSearchParams(location.search).get("q");
  const campo = document.getElementById("searchInput");
  if (termoInicial && campo) campo.value = termoInicial.slice(0, 80);
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseDb) { todos = []; renderizar(); return; }
  const [auth, firestore] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);
  fb = { ...firestore, db: window.firebaseDb };
  auth.onAuthStateChanged(window.firebaseAuth, async (u) => {
    if (!u || eu) return;
    eu = u;
    usarEstat(fb, eu);
    conferirEmail(u);
    // A lista da última visita aparece na hora (vídeo do dono, 27/12/2026: até 5 s de cartões cinza); a do servidor entra por trás.
    const antes = await abrirCopia();
    try {
      // Onde a pessoa está: GPS guardado no aparelho ou a cidade do perfil público.
      const onde = (async () => {
      const perfil = await docComValidade(fb, ["perfis_publicos", u.uid], DONOS_VALIDADE).then((s2) => (s2.exists() ? s2.data() : {})).catch(() => ({}));
      perfilEu = perfil;
      await definirPosicao(await minhaPosicao(perfil).catch(() => null));
      })();
      await Promise.all([carregarLote(true), onde.catch(() => {})]);
      if (posEu) await comDistancia(todos, posEu);
    } catch (e) {
      console.warn("Vitrine indisponível:", e);
      if (!daCopia) todos = [];
      semServidor = true;
    }
    if (!todos.length || retratoDaLista() !== antes) { chipsDinamicos(); renderizar(); }
    guardarLista();
    ligarPuxar({ aoAtualizar: atualizarVitrine });
    // Lê a localização do aparelho: a cidade mudou (e a pessoa não escolheu à mão)? Atualiza o lugar aqui e no início.
    atualizarPeloGps({ pedirLocalizacao, posicaoGuardada }).then((novo) => { if (novo) aplicarLocal(); });
    // Chegou com uma busca (?q=): pergunta também ao Firebase.
    if (termoInicial) buscarNaVitrine();
    // link direto vindo de uma mensagem
    const pg = new URLSearchParams(location.search);
    const idNeg = pg.get("negocio"), idAn = pg.get("anuncio");
    // De onde veio o link (estatísticas): explorar, início, flash, mensagens; sem nada = link compartilhado.
    const origemLink = ["explorar", "inicio", "flash", "mensagens", "perfil"].includes(pg.get("de")) ? pg.get("de") : "link";
    // Fora da lista carregada? Busca direto pelo id antes de dizer que não existe.
    const buscarDireto = async (col, id) => {
      try { const d = await fb.getDoc(fb.doc(fb.db, col, id)); return d.exists() ? { id: d.id, ...d.data() } : null; } catch { return null; }
    };
    if (idAn) {
      let a = todos.find((x) => x.id === idAn);
      if (!a) { a = await buscarDireto("anuncios", idAn); if (a && (a.ativo === false || oculto(a))) a = null; if (a) await carregarDonos([a.donoId]).catch(() => {}); }
      if (a && pausadoNaVitrine(a)) toast("Este anúncio está pausado no momento.");
      else if (a) abrirAnuncio(a, { origem: origemLink }); else toast("Este imóvel não está mais disponível.");
    } else if (idNeg) {
      let n = todos.find((x) => x.id === idNeg);
      if (!n) {
        n = await buscarDireto("negocios", idNeg);
        if (n && (n.tipo !== TIPO || !n.nome || n.oculto === true || oculto(n))) n = null;
        if (n) { await carregarDonos([n.donoId]).catch(() => {}); const r = await lerResumos(fb, ["neg_" + idNegocio(n)]).catch(() => ({})); notasNeg.set(idNegocio(n), r["neg_" + idNegocio(n)]); }
      }
      if (n && pausadoNaVitrine(n)) toast("Este perfil está pausado no momento.");
      else if (n) abrirDetalhe(n, { origem: origemLink }); else toast("Este perfil não está mais disponível.");
    }
  });
}

// Só monta a vitrine nas páginas que informam o tipo (servicos, delivery, shopping, imoveis).
if (TIPO_PAGINA) iniciar();
