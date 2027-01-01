# 도시 뉴스와 이벤트

서울에서 그날 일어나는 일을 만들고, 화면과 세계에 반영하는 층입니다. 코드는 Vite 번들 밖(`public/news/news.js`, `news.css`)에 있고 시작 버튼 뒤 한 번 불러옵니다 (`src/main.js` ensureNews).

## 무엇이 어디서 나오나

| 사건 | 근거 | 세계 반영 |
|---|---|---|
| 출퇴근 정체, 휴일 나들이 정체 | 시민 시뮬레이션(SeoulSim) 출발 시각 분포와 평일 자치구 간 이동 상위 쌍 (`public/data/news/pulse.json`) | 구간 안 차량 최고 속도를 낮춤 (경찰, 구급, 소방차 제외) |
| 설날, 추석 귀성, 귀경 | 공통 음력 명절 표 (`public/lib/kr-holidays.js`의 `LUNAR`) | 서초 나들목 일대 정체, 시내 보행 인파 0.55~0.75배 |
| 공휴일 | 양력 공휴일 표 | 시내 인파 0.85배 |
| 축제, 행사 | 실제 장소 좌표와 해마다 열리는 시기, 일반 명칭 | 행사장 인파 배율, 관객이 무대 쪽을 보고 섬 (`npc-places.js` ex), 주변 정체 |
| 장날 | `seoul-markets.json` 시장마다 주 1회, 명절 앞 3일은 매일 | 시장 주변 인파, 손님 |
| 사고, 공사, 화재, 상수도, 열차 지연 | 2시간 칸마다 확률 0.42, 위치는 이동 많은 자치구 쌍 사이 | 주변 정체, 가까워지면 도로 위로 붙음 |
| 게임 날씨 소식 (큰비, 많은 눈, 뿌연 공기, 무더위, 강추위) | 현재 날씨 상태(비, 눈, 연무)와 실시간 기온, 계절 | 침수,결빙 지점 정체, 시내 인파 감소 |

같은 KST 날짜와 시각이면 누구에게나 같은 사건이 나옵니다 (문자열 해시 결정적). 배율과 확률은 모두 추정치(`est: true`)입니다. 실존 정치인, 기업, 상표는 쓰지 않습니다.

