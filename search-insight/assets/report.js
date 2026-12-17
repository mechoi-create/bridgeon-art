/* 성과보고서 · 데이터 관리 (정적 사이트 읽기 전용) */
(function () {
  "use strict";
  var SI = window.SI;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* 마지막 실행 결과 문구 — 처음부터 실제 값(update_status)으로 그린다. */
  function runStatusText(st) {
    if (!st) return '<span class="tag gray">기록 없음</span> 자동 수집을 아직 실행하지 않았습니다(자동 수집 설정 전이면 정상)';
    var ok = (typeof st.ok === "boolean") ? st.ok
      : !(String(st.status || "").toLowerCase() === "fail" || String(st.status || "").toLowerCase() === "failed");
    var atRaw = String(st.at || "");
    var atTxt = /^\d{4}-\d{2}-\d{2}/.test(atRaw) ? SI.ymd(atRaw.slice(0, 10)) + atRaw.slice(10) : atRaw;
    return ok
      ? '<span class="tag green">성공</span> ' + SI.esc(atTxt) + (st.mode ? ' · ' + SI.esc(st.mode) : '') + ' · 새 문서 ' + SI.num(st.added || 0) + '건 · 영상 ' + SI.num(st.added_videos || 0) + '편'
      : '<span class="tag red">실패</span> ' + SI.esc(atTxt) + (st.last_success_at || st.last_success ? ' · 마지막 성공 ' + SI.esc(String(st.last_success_at || st.last_success)) : '') + ' · ' + SI.esc(st.error || "오류 내용 없음") + ' — 이전 데이터가 그대로 표시되고 있습니다';
  }

  function monthsBetween(a, b) {
    var out = [], y = +a.slice(0, 4), m = +a.slice(5, 7), ey = +b.slice(0, 4), em = +b.slice(5, 7);
    while (y < ey || (y === ey && m <= em)) { out.push(y + "-" + String(m).padStart(2, "0")); m++; if (m > 12) { m = 1; y++; } }
    return out;
  }
  function quartersBetween(a, b) {
    var out = [], y = +a.slice(0, 4), q = Math.floor((+a.slice(5, 7) - 1) / 3) + 1, ey = +b.slice(0, 4), eq = Math.floor((+b.slice(5, 7) - 1) / 3) + 1;
    while (y < ey || (y === ey && q <= eq)) { out.push(y + "-Q" + q); q++; if (q > 4) { q = 1; y++; } }
    return out;
  }
  function endOfMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }
  function rangeOfKey(type, key) {
    var DS = SI.DATA_START(), DE = SI.DATA_END();
    if (type === "monthly") {
      var y0 = +key.slice(0, 4), m0 = +key.slice(5);
      var s = key + "-01", e = key + "-" + String(endOfMonth(y0, m0)).padStart(2, "0");
      if (e > DE) e = DE;
      return [s < DS ? DS : s, e];
    }
    if (type === "quarterly") {
      var y = +key.slice(0, 4), q = +key.slice(6), m1 = (q - 1) * 3 + 1, m2 = m1 + 2;
      var s2 = y + "-" + String(m1).padStart(2, "0") + "-01";
      var e2 = y + "-" + String(m2).padStart(2, "0") + "-" + String(endOfMonth(y, m2)).padStart(2, "0");
      if (e2 > DE) e2 = DE;
      return [s2 < DS ? DS : s2, e2];
    }
    if (type === "yearly") {
      var s3 = key + "-01-01", e3 = key + "-12-31";
      if (e3 > DE) e3 = DE;
      return [s3 < DS ? DS : s3, e3];
    }
    return [SI.state.start, SI.state.end];
  }
  function labelOf(type, key) {
    if (type === "monthly") return key.slice(0, 4) + "년 " + (+key.slice(5)) + "월";
    if (type === "quarterly") return key.slice(0, 4) + "년 " + key.slice(6) + "분기";
    if (type === "yearly") return key + "년";
    if (type === "program") return SI.progName(key) + " 사업";
    return "언론보도 리스트";
  }

  function reportKeys(type) {
    var DS = SI.DATA_START(), DE = SI.DATA_END();
    if (type === "monthly") return monthsBetween(DS, DE);
    if (type === "quarterly") return quartersBetween(DS, DE);
    if (type === "yearly") return uniqYears(DS, DE);
    if (type === "program") return (SI.R.programs || []).filter(function (p) { return SI.isMatchable(p); }).map(function (p) { return p.id; });
    return ["all"];
  }
  function uniqYears(a, b) {
    var out = [];
    for (var y = +a.slice(0, 4); y <= +b.slice(0, 4); y++) out.push(String(y));
    return out;
  }

  function model() {
    var type = SI.state.reportType;
    var keys = reportKeys(type);
    var key = SI.state.reportKey;
    if (keys.indexOf(key) < 0) { key = keys[keys.length - 1]; SI.state.reportKey = key; }
    var range = rangeOfKey(type, key);
    var s = SI.scope({ period: "custom", start: range[0], end: range[1], includeNoDate: false });
    var ext = s.ext;
    var ownSel = s.own;
    if (type === "program") {
      ext = ext.filter(function (i) { return SI.progHas(i, key); });
      ownSel = ownSel.filter(function (i) { return SI.progHas(i, key); });
    }
    if (type === "press") {                 /* 언론보도 리스트: 보도 문서만 */
      ext = ext.filter(function (i) { return i.ch === "press"; });
      ownSel = [];
    }
    var dated = ext.filter(SI.hasDate);
    var press = ext.filter(function (i) { return i.ch === "press"; });
    var issues = SI.issueStats(ext);
    var progs = SI.programStats(ext);
    var chs = SI.channelStats(ext);
    var orgsAll = SI.orgStats(ext);
    var orgs = orgsAll.filter(function (o) { return o.confirmed; });
    /* 협력 확인은 사용자가 확인한 기관 목록(사전) 기준으로 기간과 무관한 고정값이다. */
    var confirmedTotal = (SI.R.orgs || []).filter(function (o) { return o.confirmed; }).length;
    var vids = (SI.R.videos || []).filter(function (v) { return v.d >= range[0] && v.d <= range[1]; });
    var un = ext.filter(function (i) { return !i.iss; });

    var byMonth = {};
    dated.forEach(function (i) { var k = i.d.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + 1; });
    var monthKeys = monthsBetween(range[0], range[1]);
    var monthRows = monthKeys.map(function (m) { return { label: (+m.slice(5)) + "월", v: byMonth[m] || 0 }; });

    var prev = null;
    var pr = prevRangeOf(type, key, range);
    if (pr[1] >= SI.DATA_START()) {
      var prevList = SI.itemsIn(pr[0], pr[1], { own: 0 });
      if (type === "program") prevList = prevList.filter(function (i) { return SI.progHas(i, key); });
      prev = { start: pr[0] > SI.DATA_START() ? pr[0] : SI.DATA_START(), end: pr[1], n: prevList.length };
    }
    return {
      type: type, key: key, label: labelOf(type, key), range: range,
      s: Object.assign({}, s, { own: ownSel }), ext: ext, dated: dated,
      press: press, issues: issues, progs: progs, chs: chs, orgs: orgs, orgsAll: orgsAll, vids: vids, un: un,
      confirmedTotal: confirmedTotal,
      monthRows: monthRows, prev: prev, title: reportTitle(type, key)
    };
  }

  function prevRangeOf(type, key, range) {
    if (type === "monthly") {
      var y = +key.slice(0, 4), m = +key.slice(5) - 1;
      if (m < 1) { m = 12; y -= 1; }
      var mKey = y + "-" + String(m).padStart(2, "0");
      var endDay = +range[1].slice(8, 10);
      var lastDay = Math.min(endDay, endOfMonth(y, m));
      if (lastDay < endOfMonth(y, m)) {
        /* 진행 중인 달은 지난달 같은 날짜까지만 비교한다 */
        return [mKey + "-01", mKey + "-" + String(lastDay).padStart(2, "0")];
      }
      return rangeOfKey("monthly", mKey);
    }
    if (type === "quarterly") {
      var y2 = +key.slice(0, 4), q = +key.slice(6) - 1;
      if (q < 1) { q = 4; y2 -= 1; }
      return rangeOfKey("quarterly", y2 + "-Q" + q);
    }
    if (type === "yearly") return rangeOfKey("yearly", String(+key - 1));
    var len = (Date.parse(range[1]) - Date.parse(range[0])) / 86400000 + 1;
    var pe = SI.dadd(range[0], -1), ps = SI.dadd(pe, -(len - 1));
    return [ps, pe];
  }

  function reportTitle(type, key) {
    if (type === "monthly") return labelOf(type, key) + " 홍보성과 보고서";
    if (type === "quarterly") return labelOf(type, key) + " 홍보성과 보고서";
    if (type === "yearly") return labelOf(type, key) + " 홍보성과 보고서";
    if (type === "program") return SI.progName(key).replace(/\s*사업$/, "") + " 사업 온라인 언급 보고서";
    return "언론보도 리스트";
  }

  function rateText(m) {
    if (!m.prev) return "미집계 (직전 동일 기간이 수집 시작 이전)";
    if (!m.prev.n) return "미집계 (직전 기간 수집 문서 없음)";
    var r = ((m.dated.length - m.prev.n) / m.prev.n) * 100;
    var txt = (r > 0 ? "+" : "") + Math.round(r * 10) / 10 + "% (" + SI.ymd(m.prev.start) + "~" + SI.ymd(m.prev.end) + " " + SI.num(m.prev.n) + "건 대비)";
    if (m.type === "monthly" && m.range[1].slice(8, 10) < String(endOfMonth(+m.range[0].slice(0, 4), +m.range[0].slice(5, 7))).padStart(2, "0")) {
      txt += " · 진행 중인 달이라 같은 날짜까지 비교";
    }
    if (SI.META.news_coverage_start && m.prev.start < SI.META.news_coverage_start) {
      return "비교 제한 (참고 " + txt + " · 직전 기간 뉴스는 1~10월 기사가 일부만 수집됨)";
    }
    return txt;
  }

  function progTableHTML(m) {
    /* 사업별 표는 보고서 대상(사업 선택)과 무관하게 같은 기간 전체 사업을 보여 준다. */
    var sc = SI.scope({ period: "custom", start: m.range[0], end: m.range[1], includeNoDate: false });
    var rows = (SI.R.programs || []).map(function (p) {
      var ext = sc.ext.filter(function (i) { return SI.progHas(i, p.id); });
      var own = sc.own.filter(function (i) { return SI.progHas(i, p.id); });
      var nExt = sc.nodateExt.filter(function (i) { return SI.progHas(i, p.id); }).length;
      var nOwn = sc.nodateOwn.filter(function (i) { return SI.progHas(i, p.id); }).length;
      return { p: p, ext: ext.length, own: own.length, nodExt: nExt, nodOwn: nOwn, total: ext.length + own.length + nExt + nOwn };
    });
    if (!rows.length) return '<p>사업 분류가 없습니다.</p>';
    var body = rows.map(function (r) {
      var zero = r.total === 0;
      var cls = r.p.level === "mid" ? "lv2" : (r.p.level === "leaf" ? "lv3" : "lv1");
      var lvl = r.p.level === "top" ? "상위 분류" : (r.p.level === "mid" ? "영역" : "세부 사업");
      return '<tr class="' + cls + '"><td><b>' + SI.esc(r.p.name) + '</b> <span class="mini">' + lvl + '</span></td>' +
        (zero ? '<td class="num" colspan="3"><span class="zerochip">' + SI.esc(SI.zeroLabel(r.p)) + '</span></td>'
              : '<td class="num">' + SI.num(r.ext) + '</td><td class="num">' + SI.num(r.own) + '</td><td class="num">' + SI.num(r.nodExt + r.nodOwn) + ' <span class="mini">외부 ' + SI.num(r.nodExt) + ' · 자체 ' + SI.num(r.nodOwn) + '</span></td>') +
        '</tr>';
    }).join("");
    return '<div class="tbl-wrap"><table class="tbl tbl-tree"><thead><tr><th>사업</th><th class="num">기간 내 외부 언급</th><th class="num">자체 홍보</th><th class="num">기간 미확인(참고)</th></tr></thead><tbody>' +
      body +
      '<tr class="lv1 total"><td><b>전체 고유 문서</b> <span class="mini">중복 제외</span></td><td class="num"><b>' + SI.num(sc.ext.length) + '</b></td><td class="num"><b>' + SI.num(sc.own.length) + '</b></td><td class="num"><b>' + SI.num(sc.nodateExt.length + sc.nodateOwn.length) + '</b></td></tr>' +
      '</tbody></table></div>' +
      '<p style="font-size:11px;color:#666">‘수집된 언급 없음’은 전용 검색어로 검색했는데 결과가 0건, ‘미수집’은 전용 검색어로 검색하지 않은 항목입니다.</p>';
  }

  function reportHTML(m) {
    var topProgs = m.progs.filter(function (p) { return p.count > 0; });
    var pressHosts = {};
    m.press.forEach(function (i) { var h = SI.hostOf(i.l) || "(도메인 없음)"; pressHosts[h] = (pressHosts[h] || 0) + 1; });
    var hostRows = Object.keys(pressHosts).map(function (h) { return [h, pressHosts[h]]; }).sort(function (a, b) { return b[1] - a[1]; });

    return '<div class="report-shell" id="reportDoc">' +
      '<h2>' + SI.esc(m.title) + '</h2>' +
      '<div class="rep-meta"><span>조회 기간 <b>' + SI.ymd(m.range[0]) + ' ~ ' + SI.ymd(m.range[1]) + '</b></span>' +
      '<span>작성 기준일 ' + SI.ymd(SI.DATA_END()) + '</span>' +
      '<span>작성 ' + SI.esc(SI.META.org) + '</span>' +
      '<span>데이터 출처 네이버 검색·데이터랩, 유튜브</span></div>' +

      '<h3>1. 핵심 성과</h3>' +
      SI.basisHTML(["dated", "allp"], "조회 기간 안의 날짜 확인 문서") +
      '<div class="rep-kpi">' +
      '<div><div class="k">외부 언급(기간 내)</div><div class="v">' + SI.num(m.dated.length) + '<small>건</small></div></div>' +
      '<div><div class="k">언론보도</div><div class="v">' + SI.num(m.press.length) + '<small>건</small></div></div>' +
      '<div><div class="k">주요 이슈(중복 제외)</div><div class="v">' + SI.num(m.issues.length) + '<small>개</small></div></div>' +
      '<div><div class="k">유튜브 영상' + (m.type === "program" ? "(기간 전체)" : "") + '</div><div class="v">' + SI.num(m.vids.length) + '<small>편</small></div></div>' +
      '<div><div class="k">자체 홍보 문서</div><div class="v">' + SI.num(m.s.own.length) + '<small>건</small></div></div>' +
      '<div><div class="k">전월·직전 동일 기간 대비</div><div class="v" style="font-size:13px">' + SI.esc(rateText(m)) + '</div></div>' +
      '<div><div class="k">보도 매체</div><div class="v">' + SI.num(hostRows.length) + '<small>곳</small></div></div>' +
      '<div><div class="k">함께 언급 기관(협력 확인 ' + SI.num(m.confirmedTotal) + '곳)</div><div class="v">' + SI.num(m.orgsAll.length) + '<small>곳</small></div></div>' +
      '</div>' +
      '<p>※ 위 수치는 제목·요약에 ‘밀알문화예술센터’·‘밀알복지재단 문화예술센터’ 또는 ‘브릿지온’이 직접 나오는 <b>수집 문서 중 조회 기간 안의 날짜가 확인된 문서</b> 기준입니다. 날짜가 없는 문서(웹문서·카페글)는 기간을 판정할 수 없어 대표 숫자에서 빼고 ‘기간 미확인(참고)’으로 따로 적습니다' +
      (m.s.nodateExt.length ? ' (수집된 기간 미확인 문서 외부 ' + SI.num(m.s.nodateExt.length) + '건 · 자체 ' + SI.num(m.s.nodateOwn.length) + '건)' : '') + '. ' +
      '자체 홍보 비율 <b>' + SI.pct(m.s.own.length, m.ext.length + m.s.own.length) + '</b>의 분모는 <b>외부 언급 ' + SI.num(m.ext.length) + ' + 자체 홍보 ' + SI.num(m.s.own.length) + ' = ' + SI.num(m.ext.length + m.s.own.length) + '건</b>입니다. ' +
      '<b>주요 이슈 ' + SI.num(m.issues.length) + '개</b>는 위 조회 기간의 문서만 센 값이라, 첫 화면·언론보도 화면의 이슈 수(조회 기간 전체·보도 문서 기준)와 다릅니다.</p>' +

      '<h3>2. 사업별 온라인 언급</h3>' +
      SI.basisHTML(["dated", "allp", "multi"], "상위·영역은 하위 세부 사업 문서의 고유 문서 합집합") +
      '<p style="font-size:11px;color:#666;margin:0 0 6px">※ <b>이 숫자는 온라인 언급량이며 사업 실적이 아닙니다.</b> 상위 분류·영역 숫자는 하위 세부 사업 문서를 고유 문서 기준으로 합친 값입니다.</p>' +
      progTableHTML(m) +

      '<h3>3. 주요 그래프</h3>' +
      '<div class="rep-fig rep-break"><div class="cap">월별 외부 언급<span>단위: 건 · 날짜 있는 문서만</span></div>' +
      SI.basisHTML(["dated", "allp", "unique"], "기간 미확인 문서 제외") + '<div class="chart" id="repMonthly"></div></div>' +
      '<div class="rep-fig rep-break"><div class="cap">사업별 언급량<span>고유 문서 기준 · 복수 태그</span></div>' +
      SI.basisHTML(["dated", "allp", "multi"], "한 문서가 여러 사업에 함께 셀 수 있음") + '<div id="repProgBars"></div></div>' +
      '<div class="rep-fig rep-break"><div class="cap">출처 비중<span>외부 언급 ' + SI.num(m.ext.length) + '건</span></div>' +
      SI.basisHTML(["dated", "allp", "unique"], "외부 언급 문서만") + '<div id="repSrcBars"></div></div>' +

      '<h3>4. 언론보도 현황</h3>' +
      SI.basisHTML(["dated", "allp", "unique"], "기사 1건 = 문서 1건 · 보도 매체는 원문 도메인 기준") +
      '<p>기간 내 언론보도 <b>' + SI.num(m.press.length) + '건</b>, 보도 매체 <b>' + SI.num(hostRows.length) + '곳</b>입니다.</p>' +
      (hostRows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>매체</th><th class="num">건수</th></tr></thead><tbody>' +
        hostRows.slice(0, 8).map(function (r) { return '<tr><td>' + SI.esc(r[0]) + '</td><td class="num">' + SI.num(r[1]) + '</td></tr>'; }).join("") + '</tbody></table></div>' : '<p>기간 내 언론보도가 없습니다.</p>') +
      (m.press.length ? '<p style="font-weight:700;font-size:11.5px;margin:10px 0 4px">주요 보도</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>제목</th><th>매체</th><th>게시일</th></tr></thead><tbody>' +
        m.press.slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); }).slice(0, 10).
          map(function (i) { return '<tr><td>' + SI.esc(SI.titleOf(i)) + '</td><td>' + SI.esc(SI.mediaLabel(SI.hostOf(i.l))) + '</td><td>' + (SI.hasDate(i) ? SI.ymd(i.d) : "기간 미확인") + '</td></tr>'; }).join("") +
        '</tbody></table></div>' : '') +

      '<h3>5. 주요 이슈</h3>' +
      SI.basisHTML(["dated", "allp", "issue"], "같은 행사는 여러 매체에 보도돼도 1개") +
      (m.issues.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>이슈</th><th class="num">문서</th><th class="num">기간 내</th><th class="hide-narrow">대표 원문</th></tr></thead><tbody>' +
        m.issues.slice(0, 10).map(function (x) {
          var pick = SI.repDocPick(x.items, x.name), rep = pick.item || x.items[0];
          var repT = SI.esc(SI.clampText(SI.titleOf(rep), 70));
          return '<tr><td>' + SI.esc(x.name) + '<div class="show-narrow mini">' + SI.repRelatedBadge(pick) + repT + '</div></td><td class="num">' + SI.num(x.count) + '</td><td class="num">' + SI.num(x.dated) + '</td><td class="hide-narrow" style="font-size:10.5px">' + SI.repRelatedBadge(pick) + repT + '</td></tr>';
        }).join("") +
        (m.un.length ? '<tr><td><b>미분류(외부 언급)</b><div class="show-narrow mini">이슈가 확정되지 않은 문서</div></td><td class="num">' + SI.num(m.un.length) + '</td><td class="num">' + SI.num(m.un.length) + '</td><td class="hide-narrow" style="font-size:10.5px">이슈가 확정되지 않은 문서 ' + SI.num(m.un.length) + '건</td></tr>' : "") +
        '</tbody></table></div>' : '<p>기간 내 이슈로 묶인 문서가 없습니다.</p>') +
      (m.un.length ? '<p style="font-size:11px;color:#666"><b>외부 언급 중 미분류 ' + SI.num(m.un.length) + '건</b>은 어느 이슈에도 묶이지 않은 문서입니다. 제목·날짜·링크는 아래 CSV·엑셀의 ‘미분류’ 목록에 담깁니다.</p>' : "") +

      '<h3>6. 데이터 출처 및 집계 기준</h3>' +
      '<ul style="font-size:11.5px;line-height:1.75;padding-left:18px;margin:4px 0">' +
      '<li>데이터 출처: 네이버 검색(블로그·뉴스·카페·웹문서), 네이버 데이터랩 검색어 트렌드, 유튜브 통계.</li>' +
      '<li>대표 숫자: 조회 기간 안의 <b>날짜가 확인된 문서</b>만 셉니다. 날짜 없는 문서는 ‘기간 미확인(참고)’으로 따로 적고 합계에 넣지 않습니다.</li>' +
      '<li>외부 언급: 제목·요약에 ‘밀알문화예술센터’·‘밀알복지재단 문화예술센터’ 또는 ‘브릿지온’이 직접 나오는 문서. 재단 홈페이지·공식 블로그·자체 유튜브·재단 운영 카페는 자체 홍보로 분류해 제외.</li>' +
      '<li>자체 홍보 비율의 분모: ‘외부 언급 + 자체 홍보’. 두 값을 더한 건수를 분모로 셉니다.</li>' +
      '<li>제외: 전남·평안·의정부 등 다른 지역 ‘밀알’ 법인, 굿윌스토어, 센터·브릿지온과 무관한 문서. 하나카드 일반 카드 상품·이벤트 기사, 하나은행·하나금융그룹 일반 기사, 재단의 일반 해외구호·아동결연(말라위 등)은 넣지 않습니다.</li>' +
      '<li>사업: 상위 분류 → 영역 → 세부 사업 계층입니다. 문서에는 세부 사업 태그만 붙고, 상위·영역 숫자는 하위 세부 사업 문서의 합집합(고유 문서)이라 두 번 세지 않습니다.</li>' +
      '<li>수집 상태: ‘수집된 언급 없음’은 전용 검색어로 검색했는데 결과가 0건, ‘미수집’은 전용 검색어로 검색하지 않은 항목입니다. 두 표기는 사업 성과 판단이 아닙니다.</li>' +
      '<li>이 보고서의 사업별 숫자는 <b>온라인 언급량</b>이며 사업 실적이 아닙니다.</li>' +
      '<li>기관: 기업·기관 사전에 이름이 나온 문서를 ‘함께 언급’으로 셉니다. ‘협력 확인’은 사용자가 직접 확인한 기관만 표시하며(현재 ' + SI.num(m.confirmedTotal) + '곳 · 이 기간 언급 ' + SI.num(m.orgs.length) + '곳), 협약·후원 같은 표현만으로 확정하지 않습니다.</li>' +
      '<li>이슈: 행사·사안 단위로 묶고, 어느 이슈에도 묶이지 않은 문서는 ‘미분류’로 따로 셉니다.</li>' +
      '<li>유튜브: 외부 언급 또는 센터 관련 자체 채널 영상만 셉니다. 센터와 무관한 영상은 제외.</li>' +
      '<li>중복: 원문 주소 기준 중복 제거. 같은 행사를 여러 매체가 다룬 경우 이슈는 1개로 묶고 문서는 각각 셈.</li>' +
      '<li>수집 한계: 검색어당 최대 1,000건까지만 수집되어 전체 언급량이 아닌 표본입니다. 1~10월 기사는 일부만 수집되어 그 이전 보도가 빠져 있을 수 있습니다.</li>' +
      '<li>인스타그램: 공식 계정 <b>@miral_official_</b> 게시물을 별도 채널 ‘자체 홍보(인스타그램)’로 셀니다. 2026-12-16 로그인 세션으로 <b>2026-01-01~12-15 전체 게시물 185건</b>을 빠짐없이 확인했고, 그중 센터·브릿지온 관련 <b>36건</b>만 반영했습니다(재단 공통 캠페인·사연·이벤트·수어톡톡은 제외). 게시일은 게시물 주소를 풀어 한국 시간으로 환산했습니다(이미지 대체 설명의 날짜는 미국 시간대 기준이라 하루 앞당겨 표시됩니다).</li>' +
      '<li>수집 방식: 수동 수집(자동 수집은 아직 미실행). 데이터 기준일 ' + SI.ymd(SI.META.data_updated) + '.</li>' +
      '</ul>' +
      '<div class="rep-sign"><span>작성자: ________________</span><span>확인: ________________</span><span>작성일: ' + SI.ymd(SI.DATA_END()) + '</span></div>' +
      '</div>';
  }

  /* 언론보도 리스트: 요약 보고서 대신 실제 보도 목록을 보여 준다. */
  function pressListHTML(m) {
    var sorted = m.press.slice().sort(function (a, b) { return (b.d || "").localeCompare(a.d || ""); });
    var groups = SI.titleGroups(sorted);
    var hosts = {}, un = 0, dupN = 0;
    sorted.forEach(function (i) { var h = SI.hostOf(i.l) || "(도메인 없음)"; hosts[h] = 1; if (!i.iss) un++; });
    groups.forEach(function (g) { if (g.items.length > 1) dupN += g.items.length - 1; });
    return '<div class="report-shell" id="reportDoc">' +
      '<h2>' + SI.esc(m.title) + '</h2>' +
      '<div class="rep-meta"><span>조회 기간 <b>' + SI.ymd(m.range[0]) + ' ~ ' + SI.ymd(m.range[1]) + '</b></span>' +
      '<span>보도 <b>' + SI.num(sorted.length) + '건</b></span>' +
      '<span>매체 <b>' + SI.num(Object.keys(hosts).length) + '곳</b></span>' +
      (dupN ? '<span>같은 제목 중복 <b>' + SI.num(dupN) + '건</b>은 한 줄로 묶음</span>' : '') +
      '<span>작성 ' + SI.esc(SI.META.org) + '</span></div>' +
      SI.basisHTML(["dated", "allp", "unique"], "기사 1건 = 문서 1건 · 같은 제목 연속 중복은 한 줄로 묶어 표시") +
      (sorted.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>게시일</th><th>매체</th><th>제목</th><th>이슈</th><th class="hide-narrow">사업</th></tr></thead><tbody>' +
        groups.map(function (g) {
          var i = g.items[0], h = SI.hostOf(i.l);
          return '<tr><td class="nowrap">' + (SI.hasDate(i) ? SI.ymd(i.d) : "기간 미확인") + '</td>' +
            '<td class="nowrap"><b>' + SI.esc(SI.mediaLabel(h)) + '</b>' + (SI.outletName(h) ? '<div class="mini">' + SI.esc(h) + '</div>' : '') + '</td>' +
            '<td class="t"><a href="' + SI.esc(i.l) + '" target="_blank" rel="noopener noreferrer">' + SI.esc(SI.titleOf(i)) + '</a>' +
            (g.items.length > 1 ? ' <span class="mini">같은 제목 ' + SI.num(g.items.length) + '건</span>' : '') + '</td>' +
            '<td>' + SI.esc(i.iss || "미분류") + '</td>' +
            '<td class="hide-narrow mini">' + (i.prog || []).map(SI.progName).join(" · ") + '</td></tr>';
        }).join("") + '</tbody></table></div>' : '<p>기간 내 언론보도가 없습니다.</p>') +
      '<p style="font-size:11px;color:#666">※ 어느 이슈에도 묶이지 않은 보도 <b>' + SI.num(un) + '건</b>은 이슈 열에 ‘미분류’로 표시됩니다. 같은 제목이 여러 주소로 중복 수집된 경우 한 줄로 묶고 ‘같은 제목 N건’으로 적었습니다(보도 건수에는 그대로 포함). 수집 한계로 1~10월 기사는 일부만 들어 있을 수 있습니다.</p>' +
      '</div>';
  }

  function reportCSV(m) {
    var rows = [["구분", "항목", "값"]];
    rows.push(["기간", "조회 기간", SI.ymd(m.range[0]) + "~" + SI.ymd(m.range[1])]);
    rows.push(["핵심성과", "외부 언급(기간 내)", m.dated.length]);
    rows.push(["핵심성과", "언론보도", m.press.length]);
    rows.push(["핵심성과", "주요 이슈(중복 제외)", m.issues.length]);
    rows.push(["핵심성과", "유튜브 영상", m.vids.length]);
    rows.push(["핵심성과", "자체 홍보 문서", m.s.own.length]);
    rows.push(["핵심성과", "직전 동일 기간 대비", rateText(m)]);
    rows.push(["핵심성과", "함께 언급 기관", m.orgsAll.length]);
    rows.push(["핵심성과", "협력 확인 기관(사용자 확인)", m.confirmedTotal]);
    rows.push([]);
    rows.push(["사업별", "사업", "기간 내 외부 언급", "자체 홍보", "기간 미확인(참고)"]);
    (SI.R.programs || []).forEach(function (p) {
      var sc2 = SI.scope({ period: "custom", start: m.range[0], end: m.range[1], includeNoDate: false });
      var e = sc2.ext.filter(function (i) { return SI.progHas(i, p.id); }).length;
      var o = sc2.own.filter(function (i) { return SI.progHas(i, p.id); }).length;
      var ne = sc2.nodateExt.filter(function (i) { return SI.progHas(i, p.id); }).length;
      var no = sc2.nodateOwn.filter(function (i) { return SI.progHas(i, p.id); }).length;
      rows.push(["사업별", p.name, (e + o + ne + no) ? e : SI.zeroLabel(p), (e + o + ne + no) ? o : "", (e + o + ne + no) ? ne + no : ""]);
    });
    rows.push([]);
    rows.push(["이슈", "이슈", "문서", "기간 내"]);
    m.issues.forEach(function (x) { rows.push(["이슈", x.name, x.count, x.dated]); });
    if (m.un.length) rows.push(["이슈", "외부 언급 미분류", m.un.length, m.un.length]);
    rows.push([]);
    rows.push(["외부 언급 미분류", "제목", "게시일", "매체", "링크"]);
    m.un.forEach(function (i) { rows.push(["외부 언급 미분류", i.t, SI.hasDate(i) ? i.d : "날짜 없음", SI.hostOf(i.l), i.l]); });
    rows.push([]);
    rows.push(["언론보도", "제목", "매체", "게시일", "링크"]);
    m.press.forEach(function (i) { rows.push(["언론보도", i.t, SI.hostOf(i.l), SI.hasDate(i) ? i.d : "날짜 없음", i.l]); });
    return SI.toCSV(rows);
  }

  function reportXls(m) {
    var blocks = [];
    blocks.push({ caption: m.title + " — 핵심 성과", head: ["항목", "값"], rows: [
      ["조회 기간", SI.ymd(m.range[0]) + "~" + SI.ymd(m.range[1])],
      ["외부 언급(기간 내)", m.dated.length], ["언론보도", m.press.length],
      ["주요 이슈(중복 제외)", m.issues.length], ["유튜브 영상", m.vids.length],
      ["자체 홍보 문서", m.s.own.length], ["직전 동일 기간 대비", rateText(m)],
      ["함께 언급 기관", m.orgsAll.length], ["협력 확인 기관(사용자 확인)", m.confirmedTotal]
    ] });
    blocks.push({ caption: "사업별 온라인 언급", head: ["사업", "기간 내 외부 언급", "자체 홍보", "기간 미확인(참고)"], rows:
      (SI.R.programs || []).map(function (p) {
        var sc3 = SI.scope({ period: "custom", start: m.range[0], end: m.range[1], includeNoDate: false });
        var e = sc3.ext.filter(function (i) { return SI.progHas(i, p.id); }).length;
        var o = sc3.own.filter(function (i) { return SI.progHas(i, p.id); }).length;
        var ne = sc3.nodateExt.filter(function (i) { return SI.progHas(i, p.id); }).length;
        var no = sc3.nodateOwn.filter(function (i) { return SI.progHas(i, p.id); }).length;
        return (e + o + ne + no) ? [p.name, e, o, ne + no] : [p.name, SI.zeroLabel(p), "", ""];
      }) });
    var issueRows = m.issues.map(function (x) { return [x.name, x.count, x.dated]; });
    if (m.un.length) issueRows.push(["외부 언급 미분류", m.un.length, m.un.length]);
    blocks.push({ caption: "주요 이슈", head: ["이슈", "문서", "기간 내"], rows: issueRows });
    if (m.un.length) blocks.push({ caption: "외부 언급 중 미분류 목록", head: ["제목", "게시일", "매체", "링크"],
      rows: m.un.map(function (i) { return [i.t, SI.hasDate(i) ? i.d : "날짜 없음", SI.hostOf(i.l), i.l]; }) });
    blocks.push({ caption: "언론보도", head: ["제목", "매체", "게시일", "링크"], rows: m.press.map(function (i) { return [i.t, SI.hostOf(i.l), SI.hasDate(i) ? i.d : "날짜 없음", i.l]; }) });
    if (m.type === "press") {
      blocks.push({ caption: "언론보도 리스트(전체)", head: ["게시일", "매체", "제목", "이슈", "링크"], rows: m.press.map(function (i) { return [SI.hasDate(i) ? i.d : "날짜 없음", SI.hostOf(i.l), i.t, i.iss || "", i.l]; }) });
    }
    SI.exportXls("밀알문화예술센터_" + m.title.replace(/\s+/g, "_") + "_" + m.range[0].replace(/-/g, "") + "-" + m.range[1].replace(/-/g, ""), blocks);
  }

  function drawReportCharts(m) {
    var mo = $("#repMonthly");
    if (mo) SI.drawBars(mo, m.monthRows.map(function (r) { return { label: r.label, vals: [{ name: "외부 언급", v: r.v, color: SI.COLORS.ext }] }; }), { height: 200, aria: "월별 외부 언급" });
    var pb = $("#repProgBars");
    if (pb) {
      var rows = m.progs.filter(function (p) { return p.count > 0; }).map(function (p) { return { label: p.name, v: p.count, cls: p.id === "exhibit" ? "alt" : "" }; });
      pb.innerHTML = rows.length ? SI.hbars(rows, { rank: true, denom: m.ext.length }) : SI.empty("기간 내 사업 태그 문서가 없습니다.");
    }
    var sb = $("#repSrcBars");
    if (sb) {
      var srows = Object.keys(SI.META.source_labels || {}).map(function (k) {
        return { name: SI.srcName(k), v: m.ext.filter(function (i) { return i.src === k; }).length, color: SI.SRC_COLOR[k] || SI.COLORS.webkr };
      }).filter(function (r) { return r.v; }).sort(function (a, b) { return b.v - a.v; });
      sb.innerHTML = srows.length ? SI.donutChart(srows, { center: "외부 언급" }) : SI.empty("출처별 문서가 없습니다.");
    }
  }

  function renderReport() {
    var root = SI.viewRoot();
    var type = SI.state.reportType;
    var keys = reportKeys(type);
    var key = keys.indexOf(SI.state.reportKey) >= 0 ? SI.state.reportKey : keys[keys.length - 1];
    SI.state.reportKey = key;
    var m = model();

    root.innerHTML =
      '<div class="card no-print"><div class="card-hd"><h2><span class="sq"></span>보고서 만들기</h2>' +
      '<span class="hint">내부 업무보고·후원사 결과보고용 · A4 인쇄 최적화</span></div>' +
      '<div class="toolbar">' +
      '<div class="seg" id="repType">' +
      '<button data-rt="monthly" class="' + (type === "monthly" ? "on" : "") + '">월간</button>' +
      '<button data-rt="quarterly" class="' + (type === "quarterly" ? "on" : "") + '">분기별</button>' +
      '<button data-rt="yearly" class="' + (type === "yearly" ? "on" : "") + '">연간</button>' +
      '<button data-rt="program" class="' + (type === "program" ? "on" : "") + '">사업별</button>' +
      '<button data-rt="press" class="' + (type === "press" ? "on" : "") + '">언론보도 리스트</button>' +
      '</div>' +
      '<select id="repKey" class="btn" style="padding:7px 10px" aria-label="보고서 대상">' +
      keys.map(function (k) { return '<option value="' + SI.esc(k) + '"' + (k === key ? " selected" : "") + '>' + SI.esc(type === "program" ? SI.progName(k) : (type === "press" ? "현재 조회 기간" : k)) + '</option>'; }).join("") +
      '</select>' +
      '<span class="spacer"></span>' +
      '<span class="dl-label">내려받기</span>' +
      '<button class="btn" type="button" id="btnRepCsv" title="보고서 요약·표를 CSV(UTF-8 BOM)로 내려받습니다">CSV</button>' +
      '<button class="btn" type="button" id="btnRepXls" title="표를 엑셀에서 바로 여는 .xls로 내려받습니다">엑셀(.xls)</button>' +
      '<button class="btn pri" type="button" id="btnRepPrint" title="인쇄 대화상자에서 ‘PDF로 저장’을 고르면 A4 PDF가 만들어집니다">PDF로 저장(인쇄)</button>' +
      '</div>' +
      '<p class="note">※ <b>내려받기 파일은 위에서 고른 보고서(월간·분기·연간·사업별)와 대상 기간에 맞춰 만들어집니다.</b> ' +
      '사업별·언론보도 리스트는 위 기간 필터의 조회 기간을 그대로 사용하고, 월간·분기·연간은 고른 기간으로 다시 집계합니다. ' +
      'PDF는 인쇄 대화상자에서 ‘PDF로 저장’을 고르면 A4로 만들어집니다(사이드바·버튼은 인쇄에서 빠집니다). ' +
      'CSV·엑셀은 UTF-8 BOM을 넣어 한글 엑셀에서 글자가 깨지지 않습니다.</p></div>' +
      '<div id="reportArea">' + (type === "press" ? pressListHTML(m) : reportHTML(m)) + '</div>';

    if (type !== "press") drawReportCharts(m);

    $$("#repType button").forEach(function (b) {
      b.addEventListener("click", function () {
        SI.state.reportType = b.getAttribute("data-rt");
        SI.state.reportKey = "";
        renderReport();
      });
    });
    var sel = $("#repKey");
    if (sel) sel.addEventListener("change", function () { SI.state.reportKey = sel.value; renderReport(); });
    $("#btnRepCsv").addEventListener("click", function () {
      SI.download("밀알문화예술센터_" + m.title.replace(/\s+/g, "_") + "_" + m.range[0].replace(/-/g, "") + "-" + m.range[1].replace(/-/g, "") + ".csv", reportCSV(m), "text/csv;charset=utf-8;");
    });
    $("#btnRepXls").addEventListener("click", function () { reportXls(m); });
    $("#btnRepPrint").addEventListener("click", function () {
      document.body.classList.add("print-report");
      window.print();
    });
  }

  /* ───────────── ⑨ 데이터 관리 ───────────── */
  function renderData() {
    var root = SI.viewRoot();
    var C = SI.R.collection || {};
    var auto = SI.META.auto_update || {};
    var rules = SI.R.rules || {};
    var progs = SI.R.programs || [];
    var chOrder = SI.R.channel_order || [];
    var chLabels = SI.META.channel_labels || {};
    var chRules = SI.META.channel_rules || {};
    var ps = C.per_source || {};
    var cov = (C.coverage || []).slice();
    var limits = C.limits || [];
    var ci = SI.collectInfo ? SI.collectInfo() : {};
    var de = C.date_extraction || {};
    var nc = C.news_coverage || {};
    var audit = C.program_audit || [];
    var cls = C.classification || {};
    var pressSum = C.press_summary || {};

    /* 날짜 확인 성과 카드 */
    function dateCard() {
      if (!de.target) return '';
      var ev = de.by_evidence || {};
      var fr = de.fail_reason || {};
      return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>기간 미확인 문서 날짜 확인</h2>' +
        '<span class="hint">제목·요약 → 실제 페이지의 발행일 정보 순서로 확인</span></div>' +
        '<div class="grid g4" style="margin-bottom:12px">' +
        SI.kpiCard({ k: "날짜 확인 성공률", v: SI.num(de.rate) + "<small>%</small>", b: "대상 " + SI.num(de.target) + "건 중 " + SI.num(de.success) + "건", go: "" }) +
        SI.kpiCard({ k: "2026년 기간에 편입", v: SI.num(de.in_range_added) + "<small>건</small>", b: "대표 숫자에 새로 들어간 문서", go: "" }) +
        SI.kpiCard({ k: "기간 외로 분류", v: SI.num(de.out_of_range) + "<small>건</small>", b: "과거 연도(2012~2025) 문서를 데이터에서 뺌", go: "" }) +
        SI.kpiCard({ k: "남은 기간 미확인(참고)", v: SI.num(de.still_unknown) + "<small>건</small>", b: "대표 숫자에 넣지 않음", go: "" }) +
        '</div>' +
        '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>항목</th><th class="num">건수</th><th>설명</th></tr></thead><tbody>' +
        '<tr><td>확인 대상(기간 미확인 문서)</td><td class="num">' + SI.num(de.target) + '</td><td class="mini">웹문서·카페글 등 날짜 필드가 없는 문서</td></tr>' +
        '<tr><td>제목·요약의 날짜 표기로 확인</td><td class="num">' + SI.num(ev.text || 0) + '</td><td class="mini">2026.03.27 · 2026-03-27 · 2026년 3월 27일 형식</td></tr>' +
        '<tr><td>페이지 발행일 정보로 확인</td><td class="num">' + SI.num(ev.meta || 0) + '</td><td class="mini">발행·수정 시각 표기(페이지 정보)</td></tr>' +
        '<tr><td>본문 날짜 표기로 확인</td><td class="num">' + SI.num(ev.label || 0) + '</td><td class="mini">‘입력·등록·작성 2026.03.27’ 같은 표기</td></tr>' +
        '<tr><td>연·월만 확인(기간 판정용)</td><td class="num">' + SI.num(ev.month || 0) + '</td><td class="mini">예: ‘2017년 8월 주요 일정’ → 2026년 아님을 확인해 기간 외로 분류</td></tr>' +
        '<tr><td><b>실패</b>(끝내 확인하지 못함)</td><td class="num">' + SI.num(de.still_unknown) + '</td><td class="mini">' +
        Object.keys(fr).map(function (k) { return SI.esc(k) + ' ' + SI.num(fr[k]) + '건'; }).join(' · ') + '</td></tr>' +
        '</tbody></table></div>' +
        '<p class="note">※ <b>성공 ' + SI.num(de.success) + '건(' + SI.num(de.rate) + '%) · 실패 ' + SI.num(de.still_unknown) + '건</b> — 대상 ' + SI.num(de.target) + '건 가운데 ' + SI.num(de.success) + '건의 날짜를 찾았습니다(성공 중 ' + SI.num(de.in_range_added) + '건은 2026년 기간에 편입, ' + SI.num(de.out_of_range) + '건은 과거 연도로 기간 외 분류). ' + SI.esc(de.note || '') + ' 확인에 쓴 페이지는 ' + SI.num(de.pages_requested) + '개입니다. ' +
        '날짜를 찾지 못한 문서는 대표 수치에서 빼고 화면마다 ‘기간 미확인(참고)’로 따로 표시합니다.</p>' +
        ((de.samples || []).length ? '<div class="subhead">확인된 문서 예시</div><ul class="find">' +
          de.samples.map(function (x) { return '<li><b>' + SI.esc(SI.ymd(x.d)) + '</b> ' + SI.esc(SI.titleOf(x)) + ' <a href="' + SI.esc(x.l) + '" target="_blank" rel="noopener noreferrer">원문</a></li>'; }).join('') +
          '</ul>' : '') + '</div>';
    }

    /* 뉴스 수집 범위 카드 */
    function newsCard() {
      var ms = nc.months || [];
      if (!ms.length) return '';
      return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>뉴스 수집 범위</h2>' +
        '<span class="hint">월별 검색 보완 결과 · 사실대로 표시</span></div>' +
        '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>월</th><th class="num">월별 검색으로 받은 기사</th><th class="num">새로 넣은 문서</th><th class="num">기간 내 보도(문서)</th><th>비고</th></tr></thead><tbody>' +
        ms.map(function (m) {
          return '<tr><td><b>' + m.month.slice(0, 4) + '.' + m.month.slice(5) + '</b></td><td class="num">' + SI.num(m.collected) + '</td>' +
            '<td class="num">' + SI.num(m.added) + '</td><td class="num">' + SI.num(m.in_dataset) + '</td><td class="mini">' + SI.esc(m.note) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="note warn">※ 뉴스는 한 번에 1,000건까지만 받을 수 있고 기간을 직접 지정할 수 없어서, 결과가 많은 검색어는 최근 1~2개월치만 받게 됩니다. 이를 보완하려고 뉴스 검색 화면의 기간 필터로 2026년 1~10월을 월별로 나누어 다시 검색했습니다(11~12월은 이미 받은 범위와 겹쳐 따로 검색하지 않았습니다).</p>' +
        '<p class="note">※ ' + SI.esc(nc.note || '') + '</p>' +
        '<details class="devnote"><summary>관리자용 — 수집 방법 상세</summary>' +
        '<p class="note" style="margin:6px 0 0">' + SI.esc(nc.method || '') + '</p>' +
        '<p class="note" style="margin:4px 0 0">확인: ' + SI.esc(nc.api_limit || '') + '</p></details></div>';
    }

    /* 사업별 검색 키워드·매칭 카드 — 분류 규칙(정규식)은 기본 화면에서 숨기고 ‘관리자용’ 접기 안에 둔다. */
    function auditCard() {
      if (!audit.length) return '';
      return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>사업별 검색어·매칭 점검</h2>' +
        '<span class="hint">0건 사업이 실제 0건인지 확인</span></div>' +
        '<div class="tbl-wrap"><table class="tbl tbl-fit cardify"><thead><tr><th>사업</th><th class="num">매칭 문서</th><th>최근 매칭 문서 예시</th><th>진단</th></tr></thead><tbody>' +
        audit.map(function (a) {
          return '<tr><td><b>' + SI.esc(a.name) + '</b><div class="mini">' + SI.num(a.dated) + '건 날짜 확인 · ' + SI.num(a.nodate) + '건 기간 미확인</div></td>' +
            '<td class="num">' + SI.num(a.count) + '</td>' +
            '<td class="t">' + (a.latest ? '<a href="' + SI.esc(a.latest.l) + '" target="_blank" rel="noopener noreferrer">' + SI.esc(SI.titleOf(a.latest)) + '</a><div class="mini">' + SI.esc(SI.ymd(a.latest.d)) + '</div>' : '<span class="mini">없음</span>') + '</td>' +
            '<td class="mini">' + (a.note ? SI.esc(a.note) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="note">※ 사업을 가려내는 말(검색어·분류 키워드)이 제목·요약에 나오는지로 문서를 묶습니다. 0건인 사업은 키워드가 아니라 <b>수집된 문서 자체가 없거나(검색 결과 0) 기간 밖 문서</b>여서 0건입니다. ' +
        '검색어를 바꾸면 다음 수집부터 적용됩니다.</p>' +
        '<details class="devnote"><summary>관리자용 — 사업별 검색어·분류 규칙 보기</summary>' +
        '<div class="tbl-wrap" style="margin-top:6px"><table class="tbl cardify"><thead><tr><th>사업</th><th>검색어·분류 규칙</th></tr></thead><tbody>' +
        audit.map(function (a) {
          var kw = (a.keywords || []).join(' · ') || '—';
          return '<tr><td><b>' + SI.esc(a.name) + '</b></td><td style="font-size:11px;color:var(--muted)"><code>' + SI.esc(kw) + '</code></td></tr>';
        }).join('') + '</tbody></table></div></details></div>';
    }

    /* 분류 개선 전후 카드 */
    function clsCard() {
      if (!cls.reviewed) return '';
      return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>미분류 문서 정리 (개선 전후)</h2>' +
        '<span class="hint">기간 내 외부 언급 문서 기준</span></div>' +
        '<div class="grid g3" style="margin-bottom:10px">' +
        SI.kpiCard({ k: "개선 전 미분류", v: SI.num(cls.unclassified_before) + "<small>건</small>", b: "전수 검토(제목·요약)", go: "" }) +
        SI.kpiCard({ k: "규칙 개선 후", v: SI.num(cls.unclassified_rule_only) + "<small>건</small>", b: "이슈 규칙 12개 추가 적용(같은 문서 기준)", go: "" }) +
        SI.kpiCard({ k: "현재 미분류", v: SI.num(cls.unclassified_after) + "<small>건</small>", b: "날짜 확인·뉴스 보완으로 문서가 늘어난 뒤 기준", go: "" }) +
        '</div>' +
        '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>새로 만든 이슈</th><th class="num">현재 문서</th></tr></thead><tbody>' +
        (cls.new_issues || []).map(function (x) {
          return '<tr><td><b>' + SI.esc(x.name) + '</b></td>' +
            '<td class="num">' + SI.num((cls.issue_doc_counts || {})[x.name] || 0) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="note">※ 언론보도 미분류는 ' + SI.num(cls.press_unclassified_before) + '건 → ' + SI.num(cls.press_unclassified_after) + '건으로 줄었습니다. ' +
        '남은 미분류는 사업과 무관한 일반 기사(재단 다른 사업·타 기관 행사)이거나 어느 행사인지 제목만으로 정할 수 없는 문서입니다.</p>' +
        '<details class="devnote"><summary>관리자용 — 새로 만든 이슈의 분류 규칙 보기</summary>' +
        '<div class="tbl-wrap" style="margin-top:6px"><table class="tbl cardify"><thead><tr><th>이슈</th><th>분류 규칙</th></tr></thead><tbody>' +
        (cls.new_issues || []).map(function (x) {
          return '<tr><td><b>' + SI.esc(x.name) + '</b></td><td style="font-size:11px;color:var(--muted)"><code>' + SI.esc(x.rule) + '</code></td></tr>';
        }).join('') + '</tbody></table></div></details></div>';
    }

    /* 문서 분류 점검 검색: 결과 영역만 갈아 끼운다(입력창은 다시 그리지 않아 한글 조합이 끊기지 않는다). */
    function dataResultsHTML() {
      var qq = SI.state.dataQ.trim().toLowerCase();
      if (!qq) return '<p class="note">문서 제목이나 요약 일부를 넣으면 그 문서에 붙은 사업·채널 태그를 볼 수 있습니다. 분류가 틀렸다면 아래 절차로 규칙을 고쳐 주세요.</p>';
      var list = SI.ITEMS.filter(function (i) {
        return (i.t + " " + i.n).toLowerCase().indexOf(qq) >= 0;
      }).slice(0, 30);
      if (!list.length) return SI.empty("검색어와 맞는 문서가 없습니다.");
      return '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>문서</th><th>사업 태그</th><th>채널</th><th>게시일</th></tr></thead><tbody>' +
        list.map(function (i) {
          return '<tr><td class="t"><a href="' + SI.esc(i.l) + '" target="_blank" rel="noopener noreferrer">' + SI.esc(SI.titleOf(i)) + '</a></td>' +
            '<td>' + (i.prog || []).map(function (p) { return '<span class="tag outline">' + SI.esc(SI.progName(p)) + '</span>'; }).join(" ") + '</td>' +
            '<td>' + SI.tagChannel(i.ch) + '</td><td class="nowrap">' + (SI.hasDate(i) ? SI.ymd(i.d) : "기간 미확인") + '</td></tr>';
        }).join("") + '</tbody></table></div>';
    }

    /* 지표 설계: 산식·데이터 출처 카드 */
    function metricsCard() {
      var rc = SI.R.reactions || {}, tn = SI.R.tone || {}, cp = SI.R.comparisons || {}, pr = SI.R.promo || {};
      var yt = rc.youtube || {}, bl = rc.blog || {}, mw = rc.media_weights || {};
      var ty = cp.trend_yoy || {}, ew = cp.event_windows || {}, pmon = cp.press_monthly || {};
      function row(no, name, formula, source, coverage) {
        return '<tr><td><b>' + no + '</b><div class="mini">' + SI.esc(name) + '</div></td><td style="font-size:11.5px">' + formula + '</td><td style="font-size:11.5px;color:var(--muted)">' + source + '</td><td style="font-size:11.5px">' + coverage + '</td></tr>';
      }
      return '<div class="card"><div class="card-hd"><h2><span class="sq"></span>지표 설계 — 산식·데이터 출처</h2>' +
        '<span class="hint">지표마다 산식과 출처를 화면에 함께 표시</span></div>' +
        '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>지표</th><th>산식</th><th>데이터 출처</th><th>수집 범위·한계</th></tr></thead><tbody>' +
        row('5-1', '유튜브 조회수·좋아요·댓글', SI.esc(yt.formula || ''), SI.esc(yt.source || ''), '영상 ' + SI.num(yt.collected) + ' / ' + SI.num(yt.total) + '편 · 누적값(' + SI.esc(yt.fetched_at || '-') + ' 조회)') +
        row('5-2', '블로그 공감·댓글', SI.esc(bl.formula || ''), SI.esc(bl.source || ''), '네이버 블로그 ' + SI.num(bl.collected) + ' / ' + SI.num(bl.total) + '건(공감 ' + SI.num((bl.like || {}).sum) + '·댓글 ' + SI.num((bl.comments || {}).sum) + ') · 티스토리 ' + SI.num((bl.unsupported || []).length) + '건 미수집 · 댓글 ' + SI.num(bl.collected - ((bl.comments || {}).n || 0)) + '건 미확인') +
        row('5-3', '매체 영향력 가중치', SI.esc(mw.formula || ''), SI.esc(mw.source || ''), (mw.types || []).map(function (t) { return SI.esc(t.name) + ' ×' + t.weight; }).join(' · ') + ' · 기본 ' + (mw.unmapped_docs != null ? SI.num(mw.unmapped_docs) + '건' : '') + ' · 공식 지표 아님') +
        row('6', '논조 분석(긍정·중립·부정)', SI.esc(tn.method || ''), SI.esc(tn.source || ''), '전체 ' + SI.num((tn.counts || {}).total) + '건(긍정 ' + SI.num((tn.counts || {}).pos) + '·중립 ' + SI.num((tn.counts || {}).neu) + '·부정 ' + SI.num((tn.counts || {}).neg) + ') · 날짜 확인 ' + SI.num((tn.dated_counts || {}).total) + '건 중 부정 ' + SI.num((tn.dated_counts || {}).neg) + '건 · 제외어 ' + SI.num((tn.exclude_terms || []).length) + '개') +
        row('7-1', '검색 트렌드 전년 동월 대비', SI.esc(ty.ok ? (ty.method || '') : ('조회 실패: ' + (ty.error || ''))), SI.esc(ty.source || ''), SI.esc(ty.ok ? ('2025-01-01~2025-12-15 · ' + (ty.groups || []).length + '개 검색어 · 배율 ×' + ty.scale) : '한계 명시') + '<div class="mini">' + SI.esc(ty.limit || '') + '</div>') +
        row('7-2', '행사 전후 30일 비교', SI.esc(ew.basis || ''), SI.esc(ew.source || ''), SI.num((ew.events || []).length) + '개 이슈 · 후 30일이 수집 종료일을 넘으면 부분 표시') +
        row('7-3', '월별 보도량 비교', SI.esc(pmon.basis || ''), '수집 문서(언론보도)', SI.esc(pmon.yoy_note || '') + ' · ' + SI.esc(pmon.partial_month || '') + '은 ' + SI.esc(pmon.partial_until || '') + '까지 부분 집계 배지') +
        row('8', '자체 홍보 전환 지표', SI.esc(pr.formula || ''), SI.esc(pr.source || ''), '기준: ' + SI.esc(pr.basis || '') + '<div class="mini">' + SI.esc(pr.note || '') + '</div>') +
        '</tbody></table></div>' +
        '<p class="note">※ 모든 지표는 수집값에 규칙을 적용한 참고 지표입니다. 원문을 사람이 읽고 판정하거나 공식 기관 통계와 대조한 값이 아닙니다.</p></div>';
    }

    root.innerHTML =
      '<div class="note info" style="margin-bottom:14px"><b>이 화면은 읽기 전용입니다.</b> 검색 키워드·사업 분류·제외 기준을 실제로 바꾸려면 저장소의 규칙 파일을 고쳐 다시 수집해야 합니다(아래 ‘수정 절차’ 참고). ' +
      '화면에 비밀번호 입력창만 두는 방식의 가짜 보안은 쓰지 않습니다.</div>' +

      '<div class="grid g4" style="margin-bottom:16px">' +
      SI.kpiCard({ k: "수집 원본", v: SI.num(C.collected_total) + "<small>건</small>", b: "네이버 검색·유튜브에서 모은 원본(중복 제거 후)", go: "" }) +
      SI.kpiCard({ k: "플랫폼 데이터", v: SI.num(C.ext_total + C.own_relevant) + "<small>건</small>", b: "외부 언급 " + SI.num(C.ext_total) + " + 자체 홍보 " + SI.num(C.own_relevant) + " · 기간 내 날짜 확인 " + SI.num((C.ext_dated || 0) + (C.own_dated || 0)) + " / " + ("기간 미확인 " + SI.num((C.ext_nodate || 0) + (C.own_nodate || 0))), go: "" }) +
      SI.kpiCard({ k: "제외", v: SI.num(C.none + C.regional + (C.own_excluded || 0) + (C.personal_excluded || 0)) + "<small>건</small>", b: "관련 없음 " + SI.num(C.none) + " · 다른 지역 밀알 " + SI.num(C.regional) + " · 센터 무관 자체 채널 " + SI.num(C.own_excluded || 0) + " · 개인 일상·생일 글 " + SI.num(C.personal_excluded || 0), go: "" }) +
      SI.kpiCard({ k: "마지막 수집", v: SI.esc(SI.ymd((ci.at || "").slice(0, 10)) || SI.ymd(SI.META.data_updated)), small: true,
        b: "상태 " + (ci.statusText || "-") + " · 방식 " + (ci.modeText || "-") + " · 신규 " + SI.num(ci.added || 0) + "건", go: "" }) +
      '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>수집 방식·업데이트 상태</h2><span class="hint">' + SI.esc(ci.modeText || "수동") + ' 수집 · ' + SI.esc(ci.statusText || "-") + '</span></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>항목</th><th>내용</th></tr></thead><tbody>' +
      '<tr><td>마지막 수집 시각</td><td><b>' + SI.esc(ci.at || auto.last_success || "-") + '</b> · 상태 <b>' + SI.esc(ci.statusText || "-") + '</b> · 방식 <b>' + SI.esc(ci.modeText || "수동") + '</b>' + (ci.error ? ' · 오류 ' + SI.esc(ci.error) : '') + '</td></tr>' +
      '<tr><td>신규 수집 건수</td><td><b>' + SI.num(ci.added || 0) + '건</b>' + ((ci.addedDates || ci.addedNews) ? ' (날짜 확인 ' + SI.num(ci.addedDates) + ' · 뉴스 보완 ' + SI.num(ci.addedNews) + ')' : '') + '</td></tr>' +
      '<tr><td>수집 방식</td><td><b>' + SI.esc(ci.auto ? "자동 수집" : "수동 수집") + '</b> — ' + SI.esc(ci.mode || "") + '. ' + SI.esc(ci.note || "") + '</td></tr>' +
      '<tr><td>마지막 실행 결과</td><td id="runStatus">' + runStatusText(SI.STATUS) + '</td></tr>' +
      '</tbody></table></div>' +
      '<p class="note">※ 사이트 화면과 파일 어디에도 비밀 키(인증 키)는 들어 있지 않습니다.</p>' +
      '<details class="devnote"><summary>관리자용 설정 안내 보기</summary>' +
      '<ul class="find" style="margin-top:6px">' +
      '<li>수집 프로그램 <code>' + SI.esc(String(auto.collector || "search-insight/scripts/collect_update.py").replace("search-insight/scripts/", "")) + '</code> · 자동 실행 설정 <code>' + SI.esc(String(auto.workflow || ".github/workflows/update-search-insight.yml").replace(".github/workflows/", "")) + '</code></li>' +
      '<li>자동 수집: 저장소의 비밀 설정(Secrets) 3개를 넣고 자동 수집 워크플로를 등록하면 매일 03:10(KST)에 자동으로 돕니다. 등록 전에는 수동입니다(안내서: <code>AUTO-COLLECT.md</code>).</li>' +
      '<li>필요한 비밀 설정: <code>NAVER_CLIENT_ID</code> · <code>NAVER_CLIENT_SECRET</code> · <code>YOUTUBE_API_KEY</code> (값은 저장소에 저장되지 않음)</li>' +
      '<li>실행 이력·실패 처리: 저장소의 자동 실행 기록에서 확인. 실패하면 이전 데이터를 그대로 두고 오류만 수집 결과 파일에 기록합니다.</li>' +
      '</ul></details></div>' +

      dateCard() + newsCard() + auditCard() + clsCard() + metricsCard() +

      '<div class="grid g2">' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>검색 키워드</h2><span class="hint">수집 기준</span></div>' +
      '<div class="row" style="gap:6px">' + (SI.META.keywords || []).map(function (k) { return '<span class="tag green">' + SI.esc(k) + '</span>'; }).join("") + '</div>' +
      '<div class="subhead">비교 키워드(데이터랩)</div>' +
      '<div class="row" style="gap:6px">' + (SI.META.compare_keywords || []).map(function (k) { return '<span class="tag outline">' + SI.esc(k) + '</span>'; }).join("") + '</div>' +
      '<p class="note">변경 방법: 관리자용 설정 파일의 검색어 목록을 고쳐 다시 수집하면 다음 수집부터 반영됩니다.</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>출처별 수집 현황</h2></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>출처</th><th class="num">수집</th><th class="num">플랫폼</th><th>최신</th><th>가장 오래된</th></tr></thead><tbody>' +
      Object.keys(SI.META.source_labels || {}).map(function (k) {
        var p = ps[k] || {};
        return '<tr><td><b>' + SI.esc(SI.srcName(k)) + '</b></td><td class="num">' + SI.num(p.collected) + '</td><td class="num">' + SI.num((C.in_dataset || {})[k]) + '</td>' +
          '<td class="nowrap">' + SI.esc(p.newest || "-") + '</td><td class="nowrap">' + SI.esc(p.oldest || "-") + '</td></tr>';
      }).join("") + '</tbody></table></div>' +
      '<p class="note">※ ‘수집’은 원본 수집 건수, ‘플랫폼’은 이 사이트에 담긴 건수입니다. 웹문서·카페글은 날짜가 없어 가장 오래된 날짜가 표시되지 않습니다.</p>' +
      (pressSum.documents ? '<p class="note">※ <b>언론보도 ' + SI.num(pressSum.documents) + '건</b>은 뉴스 검색으로 받은 <b>' + SI.num((C.in_dataset || {}).news || 0) + '건</b>과, 웹문서 중 언론사 도메인 글 <b>' + SI.num(pressSum.documents - ((C.in_dataset || {}).news || 0)) + '건</b>을 합한 값입니다(플랫폼 문서 기준 · 기간 미확인 포함).</p>' : '') +
      (C.personal_excluded ? '<p class="note">※ ' + SI.esc(C.personal_excluded_note || "") + '</p>' : '') + '</div>' +
      '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>사업 분류 규칙</h2><span class="hint">상위 ' + SI.num(progs.filter(function (p) { return p.level === "top"; }).length) + ' · 영역 ' + SI.num(progs.filter(function (p) { return p.level === "mid"; }).length) + ' · 세부 ' + SI.num(progs.filter(function (p) { return p.level === "leaf"; }).length) + '</span></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>사업(계층)</th><th>설명</th><th class="num">문서</th></tr></thead><tbody>' +
      progs.map(function (p) {
        var depth = (p.path || []).length - 1;
        var ind = depth > 0 ? ' style="padding-left:' + (11 + depth * 16) + 'px"' : '';
        return '<tr><td' + ind + '><b>' + SI.esc(p.name) + '</b><div class="mini">' + SI.esc(p.level === "top" ? "상위 분류" : (p.level === "mid" ? "영역" : "세부 사업")) + (p.path && p.path.length > 1 ? " · " + SI.esc(p.path.slice(0, -1).join(" > ")) : "") + '</div></td><td style="font-size:11.5px;color:var(--muted)">' + SI.esc(p.desc) + '</td>' +
          '<td class="num">' + SI.num(p.count) + '</td></tr>';
      }).join("") + '</tbody></table></div>' +
      '<p class="note">' + SI.esc(rules.program_multi || "") + ' ' + SI.esc(rules.count_basis || "") + '</p>' +
      '<details class="devnote"><summary>관리자용 — 사업별 분류 규칙(키워드) 보기</summary>' +
      '<div class="tbl-wrap" style="margin-top:6px"><table class="tbl cardify"><thead><tr><th>사업</th><th>분류 규칙</th></tr></thead><tbody>' +
      progs.map(function (p) {
        return '<tr><td><b>' + SI.esc(p.name) + '</b></td><td style="font-size:11px;color:var(--muted)"><code>' + SI.esc((p.keywords || []).join(" · ") || "—") + '</code></td></tr>';
      }).join("") + '</tbody></table></div></details></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>채널·성격 분류 규칙</h2><span class="hint">' + chOrder.length + '개 분류</span></div>' +
      '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>분류</th><th>기준</th></tr></thead><tbody>' +
      chOrder.map(function (k) { return '<tr><td><b>' + SI.esc(chLabels[k] || k) + '</b></td><td style="font-size:11.5px;color:var(--muted)">' + SI.esc(chRules[k] || "") + '</td></tr>'; }).join("") +
      '</tbody></table></div></div>' +

      '<div class="grid g2">' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>제외·중복·자체 채널 기준</h2></div>' +
      '<ul class="find">' +
      '<li><b>외부 언급</b>: ' + SI.esc(rules.external_basis || "") + '</li>' +
      '<li><b>자체 채널</b>: ' + SI.esc(rules.own_basis || "") + '</li>' +
      '<li><b>제외</b>: ' + SI.esc(rules.exclude_basis || "") + '</li>' +
      '<li><b>중복</b>: ' + SI.esc(rules.dedupe_basis || "") + '</li>' +
      '<li><b>날짜</b>: ' + SI.esc(rules.date_basis || "") + '</li>' +
      '<li><b>이슈</b>: ' + SI.esc(rules.issue_basis || "") + '</li>' +
      '<li><b>뉴스</b>: ' + SI.esc(rules.news_basis || "") + '</li>' +
      '</ul></div>' +
      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>기관·조회수 판정 기준</h2></div>' +
      '<ul class="find">' +
      '<li><b>기관</b>: ' + SI.esc(rules.org_basis || "") + ' 현재 사전 <b>' + SI.num((SI.R.orgs || []).length) + '곳</b> · 사용자가 확인한 기관 <b>' + SI.num(((SI.R.orgs || []).filter(function (o) { return o.confirmed; })).length) + '곳</b>.</li>' +
      '<li><b>협력 표현</b>: ' + SI.esc(rules.coop_basis || "") + '</li>' +
      '<li><b>유튜브</b>: ' + SI.esc(rules.video_basis || "") + '</li>' +
      '<li><b>조회수</b>: ' + SI.esc(rules.view_basis || "") + '</li>' +
      '</ul></div>' +
      '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>수집 이력 <span class="hint" style="margin:0" id="covCount">' + cov.length + '개 조회 조건</span></h2></div>' +
      '<div class="search' + (SI.state.covQ ? " has" : "") + '" id="covSearchWrap" style="max-width:340px;margin-bottom:8px"><span class="ic">⌕</span>' +
      '<input type="text" id="covQ" value="' + SI.esc(SI.state.covQ || "") + '" placeholder="검색어·출처·중단 사유로 찾기" aria-label="수집 이력 검색"><button class="clr" type="button" id="covQClear" aria-label="검색어 지우기">✕</button></div>' +
      '<div id="covTableWrap"></div>' +
      '<div class="cov-pager" id="covPager"></div></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>누락 가능성 안내</h2><span class="hint">수집 한계</span></div>' +
      '<ul class="find">' + limits.map(function (t) { return '<li>' + SI.esc(t) + '</li>'; }).join("") + '</ul>' +
      '<p class="note">※ 위 한계 때문에 이 사이트의 수치는 전체 언급량이 아니라 <b>수집된 표본</b>입니다. 증감률을 해석할 때 함께 봐 주세요.</p></div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>문서 분류 점검</h2><span class="hint">잘못 분류된 문서 찾기(읽기 전용)</span></div>' +
      '<div class="search' + (SI.state.dataQ ? " has" : "") + '" style="max-width:340px;margin-bottom:10px"><span class="ic">⌕</span>' +
      '<input type="text" id="dataQ" value="' + SI.esc(SI.state.dataQ) + '" placeholder="제목·요약으로 문서 찾기" aria-label="문서 찾기"></div>' +
      '<div id="dataResults">' + dataResultsHTML() + '</div>' +
      '</div>' +

      '<div class="card"><div class="card-hd"><h2><span class="sq"></span>수정 절차 (관리자용)</h2><span class="hint">정적 사이트 · 별도 인증 필요 · 기본 접힘</span></div>' +
      '<details class="devnote"><summary>관리자용 수정 절차 보기</summary><ol style="font-size:12.5px;line-height:1.85;padding-left:20px;margin:6px 0 0 0">' +
      '<li>검색 키워드·제외어·사업 분류·기관 사전은 설정 파일과 분류 규칙 파일에서 관리합니다.</li>' +
      '<li>규칙을 고친 뒤 다시 수집하면 새 규칙으로 다시 계산합니다. 화면의 ‘데이터 관리’는 읽기 전용입니다.</li>' +
      '<li>인증 키는 저장소의 비밀 설정에만 저장하며, 화면·스크립트 파일에는 넣지 않습니다.</li>' +
      '<li>화면에서 직접 수정·인증이 필요하면 별도 백엔드(인증 포함)를 붙여야 합니다. 이 정적 사이트에서는 화면으로 수정할 수 없습니다.</li>' +
      '</ol></details></div>';

    fetch("data/update_status.json", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("none");
      return r.json();
    }).then(function (st) {
      var el = $("#runStatus");
      if (el) el.innerHTML = runStatusText(st);
    }).catch(function () {
      var el = $("#runStatus");
      if (el) el.innerHTML = runStatusText(null);
    });

    /* 수집 이력 표: 검색어·출처·중단 사유 검색 + 20개씩 페이지 나눔 */
    var COV_PAGE = 20;
    function covMatched() {
      var q = (SI.state.covQ || "").trim().toLowerCase();
      if (!q) return cov;
      return cov.filter(function (c) {
        return ((c.keyword || "") + " " + SI.srcName(c.source) + " " + (c.stop || "") + " " + (c.sort === "date" ? "날짜순" : "정확도순")).toLowerCase().indexOf(q) >= 0;
      });
    }
    function covTableHTML(all, pg) {
      if (!all.length) return SI.empty("검색어와 맞는 수집 조건이 없습니다.");
      var rows = all.slice((pg - 1) * COV_PAGE, pg * COV_PAGE);
      return '<div class="tbl-wrap"><table class="tbl cardify"><thead><tr><th>검색어</th><th>출처</th><th>정렬</th><th class="num">수집</th><th class="num">페이지</th><th>최신</th><th>가장 오래된</th><th>중단 사유</th></tr></thead><tbody>' +
        rows.map(function (c) {
          return '<tr><td><b>' + SI.esc(c.keyword) + '</b></td><td>' + SI.esc(SI.srcName(c.source)) + '</td><td>' + SI.esc(c.sort === "date" ? "날짜순" : "정확도순") + '</td>' +
            '<td class="num">' + SI.num(c.raw) + '</td><td class="num">' + SI.num(c.pages) + '</td><td class="nowrap">' + SI.esc(c.newest || "-") + '</td><td class="nowrap">' + SI.esc(c.oldest || "-") + '</td>' +
            '<td style="font-size:11px;color:var(--muted)">' + SI.esc(c.stop || "") + '</td></tr>';
        }).join("") + '</tbody></table></div>';
    }
    function paintCov() {
      var all = covMatched();
      var pages = Math.max(1, Math.ceil(all.length / COV_PAGE));
      var pg = Math.min(Math.max(1, SI.state.covPage || 1), pages);
      SI.state.covPage = pg;
      var w = $("#covTableWrap");
      if (w) w.innerHTML = covTableHTML(all, pg);
      var c = $("#covCount"); if (c) c.textContent = SI.num(all.length) + '개 조회 조건';
      var p = $("#covPager");
      if (p) p.innerHTML = (all.length > COV_PAGE)
        ? '<button class="btn sm" type="button" data-covpage="prev"' + (pg <= 1 ? ' disabled' : '') + '>이전</button>' +
          '<span class="mini">' + SI.num(pg) + ' / ' + SI.num(pages) + '쪽 · ' + SI.num(all.length) + '개</span>' +
          '<button class="btn sm" type="button" data-covpage="next"' + (pg >= pages ? ' disabled' : '') + '>다음</button>'
        : '<span class="mini">전체 ' + SI.num(all.length) + '개 조회 조건</span>';
    }
    paintCov();
    var cq = $("#covQ");
    if (cq) {
      var cComposing = false;
      function applyCovQ() {
        SI.state.covQ = cq.value; SI.state.covPage = 1;
        var wrap = $("#covSearchWrap"); if (wrap) wrap.classList.toggle("has", !!cq.value);
        paintCov();
      }
      cq.addEventListener("compositionstart", function () { cComposing = true; });
      cq.addEventListener("compositionend", function () { cComposing = false; applyCovQ(); });
      cq.addEventListener("input", function (e) { if (cComposing || e.isComposing) return; applyCovQ(); });
    }
    var cqc = $("#covQClear");
    if (cqc) cqc.addEventListener("click", function () { if (cq) cq.value = ""; SI.state.covQ = ""; SI.state.covPage = 1; paintCov(); var w = $("#covSearchWrap"); if (w) w.classList.remove("has"); });
    var cpg = $("#covPager");
    if (cpg) cpg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-covpage]");
      if (!b || b.disabled) return;
      SI.state.covPage = Math.max(1, (SI.state.covPage || 1) + (b.getAttribute("data-covpage") === "next" ? 1 : -1));
      paintCov();
    });

    var dq = $("#dataQ");
    if (dq) {
      var composing = false;
      function applyDataQ() {
        SI.state.dataQ = dq.value;
        var wrap = dq.parentNode;
        if (wrap && wrap.classList) wrap.classList.toggle("has", !!dq.value);
        var box = $("#dataResults");
        if (box) box.innerHTML = dataResultsHTML();
      }
      dq.addEventListener("compositionstart", function () { composing = true; });
      dq.addEventListener("compositionend", function () { composing = false; applyDataQ(); });
      dq.addEventListener("input", function (e) {
        if (composing || e.isComposing) return;   /* 한글 조합 중에는 결과를 다시 그리지 않는다 */
        applyDataQ();
      });
    }
  }

  window.SIReport = { render: renderReport };
  window.SIData = { render: renderData };
})();
