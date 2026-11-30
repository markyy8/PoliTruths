"""Small helpers: HTTP, JSON storage and text normalisation (stdlib only)."""
import hashlib
import html
import json
import re
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

from .config import USER_AGENT


def fetch(url, accept=None, retries=3, timeout=30):
    """GET a URL and return the body as text, or None on 404."""
    headers = {"User-Agent": USER_AGENT}
    if accept:
        headers["Accept"] = accept
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                charset = resp.headers.get_content_charset() or "utf-8"
                return resp.read().decode(charset, errors="replace")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if attempt == retries - 1:
                raise
        except (urllib.error.URLError, TimeoutError):
            if attempt == retries - 1:
                raise
        time.sleep(2 * (attempt + 1))
    return None


def load_json(path: Path, default):
    if path.exists():
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    return default


def save_json(path: Path, data, compact=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        if compact:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        else:
            json.dump(data, f, ensure_ascii=False, indent=1)
            f.write("\n")
    tmp.replace(path)


def strip_html(text: str) -> str:
    text = re.sub(r"<(script|style)\b.*?</\1>", " ", text or "", flags=re.S | re.I)
    text = re.sub(r"<br\s*/?>|</p>|</li>|</div>|</h[1-6]>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"[ \t\r\f\v ]+", " ", text)
    return re.sub(r"\n\s*", "\n", text).strip()


def fold(text: str) -> str:
    """Lower-case and strip accents, for matching."""
    text = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode()
    return text.lower()


STOPWORDS = set(fold("""
a al algo ante antes como con contra cual cuando de del desde donde durante e el ella ellas
ellos en entre era es esa ese eso esta este esto estos estas fue ha han hasta la las le les lo
los mas me mi mientras muy no nos o otra otro para pero por porque que se segun ser si sin sobre
su sus tambien tanto te ti tu un una uno unos unas y ya
ley leyes real decreto decreto-ley organica proyecto anteproyecto acuerdo aprueba aprueban
modifica modifican regula regulan establece establecen medidas materia relativo relativa
determinadas determinados texto refundido aprobado aprobada partir dia gobierno ministerio
espana espanol espanola nacional general estado diversas diversos urgentes misma mismo
""").split())


def tokens(text: str) -> set:
    words = re.findall(r"[a-z0-9]+", fold(text))
    out = set()
    for w in words:
        if len(w) < 3 or w in STOPWORDS or w.isdigit():
            continue
        # crude Spanish stemming: drop plural/gender endings
        for suf in ("ciones", "cion", "es", "s", "a", "o"):
            if w.endswith(suf) and len(w) - len(suf) >= 4:
                w = w[: -len(suf)]
                break
        out.add(w)
    return out


def similarity(a: set, b: set) -> float:
    """Overlap coefficient weighted toward the shorter text."""
    if not a or not b:
        return 0.0
    inter = len(a & b)
    return inter / min(len(a), len(b)) * (0.5 + 0.5 * inter / len(a | b)) ** 0.5


def short_id(*parts) -> str:
    return hashlib.sha1("|".join(parts).encode("utf-8")).hexdigest()[:10]
