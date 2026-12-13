# Mostra como o Help Floripa está indo no Firebase, sem mexer em nada (só LÊ as métricas e os registros).
# Uso (Cloud Shell, pasta hf):  python3 _regras/medir-desempenho.py        (últimos 7 dias)
#                               python3 _regras/medir-desempenho.py 30     (últimos 30 dias)
#                               python3 _regras/medir-desempenho.py --demo (dados de mentira, para ver o formato)
# Mostra:
#   1. Firestore por dia: leituras, gravações e exclusões, e quanto da cota grátis diária foi usado.
#   2. Funções: quantas chamadas, quantas com erro e o tempo de resposta (metade responde em até X; 95% em até Y).
#   3. Storage: quanto foi baixado (fotos e vídeos).
#   4. App Check: quantas chamadas às funções vieram sem a prova do site (registro "app-check: chamada sem a prova").
#   5. Uma estimativa de custo. O valor de verdade fica no console: Faturamento → Relatórios.
import json, subprocess, sys, urllib.request, urllib.error, urllib.parse
from datetime import datetime, timedelta, timezone

PROJ = "helpfloripa-61e0d"
DEMO = "--demo" in sys.argv
DIAS = next((int(a) for a in sys.argv[1:] if a.isdigit()), 7)
DIAS = max(1, min(DIAS, 42))  # as métricas do Google ficam 6 semanas

# Cota grátis por dia do Firestore (banco "(default)") e preços aproximados em US$ (confira no Faturamento).
GRATIS = {"leituras": 50000, "gravacoes": 20000, "exclusoes": 20000}
PRECO_100MIL = {"leituras": 0.06, "gravacoes": 0.18, "exclusoes": 0.02}
PRECO_GB_STORAGE = 0.12      # download depois dos primeiros 100 GB do mês (aproximado)
PRECO_CPU_SEG = 0.000024     # funções: segundo de CPU (aproximado, sem a parte grátis)

TOKEN = "" if DEMO else subprocess.check_output(["gcloud", "auth", "print-access-token"], text=True).strip()
agora = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
inicio = agora - timedelta(days=DIAS)
iso = lambda d: d.strftime("%Y-%m-%dT%H:%M:%SZ")

