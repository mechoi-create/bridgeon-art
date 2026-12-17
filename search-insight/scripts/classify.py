#!/usr/bin/env python3
"""Search Insight 분류 규칙 (단일 기준).

수집 스크립트(collect_update.py)와 초기 빌드가 같은 규칙을 쓰도록 여기에 모은다.
  · 외부 언급/자체 채널/제외 판정 (센터 명칭은 '밀알문화예술센터'·'밀알복지재단 문화예술센터'·'브릿지온')
  · 사업 분류 — 상위(top) → 영역(mid) → 세부 사업(leaf) 3단 계층. 문서에는 leaf 태그만 붙이고,
    상위·영역 숫자는 하위 leaf의 합집합(고유 문서)으로 센다. 그래서 전체 합계가 두 번 세지지 않는다.
  · 채널·성격 8분류
  · 기관·기업 사전 매칭 (2026-12-17: '하나카드'만 두고 하나금융그룹·하나은행은 사전에서 제외)
  · 이슈(행사·사안) 묶음
  · 유튜브 영상 필터(외부 언급·센터 관련 자체 홍보만)

반응 4단계(긍정·중립·부정·판단 보류) 판정은 쓰지 않는다(2026-12-15 제거).
협력기관은 자동 단어 매칭으로 확정하지 않는다. CONFIRMED_PARTNERS에 사용자가 확인한
기관만 넣고, 그 기관만 '협력 확인', 나머지는 '함께 언급'으로 표시한다(2026-12-16, 하나카드 추가).

2026-12-16 추가: 센터 세부 사업(밀알첼로앙상블 날개·KB 알레그로·KB 봄·열음·아슈리온·
마음으로그린기적·하나아트온·하나파워온·점프·IBK드림윙즈·화남전자 말라위·KAC 아트라운지·
직장 내 장애인식개선교육)을 넣고 '발달장애 예술인 교육지원'·'체육'을 상위 분류로 묶었다.
'하나아트온'은 2026-12-16 이전 제외를 취소하고 다시 포함했다.
'KAC 아트라운지'는 한국공항공사 발달장애인 미술작가 양성사업으로 센터가 수행하므로,
'밀알' 표기가 없는 문서도 센터 사업으로 포함한다(2026-12-16 사용자 확인, KAC_PROJECT).
2026-12-17: 기관 사전에서 '하나금융그룹'(별칭 '하나금융'·'하나은행')을 빼고,
'KS한국고용정보'를 협력 확인에 넣었다(사용자 확인). '하나카드'는 그대로 협력 확인이다.
"""
import re
from urllib.parse import urlsplit

OWN_CHANNELS = {"밀알문화예술센터", "밀알복지재단"}
OWN_HOSTS = ("miral.org", "miralbridge.org", "xn--z92b9nw3kb0a79ij6aj63cymj.kr")
OWN_BLOG_ID = "miralorg"
OWN_RELEVANT = re.compile(
    r"(브릿지온|아르떼|앙상블|밀알문화예술센터|문화예술센터|KAC|아트\s*라운지|"
    r"드림윙즈|알레그로|봄\s*프로젝트|봄\s*스토리|주간\s*활동|예술가의\s*여행지도|"
    r"하나\s*아트\s*온|하나아트온|하나\s*파워\s*온|하나파워온|첼로\s*앙상블|열음|아슈리온|"
    r"마음으로\s*그린\s*기적|화남전자|말라위|점프|직장\s*내\s*장애인식|"
    r"내가\s*GREEN|최석원|황가람)")
