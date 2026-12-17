#!/usr/bin/env python3
"""Search Insight 증분 수집 (자동화를 켰을 때 실행).

하는 일
  1) 네이버 검색 API(블로그·뉴스·카페·웹문서)에서 최근 문서를 날짜순으로 받아 기존 data/items.json에 없는 것만 추가
  2) YouTube Data API로 최근 영상을 받아 data/report.json의 videos에 병합(센터 관련 영상만)
  3) 네이버 데이터랩 검색어 트렌드를 전체 기간으로 다시 받아 교체
     (데이터랩 지수는 요청 기간 안에서 정규화되므로, 기간이 바뀌면 전체를 다시 받아야 비교가 맞는다)
  4) report.json의 집계(사업별 문서 수·출처별·총계·업데이트 시각)를 다시 계산

지금은 자동 수집을 켜지 않은 상태이며, 데이터는 수동 수집으로 갱신한다.

지키는 것
  · API 키는 환경변수(NAVER_CLIENT_ID, NAVER_CLIENT_SECRET, YOUTUBE_API_KEY)로만 받는다. 파일에 쓰지 않는다.
  · 실패하면 데이터를 건드리지 않고 update_status.json에 오류만 남긴 뒤 종료코드 1로 끝난다(이전 데이터 유지).
  · 기존 문서는 삭제하지 않는다(누적).
  · 날짜·조회수를 만들지 않는다. API가 주지 않으면 비워 둔다.
"""
import json, os, re, sys, time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import urllib.parse
import urllib.request

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data"
CONFIG = json.loads((HERE / "config.json").read_text(encoding="utf-8"))

import importlib.util
spec = importlib.util.spec_from_file_location("cls", HERE / "classify.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)

KST = timezone(timedelta(hours=9))
SOURCES = CONFIG["naver"]["sources"]
LOOKBACK_DAYS = CONFIG["naver"].get("lookback_days", 7)
MAX_PAGES = CONFIG["naver"].get("max_pages_per_query", 3)
DISPLAY = CONFIG["naver"].get("display", 100)


def now_kst():
    return datetime.now(KST)


def http_json(url, headers=None, data=None, method="GET"):
    req = urllib.request.Request(url, data=data, method=method)
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))


def strip_tags(s):
    return re.sub(r"<[^>]+>", "", s or "").replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")


def norm_date(s):
    s = (s or "").strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", s):
        return s
    if re.match(r"^\d{8}$", s):
        return s[:4] + "-" + s[4:6] + "-" + s[6:8]
    m = re.match(r"^\w{3},\s+(\d{1,2})\s+(\w{3})\s+(\d{4})", s)
    if m:
        mon = {"Jan": 1, "Feb": 2, "Mar": 3, "Apr": 4, "May": 5, "Jun": 6,
               "Jul": 7, "Aug": 8, "Sep": 9, "Oct": 10, "Nov": 11, "Dec": 12}[m.group(2)]
        return f"{m.group(3)}-{mon:02d}-{int(m.group(1)):02d}"
    return ""


# 2026-12-16: 키는 네이버 API Hub(NCP)에서 발급한 것을 쓴다. 기존 네이버 개발자센터 키는
# openapi.naver.com 에서만 동작하므로 NAVER_API_MODE=developers 로 바꿀 수 있게 남겨 둔다.
NAVER_API_MODE = os.environ.get("NAVER_API_MODE", "apihub")   # apihub | developers
NAVER_BASE = {
    "apihub": "https://naverapihub.apigw.ntruss.com/search/v1/",
    "developers": "https://openapi.naver.com/v1/search/",
}


