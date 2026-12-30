# 2027 하나 아트 ON · 레지던시 QR 출석부

**주소**: https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/
**파일**: `hana-art-on/residency-checkin/index.html` (단일 HTML — 빌드·설치 없음), `qr-checkin.png` (같은 주소의 QR 정적 PNG), `README.md`
**대상**: 2027 「하나 아트 ON」 레지던시 창작공간 — 압구정 조형연구원 2층(람 조형연구소, 서울 강남구 압구정로28길 22-9 · 압구정역 4번 출구 도보 5분), 2027년 2~12월 평일 10:00~16:00 자유 이용(지각 없음), 참여작가 **8명**
**이용 기준(확정)**: 1회 **최소 2시간(120분) 이상** 이용 시 출석 1일 인정 · **주 3일 이상 · 월 12일 이상 · 월 30시간 이상** (`CONFIG.MIN_STAY_MIN = 120`, `WEEKLY_MIN_DAYS = 3`, `MONTHLY_MIN_DAYS = 12`, `MONTHLY_MIN_HOURS = 30`)

> ⚠ `<meta name="robots" content="noindex, nofollow">` — 검색 노출을 막아 둔 내부용 페이지입니다.
> **리얼(실제 운영) 모드**입니다. 작가·보호자의 입실·퇴실과 선생님 월간 보고가 Google 시트에 자동 저장됩니다.
> 참여작가는 아직 선발 전이라 `CONFIG.ARTISTS`는 `작가 1` ~ `작가 8` 자리표시자입니다(선발 후 배열만 교체).

## 역할별 3단계 PIN

| 역할 | PIN | 할 수 있는 것 |
| --- | --- | --- |
| 작가·보호자 (기본 QR 화면) | 없음 | 이름 카드 → **입실하기 / 퇴실하기** 버튼만. 사진 업로드 UI 없음, `빠른 연결` 없음. 최근 **5분 이내**에 누른 입실·퇴실은 `↩ 방금 누른 체크 되돌리기`로 본인이 되돌릴 수 있음. |
| 현장 담당 선생님 | `2027` | 상단 `📷 선생님 월간 보고` → 월(2027-02 ~ 2027-12) 선택 → 작업 사진 최대 3장(브라우저 리사이즈) + `이달의 주요 활동` 메모 저장. **출석 수정·삭제, CSV/JSON, QR 포스터, 빠른 연결 없음.** |
| 담당자 (미은 간사) | `0715` | 오늘 현황·수정/초기화, 월별 출석부, CSV·JSON 백업, QR 포스터, 빠른 연결 4건 + 월별 화면의 **선생님 사진·활동 미리보기**, `🖨 A4 월별 출석부 + 사진 인쇄 / PDF`(1쪽 가로 출석부 + 2쪽 사진·활동 요약) |

- `2027`은 **선생님 전용 PIN** — 담당자 모드(`0715`)에서는 **거부**됩니다.
- `0715`도 선생님 월간 보고(`2027`)에서는 거부됩니다.

## 화면 구성

