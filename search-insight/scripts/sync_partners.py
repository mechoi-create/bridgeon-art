#!/usr/bin/env python3
"""협력 확인 기관 목록을 한 곳에서 report.json으로 옮긴다.

협력 확인 기관은 `scripts/classify.py`의 `CONFIRMED_PARTNERS` 목록 한 곳에서만 관리한다.
이 스크립트를 실행하면 `data/report.json`의
  · `meta.confirmed_partners` (화면·보고서가 읽는 단일 진실 원천)
  · `orgs[].confirmed` (같은 값의 사본 — 예전 화면·스크립트 호환용)
이 목록과 같은 값으로 맞춰진다. 화면 코드(app.js·report.js)는 report.json의 목록만 읽으므로
기관을 추가·변경할 때 HTML/JS를 고칠 필요가 없다.

사용:
    python3 scripts/sync_partners.py            # 반영
    python3 scripts/sync_partners.py --check    # 반영하지 않고 어긋난 곳만 확인(종료코드 1)
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import classify as C  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"


def main() -> int:
    check_only = "--check" in sys.argv
    path = DATA / "report.json"
    report = json.loads(path.read_text(encoding="utf-8"))
    wanted = list(dict.fromkeys(C.CONFIRMED_PARTNERS))  # 순서 유지·중복 제거

    orgs = report.get("orgs") or []
    names = {o.get("name") for o in orgs}
    missing = [n for n in wanted if n not in names]
    if missing:
        print("기관 사전(ORGS)에 없는 이름: " + ", ".join(missing))
        print("scripts/classify.py의 ORGS에 먼저 등록해 주세요.")
        return 2

    changes = []
    meta = report.setdefault("meta", {})
    if meta.get("confirmed_partners") != wanted:
        changes.append("meta.confirmed_partners: %s → %s" % (meta.get("confirmed_partners"), wanted))
        meta["confirmed_partners"] = wanted
    for o in orgs:
        want = 1 if o.get("name") in wanted else 0
        if o.get("confirmed") != want:
            changes.append("orgs[%s].confirmed: %s → %s" % (o.get("name"), o.get("confirmed"), want))
            o["confirmed"] = want

    print("협력 확인 %d곳: %s" % (len(wanted), ", ".join(wanted)))
    if not changes:
        print("이미 report.json과 같습니다.")
        return 0
    for c in changes:
        print("· " + c)
    if check_only:
        return 1
    path.write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("data/report.json 를 갱신했습니다.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
