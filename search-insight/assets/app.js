/* 밀알문화예술센터 Search Insight v3
   정적 사이트(GitHub Pages)용. 데이터는 data/report.json·data/items.json 에서 읽는다.
   인사이트는 규칙 기반 요약이며 AI 분석이 아니다. */
(function () {
  "use strict";

  var R = null, ITEMS = [], META = {}, DATA_START = "", DATA_END = "", NEWS_FROM = "", TODAY = "";
  var STATUS = null;   /* data/update_status.json — 마지막 수집 결과(자동/수동·성공/실패·신규 건수) */
  var viewRoot = null, tipEl = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  /* 화면에 내보내기 전에 내부 개발 용어(파일명·작업 순위·키 이름·설정 이름)를 일반 문구로 바꾼다. */
  function sanitizeNote(s) {
    var t = String(s == null ? "" : s);
    t = t.replace(/\(\s*\d순위\s*[:：][^)]*\)/g, " ");
    t = t.replace(/\d순위\s*\([^)]*\)\s*[:：]?\s*/g, " ");
    t = t.replace(/\d순위\s*[:：]?\s*/g, " ");
    /* 설정 파일·키 이름·수집 명령·API 매개변수가 화면에 그대로 나오지 않게 일반 말로 바꾼다. */
    t = t.replace(/data\/items\.json\s*자체\s*홍보\(own=1\)·?\s*날짜\s*확인\s*문서\s*\/\s*report\.json\s*trend/g, "수집 문서 중 자체 홍보·날짜 확인 문서와 검색 관심도");
    t = t.replace(/\breport\.json\s+reactions\.media_weights\.outlet_map\b/g, "매체 유형 사전");
    t = t.replace(/reactions\.media_weights\.outlet_map/g, "매체 유형 사전");
    t = t.replace(/scripts\/outlets\.py/g, "매체 유형 사전");
    t = t.replace(/\(\s*매체 유형 사전\s*,\s*매체 유형 사전\s*\)/g, "(매체 유형 사전)");
    t = t.replace(/\(?\s*(?:notice\.do|centernews)[^)]*?(\d+)\s*건\s*\)/gi, " $1건");
    t = t.replace(/notice\.do\s*·\s*centernews/gi, "공지·소식");
    t = t.replace(/notice\.do|centernews/gi, "공지·소식");
    t = t.replace(/\(?\s*own=1\s*\)?/g, "");
    t = t.replace(/\breport\.json\s+trend\b/g, "검색 관심도");
    t = t.replace(/정규식/g, "분류 규칙");
    /* 수집 방식·정렬·주소를 가리키는 기술 표기는 화면에 보이는 쉬운 말로 바꾼다. */
    t = t.replace(/정확도순\s*\(\s*sort=sim\s*\)/g, "정확도순");
    t = t.replace(/\(\s*sort=sim\s*\)/g, "");
    t = t.replace(/shortcode/g, "게시물 주소");
    t = t.replace(/한국\s*시간\s*\(\s*KST\s*\)/g, "한국 시간");
    t = t.replace(/이미지\s*alt/g, "이미지 대체 설명");
    t = t.replace(/기사\s*URL\s*도메인/g, "기사 주소의 도메인");
    t = t.replace(/원문\s*URL\s*기준/g, "원문 주소 기준");
    t = t.replace(/실제\s*페이지의\s*메타데이터/g, "실제 페이지의 정보");
    t = t.replace(/페이지\s*메타데이터/g, "페이지 정보");
    t = t.replace(/메타데이터/g, "페이지 정보");
    t = t.replace(/자동\s*수집\s*워크플로우\s*파일/g, "자동 수집 설정 파일");
    t = t.replace(/GitHub\s*Actions에서\s*Secrets를\s*등록하고/g, "자동 수집 비밀 설정을 넣고");
    t = t.replace(/GitHub\s*Actions/g, "자동 수집");
    t = t.replace(/Secrets/g, "비밀 설정");
    t = t.replace(/\.github\/workflows\/[\w.\-]+/g, "자동 수집 설정 파일");
    t = t.replace(/update-search-insight\.ya?ml/g, "자동 수집 설정");
    t = t.replace(/collect_update\.py/g, "수집 프로그램");
    /* 유튜브 공개 통계를 가리키는 말은 일반 사용자용 문구로 바꾼다. */
    t = t.replace(/YouTube\s+Data(?:\s+API)?(?:\s+v3)?(?:\s+statistics)?(?:\s*(?:의|[·,])\s*)?(?:videos\.list\([^)]*\))?/g, "유튜브 공식 통계");
    t = t.replace(/영상\s*ID\s*(\d+)\s*개/g, "영상 $1개");
    t = t.replace(/영상\s*ID별로/g, "영상별로");
    t = t.replace(/네이버 블로그 공감 API\(apis\.naver\.com[^)]*\)/g, "네이버 블로그 공감");
    t = t.replace(/네이버 데이터랩 검색어 트렌드 API\s*\([^)]*naverapihub[^)]*\)/g, "네이버 데이터랩 검색어 트렌드");
    t = t.replace(/네이버 검색 API\(news\.json\)는/g, "네이버 뉴스 검색은");
    t = t.replace(/네이버 검색 API\(news\.json\)/g, "네이버 뉴스 검색");
    t = t.replace(/\bnews\.json\b/g, "뉴스 검색");
    t = t.replace(/\(start\s*=\s*1001\s*요청\s*시\s*오류\s*확인\)/g, "");
    t = t.replace(/\(start\s*최대\s*1000\s*·\s*100건×10페이지\)/g, "(한 번에 100건씩 10페이지)");
    t = t.replace(/start\s*=\s*1001|start\s*최대\s*1000/g, "요청 한도");
    t = t.replace(/pd=3\s*·\s*ds\s*·\s*de/g, "기간 필터");
    t = t.replace(/part=snippet\s*,\s*statistics/g, "");
    t = t.replace(/reactionType=like/g, "공감");
    t = t.replace(/commentCount/g, "댓글 수");
    t = t.replace(/댓글 수\s*\(\s*댓글 수\s*\)/g, "댓글 수");
    t = t.replace(/['‘’]?공감\s*\(\s*like\s*\)['‘’]?/gi, "공감");
    t = t.replace(/<time(?:\s+[^>]*)?>/gi, "페이지 발행일 표기");
    t = t.replace(/\(\s*start\s*=\s*\d+\s*\)/gi, "");
    /* 비밀 키를 가리키는 말은 화면에서 ‘인증 키’로 부른다. */
    t = t.replace(/API\s*키/g, "인증 키");
    /* API라는 기술 용어는 화면에서 뺀다. 조사가 어색해지지 않도록 문구째 바꾼다. */
    t = t.replace(/공감\s*API\s*와/g, "공감과");
    t = t.replace(/네이버\s*블로그\s*공감\s*API(?:\s*\([^)]*\))?\s*와/g, "네이버 블로그 공감과");
    t = t.replace(/네이버\s*블로그\s*공감\s*API(?:\s*\([^)]*\))?/g, "네이버 블로그 공감");
    t = t.replace(/네이버\s*뉴스\s*검색\s*API\s*와/g, "네이버 뉴스 검색과");
    t = t.replace(/네이버\s*뉴스\s*검색\s*API\s*는/g, "네이버 뉴스 검색은");
    t = t.replace(/네이버\s*뉴스\s*검색\s*API|네이버\s*뉴스\s*API/g, "네이버 뉴스 검색");
    t = t.replace(/네이버\s*데이터랩\s*검색어\s*트렌드\s*API/g, "네이버 데이터랩 검색어 트렌드");
    t = t.replace(/네이버\s*검색\s*API\s*는/g, "네이버 검색은");
    t = t.replace(/네이버\s*검색\s*API\s*가/g, "네이버 검색이");
    t = t.replace(/네이버\s*검색\s*API\s*와/g, "네이버 검색과");
    t = t.replace(/네이버\s*API\s*가/g, "네이버 검색이");
    t = t.replace(/네이버\s*검색\s*API|네이버\s*API/g, "네이버 검색");
    t = t.replace(/유튜브\s*검색\s*API\s*는/g, "유튜브 검색은");
    t = t.replace(/검색\s*API\s*가/g, "검색 결과가");
    t = t.replace(/검색\s*API\s*는/g, "검색은");
    t = t.replace(/(^|[.!?]\s*)API\s*는/g, "$1검색은");
    t = t.replace(/([가-힣]+)\s*검색\s*API/g, "$1 검색");
    t = t.replace(/API\s*한도/g, "검색 한도");
    t = t.replace(/API\s*수집분/g, "처음 받은 기사");
    t = t.replace(/API\s*수집\s*범위/g, "처음 받은 범위");
    t = t.replace(/외부\s*API\s*호출\s*없음/g, "외부 검색 없음");
    t = t.replace(/\s*API/g, "");
    t = t.replace(/data\/items\.json의\s*제목\(t\)·요약\(n\)/g, "수집 문서의 제목·요약");
    t = t.replace(/\(t\)\s*·\s*요약\(n\)|제목\(t\)|요약\(n\)/g, "제목·요약");
    t = t.replace(/data\/date_cache\.json/g, "날짜 확인 기록");
    t = t.replace(/search-insight\/scripts\/[\w.\-]+/g, "수집 프로그램");
    t = t.replace(/\bscripts\/[\w.\-]+/g, "수집·분류 규칙");
    t = t.replace(/data\/items\.json/g, "수집 문서");
    t = t.replace(/data\/report\.json/g, "집계 데이터");
    t = t.replace(/\breport\.json\b/g, "집계 데이터");
    t = t.replace(/\bitems\.json\b/g, "수집 문서");
    t = t.replace(/NAVER_CLIENT_ID|NAVER_CLIENT_SECRET|YOUTUBE_API_KEY/g, "인증 키");
    t = t.replace(/meta\.confirmed_partners|CONFIRMED_PARTNERS/g, "확인된 협력기관 목록");
    t = t.replace(/videos\.list\([^)]*\)/g, "영상 통계");
    t = t.replace(/article:published_time|datePublished|<time\s+datetime>/gi, "페이지 발행일 표기");
    t = t.replace(/(페이지 발행일 표기)(?:\s*[·,]\s*페이지 발행일 표기)+/g, "$1");
    t = t.replace(/\(\s*\)/g, "");
    t = t.replace(/\s+/g, " ").trim();
    return t;
  }
  function esc(s) {
    return sanitizeNote(String(s == null ? "" : s)).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }
  function num(n) {
    if (n == null || isNaN(n)) return "-";
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function pct(n, d) {
    if (!d) return "0%";
    return (Math.round((n / d) * 1000) / 10) + "%";
  }
  function signed(n) { return (n > 0 ? "+" : "") + num(n); }
  function josa(word, withB, noB) {
    var t = String(word || ""), c = t.charCodeAt(t.length - 1);
    if (isNaN(c) || c < 0xAC00 || c > 0xD7A3) return noB;
    return ((c - 0xAC00) % 28) ? withB : noB;
  }
  function nz(v) { return v == null ? "" : String(v); }

  /* ───────────── 제목·매체 표기 정리(화면 표시 전용) ─────────────
     수집 원문은 그대로 두고, 제목·매체 이름을 그릴 때만 걷어 낸다.
     · HTML 엔티티(&#39; 등) 해제 · 자모 분리 방지(NFC) · 끝에 붙은 ‘> 뉴스’
     · ‘제공(보도 사진)’·‘보도 사진 제공’ 같은 사진 크레딧 · 해시태그 덩어리 · ‘....’
     · 쉼표 뒤에 붙은 띄어쓰기 소실(제목에서만) */
  function decodeEntities(s) {
    return String(s == null ? "" : s)
      .replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); })
      .replace(/&nbsp;/gi, " ").replace(/&quot;/gi, '"').replace(/&apos;/gi, "'")
      .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&amp;/gi, "&");
  }
  function nfc(s) {
    var t = String(s == null ? "" : s);
    try { return t.normalize("NFC"); } catch (e) { return t; }
  }
  var RE_HASHTAGS = /(?:\s*[#＃][^\s#＃]{1,30}){2,}\s*$/;
  var RE_CAPTION = /[\[\(]?\s*(?:제공|보도\s*사진\s*제공|사진\s*제공)\s*[\(\)\[\]]?\s*(?:(?:보도\s*)?사진)?\s*[\(\)\[\]]?/g;
  function cleanTitle(s) {
    var t = decodeEntities(nfc(s)).replace(RE_NBSP, " ");
    t = t.replace(RE_URL, " ").replace(RE_MAIL, " ").replace(RE_BYLINE, " ");
    t = t.replace(RE_CAPTION, " ");
    t = t.replace(RE_HASHTAGS, " ");
    t = t.replace(/\s*[>»›]\s*(?:뉴스|news)\s*$/i, " ");
    t = t.replace(/\s*[-|–—]\s*(?:네이버\s*)?(?:뉴스|포털)\s*$/i, " ");
    t = t.replace(/([가-힣A-Za-z0-9]),(?=[가-힣A-Za-z0-9])/g, "$1, ");
    t = t.replace(/\.{3,}/g, "…").replace(/…{2,}/g, "…");
    t = t.replace(/\s+/g, " ").trim();
    t = t.replace(/^[\s/|·:;,\-–—…\.]+/, "").replace(/[\s/|·:;,\-–—]+$/, "");
    return t;
  }
  function titleOf(it) { return cleanTitle(it && it.t) || "(제목 없음)"; }
  /* 같은 제목 문서(다른 주소로 중복 수집)가 목록에 연달아 나오지 않게 한 번만 남긴다. */
  function flatKey(s) { return String(s || "").toLowerCase().replace(/[\s\-–—·:;,."'“”‘’()\[\]<>《》「」]/g, ""); }
  /* 같은 제목이 바로 이어서 나오면(다른 주소로 중복 수집) 한 묶음으로 본다.
     제목이 너무 짧거나 일반적인 말(‘소식지’ 등)만으로는 묶지 않는다. */
  function titleGroups(list) {
    var out = [], prev = null;
    list.forEach(function (it) {
      var k = flatKey(titleOf(it));
      if (k && k.length >= 12 && prev && prev.key === k) { prev.items.push(it); return; }
      prev = { key: k, items: [it] };
      out.push(prev);
    });
    return out;
  }
  function dedupeByTitle(list) { return titleGroups(list).map(function (g) { return g.items[0]; }); }
  /* 매체 도메인 → 실제 매체명(report.json의 매체 사전). 사전에 없으면 도메인 그대로. */
  function outletName(host) {
    var h = String(host || "").replace(/^www\./, "");
    var map = ((R && R.reactions && R.reactions.media_weights) || {}).outlet_map || {};
    var rec = map[h] || map["www." + h] || map["m." + h];
    return (rec && rec.name) ? rec.name : "";
  }
  function mediaLabel(host) { return outletName(host) || host || "(도메인 없음)"; }
  /* ───────────── 발췌문 노이즈 정리(화면 표시 전용) ─────────────
     수집 원문(data/items.json)은 손대지 않고, 화면에 그릴 때만 걷어 낸다.
     규칙을 바꾸면 이 함수만 고쳐 배포하면 발췌가 나오는 모든 화면
     (사업별 온라인 언급 · 언론보도 · 외부 반응 · 기업·기관 표 · 성과보고서 · 데이터 관리 · CSV)에
     한 번에 적용된다.
     걷어 내는 것: 장식 기호(■ ● ▶ ※ …) · 출처 표기와 URL · 기자 이메일 · 저작권 안내 ·
     사진 크레딧 · 수집 화면의 버튼 글자(새 창 열림·공유하기·Keep에 저장 …) · 남은 구두점 토막 */
  var RE_NBSP = /[\u00a0\u1680\u2000-\u200b\u202f\u205f\u3000\ufeff]/g;
  var RE_URL = /(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>"'\]]+/gi;
  var RE_MAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  var RE_SRC = /\*?\s*(?:자료\s*)?출처\s*\d*\s*[:：=]?\s*/;
  var RE_COPY = /(?:무단\s*(?:전재|복제)\s*(?:및|·|,)?\s*(?:재배포\s*)?금지|저작권자\s*[ⓒ©Ⓒ]?\s*[^\s,.;]{0,15}|copyright\s*[ⓒ©]?\s*[^\s,.;]{0,20}|all\s*rights\s*reserved\.?|[ⓒ©Ⓒ]\s*[^\s,.;]{0,20})/gi;
  var RE_PHOTO = /[\[\(<]\s*(?:사진|이미지|자료\s*사진|자료)\s*(?:출처)?\s*[=:]\s*[^\]\)>]{0,80}[\]\)>]|[\[\(<]\s*(?:사진|이미지|자료)\s*[^\]\)>]*$|[\[\(]\s*(?:사진|이미지)\s*[\]\)]|(?:^|[\s/|])사진\s*[=:]\s*[^\s]{1,20}|[\[\(]\s*[^\[\]\(\)]{0,20}\s*제공\s*[\]\)]/g;
  var RE_BYLINE = /\[[^\[\]]{0,30}=\s*[가-힣]{2,4}\s*기자\s*\]|\(\s*[가-힣]{2,4}\s*기자[^)]*\)|(?:^|\s)[가-힣]{2,4}\s*기자\s*[:：=]\s*/g;
  var RE_UI = /(?:새\s*창\s*열림|Keep에\s*(?:저장|바로가기)|네이버\s*뉴스|이미지\s*갯수|동영상\s*갯수|댓글\s*0(?![0-9])|다른\s*공유\s*찾기|전자점자\s*다운로드|(?:본문|메인메뉴|본문내용|주메뉴)\s*(?:글씨\s*(?:키우기|줄이기)|바로가기)|(?:공유하기|스크랩|인쇄하기|프린트하기|URL\s*복사|주소\s*복사|링크\s*복사)|글자\s*크기\s*(?:조절|키우기|줄이기)|(?:이미지|사진)\s*크게\s*보기|기사\s*스크랩|[▶▷►]\s*\S{0,15}\s*(?:관련|추천)?\s*기사\s*보기|(?:관련|추천)\s*기사\s*보기)/g;
  var RE_DECO = /[■□▪▫●○◎◆◇★☆▲△▼▽▶◀▷◁►◄※☞☜◈◉⊙▣]/g;
  var RE_PUNCT_ONLY = /^[^0-9A-Za-z가-힣]+$/;

  /* 출처 표기: 뒤에 남는 글자가 짧으면 줄 끝까지 함께 지운다(자료출처1: <URL> 처럼 통째로 노이즈인 경우). */
  function stripSource(line) {
    var m = RE_SRC.exec(line);
    if (!m) return line;
    var tail = line.slice(m.index + m[0].length);
    return (tail.length <= 50) ? line.slice(0, m.index) : line.slice(0, m.index) + " " + tail;
  }

  /* 발췌를 사람이 읽는 문장만 남긴다. max를 주면 문장 경계에서 끊고 말줄임표를 붙인다. */
  /* 인스타그램 수집 문구가 반복되는 앞머리를 걷어 낸다. */
  var RE_IG_PREFIX = /Instagram(?:의)?\s*[^\n:：]{0,90}?님의\s*게시물\s*[:：]?\s*/gi;
  /* 띄어쓰기가 사라진 발췌를 이름·날짜 경계 중심으로 되살린다. */
  var SPACE_TERMS = null;
  function spacingTerms() {
    if (SPACE_TERMS) return SPACE_TERMS;
    var seen = {};
    function add(compact, spaced) {
      var c = String(compact || "").replace(/\s+/g, "");
      if (c.length < 4 || seen[c]) return;
      seen[c] = 1;
      SPACE_TERMS.push([c, String(spaced || compact)]);
    }
    SPACE_TERMS = [];
    [["밀알복지재단", "밀알복지재단"], ["밀알문화예술센터", "밀알문화예술센터"], ["브릿지온아르떼", "브릿지온 아르떼"],
      ["브릿지온앙상블", "브릿지온 앙상블"], ["브릿지온콘서트in서울", "브릿지온 콘서트 in 서울"], ["SC제일은행", "SC제일은행"],
      ["KB국민카드", "KB국민카드"], ["KB국민은행", "KB국민은행"], ["IBK기업은행", "IBK기업은행"], ["IBK드림윙즈", "IBK드림윙즈"],
      ["한국공항공사", "한국공항공사"], ["S.ONEProject", "S.ONE Project"], ["세계장애인의날", "세계 장애인의 날"],
      ["세계자폐인의날", "세계 자폐인의 날"], ["장애인문화예술행사", "장애인 문화예술 행사"], ["발달장애인예술단", "발달장애인 예술단"],
      ["장애인예술가", "장애인 예술가"], ["성남도시개발공사", "성남도시개발공사"], ["세라믹팔레스홀", "세라믹팔레스홀"],
      ["172G갤러리", "172G갤러리"], ["마루아트센터", "마루아트센터"]].forEach(function (x) { add(x[0], x[1]); });
    if (R) {
      (R.programs || []).forEach(function (p) { if (p && p.name) add(p.name, p.name); });
      (R.orgs || []).forEach(function (o) { if (o && o.name) add(o.name, o.name); });
    }
    SPACE_TERMS.sort(function (a, b) { return b[0].length - a[0].length; });
    return SPACE_TERMS;
  }
  function repairCollapsedSpacing(s) {
    var out = String(s || ""), holds = [];
    function hold(v) { holds.push(v); return "\uE000" + (holds.length - 1) + "\uE001"; }
    spacingTerms().forEach(function (p) {
      if (out.indexOf(p[0]) >= 0) out = out.split(p[0]).join(hold(" " + p[1] + " "));
    });
    out = out.replace(/\s+/g, " ").trim();
    /* 시점을 가리키는 말은 붙어 있어도 떼어 낸다(“앙상블이지난12월3일” → “앙상블이 지난 12월3일”). */
    out = out.replace(/([가-힣])(지난|오는|이번|올해|당시|지난달)(?=[가-힣0-9])/g, "$1 $2 ");
    out = out.replace(/\s*·\s*/g, " · ");
    out = out.replace(/\.(?=[가-힣A-Za-z])/g, ". ");
    out = out.replace(/([가-힣])(?=\d)/g, "$1 ");
    out = out.replace(/(\d{1,2})월(?=\d)/g, "$1월 ");
    out = out.replace(/(\d{1,2}일)(?![에을를은는이가도과와로의만부터까지])/g, "$1 ");
    out = out.replace(/(\d+)시(?=\d)/g, "$1시 ");
    out = out.replace(/(\d+)분(?=[가-힣A-Za-z])/g, "$1분 ");
    out = out.replace(/([가-힣])(?=[A-Za-z])/g, "$1 ");
    out = out.replace(/([A-Za-z])(?=[가-힣])/g, "$1 ");
    holds.forEach(function (h, i) { out = out.split("\uE000" + i + "\uE001").join(h); });
    out = out.replace(/\s+/g, " ").trim();
    out = out.replace(/([가-힣A-Za-z0-9\]\)’”])\s+(은|는|이|가|을|를|과|와|도|만|의|에|에서|으로|로|부터|까지)(?=\s|[가-힣A-Za-z0-9])/g, "$1$2 ");
    return out.replace(/\s+/g, " ").trim();
  }
  function excerptMaxToken(t) {
    var max = 0;
    String(t || "").split(/\s+/).forEach(function (w) { if (w.length > max) max = w.length; });
    return max;
  }
  function excerptReadable(t) {
    var s = String(t || ""), ns = s.replace(/\s/g, "").length;
    if (s.length < 30) return true;
    var ratio = (s.length - ns) / s.length;
    return ratio >= 0.07 && excerptMaxToken(s) <= 24;
  }
  function fixCollapsedExcerpt(t) {
    var s = String(t || "");
    if (s.length < 30) return s;
    var ns = s.replace(/\s/g, "").length, ratio = (s.length - ns) / s.length, mx = excerptMaxToken(s);
    if (ratio >= 0.10 && mx < 26) return s;            /* 정상 띄어쓰기 */
    var fixed = repairCollapsedSpacing(s);              /* 붕괴된 띄어쓰기를 되살려 본다 */
    return excerptReadable(fixed) ? fixed : "";         /* 되살려도 읽기 어려우면 제목만 보여 준다 */
  }
  /* 발췌 끝이 문장 종결 부호(. ! ? …)로 끝나는지 본다.
     ‘지난 13일’·‘밀알복지재단’처럼 명사로 끝나도 문장이 끊긴 발췌이므로 완결로 보지 않는다. */
  function excerptEndsComplete(t) {
    var s = String(t || "").replace(/[\s"'”’)\]\}」』》】]+$/g, "");
    return !s || /[.!?。？！…]$/.test(s);
  }
  /* 발췌 끝을 한 가지 규칙으로 맞춘다.
     - 이미 . ! ? … 로 끝나면 그대로(‘…’ 뒤에 공백·따옴표는 붙이지 않는다).
     - 아니면 끝 공백·구두점·닫는 따옴표를 정리하고 ‘…’를 붙인다. */
  function finishExcerpt(t) {
    var s = String(t || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    s = s.replace(/\s*…+\s*$/g, "…").replace(/[\s,·:;]+$/g, "");
    var probe = s.replace(/[\s"'”’)\]\}」』》】]+$/g, "");
    if (!probe) return "";
    if (/…$/.test(probe)) return probe.replace(/\s*…$/g, "…");      /* 이미 말줄임표로 끝남 */
    if (/[.!?。？！]$/.test(probe)) return probe;                  /* 이미 문장 종결 부호로 끝남 */
    return probe.replace(/[\s,·:;]+$/g, "") + "…";
  }

  /* 발췌를 사람이 읽는 문장만 남긴다. max를 주면 문장 경계에서 끊고 말줄임표를 붙인다. */
  function cleanExcerpt(s, max) {
    var t = decodeEntities(nfc(s)).replace(/\r/g, "\n").replace(RE_NBSP, " ");
    t = t.replace(RE_IG_PREFIX, " ");
    t = t.replace(RE_URL, " ").replace(RE_MAIL, " ").replace(/\s*[>»›]\s*(?:뉴스|news)\s*$/i, " ");
    var out = [], leadCut = false;
    t.split("\n").forEach(function (ln) {
      ln = ln.replace(RE_IG_PREFIX, " ");
      ln = ln.replace(RE_COPY, " ").replace(RE_BYLINE, " ").replace(RE_PHOTO, " ").replace(RE_CAPTION, " ").replace(RE_UI, " ").replace(RE_DECO, " ");
      ln = ln.replace(RE_HASHTAGS, " ");
      ln = stripSource(ln);
      ln = ln.replace(/\*+/g, " ").replace(/\.{2,}/g, "…").replace(/·{2,}/g, "·").replace(/…{2,}/g, "…");
      ln = ln.replace(/\s+/g, " ").trim();
      /* 앞부분이 잘려 ‘…’로 시작하는 발췌는 그 표시를 살려 둔다. */
      var leadMark = /^[\s\/|·:;,\-–—]*…/.test(ln);
      ln = ln.replace(/^[\s\/|·:;,\-–—…\.]+/, "").replace(/[\s\/|·:;,\-–—]+$/, "").replace(/\s+…$/, "…");
      if (!ln || RE_PUNCT_ONLY.test(ln)) return;          /* 구두점만 남은 토막 */
      if (ln.replace(/[^0-9A-Za-z가-힣]/g, "").length < 2) return;  /* 글자 2개 미만 토막 */
      if (leadMark && !out.length) leadCut = true;
      out.push(ln);
    });
    t = (leadCut ? "…" : "") + out.join(" ").replace(/\s+/g, " ").trim();
    /* 마침표·물음표 뒤에 붙어 버린 띄어쓰기를 살린다(숫자 소수점은 그대로). */
    t = t.replace(/([가-힣])([.?!])(?=[가-힣A-Za-z])/g, "$1$2 ");
    t = fixCollapsedExcerpt(t);
    if (!t) return "";
    if (max && t.length > max) {
      var cut = t.slice(0, max), m = cut.match(/^[\s\S]*[.!?。？！…]/);
      if (m && m[0].length >= max * 0.55) cut = m[0];
      t = cut.replace(/[\s,·:;]+$/, "");
    }
    return finishExcerpt(t);
  }

  /* 같은 문서의 발췌를 화면마다 다시 계산하지 않도록 문서 id로 기억한다. */
  var EXC_CACHE = {};
  function excerptOf(it, max) {
    var key = (it && it.id ? it.id : "") + "|" + (max || 0);
    if (EXC_CACHE[key] == null) EXC_CACHE[key] = cleanExcerpt(it && it.n, max);
    return EXC_CACHE[key];
  }
  function cleanText(s) { return cleanExcerpt(s); }

  /* CSS 줄 수 제한(.item .sn의 -webkit-line-clamp)이 글자 중간을 자를 때 브라우저·기기에 따라
     말줄임표가 보이기도 안 보이기도 한다(iPhone의 앱 안 화면에서 빠지는 일이 잦다).
     그래서 화면에 보일 만큼만 남기고 ‘…’를 글자로 직접 넣어 어느 기기에서나 보이게 한다.
     원래 발췌는 data-exfull에 기억해 두고, 화면 폭이 바뀌면 그 원문에서 다시 맞춘다. */
  function trimCutExcerpt(p) {
    var s = String(p || "").replace(/[\s,·:;]+$/, "");
    s = s.replace(/[.!?。？！…]+$/, "");
    return s.replace(/[\s,·:;]+$/, "");
  }
  function fitExcerptEl(el) {
    if (!el) return;
    if (el.getAttribute("data-exfull") == null) el.setAttribute("data-exfull", el.textContent || "");
    var full = el.getAttribute("data-exfull") || "";
    if (!full) return;
    var cs = window.getComputedStyle(el);
    var clamp = parseInt(cs.webkitLineClamp || cs.getPropertyValue("-webkit-line-clamp"), 10) || 0;
    var lh = parseFloat(cs.lineHeight);
    if (!isFinite(lh) || lh <= 0) lh = parseFloat(cs.fontSize) * 1.6;
    if (!clamp) { el.textContent = full; return; }
    var prevStyle = el.getAttribute("style");
    /* 줄 수 제한을 잠시 풀고 내용 전체 높이를 재서 넘치는지 본다. */
    el.style.display = "block";
    el.style.overflow = "visible";
    el.style.webkitLineClamp = "unset";
    el.textContent = full;
    var maxH = lh * clamp + 1;
    if (el.scrollHeight <= maxH) {
      if (prevStyle == null) el.removeAttribute("style"); else el.setAttribute("style", prevStyle);
      return;
    }
    var lo = 1, hi = full.length - 1, best = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      el.textContent = trimCutExcerpt(full.slice(0, mid)) + "…";
      if (el.scrollHeight <= maxH) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    el.textContent = trimCutExcerpt(full.slice(0, best)) + "…";
    if (prevStyle == null) el.removeAttribute("style"); else el.setAttribute("style", prevStyle);
  }
  var EX_FIT_OBS = null;
  function fitExcerptClamps(root) {
    if (!root) return;
    if (EX_FIT_OBS) { try { EX_FIT_OBS.disconnect(); } catch (e) {} }
    Array.prototype.forEach.call(root.querySelectorAll(".item .sn, .tbl .exc .sm"), fitExcerptEl);
    if (EX_FIT_OBS && viewRoot) {
      try { EX_FIT_OBS.observe(viewRoot, { childList: true, subtree: true }); } catch (e) {}
    }
  }
  var EX_FIT_RAF = 0;
  function scheduleExcerptFit() {
    if (EX_FIT_RAF) return;
    EX_FIT_RAF = requestAnimationFrame(function () { EX_FIT_RAF = 0; fitExcerptClamps(viewRoot); });
  }
  function installExcerptFitObserver() {
    if (!viewRoot || !window.MutationObserver) return;
    EX_FIT_OBS = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { scheduleExcerptFit(); return; }
      }
    });
    EX_FIT_OBS.observe(viewRoot, { childList: true, subtree: true });
  }

  /* 화면에 보이는 날짜 글자를 모두 YYYY.MM.DD 하나로 맞춘다.
     (규칙 설명·수집 기록처럼 데이터에서 그대로 온 2026-01-01 표기까지 한 번에 바꾼다) */
  function dotDates(root) {
    if (!root) return;
    function toDots(t) {
      return t.replace(/(\d{4})-(\d{2})-(\d{2})/g, "$1.$2.$3")
        .replace(/(\d{4})\.(\d{2})\.(\d{2})(\s*[~\u2013]\s*)(\d{2})-(\d{2})(?!\d)/g,
          function (m, y, mo, d, sep, m2, d2) { return y + "." + mo + "." + d + sep + y + "." + m2 + "." + d2; });
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, arr = [];
    while ((n = walker.nextNode())) {
      var p = n.parentNode;
      if (!p) continue;
      var tag = p.nodeName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") continue;
      if (n.nodeValue && n.nodeValue.indexOf("-") >= 0) arr.push(n);
    }
    arr.forEach(function (node) { var v = toDots(node.nodeValue); if (v !== node.nodeValue) node.nodeValue = v; });
  }
  function hasDate(it) { return /^\d{4}-\d{2}-\d{2}$/.test(it.d || ""); }
  function dnum(d) { return Math.round(Date.parse(d + "T00:00:00Z") / 86400000); }
  function dadd(d, k) { return new Date(Date.parse(d + "T00:00:00Z") + k * 86400000).toISOString().slice(0, 10); }
  function dmin(a, b) { return dnum(a) <= dnum(b) ? a : b; }
  function dmax(a, b) { return dnum(a) >= dnum(b) ? a : b; }
  function md(d) { return d ? d.slice(5).replace("-", ".") : "-"; }
  function ymd(d) { return d ? d.replace(/-/g, ".") : "-"; }
  function clampDate(d) { return dmin(dmax(d, DATA_START), DATA_END); }
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function sum(a, f) { return a.reduce(function (x, y) { return x + (f ? f(y) : y); }, 0); }
  function groupBy(a, f) {
    var m = {};
    a.forEach(function (x) { var k = f(x); (m[k] = m[k] || []).push(x); });
    return m;
  }

  /* ───────────── 데이터 로드 ───────────── */
  function load() {
    var base = "data/";
    return Promise.all([
      fetch(base + "report.json", { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error("report.json HTTP " + r.status);
        return r.json();
      }),
      fetch(base + "items.json", { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error("items.json HTTP " + r.status);
        return r.json();
      }),
      fetch(base + "update_status.json", { cache: "no-store" }).then(function (r) {
        return r.ok ? r.json() : null;
      }).catch(function () { return null; })
    ]).then(function (res) {
      R = res[0];
      ITEMS = (res[1] && res[1].items) || [];
      STATUS = res[2] || null;
      META = R.meta || {};
      DATA_START = (META.range || {}).start || "2026-01-01";
      DATA_END = (META.range || {}).end || "2026-12-15";
      NEWS_FROM = META.news_coverage_start || "";
      TODAY = DATA_END;
      if (!ITEMS.length) throw new Error("수집 문서가 없습니다");
    });
  }

  function showLoadError(err) {
    $("#loading").hidden = true;
    viewRoot.innerHTML =
      '<div class="errbox"><h3>데이터를 불러오지 못했습니다</h3>' +
      '<p style="font-size:12.5px;margin:6px 0 10px">' + esc(err && err.message ? err.message : String(err)) + '</p>' +
      '<p style="font-size:12px;margin:0 0 10px">data/report.json · data/items.json 파일이 함께 배포되었는지 확인해 주세요. ' +
      '(사이트를 내려받아 파일로 바로 연 경우에는 브라우저 보안 정책 때문에 데이터를 읽을 수 없습니다. 웹 주소로 열어 주세요.)</p>' +
      '<button class="btn pri" type="button" onclick="location.reload()">다시 시도</button></div>';
  }

  /* ───────────── 상태 · 기간 ───────────── */
  var state = {
    view: "dashboard", period: "all", start: "", end: "", gran: "month",
    trendGran: "auto", trendOff: {},
    includeNoDate: false, prog: "", ch: "all", q: "", page: 20, tone: "all", yoyGroup: "",
    orgType: "all", orgKind: "all", orgQuery: "", orgSort: "count", orgAll: false,
    reportType: "monthly", reportKey: "", pressIssue: "", dataQ: "",
    covQ: "", covPage: 1
  };

  function resolvePeriod(p) {
    var e = DATA_END;
    if (p === "all") return { start: DATA_START, end: DATA_END };
    if (p === "year") return { start: clampDate(e.slice(0, 4) + "-01-01"), end: e };
    var k = parseInt(p, 10);
    if (!isNaN(k)) return { start: dmax(dadd(e, -(k - 1)), DATA_START), end: e };
    return { start: state.start || DATA_START, end: state.end || DATA_END };
  }

  function setPeriod(p) {
    state.period = p;
    state.trendGran = "auto"; /* 기간을 바꾸면 검색 트렌드 보기 단위를 기간 길이에 맞춰 자동 선택 */
    if (p !== "custom") {
      var r = resolvePeriod(p);
      state.start = r.start; state.end = r.end;
      $("#dStart").value = r.start; $("#dEnd").value = r.end;
    }
    /* ‘날짜 없음 문서 포함’은 사용자가 직접 켜고 끈다(기간을 바꿔도 자동으로 켜지 않는다). */
    $("#noDateChk").checked = state.includeNoDate;
    if (p === "custom") { state.start = $("#dStart").value; state.end = $("#dEnd").value; }
    syncFilterUI();
    revealActivePreset();
    render();
  }

  function syncFilterUI() {
    $$("#presets button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-p") === state.period); });
    $$("#gran button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-g") === state.gran); });
    $("#dStart").value = state.start; $("#dEnd").value = state.end;
    $("#noDateChk").checked = state.includeNoDate;
    $("#topRange").textContent = ymd(state.start) + " ~ " + ymd(state.end);
    var note = "";
    var rawStart = (state.period === "7") ? dadd(DATA_END, -6) : (state.period === "30" ? dadd(DATA_END, -29) : (state.period === "90" ? dadd(DATA_END, -89) : (state.period === "180" ? dadd(DATA_END, -179) : "")));
    if (rawStart && dnum(rawStart) < dnum(DATA_START)) note = "수집 시작(" + ymd(DATA_START) + ") 이전 기간은 데이터가 없어 " + ymd(DATA_START) + "부터 표시합니다";
    $("#rangeNote").textContent = note;
    var fbSum = $("#fbSum");
    if (fbSum) fbSum.textContent = ymd(state.start) + "~" + ymd(state.end) + " · " + (state.gran === "month" ? "월별" : state.gran === "quarter" ? "분기별" : "연도별") + (state.includeNoDate ? " · 기간 미확인 포함" : "");
    $("#noDateChk").closest("label").title = "켜면 아래 문서 목록에만 날짜 없는 문서(기간 미확인·참고)를 함께 보여 줍니다. 대표 숫자에는 들어가지 않습니다.";
  }

  function inRange(it) {
    if (!hasDate(it)) return !!state.includeNoDate;
    return it.d >= state.start && it.d <= state.end;
  }

  /* ───────────── 화면 범위 · 집계 ───────────── */
  /* 대표 숫자는 ‘조회 기간 안의 날짜가 확인된 문서’만 센다.
     날짜 없는 문서는 기간 판정을 할 수 없으므로 nodate*로 따로 돌려주고, 대표 숫자에 더하지 않는다.
     ‘날짜 없음 문서 포함’을 켜면 목록(listAll/listExt/listOwn)에만 함께 보여 준다. */
  function scope(st) {
    st = st || state;
    var saved = { p: state.period, s: state.start, e: state.end, nd: state.includeNoDate };
    state.period = st.period; state.start = st.start; state.end = st.end; state.includeNoDate = st.includeNoDate;
    var all = ITEMS.filter(function (i) { return hasDate(i) && i.d >= state.start && i.d <= state.end; });
    var ext = all.filter(function (i) { return !i.own; });
    var own = all.filter(function (i) { return i.own; });
    var nodateExt = ITEMS.filter(function (i) { return !i.own && !hasDate(i); });
    var nodateOwn = ITEMS.filter(function (i) { return i.own && !hasDate(i); });
    var withNoDate = !!state.includeNoDate;
    state.period = saved.p; state.start = saved.s; state.end = saved.e; state.includeNoDate = saved.nd;
    return {
      all: all, ext: ext, own: own,
      dated: all, datedExt: ext, datedOwn: own,
      nodateExt: nodateExt, nodateOwn: nodateOwn, nodateAll: nodateExt.concat(nodateOwn),
      listAll: withNoDate ? all.concat(nodateExt, nodateOwn) : all,
      listExt: withNoDate ? ext.concat(nodateExt) : ext,
      listOwn: withNoDate ? own.concat(nodateOwn) : own,
      includeNoDate: withNoDate
    };
  }

  /* ‘기간 미확인(참고)’ 작은 표기 */
  function nodateNote(nExt, nOwn) {
    var t = "기간 미확인(참고) 외부 " + num(nExt);
    if (nOwn != null) t += " · 자체 " + num(nOwn);
    return '<span class="mini">' + t + '</span>';
  }
  function itemsIn(start, end, opt) {
    opt = opt || {};
    return ITEMS.filter(function (it) {
      if (opt.own === 1 && !it.own) return false;
      if (opt.own === 0 && it.own) return false;
      if (!hasDate(it)) return false; /* 비교용: 날짜 있는 문서만 */
      return it.d >= start && it.d <= end;
    });
  }

  /* 이슈 대표 문서 공통 규칙(v4.2.5)
     ① 이슈 핵심 키워드가 제목에 있는 문서 → ② 없으면 발췌에 있는 문서
     ③ 둘 다 없으면 가장 최근 문서를 고르고 ‘관련 문서’로 표시한다.
     종합 대시보드·언론보도·성과보고서(월별·분기별·연간·사업별)가 모두 이 함수를 쓴다. */
  var REP_STOP = {
    "프로젝트": 1, "사업": 1, "전시": 1, "전시회": 1, "개최": 1, "참가": 1, "참여": 1, "운영": 1,
    "모집": 1, "공모": 1, "지원": 1, "행사": 1, "기자": 1, "뉴스": 1, "정기": 1,
    "제1회": 1, "제2회": 1, "제3회": 1, "작품전": 1, "정기연주회": 1, "정기전": 1, "개인전": 1,
    "육성": 1, "연주": 1, "협연": 1, "미술교육": 1, "체육": 1, "출연": 1, "상영회": 1,
    "펀딩": 1, "출간": 1, "위촉": 1, "컨퍼런스": 1, "작가": 1, "프로그램": 1
  };
  /* 이름 끝의 일반 단어만 덜어 낸 핵심 구(예: ‘KB 봄 프로젝트 작품전’ → ‘KB 봄’). */
  var REP_TRAIL_STOP = Object.assign({}, REP_STOP);
  function issueParts(name) {
    var raw = String(name || "").trim();
    var norm = raw.replace(/[《》〈〉「」『』“”‘’\"'()\[\]{}<>]/g, " ").replace(/[·•]/g, " ");
    var allWords = norm.split(/\s+/).filter(Boolean), words = allWords.slice();
    while (words.length > 1 && REP_TRAIL_STOP[words[words.length - 1]]) words.pop();
    var core = words.join(" ");
    var tokens = norm.split(/[\s·,《》〈〉「」『』\"'()\[\]{}<>|:;,.–—!?]+/)
      .map(function (t) { return t.replace(/^제?\d+회?$/, "").trim(); })
      .filter(function (t) { return t.length >= 2 && !REP_STOP[t]; });
    var phrases = [], seenP = {};
    function addPhrase(p, w) {
      var f = flatKey(p);
      if (!f || seenP[f]) return;
      seenP[f] = 1; phrases.push({ f: f, w: w });
    }
    addPhrase(raw, 100);
    addPhrase(core, 80);
    /* 이슈 이름 안에서 붙어 있는 두 낱말도 핵심 구로 본다(예: ‘KB 봄 프로젝트’ → ‘봄 프로젝트’). */
    for (var wi = 0; wi < allWords.length - 1; wi++) {
      var pair = allWords[wi] + allWords[wi + 1];
      if (flatKey(pair).length >= 3) addPhrase(allWords[wi] + " " + allWords[wi + 1], 60);
    }
    var tks = [], seenT = {};
    tokens.forEach(function (t) { var f = flatKey(t); if (f && !seenT[f]) { seenT[f] = 1; tks.push(f); } });
    return { phrases: phrases, tokens: tks };
  }
  /* 기업 이름만으로는 이슈를 가리기 어려운 말(IBK·KB·SC 등)은 낮은 점수만 준다. */
  var REP_WEAK_TOKEN = { ibk: 1, kb: 1, sc: 1 };
  function repTextScore(flatText, parts) {
    if (!flatText) return 0;
    var sc = 0;
    parts.phrases.forEach(function (p) {
      if (p.f && flatText.indexOf(p.f) >= 0) sc += p.w + Math.min(p.f.length, 20);
    });
    parts.tokens.forEach(function (t) {
      if (t.length < 2 || flatText.indexOf(t) < 0) return;
      sc += (REP_WEAK_TOKEN[t] ? 4 : 10 + Math.min(t.length, 10));
    });
    return sc;
  }
  /* 점수가 같으면 언론보도 문서를, 그다음 최근 문서를 고른다(섭외·광고 글이나 오래된 글보다 기사가 이슈를 더 잘 보여 준다). */
  function repBetter(it, sc, d, best, bestScore, bestDate) {
    if (sc > bestScore) return true;
    if (sc < bestScore) return false;
    var ip = it.ch === "press" ? 1 : 0, bp = best.ch === "press" ? 1 : 0;
    if (ip !== bp) return ip > bp;
    return d > bestDate;
  }
  function repDate(v) { return /^\d{4}-\d{2}-\d{2}$/.test((v && v.d) || "") ? v.d : ""; }
  function repPick(items, name) {
    items = items || [];
    if (!items.length) return { item: null, related: false, basis: "none" };
    var parts = issueParts(name);
    var best = items[0], bestDate = repDate(best), bestScore = -1, basis = "recent";
    /* 1순위: 제목 */
    /* 제목에 이름만 스친 문서(예: ‘IBK’만 있는 기사)는 제목 후보로 치지 않는다. */
    var TITLE_MIN = 10;
    items.forEach(function (it) {
      var sc = repTextScore(flatKey(titleOf(it)), parts);
      if (sc < TITLE_MIN) return;
      var d = repDate(it);
      if (repBetter(it, sc, d, best, bestScore, bestDate)) { bestScore = sc; best = it; bestDate = d; basis = "title"; }
    });
    if (bestScore > 0) return { item: best, related: false, basis: basis };
    /* 2순위: 발췌 */
    best = items[0]; bestDate = repDate(best); bestScore = -1;
    items.forEach(function (it) {
      var sc = repTextScore(flatKey(cleanExcerpt(it.n, 0)), parts);
      if (sc <= 0) return;
      var d = repDate(it);
      if (repBetter(it, sc, d, best, bestScore, bestDate)) { bestScore = sc; best = it; bestDate = d; basis = "snippet"; }
    });
    if (bestScore > 0) return { item: best, related: false, basis: basis };
    /* 3순위: 가장 최근 문서 + ‘관련 문서’ 표시 */
    best = items[0]; bestDate = repDate(best);
    items.forEach(function (it) {
      var d = repDate(it);
      if (d > bestDate) { best = it; bestDate = d; }
    });
    return { item: best, related: true, basis: "recent" };
  }
  /* 기존 호출 호환: 문서만 돌려준다. 화면에는 repDocPick으로 ‘관련 문서’ 여부까지 받는다. */
  function repDoc(items, name) { return repPick(items, name).item; }
  function repDocPick(items, name) { return repPick(items, name); }
  /* 대표 문서 옆 표시: ③ 최근 문서 대신 고른 경우 ‘관련 문서’, ② 발췌에서만 키워드가 확인된 경우 ‘발췌 관련’. */
  function repRelatedBadge(pick) {
    if (!pick) return '';
    if (pick.related) return '<span class="tag amber rep-related" title="이슈 핵심 키워드가 제목·발췌에 없어 가장 최근 문서를 관련 문서로 표시했습니다">관련 문서</span> ';
    if (pick.basis === 'snippet') return '<span class="tag gray rep-related" title="이슈 핵심 키워드가 제목에는 없고 발췌(요약)에 있어 이 문서를 대표로 골랐습니다">발췌 관련</span> ';
    return '';
  }
  function clampText(s, n) {
    var t = String(s == null ? "" : s);
    if (!n || t.length <= n) return t;
    return t.slice(0, n).replace(/[\s,·:;]+$/, "") + "…";
  }

  function issueStats(list) {
    var m = groupBy(list.filter(function (i) { return i.iss; }), function (i) { return i.iss; });
    return Object.keys(m).map(function (k) {
      var arr = m[k];
      return { name: k, count: arr.length, dated: arr.filter(hasDate).length, items: arr };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function programStats(list, nodateList) {
    nodateList = nodateList || [];
    var out = (R.programs || []).filter(isMatchable).map(function (p) {
      var ds = descOf(p.id);
      function has(i) { return (i.prog || []).some(function (x) { return ds[x]; }); }
      var arr = list.filter(has);
      var nod = nodateList.filter(has).length;
      return { id: p.id, name: p.name, group: p.group, level: p.level, desc: p.desc, searched: p.searched,
        count: arr.length, dated: arr.length, nodate: nod, items: arr };
    });
    var total = list.length || 1;
    out.forEach(function (p) { p.share = p.count / total; });
    return out.sort(function (a, b) { return b.count - a.count; });
  }

  function channelStats(list) {
    var order = R.channel_order || [], lab = (META.channel_labels) || {};
    return order.map(function (k) {
      var arr = list.filter(function (i) { return i.ch === k; });
      return { id: k, name: lab[k] || k, count: arr.length, dated: arr.filter(hasDate).length, items: arr };
    });
  }


  function orgStats(list, nodateList) {
    nodateList = nodateList || [];
    var dict = R.orgs || [];
    var byId = {};
    dict.forEach(function (o) { byId[o.id] = o; });
    var m = {};
    list.forEach(function (it) {
      (it.orgs || []).forEach(function (oid) {
        var o = byId[oid]; if (!o) return;
        /* confirmed는 사용자가 직접 확인해 준 기관만이다(자동 단어 매칭으로 정하지 않는다).
           기준은 report.json의 meta.confirmed_partners 목록 하나 — 화면 코드에 기관 이름을 두지 않는다. */
        var rec = m[oid] || (m[oid] = { id: oid, name: o.name, type: o.type, confirmed: isConfirmedName(o.name), count: 0, cue: 0, nodate: 0, first: "", last: "", items: [], cueItems: [] });
        rec.count++;
        rec.items.push(it);
        if (hasDate(it)) { if (!rec.first || it.d < rec.first) rec.first = it.d; if (!rec.last || it.d > rec.last) rec.last = it.d; }
        /* cue: 같은 문서에 협약·후원 같은 '협력 표현'이 있는 문서 수(후보 근거일 뿐 확정 아님) */
        if (COOP_RE.test(text(it))) { rec.cue++; rec.cueItems.push(it); }
      });
    });
    nodateList.forEach(function (it) {
      (it.orgs || []).forEach(function (oid) {
        if (!m[oid]) return;
        m[oid].nodate++;
      });
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.count - a.count; });
  }

  /* 협력 표현(업무협약·후원·공동개최 등) 판정 — '협력 후보'를 찾는 참고용. 이 표현만으로 '협력 확인'이 되지는 않는다. */
  var COOP_RE = /(업무\s*협약|MOU|양해\s*각서|후원|협찬|파트너|위촉|공동\s*개최|공동\s*주최|협력\s*사업|협업|기부|기증|사회\s*공헌|초청|지원\s*사업|파트너십)/;

  /* 협력 확인: 사용자가 확인해 준 기관 수 — 기간과 무관한 사전 값.
     report.json의 목록(meta.confirmed_partners)이 유일한 기준이다. */
  function confirmedTotal() {
    var names = (META.confirmed_partners || []);
    if (names.length) return names.length;
    return (R.orgs || []).filter(function (o) { return o.confirmed; }).length;
  }

  /* 미분류: 어느 이슈에도 묶이지 않은 문서 */
  function unclassified(list) { return list.filter(function (i) { return !i.iss; }); }

  function text(it) { return (it.t || "") + " " + (it.n || ""); }
  /* v4.1.0 2순위: 논조·매체 가중치·블로그 반응 표시 도우미 */
  function toneLabel(t) { return { pos: "긍정", neu: "중립", neg: "부정" }[t] || "중립"; }
  function toneTag(t) {
    var cls = t === "pos" ? "green" : (t === "neg" ? "red" : "gray");
    return '<span class="tag ' + cls + '">논조 ' + toneLabel(t) + '</span>';
  }
  function toneParts(list) {
    var c = { pos: 0, neu: 0, neg: 0 };
    list.forEach(function (i) { c[i.tone === "pos" ? "pos" : (i.tone === "neg" ? "neg" : "neu")]++; });
    return c;
  }
  function mediaInfo() {
    var mw = ((R.reactions || {}).media_weights || {});
    var arr = mw.types || [];
    var by = {}; arr.forEach(function (t) { by[t.id] = t; });
    return { mw: mw, arr: arr, by: by };
  }
  function outletInfo(it) {
    var mm = mediaInfo(), mw = mm.mw, map = mw.outlet_map || {};
    var h = hostOf(it.l || "");
    var rec = map[h] || map[h.replace(/^m\./, "")];
    if (rec && mm.by[rec.type]) {
      var t = mm.by[rec.type];
      return { name: rec.name, type: rec.type, typeName: t.name, weight: t.weight, mapped: true };
    }
    var d = mm.by[mw.default_type || "local"] || { id: "local", name: "지역·기타 언론", weight: 0.8 };
    return { name: h || "(도메인 없음)", type: d.id, typeName: d.name, weight: d.weight, mapped: false };
  }
  function topKeywords(list, k) {
    var m = {};
    list.forEach(function (i) { (i.tkw || []).forEach(function (w) { m[w] = (m[w] || 0) + 1; }); });
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, k || 3);
  }
  function chName(k) { return (META.channel_labels || {})[k] || k; }
  function srcName(k) { return (META.source_labels || {})[k] || k; }
  function progName(id) {
    var p = (R.programs || []).filter(function (x) { return x.id === id; })[0];
    return p ? p.name : id;
  }
  /* 사업 계층: 문서에는 세부 사업 태그만 붙는다. 상위·영역은 하위의 합집합으로 센다. */
  function progMeta(id) {
    return (R.programs || []).filter(function (x) { return x.id === id; })[0] || null;
  }
  function isMatchable(p) {
    return !!((p && p.keywords && p.keywords.length) || (p && p.id === "other"));
  }
  var DESC = {};
  function descOf(id) {
    if (DESC[id]) return DESC[id];
    var out = {}, stack = [id];
    while (stack.length) {
      var cur = stack.pop(), node = progMeta(cur);
      if (!node) continue;
      if (isMatchable(node)) out[cur] = 1;
      (R.programs || []).forEach(function (p) { if (p.parent === cur) stack.push(p.id); });
    }
    return (DESC[id] = out);
  }
  function progHas(it, id) {
    var ds = descOf(id);
    return (it.prog || []).some(function (x) { return ds[x]; });
  }

  /* ───────────── 숫자·증감 계산 ───────────── */
  function rateInfo() {
    if (state.period === "all") return { state: "na", reason: "전체 기간은 비교할 직전 기간이 없습니다" };
    var len = dnum(state.end) - dnum(state.start) + 1;
    var pEnd = dadd(state.start, -1), pStart = dadd(pEnd, -(len - 1));
    if (dnum(pEnd) < dnum(DATA_START)) return { state: "na", reason: "직전 기간(" + ymd(pStart) + "~" + ymd(pEnd) + ")이 수집 시작(" + ymd(DATA_START) + ") 이전입니다" };
    var cur = itemsIn(state.start, state.end, { own: 0 }).length;
    var prev = itemsIn(pStart, pEnd, { own: 0 }).length;
    if (!prev) return { state: "na", reason: "직전 기간(" + ymd(pStart) + "~" + ymd(pEnd) + ")에 수집된 날짜 있는 문서가 없습니다", cur: cur };
    var r = ((cur - prev) / prev) * 100;
    var partial = NEWS_FROM && dnum(pStart) < dnum(NEWS_FROM);
    return {
      state: partial ? "partial" : "ok", cur: cur, prev: prev, rate: r,
      curRange: [state.start, state.end], prevRange: [pStart, pEnd],
      reason: partial ? "직전 기간 뉴스는 1~10월 기사가 일부만 수집되어 증가율이 실제보다 크게 보일 수 있습니다" : ""
    };
  }

  /* ───────────── 차트 ───────────── */
  var COLORS = {
    ext: "#166534", own: "#546E7A", press: "#0D7C86", blog: "#B7791F",
    cafe: "#6D4C7D", webkr: "#4E6A5C", yt: "#B23B3B", grid: "#EDF1EE", axis: "#8A9791"
  };
  var SRC_COLOR = { news: COLORS.press, blog: COLORS.blog, cafearticle: COLORS.cafe, webkr: COLORS.webkr, youtube: COLORS.yt };

  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10));
    var f = v / p;
    var step = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return step * p;
  }

  /* 축 눈금: 값에 따라 깔끔한 단위(0·10·20·30·40)와 최대값을 함께 고른다 */
  function axisScale(v) {
    if (!(v > 0)) return { max: 1, ticks: [0, 1] };
    var p = Math.pow(10, Math.floor(Math.log(v / 4) / Math.LN10));
    var best = null;
    [1, 2, 2.5, 5, 10].forEach(function (k) {
      var step = k * p;
      var max = Math.ceil(v / step) * step;
      if (max / step > 6) return; /* 눈금이 너무 촘촘하면 건너뜀 */
      if (!best || max < best.max) best = { max: max, step: step };
    });
    if (!best) best = { max: v, step: v / 4 };
    var ticks = [];
    for (var x = 0; x <= best.max + best.step * 1e-6; x += best.step) ticks.push(Math.round(x * 100) / 100);
    return { max: best.max, ticks: ticks };
  }
  function niceTicks(maxV) { return axisScale(maxV).ticks; }

  function drawBars(el, cats, opts) {
    opts = opts || {};
    if (!el) return;
    var rows = cats;
    if (!rows.length || !sum(rows, function (r) { return sum(r.vals, function (v) { return v.v; }); })) {
      el.innerHTML = '<div class="chart-empty">' + esc(opts.empty || "해당 기간에 집계된 문서가 없습니다") + '</div>';
      return;
    }
    var W = Math.max(300, el.clientWidth || 700), H = opts.height || 250;
    var peaks = opts.peaks || null; /* { label: {text, n} } — 월별 피크 사유 콜아웃(v4.3.0) */
    var padL = 42, padR = 12, padT = peaks ? (W < 560 ? 40 : 46) : 16, padB = 34;
    if (peaks) H += (W < 560 ? 8 : 12);
    var pw = W - padL - padR, ph = H - padT - padB;
    var scale = axisScale(Math.max.apply(null, rows.map(function (r) { return sum(r.vals, function (v) { return v.v; }); })));
    var maxV = scale.max;
    var bw = Math.max(6, Math.min(opts.maxBar || 34, (pw / rows.length) * 0.62));
    var fs = W < 560 ? 9.5 : 10.5;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.aria || "막대그래프") + '">';
    scale.ticks.forEach(function (v) {
      var y = padT + ph * (1 - v / maxV);
      s += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (v === 0 ? "#E3EBE5" : "#F2F6F3") + '"/>';
      s += '<text x="' + (padL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="' + fs + '" fill="' + COLORS.axis + '">' + num(v) + '</text>';
    });
    var step = Math.max(1, Math.ceil(rows.length / (W < 560 ? 7 : 14)));
    var showLabels = (pw / rows.length) >= 26; /* 막대 위 숫자 라벨: 칸이 좀을 때는 생략 */
    var tops = [];
    rows.forEach(function (r, i) {
      var cx = padL + (pw * (i + 0.5) / rows.length);
      var y0 = padT + ph, tip = "<b>" + esc(r.label) + "</b>";
      r.vals.forEach(function (v) {
        var h = (v.v / maxV) * ph;
        if (v.v > 0 && h < 1.5) h = 1.5;
        y0 -= h;
        s += '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(h, 0).toFixed(1) + '" rx="3" fill="' + v.color + '"' +
          (v.hatch ? ' opacity="0.92"' : '') + ' data-tip="' + esc(tip + "<br>" + esc(v.name) + " " + num(v.v) + "건") + '"></rect>';
        tip += "<br>" + esc(v.name) + " " + num(v.v) + "건";
      });
      var tot = sum(r.vals, function (v) { return v.v; });
      if (showLabels && tot > 0) {
        var ly = y0 - 5, inside = false;
        if (ly < padT + fs) { ly = y0 + fs + 2; inside = true; }
        s += '<text class="blab" x="' + cx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" font-size="' + (fs + 0.5) + '" font-weight="900" fill="' + (inside ? "#FFFFFF" : COLORS.ext) + '">' + num(tot) + '</text>';
      }
      if (i % step === 0 || i === rows.length - 1) {
        var lab = r.label;
        s += '<text x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="' + fs + '" fill="' + COLORS.axis + '"' +
          (rows.length > 10 ? ' transform="rotate(-38 ' + cx.toFixed(1) + ' ' + (H - 12) + ')"' : '') + '>' + esc(lab) + '</text>';
      }
      tops.push({ cx: cx, y: y0 });
    });
    /* 피크 사유 콜아웃: 막대 위에 월별 대표 이슈를 붙인다. 좁은 화면에서는 가장 큰 피크 하나만. */
    if (peaks) {
      var cands = [];
      rows.forEach(function (r, i) {
        var pk = peaks[r.key] || (r.peak ? { text: r.peak, n: r.peakN } : null);
        if (pk) cands.push({ i: i, label: String(r.label || ""), cx: tops[i].cx, y: tops[i].y, text: pk.text, n: pk.n, total: sum(r.vals, function (v) { return v.v; }) });
      });
      cands.sort(function (a, b) { return b.total - a.total; });
      var maxLab = W < 560 ? 1 : (W < 900 ? 2 : 3);
      var done = [];
      cands.slice(0, maxLab + 2).forEach(function (it) {
        if (done.length >= maxLab) return;
        var txt = (+it.label.slice(5)) + "월 · " + shortName(it.text, W < 560 ? 10 : 16) + " " + num(it.n) + "건";
        var bw = Math.ceil(trendTextW(txt, 9.5) + 16), bh = 18;
        var bx = Math.min(Math.max(it.cx - bw / 2, padL), W - padR - bw);
        var by = Math.max(2, it.y - bh - 7);
        var box = { x: bx, y: by, w: bw, h: bh };
        var clash = done.some(function (d) { return !(box.x + box.w + 3 < d.x || d.x + d.w + 3 < box.x); });
        if (clash) return;
        done.push(box);
        s += '<g pointer-events="none">' +
          '<line x1="' + it.cx.toFixed(1) + '" y1="' + (by + bh).toFixed(1) + '" x2="' + it.cx.toFixed(1) + '" y2="' + (it.y - 1).toFixed(1) + '" stroke="#C9D8CF" stroke-width="1"/>' +
          '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw + '" height="' + bh + '" rx="7" fill="#FFFDF6" stroke="#D9C38C" stroke-width="1"/>' +
          '<text x="' + (bx + 8).toFixed(1) + '" y="' + (by + 12.6).toFixed(1) + '" font-size="9.5" font-weight="800" fill="#6B5518">' + esc(txt) + '</text></g>';
      });
    }
    s += '</svg>';
    el.innerHTML = s;
  }

  var MARK = ["circle", "square", "triangle", "diamond", "cross"];
  function marker(shape, x, y, color) {
    var r = 3.4;
    if (shape === "square") return '<rect x="' + (x - r) + '" y="' + (y - r) + '" width="' + r * 2 + '" height="' + r * 2 + '" fill="#fff" stroke="' + color + '" stroke-width="1.8"/>';
    if (shape === "triangle") return '<polygon points="' + x + ',' + (y - r - 1) + ' ' + (x + r + 1) + ',' + (y + r) + ' ' + (x - r - 1) + ',' + (y + r) + '" fill="#fff" stroke="' + color + '" stroke-width="1.8"/>';
    if (shape === "diamond") return '<polygon points="' + x + ',' + (y - r - 1) + ' ' + (x + r + 1) + ',' + y + ' ' + x + ',' + (y + r + 1) + ' ' + (x - r - 1) + ',' + y + '" fill="#fff" stroke="' + color + '" stroke-width="1.8"/>';
    if (shape === "cross") return '<path d="M' + (x - r) + ' ' + y + 'h' + r * 2 + 'M' + x + ' ' + (y - r) + 'v' + r * 2 + '" stroke="' + color + '" stroke-width="2"/>';
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="' + color + '" stroke-width="1.8"/>';
  }

  /* 날짜 축(실제 시간 간격 반영) 라인 차트 */
  function drawTimeline(el, series, opts) {
    opts = opts || {};
    if (!el) return;
    var pts = [];
    series.forEach(function (g) { g.points.forEach(function (p) { pts.push(p); }); });
    if (!pts.length) { el.innerHTML = '<div class="chart-empty">' + esc(opts.empty || "해당 기간의 데이터가 없습니다") + '</div>'; return; }
    var d0 = opts.start || pts.reduce(function (a, p) { return dnum(p.d) < dnum(a) ? p.d : a; }, pts[0].d);
    var d1 = opts.end || pts.reduce(function (a, p) { return dnum(p.d) > dnum(a) ? p.d : a; }, pts[0].d);
    if (dnum(d1) <= dnum(d0)) d1 = dadd(d0, 1);
    var W = Math.max(300, el.clientWidth || 720), H = opts.height || 260;
    var padL = 40, padR = 16, padT = 14, padB = 30;
    var pw = W - padL - padR, ph = H - padT - padB;
    var tscale = axisScale(opts.yMax || Math.max.apply(null, pts.map(function (p) { return p.v; })));
    var maxV = tscale.max;
    var x = function (d) { return padL + pw * (dnum(d) - dnum(d0)) / (dnum(d1) - dnum(d0)); };
    var y = function (v) { return padT + ph * (1 - v / maxV); };
    var fs = W < 560 ? 9.5 : 10.5;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.aria || "날짜별 추이") + '">';
    tscale.ticks.forEach(function (v) {
      var yy = padT + ph * (1 - v / maxV);
      s += '<line x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" stroke="' + (v === 0 ? "#E3EBE5" : "#F3F7F4") + '"/>';
      s += '<text x="' + (padL - 6) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" font-size="' + fs + '" fill="' + COLORS.axis + '">' + (v % 1 ? v.toFixed(2) : num(v)) + '</text>';
    });
    var months = uniq(pts.map(function (p) { return p.d.slice(0, 7) + "-01"; })).sort();
    /* 눈금 글자(2026.01)가 겹치지 않도록 글자 너비를 기준으로 건너뛴다. */
    var mstep = Math.max(1, Math.ceil((trendTextW("2026.01", fs) + 10) / Math.max(1, pw / Math.max(1, months.length - 1))));
    months.forEach(function (m0, mi) {
      if (dnum(m0) < dnum(d0) || dnum(m0) > dnum(d1)) return;
      var xx = x(m0);
      s += '<line x1="' + xx.toFixed(1) + '" y1="' + padT + '" x2="' + xx.toFixed(1) + '" y2="' + (padT + ph) + '" stroke="#F7FAF8"/>';
      if (mi % mstep === 0 || mi === months.length - 1) s += '<text x="' + xx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="' + fs + '" fill="' + COLORS.axis + '">' + m0.slice(0, 4) + "." + m0.slice(5, 7) + '</text>';
    });
    var dense = W < 560;
    series.forEach(function (g, gi) {
      if (g.on === false) return;
      var sorted = g.points.slice().sort(function (a, b) { return dnum(a.d) - dnum(b.d); });
      if (sorted.length > 1) {
        s += '<polyline fill="none" stroke="' + g.color + '" stroke-width="' + (dense ? 1.6 : (g.width || 2.2)) + '" stroke-linejoin="round" stroke-linecap="round" points="' +
          sorted.map(function (p) { return x(p.d).toFixed(1) + "," + y(p.v).toFixed(1); }).join(" ") + '"/>';
      }
      /* 점이 너무 많으면(휴대폰) 선만 그린다 */
      if (dense && sorted.length > 40) return;
      /* 수치 라벨: 점이 적으면 전부, 많으면 한 계열일 때 최고점에만 */
      /* 수치 라벨: 한 계열(날짜별 수집 건수)일 때만 — 여러 계열은 범례의 ‘최고’ 값으로 */
      var showVals = sorted.length <= 16 && series.length === 1;
      var peak = sorted.length ? sorted.reduce(function (a, p) { return p.v > a.v ? p : a; }, sorted[0]) : null;
      var peakOnly = !showVals && series.length === 1;
      var lastLabX = -999; /* 라벨이 겹치지 않게 최소 간격 확보 */
      sorted.forEach(function (p) {
        var t = "<b>" + esc(g.name) + "</b><br>" + ymd(p.d) + " · " + (opts.yFmt ? opts.yFmt(p.v) : num(p.v));
        s += '<circle cx="' + x(p.d).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="' + (dense ? 8 : 10) + '" fill="transparent" data-tip="' + esc(t) + '"/>';
        s += '<g pointer-events="none">' + marker(MARK[gi % MARK.length], +x(p.d).toFixed(1), +y(p.v).toFixed(1), g.color) + '</g>';
        if ((showVals || (peakOnly && p === peak)) && p.v > 0 && Math.abs(x(p.d) - lastLabX) >= 26) {
          var ly2 = y(p.v) - 8;
          if (ly2 < padT + fs) ly2 = y(p.v) + 15;
          s += '<text class="blab" x="' + x(p.d).toFixed(1) + '" y="' + ly2.toFixed(1) + '" text-anchor="middle" font-size="' +
            (fs - .5) + '" font-weight="900" fill="' + g.color + '" pointer-events="none">' + (opts.yFmt ? opts.yFmt(p.v) : num(p.v)) + '</text>';
          lastLabX = x(p.d);
        }
      });
    });
    s += '</svg>';
    el.innerHTML = s;
  }

  function sparkline(values, color) {
    var w = 100, h = 30, max = Math.max.apply(null, values.concat([1]));
    var pts = values.map(function (v, i) {
      var x = values.length === 1 ? w / 2 : (i / (values.length - 1)) * w;
      return x.toFixed(1) + "," + (h - 3 - (v / max) * (h - 8)).toFixed(1);
    }).join(" ");
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<polyline fill="none" stroke="' + (color || COLORS.ext) + '" stroke-width="1.6" points="' + pts + '"/></svg>';
  }

  /* 가로 막대: opts.rank면 순위 배지 + 상위 항목 진한 초록, opts.denom이면 비중 함께 표시 */
  function hbars(rows, opts) {
    opts = opts || {};
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1]));
    var unit = opts.unit || "건";
    return '<div class="bars' + (opts.rank ? " rank" : "") + '">' + rows.map(function (r, i) {
      var tip = esc(r.tip || (r.label + " " + num(r.v) + unit + (opts.denom ? " · " + pct(r.v, opts.denom) : "")));
      var lv = r.cls ? r.cls : (opts.rank ? (i === 0 ? "lv1" : i === 1 ? "lv2" : i === 2 ? "lv3" : "lv4") : "");
      /* 작은 값도 보이도록 0보다 큰 막대에는 최소 길이(opts.minPct)를 준다. */
      var w = r.v > 0 ? Math.max(opts.minPct || 1, (r.v / max) * 100) : 0;
      return '<div class="barrow">' +
        '<span class="nm" title="' + esc(r.label) + '">' + (opts.rank ? '<i class="rk">' + (i + 1) + '</i>' : '') +
        '<span class="nmt">' + esc(r.label) + '</span>' + (r.badge || '') + '</span>' +
        '<span class="track"><i class="fill ' + lv + '" style="width:' + w.toFixed(1) + '%" data-tip="' + tip + '"></i></span>' +
        '<span class="val">' + num(r.v) + '<small>' + unit + '</small>' +
        (opts.denom ? '<em>' + pct(r.v, opts.denom) + '</em>' : '') + '</span></div>';
    }).join("") + "</div>";
  }

  /* 주요 이슈·기관 순위 리스트: 순위 배지 + 막대 + 우측 수치 + 한 줄 부연 */
  function rankList(rows, opts) {
    opts = opts || {};
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1]));
    var unit = opts.unit || "건";
    return '<div class="rlist">' + rows.map(function (r, i) {
      var lv = i === 0 ? "lv1" : i === 1 ? "lv2" : i === 2 ? "lv3" : "lv4";
      var inner = '<span class="rk">' + (i + 1) + '</span><span class="rbody">' +
        '<span class="rline"><b class="rname" title="' + esc(r.name) + '">' + esc(r.name) + '</b>' +
        '<span class="rval">' + num(r.v) + '<small>' + unit + '</small></span></span>' +
        '<span class="rtrack"><i class="' + lv + '" style="width:' + Math.max(3, (r.v / max) * 100).toFixed(1) + '%"></i></span>' +
        (r.sub ? '<span class="rsub">' + r.sub + '</span>' : '') + '</span>';
      return r.href
        ? '<a class="rrow' + (i < 3 ? " top" : "") + '" href="' + esc(r.href) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>'
        : '<div class="rrow' + (i < 3 ? " top" : "") + '">' + inner + '</div>';
    }).join("") + "</div>";
  }

  /* SVG 도넛(링) 차트 + 옆 범례 */
  function donutChart(parts, opts) {
    opts = opts || {};
    var unit = opts.unit || "건";
    parts = (parts || []).filter(function (p) { return p.v > 0; });
    var total = sum(parts, function (p) { return p.v; });
    if (!total) return '<div class="chart-empty">' + esc(opts.empty || "표시할 값이 없습니다") + '</div>';
    var R = 46, C = 2 * Math.PI * R, off = 0, gap = parts.length > 1 ? 3 : 0;
    var segs = parts.map(function (p) {
      var len = Math.max(0, (p.v / total) * C - gap);
      var arc = '<circle class="dseg" cx="60" cy="60" r="' + R + '" fill="none" stroke="' + p.color + '" stroke-width="15"' +
        ' stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"' +
        ' data-tip="' + esc(p.name + " " + num(p.v) + unit + " · " + pct(p.v, total)) + '"></circle>';
      off += (p.v / total) * C;
      return arc;
    }).join("");
    var leg = parts.map(function (p) {
      return '<li><span class="sw" style="background:' + p.color + '"></span><span class="nm">' + esc(p.name) + '</span>' +
        '<span class="vv">' + num(p.v) + '<em>' + pct(p.v, total) + '</em></span></li>';
    }).join("");
    var aria = opts.aria || parts.map(function (p) { return p.name + " " + num(p.v) + unit; }).join(", ");
    return '<div class="donut-wrap">' +
      '<div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="' + esc(aria) + '">' +
      '<g transform="rotate(-90 60 60)"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="#F1F4F2" stroke-width="15"/>' + segs + '</g>' +
      '<text class="dnum" x="60" y="57" text-anchor="middle">' + num(total) + '</text>' +
      '<text class="dlab" x="60" y="71" text-anchor="middle">' + esc(opts.center || "합계") + '</text></svg></div>' +
      '<ul class="dleg">' + leg + '</ul></div>';
  }

  function stackBar(parts, total) {
    var t = total || sum(parts, function (p) { return p.v; }) || 1;
    return '<div class="stack" role="img" aria-label="' + esc(parts.map(function (p) { return p.name + " " + num(p.v) + "건"; }).join(", ")) + '">' +
      parts.map(function (p) {
        return '<span style="width:' + (p.v / t * 100).toFixed(2) + '%;background:' + p.color + '" data-tip="' + esc(p.name + " " + num(p.v) + "건 · " + pct(p.v, t)) + '"></span>';
      }).join("") + "</div>";
  }

  /* ───────────── 공통 조각 ───────────── */
  /* KPI 카드: 큰 핵심 숫자 + 작은 보조 수치(칩) + 한 줄 근거 */
  function kpiCard(o) {
    var subs = (o.sub || []).map(function (x) {
      return '<span class="s"><i>' + esc(x.l) + '</i><b' + (x.small ? ' class="smt"' : '') + '>' +
        (x.h != null ? x.h : esc(String(x.v))) + '</b></span>';
    }).join("");
    return '<button class="kpi' + (o.cls ? " " + o.cls : "") + (o.on ? " on" : "") + '" type="button" data-go="' + esc(o.go || "") + '"' +
      (o.act ? ' data-orgact="' + esc(o.act) + '" aria-pressed="' + (o.on ? "true" : "false") + '"' : '') + '>' +
      '<span class="k">' + esc(o.k) + '</span>' +
      '<span class="v' + (o.small ? " sm" : "") + '">' + o.v + '</span>' +
      (subs ? '<span class="sub">' + subs + '</span>' : '') +
      (o.b ? '<span class="b">' + o.b + '</span>' : '') + '</button>';
  }

  function tagForProgram(id) { return '<span class="tag green">' + esc(progName(id)) + '</span>'; }
  /* 화면에 남아 있는 사업 필터를 눈에 보이게 하고, 누르면 바로 해제한다. */
  function activeProgBadge() {
    if (!state.prog) return "";
    return '<span class="fbadge">사업 필터: <b>' + esc(progName(state.prog)) + '</b>' +
      '<button type="button" data-cleprog="1" aria-label="사업 필터 해제">✕</button></span>';
  }
  function tagChannel(k) {
    var cls = { press: "blue", inst: "outline", corp: "amber", blog: "gray", visitor: "amber", own: "green", ig: "ig", yt: "red" }[k] || "gray";
    return '<span class="tag ' + cls + '">' + esc(chName(k)) + '</span>';
  }

  /* 발췌 영역: 노이즈를 걷어 낸 문장만 넣고, 다 걷어 내 비면 영역 자체를 그리지 않는다.
     길면 문장 경계에서 끊고 말줄임표를 붙이며, CSS(.item .sn / .tbl .sm)가 2~3줄로 한 번 더 자른다. */
  function excerptHTML(it, max, cls) {
    var ex = excerptOf(it, max);
    return ex ? '<p class="' + (cls || "sn") + '">' + esc(ex) + '</p>' : "";
  }

  function itemCard(it, opt) {
    opt = opt || {};
    var oi = (it.ch === "press" && it.l) ? outletInfo(it) : null;
    var ev = (it.tkw && it.tkw.length) ? '논조 근거: ' + it.tkw.join(', ') : '논조 근거: 해당 논조 키워드 없음(' + toneLabel(it.tone) + ')';
    return '<article class="item">' +
      '<div class="top">' + tagChannel(it.ch) + toneTag(it.tone) + (it.prog || []).slice(0, 2).map(function (p) { return '<span class="tag outline">' + esc(progName(p)) + '</span>'; }).join("") +
      '<span class="m2">' + esc(srcName(it.src)) + '</span><span class="m2">' + (hasDate(it) ? esc(ymd(it.d)) : "기간 미확인") + '</span>' +
      (it.a && (!oi || flatKey(it.a) !== flatKey(oi.name)) ? '<span class="m2">' + esc(cleanTitle(it.a)) + '</span>' : '') +
      (oi ? '<span class="m2">' + esc(oi.name) + ' · ' + esc(oi.typeName) + ' ×' + oi.weight + '</span>' : '') + '</div>' +
      '<a class="ttl" href="' + esc(it.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(it)) + '</a>' +
      excerptHTML(it, 200) +
      '<div class="meta">' +
      (it.iss ? '<span>이슈: ' + esc(it.iss) + '</span>' : "") +
      '<span>' + esc(ev) + '</span>' +
      (it.like != null ? '<span>공감 ' + num(it.like) + ' · 댓글 ' + (it.cmt != null ? num(it.cmt) : '미확인') + '</span>' : '') +
      '</div>' +
      '</article>';
  }

  function listBlock(list, opt) {
    opt = opt || {};
    if (!list.length) return '<div class="emptybox">' + esc(opt.empty || "조건에 맞는 문서가 없습니다.") + '</div>';
    var page = opt.page || state.page;
    /* 같은 제목이 이어서 나오면 카드 하나로 묶고 ‘같은 제목 N건’으로 적는다(건수는 그대로). */
    var groups = titleGroups(list);
    var shown = groups.slice(0, page);
    var nShown = sum(shown, function (g) { return g.items.length; });
    var html = '<div class="count" style="margin-bottom:8px">표시 <b>' + num(nShown) + '</b> / ' + num(list.length) + '건' +
      (opt.label ? ' · ' + esc(opt.label) : '') + '</div>' +
      '<div class="list">' + shown.map(function (g) {
        return itemCard(g.items[0], opt) + (g.items.length > 1 ? '<div class="dupline">같은 제목 문서 ' + num(g.items.length) + '건을 묶어 표시했습니다</div>' : '');
      }).join("") + '</div>';
    if (groups.length > page) html += '<div class="more-row"><button class="btn" type="button" id="moreBtn">더 보기 (' + num(list.length - nShown) + '건)</button></div>';
    return html;
  }

  function bindMore(list, opt) {
    var b = $("#moreBtn");
    if (!b) return;
    b.addEventListener("click", function () {
      state.page += 20;
      opt.render();
    });
  }

  /* 검색창 입력 처리(한글 IME 대응).
     입력창 자신은 다시 그리지 않고 결과 영역만 갈아 끼운다. 한글 조합(compositionstart~end) 중에는
     결과 갱신을 미뤄 자모가 따로 써지거나 포커스가 끊기는 문제를 만들지 않는다. */
  function bindLiveSearch(el, apply) {
    if (!el) return;
    var composing = false;
    el.addEventListener("compositionstart", function () { composing = true; });
    el.addEventListener("compositionend", function () { composing = false; apply(el.value); });
    el.addEventListener("input", function (e) {
      if (composing || e.isComposing || e.keyCode === 229) return;
      apply(el.value);
    });
  }

  function empty(msg) { return '<div class="emptybox">' + esc(msg) + '</div>'; }

  /* ───────────── 인사이트(규칙 기반) ───────────── */
  /* 요약 항목 한 건: 핵심 키워드(lead) + 한 줄 설명(text) */
  function ins(lead, text) { return { lead: lead, text: text }; }

  /* ───────────── v4.3.0 인사이트 개편 도우미 ───────────── */
  /* 문장 성격 배지: 사실·의미·행동(핵심 결론) / 해석·제안(규칙 기반 요약) */
  function kbadge(kind, small) {
    var cls = (kind === "사실") ? "green" : (kind === "의미" || kind === "해석") ? "amber" :
      (kind === "행동" || kind === "제안") ? "teal" : "gray";
    return '<span class="kbadge ' + cls + (small ? " sm" : "") + '">' + esc(kind) + '</span>';
  }
  function fmt1(x) { return (x == null || isNaN(x)) ? "-" : (Math.round(x * 10) / 10).toFixed(1); }
  function fmt2(x) { return (x == null || isNaN(x)) ? "-" : (Math.round(x * 100) / 100).toFixed(2); }
  function shareStr(a, b) { return b ? (Math.round((a / b) * 1000) / 10).toFixed(1) + "%" : "-"; }
  function pct1(v) { return v == null || isNaN(v) ? "-" : (Math.round(v * 10) / 10).toFixed(1) + "%"; }
  function ppStr(v) {
    if (v == null || isNaN(v)) return "-";
    var a = Math.abs(Math.round(v * 10) / 10).toFixed(1);
    return (v > 0 ? "+" : v < 0 ? "−" : "±") + a + "%p";
  }
  function signedN(v) { return (v > 0 ? "+" : v < 0 ? "−" : "±") + num(Math.abs(v)); }
  function shortName(s, n) {
    s = String(s || "");
    return s.length > n ? s.slice(0, Math.max(1, n - 1)).replace(/[\s·,]+$/, "") + "…" : s;
  }

  /* 분기 계산 */
  function qKeyOf(d) { return d.slice(0, 4) + "-Q" + (Math.floor((parseInt(d.slice(5, 7), 10) - 1) / 3) + 1); }
  function qPrevKey(k) {
    var y = +k.slice(0, 4), q = +k.slice(6);
    return q === 1 ? (y - 1) + "-Q4" : y + "-Q" + (q - 1);
  }
  function qRangeOf(k) {
    var y = +k.slice(0, 4), q = +k.slice(6), m0 = (q - 1) * 3 + 1, m1 = q * 3;
    var last = ({ 3: 31, 6: 30, 9: 30, 12: 31 })[m1] || 30;
    function md(mm, dd) { return y + "-" + (mm < 10 ? "0" : "") + mm + "-" + dd; }
    return [md(m0, "01"), md(m1, last < 10 ? "0" + last : "" + last)];
  }
  function qName(k) { return k.slice(0, 4) + "년 " + k.slice(6) + "분기"; }
  /* 전분기 비교: 이번 분기(조회 기간 끝이 속한 분기)와 바로 앞 분기.
     앞 분기가 조회 기간 안에 온전히 들어올 때만 계산한다(부분 분기와 비교하지 않는다). */
  function qoqInfo(ext) {
    var qk = qKeyOf(state.end), qp = qPrevKey(qk);
    var re = qRangeOf(qk), rp = qRangeOf(qp);
    var curS = dmax(re[0], state.start), curE = dmin(re[1], state.end);
    var prevS = dmax(rp[0], state.start), prevE = dmin(rp[1], state.end);
    var fullPrev = dnum(rp[0]) >= dnum(state.start) && dnum(rp[1]) <= dnum(state.end);
    var cur = ext.filter(function (i) { return i.d >= curS && i.d <= curE; });
    var prev = ext.filter(function (i) { return i.d >= prevS && i.d <= prevE; });
    return {
      key: qk, prevKey: qp, curRange: [curS, curE], prevRange: [prevS, prevE],
      partial: dnum(state.end) < dnum(re[1]), fullPrev: fullPrev,
      curTotal: cur.length, prevTotal: prev.length,
      label: qName(qk), prevLabel: qName(qp)
    };
  }
  function progQoqRows(progs, qq) {
    if (!qq || !qq.fullPrev) return [];
    return progs.map(function (p) {
      var c = 0, pv = 0;
      p.items.forEach(function (i) {
        if (i.d >= qq.curRange[0] && i.d <= qq.curRange[1]) c++;
        if (i.d >= qq.prevRange[0] && i.d <= qq.prevRange[1]) pv++;
      });
      return {
        p: p, cur: c, prev: pv,
        curShare: qq.curTotal ? (c / qq.curTotal) * 100 : null,
        prevShare: qq.prevTotal ? (pv / qq.prevTotal) * 100 : null,
        dCount: c - pv,
        dShare: (qq.curTotal && qq.prevTotal) ? ((c / qq.curTotal) - (pv / qq.prevTotal)) * 100 : null
      };
    });
  }
  /* 센터 검색지수 전년 동기 비교(문서 데이터는 2025년을 수집하지 않아 데이터랩 상대지수로만 보여 준다) */
  function yoyIndexInfo() {
    var yoy = ((R.comparisons || {}).trend_yoy || {});
    if (!yoy.ok || !(yoy.groups || []).length) return null;
    function avg(g, which) {
      var v = (g[which] || []).map(function (p) { return Number(p.ratio); });
      return v.length ? sum(v) / v.length : null;
    }
    return {
      rows: yoy.groups.map(function (g) {
        var a = avg(g, "prev"), b = avg(g, "cur");
        return { name: g.title, prev: a, cur: b, chg: (a && b && a > 0) ? ((b - a) / a) * 100 : null };
      }),
      method: yoy.method || "", limit: yoy.limit || ""
    };
  }

  /* 월별 대표 이슈(피크 사유) */
  function monthPeakRows(s) {
    var m = {};
    s.ext.forEach(function (i) {
      var k = i.d.slice(0, 7), r = m[k] || (m[k] = { key: k, n: 0, iss: {} });
      r.n++;
      if (i.iss) r.iss[i.iss] = (r.iss[i.iss] || 0) + 1;
    });
    return Object.keys(m).sort().map(function (k) {
      var r = m[k];
      var best = Object.keys(r.iss).sort(function (a, b) { return r.iss[b] - r.iss[a]; })[0] || "";
      return { key: k, label: (+k.slice(5)) + "월", n: r.n, issue: best, issueN: best ? r.iss[best] : 0 };
    });
  }

  /* 채널별 문서 수 + 실제 보유한 반응 지표(블로그 공감·댓글, 유튜브 조회수) */
  function reactionSummary(ext) {
    var chs = channelStats(ext).filter(function (c) { return c.count > 0; });
    function agg(arr) {
      var lk = arr.filter(function (i) { return i.like != null; });
      var cm = arr.filter(function (i) { return i.cmt != null; });
      return {
        n: arr.length, ln: lk.length, like: sum(lk, function (i) { return i.like || 0; }),
        avgLike: lk.length ? sum(lk, function (i) { return i.like || 0; }) / lk.length : null,
        cn: cm.length, cmt: sum(cm, function (i) { return i.cmt || 0; }),
        avgCmt: cm.length ? sum(cm, function (i) { return i.cmt || 0; }) / cm.length : null
      };
    }
    var chRows = chs.map(function (c) {
      var a = agg(c.items);
      return { id: c.id, name: c.name, count: c.count, share: ext.length ? c.count / ext.length : 0, agg: a };
    });
    var vids = (R.videos || []).filter(function (v) { return v.d >= state.start && v.d <= state.end; });
    var yt = {
      n: vids.length, own: vids.filter(function (v) { return v.own; }).length,
      views: sum(vids, function (v) { return v.views || 0; }), likes: sum(vids, function (v) { return v.likes || 0; }),
      comments: sum(vids, function (v) { return v.comments || 0; })
    };
    yt.avgViews = yt.n ? yt.views / yt.n : null;
    return { chRows: chRows, blog: agg(ext.filter(function (i) { return i.like != null; })),
      yt: yt, blogMeta: (R.reactions || {}).blog || {}, ytMeta: (R.reactions || {}).youtube || {} };
  }

  /* 기업·기관 집중도: 상위 1·3·5개 기관이 외부 언급에서 차지하는 비중 */
  function orgConcentration(orgs, denom) {
    if (!orgs.length || !denom) return null;
    var s = function (n) { return sum(orgs.slice(0, n), function (o) { return o.count; }); };
    var tot = sum(orgs, function (o) { return o.count; });
    var hhi = tot ? sum(orgs, function (o) { return Math.pow(o.count / tot, 2); }) * 10000 : null;
    return { top1: orgs[0], top3: orgs.slice(0, 3), top5: orgs.slice(0, 5),
      s1: s(1) / denom * 100, s3: s(3) / denom * 100, s5: s(5) / denom * 100,
      n: orgs.length, hhi: hhi };
  }

  /* 협력 포트폴리오 다변화 제안: 상위 3개 기관 비중이 50%를 넘을 때만 나온다(50% 이하면 표시하지 않음). */
  var ORG_TOP3_THRESHOLD = 50;
  function orgDiversify(oc) {
    if (!oc || oc.s3 == null || isNaN(oc.s3)) return null;
    if (!(oc.s3 > ORG_TOP3_THRESHOLD)) return null;
    var names = (oc.top3 || []).map(function (o) { return o.name; }).join(" · ");
    return {
      share: oc.s3, names: names,
      text: "상위 3개 기관이 전체의 <b>" + pct1(oc.s3) + "</b>를 차지합니다. 소수 협력기관에 홍보가 집중되어 있으니, 다른 협력기관의 결과보고와 보도자료를 늘려 포트폴리오를 다변화하는 것이 좋습니다."
    };
  }
  /* 집중도 카드·핵심 결론·규칙 기반 요약이 같은 문장을 쓰도록 한 곳에서 만든다. */
  function diversifyHTML(dv, cls) {
    if (!dv) return "";
    return '<div class="concadvice' + (cls ? " " + cls : "") + '" data-advice="diversify" role="note">' +
      '<span class="kbadge teal">제안</span><span class="tx">' + dv.text + '</span>' +
      (dv.names ? '<span class="mini">상위 3개: ' + esc(dv.names) + '</span>' : '') + '</div>';
  }

  /* 자체 홍보 전환(게시일 전 7일 → +7일 → +8~14일). 종합 대시보드와 외부 반응 화면이 같은 함수를 쓴다. */
  function promoStats(start, end) {
    var promoAll = ITEMS.filter(function (i) {
      if (!i.own || !hasDate(i)) return false;
      if (i.ch === "ig") return true;
      if (i.ch === "own" && (i.src === "blog" || i.src === "youtube")) return true;
      if (i.ch === "own" && i.src === "webkr" && (i.l.indexOf("bmode=view") >= 0 || i.l.indexOf("mode=view") >= 0)) return true;
      return false;
    });
    var posts = promoAll.filter(function (i) { return i.d >= start && i.d <= end; });
    var extAllD = ITEMS.filter(function (i) { return !i.own && hasDate(i); });
    var pressAllD = extAllD.filter(function (i) { return i.ch === "press"; });
    var trPts = ((R.trend || {}).results || [])[0] ? ((R.trend.results[0].data) || []) : [];
    function cntIn(arr, a, b) { var n = 0; arr.forEach(function (i) { if (i.d >= a && i.d <= b) n++; }); return n; }
    function tAvg(a, b) {
      var v = trPts.filter(function (p) { return p.period >= a && p.period <= b; }).map(function (p) { return Number(p.ratio); });
      return v.length ? sum(v) / v.length : null;
    }
    function kindOf(i) { return i.src === "instagram" ? "인스타그램" : i.src === "blog" ? "공식 블로그" : i.src === "youtube" ? "유튜브" : "공식 홈페이지"; }
    var rows = posts.map(function (p) {
      var D = p.d, a0 = dadd(D, -7), a1 = dadd(D, -1), b0 = dadd(D, 1), b1 = dadd(D, 7), c0 = dadd(D, 8), c1 = dadd(D, 14);
      return { p: p, k: kindOf(p), d: D,
        pre: cntIn(extAllD, a0, a1), w7: cntIn(extAllD, b0, b1), w14: cntIn(extAllD, c0, c1),
        prpre: cntIn(pressAllD, a0, a1), pr7: cntIn(pressAllD, b0, b1), pr14: cntIn(pressAllD, c0, c1),
        tpre: tAvg(a0, a1), t7: tAvg(b0, b1), t14: tAvg(c0, c1), partial: c1 > end };
    });
    function avgOf(arr, f) { return arr.length ? sum(arr, f) / arr.length : null; }
    function avgRows(arr, which) { return avgOf(arr.filter(function (r) { return r[which] != null; }), function (r) { return r[which]; }); }
    var kindNames = ["인스타그램", "공식 블로그", "유튜브", "공식 홈페이지"];
    var kindRows = kindNames.map(function (kn) {
      var r = rows.filter(function (x) { return x.k === kn; });
      if (!r.length) return null;
      return { k: kn, n: r.length, pre: avgOf(r, function (x) { return x.pre; }), w7: avgOf(r, function (x) { return x.w7; }),
        w14: avgOf(r, function (x) { return x.w14; }), prpre: avgOf(r, function (x) { return x.prpre; }),
        pr7: avgOf(r, function (x) { return x.pr7; }), tp: avgRows(r, "tpre"), t7: avgRows(r, "t7") };
    }).filter(Boolean);
    return {
      rows: rows, count: rows.length, kinds: kindRows, meta: (R.promo || {}),
      preAvg: avgOf(rows, function (r) { return r.pre; }), w7Avg: avgOf(rows, function (r) { return r.w7; }), w14Avg: avgOf(rows, function (r) { return r.w14; }),
      prPreAvg: avgOf(rows, function (r) { return r.prpre; }), pr7Avg: avgOf(rows, function (r) { return r.pr7; }), pr14Avg: avgOf(rows, function (r) { return r.pr14; }),
      tpAvg: avgRows(rows, "tpre"), t7Avg: avgRows(rows, "t7"), t14Avg: avgRows(rows, "t14")
    };
  }
  function chgStr(a, b) {
    if (a == null || b == null) return "-";
    if (a === 0) return b > 0 ? "신규" : "0%";
    var r = ((b - a) / a) * 100;
    return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(Math.round(r)) + "%";
  }
  /* 수집 상태가 ‘성과 부진’이 아님을 분명히 하기 위한 0건 사업 목록 */
  function zeroPrograms(s) {
    return programStats(s.ext, s.nodateExt).filter(function (p) { return p.level === "leaf" && p.count === 0; });
  }

  function insights(s) {
    var facts = [], reads = [], sug = [];
    var ext = s.ext, dated = s.datedExt;
    facts.push(ins("외부 <b>" + num(ext.length) + "건</b> · 자체 <b>" + num(s.own.length) + "건</b>",
      "조회 기간 안의 날짜 확인 문서 기준입니다."));

    var progs = programStats(ext).filter(function (p) { return p.count > 0; });
    /* ‘최다 사업’은 세부 사업(leaf)끼리 비교한다. 상위 분류·포괄 분류는 아래에 따로 적는다. */
    var specific = progs.filter(function (p) { return p.level === "leaf" && p.count > 0; });
    if (specific.length) {
      facts.push(ins(esc(specific[0].name) + " <b>" + num(specific[0].count) + "건</b>",
        "세부 사업 중 최다 언급 · 고유 문서 기준(복수 태그 포함)."));
    }
    var broad = progs.filter(function (p) { return p.id === "exhibit"; })[0];
    var eduTop = progs.filter(function (p) { return p.id === "edu"; })[0];
    if (broad && broad.count) {
      facts.push(ins("전시·행사 <b>" + num(broad.count) + "건</b>",
        "포괄 분류 ‘전시 및 문화예술 행사’에 함께 태그되었습니다(세부 사업 아님 · 상위 분류 ‘발달장애 예술인 교육지원’ " + num(eduTop ? eduTop.count : 0) + "건)."));
    }

    var is = issueStats(ext);
    if (is.length) {
      facts.push(ins("이슈 <b>" + num(is.length) + "개</b>",
        "상위 이슈 <b>" + esc(is[0].name) + "</b> " + num(is[0].count) + "건(행사·사안 단위 묶음)."));
    }
    var press = ext.filter(function (i) { return i.ch === "press"; });
    if (press.length) {
      var hosts = groupBy(press, function (i) { return hostOf(i.l); });
      var topHost = Object.keys(hosts).sort(function (a, b) { return hosts[b].length - hosts[a].length; })[0];
      facts.push(ins("언론 <b>" + num(press.length) + "건</b>",
        "최다 매체 <b>" + esc(topHost) + "</b> " + num(hosts[topHost].length) + "건."));
    }
    var orgs = orgStats(ext);
    var conf = orgs.filter(function (o) { return o.confirmed; });
    if (orgs.length) {
      facts.push(ins("함께 언급 기관 <b>" + num(orgs.length) + "곳</b>",
        "기관·기업 사전에 등록된 이름이 같은 문서에 나온 곳 · 최다 <b>" + esc(orgs[0].name) + "</b> " + num(orgs[0].count) + "건. 협력 확인은 사용자가 확인한 기관만 표시합니다(현재 " + num(conf.length) + "곳)."));
    }

    /* 해석: 월 단위 증감의 주된 이슈 */
    var months = uniq(s.datedExt.map(function (i) { return i.d.slice(0, 7); })).sort();
    if (months.length >= 2) {
      var m1 = months[months.length - 1], m0 = months[months.length - 2];
      var in1 = s.datedExt.filter(function (i) { return i.d.slice(0, 7) === m1; });
      var in0 = s.datedExt.filter(function (i) { return i.d.slice(0, 7) === m0; });
      var by1 = groupBy(in1.filter(function (i) { return i.iss; }), function (i) { return i.iss; });
      var by0 = groupBy(in0.filter(function (i) { return i.iss; }), function (i) { return i.iss; });
      var deltas = Object.keys(by1).map(function (k) { return { k: k, d: by1[k].length - ((by0[k] || []).length) }; }).sort(function (a, b) { return b.d - a.d; });
      var up = deltas.filter(function (x) { return x.d > 0; })[0];
      var partialNote = (m1 === DATA_END.slice(0, 7)) ? " (" + (m1.slice(5)) + "월 " + DATA_END.slice(8).replace(/^0/, "") + "일까지 집계)" : "";
      if (up) {
        var diff = in1.length - in0.length;
        reads.push(ins("<b>" + m1 + " " + num(in1.length) + "건</b>",
          "<b>" + m0 + " " + num(in0.length) + "건</b> 대비 " +
          (diff === 0 ? "같습니다" : Math.abs(diff) + "건 " + (diff > 0 ? "늘었습니다" : "줄었습니다")) + partialNote +
          ". 이슈별로는 <b>" + esc(up.k) + "</b> " + signed(up.d) + "건이 가장 크게 늘었습니다(제목 기준 추정)."));
      } else {
        reads.push(ins("<b>" + m1 + " " + num(in1.length) + "건</b>",
          "<b>" + m0 + " " + num(in0.length) + "건</b>과 비교해 이슈별 증가 폭이 큰 항목이 없습니다" + partialNote + "."));
      }
      var zero = zeroPrograms(s);
      if (zero.length) reads.push(ins("언급 0건 사업 <b>" + num(zero.length) + "개</b>",
        zero.map(function (p) { return "<b>" + esc(p.name) + "</b>(0건)"; }).join(", ") +
        " — 검색어는 등록되어 수집을 시도했지만 이 기간에 잡힌 문서가 0건입니다. 사업 성과나 인지도의 판단이 아니라 수집 상태 표기입니다."));
    }

    /* 해석: 기업·기관 집중도(상위 1·3개 비중) */
    var oc = orgConcentration(orgStats(ext), ext.length);
    if (oc) {
      reads.push(ins("상위 3개 기관 <b>" + pct1(oc.s3) + "</b>",
        "외부 언급 <b>" + num(ext.length) + "건</b> 중 <b>" + esc(oc.top1.name) + " " + num(oc.top1.count) + "건(" + pct1(oc.s1) + ")</b>·<b>" +
        esc(oc.top3[1] ? oc.top3[1].name : "-") + " " + num(oc.top3[1] ? oc.top3[1].count : 0) + "건</b>·<b>" +
        esc(oc.top3[2] ? oc.top3[2].name : "-") + " " + num(oc.top3[2] ? oc.top3[2].count : 0) + "건</b>이 함께 나온 문서가 <b>" + pct1(oc.s3) +
        "</b>를 차지해, " + (oc.s3 > ORG_TOP3_THRESHOLD
          ? "소수 협력기관에 홍보가 집중되어 있습니다."
          : "여러 협력기관에 비교적 고르게 나뉘어 있습니다(상위 3개가 50% 이하).")));
    }

    /* 해석: 문서가 많은 채널과 반응이 좋은 채널은 다르다 */
    var rs = reactionSummary(ext);
    if (rs.blog.ln) {
      reads.push(ins("블로그 평균 공감 <b>" + fmt1(rs.blog.avgLike) + "개</b>",
        "외부 블로그·후기 게시물 <b>" + num(rs.blog.ln) + "건</b>의 평균 공감 <b>" + fmt1(rs.blog.avgLike) + "개</b>·댓글 <b>" + fmt1(rs.blog.avgCmt) +
        "개</b>, 유튜브 <b>" + num(rs.yt.n) + "편</b>은 평균 조회수 <b>" + num(Math.round(rs.yt.avgViews || 0)) + "회</b>입니다. 언론보도 <b>" + num(press.length) +
        "건</b>은 반응 지표가 없어 ‘많이 나온 채널’과 ‘반응이 좋은 채널’을 같은 잣대로 비교할 수 없습니다(단위 다름)."));
    }

    /* 한계: 기간 미확인 문서가 날짜 확인 문서보다 많다 */
    if (s.nodateExt.length) {
      reads.push(ins("기간 미확인 외부 <b>" + num(s.nodateExt.length) + "건</b>",
        "날짜 확인 문서 <b>" + num(s.datedExt.length) + "건</b>보다 많습니다 — 웹문서·카페글은 수집할 때 날짜가 함께 오지 않아 월별 추이·전분기 비교는 날짜 확인 문서만으로 읽어야 합니다."));
    }

    var lows = programStats(s.ext).filter(function (p) { return p.count > 0 && p.id !== "exhibit" && p.id !== "other" && p.id !== "edu"; })
      .sort(function (a, b) { return a.count - b.count; }).slice(0, 2);
    var dvs = orgDiversify(oc);
    if (dvs) sug.push(ins("협력기관 다변화", dvs.text +
      (dvs.names ? " 상위 3개는 <b>" + esc(dvs.names) + "</b>입니다" : "") + "(제안)."));
    if (lows.length) sug.push(ins("언급 적은 사업",
      lows.map(function (p) { return "<b>" + esc(p.name) + "</b> " + num(p.count) + "건"; }).join(", ") +
      " — 사업 소개·모집 공고·현장 사진을 외부 채널에 배포하면 검색 노출이 늘어납니다(제안)."));
    if (conf.length) sug.push(ins(esc(conf[0].name) + josa(conf[0].name, "과의", "와의") + " 결과보고",
      "확인된 협력기관과의 결과보고를 보도자료로 정리하면 후원사 결과보고와 신규 협력 제안에 함께 쓸 수 있습니다(제안)."));
    var unconf = orgs.filter(function (o) { return !o.confirmed && o.count >= 2; }).slice(0, 3);
    if (unconf.length) sug.push(ins("협력 확인이 필요한 기관",
      unconf.map(function (o) { return "<b>" + esc(o.name) + "</b>"; }).join(", ") +
      " — 함께 언급은 되지만 협력 여부는 확인되지 않았습니다. 접촉 전 실제 관계를 확인해 주세요(제안)."));

    return { facts: facts, reads: reads, sug: sug };
  }

  function hostOf(u) {
    try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
  }

  function insightBox(s) {
    var box = insights(s);
    function card(cls, badge, title, items, emptyMsg) {
      return '<section class="ins-card ' + cls + '"><header><span class="ibadge">' + badge + '</span><h3>' + title + '</h3>' +
        '<span class="icount">' + items.length + '</span></header><ul class="ins-list">' +
        (items.length ? items.map(function (it) {
          return '<li><span class="lead">' + kbadge(badge, true) + it.lead + '</span><span class="tx">' + it.text + '</span></li>';
        }).join("") : '<li class="muted">' + emptyMsg + '</li>') + '</ul></section>';
    }
    return '<div class="ins-grid">' +
      card("green", "사실", "데이터로 확인된 사실", box.facts, "표시할 사실이 없습니다.") +
      card("amber", "해석", "해석 <span class=\"tag outline\">추정 포함</span>", box.reads, "기간 내 날짜 있는 문서가 2개월 이상 있어야 증감 해석을 표시합니다.") +
      card("teal", "제안", "제안 <span class=\"tag outline\">참고</span>", box.sug, "기간 내 데이터가 더 쌓이면 제안이 표시됩니다.") +
      '</div><p class="ins-foot">기간 미확인(참고) 문서는 외부 <b>' + num(s.nodateExt.length) + '</b>건·자체 <b>' + num(s.nodateOwn.length) + '</b>건이며 위 숫자에 넣지 않았습니다. ' +
      '이 영역은 수집 데이터에 미리 정한 규칙을 적용해 만든 <b>요약</b>이며, AI가 원문을 읽고 판단한 결과가 아닙니다. 해석·제안은 사실과 구분해 표시했습니다.</p>';
  }

  /* ───────────── 3순위 #9·#10·#12: 요약 · 집계 기준 · 급증 알림 ───────────── */
  /* 집계 기준 태그: 화면마다 같은 뜻이면 같은 태그를 쓴다. */
  var BASIS_TAGS = {
    dated: ["기간 내 날짜 확인", "green"],
    nodate: ["기간 미확인(참고) 포함", "amber"],
    allp: ["전체 플랫폼", "gray"],
    unique: ["고유 문서 기준", "gray"],
    multi: ["복수 태그 허용", "amber"],
    yt: ["YouTube만", "gray"],
    datalab: ["네이버 데이터랩 상대지수", "gray"],
    raw: ["수집 원본 기준", "gray"],
    fixed: ["기간 무관(사전 값)", "amber"],
    issue: ["이슈 단위(문서 수와 다름)", "gray"],
    weighted: ["가중치 참고값", "amber"]
  };
  function basisHTML(tags, note) {
    var chips = (tags || []).map(function (k) {
      var t = BASIS_TAGS[k] || [k, "gray"];
      /* ‘날짜 없음 문서 포함’ 체크 상태에 따라 칩 문구를 실제 기준으로 바꾼다. */
      if (k === "nodate") t = state.includeNoDate ? ["기간 미확인(참고) 포함", "amber"] : ["날짜 확인 문서만", "green"];
      return '<span class="btag ' + t[1] + '">' + esc(t[0]) + '</span>';
    }).join("");
    return '<div class="basis"><span class="bl">집계 기준</span>' + chips +
      (note ? '<span class="bn">' + esc(note) + '</span>' : '') + '</div>';
  }

  /* 카드 제목으로 집계 기준을 정한다. 제목 일부(k)가 맞는 첫 규칙을 쓰고, 없으면 화면 기본값. */
  var BASIS_RULES = [
    /* 종합 대시보드 */
    { v: ["dashboard"], k: ["언급 추이"], t: ["dated", "allp", "unique"], n: "기간 미확인(참고) 문서는 넣지 않음" },
    { v: ["dashboard"], k: ["사업별 언급량"], t: ["dated", "allp", "multi"], n: "고유 문서 기준 합집합 · 포괄 분류(전시·행사) 포함" },
    { v: ["dashboard"], k: ["출처 비중"], t: ["dated", "allp", "unique"], n: "외부 언급 문서만 · 자체 홍보 비율 분모는 외부+자체" },
    { v: ["dashboard"], k: ["주요 이슈"], t: ["dated", "allp", "issue"], n: "같은 행사는 여러 매체에 보도돼도 1개" },
    { v: ["dashboard"], k: ["집계 기준과 한계"], t: ["fixed"], n: "숫자 정의 표 · 기간과 무관" },
    /* 검색 트렌드 */
    { v: ["trend"], k: ["네이버 데이터랩"], t: ["datalab"], n: "0~100 상대지수 · 실제 검색량 아님" },
    { v: ["trend"], k: ["실제 수집 건수"], t: ["dated", "allp", "unique"], n: "날짜가 확인된 수집 문서" },
    { v: ["trend"], k: ["관심도 변화"], t: ["datalab"], n: "상대지수 증감" },
    { v: ["trend"], k: ["전년 동월"], t: ["datalab"], n: "2025년 같은 달 = 100으로 환산" },
    { v: ["trend"], k: ["행사 전후"], t: ["dated", "allp", "unique"], n: "이슈 최다 보도일 기준 D-30~D+30" },
    /* 사업별 온라인 언급 */
    { v: ["programs"], k: ["상위 분류"], t: ["dated", "allp", "multi"], n: "하위 세부 사업 문서의 합집합" },
    { v: ["programs"], k: ["계층 표"], t: ["dated", "allp", "multi"], n: "상위·영역은 하위 문서의 고유 문서 합집합" },
    { v: ["programs"], k: ["교차표"], t: ["dated", "allp", "multi"], n: "한 문서가 여러 사업·채널에 함께 셀 수 있음" },
    { v: ["programs"], k: [" 문서"], t: ["dated", "allp", "nodate"], n: "‘날짜 없음 문서 포함’을 켜면 목록에만 참고 문서를 덧붙임" },
    /* 언론보도 */
    { v: ["press"], k: ["월별 언론보도"], t: ["dated", "allp", "unique"], n: "기사 1건 = 문서 1건" },
    { v: ["press"], k: ["월별 보도량 비교"], t: ["dated", "allp", "unique"], n: "전월 대비 · 12월은 15일까지 부분 집계" },
    { v: ["press"], k: ["매체 순위"], t: ["dated", "allp", "unique"], n: "원문 도메인 기준" },
    { v: ["press"], k: ["이슈별 보도"], t: ["dated", "allp", "issue"], n: "문서 수와 이슈 수는 다름" },
    { v: ["press"], k: ["매체 영향력"], t: ["dated", "allp", "weighted"], n: "매체 유형별 참고 가중치 · 공식 지표 아님" },
    { v: ["press"], k: ["기사 목록"], t: ["dated", "allp", "nodate"], n: "목록에만 기간 미확인 기사를 함께 볼 수 있음" },
    /* 외부 반응 */
    { v: ["reaction"], k: ["분류 기준"], t: ["dated", "allp", "unique"], n: "이 화면 조회 기간의 문서 기준 · 분류 규칙 자체는 기간 무관" },
    { v: ["reaction"], k: ["논조"], t: ["dated", "allp", "unique"], n: "제목·요약 키워드 규칙 기반 · 원문 사람 판정 아님" },
    { v: ["reaction"], k: ["블로그 공감"], t: ["dated", "allp", "unique"], n: "게시물 페이지에서 확인한 값 · 미확인 6건" },
    { v: ["reaction"], k: ["전환 지표"], t: ["dated", "allp", "unique"], n: "게시일 D-7~D-1 → D+7 → D+8~14 · 상관 참고 지표" },
    { v: ["reaction"], k: ["반응 목록"], t: ["dated", "allp", "nodate"], n: "목록에만 기간 미확인 문서 포함 가능" },
    /* 기업·기관 */
    { v: ["orgs"], k: ["기관 순위"], t: ["dated", "allp", "unique"], n: "기관 사전에 등록된 이름이 같은 문서에 나온 수" },
    { v: ["orgs"], k: ["협력 인사이트"], t: ["dated", "allp", "unique"], n: function () { return "‘협력 확인’은 사용자가 확인한 기관만(기간 무관 " + confirmedTotal() + "곳)"; } },
    { v: ["orgs"], k: ["새로 등장"], t: ["dated", "allp", "unique"], n: "날짜 있는 문서 기준 · 날짜 없는 문서에는 없음" },
    /* 유튜브 */
    { v: ["youtube"], k: ["월별 영상 수"], t: ["yt", "dated", "unique"], n: "센터 관련 영상만 · 업로드일 기준" },
    { v: ["youtube"], k: ["채널 순위"], t: ["yt", "dated", "unique"], n: "센터 관련 영상만 · 조회수는 조회 시점 누적값" },
    { v: ["youtube"], k: ["영상 목록"], t: ["yt", "dated", "unique"], n: "센터 관련 영상만 · 조회수는 조회 시점 누적값" },
    /* 데이터 관리 */
    { v: ["data"], k: ["수집 이력"], t: ["raw"], n: "검색 조건별 수집 결과 · 조회 기간과 무관" },
    { v: ["data"], k: ["출처별 수집 현황"], t: ["raw"], n: "조회 조건별 원본 건수" },
    { v: ["data"], k: ["분류 점검"], t: ["raw"], n: "수집 원본 전체에서 찾음" },
    { v: ["data"], k: ["날짜 확인"], t: ["raw"], n: "기간 미확인 문서 대상 · 날짜 확인 작업 결과" },
    { v: ["data"], k: ["산식"], t: ["raw", "weighted"], n: "지표 계산식·출처" }
  ];
  var BASIS_DEFAULT = {
    dashboard: ["dated", "allp"], trend: ["dated", "allp"], programs: ["dated", "allp", "multi"],
    press: ["dated", "allp"], reaction: ["dated", "allp"], orgs: ["dated", "allp"],
    youtube: ["yt"], report: ["dated", "allp"], data: ["raw"]
  };
  /* 표·차트가 없는 설명 카드는 기준 표기를 붙이지 않는다. */
  var BASIS_SKIP = ["밀알문화예술센터 사업", "보고서 만들기", "규칙 기반 요약", "핵심 결론 3줄 요약", "급증 알림"];

  function basisRuleFor(view, heading) {
    for (var i = 0; i < BASIS_RULES.length; i++) {
      var r = BASIS_RULES[i];
      if (r.v && r.v.indexOf(view) < 0) continue;
      for (var j = 0; j < r.k.length; j++) { if (heading.indexOf(r.k[j]) >= 0) return r; }
    }
    return null;
  }

  /* 좁은 화면에서 표를 카드처럼: 각 칸에 머리글 이름을 붙여 두고 CSS(@media 640)에서 세로로 쌓는다. */
  function applyCardTables() {
    $$("#viewRoot table.tbl.cardify").forEach(function (t) {
      var heads = $$("thead th", t).map(function (h) { return h.textContent.replace(/\s+/g, " ").trim(); });
      $$("tbody tr", t).forEach(function (tr) {
        var ci = 0;
        $$("td", tr).forEach(function (td) {
          var span = td.getAttribute("colspan") ? parseInt(td.getAttribute("colspan"), 10) : 1;
          td.setAttribute("data-label", heads[ci] || "");
          if (span > 1) td.setAttribute("data-span", String(span));
          ci += span;
        });
      });
    });
  }

  function applyBasis() {
    var v = state.view;
    $$("#viewRoot .card").forEach(function (card) {
      if (card.getAttribute("data-basis") === "1") return;
      card.setAttribute("data-basis", "1");
      if (card.querySelector(".report-shell")) return;
      if (!card.querySelector("table, .chart, .bars, .donut, .list, .item, svg")) return;
      var hEl = card.querySelector(".card-hd h2");
      var h = hEl ? hEl.textContent.replace(/\s+/g, " ").trim() : "";
      for (var s = 0; s < BASIS_SKIP.length; s++) { if (h.indexOf(BASIS_SKIP[s]) >= 0) return; }
      var r = basisRuleFor(v, h);
      var hd = card.querySelector(".card-hd");
      if (!hd) return;
      hd.insertAdjacentHTML("afterend", basisHTML(r ? r.t : (BASIS_DEFAULT[v] || ["dated"]), r ? (typeof r.n === "function" ? r.n() : r.n) : ""));
    });
    applyCardTables();
    /* 좁은 화면에서 표가 화면보다 넓으면 좌우로 넘겨 보라는 안내를 붙인다. */
    $$("#viewRoot .tbl-wrap").forEach(function (w) {
      var hint = w.previousElementSibling;
      if (!hint || !hint.classList || !hint.classList.contains("scrollhint")) {
        hint = document.createElement("div");
        hint.className = "scrollhint";
        hint.textContent = "← 표를 좌우로 넘기면 전체 열이 보입니다 →";
        w.parentNode.insertBefore(hint, w);
      }
      hint.hidden = !(w.scrollWidth > w.clientWidth + 2);
    });
  }

  /* ───────────── 긴 표 접기 ─────────────
     행이 많은 표는 상위 10행만 먼저 보여 주고 ‘전체 보기 / 접기’로 펼친다.
     화면을 다시 그려도 펼침 상태는 화면+표 제목 기준으로 기억한다. */
  function tblLimit() { return (window.innerWidth <= 640) ? 5 : 10; }  /* 휴대폰은 상위 5행, PC는 상위 10행 */
  var TBL_OPEN = {};
  var TBL_BUSY = false;

  function foldKey(t) {
    var card = t.closest(".card");
    var h = card ? card.querySelector(".card-hd h2") : null;
    var title = h ? h.textContent.replace(/\s+/g, " ").trim() : "";
    var head = $$("thead th", t).map(function (x) { return x.textContent.replace(/\s+/g, " ").trim(); }).join("|");
    return state.view + "‖" + title + "‖" + head;
  }

  function foldOne(t) {
    if (t.getAttribute("data-nofold") === "1") return;
    var rows = $$("tbody tr", t);
    var more = t._foldMore;
    var LIM = tblLimit();
    if (rows.length <= LIM) {
      rows.forEach(function (r) { if (r.classList.contains("row-more")) r.classList.remove("row-more"); });
      if (more && more.parentNode) more.parentNode.removeChild(more);
      t._foldMore = null;
      return;
    }
    var key = foldKey(t), open = !!TBL_OPEN[key];
    rows.forEach(function (r, i) {
      var hide = !open && i >= LIM;
      if (r.classList.contains("row-more") !== hide) r.classList.toggle("row-more", hide);
    });
    if (!more || !more.parentNode) {
      var wrap = t.closest(".tbl-wrap");
      more = document.createElement("div");
      more.className = "tbl-more no-print";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn sm";
      more.appendChild(btn);
      (wrap || t).insertAdjacentElement("afterend", more);
      btn.addEventListener("click", function () {
        TBL_OPEN[key] = !TBL_OPEN[key];
        foldAll();
      });
      t._foldMore = more;
    }
    var b = more.querySelector("button");
    var txt = open ? "접기 (상위 " + LIM + "행만)" : "전체 보기 (" + num(rows.length) + "행)";
    if (b.textContent !== txt) b.textContent = txt;
    var ae = open ? "true" : "false";
    if (b.getAttribute("aria-expanded") !== ae) b.setAttribute("aria-expanded", ae);
  }

  function foldAll() {
    if (TBL_BUSY || !viewRoot) return;
    TBL_BUSY = true;
    try { $$("#viewRoot table.tbl").forEach(foldOne); } catch (e) {} finally { TBL_BUSY = false; }
  }

  var FOLD_T = 0;
  function scheduleFold() {
    if (FOLD_T) return;
    FOLD_T = setTimeout(function () {
      FOLD_T = 0;
      applyCardTables();   /* 화면 일부만 다시 그린 표(예: 조회 조건 목록)에도 머리글 이름을 붙인다 */
      foldAll();
    }, 80);
  }
  function installFoldObserver() {
    if (!viewRoot || !window.MutationObserver) return;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { scheduleFold(); return; }
      }
    }).observe(viewRoot, { childList: true, subtree: true });
  }

  /* ── #9 첫 화면 3줄 요약 ── */
  function monthKeysBetween(a, b) {
    var out = [], y = +a.slice(0, 4), m = +a.slice(5, 7), ey = +b.slice(0, 4), em = +b.slice(5, 7);
    while (y < ey || (y === ey && m <= em)) { out.push(y + "-" + (m < 10 ? "0" : "") + m); m++; if (m > 12) { m = 1; y++; } }
    return out;
  }
  /* v4.3.0: 핵심 결론 3줄을 ‘사실 → 의미 → 행동’ 구조로. 각 줄은 셋을 나눠 배지로 표시한다. */
  function summaryCardHTML(s) {
    var ext = s.ext, own = s.own;
    var press = ext.filter(function (i) { return i.ch === "press"; });
    var progs = programStats(ext, s.nodateExt);
    var specific = progs.filter(function (p) { return p.level === "leaf" && p.count > 0; });
    var extN = ext.length, ownN = own.length, pressN = press.length;
    var L = [];

    /* ① 보도 의존 구조 */
    L.push({
      fact: "외부 언급 <b>" + num(extN) + "건</b> 중 언론보도가 <b>" + num(pressN) + "건(" + shareStr(pressN, extN) + ")</b>입니다.",
      mean: "보도가 외부 노출의 대부분이고, 자체 홍보는 <b>" + num(ownN) + "건</b>으로 외부+자체 " + num(extN + ownN) + "건의 <b>" + shareStr(ownN, extN + ownN) + "</b>에 그칩니다.",
      act: "자체 채널(블로그·인스타그램·유튜브) 콘텐츠 비중을 늘려 보도 의존을 낮추는 것이 다음 과제입니다.",
      link: "#/reaction", linkText: "외부 반응 화면 →"
    });

    /* ② 사업 집중 */
    /* 상위 3개 ‘사업’은 세부 사업뿐 아니라 브릿지온 아르떼처럼 상위에 놓인 실제 사업도 포함한다.
       다만 하위 사업을 묶는 분류(교육지원·음악·미술·성인 연계·체육)와 포괄 분류(전시·행사·기타)는 뺀다. */
    var GROUPING = { edu: 1, edu_music: 1, edu_art: 1, edu_adult: 1, sports: 1, exhibit: 1, other: 1 };
    var realProgs = progs.filter(function (p) {
      return p.count > 0 && !GROUPING[p.id];
    }).sort(function (a, b) { return b.count - a.count; });
    if (realProgs.length) {
      var t3 = realProgs.slice(0, 3);
      var union = ext.filter(function (i) { return t3.some(function (p) { return progHas(i, p.id); }); }).length;
      var zeroL = zeroPrograms(s);
      var zeroTxt = zeroL.length ? shortName(zeroL.slice(0, 2).map(function (p) { return p.name; }).join("·"), 24) + (zeroL.length > 2 ? " 등 " + zeroL.length + "개 사업" : "") : "";
      L.push({
        fact: "세부 사업 최다는 <b>" + esc(t3[0].name) + " " + num(t3[0].count) + "건</b>(" + shareStr(t3[0].count, extN) + ")" +
          (t3[1] ? ", 이어 <b>" + esc(t3[1].name) + " " + num(t3[1].count) + "건</b>" : "") +
          (t3[2] ? ", <b>" + esc(t3[2].name) + " " + num(t3[2].count) + "건</b>" : "") + "입니다.",
        mean: "상위 3개 사업 문서가 <b>" + num(union) + "건</b>으로 전체의 <b>" + shareStr(union, extN) +
          "</b>를 차지해(복수 태그 중복 제거) 홍보가 소수 사업에 몰려 있습니다.",
        act: zeroTxt ? "언급 0건인 " + esc(zeroTxt) + "은 성과 부진이 아니라 수집 상태이니, 사업 소개·모집 콘텐츠를 배포해 첫 노출을 만드는 것이 좋습니다." :
          "상위 사업 밖의 사업에도 소개·모집 콘텐츠를 고르게 배포해 노출을 넓힐 수 있습니다.",
        link: "#/programs", linkText: "사업별 화면 →"
      });
    } else {
      L.push({ fact: "조회 기간에 사업 태그가 붙은 외부 언급 문서가 없습니다.",
        mean: "사업을 알리는 문서가 그만큼 적다는 뜻입니다.",
        act: "사업 소개·모집 공고를 외부 채널에 배포해 노출을 만들 차례입니다.", link: "#/programs", linkText: "사업별 화면 →" });
    }

    /* ③ 월별 피크와 빈 구간 */
    var peaks = monthPeakRows(s);
    if (peaks.length >= 2) {
      var ord = peaks.slice().sort(function (a, b) { return b.n - a.n; });
      var p1 = ord[0], p2 = ord[1];
      var stable = peaks.filter(function (m) { return !(state.end === DATA_END && m.key === DATA_END.slice(0, 7)); });
      if (!stable.length) stable = peaks;
      var lowI = 0;
      stable.forEach(function (m, i) { if (m.n < stable[lowI].n) lowI = i; });
      var win = stable.slice(Math.max(0, lowI - 1), Math.min(stable.length, lowI + 2));
      var lowTxt = win.length > 1 ? (win[0].label + "~" + win[win.length - 1].label + " 월평균 <b>" + fmt1(sum(win, function (x) { return x.n; }) / win.length) + "건</b>") :
        (win[0].label + " <b>" + num(win[0].n) + "건</b>");
      var partialTxt = (state.end === DATA_END) ? " <span class=\"sm\">(" + (+DATA_END.slice(5, 7)) + "월은 " + (+DATA_END.slice(8, 10)) + "일까지 부분 집계)</span>" : "";
      L.push({
        fact: "월별로는 <b>" + p1.label + " " + num(p1.n) + "건</b>이 가장 많고 <b>" + p2.label + " " + num(p2.n) + "건</b>이 뒤를 이었습니다." +
          (p1.issue ? " " + p1.label + " 최다 이슈는 <b>" + esc(p1.issue) + " " + num(p1.issueN) + "건</b>입니다." : "") + partialTxt,
        mean: "상위 두 달이 전체의 <b>" + shareStr(p1.n + p2.n, extN) + "</b>를 만들었고, 가장 적은 구간은 " + lowTxt + "입니다.",
        act: "행사 시즌 사이 빈 구간을 메울 상시 콘텐츠(작가 인터뷰·현장 기록·수업 스케치)를 준비하면 월별 편차를 줄일 수 있습니다.",
        link: "#/trend", linkText: "검색 트렌드 화면 →"
      });
    } else if (peaks.length === 1) {
      L.push({
        fact: "조회 기간이 한 달이라 월별 비교는 하지 않습니다. 이 달 외부 언급은 <b>" + num(peaks[0].n) + "건</b>입니다.",
        mean: "한 달치만으로는 늘었는지 줄었는지 말할 수 없습니다(비교할 이전 달 없음).",
        act: "기간을 ‘최근 3개월’이나 ‘전체 기간’으로 넓히면 월별 변화와 피크 사유를 볼 수 있습니다.",
        link: "#/trend", linkText: "검색 트렌드 화면 →"
      });
    } else {
      L.push({ fact: "날짜가 확인된 외부 언급 문서가 없습니다.", mean: "이 기간에는 월별 변화를 계산할 수 없습니다.",
        act: "조회 기간을 넓히거나 수집 상태를 확인해 주세요.", link: "#/data", linkText: "데이터 관리 →" });
    }

    return '<div class="card sumcard" id="summaryCard">' +
      '<div class="card-hd"><h2><span class="sq"></span>핵심 결론 3줄 — 사실 → 의미 → 행동</h2>' +
      '<span class="hint">선택한 기간에서 자동 계산 · 규칙 기반 요약</span></div>' +
      '<ol class="sum3">' + L.map(function (l, n) {
        return '<li><span class="n">' + (n + 1) + '</span><div class="sumline">' +
          '<p class="tx">' + kbadge("사실") + l.fact + '</p>' +
          '<p class="tx">' + kbadge("의미") + l.mean + '</p>' +
          '<p class="tx">' + kbadge("행동") + l.act + '</p>' +
          (l.link ? '<a href="' + l.link + '">' + l.linkText + '</a>' : '') + '</div></li>';
      }).join("") + '</ol>' +
      diversifyHTML(orgDiversify(orgConcentration(orgStats(ext), extN)), "sumadvice") +
      '<div class="sumfoot">근거 수치는 모두 <b>조회 기간(' + ymd(state.start) + '~' + ymd(state.end) + ') 안의 날짜 확인 문서</b> 기준입니다. ' +
      '기간 미확인(참고) 문서와 자체 홍보는 각 문장에 적은 대로 따로 셉니다.</div></div>';
  }

  /* ── #12 급증 알림 ── */
  function spikeInfo() {
    var end = DATA_END, recentStart = dadd(end, -6), prevEnd = dadd(recentStart, -1), prevStart = dadd(prevEnd, -27);
    var pool = ITEMS.filter(function (i) { return hasDate(i) && !i.own && i.d >= prevStart && i.d <= end; });
    var rows = [];
    function tally(list, kind, name) {
      var cur = 0, prev = 0, curItems = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].d >= recentStart) { cur++; curItems.push(list[i]); } else prev++;
      }
      var avg = prev / 4;
      var hit = cur >= 3 && (avg === 0 ? prev === 0 : cur >= avg * 2);
      if (hit) rows.push({ kind: kind, name: name, cur: cur, prev: prev, avg: avg, ratio: avg ? cur / avg : null, items: curItems });
    }
    (R.programs || []).forEach(function (p) {
      if (p.level !== "leaf") return;
      var ds = descOf(p.id);
      tally(pool.filter(function (i) { return (i.prog || []).some(function (x) { return ds[x]; }); }), "사업", p.name);
    });
    (R.orgs || []).forEach(function (o) {
      tally(pool.filter(function (i) { return (i.orgs || []).indexOf(o.id) >= 0; }), "기관", o.name);
    });
    var issMap = groupBy(pool.filter(function (i) { return i.iss; }), function (i) { return i.iss; });
    Object.keys(issMap).forEach(function (k) { tally(issMap[k], "이슈", k); });
    rows.sort(function (a, b) { return (b.ratio == null ? 999 : b.ratio) - (a.ratio == null ? 999 : a.ratio) || b.cur - a.cur; });
    rows = rows.slice(0, 4).map(function (r) {
      var items = r.items || [];
      /* 왜 급증했는지: 이슈 → 관련 사업, 사업 → 관련 이슈, 기관 → 관련 사업 */
      var rel = {};
      items.forEach(function (i) {
        if (r.kind === "사업") { if (i.iss) rel[i.iss] = (rel[i.iss] || 0) + 1; }
        else { (i.prog || []).forEach(function (p) { var pn = progName(p); if (pn) rel[pn] = (rel[pn] || 0) + 1; }); }
      });
      var relNames = Object.keys(rel).sort(function (a, b) { return rel[b] - rel[a]; }).slice(0, r.kind === "이슈" ? 1 : 2);
      /* 대표 문서: 이슈는 repPick 규칙, 그 밖에는 최근 언론보도 → 최근 문서 */
      var pick = repPick(items, r.name), doc = pick.item, relDoc = pick.related;
      if (!doc || relDoc) {
        var pressFirst = items.filter(function (i) { return i.ch === "press"; });
        var pool2 = pressFirst.length ? pressFirst : items;
        doc = pool2.slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); })[0];
        relDoc = true;
      }
      return { kind: r.kind, name: r.name, cur: r.cur, prev: r.prev, avg: r.avg, ratio: r.ratio,
        items: items, rel: relNames, doc: doc, relDoc: relDoc };
    });
    return { rows: rows, total: rows.length, recentStart: recentStart, prevStart: prevStart, prevEnd: prevEnd };
  }
  function spikeCardHTML() {
    var sp = spikeInfo();
    var head = '<div class="hdline"><h2><span class="sq"></span>급증 알림 ' +
      (sp.rows.length ? '<span class="cnt">' + sp.rows.length + '</span>' : '<span class="tag green">없음</span>') +
      kbadge("사실", true) + '</h2>' +
      '<span class="when">데이터 기준일 ' + ymd(DATA_END) + ' · 최근 7일 vs 직전 4주 주간 평균</span></div>';
    var body = sp.rows.length
      ? '<div class="spikelist">' + sp.rows.map(function (r) {
          var relLabel = r.kind === "사업" ? "관련 이슈" : "관련 사업";
          return '<div class="sprow">' +
            '<div class="sphead"><span class="k">' + esc(r.kind) + '</span><b class="nm">' + esc(r.name) + '</b>' +
            '<span class="up">▲ ' + (r.ratio == null ? "신규" : (Math.round(r.ratio * 10) / 10) + "배") + '</span>' +
            '<span class="cntsm">최근 7일 <b>' + num(r.cur) + '건</b> · 직전 주간 평균 ' + (r.avg ? fmt1(r.avg) + '건' : '0건') + '</span></div>' +
            (r.rel.length ? '<div class="sptags"><span class="lb">' + relLabel + '</span>' +
              r.rel.map(function (n) { return '<span class="tag outline">' + esc(n) + '</span>'; }).join('') + '</div>' : '') +
            (r.doc ? '<div class="spdoc"><span class="lb">대표 문서</span>' +
              '<a href="' + esc(r.doc.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(r.doc)) + '</a>' +
              '<span class="meta">' + (hasDate(r.doc) ? ymd(r.doc.d) : '기간 미확인') + ' · ' + esc(srcName(r.doc.src)) + '</span>' +
              (r.relDoc ? ' <span class="tag gray">관련 문서</span>' : '') +
              excerptHTML(r.doc, 90, "sn sm") + '</div>' : '') +
            '</div>';
        }).join("") + '</div>' +
        (sp.total > sp.rows.length ? '<p class="rule" style="margin-top:4px">그 밖에 ' + num(sp.total - sp.rows.length) + '건이 더 있습니다.</p>' : "")
      : '<div class="spikes"><span class="none">현재 급증 항목 없음</span></div>';
    var rule = '<p class="rule">판정 기준: 최근 7일(' + ymd(sp.recentStart) + '~' + ymd(DATA_END) + ') 외부 언급(날짜 확인) 건수와 ' +
      '직전 4주(' + ymd(sp.prevStart) + '~' + ymd(sp.prevEnd) + ') 주간 평균을 비교해, <b>최근 7일 3건 이상이면서 직전 주간 평균의 2배 이상</b>이면 급증으로 표시합니다. ' +
      '직전 4주가 0건인데 최근 3건 이상이면 ‘신규’로 표시합니다. 대상은 세부 사업·기관 사전·이슈이며, ' +
      esc(DATA_END.slice(0, 7).replace("-", ".")) + '월은 ' + esc(ymd(DATA_END.slice(5))) + '일까지 수집된 부분 집계라 다음 수집에서 달라질 수 있습니다.</p>';
    return '<div class="card tight spikebar" id="spikeBar">' + head + body + rule + '</div>';
  }

  /* ───────────── v4.3.0: 인사이트 카드 ───────────── */

  /* #9 기간 미확인·수집 한계 — 화면 상단 고정 줄. 휴대폰에서는 한 줄로 접히고 펼칠 수 있다. */
  function dataLimitStrip(s) {
    var nd = s.nodateExt.length, ndOwn = s.nodateOwn.length, pool = s.ext.length + nd;
    var sum = shareStr(nd, pool);
    return '<div class="datastrip' + (state.dsOpen ? " open" : "") + '" id="dataLimitStrip" role="note">' +
      '<button class="ds-toggle" type="button" aria-expanded="' + (state.dsOpen ? "true" : "false") + '" aria-controls="dsBody">' +
      '<span class="ic" aria-hidden="true">!</span>' +
      '<span class="ds-sum"><b>수집 한계</b> 기간 미확인 ' + sum + ' · 1~10월 기사 일부 수집</span>' +
      '<span class="car" aria-hidden="true">▾</span></button>' +
      '<div class="ds-body" id="dsBody">' +
      '<span><b>기간 미확인</b> 외부 <b>' + num(nd) + '건</b>/외부 수집 ' + num(pool) + '건(' + sum + ') · 자체 <b>' + num(ndOwn) + '건</b> — 대표 숫자 제외</span>' +
      '<span class="sep" aria-hidden="true">|</span>' +
      '<span><b>수집 한계</b> 1~10월 기사 일부 수집(검색어당 1,000건) · 웹문서·카페글 날짜 없음</span>' +
      '<a href="#/data">데이터 관리에서 자세히 →</a></div></div>';
  }

  /* #2 사업별 언급량 — 전분기 증감·비중 변화, 전년은 실제 보유 데이터 기준 표기 */
  function progQoqCard(s) {
    var ext = s.ext;
    var progs = programStats(ext, s.nodateExt);
    /* 상위에 놓인 실제 사업(브릿지온 아르떼·앙상블 등)도 포함하고, 하위를 묶는 분류는 뺀다. */
    var GROUP = { edu: 1, edu_music: 1, edu_art: 1, edu_adult: 1, sports: 1, exhibit: 1, other: 1 };
    var rows = progs.filter(function (p) {
      return p.count > 0 && !GROUP[p.id];
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
    var qq = qoqInfo(ext);
    var qrows = progQoqRows(rows, qq);
    var byId = {};
    qrows.forEach(function (r) { byId[r.p.id] = r; });
    var yoy = yoyIndexInfo();
    var yCenter = yoy ? yoy.rows.filter(function (r) { return r.name === "밀알문화예술센터"; })[0] : null;
    var yFund = yoy ? yoy.rows.filter(function (r) { return r.name === "밀알복지재단"; })[0] : null;
    var prevTxt = qq.fullPrev ? (num(qq.prevTotal) + "건 → " + num(qq.curTotal) + "건 (" + signedN(qq.curTotal - qq.prevTotal) + "건)") : "기간이 짧아 비교 불가";

    var head = '<div class="card-hd"><h2><span class="sq"></span>사업별 언급량 — 전분기·전년 비교</h2>' +
      '<span class="hint">고유 문서 기준 · 복수 태그 · 상위 순</span></div>' +
      '<div class="qoq-strip"><span class="lb">전분기</span><b>' + esc(qq.prevLabel) + '</b> ' + prevTxt +
      (qq.partial ? ' <span class="mini">(' + esc(qq.label) + '는 ' + esc(ymd(qq.curRange[1])) + '까지 부분 집계)</span>' : '') + '</div>';

    var body;
    if (!rows.length) {
      body = empty("기간 내 사업 태그가 붙은 문서가 없습니다.");
    } else {
      body = '<div class="tbl-wrap"><table class="tbl cardify qoqtbl"><thead><tr>' +
        '<th>사업</th><th class="num">언급·비중</th><th class="num">전분기 대비</th><th class="num">비중 변화</th><th>전년 대비</th></tr></thead><tbody>' +
        rows.map(function (p) {
          var q = byId[p.id];
          var qCell = q ? ('<b>' + num(q.prev) + '</b> → <b>' + num(q.cur) + '</b>건 <span class="qchg ' + (q.dCount > 0 ? "up" : q.dCount < 0 ? "dn" : "") + '">' + signedN(q.dCount) + '</span>') : '<span class="tag gray">기간 내 분기 부족</span>';
          var pCell = (q && q.dShare != null) ? ('<span class="mini">' + pct1(q.prevShare) + ' → ' + pct1(q.curShare) + '</span> <b class="qchg ' + (q.dShare > 0 ? "up" : q.dShare < 0 ? "dn" : "") + '">' + ppStr(q.dShare) + '</b>') : '<span class="tag gray">비교 불가</span>';
          return '<tr><td><b>' + esc(p.name) + '</b></td>' +
            '<td class="num"><span class="cellv"><b>' + num(p.count) + '</b><small>건</small> <span class="mini">' + shareStr(p.count, ext.length) + '</span></span></td>' +
            '<td class="num"><span class="cellv">' + qCell + '</span></td>' +
            '<td class="num"><span class="cellv">' + pCell + '</span></td>' +
            '<td><span class="tag gray" title="2025년 문서는 수집하지 않았습니다(데이터랩 검색지수만 보유)">전년 문서 미수집</span></td></tr>';
        }).join("") + '</tbody></table></div>' +
        '<p class="note">※ 전분기 = ' + esc(qq.prevLabel) + '(' + esc(ymd(qq.prevRange[0])) + '~' + esc(ymd(qq.prevRange[1])) + '), 이번 분기 = ' + esc(qq.label) + '(' + esc(ymd(qq.curRange[0])) + '~' + esc(ymd(qq.curRange[1])) + ')' +
        (qq.partial ? ' — 이번 분기는 기간이 끝날 때까지의 부분 집계입니다.' : '.') + ' 비중은 그 분기 외부 언급 가운데 그 사업 문서의 비율이고, 비중 변화는 두 분기 비율의 차이(%p)입니다. 한 문서가 여러 사업에 해당할 수 있어 합계는 전체보다 큽니다.</p>' +
        '<p class="note">※ <b>전년(2025) 문서는 수집하지 않아</b> 사업별 전년 대비는 계산하지 않습니다(‘전년 문서 미수집’). 대신 보유한 데이터랩 검색지수(2025-01-01~12-15 같은 기간)로 보면 ' +
        (yCenter ? '‘밀알문화예술센터’ <b>' + (yCenter.chg == null ? "비교 불가" : (yCenter.chg > 0 ? "▲ " : "▼ ") + Math.abs(yCenter.chg).toFixed(1) + "%") + '</b>' : "") +
        (yFund ? ', ‘밀알복지재단’ <b>' + (yFund.chg == null ? "비교 불가" : (yFund.chg > 0 ? "▲ " : "▼ ") + Math.abs(yFund.chg).toFixed(1) + "%") + '</b>' : "") +
        '입니다(상대지수 평균, 검색량 자체가 아님). 수집 문서 건수의 전분기 증감은 1~10월 기사 일부 수집의 영향을 함께 받습니다.</p>';
    }
    return '<div class="card">' + head + body + '</div>';
  }

  /* #4 채널 구성 + 반응 지표: 많이 나온 채널과 반응이 좋은 채널을 나란히 */
  function channelReactionCard(s) {
    var ext = s.ext, rs = reactionSummary(ext);
    var rows = rs.chRows.slice().sort(function (a, b) { return b.count - a.count; });
    var top = rows[0];
    var blogTop = rows.filter(function (c) { return c.agg.ln > 0; }).sort(function (a, b) { return (b.agg.avgLike || 0) - (a.agg.avgLike || 0); })[0];
    var bars = hbars(rows.map(function (c) {
      return { label: c.name, v: c.count, tip: c.name + " " + num(c.count) + "건 · " + shareStr(c.count, ext.length) };
    }), { rank: true, denom: ext.length });

    var reactRows = rows.map(function (c) {
      var a = c.agg, metric;
      if (a.ln) metric = '<b>평균 공감 ' + fmt1(a.avgLike) + '개</b> <span class="mini">합계 ' + num(a.like) + '개</span> · 평균 댓글 ' + (a.cn ? fmt1(a.avgCmt) + '개' : '미확인');
      else if (c.id === 'yt') metric = '<span class="mini">영상 ' + num(rs.yt.n) + '편 통계는 아래 참고</span>';
      else metric = '<span class="tag gray">반응 지표 없음</span>';
      return '<div class="rrc"><span class="nm">' + esc(c.name) + '</span>' +
        '<span class="ct">' + num(c.count) + '건 <span class="mini">' + shareStr(c.count, ext.length) + '</span></span>' +
        '<span class="mt">' + metric + '</span></div>';
    }).join("");

    return '<div class="card">' +
      '<div class="card-hd"><h2><span class="sq"></span>채널 구성 — 많이 나온 채널 vs 반응이 좋은 채널</h2>' +
      '<span class="hint">문서 수와 반응 지표는 단위가 달라 순위를 섞지 않음</span></div>' +
      '<div class="statline" style="margin-bottom:10px">' +
      (top ? '<span>많이 나온 채널 <b>' + esc(top.name) + ' ' + num(top.count) + '건(' + shareStr(top.count, ext.length) + ')</b></span>' : '') +
      (blogTop ? '<span>반응이 좋은 채널 <b>' + esc(blogTop.name) + ' · 평균 공감 ' + fmt1(blogTop.agg.avgLike) + '개</b></span>' : '') +
      (rs.yt.n ? '<span>유튜브 <b>' + num(rs.yt.n) + '편 · 평균 조회수 ' + num(Math.round(rs.yt.avgViews || 0)) + '회</b></span>' : '') +
      '</div>' +
      '<div class="grid g2">' +
      '<div><div class="subhead">많이 나온 채널 — 문서 수·비중</div>' + bars +
      '<p class="note">문서 건수 기준입니다. 언론보도가 많다고 반응이 좋다는 뜻은 아닙니다.</p></div>' +
      '<div><div class="subhead">반응이 좋은 채널 — 실제 수집한 반응 지표</div>' +
      '<div class="reactrows">' + reactRows + '</div>' +
      '<p class="note">블로그 공감·댓글은 네이버 블로그 게시물 페이지에서 확인한 값(외부 ' + num(rs.blog.ln) + '건)입니다. 언론보도·기관 게시물은 공감·조회 같은 반응 지표를 수집하지 않습니다(‘반응 지표 없음’).</p></div>' +
      '</div>' +
      '<div class="statline" style="margin-top:10px"><span>유튜브 영상 <b>' + num(rs.yt.n) + '편</b>(자체 ' + num(rs.yt.own) + ')</span>' +
      '<span>조회수 <b>' + num(rs.yt.views) + '</b></span><span>좋아요 <b>' + num(rs.yt.likes) + '</b></span><span>댓글 <b>' + num(rs.yt.comments) + '</b></span>' +
      '<span class="mini">' + esc((rs.ytMeta.fetched_at || "") + " 조회 · 수집 시점 누적값") + '</span></div>' +
      '<p class="note">※ 채널마다 단위가 다릅니다(블로그 공감 개수 · 유튜브 조회수). 그래서 ‘많이 나온 채널’은 문서 수로, ‘반응이 좋은 채널’은 같은 단위가 있는 채널끼리만 비교합니다.</p></div>';
  }

  /* #5 기업·기관 집중도 */
  function orgConcCard(s, orgs) {
    var oc = orgConcentration(orgs, s.ext.length);
    if (!oc) return "";
    var bars = hbars(oc.top5.map(function (o) {
      return { label: o.name + (o.confirmed ? "" : ""), v: o.count, tip: o.name + " " + num(o.count) + "건 · " + shareStr(o.count, s.ext.length) };
    }), { rank: true, denom: s.ext.length });
    return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>기업·기관 집중도 — 협력 포트폴리오</h2>' +
      '<span class="hint">함께 언급된 기관 · 고유 문서 기준</span></div>' +
      '<div class="concstripe">' +
      '<div class="cc"><span class="lb">상위 1개 기관</span><b>' + pct1(oc.s1) + '</b><span class="sm">' + esc(oc.top1.name) + ' ' + num(oc.top1.count) + '건</span></div>' +
      '<div class="cc"><span class="lb">상위 3개 기관</span><b>' + pct1(oc.s3) + '</b><span class="sm">' + esc(oc.top3.map(function (o) { return o.name; }).join(" · ")) + '</span></div>' +
      '<div class="cc"><span class="lb">상위 5개 기관</span><b>' + pct1(oc.s5) + '</b><span class="sm">함께 언급 ' + num(oc.n) + '곳 중</span></div>' +
      '</div>' +
      diversifyHTML(orgDiversify(oc)) +
      bars +
      '<p class="note">※ 비중의 분모는 이 기간 <b>외부 언급 ' + num(s.ext.length) + '건</b>입니다. 한 문서에 여러 기관이 함께 나오면 기관마다 각각 세므로 합계는 100%를 넘을 수 있습니다. ' +
      '집중도는 상위 1·3·5개 기관이 외부 언급에서 차지하는 비율로 읽습니다. 협력 확인 기관은 사용자가 확인한 <b>' + num(confirmedTotal()) + '곳</b>입니다.</p></div>';
  }

  /* #6 자체 홍보 전환 지표 요약(외부 반응 화면의 계산과 같은 함수) */
  function promoSummaryCard(start, end) {
    var ps = promoStats(start, end);
    if (!ps.count) {
      return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>자체 홍보 전환 지표 <span class="tag amber">상관·참고</span></h2></div>' +
        empty("이 기간에 날짜 확인된 자체 홍보 게시물이 없습니다.") + '</div>';
    }
    var kindTxt = ps.kinds.map(function (k) { return k.k + " " + num(k.n); }).join(" · ");
    return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>자체 홍보 전환 지표 <span class="tag amber">상관·참고</span></h2>' +
      '<span class="hint">게시일 전 7일 → +7일 → +8~14일 · 인과관계 아님</span></div>' +
      '<div class="grid g4" style="margin-bottom:10px">' +
      kpiCard({ k: "자체 홍보 게시물", v: num(ps.count) + "<small>건</small>", b: kindTxt, go: "#/reaction" }) +
      kpiCard({ k: "외부 언급 +7일", v: chgStr(ps.preAvg, ps.w7Avg), small: true, b: "게시물당 평균 " + fmt1(ps.preAvg) + " → " + fmt1(ps.w7Avg) + "건(7일 창)", go: "#/reaction" }) +
      kpiCard({ k: "언론보도 +7일", v: chgStr(ps.prPreAvg, ps.pr7Avg), small: true, b: "게시물당 평균 " + fmt1(ps.prPreAvg) + " → " + fmt1(ps.pr7Avg) + "건(7일 창)", go: "#/reaction" }) +
      kpiCard({ k: "검색 관심도 +7일", v: chgStr(ps.tpAvg, ps.t7Avg), small: true, b: "데이터랩 ‘밀알문화예술센터’ 지수 " + fmt2(ps.tpAvg) + " → " + fmt2(ps.t7Avg), go: "#/trend" }) +
      '</div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>채널</th><th class="num">게시물</th><th class="num">이전 7일</th><th class="num">+7일</th><th class="num">+7일 변화</th><th class="num">검색지수 +7일</th></tr></thead><tbody>' +
      ps.kinds.map(function (r) {
        return '<tr><td><b>' + esc(r.k) + '</b></td><td class="num">' + num(r.n) + '</td><td class="num">' + fmt1(r.pre) + '</td><td class="num"><b>' + fmt1(r.w7) + '</b></td>' +
          '<td class="num"><b>' + chgStr(r.pre, r.w7) + '</b></td><td class="num">' + (r.tp == null || r.t7 == null ? '<span class="tag gray">미집계</span>' : fmt2(r.tp) + ' → ' + fmt2(r.t7)) + '</td></tr>';
      }).join("") + '</tbody></table></div>' +
      '<p class="note">※ 게시물 ' + num(ps.count) + '건 각각의 게시일 앞 7일·뒤 7일·8~14일 창에서 외부 언급·언론보도·검색지수를 비교해 평균한 값입니다. ' +
      '자체 홍보와 외부 언급이 같은 행사(보도자료·행사 개최) 때문에 함께 움직일 수 있어 <b>인과관계가 아닌 상관·참고 지표</b>입니다. 여러 게시물의 전후 기간이 겹칠 수 있습니다. ' +
      '<a href="#/reaction">외부 반응 화면의 상세 표 →</a></p></div>';
  }

  /* #8 언급 0건 사업 — 성과가 아니라 수집 상태임을 분명히 하고 점검 링크 */
  function zeroProgCard(s) {
    var z = zeroPrograms(s);
    if (!z.length) return "";
    var rows = z.map(function (p) {
      var meta = progMeta(p.id) || {};
      var searched = !!(meta.keywords && meta.keywords.length);
      return '<tr><td><b>' + esc(p.name) + '</b><div class="mini">' + esc((meta.path || []).join(" › ")) + '</div></td>' +
        '<td>' + (searched ? '<span class="tag green">검색어 등록·수집 시도</span>' : '<span class="tag amber">수집 키워드 없음</span>') + '</td>' +
        '<td class="num"><span class="cellv"><b>0</b>건</span></td>' +
        '<td class="num mini"><span class="cellv">' + (p.nodate ? num(p.nodate) + '건(기간 미확인)' : '—') + '</span></td></tr>';
    }).join("");
    return '<div class="card" id="zeroProgCard"><div class="card-hd"><h2><span class="sq"></span>언급 0건 사업은 ‘수집 상태’입니다</h2>' +
      '<span class="hint">성과 부진 아님 · 수집 키워드 점검 필요</span></div>' +
      '<div class="alertbox">' + kbadge("사실") + ' 이 기간 외부 언급이 <b>0건</b>인 세부 사업이 <b>' + num(z.length) + '개</b>입니다. ' +
      '검색어는 등록되어 수집을 시도했지만 잡힌 문서가 없다는 뜻으로, <b>사업 성과나 인지도가 낮다는 판단이 아닙니다</b>. ' +
      '사업명이 문서에서 다르게 쓰이거나 온라인에 소개 글이 없으면 0건으로 보일 수 있습니다.</div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>세부 사업</th><th>수집 상태</th><th class="num">이 기간 언급</th><th class="num">기간 미확인</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><a class="btn sm pri" href="#/data">수집 키워드·데이터 점검 →</a>' +
      '<a class="btn sm" href="#/trend">수집 키워드 목록 보기 →</a>' +
      '<span class="mini">데이터 관리 화면에서 수집 이력·키워드·분류 규칙을 확인할 수 있습니다.</span></div></div>';
  }

  /* ───────────── ① 종합 대시보드 ───────────── */
  function viewDashboard() {
    var s = scope();
    var ext = s.ext, dated = s.datedExt;
    var press = ext.filter(function (i) { return i.ch === "press"; });
    var is = issueStats(ext);
    var progs = programStats(ext, s.nodateExt);
    var specific = progs.filter(function (p) { return p.level === "leaf" && p.count > 0; });
    var broad = progs.filter(function (p) { return p.id === "exhibit"; })[0];
    var eduTop = progs.filter(function (p) { return p.id === "edu"; })[0];
    var orgs = orgStats(ext);
    var conf = orgs.filter(function (o) { return o.confirmed; });
    var vids = (R.videos || []).filter(function (v) { return v.d >= state.start && v.d <= state.end; });
    var rt = rateInfo();
    var ci = collectInfo();   /* KPI ‘데이터 최종 업데이트’ 설명에 수집 상태를 쓴다 */

    var rateV, rateCls = "", rateB;
    if (rt.state === "na") {
      rateV = "미집계"; rateCls = "na";
      rateB = state.period === "all"
        ? "직전 비교 기간 없음 · ‘최근 30일’로 바꾸면 표시"
        : esc(rt.reason);
    } else {
      var ar = Math.abs(rt.rate);
      var rateTxt = (rt.rate > 0 ? "▲ " : rt.rate < 0 ? "▼ " : "") + (ar < 10 ? (Math.round(ar * 10) / 10) : Math.round(ar)) + "%";
      var winTxt = ymd(rt.prevRange[0]) + "~" + ymd(rt.prevRange[1]) + " " + num(rt.prev) + "건 → " + ymd(rt.curRange[0]) + "~" + ymd(rt.curRange[1]) + " " + num(rt.cur) + "건";
      if (rt.state === "partial") {
        rateV = "비교 제한"; rateCls = "warn";
        rateB = "참고 계산 " + rateTxt + " · " + esc(rt.reason);
      } else {
        rateV = rateTxt; rateB = winTxt;
      }
    }

    var pressNoDate = s.nodateExt.filter(function (i) { return i.ch === "press"; }).length;
    var pressNews = press.filter(function (i) { return i.src === "news"; }).length;
    var ytDocs = ITEMS.filter(function (i) { return i.src === "youtube"; }).length;
    var ytExtCh = ITEMS.filter(function (i) { return i.ch === "yt"; }).length;
    var vOwn = vids.filter(function (v) { return v.own; }).length;
    var vViews = sum(vids, function (v) { return v.views || 0; });
    var vLikes = sum(vids, function (v) { return v.likes || 0; });
    var vComments = sum(vids, function (v) { return v.comments || 0; });
    var kpis =
      kpiCard({ k: "전체 외부 언급", v: num(ext.length) + "<small>건</small>", go: "#/reaction",
        sub: [{ l: "기간 미확인 외부", h: num(s.nodateExt.length) }],
        b: "제목·요약에 센터·브릿지온이 나오는 문서" }) +
      kpiCard({ k: "언론보도", v: num(press.length) + "<small>건</small>", go: "#/press",
        sub: [{ l: "기간 미확인", h: num(pressNoDate) }],
        b: "뉴스 검색 " + num(pressNews) + " + 언론사 도메인 웹문서 " + num(press.length - pressNews) + "건" }) +
      kpiCard({ k: "중복 제외 주요 이슈", v: num(is.length) + "<small>개</small>", go: "#/press",
        sub: is[0] ? [{ l: "최다 이슈", h: num(is[0].count) + "건" }] : [],
        b: "외부 언급 전체 기준 · 언론보도 화면은 보도 문서만 세어 " + num(issueStats(press).length) + "개" }) +
      kpiCard({ k: "전월 대비 언급량", v: rateV, cls: rateCls + (rt.state === "na" ? " na" : ""), go: "#/trend",
        b: rateB, small: rt.state !== "na" }) +
      kpiCard({ k: "최다 언급 세부 사업", v: specific[0] ? esc(specific[0].name) : "해당 없음", small: true, go: "#/programs",
        sub: specific[0] ? [{ l: "언급", h: num(specific[0].count) + "건" }, { l: "상위 포괄(전시·행사)", h: num(broad ? broad.count : 0) + "건" }] : [],
        b: specific[0] ? "세부 사업끼리 비교 · 포괄 분류(전시·행사 " + num(broad ? broad.count : 0) + "건, 교육지원 " + num(eduTop ? eduTop.count : 0) + "건)는 별도" : "기간 내 사업 태그가 붙은 문서 없음" }) +
      kpiCard({ k: "최다 함께 언급 기관", v: orgs[0] ? esc(orgs[0].name) : "없음", small: true, go: "#/orgs",
        sub: orgs[0] ? [{ l: "함께 언급", h: num(orgs[0].count) + "건" }, { l: "협력 확인(이 기간)", h: num(conf.length) + "곳" }] : [],
        b: orgs[0] ? "협력 확인은 사용자가 확인한 기관만 · 전체 " + num(confirmedTotal()) + "곳 중 이 기간 언급 " + num(conf.length) + "곳" : "기관 사전 매칭 결과 없음" }) +
      kpiCard({ k: "유튜브 관련 영상", v: num(vids.length) + "<small>편</small>", go: "#/youtube",
        sub: [{ l: "조회수", h: num(vViews) + "회" }, { l: "좋아요", h: num(vLikes) }, { l: "댓글", h: num(vComments) }],
        b: "수집 영상 전체 · 출처별 " + num(ytDocs) + "건·외부 반응 " + num(ytExtCh) + "건은 기준이 달라 숫자가 다름(유튜브 화면 설명)" }) +
      kpiCard({ k: "데이터 최종 업데이트", v: ymd(META.data_updated), small: true, go: "#/data",
        sub: [{ l: "수집 시작", h: ymd(DATA_START) }, { l: "수집 원본", h: num((R.collection || {}).collected_total) + "건" }],
        sub2: null,
        b: "수집 " + ci.statusText + " · " + ci.modeText + " · 신규 " + num(ci.added) + "건 (생성 " + esc(META.generated_at || "-") + ")" });

    /* 월별(집계 단위) 추이 */
    var buckets = bucketSeries(s, "all");
    var catRows = buckets.map(function (b) {
      return { key: b.key, label: b.label, vals: [
        { name: "외부 언급", v: b.ext, color: COLORS.ext },
        { name: "자체 홍보", v: b.own, color: COLORS.own }
      ] };
    });
    /* #3 월별 피크 사유(대표 이슈) — 차트 위 콜아웃 */
    var peakRows = monthPeakRows(s);
    var peakMap = {};
    if (state.gran === "month") {
      peakRows.forEach(function (m) {
        peakMap[m.key] = { text: m.issue || "대표 이슈 미분류", n: m.issueN || m.n };
      });
    }
    var peakNote = (state.gran === "month" && peakRows.length)
      ? '<details class="peaklist"><summary>월별 피크 사유 전체 보기 (' + peakRows.length + '개월)</summary><ul>' +
        peakRows.map(function (m) {
          return '<li><b>' + m.label + '</b> ' + num(m.n) + '건' +
            (m.issue ? ' — ' + esc(m.issue) + ' ' + num(m.issueN) + '건' : ' — 이슈로 묶인 문서 없음') + '</li>';
        }).join("") + '</ul></details>'
      : '';

    var srcParts = Object.keys(META.source_labels || {}).map(function (k) {
      var n = ext.filter(function (i) { return i.src === k; }).length;
      return { key: k, name: srcName(k), v: n, color: SRC_COLOR[k] || COLORS.webkr };
    }).filter(function (r) { return r.v > 0; }).sort(function (a, b) { return b.v - a.v; });

    var topIssues = is.slice(0, 6);

    viewRoot.innerHTML =
      summaryCardHTML(s) +
      dataLimitStrip(s) +
      spikeCardHTML() +
      '<div class="row" style="margin-bottom:12px">' +
      '<div class="statline"><span>조회 기간 <b>' + ymd(state.start) + " ~ " + ymd(state.end) + '</b></span>' +
      '<span>날짜 확인 문서 <b>' + num(s.all.length) + '</b>건 (외부 ' + num(ext.length) + ' · 자체 ' + num(s.own.length) + ')</span>' +
      '<span>' + nodateNote(s.nodateExt.length, s.nodateOwn.length) + '</span>' +
      '<span>수집 원본 <b>' + num((R.collection || {}).collected_total) + '</b>건</span></div>' +
      '<span class="spacer"></span><span class="pill gray">규칙 기반 집계</span></div>' +

      '<div class="kpi-grid" style="margin-bottom:16px">' + kpis + '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>언급 추이 (' + (state.gran === "month" ? "월별" : state.gran === "quarter" ? "분기별" : "연도별") + ')</h2>' +
      '<span class="hint">외부 언급 · 자체 홍보 구분 · 날짜 있는 문서만</span></div>' +
      '<div class="chart" id="cMonthly"></div>' +
      '<div class="legend"><span class="lg"><span class="sw" style="background:' + COLORS.ext + '"></span>외부 언급</span>' +
      '<span class="lg"><span class="sw" style="background:' + COLORS.own + '"></span>자체 홍보</span>' +
      '<span class="lg"><span class="sw" style="background:#9AA8A1"></span>합계(두 값을 쌓아 표시)</span></div>' +
      peakNote +
      '<p class="note">※ 막대 위에 마우스를 올리거나 손가락으로 누르면 수치가 나옵니다. 막대 위 말풍선은 그 달 언급을 이끈 대표 이슈(제목 기준)입니다. 기간 미확인(참고) 문서(' + num(s.nodateExt.length + s.nodateOwn.length) + '건)는 추이에 넣지 않았습니다.</p></div>' +

      progQoqCard(s) +

      '<div class="grid g2">' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>출처 비중 · 자체 홍보 비율</h2><span class="hint">외부 언급 ' + num(ext.length) + '건</span></div>' +
      '<div class="donut-block"><div class="subhead">외부 언급 출처</div>' +
      (srcParts.length ? donutChart(srcParts, { center: "외부 언급", aria: "외부 언급 출처 도넛 차트" }) : empty("출처별 문서가 없습니다.")) + '</div>' +
      '<div class="donut-block"><div class="subhead">자체 홍보 vs 외부 언급</div>' +
      donutChart([{ name: "외부 언급", v: ext.length, color: COLORS.ext }, { name: "자체 홍보", v: s.own.length, color: COLORS.own }],
        { center: "외부+자체", aria: "자체 홍보 비율 도넛 차트" }) + '</div>' +
      '<p class="note">자체 홍보 비율 <b>' + pct(s.own.length, ext.length + s.own.length) + '</b> — 분모는 <b>외부 언급 ' + num(ext.length) + ' + 자체 홍보 ' + num(s.own.length) + ' = ' + num(ext.length + s.own.length) + '건</b>입니다(기간 미확인 문서 제외).</p></div>' +
      orgConcCard(s, orgs) +
      '</div>' +

      channelReactionCard(s) +
      promoSummaryCard(state.start, state.end) +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>주요 이슈</h2><span class="hint">행사·사안 단위 묶음 · 위에서부터 순위</span></div>' +
      basisHTML(["dated", "allp", "issue"], "같은 행사는 여러 매체에 보도돼도 1개") +
      (topIssues.length ? rankList(topIssues.map(function (x) {
        var pick = repDocPick(x.items, x.name), rep = pick.item || x.items[0];
        return { name: x.name, v: x.count, href: rep.l, sub: '기간 내 <b>' + num(x.dated) + '건</b> · ' + (hasDate(rep) ? ymd(rep.d) + ' · ' : '') + repRelatedBadge(pick) + esc(titleOf(rep)) };
      })) : empty("기간 내 이슈로 묶인 문서가 없습니다.")) +
      '<p class="note"><b>외부 언급 미분류 ' + num(unclassified(ext).length) + '건</b> — 위 이슈 어디에도 묶이지 않은 외부 언급 문서입니다. 그중 언론보도는 ' + num(unclassified(press).length) + '건이며 ‘언론보도’ 메뉴에서 이슈 선택을 ‘미분류’로 바꾸면 볼 수 있고, 전체 목록은 성과보고서의 CSV·엑셀에 담깁니다.</p>' +
      '<p class="note">※ 같은 행사를 여러 매체가 다뤄도 이슈는 1개로 세고, 문서는 각각 셉니다. 묶음 규칙은 ‘데이터 관리’에 있습니다.</p></div>' +

      zeroProgCard(s) +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>규칙 기반 요약</h2><span class="hint">AI 분석 아님 · 사실/해석/제안 구분</span></div>' +
      insightBox(s) + '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>집계 기준과 한계</h2></div>' +
      '<ul class="find">' +
      '<li><b>대표 숫자</b>: 조회 기간 안의 <b>날짜가 확인된 문서</b>만 셉니다. 날짜 없는 문서는 ‘기간 미확인(참고)’로 따로 적고 합계에 넣지 않습니다.</li>' +
      '<li><b>외부 언급</b>: 제목·요약에 ‘밀알문화예술센터’·‘밀알복지재단 문화예술센터’ 또는 ‘브릿지온’이 직접 나오는 문서. 재단의 다른 사업·캠페인은 넣지 않았습니다.</li>' +
      '<li><b>자체 홍보</b>: 재단 홈페이지(miral.org)·공식 블로그·자체 유튜브·재단이 운영하는 카페. 비율의 분모는 ‘외부 언급 + 자체 홍보’입니다.</li>' +
      '<li><b>기간 미확인(참고)</b>: 웹문서·카페글은 수집할 때 날짜가 함께 오지 않아, 날짜를 추정하지 않고 따로 표시합니다.</li>' +
      '<li><b>수집 한계</b>: 검색어당 최대 1,000건까지만 받을 수 있어 이 숫자는 전체 언급량이 아니라 <b>수집된 표본</b>입니다. 그래서 1~10월 기사는 일부만 들어 있습니다.</li>' +
      '</ul>' +
      '<div class="defs"><div class="subhead" style="margin-top:14px">같은 이름의 숫자는 모든 화면에서 같은 뜻입니다</div>' +
      '<table class="tbl"><thead><tr><th>숫자</th><th>정의</th><th class="hide-narrow">나오는 화면</th></tr></thead><tbody>' +
      '<tr><td><b>외부 언급</b></td><td>제목·요약에 ‘밀알문화예술센터’·‘밀알복지재단 문화예술센터’·‘브릿지온’이 직접 나오는 <b>기간 내 날짜 확인 문서</b>(자체 홍보 제외)</td><td class="hide-narrow">대시보드 · 사업별 · 외부 반응 · 기업·기관 · 성과보고서</td></tr>' +
      '<tr><td><b>언론보도</b></td><td>외부 언급 중 채널이 ‘언론보도’인 문서. 기사 1건 = 문서 1건</td><td class="hide-narrow">대시보드 · 언론보도 · 성과보고서</td></tr>' +
      '<tr><td><b>자체 홍보</b></td><td>재단 홈페이지·공식 블로그·자체 유튜브·공식 인스타그램·재단 운영 카페 게시물(외부 언급과 분리)</td><td class="hide-narrow">대시보드 · 외부 반응 · 성과보고서</td></tr>' +
      '<tr><td><b>기간 미확인(참고)</b></td><td>날짜가 없어 조회 기간을 판정할 수 없는 문서. 대표 숫자에 더하지 않음</td><td class="hide-narrow">대시보드 · 사업별 · 언론보도 · 성과보고서</td></tr>' +
      '<tr><td><b>미분류</b></td><td>어느 이슈에도 묶이지 않은 문서. 화면마다 모집단이 달라 <b>‘외부 언급 미분류’</b>(대시보드·보고서)와 <b>‘언론보도 미분류’</b>(언론보도)로 나눠 적습니다</td><td class="hide-narrow">대시보드 · 언론보도 · 성과보고서</td></tr>' +
      '<tr><td><b>이슈</b></td><td>행사·사안 단위 묶음. 같은 행사를 여러 매체가 다뤄도 1개(문서 수와 다름)</td><td class="hide-narrow">대시보드 · 언론보도 · 성과보고서</td></tr>' +
      '<tr><td><b>협력 확인</b></td><td>사용자가 직접 확인한 기관 <b>' + num(confirmedTotal()) + '곳</b>(기간 무관). ‘함께 언급’은 사전 이름이 같은 문서에 나온 곳</td><td class="hide-narrow">대시보드 · 기업·기관 · 성과보고서</td></tr>' +
      '</tbody></table></div>' +
      '<p class="note">자세한 수집 이력과 누락 가능성은 <a href="#/data">데이터 관리</a>에서 확인할 수 있습니다.</p></div>';

    drawBars($("#cMonthly"), catRows, { aria: "기간별 외부 언급·자체 홍보 막대그래프", height: 260, peaks: (state.gran === "month" ? peakMap : null) });
  }

  function bucketSeries(s, which) {
    var list = which === "ext" ? ITEMS.filter(function (i) { return !i.own; }) : (which === "own" ? ITEMS.filter(function (i) { return i.own; }) : ITEMS);
    var inP = list.filter(function (i) { return hasDate(i) && i.d >= state.start && i.d <= state.end; });
    var out = [], key = function (d) {
      if (state.gran === "quarter") return d.slice(0, 4) + "-Q" + (Math.floor((parseInt(d.slice(5, 7), 10) - 1) / 3) + 1);
      if (state.gran === "year") return d.slice(0, 4);
      return d.slice(0, 7);
    };
    var m = {};
    inP.forEach(function (i) {
      var k = key(i.d);
      var r = m[k] || (m[k] = { key: k, ext: 0, own: 0, all: 0 });
      r.all++; if (i.own) r.own++; else r.ext++;
    });
    var keys = Object.keys(m).sort();
    if (!keys.length) return [];
    keys.forEach(function (k) {
      var r = m[k];
      var label = state.gran === "month" ? (k.slice(0, 4) + "." + k.slice(5)) : (state.gran === "quarter" ? (k.slice(0, 4) + " " + k.slice(5, 7) + "분기") : k);
      out.push({ key: k, label: label, ext: r.ext, own: r.own, all: r.all });
    });
    return out;
  }

  /* ───────────── ② 검색 트렌드 ───────────── */
  /* v3.5.2: 주별·월별 평균 전환, 키워드 on/off, Y축 자동 확대, Peak 배지, 시점별 비교 툴팁 */
  var TREND_COLORS = ["#2563EB", "#9333EA", "#DB2777", "#15803D", "#EA580C"];

  function fmtTrendVal(v) {
    if (v == null || isNaN(v)) return "값 없음";
    return v >= 10 ? v.toFixed(1) : v.toFixed(2);
  }
  function trendScale(maxV) {
    if (!(maxV > 0)) return { max: 1, ticks: [0, 1] };
    if (maxV >= 50) return { max: 100, ticks: [0, 25, 50, 75, 100] };
    var raw = maxV / 4.5;
    var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var f = raw / p;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    var max = Math.ceil(maxV / step - 1e-9) * step;
    var ticks = [];
    for (var v = 0; v <= max + step * 1e-6; v += step) ticks.push(Math.round(v * 10000) / 10000);
    return { max: max, ticks: ticks };
  }
  function trendTextW(s, size) {
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 32) w += size * 0.34;
      else if (c === 0xB7) w += size * 0.5;
      else if (c > 0x2E80) w += size;
      else w += size * 0.58;
    }
    return w;
  }
  function trendBuckets(start, end, gran) {
    var out = [];
    if (gran === "day") {
      for (var d = start; dnum(d) <= dnum(end); d = dadd(d, 1)) out.push({ key: d, d: d, label: ymd(d) });
    } else if (gran === "week") {
      var dow = new Date(Date.parse(start + "T00:00:00Z")).getUTCDay();
      var mon = dadd(start, -((dow + 6) % 7));
      for (; dnum(mon) <= dnum(end); mon = dadd(mon, 7)) out.push({ key: mon, d: mon, label: ymd(mon) });
    } else {
      var y = +start.slice(0, 4), m = +start.slice(5, 7);
      var ey = +end.slice(0, 4), em = +end.slice(5, 7);
      while (y < ey || (y === ey && m <= em)) {
        var k = y + "-" + (m < 10 ? "0" + m : m);
        out.push({ key: k, d: k + "-01", label: k.slice(0, 4) + "." + k.slice(5) });
        m++; if (m > 12) { m = 1; y++; }
      }
    }
    return out;
  }
  function trendBucketIndex(buckets, start, gran, d) {
    if (!buckets.length) return -1;
    if (gran === "day") return dnum(d) - dnum(start);
    if (gran === "week") return Math.floor((dnum(d) - dnum(buckets[0].d)) / 7);
    var y = +d.slice(0, 4), m = +d.slice(5, 7);
    var y0 = +buckets[0].key.slice(0, 4), m0 = +buckets[0].key.slice(5, 7);
    return (y - y0) * 12 + (m - m0);
  }
  function trendBucketValues(points, buckets, start, gran) {
    var sums = [], cnts = [], i;
    for (i = 0; i < buckets.length; i++) { sums[i] = 0; cnts[i] = 0; }
    points.forEach(function (p) {
      var idx = trendBucketIndex(buckets, start, gran, p.d);
      if (idx >= 0 && idx < buckets.length) { sums[idx] += p.v; cnts[idx]++; }
    });
    return sums.map(function (sv, k) { return cnts[k] ? sv / cnts[k] : null; });
  }

  /* 검색 트렌드 전용 라인 차트.
     cfg = { series:[{name,color,vals,on,hasData}], buckets:[{key,d,label}], gran, aria, empty } */
  function drawTrendChart(el, cfg) {
    if (!el) return null;
    var series = cfg.series || [];
    var buckets = cfg.buckets || [];
    var n = buckets.length;
    var vis = series.filter(function (g) { return g.on !== false && g.hasData; });
    if (!n || !vis.length) {
      el.innerHTML = '<div class="chart-empty">' + esc(cfg.empty || "선택 기간에 표시할 데이터가 없습니다.") + '</div>';
      return null;
    }
    var W = Math.max(300, el.clientWidth || 720);
    var narrow = W < 560;
    var H = narrow ? 250 : 300;
    var padL = narrow ? 38 : 46, padR = narrow ? 10 : 16, padT = 32, padB = narrow ? 30 : 34;
    var pw = W - padL - padR, ph = H - padT - padB;
    var baseY = padT + ph;
    var fs = narrow ? 9.5 : 11;
    var maxData = 0;
    vis.forEach(function (g) { g.vals.forEach(function (v) { if (v != null && v > maxData) maxData = v; }); });
    var sc = trendScale(maxData);
    var maxV = sc.max;
    var x = function (i) { return padL + pw * (i + 0.5) / n; };
    var y = function (v) { return padT + ph * (1 - v / maxV); };

    /* 각 계열의 최고점 */
    var top = null;
    vis.forEach(function (g) {
      var pk = -1;
      g.vals.forEach(function (v, i) { if (v == null) return; if (pk < 0 || v > g.vals[pk]) pk = i; });
      g.peakIdx = pk; g.peakVal = pk >= 0 ? g.vals[pk] : null;
      if (pk >= 0 && (!top || g.peakVal > top.peakVal)) top = g;
    });

    function runsOf(vals) {
      var out = [], cur = null;
      for (var i = 0; i < vals.length; i++) {
        if (vals[i] == null) { if (cur) { out.push(cur); cur = null; } }
        else { if (!cur) cur = { i0: i, i1: i }; else cur.i1 = i; }
      }
      if (cur) out.push(cur);
      return out;
    }

    var uid = "trendAreaGrad";
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(cfg.aria || "검색어 관심도 추이") + '" class="trend-svg">';
    if (top) {
      s += '<defs><linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + top.color + '" stop-opacity="0.24"/>' +
        '<stop offset="100%" stop-color="' + top.color + '" stop-opacity="0.02"/></linearGradient></defs>';
    }

    /* 가로 점선 가이드 + Y축 눈금 */
    sc.ticks.forEach(function (v) {
      var yy = y(v);
      s += '<line class="' + (v === 0 ? "tg tg0" : "tg") + '" x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" pointer-events="none"/>';
      var tl = v % 1 ? String(Math.round(v * 100) / 100) : num(v);
      s += '<text x="' + (padL - 6) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" font-size="' + fs + '" fill="' + COLORS.axis + '" pointer-events="none">' + tl + '</text>';
    });

    /* X축 라벨: 실제 글자 너비보다 좁아지면 건너뛴다(일별 라벨 겹침 방지). */
    var labIdx = [], stepL;
    var dayFull = (cfg.gran === "day" && n <= 35);
    var sampleLab = dayFull ? ((buckets[0] || {}).label || "") : (cfg.gran === "day" ? "26.01.01" : (cfg.gran === "week" ? "2026.01.01" : "2026.01"));
    var minGap = Math.max(narrow ? 40 : 52, trendTextW(sampleLab, fs) + 10);
    var slot = pw / n;
    if (cfg.gran === "day" && n <= 35) {
      /* 짧은 일별 구간(≈1개월 이하): 날짜 라벨을 간격을 두고 표시 */
      stepL = Math.max(1, Math.ceil(minGap / slot));
      for (var id0 = 0; id0 < n; id0 += stepL) {
        if (x(id0) > W - padR - 13) continue;
        labIdx.push(id0);
      }
    } else if (cfg.gran === "day") {
      var lastX = -999;
      for (var id = 0; id < n; id++) {
        var dd = buckets[id].d;
        if (id !== 0 && dd.slice(8, 10) !== "01") continue;
        var lx = x(id);
        if (lx - lastX >= minGap && lx <= W - padR - 13) { labIdx.push(id); lastX = lx; }
      }
    } else {
      stepL = Math.max(1, Math.ceil(minGap / slot));
      for (var il = 0; il < n; il += stepL) {
        if (x(il) > W - padR - 10) continue;
        labIdx.push(il);
      }
    }
    labIdx.forEach(function (i) {
      var lab = cfg.gran === "day" ? (n <= 35 ? buckets[i].label : buckets[i].d.slice(2, 7).replace("-", ".")) : buckets[i].label;
      s += '<text x="' + x(i).toFixed(1) + '" y="' + (H - (narrow ? 9 : 11)) + '" text-anchor="middle" font-size="' + fs + '" fill="' + COLORS.axis + '" pointer-events="none">' + esc(lab) + '</text>';
    });

    /* 1위(최상위 표시) 계열 아래 옅은 그라데이션 음영 */
    if (top) {
      runsOf(top.vals).forEach(function (r) {
        if (r.i1 <= r.i0) return;
        var d = "";
        for (var i = r.i0; i <= r.i1; i++) d += (i === r.i0 ? "M" : "L") + x(i).toFixed(1) + " " + y(top.vals[i]).toFixed(1);
        d += "L" + x(r.i1).toFixed(1) + " " + baseY.toFixed(1) + "L" + x(r.i0).toFixed(1) + " " + baseY.toFixed(1) + "Z";
        s += '<path d="' + d + '" fill="url(#' + uid + ')" pointer-events="none"/>';
      });
    }

    /* 선 + 점 */
    var dotW = pw / n;
    vis.forEach(function (g) {
      runsOf(g.vals).forEach(function (r) {
        if (r.i1 > r.i0) {
          var pts = [];
          for (var i = r.i0; i <= r.i1; i++) pts.push(x(i).toFixed(1) + "," + y(g.vals[i]).toFixed(1));
          s += '<polyline fill="none" stroke="' + g.color + '" stroke-width="' + (narrow ? 2.5 : 3) + '" stroke-linejoin="round" stroke-linecap="round" pointer-events="none" points="' + pts.join(" ") + '"/>';
        }
        for (var j = r.i0; j <= r.i1; j++) {
          var single = (r.i0 === r.i1);
          if (single || dotW >= 15) {
            s += '<circle cx="' + x(j).toFixed(1) + '" cy="' + y(g.vals[j]).toFixed(1) + '" r="' + (single ? 3.8 : (narrow ? 2.6 : 3.2)) + '" fill="#fff" stroke="' + g.color + '" stroke-width="' + (single ? 2.4 : 2) + '" pointer-events="none"/>';
          }
        }
      });
    });

    /* 최고점(Peak) 표시 + 날짜·값 배지 */
    var boxOverlap = function (a, b) { return !(a.x + a.w + 2 < b.x || b.x + b.w + 2 < a.x || a.y + a.h + 2 < b.y || b.y + b.h + 2 < a.y); };
    var placed = [];
    var fsB = narrow ? 8.8 : 10;
    var bh = Math.ceil(fsB + 8);
    var badgeList = vis.filter(function (g) {
      return g.peakIdx >= 0 && (g === top || g.peakVal >= maxV * 0.10);
    }).sort(function (a, b) { return b.peakVal - a.peakVal; });
    var badgeSvg = "";
    badgeList.forEach(function (g, bi) {
      var px = x(g.peakIdx), py = y(g.peakVal);
      var b = buckets[g.peakIdx];
      var when = cfg.gran === "month" ? b.label : (cfg.gran === "week" ? ymd(b.d) + " 주" : ymd(b.d));
      var txt = "최고 " + fmtTrendVal(g.peakVal) + " · " + when;
      var bw = Math.ceil(trendTextW(txt, fsB) + 14);
      var fx = Math.min(Math.max(px - bw / 2, padL + 1), W - padR - bw - 1);
      var above = py - 13 - bh, below = py + 12;
      var cands = [above, below, above - (bh + 4), below + (bh + 4), above - 2 * (bh + 4), below + 2 * (bh + 4)];
      var chosen = null;
      for (var ci = 0; ci < cands.length; ci++) {
        var cy = cands[ci];
        if (cy < 2 || cy + bh > baseY - 2) continue;
        var box = { x: fx, y: cy, w: bw, h: bh };
        if (!placed.some(function (p) { return boxOverlap(p, box); })) { chosen = box; break; }
      }
      if (!chosen && bi === 0) {
        var cy0 = Math.max(2, Math.min(above, baseY - bh - 2));
        if (cy0 < 2) cy0 = 2;
        chosen = { x: fx, y: cy0, w: bw, h: bh };
      }
      if (!chosen) return;
      placed.push(chosen);
      badgeSvg += '<g pointer-events="none">' +
        '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="6.4" fill="none" stroke="' + g.color + '" stroke-width="1.5" opacity="0.35"/>' +
        '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4" fill="#fff" stroke="' + g.color + '" stroke-width="2.6"/>' +
        '<rect x="' + chosen.x.toFixed(1) + '" y="' + chosen.y.toFixed(1) + '" width="' + chosen.w + '" height="' + chosen.h + '" rx="7" fill="#FFFFFF" stroke="' + g.color + '" stroke-width="1.4"/>' +
        '<text x="' + (chosen.x + 7).toFixed(1) + '" y="' + (chosen.y + chosen.h * 0.7).toFixed(1) + '" font-size="' + fsB + '" font-weight="800" fill="' + g.color + '">' + esc(txt) + '</text>' +
        '</g>';
    });
    s += badgeSvg;

    /* 호버/탭 크로스헤어 + 비교 툴팁 레이어 */
    s += '<line id="tCross" x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + baseY.toFixed(1) + '" stroke="#5C6B63" stroke-width="1" stroke-dasharray="3 3" visibility="hidden" pointer-events="none"/>';
    s += '<g id="tHi" pointer-events="none"></g>';
    s += '<rect class="t-hit" x="' + padL + '" y="' + (padT - 6) + '" width="' + pw.toFixed(1) + '" height="' + (ph + 6).toFixed(1) + '" fill="rgba(0,0,0,0)" style="cursor:crosshair"/>';
    s += '</svg>';
    el.innerHTML = s;

    var svg = el.querySelector("svg");
    var cross = svg.querySelector("#tCross");
    var hiG = svg.querySelector("#tHi");
    var tip = $("#vizTip");
    var hideTimer = null;

    function tipHtml(idx) {
      var b = buckets[idx], title = "";
      if (cfg.gran === "day") {
        var dows = ["일", "월", "화", "수", "목", "금", "토"];
        var dw = dows[new Date(Date.parse(b.d + "T00:00:00Z")).getUTCDay()];
        title = ymd(b.d) + " (" + dw + ") · 일별 지수";
      } else if (cfg.gran === "week") {
        title = ymd(b.d) + "~" + ymd(dadd(b.d, 6)) + " · 주별 평균";
      } else {
        title = b.key.replace("-", ".") + " · 월별 평균";
      }
      var rows = series.map(function (g) {
        return { name: g.name, color: g.color, on: (g.on !== false && g.hasData), v: g.vals[idx] };
      }).sort(function (a, b2) {
        if (a.v == null && b2.v == null) return 0;
        if (a.v == null) return 1;
        if (b2.v == null) return -1;
        return b2.v - a.v;
      });
      var h = '<div class="tip-h">' + esc(title) + '</div>';
      rows.forEach(function (r) {
        h += '<div class="tip-row' + (r.on ? "" : " off") + '"><span class="sw" style="background:' + r.color + '"></span>' +
          '<span>' + esc(r.name) + '</span><b>' + (r.v == null ? "값 없음" : fmtTrendVal(r.v)) + '</b></div>';
      });
      return h;
    }
    function setTipPos(px, py) {
      if (!tip) return;
      tip.classList.add("on");
      var r = tip.getBoundingClientRect();
      var left = Math.min(Math.max(8, px - r.width / 2), window.innerWidth - r.width - 8);
      var top = py - r.height - 14;
      if (top < 8) top = py + 18;
      tip.style.left = left + "px"; tip.style.top = top + "px";
    }
    function showIdx(idx, evt) {
      if (!tip) return;
      clearTimeout(hideTimer);
      var xi = x(idx);
      cross.setAttribute("x1", xi.toFixed(1)); cross.setAttribute("x2", xi.toFixed(1));
      cross.setAttribute("visibility", "visible");
      var h = "";
      vis.forEach(function (g) {
        if (g.vals[idx] == null) return;
        h += '<circle cx="' + xi.toFixed(1) + '" cy="' + y(g.vals[idx]).toFixed(1) + '" r="4.6" fill="#fff" stroke="' + g.color + '" stroke-width="2.6"/>';
      });
      hiG.innerHTML = h;
      tip.innerHTML = tipHtml(idx);
      var sr = svg.getBoundingClientRect();
      var px = sr.left + xi * (sr.width / W);
      var py = (evt && evt.clientY) ? Math.min(Math.max(evt.clientY, sr.top + 36), sr.bottom - 8) : sr.top + sr.height * 0.4;
      setTipPos(px, py);
    }
    function hideHover() {
      cross.setAttribute("visibility", "hidden");
      hiG.innerHTML = "";
      if (tip) tip.classList.remove("on");
    }
    function idxAtClientX(clientX) {
      var r = svg.getBoundingClientRect();
      var cx = (clientX - r.left) * (W / r.width);
      if (cx < padL - 4 || cx > W - padR + 4) return -1;
      return Math.max(0, Math.min(n - 1, Math.floor((cx - padL) / pw * n)));
    }
    svg.addEventListener("pointermove", function (evt) {
      if (evt.pointerType === "touch") return;
      var idx = idxAtClientX(evt.clientX);
      if (idx < 0) { hideHover(); return; }
      showIdx(idx, evt);
    });
    svg.addEventListener("pointerleave", function (evt) {
      if (evt.pointerType === "touch") return;
      hideHover();
    });
    function touchShow(clientX, clientY) {
      var r = svg.getBoundingClientRect();
      var cx = (clientX - r.left) * (W / r.width);
      if (cx < padL - 6 || cx > W - padR + 6) return;
      var idx = Math.max(0, Math.min(n - 1, Math.floor((cx - padL) / pw * n)));
      showIdx(idx, { clientY: clientY });
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { if (tip && tip.classList.contains("on")) hideHover(); }, 5000);
    }
    svg.addEventListener("pointerdown", function (evt) {
      if (evt.pointerType !== "touch") return;
      touchShow(evt.clientX, evt.clientY);
    });
    svg.addEventListener("touchstart", function (evt) {
      if (evt.touches && evt.touches[0]) touchShow(evt.touches[0].clientX, evt.touches[0].clientY);
    }, { passive: true });

    return { max: maxV, ticks: sc.ticks, maxData: maxData, visible: vis.length };
  }

  function viewTrend() {
    var s = scope();
    var vt = $("#vizTip"); if (vt) vt.classList.remove("on");
    var groups = ((R.trend || {}).results) || [];
    var inPeriod = groups.map(function (g, gi) {
      var pts = (g.data || []).filter(function (p) { return p.period >= state.start && p.period <= state.end; })
        .map(function (p) { return { d: p.period, v: Number(p.ratio) }; });
      return { name: g.title, gi: gi, points: pts, color: TREND_COLORS[gi % TREND_COLORS.length] };
    });

    /* 실제 수집 건수(일자별) */
    var daily = {};
    s.datedExt.forEach(function (i) { daily[i.d] = (daily[i.d] || 0) + 1; });
    var dailyPts = Object.keys(daily).sort().map(function (d) { return { d: d, v: daily[d] }; });

    var monthAgg = {};
    s.datedExt.forEach(function (i) { var k = i.d.slice(0, 7); monthAgg[k] = (monthAgg[k] || 0) + 1; });
    var monthKeys = Object.keys(monthAgg).sort();
    var curM = monthKeys[monthKeys.length - 1], prevM = monthKeys[monthKeys.length - 2];

    var rows = inPeriod.map(function (g) {
      var vals = g.points.map(function (p) { return p.v; });
      var avg = vals.length ? sum(vals) / vals.length : null;
      var maxP = g.points.slice().sort(function (a, b) { return b.v - a.v; })[0];
      var curVals = g.points.filter(function (p) { return p.d.slice(0, 7) === curM; }).map(function (p) { return p.v; });
      var prevVals = g.points.filter(function (p) { return p.d.slice(0, 7) === prevM; }).map(function (p) { return p.v; });
      var curAvg = curVals.length ? sum(curVals) / curVals.length : null;
      var prevAvg = prevVals.length ? sum(prevVals) / prevVals.length : null;
      var chg = (curAvg != null && prevAvg != null && prevAvg > 0) ? ((curAvg - prevAvg) / prevAvg) * 100 : null;
      return { name: g.name, avg: avg, maxP: maxP, curAvg: curAvg, prevAvg: prevAvg, chg: chg, n: vals.length };
    });

    /* ── 7. 전년 동월 대비(YoY) ── */
    var yoy = ((R.comparisons || {}).trend_yoy || {});
    var yoyGroups = yoy.groups || [];
    var yoyHtml = "";
    if (yoy.ok && yoyGroups.length) {
      var yg = yoyGroups.filter(function (g) { return g.title === state.yoyGroup; })[0] || yoyGroups[0];
      state.yoyGroup = yg.title;
      function pavg(pts) { var v = (pts || []).map(function (p) { return p.ratio; }); return v.length ? { v: sum(v) / v.length, n: v.length } : null; }
      function mavg(pts, mm) { var v = (pts || []).filter(function (p) { return p.period.slice(5, 7) === mm; }).map(function (p) { return p.ratio; }); return v.length ? { v: sum(v) / v.length, n: v.length } : null; }
      var yp = pavg(yg.prev), yc = pavg(yg.cur);
      var yTotChg = (yp && yc && yp.v > 0) ? ((yc.v - yp.v) / yp.v * 100) : null;
      var yRows = [];
      for (var mi = 1; mi <= 12; mi++) {
        var mm = (mi < 10 ? "0" : "") + mi;
        var pp = mavg(yg.prev, mm), cc = mavg(yg.cur, mm);
        var ch = (pp && cc && pp.v > 0) ? ((cc.v - pp.v) / pp.v * 100) : null;
        yRows.push('<tr><td><b>' + mi + '월</b>' + (mm === yoy.partial_month ? ' <span class="tag amber">부분 집계</span>' : '') + '</td>' +
          '<td class="num">' + (pp ? pp.v.toFixed(2) + ' <span class="mini">(' + pp.n + '일)</span>' : '<span class="tag gray">미집계</span>') + '</td>' +
          '<td class="num">' + (cc ? cc.v.toFixed(2) + ' <span class="mini">(' + cc.n + '일)</span>' : '<span class="tag gray">미집계</span>') + '</td>' +
          '<td class="num">' + (ch == null ? '<span class="tag gray">비교 불가</span>' : (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '') + Math.abs(Math.round(ch)) + '%') + '</td></tr>');
      }
      yoyHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>전년 동월 대비 (2025 vs 2026)</h2>' +
        '<span class="hint">2025-01-01~12-15 · 데이터랩 실제 조회 · 2026년 차트 기준으로 환산</span></div>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
        yoyGroups.map(function (g) { return '<button class="chip' + (g.title === yg.title ? ' on' : '') + '" type="button" data-yoy="' + esc(g.title) + '">' + esc(g.title) + '</button>'; }).join('') + '</div>' +
        '<div class="statline" style="margin-bottom:10px"><span>검색어 <b>' + esc(yg.title) + '</b></span>' +
        '<span>2025 동기 평균 <b>' + (yp ? yp.v.toFixed(2) + ' (' + yp.n + '일)' : '미집계') + '</b></span>' +
        '<span>2026 평균 <b>' + (yc ? yc.v.toFixed(2) + ' (' + yc.n + '일)' : '미집계') + '</b></span>' +
        '<span>증감 <b>' + (yTotChg == null ? '비교 불가' : (yTotChg > 0 ? '▲ ' : yTotChg < 0 ? '▼ ' : '') + Math.abs(yTotChg).toFixed(1) + '%') + '</b></span></div>' +
        '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>월(1/1~12/15)</th><th class="num">2025 월 평균 (환산)</th><th class="num">2026 월 평균</th><th class="num">전년 동월 대비</th></tr></thead><tbody>' + yRows.join('') + '</tbody></table></div>' +
        '<p class="note">※ 산식: 월 평균 = 그 달에 데이터랩이 값을 준 날의 상대지수 평균(값이 없는 날 제외) · 증감률 = (2026 − 2025) ÷ 2025 × 100. ' + esc(yoy.method || '') + '</p>' +
        '<p class="note warn">※ ' + esc(yoy.limit || '') + '</p></div>';
    } else if (yoy && yoy.ok === false) {
      yoyHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>전년 동월 대비</h2></div>' + empty('전년 데이터를 조회하지 못했습니다: ' + (yoy.error || '알 수 없는 오류')) + '</div>';
    }

    /* ── 7. 행사 전후 30일 변화 비교 — 전체 문서가 아니라 ‘그 이슈 문서’만 센다 ── */
    var evw = ((R.comparisons || {}).event_windows || {});
    var evList = evw.events || [];
    var evBase = ITEMS.filter(function (i) { return hasDate(i) && !i.own; });
    var trg = ((R.trend || {}).results || [])[0] || { data: [] };
    function tAvgWin(a, b) {
      var v = (trg.data || []).filter(function (p) { return p.period >= a && p.period <= b; }).map(function (p) { return Number(p.ratio); });
      return v.length ? sum(v) / v.length : null;
    }
    function r2(x) { return x == null ? null : Math.round(x * 100) / 100; }
    function tval(x) { return x == null ? '미집계' : x.toFixed(2); }
    function pctTxt(a, b, partial) {
      if (partial) return '기간 미완료';
      if (a == null || b == null || a <= 0) return '비교 불가';
      var p = Math.round(((b - a) / a) * 1000) / 10;
      return (p > 0 ? '+' : '') + p + '%';
    }
    var evRows = evList.map(function (e) {
      var docs = evBase.filter(function (i) { return i.iss === e.name; });
      var byDay = {};
      docs.forEach(function (i) { byDay[i.d] = (byDay[i.d] || 0) + 1; });
      var peak = '', pk = -1;
      Object.keys(byDay).sort().forEach(function (d) { if (byDay[d] > pk) { pk = byDay[d]; peak = d; } });
      if (!peak) { peak = e.date; pk = 0; }
      var b0 = dadd(peak, -30), b1 = dadd(peak, -1), a0 = dadd(peak, 1), full1 = dadd(peak, 30);
      var a1 = dmin(full1, DATA_END);
      var days = Math.max(0, dnum(a1) - dnum(a0) + 1);
      var before = docs.filter(function (i) { return i.d >= b0 && i.d <= b1; });
      var after = docs.filter(function (i) { return i.d >= a0 && i.d <= a1; });
      var pb = before.filter(function (i) { return i.ch === 'press'; }).length;
      var pa = after.filter(function (i) { return i.ch === 'press'; }).length;
      return { name: e.name, date: peak, peakDocs: pk, n: docs.length,
        bN: before.length, aN: after.length, pb: pb, pa: pa,
        tb: r2(tAvgWin(b0, b1)), ta: r2(tAvgWin(a0, a1)), days: days,
        partial: dnum(full1) > dnum(DATA_END) };
    });
    var evHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>행사 전후 30일 변화 비교</h2>' +
      '<span class="hint">이슈 문서 기준 · 이슈 최다 보도일 전 30일 vs 후 30일 · 2026 전체 수집 데이터</span></div>' +
      (evRows.length ? '<div class="tbl-wrap"><table class="tbl tbl-fit cardify"><thead><tr><th>이슈(행사)</th><th>기준일</th><th class="num">이슈 문서<br>전→후(30일)</th><th class="num">그중 언론보도<br>전→후</th><th class="num">검색 관심도<br>전→후</th><th class="hide-narrow">비고</th></tr></thead><tbody>' +
        evRows.map(function (r) {
          var dd = r.aN - r.bN, rd = r.pa - r.pb;
          return '<tr><td><b>' + esc(r.name) + '</b><div class="mini">이슈 문서 ' + num(r.n) + '건 · 최다일 ' + num(r.peakDocs) + '건</div></td>' +
            '<td class="nowrap">' + esc(ymd(r.date)) + '<div class="mini">최다 보도일</div></td>' +
            '<td class="num">' + num(r.bN) + ' → ' + num(r.aN) + '<div class="mini">' + (dd >= 0 ? '+' : '') + num(dd) + '건</div></td>' +
            '<td class="num">' + num(r.pb) + ' → ' + num(r.pa) + '<div class="mini">' + (rd >= 0 ? '+' : '') + num(rd) + '건</div></td>' +
            '<td class="num">' + tval(r.tb) + ' → ' + tval(r.ta) + '<div class="mini">' + pctTxt(r.tb, r.ta, r.partial) + '</div></td>' +
            '<td class="hide-narrow">' + (r.partial ? '<span class="tag amber">기간 미완료(D+' + num(r.days) + '/30일)</span>' : '<span class="tag gray">30일 완료</span>') +
            '</td></tr>';
        }).join('') + '</tbody></table></div>' : empty('행사 전후 비교를 표시할 이슈가 없습니다.')) +
      '<p class="note">※ 기준: 기준일은 그 이슈 문서가 가장 많이 나온 날(최다 보도일)이고, 비교하는 숫자는 <b>전체 문서가 아니라 그 이슈로 묶인 문서 수</b>입니다(전 30일 ' + 'vs 후 30일, 자체 홍보 제외). 후 30일이 수집 종료일(' + esc(ymd(DATA_END)) + ')을 넘으면 <b>기간 미완료</b>로 표시하고 증감률을 내지 않습니다. 검색 관심도는 데이터랩 ‘밀알문화예술센터’ 일별 지수의 창별 평균이며, 표시값(소수 둘째 자리)으로 증감률을 계산합니다.</p>' +
      '</div>';

    viewRoot.innerHTML =
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>네이버 데이터랩 검색어 관심도</h2>' +
      '<span class="hint">상대지수 0~100 · 실제 검색 횟수가 아님</span></div>' +
      '<div class="trend-ctl">' +
        '<div class="seg" id="trendGran" role="group" aria-label="보기 단위">' +
          '<button type="button" data-tg="week">주별 평균</button>' +
          '<button type="button" data-tg="month">월별 평균</button>' +
          '<button type="button" data-tg="day">일별</button>' +
        '</div>' +
        '<div class="trend-acts">' +
          '<button class="btn sm" type="button" id="btnCenterOnly" aria-pressed="false">센터·사업 키워드만 확대</button>' +
          '<button class="btn sm" type="button" id="btnAllKw">전체 키워드 보기</button>' +
        '</div>' +
        '<span class="scale-note" id="trendScaleNote"></span>' +
      '</div>' +
      '<div class="chart trend-chart" id="cTrend"></div>' +
      '<div class="legend trend-legend" id="trendLegend" aria-label="검색어 켜기·끄기"></div>' +
      '<p class="note">위 칩을 눌러 검색어를 켜고 끌 수 있습니다. <b>센터·사업 키워드만 확대</b>를 누르면 ‘밀알복지재단’을 빼고 Y축을 남은 키워드에 맞춰 다시 잡습니다. ‘장애인식개선교육’ 칩까지 끄면 센터·브릿지온 3개가 더 큰 축으로 보입니다.</p>' +
      '<p class="note"><b>상대지수</b>는 기간 내 최대 검색량을 100으로 둔 값입니다. 절대 검색량이 적은 키워드는 지수가 1 내외로 낮게 보이며, 데이터랩이 값을 주지 않은 날은 점이 없습니다. ' +
      '<b>주별·월별 평균</b>은 해당 주·월에 데이터랩이 값을 준 날의 평균이고, 값이 없는 주·월은 선이 끊깁니다(0으로 보지 않음). 범례의 ‘최고’는 현재 보기 단위의 최댓값입니다. ' +
      '아래 <b>실제 수집 건수</b>와는 단위가 다르므로 함께 비교하지 마세요.</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>날짜별 실제 수집 건수</h2><span class="hint">외부 언급 · 날짜 있는 문서</span></div>' +
      '<div class="chart" id="cDaily"></div>' +
      '<p class="note">※ 가로축은 실제 날짜 간격입니다. 문서가 없는 날은 선이 끊겨 보입니다. 월 합계: ' +
      monthKeys.map(function (k) { return '<b>' + k.slice(5) + '월 ' + num(monthAgg[k]) + '건</b>'; }).join(" · ") + '</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>검색어별 관심도 변화</h2><span class="hint">월 평균 상대지수 비교</span></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>검색어</th><th class="num">기간 평균</th><th class="num">최고 지수</th><th>최고일</th><th class="num">' + esc(curM || "-") + ' 평균</th><th class="num">' + esc(prevM || "-") + ' 평균</th><th class="num">증감</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td><b>' + esc(r.name) + '</b></td><td class="num">' + (r.avg == null ? "데이터 없음" : r.avg.toFixed(2)) + '</td>' +
          '<td class="num">' + (r.maxP ? r.maxP.v.toFixed(2) : "-") + '</td><td class="nowrap">' + (r.maxP ? ymd(r.maxP.d) : "-") + '</td>' +
          '<td class="num">' + (r.curAvg == null ? "미집계" : r.curAvg.toFixed(2)) + '</td>' +
          '<td class="num">' + (r.prevAvg == null ? "미집계" : r.prevAvg.toFixed(2)) + '</td>' +
          '<td class="num">' + (r.chg == null ? '<span class="tag gray">미집계</span>' : (r.chg > 0 ? "▲ " : r.chg < 0 ? "▼ " : "") + Math.abs(Math.round(r.chg)) + "%") + '</td></tr>';
      }).join("") + '</tbody></table></div>' +
      '<p class="note">※ 데이터랩이 해당 월에 값을 주지 않은 검색어는 ‘미집계’로 표시했습니다. 값이 0인 것과 값이 없는 것은 다릅니다.</p></div>' +

      yoyHtml + evHtml +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>수집 키워드</h2></div>' +
      '<div class="row" style="gap:6px">' + (META.keywords || []).map(function (k) { return '<span class="tag green">' + esc(k) + '</span>'; }).join("") + '</div>' +
      '<p class="note">※ ‘브릿지온 아르떼/브릿지온아르떼’, ‘브릿지온 앙상블/브릿지온앙상블’은 네이버가 같은 검색어로 처리해 결과가 동일했습니다.</p></div>';

    /* ── 보기 단위 · 키워드 표시 상태 ── */
    $$('[data-yoy]').forEach(function (b) {
      b.addEventListener('click', function () { state.yoyGroup = b.getAttribute('data-yoy'); viewTrend(); });
    });
    if (!state.trendOff) state.trendOff = {};
    var gran = state.trendGran;
    if (gran !== "week" && gran !== "month" && gran !== "day") {
      var spDays = dnum(state.end) - dnum(state.start) + 1;
      gran = spDays > 183 ? "month" : (spDays >= 90 ? "week" : "day");
    }
    var buckets = trendBuckets(state.start, state.end, gran);
    var series = inPeriod.map(function (g) {
      var vals = trendBucketValues(g.points, buckets, state.start, gran);
      var hasData = vals.some(function (v) { return v != null; });
      return { name: g.name, gi: g.gi, color: g.color, points: g.points, vals: vals, hasData: hasData, on: hasData && !state.trendOff[g.name] };
    });
    if (!series.some(function (x) { return x.on; }) && series.some(function (x) { return x.hasData; })) {
      series.forEach(function (x) { if (x.hasData) { x.on = true; delete state.trendOff[x.name]; } });
    }

    /* 범례 칩 (클릭으로 on/off) */
    $("#trendLegend").innerHTML = series.map(function (g, i) {
      var mx = null;
      if (g.hasData) g.vals.forEach(function (v) { if (v != null && (mx == null || v > mx)) mx = v; });
      return '<button type="button" data-i="' + i + '" class="kw-chip' + (g.on ? "" : " off") + '" aria-pressed="' + (g.on ? "true" : "false") + '"' + (g.hasData ? "" : " disabled") + '>' +
        '<span class="sw" style="background:' + g.color + '"></span><span class="nm">' + esc(g.name) + '</span>' +
        '<span class="mx">' + (mx == null ? "데이터 없음" : "최고 " + fmtTrendVal(mx)) + '</span></button>';
    }).join("");

    /* 센터·사업 키워드만 확대 대상: ‘밀알복지재단’(없으면 최댓값 계열) */
    var bigIdx = -1;
    series.forEach(function (g, i) { if (g.name === "밀알복지재단") bigIdx = i; });
    if (bigIdx < 0) {
      var mxAll = -1;
      series.forEach(function (g, i) {
        var pm = -1; g.vals.forEach(function (v) { if (v != null && v > pm) pm = v; });
        if (pm > mxAll) { mxAll = pm; bigIdx = i; }
      });
    }

    function refreshCtl() {
      var bC = $("#btnCenterOnly"), bA = $("#btnAllKw");
      var bigOff = bigIdx >= 0 && !!state.trendOff[series[bigIdx].name];
      if (bC) { bC.classList.toggle("pri", bigOff); bC.setAttribute("aria-pressed", bigOff ? "true" : "false"); }
      if (bA) bA.classList.toggle("pri", !series.some(function (g) { return g.hasData && !g.on; }));
    }
    function repaint() {
      var res = drawTrendChart($("#cTrend"), {
        series: series, buckets: buckets, gran: gran,
        aria: "검색어 관심도 추이 (" + (gran === "week" ? "주별 평균" : gran === "month" ? "월별 평균" : "일별") + ")",
        empty: "선택 기간에 데이터랩 지수가 있는 검색어가 없습니다."
      });
      var note = $("#trendScaleNote");
      if (note) note.textContent = res ? (res.max >= 100 ? "Y축 0~100" : "Y축 0~" + (Math.round(res.max * 100) / 100) + " 자동 확대") : "";
      $$("#trendLegend button").forEach(function (b) {
        var g = series[+b.getAttribute("data-i")];
        b.classList.toggle("off", !g.on);
        b.setAttribute("aria-pressed", g.on ? "true" : "false");
      });
      refreshCtl();
    }

    $$("#trendGran button").forEach(function (b) {
      var g = b.getAttribute("data-tg");
      b.classList.toggle("on", g === gran);
      b.setAttribute("aria-pressed", g === gran ? "true" : "false");
      b.addEventListener("click", function () {
        state.trendGran = g;
        render();
      });
    });
    $$("#trendLegend button").forEach(function (b) {
      if (b.disabled) return;
      b.addEventListener("click", function () {
        var g = series[+b.getAttribute("data-i")];
        if (!g.hasData) return;
        if (g.on) {
          if (!series.some(function (x) { return x !== g && x.on && x.hasData; })) return; /* 마지막 하나는 끄지 않음 */
          g.on = false; state.trendOff[g.name] = true;
        } else {
          g.on = true; delete state.trendOff[g.name];
        }
        repaint();
      });
    });
    $("#btnCenterOnly").addEventListener("click", function () {
      if (bigIdx < 0) return;
      var big = series[bigIdx];
      var bigOff = !!state.trendOff[big.name];
      if (bigOff) {
        series.forEach(function (g) { g.on = g.hasData; delete state.trendOff[g.name]; });
      } else {
        series.forEach(function (g) {
          if (g.name === big.name) { g.on = false; state.trendOff[g.name] = true; }
          else if (g.hasData) { g.on = true; delete state.trendOff[g.name]; }
        });
      }
      repaint();
    });
    $("#btnAllKw").addEventListener("click", function () {
      state.trendOff = {};
      series.forEach(function (g) { g.on = g.hasData; });
      repaint();
    });

    repaint();
    drawTimeline($("#cDaily"), [{ name: "수집 문서", color: COLORS.ext, points: dailyPts }],
      { start: state.start, end: state.end, height: 220, aria: "날짜별 수집 건수" });
  }

  /* ───────────── ③ 사업별 온라인 언급 ───────────── */
  /* 이 숫자는 온라인 언급량이며 사업 실적이 아니다. */
  function zeroLabel(p) { return p.searched ? "수집된 언급 없음" : "미수집"; }

  function progRows(s) {
    return (R.programs || []).map(function (p) {
      function pick(list) { return list.filter(function (i) { return progHas(i, p.id); }); }
      var e = pick(s.ext), o = pick(s.own), ne = pick(s.nodateExt), no = pick(s.nodateOwn);
      return { p: p, ext: e, own: o, nodExt: ne, nodOwn: no,
        total: e.length + o.length + ne.length + no.length };
    });
  }

  function viewPrograms() {
    var s = scope();
    var ext = s.ext;
    var rows = progRows(s);
    var rowById = {};
    rows.forEach(function (r) { rowById[r.p.id] = r; });
    var sel = state.prog ? rowById[state.prog] : null;
    var matchRows = rows.filter(function (r) { return isMatchable(r.p); });
    var months = uniq(s.datedExt.map(function (i) { return i.d.slice(0, 7); })).sort();
    var monthKeys = months.slice(-6);
    var tops = rows.filter(function (r) { return r.p.level === "top"; });
    var chOrder = (R.channel_order || []);

    var cards = tops.map(function (r) {
      var series = monthKeys.map(function (m) { return r.ext.filter(function (i) { return i.d.slice(0, 7) === m; }).length; });
      var zero = r.total === 0;
      return '<button class="pcard' + (state.prog === r.p.id ? " on" : "") + '" type="button" data-prog="' + r.p.id + '">' +
        '<span class="nm">' + esc(r.p.name) + '</span>' +
        (zero
          ? '<span class="ct zero">' + esc(zeroLabel(r.p)) + '</span>'
          : '<span class="ct">' + num(r.ext.length) + '<small>건</small> <span class="mini">기간 내 외부 언급</span></span>' +
            '<span class="li">자체 홍보 ' + num(r.own.length) + ' · 기간 미확인(참고) ' + num(r.nodExt.length + r.nodOwn.length) + '</span>') +
        sparkline(series.length ? series : [0], COLORS.ext) +
        '</button>';
    }).join("");

    function cellNum(n, extra) {
      return num(n) + (extra ? ' <span class="mini">' + extra + '</span>' : '');
    }

    var body = rows.map(function (r) {
      var p = r.p;
      var cls = p.level === "mid" ? "lv2" : (p.level === "leaf" ? "lv3" : "lv1");
      var zero = r.total === 0;
      var name = '<b>' + esc(p.name) + '</b>' + (p.level === "top" ? '' : '');
      var lvl = p.level === "top" ? '상위 분류' : (p.level === "mid" ? '영역' : '세부 사업');
      return '<tr class="' + cls + (state.prog === p.id ? " on" : "") + '" data-prog="' + p.id + '">' +
        '<td><span class="pn">' + name + '</span> <span class="mini">' + lvl + '</span>' +
        (p.level === "top" && p.parent === "" && p.keywords && p.keywords.length
          ? ' <span class="mini">· 상위+해당 문서</span>' : '') + '</td>' +
        (zero
          ? '<td class="num" colspan="3"><span class="zerochip">' + esc(zeroLabel(p)) + '</span></td>'
          : '<td class="num">' + num(r.ext.length) + '</td>' +
            '<td class="num">' + num(r.own.length) + '</td>' +
            '<td class="num">' + cellNum(r.nodExt.length + r.nodOwn.length, '외부 ' + num(r.nodExt.length) + ' · 자체 ' + num(r.nodOwn.length)) + '</td>') +
        '</tr>';
    }).join("");

    var totalRow = '<tr class="lv1 total"><td><b>전체 고유 문서</b> <span class="mini">중복 제외</span></td>' +
      '<td class="num"><b>' + num(ext.length) + '</b></td>' +
      '<td class="num"><b>' + num(s.own.length) + '</b></td>' +
      '<td class="num"><b>' + num(s.nodateExt.length + s.nodateOwn.length) + '</b> <span class="mini">외부 ' + num(s.nodateExt.length) + ' · 자체 ' + num(s.nodateOwn.length) + '</span></td></tr>';

    var matrixHead = '<tr><th>사업</th>' + chOrder.map(function (k) { return '<th class="num">' + esc(chName(k)) + '</th>'; }).join("") + '<th class="num">합계(고유 문서)</th></tr>';
    var matrix = matchRows.map(function (r) {
      var items = s.all.filter(function (i) { return progHas(i, r.p.id); });
      var cl = r.p.level === "leaf" ? "lv3" : "lv1";
      return '<tr class="' + cl + '"><td><b>' + esc(r.p.name) + '</b>' + (r.p.path.length > 1 ? '<div class="mini">' + esc(r.p.group) + '</div>' : '') + '</td>' +
        chOrder.map(function (k) {
          var n = items.filter(function (i) { return i.ch === k; }).length;
          return '<td class="num">' + (n ? num(n) : '<span class="mini">-</span>') + '</td>';
        }).join("") + '<td class="num"><b>' + num(items.length) + '</b></td></tr>';
    }).join("");

    function progListItems() {
      /* 외부 언급만이 아니라 자체 홍보까지 함께 보여 준다. 그래야 채널 칩(재단 자체 홍보·인스타그램)이 0건이 되지 않는다. */
      var listItems = sel ? s.listAll.filter(function (i) { return progHas(i, sel.p.id); }) : s.listAll;
      var out = state.ch === "all" ? listItems : listItems.filter(function (i) { return i.ch === state.ch; });
      var q = state.q.trim().toLowerCase();
      if (q) out = out.filter(function (i) { return (i.t + " " + i.n + " " + i.a).toLowerCase().indexOf(q) >= 0; });
      return out.slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });
    }
    var chFiltered = progListItems();

    viewRoot.innerHTML =
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>사업별 온라인 언급</h2>' +
      '<span class="hint">' + ymd(state.start) + ' ~ ' + ymd(state.end) + '</span></div>' +
      '<p class="note info"><b>이 숫자는 온라인 언급량이며 사업 실적이 아닙니다.</b> 검색으로 수집된 문서 수이고, ' +
      '기간 내 외부 언급은 날짜가 확인된 문서만 셉니다. 기간 미확인(참고)은 웹문서·카페글처럼 날짜가 없어 기간을 판정할 수 없는 문서입니다.</p>' +
      '<div class="kpi-grid" style="margin-top:12px">' +
      kpiCard({ k: "기간 내 외부 언급", v: num(ext.length) + "<small>건</small>", b: "날짜 확인 문서 · 사업 태그 복수 가능", go: "" }) +
      kpiCard({ k: "자체 홍보", v: num(s.own.length) + "<small>건</small>", b: "재단 홈페이지·공식 블로그·자체 채널", go: "" }) +
      kpiCard({ k: "기간 미확인(참고)", v: num(s.nodateExt.length + s.nodateOwn.length) + "<small>건</small>", small: true, b: "외부 " + num(s.nodateExt.length) + " · 자체 " + num(s.nodateOwn.length) + " · 합계에 미포함", go: "" }) +
      kpiCard({ k: "사업 분류", v: num(rows.filter(function (r) { return r.p.level === "top"; }).length) + "<small>개 상위</small>", small: true, b: "세부 사업 " + num(rows.filter(function (r) { return r.p.level === "leaf"; }).length) + "개 · 영역 " + num(rows.filter(function (r) { return r.p.level === "mid"; }).length) + "개", go: "" }) +
      '</div></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>상위 분류</h2><span class="hint">카드를 누르면 그 사업 문서만 봅니다</span></div>' +
      '<div class="grid g3" id="progCards">' + cards + '</div>' +
      '<p class="note">※ 상위 분류 숫자는 하위 세부 사업 문서를 <b>고유 문서 기준으로 합친 값</b>입니다. 한 문서가 여러 세부 사업에 해당하면 각 사업에 함께 세지만, 전체 합계는 중복 계산하지 않습니다.</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>사업별 계층 표</h2>' +
      '<span class="hint">기간 내 외부 언급 · 자체 홍보 · 기간 미확인(참고)</span>' +
      '<button class="btn sm" type="button" id="csvProgTable" title="이 표를 CSV로 내려받습니다(UTF-8 BOM 포함)">표 CSV</button></div>' +
      '<div class="tbl-wrap"><table class="tbl tbl-tree cardify"><thead><tr><th>사업</th><th class="num">기간 내 외부 언급</th><th class="num">자체 홍보</th><th class="num">기간 미확인(참고)</th></tr></thead>' +
      '<tbody>' + body + totalRow + '</tbody></table></div>' +
      '<p class="note">※ 전용 검색어로 검색했는데 결과가 0건이면 <b>수집된 언급 없음</b>, 전용 검색어로 검색하지 않은 항목은 <b>미수집</b>으로 적었습니다. ' +
      '두 표기는 성과 판단이 아니라 수집 상태입니다.</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>사업 × 채널 교차표</h2><span class="hint">문서 수(날짜 확인)</span></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead>' + matrixHead + '</thead><tbody>' + matrix + '</tbody></table></div></div>' +

      '<div class="card" id="progListCard"><div class="card-hd"><h2><span class="sq"></span>' + (sel ? esc(sel.p.name) : "전체 사업") + ' 문서</h2>' +
      '<span class="hint"><span id="progCount">' + num(chFiltered.length) + '건</span> · 외부 ' + num(sel ? sel.ext.length : ext.length) + ' · 자체 홍보 ' + num(sel ? sel.own.length : s.own.length) + (sel ? ' · ' + esc(sel.p.level === "leaf" ? "세부 사업" : "상위 분류") : '') + '</span>' +
      activeProgBadge() + '</div>' +
      '<div class="toolbar">' +
      '<div class="search' + (state.q ? " has" : "") + '" id="searchWrap"><span class="ic">⌕</span>' +
      '<input type="text" id="q" value="' + esc(state.q) + '" placeholder="제목·요약 검색" aria-label="문서 검색">' +
      '<button class="clr" type="button" id="qClear" aria-label="검색어 지우기">✕</button></div>' +
      '<button class="chip' + (state.ch === "all" ? " on" : "") + '" type="button" data-ch="all">전체 채널</button>' +
      chOrder.map(function (k) { return '<button class="chip' + (state.ch === k ? " on" : "") + '" type="button" data-ch="' + k + '">' + esc(chName(k)) + '</button>'; }).join("") +
      '<span class="spacer"></span><button class="btn sm" type="button" id="csvList" title="아래 문서 목록을 CSV로 내려받습니다(UTF-8 BOM 포함)">문서 CSV</button></div>' +
      '<p class="note" style="margin:-4px 0 8px">※ 이 목록은 <b>외부 언급과 자체 홍보를 함께</b> 보여 줍니다. 채널 칩으로 구분할 수 있습니다.</p>' +
      '<div id="progList">' + listBlock(chFiltered, { render: viewPrograms }) + '</div>' +
      (sel ? '<p class="note">' + esc(sel.p.desc) + '</p>' : "") +
      '</div>';

    $$("#progCards .pcard, .tbl-tree tr[data-prog]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-prog");
        state.prog = state.prog === id ? "" : id;
        state.page = 20;
        viewPrograms();
        /* 사업을 고르면 아래 문서 목록으로 이동해 바로 확인할 수 있게 한다. */
        var lc = $("#progListCard");
        if (lc) lc.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    $$('[data-ch]').forEach(function (b) {
      b.addEventListener("click", function () { state.ch = b.getAttribute("data-ch"); state.page = 20; viewPrograms(); });
    });
    var qi = $("#q");
    bindLiveSearch(qi, function (v) {
      state.q = v; state.page = 20;
      var wrap = $("#searchWrap"); if (wrap) wrap.classList.toggle("has", !!v);
      var items2 = progListItems();
      var box = $("#progList");
      if (box) box.innerHTML = listBlock(items2, { render: viewPrograms });
      var cnt = $("#progCount"); if (cnt) cnt.textContent = num(items2.length) + "건";
      bindMore(items2, { render: viewPrograms });
    });
    var qc = $("#qClear");
    if (qc) qc.addEventListener("click", function () { state.q = ""; state.page = 20; viewPrograms(); });
    bindMore(chFiltered, { render: viewPrograms });
    var cb = $("#csvList");
    if (cb) cb.addEventListener("click", function () { exportItemsCSV(progListItems(), "사업별_온라인언급"); });
    var ct = $("#csvProgTable");
    if (ct) ct.addEventListener("click", function () { exportProgTableCSV(rows, s); });
  }

  /* 사업별 계층 표 CSV — 화면의 표와 같은 값(고유 문서 기준·복수 태그) */
  function exportProgTableCSV(rows, s) {
    var out = [["사업", "계층", "상위 분류", "기간 내 외부 언급", "자체 홍보", "기간 미확인 외부", "기간 미확인 자체", "비고"]];
    rows.forEach(function (r) {
      var p = r.p;
      var lvl = p.level === "top" ? "상위 분류" : (p.level === "mid" ? "영역" : "세부 사업");
      var zero = r.total === 0;
      out.push([p.name, lvl, p.group || "", zero ? zeroLabel(p) : r.ext.length, zero ? "" : r.own.length,
        zero ? "" : r.nodExt.length, zero ? "" : r.nodOwn.length,
        zero ? "수집 상태 표기" : "복수 태그 허용"]);
    });
    out.push(["전체 고유 문서", "합계", "", s.ext.length, s.own.length, s.nodateExt.length, s.nodateOwn.length, "중복 제외"]);
    download("밀알문화예술센터_사업별_계층표_" + state.start + "_" + state.end + ".csv", toCSV(out), "text/csv;charset=utf-8;");
  }

  function issueMonths(items) {
    var m = {};
    items.filter(hasDate).forEach(function (i) { var k = i.d.slice(0, 7); m[k] = (m[k] || 0) + 1; });
    var keys = Object.keys(m).sort();
    if (!keys.length) return '<span class="mini">날짜 없음</span>';
    return keys.map(function (k) { return k.slice(5) + "월 " + m[k]; }).join(' · ');
  }

  /* ───────────── ④ 언론보도 ───────────── */
  /* 언론보도 수집 범위 문구 — 실제 수집 결과(news_coverage)로만 적는다. */
  function pressCoverageText() {
    var nc = (R.collection || {}).news_coverage || {};
    var months = nc.months || [];
    if (!months.length) return "";
    var withData = months.filter(function (m) { return m.collected > 0; });
    var full = months.filter(function (m) { return m.collected >= 120; }).map(function (m) { return (+m.month.slice(5)) + "월"; });
    var none = months.filter(function (m) { return m.collected === 0; }).map(function (m) { return (+m.month.slice(5)) + "월"; });
    var t = "수집 범위: " + ymd(nc.range_start || "") + " ~ " + ymd(nc.range_end || "") +
      " · 월별 검색으로 보완한 달 " + withData.length + "개월";
    if (none.length) t += " (" + none.join("·") + "은 월별 검색을 하지 않음 — 처음 받은 범위와 겹침)";
    t += ". 네이버 검색은 검색어당 1,000건까지만 주고 날짜 범위를 지원하지 않아, 결과가 많은 검색어는 최근 1~2개월치만 들어옵니다. " +
      (full.length ? full.join("·") + "은 한 달 150건까지만 받아 일부만 들어 있습니다. " : "") +
      "그래서 이 화면의 기사 수는 전체 보도량이 아니라 수집된 표본입니다.";
    return t;
  }

  function viewPress() {
    var s = scope();
    var press = s.ext.filter(function (i) { return i.ch === "press"; });
    var is = issueStats(press);
    var hosts = groupBy(press, function (i) { return hostOf(i.l) || "(도메인 없음)"; });
    var hostRows = Object.keys(hosts).map(function (h) { return { h: h, n: hosts[h].length, items: hosts[h] }; }).sort(function (a, b) { return b.n - a.n; });
    var months = uniq(press.filter(hasDate).map(function (i) { return i.d.slice(0, 7); })).sort();
    var catRows = months.map(function (m) {
      return { label: m.slice(0, 4) + "." + m.slice(5), vals: [{ name: "언론보도", v: press.filter(function (i) { return hasDate(i) && i.d.slice(0, 7) === m; }).length, color: COLORS.press }] };
    });
    var unPress = unclassified(press);
    function pressListItems() {
      var out = state.pressIssue === "__none__" ? unPress
        : (state.pressIssue ? press.filter(function (i) { return i.iss === state.pressIssue; }) : press);
      var q = state.q.trim().toLowerCase();
      if (q) out = out.filter(function (i) { return (i.t + " " + i.n + " " + i.a).toLowerCase().indexOf(q) >= 0; });
      out = out.slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });
      /* ‘날짜 없음 문서 포함’을 켜면 목록 끝에 기간 미확인 기사를 함께 보여 준다 */
      if (s.includeNoDate) {
        var extra = s.nodateExt.filter(function (i) { return i.ch === "press"; });
        if (state.pressIssue === "__none__") extra = unclassified(extra);
        else if (state.pressIssue) extra = extra.filter(function (i) { return i.iss === state.pressIssue; });
        if (q) extra = extra.filter(function (i) { return (i.t + " " + i.n + " " + i.a).toLowerCase().indexOf(q) >= 0; });
        out = out.concat(extra);
      }
      return out;
    }
    var list = pressListItems();
    var pressNoDate = s.nodateExt.filter(function (i) { return i.ch === "press"; }).length;

    /* ── 7. 월별 보도량 비교(전월·전년·피크 사유·부분 집계) ── */
    var pmMeta = ((R.comparisons || {}).press_monthly || {});
    var allPressDated = ITEMS.filter(function (i) { return hasDate(i) && i.ch === "press"; });
    var monthTotals = {};
    allPressDated.forEach(function (i) { var k = i.d.slice(0, 7); monthTotals[k] = (monthTotals[k] || 0) + 1; });
    var showMonths = uniq(press.filter(hasDate).map(function (i) { return i.d.slice(0, 7); })).sort();
    function prevMonthKey(k) { var y = +k.slice(0, 4), m = +k.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + "-" + (m < 10 ? "0" : "") + m; }
    function isPartialMonth(k) {
      if (k !== DATA_END.slice(0, 7)) return false;
      var y = +k.slice(0, 4), m = +k.slice(5, 7);
      var last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return (+DATA_END.slice(8, 10)) < last;
    }
    var monthlyRows = showMonths.map(function (k) {
      var arr = allPressDated.filter(function (i) { return i.d.slice(0, 7) === k; });
      var n = arr.length, pk = prevMonthKey(k), pn = monthTotals[pk] != null ? monthTotals[pk] : null;
      var partial = isPartialMonth(k);
      var diff = pn != null ? n - pn : null;
      var rate = (pn && pn > 0) ? diff / pn * 100 : null;
      var issCount = {};
      arr.forEach(function (i) { if (i.iss) issCount[i.iss] = (issCount[i.iss] || 0) + 1; });
      var topIss = Object.keys(issCount).sort(function (a, b) { return issCount[b] - issCount[a]; })[0];
      var unIss = arr.filter(function (i) { return !i.iss; }).length;
      var reason = topIss ? '<b>' + esc(topIss) + '</b> <span class="mini">' + num(issCount[topIss]) + '건</span>' : (unIss ? '<span class="mini">미분류 ' + num(unIss) + '건</span>' : '<span class="mini">이슈 없음</span>');
      return '<tr><td class="nowrap"><b>' + k.slice(0, 4) + "." + k.slice(5) + '</b>' + (partial ? ' <span class="tag amber">부분 집계</span>' : '') + '</td>' +
        '<td class="num"><b>' + num(n) + '</b></td>' +
        '<td class="num">' + (diff == null ? '<span class="tag gray">비교 불가</span>' : (diff >= 0 ? '+' : '') + num(diff) + ' <span class="mini">(' + (rate > 0 ? '+' : '') + Math.round(rate) + '%)</span>' + (partial ? '<div class="mini">참고 — ' + ymd(DATA_END.slice(5)) + '까지만 집계</div>' : '')) + '</td>' +
        '<td class="num hide-narrow"><span class="tag gray">전년 데이터 미수집</span></td>' +
        '<td>' + reason + '</td></tr>';
    }).join("");
    var partialHere = showMonths.filter(isPartialMonth).length > 0;
    var monthlyHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>월별 보도량 비교</h2><span class="hint">전월 대비 · 전년 동월 대비 · 피크 사유</span></div>' +
      (monthlyRows ? '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>월</th><th class="num">보도 문서</th><th class="num">전월 대비</th><th class="num hide-narrow">전년 동월 대비</th><th>피크 사유 (그 달 최다 이슈)</th></tr></thead><tbody>' + monthlyRows + '</tbody></table></div>' : empty('기간 내 월별 보도가 없습니다.')) +
      '<p class="note">※ ' + esc(pmMeta.basis || '') + ' ' + esc(pmMeta.yoy_note || '전년 데이터 미수집') + ' — 2025년 보도는 수집하지 않았습니다.</p>' +
      '<p class="note warn">※ <b>' + esc(DATA_END.slice(0, 7).replace("-", ".")) + '</b>는 ' + esc(ymd(DATA_END.slice(5))) + '까지만 수집된 <b>부분 집계</b>입니다. 12월 전월 대비 수치는 참고값이며 월 전체와 단순 비교하면 안 됩니다. 피크 사유는 그 달 보도 문서가 가장 많은 이슈입니다.</p></div>';

    /* ── 5. 매체 영향력 가중치 · 가중 보도량 ── */
    var mm = mediaInfo();
    var wBy = {};
    (mm.arr || []).forEach(function (t) { wBy[t.id] = { id: t.id, name: t.name, weight: t.weight, desc: t.desc, outlets: t.outlets || 0, docs: 0, w: 0 }; });
    var wDefault = wBy[mm.mw.default_type || "local"] || null;
    var wMapped = 0;
    press.forEach(function (i) { var o = outletInfo(i); wMapped += o.mapped ? 1 : 0; var r = wBy[o.type] || wDefault; if (r) { r.docs++; r.w += o.weight; } });
    var wRows = (mm.arr || []).map(function (t) { return wBy[t.id]; });
    var wTot = sum(wRows, function (r) { return r.w; });
    var hostW = {};
    press.forEach(function (i) { var h = hostOf(i.l) || "(도메인 없음)"; if (!hostW[h]) hostW[h] = { h: h, docs: 0, w: 0, o: outletInfo(i) }; hostW[h].docs++; hostW[h].w += hostW[h].o.weight; });
    var hostWTop = Object.keys(hostW).map(function (k) { return hostW[k]; }).sort(function (a, b) { return b.w - a.w || b.docs - a.docs; }).slice(0, 12);
    var weightHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>매체 영향력 가중치 · 가중 보도량</h2><span class="hint">매체 유형별 참고 가중치 · 공식 영향력 지표 아님</span></div>' +
      '<div class="grid g4" style="margin-bottom:12px">' +
      kpiCard({ k: "가중 보도량 합계", v: (Math.round(wTot * 10) / 10) + '<small>점</small>', b: "Σ(기사 1건 × 매체 유형 가중치) · 이 화면 기간 기준", go: "" }) +
      kpiCard({ k: "기사 수", v: num(press.length) + '<small>건</small>', b: "날짜 확인 언론보도 문서", go: "" }) +
      kpiCard({ k: "기사당 평균 가중치", v: press.length ? (Math.round(wTot / press.length * 100) / 100).toFixed(2) : "-", b: "가중 보도량 ÷ 기사 수", go: "" }) +
      kpiCard({ k: "매체 유형 사전 적용", v: pct(wMapped, press.length), b: "도메인 사전에 유형이 지정된 기사 " + num(wMapped) + "건 · 나머지는 지역·기타(0.8)", go: "" }) +
      '</div>' +
      (!wRows.length ? empty('매체 가중치 정보가 없습니다.') : '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>매체 유형</th><th class="num">가중치</th><th>기준</th><th class="num">등록 매체</th><th class="num">기사 수</th><th class="num">가중 보도량</th></tr></thead><tbody>' +
        wRows.map(function (r) { return '<tr><td><b>' + esc(r.name) + '</b></td><td class="num"><b>×' + r.weight + '</b></td><td style="font-size:11.5px;color:var(--muted)">' + esc(r.desc) + '</td><td class="num">' + num(r.outlets) + '</td><td class="num">' + num(r.docs) + '</td><td class="num"><b>' + num(Math.round(r.w * 10) / 10) + '</b></td></tr>'; }).join("") +
        '</tbody></table></div>') +
      '<p class="note">※ 산식: <b>가중 보도량 = Σ(기사 1건 × 그 매체 유형의 가중치)</b>. ' + esc((mm.mw || {}).basis || '') + '</p>' +
      '<p class="note">※ 데이터 출처: ' + esc((mm.mw || {}).source || '') + '. ' + esc((mm.mw || {}).note || '') + '</p>' +
      (hostWTop.length ? '<div class="subhead">이 화면 기간 상위 매체 — 유형·가중치 적용 예시</div><div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>매체</th><th>도메인</th><th>유형</th><th class="num">가중치</th><th class="num">기사</th><th class="num">가중 보도량</th></tr></thead><tbody>' +
        hostWTop.map(function (r) { return '<tr><td><b>' + esc(r.o.name) + '</b>' + (r.o.mapped ? '' : ' <span class="mini">(미등록)</span>') + '</td><td class="mini">' + esc(r.h) + '</td><td>' + esc(r.o.typeName) + '</td><td class="num">×' + r.o.weight + '</td><td class="num">' + num(r.docs) + '</td><td class="num">' + num(Math.round(r.w * 10) / 10) + '</td></tr>'; }).join("") + '</tbody></table></div>' : '') + '</div>';

    viewRoot.innerHTML =
      '<div class="grid g4" style="margin-bottom:16px">' +
      kpiCard({ k: "언론보도 문서", v: num(press.length) + "<small>건</small>", b: "기사 1건 = 문서 1건 · 같은 행사 여러 매체도 각각 셈", go: "" }) +
      kpiCard({ k: "보도 매체", v: num(hostRows.length) + "<small>곳</small>", b: "도메인 기준", go: "" }) +
      kpiCard({ k: "보도된 이슈", v: num(is.length) + "<small>개</small>", b: "언론보도 문서 기준 · 외부 언급 전체 " + num(issueStats(s.ext).length) + "개와 다름(사업·블로그 문서 포함)", go: "" }) +
      kpiCard({ k: "기간 미확인(참고)", v: num(pressNoDate) + "<small>건</small>", small: true, b: "날짜 없어 기간 판정 불가 · 대표 숫자에 미포함", go: "" }) +
      '</div>' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>월별 언론보도</h2><span class="hint">날짜 있는 기사만</span>' + (partialHere ? ' <span class="tag amber">' + esc(DATA_END.slice(0, 7).replace("-", ".")) + ' 부분 집계 (' + esc(ymd(DATA_END.slice(5))) + '까지)</span>' : '') + '</div>' +
      '<div class="chart" id="cPress"></div>' +
      '<p class="note warn">※ ' + esc(pressCoverageText()) + '</p></div>' +

      monthlyHtml +

      '<div class="grid">' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>매체 순위</h2><span class="hint">상위 10곳</span></div>' +
      (hostRows.length ? '<div class="tbl-wrap"><table class="tbl tbl-fit cardify"><thead><tr><th>매체</th><th class="num">건수</th><th class="hide-narrow">대표 기사</th></tr></thead><tbody>' +
        hostRows.slice(0, 10).map(function (r) {
          var rep = r.items[0];
          return '<tr><td><b>' + esc(mediaLabel(r.h)) + '</b>' + (outletName(r.h) ? '<div class="mini">' + esc(r.h) + '</div>' : '') + '</td><td class="num">' + num(r.n) + '</td><td class="t hide-narrow"><a href="' + esc(rep.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(rep)) + '</a></td></tr>';
        }).join("") + '</tbody></table></div>' : empty("기간 내 언론보도가 없습니다.")) +
      '<p class="note">※ 매체명은 원문 도메인을 매체 사전과 대조해 표시합니다(사전에 없으면 도메인 그대로).</p></div>' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>이슈별 보도</h2><span class="hint">문서 ' + num(press.length) + '건 · 이슈 ' + num(is.length) + '개(같은 행사 여러 매체는 1개)</span></div>' +
      (is.length ? '<div class="tbl-wrap"><table class="tbl tbl-fit cardify"><thead><tr><th>이슈</th><th class="num">문서 수</th><th>월별 변화(기간 내)</th><th class="hide-narrow">대표 기사</th></tr></thead><tbody>' +
        is.map(function (x) {
          var pick = repDocPick(x.items, x.name), rep = pick.item || x.items[0];
          return '<tr><td><b>' + esc(x.name) + '</b></td><td class="num">' + num(x.count) + '</td><td class="nowrap" style="font-size:11px">' + issueMonths(x.items) + '</td>' +
            '<td class="t hide-narrow">' + repRelatedBadge(pick) + '<a href="' + esc(rep.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(rep)) + '</a></td></tr>';
        }).join("") +
        (unPress.length ? '<tr><td><b>미분류(언론보도)</b><div class="mini">이슈가 확정되지 않은 기사</div></td><td class="num">' + num(unPress.length) + '</td><td class="nowrap" style="font-size:11px">' + issueMonths(unPress) + '</td>' +
          '<td class="t hide-narrow"><a href="' + esc(unPress[0].l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(unPress[0])) + '</a></td></tr>' : "") +
        '</tbody></table></div>' +
        '<p class="note">※ 한 행이 이슈 1개입니다. 같은 행사가 여러 매체에 보도되면 <b>문서 수는 여러 건</b>이지만 <b>이슈는 1개</b>로 셉니다. ' +
        '합계 문서 ' + num(press.length) + '건 · 이슈 ' + num(is.length) + '개' + (unPress.length ? ' · 언론보도 미분류 ' + num(unPress.length) + '건' : '') + '.</p>' : empty("이슈로 묶인 보도가 없습니다.")) +
      (unPress.length ? '<p class="note"><b>언론보도 미분류 ' + num(unPress.length) + '건</b> — 어느 이슈에도 묶이지 않은 기사입니다. 아래 기사 목록에서 이슈 선택을 ‘미분류’로 바꾸면 전체 목록을 볼 수 있습니다.</p>' : "") + '</div>' +
      '</div>' +

      weightHtml +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>기사 목록</h2><span class="hint">사업명·제목·출처·게시일·논조·매체 유형·원문</span></div>' +
      '<div class="toolbar">' +
      '<div class="search' + (state.q ? " has" : "") + '" id="searchWrap"><span class="ic">⌕</span><input type="text" id="q" value="' + esc(state.q) + '" placeholder="기사 검색" aria-label="기사 검색"><button class="clr" type="button" id="qClear" aria-label="지우기">✕</button></div>' +
      '<select id="issueSel" class="btn" aria-label="이슈 선택" style="padding:7px 10px"><option value="">전체 이슈</option>' +
      is.map(function (x) { return '<option value="' + esc(x.name) + '"' + (state.pressIssue === x.name ? " selected" : "") + '>' + esc(x.name) + ' (' + x.count + ')</option>'; }).join("") +
      (unPress.length ? '<option value="__none__"' + (state.pressIssue === "__none__" ? " selected" : "") + '>미분류 (' + unPress.length + ')</option>' : "") + '</select>' +
      '<span class="spacer"></span><button class="btn sm" type="button" id="csvPress">CSV</button></div>' +
      '<div id="pressList">' + listBlock(list, { render: viewPress }) + '</div></div>';

    drawBars($("#cPress"), catRows, { aria: "월별 언론보도 건수", height: 220 });
    var qi = $("#q");
    bindLiveSearch(qi, function (v) {
      state.q = v; state.page = 20;
      var wrap = $("#searchWrap"); if (wrap) wrap.classList.toggle("has", !!v);
      var l2 = pressListItems();
      var box = $("#pressList"); if (box) box.innerHTML = listBlock(l2, { render: viewPress });
      bindMore(l2, { render: viewPress });
    });
    var qc = $("#qClear"); if (qc) qc.addEventListener("click", function () { state.q = ""; viewPress(); });
    var selEl = $("#issueSel");
    if (selEl) selEl.addEventListener("change", function () { state.pressIssue = selEl.value; state.page = 20; viewPress(); });
    bindMore(list, { render: viewPress });
    var cb = $("#csvPress"); if (cb) cb.addEventListener("click", function () { exportItemsCSV(pressListItems(), "언론보도"); });
  }

  /* ───────────── ⑤ 외부 반응 ───────────── */
  function viewReaction() {
    var s = scope();
    var ext = s.ext, base = s.all;
    var chs = channelStats(base);
    var pool = s.includeNoDate ? s.listAll : base;
    var list = pool.filter(function (i) {
      if (state.ch !== "all" && i.ch !== state.ch) return false;
      if (state.prog && !progHas(i, state.prog)) return false;
      if (state.tone && state.tone !== "all" && i.tone !== state.tone) return false;
      return true;
    }).slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });

    /* ── 6. 논조 분석(긍정·중립·부정) ── */
    var toneAll = ext;
    var tc = toneParts(toneAll);
    var toneByProg = (R.programs || []).filter(isMatchable).map(function (p) {
      var arr = toneAll.filter(function (i) { return progHas(i, p.id); });
      if (!arr.length) return null;
      var c = toneParts(arr);
      return { name: p.name, n: arr.length, pos: c.pos, neu: c.neu, neg: c.neg, kw: topKeywords(arr.filter(function (i) { return i.tone === "pos"; }), 3) };
    }).filter(Boolean).sort(function (a, b) { return b.n - a.n; }).slice(0, 12);
    var toneMonths = uniq(toneAll.map(function (i) { return i.d.slice(0, 7); })).sort();
    var toneByMonth = toneMonths.map(function (k) {
      var arr = toneAll.filter(function (i) { return i.d.slice(0, 7) === k; });
      var c = toneParts(arr);
      return { k: k, n: arr.length, pos: c.pos, neu: c.neu, neg: c.neg, kw: topKeywords(arr.filter(function (i) { return i.tone === "pos"; }), 3) };
    });
    var TCOL = { pos: "#166534", neu: "#9AA8A1", neg: "#B23B3B" };
    function toneRatioBar(c) {
      return '<div style="min-width:84px">' + stackBar([{ name: "긍정", v: c.pos, color: TCOL.pos }, { name: "중립", v: c.neu, color: TCOL.neu }, { name: "부정", v: c.neg, color: TCOL.neg }], c.n) +
        '<div class="mini">긍정 ' + pct(c.pos, c.n) + ' · 부정 ' + pct(c.neg, c.n) + '</div></div>';
    }
    var toneLex = (R.tone || {}).lexicon || {};
    var toneHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>논조 분석 (긍정·중립·부정)</h2>' +
      '<span class="hint">제목·요약 규칙 기반 · 기간 내 날짜 확인 외부 언급 ' + num(toneAll.length) + '건</span></div>' +
      '<div class="grid g4" style="margin-bottom:12px">' +
      kpiCard({ k: "분석 문서", v: num(toneAll.length) + "<small>건</small>", b: "기간 내 외부 언급(날짜 확인) · 자체 홍보 제외", go: "" }) +
      kpiCard({ k: "긍정", v: num(tc.pos) + "<small>건</small>", b: pct(tc.pos, toneAll.length) + " · 긍정 논조 키워드 있음", go: "" }) +
      kpiCard({ k: "중립", v: num(tc.neu) + "<small>건</small>", b: pct(tc.neu, toneAll.length) + " · 논조 키워드 없음", go: "" }) +
      kpiCard({ k: "부정", v: num(tc.neg) + "<small>건</small>", b: pct(tc.neg, toneAll.length) + " · 부정 논조 키워드 있음", go: "" }) +
      '</div>' +
      '<div class="legend" style="margin:0 0 8px"><span class="lg"><span class="sw" style="background:" + TCOL.pos + ""></span>긍정</span>' +
      '<span class="lg"><span class="sw" style="background:" + TCOL.neu + ""></span>중립</span>' +
      '<span class="lg"><span class="sw" style="background:" + TCOL.neg + ""></span>부정</span></div>' +
      '<div class="grid">' +
      '<div><div class="subhead">사업별 논조 비율 (상위 ' + toneByProg.length + '개 사업)</div>' +
      (toneByProg.length ? '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>사업</th><th class="num">문서</th><th class="num">긍정</th><th class="num">중립</th><th class="num">부정</th><th>비율</th><th>근거 키워드</th></tr></thead><tbody>' +
        toneByProg.map(function (r) {
          return '<tr><td><b>' + esc(r.name) + '</b></td><td class="num">' + num(r.n) + '</td><td class="num">' + num(r.pos) + '</td><td class="num">' + num(r.neu) + '</td><td class="num">' + num(r.neg) + '</td><td>' + toneRatioBar(r) + '</td><td class="mini">' + esc(r.kw.join(", ") || "—") + '</td></tr>';
        }).join("") + '</tbody></table></div>' : empty("기간 내 사업 태그가 붙은 외부 언급 문서가 없습니다.")) + '</div>' +
      '<div><div class="subhead">월별 논조 비율</div>' +
      (toneByMonth.length ? '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>월</th><th class="num">문서</th><th class="num">긍정</th><th class="num">중립</th><th class="num">부정</th><th>비율</th><th>근거 키워드</th></tr></thead><tbody>' +
        toneByMonth.map(function (r) {
          return '<tr><td><b>' + esc(r.k.slice(0, 4) + "." + r.k.slice(5)) + '</b>' + (r.k === DATA_END.slice(0, 7) && (+DATA_END.slice(8, 10)) < 31 ? ' <span class="tag amber">부분</span>' : '') + '</td><td class="num">' + num(r.n) + '</td><td class="num">' + num(r.pos) + '</td><td class="num">' + num(r.neu) + '</td><td class="num">' + num(r.neg) + '</td><td>' + toneRatioBar(r) + '</td><td class="mini">' + esc(r.kw.join(", ") || "—") + '</td></tr>';
        }).join("") + '</tbody></table></div>' : empty("기간 내 문서가 없습니다.")) + '</div>' +
      '</div>' +
      '<p class="note">※ 산식: 비율 = 해당 논조 문서 수 ÷ 사업·월 문서 수 × 100(소수 첫째 자리 반올림). 한 문서가 여러 사업에 해당하면 각 사업에 함께 셉니다. ' + esc((R.tone || {}).method || "") + '</p>' +
      '<p class="note">※ <b>제외어 ' + num(((R.tone || {}).exclude_terms || []).length) + '개</b>(장애 유형·기관명·사업명 — 예: ' + esc(((R.tone || {}).exclude_terms || []).slice(0, 8).join(", ")) + ' …)를 먼저 지운 뒤 판정해 ‘지적장애’의 ‘지적’ 같은 오탐을 막았습니다. 문맥 제외구: ' + esc(((R.tone || {}).context_masks || []).slice(0, 8).join(" · ")) + ' …</p>' +
      '<p class="note">※ 부정 논조 키워드: ' + esc((toneLex.negative || []).join(", ")) + '. 긍정 논조 키워드: ' + esc((toneLex.positive || []).join(", ")) + '.</p>' +
      '<p class="note">※ ' + esc((R.tone || {}).note || "") + (tc.neg === 0 ? ' 이 기간에는 기간 미확인 문서에 부정 논조 문서 ' + num(((R.tone || {}).negative_docs || []).length) + '건이 따로 있습니다(대표 숫자 제외).' : '') + ' 근거 키워드는 아래 목록의 문서 카드에도 표시됩니다.</p></div>';

    /* ── 5. 블로그 공감·댓글 ── */
    var blogMeta = (R.reactions || {}).blog || {};
    var blogList = base.filter(function (i) { return i.src === "blog" && i.like != null; }).slice().sort(function (a, b) { return ((b.like || 0) + (b.cmt || 0)) - ((a.like || 0) + (a.cmt || 0)); });
    var bLike = sum(blogList, function (i) { return i.like || 0; });
    var bCmt = sum(blogList, function (i) { return i.cmt || 0; });
    var bCmtN = blogList.filter(function (i) { return i.cmt != null; }).length;
    function f1(x) { return x == null ? "-" : (Math.round(x * 10) / 10).toFixed(1); }
    var blogHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>블로그 공감·댓글</h2><span class="hint">네이버 블로그 실제 수집 · 기간 내 ' + num(blogList.length) + '건</span></div>' +
      '<div class="grid g4" style="margin-bottom:12px">' +
      kpiCard({ k: "수집 게시물", v: num(blogList.length) + "<small>건</small>", b: "기간 내 날짜 확인 블로그 중 공감 수집분", go: "" }) +
      kpiCard({ k: "공감 합계", v: num(bLike) + "<small>개</small>", b: blogList.length ? "평균 " + f1(bLike / blogList.length) + "개" : "-", go: "" }) +
      kpiCard({ k: "댓글 합계", v: num(bCmt) + "<small>개</small>", b: bCmtN ? "댓글 수 확인 " + num(bCmtN) + "건 평균 " + f1(bCmt / bCmtN) + "개" : "댓글 수 미확인", go: "" }) +
      kpiCard({ k: "전체 수집 범위", v: num(blogMeta.collected) + "<small>건</small>", b: "네이버 블로그 " + num(blogMeta.naver_blog) + "건 중 · 티스토리 " + num((blogMeta.unsupported || []).length) + "건 미수집", go: "" }) +
      '</div>' +
      (blogList.length ? '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>게시일</th><th>분류</th><th>게시물</th><th class="num">공감</th><th class="num">댓글</th></tr></thead><tbody>' +
        blogList.slice(0, 10).map(function (i) {
          return '<tr><td class="nowrap">' + esc(ymd(i.d)) + '</td><td>' + tagChannel(i.ch) + '</td><td class="t"><a href="' + esc(i.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(i)) + '</a>' + (i.a ? '<div class="sm">' + esc(i.a) + '</div>' : '') + '</td><td class="num"><b>' + num(i.like) + '</b></td><td class="num">' + (i.cmt != null ? num(i.cmt) : '<span class="tag gray">미확인</span>') + '</td></tr>';
        }).join("") + '</tbody></table></div>' : empty("이 기간에 수집된 블로그 게시물이 없습니다.")) +
      '<p class="note">※ 산식: 공감 = 네이버 블로그 공감(like) 반응 수 합계 · 댓글 = 게시물 페이지 댓글 수 합계 · 평균 = 합계 ÷ 수집 게시물 수. 데이터 출처: ' + esc(blogMeta.source || "") + '</p>' +
      '<p class="note">※ ' + esc(blogMeta.note || "") + ' (전체 수집 ' + num(blogMeta.collected) + '건: 공감 ' + num((blogMeta.like || {}).sum) + '개 · 댓글 ' + num((blogMeta.comments || {}).sum) + '개, ' + esc(blogMeta.fetched_at || "") + ' 조회)</p></div>';

    /* ── 8. 자체 홍보 전환 지표(상관·참고) ── 종합 대시보드와 같은 계산 함수(promoStats)를 쓴다. */
    var PS = promoStats(state.start, state.end);
    var promoMeta = PS.meta;
    var promoRows = PS.rows;
    var preAvg = PS.preAvg, w7Avg = PS.w7Avg, w14Avg = PS.w14Avg;
    var prPreAvg = PS.prPreAvg, pr7Avg = PS.pr7Avg, pr14Avg = PS.pr14Avg;
    var tpAvg = PS.tpAvg, t7Avg = PS.t7Avg, t14Avg = PS.t14Avg;
    var promoKindRows = PS.kinds;
    var promoChartRows = promoRows.length ? [
      { label: "이전 7일", v: sum(promoRows, function (r) { return r.pre; }) },
      { label: "+7일 (D+1~7)", v: sum(promoRows, function (r) { return r.w7; }) },
      { label: "+8~14일", v: sum(promoRows, function (r) { return r.w14; }) }
    ] : [];
    var promoRecent = promoRows.slice().sort(function (a, b) { return b.d.localeCompare(a.d); }).slice(0, 12);
    var promoHtml = '<div class="card"><div class="card-hd"><h2><span class="sq"></span>자체 홍보 전환 지표 <span class="tag amber">상관·참고</span></h2>' +
      '<span class="hint">게시일 전 7일 → +7일 → +8~14일 · 인과관계 아님</span></div>' +
      (promoRows.length ?
        '<div class="grid g4" style="margin-bottom:12px">' +
        kpiCard({ k: "자체 홍보 게시물", v: num(promoRows.length) + "<small>건</small>", b: "기간 내 날짜 확인 · 인스타 " + num(promoRows.filter(function (r) { return r.k === "인스타그램"; }).length) + "·블로그 " + num(promoRows.filter(function (r) { return r.k === "공식 블로그"; }).length) + "·유튜브 " + num(promoRows.filter(function (r) { return r.k === "유튜브"; }).length) + "·홈페이지 " + num(promoRows.filter(function (r) { return r.k === "공식 홈페이지"; }).length), go: "" }) +
        kpiCard({ k: "외부 언급 +7일", v: chgStr(preAvg, w7Avg), small: true, b: "게시물당 평균 " + f1(preAvg) + " → " + f1(w7Avg) + "건 (7일 창)", go: "" }) +
        kpiCard({ k: "언론보도 +7일", v: chgStr(prPreAvg, pr7Avg), small: true, b: "게시물당 평균 " + f1(prPreAvg) + " → " + f1(pr7Avg) + "건 (7일 창)", go: "" }) +
        kpiCard({ k: "검색 관심도 +7일", v: chgStr(tpAvg, t7Avg), small: true, b: "데이터랩 ‘밀알문화예술센터’ 일별 지수 평균 " + f1(tpAvg) + " → " + f1(t7Avg), go: "" }) +
        '</div>' +
        '<div class="grid">' +
        '<div><div class="subhead">전후 외부 언급 — 게시물-창 합계 (중복 기간 포함)</div>' +
        hbars(promoChartRows, { unit: "건", denom: sum(promoChartRows, function (r) { return r.v; }) }) +
        '<p class="note">※ 막대는 게시물 78건 각각의 7일 창 안 외부 언급 문서 수를 모두 더한 값입니다(여러 게시물의 창이 겹치면 같은 문서가 여러 번 셀 수 있어 참고용).</p></div>' +
        '<div><div class="subhead">채널별 전환 (게시물당 평균 7일 창 건수)</div>' +
        '<div class="tbl-wrap"><table class="tbl tbl-fit cardify"><thead><tr><th>채널</th><th class="num">게시물</th><th class="num">이전 7일</th><th class="num">+7일</th><th class="num">+8~14일</th><th class="num">+7일 변화</th><th class="num hide-narrow">보도 +7일</th><th class="num hide-narrow">검색 +7일</th></tr></thead><tbody>' +
        promoKindRows.map(function (r) {
          return '<tr><td class="nowrap"><b>' + esc(r.k) + '</b></td><td class="num">' + num(r.n) + '</td><td class="num">' + f1(r.pre) + '</td><td class="num">' + f1(r.w7) + '</td><td class="num">' + f1(r.w14) + '</td><td class="num"><b>' + chgStr(r.pre, r.w7) + '</b></td><td class="num hide-narrow">' + f1(r.prpre) + '→' + f1(r.pr7) + '</td><td class="num hide-narrow">' + f1(r.tp) + '→' + f1(r.t7) + '</td></tr>';
        }).join("") + '</tbody></table></div></div></div>' +
        '<div class="subhead">최근 자체 홍보 게시물 12건 — 게시일 전후 외부 언급 (7일 창 건수)</div>' +
        '<div class="tbl-wrap"><table class="tbl tbl-fit cardify"><thead><tr><th>게시일</th><th>채널</th><th>게시물</th><th class="num">이전 7일</th><th class="num">+7일</th><th class="num">+8~14일</th><th class="num hide-narrow">+7일 보도</th><th class="num hide-narrow">+7일 검색지수</th></tr></thead><tbody>' +
        promoRecent.map(function (r) {
          return '<tr><td class="nowrap">' + esc(ymd(r.d)) + (r.partial ? ' <span class="tag amber">부분</span>' : '') + '</td><td class="nowrap">' + esc(r.k) + '</td><td class="t"><a href="' + esc(r.p.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(r.p)) + '</a></td>' +
            '<td class="num">' + num(r.pre) + '</td><td class="num"><b>' + num(r.w7) + '</b></td><td class="num">' + num(r.w14) + '</td><td class="num hide-narrow">' + num(r.pr7) + '</td><td class="num hide-narrow">' + (r.t7 == null ? '<span class="tag gray">미집계</span>' : r.t7.toFixed(2)) + '</td></tr>';
        }).join("") + '</tbody></table></div>' :
        empty("이 기간에 날짜 확인된 자체 홍보 게시물이 없습니다.")) +
      '<p class="note">※ 산식: ' + esc(promoMeta.formula || "") + '. 기준: ' + esc(promoMeta.basis || "") + '</p>' +
      '<p class="note warn">※ ' + esc(promoMeta.note || "") + ' 제외: ' + esc(promoMeta.excluded || "") + ' 데이터 출처: ' + esc(promoMeta.source || "") + ', ' + esc(promoMeta.trend_source || "") + '</p></div>';

    var cards = chs.map(function (c) {
      return '<button class="pcard' + (state.ch === c.id ? " on" : "") + '" type="button" data-ch="' + c.id + '">' +
        '<span class="nm">' + esc(c.name) + '</span><span class="ct">' + num(c.count) + '<small>건</small> <span class="mini">' + pct(c.count, base.length) + '</span></span>' +
        '<span class="li">' + esc((META.channel_rules || {})[c.id] || "") + '</span></button>';
    }).join("");

    viewRoot.innerHTML =
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>채널·성격별 분류</h2><span class="hint">' + chs.length + '개 분류 · 카드를 누르면 아래 목록이 바뀝니다</span></div>' +
      '<div class="grid g4">' + cards + '</div>' +
      '<p class="note">※ 분류는 출처·도메인·작성자·본문 표현에 따른 <b>규칙 기반</b>입니다. 같은 기사라도 재게시 위치에 따라 다르게 분류될 수 있습니다. ' +
      '기간 내 날짜 확인 문서 합계 <b>' + num(base.length) + '건</b> = 외부 언급 ' + num(ext.length) + ' + 자체 홍보 ' + num(s.own.length) + '. ' +
      '자체 홍보 비율의 분모도 ‘외부 언급 + 자체 홍보’ ' + num(ext.length + s.own.length) + '건입니다. ' + nodateNote(s.nodateExt.length, s.nodateOwn.length) + '는 대표 숫자에 넣지 않았습니다.</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>분류 기준</h2><span class="hint">이 화면 조회 기간의 문서 기준 · 분류 규칙 자체는 기간 무관</span></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>분류</th><th>기준</th><th class="num">건수</th></tr></thead><tbody>' +
      chs.map(function (c) { return '<tr><td><b>' + esc(c.name) + '</b></td><td style="font-size:11.5px;color:var(--muted)">' + esc((META.channel_rules || {})[c.id] || "") + '</td><td class="num">' + num(c.count) + '</td></tr>'; }).join("") +
      '</tbody></table></div>' +
      '<p class="note">※ ‘관람객 반응’은 후기·관람·방문 표현이 있는 카페·블로그 게시물입니다. 기관 카페가 보도자료를 그대로 옮긴 글은 ‘외부 기관 게시물’ 또는 ‘일반인 블로그 및 후기’로 분류됩니다. ' +
      '‘자체 홍보(인스타그램)’는 공식 계정 <b>@miral_official_</b>의 <b>2026-01-01~12-15 전체 게시물 185건</b>을 프로필 그리드 끝까지 확인해, 그중 센터·브릿지온 관련 <b>36건</b>만 넣은 값입니다(재단 공통 캠페인·사연·이벤트·수어톡톡 등은 제외). 게시일은 게시물 작성 시각을 한국 시간(KST)으로 환산한 날짜입니다.</p>' +
      '<p class="note">※ <b>자체 홍보 숫자가 화면마다 다른 이유</b> — 이 화면 채널 분류는 자체 홍보 <b>' + num((chs.filter(function (c) { return c.id === "own"; })[0] || { count: 0 }).count) + '건</b> + 인스타그램 <b>' + num((chs.filter(function (c) { return c.id === "ig"; })[0] || { count: 0 }).count) + '건</b> = <b>' + num(s.own.length) + '건</b>(기간 내 날짜 확인 문서 전체)이고, 아래 <b>전환 지표</b>는 그중 게시일 전후 7일 창을 계산할 수 있는 <b>게시물 ' + num(promoRows.length) + '건</b>만 셉니다(공식 홈페이지 게시물 등 제외).</p></div>' +

      toneHtml + blogHtml + promoHtml +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>반응 목록</h2><span class="hint">' + num(list.length) + '건' + (s.includeNoDate ? ' (기간 미확인 포함)' : '') + '</span>' + activeProgBadge() + '</div>' +
      '<div class="toolbar">' +
      '<button class="chip' + (state.ch === "all" ? " on" : "") + '" type="button" data-fch="all">전체</button>' +
      chs.filter(function (c) { return c.count; }).map(function (c) { return '<button class="chip' + (state.ch === c.id ? " on" : "") + '" type="button" data-fch="' + c.id + '">' + esc(c.name) + '<span class="n">' + c.count + '</span></button>'; }).join("") +
      '<span class="fb-sep"></span>' +
      '<button class="chip' + (state.tone === "all" ? " on" : "") + '" type="button" data-tone="all">논조 전체</button>' +
      ['pos', 'neu', 'neg'].map(function (t) { return '<button class="chip' + (state.tone === t ? " on" : "") + '" type="button" data-tone="' + t + '">' + toneLabel(t) + '<span class="n">' + (t === 'pos' ? tc.pos : t === 'neu' ? tc.neu : tc.neg) + '</span></button>'; }).join("") +
      '<span class="spacer"></span><button class="btn sm" type="button" id="csvReact">CSV</button></div>' +
      '<div id="reactList">' + listBlock(list, { render: viewReaction }) + '</div></div>';

    $$('[data-ch]').forEach(function (b) { b.addEventListener("click", function () { state.ch = b.getAttribute("data-ch"); state.page = 20; viewReaction(); }); });
    $$('[data-fch]').forEach(function (b) { b.addEventListener("click", function () {
      state.ch = b.getAttribute("data-fch");
      if (state.ch === "all") state.prog = "";   /* ‘전체’를 누르면 사업 필터도 함께 해제 */
      state.page = 20; viewReaction();
    }); });
    $$('[data-tone]').forEach(function (b) { b.addEventListener("click", function () { state.tone = b.getAttribute("data-tone"); state.page = 20; viewReaction(); }); });
    bindMore(list, { render: viewReaction });
    var cb = $("#csvReact"); if (cb) cb.addEventListener("click", function () { exportItemsCSV(list, "외부반응"); });
  }

  /* ───────────── ⑥ 기업·기관 분석 ───────────── */
  /* 협력 확인 기관 목록은 report.json(meta.confirmed_partners) 하나만 읽는다.
     목록은 scripts/classify.py의 CONFIRMED_PARTNERS에서 sync_partners.py로 옮겨 온다.
     기관을 추가·변경할 때 이 화면 코드는 고치지 않는다. */
  function confirmedNames() {
    var list = (META.confirmed_partners || []).slice();
    if (!list.length) { /* 예전 report.json 호환 */ list = (R.orgs || []).filter(function (o) { return o.confirmed; }).map(function (o) { return o.name; }); }
    return list;
  }
  function isConfirmedName(n) { return confirmedNames().indexOf(n) >= 0; }

  var ORG_TYPE_COLOR = { "기업": "#0D7C86", "공공": "#166534", "복지기관": "#B7791F", "문화예술기관": "#6D4C7D", "교육기관": "#546E7A" };

  /* 기업·기관 화면의 계산 한 묶음(표·요약 카드·순위 차트가 같은 값을 쓴다) */
  function orgModel() {
    var s = scope();
    var orgs = orgStats(s.ext, s.nodateExt);
    var recentFrom = dadd(DATA_END, -30);
    var newOrgs = orgs.filter(function (o) { return o.first && o.first >= recentFrom && !o.nodate; });
    return {
      s: s, orgs: orgs, recentFrom: recentFrom, newOrgs: newOrgs,
      confN: orgs.filter(function (o) { return o.confirmed; }).length,
      candidates: newOrgs.filter(function (o) { return !o.confirmed; })
    };
  }

  function orgMatches(m, o) {
    if (state.orgType !== "all" && o.type !== state.orgType) return false;
    if (state.orgKind === "coop" && !o.confirmed) return false;
    if (state.orgKind === "mention" && o.confirmed) return false;
    if (state.orgKind === "new" && m.newOrgs.indexOf(o) < 0) return false;
    var q = (state.orgQuery || "").trim().toLowerCase();
    if (q && o.name.toLowerCase().indexOf(q) < 0) return false;
    return true;
  }

  function orgSortRows(rows) {
    var by = state.orgSort || "count";
    return rows.slice().sort(function (a, b) {
      if (by === "name") return a.name.localeCompare(b.name, "ko") || (b.count - a.count);
      if (by === "recent") {
        var x = a.last || "", y = b.last || "";
        if (x !== y) return y.localeCompare(x);
        return b.count - a.count;
      }
      return (b.count - a.count) || a.name.localeCompare(b.name, "ko");
    });
  }

  function orgRowHTML(o) {
    var progs = uniq([].concat.apply([], o.items.map(function (i) { return i.prog; }))).slice(0, 3);
    var ev = o.cueItems[0] || o.items[0];
    var ex = excerptOf(ev, 160);
    return '<tr>' +
      '<td><div class="org-cell"><span class="dotc" style="background:' + (ORG_TYPE_COLOR[o.type] || "#8A9791") + '"></span><b>' + esc(o.name) + '</b><div class="mini">' + esc(o.type) + '</div></div></td>' +
      '<td>' + progs.map(function (p) { return '<span class="tag outline">' + esc(progName(p)) + '</span>'; }).join(" ") + '</td>' +
      '<td class="num"><b>' + num(o.count) + '</b></td>' +
      '<td class="nowrap">최초 ' + (o.first ? esc(ymd(o.first)) : "날짜 없음") + '<div class="mini">최근 ' + (o.last ? esc(ymd(o.last)) : "-") + '</div></td>' +
      '<td>' + (o.confirmed ? '<span class="tag green">협력 확인</span>' : '<span class="tag gray">함께 언급</span>') +
        (o.cue ? '<div class="mini">협력 표현 ' + o.cue + '건</div>' : '') + '</td>' +
      '<td class="t"><a href="' + esc(ev.l) + '" target="_blank" rel="noopener noreferrer">' + esc(titleOf(ev)) + '</a>' +
        (ex ? '<details class="exc"><summary>발췌 보기</summary><div class="sm">' + esc(ex) + '</div></details>' : '') +
      '</td></tr>';
  }

  /* 표만 다시 그린다(검색·정렬·전체 보기에서 화면 전체를 새로 그리지 않는다 → 한글 입력이 끊기지 않는다) */
  function renderOrgTable(m) {
    m = m || orgModel();
    var wrap = $("#orgTableWrap");
    var cnt = $("#orgCount");
    if (!wrap) return;
    var all = orgSortRows(m.orgs.filter(function (o) { return orgMatches(m, o); }));
    var shown = state.orgAll ? all : all.slice(0, 10);
    if (cnt) cnt.textContent = !all.length ? "0곳"
      : (shown.length < all.length ? "전체 " + num(all.length) + "곳 중 " + num(shown.length) + "곳" : num(all.length) + "곳");
    if (!all.length) {
      var msg = state.orgKind === "new" ? "최근 30일 새로 등장한 기관이 없습니다"
        : (state.orgQuery ? "‘" + state.orgQuery + "’와 이름이 맞는 기관이 없습니다." : "조건에 맞는 기관이 없습니다.");
      wrap.innerHTML = empty(msg);
      return;
    }
    wrap.innerHTML =
      '<div class="scrollhint">← 표를 좌우로 넘기면 전체 열이 보입니다 · 기관명 열은 고정됩니다 →</div>' +
      '<div class="tbl-wrap tbl-wrap-orgs"><table class="tbl tbl-orgs cardify">' +
      '<colgroup><col class="c-org"><col class="c-prog"><col class="c-cnt"><col class="c-date"><col class="c-kind"><col class="c-doc"></colgroup>' +
      '<thead><tr><th>기관·기업</th><th>관련 사업</th><th class="num">언급</th><th>최초·최근 언급</th><th>구분</th><th>대표 문서</th></tr></thead>' +
      '<tbody>' + shown.map(orgRowHTML).join("") + '</tbody></table></div>' +
      (all.length > 10
        ? '<div class="org-more"><button class="btn" type="button" data-orgmore="1" aria-expanded="' + (state.orgAll ? "true" : "false") + '">' +
          (state.orgAll ? "상위 10곳만 보기" : "전체 보기 (" + num(all.length) + "곳)") + '</button></div>'
        : "");
  }

  function syncOrgControls() {
    $$("#viewRoot [data-orgact]").forEach(function (b) {
      var on = b.getAttribute("data-orgact") === state.orgKind;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $$("#viewRoot [data-ok]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-ok") === state.orgKind); });
  }

  /* 요약 카드·구분 칩이 함께 쓰는 필터 전환 */
  function setOrgKind(k, scroll) {
    state.orgKind = k;
    state.orgAll = false;
    syncOrgControls();
    renderOrgTable();
    if (scroll && window.matchMedia("(max-width:960px)").matches) {
      var card = $("#orgTableCard");
      if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function viewOrgs() {
    var m = orgModel();
    var types = uniq(m.orgs.map(function (o) { return o.type; }));
    var de = DATA_END;
    var emptyNew = !m.newOrgs.length;
    var emptyCand = !m.candidates.length;

    viewRoot.innerHTML =
      '<div class="kpi-grid" style="margin-bottom:16px">' +
      kpiCard({ k: "함께 언급된 기관", v: num(m.orgs.length) + "<small>곳</small>", act: "all", on: state.orgKind === "all",
        b: "기관·기업 사전 매칭 · 누르면 아래 표에 전체 표시", go: "" }) +
      kpiCard({ k: "협력 확인", v: num(confirmedTotal()) + "<small>곳</small>", act: "coop", on: state.orgKind === "coop",
        b: "사용자가 확인한 기관 · 기간 무관 · 이 기간 언급 " + num(m.confN) + "곳", go: "" }) +
      kpiCard({ k: "최근 30일 새로 등장", v: num(m.newOrgs.length) + "<small>곳</small>", act: "new", on: state.orgKind === "new",
        b: ymd(m.recentFrom) + " 이후 첫 언급 · 날짜 없는 문서에는 언급 없음", go: "" }) +
      kpiCard({ k: "함께 언급만", v: num(m.orgs.length - m.confN) + "<small>곳</small>", act: "mention", on: state.orgKind === "mention",
        b: "협력 확인 전 · 자동 단어 매칭으로 확정하지 않음", go: "" }) +
      '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>함께 언급된 기관 순위</h2>' +
      '<span class="hint">상위 ' + Math.min(8, m.orgs.length) + '곳 · 협력 확인 여부 표시</span></div>' +
      (m.orgs.length ? hbars(m.orgs.slice(0, 8).map(function (o) {
        return { label: o.name, v: o.count, badge: o.confirmed ? '<span class="bdg">협력</span>' : '',
          tip: o.name + " " + num(o.count) + "건 · " + o.type + (o.confirmed ? " · 협력 확인" : " · 함께 언급(협력 확인 전)") };
      }), { rank: true, denom: m.s.ext.length, minPct: 6 }) : empty("기간 내 함께 언급된 기관이 없습니다.")) +
      '<p class="note">※ 막대는 언급된 문서 수, 막대 오른쪽 숫자는 건수와 외부 언급 <b>' + num(m.s.ext.length) + '건</b> 대비 비중입니다. 막대가 짧은 기관도 보이도록 최소 길이를 두었습니다. ‘협력’ 배지는 <b>사용자가 확인한 기관</b>에만 붙습니다.</p></div>' +

      '<div class="card org-table-card" id="orgTableCard"><div class="card-hd"><h2><span class="sq"></span>기관·기업 협력 인사이트</h2><span class="hint">언급 횟수·최초/최근·관련 사업·원문</span></div>' +
      '<div class="org-tools">' +
      '<span class="org-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>' +
      '<input id="orgQ" type="search" placeholder="기관명 검색" aria-label="기관명 검색" autocomplete="off" enterkeyhint="search" value="' + esc(state.orgQuery) + '"></span>' +
      '<label class="org-sort">정렬 <select id="orgSort" aria-label="정렬 기준">' +
      '<option value="count"' + (state.orgSort === "count" ? " selected" : "") + '>언급 건수순</option>' +
      '<option value="recent"' + (state.orgSort === "recent" ? " selected" : "") + '>최근 언급순</option>' +
      '<option value="name"' + (state.orgSort === "name" ? " selected" : "") + '>기관명순</option></select></label>' +
      '<button class="btn sm" type="button" id="csvOrgs" title="이 표를 CSV로 내려받습니다(UTF-8 BOM 포함)">표 CSV</button>' +
      '<span class="org-count" id="orgCount"></span></div>' +
      '<div class="toolbar">' +
      '<button class="chip' + (state.orgType === "all" ? " on" : "") + '" type="button" data-ot="all">전체 유형</button>' +
      types.map(function (t) { return '<button class="chip' + (state.orgType === t ? " on" : "") + '" type="button" data-ot="' + esc(t) + '">' + esc(t) + '</button>'; }).join("") +
      '<span class="fb-sep"></span>' +
      '<button class="chip' + (state.orgKind === "all" ? " on" : "") + '" type="button" data-ok="all">전체</button>' +
      '<button class="chip' + (state.orgKind === "coop" ? " on" : "") + '" type="button" data-ok="coop">협력 확인</button>' +
      '<button class="chip' + (state.orgKind === "mention" ? " on" : "") + '" type="button" data-ok="mention">함께 언급</button>' +
      '<button class="chip' + (state.orgKind === "new" ? " on" : "") + '" type="button" data-ok="new">최근 30일 새로 등장</button>' +
      '</div>' +
      '<div id="orgTableWrap"></div>' +
      '<p class="note">※ <b>함께 언급</b>은 기업·기관 사전에 등록된 이름이 같은 문서에 나온 곳입니다. <b>협력 확인</b>은 사용자가 직접 확인해 준 기관만 표시하며, 협약·후원·공동개최 같은 표현(“협력 표현”)이 있다는 사실만으로는 확정하지 않습니다(현재 확인된 기관 ' + num(confirmedTotal()) + '곳). 사전에 등록된 기관만 집계되므로, 사전에 없는 기관은 이 표에 나오지 않습니다. ' +
      '<b>최초·최근 언급일은 날짜가 있는 문서 기준</b>이라, 날짜 없는 웹문서·카페글에 더 이른 언급이 있을 수 있습니다.</p></div>' +

      '<div class="grid g2">' +
      (emptyNew
        ? '<div class="card oneline"><p class="note"><b>최근 30일 새로 등장한 기관</b> — ' + ymd(m.recentFrom) + '~' + ymd(de) + '에 처음 등장한 기관이 없습니다.</p></div>'
        : '<div class="card"><div class="card-hd"><h2><span class="sq"></span>최근 30일 새로 등장한 기관</h2><span class="hint">날짜 있는 문서 기준 · 날짜 없는 문서엔 없음</span></div>' +
          '<div class="list">' + m.newOrgs.slice(0, 8).map(function (o) {
            var it = o.items[0];
            return '<div class="item"><div class="top">' + (o.confirmed ? '<span class="tag green">협력 확인</span>' : '<span class="tag gray">함께 언급</span>') + '<span>' + esc(o.type) + '</span><span>첫 언급 ' + esc(ymd(o.first)) + '</span></div>' +
              '<b style="font-size:13.5px">' + esc(o.name) + '</b><p class="sn" style="margin-top:4px">' + esc(titleOf(it)) + '</p>' +
              '<div class="meta"><a href="' + esc(it.l) + '" target="_blank" rel="noopener noreferrer">원문 열기</a></div></div>';
          }).join("") + '</div></div>') +

      (emptyCand
        ? '<div class="card oneline"><p class="note"><b>신규 협력 후보</b> — 최근 30일 새로 등장했지만 협력 확인 전인 기관이 없습니다.</p></div>'
        : '<div class="card"><div class="card-hd"><h2><span class="sq"></span>신규 협력 후보 <span class="tag outline">제안·미확인</span></h2></div>' +
          '<ul class="find">' + m.candidates.slice(0, 6).map(function (o) {
            return '<li><b>' + esc(o.name) + '</b>(' + esc(o.type) + ') — 최근 30일 첫 언급, 협력 확인 전입니다. 접촉 전 실제 관계를 확인해 주세요.</li>';
          }).join("") + '</ul>' +
          '<p class="note">※ 이 목록은 <b>실제 협력기관이 아닙니다</b>. 함께 언급되었다는 사실만으로 제안한 참고 목록입니다.</p></div>') +
      '</div>';

    renderOrgTable(m);

    /* 유형 칩 */
    $$("[data-ot]").forEach(function (b) { b.addEventListener("click", function () { state.orgType = b.getAttribute("data-ot"); viewOrgs(); }); });
    /* 구분 칩 — 요약 카드와 같은 상태를 쓴다 */
    $$("[data-ok]").forEach(function (b) { b.addEventListener("click", function () { setOrgKind(b.getAttribute("data-ok")); }); });
    /* 요약 카드 클릭 필터 */
    $$("[data-orgact]").forEach(function (b) { b.addEventListener("click", function () { setOrgKind(b.getAttribute("data-orgact"), true); }); });
    /* 전체 보기 / 접기 (표를 다시 그릴 때마다 새로 생기므로 위임으로 받는다) */
    var wrap = $("#orgTableWrap");
    if (wrap) wrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-orgmore]");
      if (!b) return;
      state.orgAll = !state.orgAll;
      renderOrgTable();
    });
    /* 기관명 검색 — 한글 IME 조합 중에는 표를 다시 그리지 않고, 조합이 끝나면 반영한다 */
    var qEl = $("#orgQ");
    if (qEl) {
      qEl.addEventListener("compositionstart", function () { qEl.dataset.composing = "1"; });
      qEl.addEventListener("compositionend", function () {
        qEl.dataset.composing = "";
        state.orgQuery = qEl.value; state.orgAll = false; renderOrgTable();
      });
      qEl.addEventListener("input", function (e) {
        if (e.isComposing || qEl.dataset.composing) return;
        state.orgQuery = qEl.value; state.orgAll = false; renderOrgTable();
      });
    }
    var sortEl = $("#orgSort");
    if (sortEl) sortEl.addEventListener("change", function () { state.orgSort = sortEl.value; renderOrgTable(); });
    var cb = $("#csvOrgs");
    if (cb) cb.addEventListener("click", function () {
      var m2 = orgModel();
      var rows2 = [["기관", "유형", "언급", "최초", "최근", "구분", "관련사업", "대표문서"]];
      orgSortRows(m2.orgs.filter(function (o) { return orgMatches(m2, o); })).forEach(function (o) {
        rows2.push([o.name, o.type, o.count, o.first || "", o.last || "", o.confirmed ? "협력 확인" : "함께 언급",
          uniq([].concat.apply([], o.items.map(function (i) { return i.prog; }))).map(progName).join(" / "), (o.cueItems[0] || o.items[0]).l]);
      });
      download("밀알문화예술센터_기업기관_분석_" + state.start + "_" + state.end + ".csv", toCSV(rows2), "text/csv;charset=utf-8;");
    });
  }

  /* ───────────── ⑦ 유튜브 분석 ───────────── */
  function viewYoutube() {
    var vids = (R.videos || []).filter(function (v) { return v.d >= state.start && v.d <= state.end; });
    var own = vids.filter(function (v) { return v.own; });
    var ext = vids.filter(function (v) { return !v.own; });
    var vtViews = sum(vids, function (v) { return v.views || 0; });
    var vtLikes = sum(vids, function (v) { return v.likes || 0; });
    var vtCmts = sum(vids, function (v) { return v.comments || 0; });
    var vtFilled = vids.filter(function (v) { return v.views != null; }).length;
    var vtEng = vtViews ? ((vtLikes + vtCmts) / vtViews * 100) : null;
    var ytMeta = ((R.reactions || {}).youtube || {});
    var chs = groupBy(vids, function (v) { return v.ch || "(채널 없음)"; });
    var chRows = Object.keys(chs).map(function (k) { return { k: k, n: chs[k].length, own: chs[k][0].own }; }).sort(function (a, b) { return b.n - a.n; });
    var months = uniq(vids.map(function (v) { return (v.d || "").slice(0, 7); })).filter(Boolean).sort();
    var catRows = months.map(function (m) {
      return { label: m.slice(0, 4) + "." + m.slice(5), vals: [
        { name: "외부 채널", v: vids.filter(function (v) { return !v.own && v.d.slice(0, 7) === m; }).length, color: COLORS.own },
        { name: "자체 채널", v: vids.filter(function (v) { return v.own && v.d.slice(0, 7) === m; }).length, color: COLORS.ext }
      ] };
    });
    function videoList() {
      var q = state.q.trim().toLowerCase();
      var out = q ? vids.filter(function (v) { return (v.t + " " + v.ch).toLowerCase().indexOf(q) >= 0; }) : vids;
      return out.slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });
    }
    function videoCards(arr) {
      if (!arr.length) return empty("조건에 맞는 영상이 없습니다.");
      return '<div class="grid g2" id="videoGrid">' + arr.map(function (v) {
        var vt = cleanTitle(v.t);
        return '<article class="item" style="padding:0;overflow:hidden">' +
          (v.th ? '<a href="' + esc(v.l) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(v.th) + '" alt="' + esc(vt) + '" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block"></a>' : "") +
          '<div style="padding:11px 13px"><div class="top">' + (v.own ? '<span class="tag green">자체 채널</span>' : '<span class="tag gray">외부 채널</span>') + '<span>' + esc(v.ch) + '</span><span>' + esc(ymd(v.d)) + '</span></div>' +
          '<a class="ttl" href="' + esc(v.l) + '" target="_blank" rel="noopener noreferrer">' + esc(vt) + '</a>' +
          '<div class="meta">' + (v.views != null ? '<span>조회수 <b>' + num(v.views) + '</b></span><span>좋아요 ' + num(v.likes) + '</span><span>댓글 ' + (v.comments != null ? num(v.comments) : '미제공') + '</span>' : '<span>조회수·좋아요·댓글 미제공</span>') + '</div></div></article>';
      }).join("") + '</div>';
    }
    var list = videoList();

    viewRoot.innerHTML =
      '<div class="grid g4" style="margin-bottom:16px">' +
      kpiCard({ k: "관련 영상", v: num(vids.length) + "<small>편</small>", b: "자체 " + num(own.length) + "편 · 외부 " + num(ext.length) + "편 · 센터 관련 영상만", go: "" }) +
      kpiCard({ k: "총 조회수", v: num(vtViews) + "<small>회</small>", small: true, b: "YouTube 통계 · " + esc((ytMeta.fetched_at || "2026-12-16").slice(0, 10)) + " 조회 기준", go: "" }) +
      kpiCard({ k: "좋아요·댓글", v: num(vtLikes) + " / " + num(vtCmts), small: true, b: "참여율 (좋아요+댓글)÷조회수 = " + (vtEng == null ? "-" : (Math.round(vtEng * 100) / 100) + "%"), go: "" }) +
      kpiCard({ k: "통계 수집 영상", v: num(vtFilled) + "<small> / " + num(vids.length) + "편</small>", b: "조회수·좋아요·댓글수 실제 조회 · 비공개 설정은 미제공", go: "" }) +
      '</div>' +
      '<div class="grid g2">' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>월별 영상 수</h2><span class="hint">자체·외부 채널 구분</span></div><div class="chart" id="cVid"></div>' +
      '<div class="legend"><span class="lg"><span class="sw" style="background:' + COLORS.ext + '"></span>자체 채널</span>' +
      '<span class="lg"><span class="sw" style="background:' + COLORS.own + '"></span>외부 채널</span></div></div>' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>채널 순위</h2></div>' +
      (chRows.length ? '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>채널</th><th>구분</th><th class="num">영상</th></tr></thead><tbody>' +
        chRows.slice(0, 12).map(function (r) { return '<tr><td><b>' + esc(r.k) + '</b></td><td>' + (r.own ? '<span class="tag green">자체</span>' : '<span class="tag gray">외부</span>') + '</td><td class="num">' + num(r.n) + '</td></tr>'; }).join("") +
        '</tbody></table></div>' : empty("기간 내 영상이 없습니다.")) + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>영상 목록</h2>' +
      '<div class="search' + (state.q ? " has" : "") + '" id="searchWrap" style="margin-left:auto;max-width:260px"><span class="ic">⌕</span><input type="text" id="q" value="' + esc(state.q) + '" placeholder="영상 검색" aria-label="영상 검색"><button class="clr" type="button" id="qClear">✕</button></div></div>' +
      '<div id="videoList">' + videoCards(list) + '</div>' +
      '<p class="note">※ YouTube로 수집한 영상 중 <b>외부 언급(제목에 ‘밀알문화예술센터·밀알복지재단 문화예술센터·브릿지온’) 또는 센터 관련 자체 채널 영상</b>만 담았습니다. 센터와 무관한 영상(다른 지역 ‘밀알’ 채널·일반 앙상블 연주 등)은 숫자와 목록에서 뺐습니다. 첫 화면 KPI·성과보고서의 유튜브 숫자도 같은 목록에서 셉니다.</p>' +
      '<p class="note">※ <b>같은 유튜브 숫자가 화면마다 다른 이유</b> — 이 화면 <b>' + num(vids.length) + '편</b>은 수집된 센터 관련 영상 전체(업로드일 기준), ‘데이터 관리’ 출처별 <b>' + num(ITEMS.filter(function (i) { return i.src === "youtube"; }).length) + '건</b>은 그중 플랫폼 문서로 담아 기간 판정에 쓰는 영상, ‘외부 반응’의 <b>' + num(ITEMS.filter(function (i) { return i.ch === "yt"; }).length) + '건</b>은 그중 외부 채널 영상만 센 값입니다(자체 채널 영상은 ‘재단 자체 홍보’로 분류).</p>' +
      '<p class="note">※ <b>지표 산식</b>: 영상별 조회수·좋아요·댓글수는 YouTube가 제공한 수집 시점 누적값 · 참여율 = (좋아요+댓글) ÷ 조회수 × 100 · 영상 수 = 센터 관련 영상만.</p>' +
      '<p class="note">※ ' + esc(ytMeta.note || "") + '</p></div>';

    drawBars($("#cVid"), catRows, { aria: "월별 유튜브 영상 수", height: 230 });
    var qi = $("#q");
    bindLiveSearch(qi, function (v) {
      state.q = v;
      var wrap = $("#searchWrap"); if (wrap) wrap.classList.toggle("has", !!v);
      var box = $("#videoList"); if (box) box.innerHTML = videoCards(videoList());
    });
    var qc = $("#qClear"); if (qc) qc.addEventListener("click", function () { state.q = ""; viewYoutube(); });
  }

  /* ───────────── 내보내기 ───────────── */
  function toCSV(rows) {
    return "\uFEFF" + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
  }
  function download(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function exportItemsCSV(list, tag) {
    var rows = [["사업", "분류", "제목", "출처", "게시일", "작성자", "주요내용", "원문링크"]];
    list.forEach(function (it) {
      rows.push([(it.prog || []).map(progName).join(" / "), chName(it.ch),
        it.t, srcName(it.src), hasDate(it) ? it.d : "기간 미확인", it.a, cleanExcerpt(it.n), it.l]);
    });
    download("밀알문화예술센터_" + tag + "_" + state.start + "_" + state.end + ".csv", toCSV(rows), "text/csv;charset=utf-8;");
  }
  function exportXls(name, blocks) {
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">' +
      '<head><meta charset="utf-8"><style>table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 6px;font-family:"맑은 고딕",sans-serif;font-size:10pt;mso-number-format:"\\@"}th{background:#E8F0EA;font-weight:bold}h3{font-family:"맑은 고딕",sans-serif}</style></head><body>';
    blocks.forEach(function (b) {
      html += "<h3>" + esc(b.caption) + "</h3><table><thead><tr>" + b.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        b.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table><br>";
    });
    html += "</body></html>";
    download(name + ".xls", html, "application/vnd.ms-excel;charset=utf-8");
  }

  /* 나머지 뷰(보고서·데이터 관리)는 report.js에서 붙인다 */
  window.SI = {
    get R() { return R; }, get META() { return META; }, get ITEMS() { return ITEMS; },
    get STATUS() { return STATUS; }, collectInfo: collectInfo,
    state: state, scope: scope, itemsIn: itemsIn, setPeriod: setPeriod, render: render,
    programStats: programStats, issueStats: issueStats, channelStats: channelStats,
    orgStats: orgStats, insights: insights, rateInfo: rateInfo, bucketSeries: bucketSeries,
    donutChart: donutChart, rankList: rankList,
    exportXls: exportXls, exportItemsCSV: exportItemsCSV, toCSV: toCSV, download: download, basisHTML: basisHTML,
    esc: esc, num: num, pct: pct, ymd: ymd, hasDate: hasDate, chName: chName, srcName: srcName, progName: progName,
    progMeta: progMeta, progHas: progHas, descOf: descOf, isMatchable: isMatchable, zeroLabel: zeroLabel, progRows: progRows,
    tagChannel: tagChannel, itemCard: itemCard, listBlock: listBlock, hbars: hbars,
    confirmedNames: confirmedNames, cleanText: cleanText, cleanExcerpt: cleanExcerpt, excerptHTML: excerptHTML,
    orgConcentration: orgConcentration, orgDiversify: orgDiversify, ORG_TOP3_THRESHOLD: ORG_TOP3_THRESHOLD, syncStickTop: syncStickTop,
    cleanTitle: cleanTitle, titleOf: titleOf, dedupeByTitle: dedupeByTitle, titleGroups: titleGroups, mediaLabel: mediaLabel, outletName: outletName, repDoc: repDoc, repDocPick: repDocPick, repRelatedBadge: repRelatedBadge, clampText: clampText,
    stackBar: stackBar, kpiCard: kpiCard, empty: empty, drawBars: drawBars, drawTimeline: drawTimeline,
    COLORS: COLORS, SRC_COLOR: SRC_COLOR, hostOf: hostOf, dadd: dadd, DATA_START: function () { return DATA_START; },
    DATA_END: function () { return DATA_END; }, DATA_NEWS_FROM: function () { return NEWS_FROM; },
    viewRoot: function () { return viewRoot; }
  };

  /* ───────────── 보기 전환 · 초기화 ───────────── */
  var VIEW_META = {
    dashboard: ["종합 대시보드", "핵심 성과와 흐름을 한 화면에서"],
    trend: ["검색 트렌드", "네이버 데이터랩 상대지수와 실제 수집 건수"],
    programs: ["사업별 온라인 언급", "상위 분류·세부 사업별 언급량"],
    press: ["언론보도", "보도 건수·매체·이슈·기사 목록"],
    reaction: ["외부 반응", "채널·성격 7분류 중심 외부 반응 분석"],
    orgs: ["기업·기관 분석", "함께 언급된 기관과 협력 확인 상태"],
    youtube: ["유튜브 분석", "관련 영상·채널·업로드 추이"],
    report: ["성과보고서", "월간·분기·연간·사업별 보고서와 내려받기"],
    data: ["데이터 관리", "수집 현황·분류 규칙·이력(읽기 전용)"]
  };

  function currentView() {
    var h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return VIEW_META[h] ? h : "dashboard";
  }

  /* 수집 상태 표기: data/update_status.json이 있으면 그 값을, 없으면 meta.auto_update를 쓴다.
     status가 "failed"로만 와도 실패로 보고, 실패일 때는 마지막 성공 시각(last_success_at)을 따로 들고 다닌다. */
  function statusOk(st, au) {
    if (st && typeof st.ok === "boolean") return st.ok;
    if (st && typeof st.status === "string") {
      var s = st.status.toLowerCase();
      return !(s === "fail" || s === "failed" || s === "error");
    }
    if (au && typeof au.status === "string") {
      var a = au.status.toLowerCase();
      return !(a === "fail" || a === "failed" || a === "error");
    }
    return true;
  }

  function collectInfo() {
    var au = META.auto_update || {};
    var st = STATUS || {};
    var ok = statusOk(st, au);
    var auto = (typeof st.auto === "boolean") ? st.auto : !!au.enabled;
    var at = st.at || au.last_success || META.generated_at || "";
    var lastSuccess = st.last_success_at || st.last_success || (ok ? at : "") || au.last_success || META.data_updated || "";
    var added = (typeof st.added === "number") ? st.added : (au.last_added || 0);
    var mode = st.mode || au.last_mode || (auto ? "자동 수집" : "수동 수집");
    return {
      ok: ok, auto: auto, at: at, added: added, mode: mode, lastSuccess: lastSuccess,
      statusText: ok ? "성공" : "실패",
      modeText: auto ? "자동" : "수동",
      addedDates: st.added_dates || 0, addedNews: st.added_news || 0,
      note: st.note || au.note || "",
      error: st.error || ""
    };
  }

  /* 수집 시각 표기: 2026-12-16 20:02 → 2026.12.16 20:02 (날짜만 있으면 날짜만) */
  function atText(v) {
    v = String(v || "");
    if (!/^\d{4}-\d{2}-\d{2}/.test(v)) return v || "-";
    var d = ymd(v.slice(0, 10)), t = v.slice(10).trim();
    return t ? d + " " + t : d;
  }

  /* 자동 수집이 실패했을 때 화면 위쪽에 남기는 띠 — 실패 사실과 마지막 성공 시각을 함께 보여 준다. */
  function renderCollectWarn(ci) {
    var el = $("#collectWarn");
    if (!el) return;
    if (ci.ok) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    el.innerHTML = '<span class="cw-tag">수집 실패</span>' +
      '<span class="cw-txt"><b>마지막 수집 ' + esc(atText(ci.at)) + ' 실패</b>' +
      (ci.lastSuccess ? ' · 마지막 성공 <b>' + esc(atText(ci.lastSuccess)) + '</b>' : '') +
      ' — 지금 화면은 마지막 성공 때의 데이터입니다.' +
      (ci.error ? ' <span class="cw-err">' + esc(ci.error) + '</span>' : '') + '</span>' +
      '<a class="cw-link" href="#/data">데이터 관리에서 확인 →</a>';
  }

  /* 모든 화면 맨 아래 공통 꼬리말 — 센터 소개 대신 내부 업무에 필요한 4가지만 남긴다. */
  var FOOT_NAV = null;
  function renderFooter(ci) {
    var el = $("#siteFoot");
    if (!el) return;
    var period = ymd(state.start) + "~" + ymd(state.end);
    var stateTxt = ci.ok
      ? '<b class="sf-ok">성공</b> ' + esc(atText(ci.at))
      : '<b class="sf-bad">실패</b> ' + esc(atText(ci.at)) + (ci.lastSuccess ? ' <span class="sf-sub">(마지막 성공 ' + esc(atText(ci.lastSuccess)) + ')</span>' : '');
    var html =
      '<div class="sf-row">' +
      '<div class="sf-item"><span class="sf-k">데이터 기준일</span><span class="sf-v">' + esc(ymd(META.data_updated)) + '</span></div>' +
      '<div class="sf-item"><span class="sf-k">조회 기간</span><span class="sf-v">' + esc(period) + '</span></div>' +
      '<div class="sf-item"><span class="sf-k">마지막 수집</span><span class="sf-v">' + stateTxt + '</span></div>' +
      '<div class="sf-item"><span class="sf-k">수집 방식</span><span class="sf-v">' + esc(ci.modeText) + ' 수집 · 신규 ' + num(ci.added) + '건</span></div>' +
      '<a class="sf-go" href="#/data">데이터 관리 →</a>' +
      '</div>';
    if (FOOT_NAV !== html) { FOOT_NAV = html; el.innerHTML = html; }
  }

  var lastView = "";
  function render() {
    if (!R) return;
    state.view = currentView();
    if (lastView && lastView !== state.view) {
      state.q = ""; state.page = 20;
      /* 화면을 옮기면 그 화면에서만 쓰던 필터를 비운다.
         (사업별 화면에서 고른 사업 필터가 외부 반응 목록까지 조용히 줄이던 문제) */
      state.prog = ""; state.ch = "all"; state.tone = "all"; state.pressIssue = "";
      state.orgQuery = ""; state.orgSort = "count"; state.orgAll = false; state.orgKind = "all"; state.orgType = "all";
      state.covQ = ""; state.covPage = 1;
    }
    lastView = state.view;
    var vm = VIEW_META[state.view];
    $("#pageTitle").textContent = vm[0];
    $("#pageSub").textContent = (state.view === "reaction")
      ? "채널·성격 " + ((META.channel_order || []).length || 8) + "분류 중심 외부 반응 분석"
      : vm[1];
    $$("#nav a, #mnav a").forEach(function (a) {
      var on = a.getAttribute("data-view") === state.view;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    revealActiveNav();
    $("#sbUpdated").textContent = "데이터 " + ymd(META.data_updated) + " · " + num((R.collection || {}).collected_total) + "건 수집";
    var ci = collectInfo();
    $("#topUpdated").textContent = "수집 " + ymd((ci.at || "").slice(0, 10) || META.data_updated) + " · " + ci.statusText + " · " + ci.modeText;
    $("#topUpdated").className = "pill" + (ci.ok ? "" : " warn");
    $("#topUpdated").title = "마지막 수집 " + atText(ci.at) + " · " + ci.statusText + " · " + ci.modeText + " · 신규 " + num(ci.added) + "건" +
      (ci.ok ? "" : (ci.lastSuccess ? " · 마지막 성공 " + atText(ci.lastSuccess) : ""));
    renderCollectWarn(ci);
    state.page = Math.max(20, state.page);
    if (state.view === "dashboard") viewDashboard();
    else if (state.view === "trend") viewTrend();
    else if (state.view === "programs") viewPrograms();
    else if (state.view === "press") viewPress();
    else if (state.view === "reaction") viewReaction();
    else if (state.view === "orgs") viewOrgs();
    else if (state.view === "youtube") viewYoutube();
    else if (state.view === "report" && window.SIReport) window.SIReport.render();
    else if (state.view === "data" && window.SIData) window.SIData.render();
    else viewDashboard();
    applyBasis();
    dotDates(viewRoot);
    fitExcerptClamps(viewRoot);
    foldAll();
    renderFooter(ci);
    syncStickTop();
    document.body.classList.remove("nav-open");
  }

  /* 가로 스크롤 띠(모바일 메뉴·기간 칩)에 오른쪽 페이드·화살표 힌트를 붙인다. */
  function setupHScroll(el) {
    if (!el || el._hs) return;
    el._hs = 1;
    var wrap = document.createElement("div");
    wrap.className = "hswrap";
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);
    var f = document.createElement("span");
    f.className = "hs-fade"; f.setAttribute("aria-hidden", "true");
    wrap.appendChild(f);
    function upd() {
      var can = el.scrollWidth > el.clientWidth + 2;
      var atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      wrap.classList.toggle("can-right", can && !atEnd);
    }
    el.addEventListener("scroll", upd, { passive: true });
    if (window.ResizeObserver) { try { new ResizeObserver(upd).observe(el); } catch (e) {} }
    upd();
    setTimeout(upd, 300);
  }
  function scrollChildIntoView(el, child) {
    if (!el || !child || el.scrollWidth <= el.clientWidth + 2) return;
    var left = child.offsetLeft - (el.clientWidth - child.offsetWidth) / 2;
    el.scrollLeft = Math.max(0, left);
  }
  function revealActiveNav() {
    var mn = $("#mnav");
    if (mn) scrollChildIntoView(mn, mn.querySelector("a.on"));
  }
  function revealActivePreset() {
    var ps = $("#presets");
    if (!ps || ps.scrollWidth <= ps.clientWidth + 2) return;
    var b = ps.querySelector("button.on");
    if (!b) return;
    /* 고른 기간 버튼이 오른쪽 끝에 딱 맞게 보이도록(왼쪽은 페이드로 가려짐) */
    ps.scrollLeft = Math.max(0, Math.min(b.offsetLeft + b.offsetWidth - ps.clientWidth + 10, ps.scrollWidth - ps.clientWidth));
  }

  function buildMobileNav() {
    var t = $("#mnav"), src = $("#nav");
    if (!t || !src) return;
    t.innerHTML = $$("#nav a").map(function (a) {
      return '<a href="' + a.getAttribute("href") + '" data-view="' + a.getAttribute("data-view") + '">' + a.innerHTML + '</a>';
    }).join("");
  }

  /* 상단 고정 요소(topbar·filterbar)의 실제 높이를 재서 고정 수집 한계 줄의 top을 맞춘다.
     화면 폭·기간 상세 펼침에 따라 높이가 달라지므로 CSS에 숫자를 박지 않는다. */
  function syncStickTop() {
    var tb = $(".topbar"), fb = $(".filterbar"), h = 0;
    if (tb) h += tb.getBoundingClientRect().height;
    if (fb && fb.getClientRects().length) h += fb.getBoundingClientRect().height;
    document.documentElement.style.setProperty("--stick-top", (Math.round(h * 10) / 10) + "px");
  }

  function bindChrome() {
    buildMobileNav();
    setupHScroll($("#mnav"));
    setupHScroll($("#presets"));
    var fbT = $("#fbToggle");
    if (fbT) fbT.addEventListener("click", function () {
      var open = document.body.classList.toggle("fb-open");
      fbT.setAttribute("aria-expanded", open ? "true" : "false");
      syncStickTop();
    });
    /* 수집 한계 줄: 휴대폰에서는 한 줄로 접혀 있고, 누르면 펼쳐진다(PC는 항상 펼침). */
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".ds-toggle") : null;
      if (!t) return;
      var box = t.closest(".datastrip");
      if (!box) return;
      state.dsOpen = box.classList.toggle("open");
      t.setAttribute("aria-expanded", state.dsOpen ? "true" : "false");
      syncStickTop();
    });
    syncStickTop();
    if (window.ResizeObserver) {
      var stickRO = new ResizeObserver(function () { syncStickTop(); });
      [$(".topbar"), $(".filterbar")].forEach(function (el) { if (el) stickRO.observe(el); });
    }
    /* 드로어(햄버거 메뉴) 닫기 — X 버튼·바깥(백드롭) 클릭·Esc·메뉴 선택 모두 같은 함수를 쓴다. */
    function closeNav() {
      document.body.classList.remove("nav-open");
      $("#menuBtn").setAttribute("aria-expanded", "false");
    }
    $("#menuBtn").addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      this.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var c = $("#navClose"); if (c) c.focus(); }
    });
    var navCloseBtn = $("#navClose");
    if (navCloseBtn) navCloseBtn.addEventListener("click", function () { closeNav(); $("#menuBtn").focus(); });
    $("#overlay").addEventListener("click", closeNav);
    $("#nav").addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });
    /* Esc: 드로어가 열려 있으면 닫는다(열려 있지 않으면 다른 동작을 가로채지 않는다). */
    document.addEventListener("keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && document.body.classList.contains("nav-open")) {
        closeNav();
      }
    });
    $$("#presets button").forEach(function (b) {
      b.addEventListener("click", function () { state.page = 20; setPeriod(b.getAttribute("data-p")); });
    });
    $$("#gran button").forEach(function (b) {
      b.addEventListener("click", function () { state.gran = b.getAttribute("data-g"); syncFilterUI(); render(); });
    });
    $("#dStart").addEventListener("change", function () {
      state.period = "custom"; state.trendGran = "auto"; state.start = clampDate($("#dStart").value || DATA_START);
      if (state.start > state.end) state.end = state.start;
      $("#dEnd").value = state.end; syncFilterUI(); render();
    });
    $("#dEnd").addEventListener("change", function () {
      state.period = "custom"; state.trendGran = "auto"; state.end = clampDate($("#dEnd").value || DATA_END);
      if (state.end < state.start) state.start = state.end;
      $("#dStart").value = state.start; syncFilterUI(); render();
    });
    $("#noDateChk").addEventListener("change", function () { state.includeNoDate = this.checked; render(); });

    /* KPI 카드 이동 */
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-cleprog]")) {
        state.prog = ""; state.page = 20; render();
        return;
      }
      var g = e.target.closest("[data-go]");
      if (g && g.getAttribute("data-go")) { location.hash = g.getAttribute("data-go"); }
    });

    /* 툴팁 */
    tipEl = $("#vizTip");
    var hideT = null;
    function showTip(html, x, y) {
      tipEl.innerHTML = html;
      tipEl.classList.add("on");
      var r = tipEl.getBoundingClientRect();
      var left = Math.min(Math.max(8, x - r.width / 2), window.innerWidth - r.width - 8);
      var top = y - r.height - 12;
      if (top < 8) top = y + 18;
      tipEl.style.left = left + "px"; tipEl.style.top = top + "px";
    }
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest("[data-tip]");
      if (!t) return;
      clearTimeout(hideT);
      showTip(t.getAttribute("data-tip"), e.clientX, e.clientY);
    });
    document.addEventListener("pointermove", function (e) {
      if (tipEl.classList.contains("on")) showTip(tipEl.innerHTML, e.clientX, e.clientY);
    });
    document.addEventListener("pointerout", function (e) {
      if (e.target.closest("[data-tip]")) { hideT = setTimeout(function () { tipEl.classList.remove("on"); }, 60); }
    });
    document.addEventListener("touchstart", function (e) {
      var t = e.target.closest("[data-tip]");
      if (!t) return;
      var tt = e.touches[0];
      showTip(t.getAttribute("data-tip"), tt.clientX, tt.clientY);
      hideT = setTimeout(function () { tipEl.classList.remove("on"); }, 4000);
    }, { passive: true });

    window.addEventListener("hashchange", function () { window.scrollTo(0, 0); render(); });
    var rz = null;
    window.addEventListener("resize", function () {
      clearTimeout(rz);
      rz = setTimeout(function () { syncStickTop(); if (R) render(); }, 180);
    });
    window.addEventListener("afterprint", function () { document.body.classList.remove("print-report"); });
  }

  function init() {
    viewRoot = $("#viewRoot");
    bindChrome();
    installExcerptFitObserver();
    installFoldObserver();
    load().then(function () {
      $("#loading").hidden = true;
      state.start = DATA_START; state.end = DATA_END;
      $("#dStart").value = state.start; $("#dEnd").value = state.end;
      $("#dStart").min = DATA_START; $("#dStart").max = DATA_END;
      $("#dEnd").min = DATA_START; $("#dEnd").max = DATA_END;
      syncFilterUI();
      revealActivePreset();
      render();
      setTimeout(revealActivePreset, 120);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitExcerptClamps(viewRoot); });
    }).catch(function (err) {
      showLoadError(err);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
