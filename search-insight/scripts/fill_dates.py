#!/usr/bin/env python3
"""기간 미확인 문서(웹문서·카페글)의 날짜를 실제 페이지에서 확인한다.

확인 순서
  1) 제목·요약의 날짜 표기 (2026.03.27 · 2026-03-27 · 2026년 3월 27일)
  2) 페이지 메타데이터 (article:published_time · og:published_time · datePublished · <time datetime>)
  3) 본문의 날짜 표기 (입력·등록·작성 2026.03.27 / class="date")
  4) 연·월만 확인 (기간 판정용)

결과는 data/date_cache.json 에 URL 단위로 쌓아 두고, 다음 실행에서 다시 받지 않는다.
  python3 fill_dates.py            # 아직 날짜를 모르는 문서 중 최대 400건
  python3 fill_dates.py 1200       # 최대 건수 지정
"""
import json
import re
import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

import requests

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data"
CACHE = DATA / "date_cache.json"
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")

FULL = [
    re.compile(r'(?<!\d)(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})(?!\d)'),
    re.compile(r'(?<!\d)(20\d{2})년\s*(\d{1,2})월\s*(\d{1,2})일'),
]
MONTH = [
    re.compile(r'(?<!\d)(20\d{2})년\s*(\d{1,2})월'),
    re.compile(r'(?<!\d)(20\d{2})[.\-/](\d{1,2})(?![.\-/\d])'),
]
META_KEYS = {
    "article:published_time", "og:published_time", "article:published", "article:modified_time",
    "og:updated_time", "datepublished", "datemodified", "date", "pubdate", "publish-date",
    "publish_date", "dc.date", "dc.date.issued", "dcterms.date", "dcterms.created", "created",
    "last-modified", "article:modified", "sailthru.date", "parsely-pub-date",
    "citation_publication_date", "citation_date",
}
LABEL = re.compile(
    r'(?:입력|등록|작성|게시|발행|승인|보도|등록일|작성일|입력일|최종\s*수정|수정일)'
    r'\s*(?:일시|시간|일)?\s*[:：]?\s*(20\d{2}[.\-/]\d{1,2}[.\-/]\d{1,2})')
CLASSDATE = re.compile(
    r'(?:class|id)\s*=\s*["\'][^"\']*(?:date|time|write|pub)[^"\']*["\'][^>]*>\s*[^<]{0,30}?'
    r'(20\d{2}[.\-/]\d{1,2}[.\-/]\d{1,2})', re.I)
LISTING = re.compile(
    r'(?:/list(?:\b|[?./])|/section|/sections/|list\.html|\.php\?[^#]*\bpage=|\bpage=\d|'
    r'keyword=|\bsearch\b|/search|board\.php\?bo_table=[^&]+$|/category|/archive)', re.I)

_lock = threading.Lock()


def _ok(y, m, d):
    try:
        y, m, d = int(y), int(m), int(d)
        if not (1990 <= y <= 2030):
            return ""
        date(y, m, d)
        return f"{y:04d}-{m:02d}-{d:02d}"
    except Exception:  # noqa: BLE001
        return ""


def _norm_meta(v):
    v = (v or "").strip()
    for rx in (r'^(\d{4})[-./](\d{1,2})[-./](\d{1,2})', r'^(\d{4})(\d{2})(\d{2})$',
               r'^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일'):
        m = re.match(rx, v)
        if m:
            d = _ok(*m.groups())
            if d:
                return d
    return ""


def _from_text(s):
    for rx in FULL:
        m = rx.search(s or "")
        if m:
            d = _ok(*m.groups())
            if d:
                return d
    return ""


def _from_month(s):
    for rx in MONTH:
        m = rx.search(s or "")
        if m:
            y, mo = int(m.group(1)), int(m.group(2))
            if 1990 <= y <= 2030 and 1 <= mo <= 12:
                return f"{y:04d}-{mo:02d}"
    return ""


