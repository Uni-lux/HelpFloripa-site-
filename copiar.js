// Copiar um texto (22/12/2026): área de transferência do navegador e, se ela não existir ou recusar (app antigo, página
// dentro de outra, sem permissão), o jeito antigo com um campo escondido. Devolve true se copiou.
export async function copiarTexto(texto) {
  const t = String(texto ?? "");
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(t); return true; } } catch {}
  const antes = document.activeElement;
  const c = document.createElement("textarea");
  c.value = t; c.readOnly = true; c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;user-select:text;-webkit-user-select:text";
  document.body.appendChild(c);
  let ok = false;
  try { c.focus({ preventScroll: true }); c.select(); c.setSelectionRange(0, t.length); ok = document.execCommand("copy"); } catch {}
  c.remove();
  try { antes?.focus?.({ preventScroll: true }); } catch {}
  return ok;
}