1. **출석 체크 (기본 탭 · QR 랜딩 화면)**
   - 상단: `2027 하나 아트 ON · 레지던시 출석부`, 장소·운영시간(`압구정 조형연구원 2층 · 평일 10:00~16:00 자유 이용`), 오늘 날짜·실시간 시계(작은 배지), 자유 이용 배지 두 개(`자유 이용 10:00~16:00` + `주 3일 · 월 12일 · 월 30시간 (1회 2시간+)`)
   - **작가 카드 8개** (모바일 2열 · 데스크톱 4열): 번호·이름·오늘 상태 배지(`미입실` / `작업 중 09:58` / `퇴실 완료 16:04` / `공결·휴가` / `병가` / `결석`), 태그(`조퇴`, 퇴실했는데 체류 2시간 미만이면 연회색 `2시간 미만`)
   - 카드를 탭하면 확인 패널이 열림 (담당자 모드 없이 기본 화면에서 바로 보임):
     - **본인 달성 현황 3칸**(현재 상태 안내 아래 · 입실/퇴실 버튼 위): `이번 주 X/3일` · `이번 달 일수 X/12일` · `이번 달 시간 X.X/30시간` — 달성 시 초록 `✓`, 탭한 작가 1명의 숫자만 표시, 담당자 모드와 같은 계산 함수(`weekRecognizedCount`·`monthRecognizedCount`·`monthStayMinutes`)로 산출. 캡션 `※ 1회 2시간 이상 인정 · 오늘 이용 시간은 퇴실 후 합산`
     - **입실하기** 큰 초록 버튼 — 누른 시각 자동 기록. `10:00~16:00` 자유 이용이라 입실 시각과 상관없이 모두 정상 출석으로 처리됩니다(지각·정시 구분 없음).
     - **퇴실하기** 큰 파란 버튼 — 입실 후 활성화, 당일 체류시간 자동 계산. 입실·퇴실이 모두 있고 **체류 2시간(120분) 이상**이면 그날이 **인정일(`O`)** 이고, 2시간 미만이면 `2시간 미만(인정일 제외)`으로 표시되며 인정일·주 3일 달성에서 빠집니다(실제 체류시간은 월 시간에 합산).
     - ~~사유·메모(선택)~~ — 작가·보호자 체크인 모달을 간단하게 하려고 **사유·메모 섹션(칩 4종 `본인 체크`·`보호자 대신 체크`·`병원·외출`·`조퇴` + 짧은 메모 입력칸)은 제거**했습니다(2026-12-30 v5). 새 체크인은 `reasons: []` · `note: ""`로 저장하고, 기존 시트 행을 고칠 때는 원래 사유·메모·체크 주체를 보존합니다. 사유·메모 입력은 담당자 모드 수정 모달에서만 합니다.
     - ~~사진 인증~~ — 작가·보호자 부담을 줄이려고 **체크인 모달의 사진 인증 UI는 제거**했습니다(사진은 선생님 월간 보고로).
     - **5분 되돌리기**: 가장 최근 액션(입실 또는 퇴실, `updatedAt` 기준) 후 5분(300초) 이내면 `↩ 방금 누른 체크 되돌리기` 버튼 + `4분 12초 남음` 표시.
       - 방금 입실 → `"방금 누른 입실을 취소할까요?"` → 오늘 입실 기록 삭제(미입실 복귀)
       - 방금 퇴실 → `"방금 누른 퇴실을 취소할까요?"` → 퇴실만 해제(작업 중 복귀, 입실 시각 유지)
       - 5분이 지나면 버튼이 사라지고 `5분이 지나서 수정이 필요하면 담당자(미은 간사님)께 말씀해 주세요.` 안내만 표시
       - 되돌리기도 시트에 즉시 반영(`delete` / `upsert`)
     - 체크 완료 시 큰 성공 피드백 → 3초 뒤 자동 닫힘 또는 `닫기`
     - **오늘 체크 취소**는 담당자 모드에서만 보이고, 한 번 더 누르면 지워지는 2단계 확인을 거칩니다.
2. **선생님 월간 보고 (`📷 선생님 월간 보고`, PIN `2027`)**
   - 보고할 월 선택(2027년 2월~12월, 기본 2027-02) → 그 달에 저장된 사진·활동 메모 불러오기
   - 작업 사진 최대 3장: 파일 선택(여러 장) → 브라우저에서 긴 변 `TEACHER_PHOTO_MAX_EDGE`(1200px)·JPEG `TEACHER_PHOTO_QUALITY`(0.78)로 리사이즈 → 미리보기 → ✕로 개별 삭제
   - `이달의 주요 활동` 메모(2~3줄, 최대 1200자)
   - `💾 이 달 보고 저장` → Apps Script `upsertMonthly` → 사진은 Google 드라이브 폴더에 업로드되고, 시트 `monthly_reports`에 한 줄 저장
