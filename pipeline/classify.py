"""Tag a promise with policy areas using keyword counts."""
import re

from .config import AREAS
from .util import fold

_PATTERNS = {
    area: [re.compile(r"\b" + re.escape(fold(k))) for k in spec["keywords"]]
    for area, spec in AREAS.items()
}

# Fallback by ministry name when no keyword matches.
_MINISTRY = [
    ("hacienda", "economia"), ("economia", "economia"), ("trabajo", "economia"),
    ("industria", "economia"), ("agricultura", "economia"), ("seguridad social", "social"),
    ("sanidad", "sanidad"), ("educacion", "educacion"), ("universidades", "educacion"),
    ("ciencia", "educacion"), ("igualdad", "social"),
    ("vivienda", "social"), ("derechos sociales", "social"), ("juventud", "social"),
    ("cultura", "social"), ("inclusion", "social"),
    ("transicion ecologica", "medioambiente"), ("transporte", "infraestructuras"),
    ("transformacion digital", "infraestructuras"), ("justicia", "instituciones"),
    ("interior", "seguridad"), ("defensa", "seguridad"), ("presidencia", "instituciones"),
    ("politica territorial", "instituciones"), ("exteriores", "exterior"),
]


def classify(title, text="", ministry="", is_law=False):
    t_title, t_body = fold(title), fold(text)
    scores = {}
    for area, pats in _PATTERNS.items():
        s = sum(2 * len(p.findall(t_title)) + len(p.findall(t_body)) for p in pats)
        if s:
            scores[area] = s
    areas = sorted(scores, key=lambda a: -scores[a])[:2]
    if not areas:
        m = fold(ministry)
        areas = [next((a for key, a in _MINISTRY if key in m), "otros")]
    if is_law or re.search(r"\b(ley|leyes)\b", t_title):
        areas.append("legislativo")
    return areas
