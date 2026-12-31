# 2027 하나 아트 ON · 레지던시 QR 출석부 (v8)

**주소**: https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/
**파일**: `hana-art-on/residency-checkin/index.html` (단일 HTML — 빌드·설치 없음), `qr-checkin.png` (같은 주소의 QR 정적 PNG), `README.md`
**대상**: 2027 「하나 아트 ON」 레지던시 창작공간 — 압구정 조형연구원 2층(람 조형연구소, 서울 강남구 압구정로28길 22-9 · 압구정역 4번 출구 도보 5분), 운영 기간 **2027-02-01 ~ 2027-12-31**, 평일 **10:00~16:00**, 참여작가 **8명**
**연동**: Apps Script 웹 앱(배포 v4) + Google 시트 `15YnXESZ1fDIYdzYqdS21-eS1xsx_J37PyTHnBaapNHU` (mechoi@miral.org)
**검증 스크립트**: `scripts/verify_residency_checkin_v8.py` — 2026-12-31 라이브 검증 (아래 「검증 기록」)

> **v8 (2026-12-31) 작가 개인 PIN 제거**: 작가·보호자 출석 체크에서 개인 4자리 PIN 입력 단계를 **완전히 제거**했습니다. 이름 카드를 누르면 PIN 없이 **바로** 체크인 창(`입실하기`/`퇴실하기`, 본인 달성 현황 3칸, 5분 되돌리기)이 열리고, 메인 카드에 오늘 상태 배지(`출석 전`/`작업 중`/`퇴실 완료`/`사유 인정`/`미이용`/`퇴실 누락`)와 오늘 입·퇴실 시각이 바로 보입니다. `휴일·PIN 관리` 탭의 작가 개인 PIN 설정 섹션은 없앴습니다. **담당자 모드(`0715`)·선생님 월간 보고(`2027`) PIN 잠금은 그대로 유지**합니다. Apps Script **버전 4** 배포 — `publicBoard`·`artistRecords` 추가, `checkin`·`checkout`·`undo`에서 작가 PIN 검증 제거(담당자·선생님 PIN 해시·시트 구조·기존 데이터 무변경). 검증 `scripts/verify_residency_checkin_v8.py`.

> **v7 (2026-12-31) 용어 단순화**: 담당자 수정 창·범례·통계 라벨을 레지던시 공간에 맞는 말로 통일 — **`정상 이용`**(`ok`) · **`사유 인정(병원·전시 등)`**(`excused`, 기존 `sick` 기록 포함) · **`미이용`**(`absent`). 월별 셀 기호는 `사`. 기존 `sick`·`early` 저장값은 그대로 표시·집계(`early`는 `정상 이용`으로 표시). 검증 `scripts/verify_residency_checkin_v7.py`.

> ⚠ `<meta name="robots" content="noindex, nofollow">` — 검색 노출을 막아 둔 내부용 페이지입니다.
> 참여작가는 아직 선발 전이라 `CONFIG.ARTISTS`는 `작가 1` ~ `작가 8` 자리표시자입니다(선발 후 배열만 교체).

---

## v6 핵심 변경 (2026-12-30)

| 영역 | v6에서 달라진 점 |
| --- | --- |
| 운영 기간·시간 | **2027-02-01~12-31 평일 10:00~16:00** 밖(주말·공휴일·기관 휴무일·야간)은 버튼 비활성 + 안내 + **Apps Script 서버 재검증**으로 저장 거부(이중 차단). 입실 09:50~16:59, 퇴실·되돌리기 09:50~17:00, 인정 구간 10:00~16:00 |
| 개인정보 | 첫 화면은 **작가 이름만**. **개인 PIN 4자리** 입력 전에는 입실·퇴실 시각·작업 중 여부·달성 현황을 절대 노출하지 않음(서버 API도 비인증 시 이름/id/PIN 설정 여부만). 공개 화면의 담당자 실명·전화번호 제거 → 담당자 모드 안에서만 표시 |
| 개인 PIN | 담당자 모드에서 작가별 4자리 PIN 설정·초기화. `pins` 시트에는 `artist_id, salt, pin_hash, fail_count, lock_until, updated_at`만(**SHA-256 + salt 해시**, 평문 금지). **5회 연속 오류 → 5분 잠금**(서버·클라이언트 병행) |
| 출석 흐름 | 같은 날 **퇴실 후 재입실** 허용 — `sessions: [{in,out},…]` 합산. **2시간 미만 퇴실 확인창**(정확 문구). 작업 중이면 현재 시각까지 **임시 합산 + `퇴실 후 확정` 배지** |
| 집계 | 단일 공통 함수(`dayInfo`·`weekStats`·`calcMonthStats`)로 개인/담당자/월별/선생님/CSV/인쇄 100% 동일. 인정일 = 하루 합산 인정 체류 **120분 이상**, 월 시간은 **인정일만** 합산, 2시간 미만·공결·병가는 별도, `deleted:true` 제외, 17:00 이후 퇴실 누락은 `퇴실 누락 (담당자 정정 대상)` |
| 공휴일·휴무일 | 2027년 법정공휴일·대체공휴일 **24일** 기본 탑재(`holidays` 시트). 담당자 모드에서 기관 휴무일 추가·삭제. 휴일은 출석 대상일·주/월 집계에서 제외 |
| 담당자 모드 | 402px 모바일 대응(탭 2줄 wrap, 수정 창 입실·퇴실 **세로 배치**), 월별 요약(인정일·월시간·2시간미만·공결·주3일)을 **앞쪽 고정 열(sticky)** 로, 지난 날짜 셀 클릭 정정, **수정·삭제 사유 필수**, `audit_logs` 기록·열람, **소프트 삭제(`deleted:true`)·복구**, JSON 복원 전 건수 비교 확인+자동 백업, 백업 화면의 Apps Script URL 노출 제거(상태 배지만), **10분 자동 잠금** |
| 선생님 보고 | 화면에 작가별 출석일수·월 인정 시간·주 3일 달성·2시간 미만·공결/병가·퇴실 누락 **읽기 전용** 표시, 월 변경 시 통계 함께 갱신, **인쇄/PDF·CSV** 버튼, 출석 수정·삭제 불가(서버도 차단) |
| QR 포스터 | `"다 온 뒤 파랑 퇴실하기"` → `작업을 마친 뒤 파란색 [퇴실하기] 버튼`, 입실→퇴실 순서와 **개인 PIN 4자리** 안내 추가, A4 PDF 1쪽 |
| 테스트 모드 | `?test=1` (또는 담당자 모드 안내의 테스트 모드 링크). 상단 고정 배너 **`🧪 테스트 모드 (운영 시트 미기록)`**, 모든 저장은 `localStorage` 테스트 버퍼 전용 — **운영 Google 시트에 절대 기록하지 않음**. 2027년 평일 시각 시뮬레이션 가능 |
| 지각 기준 | **v3 기준 유지 — `지각` 표시 없음.**(이번 지시문에 지각 부활 문구가 있었으나, 이후 사용자 조정 지시 “지각은 빼고 2시간 이상 체류 시만 인정일 포함”에 따라 화면·집계·CSV·포스터 어디에도 `지각`을 두지 않음. 하루 합산 2시간 이상만 인정일) |

---

## 운영 기간·운영 시간·인정 시간

- **운영 기간**: 2027-02-01 ~ 2027-12-31 (평일 월~금, 공휴일·기관 휴무일 제외)
- **입실 허용**: 09:50 ~ 16:59 · **퇴실·되돌리기 허용**: 09:50 ~ 17:00 (한국 시간 Asia/Seoul)
- **인정 구간**: 각 세션 `max(입실, 10:00)` ~ `min(퇴실, 16:00)` — **여러 세션 합산**
- **퇴실 누락**: 17:00이 지나도록(또는 다음 날까지) 퇴실이 없으면 `퇴실 누락 (담당자 정정 대상)`으로 표시하고 집계에서 제외(담당자 정정 대상)
- **차단 코드(서버 오류)**: `out_of_period`(운영 기간 밖) · `weekend`(주말) · `holiday`(공휴일·휴무일) · `out_of_time`(허용 시간 밖) · `not_in` · `already_in` · `pin_not_set` · `pin_wrong` · `locked` · `pin_empty` · `reason_required` · `forbidden`

## 역할·PIN

| 역할 | PIN | 할 수 있는 것 |
| --- | --- | --- |
| 작가·보호자 | **개인 PIN 없음** | 이름 카드 → 바로 체크인 창: 본인 입실·퇴실·다시 입실·5분 되돌리기, 본인 달성 현황(임시값·`퇴실 후 확정`). 메인 카드에 오늘 상태 배지·입·퇴실 시각 표시 |
| 현장 담당 선생님 | `2027` | 월간 보고(작업 사진 최대 3장 + 이달의 주요 활동) 작성, 월별 출석 통계 읽기 전용, 인쇄/PDF·CSV. 출석 수정·삭제 불가(화면·서버 모두) |
| 담당자 (미은 간사) | `0715` | 오늘 현황 · 월별 출석부(지난 날짜 정정·사유 필수) · 휴일·PIN 관리 · 삭제 기록·복구 · 수정 이력 · 백업/복원 · QR 포스터 · 문의 안내(연락처) |

- 담당자(`0715`)·선생님(`2027`) PIN은 서버 `pins` 시트에 **해시**로만 저장(최초 시드 `STAFF_SEED`는 서버 코드에만 존재, 값은 기존과 동일하게 동작). 작가 PIN 행은 없습니다.
- PIN 5회 연속 오류 → **5분 잠금**. 잠금 중에는 맞는 PIN도 거부. 담당자·선생님도 5회 오류 잠금이 적용됩니다.
- 담당자 모드·선생님 보고 모두 **10분(600초) 미사용 시 자동 잠금**(활동 감지 시 타이머 초기화).
- 메인 화면(비로그인)에는 작가 이름과 **오늘 상태 배지·오늘 입·퇴실 시각**만 보입니다(`publicBoard`). 본인 달성 현황 3칸은 체크인 창을 열 때 `artistRecords`로 그 작가의 기록만 불러 계산합니다. 담당자 실명·연락처는 담당자 모드에서만 표시합니다.