3. **담당자 모드 (`🔒 담당자 모드`, PIN `0715`)**
   - **오늘 현황**: KPI(전체 작가 8 · 이용 중 · 귀가/퇴실 완료 · 이번 주 3일 달성 X/8명 · 미입실) + 오늘 표(입실·퇴실·체류시간·상태·**이번 주 인정일**(`X/3일`, 3일 이상은 초록 `✓`)·**이번 달 인정일**(`N/12일 ✓`)·**이번 달 시간**(`34.5/30h ✓`)·체크 주체·사유/메모) + `수정/추가` → 상태(정상 출석 / 병가 / 공결·사전연락 / 조퇴 / 결석)·입실·퇴실·체크 주체·메모 수정, 오늘 기록 초기화
   - **월별 출석부**: 2027년 2월~12월 선택, 작가 8명 × 평일(월~금) 매트릭스 — `O` 인정일(2시간+) · `미` 2시간 미만·미인정(퇴실 누락 포함) · `공` 공결·사전연락·병가 · `-` 미래 · `·` 오늘(미체크 또는 이용 중) · 빈칸 미이용. 오른쪽 집계 열: **`인정일(12일)`**(`14/12일 ✓`) · **`월 시간(30h)`**(`34.5/30h ✓`, 입실·퇴실이 기록된 날의 실제 체류시간 합계) · **`주 3일 달성`**(달성 주/전체 주 — 월요일 기준으로 이번 달에 포함된 주 중 인정일 3일 이상인 주 / 오늘까지 시작된 주). 기준: `평일 10:00~16:00 자유 이용 · 1회 2시간 이상 · 주 3일 / 월 12일 / 월 30시간`
     - 아래 `📷 선생님 월간 보고` 카드: 선택한 달의 선생님 사진(최대 3장)·활동 메모 미리보기(없으면 안내)
     - `🖨 A4 월별 출석부 + 사진 인쇄 / PDF` — **1쪽 A4 가로 출석부**(서명란 포함, `인정일(12일)`·`월 시간(30h)`·`주 3일 달성` 열) + **2쪽 A4 가로 사진·활동 요약**(사진 3칸 + 이달의 주요 활동)
   - **백업·내보내기 / 증빙**:
     - `월별 출석부 CSV 다운로드` (UTF-8 BOM — `인정일(일)`·`월 시간(분)`·`주 3일 달성 주`·`전체 주` 열), `오늘 출석 현황 CSV`(이번 주 인정일·주 3일 달성·이번 달 인정일·이번 달 시간(h) 열)
     - `JSON 백업 / 복원` (schema `hana-residency-checkin-v1`)
     - `📊 실제 Google 시트 열기 ↗` 버튼 (담당자 모드 안)
   - **QR 포스터**: `A4 포스터 인쇄 / PDF` — A4 세로 1장, QR은 외부 CDN 없이 파일에 내장(`QR_ROWS` → SVG), `⬇ QR PNG 내려받기`(900×900). 운영 시간 문구: `평일 10:00~16:00 · 주 3일/월 12일/월 30시간(1회 2시간 이상)`
   - **빠른 연결**: 모집 사이트 · 교육일지·지급증 · 회계·정산 · 업무 문구 생성기 (담당자 모드에서만 표시)
   - 리얼 모드(`DEMO:false`)에서는 `🧪 예시 데이터 체험` 카드(예시 채우기·데모 초기화)와 데모 배지가 **숨겨집니다**.

## CONFIG — 파일 `<script>` 맨 위

```js
const CONFIG = {
  API_ENDPOINT: "https://script.google.com/macros/s/AKfycbyKPHIEKYHg0xbUX46tds95TE7bj876mRfJ07qDBpzZZbtrJc8SR8JrK9st4xIzdCgS/exec",
  SCHEMA: "hana-residency-checkin-v1",
  ADMIN_PIN: "0715",                // 담당자(미은 간사) 전용 PIN
  TEACHER_PIN: "2027",              // 현장 선생님 전용 PIN (월간 보고 업로드)
  SHEET_URL: "https://docs.google.com/spreadsheets/d/15YnXESZ1fDIYdzYqdS21-eS1xsx_J37PyTHnBaapNHU/edit",
  OPEN_TIME: "10:00", CLOSE_TIME: "16:00",
  MIN_STAY_MIN: 120,                // 1회 출석 인정 — 2시간(120분) 이상 체류
  WEEKLY_MIN_DAYS: 3, MONTHLY_MIN_DAYS: 12, MONTHLY_MIN_HOURS: 30,   // 의무 이용 기준
  MONTHS: ["2027-02", … , "2027-12"],
  LIVE_URL: "https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/",
  DEMO: false,                      // false = 리얼 모드
  UNDO_WINDOW_SEC: 300,             // 5분 되돌리기
  TEACHER_PHOTO_MAX_EDGE: 1200, TEACHER_PHOTO_QUALITY: 0.78, TEACHER_PHOTO_MAX: 3,
  ARTISTS: [ { id: "a1", name: "작가 1" }, … , { id: "a8", name: "작가 8" } ]
};
```

### 실제 명단으로 바꾸기
명단이 확정되면 `CONFIG.ARTISTS` 배열만 교체하면 화면·인쇄·CSV·QR 포스터 안내가 그대로 따라갑니다. `id`는 영문·숫자로 겹치지 않게, `name`은 화면·인쇄에 그대로 나오므로 너무 길지 않게 적습니다.
(보호자 연락처·주민번호 같은 민감정보는 이 파일에 넣지 마세요.)

## 실제 연동 구조 — 데이터 스키마 `hana-residency-checkin-v1`

