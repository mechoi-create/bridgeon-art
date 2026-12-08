/**
 * Api.gs — v7.1 GitHub Pages 정적 화면용 JSON API + 기존 주소 리다이렉트
 * · 모든 요청은 key(팀 입장 비밀번호)가 맞아야 데이터를 돌려준다. (비밀번호는 이 파일에만 있음)
 * · 요청에 user(처리자 이름)가 있으면 이 실행 동안 who_()가 그 이름을 우선 쓴다. (시트 '처리자' 열)
 * · POST  body: {"action":"함수명","args":[...],"key":"....","user":"이름"}   (Content-Type: text/plain → CORS 프리플라이트 없음)
 * · GET   ?api=함수명&key=....&user=이름&args=[...]                        → JSON
 * · GET   ?api=함수명&key=....&user=이름&args=[...]&cb=콜백명              → JSONP  콜백명({...});
 * · 일반 접속(?id=·?labels=·?dbg=)은 GitHub Pages 새 주소로 넘긴다. (기존 QR·북마크 유지)
 */
const API_KEY_ = "__KEY__";
const PAGES_URL_ = 'https://mechoi-create.github.io/bridgeon-art/';

// 요청 하나가 도는 동안의 처리자 이름 (Api 진입 때 채우고 끝나면 비운다)
var CURRENT_API_USER_ = '';

// 화면에서 부를 수 있는 서버 함수 (이 목록에 없는 함수는 실행되지 않음)
const API_FUNCS_ = {
  getData: getData,
  getBasket: getBasket, setBasket: setBasket, addToBasket: addToBasket,
  saveWorks: saveWorks, saveWork: saveWork,
  addLogs: addLogs, returnLogs: returnLogs, updateLog: updateLog,
  deleteWorks: deleteWorks, getChanges: getChanges, exportList: exportList,
  setPhotoLinks: setPhotoLinks, uploadPhoto: uploadPhoto, linkPhotosFromFolder: linkPhotosFromFolder,
  ignorePhotos: ignorePhotos, ignoreDup: ignoreDup, mergeWorks: mergeWorks,
  saveArtistIntros: saveArtistIntros, getLabelData: getLabelData, markLabeled: markLabeled,
  echoUser: echoUser
};

// 화면이 보낸 이름 다듬기 (줄바꿈·과한 공백 제거, 40자까지)
function apiUserName_(u) {
  return String(u == null ? '' : u).replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
}

// 확인용(읽기 전용): 이 요청에서 who_()가 누구로 잡히는지 돌려준다. 시트는 건드리지 않는다.
function echoUser() {
  return { sent: CURRENT_API_USER_, who: who_() };
}

function apiOut_(o, cb) {
  if (cb) return ContentService.createTextOutput(cb + '(' + JSON.stringify(o) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function apiRun_(action, args, key, user) {
  try {
    if (String(key || '') !== API_KEY_) return { ok: false, error: '비밀번호가 맞지 않습니다.' };
    CURRENT_API_USER_ = apiUserName_(user);
    const fn = API_FUNCS_[action];
    if (typeof fn !== 'function') return { ok: false, error: '없는 기능입니다: ' + action };
    return { ok: true, data: fn.apply(null, args || []) };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  } finally {
    CURRENT_API_USER_ = '';
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.api) {
    let a = [];
    try { a = p.args ? JSON.parse(p.args) : []; } catch (err) { a = []; }
    return apiOut_(apiRun_(p.api, a, p.key, p.user), p.cb || '');
  }
  if (p.action === 'timing') {
    if (String(p.key || '') !== API_KEY_) return apiOut_({ ok: false, error: '비밀번호가 맞지 않습니다.' });
    return timingJson_(p);
  }
  const q = [];
  if (p.id) q.push('id=' + encodeURIComponent(p.id));
  if (p.labels) q.push('labels=' + encodeURIComponent(p.labels));
  if (p.dbg) q.push('dbg=' + encodeURIComponent(p.dbg));
  const to = PAGES_URL_ + (q.length ? '?' + q.join('&') : '');
  const html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">'
    + '<meta http-equiv="refresh" content="0;url=' + to + '">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>브릿지온아르떼 작품관리</title>'
    + '<style>body{font-family:"Apple SD Gothic Neo","Malgun Gothic",sans-serif;padding:28px;line-height:1.6;color:#222}</style>'
    + '</head><body><p>브릿지온아르떼 작품관리가 새 주소로 옮겨졌습니다.</p>'
    + '<p><a href="' + to + '">' + to + '</a></p>'
    + '<script>location.replace(' + JSON.stringify(to) + ');</script>'
    + '</body></html>';
  return ContentService.createTextOutput(html).setMimeType(ContentService.MimeType.HTML);
}

function doPost(e) {
  let q = {};
  try { q = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { q = {}; }
  return apiOut_(apiRun_(q.action, q.args, q.key, q.user), q.cb || '');
}
