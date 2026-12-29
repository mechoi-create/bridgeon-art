# 2027 하나 아트 ON 교육일지 · 지급증 온라인 제출

**주소**: https://mechoi-create.github.io/bridgeon-art/hana-art-on/edu-log/
**파일**: `hana-art-on/edu-log/index.html` (단일 HTML — 빌드·설치 없음)
**기준 양식**: 2026 KAC 아트라운지 교육일지 원스톱 취합 시스템의 화면 구성을 2027 「하나 아트 ON」에 맞춰 옮김
(미술전문교육 15명 · 1인당 월 800,000원 · 2027년 2월분~12월분, 11개월)

> ⚠ 이 페이지는 `<meta name="robots" content="noindex, nofollow">`로 검색 노출을 막아 둔 내부용 페이지입니다.
> 지금은 **데모/로컬 저장 모드**로, 제출 내용이 그 브라우저의 `localStorage`에만 저장됩니다.

## 화면 구성

1. **헤더** — `M` 로고, 배지(사회복지법인 밀알복지재단 · 2027 하나 아트 ON · 데모/로컬 저장 모드 ↔ 클라우드 실시간 연동), 제목, 화면 전환(강사 제출 화면 / 🔒 담당자 모드 + `0/15` 카운트)
2. **배너** — 안내 문구 + 제출 대상 월(2027년 2월분~12월분, 11개월)
3. **1. 강사 및 담당 작가 선택** — 강사/소속 기관 드롭다운(예시 6개 기관 · 작가 합계 15명 + `직접 입력`), 작가 드롭다운(강사별 필터링), 교육장소, 교육 기간·요일/시간
4. **2. 주차별 교육일지 내용 작성** — 1~4주차 + `+ 5주차 추가`, 차후 계획, 작품활동 사진 2~3장(최대 3장, JPG·PNG, 긴 변 1,200px·JPEG 0.8 자동 축소, 캡션·삭제, 드래그앤드롭)
5. **3. 교육비 지급증 확인 및 전자서명** — `지급증 원본 양식 보기` 모달(A4), 요약 카드(지급 대상월·성명·산출내역 `800,000원 × N명`·청구액·입금계좌·작성일자=해당 월 말일 자동계산), 지급증 정보 접이식 수정(성명·대표자명·사업자번호·주소·계좌·지급 대상 작가 수), 캔버스 전자서명(마우스·터치), 최종 제출
6. **제출 완료 카드** — 접수번호, `교육일지 양식(A4 인쇄/PDF)`, `교육비 지급증(A4 인쇄/PDF)`, `추가 작성`
7. **담당자 모드** — PIN(기본 `2027`, 데모 안내 표시), KPI(제출 건수 X/15 · 미제출 건수 · 당월 청구 합계), 미제출 작가 목록, 월 선택·이름 검색, 제출 표(교육일지 PDF · 지급증 PDF · 삭제), CSV 다운로드(UTF-8 BOM), 설정 안내

작성 중인 초안은 `localStorage`(`hanaEduLog.v1.draft`)에 자동 저장되고, 제출하면 지워집니다.

## CONFIG — 파일 맨 위 `index.html` `<script>` 안

```js
const CONFIG = {
  API_ENDPOINT: "",        // ⬅ Apps Script /exec 주소. 비우면 로컬 데모 모드
  ADMIN_PIN: "2027",       // ⚠ 데모 기본 PIN — 외부 공유 전 반드시 변경
  PROJECT_TITLE: "2027 하나 아트 ON",
  PROGRAM_NAME: "2027 하나 아트 ON 성인 발달장애인 미술전문교육",
  FOUNDATION: "사회복지법인 밀알복지재단",
  CONTACT: "밀알복지재단 문화예술센터 최미은 간사 · 02-6411-3718",
  CONFIRMER: "최미은 (밀알복지재단 문화예술센터)",
  UNIT_PRICE: 800000,      // 1인당 월 800,000원 (강사비 50만 + 재료·출품비 30만)
  TARGET_ARTISTS: 15,
  MONTHS: ["2027-02", … , "2027-12"],
  MAX_PHOTOS: 3,
  PHOTO_MAX_EDGE: 1200, PHOTO_QUALITY: 0.8,
  AIM_TEXT: "…", METHOD_TEXT: "…",   // 교육일지 인쇄물의 목적·진행방법 문구
  INSTRUCTORS: [ … ]
};
```

### 1) 실제 15명 명단으로 바꾸기 (`CONFIG.INSTRUCTORS`)

지금은 모두 `[예시]` 자리표시자입니다(기관 6곳 × 작가 3·3·3·2·2·2 = 15명). 실제 명단이 확정되면 배열만 교체하세요.