### Google 시트 `2027 하나 아트 ON 레지던시 출석부` (mechoi@miral.org)
- 링크: https://docs.google.com/spreadsheets/d/15YnXESZ1fDIYdzYqdS21-eS1xsx_J37PyTHnBaapNHU/edit
- `records` 탭 (1행 고정): `date`, `artistId`, `status`, `in`, `out`, `reasons`, `note`, `by`, `photo`, `updatedAt`
- `monthly_reports` 탭 (1행 고정): `month`, `activity`, `photos`, `updatedAt`, `by` — `photos`는 드라이브 썸네일 URL의 JSON 배열(최대 3개)
- 선생님 사진 저장 폴더: Google 드라이브 `2027 하나 아트 ON 레지던시 월별 보고 사진` (id `1LR473sNvMoLQeRJWUyxJtey_drX-wOWL`). 업로드 파일은 Apps Script가 링크 공유(보기)로 설정합니다.

### API (Apps Script 웹 앱 `/exec`)
- `GET {API_ENDPOINT}?action=list&schema=hana-residency-checkin-v1` → `{ ok:true, schema, records:{ "YYYY-MM-DD": { "a1": {…} } } }`
- `GET {API_ENDPOINT}?action=listMonthly&schema=hana-residency-checkin-v1` → `{ ok:true, schema, monthly:{ "2027-02": { activity, photos:[url…], updatedAt, by } } }`
- `POST {API_ENDPOINT}` (`Content-Type: text/plain;charset=utf-8` — CORS preflight 회피)
  - `{ schema, action:"upsert", date, artistId, record }`
  - `{ schema, action:"delete", date, artistId }`
  - `{ schema, action:"replace", records }` (JSON 복원)
  - `{ schema, action:"upsertMonthly", month:"2027-02", activity:"…", photos:[ "기존 URL" | { dataUrl:"data:image/jpeg;base64,…" } ] }` → 새 사진은 드라이브에 업로드 후 `https://drive.google.com/thumbnail?id=…&sz=1400` URL로 치환
- 응답: `{ "ok": true, … }` (실패 시 `{ "ok": false, "error": "…" }`)

### 배포 현황 (2026-12-30)
- Apps Script 프로젝트: `2027 하나 아트 ON 레지던시 출석부 (residency-checkin)` (시트에 연결된 컨테이너 프로젝트, id `19sE9feLuLKkQVRJeqZH0IIZUrxzxKXUcEplKK8zg6p3DOI7Bq4TYQqxV`)
- 웹 앱 배포: **버전 2 (2026-12-30 21:44)** — 유형 웹 앱 / 실행 계정 `mechoi@miral.org` / 액세스 권한 모든 사용자 (1차 버전 1 배포 후, 시트가 `2026-12-30`·`21:34` 문자열을 날짜·시간 타입으로 자동 변환해 `getValues()`가 Date 객체를 돌려주던 문제를 고쳐, 쓰기 셀에 텍스트 서식(`@`)을 적용하고 읽기에서도 Date를 정규화하도록 수정 → 같은 `/exec` URL로 새 버전 배포)
- `/exec`: https://script.google.com/macros/s/AKfycbyKPHIEKYHg0xbUX46tds95TE7bj876mRfJ07qDBpzZZbtrJc8SR8JrK9st4xIzdCgS/exec
- 코드를 나중에 고치면 `배포 → 배포 관리 → 연필 → 새 버전 → 배포` (주소 그대로).

### Code.gs

