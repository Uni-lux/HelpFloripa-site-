// =====================================================
// Capa de quem ainda não pôs foto: a cor da área e o ícone da profissão ou da categoria (28/12/2026, pedido do dono).
// Antes, todo profissional sem capa aparecia com a MESMA foto (o aperto de mãos) e a página parecia falsa.
// Usada no Início, nas vitrines, no Explorar e no Perfil. Um degradê simples: o app também sabe desenhar.
// =====================================================
import { fundoSuave } from "./fotos-suaves.js?v=1";

const CORES = { // [de, para] em 3 tons por área, para dois vizinhos não ficarem iguais
  servicos: [["#0b7fb0", "#06334a"], ["#1466a8", "#0a2547"], ["#0a8f9e", "#063a45"]],
  delivery: [["#d9661a", "#5a2208"], ["#c94a1e", "#4f1709"], ["#c98312", "#573205"]],
  lojinha: [["#8a4fd0", "#34175c"], ["#6d55cf", "#271c5e"], ["#a345b5", "#43154f"]],
  imoveis: [["#279a5d", "#0b3d25"], ["#2a8a78", "#0a3a34"], ["#5b9432", "#22400f"]],
  saude: [["#0f9a8d", "#063f3c"], ["#17839c", "#073744"], ["#2a9670", "#0b3f2d"]],
  automotivo: [["#b98706", "#463203"], ["#a96a10", "#422604"], ["#8f8016", "#383105"]]
};
const D = {
  maleta: '<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3.5 12.5h17"/>',
  limpeza: '<path d="M9 3h5v4H9zM8 7h7l1 4v9.5H7V11z"/><path d="M18 4l2-1M18 7h2.5M18 10l2 1"/>',
  martelo: '<path d="M4 20l8.5-8.5M13 4.5l6.5 6.5-3 3L10 7.5z"/>',
  raio: '<path d="M13 3L4.5 13.5H11l-1 7.5L19.5 10H13z"/>',
  gota: '<path d="M12 20.5a6 6 0 006-6c0-1.7-.9-3.3-2.6-4.7C13.7 8.4 12.4 6.3 12 4c-.4 2.3-1.7 4.4-3.4 5.8C6.9 11.2 6 12.8 6 14.5a6 6 0 006 6z"/>',
  pincel: '<path d="M18.5 3.5l2 2-9 9-2-2z"/><path d="M9.5 12.5c-2.5 0-4 1.5-4 4 0 1.5-1 2.5-2 3 3.5 1 7.5-.5 7.5-4"/>',
  chave: '<path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.4-3.4a6 6 0 01-7.9 7.9l-6.3 6.3a2.1 2.1 0 01-3-3l6.3-6.3a6 6 0 017.9-7.9z"/>',
  folha: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 14z"/><path d="M4 20.5c3-5 6-8 10-10"/>',
  neve: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  tesoura: '<circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M8.3 15.8L17 4M15.7 15.8L7 4"/>',
  coracao: '<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.6-7.5 10-7.5 10z"/>',
  peso: '<path d="M7 7v10M4 9.5v5M17 7v10M20 9.5v5M7 12h10"/>',
  livro: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
  musica: '<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  camera: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  festa: '<path d="M4 20l4.5-12L16 15.5z"/><path d="M14 4v2.5M19 5l-2 2M20 10h-2.5"/>',
  prato: '<path d="M3 10h18M4 10a8 8 0 0116 0M2 14h20M4 14l1 6h14l1-6"/>',
  carro: '<path d="M5 13l1.6-4.4A2 2 0 018.5 7.3h7a2 2 0 011.9 1.3L19 13"/><rect x="3.5" y="13" width="17" height="4.5" rx="1.5"/><path d="M6.5 17.5v1.5M17.5 17.5v1.5M7 15.2h1.5M15.5 15.2H17"/>',
  caixa: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  pata: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="15.5" cy="7" r="1.8"/><circle cx="18" cy="11" r="1.8"/><path d="M8.5 17.5c0-2.5 2-5 4-5s4 2.5 4 5c0 2-2 2.5-4 1.5-2 1-4 .5-4-1.5z"/>',
  pessoas: '<circle cx="9" cy="9" r="3.2"/><circle cx="17" cy="10" r="2.5"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M15 15c2.6-.4 4.6.8 5.5 3.5"/>',
  tela: '<rect x="3.5" y="5" width="17" height="11.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  grafico: '<path d="M4 20h16M7 16v-4M12 16V6M17 16v-7"/>',
  pizza: '<path d="M12 21L3.5 6.5a14 14 0 0117 0z"/><path d="M10 10h.01M14 12h.01M12 15.5h.01"/>',
  hamburguer: '<path d="M4 10a8 5 0 0116 0zM3.5 13.5h17M5 16.5h14v1a2 2 0 01-2 2H7a2 2 0 01-2-2z"/>',
  sushi: '<ellipse cx="12" cy="9" rx="8" ry="3.5"/><path d="M4 9v6c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V9"/><ellipse cx="12" cy="9" rx="3.5" ry="1.4"/>',
  doce: '<path d="M6 11h12l-1.5 9h-9z"/><path d="M5.5 11a3 3 0 012-5 4.5 4.5 0 019 0 3 3 0 012 5"/>',
  copo: '<path d="M6 4h12l-1.5 16h-9zM6.5 9h11"/><path d="M14 4l2-2"/>',
  sacola: '<path d="M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 016 0v2"/>',
  camisa: '<path d="M8 3.5l4 2.5 4-2.5 4.5 3.5-2.5 3.5-2-1.2V20.5h-8V9.3l-2 1.2L3.5 7z"/>',
  celular: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  carrinho: '<path d="M3 4h2.2l2.2 11h10.4l2-8H6.3"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  casa: '<path d="M4 11.5L12 4l8 7.5M6 10v9.5h12V10M10 19.5v-5h4v5"/>',
  predio: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M11 21v-3h2v3"/>',
  terreno: '<path d="M3 19l6-10 4 6 2.5-3.5L21 19z"/><path d="M17 5.5h.01"/>',
  loja: '<path d="M3.5 9l1.5-5h14l1.5 5M3.5 9h17v2a2.8 2.8 0 01-5.7 0 2.8 2.8 0 01-5.6 0 2.8 2.8 0 01-5.7 0zM5 13v7.5h14V13M10 20.5v-4h4v4"/>',
  cruz: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  esteto: '<path d="M6 3.5v5a4 4 0 008 0v-5"/><path d="M10 12.5v2.5a4.5 4.5 0 009 0v-2"/><circle cx="19" cy="11" r="2"/>',
  mente: '<path d="M9 20v-3.2A6.5 6.5 0 1118.5 11l1.5 3h-2v3a2 2 0 01-2 2h-1.5v1"/><path d="M10.5 9.5c.4-1 1.3-1.5 2.3-1.3M12 12.5h2"/>',
  dente: '<path d="M7.5 4c-2 0-3.5 1.6-3.5 4 0 3 1.5 4.5 2 7 .4 2 .8 5 2 5s1.5-3 2-5c.3-1 .8-1.5 2-1.5s1.7.5 2 1.5c.5 2 .8 5 2 5s1.6-3 2-5c.5-2.5 2-4 2-7 0-2.4-1.5-4-3.5-4-1.8 0-2.6 1-4.5 1S9.3 4 7.5 4z"/>',
  corpo: '<circle cx="12" cy="4.8" r="1.8"/><path d="M6 9.5l6 1 6-1M12 10.5v4.5l-3 5M12 15l3 5"/>',
  maca: '<path d="M12 8c-2-2-7-1.5-7 4 0 4.5 3 8.5 5 8.5 1 0 1.3-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8.5 0-5.5-5-6-7-4z"/><path d="M12 8c0-2 1-4 3-4.5"/>',
  pneu: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v5.3M12 15.2v5.3M3.5 12h5.3M15.2 12h5.3"/>',
  guincho: '<path d="M3 16.5V11h7l2 3h4V8l4 5v3.5H3z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/><path d="M16 8L9 4M9 4v4"/>',
  volante: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.8 10.5l6.3 1M13.9 11.5l6.3-1M12 14v6.5"/>',
  talheres: '<path d="M7 11v9.5M4.5 3.5V8a2.5 2.5 0 005 0V3.5M7 3.5V11M17 14.5v6M17 14.5V3.5c-2.5 1-3.800 4.5-3.800 9.5v1.5z"/>',
  tijolos: '<rect x="3.5" y="5" width="17" height="14" rx="1"/><path d="M3.5 9.7h17M3.5 14.3h17M12 5v4.7M7.7 9.7v4.6M16.3 9.7v4.6M12 14.3V19"/>',
  fenda: '<path d="M13.5 10.5l6-6M4.5 19.5a2.3 2.3 0 010-3.2l5.3-5.3 3.2 3.2-5.3 5.3a2.3 2.3 0 01-3.2 0z"/><path d="M18 4.2l1.8 1.8"/>',
  torneira: '<path d="M3.5 9h9.5a5 5 0 015 5v1.5h-4.5V14a1 1 0 00-1-1h-9zM9 9V5.5M6 5.5h6"/><path d="M15.8 18.5v2"/>',
  rolo: '<rect x="4" y="4" width="13" height="5.5" rx="1.5"/><path d="M17 6.7h3v5.3h-8.5v3"/><rect x="10" y="15" width="3" height="5.5" rx="1"/>',
  maquina: '<rect x="4.5" y="3.5" width="15" height="17" rx="2"/><circle cx="12" cy="13.3" r="4"/><path d="M4.5 7.5h15M7.3 5.5h.01M9.8 5.5h.01M9.8 13.8c1.4-1 2.8.9 4.3-.1"/>',
  idiomas: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z"/>',
  carretel: '<path d="M6 4h10M6 20h10M7.5 4v3h7V4M7.5 20v-3h7v3M7.5 7v10M14.5 7v10M7.5 10.3l7-1.5M7.5 13l7-1.5M7.5 15.7l7-1.5"/><path d="M14.5 15c4 0 1.5-7 5.5-7"/>',
  caminhao: '<path d="M2.5 6h11.5v10.5H2.5zM14 9.5h4l3.5 3.7v3.3H14"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>',
  mamadeira: '<path d="M8 10h8v8.5a2 2 0 01-2 2h-4a2 2 0 01-2-2zM7.5 7.5h9V10h-9zM10 7.5c0-1.2.9-1.5.9-2.7a1.1 1.1 0 012.2 0c0 1.2.9 1.5.9 2.7M8 13.5h2.5M8 16.5h2.5"/>',
  idoso: '<circle cx="10" cy="5" r="2"/><path d="M8 20.5l1-6-1.5-2 1-4c.4-1.3 2.6-1.3 3.2 0l1.2 2.5 2.6 1M12 20.5l-1-4.5"/><path d="M15.5 20.5v-8a1.5 1.5 0 013 0"/>',
  megafone: '<path d="M4 10v4h3l8.5 4.5v-13L7 10zM7.5 14l1.3 5.5h2.4L10 15.2M18.5 9.5a3.5 3.5 0 010 5"/>',
  chef: '<path d="M7 14.5V20h10v-5.5M7 17.3h10"/><path d="M7 14.5a4 4 0 01.3-7.9 4.9 4.9 0 019.4 0 4 4 0 01.3 7.9"/>',
  sapato: '<path d="M3.5 8.5v8a1 1 0 001 1h15a1 1 0 001-1c0-2-1.2-2.9-3-3.3-2.5-.6-4.5-2-6-4.7-1.5 1.5-4.5 2-8 0zM3.5 14.5h17"/><path d="M12.3 10.5l-1.6 1.2M14.2 12.2l-1.4 1.3"/>',
  oculos: '<circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 13.5c.9-.8 2.1-.8 3 0M3.5 13.5L5.5 7M20.5 13.5L18.5 7"/>',
  batom: '<path d="M8 12h8v8.5H8zM9.5 12V7.5l5-3.5v8M8 15h8"/>',
  abajur: '<path d="M8 4h8l3 8.5H5zM12 12.5V19M8 20h8"/>',
  paleta: '<path d="M12 3.5a8.5 8.5 0 100 17c1.3 0 1.9-.9 1.7-1.9-.3-1.7.7-2.6 2.3-2.6h1.5a3 3 0 003-3c0-5.2-3.8-9.5-8.5-9.5z"/><path d="M7.5 12h.01M9.5 8h.01M14 7.5h.01M17 10.5h.01"/>',
  urso: '<circle cx="6.8" cy="6.8" r="2.3"/><circle cx="17.2" cy="6.8" r="2.3"/><circle cx="12" cy="12.5" r="7.3"/><path d="M9.3 11h.01M14.7 11h.01M10.3 15.3c1 1 2.4 1 3.4 0M12 13.5v.8"/>',
  bola: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8l3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 8V3.5M15.6 10.6l4.3-1.4M14.2 14.8l2.7 3.6M9.8 14.8l-2.7 3.6M8.4 10.6L4.1 9.2"/>',
  chaveiro: '<circle cx="8" cy="8.5" r="4.5"/><path d="M11.2 11.7l8.3 8.3M16 16.5l2-2M18.3 18.8l1.5-1.5M7.5 8h.01"/>',
  cama: '<path d="M3 19v-8.5M3 16h18M21 19v-4.5a3 3 0 00-3-3h-7V16"/><circle cx="7" cy="12.5" r="1.8"/>',
  enfermagem: '<path d="M4.5 9.5c4.5-3 10.5-3 15 0L18 15.5H6zM6 15.5v3.5h12v-3.5M12 9v4M10 11h4"/>',
  seringa: '<path d="M14.5 4.5l5 5M17 7l-2.3 2.3M8 11l5 5M12.8 6.7l4.5 4.5-7.6 7.6-4.5.1.1-4.6zM6 18l-2.5 2.5"/>',
  fala: '<path d="M12.5 20.5v-3h2a1.8 1.8 0 001.8-1.8V13l1.7-.5-1.7-3A6.3 6.3 0 004 10.8c0 2 .8 3.4 2 4.7v5"/><path d="M19.2 15.5c.9.8.9 2.2 0 3M20.8 13.8"/><path d="M8.5 10.5c.3-1.3 1.3-2 2.6-2"/>',
  mao: '<path d="M8 12V6.2a1.3 1.3 0 012.6 0V11V4.8a1.3 1.3 0 012.6 0V11V6a1.3 1.3 0 012.6 0v6V8.5a1.3 1.3 0 012.6 0v6c0 3.6-2.4 6-6 6-2.8 0-4.3-1.2-5.6-3.6l-2.3-4.1c-.8-1.5 1-2.5 2-1.3z"/>',
  capsula: '<rect x="2.8" y="8.3" width="18.4" height="7.4" rx="3.7" transform="rotate(-45 12 12)"/><path d="M9.4 9.4l5.2 5.2"/>',
  cuidar: '<path d="M12 11.5S7.5 9 7.5 6a2.4 2.4 0 014.5-1.2A2.4 2.4 0 0116.5 6c0 3-4.5 5.5-4.5 5.5z"/><path d="M3.5 14.5h3l3.5 1.3h3a1.3 1.3 0 010 2.7h-3M13.8 16.2l4.6-2.1a1.5 1.5 0 011.4 2.6l-6.8 3.8-6.5-1.8h-3"/>',
  parabrisa: '<path d="M5.5 6h13l3 11.5h-19z"/><path d="M12 17.5l4.5-7M6.5 17.5L10 12"/>',
  moto: '<circle cx="5.8" cy="16.5" r="3"/><circle cx="18.2" cy="16.5" r="3"/><path d="M8.8 16.5h5L16 11l-1.7-4H17M5.8 16.5L8.5 11H16l2.2 5.5M6 9.5h4"/>',
  etiqueta: '<path d="M3.5 4.5v7l9 9 7.5-7.5-9-9h-7z"/><path d="M7.5 8.3h.01M10.5 13l2.7-2.7"/>',
  spray: '<path d="M7 10h7v10.5H7zM8.5 10V7.5h4V10M9.5 7.5V5h2v2.5M7 14h7"/><path d="M15.5 5h.01M18 3.5h.01M18 6.5h.01M20.5 5h.01"/>',
  bateria: '<rect x="3.5" y="7.5" width="17" height="11.5" rx="1.5"/><path d="M6.5 7.5V5h3v2.5M14.5 7.5V5h3v2.5M7 13h3M14 13h3M15.5 11.5v3"/>',
  engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M10.3 3.5h3.4l.5 2.4 1.9 1.1 2.3-.8 1.7 3-1.8 1.6v2.4l1.8 1.6-1.7 3-2.3-.8-1.9 1.1-.5 2.4h-3.4l-.5-2.4L7.9 17l-2.3.8-1.7-3 1.8-1.6v-2.4L3.9 9.2l1.7-3 2.3.8 1.9-1.1z"/>',
  altofalante: '<rect x="5.5" y="3" width="13" height="18" rx="2"/><circle cx="12" cy="14.5" r="3.7"/><circle cx="12" cy="7" r="1.4"/><path d="M12 14.5h.01"/>',
  documento: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4M10 12h5M10 15.5h5"/>'
};
const ICONE = {
  servicos: { "": "maleta", limpeza: "limpeza", reformas: "tijolos", eletrica: "raio", hidraulica: "torneira", pintura: "rolo", montagem: "fenda", marido: "martelo", jardim: "folha", climatizacao: "neve", eletro: "maquina", beleza: "tesoura", saude: "coracao", fitness: "peso", aulas: "livro", idiomas: "idiomas", musica: "musica", fotografia: "camera", eventos: "festa", culinaria: "chef", costura: "carretel", transporte: "carro", mudancas: "caminhao", entregas: "caixa", pets: "pata", baba: "mamadeira", idosos: "idoso", tecnologia: "tela", digital: "megafone", consultoria: "grafico" },
  delivery: { "": "talheres", hamburguer: "hamburguer", pizza: "pizza", sushi: "sushi", doces: "doce", bebidas: "copo" },
  lojinha: { "": "sacola", roupas: "camisa", beleza: "batom", eletronicos: "celular", casa: "abajur", mercado: "carrinho", artesanato: "paleta", infantil: "urso", esportes: "bola", calcados: "sapato", acessorios: "oculos" },
  imoveis: { "": "chaveiro", apartamento: "predio", kitnet: "cama", terreno: "terreno", comercial: "loja", casa: "casa" },
  saude: { "": "cruz", medico: "esteto", psicologo: "mente", veterinario: "pata", dentista: "dente", fisioterapeuta: "corpo", terapeutaOcupacional: "mao", educadorFisico: "peso", nutricionista: "maca", enfermeiro: "enfermagem", tecEnfermagem: "seringa", fonoaudiologo: "fala", farmaceutico: "capsula", cuidador: "cuidar" },
  automotivo: { "": "carro", mecanica: "chave", eletrica: "bateria", funilaria: "spray", pneus: "pneu", lavagem: "gota", guincho: "guincho", pecas: "engrenagem", arcondicionado: "neve", som: "altofalante", autoescola: "volante", despachante: "documento", vidros: "parabrisa", motos: "moto", revenda: "etiqueta", aluguel: "chaveiro" }
};
// Categoria que manda na capa (a 1ª área dos Freelances, a profissão na Saúde).
export const categoriaDaCapa = (n) => ((!n?.tipo || n.tipo === "saude") && n?.saude?.profissao) || (Array.isArray(n?.categorias) && n.categorias[0]) || n?.categoria || "";

