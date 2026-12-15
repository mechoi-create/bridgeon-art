/**
 * 밀알복지재단 교육지원사업 설명회 — 참가 신청 접수 웹앱
 * ------------------------------------------------------------------
 * pages/edu-briefing/index.html 의 자동 마감·접수 기능이 쓰는 서버 코드입니다.
 *
 *  하는 일
 *   1) doGet  ?action=count  → 지금까지 오프라인 접수 건수(팀 수)를 돌려줍니다.
 *                              페이지는 이 값이 50 이상이면 오프라인 선택지를 자동으로 닫습니다.
 *   2) doPost (JSON, text/plain) → 신청 1건을 시트에 저장합니다.
 *                              저장 직전에 잠금(LockService)을 걸어 50팀을 넘기지 않습니다.
 *                              이미 50팀이면 { ok:false, code:"OFFLINE_FULL" } 을 돌려줍니다.
 *
 *  준비물: 구글 스프레드시트 1개 + 이 스크립트(시트에서 [확장 프로그램] > [Apps Script]로 열면 연결됨)
 *  배포  : [배포] > [새 배포] > 유형 '웹 앱'
 *          - 실행 계정: 나
 *          - 액세스 권한: 모든 사용자
 *          배포 후 나오는 .../exec 주소를 index.html 의 GAS_WEBAPP_URL 에 넣습니다.
 *          (수정할 때마다 [배포 관리] > 연필 > 버전 '새 버전' > 배포)
 */

/** 시트 이름 (없으면 스크립트가 자동으로 만들어 머리글을 채웁니다) */
var SHEET_NAME = '신청접수';

/** 웹앱을 시트에 연결하지 않고 따로 만든 경우에만 스프레드시트 ID를 넣으세요. */
var SPREADSHEET_ID = '';

/** 화면 안내 정원(팀) */
var DISPLAY_CAP = 50;
/** 실제 시트 오프라인 접수 상한(팀, 노쇼 대비 여유분 포함). 장애인(본인)·보호자 구분 없이 1건 = 1팀 */
var OFFLINE_CAP = 60;

/** 같은 신청이 두 번 들어왔을 때 중복으로 볼 시간(초) */
var DEDUPE_SECONDS = 90;

var HEADERS = [
  '접수시각', '접수번호', '참석인원', '이름', '연락처', '지역',
  '교육지원 대상자 연령', '관심분야', '참석방법', '총 참석인원(명)',
  '밀알 교육지원 참여경험', '유입경로'
];

/* ---------------------------------------------------------------- 유틸 */

function getSheet_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { ss = null; }
  if (!ss && SPREADSHEET_ID) ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (!ss) {
    throw new Error('스프레드시트를 찾지 못했습니다. 시트에서 [확장 프로그램] > [Apps Script]로 열거나 SPREADSHEET_ID를 채워 주세요.');
  }
  // 접수시각이 한국 시간으로 보이도록 시트 시간대를 고정합니다.
  if (ss.getSpreadsheetTimeZone() !== 'Asia/Seoul') ss.setSpreadsheetTimeZone('Asia/Seoul');
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#E4F2DC');
    sh.setColumnWidth(1, 150);
    sh.setColumnWidth(5, 130);
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  } else {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  // 연락처 열은 글자로 저장(앞자리 0이 사라지거나 숫자·날짜로 바뀌지 않게)
  sh.getRange('E:E').setNumberFormat('@');
  sh.getRange('A2:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  return sh;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function str_(v) { return v === null || v === undefined ? '' : String(v).trim(); }

function isOffline_(attend) { return str_(attend).indexOf('오프라인') === 0; }

/** 시트의 오프라인 접수 건수 */
function countOffline_(sh) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  var n = 0;
  for (var i = 0; i < values.length; i++) {
    if (isOffline_(values[i][8])) n++;   // 9번째 열 = 참석방법
  }
  return n;
}

function countAll_(sh) {
  var last = sh.getLastRow();
  return last < 2 ? 0 : last - 1;
}

function digits_(v) { return str_(v).replace(/[^0-9]/g, ''); }

/** 최근 DEDUPE_SECONDS 안에 같은 연락처로 접수된 건이 있으면 그 접수번호를 돌려줍니다. */
function findRecentDuplicate_(sh, phone) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var rows = Math.min(last - 1, 40);
  var startRow = last - rows + 1;
  var values = sh.getRange(startRow, 1, rows, HEADERS.length).getValues();
  var now = new Date().getTime();
  var target = digits_(phone);
  if (!target) return 0;
  for (var i = values.length - 1; i >= 0; i--) {
    var at = values[i][0];
    var t = at instanceof Date ? at.getTime() : new Date(at).getTime();
    if (!t || now - t > DEDUPE_SECONDS * 1000) continue;
    if (digits_(values[i][4]) === target) return values[i][1] || 0;
  }
  return 0;
}