REGIONAL = re.compile(r"(전남\s*밀알|평안\s*밀알|의정부\s*밀알|jnmiral|인천\s*밀알)")
# 센터를 가리키는 표기(공백 제거 후 비교). '밀알복지재단 문화예술센터'를 포함한다.
CORE = ("밀알문화예술센터", "밀알복지재단문화예술센터", "브릿지온")
EXCLUDE_WORDS = ("굿윌스토어",)
# 2026-12-16: '하나 아트버스'(하나아트버스)는 하나금융그룹의 발달장애인 미술공모전으로 센터 사업이 아니다.
# 제목·요약에 이 이름이 나오는 문서는 센터 사업 문서에서 제외한다(사업·이슈·별칭에는 두지 않는다).
ONE_ARTBUS = re.compile(r"(하나\s*아트\s*버스|하나아트버스|하나\s*artverse|hana\s*artverse)", re.I)
ONE_ARTBUS_REASON = "하나금융그룹 미술공모전(하나 아트버스) — 센터 사업 아님"
DATE_OK = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# ── 사업 계층 ────────────────────────────────────────────────────────────
# level: top(상위 분류) / mid(영역) / leaf(세부 사업). leaf에만 patterns가 있고,
# 문서 태그(it['prog'])에는 leaf id만 들어간다.
PROGRAMS = [
    # ─ 교육지원 상위 ─
    {"id": "edu", "name": "발달장애 예술인 교육지원", "level": "top", "parent": "",
     "desc": "음악·미술·성인 미술·취업 연계 교육을 묶은 상위 분류(세부 사업의 합집합, 중복 없음)",
     "patterns": [r"주간\s*활동", r"교육생\s*모집", r"예술\s*역량",
                  r"발달\s*장애[^.]{0,20}(?:미술|음악|예술)\s*교육",
                  r"(?:미술|음악|예술)\s*교육[^.]{0,15}(?:발달\s*장애|장애인)"]},
    {"id": "edu_music", "name": "음악", "level": "mid", "parent": "edu",
     "desc": "음악 교육·연주 단 사업", "patterns": []},
    {"id": "cello_wing", "name": "밀알첼로앙상블 날개", "level": "leaf", "parent": "edu_music",
     "desc": "발달장애 청소년 첼로 앙상블 교육·연주",
     "patterns": [r"첼로\s*앙상블", r"첼로앙상블", r"밀알\s*첼로",
                  r"첼로[^.]{0,12}날개", r"날개[^.]{0,12}첼로"]},
    {"id": "kb_allegro", "name": "KB 알레그로", "level": "leaf", "parent": "edu_music",
     "desc": "KB국민카드 후원 발달장애 음악 교육·정기연주회",
     "patterns": [r"알레그로", r"KB\s*알레그로", r"KB\s*Allegro"]},
    {"id": "edu_art", "name": "미술", "level": "mid", "parent": "edu",
     "desc": "미술 교육·창작 지원 사업", "patterns": []},
    {"id": "kb_bom", "name": "KB 봄", "level": "leaf", "parent": "edu_art",
     "desc": "KB국민카드 후원 발달장애 미술 교육·작품전",
     "patterns": [r"KB\s*봄", r"봄\s*프로젝트", r"봄프로젝트", r"언제나\s*,?\s*봄",
                  r"봄\s*\(?\s*Seeing", r"Seeing\s*&?\s*Spring", r"제\s*\d+\s*회\s*봄"]},
    {"id": "yeoreum", "name": "열음", "level": "leaf", "parent": "edu_art",
     "desc": "발달장애 미술 교육 지원 사업 '열음'",
     "patterns": [r"열음(?!악|식|료)", r"‘\s*열음\s*’", r"\"\s*열음\s*\"", r"《\s*열음\s*》"]},
    {"id": "ashurion", "name": "아슈리온", "level": "leaf", "parent": "edu_art",
     "desc": "아슈리온코리아 후원 발달장애 미술 교육 지원 사업",
     "patterns": [r"아슈리온"],
     "require": [r"예술|미술|작가|전시|공예|아트"]},
    {"id": "maeum_miracle", "name": "마음으로그린기적", "level": "leaf", "parent": "edu_art",
     "desc": "발달장애 미술 교육 지원 사업 '마음으로 그린 기적'",
     "patterns": [r"마음으로\s*그린\s*기적", r"마음으로그린기적"]},
    {"id": "hana_art_on", "name": "하나아트온", "level": "leaf", "parent": "edu_art",
     "desc": "하나카드 후원 발달장애 미술 교육·자체 공모 사업(하나 아트 ON)",
     "patterns": [r"하나\s*아트\s*온", r"하나아트온", r"하나\s*art\s*on", r"hana\s*art\s*on",
                  r"하나\s*아트\s*ON"]},
    {"id": "edu_adult", "name": "성인 미술·취업 연계", "level": "mid", "parent": "edu",
     "desc": "성인 발달장애 예술인의 미술 창작과 취업·자립 연계", "patterns": []},
    {"id": "ibk_dreamwings", "name": "IBK드림윙즈", "level": "leaf", "parent": "edu_adult",
     "desc": "IBK기업은행 후원 발달장애 미술인 작가 육성",
     "patterns": [r"드림윙즈", r"IBK\s*드림\s*윙즈", r"dream\s*wings"]},
    {"id": "hwanam_malawi", "name": "화남전자 말라위", "level": "leaf", "parent": "edu_adult",
     "desc": "화남전자 후원 말라위 장애예술인 지원(일반 해외구호·아동결연은 제외)",
     "patterns": [r"화남전자",
                  r"말라위[^.]{0,30}(?:장애\s*)?(?:예술|미술|작가|공예|음악|미술인)",
                  r"(?:예술|미술|작가|공예|음악)[^.]{0,30}말라위"]},
    {"id": "kac", "name": "KAC 아트라운지", "level": "leaf", "parent": "edu_adult",
     "desc": "KAC 아트라운지 연계 사업",
     "patterns": [r"KAC\s*아트\s*라운지", r"아트\s*라운지", r"아트라운지", r"KAC\s*[Aa]rt\s*[Ll]ounge",
                  r"KAC"]},
    # ─ 체육 상위 ─
    {"id": "sports", "name": "체육", "level": "top", "parent": "",
     "desc": "장애 청소년 체육 지원 사업을 묶은 상위 분류(세부 사업의 합집합, 중복 없음)",
     "patterns": []},
    {"id": "jump", "name": "점프", "level": "leaf", "parent": "sports",
     "desc": "장애 청소년 체육·신체활동 지원 사업 '점프'",
     "patterns": [r"점프\s*프로젝트", r"점프\s*스포츠", r"점프\s*교실",
                  r"점프[^.]{0,20}(?:장애\s*청소년|운동선수|체육|스포츠)",
                  r"(?:장애\s*청소년|운동선수|체육)[^.]{0,20}점프",
                  r"저소득\s*장애\s*청소년\s*운동선수"]},
    {"id": "hana_power_on", "name": "하나파워온", "level": "leaf", "parent": "sports",
     "desc": "하나카드 후원 장애 청소년 체육 지원 사업(하나 파워 ON)",
     "patterns": [r"하나\s*파워\s*온", r"하나파워온", r"하나\s*power\s*on", r"hana\s*power\s*on"]},
    # ─ 그 밖의 사업(상위 분류) ─
    {"id": "arte", "name": "브릿지온 아르떼", "level": "top", "parent": "",
     "desc": "발달장애 예술인 미술 작업 기반 전시·아트상품·체험",
     "patterns": [r"브릿지온\s*아르떼", r"브릿지온아르떼", r"아르떼\s*展", r"아르떼전",
                  r"WON\s*아르떼", r"원\s*아르떼", r"bridge\s*on\s*arte", r"아르떼\s*작가",
                  r"아르떼\s*소속", r"브릿지온\s*작가"]},
    {"id": "ensemble", "name": "브릿지온 앙상블", "level": "top", "parent": "",
     "desc": "성인 발달장애 연주자 예술단(연주·강의 결합 공연)",
     "patterns": [r"브릿지온\s*앙상블", r"브릿지온앙상블", r"앙상블\s*팀", r"체임버\s*오케스트라",
                  r"브릿지온\s*콘서트", r"브릿지온\s*오케스트라", r"황가람"]},
    {"id": "awareness", "name": "장애인식개선교육", "level": "top", "parent": "",
     "desc": "문화·예술 체험형 법정의무교육(사회적 장애인식개선교육)",
     "patterns": [r"장애인\s*인식\s*개선", r"장애인식개선", r"인식개선\s*교육", r"인식\s*개선\s*교육",
                  r"아이\s*엠\s*어\s*뮤지션", r"법정\s*의무\s*교육", r"인권\s*교육", r"인식개선\s*캠페인"]},
    {"id": "awareness_work", "name": "직장 내 장애인식개선교육", "level": "leaf", "parent": "awareness",
     "desc": "기업·기관 직장 내 장애인식개선교육(법정의무교육)",
     "patterns": [r"직장\s*내\s*장애인?\s*식?\s*개선", r"직장\s*내\s*교육", r"사업주\s*교육",
                  r"직장인\s*인식\s*개선", r"직장\s*내\s*장애인식"]},
    {"id": "employ", "name": "발달장애 예술인 고용연계", "level": "top", "parent": "",
     "desc": "기업 채용 연계·직무 개발·일자리",
     "patterns": [r"고용\s*연계", r"고용연계", r"취업", r"채용", r"일자리", r"직무", r"고용\s*협약", r"파트너스"],
     "require": [r"발달\s*장애", r"장애인", r"예술인"]},
    {"id": "exhibit", "name": "전시 및 문화예술 행사", "level": "top", "parent": "",
     "desc": "전시회·개인전·특별전·공연·콘서트·아트페어 등",
     "patterns": [r"전시", r"개인전", r"특별전", r"작품전", r"기획전", r"아트\s*페어", r"아트페어",
                  r"콘서트", r"공연", r"정기\s*연주회", r"연주회", r"축제", r"행사", r"갤러리", r"展"]},
    {"id": "other", "name": "기타 문화예술센터 사업", "level": "top", "parent": "",
     "desc": "위 분류에 해당하지 않는 센터·브릿지온 관련 문서",
     "patterns": [], "fallback": True},
]

