/**
 * Api.gs — v7.0 GitHub Pages 정적 화면용 JSON API + 기존 주소 리다이렉트
 * · 모든 요청은 key(팀 입장 비밀번호)가 맞아야 데이터를 돌려준다. (비밀번호는 이 파일에만 있음)
 * · POST  body: {"action":"함수명","args":[...],"key":"...."}   (Content-Type: text/plain → CORS 프리플라이트 없음)
 * · GET   ?api=함수명&key=....&args=[...]                        → JSON
 * · GET   ?api=함수명&key=....&args=[...]&cb=콜백명              → JSONP  콜백명({...});
 * · 일반 접속(?id=·?labels=·?dbg=)은 GitHub Pages 새 주소로 넘긴다. (기존 QR·북마크 유지)
 */
const API_KEY_ = "__KEY__";
const PAGES_URL_ = 'https://mechoi-create.github.io/bridgeon-art/';

// 화면에서 부를 수 있는 서버 함수 (이 목록에 없는 함수는 실행되지 않음)
const API_FUNCS_ = {
  getData: getData,
  getBasket: getBasket, setBasket: setBasket, addToBasket: addToBasket,
  saveWorks: saveWorks, saveWork: saveWork,
  addLogs: addLogs, returnLogs: returnLogs, updateLog: updateLog,
  deleteWorks: deleteWorks, getChanges: getChanges, exportList: exportList,
  setPhotoLinks: setPhotoLinks, uploadPhoto: uploadPhoto, linkPhotosFromFolder: linkPhotosFromFolder,
  ignorePhotos: ignorePhotos, ignoreDup: ignoreDup, mergeWorks: mergeWorks,
  saveArtistIntros: saveArtistIntros, getLabelData: getLabelData, markLabeled: markLabeled
};

function apiOut_(o, cb) {
  if (cb) return ContentService.createTextOutput(cb + '(' + JSON.stringify(o) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function apiRun_(action, args, key) {
  try {
    if (String(key || '') !== API_KEY_) return { ok: false, error: '비밀번호가 맞지 않습니다.' };
    const fn = API_FUNCS_[action];
    if (typeof fn !== 'function') return { ok: false, error: '없는 기능입니다: ' + action };
    return { ok: true, data: fn.apply(null, args || []) };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.api) {
    let a = [];
    try { a = p.args ? JSON.parse(p.args) : []; } catch (err) { a = []; }
    return apiOut_(apiRun_(p.api, a, p.key), p.cb || '');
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
  return apiOut_(apiRun_(q.action, q.args, q.key), q.cb || '');
}