/* ---------------------------------------------------------------- GET */

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'count';
  try {
    var sh = getSheet_();
    if (action === 'ping') {
      return json_({ ok: true, pong: true, sheet: sh.getName() });
    }
    var offline = countOffline_(sh);
    return json_({
      ok: true,
      offline: Math.min(offline, DISPLAY_CAP),
      actualOffline: offline,
      cap: DISPLAY_CAP,
      actualCap: OFFLINE_CAP,
      remaining: Math.max(0, DISPLAY_CAP - offline),
      full: offline >= OFFLINE_CAP,
      total: countAll_(sh)
    });
  } catch (err) {
    return json_({ ok: false, code: 'SERVER_ERROR', message: String(err && err.message || err) });
  }
}

/* ---------------------------------------------------------------- POST */

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      var raw = e.postData.contents;
      try {
        body = JSON.parse(raw);
      } catch (err) {
        body = e.parameter || {};        // 혹시 폼 인코딩으로 들어온 경우
      }
    } else if (e && e.parameter) {
      body = e.parameter;
    }

    var name = str_(body.name);
    var phone = str_(body.phone);
    var attend = str_(body.attend);

    if (!name || !phone || !attend) {
      return json_({ ok: false, code: 'INVALID', message: '필수 항목이 비어 있습니다.' });
    }

    // 동시 접수 방지: 잠금을 잡은 뒤에 인원을 다시 확인합니다.
    lock.waitLock(30000);
    var sh = getSheet_();

    var dup = findRecentDuplicate_(sh, phone);
    if (dup) {
      var curOffline = countOffline_(sh);
      return json_({ ok: true, duplicate: true, seq: dup, offline: Math.min(curOffline, DISPLAY_CAP), cap: DISPLAY_CAP });
    }

    var offline = countOffline_(sh);
    if (isOffline_(attend) && offline >= OFFLINE_CAP) {
      return json_({
        ok: false,
        code: 'OFFLINE_FULL',
        message: '오프라인 신청이 마감되었습니다. 유튜브 온라인으로 참여해 주세요.',
        offline: Math.min(offline, DISPLAY_CAP),
        cap: DISPLAY_CAP
      });
    }

    var seq = countAll_(sh) + 1;
    sh.appendRow([
      new Date(),
      seq,
      str_(body.kind),
      name,
      phone,                // 연락처 열(E)은 getSheet_에서 '글자' 서식으로 고정됨
      str_(body.region),
      str_(body.age),
      str_(body.interest),
      attend,
      str_(body.guardian),
      str_(body.experience),
      str_(body.source) || 'edu-briefing'
    ]);

    var afterOffline = isOffline_(attend) ? offline + 1 : offline;
    return json_({
      ok: true,
      seq: seq,
      offline: Math.min(afterOffline, DISPLAY_CAP),
      actualOffline: afterOffline,
      cap: DISPLAY_CAP,
      actualCap: OFFLINE_CAP,
      remaining: Math.max(0, DISPLAY_CAP - afterOffline)
    });
  } catch (err) {
    return json_({ ok: false, code: 'SERVER_ERROR', message: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (err2) {}
  }
}

/* ---------------------------------------------------------------- 테스트용 */

/** 편집기에서 실행하면 시트 머리글을 만들고 현재 집계를 로그로 보여 줍니다. */
function testSetup() {
  var sh = getSheet_();
  var offline = countOffline_(sh);
  Logger.log('시트: %s / 전체 %s건 / 오프라인 %s팀 (%s팀 중)', sh.getName(), countAll_(sh), offline, OFFLINE_CAP);
}