# 기업·기관 사전. 여기에 없는 이름은 '함께 언급' 집계에 나오지 않는다.
# 2026-12-16: '주한영국대사관'(별칭 '영국대사관'·'주한영국')을 사전에서 빼고 재집계했다.
#   보도에 전시 장소로 이름이 오른 기관이라 협력·후원 기관으로 세지 않는다.
# 2026-12-17: '파라다이스복지재단'·'신한은행'도 사전에서 빼고 재집계했다(사용자 확인).
#   두 곳 모두 센터 협력기관이 아니라, 기관 목록·표·보고서 어디에도 나오지 않게 한다.
# 2026-12-17: '하나금융그룹'(별칭 '하나금융'·'하나은행')도 같은 방식으로 사전에서 뺐다(사용자 확인).
#   하나금융 계열은 협력기관이 아니므로 기관 목록·표·보고서 어디에도 나오지 않는다.
#   '하나카드'는 별개 기업이며 협력 확인 그대로 둔다.
ORGS = [
    ("우리은행", "기업", ["우리은행", "WON뱅킹", "우리WON", "우리금융"]),
    ("SC제일은행", "기업", ["SC제일은행", "SC은행", "SC銀"]),
    ("KB국민카드", "기업", ["KB국민카드"]),
    ("KB국민은행", "기업", ["KB국민은행", "KB금융"]),
    ("KB손해보험", "기업", ["KB손해보험"]),
    # '하나카드'만 둔다(2026-12-16 추가). '하나금융그룹'·'하나은행'은 2026-12-17 사전에서 제외.
    ("하나카드", "기업", ["하나카드", "Hana Card"]),
    ("IBK기업은행", "기업", ["IBK기업은행", "IBK", "드림윙즈"]),
    ("화남전자", "기업", ["화남전자"]),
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
# 2026-12-16: '하나카드'만 추가(하나은행·하나금융그룹은 넣지 않는다).
# 2026-12-17: 'KS한국고용정보' 추가(《저마다의 자리에서》 전시·'밀알 브릿지온 파트너스' 2호 · 사용자 확인).
# 2026-12-17: 'IBK기업은행' 추가(IBK드림윙즈 후원사 · 사용자 확인).
# 2026-12-17: '한국공항공사' 추가(KAC 아트라운지 발달장애인 미술작가 양성사업 · 사용자 확인).
#
# ★ 협력 확인 기관은 이 목록 한 곳에서만 관리한다. 목록을 고친 뒤
#   `python3 scripts/sync_partners.py` 를 실행하면 data/report.json의
#   meta.confirmed_partners·orgs[].confirmed가 같은 값으로 맞춰진다.
#   화면(app.js)·보고서(report.js)는 report.json의 목록만 읽으므로, 화면 코드는 고치지 않는다.
CONFIRMED_PARTNERS: list[str] = [
    "우리은행", "SC제일은행", "KB국민카드", "코이카", "하나카드", "IBK기업은행", "한국공항공사",
    "KS한국고용정보",
]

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
    # 2026-12-16: 공식 인스타그램(@miral_official_) 게시물을 자체 홍보와 구분해 따로 센다.
    "ig": "자체 홍보(인스타그램)",
    "yt": "유튜브 영상",
}
CHANNEL_ORDER = ["press", "inst", "corp", "blog", "visitor", "own", "ig", "yt"]
CHANNEL_RULE = {
    "press": "네이버 뉴스 검색으로 수집된 기사, 또는 언론사 도메인의 웹문서",
    "inst": "공공·복지·문화예술 기관 도메인(.or.kr·.go.kr·.ac.kr 등) 또는 기관 명의 게시물",
    "corp": "기업 도메인·기업 명의 게시물(기업 사전 매칭)",
    "blog": "개인 블로그·웹문서 등 개인 작성 게시물",
    "visitor": "후기·관람·방문 표현이 있는 카페·블로그 게시물",
    "own": "재단 홈페이지·공식 블로그·자체 유튜브 채널·재단 운영 카페",
    "ig": "재단 공식 인스타그램(@miral_official_) 게시물",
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
    # 2026-12-16 1순위(분류 점검) 추가: 행사 이름이 붙은 기업 인식개선 행사를 일반 분류보다 먼저 잡는다.
    ("LG유플러스 장애인의 날 인식개선 콘서트", r"LG\s*U\+|LG유플러스|인클루시브\s*데이|Inclusive\s*Day"),
    ("마스턴투자운용 인식개선교육", r"마스턴"),
    ("기업·지자체 장애인식개선교육", r"장애인식개선|장애\s*인식\s*개선\s*교육|장애인식\s*교육"),
    ("기업·지자체 장애인식개선교육", r"(구로구|송파구|서해구)[^.]{0,40}(교육|공연)"),
    ("기업·지자체 장애인식개선교육", r"장애인?\s*인식\s*개선\s*(?:교육|콘서트|프로그램|캠페인|행사)"),
    ("장애문화예술 임팩트 컨퍼런스", r"임팩트\s*컨퍼런스|콘퍼런스|컨퍼런스|후원[을만]?\s*넘어|33억"),
    ("디자인아트페어 참가", r"디자인\s*아트\s*페어"),
    ("대한민국민화아트페어 참가", r"민화\s*아트\s*페어|K-?MINAF"),
    ("《렛츠 플레이 아트전》 참여", r"렛츠\s*플레이\s*아트|Let'?s\s*Play\s*Art"),
    ("브릿지온 파트너스 위촉", r"브릿지온\s*파트너스|파트너스\s*2호"),
    ("Bridge 4Us 전시", r"Bridge\s*4\s*Us|브릿지\s*포\s*어스"),
    ("IBK 드림윙즈 작가 육성", r"드림윙즈"),
    ("하나아트온 자체 공모·전시", r"하나\s*아트\s*온|하나아트온|하나\s*art\s*on"),
    ("하나파워온 체육 지원", r"하나\s*파워\s*온|하나파워온|하나\s*power\s*on"),
    ("밀알첼로앙상블 날개 연주", r"첼로\s*앙상블|밀알\s*첼로"),
    # 2026-12-16 1순위(분류 점검) 추가: 미분류 문서 전수 검토에서 확인된 행사 묶음.
    ("브릿지온 아르떼 정기전 《경계의 미학》", r"경계의\s*미학"),
    ("KS한국고용정보 《저마다의 자리에서》 전시", r"저마다의\s*자리에서"),
    ("브릿지온 아르떼 파리 국제 전시", r"한불\s*수교|김성찬|김수광|윤인성|파리\s*국제\s*전시"),
    ("세계 자폐인의 날 오프닝 공연", r"세계\s*자폐인의\s*날|자폐\s*인의\s*날"),
    ("브릿지온 아르떼 찾아가는 전시(대구 물빛서원)", r"찾아가는\s*전시|물빛서원"),
    ("롯데컬처웍스 배리어프리 영화 상영회", r"롯데\s*컬처\s*웍스|롯데컬처웍스|배리어프리\s*영화|청각장애인\s*초청\s*영화"),
    ("KAC 아트라운지 사업", r"KAC\s*아트\s*라운지|KAC아트라운지|아트\s*라운지"),
    ("점프 대상자 모집·장애청소년 선수 지원", r"점프\s*\(?JUMP\)?|점프[^.]{0,20}(?:대상자|장애\s*청소년|운동선수)"),
    ("시집 《그 바닷가에는 꽃들이 피어난다》 출간 펀딩", r"그\s*바닷가에는|해피빈\s*펀딩"),
    ("오티즘 엑스포 참가", r"오티즘\s*엑스포|Autism\s*Expo"),
    # '열음'은 피아니스트 '손열음'과 겹치므로 성(姓) 앞 글자가 '손'인 경우는 뺀다.
    ("열음 미술교육", r"(?<!손)열음(?!악|식|료)"),
    ("아슈리온 미술교육", r"아슈리온"),
    ("마음으로 그린 기적", r"마음으로\s*그린\s*기적"),
]

