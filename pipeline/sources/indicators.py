"""Economic indicators from official sources (INE, Eurostat, BOE).

Each indicator is stored as a list of [period, value] pairs, where period is
"YYYY", "YYYY-Qn" or "YYYY-MM". The site picks, for each government, the last
period that had finished on the day it took office and the latest one available.
"""
import json
import re

from ..util import fetch, strip_html

INE = "https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/{code}?nult={n}"
EUROSTAT = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{q}&lang=EN"
SINCE = "2000"

# Official BOE minimum wage (14 pagas, €/mes) for 2000–2018 before the 2019+ BOE XML backfill.
HISTORICAL_SMI = {
    "2000": 424.8, "2001": 433.45, "2002": 442.2, "2003": 451.2, "2004": 490.8,
    "2005": 513.0, "2006": 540.9, "2007": 570.6, "2008": 600.0, "2009": 624.0,
    "2010": 633.3, "2011": 641.4, "2012": 641.4, "2013": 645.3, "2014": 645.3,
    "2015": 648.6, "2016": 655.2, "2017": 707.7, "2018": 735.9,
}

INDICATORS = {
    "pib": {
        "label": "Crecimiento del PIB", "unit": "%", "decimals": 1, "note": "variación interanual, trimestral",
        "source": "Eurostat (namq_10_gdp)", "url": "https://ec.europa.eu/eurostat/databrowser/view/namq_10_gdp/default/table?lang=es",
    },
    "paro": {
        "label": "Tasa de paro", "unit": "%", "decimals": 2, "note": "EPA, trimestral",
        "source": "INE · Encuesta de Población Activa", "url": "https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176918",
    },
    "ocupados": {
        "label": "Personas ocupadas", "unit": "M", "decimals": 2, "note": "EPA, millones, trimestral",
        "source": "INE · Encuesta de Población Activa", "url": "https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176918",
    },
    "ipc": {
        "label": "Inflación (IPC)", "unit": "%", "decimals": 1, "note": "variación anual, mensual",
        "source": "INE · Índice de Precios de Consumo", "url": "https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176802",
    },
    "smi": {
        "label": "Salario mínimo", "unit": "€/mes", "decimals": 0, "in_force": True, "note": "en 14 pagas, año en vigor",
        "source": "BOE · real decreto anual del SMI", "url": "https://www.boe.es/buscar/boe.php",
    },
    "vivienda": {
        "label": "Precio de la vivienda", "unit": "%", "decimals": 1, "note": "variación anual, trimestral",
        "source": "Eurostat (prc_hpi_q), a partir del INE", "url": "https://ec.europa.eu/eurostat/databrowser/view/prc_hpi_q/default/table?lang=es",
    },
    "deuda": {
        "label": "Deuda pública", "unit": "% PIB", "decimals": 1, "note": "trimestral",
        "source": "Eurostat (gov_10q_ggdebt)", "url": "https://ec.europa.eu/eurostat/databrowser/view/gov_10q_ggdebt/default/table?lang=es",
    },
    "deficit": {
        "label": "Saldo público", "unit": "% PIB", "decimals": 1, "note": "déficit (−) o superávit (+), anual",
        "source": "Eurostat (gov_10dd_edpt1)", "url": "https://ec.europa.eu/eurostat/databrowser/view/gov_10dd_edpt1/default/table?lang=es",
    },
    "prima": {
        "label": "Prima de riesgo", "unit": "pb", "decimals": 0, "note": "bono a 10 años frente a Alemania, media mensual",
        "source": "Eurostat (irt_lt_mcby_m)", "url": "https://ec.europa.eu/eurostat/databrowser/view/irt_lt_mcby_m/default/table?lang=es",
    },
}


# --- INE ----------------------------------------------------------------------

def _ine(code, n=400):
    data = json.loads(fetch(INE.format(code=code, n=n)))["Data"]
    out = {}
    for d in data:
        y, p, v = d["Anyo"], d["FK_Periodo"], d["Valor"]
        if v is None:
            continue
        if 19 <= p <= 22:            # quarters
            key = f"{y}-Q{p - 18}"
        elif 1 <= p <= 12:           # months
            key = f"{y}-{p:02d}"
        else:
            key = str(y)
        out[key] = v
    return out


# --- Eurostat (JSON-stat 2.0) ------------------------------------------------------

def _eurostat(query, geo="ES"):
    d = json.loads(fetch(EUROSTAT.format(q=query)))
    dims, size = d["id"], d["size"]
    times = d["dimension"]["time"]["category"]["index"]
    geos = d["dimension"]["geo"]["category"]["index"]
    strides, s = {}, 1
    for dim, n in zip(reversed(dims), reversed(size)):
        strides[dim] = s
        s *= n
    out = {}
    for t, ti in times.items():
        idx = ti * strides["time"] + geos[geo] * strides["geo"]
        v = d["value"].get(str(idx))
        if v is not None:
            out[t] = v
    return out


# --- BOE: minimum wage -------------------------------------------------------------

def smi_from_boe(boe_items):
    out = {}
    for i in boe_items:
        m = re.search(r"salario mínimo interprofesional para (\d{4})\.?$", i["title"])
        if not m or not i["kind"].startswith("Real Decreto"):
            continue
        text = strip_html(fetch(i["url"]) or "")
        v = re.search(r"([\d.\s]+)\s*euros/mes", " ".join(text.split()))
        if v:
            out[m.group(1)] = float(re.sub(r"[.\s]", "", v.group(1)))
    return out


def collect(boe_items, previous):
    """Fetch every indicator; keep the previous series when a source fails."""
    series = {}

    def run(key, fn):
        try:
            values = fn()
            series[key] = sorted([k, round(v, 4)] for k, v in values.items() if k >= SINCE)
        except Exception as e:  # keep what we had
            print(f"  ! indicator {key}: {e}")
            series[key] = previous.get(key, [])

    run("pib", lambda: _eurostat("namq_10_gdp?geo=ES&na_item=B1GQ&unit=CLV_PCH_SM&s_adj=SCA"))

    def paro():
        act, par = _ine("EPA387794"), _ine("EPA387800")
        return {k: par[k] / act[k] * 100 for k in par if act.get(k)}
    run("paro", paro)
    run("ocupados", lambda: {k: v / 1000 for k, v in _ine("EPA387796").items()})

    def ipc():
        old = _ine("IPC251856")   # base 2021 series
        new = _ine("IPC290750")   # current base
        return {**old, **new}
    run("ipc", ipc)

    def smi():
        known = {**HISTORICAL_SMI}
        known.update({k: v for k, v in previous.get("smi", [])})
        known.update(smi_from_boe(boe_items))
        return known
    run("smi", smi)
    run("vivienda", lambda: _eurostat("prc_hpi_q?geo=ES&purchase=TOTAL&unit=RCH_A"))
    run("deuda", lambda: _eurostat("gov_10q_ggdebt?geo=ES&unit=PC_GDP&sector=S13&na_item=GD"))
    run("deficit", lambda: _eurostat("gov_10dd_edpt1?geo=ES&unit=PC_GDP&sector=S13&na_item=B9"))

    def prima():
        q = "irt_lt_mcby_m?geo=ES&geo=DE"
        es, de = _eurostat(q, "ES"), _eurostat(q, "DE")
        return {k: (es[k] - de[k]) * 100 for k in es if k in de}
    run("prima", prima)
    return series
