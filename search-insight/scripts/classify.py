#!/usr/bin/env python3
"""Search Insight 분류 규칙 (단일 기준).

수집 스크립트(collect_update.py)와 초기 빌드가 같은 규칙을 쓰도록 여기에 모은다.
  · 외부 언급/자체 채널/제외 판정 (센터 명칭은 '밀알문화예술센터'·'밀알복지재단 문화예술센터'·'브릿지온')
  · 사업 8분류(복수 태그) — '하나 아트 ON'은 2027년 사업이라 목록에서 뺐다(2026-12-16).
  · 채널·성격 7분류
  · 기관·기업 사전 매칭
  · 이슈(행사·사안) 묶음
  · 유튜브 영상 필터(외부 언급·센터 관련 자체 홍보만)

반응 4단계(긍정·중립·부정·판단 보류) 판정은 쓰지 않는다(2026-12-15 제거).
협력기관은 자동 단어 매칭으로 확정하지 않는다. CONFIRMED_PARTNERS에 사용자가 확인한
기관만 넣고, 그 기관만 '협력 확인', 나머지는 '함께 언급'으로 표시한다(2026-12-16).
"""
import re
from urllib.parse import urlsplit

OWN_CHANNELS = {"밀알문화예술센터", "밀알복지재단"}
OWN_HOSTS = ("miral.org", "miralbridge.org", "xn--z92b9nw3kb0a79ij6aj63cymj.kr")
OWN_BLOG_ID = "miralorg"
OWN_RELEVANT = re.compile(
    r"(브릿지온|아르떼|앙상블|밀알문화예술센터|문화예술센터|KAC|아트\s*라운지|"
    r"드림윙즈|알레그로|봄\s*프로젝트|봄\s*스토리|주간\s*활동|예술가의\s*여행지도|"
    r"내가\s*GREEN|최석원|황가람)")
REGIONAL = re.compile(r"(전남\s*밀알|평안\s*밀알|의정부\s*밀알|jnmiral|인천\s*밀알)")
# 센터를 가리키는 표기(공백 제거 후 비교). '밀알복지재단 문화예술센터'를 포함한다.
CORE = ("밀알문화예술센터", "밀알복지재단문화예술센터", "브릿지온")
EXCLUDE_WORDS = ("굿윌스토어",)
DATE_OK = re.compile(r"^\d{4}-\d{2}-\d{2}$")