# 우리은행: 2026-11-20~22 온라인 전시(WON 아르떼 갤러리 4회차) 기사는 제목·요약에
# 'WON 아르떼'가 없어도 같은 행사로 보고 날짜 창으로 묶는다. 12-15 기획 기사는 따로 둔다.
WON_ARTE_ISSUE = "우리은행 WON 아르떼 갤러리"
WON_SOCIAL_ISSUE = "우리은행 사회공헌"
WON_ARTE_WINDOW = ("2026-11-19", "2026-11-23")
WON_ARTE_CUES = re.compile(r"(우리은행|우리금융|우리WON|WON\s*뱅킹)")
WON_ARTE_EVENT = re.compile(r"(온라인\s*전시|전시|갤러리|발달장애\s*작가|발달장애\s*미술인|다정한\s*동물)")

PROG_RE = {p["id"]: [re.compile(x, re.I) for x in p["patterns"]] for p in PROGRAMS if p["patterns"]}
PROG_BY_ID = {p["id"]: p for p in PROGRAMS}
# 문서 태그가 붙을 수 있는 노드 = 패턴이 있는 사업(leaf + 상위로도 쓰이는 단일 사업)과 fallback('기타')
MATCHABLE_IDS = [p["id"] for p in PROGRAMS if p["patterns"] or p.get("fallback")]
CHILDREN = {}
for p in PROGRAMS:
    CHILDREN.setdefault(p["parent"], []).append(p["id"])