설날과 추석, 부처님오신날은 [한국천문연구원 음양력변환계산](https://astro.kasi.re.kr/kor/life/pageView/8)의 평달 1월 1일, 8월 15일, 4월 8일을 따릅니다. 표는 2025년부터 2046년까지입니다. 미래의 휴일은 현행 규칙을 적용한 추정이며 임시공휴일을 미리 정하지 않습니다.

Seollal, Chuseok and Buddha's Birthday use days 1/1, 8/15 and 4/8 of regular lunar months in the [Korea Astronomy and Space Science Institute calendar](https://astro.kasi.re.kr/kor/life/pageView/8). The table covers 2025 through 2046. Future holidays are projections under current rules. The simulation does not predict one-off holidays.

## 전국 (서울 밖)

`public/data/news/korea.json`: 지역 축제 15개(진해 군항제, 보령 머드, 부산 불꽃, 진주 유등, 화천 산천어 등, 해마다 열리는 대략의 시기), 오일장 20곳(실제 장날 끝자리, 헤럴드K 2025-01-24 장날별 목록), 명절 고속도로 하행,상행 정체 5구간과 여름 주말 나들이 정체 2구간, 8개 대도시 출퇴근 정체, 시도별 계절 특보(장마 호우, 태풍, 폭염, 대설, 한파, 황사, 산불; 확률 추정). 서울 특보는 지금 날씨 상태에서만 나옵니다. 지금 있는 시도는 서울 자치구 중심과 `reg`(korea-atlas.json regions를 옮긴 것) 중 가장 가까운 곳으로 정합니다. 띠와 속보에는 지금 시도, 40km 안, 전국 공통(명절, 태풍, 귀성 고속도로)만 나오고, 폰 뉴스 앱 '전국' 탭에서 17개 시도를 모두 봅니다. 지역 호우, 태풍, 대설 특보 안에 들어가면 하늘 날씨도 비나 눈으로 바뀌고, 나가면 되돌립니다. korea-atlas regions가 바뀌면 korea.json reg도 다시 옮깁니다 (tests/news.mjs가 개수를 봅니다).

## 사건이 바꾸는 행동

- 사고, 공사, 화재, 상수도: 가까워지면(900m) 도로 위로 붙고 통제 지점이 생깁니다. 바깥 차로를 막는 콘 테이퍼 9개, 차단벽, 빨강,파랑 경광등, 화재는 연기 기둥. 30m 안 차량은 콘 옆으로 시속 6km 남짓으로 비켜 갑니다. 보도에는 구경꾼 9명(셋에 하나 휴대폰 촬영), 차로 가장자리에는 손짓하는 수신호 경찰.
- 행사 통제(정체 0.5 이상 축제): 가장 가까운 도로 양쪽 보도 경계에 바리케이드 줄과 경광등, 수신호 경찰.
- 마라톤: 코스(`events.json` path)를 따라 주자 40명이 플레이어 앞뒤 300m에 줄지어 달립니다.
- 사건 사람은 `npc-places.js` ex 목록 앞에 들어가 평소 서 있는 사람보다 먼저 자리를 받습니다 (public/npc/npc.js 한도 +44).
- 서울 밖 시민 시뮬레이션: `korea.json` pulses에 id를 넣고 `public/data/news/pulse-<id>.json`(pulse.json과 같은 모양에 `sd` 시도 이름)을 두면 그 도시 출퇴근 정체가 시뮬레이션에서 나옵니다.

## 화면

- 위 가운데 뉴스 띠: 지금 진행 중인 사건을 가까운 것, 중요한 것 순으로 7초마다 돌려 보여 줍니다. 새 사건은 빨간 속보로 9초. 누르면 폰 뉴스 앱. 조용할 때는 숨습니다.
- 지금 여기 카드: 행사,정체 구역 안에 들어가면 아래쪽에 12초 동안 인파 배율과 정체 정도를 보여 줍니다.
- 행사 표지: 6km 안 가까운 사건 5개를 하늘에 띄웁니다. `__game.shot` 촬영 중에는 숨습니다.
- 폰 뉴스 앱(📰): 지금, 맥박(자치구 체류 인구 시뮬레이션과 2025 생활인구 관측 비교, 많이 오가는 길), 소식(오늘 기록), 달력(45일 안 명절과 축제).

## 다른 모듈과 잇기

- `__game.news.post({ e, n, b, x?, z?, r?, crowd?, jam?, dur?, minor? })`: 소식을 올립니다. x, z를 주면 세계에도 반영됩니다. 1분 안 같은 제목은 한 번만.
- `__game.economy`, `__game.governance`, `__game.population`이 `on('event', fn)`을 가진 객체(또는 그것을 주는 함수)면 자동 구독합니다. 이벤트 `{ id, t, text, guName?, e?, type?, sector? }`.
- 폰 앱 등록: `(__game.phoneApps ||= []).push({ id, e, l, c, render(ui), live?, badge? })` 또는 `phone.addApp(def)`. ui는 `A, btn, row, card, m, note, h4, esc, dist, dd, dir, setNav, refresh, go, close, toast`.
- 시험: 주소 뒤 `?newsT=2026-10-03T19:30` 으로 KST 시각을 바꿉니다. `__game.news.setTime('2027-02-06T10:00')`.

## 다시 굽기

`node scripts/bake-city-pulse.mjs` (약 1초, 3만 명 7일, seed 1). `--check`로 커밋된 파일과 같은지 봅니다. 시뮬레이션 엔진이나 생활인구 자료가 바뀌면 다시 굽습니다. 시험: `node tests/news.mjs`.

## 실제 보도와 구별하기 (2026-12-11 점검)

띠 꼬리표는 "게임 뉴스", 새 사건은 "새 소식"입니다. 기상청 공식 용어(특보, 주의보, 경보)는 쓰지 않고 "(게임 날씨)"로 적습니다. 더위와 추위 소식은 실시간 서울 기온이 기상청 주의보 기준(체감 33도, 아침 영하 12도)에 닿을 때만 그 값을 말하고 날씨누리 확인을 안내합니다. 경제, 시정, 인구 소식 본문에는 "게임 ... 시뮬레이션" 출처가 붙습니다. 자세한 내용: [research/AUDIT-2026-12.md](research/AUDIT-2026-12.md), 문헌: [research/REFERENCES.md](research/REFERENCES.md).
