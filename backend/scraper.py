"""Real notice scraping with an explicit trusted-domain allowlist.

Security model: a legitimate notice may live on a different official portal or
document server than the source listing page. We therefore validate every
extracted / redirected URL against an explicit allowlist of trusted official
domains (configured via ALLOWED_DOMAINS) instead of comparing to the source
host. Arbitrary external links are always rejected.
"""
import hashlib
import logging
import os
import re
from datetime import datetime
from io import BytesIO
from urllib.parse import urljoin, urlparse, urldefrag

import requests
from bs4 import BeautifulSoup

logger = logging.getLogger("scraper")

HEADERS = {"User-Agent": "TNNoticeMonitor/1.0 (+civic notice aggregator; respectful fetching)"}
TIMEOUT = 20
KEYWORDS = (
    "notification", "notice", "announcement", "recruitment", "result", "timetable",
    "time table", "exam", "hall ticket", "admission", "circular", "counselling",
    "convocation", "schedule", "apply online", "latest news", "important dates",
    "revaluation", "reval", "scholarship", "vacancy", "syllabus",
)

# Always-trusted government TLD suffixes.
TRUSTED_SUFFIXES = (".gov.in", ".nic.in")


def _explicit_domains() -> set[str]:
    raw = os.environ.get("ALLOWED_DOMAINS", "")
    return {d.strip().lower().lstrip(".") for d in raw.split(",") if d.strip()}


def is_trusted_domain(url: str) -> bool:
    """Validate a URL against the explicit official-domain allowlist."""
    try:
        parsed = urlparse(url)
    except (TypeError, ValueError):
        return False
    if parsed.scheme.lower() not in ("http", "https"):
        return False
    if parsed.username or parsed.password:
        return False
    host = (parsed.hostname or "").lower().rstrip(".")
    if not host:
        return False
    if host.startswith("www."):
        host = host[4:]
    # Trusted government suffixes (covers any official *.gov.in / *.nic.in portal).
    if host.endswith(TRUSTED_SUFFIXES):
        return True
    # Explicit allowlist: exact host or a subdomain of an allowlisted domain.
    for domain in _explicit_domains():
        if host == domain or host.endswith("." + domain):
            return True
    return False


def content_hash(title: str, url: str) -> str:
    canonical = urldefrag(url.strip())[0].rstrip("/").lower()
    return hashlib.sha256(f"{title.strip().casefold()}|{canonical}".encode("utf-8")).hexdigest()


def _get_html(url: str) -> tuple[str, str]:
    response = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    ctype = response.headers.get("content-type", "").lower()
    if "html" not in ctype and "xhtml" not in ctype:
        raise ValueError(f"Expected HTML at {url}; got Content-Type {ctype!r}")
    return response.text, response.url


def categorize(title: str) -> str:
    text = title.casefold()
    if any(w in text for w in ("result", "exam", "timetable", "time table", "hall ticket", "reval")):
        return "exam"
    if any(w in text for w in ("recruitment", "vacancy", "apply online", "selection", "appointment")):
        return "recruitment"
    if any(w in text for w in ("admission", "counselling", "counseling")):
        return "admission"
    if any(w in text for w in ("convocation", "event", "seminar")):
        return "event"
    if "scholarship" in text:
        return "scholarship"
    if "circular" in text:
        return "circular"
    return "notification"


def parse_date(text: str):
    candidates = re.findall(r"\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})\b", text)
    for candidate in candidates:
        for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d-%m-%y", "%Y-%m-%d"):
            try:
                return datetime.strptime(candidate, fmt)
            except ValueError:
                pass
    return None