```js
/** 2027 하나 아트 ON · 레지던시 출석부 — Apps Script (Code.gs) */
const SCHEMA = 'hana-residency-checkin-v1';
const SHEET = 'records';
const HEAD = ['date','artistId','status','in','out','reasons','note','by','photo','updatedAt'];
const MONTHLY_SHEET = 'monthly_reports';
const MONTHLY_HEAD = ['month','activity','photos','updatedAt','by'];
const PHOTO_FOLDER_ID = '1LR473sNvMoLQeRJWUyxJtey_drX-wOWL';
const MAX_MONTHLY_PHOTOS = 3;

function tz_() { return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || 'Asia/Seoul'; }
function dateStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  return String(v).trim();
}
function timeStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'HH:mm');
  return String(v).trim();
}
function isoStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return v.toISOString();
  return String(v).trim();
}
function monthStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM');
  return String(v).trim();
}
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.getRange(1, 1, 1, HEAD.length).setNumberFormat('@').setValues([HEAD]); sh.setFrozenRows(1); }
  return sh;
}
function monthlySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(MONTHLY_SHEET);
  if (!sh) { sh = ss.insertSheet(MONTHLY_SHEET); sh.getRange(1, 1, 1, MONTHLY_HEAD.length).setNumberFormat('@').setValues([MONTHLY_HEAD]); sh.setFrozenRows(1); }
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function monthlyObj_() {
  const sh = monthlySheet_(), v = sh.getDataRange().getValues(), monthly = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i]; const ym = monthStr_(r[0]); if (!ym) continue;
    let photos = [];
    try { photos = r[2] ? JSON.parse(String(r[2])) : []; } catch (err) { photos = []; }
    if (!Array.isArray(photos)) photos = [];
    monthly[ym] = {
      activity: r[1] || '', photos: photos.slice(0, MAX_MONTHLY_PHOTOS),
      updatedAt: isoStr_(r[3]) || null, by: r[4] || 'teacher'
    };
  }
  return monthly;
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.schema !== SCHEMA) return json_({ ok: false, error: 'schema mismatch' });
  if (p.action === 'listMonthly') return json_({ ok: true, schema: SCHEMA, monthly: monthlyObj_() });
  const sh = sheet_(), v = sh.getDataRange().getValues(), records = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i]; const ds = dateStr_(r[0]); if (!ds) continue;
    (records[ds] = records[ds] || {})[String(r[1])] = {
      status: r[2] || 'ok', in: timeStr_(r[3]) || null, out: timeStr_(r[4]) || null,
      reasons: r[5] ? String(r[5]).split('|') : [], note: r[6] || '',
      by: r[7] || 'self', photo: r[8] || null, updatedAt: isoStr_(r[9]) || null
    };
  }
  return json_({ ok: true, schema: SCHEMA, records: records });
}
function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.schema !== SCHEMA) return json_({ ok: false, error: 'schema mismatch' });
    if (body.action === 'upsertMonthly') {
      const month = String(body.month || '');
      if (!/^\d{4}-\d{2}$/.test(month)) return json_({ ok: false, error: 'invalid month' });
      const activity = String(body.activity || '').slice(0, 2000);
      const incoming = Array.isArray(body.photos) ? body.photos : [];
      const folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
      const urls = [];
      for (let k = 0; k < incoming.length && urls.length < MAX_MONTHLY_PHOTOS; k++) {
        const ph = incoming[k];
        if (typeof ph === 'string') { if (/^https:\/\//.test(ph)) urls.push(ph); continue; }
        const s = ph && ph.dataUrl ? String(ph.dataUrl) : '';
        const m = s.match(/^data:(image\/[^;]+);base64,(.+)$/);
        if (!m) continue;
        const mime = m[1];
        const ext = mime === 'image/png' ? 'png' : 'jpg';
        const bytes = Utilities.base64Decode(m[2]);
        const name = month + '_' + (urls.length + 1) + '_' + Date.now() + '.' + ext;
        const file = folder.createFile(Utilities.newBlob(bytes, mime, name));
        try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) {}
        urls.push('https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=1400');
      }
      const updatedAt = new Date().toISOString();
      const msh = monthlySheet_(), mv = msh.getDataRange().getValues();
      let mhit = 0;
      for (let i = 1; i < mv.length; i++) { if (monthStr_(mv[i][0]) === month) { mhit = i + 1; break; } }
      const mrow = [month, activity, JSON.stringify(urls), updatedAt, 'teacher'];
      const mtarget = mhit || (msh.getLastRow() + 1);
      msh.getRange(mtarget, 1, 1, MONTHLY_HEAD.length).setNumberFormat('@').setValues([mrow]);
      return json_({ ok: true, monthly: { month: month, activity: activity, photos: urls, updatedAt: updatedAt, by: 'teacher' } });
    }
    const sh = sheet_();
    if (body.action === 'upsert') {
      const r = body.record || {};
      const row = [String(body.date || ''), String(body.artistId || ''), r.status || 'ok', r.in || '', r.out || '',
                   (r.reasons || []).join('|'), r.note || '', r.by || 'self',
                   r.photo || '', r.updatedAt || new Date().toISOString()];
      const v = sh.getDataRange().getValues();
      let hit = 0;
      for (let i = 1; i < v.length; i++) {
        if (dateStr_(v[i][0]) === String(body.date) && String(v[i][1]) === String(body.artistId)) { hit = i + 1; break; }
      }
      const target = hit || (sh.getLastRow() + 1);
      sh.getRange(target, 1, 1, HEAD.length).setNumberFormat('@').setValues([row]);
      return json_({ ok: true });
    }
    if (body.action === 'delete') {
      const v = sh.getDataRange().getValues();
      for (let i = v.length - 1; i >= 1; i--) {
        if (dateStr_(v[i][0]) === String(body.date) && String(v[i][1]) === String(body.artistId)) sh.deleteRow(i + 1);
      }
      return json_({ ok: true });
    }
    if (body.action === 'replace') {
      const rec = body.records || {}, rows = [];
      Object.keys(rec).sort().forEach(function (d) {
        Object.keys(rec[d]).forEach(function (id) {
          const r = rec[d][id];
          rows.push([d, id, r.status || 'ok', r.in || '', r.out || '', (r.reasons || []).join('|'),
                     r.note || '', r.by || 'self', r.photo || '', r.updatedAt || '']);
        });
      });
      sh.clear();
      sh.getRange(1, 1, 1, HEAD.length).setNumberFormat('@').setValues([HEAD]);
      if (rows.length) sh.getRange(2, 1, rows.length, HEAD.length).setNumberFormat('@').setValues(rows);
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally { lock.releaseLock(); }
}
```

