"""Link promises to evidence and decide their status.

Rules, applied in order (a curated override always wins):

1. Bill promise + a later Ley / Ley Orgánica in the BOE whose subject matches
   -> achieved.
2. Pledge + a later law or decree in the BOE that matches strongly
   -> achieved. Weaker matches are listed as "possible evidence" only.
3. A bill approved as "proyecto de ley" (sent to Parliament) -> in progress.
4. The government that made it left office without delivering
   -> not achieved. Same if an explicit deadline passed (90 days grace).
5. Otherwise -> in progress.

Every status set here is flagged `auto: true` so the site can say it has
not been checked by a person yet.
"""
from collections import defaultdict
from datetime import date, timedelta

from .config import GOVERNMENTS, MATCH_ACHIEVED, MATCH_EVIDENCE
from .sources.boe import subject_of
from .util import similarity, tokens

GOV_END = {g["id"]: g["end"] for g in GOVERNMENTS}
PROJECTED = {g["id"] for g in GOVERNMENTS if g.get("projected")}
STRONG_PLEDGE = 0.7


class BoeIndex:
    def __init__(self, items):
        self.items = items
        self.toks = [tokens(subject_of(i["title"])) for i in items]
        self.inv = defaultdict(set)
        for n, ts in enumerate(self.toks):
            for t in ts:
                self.inv[t].add(n)

    def candidates(self, toks, after, kinds=None):
        hits = defaultdict(int)
        for t in toks:
            for n in self.inv.get(t, ()):
                hits[n] += 1
        for n, c in hits.items():
            item = self.items[n]
            if c < 2 or item["date"] < after:
                continue
            if kinds and item["kind"] not in kinds:
                continue
            yield item, similarity(toks, self.toks[n])


def _evidence(item, score, strong):
    return {
        "date": item["date"], "title": item["title"], "url": item["url"],
        "source": "BOE", "kind": item["kind"], "score": round(score, 2), "strong": strong,
    }


def evaluate(promises, boe_items, overrides, today=None):
    today = today or date.today().isoformat()
    index = BoeIndex(boe_items)
    for p in promises:
        # Curated evidence comes back through the override below; auto evidence is recomputed.
        p["evidence"] = [] if p["origin"] == "curated" else [
            e for e in p.get("evidence", []) if e.get("source") != "BOE"]
        status, reason, achieved_on = "in_progress", "Pendiente: aún no hay pruebas de que se haya cumplido.", None

        if p["government"] in PROJECTED:
            p["status"], p["achieved_on"], p["auto"] = "pending", None, True
            p["status_reason"] = "Promesa electoral: se empezará a evaluar cuando este Gobierno tome posesión."
            _apply_override(p, overrides.get(p["id"]), keep_status=True)
            continue

        if p["type"] == "bill":
            toks = tokens(p.get("_subject") or p["title"])
            matches = sorted(index.candidates(toks, p["made_on"], {"Ley", "Ley Orgánica"}),
                             key=lambda m: -m[1])
            if matches and matches[0][1] >= MATCH_ACHIEVED:
                item, score = matches[0]
                p["evidence"].append(_evidence(item, score, True))
                status, achieved_on = "achieved", item["date"]
                reason = f"Publicada en el BOE como {item['title'].split(',')[0]}."
            elif any(m.get("stage") == "proyecto" for m in p["mentions"]):
                reason = "Enviada a las Cortes como proyecto de ley; aún no aprobada."
            else:
                reason = "Aprobada como anteproyecto; aún no ha llegado al BOE."
        elif p["_tokens"] and not (p["origin"] == "curated" and p.get("status")):
            matches = sorted(index.candidates(p["_tokens"], p["made_on"]), key=lambda m: -m[1])
            for item, score in matches[:3]:
                if score < MATCH_EVIDENCE:
                    break
                strong = score >= STRONG_PLEDGE and status != "achieved"
                p["evidence"].append(_evidence(item, score, strong))
                if strong:
                    status, achieved_on = "achieved", item["date"]
                    reason = f"Una norma publicada en el BOE coincide con lo prometido ({item['title'].split(',')[0]})."

        if status != "achieved":
            end = GOV_END.get(p["government"])
            deadline = p.get("deadline")
            if end and end <= today:
                status, reason = "not_achieved", "El Gobierno que lo prometió terminó su mandato sin cumplirlo."
            elif deadline and deadline != "term":
                grace = (date.fromisoformat(deadline) + timedelta(days=90)).isoformat()
                if grace < today:
                    status, reason = "not_achieved", f"El plazo anunciado ({deadline[:4]}) ha vencido sin pruebas de cumplimiento."

        p["status"], p["status_reason"], p["achieved_on"], p["auto"] = status, reason, achieved_on, True

        _apply_override(p, overrides.get(p["id"]))
    return promises


def _apply_override(p, ov, keep_status=False):
    if not ov:
        return
    keys = ("areas", "title", "deadline") if keep_status else (
        "status", "status_reason", "achieved_on", "areas", "title", "deadline")
    for k in keys:
        if k in ov:
            p[k] = ov[k]
    p["evidence"] = ov.get("evidence", []) + p["evidence"]
    if ov.get("needs_review"):
        # Based on cited sources, but no editor has signed it off yet.
        p["auto"], p["researched"] = True, True
    elif not keep_status:
        p["auto"] = False
        p["reviewed"] = {"by": ov.get("reviewed_by", ""), "on": ov.get("reviewed_on", "")}