def _fill_ancestry():
    for p in PROGRAMS:
        path, cur = [], p
        while cur:
            path.append(cur["name"])
            cur = PROG_BY_ID.get(cur.get("parent") or "")
        p["path"] = list(reversed(path))
        p["group"] = p["path"][0]


_fill_ancestry()


def descendants(pid):
    """그 사업(상위·영역 포함)에 속한 태그 id 집합. 상위는 하위의 합집합이다."""
    node = PROG_BY_ID.get(pid)
    if not node:
        return set()
    out = set()
    if node.get("patterns") or node.get("fallback"):
        out.add(pid)
    for c in CHILDREN.get(pid, []):
        out |= descendants(c)
    return out


ISSUE_RE = [(n, re.compile(p)) for n, p in ISSUES]
ORG_OBJ = [{"id": f"org{i:02d}", "name": n, "type": t, "aliases": a,
            "confirmed": 1 if n in CONFIRMED_PARTNERS else 0} for i, (n, t, a) in enumerate(ORGS, 1)]
ORG_RE = [(o["id"], o["name"], [re.compile(re.escape(x), re.I) for x in o["aliases"]]) for o in ORG_OBJ]


def host_of(url):
    try:
        return urlsplit(url).netloc.lower()
    except ValueError:
        return ""


