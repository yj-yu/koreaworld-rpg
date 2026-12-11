# Seoul World RPG 공공 API 키 발급 & 연동 가이드

모든 키는 **무료**이며 발급까지 각 3~5분이면 완료됩니다. 발급 후 채팅에 직접 붙여넣지 말고, 에이전트가 띄운 **시크릿 저장 카드**에 입력하거나 로컬 `.env` 파일에만 저장하세요 (`.env`는 `.gitignore` 처리됨).

---

## 1. [최우선] 국토교통부 V-World 오픈 API (`VWORLD_API_KEY`)
- **용도**: 서울 전역 GIS건물통합정보(정확한 건물 바닥 폴리곤 + 층수/높이), 행정경계, 연속지적도
- **발급 주소**: https://www.vworld.kr/dev/v4api.do
- **절차**:
  1. 회원가입/로그인 → 상단 `오픈API` → `인증키 발급`
  2. 서비스 유형: `개발용` (또는 `운영용`), 활용 도메인: `localhost` 및 Cloudflare Pages 도메인 입력
  3. **즉시 발급**됨 → 발급된 인증키를 `VWORLD_API_KEY`로 저장
- **주요 엔드포인트**: `https://api.vworld.kr/req/data` (데이터셋 `LT_C_SPBD` 도로명주소 건물, `LT_C_BULD` 건물통합정보, `BOX` 2km² 제한 → `scripts/fetch-vworld.mjs`가 자동 1km 타일 분할)
- **해외 IP / 대용량 팁**: V-World API는 해외 클라우드 IP에서 타임아웃될 수 있습니다. 한국 PC에서 `npm run fetch-vworld`를 실행하거나, [브이월드 공간정보 다운로드(dsId=5)](https://www.vworld.kr/dtmk/dtmk_ntads_s002.do?svcCde=NA&dsId=5)에서 **서울특별시 GIS건물일반공간정보(66MB) + GIS건물집합공간정보(24MB)** SHP 2개를 내려받아 `npm run import-vworld-shp`로 10초 만에 전체 69만 동을 변환하는 방식을 권장합니다.

## 2. [최우선] 공공데이터포털 (`DATA_GO_KR_API_KEY`)
- **용도**: 건축HUB 건축물대장(실제 지상/지하 층수,주용도,구조), 소상공인시장진흥공단 상가(상권)정보(1층 실제 상호,업종,층), 전국보안등,학교,자전거보관소
- **발급 주소**: https://www.data.go.kr/
- **절차**:
  1. 회원가입/로그인 후 아래 2개 API에서 **`활용신청`** 클릭 (**자동 승인**, 보통 10분~1시간 내 활성화):
     - `국토교통부_건축HUB_건축물대장정보 서비스` (표제부 조회)
     - `소상공인시장진흥공단_상가(상권)정보` (반경/행정동 상가 조회)
  2. 마이페이지 → `개발계정` → **일반 인증키 (Decoding)** 값을 `DATA_GO_KR_API_KEY`로 저장
- **주요 엔드포인트**: `https://apis.data.go.kr/1613000/BldRgstHubService/...`, `https://apis.data.go.kr/B553077/api/open/sdsc2/...`

## 3. [높음] 서울 열린데이터광장 (`SEOUL_OPEN_API_KEY`)
- **용도**: 서울시 T-GIS 차선,신호등,안전표지(OA-15537), 가로수,가로등, 따릉이 대여소, 버스노선/정류소, 지하철 역사/출구/심도
- **발급 주소**: https://data.seoul.go.kr/
- **절차**:
  1. 회원가입/로그인 → 상단 `인증키 신청` → 일반 인증키 신청 (**즉시 발급**)
  2. 발급된 인증키를 `SEOUL_OPEN_API_KEY`로 저장
- **주요 엔드포인트**: `http://openapi.seoul.go.kr:8088/{KEY}/json/...`

## 4. [선택] 국토정보플랫폼 / S-Map 오픈랩 (대용량 정적 파일)
- **국토정보플랫폼** (https://map.ngii.go.kr/): 수치지형도(1:1,000), 5m 수치표고모델(DEM), 2025 정사영상(건물 옥상 대표색 추출용) 무료 다운로드
- **S-Map 오픈랩** (https://openlab.eseoul.go.kr/): 서울시 3D 건물,교량,지형 데이터 제공 문의 및 공개 레이어 확인

## 5. 키 연동 확인 명령어
키를 저장한 뒤 아래 명령으로 3개 API 연결 상태를 한 번에 테스트합니다:
```bash
node scripts/check-apis.mjs
```

## E 키 도시 상호작용 (`__game.interact`)

- 코드: `public/interact/city-interact.js` (Vite 번들 밖, 시작 버튼 뒤 지연 로드), 표,문구,가격: `public/data/city-interact.json` (가격은 대표 예시값).
- E 키는 가까운 후보 하나를 고릅니다: 실제 상호 간판(`signInfo`, 편의점,카페,식당,약국,은행), 공원,한강 소품(벤치 앉기, 공중전화 116,131, 음수대, 운동기구, 한강 라면, 택배함, 우체통), 지하철역 개찰구(교통카드, 승강장 보기, 역 자판기), 버스 정류장(도착 예정, 기다렸다 자동 승차), 보행자 버튼(초록불 알림), 택시(길가). 후보가 없으면 기존 NPC 대화로 넘어갑니다.
- 결제는 퀘스트 지갑(`quests.addWon`) 하나를 씁니다. 따릉이는 휴대폰 앱(`__game.phone`)을 엽니다.
- 다른 모듈은 `__game.interact.register({ near(x, z, out) { out.push({ x, z, d, r, label, icon, run() {} }) } })`로 후보를 더할 수 있습니다.
