"""BOE (Boletín Oficial del Estado) open-data API: daily summaries."""
import json
import re

from ..config import BOE_SUMARIO
from ..util import fetch

# Only these kinds of provision count as evidence that something was delivered.
KINDS = [
    ("Ley Orgánica", r"^Ley Orgánica \d+/\d{4}"),
    ("Ley", r"^Ley \d+/\d{4}"),
    ("Real Decreto-ley", r"^Real Decreto-ley \d+/\d{4}"),
    ("Real Decreto Legislativo", r"^Real Decreto Legislativo \d+/\d{4}"),
    ("Real Decreto", r"^Real Decreto \d+/\d{4}"),
]


def _as_list(x):
    if x is None:
        return []
    return x if isinstance(x, list) else [x]


REGIONAL = re.compile(r"^(COMUNIDAD|COMUNITAT|CIUDAD AUTÓNOMA|CIUTAT)")


def is_national(item):
    """Regional parliaments' laws are also printed in the BOE; they are not
    the national Government's doing, so they never count as evidence."""
    return not REGIONAL.match(item.get("department", "").upper())


def kind_of(title):
    for kind, pattern in KINDS:
        if re.match(pattern, title):
            return kind
    return None


def subject_of(title):
    """'Ley 3/2026, de 2 de marzo, de vivienda.' -> 'de vivienda'."""
    m = re.match(r"^[^,]+, de \d{1,2} de \w+,\s*(.*?)\.?$", title)
    return m.group(1) if m else title


def fetch_day(day):
    """Section I provisions (laws and decrees) published on `day` (YYYYMMDD)."""
    body = fetch(BOE_SUMARIO.format(date=day), accept="application/json")
    if not body:
        return []  # no BOE that day (Sundays, holidays)
    data = json.loads(body).get("data", {}).get("sumario", {})
    iso = f"{day[:4]}-{day[4:6]}-{day[6:]}"
    out = []
    for diario in _as_list(data.get("diario")):
        for sec in _as_list(diario.get("seccion")):
            if sec.get("codigo") != "1":
                continue
            for dep in _as_list(sec.get("departamento")):
                groups = _as_list(dep.get("epigrafe")) or [dep]
                for g in groups:
                    for item in _as_list(g.get("item")):
                        title = item.get("titulo", "").strip()
                        kind = kind_of(title)
                        if not kind or not is_national({"department": dep.get("nombre", "")}):
                            continue
                        out.append({
                            "id": item.get("identificador"),
                            "date": iso,
                            "kind": kind,
                            "title": title,
                            "department": dep.get("nombre", ""),
                            "url": item.get("url_html") or f"https://www.boe.es/buscar/doc.php?id={item.get('identificador')}",
                        })
    return out