## 집계 기준 (단일 공통 함수)

- **인정일 (`O`)**: 그날 인정 체류 시간 합계가 **120분(2시간) 이상**인 날
- **월 인정 시간**: **인정일(2시간+)의 인정 시간만** 합산
- **2시간 미만 시간**: 2시간 미만인 날의 체류 시간 — 월 30시간 계산에서 **제외**, 별도 항목으로 표시
- **공결·병가**: 출석일·월 시간에 넣지 않고 **별도 건수**로 표시(공결·사전연락·병가)
- **목표 표시**: `주 3일 이상 · 월 12일 이상 · 월 30시간 이상 · 1회 또는 하루 합산 2시간 이상`
- **지각**: 표시 없음(위 표 참고)
- **삭제 기록(`deleted: true`)**: 일반 집계에서 제외
- **작업 중 임시 현황**: 현재 세션을 현재 시각까지 임시 합산해 주·월 현황에 표시하고 `퇴실 후 확정` 배지
- **공휴일·휴무일·주말**: 출석 대상일·주/월 집계에서 제외

## 2027 대한민국 법정공휴일·대체공휴일 (24일, `holidays` 시트 기본 탑재)

01-01 신정 · 02-06/07/08 설날 연휴·설날·연휴 · 02-09 대체(설날) · 03-01 삼일절 · 05-01 노동절 · 05-03 대체(노동절) · 05-05 어린이날 · 05-13 부처님오신날 · 06-06 현충일 · 07-17 제헌절 · 07-19 대체(제헌절) · 08-15 광복절 · 08-16 대체(광복절) · 09-14/15/16 추석 연휴·추석·연휴 · 10-03 개천절 · 10-04 대체(개천절) · 10-09 한글날 · 10-11 대체(한글날) · 12-25 성탄절 · 12-27 대체(성탄절)

(기관 휴무일은 담당자 모드 「🗓 휴일·PIN 관리」에서 `holidays` 시트에 추가·삭제)

## 화면 구성

1. **출석 체크 (기본 탭)**
   - 운영 안내 배너(`#opNotice`) — 운영 기간 전/후, 주말, 공휴일·휴무일(이름), 운영 시간 외를 안내하고 입실 버튼 비활성
   - 작가 카드 8개: 이름 + **오늘 상태 배지**(`출석 전`/`작업 중 HH:MM`/`퇴실 완료 HH:MM`/`사유 인정`/`미이용`/`퇴실 누락`) + **오늘 입·퇴실 시각**(`입실 HH:MM · 퇴실 HH:MM`/`퇴실 전`/`오늘 입실 전`)
   - 카드 탭 → **PIN 입력 없이 바로** 체크인 창: 오늘 상태, `이번 주 X/3일 · 이번 달 Y/12일 · 이번 달 Z/30시간`(작업 중이면 임시값+`퇴실 후 확정`), `입실하기`/`퇴실하기`/`다시 입실하기`, 5분 되돌리기
   - 2시간 미만에서 퇴실 시 확인창: `아직 2시간이 안 됐어요. 지금 퇴실하면 오늘은 출석으로 인정되지 않아요. 그래도 퇴실할까요?`
   - 완료 안내는 모달 상단 인라인(되돌리기 버튼·안내문을 가리지 않음)
2. **담당자 모드 (`0715`)** — 탭 7개(모바일 402px에서 2줄 wrap)
   - **오늘 현황**: KPI + 오늘 표(입실·퇴실·인정 체류·상태·이번 주·이번 달·체크 주체·사유·메모·수정) + `오늘 현황 CSV` + 문의 안내(연락처)
   - **월별 출석부**: 작가 8명 × 평일 매트릭스(앞쪽 고정 열: 인정일·월시간·2시간 미만·공결/병가·주3일 달성, 날짜 셀은 가로 스크롤). 셀 기호 `O` 인정일 · `미` 2시간 미만 · `누` 퇴실 누락(담당자 정정 대상) · `공` 공결·병가 · `휴` 공휴일·휴무일 · `-` 미래 · `·` 오늘 · 빈칸 미이용. **지난 날짜 셀 클릭 → 수정**(입실·퇴실 세션 추가, 상태, 체크 주체, 메모, **수정 사유 필수**) / `기록 삭제(보관)`. `월별 출석부 CSV` · `🖨 A4 월별 출석부 + 사진 인쇄/PDF`(2쪽)
   - **휴일·PIN 관리**: 공휴일·기관 휴무일 추가/삭제, 담당자·선생님 PIN 안내(작가 개인 PIN 설정 섹션 없음 · PIN 값은 화면에 표시하지 않음)
   - **삭제 기록·복구**: `deleted:true` 기록 목록 → 사유 입력 후 복구
   - **수정 이력**: `audit_logs`(수정 일시·수정자 구분·작가·날짜·수정 전 값·수정 후 값·사유) 열람
   - **백업·복원**: `JSON 백업` / `JSON 복원`(현재 건수 vs 복원 파일 건수 확인창 → 복원 직전 자동 백업 JSON 다운로드 + 서버 `backup_YYYYMMDD_HHmmss` 시트 보관) / 상태 배지 `Google 시트 연동됨`·`연결 오류` (Apps Script URL 비노출)
   - **QR 포스터**: A4 세로 미리보기·인쇄/PDF·QR PNG
   - **10분 자동 잠금**
3. **선생님 월간 보고 (`2027`)**
   - 월 선택(2027-02~12) → 작가별 출석 통계(읽기 전용 표)와 사진·활동 메모가 같은 월 기준으로 함께 갱신
   - 사진 최대 3장(브라우저 리사이즈 후 Drive 업로드) + `이달의 주요 활동` + 저장
   - `🖨 인쇄/PDF`(출석 통계 + 사진·활동, 2쪽) · `CSV`
   - 출석 수정·삭제 UI 없음(서버도 `forbidden`)

## 테스트 모드 (`?test=1`)

- 진입: 주소 뒤 `?test=1` (담당자 PIN 모달/안내의 테스트 모드 링크에서도)
- 상단 고정 대형 배너 **`🧪 테스트 모드 (운영 시트 미기록)`** + 날짜·시각 선택(기본 2027-02-18 10:05, 2027년 날짜 시뮬레이션)·시각 적용·지금(기본값)·테스트 기록 초기화
- 저장은 전부 브라우저 `localStorage` 키 `hanaResidencyCheckin.test.v6` 버퍼로만 — 페이지는 Apps Script 서버에 **요청 자체를 보내지 않음**(검증에서 0건 확인)
- **테스트 기본 PIN**(테스트 버퍼에만 해시로 저장, 운영 시트와 무관): 담당자 `0715` · 선생님 `2027` — 작가는 PIN 없이 이름 카드 클릭으로 바로 입실·퇴실
- 담당자 모드 「예시 출석 기록 채우기」: 2027년 2월 한 달 + 오늘 예시 95건

## CONFIG — index.html `<script>` 맨 위

```js
const CONFIG = {
  API_ENDPOINT: "https://script.google.com/macros/s/AKfycbyKPHIEKYHg0xbUX46tds95TE7bj876mRfJ07qDBpzZZbtrJc8SR8JrK9st4xIzdCgS/exec",
  SCHEMA: "hana-residency-checkin-v1",
  SHEET_URL: "https://docs.google.com/spreadsheets/d/15YnXESZ1fDIYdzYqdS21-eS1xsx_J37PyTHnBaapNHU/edit",
  PROJECT: "2027 하나 아트 ON",
  PROGRAM_NAME: "2027 하나 아트 ON 레지던시 창작공간",
  ORGANIZATION: "사회복지법인 밀알복지재단 문화예술센터",
  SPACE_NAME: "압구정 조형연구원 2층 (람 조형연구소)",
  SPACE_ADDRESS: "서울 강남구 압구정로28길 22-9 · 압구정역 4번 출구 도보 5분",
  OPEN_TIME: "10:00", CLOSE_TIME: "16:00",
  PERIOD_START: "2027-02-01", PERIOD_END: "2027-12-31",
  CHECKIN_FROM: "09:50", CHECKIN_TO: "16:59",
  CHECKOUT_FROM: "09:50", CHECKOUT_TO: "17:00",
  MIN_STAY_MIN: 120,
  WEEKLY_MIN_DAYS: 3, MONTHLY_MIN_DAYS: 12, MONTHLY_MIN_HOURS: 30,
  MONTHS: ["2027-02","2027-03","2027-04","2027-05","2027-06","2027-07","2027-08","2027-09","2027-10","2027-11","2027-12"],
  LIVE_URL: "https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/",
  DEMO: false,
  UNDO_WINDOW_SEC: 300,
  IDLE_LOCK_SEC: 600,
  TEACHER_PHOTO_MAX_EDGE: 1200, TEACHER_PHOTO_QUALITY: 0.78, TEACHER_PHOTO_MAX: 3,
  // ⚠ 실제 명단이 확정되면 아래 배열만 교체하세요. id 는 유지·추가 가능 (영문·숫자), name 은 화면·인쇄에 그대로 표시
  ARTISTS: [
    { id: "a1", name: "작가 1" },
    { id: "a2", name: "작가 2" },
    { id: "a3", name: "작가 3" },
    { id: "a4", name: "작가 4" },
    { id: "a5", name: "작가 5" },
    { id: "a6", name: "작가 6" },
    { id: "a7", name: "작가 7" },
    { id: "a8", name: "작가 8" }
  ]
};
```

## Google 시트 구조 (`15YnXESZ1fDIYdzYqdS21-eS1xsx_J37PyTHnBaapNHU`)