def naver_headers(source=""):
    # 카페글은 네이버 API HUB에서 앱(Application)별로 따로 활성화돼 있어, 전용 키가 Secrets에 있으면 그것을 쓴다.
    if NAVER_API_MODE != "developers" and source == "cafearticle" and os.environ.get("NAVER_CAFE_CLIENT_ID") \
            and os.environ.get("NAVER_CAFE_CLIENT_SECRET"):
        return {"X-NCP-APIGW-API-KEY-ID": os.environ["NAVER_CAFE_CLIENT_ID"],
                "X-NCP-APIGW-API-KEY": os.environ["NAVER_CAFE_CLIENT_SECRET"]}
    if NAVER_API_MODE == "developers":
        return {"X-Naver-Client-Id": os.environ["NAVER_CLIENT_ID"],
                "X-Naver-Client-Secret": os.environ["NAVER_CLIENT_SECRET"]}
    return {"X-NCP-APIGW-API-KEY-ID": os.environ["NAVER_CLIENT_ID"],
            "X-NCP-APIGW-API-KEY": os.environ["NAVER_CLIENT_SECRET"]}


def naver_search(keyword, source, start, sort="date"):
    q = urllib.parse.urlencode({"query": keyword, "display": DISPLAY, "start": start, "sort": sort})
    suffix = ".json" if NAVER_API_MODE == "developers" else ""
    url = f"{NAVER_BASE[NAVER_API_MODE]}{source}{suffix}?{q}"
    return http_json(url, headers=naver_headers(source))


def collect_naver(existing_links, cutoff):
    added, errors, calls, ok_calls = [], [], 0, 0
    for kw in CONFIG["naver"]["keywords"]:
        for src in SOURCES:
            stop = False
            for page in range(MAX_PAGES):
                start = page * DISPLAY + 1
                try:
                    calls += 1                       # 시도 횟수(실패해도 센다 — 모두 실패하면 수집 실패로 처리)
                    res = naver_search(kw, src, start)
                    ok_calls += 1
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{kw}/{src} p{page + 1}: {e}")
                    break
                items = res.get("items") or []
                if not items:
                    break
                for it in items:
                    link = it.get("link") or ""
                    if not link:
                        continue
                    d = norm_date(it.get("postdate") or it.get("pubDate") or "")
                    if d and d < cutoff:
                        stop = True
                        continue
                    key = link.split("#")[0]
                    if key in existing_links:
                        continue
                    raw = {
                        "source": src, "title": strip_tags(it.get("title")),
                        "snippet": strip_tags(it.get("description")),
                        "date": d, "link": link,
                        "author": strip_tags(it.get("bloggername") or it.get("cafename") or ""),
                    }
                    rec = C.to_item(raw)
                    if rec:
                        existing_links.add(key)
                        added.append(rec)
                if stop:
                    break
                time.sleep(0.12)
    return added, errors, calls, ok_calls


def collect_youtube(existing_ids, after):
    key = os.environ.get("YOUTUBE_API_KEY")
    out, errors = [], []
    if not key:
        return out, ["YOUTUBE_API_KEY 없음"]
    for q in CONFIG["youtube"]["queries"]:
        token = ""
        for page in range(CONFIG["youtube"].get("max_pages", 2)):
            params = {"part": "snippet", "q": q, "type": "video", "maxResults": 25,
                      "order": "date", "publishedAfter": after + "T00:00:00Z", "key": key}
            if token:
                params["pageToken"] = token
            try:
                res = http_json("https://www.googleapis.com/youtube/v3/search?" + urllib.parse.urlencode(params))
            except Exception as e:  # noqa: BLE001
                errors.append(f"youtube {q}: {e}")
                break
            token = res.get("nextPageToken") or ""
            if not token:
                break
            for it in res.get("items") or []:
                vid = (it.get("id") or {}).get("videoId")
                sn = it.get("snippet") or {}
                if not vid or vid in existing_ids:
                    continue
                rec = {
                    "id": vid, "t": strip_tags(sn.get("title")), "ch": sn.get("channelTitle") or "",
                    "d": (sn.get("publishedAt") or "")[:10],
                    "th": ((sn.get("thumbnails") or {}).get("medium") or {}).get("url") or "",
                    "l": f"https://www.youtube.com/watch?v={vid}",
                    "own": 1 if (sn.get("channelTitle") or "") in C.OWN_CHANNELS else 0,
                    "n": C.clean_excerpt(strip_tags(sn.get("description")))[:200],
                }
                # 센터와 무관한 영상은 목록에 넣지 않는다(외부 언급·센터 관련 자체 홍보만)
                if not C.video_relevant(rec):
                    continue
                existing_ids.add(vid)
                out.append({k: rec[k] for k in ("id", "t", "ch", "d", "th", "l", "own")})
    return out, errors