PROGRAMS = [
    {"id": "arte", "name": "브릿지온 아르떼", "group": "브릿지온",
     "desc": "발달장애 예술인 미술 작업 기반 전시·아트상품·체험",
     "patterns": [r"브릿지온\s*아르떼", r"브릿지온아르떼", r"아르떼\s*展", r"아르떼전",
                  r"WON\s*아르떼", r"원\s*아르떼", r"bridge\s*on\s*arte", r"아르떼\s*작가",
                  r"아르떼\s*소속", r"브릿지온\s*작가"]},
    {"id": "ensemble", "name": "브릿지온 앙상블", "group": "브릿지온",
     "desc": "성인 발달장애 연주자 예술단(연주·강의 결합 공연)",
     "patterns": [r"브릿지온\s*앙상블", r"브릿지온앙상블", r"앙상블\s*팀", r"체임버\s*오케스트라",
                  r"브릿지온\s*콘서트", r"브릿지온\s*오케스트라", r"황가람"]},
    {"id": "awareness", "name": "장애인식개선교육", "group": "교육",
     "desc": "문화·예술 체험형 법정의무교육(직장 내·사회적 장애인식개선)",
     "patterns": [r"장애인\s*인식\s*개선", r"장애인식개선", r"인식개선\s*교육", r"인식\s*개선\s*교육",
                  r"아이\s*엠\s*어\s*뮤지션", r"법정\s*의무\s*교육", r"인권\s*교육", r"인식개선\s*캠페인"]},
    {"id": "kac", "name": "KAC 아트라운지", "group": "교육",
     "desc": "KAC 아트라운지 연계 사업",
     "patterns": [r"KAC", r"아트\s*라운지", r"아트라운지"]},
    {"id": "edu", "name": "발달장애 예술인 교육지원", "group": "교육",
     "desc": "미술·음악 교육, 주간활동서비스, IBK드림윙즈·KB알레그로 등",
     "patterns": [r"교육\s*지원", r"미술\s*교육", r"음악\s*교육", r"예술\s*교육", r"문화\s*예술\s*교육",
                  r"IBK\s*드림윙즈", r"드림윙즈", r"알레그로", r"봄\s*프로젝트", r"봄\s*스토리",
                  r"주간\s*활동", r"교육생\s*모집", r"예술\s*역량"]},
    {"id": "employ", "name": "발달장애 예술인 고용연계", "group": "고용",
     "desc": "기업 채용 연계·직무 개발·일자리",
     "patterns": [r"고용\s*연계", r"고용연계", r"취업", r"채용", r"일자리", r"직무", r"고용\s*협약", r"파트너스"],
     "require": [r"발달\s*장애", r"장애인", r"예술인"]},
    {"id": "exhibit", "name": "전시 및 문화예술 행사", "group": "전시·행사",
     "desc": "전시회·개인전·특별전·공연·콘서트·아트페어 등",
     "patterns": [r"전시", r"개인전", r"특별전", r"작품전", r"기획전", r"아트\s*페어", r"아트페어",
                  r"콘서트", r"공연", r"정기\s*연주회", r"연주회", r"축제", r"행사", r"갤러리", r"展"]},
    {"id": "other", "name": "기타 문화예술센터 사업", "group": "기타",
     "desc": "위 분류에 해당하지 않는 센터·브릿지온 관련 문서",
     "patterns": [], "fallback": True},
]