```js
{
  id: "gijang-01",                                    // 고유 id
  label: "○○복지관 (김○○ 강사)",                      // '강사명 / 소속 기관' 드롭다운 표시
  teacher: "김○○",                                    // 담당강사 (교육일지의 진행자·담당강사)
  artists: ["작가1", "작가2", "작가3"],                 // 이 강사가 담당하는 작가 명단
  receipt: {                                          // 지급증 정보 (비우면 '[입력 예정]'으로 인쇄)
    name: "○○복지관", ceo: "김○○",
    regNo: "123-45-67890", address: "…", account: "○○은행 000-000-000000 (예금주: …)"
  }
}
```

- 강사별 작가 목록이 작가 드롭다운에 그대로 나옵니다(`직접 입력` 옵션도 있음).
- 지급증의 `담당 작가수`·`산출내역`은 기본 `1명 × 800,000원`(선택한 작가 1명 기준)이고,
  접이식 `지급증 정보 확인·수정`의 **지급 대상 작가 수(명)** 로 바꾸면 `800,000원 × N명`으로 자동 계산됩니다.
- `TARGET_ARTISTS: 15`는 헤더 카운트(`X/15`)와 담당자 KPI의 분모입니다.

### 2) 담당자 PIN
`ADMIN_PIN`을 실제 값으로 바꾸세요. 값이 `2027`이 아닐 때는 PIN 모달의 데모 안내 문구가 자동으로 숨겨집니다.
담당자 모드 해제 상태는 탭을 닫을 때까지 `sessionStorage`에만 유지됩니다.

### 3) 인쇄 / PDF
지급증·교육일지 모달의 **[🖨️ 인쇄 / PDF 저장]** → 브라우저 인쇄 대화상자에서 ‘PDF로 저장’.
`@page A4` 기준으로 지급증은 1쪽, 교육일지는 본문 1쪽 + 작품활동사진 1쪽(사진이 있을 때)으로 인쇄됩니다.

## 서버 연동 (Google Sheets · Drive)

### 저장 위치
| 모드 | 저장 |
| --- | --- |
| `API_ENDPOINT` 비어 있음 (데모) | 브라우저 `localStorage` — `hanaEduLog.v1.submissions`, `hanaEduLog.v1.draft` |
| `API_ENDPOINT` 설정 | 제출 시 POST → Apps Script가 시트·드라이브 저장, 담당자 화면은 GET `?action=list&month=YYYY-MM` (실패 시 로컬 캐시 표시) |

### 기존 자산 (이 작업에서는 **건드리지 않았습니다**)
- 기존 웹 앱: `https://script.google.com/macros/s/AKfycbxGQ-Mbui0EmOe9OOe7uHOgWHL9BQ2hPrMLyVJko0CJnbl6HwlxlM0kZ42Q4n-t7SgZfQ/exec`
- 시트: `1jkBmni11AlfxJaI1Yc7GByL-ULy-f56OugfNG-_4XsM` (`설정` / `제출현황` 29열 / `월별요약` / `강사별 현황`)
- 드라이브 사진·PDF 폴더: `교육일지/2027/{년월}/…` (상위 `12HMcBiXRKtdW7KRahosOg5CoN6RRFXuk`)

⚠ **그대로는 연결되지 않습니다.** 기존 프로젝트는 ① GET = HtmlService 페이지(`edu-log-page.html`) 반환,
② POST = 2026 KAC 서식(`fields.weeks[{content,hours}]`, `images[{data,mime,caption}]` 최대 6장) 기준이라
이 정적 페이지가 보내는 JSON(`schema: "hana-edu-log-v1"`)과 모양이 다릅니다.

### 연결 방법 (택 1)
**A. 기존 프로젝트에 분기 추가 (권장 — 시트·드라이브·URL 그대로)**
`doPost`/`doGet` 맨 앞에 `schema === 'hana-edu-log-v1'` 분기를 넣고 새 배포(같은 URL 유지: 배포 관리 → 수정 → 새 버전)합니다.
이 페이지가 보내는 페이로드:

```jsonc
// POST  (Content-Type: text/plain;charset=utf-8)
{
  "action": "saveLog",
  "schema": "hana-edu-log-v1",
  "fields": {
    "month": "2027-02", "project": "2027 하나 아트 ON",
    "program": "2027 하나 아트 ON 성인 발달장애인 미술전문교육",
    "org": "○○복지관 (김○○ 강사)", "teacher": "김○○", "artist": "작가1",
    "place": "…", "schedule": "매주 화, 목 14:00~17:00",
    "weeks": [{ "week": 1, "content": "… (6시간)" }, …],
    "summary": "차후 계획 …",
    "receipt": { "name": "○○복지관", "ceo": "김○○", "regNo": "…", "address": "…", "account": "…", "count": 1 },
    "count": 1, "unitPrice": 800000, "amount": 800000, "monthEnd": "2027년 2월 28일"
  },
  "images": [{ "name": "photo1.jpg", "mime": "image/jpeg", "data": "base64…", "caption": "2주차 채색 작업" }],  // 최대 3장
  "signature": "data:image/png;base64,…",
  "record": { …전체 제출 레코드(위 내용 + createdAt·photos dataUrl 포함)… }
}
// 응답: { "ok": true, "id": "EDU-202702-0001", "pdfUrl": "…" }   (ok:false면 화면에 오류 표시)
// GET   ?action=list&month=2027-02  →  [ {제출 레코드}, … ]  또는  { items: [...] }
```

**B. 새 Apps Script 웹 앱 배포** — 위 스키마를 받아 `제출현황` 시트(또는 새 탭)에 기록하고
사진을 `교육일지/2027/{년월}/{강사}_{작가}_사진`에, PDF가 필요하면 `Utilities.newBlob(html,'text/html').getAs('application/pdf')`로
지급증·교육일지를 만들어 같은 폴더에 저장합니다. 그 `/exec` 주소를 `CONFIG.API_ENDPOINT`에 넣으면 끝.

> 저장 시 주의: 기존 `Code.gs`와 같이 `년월` 셀은 글자 서식(`setNumberFormat('@')`)으로 써야 `COUNTIF` 집계가 맞습니다.
> 클라이언트는 `fetch(..., { method:'POST', redirect:'follow', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload) })`로 보냅니다.

## 검증 (2026-12-29 로컬 Playwright, Chromium)
`scripts/verify_hana_edu_log.py` — 데스크톱 1440×900 · 모바일 390×844, **90개 검사 전부 PASS**

- 콘솔 에러 0, 두 화면 모두 가로 넘침 0 (`scrollWidth == innerWidth`)
- 지급증 모달: `2027년 2월 28일`(2월 말일), `1인당 월 800,000원 × 1명 = 금 800,000원`, `일금 800,000원정 (₩800,000)`,
  월 변경 시 말일 자동 계산(4월 30일 · 12월 31일 · 2월 28일)
- 청구 인원 2명 → `₩1,600,000` 자동 계산, 1명 복귀 → `₩800,000`
- 사진 2장 첨부/캡션/3장 제한/삭제, 전자서명 스트로크(안내문 숨김·dataURL 생성)
- 제출 → 확인 카드, 헤더 카운트 `0/15 → 1/15`, 접수번호 `EDU-YYYYMMDD-0001`
- 제출 후 지급증 모달에 전자서명 이미지 삽입 / 교육일지 양식 2쪽(본문+사진 2장·캡션)
- 담당자 모드: 틀린 PIN 오류, PIN `2027` 통과, KPI `1 / 15` · 미제출 `14` · 합계 `₩800,000`, 표 1행, 검색·월 필터, CSV(UTF-8 BOM, 2줄), 삭제 후 `0/15`
- 인쇄(A4 PDF 실물 생성): 지급증 1쪽 · 교육일지 2쪽 (pypdf로 페이지 수·텍스트 확인)
- 산출물: `downloads/hana-edu-log-261229/`
  - `desktop-1440-form.png`, `desktop-1440-receipt-modal.png`, `mobile-390-form.png`, `desktop-1440-admin.png` (요청 4종)
  - 추가: `desktop-1440-form-filled.png`, `desktop-1440-confirm.png`, `desktop-1440-receipt-modal-filled.png`,
    `desktop-1440-log-modal.png`, `desktop-1440-admin-full.png`, `mobile-390-*.png`, `desktop-1440-print-receipt.pdf`, `desktop-1440-print-log.pdf`

## 남은 일 (사용자 확인 후)
1. 실제 15명 명단·기관·강사·지급증 정보(사업자번호·주소·계좌)를 `CONFIG.INSTRUCTORS`에 입력
2. `CONFIG.ADMIN_PIN`을 데모 기본값 `2027`에서 변경
3. Apps Script에 `hana-edu-log-v1` 분기(또는 새 웹 앱) 추가 후 `CONFIG.API_ENDPOINT`에 `/exec` 주소 입력 → 커밋·푸시하면 상태 배지가 `클라우드 실시간 연동`으로 바뀜
4. (선택) 강사별 안내 링크·QR 배포