## QR 재생성 (주소가 바뀔 때만)
`QR_ROWS`(45×45, `LIVE_URL`을 오류정정 M·여백 4모듈로 인코딩)가 `index.html`에 내장되어 있고 같은 QR이 `qr-checkin.png`(900×900)로도 저장되어 있습니다. 주소를 바꾸면 아래로 둘 다 다시 만드세요.

```python
import qrcode
URL = "https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/"
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=20, border=4)
qr.add_data(URL); qr.make(fit=True)
qr.make_image(fill_color="black", back_color="white").convert("RGB").save("qr-checkin.png")
rows = [''.join('1' if c else '0' for c in row) for row in qr.get_matrix()]  # → index.html 의 QR_ROWS 교체
```

## 검증 기록

### 2026-12-30 v5 — 체크인 모달 사유·메모 제거 — **109건 전부 통과 (실패 0)**
대상: GitHub Pages 라이브 `?v=v5-261230` (커밋 `f0dd9d3`, 배포 `completed/success`) · 실제 Google 시트는 읽기 전용(GET)만 호출 (`?action=list` `{}` · `?action=listMonthly` `{}` 확인 — 변경 없음). 스크립트: `scripts/verify_residency_checkin_v5.py` (모바일 390×844; 체크인·되돌리기·수정 저장은 API 응답만 Playwright route로 가로채 모의 데이터로 검증, POST payload는 기록만 확인)
- **실데이터 라이브(390×844)**: `#ciForm` 안 `사유·메모`·`본인 체크`·`보호자 대신 체크`·`병원·외출`·`조퇴`·`짧은 메모` 문구 0건 · `#reasonChips`·`#ciNote`·`data-chip`·`chip-btn`·`<input>`·`<textarea>`·`<select>` 0개(입력칸·칩 버튼 0) · 구성 순서 `날짜·이름 → 상태 → 달성 현황 3칸 → 캡션 → 입실/퇴실 큰 버튼 → 되돌리기 → 5분 경과 → 하단` · 3칸 유지(`0/3일`·`0/12일`·`0.0/30시간`) · 입실·퇴실 버튼 637~787 ≤ 844(내부 스크롤 0) · 가로 넘침 0px · 콘솔 오류 0 · `API_ENDPOINT`·`DEMO:false`·`PIN 0715/2027`·`작가 1~8`·`UNDO_WINDOW_SEC 300`·사진 input 0개·`지각` 0건·비로그인 빠른 연결 숨김 유지
- **모의 데이터(오늘 2027-02-18 고정 · API 응답만 가로챔)**: `작가 1` 모달 `1/3일`·`11/12일`·`✓ 68.6/30시간`, 5분 경과 시 되돌리기 박스 숨김 + 경과 안내 한 줄 · **새 입실 payload `reasons: []` · `note: ""` · `by: "self"`** → 입실 직후 되돌리기(5분 남음) → `delete` POST → 미입실 복귀 · **퇴실** payload `reasons: []`·`note: ""` → 퇴실 되돌리기 `out`만 해제(`in` 유지) · **기존 공결 행(a5) 수정 시 `reasons:["guardian"]`·`note:"사전 연락"`·`by:"guardian"` 보존** · 담당자 모드(0715) 수정 모달: 처리 구분 칩 5종·상태 5종·체크 주체 3종·`메모` 입력칸·입실/퇴실 시각 유지, `공결·사전연락` + `병원 방문` + `보호자` 저장 → 오늘 표 반영 · 담당자 모드 `오늘 체크 취소` 2단계 → `delete` POST · 콘솔 오류 0 · 가로 넘침 0px
- **스크린샷**: `v5-live-modal-simple.png`(작가 1 모달 · 390×844) · `v5-live-modal-simple-real.png`(실데이터)

