# 2027 하나 아트 ON · 레지던시 QR 출석부

**주소**: https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/
**파일**: `hana-art-on/residency-checkin/index.html` (단일 HTML — 빌드·설치 없음), `qr-checkin.png` (같은 주소의 QR 정적 PNG), `README.md`
**대상**: 2027 「하나 아트 ON」 레지던시 창작공간 — 압구정 조형연구원 2층(람 조형연구소, 서울 강남구 압구정로28길 22-9 · 압구정역 4번 출구 도보 5분), 2027년 2~12월 평일 10:00~16:00, 참여작가 **8명**

> ⚠ `<meta name="robots" content="noindex, nofollow">` — 검색 노출을 막아 둔 내부용 페이지입니다.
> 지금은 **데모 모드**입니다. 명단은 `[예시] 작가 1`~`[예시] 작가 8` 자리표시자이고, 기록은 그 브라우저의 `localStorage`(`hanaResidencyCheckin.v1`)에만 저장됩니다. 실존 인물의 이름·연락처·사진 등 개인정보는 들어 있지 않습니다.

## 화면 구성

1. **출석 체크 (기본 탭 · QR 랜딩 화면)**
   - 상단: `2027 하나 아트 ON · 레지던시 출석부`, `데모 모드 · 예시 명단` 배지, 장소·운영시간(`압구정 조형연구원 2층 · 평일 10:00~16:00`), 오늘 날짜·실시간 시계, 정시 기준(`10:00~10:10`)
   - **작가 카드 8개** (모바일 2열 · 데스크톱 4열): 번호·이름·오늘 상태 배지(`미입실` / `작업 중 09:58` / `퇴실 완료 16:04` / `공결·휴가` / `병가` / `결석`, 지각·조퇴 태그)
   - 카드를 탭하면 확인 패널이 열림:
     - **입실하기** 큰 초록 버튼 — 누른 시각 자동 기록, `10:00`+`LATE_GRACE_MIN`(10분)까지 정시 / 이후 지각 자동 판별
     - **퇴실하기** 큰 파란 버튼 — 입실 후 활성화, 당일 체류시간 자동 계산
     - **사유·메모(선택)** — 칩 5종(`본인 체크`, `보호자 대신 체크`, `병원·외출`, `조퇴`, `지각 사유`) + 짧은 메모
     - **사진 인증(선택, 토글)** — 카메라/앨범에서 1장 → 브라우저에서 긴 변 640px·JPEG 0.72로 리사이즈 미리보기 (실연동 시 드라이브 업로드 자리)
     - 체크 완료 시 큰 성공 피드백(“입실 완료! 오늘도 멋진 작업 되세요” / “퇴실 완료! 오늘 체류 시간 6시간 6분 · 수고하셨습니다”) → 3초 뒤 자동 닫힘 또는 `닫기`
     - **오늘 체크 취소**는 담당자 모드에서만 보이고, 한 번 더 누르면 지워지는 2단계 확인을 거칩니다.
2. **담당자 모드 (`🔒 담당자 모드`, 데모 PIN `2027`)**
   - **오늘 현황**: KPI(전체 8 · 입실/작업 중 · 퇴실 완료 · 지각 · 미입실·결석) + 오늘 표(입실·퇴실·체류시간·상태·체크 주체·사유/메모) + `수정/추가` → 상태(정상 출석 / 병가 / 공결·사전연락 / 조퇴 / 결석)·입실·퇴실·체크 주체·메모 수정, 오늘 기록 초기화
   - **월별 출석부**: 2027년 2월~12월 선택, 작가 8명 × 평일(월~금) 매트릭스 — `O` 출석 · `△` 지각 · `×` 결석 · `공` 공결·사전연락·병가 · `-` 미래 · `·` 오늘(미체크). 작가별 출석률(%) = (O+△) ÷ (오늘까지의 평일 + 기록이 있는 날)
   - **백업·내보내기 / 증빙**:
     - `월별 출석부 CSV 다운로드` (UTF-8 BOM — 엑셀에서 한글 안 깨짐), `오늘 출석 현황 CSV`
     - `A4 월별 출석부 인쇄 / PDF` — A4 **가로 1장**, 작가별 `서명` 칸 + 하단 `담당자 확인`·`기관 확인` 서명란, 범례·출력일
     - `JSON 백업 / 복원` (로컬 데모 데이터용, schema `hana-residency-checkin-v1`)
   - **QR 포스터**: `A4 포스터 인쇄 / PDF` — A4 **세로 1장** 입구 부착용 안내문(“2027 하나 아트 ON · 레지던시 / 레지던시 출석 체크 / 1 카메라로 QR 스캔 → 2 본인 이름 누르기 → 3 입실·퇴실 버튼 누르기 / 평일 10:00~16:00 / 압구정 조형연구원 2층”). QR은 **외부 CDN 없이 이 파일에 내장**(`QR_ROWS` 배열 → SVG)되어 오프라인에서도 항상 보이고, `⬇ QR PNG 내려받기`(900×900)도 됩니다.
   - **빠른 연결**: 모집 사이트 · 교육일지·지급증 · 회계·정산 · 업무 문구 생성기 (상단 데스크톱 + 하단 꼬리말)
