// Leitura que não fica presa (27/12/2026, vídeo do dono: tocar em "Mensagem" não fazia nada).
// Na rede social as abas são quadros que dividem a mesma cópia do Firebase no aparelho, e uma só fala com o servidor. Quando dois quadros pedem o MESMO
// documento quase juntos (o Perfil e o Mensagens), às vezes a principal nunca avisa a outra que ele chegou: o getDoc espera para sempre, sem erro.
// Aqui, passou de 1 s, o documento também é pedido direto ao servidor (leitura de transação, que não passa pela aba principal) e vale o que chegar primeiro.
const PRAZO = 1000;
const FIM = new Error("só leitura");
export function comReserva(firestore) {
  let naRede = false; try { naRede = window.parent !== window && window.parent === window.top && !!window.top.__hfShell; } catch {}
  if (!naRede) return firestore;
  const direto = async (ref) => {
    let s = null;
    // O erro de propósito encerra a transação antes de gravar: só a leitura acontece.
    try { await firestore.runTransaction(ref.firestore, async (t) => { s = await t.get(ref); throw FIM; }, { maxAttempts: 1 }); } catch (e) { if (e !== FIM) throw e; }
    return s;
  };
  const getDoc = (ref) => new Promise((ok, nao) => {
    let feito = false; const fim = (f) => (x) => { if (feito) return; feito = true; clearTimeout(t); f(x); };
    const t = setTimeout(() => { if (!feito && navigator.onLine !== false) direto(ref).then(fim(ok), (e) => { if (e?.code === "permission-denied") fim(nao)(e); }); }, PRAZO);
    firestore.getDoc(ref).then(fim(ok), fim(nao));
  });
  return { ...firestore, getDoc };
}