# ── 발췌문 정제 ──────────────────────────────────────────────────────────
# 네이버 검색·뉴스 페이지를 긁어 오면 '새 창 열림', 'Keep에 저장' 같은 화면 버튼 글자가
# 본문 사이에 섞여 들어온다. 발췌문(n)에는 이런 수집 노이즈를 남기지 않는다(2026-12-17).
# 화면(app.js cleanText)도 같은 목록으로 한 번 더 걸러 예전 데이터도 깨끗하게 보이게 한다.
NOISE_PATTERNS = [
    r"새\s*창\s*열림", r"Keep에\s*저장", r"Keep에\s*바로가기", r"네이버\s*뉴스",
    r"이미지\s*갯수", r"동영상\s*갯수",
    r"댓글\s*0\b", r"다른\s*공유\s*찾기", r"전자점자\s*다운로드",
    r"본문\s*글씨\s*(?:키우기|줄이기)", r"메인메뉴\s*바로가기", r"본문내용\s*바로가기",
]
NOISE_RE = re.compile("|".join(NOISE_PATTERNS))


def clean_excerpt(s: str) -> str:
    """발췌문에서 수집 화면의 버튼·안내 문구를 걷어낸다."""
    t = NOISE_RE.sub(" ", str(s or ""))
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"^[·•▲\-\s]+|\s*[·•]\s*$", "", t)
    return t.strip()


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
    if h.endswith("instagram.com") and (it.get("source") or it.get("src")) == "instagram":
        return True          # 공식 인스타그램(@miral_official_) 수집분
    if h.endswith("blog.naver.com") and blog_id(it.get("link") or "") == OWN_BLOG_ID:
        return True
    if (it.get("source") or it.get("src")) == "youtube" and (it.get("author") or it.get("a")) in OWN_CHANNELS:
        return True
    return False


# ── 포함·제외 판정 (2026-12-16 기준) ───────────────────────────────────────
# '밀알'과 사업명 또는 후원기업명이 함께 나오면 포함.
# 하나카드의 일반 카드 상품·이벤트, 하나은행·하나금융 일반 기사, 재단의 일반 해외구호·아동결연은 제외하고,
# 센터 사업이 확인되지 않는 애매한 문서는 ambiguous()로 따로 뽑아 보고한다.
PROJECT_CUES = re.compile(
    r"(하나\s*아트\s*온|하나아트온|하나\s*파워\s*온|하나파워온|하나\s*art\s*on|하나\s*power\s*on|"
    r"첼로\s*앙상블|밀알\s*첼로|알레그로|KB\s*봄|봄\s*프로젝트|열음|아슈리온|마음으로\s*그린\s*기적|"
    r"드림윙즈|화남전자|KAC|아트\s*라운지|직장\s*내\s*장애인식|점프\s*프로젝트|점프\s*사업|"
    r"WON\s*아르떼|WON아르떼|원\s*아르떼|아르떼\s*갤러리)", re.I)
SPONSOR_CUES = re.compile(r"(하나카드|KB국민카드|IBK기업은행|우리은행|SC제일은행|코이카|화남전자)", re.I)
MILAL = re.compile(r"밀알|브릿지온")
# '밀알' 표기가 없어도 사업·후원기업 맥락으로 센터 사업이 확인되는 이름(2026-12-16 보완)
STRONG_NAME = re.compile(r"(드림\s*윙즈|알레그로|아슈리온|화남전자|첼로\s*앙상블|마음으로\s*그린\s*기적)", re.I)
STRONG_CONTEXT = re.compile(r"(발달\s*장애|장애인|정기\s*연주회|IBK|KB\s*국민카드|예술|미술|작가|전시)", re.I)
# 'KAC 아트라운지'는 한국공항공사가 발달장애인 미술작가를 양성하는 사업으로 밀알문화예술센터가 수행한다.
# 2026-12-16 사용자 확인 → '밀알' 표기가 없어도 센터 사업으로 포함한다. 다만 다른 기관의 '아트라운지'까지
# 끌어오지 않도록 'KAC'가 함께 붙은 표기만 본다(서울문화예술교육센터·용산어린이정원 등의 '아트라운지'는 제외).
KAC_PROJECT = re.compile(
    r"(KAC\s*아트\s*라운지|KAC\s*아트라운지|KAC\s*아트라운지|KAC아트\s*라운지|KAC아트라운지|"
    r"KAC\s*[Aa][Rr][Tt]\s*[Ll][Oo][Uu][Nn][Gg][Ee])")