3. **예시 데이터 체험** — 담당자 모드 `예시 출석 기록 채우기`(2027년 2월 한 달 + 오늘 날짜, 167건) / `데모 기록 초기화`. 첫 화면은 오늘 미입실 상태로 시작합니다.

## CONFIG — 파일 `<script>` 맨 위

```js
const CONFIG = {
  API_ENDPOINT: "",                 // ⬅ Apps Script /exec 주소. 비우면 로컬 데모(localStorage)
  SCHEMA: "hana-residency-checkin-v1",
  ADMIN_PIN: "2027",                // ⚠ 데모 기본 PIN — 실제 운영 전 반드시 변경
  OPEN_TIME: "10:00", CLOSE_TIME: "16:00",
  LATE_GRACE_MIN: 10,               // 10:00 + 10분까지 정시, 이후 지각
  MONTHS: ["2027-02", … , "2027-12"],
  LIVE_URL: "https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/",
  DEMO: true,                       // false 로 바꾸면 상단 데모 배지 숨김
  PHOTO_MAX_EDGE: 640, PHOTO_QUALITY: 0.72,
  ARTISTS: [ { id: "a1", name: "[예시] 작가 1" }, … , { id: "a8", name: "[예시] 작가 8" } ]
};
```

### 1) 실제 8명 명단으로 바꾸기
명단이 확정되면 `CONFIG.ARTISTS` 배열만 교체하면 화면·인쇄·CSV·QR 포스터 안내(“작가 카드 8개”)가 그대로 따라갑니다. `id`는 영문·숫자로 겹치지 않게, `name`은 화면·인쇄에 그대로 나오므로 너무 길지 않게 적습니다. `DEMO: false`로 데모 배지를 숨깁니다.
(보호자 연락처·주민번호 같은 민감정보는 이 파일에 넣지 마세요.)

### 2) 실제 연동(Apps Script)으로 바꾸기 — 데이터 스키마 `hana-residency-checkin-v1`

**브라우저가 주고받는 JSON**

```json
// GET {API_ENDPOINT}?action=list&schema=hana-residency-checkin-v1  → 응답
{
  "ok": true,
  "schema": "hana-residency-checkin-v1",
  "records": {
    "2027-02-01": {
      "a1": {
        "in": "09:52", "out": "16:02", "status": "ok",
        "reasons": [], "note": "", "by": "self",
        "photo": null, "updatedAt": "2027-02-01T00:52:00.000Z"
      }
    }
  }
}
```

- `date` = `YYYY-MM-DD`, `artistId` = `CONFIG.ARTISTS[].id`
- 레코드 필드: `in`,`out`(`HH:MM` 24시간, 없으면 `null`) · `status`(`ok` 정상 / `sick` 병가 / `excused` 공결·사전연락 / `early` 조퇴 / `absent` 결석) · `reasons`(칩 배열: `self`,`guardian`,`hospital`,`early`,`late-note`) · `note`(≤120자) · `by`(`self` 본인 / `guardian` 보호자 / `admin` 담당자) · `photo`(데모는 JPEG data URL, 실연동은 드라이브 URL로 바꿔 저장 권장) · `updatedAt`(ISO)
- `POST {API_ENDPOINT}` (`Content-Type: text/plain;charset=utf-8` — CORS preflight 회피)
  - `{ "schema":"hana-residency-checkin-v1", "action":"upsert", "date":"2027-02-01", "artistId":"a1", "record":{…} }`
  - `{ "schema":"…", "action":"delete", "date":"2027-02-01", "artistId":"a1" }`
  - `{ "schema":"…", "action":"replace", "records":{…} }` (데모 초기화·예시 채우기·JSON 복원)
  - 응답: `{ "ok": true }` (실패 시 `{ "ok": false, "error": "…" }`)

**배포 절차**
1. Google 시트 새로 만들기 — 예: `2027 하나 아트 ON 레지던시 출석부`
2. 시트 → `확장 프로그램` → `Apps Script` → 아래 `Code.gs` 붙여넣기 → 저장
3. `배포` → `새 배포` → 유형 `웹 앱` → 실행 계정: **나** → 액세스 권한: **모든 사용자** → 배포 → 웹 앱 URL(`…/exec`) 복사
4. `index.html`의 `CONFIG.API_ENDPOINT`에 그 `/exec` 주소를 넣고 `ADMIN_PIN`을 실제 PIN으로 바꾼 뒤 커밋·푸시
5. 시트에 `records` 탭이 자동으로 생기고, 열면 목록을 불러오며 입실·퇴실·수정 때마다 한 줄씩 갱신됩니다. (사진은 데모에서는 브라우저에만 저장되고, 실연동에서는 `photo` 값을 Drive에 올린 뒤 URL로 바꿔 넣도록 아래 코드의 주석 자리를 확장하세요.)