| 시트 | 열 | 비고 |
| --- | --- | --- |
| `records` | `date, artistId, status, in, out, reasons, note, by, photo, updatedAt, sessions, deleted` | `sessions` = JSON `[{in,out},…]`(다중 입퇴실), `deleted`=`true` 소프트 삭제. `in`=첫 입실, `out`=마지막 퇴실(호환용) |
| `monthly_reports` | `month, activity, photos, updatedAt, by` | 선생님 월간 보고(사진 URL 배열 JSON) |
| `holidays` | `date, name, type(public\|org), updatedAt` | 2027 법정공휴일 24일 시드 + 기관 휴무일 |
| `pins` | `artist_id, salt, pin_hash, fail_count, lock_until, updated_at` | **SHA-256(salt + ':' + PIN)** 해시만. 평문 없음. `admin`·`teacher` 두 행만(작가 PIN 없음) |
| `audit_logs` | `수정 일시, 수정자 구분, 작가, 날짜, 수정 전 값, 수정 후 값, 사유` | 작가 입퇴실·되돌리기, 담당자 수정·삭제·복구·휴일·PIN·복원 기록 |
| `backup_YYYYMMDD_HHmmss` | records와 동일 | JSON 복원 직전 자동 생성(기존 기록 보관) |

## API (Apps Script 웹 앱 `/exec`, schema `hana-residency-checkin-v1`)

**GET** `?schema=hana-residency-checkin-v1&action=meta` (또는 `action=list`)
→ `{ ok:true, schema, serverTime, today, hhmm, holidays[], pinSet: {admin:{…}, teacher:{…}, …} }` — 메타만. `action=listMonthly`는 비인증 거부.

**POST** `Content-Type: text/plain;charset=utf-8` body = `{schema, action, …}`

| action | 인증 | 내용 |
| --- | --- | --- |
| `publicBoard` | 없음(공개) | 오늘 날짜의 전체 작가 기록만 반환 — 메인 카드 상태 배지·입·퇴실 시각 |
| `artistRecords` | 없음(공개) | `{artistId}` 그 작가의 기록만 반환 — 체크인 창 달성 현황 3칸 계산 |
| `verifyStaff` | 담당자/선생님 PIN | `{ok, role}` (화면은 잠금 해제 시 `listAll` 1회 호출로 대체) |
| `listAll` | 담당자/선생님 PIN | records·monthly·holidays·pins메타(+admin은 audit·contact) |
| `checkin` / `checkout` / `undo`(kind `in`\|`out`) | 없음(작가 PIN 없음) | `{artistId, …}` 서버가 KST 운영 기간·요일·휴일·허용 시간 재검증 후 기록. `undo`는 `updatedAt` 기준 5분 이내 |
| `upsertMonthly` | 선생님/담당자 PIN | 월간 보고 저장(사진 dataURL → Drive 업로드) |
| `adminUpsert` / `adminDelete` / `adminRestore` | 담당자 PIN + `reason` | 기록 수정 / 소프트 삭제 / 복구 (사유 없으면 `reason_required`) |
| `adminAddHoliday` / `adminDeleteHoliday` | 담당자 PIN | 휴일 추가/삭제 |
| `replace` | 담당자 PIN | JSON 복원 — 직전 기록을 `backup_YYYYMMDD_HHmmss` 시트에 보관 후 교체 |

> v8에서 작가 PIN 전용이던 `verifyPin` · `adminSetPin` · `adminResetPin`은 서버·화면에서 모두 제거했습니다. (`pins` 시트의 `admin`·`teacher` 해시 행은 그대로)`

## 배포 현황 (2026-12-31, v8)

- **GitHub Pages**: v7 커밋 `9cb6b57` 위에 v8 커밋 `1dbe3db`(index.html·README) → 임시 텍스트 파일 제거 `bd2d165`(최종 HEAD). v8 Pages runs: `52882598635`(2a5fc35, success) · `52882930447`(bd2d165, completed/success). 이전 v6: `2738006` → `177b7e1` → `ef5ba9c` → `c3e2700` 모두 success
- **Apps Script 프로젝트**: `19sE9feLuLKkQVRJeqZH0IIZUrxzxKXUcEplKK8zg6p3DOI7Bq4TYQqxV` · 배포 ID `AKfycbyKPHIEKYHg0xbUX46tds95TE7bj876mRfJ07qDBpzZZbtrJc8SR8JrK9st4xIzdCgS` · **버전 4 (2026. 12. 31. 오전 10:59)** — Code.gs v7(작가 PIN 제거) · `/exec` URL 유지 · 실행 계정 `mechoi@miral.org` · 액세스 모든 사용자. 이전: 버전 3 (2026. 12. 30. 오후 11:26)
- **검증 스크립트**: `scripts/verify_residency_checkin_v8.py` · 결과 JSON `downloads/hana-residency-checkin-261230-v6/verify_v8_results.json` (98/98 PASS)

## Code.gs (v7 — Apps Script 편집기와 동일 · 배포 버전 4)

```javascript
/** 2027 하나 아트 ON · 레지던시 출석부 — Apps Script (Code.gs) v7
 *  운영 기간 2027-02-01 ~ 2027-12-31, 평일 10:00~16:00 (KST)
 *   - 입실 허용 09:50~16:59 / 퇴실·되돌리기 허용 09:50~17:00 / 인정 구간 10:00~16:00
 *   - 작가·보호자 출석 체크: 개인 PIN 없음 — 이름 카드 → 바로 입실·퇴실·되돌리기 (publicBoard / artistRecords / checkin / checkout / undo)
 *   - 담당자·선생님 PIN만 SHA-256 + salt 해시(pins 시트) · 5회 연속 오류 시 5분 잠금 · 서버 측 검증
 *   - records: sessions(JSON [{in,out}]) · deleted(소프트 삭제) · audit_logs · holidays
 *  기준: 하루 합산 인정 체류 2시간(120분) 이상 = 인정일(O) · 주 3일 / 월 12일 / 월 30시간(인정일의 인정 시간만 합산)

 */
const SCHEMA = 'hana-residency-checkin-v1';
const TZ = 'Asia/Seoul';
const SHEET = 'records';
const HEAD = ['date','artistId','status','in','out','reasons','note','by','photo','updatedAt','sessions','deleted'];
const MONTHLY_SHEET = 'monthly_reports';
const MONTHLY_HEAD = ['month','activity','photos','updatedAt','by'];
const HOLIDAY_SHEET = 'holidays';
const HOLIDAY_HEAD = ['date','name','type','updatedAt'];
const PINS_SHEET = 'pins';
const PINS_HEAD = ['artist_id','salt','pin_hash','fail_count','lock_until','updated_at'];
const AUDIT_SHEET = 'audit_logs';
const AUDIT_HEAD = ['수정 일시','수정자 구분','작가','날짜','수정 전 값','수정 후 값','사유'];
const PHOTO_FOLDER_ID = '1LR473sNvMoLQeRJWUyxJtey_drX-wOWL';
const MAX_MONTHLY_PHOTOS = 3;

const PERIOD_START = '2027-02-01';
const PERIOD_END = '2027-12-31';
const CHECKIN_FROM = 590;   // 09:50
const CHECKIN_TO = 1019;    // 16:59
const CHECKOUT_FROM = 590;  // 09:50
const CHECKOUT_TO = 1020;   // 17:00
const MAX_PIN_FAIL = 5;
const PIN_LOCK_MIN = 5;
const UNDO_WINDOW_SEC = 300;
const ARTIST_IDS = ['a1','a2','a3','a4','a5','a6','a7','a8'];
const STAFF_IDS = ['admin','teacher'];
const OFF_STATUSES = ['sick','excused','absent'];
const VALID_STATUSES = ['ok','sick','excused','early','absent'];
// 최초 시드(pins 시트에 해시로만 저장) — 이후 검증은 모두 해시 비교
const STAFF_SEED = { admin: '0715', teacher: '2027' };
// 담당자 모드에서만 표시(공개 화면·포스터에는 노출하지 않음)
const ADMIN_CONTACT = '최미은 간사 · 02-6411-3718';

// 2027년 대한민국 법정공휴일·대체공휴일 (월력요항 2026-06-29 발표 기준, 24일)
const HOLIDAYS_2027 = [
  ['2027-01-01','신정','public'],
  ['2027-02-06','설날 연휴','public'],
  ['2027-02-07','설날','public'],
  ['2027-02-08','설날 연휴','public'],
  ['2027-02-09','대체공휴일(설날)','public'],
  ['2027-03-01','삼일절','public'],
  ['2027-05-01','노동절','public'],
  ['2027-05-03','대체공휴일(노동절)','public'],
  ['2027-05-05','어린이날','public'],
  ['2027-05-13','부처님오신날','public'],
  ['2027-06-06','현충일','public'],
  ['2027-07-17','제헌절','public'],
  ['2027-07-19','대체공휴일(제헌절)','public'],
  ['2027-08-15','광복절','public'],
  ['2027-08-16','대체공휴일(광복절)','public'],
  ['2027-09-14','추석 연휴','public'],
  ['2027-09-15','추석','public'],
  ['2027-09-16','추석 연휴','public'],
  ['2027-10-03','개천절','public'],
  ['2027-10-04','대체공휴일(개천절)','public'],
  ['2027-10-09','한글날','public'],
  ['2027-10-11','대체공휴일(한글날)','public'],
  ['2027-12-25','성탄절','public'],
  ['2027-12-27','대체공휴일(성탄절)','public']
];

let _ensured = false;

