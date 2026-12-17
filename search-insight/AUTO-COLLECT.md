# Search Insight 자동 수집 설치 안내

매일 03:10(KST)에 네이버·유튜브에서 새 문서를 모아 `data/`를 갱신하는 GitHub Actions 설정입니다.
**한 번만 등록하면** 그 뒤로는 사람이 손대지 않아도 됩니다.

- 워크플로 파일: `.github/workflows/update-search-insight.yml` (이 폴더의 상위 저장소 기준)
- 수집 프로그램: `scripts/collect_update.py`
- 결과 파일: `data/update_status.json` → 사이트 맨 위(실패 시) · 모든 화면 맨 아래 · 데이터 관리 화면에 표시

## 1. Secrets(비밀 키) 3개 등록

저장소 `mechoi-create/bridgeon-art` → **Settings → Secrets and variables → Actions → New repository secret**

| 이름 | 값 | 발급처 |
|---|---|---|
| `NAVER_CLIENT_ID` | 네이버 API HUB(NCP) API 키 ID | https://www.ncloud.com → AI·NAVER API → Search |
| `NAVER_CLIENT_SECRET` | 네이버 API HUB(NCP) API 키 | 위와 같음 |
| `YOUTUBE_API_KEY` | YouTube Data API v3 키 | https://console.cloud.google.com → API 및 서비스 → 사용자 인증 정보 |

- 키 값은 **저장소 파일(HTML·JS·JSON·코드)에 절대 넣지 않습니다.** 워크플로가 실행될 때만 환경변수로 전달됩니다.
- 예전에 채팅으로 키를 주고받았다면 네이버 API HUB에서 **재발급**하는 편이 안전합니다.
- 네이버 개발자센터(openapi.naver.com) 키를 쓰는 경우에는 워크플로의 `NAVER_API_MODE: apihub` 를 `developers` 로 바꿉니다.

## 2. 워크플로 파일 등록

`.github/workflows/update-search-insight.yml` 을 저장소에 올립니다.

```bash
git add .github/workflows/update-search-insight.yml
git commit -m "Search Insight 자동 수집 워크플로 등록"
git push
```

- Pickle의 GitHub 연결 토큰에 `workflows` 권한이 없으면 이 push만 거절됩니다(오류: `refusing to allow a GitHub App to create or update workflow`).
  그때는 GitHub 웹에서 **Add file → Create new file** 로 `.github/workflows/update-search-insight.yml` 을 만들어
  `downloads/update-search-insight.yml` 내용을 그대로 붙여 넣고 Commit 하면 됩니다.
- 이미 파일이 있다면 **Actions 탭 → Search Insight 자동 수집 → Run workflow** 로 한 번 손으로 실행해 봅니다.

## 3. 첫 실행 확인

1. **Actions 탭**에서 실행이 초록색(성공)인지 확인합니다.
2. **데이터 관리 화면**(`#/data`)의 `수집 방식·업데이트 상태` 표에서 `마지막 실행 결과`가 `성공 · 자동 수집 · 새 문서 N건`으로 바뀌었는지 봅니다.
3. 모든 화면 **맨 아래 꼬리말**이 `수집 방식 자동 수집 · 신규 N건`으로 바뀌었는지 봅니다.

## 4. 실패했을 때 화면

- 실행이 실패하면 워크플로가 `update_status.json` 에 `status: "failed"`, `last_success_at`(마지막 성공 시각)을 남기고 그대로 커밋합니다.
- 사이트는 이 파일을 읽어 **맨 위에 빨간 경고 띠**(`수집 실패 · 마지막 성공 …`)를 띄우고, 상단 배지도 `실패`로 바뀝니다.
- 데이터 파일은 건드리지 않으므로 화면 숫자는 마지막 성공 때 그대로입니다.

## 5. 수동 수집 (지금처럼)

자동을 켜기 전에도 지금까지처럼 손으로 돌릴 수 있습니다.

```bash
NAVER_CLIENT_ID=... NAVER_CLIENT_SECRET=... YOUTUBE_API_KEY=... \
  python search-insight/scripts/collect_update.py            # 최근 7일 증분
NAVER_CLIENT_ID=... NAVER_CLIENT_SECRET=... \
  python search-insight/scripts/collect_update.py --backfill 1 --dates   # 뉴스 월별 보완 + 날짜 확인
```
