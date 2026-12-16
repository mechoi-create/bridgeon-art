#!/usr/bin/env python3
"""네이버 뉴스검색 웹(기간 필터)으로 월별 과거 기사를 보완 수집한다.

왜 필요한가
  네이버 검색 API(news.json)는 검색어당 1,000건까지만 주고 날짜 범위 파라미터를 지원하지 않는다
  (start=1001 → 오류). 그래서 결과가 많은 검색어는 최근 1~2개월치만 받게 된다.
  네이버 뉴스검색 웹은 기간(pd=3)·시작일·종료일(ds·de)로 걸러 주므로, 월 단위로 나눠 같은 검색어를
  다시 검색하면 과거 기사를 더 넓게 모을 수 있다(2026-12-16 확인: 2026년 3월 기사 수집 성공).

이 모듈은 수집 스크립트(collect_update.py)에서 부른다. 단독 실행도 된다:
  python3 collect_news_web.py 2026-01 2026-02 --out /tmp/news.json
"""
import json
import re
import sys
import time
import urllib.parse

import requests

try:                      # lxml이 없으면 정규식 파서로 떨어진다
    import lxml.html
except Exception:         # noqa: BLE001
    lxml = None

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")
DATE_RE = re.compile(r'(20\d\d)\.(\d{1,2})\.(\d{1,2})\.?')
SLEEP = 0.6
MAX_PAGES = 15           # 검색어·월당 최대 150건


def month_range(ym):
    y, m = int(ym[:4]), int(ym[5:])
    last = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
    if y % 4 == 0 and (y % 100 != 0 or y % 400 == 0):
        last = 29 if m == 2 else last
    return f"{y}.{m:02d}.01", f"{y}.{m:02d}.{last:02d}"


def _parse_lxml(html):
    doc = lxml.html.fromstring(html)
    out = []
    for a in doc.iter('a'):
        href = a.get('href') or ''
        if not href.startswith('http') or any(h in href for h in ('naver.com', 'pstatic.net', 'naver.net')):
            continue
        txt = re.sub(r'새 창 열림$', '', ' '.join(''.join(a.itertext()).split())).strip()
        if len(txt) < 8:
            continue
        node, card = a, None
        for _ in range(9):
            node = node.getparent()
            if node is None:
                break
            t = ' '.join(''.join(node.itertext()).split())
            if DATE_RE.search(t) and len(t) < 900:
                card = node
                break
        if card is None:
            continue
        ct = ' '.join(''.join(card.itertext()).split())
        m = DATE_RE.search(ct)
        d = f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else ''
        press = ''
        for el in card.iter():
            if 'profile-info-title-text' in (el.get('class') or ''):
                press = ' '.join(''.join(el.itertext()).split()).replace('새 창 열림', '').strip()
                break
        out.append({'link': href, 'title': txt, 'date': d, 'press': press, 'card': ct})
    seen, items = {}, []
    for r in out:
        k = r['link'].split('#')[0]
        if k in seen:
            continue
        snip = DATE_RE.sub('', r['card'].replace(r['title'], '', 1))
        if r['press']:
            snip = snip.replace(r['press'], '', 1)
        snip = re.sub(r'(새 창 열림|Keep에 저장|Keep에 바로가기|네이버뉴스)+', ' ', snip)
        seen[k] = {'link': k, 'title': r['title'], 'date': r['date'], 'press': r['press'],
                   'snippet': ' '.join(snip.split())[:300]}
        items.append(seen[k])
    return items


def _get(url, tries=3):
    for i in range(tries):
        try:
            r = requests.get(url, headers={'User-Agent': UA, 'Accept-Language': 'ko,en;q=0.8'},
                             timeout=(6, 20))
            if r.encoding in (None, 'ISO-8859-1'):
                r.encoding = 'utf-8'
            if r.status_code == 200 and len(r.text) > 5000:
                return r.text
            time.sleep(1.2 * (i + 1))
        except Exception:  # noqa: BLE001
            time.sleep(1.2 * (i + 1))
    return ''


def _more_url(html, start):
    m = re.search(r'"url":\s*"(https:\\/\\/s\.search\.naver\.com[^"]+)"', html)
    if not m:
        return ''
    u = m.group(1).replace('\\/', '/').replace('\\u0026', '&')
    return re.sub(r'start=\d+', f'start={start}', u)


def collect_month(keyword, ym, max_pages=MAX_PAGES):
    """한 검색어 × 한 달치 기사 목록."""
    if lxml is None:
        return []
    ds, de = month_range(ym)
    q = urllib.parse.urlencode({'where': 'news', 'query': keyword, 'pd': '3',
                                'ds': ds, 'de': de, 'sort': '1'})
    html = _get('https://search.naver.com/search.naver?' + q)
    if not html:
        return []
    rows = _parse_lxml(html)
    seen = {r['link'] for r in rows}
    start, pages = 11, 1
    while pages < max_pages:
        mu = _more_url(html, start)
        if not mu:
            break
        time.sleep(SLEEP)
        frag = _get(mu)
        if not frag:
            break
        try:
            doc = json.loads(frag)
            part = '\n'.join(c.get('html') or '' for c in doc.get('collection') or [])
        except Exception:  # noqa: BLE001
            break
        add = [r for r in _parse_lxml(part) if r['link'] not in seen]
        if not add:
            break
        seen.update(r['link'] for r in add)
        rows.extend(add)
        pages += 1
        start += 10
    return rows


def collect_months(months, keywords, max_pages=MAX_PAGES, log=None):
    """월 목록 × 검색어 목록을 돌며 기사 dict(링크 기준 중복 제거)를 돌려준다."""
    out = {}
    for ym in months:
        for kw in keywords:
            rows = collect_month(kw, ym, max_pages=max_pages)
            if log:
                log(f"  news-web {kw} {ym}: {len(rows)}")
            for r in rows:
                k = r['link'].split('#')[0]
                cur = out.get(k)
                if cur is None or (r.get('date') or '') > (cur.get('date') or ''):
                    out[k] = dict(r, month=ym, keyword=kw)
            time.sleep(SLEEP)
    return list(out.values())


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out_path = ''
    if '--out' in sys.argv:
        out_path = sys.argv[sys.argv.index('--out') + 1]
        args = [a for a in args if a != out_path]
    cfg = json.loads((__import__('pathlib').Path(__file__).resolve().parent / 'config.json').read_text(encoding='utf-8'))
    items = collect_months(args or ['2026-03'], cfg['naver']['keywords'], log=print)
    print('items', len(items))
    if out_path:
        __import__('pathlib').Path(out_path).write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding='utf-8')