### 2026-12-30 v4 — 체크인 모달 본인 달성 현황 3칸 — **53건 전부 통과 (실패 0)**
대상: GitHub Pages 라이브 `?v=v4-261230` (커밋 `458870b`, 배포 `completed/success`) · 실제 Google 시트는 읽기 전용(GET)만 호출 (`?action=list` `{}` · `?action=listMonthly` `{}` 확인 — 변경 없음). 스크립트: `scripts/verify_residency_checkin_v4.py` (모바일 390×844)
- **실데이터 라이브(390×844)**: 담당자 모드 없이 작가 1 카드 탭만으로 모달 3칸 표시(`0/3일`·`0/12일`·`0.0/30시간`) · 캡션 `※ 1회 2시간 이상 인정 · 오늘 이용 시간은 퇴실 후 합산` · 입실·퇴실 버튼 스크롤 없이 화면 안(518~668 ≤ 844) · 가로 넘침 0px · 콘솔 오류 0 · `API_ENDPOINT`·`DEMO:false`·`PIN 0715/2027`·`작가 1~8`·`UNDO_WINDOW_SEC 300` 유지
- **예시 데이터(오늘 2027-02-18 고정 · API 응답만 가로챔)**: 작가 1 모달 `1/3일` · `11/12일` · `✓ 68.6/30시간`(달성 칸 초록 `rgb(4,120,87)` / `rgb(236,253,245)`) · **담당자 모드 오늘 표와 8명 전원 3칸 100% 일치** · 작가 8 3칸 모두 `✓` 초록(`4/3일`·`14/12일`·`86.5/30시간`) · 모달 안에 탭한 작가 1명 외 다른 작가 정보 없음 · 오늘 퇴실 전(10:25 입실)은 시간 미합산 유지 · 입실·퇴실 버튼 470~620 ≤ 844(내부 스크롤 0) · 가로 넘침 0px · 콘솔 오류 0
- **스크린샷**: `v4-live-modal-progress.png`(작가 1 모달 · 390×844) · `v4-live-modal-progress-met.png`(작가 8 3칸 달성) · `v4-live-admin-today-mock.png`

### 2026-12-30 v3 — `지각` 제거 · 자유 이용(10:00~16:00) · 이용 기준(1회 2시간+ 인정일 · 주 3일/월 12일/월 30시간) — **75건 전부 통과 (실패 0)**
대상: GitHub Pages 라이브 `?v=v3-261230` (커밋 `df3e601`, 배포 `completed/success`) · **실제 Google 시트는 읽기 전용(GET)만 호출하고 변경하지 않음** (`?action=list` `{}` · `?action=listMonthly` `{}` 확인). 스크립트: `scripts/verify_residency_checkin_v3.py`
- **실데이터 라이브(1440×900)**: HTML 소스·화면·모달·담당자·월별·인쇄·포스터 모두 `지각`·`10:10` 0건 · 히어로 배지 `자유 이용 10:00~16:00` + `주 3일 · 월 12일 · 월 30시간 (1회 2시간+)` · `API_ENDPOINT`·`DEMO:false`·`PIN 0715/2027`·`작가 1~8`·`UNDO_WINDOW_SEC 300` 유지 · 빠른 연결 비로그인 0건 · 콘솔 오류 0 · 가로 넘침 0
- **모바일(390×844)**: 히어로 배지 2개 · 담당자 오늘/월별 가로 넘침 0 · 콘솔 오류 0 · `v3-live-mobile.png` 저장
- **예시 데이터(오늘 2027-02-18 고정 · API 응답만 가로챔)**: 45분·90분 체류 → `미`(2시간 미만, 인정일 제외) · 119분 → `미` / 120분 → `O` · 퇴실 누락 → `미` · 퇴실 전(오늘) → `이용 중`·`·` · KPI `이번 주 3일 달성 6/8명` · 오늘 표 `이번 주 인정일 1/3일`·`이번 달 인정일 11/12일`·`이번 달 시간 68.6/30h` · 매트릭스 `인정일(12일)`·`월 시간(30h)`·`주 3일 달성` · A4 인쇄물 `14/12일 ✓`·`80.2/30h ✓` · 월별 CSV `인정일(일)`·`월 시간(분)`·`주 3일 달성 주` · 콘솔 오류 0
- **스크린샷**: `v3-live-mobile.png`(실데이터 모바일 체크인) · `v3-live-admin-monthly.png`(예시 데이터 담당자 월별, 1440×900) · `v3-live-admin-today-mock.png` · `v3-live-print-monthly-mock.pdf`