def chamar(metodo, url, corpo=None):
    dados = json.dumps(corpo).encode() if corpo is not None else None
    req = urllib.request.Request(url, data=dados, method=metodo, headers={
        "Authorization": "Bearer " + TOKEN, "x-goog-user-project": PROJ, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace")
    except Exception as e:  # sem internet, tempo esgotado...
        return 0, str(e)

def series(metrica, alinhar="ALIGN_SUM", periodo=86400, reduzir="REDUCE_SUM", agrupar=(), filtro_extra=""):
    """Lê uma métrica do Cloud Monitoring. Devolve a lista de séries (ou None se não deu)."""
    if DEMO: return demo(metrica, agrupar)
    q = {
        "filter": f'metric.type = "{metrica}"' + filtro_extra,
        "interval.startTime": iso(inicio), "interval.endTime": iso(agora),
        "aggregation.alignmentPeriod": f"{periodo}s", "aggregation.perSeriesAligner": alinhar,
        "aggregation.crossSeriesReducer": reduzir,
    }
    url = f"https://monitoring.googleapis.com/v3/projects/{PROJ}/timeSeries?" + urllib.parse.urlencode(q)
    for g in agrupar: url += "&aggregation.groupByFields=" + urllib.parse.quote(g)
    saida, token = [], ""
    while True:
        st, r = chamar("GET", url + (f"&pageToken={token}" if token else ""))
        if st != 200: return None
        saida += r.get("timeSeries", [])
        token = r.get("nextPageToken", "")
        if not token: return saida

def demo(metrica, agrupar):
    """Séries de mentira, só para ver o formato (--demo)."""
    import random
    random.seed(metrica)
    ponto = lambda fim, v: {"interval": {"endTime": iso(fim)}, "value": {"int64Value": str(int(v))} if isinstance(v, int) else {"doubleValue": v}}
    if metrica.startswith("firestore"):
        base = {"read": 38000, "write": 6000, "delete": 900}[next(k for k in ("read", "write", "delete") if k in metrica)]
        return [{"points": [ponto(agora - timedelta(days=i), int(base * random.uniform(0.6, 1.6))) for i in range(DIAS)]}]
    if metrica.endswith("request_count"):
        out = []
        for f, t in (("help", 140), ("pedidos", 320), ("perfil", 900), ("horacerta", 2016), ("avaliacoes", 60)):
            out.append({"resource": {"labels": {"service_name": f}}, "metric": {"labels": {"response_code_class": "2xx"}}, "points": [ponto(agora, t)]})
            out.append({"resource": {"labels": {"service_name": f}}, "metric": {"labels": {"response_code_class": "4xx"}}, "points": [ponto(agora, t // 30)]})
        return out
    if metrica.endswith("request_latencies"):
        return [{"resource": {"labels": {"service_name": f}}, "points": [ponto(agora, random.uniform(80, 1500) * (4 if f == "horacerta" else 1))]} for f in ("help", "pedidos", "perfil", "horacerta", "avaliacoes")]
    if metrica.endswith("billable_instance_time"):
        return [{"resource": {"labels": {"service_name": "perfil"}}, "points": [ponto(agora, 5200.0)]}]
    if metrica.startswith("storage"):
        return [{"points": [ponto(agora, 3_400_000_000)]}]
    return []

def valor(p):
    v = p.get("value", {})
    if "int64Value" in v: return int(v["int64Value"])
    if "doubleValue" in v: return float(v["doubleValue"])
    return 0

def por_dia(ss):
    """{ 'AAAA-MM-DD': total } somando as séries (o dia é o de Brasília)."""
    out = {}
    for s in ss or []:
        for p in s.get("points", []):
            fim = datetime.fromisoformat(p["interval"]["endTime"].replace("Z", "+00:00")) - timedelta(hours=3, seconds=1)
            k = fim.strftime("%d/%m")
            out[k] = out.get(k, 0) + valor(p)
    return out

def rotulo(s, chave):
    return s.get("resource", {}).get("labels", {}).get(chave) or s.get("metric", {}).get("labels", {}).get(chave) or "?"

n = lambda x: f"{int(round(x)):,}".replace(",", ".")
br = lambda x, c: f"{x:.{c}f}".replace(".", ",")
usd = lambda x: f"US$ {x:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")

print(f"\nHelp Floripa · últimos {DIAS} dias (até {(agora - timedelta(hours=3)).strftime('%d/%m %H:%M')} de Brasília)"
      + ("  [DEMONSTRAÇÃO]" if DEMO else ""))

# ---------------------------------------------------------------- 1. Firestore
print("\n1) FIRESTORE por dia (cota grátis: 50 mil leituras, 20 mil gravações e 20 mil exclusões por dia)")
custo = 0.0
dados = {}
for nome, metricas in (("leituras", ["document/read_ops_count", "document/read_count"]),
                       ("gravacoes", ["document/write_ops_count", "document/write_count"]),
                       ("exclusoes", ["document/delete_ops_count", "document/delete_count"])):
    for m in metricas:
        ss = series("firestore.googleapis.com/" + m)
        if ss: dados[nome] = por_dia(ss); break
    else:
        dados[nome] = None
if not any(dados.values()):
    print("   Não deu para ler (sem permissão ou sem dados ainda). Confira em Console → Firestore → Uso.")
else:
    dias = sorted({d for v in dados.values() if v for d in v}, key=lambda d: (d[3:], d[:2]))
    print(f"   {'dia':6} {'leituras':>11} {'gravações':>11} {'exclusões':>11}   cota grátis usada")
    tot = {k: 0 for k in GRATIS}
    for d in dias:
        linha, maior = [], 0
        for k in GRATIS:
            v = (dados[k] or {}).get(d, 0)
            tot[k] += v
            maior = max(maior, v / GRATIS[k])
            custo += max(0, v - GRATIS[k]) / 100000 * PRECO_100MIL[k]
            linha.append(f"{n(v):>11}")
        aviso = "  ← passou da cota" if maior > 1 else ""
        print(f"   {d:6} {' '.join(linha)}   {maior * 100:5.0f}%{aviso}")
    md = {k: tot[k] / max(1, len(dias)) for k in tot}
    print(f"   média/dia {n(md['leituras']):>8} {n(md['gravacoes']):>11} {n(md['exclusoes']):>11}")

# ---------------------------------------------------------------- 2. Funções (Cloud Functions v2 = Cloud Run)
print("\n2) FUNÇÕES (chamadas, erros e tempo de resposta no período)")
cham = series("run.googleapis.com/request_count", periodo=DIAS * 86400, agrupar=("resource.label.service_name", "metric.label.response_code_class"))
if cham is None:
    print("   Não deu para ler. Confira em Console → Functions (aba Métricas de cada função).")
else:
    porf = {}
    for s in cham:
        f, cls = rotulo(s, "service_name"), rotulo(s, "response_code_class")
        t = sum(valor(p) for p in s.get("points", []))
        a = porf.setdefault(f, [0, 0])
        a[0] += t
        if cls in ("4xx", "5xx"): a[1] += t
    lat = {}
    for perc, al in (("p50", "ALIGN_PERCENTILE_50"), ("p95", "ALIGN_PERCENTILE_95")):
        for s in series("run.googleapis.com/request_latencies", alinhar=al, periodo=DIAS * 86400, reduzir="REDUCE_MAX", agrupar=("resource.label.service_name",)) or []:
            v = max((valor(p) for p in s.get("points", [])), default=0)
            lat.setdefault(rotulo(s, "service_name"), {})[perc] = v
    cpu = {}
    for s in series("run.googleapis.com/container/billable_instance_time", periodo=DIAS * 86400, agrupar=("resource.label.service_name",)) or []:
        cpu[rotulo(s, "service_name")] = sum(valor(p) for p in s.get("points", []))
    if not porf:
        print("   Nenhuma chamada no período.")
    else:
        print(f"   {'função':22} {'chamadas':>9} {'erros':>7}  {'metade em':>10}  {'95% em':>8}")
        for f, (t, e) in sorted(porf.items(), key=lambda x: -x[1][0]):
            l = lat.get(f, {})
            ms = lambda x: "—" if x is None else (f"{br(x / 1000, 1)} s" if x >= 1000 else f"{x:.0f} ms")
            alerta = "  ← muitos erros" if t and e / t > 0.05 else ("  ← lenta" if (l.get("p95") or 0) > 5000 else "")
            print(f"   {f:22} {n(t):>9} {n(e):>7}  {ms(l.get('p50')):>10}  {ms(l.get('p95')):>8}{alerta}")
        print("   Erros incluem recusas normais (ex.: \"Você não pode...\"); \"lenta\" = 95% passam de 5 s (1ª chamada depois de parada demora mais).")
    custo += sum(cpu.values()) * PRECO_CPU_SEG

# ---------------------------------------------------------------- 3. Storage
print("\n3) STORAGE (fotos e vídeos baixados)")
st = series("storage.googleapis.com/network/sent_bytes_count", periodo=DIAS * 86400)
if st is None:
    print("   Não deu para ler. Confira em Console → Storage → Uso.")
else:
    gb = sum(valor(p) for s in st for p in s.get("points", [])) / 1e9
    mes = gb / DIAS * 30
    print(f"   {br(gb, 2)} GB no período · no ritmo de {br(mes, 1)} GB por mês (os primeiros 100 GB do mês são grátis)")
    custo += max(0, gb - 100 * DIAS / 30) * PRECO_GB_STORAGE

# ---------------------------------------------------------------- 4. App Check (registros das funções)
print("\n4) APP CHECK (chamadas às funções sem a prova do site)")
if DEMO:
    sem, total = 12, 4210
else:
    filtro = f'timestamp >= "{iso(inicio)}" AND "app-check: chamada sem a prova"'
    sem, token = 0, ""
    for _ in range(10):  # até 10 mil registros
        corpo = {"resourceNames": [f"projects/{PROJ}"], "filter": filtro, "pageSize": 1000}
        if token: corpo["pageToken"] = token
        code, r = chamar("POST", "https://logging.googleapis.com/v2/entries:list", corpo)
        if code != 200: sem = None; break
        sem += len(r.get("entries", []))
        token = r.get("nextPageToken", "")
        if not token: break
    total = sum(v[0] for v in porf.values()) if cham else 0
if sem is None:
    print("   Não deu para ler os registros. Confira em Console → App Check → APIs.")
else:
    pct = f" ({br(sem / total * 100, 1)}% das chamadas)" if total else ""
    print(f"   {n(sem)} chamadas sem a prova{pct}.")
    print("   Perto de 0% por uma semana inteira = pode ligar o \"Exigir\" (passo a passo em _regras/APPCHECK-LEIA-ME.md).")

# ---------------------------------------------------------------- 5. Custo
print("\n5) ESTIMATIVA DE CUSTO no período (aproximada; o valor de verdade: Console → Faturamento → Relatórios)")
print(f"   {usd(custo)} · no ritmo de {usd(custo / DIAS * 30)} por mês")
print()