def _extract_detail(url: str, title: str, category: str) -> dict:
    response = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    final_url = response.url
    # Validate the post-redirect URL against the trusted allowlist, not the source host.
    if not is_trusted_domain(final_url):
        raise ValueError(f"Notice detail redirected to an untrusted domain: {final_url}")
    ctype = response.headers.get("content-type", "").lower()
    if "pdf" in ctype or final_url.lower().endswith(".pdf"):
        from pypdf import PdfReader
        reader = PdfReader(BytesIO(response.content))
        content = "\n".join((page.extract_text() or "") for page in reader.pages).strip()[:20000]
        if len(content) < 40:
            raise ValueError(f"PDF had no usable extractable text: {final_url}")
        return {"title": title, "content": content, "url": final_url,
                "published_at": parse_date(content), "category": category}
    if "html" not in ctype and "xhtml" not in ctype:
        raise ValueError(f"Unsupported notice content type {ctype!r}: {final_url}")
    soup = BeautifulSoup(response.text, "html.parser")
    for el in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        el.decompose()
    main = soup.find("main") or soup.find("article") or soup.find(id=re.compile("content|main", re.I)) or soup.body or soup
    content = "\n".join(line.strip() for line in main.get_text("\n", strip=True).splitlines() if line.strip())[:20000]
    if len(content) < 40:
        raise ValueError(f"Notice detail page had too little readable text: {final_url}")
    return {"title": title, "content": content, "url": final_url,
            "published_at": parse_date(content), "category": category}


def fetch_html(source: dict) -> list[dict]:
    ls, ts, lks = source.get("list_selector"), source.get("title_selector"), source.get("link_selector")
    if not ls or not ts or not lks:
        raise ValueError(f"{source['name']}: html mode requires list/title/link CSS selectors")
    html, final_listing = _get_html(source["url"])
    if not is_trusted_domain(final_listing):
        raise ValueError(f"Listing redirected outside trusted domains: {final_listing}")
    soup = BeautifulSoup(html, "html.parser")
    items, seen = [], set()
    for node in soup.select(ls):
        title_el = node.select_one(ts)
        link_el = node.select_one(lks)
        title = title_el.get_text(" ", strip=True) if title_el else ""
        href = link_el.get("href") if link_el else None
        if not title or not href:
            continue
        url = urldefrag(urljoin(final_listing, href.strip()))[0]
        if not is_trusted_domain(url) or url in seen or url.rstrip("/") == source["url"].rstrip("/"):
            continue
        seen.add(url)
        try:
            items.append(_extract_detail(url, title, categorize(title)))
        except Exception as exc:
            logger.warning("Skipping notice detail %s: %s", url, exc)
    if not items:
        raise ValueError(f"{source['name']}: zero valid notice detail pages extracted; check selectors")
    return items


def fetch_auto(source: dict) -> list[dict]:
    html, final_listing = _get_html(source["url"])
    if not is_trusted_domain(final_listing):
        raise ValueError(f"Listing redirected outside trusted domains: {final_listing}")
    soup = BeautifulSoup(html, "html.parser")
    items, seen = [], set()
    for link in soup.select("a[href]"):
        title = link.get_text(" ", strip=True)
        if not title or not any(w in title.casefold() for w in KEYWORDS):
            continue
        url = urldefrag(urljoin(final_listing, link["href"].strip()))[0]
        if not is_trusted_domain(url) or url in seen or url.rstrip("/") == source["url"].rstrip("/"):
            continue
        if urlparse(url).path.lower().endswith((".jpg", ".png", ".zip", ".doc", ".docx")):
            continue
        seen.add(url)
        try:
            items.append(_extract_detail(url, title, categorize(title)))
        except Exception as exc:
            logger.warning("Skipping discovered link %s: %s", url, exc)
    if not items:
        raise ValueError(f"{source['name']}: auto mode found no valid notices; configure the real listing page")
    return items


def fetch_source(source: dict) -> list[dict]:
    """Dispatch to a real scraper and re-validate every returned URL."""
    mode = (source.get("scrape_mode") or "").strip().lower()
    if mode == "html":
        items = fetch_html(source)
    elif mode == "auto":
        items = fetch_auto(source)
    else:
        raise ValueError(f"Unsupported scraping mode {mode!r} for {source.get('name')!r}")
    valid = []
    for item in items:
        if not item.get("title") or not item.get("content") or not item.get("url"):
            continue
        if not is_trusted_domain(item["url"]):
            logger.warning("Rejecting notice with untrusted URL: %s", item.get("url"))
            continue
        valid.append(item)
    if not valid:
        raise ValueError(f"{source['name']}: no valid notices passed trusted-domain validation")
    return valid