ORGS = [
    ("우리은행", "기업", ["우리은행", "WON뱅킹", "우리WON", "우리금융"]),
    ("SC제일은행", "기업", ["SC제일은행", "SC은행", "SC銀"]),
    ("KB국민카드", "기업", ["KB국민카드"]),
    ("KB국민은행", "기업", ["KB국민은행", "KB금융"]),
    ("KB손해보험", "기업", ["KB손해보험"]),
    ("하나금융그룹", "기업", ["하나금융", "하나은행", "하나카드"]),
    ("신한은행", "기업", ["신한은행"]),
    ("IBK기업은행", "기업", ["IBK기업은행", "IBK", "드림윙즈"]),
    ("NH농협은행", "기업", ["NH농협은행", "농협은행"]),
    ("코리안리재보험", "기업", ["코리안리재보험", "코리안리"]),
    ("한국 딜로이트 그룹", "기업", ["딜로이트", "Deloitte"]),
    ("KS한국고용정보", "기업", ["KS한국고용정보"]),
    ("티몬", "기업", ["티몬"]),
    ("ABC마트", "기업", ["ABC마트"]),
    ("현대프리미엄아울렛", "기업", ["현대프리미엄아울렛", "현대아울렛", "현대백화점"]),
    ("스타필드 코엑스몰", "기업", ["스타필드", "코엑스몰"]),
    ("안랩", "기업", ["안랩"]),
    ("코이카", "공공", ["코이카", "KOICA"]),
    ("한국장애인고용공단", "공공", ["한국장애인고용공단", "장애인고용공단", "장애인공단"]),
    ("한국장애인개발원", "공공", ["한국장애인개발원"]),
    ("한국장애인문화예술원", "공공", ["한국장애인문화예술원", "KDAC"]),
    ("한국문화예술위원회", "공공", ["한국문화예술위원회", "문화예술위원회"]),
    ("서울문화재단", "공공", ["서울문화재단"]),
    ("사회복지공동모금회", "공공", ["사회복지공동모금회", "공동모금회", "사랑의열매"]),
    ("시청자미디어재단", "공공", ["시청자미디어재단"]),
    ("주한영국대사관", "공공", ["영국대사관", "주한영국"]),
    ("중랑구청", "공공", ["중랑구청"]),
    ("강남구청", "공공", ["강남구청"]),
    ("성남시", "공공", ["성남시"]),
    ("송파구청", "공공", ["송파구청"]),
    ("성남도시개발공사", "공공", ["성남도시개발공사"]),
    ("인천교통공사", "공공", ["인천교통공사"]),
    ("강남구도시관리공단", "공공", ["강남구도시관리공단"]),
    ("한국공항공사", "공공", ["한국공항공사"]),
    ("제주관광공사", "공공", ["제주관광공사"]),
    ("성남장애인권리증진센터", "복지기관", ["성남장애인권리증진센터", "성남시장애인권리증진센터", "성장인"]),
    ("강남세움복지관", "복지기관", ["강남세움복지관", "강남세움센터"]),
    ("파라다이스복지재단", "복지기관", ["파라다이스복지재단"]),
    ("하트재단", "복지기관", ["하트재단"]),
    ("한국농아인협회", "복지기관", ["한국농아인협회"]),
    ("여주시장애인복지관", "복지기관", ["여주시장애인복지관"]),
    ("신흥장애인종합복지관", "복지기관", ["신흥장애인종합복지관"]),
    ("사랑길장애인자립생활센터", "복지기관", ["사랑길장애인자립생활센터"]),
    ("동대문장애인자립생활센터", "복지기관", ["동대문장애인자립생활센터"]),
    ("종로구육아종합지원센터", "복지기관", ["종로구육아종합지원센터"]),
    ("장애인기업종합지원센터", "복지기관", ["장애인기업종합지원센터"]),
    ("다보스병원", "복지기관", ["다보스병원"]),
    ("서울아산병원", "복지기관", ["아산병원"]),
    ("헬렌켈러센터", "복지기관", ["헬렌켈러센터", "헬렌켈러"]),
    ("예술의전당", "문화예술기관", ["예술의전당", "한가람미술관"]),
    ("세택(SETEC)", "문화예술기관", ["세택", "SETEC"]),
    ("경인미술관", "문화예술기관", ["경인미술관"]),
    ("갤러리인사아트", "문화예술기관", ["갤러리인사아트", "인사아트"]),
    ("마루아트센터", "문화예술기관", ["마루아트센터"]),
    ("영남이공대학교", "교육기관", ["영남이공대학교", "영남이공대"]),
    ("서울대학교", "교육기관", ["서울대학교", "서울대"]),
    ("대구대학교", "교육기관", ["대구대학교", "대구대"]),
    ("백석예술대학교", "교육기관", ["백석예술대학교", "백석예술대"]),
    ("청주교육대학교", "교육기관", ["청주교육대학교"]),
]

# 협력기관은 자동 단어 매칭으로 확정하지 않는다(2026-12-16).
# 아래 목록에 사용자가 직접 확인해 준 기관 이름을 넣은 기관만 '협력 확인'이 되고,
# 나머지는 모두 '함께 언급'으로 표시한다. 화면(app.js)·보고서(report.js)도 같은 기준을 쓴다.
CONFIRMED_PARTNERS: list[str] = ["우리은행", "SC제일은행", "KB국민카드", "코이카"]

# 협력 표현(업무협약·후원·공동개최 등)이 같은 문서에 있는지 보는 참고용 패턴.
# 이 표현이 있다는 사실만으로 '협력 확인'으로 확정하지 않는다(후보 근거로만 쓴다).
COOP_CUES = re.compile(
    r"(업무\s*협약|MOU|양해\s*각서|후원|협찬|파트너|위촉|공동\s*개최|공동\s*주최|"
    r"협력\s*사업|협업|기부|기증|사회\s*공헌|초청|함께\s*하는|지원\s*사업|지원협약)")

