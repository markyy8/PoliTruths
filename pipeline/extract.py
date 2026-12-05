"""Turn raw official statements into promise records.

Two kinds of promise are recognised:

* bill     - the Council of Ministers approves an "anteproyecto" or "proyecto
             de ley". The government is committing to pass that law. This is
             the most objective signal and is matched against laws later
             published in the BOE.
* pledge   - a press release whose headline (or a sentence in it) announces
             a future action: "aprobará", "se compromete a", "pondrá en marcha"...
"""
import re

from .classify import classify
from .config import GOVERNMENTS
from .util import fold, short_id, tokens

FUTURE_VERBS = (
    "aprobara aprobaran impulsara impulsaran creara crearan destinara destinaran presentara "
    "presentaran llevara llevaran ampliara ampliaran reducira reduciran subira subiran "
    "garantizara garantizaran construira construiran habilitara lanzara lanzaran incrementara "
    "elevara elevaran reforzara reforzaran extendera bajara regulara regularan movilizara "
    "invertira invertiran aumentara aumentaran desplegara tramitara eliminara blindara "
    "implantara duplicara triplicara convocara modificara modificaran rebajara financiara "
    "contratara contrataran licitara pondra pondran"
).split()
FIRST_PERSON = (
    "aprobaremos impulsaremos crearemos destinaremos presentaremos llevaremos ampliaremos "
    "reduciremos subiremos garantizaremos construiremos lanzaremos incrementaremos elevaremos "
    "reforzaremos bajaremos regularemos movilizaremos invertiremos aumentaremos desplegaremos "
    "eliminaremos blindaremos duplicaremos pondremos haremos lograremos rebajaremos"
).split()
TRIGGERS = re.compile(
    r"\b(" + "|".join(FUTURE_VERBS + FIRST_PERSON) + r"|se compromete|se comprometen|"
    r"nos comprometemos|me comprometo|anuncia que|anuncia un|anuncia una|"
    r"anuncia el|anuncia la|promete|(?:vamos a|(?:el gobierno|el ejecutivo) va a) (?:" + "|".join(
        "aprobar impulsar crear destinar presentar llevar ampliar reducir subir garantizar construir "
        "lanzar incrementar elevar reforzar bajar regular movilizar invertir aumentar desplegar "
        "eliminar blindar duplicar poner rebajar financiar legislar prohibir derogar".split()) + r"))\b"
)
MAX_PLEDGES_PER_ARTICLE = 4
# Headlines that report on others or on statistics, not government pledges.
NOISE = re.compile(r"\b(comision europea|segun el ine|tribunal|el deficit|los ingresos|"
                   r"la afiliacion|el paro registrado|el ipc)\b")

DEADLINE_PATTERNS = [
    (re.compile(r"\b(?:antes de(?: que acabe| finales de| fin de)?|a finales de|para|en|durante) (?:el ano )?(20\d\d)\b"), None),
    (re.compile(r"\beste ano\b"), 0),
    (re.compile(r"\bel proximo ano\b"), 1),
    (re.compile(r"\besta legislatura\b"), "term"),
]


def government_for(date):
    for g in GOVERNMENTS:
        if g.get("projected") or not g["start"]:
            continue
        if g["start"] <= date and (g["end"] is None or date < g["end"]):
            return g["id"]
    return None


def find_deadline(text, date):
    t = fold(text)
    for pat, offset in DEADLINE_PATTERNS:
        m = pat.search(t)
        if not m:
            continue
        if offset is None:
            year = int(m.group(1))
            if year >= int(date[:4]):
                return f"{year}-12-31"
        elif offset == "term":
            return "term"
        else:
            return f"{int(date[:4]) + offset}-12-31"
    return None


def _clean_place(place):
    # "La Moncloa, Madrid, martes 24 de noviembre de 2026" -> "La Moncloa, Madrid"
    parts = [p.strip() for p in place.split(",")]
    days = ("lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo")
    parts = [p for p in parts if not fold(p).startswith(days)]
    return ", ".join(parts)


def _sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n", text) if len(s.strip()) > 25]


def bill_subject(text):
    """'ANTEPROYECTO DE LEY de vivienda.' -> 'de vivienda'"""
    s = re.sub(r"^(ANTE)?PROYECTO DE LEY( ORGÁNICA)?\s*", "", text).rstrip(". ")
    return s


