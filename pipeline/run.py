"""Command-line entry point.

    python -m pipeline.run update                 # fetch new data + rebuild (what the cron runs)
    python -m pipeline.run backfill-boe 2023-11-21 # fetch BOE history since a date
    python -m pipeline.run build                  # rebuild site data from what is stored
"""
import argparse
import sys
import time
from datetime import date, datetime, timedelta, timezone

from . import config as C
from .extract import build_promises
from .match import evaluate
from .sources import boe, indicators, moncloa
from .util import fetch, load_json, save_json

MONCLOA_ITEMS = C.RAW / "moncloa_items.json"
REFERENCIAS = C.RAW / "referencias.json"
INDICATORS = C.RAW / "indicators.json"


def update_indicators():
    previous = load_json(INDICATORS, {})
    series = indicators.collect(load_boe(), previous)
    save_json(INDICATORS, series, compact=True)
    print("Indicators: " + ", ".join(f"{k} {v[-1][0]}" for k, v in series.items() if v))


def boe_path(year):
    return C.RAW / "boe" / f"{year}.json"


# --- collection -----------------------------------------------------------

def update_moncloa():
    items = load_json(MONCLOA_ITEMS, {})
    new = 0
    for it in moncloa.fetch_all_feeds() + moncloa.fetch_listings():
        if it["guid"] not in items:
            items[it["guid"]] = it
            new += 1
    for it in items.values():  # read the full text of news pages once
        if "body" in it or "/referencias/" in it["link"]:
            continue
        try:
            place, it["body"] = moncloa.fetch_article(it["link"])
            if place:
                it["place"] = place
        except Exception as e:
            print(f"  ! article {it['link']}: {e}")
    save_json(MONCLOA_ITEMS, items)
    print(f"La Moncloa: {new} new statements ({len(items)} stored)")

    refs = load_json(REFERENCIAS, {})
    new = 0
    for url in moncloa.referencia_urls():
        if url in refs:
            continue
        body = fetch(url)
        if body:
            refs[url] = moncloa.parse_referencia(url, body)
            new += 1
    save_json(REFERENCIAS, refs)
    print(f"Consejo de Ministros: {new} new references ({len(refs)} stored)")


def fetch_boe_range(start: date, end: date, refetch_recent=2):
    """Fetch every BOE day in [start, end]; skip days already stored."""
    years = {}
    d, fetched = start, 0
    recent = end - timedelta(days=refetch_recent)
    while d <= end:
        y = d.year
        if y not in years:
            years[y] = load_json(boe_path(y), {"days": [], "items": []})
            years[y]["_days"] = set(years[y]["days"])
        store = years[y]
        iso = d.isoformat()
        if iso not in store["_days"] or d > recent:
            try:
                got = boe.fetch_day(d.strftime("%Y%m%d"))
            except Exception as e:
                print(f"  ! BOE {iso}: {e}")
                d += timedelta(days=1)
                continue
            store["items"] = [i for i in store["items"] if i["date"] != iso] + got
            store["_days"].add(iso)
            fetched += 1
            if fetched % 50 == 0:
                print(f"  ... {iso}")
                _save_boe(years)
            time.sleep(0.2)  # be polite to the BOE servers
        d += timedelta(days=1)
    _save_boe(years)
    print(f"BOE: fetched {fetched} days ({start} to {end})")


def _save_boe(years):
    for y, store in years.items():
        out = {"days": sorted(store["_days"]),
               "items": sorted(store["items"], key=lambda i: (i["date"], i["id"]))}
        save_json(boe_path(y), out, compact=True)


def update_boe():
    stored = sorted(C.RAW.glob("boe/*.json"))
    if stored:
        days = load_json(stored[-1], {"days": []})["days"]
        last = date.fromisoformat(days[-1]) if days else date.today() - timedelta(days=7)
    else:
        last = date.today() - timedelta(days=30)
    fetch_boe_range(last - timedelta(days=2), date.today())


# --- build ----------------------------------------------------------------

def load_boe():
    items = []
    for f in sorted(C.RAW.glob("boe/*.json")):
        items.extend(i for i in load_json(f, {"items": []})["items"] if boe.is_national(i))
    return items


def build():
    feed_items = load_json(MONCLOA_ITEMS, {})
    refs = load_json(REFERENCIAS, {})
    curated = load_json(C.CURATED / "promises.json", [])
    overrides = load_json(C.CURATED / "overrides.json", {})
    for cp in curated:  # a curated promise with a status is its own review
        if (cp.get("status") or cp.get("needs_review")) and cp.get("id") not in overrides:
            overrides[cp["id"]] = cp

    promises = build_promises(feed_items, refs, curated)
    promises = evaluate(promises, load_boe(), overrides)
    for p in promises:
        p.pop("_tokens", None)
        p.pop("_subject", None)
    promises.sort(key=lambda p: p["made_on"], reverse=True)

    boe_days = [d for f in sorted(C.RAW.glob("boe/*.json")) for d in load_json(f, {"days": []})["days"]]
    statements = [i["date"] for i in feed_items.values()] + [r["date"] for r in refs.values() if r["date"]]
    data = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "country": C.COUNTRY,
        "governments": C.GOVERNMENTS,
        "areas": {k: v["label"] for k, v in C.AREAS.items()},
        "statuses": C.STATUSES,
        "coverage": {
            "statements_from": min(statements) if statements else None,
            "statements": len(feed_items) + len(refs),
            "boe_from": min(boe_days) if boe_days else None,
            "boe_to": max(boe_days) if boe_days else None,
        },
        "indicators": {
            k: {**meta, "series": load_json(INDICATORS, {}).get(k, [])}
            for k, meta in indicators.INDICATORS.items()
        },
        "promises": promises,
    }
    save_json(C.SITE_DATA / "data.json", data, compact=True)
    for extra in ("history.json", "chronicle.json"):
        src = C.CURATED / extra
        if src.exists():
            save_json(C.SITE_DATA / extra, load_json(src, {}), compact=True)
    counts = {s: sum(p["status"] == s for p in promises) for s in C.STATUSES}
    print(f"Built {len(promises)} promises: {counts}")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="pipeline.run")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("update")
    sub.add_parser("build")
    bf = sub.add_parser("backfill-boe")
    bf.add_argument("since", help="YYYY-MM-DD")
    bf.add_argument("until", nargs="?", help="YYYY-MM-DD (default: today)")
    args = ap.parse_args(argv)

    if args.cmd == "update":
        update_moncloa()
        update_boe()
        update_indicators()
        build()
    elif args.cmd == "build":
        build()
    elif args.cmd == "backfill-boe":
        until = date.fromisoformat(args.until) if args.until else date.today()
        fetch_boe_range(date.fromisoformat(args.since), until, refetch_recent=0)
        build()
    return 0


if __name__ == "__main__":
    sys.exit(main())