/* ── 공통 헬퍼 ─────────────────────────────── */
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function err_(code, message, extra) {
  return json_(Object.assign({ ok: false, error: code, message: message || '' }, extra || {}));
}
function kst_(d, f) { return Utilities.formatDate(d || new Date(), TZ, f); }
function kstToday_(d) { return kst_(d, 'yyyy-MM-dd'); }
function kstHHMM_(d) { return kst_(d, 'HH:mm'); }
function kstMin_(d) {
  const s = kstHHMM_(d);
  return parseInt(s.slice(0, 2), 10) * 60 + parseInt(s.slice(3, 5), 10);
}
function isoNow_() { return new Date().toISOString(); }
function dateStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v).trim();
}
function timeStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'HH:mm');
  return String(v).trim();
}
function isoStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return v.toISOString();
  return String(v).trim();
}
function monthStr_(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM');
  return String(v).trim();
}
function toMin_(hhmm) {
  if (!hhmm) return null;
  const m = String(hhmm).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
function weekdayOf_(ds) { return new Date(ds + 'T00:00:00Z').getUTCDay(); } // 0=일 .. 6=토
function isWeekday_(ds) { const w = weekdayOf_(ds); return w >= 1 && w <= 5; }
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

/* ── 시트 준비(헤더·기본값) ─────────────────── */
function headerMap_(sh) {
  const w = Math.max(sh.getLastColumn(), 1);
  const h = sh.getRange(1, 1, 1, w).getValues()[0].map(function (v) { return String(v == null ? '' : v).trim(); });
  const map = {};
  h.forEach(function (k, i) { if (k) map[k] = i; });
  return map;
}
function ensureCols_(sh, head) {
  const map = headerMap_(sh);
  const missing = head.filter(function (h) { return !(h in map); });
  if (!missing.length) return;
  const col = sh.getLastColumn() + 1;
  sh.getRange(1, col, 1, missing.length).setNumberFormat('@').setValues([missing]);
  try { sh.setFrozenRows(1); } catch (e) {}
}
function ensureTab_(name, head) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0 && sh.getLastColumn() === 0) {
    sh.getRange(1, 1, 1, head.length).setNumberFormat('@').setValues([head]);
    try { sh.setFrozenRows(1); } catch (e) {}
  } else {
    if (sh.getLastRow() === 0) sh.clear();
    ensureCols_(sh, head);
    if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, head.length).setNumberFormat('@').setValues([head]);
  }
  return sh;
}
function ensureAll_() {
  const ss = ss_();
  let r = ss.getSheetByName(SHEET);
  if (!r) r = ss.insertSheet(SHEET);
  if (r.getLastRow() === 0) {
    r.getRange(1, 1, 1, HEAD.length).setNumberFormat('@').setValues([HEAD]);
    try { r.setFrozenRows(1); } catch (e) {}
  } else ensureCols_(r, HEAD);

  ensureTab_(MONTHLY_SHEET, MONTHLY_HEAD);

  const h = ensureTab_(HOLIDAY_SHEET, HOLIDAY_HEAD);
  if (h.getLastRow() < 2) {
    const now = isoNow_();
    const rows = HOLIDAYS_2027.map(function (x) { return [x[0], x[1], x[2], now]; });
    h.getRange(2, 1, rows.length, HOLIDAY_HEAD.length).setNumberFormat('@').setValues(rows);
  }

  ensureTab_(PINS_SHEET, PINS_HEAD);
  const pins = readPins_();
  STAFF_IDS.forEach(function (id) {
    if (!pins[id] || !pins[id].hash) setPinRow_(id, STAFF_SEED[id]);
  });

  ensureTab_(AUDIT_SHEET, AUDIT_HEAD);
  return ss;
}
function ensureOnce_() {
  if (_ensured) return;
  ensureAll_();
  _ensured = true;
}
/** 편집기에서 수동 실행용 */
function setup() { ensureAll_(); return 'ok'; }

/* ── PIN (SHA-256 + salt) ──────────────────── */
function hashPin_(salt, pin) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin, Utilities.Charset.UTF_8);
  return raw.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}
function readPins_() {
  const sh = ss_().getSheetByName(PINS_SHEET);
  if (!sh) return {};
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  const out = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    const id = String(r[map['artist_id']] == null ? '' : r[map['artist_id']]).trim();
    if (!id) continue;
    out[id] = {
      id: id,
      salt: String(r[map['salt']] || ''),
      hash: String(r[map['pin_hash']] || ''),
      fail: Number(r[map['fail_count']] || 0) || 0,
      lockUntil: isoStr_(r[map['lock_until']]),
      updatedAt: isoStr_(r[map['updated_at']])
    };
  }
  return out;
}
function pinRowIndex_(id) {
  const sh = ss_().getSheetByName(PINS_SHEET);
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][map['artist_id']] == null ? '' : v[i][map['artist_id']]).trim() === id) return i + 1;
  }
  return 0;
}
function pinCol_(name, fallback) {
  const sh = ss_().getSheetByName(PINS_SHEET);
  const map = headerMap_(sh);
  return (name in map ? map[name] : fallback) + 1;
}
function setPinRow_(id, pin) {
  const sh = ss_().getSheetByName(PINS_SHEET);
  const salt = Utilities.getUuid();
  const hash = hashPin_(salt, String(pin));
  const idx = pinRowIndex_(id) || (sh.getLastRow() + 1);
  sh.getRange(idx, 1, 1, PINS_HEAD.length).setNumberFormat('@').setValues([[id, salt, hash, '0', '', isoNow_()]]);
}
function clearPinRow_(id) {
  const sh = ss_().getSheetByName(PINS_SHEET);
  const idx = pinRowIndex_(id);
  if (!idx) return;
  sh.getRange(idx, pinCol_('salt', 1), 1, 1).setNumberFormat('@').setValue('');
  sh.getRange(idx, pinCol_('pin_hash', 2), 1, 1).setNumberFormat('@').setValue('');
  sh.getRange(idx, pinCol_('fail_count', 3), 1, 1).setNumberFormat('@').setValue('0');
  sh.getRange(idx, pinCol_('lock_until', 4), 1, 1).setNumberFormat('@').setValue('');
  sh.getRange(idx, pinCol_('updated_at', 5), 1, 1).setNumberFormat('@').setValue(isoNow_());
}
function writePinState_(id, fail, lockUntilIso) {
  const sh = ss_().getSheetByName(PINS_SHEET);
  const idx = pinRowIndex_(id);
  if (!idx) return;
  sh.getRange(idx, pinCol_('fail_count', 3), 1, 1).setNumberFormat('@').setValue(String(fail));
  sh.getRange(idx, pinCol_('lock_until', 4), 1, 1).setNumberFormat('@').setValue(lockUntilIso || '');
  sh.getRange(idx, pinCol_('updated_at', 5), 1, 1).setNumberFormat('@').setValue(isoNow_());
}
function pinState_(row) {
  const now = Date.now();
  const lockMs = row && row.lockUntil ? Date.parse(row.lockUntil) : 0;
  const locked = lockMs > now;
  return { set: !!(row && row.hash), locked: locked, lockUntil: locked ? new Date(lockMs).toISOString() : null, remainingSec: locked ? Math.ceil((lockMs - now) / 1000) : 0 };
}
function verifyPin_(id, pin) {
  const pins = readPins_();
  const row = pins[id];
  if (!row || !row.hash) return { ok: false, error: 'pin_not_set', message: '아직 개인 PIN이 설정되지 않았습니다. 담당자에게 PIN 설정을 요청해 주세요.' };
  const st = pinState_(row);
  if (st.locked) return { ok: false, error: 'locked', message: 'PIN을 5회 잘못 입력해 ' + PIN_LOCK_MIN + '분 동안 잠겼습니다.', remainingSec: st.remainingSec, lockUntil: st.lockUntil };
  if (pin == null || String(pin).length === 0) return { ok: false, error: 'pin_empty', message: 'PIN 4자리를 입력해 주세요.' };
  const matched = hashPin_(row.salt, String(pin)) === row.hash;
  if (matched) {
    if (row.fail || row.lockUntil) writePinState_(id, 0, '');
    return { ok: true };
  }
  const fail = (row.fail || 0) + 1;
  if (fail >= MAX_PIN_FAIL) {
    const until = new Date(Date.now() + PIN_LOCK_MIN * 60 * 1000).toISOString();
    writePinState_(id, 0, until);
    return { ok: false, error: 'locked', message: 'PIN을 5회 잘못 입력해 ' + PIN_LOCK_MIN + '분 동안 잠겼습니다.', remainingSec: PIN_LOCK_MIN * 60, lockUntil: until };
  }
  writePinState_(id, fail, '');
  return { ok: false, error: 'pin_wrong', message: 'PIN이 올바르지 않습니다. (남은 시도 ' + (MAX_PIN_FAIL - fail) + '회)', remaining: MAX_PIN_FAIL - fail };
}
function pinErrJson_(v) {
  const o = { ok: false, error: v.error, message: v.message || '' };
  if (v.remaining !== undefined) o.remaining = v.remaining;
  if (v.remainingSec !== undefined) o.remainingSec = v.remainingSec;
  if (v.lockUntil) o.lockUntil = v.lockUntil;
  return json_(o);
}

/* ── 휴일 ──────────────────────────────────── */
function readHolidays_() {
  const sh = ss_().getSheetByName(HOLIDAY_SHEET);
  if (!sh) return [];
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const ds = dateStr_(v[i][map['date']]);
    if (!ds) continue;
    out.push({
      date: ds,
      name: String(v[i][map['name']] || ''),
      type: String(v[i][map['type']] || 'public'),
      updatedAt: isoStr_(v[i][map['updatedAt']]) || ''
    });
  }
  out.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  return out;
}
function holidayByDate_(ds) {
  const hs = readHolidays_();
  for (let i = 0; i < hs.length; i++) if (hs[i].date === ds) return hs[i];
  return null;
}