CHANNEL_LABELS = {
    "press": "언론보도",
    "inst": "외부 기관 게시물",
    "corp": "협력기업 게시물",
    "blog": "일반인 블로그 및 후기",
    "visitor": "관람객 반응",
    "own": "재단 자체 홍보",
    "yt": "유튜브 영상",
}
CHANNEL_ORDER = ["press", "inst", "corp", "blog", "visitor", "own", "yt"]
CHANNEL_RULE = {
    "press": "네이버 뉴스 검색으로 수집된 기사, 또는 언론사 도메인의 웹문서",
    "inst": "공공·복지·문화예술 기관 도메인(.or.kr·.go.kr·.ac.kr 등) 또는 기관 명의 게시물",
    "corp": "기업 도메인·기업 명의 게시물(기업 사전 매칭)",
    "blog": "개인 블로그·웹문서 등 개인 작성 게시물",
    "visitor": "후기·관람·방문 표현이 있는 카페·블로그 게시물",
    "own": "재단 홈페이지·공식 블로그·자체 유튜브 채널·재단 운영 카페",
    "yt": "유튜브 검색으로 수집된 외부 채널 영상",
}

INST_SUFFIX = (".or.kr", ".go.kr", ".ac.kr", ".re.kr", ".ms.kr", ".sc.kr")
INST_AUTHOR = re.compile(r"(센터|복지관|협회|재단|시설|위원회|대학교|대학|학교|병원|구청|시청|교육청|공단|공사|기관)")
COMPANY_HOSTS = ("wooribank", "scfirstbank", "kbank", "kbcard", "kbfg", "hanabank", "shinhan",
                 "ibk", "nonghyup", "tmon", "abcmart", "hyundai", "coex", "ahnlab", "deloitte")
VISITOR_CUES = re.compile(r"(후기|관람|방문|다녀왔|다녀온|솔직|리뷰|인증|구경|체험\s*후|직접\s*가\s*보)")
MEDIA_HOST = re.compile(r"(news|ilbo|daily|times|post|press|journal|today|media|tv|신문|방송|뉴스|저널|타임즈|일보)")

# 이슈(행사·사안) 묶음 — 위에서부터 먼저 맞는 이름 하나를 쓴다.
# 2026-12-16 보완: '우리은행'은 아래 WON_ARTE_* 로 날짜를 보고 나눠 붙이고,
#   여행지도는 전시 장소(MOKA가든·현대프리미엄아울렛)·특별전 표기까지,
#   KB 봄은 '언제나, 봄' 표기까지, 장애인식개선교육은 '장애 인식 개선 교육'·'장애인식 교육'·지자체(구로·송파) 기사까지,
#   임팩트 컨퍼런스는 '콘퍼런스'·'후원 넘어 고용'·'33억' 표기까지 잡는다.
ISSUES = [
    ("최석원 작가 개인전 《서로의 곁》", r"최석원|서로의\s*곁"),
    ("황가람 · 브릿지온 앙상블 협연", r"황가람"),
    ("강남구 별별마켓", r"별별\s*마켓"),
    ("브릿지온 아르떼 《예술가의 여행지도》",
     r"여행지도|예술가의\s*여행지|모카\s*가든|MOKA\s*가든|스페이스원|현대프리미엄아울렛|브릿지온\s*아르떼\s*특별전"),
    ("우리은행 WON 아르떼 갤러리", r"WON\s*아르떼|WON아르떼|원\s*아르떼|원\s*\(WON\)\s*아르떼|아르떼\s*갤러리"),
    # 광화문 '언제나, 봄' 전시 후기와, 행사명 대신 인용 문구만 제목에 쓴 10-08 기사(제12회 KB 봄 정기전시회 '언제나, 봄')까지.
    ("KB 봄 프로젝트 작품전", r"봄\s*프로젝트|KB\s*봄|봄프로젝트|언제나\s*,?\s*봄|광화문|피어나는\s*때가\s*다르다"),
    ("KB알레그로 제2회 정기연주회", r"알레그로"),
    ("코이카 업무협약", r"코이카|KOICA"),
    ("SC제일은행 전시·행사", r"제일은행"),
    ("주간활동서비스 모집", r"주간활동"),
    ("브릿지온 콘서트", r"브릿지온\s*콘서트"),
    ("기업·지자체 장애인식개선교육", r"장애인식개선|장애\s*인식\s*개선\s*교육|장애인식\s*교육"),
    ("기업·지자체 장애인식개선교육", r"(구로구|송파구)[^.]{0,30}(교육|공연)"),
    ("장애문화예술 임팩트 컨퍼런스", r"임팩트\s*컨퍼런스|콘퍼런스|컨퍼런스|후원[을만]?\s*넘어|33억"),
    ("디자인아트페어 참가", r"디자인\s*아트\s*페어"),
    ("대한민국민화아트페어 참가", r"민화\s*아트\s*페어|K-?MINAF"),
    ("《렛츠 플레이 아트전》 참여", r"렛츠\s*플레이\s*아트|Let'?s\s*Play\s*Art"),
    ("브릿지온 파트너스 위촉", r"브릿지온\s*파트너스|파트너스\s*2호"),
    ("Bridge 4Us 전시", r"Bridge\s*4\s*Us|브릿지\s*포\s*어스"),
    ("IBK 드림윙즈 작가 육성", r"드림윙즈"),
]