// O mesmo desenho em linha, pequeno, antes do nome da profissão (cartões e categorias; pedido do dono, 01/01/2027). Cada categoria tem o seu dentro da área.
export const desenhoDaCategoria = (tipo, categoria = "") => { const mapa = ICONE[tipo] || ICONE.servicos, k = String(categoria || ""); return Object.hasOwn(mapa, k) ? mapa[k] : mapa[""]; };
export function iconeCategoria(tipo, categoria = "", cls = "vi s") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("class", cls); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  s.innerHTML = D[desenhoDaCategoria(tipo, categoria)]; return s;
}

let css = false;
function estilo() {
  if (css || document.getElementById("hfCapaCss")) return; css = true;
  const s = document.createElement("style"); s.id = "hfCapaCss";
  s.textContent = ".hf-capa{position:absolute;inset:0;display:grid;place-items:center;border-radius:inherit;pointer-events:none}.hf-capa svg{width:34%;max-width:64px;min-width:18px;height:auto;aspect-ratio:1;fill:none;stroke:#fff;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;opacity:.92}";
  document.head.appendChild(s);
}
export function capaDaArea(tipo, categoria = "") {
  estilo();
  const t = CORES[tipo] ? tipo : "servicos", mapa = ICONE[t];
  const k = String(categoria || ""), nome = Object.hasOwn(mapa, k) ? mapa[k] : mapa[""];
  let soma = 0; for (const c of k) soma += c.charCodeAt(0);
  const [de, para] = CORES[t][soma % 3];
  const d = document.createElement("span"); d.className = "hf-capa"; d.dataset.capa = nome; d.setAttribute("aria-hidden", "true");
  d.style.background = `linear-gradient(145deg, ${de}, ${para})`;
  d.innerHTML = `<svg viewBox="0 0 24 24">${D[nome]}</svg>`; // desenho fixo deste arquivo, nada que a pessoa escreveu
  return d;
}
// Foto de verdade quando existe; sem foto, a capa da área. `caixa` já precisa ser posicionada (relative/absolute).
export function porCapa(caixa, foto, tipo, categoria) {
  if (foto) fundoSuave(caixa, foto); else caixa.prepend(capaDaArea(tipo, categoria));
}
