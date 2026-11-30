"""La Moncloa: RSS feeds and Council of Ministers 'referencias' pages."""
import re
import xml.etree.ElementTree as ET
from datetime import datetime
from email.utils import parsedate_to_datetime

from ..config import MONCLOA_BASE, MONCLOA_FEEDS, MONCLOA_REFERENCIAS_INDEX
from ..util import fetch, strip_html

REF_KINDS = (
    "ANTEPROYECTO DE LEY ORGÁNICA", "ANTEPROYECTO DE LEY", "PROYECTO DE LEY ORGÁNICA",
    "PROYECTO DE LEY", "REAL DECRETO-LEY", "REAL DECRETO LEGISLATIVO", "REAL DECRETO",
    "ACUERDO", "INFORME",
)


def _abs(url):
    url = (url or "").strip()
    if url.startswith("/"):
        url = MONCLOA_BASE + url
    return url.split("?")[0]


def fetch_feed(tipo):
    body = fetch(f"{MONCLOA_BASE}/Paginas/rss.aspx?tipo={tipo}")
    if not body:
        return []
    root = ET.fromstring(body.lstrip("﻿").encode("utf-8"))
    items = []
    for it in root.iter("item"):
        link = _abs(it.findtext("link"))
        guid = _abs(it.findtext("guid") or link)
        desc_html = it.findtext("description") or ""
        try:
            date = parsedate_to_datetime(it.findtext("pubDate")).date().isoformat()
        except (TypeError, ValueError):
            date = datetime.utcnow().date().isoformat()
        place = ""
        m = re.search(r"<em>([^<]+)</em>", desc_html)
        if m:
            place = strip_html(m.group(1)).split(",")[0].strip()
        items.append({
            "guid": guid,
            "title": strip_html(it.findtext("title") or ""),
            "link": link,
            "text": strip_html(re.sub(r"<em>.*?</em>", "", desc_html, flags=re.S)),
            "place": place,
            "date": date,
            "categories": [c.text for c in it.findall("category") if c.text],
            "feed": MONCLOA_FEEDS.get(tipo, str(tipo)),
        })
    return items


LISTINGS = {
    "/consejodeministros/resumenes/Paginas/index.aspx": "Consejo de Ministros: resúmenes",
    "/presidente/actividades/Paginas/index.aspx": "Presidente: actividades",
    "/presidente/intervenciones/Paginas/index.aspx": "Presidente: intervenciones",
}


def fetch_listings():
    """Recent article links from section index pages (catches what RSS misses)."""
    items = []
    for path, feed in LISTINGS.items():
        try:
            body = fetch(MONCLOA_BASE + path) or ""
        except Exception as e:
            print(f"  ! listing {path}: {e}")
            continue
        section = path.rsplit("/Paginas/", 1)[0]
        for href, title in re.findall(
                r'<a[^>]+href="(' + re.escape(section) + r'/Paginas/\d{4}/[^"]+\.aspx)"[^>]*>(.*?)</a>', body, flags=re.S):
            title = strip_html(title)
            m = re.search(r"/(\d{4})/(\d{8})-", href) or re.search(r"/(\d{4})/(\d{2})(\d{2})\d{2}-", href)
            if not title or not m:
                continue
            if len(m.groups()) == 2:  # YYYYMMDD slug
                d = m.group(2)
                date = f"{d[:4]}-{d[4:6]}-{d[6:]}"
            else:  # DDMMYY slug, year from folder
                date = f"{m.group(1)}-{m.group(3)}-{m.group(2)}"
            items.append({"guid": _abs(href), "title": title, "link": _abs(href), "text": "",
                          "place": "", "date": date, "categories": [], "feed": feed})
    return items


def fetch_article(url):
    """Return (place, body text) of a La Moncloa news page."""
    body = fetch(url) or ""
    place = ""
    m = re.search(r'class="news-location">(.*?)</p>', body, flags=re.S)
    if m:
        place = strip_html(m.group(1))
    m = re.search(r'<section id="contentArticleBody"[^>]*>(.*?)</section>', body, flags=re.S)
    text = strip_html(m.group(1)) if m else ""
    return place, text[:12000]


def fetch_all_feeds():
    out = []
    for tipo in MONCLOA_FEEDS:
        try:
            out.extend(fetch_feed(tipo))
        except Exception as e:  # one broken feed must not stop the run
            print(f"  ! feed {tipo}: {e}")
    return out


def referencia_urls():
    """Links to recent Council of Ministers references (index page + feed)."""
    urls = set()
    body = fetch(MONCLOA_REFERENCIAS_INDEX) or ""
    for path in re.findall(r'href="(/consejodeministros/referencias/Paginas/\d{4}/[^"]+\.aspx)"', body):
        urls.add(_abs(path))
    for it in fetch_feed(16):
        if "/referencias/" in it["link"]:
            urls.add(it["link"])
    return sorted(urls)


def parse_referencia(url, body):
    """Return the list of agreements in a 'referencia' page, by ministry."""
    m = re.search(r"/(\d{4})(\d{2})(\d{2})-", url)
    date = f"{m.group(1)}-{m.group(2)}-{m.group(3)}" if m else None
    ministry = ""
    seen, items = set(), []
    for h3, li in re.findall(r"<h3[^>]*>(.*?)</h3>|<li[^>]*>(.*?)</li>", body, flags=re.S | re.I):
        if h3:
            ministry = strip_html(h3)
            continue
        text = " ".join(strip_html(li).split())
        kind = next((k for k in REF_KINDS if text.startswith(k)), None)
        if not kind or text in seen:
            continue
        seen.add(text)
        items.append({"kind": kind, "text": text, "ministry": ministry})
    return {"url": url, "date": date, "items": items}