# ‘예술·교육 맥락’인지 보는 느슨한 단서(사업명 없이 기업만 나오는 문서를 걸러 낸다).
ART_DOMAIN = re.compile(r"예술|미술|음악|전시|문화|교육|체육|작가|공연|무용|창작|아트|미술관|갤러리")
CARD_PRODUCT = re.compile(
    r"(신용\s*카드|체크\s*카드|카드\s*(?:출시|론칭|발급|혜택|이벤트|캐시백|포인트|할인|결제|프로모션|리워드)|"
    r"연회비|무이자\s*할부|카드\s*고객|결제\s*혜택|페이백)")
BANK_GENERAL = re.compile(r"(하나은행|하나금융그룹|하나금융)")
MALAWI_GENERAL = re.compile(
    r"(아동\s*결연|결연\s*아동|해외\s*구호|긴급\s*구호|식수|우물|어린이\s*급식|급식\s*지원|의료\s*지원|"
    r"보육원|학교\s*건립|마을\s*개발)")
# 우리은행 'WON 아르떼 갤러리'는 밀알문화예술센터가 함께 하는 전시다(2026-03 네 번째 기획전 보도 다수).
# '밀알' 표기가 없는 기사도 우리은행·전시 맥락이면 센터 사업으로 본다.
WON_ARTE_PROJECT = re.compile(r"(WON\s*아르떼|WON아르떼|원\s*아르떼|아르떼\s*갤러리)", re.I)
WON_ARTE_CUE = re.compile(r"(우리은행|우리WON|우리금융|우리원|WON\s*뱅킹)", re.I)
WON_ARTE_CONTEXT = re.compile(r"(전시|갤러리|발달\s*장애|작가|미술|예술)")
KAC_ONLY = re.compile(r"KAC")
KAC_ART = re.compile(r"(KAC\s*아트|아트\s*라운지|아트라운지)")


def _t(it):
    return text_of(it)


def is_one_artbus(it):
    """제목·요약에 '하나 아트버스'/'하나아트버스'가 있으면 True(센터 사업 아님)."""
    return bool(ONE_ARTBUS.search(text_of(it)))


def WON_PROJECT(it):
    """우리은행 WON 아르떼 갤러리 문서인지(우리은행 표기 + 전시·작가 맥락)."""
    t = _t(it)
    return bool(WON_ARTE_PROJECT.search(t) and WON_ARTE_CUE.search(t) and WON_ARTE_CONTEXT.search(t))


def relevance(it, ignore_one_artbus=False):
    if not ignore_one_artbus and is_one_artbus(it):
        return "none"
    if is_own(it):
        return "own"
    t = flat(_t(it))
    if REGIONAL.search(t):
        return "regional"
    if any(w in t for w in EXCLUDE_WORDS):
        return "none"
    if any(c in t for c in CORE):
        return "ext"
    # 센터가 수행하는 한국공항공사 'KAC 아트라운지' 사업은 '밀알' 표기가 없어도 포함한다(2026-12-16).
    if KAC_PROJECT.search(_t(it)):
        return "ext"
    # 우리은행 'WON 아르떼 갤러리'도 '밀알' 표기 없이 보도되므로 우리은행·전시 맥락이면 포함한다.
    if WON_PROJECT(it):
        return "ext"
    # 새로 수집한 문서는 ‘밀알’에 사업명이나 (후원기업 + 예술·교육 맥락)이 함께 있어야 센터 사업으로 본다.
    if MILAL.search(t) and (PROJECT_CUES.search(_t(it))
                            or (SPONSOR_CUES.search(_t(it)) and ART_DOMAIN.search(_t(it)))):
        return "ext"
    # ‘밀알’ 표기가 없어도 사업명·후원기업 맥락이 뚜렷하면 센터 사업으로 센다(예: KB 알레그로 정기연주회, IBK드림윙즈 전시회).
    if STRONG_NAME.search(_t(it)) and STRONG_CONTEXT.search(_t(it)):
        return "ext"
    return "none"


def ambiguous(it):
    """포함·제외를 바로 정하기 어려운 문서의 사유(문자열) 또는 None.

    명확한 제외(일반 카드 상품·하나은행 일반·말라위 일반 구호)는 excluded_reason()이 먼저 가려낸다.
    """
    t = _t(it)
    if not MILAL.search(flat(t)):
        return None
    if "아슈리온" in t and not re.search(r"예술|미술|작가|전시|공예|아트", t):
        return "아슈리온코리아 일반 사회공헌·협약 기사로 보임(센터 미술 사업명 확인 안 됨)"
    if "말라위" in t and re.search(r"화남전자|(?:장애|예술|미술|작가|공예)", t) and "화남전자" not in t:
        return "말라위 언급이 있지만 화남전자·장애예술인 지원 사업인지 확인되지 않음"
    if KAC_ONLY.search(t) and not KAC_ART.search(t):
        return "'KAC'가 아트라운지가 아닌 다른 기관·행사(한국공항공사 등)일 수 있음"
    if re.search(r"(하나카드|KB국민카드|IBK기업은행|우리은행|SC제일은행)", t) and ART_DOMAIN.search(t) and not PROJECT_CUES.search(t):
        return "후원·협력 기업과 예술·교육 맥락은 있지만 센터 사업명이 확인되지 않음"
    return None