/* ── records ───────────────────────────────── */
function readRecords_() {
  const sh = ss_().getSheetByName(SHEET);
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  const out = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    const ds = dateStr_(r[map['date']]);
    if (!ds) continue;
    const id = String(r[map['artistId']] == null ? '' : r[map['artistId']]).trim();
    if (!id) continue;
    out[ds] = out[ds] || {};
    out[ds][id] = recordFromRow_(r, map);
  }
  return out;
}
function recordFromRow_(r, map) {
  const g = function (k) { const i = map[k]; return (i === undefined) ? '' : r[i]; };
  let sessions = [];
  const sraw = g('sessions');
  if (sraw) {
    try {
      const p = JSON.parse(String(sraw));
      if (Array.isArray(p)) {
        sessions = p.filter(function (s) { return s && (s.in || s.out); })
          .map(function (s) { return { in: s.in ? timeStr_(s.in) : null, out: s.out ? timeStr_(s.out) : null }; });
      }
    } catch (e) { sessions = []; }
  }
  const inS = timeStr_(g('in')) || null;
  const outS = timeStr_(g('out')) || null;
  if (!sessions.length && (inS || outS)) sessions = [{ in: inS, out: outS }];
  const firstIn = sessions.length ? (sessions[0].in || null) : null;
  const last = sessions.length ? sessions[sessions.length - 1] : null;
  const lastOut = last ? (last.out || null) : null;
  const delRaw = g('deleted');
  const deleted = delRaw === true || String(delRaw).trim().toLowerCase() === 'true';
  let reasons = [];
  const rr = g('reasons');
  if (rr) reasons = String(rr).split('|').filter(function (x) { return !!x; });
  return {
    status: String(g('status') || 'ok'),
    in: firstIn,
    out: lastOut,
    sessions: sessions,
    reasons: reasons,
    note: String(g('note') || ''),
    by: String(g('by') || 'self'),
    photo: g('photo') ? String(g('photo')) : null,
    updatedAt: isoStr_(g('updatedAt')) || null,
    deleted: deleted
  };
}
function recordRow_(ds, id, rec) {
  const sessions = (Array.isArray(rec.sessions) ? rec.sessions : [])
    .filter(function (s) { return s && (s.in || s.out); })
    .map(function (s) { return { in: s.in || null, out: s.out || null }; });
  const firstIn = sessions.length ? (sessions[0].in || '') : (rec.in || '');
  const lastOut = sessions.length ? (sessions[sessions.length - 1].out || '') : (rec.out || '');
  return [ds, id, rec.status || 'ok', firstIn, lastOut, (rec.reasons || []).join('|'), rec.note || '', rec.by || 'self',
    rec.photo || '', rec.updatedAt || isoNow_(), JSON.stringify(sessions), rec.deleted ? 'true' : ''];
}
function recordIndex_(ds, id) {
  const sh = ss_().getSheetByName(SHEET);
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  for (let i = 1; i < v.length; i++) {
    if (dateStr_(v[i][map['date']]) === ds && String(v[i][map['artistId']] == null ? '' : v[i][map['artistId']]).trim() === id) return i + 1;
  }
  return 0;
}
function getRec_(ds, id) {
  const all = readRecords_();
  return (all[ds] && all[ds][id]) ? all[ds][id] : null;
}
function writeRecord_(ds, id, rec) {
  const sh = ss_().getSheetByName(SHEET);
  const idx = recordIndex_(ds, id);
  const target = idx || (sh.getLastRow() + 1);
  sh.getRange(target, 1, 1, HEAD.length).setNumberFormat('@').setValues([recordRow_(ds, id, rec)]);
}
function deleteRecordRow_(ds, id) {
  const sh = ss_().getSheetByName(SHEET);
  const idx = recordIndex_(ds, id);
  if (idx) sh.deleteRow(idx);
}

/* ── audit_logs ────────────────────────────── */
function auditLog_(actorType, actor, artistId, ds, before, after, reason) {
  const sh = ss_().getSheetByName(AUDIT_SHEET);
  const enc = function (v) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  };
  const row = [kst_(new Date(), 'yyyy-MM-dd HH:mm:ss'), actorType || '', artistId || '', ds || '', enc(before), enc(after), reason || ''];
  sh.getRange(sh.getLastRow() + 1, 1, 1, AUDIT_HEAD.length).setNumberFormat('@').setValues([row]);
}
function readAudit_(limit) {
  const sh = ss_().getSheetByName(AUDIT_SHEET);
  const v = sh.getDataRange().getValues();
  const out = [];
  for (let i = v.length - 1; i >= 1 && out.length < (limit || 300); i--) {
    const r = v[i];
    if (!r[0] && !r[1] && !r[3]) continue;
    out.push({
      at: r[0] instanceof Date ? kst_(r[0], 'yyyy-MM-dd HH:mm:ss') : String(r[0] || ''),
      actorType: String(r[1] || ''),
      artistId: String(r[2] || ''),
      date: dateStr_(r[3]),
      before: String(r[4] == null ? '' : r[4]),
      after: String(r[5] == null ? '' : r[5]),
      reason: String(r[6] || '')
    });
  }
  return out;
}

/* ── monthly_reports ───────────────────────── */
function monthlyObj_() {
  const sh = ss_().getSheetByName(MONTHLY_SHEET);
  if (!sh) return {};
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  const monthly = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    const ym = monthStr_(r[map['month']]);
    if (!ym) continue;
    let photos = [];
    try { photos = r[map['photos']] ? JSON.parse(String(r[map['photos']])) : []; } catch (e) { photos = []; }
    if (!Array.isArray(photos)) photos = [];
    monthly[ym] = {
      activity: r[map['activity']] || '',
      photos: photos.slice(0, MAX_MONTHLY_PHOTOS),
      updatedAt: isoStr_(r[map['updatedAt']]) || null,
      by: r[map['by']] || 'teacher'
    };
  }
  return monthly;
}

/* ── 운영 기간·시간 가드 (KST) ──────────────── */
function guardWindow_(kind) {
  const now = new Date();
  const today = kstToday_(now);
  const min = kstMin_(now);
  if (today < PERIOD_START || today > PERIOD_END) {
    return { ok: false, code: 'out_of_period', message: '레지던시 운영 기간(2027-02-01~2027-12-31)이 아닙니다.' };
  }
  if (!isWeekday_(today)) {
    return { ok: false, code: 'weekend', message: '주말에는 입실·퇴실을 저장할 수 없습니다.' };
  }
  const hol = holidayByDate_(today);
  if (hol) {
    return { ok: false, code: 'holiday', message: '공휴일·휴무일(' + (hol.name || hol.date) + ')에는 입실·퇴실을 저장할 수 없습니다.' };
  }
  if (kind === 'checkin') {
    if (min < CHECKIN_FROM || min > CHECKIN_TO) return { ok: false, code: 'out_of_time', message: '입실은 09:50~16:59에만 기록할 수 있습니다.' };
  } else if (kind === 'checkout' || kind === 'undo') {
    if (min < CHECKOUT_FROM || min > CHECKOUT_TO) return { ok: false, code: 'out_of_time', message: '퇴실·되돌리기는 09:50~17:00에만 기록할 수 있습니다.' };
  }
  return { ok: true, today: today, hhmm: kstHHMM_(now), min: min };
}

/* ── doGet: 비인증 메타만 반환(출결 정보 없음) ── */
function metaObj_() {
  const pins = readPins_();
  const pinSet = {};
  ARTIST_IDS.concat(STAFF_IDS).forEach(function (id) { pinSet[id] = null; });
  Object.keys(pins).forEach(function (id) { pinSet[id] = null; });
  Object.keys(pinSet).forEach(function (id) {
    const r = pins[id];
    const st = r ? pinState_(r) : { set: false, locked: false, lockUntil: null };
    pinSet[id] = { set: !!(r && r.hash), locked: st.locked, lockUntil: st.lockUntil };
  });
  return {
    ok: true,
    schema: SCHEMA,
    serverTime: new Date().toISOString(),
    today: kstToday_(),
    hhmm: kstHHMM_(),
    holidays: readHolidays_(),
    pinSet: pinSet
  };
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.schema !== SCHEMA) return json_({ ok: false, error: 'schema_mismatch' });
  try {
    ensureOnce_();
    if (p.action === 'meta' || p.action === 'list') return json_(metaObj_());
    if (p.action === 'listMonthly') return err_('unauthorized', '인증이 필요합니다.');
    return err_('unknown_action', '알 수 없는 요청입니다.');
  } catch (err) {
    return err_('server_error', String(err && err.message ? err.message : err));
  }
}

