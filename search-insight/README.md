# 밀알문화예술센터 Search Insight

온라인 언급·검색 트렌드·사업별 성과·외부 반응을 한 화면에서 보는 정적 대시보드입니다.
GitHub Pages에서 그대로 동작합니다. 데이터는 **수동 수집**으로 갱신합니다(자동 수집은 아직 실행하지 않았습니다).

- 주소: https://mechoi-create.github.io/bridgeon-art/search-insight/
- 검색 노출 방지: `noindex,nofollow` (내부 공유용)
- API 키는 저장소·HTML·JS·JSON 어디에도 없습니다. GitHub Secrets로만 씁니다.

## 파일 구성

```
search-insight/
  index.html                 화면 껍데기(메뉴·필터·본문 영역)
  assets/app.css             디자인(화이트+딥그린), 인쇄용 CSS 포함
  assets/app.js              화면 9개 메뉴, 기간 필터, 차트, 목록, CSV
  assets/report.js           성과보고서(월·분기·연·사업별) · 데이터 관리 화면
  data/report.json           메타·규칙·수집 이력·트렌드·유튜브·사업/기관 사전
  data/items.json            문서 1건 단위 레코드(제목·요약·날짜·링크·태그)
  data/update_status.json    마지막 수집의 성공/실패 기록
  scripts/config.json        검색 키워드·비교 키워드·수집 범위
  scripts/classify.py        분류 규칙(외부/자체, 사업 9분류, 채널 7분류, 기관 사전, 이슈 묶음, 유튜브 필터)
  scripts/collect_update.py  증분 수집 스크립트(API 호출·중복 제거·집계 갱신)
```

## 집계 기준(요약)

- **대표 숫자**: 조회 기간 안의 **날짜가 확인된 문서만** 셀니다. 날짜 없는 문서(웹문서·카페글)는 `기간 미확인(참고)`로 따로 표시하고 합계에 넣지 않습니다. 화면의 ‘날짜 없음 문서 포함’ 체크박스는 기본 OFF이고, 켜면 **목록에만** 기간 미확인 문서를 덧붙입니다.
- **외부 언급**: 제목·요약에 `밀알문화예술센터`·`밀알복지재단 문화예술센터` 또는 `브릿지온`이 직접 나오는 문서.
- **자체 홍보**: `miral.org`, 공식 네이버 블로그(`miralorg`), 자체 유튜브 채널, 재단 운영 카페. **자체 홍보 비율의 분모는 ‘외부 언급 + 자체 홍보’**입니다.
- **제외**: 전남·평안·의정부 등 다른 지역 `밀알` 법인, `굿윌스토어`, 센터와 무관한 문서.
- **중복**: 원문 URL 기준 제거. 이슈 수는 행사 단위로 묶어 셈(문서 수와 다름).
- **채널 7분류**: 언론보도·외부 기관 게시물·협력기업 게시물·일반인 블로그 및 후기·관람객 반응·재단 자체 홍보·유튜브 영상. (긍정·중립·부정·판단 보류 ‘반응 4단계’는 2026-12-15 제거했습니다.)
- **유튜브**: 외부 언급 또는 센터 관련 자체 채널 영상만 표시합니다. 센터와 무관한 영상은 숫자·목록에서 제외하며, 첫 화면 KPI·유튜브 메뉴·성과보고서가 같은 목록을 씁니다.
- **수집 한계**: 검색어당 최대 1,000건. 전체가 아닌 표본.

## 유지관리

### 검색 키워드 바꾸기
`scripts/config.json`의 `keywords`, `trend_groups`, `youtube.queries`를 고쳐 커밋합니다.
다음 수집부터 적용되며, 과거 문서는 삭제되지 않습니다.

### 사업 분류·제외 기준 바꾸기
`scripts/classify.py`의 `PROGRAMS`, `ORGS`, `ISSUES`, `OWN_*`, `REGIONAL`, `EXCLUDE_WORDS`를 고칩니다.
이미 저장된 문서의 태그는 자동으로 다시 계산되지 않으므로, 태그를 다시 붙이려면
`data/items.json`을 기준으로 재분류 작업이 필요합니다(초기 빌드 스크립트 참고).

### 화면(CSS·JS)을 고쳤을 때
GitHub Pages는 파일을 약 10분 캐시합니다. `assets/app.css`·`app.js`·`report.js`를 고치면
`index.html`의 `?v=3.1.2` 같은 버전 값을 올려 커밋하세요. 그래야 방문자에게 새 파일이 바로 보입니다.

### API 키(Secrets)
저장소 **Settings → Secrets and variables → Actions**에 아래 3개를 등록합니다.

| 이름 | 발급처 |
| --- | --- |
| `NAVER_CLIENT_ID` | developers.naver.com 애플리케이션 등록 |
| `NAVER_CLIENT_SECRET` | 위와 동일 |
| `YOUTUBE_API_KEY` | Google Cloud Console → YouTube Data API v3 |

값은 저장소 파일에 절대 넣지 않습니다.

### 수동 실행
현재 데이터는 **수동 수집**입니다. 자동 수집을 켠 뒤에는 Actions 탭 → `Search Insight 자동 수집` → **Run workflow**로 직접 돌릴 수 있습니다.
실행 후 `data/update_status.json`에서 결과를 확인합니다.

### 실패했을 때
스크립트가 실패하면 `data/items.json`·`data/report.json`을 쓰지 않고 종료하므로 **이전 데이터가 유지**됩니다.
`update_status.json`에 오류가 남고 Actions 실행이 빨간색으로 표시됩니다.
사이트의 ‘데이터 관리’ 화면에서 최근 정상 수집일을 확인할 수 있습니다.

## 화면에서 수정하지 않는 이유

GitHub Pages는 정적 호스팅이라 서버 인증·저장 기능이 없습니다. 그래서 사이트 안에는
비밀번호 입력창 같은 가짜 보안을 두지 않았고, 키워드·분류 수정은 저장소(위 절차)에서 합니다.
화면에서 직접 수정·재수집이 필요해지면 인증을 갖춘 별도 백엔드(또는 GitHub API를 쓰는 관리자 앱)를 붙여야 합니다.