def excluded_reason(it, ignore_one_artbus=False):
    """명확히 제외하는 문서의 사유(문자열) 또는 None."""
    t = _t(it)
    if not ignore_one_artbus and ONE_ARTBUS.search(t):
        return ONE_ARTBUS_REASON
    if not MILAL.search(flat(t)):
        if (STRONG_NAME.search(t) and STRONG_CONTEXT.search(t)) or KAC_PROJECT.search(t):
            return None
        return "밀알과 무관"
    if REGIONAL.search(flat(t)):
        return "다른 지역 밀알 법인"
    if any(w in flat(t) for w in EXCLUDE_WORDS):
        return "굿윌스토어 등 센터와 무관"
    if "하나카드" in t and CARD_PRODUCT.search(t) and not PROJECT_CUES.search(t):
        return "하나카드 일반 카드 상품·이벤트"
    if BANK_GENERAL.search(t) and not PROJECT_CUES.search(t) and "하나카드" not in t:
        return "하나은행·하나금융그룹 일반 기사"
    if "말라위" in t and not re.search(r"화남전자|(?:예술|미술|작가|공예|음악)", t):
        return "말라위 일반 해외구호·아동결연"
    if "말라위" in t and MALAWI_GENERAL.search(t) and not re.search(r"화남전자|장애\s*예술", t):
        return "말라위 일반 해외구호·아동결연"
    if WON_PROJECT(it):
        return None
    if not PROJECT_CUES.search(t) and not ART_DOMAIN.search(t):
        return "재단 일반 사업·채용·행정 기사(센터 사업 아님)"
    return None


# 같은 후원사(KB국민카드)의 세 사업은 기사 본문에 늘 나란히 소개된다.
# 제목이 그중 한 사업만 가리키면, 나머지는 본문의 사업 소개 문구로만 나온 것이므로 붙이지 않는다.
# (2026-12-17: ‘KB 알레그로’ 기사에 ‘KB 봄’·‘점프’가 함께 붙던 과잉 태그 보완)
KB_SIBLINGS = ("kb_bom", "kb_allegro", "jump")


def programs_of(it):
    t = text_of(it)
    title = it.get("title") or it.get("t") or ""
    hits = []
    for p in PROGRAMS:
        if p.get("fallback"):
            continue
        if not p.get("patterns"):
            continue          # 상위·영역(컨테이너) 노드는 문서에 직접 붙지 않는다
        rx = PROG_RE.get(p["id"]) or []
        if any(r.search(t) for r in rx):
            req = p.get("require")
            if req and not any(re.search(x, t) for x in req):
                continue
            hits.append(p["id"])
    title_kb = [h for h in hits if h in KB_SIBLINGS
                and any(r.search(title) for r in (PROG_RE.get(h) or []))]
    if len(title_kb) == 1:
        hits = [h for h in hits if h not in KB_SIBLINGS or h == title_kb[0]]
    return hits or ["other"]


def channel_of(it, own):
    src = it.get("source") or it.get("src")
    if src == "instagram":          # 공식 인스타그램 수집분은 자체 홍보 중에서도 따로 센다
        return "ig"
    if own:
        return "own"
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
    # 11.20 금융권 종합 기사 중 제목·요약에 '우리은행' 없이 전시만 설명한 경우도 같은 행사로 분류한다.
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
        "n": clean_excerpt((raw.get("snippet") or raw.get("n") or "").strip()),
        "d": d,
        "l": raw.get("link") or raw.get("l") or "",
        "a": (raw.get("author") or raw.get("a") or "").strip(),
        "own": 1 if kind == "own" else 0,
        "prog": programs_of(raw),
        "ch": chan,
        "orgs": orgs_of(raw),
        "iss": issue_of(raw),
    }


def retag(it):
    """이미 저장된 레코드의 사업·채널·기관·이슈 태그를 지금 규칙으로 다시 계산한다."""
    kind = "own" if it.get("own") else "ext"
    rec = dict(it)
    rec["n"] = clean_excerpt(it.get("n") or "")
    rec["prog"] = programs_of(it)
    rec["ch"] = channel_of(it, kind == "own")
    rec["orgs"] = orgs_of(it)
    rec["iss"] = issue_of(it)
    return rec


def video_relevant(v):
    """유튜브 영상 필터: 외부 언급 또는 센터 관련 자체 홍보 영상만 남긴다."""
    t = flat((v.get("t") or v.get("title") or "") + " " + (v.get("n") or v.get("snippet") or ""))
    ch = v.get("ch") or v.get("channel") or ""
    if ch in OWN_CHANNELS:
        return bool(OWN_RELEVANT.search(t))
    if any(c in t for c in CORE):
        return True
    return bool(MILAL.search(t) and (PROJECT_CUES.search(t) or SPONSOR_CUES.search(t)))