/* ── doPost ────────────────────────────────── */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(25000); } catch (lerr) { return err_('busy', '잠시 후 다시 시도해 주세요.'); }
  try {
    ensureOnce_();
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.schema !== SCHEMA) return err_('schema_mismatch', '스키마가 맞지 않습니다.');
    const action = String(body.action || '');
    if (action === 'publicBoard') return actionPublicBoard_(body);
    if (action === 'artistRecords') return actionArtistRecords_(body);
    if (action === 'verifyStaff') return actionVerifyStaff_(body);
    if (action === 'listAll') return actionListAll_(body);
    if (action === 'checkin') return actionCheckin_(body);
    if (action === 'checkout') return actionCheckout_(body);
    if (action === 'undo') return actionUndo_(body);
    if (action === 'upsertMonthly') return actionUpsertMonthly_(body);
    if (action === 'adminUpsert') return actionAdminUpsert_(body);
    if (action === 'adminDelete') return actionAdminDelete_(body);
    if (action === 'adminRestore') return actionAdminRestore_(body);
    if (action === 'adminAddHoliday') return actionAdminAddHoliday_(body);
    if (action === 'adminDeleteHoliday') return actionAdminDeleteHoliday_(body);
    if (action === 'replace') return actionReplace_(body);
    return err_('unknown_action', '알 수 없는 요청입니다.');
  } catch (err) {
    return err_('server_error', String(err && err.message ? err.message : err));
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

/* ── 작가 공개 조회 (개인 PIN 없음) ─────────── */
function actionPublicBoard_(b) {
  const all = readRecords_();
  const today = kstToday_(new Date());
  const out = {};
  out[today] = all[today] || {};
  return json_({ ok: true, today: today, hhmm: kstHHMM_(new Date()), records: out, serverTime: new Date().toISOString() });
}
function actionArtistRecords_(b) {
  const artistId = String(b.artistId || '').trim();
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  const all = readRecords_();
  const records = {};
  Object.keys(all).forEach(function (ds) {
    if (all[ds][artistId]) { records[ds] = {}; records[ds][artistId] = all[ds][artistId]; }
  });
  return json_({ ok: true, artistId: artistId, records: records, serverTime: new Date().toISOString() });
}

/* ── 선생님·담당자 PIN 검증 ─────────────────── */
function actionVerifyStaff_(b) {
  const role = String(b.role || '');
  if (STAFF_IDS.indexOf(role) < 0) return err_('bad_role', '알 수 없는 권한입니다.');
  if (!b.pin) return err_('pin_empty', 'PIN을 입력해 주세요.');
  const v = verifyPin_(role, String(b.pin));
  if (!v.ok) return pinErrJson_(v);
  return json_({ ok: true, role: role });
}
function actionListAll_(b) {
  const role = String(b.role || '');
  if (role !== 'admin' && role !== 'teacher') return err_('unauthorized', '인증이 필요합니다.');
  if (!b.pin) return err_('pin_empty', 'PIN을 입력해 주세요.');
  const v = verifyPin_(role, String(b.pin));
  if (!v.ok) return pinErrJson_(v);
  const pins = readPins_();
  const pinsMeta = {};
  ARTIST_IDS.concat(STAFF_IDS).forEach(function (id) {
    const r = pins[id];
    const st = r ? pinState_(r) : { set: false, locked: false, lockUntil: null };
    pinsMeta[id] = { set: !!(r && r.hash), locked: st.locked, lockUntil: st.lockUntil };
  });
  const out = {
    ok: true, role: role, records: readRecords_(), monthly: monthlyObj_(),
    holidays: readHolidays_(), pins: pinsMeta, serverTime: new Date().toISOString()
  };
  if (role === 'admin') { out.audit = readAudit_(300); out.contact = ADMIN_CONTACT; }
  return json_(out);
}

/* ── 작가 입실·퇴실·되돌리기 ─────────────────── */
function actionCheckin_(b) {
  const artistId = String(b.artistId || '');
  const g = guardWindow_('checkin');
  if (!g.ok) return err_(g.code, g.message);
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  const before = getRec_(g.today, artistId);
  const activeBefore = (before && !before.deleted) ? before : null;
  if (activeBefore && OFF_STATUSES.indexOf(activeBefore.status) >= 0) {
    return err_('off_status', '오늘은 사유 인정·미이용 상태로 처리되어 있어 입실할 수 없습니다. 담당자에게 문의해 주세요.');
  }
  const rec = activeBefore ? Object.assign({}, activeBefore) : { status: 'ok', sessions: [], reasons: [], note: '', by: 'self', photo: null };
  const sessions = (rec.sessions || []).slice();
  const last = sessions[sessions.length - 1];
  if (last && last.in && !last.out) return err_('already_in', '이미 입실한 상태입니다.');
  sessions.push({ in: g.hhmm, out: null });
  rec.sessions = sessions;
  rec.in = sessions[0].in || null;
  rec.out = null;
  if (rec.status !== 'early') rec.status = 'ok';
  if (rec.by !== 'guardian') rec.by = 'self';
  rec.deleted = false;
  rec.updatedAt = isoNow_();
  writeRecord_(g.today, artistId, rec);
  auditLog_('작가', '본인', artistId, g.today, activeBefore, rec, '본인 입실');
  return json_({ ok: true, record: rec, date: g.today, serverTime: new Date().toISOString() });
}
function actionCheckout_(b) {
  const artistId = String(b.artistId || '');
  const g = guardWindow_('checkout');
  if (!g.ok) return err_(g.code, g.message);
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  const before = getRec_(g.today, artistId);
  if (!before || before.deleted) return err_('not_in', '오늘 입실 기록이 없습니다.');
  const sessions = (before.sessions || []).slice();
  const last = sessions[sessions.length - 1];
  if (!last || !last.in) return err_('not_in', '오늘 입실 기록이 없습니다.');
  if (last.out) return err_('not_in', '이미 퇴실한 상태입니다.');
  last.out = g.hhmm;
  sessions[sessions.length - 1] = last;
  const rec = Object.assign({}, before, { sessions: sessions, in: sessions[0].in || null, out: g.hhmm, updatedAt: isoNow_() });
  writeRecord_(g.today, artistId, rec);
  auditLog_('작가', '본인', artistId, g.today, before, rec, '본인 퇴실');
  return json_({ ok: true, record: rec, date: g.today, serverTime: new Date().toISOString() });
}
function actionUndo_(b) {
  const artistId = String(b.artistId || '');
  const kind = String(b.kind || '');
  const g = guardWindow_('undo');
  if (!g.ok) return err_(g.code, g.message);
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  const before = getRec_(g.today, artistId);
  if (!before || before.deleted) return err_('not_in', '되돌릴 기록이 없습니다.');
  const updatedMs = before.updatedAt ? Date.parse(before.updatedAt) : 0;
  if (!updatedMs || (Date.now() - updatedMs) > UNDO_WINDOW_SEC * 1000) {
    return err_('undo_expired', '5분이 지나 되돌릴 수 없습니다. 담당자에게 문의해 주세요.');
  }
  const sessions = (before.sessions || []).slice();
  if (kind === 'in') {
    const last = sessions[sessions.length - 1];
    if (!last || last.out) return err_('not_in', '되돌릴 입실이 없습니다.');
    sessions.pop();
    if (!sessions.length) {
      deleteRecordRow_(g.today, artistId);
      auditLog_('작가', '본인', artistId, g.today, before, null, '입실 되돌리기(취소)');
      return json_({ ok: true, record: null, date: g.today });
    }
    const rec = Object.assign({}, before, { sessions: sessions, in: sessions[0].in || null, out: null, updatedAt: isoNow_() });
    writeRecord_(g.today, artistId, rec);
    auditLog_('작가', '본인', artistId, g.today, before, rec, '입실 되돌리기');
    return json_({ ok: true, record: rec, date: g.today });
  }
  if (kind === 'out') {
    const last = sessions[sessions.length - 1];
    if (!last || !last.out) return err_('not_in', '되돌릴 퇴실이 없습니다.');
    last.out = null;
    sessions[sessions.length - 1] = last;
    const rec = Object.assign({}, before, { sessions: sessions, out: null, updatedAt: isoNow_() });
    writeRecord_(g.today, artistId, rec);
    auditLog_('작가', '본인', artistId, g.today, before, rec, '퇴실 되돌리기');
    return json_({ ok: true, record: rec, date: g.today });
  }
  return err_('bad_request', '알 수 없는 되돌리기 요청입니다.');
}

/* ── 선생님 월간 보고 ───────────────────────── */
function actionUpsertMonthly_(b) {
  const role = String(b.role || '');
  if (role !== 'admin' && role !== 'teacher') return err_('unauthorized', '인증이 필요합니다.');
  const v = verifyPin_(role, String(b.pin || ''));
  if (!v.ok) return pinErrJson_(v);
  const month = String(b.month || '');
  if (!/^\d{4}-\d{2}$/.test(month)) return err_('bad_month', '월 형식이 올바르지 않습니다.');
  const activity = String(b.activity || '').slice(0, 2000);
  const incoming = Array.isArray(b.photos) ? b.photos : [];
  const urls = [];
  if (incoming.length) {
    const folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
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
      try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
      urls.push('https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=1400');
    }
  }
  const updatedAt = isoNow_();
  const msh = ss_().getSheetByName(MONTHLY_SHEET);
  const mv = msh.getDataRange().getValues();
  const map = headerMap_(msh);
  let hit = 0;
  for (let i = 1; i < mv.length; i++) { if (monthStr_(mv[i][map['month']]) === month) { hit = i + 1; break; } }
  const before = hit ? monthlyObj_()[month] || null : null;
  const target = hit || (msh.getLastRow() + 1);
  const mrow = [month, activity, JSON.stringify(urls), updatedAt, role === 'admin' ? 'admin' : 'teacher'];
  msh.getRange(target, 1, 1, MONTHLY_HEAD.length).setNumberFormat('@').setValues([mrow]);
  auditLog_(role === 'admin' ? '담당자' : '선생님', role, '', month, before, { activity: activity.slice(0, 120), photos: urls.length }, '월간 보고 저장');
  return json_({ ok: true, monthly: { month: month, activity: activity, photos: urls, updatedAt: updatedAt, by: role === 'admin' ? 'admin' : 'teacher' } });
}