def bills_from_referencias(referencias):
    out = []
    for ref in referencias.values():
        for item in ref["items"]:
            if "PROYECTO DE LEY" not in item["kind"]:
                continue
            organic = "ORGÁNICA" in item["kind"]
            subject = bill_subject(item["text"])
            title = ("Ley Orgánica " if organic else "Ley ") + subject
            out.append({
                "kind": "bill",
                "stage": "anteproyecto" if item["kind"].startswith("ANTE") else "proyecto",
                "title": title,
                "subject": subject,
                "quote": item["text"],
                "date": ref["date"],
                "who": item["ministry"],
                "place": "Consejo de Ministros",
                "url": ref["url"],
                "source": "Referencia del Consejo de Ministros",
            })
    return out


def pledges_from_feeds(items):
    out = []
    for it in items.values():
        title_f = fold(it["title"])
        if NOISE.search(title_f):
            continue
        if TRIGGERS.search(title_f):
            found = [(it["title"], it["text"])]
        else:
            text = it["text"] + "\n" + it.get("body", "")
            found = []
            for s in _sentences(text):
                fs = fold(s)
                if TRIGGERS.search(fs) and not NOISE.search(fs) and len(s) < 400:
                    found.append((s, s))
                if len(found) >= MAX_PLEDGES_PER_ARTICLE:
                    break
        for sentence, quote in found:
            out.append(_pledge(it, sentence, quote))
    return out


def _pledge(it, sentence, quote):
    title = re.sub(r"\s+([,.;:!?])", r"\1", " ".join(sentence.split())).strip('"“”«»').rstrip(".")
    if len(title) > 240:
        title = title[:237].rsplit(" ", 1)[0] + "…"
    return {
        "kind": "pledge",
        "title": title,
        "quote": quote[:600],
        "date": it["date"],
        "who": ("Consejo de Ministros" if "Consejo de Ministros" in it["categories"] or "Consejo" in it["feed"]
                else "Presidente del Gobierno" if "Presidente" in it["feed"] else "Gobierno de España"),
        "place": _clean_place(it.get("place", "")) or it["feed"],
        "url": it["link"],
        "source": "La Moncloa · " + it["feed"],
    }


def build_promises(feed_items, referencias, curated):
    """Merge candidates into unique promises (oldest mention wins)."""
    candidates = bills_from_referencias(referencias) + pledges_from_feeds(feed_items)
    candidates.sort(key=lambda c: c["date"] or "")
    promises = []
    for c in candidates:
        gov = government_for(c["date"])
        toks = tokens(c.get("subject") or c["title"])
        dup = None
        for p in promises:
            if p["government"] == gov and p["type"] == c["kind"] and p["_tokens"]:
                inter = len(toks & p["_tokens"])
                if toks and inter / max(len(toks), len(p["_tokens"])) >= 0.8:
                    dup = p
                    break
        mention = {"date": c["date"], "url": c["url"], "source": c["source"],
                   "stage": c.get("stage")}
        if dup:
            dup["mentions"].append(mention)
            continue
        deadline = find_deadline(c["title"] + " " + c["quote"], c["date"])
        promises.append({
            "id": short_id(c["kind"], c["title"]),
            "type": c["kind"],
            "title": c["title"],
            "quote": c["quote"],
            "areas": classify(c["title"], c["quote"], c["who"], is_law=c["kind"] == "bill"),
            "made_on": c["date"],
            "made_at": c["place"],
            "who": c["who"],
            "source": {"name": c["source"], "url": c["url"]},
            "government": gov,
            "deadline": deadline,
            "mentions": [mention],
            "evidence": [],
            "origin": "auto",
            "_tokens": toks,
            "_subject": c.get("subject"),
        })

    for cp in curated:
        missing = [k for k in ("id", "title", "made_on", "source") if not cp.get(k)]
        if missing or not cp["source"].get("url"):
            print(f"  ! curated promise skipped (needs id, title, made_on, source.url): {cp.get('id')}")
            continue
        p = {
            "type": "curated", "quote": "", "made_at": "", "who": "", "deadline": None,
            "mentions": [], "evidence": [], **cp, "origin": "curated",
        }
        p.setdefault("government", government_for(p["made_on"]))
        p.setdefault("areas", classify(p["title"], p.get("quote", "")))
        p["_tokens"] = tokens(p["title"])
        p["_subject"] = None
        promises.append(p)
    return promises
