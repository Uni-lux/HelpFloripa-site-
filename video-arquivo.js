// =====================================================
// Vídeo escolhido no celular (Flash, Diário e Mensagens), 14/12/2026. Sem dependências.
// Três coisas que faziam o vídeo não sair no celular (no computador funcionava):
//  1) A permissão de ler o arquivo da galeria acaba depois de um tempo (Android): quando a pessoa tocava em
//     Compartilhar, o arquivo já não abria. → `naMemoria` copia o vídeo para a memória na hora em que é escolhido.
//  2) Alguns celulares entregam o arquivo SEM o tipo (type ""): o Storage recusava (só aceita "video/...").
//     → `tipoVideo` descobre pelo nome do arquivo (mp4, mov, 3gp, webm...).
//  3) Vídeo grande no 4G passava do tempo do envio simples. → `subirVideo` envia em partes (retomável), com andamento.
// =====================================================
const TIPOS = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", qt: "video/quicktime", "3gp": "video/3gpp",
  "3g2": "video/3gpp2", webm: "video/webm", mkv: "video/x-matroska", avi: "video/x-msvideo", mpeg: "video/mpeg", mpg: "video/mpeg",
  ogv: "video/ogg" };

export const extensaoDe = (arq) => (String(arq?.name || "").split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);

// É vídeo? (pelo tipo ou, sem tipo, pelo nome)
export const ehVideo = (arq) => String(arq?.type || "").startsWith("video/") || (!arq?.type && !!TIPOS[extensaoDe(arq)]);

export function tipoVideo(arq) {
  const t = String(arq?.type || "").toLowerCase();
  if (t.startsWith("video/")) return t;
  return TIPOS[extensaoDe(arq)] || "video/mp4";
}

// Cópia na memória (com o tipo certo). Falhou = lança erro com código (V1) para achar onde quebrou.
export async function naMemoria(arq) {
  try {
    const buf = await arq.arrayBuffer();
    return new File([buf], arq.name || "video." + (extensaoDe(arq) || "mp4"), { type: tipoVideo(arq), lastModified: arq.lastModified });
  } catch (e) {
    const err = new Error("Não deu para abrir este vídeo (V1). Se ele está na nuvem, baixe no celular e escolha de novo.");
    err.amigavel = true; err.causa = e; throw err;
  }
}

// Duração (s). Sem conseguir ler (codec que o navegador não abre) devolve 0 em até 6 s, sem travar.
export function duracaoVideo(arq) {
  return new Promise((ok) => {
    const v = document.createElement("video"); v.preload = "metadata"; v.muted = true;
    const url = URL.createObjectURL(arq);
    const fim = (d) => { clearTimeout(t); URL.revokeObjectURL(url); ok(Number.isFinite(d) ? d : 0); };
    const t = setTimeout(() => fim(0), 6000);
    v.onloadedmetadata = () => fim(v.duration); v.onerror = () => fim(0);
    v.src = url;
  });
}

// Envio em partes com andamento (0–1). Devolve o link (getDownloadURL).
export async function subirVideo(st, caminhoSemExt, arq, aoAndar) {
  const ext = extensaoDe(arq) || "mp4";
  const r = st.ref(window.firebaseStorage, `${caminhoSemExt}.${ext}`);
  const meta = { contentType: tipoVideo(arq), cacheControl: "public, max-age=31536000, immutable" };
  if (st.uploadBytesResumable) {
    await new Promise((ok, falha) => {
      const tarefa = st.uploadBytesResumable(r, arq, meta);
      tarefa.on("state_changed", (s) => { try { aoAndar?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0); } catch {} }, falha, ok);
    });
  } else await st.uploadBytes(r, arq, meta);
  return st.getDownloadURL(r);
}

// Mensagem do erro do envio (com código), para a pessoa saber o que fazer.
export function erroVideo(e) {
  if (e?.amigavel) return e.message;
  const c = String(e?.code || "");
  if (c.includes("unauthorized")) return "O envio do vídeo foi recusado (V2). Confirme o seu e-mail e confira se o vídeo tem até 50 MB.";
  if (c.includes("retry-limit") || c.includes("network") || c.includes("canceled")) return "A internet caiu durante o envio do vídeo (V3). Tente de novo com uma conexão melhor.";
  if (c.includes("quota")) return "O envio de vídeos está indisponível agora (V4). Tente mais tarde.";
  return "Não foi possível enviar o vídeo (V5" + (c ? ": " + c.replace("storage/", "") : "") + ").";
}
