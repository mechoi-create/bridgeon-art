# 브릿지온아르떼 작품관리 v7.1 (GitHub Pages)

밀알복지재단 브릿지온아르떼 작품관리 화면을 구글 앱스 스크립트에서 일반 웹 서버(GitHub Pages)로 옮긴 정적 사이트입니다.

- 주소: https://mechoi-create.github.io/bridgeon-art/
- 라벨 인쇄: https://mechoi-create.github.io/bridgeon-art/labels.html?labels=W00001,W00002
- QR: https://mechoi-create.github.io/bridgeon-art/?id=W00001

## 구조

- `index.html` — 작품관리 화면(현황·작품·기록 등). 기존 Apps Script `Index.html`과 같은 화면이며, 서버 호출만 `google.script.run` → `fetch(JSON API)`로 바뀌었습니다.
- `labels.html` — 작품 라벨 인쇄. 기존 `Labels.html`과 같습니다.
- `apps-script/Api.gs` — Apps Script 쪽에 추가한 JSON API입니다(비밀번호 자리만 `__KEY__`로 가려 둔 사본). 실제 배포본은 편집기에 있습니다.

## 데이터

- 시트·기능·데이터는 그대로이며, 화면은 Apps Script 웹 앱(`/exec`)의 JSON API를 통해 읽고 씁니다.
- 모든 API 호출에는 팀 입장 비밀번호가 함께 가고, 서버가 확인한 뒤에만 데이터를 돌려줍니다. 이 파일들에는 비밀번호가 들어 있지 않습니다.
- 한 번 입장하면 그 브라우저(localStorage `bridgeon_key_v7`)에 기억되어 다시 묻지 않습니다.
- 화면은 직전 데이터를 브라우저에 저장해 두고 열자마자 먼저 그린 뒤 최신 데이터로 조용히 갱신합니다(기존 v6.33c 캐시와 같은 방식).

## v7.1 — 입장할 때 이름 남기기

- 입장 화면에서 **이름 + 팀 입장 비밀번호**를 함께 받습니다. 이름은 그 브라우저(localStorage `bridgeon_user_v7`)에 기억되어 다음부터는 묻지 않습니다.
- 헤더의 `👤 이름` 배지를 누르면 이름만 바꿀 수 있습니다(비밀번호는 다시 묻지 않음). 취소하면 그대로입니다.
- 모든 API 호출(body의 `user`, JSONP의 `&user=`)에 그 이름이 함께 가고, 서버는 그 실행 동안 `who_()`가 그 이름을 쓰게 해 `변경기록`의 `처리자` 열에 남깁니다. 이름 없이 호출되면 예전처럼 실행 계정(`mechoi@miral.org`)으로 남습니다.
- 이미 비밀번호가 저장된 기기는 이름만 한 번 물어봅니다.