# 우리은행: 2026-11-20~22 온라인 전시(WON 아르떼 갤러리 4회차) 기사는 제목·요약에
# 'WON 아르떼'가 없어도 같은 행사로 보고 날짜 창으로 묶는다. 12-15 기획 기사는 따로 둔다.
WON_ARTE_ISSUE = "우리은행 WON 아르떼 갤러리"
WON_SOCIAL_ISSUE = "우리은행 사회공헌"
WON_ARTE_WINDOW = ("2026-11-19", "2026-11-23")
WON_ARTE_CUES = re.compile(r"(우리은행|우리금융|우리WON|WON\s*뱅킹)")
WON_ARTE_EVENT = re.compile(r"(온라인\s*전시|전시|갤러리|발달장애\s*작가|발달장애\s*미술인|다정한\s*동물)")

PROG_RE = {p["id"]: [re.compile(x, re.I) for x in p["patterns"]] for p in PROGRAMS if p["patterns"]}
ISSUE_RE = [(n, re.compile(p)) for n, p in ISSUES]
ORG_OBJ = [{"id": f"org{i:02d}", "name": n, "type": t, "aliases": a,
            "confirmed": 1 if n in CONFIRMED_PARTNERS else 0} for i, (n, t, a) in enumerate(ORGS, 1)]
ORG_RE = [(o["id"], o["name"], [re.compile(re.escape(x), re.I) for x in o["aliases"]]) for o in ORG_OBJ]


def host_of(url):
    try:
        return urlsplit(url).netloc.lower()
    except ValueError:
        return ""


def blog_id(url):
    try:
        parts = urlsplit(url).path.strip("/").split("/")
        return parts[0] if parts else ""
    except ValueError:
        return ""


def text_of(it):
    return (it.get("title") or it.get("t") or "") + " " + (it.get("snippet") or it.get("n") or "")


def flat(s):
    return re.sub(r"\s+", "", s)


def is_own(it):
    h = host_of(it.get("link") or it.get("l") or "")
    if h.endswith(OWN_HOSTS):
        return True
    if h.endswith("blog.naver.com") and blog_id(it.get("link") or "") == OWN_BLOG_ID:
        return True
    if (it.get("source") or it.get("src")) == "youtube" and (it.get("author") or it.get("a")) in OWN_CHANNELS:
        return True
    return False


def relevance(it):
    if is_own(it):
        return "own"
    t = flat(text_of(it))
    if REGIONAL.search(t):
        return "regional"
    if any(c in t for c in CORE) and not any(w in t for w in EXCLUDE_WORDS):
        return "ext"
    return "none"