### 2026-12-30 실연동(리얼) 라이브 E2E — **86건 전부 통과 (실패 0)**
대상: GitHub Pages 라이브 `?v=real-261230` · 실제 Google 시트 `records`/`monthly_reports` · Apps Script `/exec` (모바일 390×844, 콘솔 오류 0).
스크립트: `scripts/verify_residency_checkin_real.py` (테스트 데이터는 모두 정리함)
- **비로그인 기본 화면**: `데모` 문구 0건 · 상단/히어로 데모 배지 숨김 · 실연동 배지 표시 · 빠른 연결 0건 · 작가 1~8 카드 8개 · 가로 넘침 0
- **작가 1 입실 → 시트 왕복**: 체크인 모달에 `사진 인증`·파일 입력 0개 · 입실 성공 메시지 · **gog `sheets get`으로 `records` 행 확인(`2026-12-30 / a1 / ok / in`)**
- **5분 되돌리기**: 입실 직후 `↩ 방금 누른 체크 되돌리기` + `4분 59초 남음` 표시 → `"방금 누른 입실을 취소할까요?"` → 시트 행 삭제(헤더만) · 입실→퇴실 후 `"방금 누른 퇴실을 취소할까요?"` → `out`만 해제(`in` 유지, 시트에도 반영)
- **담당자 모드**: PIN `2027` 거부 · PIN `0715` 통과 · 빠른 연결 4건 · 오늘 현황에서 작가 1 기록·KPI 조회 · 데모 체험 카드 숨김 · 실제 Google 시트 열기 버튼 · 오늘 기록 초기화(2차 확인) 후 시트 헤더만 남음
- **선생님 월간 보고(PIN 2027)**: `0715` 거부 · 출석/CSV/포스터/빠른 연결 없음 · 2027-02 기본 선택 · 사진 2장 첨부(최대 3장 제한 확인, 1장 삭제) · 활동 메모 저장 → **gog으로 `monthly_reports` 행(활동·photos 2개 URL) 확인** · 드라이브 썸네일 로드
- **담당자 월별 화면·인쇄**: 선생님 사진 2장·활동 메모 미리보기 · `A4 월별 출석부 + 사진 인쇄 / PDF` → 인쇄 HTML `.psheet` 2쪽 · **PDF 2쪽(A4 가로 842×595), 1쪽 출석부 / 2쪽 활동 요약 + 사진 2장 임베드**
- **정리 확인**: 테스트 월간 보고 행 clear · 테스트 사진 2개 드라이브 휴지통 · `records`/`monthly_reports` 모두 헤더 1행만 · `?action=list` `{}` · `?action=listMonthly` `{}`

### 2026-12-30 이전(데모 버전)
- Playwright 133건 전부 통과(데스크톱 1440×900 / 모바일 390×844), QR 디코드 정확 일치, 산출물 `downloads/hana-residency-checkin-261230/`

### 라이브 스크린샷 (`downloads/hana-residency-checkin-261230/`)
- `v3-live-mobile.png` — v3 비로그인 QR 랜딩(모바일 390×844): `자유 이용 10:00~16:00` + `주 3일 · 월 12일 · 월 30시간 (1회 2시간+)`
- `v3-live-admin-monthly.png` — v3 담당자 월별 출석부(1440×900, 예시 데이터 주입): `인정일(12일)`·`월 시간(30h)`·`주 3일 달성`, `미`·`공`·`·`
- `live-real-mobile.png` — 비로그인 QR 랜딩(모바일 390×844)
- `live-real-admin.png` / `live-real-admin-full.png` — 담당자 모드(PIN 0715) 오늘 현황, 작가 1 기록 표시
- `live-mobile-undo-box.png` — 입실 직후 5분 되돌리기 버튼·남은 시간
- `live-teacher-upload.png` / `live-teacher-saved.png` — 선생님 월간 보고 사진·메모 저장
- `live-admin-monthly-report.png` — 담당자 월별 화면의 선생님 보고 미리보기
- `live-real-print-monthly-2027-02.pdf` — 2쪽 인쇄(PDF)

## 기존 페이지와의 관계
`hana-art-on/index.html`, `preview.html`, `edu-log/`, `accounting/` 등 기존 파일과 기존 Google 시트·Apps Script·Drive는 **전혀 건드리지 않았습니다**. 새로 만든 것은 이 폴더(`hana-art-on/residency-checkin/`), 새 시트 1개(탭 `records`·`monthly_reports`), 새 Apps Script 프로젝트 1개, 새 드라이브 폴더 1개뿐입니다.