/* ── 담당자 전용 ───────────────────────────── */
function requireAdmin_(b) {
  if (String(b.role || '') !== 'admin') return { ok: false, resp: err_('forbidden', '담당자 권한이 필요합니다.') };
  if (!b.pin) return { ok: false, resp: err_('pin_empty', 'PIN을 입력해 주세요.') };
  const v = verifyPin_('admin', String(b.pin));
  if (!v.ok) return { ok: false, resp: pinErrJson_(v) };
  return { ok: true };
}
function cleanSessions_(raw) {
  const out = [];
  const arr = Array.isArray(raw) ? raw : [];
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i] || {};
    const iv = s.in ? String(s.in).trim() : '';
    const ov = s.out ? String(s.out).trim() : '';
    if (!iv && !ov) continue;
    if (iv && toMin_(iv) === null) return { error: '입실 시각 형식이 올바르지 않습니다.' };
    if (ov && toMin_(ov) === null) return { error: '퇴실 시각 형식이 올바르지 않습니다.' };
    if (iv && ov && toMin_(ov) < toMin_(iv)) return { error: '퇴실 시각이 입실 시각보다 빠릅니다.' };
    out.push({ in: iv || null, out: ov || null });
  }
  return { sessions: out };
}
function actionAdminUpsert_(b) {
  const a = requireAdmin_(b);
  if (!a.ok) return a.resp;
  const ds = String(b.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return err_('bad_date', '날짜 형식이 올바르지 않습니다.');
  const artistId = String(b.artistId || '');
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  const reason = String(b.reason || '').trim();
  if (!reason) return err_('reason_required', '수정 사유를 입력해 주세요.');
  const r = b.record || {};
  const status = String(r.status || 'ok');
  if (VALID_STATUSES.indexOf(status) < 0) return err_('bad_status', '상태 값이 올바르지 않습니다.');
  let sessions = [];
  if (OFF_STATUSES.indexOf(status) < 0) {
    const cs = cleanSessions_(r.sessions);
    if (cs.error) return err_('bad_time', cs.error);
    sessions = cs.sessions;
    if ((status === 'ok' || status === 'early') && (!sessions.length || !sessions[0].in)) {
      return err_('bad_time', '입실 시각을 입력해 주세요. (미이용·사유 인정은 상태에서 선택)');
    }
    if (status === 'early' && !sessions[sessions.length - 1].out) {
      return err_('bad_time', '일찍 퇴실한 기록은 퇴실 시각을 함께 입력해 주세요.');
    }
  }
  const before = getRec_(ds, artistId);
  const activeBefore = (before && !before.deleted) ? before : null;
  const rec = {
    status: status,
    sessions: sessions,
    in: sessions.length ? (sessions[0].in || null) : null,
    out: sessions.length ? (sessions[sessions.length - 1].out || null) : null,
    reasons: Array.isArray(r.reasons) ? r.reasons : (activeBefore ? activeBefore.reasons : []),
    note: String(r.note || '').slice(0, 200),
    by: String(r.by || 'admin'),
    photo: (activeBefore && activeBefore.photo) ? activeBefore.photo : null,
    updatedAt: isoNow_(),
    deleted: false
  };
  writeRecord_(ds, artistId, rec);
  auditLog_('담당자', 'admin', artistId, ds, activeBefore, rec, reason);
  return json_({ ok: true, record: rec });
}
function actionAdminDelete_(b) {
  const a = requireAdmin_(b);
  if (!a.ok) return a.resp;
  const ds = String(b.date || '');
  const artistId = String(b.artistId || '');
  const reason = String(b.reason || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return err_('bad_date', '날짜 형식이 올바르지 않습니다.');
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  if (!reason) return err_('reason_required', '삭제 사유를 입력해 주세요.');
  const before = getRec_(ds, artistId);
  if (!before || before.deleted) return err_('not_found', '삭제할 기록이 없습니다.');
  const rec = Object.assign({}, before, { deleted: true, updatedAt: isoNow_() });
  writeRecord_(ds, artistId, rec);
  auditLog_('담당자', 'admin', artistId, ds, before, rec, reason);
  return json_({ ok: true, record: rec });
}
function actionAdminRestore_(b) {
  const a = requireAdmin_(b);
  if (!a.ok) return a.resp;
  const ds = String(b.date || '');
  const artistId = String(b.artistId || '');
  const reason = String(b.reason || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return err_('bad_date', '날짜 형식이 올바르지 않습니다.');
  if (ARTIST_IDS.indexOf(artistId) < 0) return err_('bad_artist', '알 수 없는 작가입니다.');
  if (!reason) return err_('reason_required', '복구 사유를 입력해 주세요.');
  const before = getRec_(ds, artistId);
  if (!before || !before.deleted) return err_('not_found', '복구할 삭제 기록이 없습니다.');
  const rec = Object.assign({}, before, { deleted: false, updatedAt: isoNow_() });
  writeRecord_(ds, artistId, rec);
  auditLog_('담당자', 'admin', artistId, ds, before, rec, reason);
  return json_({ ok: true, record: rec });
}
function actionAdminAddHoliday_(b) {
  const a = requireAdmin_(b);
  if (!a.ok) return a.resp;
  const ds = String(b.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return err_('bad_date', '날짜 형식이 올바르지 않습니다.');
  const name = String(b.name || '').trim().slice(0, 60);
  if (!name) return err_('bad_name', '휴일 이름을 입력해 주세요.');
  const type = String(b.type || 'org') === 'public' ? 'public' : 'org';
  const hs = readHolidays_();
  if (hs.some(function (h) { return h.date === ds; })) return err_('exists', '이미 등록된 날짜입니다.');
  const sh = ss_().getSheetByName(HOLIDAY_SHEET);
  sh.getRange(sh.getLastRow() + 1, 1, 1, HOLIDAY_HEAD.length).setNumberFormat('@').setValues([[ds, name, type, isoNow_()]]);
  auditLog_('담당자', 'admin', '', ds, null, { date: ds, name: name, type: type }, String(b.reason || '휴일 추가'));
  return json_({ ok: true, holidays: readHolidays_() });
}
function actionAdminDeleteHoliday_(b) {
  const a = requireAdmin_(b);
  if (!a.ok) return a.resp;
  const ds = String(b.date || '');
  const sh = ss_().getSheetByName(HOLIDAY_SHEET);
  const v = sh.getDataRange().getValues();
  const map = headerMap_(sh);
  let before = null, hit = 0;
  for (let i = 1; i < v.length; i++) {
    if (dateStr_(v[i][map['date']]) === ds) {
      before = { date: ds, name: String(v[i][map['name']] || ''), type: String(v[i][map['type']] || 'public') };
      hit = i + 1;
      break;
    }
  }
  if (!hit) return err_('not_found', '해당 날짜의 휴일이 없습니다.');
  sh.deleteRow(hit);
  auditLog_('담당자', 'admin', '', ds, before, null, String(b.reason || '휴일 삭제'));
  return json_({ ok: true, holidays: readHolidays_() });
}
function actionReplace_(b) {
  const a = requireAdmin_(b);
  if (!a.ok) return a.resp;
  const records = b.records;
  if (!records || typeof records !== 'object' || Array.isArray(records)) return err_('bad_records', '복원할 기록 형식이 올바르지 않습니다.');
  const ss = ss_();
  const rsh = ss.getSheetByName(SHEET);
  const vals = rsh.getDataRange().getValues();
  const previousCount = Math.max(vals.length - 1, 0);
  const stamp = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss');
  const backupName = 'backup_' + stamp;
  const bsh = ss.insertSheet(backupName);
  if (vals.length) bsh.getRange(1, 1, vals.length, vals[0].length).setNumberFormat('@').setValues(vals);
  try { bsh.setFrozenRows(1); } catch (e) {}
  const rows = [];
  Object.keys(records).sort().forEach(function (ds) {
    const day = records[ds] || {};
    Object.keys(day).forEach(function (id) {
      const rec = day[id];
      if (!rec) return;
      const r = Object.assign({}, rec);
      if (!r.updatedAt) r.updatedAt = isoNow_();
      rows.push(recordRow_(ds, id, r));
    });
  });
  rsh.clear();
  rsh.getRange(1, 1, 1, HEAD.length).setNumberFormat('@').setValues([HEAD]);
  if (rows.length) rsh.getRange(2, 1, rows.length, HEAD.length).setNumberFormat('@').setValues(rows);
  auditLog_('담당자', 'admin', '', '', { count: previousCount }, { count: rows.length, backupSheet: backupName }, 'JSON 복원');
  return json_({ ok: true, count: rows.length, previousCount: previousCount, backupSheet: backupName });
}
```

## QR 재생성 (주소가 바뀔 때만)

`QR_ROWS`는 `CONFIG.LIVE_URL`을 `qrcode`(Python) ERROR_CORRECT_M·border 4로 만든 45×45 매트릭스입니다. 주소가 바뀌면 매트릭스를 다시 만들어 `QR_ROWS`와 `qr-checkin.png`를 교체합니다.

## 검증 기록

### 2026-12-31 v8 — 작가 개인 PIN 제거 — **98건 전부 통과 (실패 0)**

대상: GitHub Pages 라이브 `https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/` (커밋 `bd2d165`, Pages run `52882930447` success) · Apps Script 배포 v4 · 402×900 & 1440×900 · 스크립트 `scripts/verify_residency_checkin_v8.py` · 결과 `downloads/hana-residency-checkin-261230-v6/verify_v8_results.json`

| # | 테스트 | 결과 (증거 요약) |
| --- | --- | --- |
| T0 | 랜딩 카드(이름·상태 배지·오늘 입·퇴실 시각) · PIN 입력 칸 0 | PASS 8 — 카드 8장 `작가 1 · 오늘 입실 전 · 출석 전` · `#artistGrid input` 0 · 랜딩에 `PIN` 문구 0 · `비밀번호 없이 누르면 됩니다` · `#ciPinGate`/`#ciPinInput` DOM 0건 |
| T1 | 작가 카드 클릭 → PIN 없이 바로 체크인 창 | PASS 9 — `#checkinModal input` 0 · `#ciAuthed`·`#ciProgress`(이번 주·이번 달 일수·이번 달 시간) 즉시 노출 · `입실하기` 활성·`퇴실하기` 비활성 · 스크린샷 `v8-live-no-pin-402.png` |
| T2 | 입실·퇴실·5분 되돌리기(입실 취소·퇴실 취소)·재입실·2시간 미만 확인창 | PASS 25 — 입실 완료→3초 자동 닫힘→카드 `입실 10:05 · 퇴실 전 · 작업 중 10:05` · `5분 00초 남음` 되돌리기로 `출석 전` 복귀·기록 삭제 · 10:30 퇴실 확인창 문구 정확 일치→`퇴실 완료 10:30`+`2시간 미만` · 퇴실 취소→`작업 중` 복귀 · 12:30 퇴실은 확인창 없이 `퇴실 완료 12:30`·인정 145분(O) · `다시 입실하기`→세션 2개 |
| T3 | 예시 데이터 95건 · 휴일·PIN 관리 탭에서 작가 PIN 섹션 제거 · 달성 현황 3칸 == 공통 집계 | PASS 6 — `#pinTable` 0·`작가 개인 PIN 관리` 없음·`#setPinModal` 0 · `담당자·선생님 PIN` 안내 카드 · 3칸 `4/3일·12/12일·71.7/30시간` = `weekStats`/`calcMonthStats` |
| T4 | 담당자(`0715`)·선생님(`2027`) PIN 잠금 유지 | PASS 10 — 잘못된 PIN 거부·맞는 PIN 통과·잠금 동작 |
| T5 | 비로그인 화면 `빠른 연결` 노출 0 · 금지 용어 0 | PASS 4 — `#adminQuickLinks` 숨김·`빠른 연결` 문구/링크 0 · `지각·조퇴·결석·병가·공결` 0 |
| T6 | 금지 용어: 월별·CSV 3종·A4 인쇄 2종·QR 포스터 + 포스터 작가 PIN 문구 0 | PASS 9 — `조퇴·결석·병가·공결·지각` 0건 · 포스터 `PIN` 0·`내 이름을 눌러` 안내 |
| T7 | 1440×900 카드 클릭 → PIN 없이 체크인 창 · 가로 넘침 0 | PASS 3 — sw=1440=cw |
| T8 | 402×900 전 화면·체크인 창 가로 넘침 0 | PASS 9 — 랜딩·담당자 7패널·체크인 창 모두 sw=402=cw |
| T9 | 콘솔·페이지 오류 0 · 테스트 모드에서 운영 Apps Script 요청 0 | PASS 2 — errors `[]` · `script.google.com` 요청 0건 |
| P1–P3 | 운영 사이트(no `?test=1`) 읽기 전용 | PASS 11 — `GET meta`+`POST publicBoard`만(저장 요청 0건) · 카드 클릭 → PIN 입력 0으로 체크인 창 열림 · 기간 외 안내(`레지던시 운영 기간(2027-02-01~2027-12-31) 전입니다…`) 모달 표시·입실/퇴실 버튼 비활성 · 카드 배지 `출석 전` · 402px 넘침 0 · 콘솔 오류 0 · 스크린샷 `v8-live-prod-no-pin-402.png` |

**서버(Apps Script v4) 라이브 확인**: `GET meta` ok(휴일 24·admin/teacher set true) · `POST publicBoard` → `{ok:true, today:'2026-12-31', records:{'2026-12-31':0}}` · `POST artistRecords {a1}` → ok·기록 0 · `POST checkin/checkout/undo {artistId:'a1'}`(PIN 없음) → `out_of_period`(PIN 오류 아님, 운영 기간 가드 동작) · `verifyPin`·`adminSetPin` → `unknown_action` · `listAll` admin(`0715`)·teacher(`2027`) ok(선생님 응답에 `audit` 없음).
**운영 시트 최종 상태(검증 후, 변경 없음)**: `records` 헤더 1행 · `audit_logs` 헤더 1행 · `monthly_reports` 헤더 1행 · `pins` 3행(헤더 + `admin`·`teacher` 해시, 해시·타임스탬프 그대로) · `holidays` 헤더+24행 · 탭 5개 · `backup_*` 없음.
**산출물**: `downloads/hana-residency-checkin-261230-v6/v8-live-no-pin-402.png`(라이브 `?test=1` 모달) · `v8-live-prod-no-pin-402.png`(라이브 운영 모드) · `v8-local-no-pin-402.png` · `verify_v8_results.json`.

### 2026-12-30 v6 — 보안·정산 고도화 — **114건 전부 통과 (실패 0)**

대상: GitHub Pages 라이브 `https://mechoi-create.github.io/bridgeon-art/hana-art-on/residency-checkin/` (커밋 `ef5ba9c`, Pages run `52773532510` success) · Apps Script 배포 v3 · 모바일 402×900 · 스크립트 `scripts/verify_residency_checkin_v6.py`
운영 시트 쓰기 없음: 실제 페이지는 `GET meta`·관리자/선생님 `listAll`(읽기)만, 테스트 모드는 서버 요청 0건(브라우저 `localStorage` 버퍼 전용).

| # | 테스트 | 결과 (증거 요약) |
| --- | --- | --- |
| 1 | 운영 기간 밖·주말·공휴일·밤 시간 차단 (프론트+서버) | PASS 19 — 2027-01-31(기간 전)·02-06(토)·03-01(삼일절)·08:00·17:01 모두 안내+버튼 비활성+`apiCall` 서버코드(`out_of_period`/`weekend`/`holiday`/`out_of_time`)+미저장. 경계 09:49 비활성/09:50·16:59 허용/17:00 비활성. 기관 휴무일 추가→당일 차단→삭제. 라이브 서버 `POST checkin/checkout/undo` → `out_of_period`. 휴일 24일 로드 |
| 2 | 다른 작가 PIN으로 입실·퇴실·되돌리기 차단(+빈 PIN·5회 잠금) | PASS 14 — 빈 PIN `PIN 4자리를 입력해 주세요.` · 오류 1회 `(남은 시도 4회)`→5회째 `5회 잘못 입력해 잠겼습니다. 5분 00초 후…` 입력 잠금·서버 `locked` · 5분 경과 후 해제 · a4 PIN `2468` 설정 후 `1111`으로 입실/퇴실/되돌리기 모두 `pin_wrong`·미저장 · 초기화 후 `pin_not_set` 안내 |
| 3 | PIN 입력 전 출결 시각·작업 중·현황 비공개 | PASS 20 — 실제 페이지 카드 8장 이름+`PIN 입력 후 확인`만 · `#gridSummary` 숫자 없음 · PIN 전 모달에 개인 시각/현황/입실 버튼 없음 · 공개 화면에 `최미은`·`6411`·`지각`·Apps Script URL 0건 · `GET meta/list`에 `records` 없음, `listMonthly` 거부 · 연락처는 담당자 응답·담당자 화면에만(잠금 후 숨김) · 백업 화면 상태 배지만 |
| 4 | 같은 날 퇴실 후 재입실 시간 합산 | PASS 4 — a2 `10:05~11:00`(55분)+`12:00~13:05`(65분)=**120분 인정(O)** · 라벨 `다시 입실하기` · 모달 `1차 10:05 → 11:00` `2차 12:00 → 13:05` · `오늘 누적 인정 2시간 · 인정일 (O)` |
| 5 | 2시간 미만 퇴실 확인창 지정 문구 | PASS 4 — a7 15:20→15:50 `아직 2시간이 안 됐어요. 지금 퇴실하면 오늘은 출석으로 인정되지 않아요. 그래도 퇴실할까요?` 정확 일치 · 취소 시 미퇴실 · 확인 시 30분 `2시간 미만` 미인정 |
| 6 | 작업 중 임시 현황 vs 퇴실 후 확정 일치 | PASS 2 — a3 10:00 입실→13:00 `1/3일·1/12일·3.0/30시간`, `임시`·`퇴실 후 확정` 배지 → 퇴실 후 동일값·배지 없음·`provisional:false` |
| 7 | 지난 날짜 기록 정정 + 수정 이력(`audit_logs`) | PASS 22 — 2027-02-04 a1 셀 클릭→`10:00~11:30` 저장, 사유 없으면 `수정 사유를 입력해 주세요.` 차단, 셀 `O→미` · audit 최상단 `담당자·a1·2027-02-04·퇴실 시각 누락 정정(테스트)`·전/후 값 · 이력 화면 열람 · `누`(퇴실 누락) 셀에 퇴실 16:00 보정→`O` · 선생님 PIN `2027` 통과·월 변경 시 통계 갱신·보고 저장·인쇄 PDF 2쪽(통계+활동)·CSV · 선생님 화면/서버 수정 권한 차단 · QR 포스터 문구·PDF 1쪽 A4 · 10분 자동 잠금 |
| 8 | 소프트 삭제 후 복구 정상 | PASS 5 — 사유 없으면 차단 → `deleted:true`·셀 비움·삭제 목록 표시 → 복구 사유 입력 → `deleted:false`·셀 `미` 복원·목록에서 제거 |
| 9 | 개인·담당자·선생님·CSV 숫자 100% 일치 | PASS 10 — 예시 95건 기준 8명 전원: 담당자 월별 요약 5열 = 공통 집계 = 선생님 통계 7열 = 월별 CSV = 오늘 CSV · 개인 모달(a1·a3) 3칸 = 공통 집계 · 선생님 CSV 숫자+활동 메모 |
| 10 | 모바일 402px 폭 수정 창·탭·월별 표 넘침 0 | PASS 6 — 문서 `scrollWidth 402` · 담당자 탭 wrap 2줄(362/362) · 월별 요약 고정 열이 스크롤 없이 먼저 보임(usedL 106, timeR 212) · 수정 창 `0~402`, 입실 bottom 442 < 퇴실 top 472(세로 배치) · 전 패널·선생님 화면 402 |
| 11 | 테스트 기록이 운영 Google 시트에 남지 않음 | PASS 8 — 테스트 모드에서 `script.google.com` 요청 **0건** · 라이브 실제 페이지는 meta/읽기만 · 검증 직후 운영 시트 `records` 1행(헤더)·`monthly_reports` 1행·`audit_logs` 1행·`pins` 3행(헤더+admin+teacher, 해시만)·`holidays` 25행(헤더+24)·`backup_*` 없음 |

**서버 쓰기 경로 라이브 스모크(검증 후 전부 정리)**: `adminSetPin`→5회 오류 잠금(해시 행, `locked` 응답)→`adminResetPin`, `adminUpsert`(사유 필수·선생님 `forbidden`)→`adminDelete`(deleted)→`adminRestore`, `adminAddHoliday`→`adminDeleteHoliday`, `replace {}`→`backup_20261230_232955` 시트 생성 → 전부 gog로 행 정리·백업 시트 삭제 후 최종 상태 확인.

**v6 산출물 (`downloads/hana-residency-checkin-261230-v6/`)**: `verify_v6_results.json` · `hana-residency-poster-2027.pdf/.png`(A4 1쪽, 595×842) · `hana-residency-attendance-2027-02.pdf`(2쪽) · `hana-residency-teacher-report-2027-02.pdf`(2쪽) · CSV 3종(`attendance`·`today`·`teacher-report`) · 스크린샷 `v6-live-landing-402.png`·`v6-live-gate-402.png`·`v6-live-admin-monthly-402.png`·`v6-live-admin-manage-402.png`·`v6-live-admin-poster-402.png`·`v6-live-edit-modal-402.png`

### 이전 버전 기록 (요약)

- **v5 (2026-12-30)** — 체크인 모달 사유·메모 제거, 109건 통과 (`scripts/verify_residency_checkin_v5.py`)
- **v4 (2026-12-30)** — 체크인 모달 본인 달성 현황 3칸, 53건 통과
- **v3 (2026-12-30)** — `지각` 제거 · 자유 이용 · 1회 2시간+ 인정일 · 주3일/월12일/월30시간, 75건 통과
- **실연동 E2E (2026-12-30)** — 86건 통과 (`scripts/verify_residency_checkin_real.py`)
- 전체 이력·스크린샷: `downloads/hana-residency-checkin-261230/`

## 기존 페이지와의 관계

이 출석부는 `hana-art-on/residency-checkin/` 안에서 독립 동작하며, 같은 저장소의 다른 페이지(모집 사이트·설명회 신청)·다른 시트와는 연결되어 있지 않습니다.