def programs_of(it):
    t = text_of(it)
    hits = []
    for p in PROGRAMS:
        if p.get("fallback"):
            continue
        if any(rx.search(t) for rx in PROG_RE[p["id"]]):
            req = p.get("require")
            if req and not any(re.search(x, t) for x in req):
                continue
            hits.append(p["id"])
    return hits or ["other"]


def channel_of(it, own):
    if own:
        return "own"
    src = it.get("source") or it.get("src")
    h = host_of(it.get("link") or it.get("l") or "")
    a = it.get("author") or it.get("a") or ""
    if src == "news":
        return "press"
    if src == "youtube":
        return "yt"
    if any(k in a for k in OWN_CHANNELS):
        return "own"
    if h.endswith(INST_SUFFIX):
        return "inst"
    if INST_AUTHOR.search(a) and len(a) <= 40:
        return "inst"
    if any(k in h for k in COMPANY_HOSTS):
        return "corp"
    if src in ("blog", "webkr") and MEDIA_HOST.search(h):
        return "press"
    if src == "cafearticle":
        return "visitor" if VISITOR_CUES.search(text_of(it)) else "blog"
    if VISITOR_CUES.search(text_of(it)):
        return "visitor"
    return "blog"


def orgs_of(it):
    t = text_of(it)
    out = []
    for oid, name, rxs in ORG_RE:
        if any(rx.search(t) for rx in rxs):
            out.append(oid)
    return out


def issue_of(it):
    t = text_of(it)
    for name, rx in ISSUE_RE:
        if rx.search(t):
            return name
    if WON_ARTE_CUES.search(t):
        d = it.get("date") or it.get("d") or ""
        if WON_ARTE_WINDOW[0] <= d <= WON_ARTE_WINDOW[1] and WON_ARTE_EVENT.search(t):
            return WON_ARTE_ISSUE
        return WON_SOCIAL_ISSUE
    # 11.20 금융권 종합 기사 중 제목·요무에 '우리은행' 없이 전시만 설명한 경우도 같은 행사로 분류한다.
    d2 = it.get("date") or it.get("d") or ""
    if (WON_ARTE_WINDOW[0] <= d2 <= WON_ARTE_WINDOW[1] and "밀알문화예술센터" in flat(t)
            and WON_ARTE_EVENT.search(t)):
        return WON_ARTE_ISSUE
    return ""


def to_item(raw, idx=0):
    """수집 원본(dict) → 플랫폼 레코드. own 재분류까지 처리."""
    kind = relevance(raw)
    if kind not in ("ext", "own"):
        return None
    d = raw.get("date") or raw.get("d") or ""
    if not DATE_OK.match(d):
        d = ""
    chan = channel_of(raw, kind == "own")
    if chan == "own" and kind != "own":
        kind = "own"
    if kind == "own" and not OWN_RELEVANT.search(text_of(raw)):
        return None
    return {
        "id": raw.get("id") or f"d{idx:05d}",
        "src": raw.get("source") or raw.get("src"),
        "t": (raw.get("title") or raw.get("t") or "").strip(),
        "n": (raw.get("snippet") or raw.get("n") or "").strip(),
        "d": d,
        "l": raw.get("link") or raw.get("l") or "",
        "a": (raw.get("author") or raw.get("a") or "").strip(),
        "own": 1 if kind == "own" else 0,
        "prog": programs_of(raw),
        "ch": chan,
        "orgs": orgs_of(raw),
        "iss": issue_of(raw),
    }


def video_relevant(v):
    """유튜브 영상 필터: 외부 언급 또는 센터 관련 자체 홍보 영상만 남긴다."""
    t = flat((v.get("t") or v.get("title") or "") + " " + (v.get("n") or v.get("snippet") or ""))
    ch = v.get("ch") or v.get("channel") or ""
    if ch in OWN_CHANNELS:
        return bool(OWN_RELEVANT.search(t))
    return any(c in t for c in CORE)