def _page_date(html):
    head = html[:600000]
    found = {}
    for m in re.finditer(r'<meta\b[^>]*>', head, re.I):
        tag = m.group(0)
        key = re.search(r'(?:property|name|itemprop)\s*=\s*["\']([^"\']+)', tag, re.I)
        cont = re.search(r'content\s*=\s*["\']([^"\']+)', tag, re.I)
        if not key or not cont:
            continue
        k = key.group(1).strip().lower().replace(" ", "")
        if k in META_KEYS:
            d = _norm_meta(cont.group(1))
            if d and k not in found:
                found[k] = d
    for k in ("article:published_time", "og:published_time", "article:published", "datepublished",
              "citation_publication_date", "citation_date", "sailthru.date", "parsely-pub-date",
              "publish-date", "publish_date", "date", "pubdate", "dc.date", "dc.date.issued",
              "dcterms.date", "dcterms.created", "created"):
        if k in found:
            return found[k], f"meta {k}"
    m = re.search(r'"datePublished"\s*:\s*"([^"]{6,30})"', head)
    if m:
        d = _norm_meta(m.group(1))
        if d:
            return d, "json-ld datePublished"
    m = re.search(r'<time[^>]+datetime=["\']([^"\']{6,30})', head, re.I)
    if m:
        d = _norm_meta(m.group(1))
        if d:
            return d, "time datetime"
    m = LABEL.search(head)
    if m:
        d = _norm_meta(m.group(1))
        if d:
            return d, "본문 표기"
    m = CLASSDATE.search(head)
    if m:
        d = _norm_meta(m.group(1))
        if d:
            return d, "본문 날짜 표기"
    for k in ("article:modified_time", "og:updated_time", "datemodified", "last-modified"):
        if k in found:
            return found[k], f"meta {k}"
    return "", ""


def _flatten(s):
    return re.sub(r'[\s\W_]+', '', s or '').lower()


def _title_ok(title, html):
    t = _flatten(title)[:60]
    if len(t) < 6:
        return True
    m = re.search(r'<title[^>]*>(.*?)</title>', html, re.S | re.I)
    page = _flatten(m.group(1)) if m else ''
    if not page:
        m = re.search(r'<meta[^>]+property=["\']og:title["\'][^>]*content=["\']([^"\']+)', html, re.I)
        page = _flatten(m.group(1)) if m else ''
    if not page:
        page = _flatten(html[:150000])
    a = {t[i:i + 3] for i in range(max(0, len(t) - 2))}
    b = {page[:4000][i:i + 3] for i in range(max(0, len(page[:4000]) - 2))}
    return bool(a) and len(a & b) / len(a) >= 0.5


def lookup(title, url):
    """(d, ev) — d는 'YYYY-MM-DD' | 'YYYY-MM' | ''."""
    text = title or ""
    tdate = _from_text(text)
    if LISTING.search(urlsplit(url).path + "?" + urlsplit(url).query):
        return "", "목록·검색 페이지"
    html = ""
    for _ in range(2):
        try:
            r = requests.get(url, headers={"User-Agent": UA, "Accept-Language": "ko,en;q=0.8"},
                             timeout=(6, 10), allow_redirects=True)
            if r.encoding in (None, "ISO-8859-1"):
                r.encoding = r.apparent_encoding or "utf-8"
            html = r.text or ""
            break
        except Exception as e:  # noqa: BLE001
            err = type(e).__name__
    if not html:
        return (tdate, "text") if tdate else ("", err if 'err' in dir() else "접속 실패")
    same = _title_ok(title, html)
    d, ev = _page_date(html)
    strong = ev.startswith(("meta", "json", "time"))
    if d and (strong or same) and not (ev == "본문 날짜 표기" and "~" in d):
        return d, ("meta" if strong else "label")
    if tdate:
        return tdate, "text"
    ym = _from_month(text)
    if ym:
        return ym, "month"
    return "", "none"


def fill(limit=400, log=print):
    items_path = DATA / "items.json"
    doc = json.loads(items_path.read_text(encoding="utf-8"))
    items = doc["items"]
    cache = {}
    if CACHE.exists():
        cache = json.loads(CACHE.read_text(encoding="utf-8"))
    todo = [i for i in items if not i.get("d") and i["l"] not in cache][:limit]
    log(f"fill_dates: 대상 {len(todo)}건 (캐시 {len(cache)}건)")
    added = 0

    def work(it):
        d, ev = lookup(it.get("t") or "", it["l"])
        return it["l"], {"d": d, "ev": ev}

    with ThreadPoolExecutor(max_workers=16) as ex:
        for url, rec in ex.map(work, todo):
            cache[url] = rec
            with _lock:
                pass
    for it in items:
        r = cache.get(it["l"])
        if r and not it.get("d"):
            d = r.get("d") or ""
            if len(d) == 10 and "2026-01-01" <= d <= "2026-12-15":
                it["d"] = d
                added += 1
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    items_path.write_text(json.dumps({"items": items}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log(f"fill_dates: 새로 날짜를 넣은 문서 {added}건")
    return added


if __name__ == "__main__":
    n = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 400
    fill(n)