def collect_news_web_months(months, existing, log=print):
    """네이버 뉴스검색 웹으로 월별 과거 기사를 보완 수집한다(1,000건 한도 우회)."""
    try:
        import importlib.util
        spec2 = importlib.util.spec_from_file_location("cnw", HERE / "collect_news_web.py")
        cnw = importlib.util.module_from_spec(spec2)
        spec2.loader.exec_module(cnw)
    except Exception as e:  # noqa: BLE001
        log(f"뉴스 웹 보완 수집 건너뜀: {e}")
        return [], []
    rows = cnw.collect_months(months, CONFIG["naver"]["keywords"], log=log)
    added, errs = [], []
    for r in rows:
        link = r.get("link") or ""
        key = link.split("#")[0]
        if not key or key in existing:
            continue
        d = r.get("date") or ""
        if not d:
            continue
        raw = {"source": "news", "title": r.get("title") or "", "snippet": r.get("snippet") or "",
               "date": d, "link": link, "author": r.get("press") or ""}
        if C.relevance(raw) not in ("ext", "own"):
            continue
        if C.excluded_reason(raw):
            continue
        rec = C.to_item(raw)
        if not rec:
            continue
        existing.add(key)
        added.append(rec)
    return added, errs


def fetch_trend(start, end):
    # 데이터랩(search-trend)은 한 번에 검색어 그룹을 5개까지만 받는다(6개 이상이면 400).
    # 사이트가 지금까지 보여 주던 앞 5개 그룹으로 요청하고, 나머지 그룹은 다음 작업에서 별도 기준으로 맞춘다.
    groups = CONFIG["naver"]["trend_groups"]
    groups = groups[:5]
    body = json.dumps({
        "startDate": start, "endDate": end, "timeUnit": "date",
        "keywordGroups": groups,
    }, ensure_ascii=False).encode("utf-8")
    # 검색어 트렌드는 NAVER API HUB의 search-trend 경로를 쓴다(옛 openapi.naver.com은 HUB 키가 통하지 않는다).
    if NAVER_API_MODE == "developers":
        trend_url = "https://openapi.naver.com/v1/datalab/search"
        trend_headers = {"X-Naver-Client-Id": os.environ["NAVER_CLIENT_ID"],
                         "X-Naver-Client-Secret": os.environ["NAVER_CLIENT_SECRET"]}
    else:
        trend_url = "https://naverapihub.apigw.ntruss.com/search-trend/v1/search"
        trend_headers = naver_headers()
    res = http_json(trend_url, data=body, method="POST", headers=trend_headers)
    results = []
    for g in res.get("results") or []:
        results.append({
            "title": g.get("title"),
            "keywords": g.get("keywords"),
            "data": [{"period": d["period"], "ratio": d["ratio"]} for d in (g.get("data") or [])],
        })
    return {"ok": True, "range": [start, end], "results": results,
            "note": "데이터랩은 요청 한 번에 검색어 그룹 5개까지 받아, 앞 5개 그룹으로 받았습니다."}