```js
/** 2027 하나 아트 ON · 레지던시 출석부 — Apps Script (Code.gs) */
const SCHEMA = 'hana-residency-checkin-v1';
const SHEET = 'records';
const HEAD = ['date','artistId','status','in','out','reasons','note','by','photo','updatedAt'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.schema !== SCHEMA) return json_({ ok: false, error: 'schema mismatch' });
  const sh = sheet_(), v = sh.getDataRange().getValues(), records = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i]; if (!r[0]) continue;
    (records[String(r[0])] = records[String(r[0])] || {})[String(r[1])] = {
      status: r[2] || 'ok', in: r[3] || null, out: r[4] || null,
      reasons: r[5] ? String(r[5]).split('|') : [], note: r[6] || '',
      by: r[7] || 'self', photo: r[8] || null, updatedAt: r[9] ? new Date(r[9]).toISOString() : null
    };
  }
  return json_({ ok: true, schema: SCHEMA, records: records });
}
function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.schema !== SCHEMA) return json_({ ok: false, error: 'schema mismatch' });
    const sh = sheet_();
    if (body.action === 'upsert') {
      const r = body.record || {};
      const row = [body.date, body.artistId, r.status || 'ok', r.in || '', r.out || '',
                   (r.reasons || []).join('|'), r.note || '', r.by || 'self',
                   r.photo || '', r.updatedAt || new Date().toISOString()];
      // 실연동에서 사진을 드라이브에 올리려면: r.photo(dataURL) → DriveApp.getFolderById(FOLDER_ID).createFile(...) → getUrl() 을 row[8]에 넣으세요.
      const v = sh.getDataRange().getValues();
      let hit = 0;
      for (let i = 1; i < v.length; i++) {
        if (String(v[i][0]) === String(body.date) && String(v[i][1]) === String(body.artistId)) { hit = i + 1; break; }
      }
      if (hit) sh.getRange(hit, 1, 1, HEAD.length).setValues([row]);
      else sh.appendRow(row);
      return json_({ ok: true });
    }
    if (body.action === 'delete') {
      const v = sh.getDataRange().getValues();
      for (let i = v.length - 1; i >= 1; i--) {
        if (String(v[i][0]) === String(body.date) && String(v[i][1]) === String(body.artistId)) sh.deleteRow(i + 1);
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
      sh.clear(); sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
      if (rows.length) sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows);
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

## 검증 기록 (2026-12-30)
- **Playwright 133건 전부 통과** — 데스크톱 1440×900 / 모바일 390×844, 콘솔 오류 0건, 가로 넘침 0px (스크립트 `scripts/verify_residency_checkin.py`)
  - 입실(정시 09:58) → 지각 판별(10:25) → 퇴실(16:04, 체류 6시간 6분) → 새로고침 후 localStorage 유지 → 사진 640px 리사이즈 → 사유 칩·메모 → 성공 피드백
  - 담당자 PIN(오류 거부·2027 통과), KPI, 오늘 표, 수동 수정(공결), 예시 채우기(167건)·초기화·JSON 백업/복원, 월별 매트릭스(2027-02 20평일 / 2027-12 23평일), CSV UTF-8 BOM, A4 PDF 2종(가로 출석부 1장·세로 포스터 1장)
- **QR 디코드** — `qr-checkin.png`, 포스터 미리보기 `a4-qr-poster.png`, 포스터 내장 SVG, 내려받은 QR PNG, 인쇄 포스터 PDF 렌더 모두 정확히 `https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/` 으로 디코드 (zxing-cpp·OpenCV 2종)
- 산출물: `downloads/hana-residency-checkin-261230/`
  - `mobile-390-checkin.png`, `mobile-390-modal.png`, `mobile-390-success.png`, `mobile-390-admin-today.png`, `mobile-390-admin-monthly.png`, `mobile-390-poster.png`
  - `desktop-1440-checkin.png`, `desktop-1440-admin-today.png`, `desktop-1440-admin.png`, `a4-qr-poster.png`
  - `desktop-1440-print-monthly-2027-02.pdf`, `desktop-1440-print-poster.pdf`, `desktop-1440-monthly-2027-02.csv`, `desktop-1440-backup.json`

## 기존 페이지와의 관계
`hana-art-on/index.html`, `preview.html`, `edu-log/`, `accounting/` 등 기존 파일과 기존 Google 시트·Apps Script·Drive는 **전혀 건드리지 않았습니다**. 이 폴더(`hana-art-on/residency-checkin/`)만 새로 추가했습니다.