def main():
    started = now_kst()
    args = sys.argv[1:]
    backfill = 0
    if "--backfill" in args:
        i = args.index("--backfill")
        backfill = int(args[i + 1]) if (i + 1 < len(args) and args[i + 1].isdigit()) else 3
    do_dates = "--dates" in args
    status_path = DATA / "update_status.json"
    # 실패해도 ‘마지막 성공 시각’을 잃지 않도록 이전 기록을 먼저 읽어 둔다.
    prev_status = {}
    if status_path.exists():
        try:
            prev_status = json.loads(status_path.read_text(encoding="utf-8")) or {}
        except Exception:  # noqa: BLE001
            prev_status = {}
    prev_success = (prev_status.get("last_success_at") or prev_status.get("last_success")
                    or (prev_status.get("at") if prev_status.get("ok") is True else "") or "")
    try:
        for k in ("NAVER_CLIENT_ID", "NAVER_CLIENT_SECRET"):
            if not os.environ.get(k):
                raise RuntimeError(f"환경변수 {k}가 없습니다 (GitHub Secrets 확인)")
        items_doc = json.loads((DATA / "items.json").read_text(encoding="utf-8"))
        report = json.loads((DATA / "report.json").read_text(encoding="utf-8"))
        items = items_doc["items"]
        existing = set(i["l"].split("#")[0] for i in items)

        today = started.strftime("%Y-%m-%d")
        cutoff = (started - timedelta(days=LOOKBACK_DAYS)).strftime("%Y-%m-%d")
        new_items, err_n, calls, ok_calls = collect_naver(existing, cutoff)
        # 키 오류·네트워크 장애처럼 API가 한 번도 응답하지 않으면 '성공'으로 남기지 않는다.
        if calls and ok_calls == 0:
            raise RuntimeError("네이버 API가 한 번도 응답하지 않았습니다 — " + (err_n[0] if err_n else "응답 없음"))

        # 월별 뉴스 보완(1,000건 한도 우회): 끝난 달만, 최근 N개월
        back_items, back_err = [], []
        if backfill:
            months = []
            cur = (started.replace(day=1) - timedelta(days=1)).replace(day=1)
            for _ in range(backfill):
                months.append(cur.strftime("%Y-%m"))
                cur = (cur - timedelta(days=1)).replace(day=1)
            months = [m for m in months if m >= report["meta"]["range"]["start"][:7]]
            new_items2, back_err = collect_news_web_months(sorted(months), existing)
            new_items.extend(new_items2)
            back_items = new_items2

        vid_ids = set(v["id"] for v in report.get("videos") or [])
        new_vids, err_y = collect_youtube(vid_ids, cutoff)
        errs = err_n + err_y

        # 트렌드 전체 재수집(정규화 기준 유지)
        trend = report.get("trend") or {}
        try:
            rng = report["meta"]["range"]
            trend = fetch_trend(rng["start"], today)
        except Exception as e:  # noqa: BLE001
            errs.append(f"datalab: {e}")

        items.extend(new_items)
        items.sort(key=lambda x: (x.get("d") or "", x.get("id") or ""), reverse=True)
        report.setdefault("videos", [])
        report["videos"] = sorted(report["videos"] + new_vids, key=lambda v: v.get("d") or "", reverse=True)

        # 집계 갱신
        col = report.setdefault("collection", {})
        meta = report["meta"]
        src_count = {}
        for it in items:
            src_count[it["src"]] = src_count.get(it["src"], 0) + 1
        # 사업별 집계는 수동 전체 재구성(build_year.py)과 같은 규칙을 쓴다:
        # 상위·영역은 하위 세부 사업 문서의 합집합(descendants)이다. 문서의 prog 태그만 세면 음악·미술 같은 영역이 0이 된다.
        for p in report["programs"]:
            ds = C.descendants(p["id"])
            arr = [it for it in items if ds & set(it.get("prog") or [])]
            p.update({
                "count": len(arr),
                "dated": sum(1 for it in arr if it.get("d")),
                "nodate": sum(1 for it in arr if not it.get("d")),
                "ext_dated": sum(1 for it in arr if not it.get("own") and it.get("d")),
                "own_dated": sum(1 for it in arr if it.get("own") and it.get("d")),
                "nodate_ext": sum(1 for it in arr if not it.get("own") and not it.get("d")),
                "nodate_own": sum(1 for it in arr if it.get("own") and not it.get("d")),
            })
        ext = sum(1 for i in items if not i.get("own"))
        own = sum(1 for i in items if i.get("own"))
        ext_dated = sum(1 for i in items if not i.get("own") and i.get("d"))
        meta["dataset_total"] = len(items)
        meta["ext_total"] = ext
        meta["own_total"] = own
        meta["generated_at"] = started.strftime("%Y-%m-%d %H:%M")
        meta["data_updated"] = today
        meta["range"]["end"] = max(meta["range"]["end"], today)
        col["ext_total"] = ext
        col["ext_dated"] = ext_dated
        col["ext_nodate"] = ext - ext_dated
        col["own_relevant"] = own
        col["in_dataset"] = {k: src_count.get(k, 0) for k in (col.get("in_dataset") or src_count)}
        col["collected_total"] = (len(items) + int(col.get("none") or 0) + int(col.get("regional") or 0)
                                 + int(col.get("own_excluded") or 0) + int(col.get("personal_excluded") or 0))
        if trend.get("ok"):
            report["trend"] = trend
        col.setdefault("runs", [])
        col["runs"] = ([{
            "at": started.strftime("%Y-%m-%d %H:%M"),
            "mode": "자동 수집",
            "added": len(new_items) + len(new_vids),
            "total": len(items),
            "ok": True,
            "note": f"API 호출 {calls}회" + (f" · 경고 {len(errs)}건" if errs else ""),
        }] + col["runs"])[:60]

        (DATA / "items.json").write_text(json.dumps({"items": items}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        dates_added = 0
        if do_dates:
            try:
                import subprocess
                r = subprocess.run([sys.executable, str(HERE / "fill_dates.py"), "400"],
                                   capture_output=True, text=True, timeout=1500)
                print(r.stdout[-400:])
                mm = re.search(r"새로 날짜를 넣은 문서 (\d+)건", r.stdout or "")
                dates_added = int(mm.group(1)) if mm else 0
            except Exception as e:  # noqa: BLE001
                print("fill_dates 실패:", e)
        # 화면의 수집 상태 안내문(meta.auto_update)도 자동 수집 기준으로 맞춘다.
        # 이 값을 그대로 두면 '비밀 설정을 넣고 한 번 실행하기 전까지는 수동으로 표시합니다' 같은 옛 안내가 계속 보인다.
        meta.update({"auto_update": {
            **(meta.get("auto_update") or {}),
            "enabled": True,
            "status": "auto",
            "last_mode": "자동 수집",
            "last_success": started.strftime("%Y-%m-%d %H:%M"),
            "last_added": len(new_items) + len(new_vids),
            "collector": "search-insight/scripts/collect_update.py",
            "workflow": ".github/workflows/update-search-insight.yml",
            "note": "자동 수집이 켜져 있습니다. 매일 07:00(KST)에 네이버·유튜브에서 새 문서를 모아 이 화면의 숫자를 갱신합니다.",
        }})
        # 화면이 읽는 파일이라 압축해 쓴다(줄바꿈만 늘려 파일이 1.5배로 커지면 첫 로딩이 느려진다).
        (DATA / "report.json").write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        status = {"ok": True, "status": "success", "at": started.strftime("%Y-%m-%d %H:%M"),
                  "last_success_at": started.strftime("%Y-%m-%d %H:%M"),
                  "added": len(new_items),
                  "added_dates": dates_added, "added_news": len(back_items), "added_videos": len(new_vids),
                  "total": len(items), "mode": "자동 수집" + (" + 월별 뉴스 보완" if backfill else ""),
                  "auto": True, "warnings": errs}
        status_path.write_text(json.dumps(status, ensure_ascii=False, indent=1), encoding="utf-8")
        print(json.dumps(status, ensure_ascii=False))
        return 0
    except Exception as e:  # noqa: BLE001
        # 실패: 데이터 파일은 건드리지 않고, 실패 사실과 마지막 성공 시각만 남긴다.
        status = {"ok": False, "status": "failed", "at": started.strftime("%Y-%m-%d %H:%M"),
                  "last_success_at": prev_success,
                  "added": 0, "added_dates": 0, "added_news": 0, "added_videos": 0,
                  "total": prev_status.get("total", 0),
                  "mode": "자동 수집(실패)", "auto": True,
                  "error": str(e), "warnings": [],
                  "note": "수집에 실패해 이전 데이터를 그대로 표시합니다."}
        try:
            status_path.write_text(json.dumps(status, ensure_ascii=False, indent=1), encoding="utf-8")
        except Exception:  # noqa: BLE001
            pass
        print("ERROR:", e, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
