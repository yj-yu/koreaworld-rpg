# 전국 버스 노선 / Bus routes of Korea

실제 버스 노선, 정류장 차례, 첫차와 막차, 하루 횟수입니다. 시군마다 파일 하나를 적고 구우면 그 지역에서 버스가 그대로 다닙니다. 게임 코드는 고치지 않습니다.

Real bus routes, stop order, first and last bus and daily runs, one source file per city. Write the file, bake it, and buses in that region follow it. No game code change is needed.

부여군 600번 부여여객행은 같은 번호의 수정상가행과 다른 운행표를 쓴다. 2026-07-16 기준 한국교통안전공단 [노선](https://www.data.go.kr/data/15105964/fileData.do)과 [시간표](https://www.data.go.kr/data/15150451/fileData.do)에서 294000388의 기점 첫차, 막차와 횟수를 사용한다. 양쪽 자료의 이용허락범위는 제한 없음이다. 평일 중간 시각 및 정류장 차례는 추정이다. 충청권 자료를 다시 가져올 때 원본 15150451.csv를 raw/bus에 두고 충청권 생성기를 실행한다. 세 종류의 운행일, 기종점 정류장과 노선 ID가 일치하는 편도 노선만 원문을 사용한다. 타일과 도시 팩 생성 후 `node tests/chungcheong-origin.test.mjs`로 검증한다.

## 지역에서 하는 일 / Steps for one region

지역 id는 `data/bases/README.md`의 여덟 곳에 `seoul`을 더한 아홉입니다: `seoul`, `gyeonggi-south`, `gyeonggi-north`(인천), `gangwon`, `chungcheong`, `jeolla`, `gyeongbuk`(대구), `gyeongnam`(부산, 울산), `jeju`. 다른 지역의 폴더는 건드리지 않습니다.

1. 자료 받기(인증키 없음): `node scripts/bus/get.mjs 15179956` → `raw/bus/15179956.csv`(저장소에 넣지 않음). 어떤 자료가 있는지는 `data/bus/found/<region>.tsv`. `kind`가 `link`인 자료는 포털에 파일이 없고 다른 사이트로 이어질 때가 많습니다(가끔 파일도 있어 한 번은 받아 봅니다). 포털이 연결을 자주 끊으므로 한 번에 하나씩만 받습니다.
2. 변환기 쓰기: `scripts/bus/cities/<slug>.mjs`. 본보기는 `pyeongchang.mjs`입니다. `scripts/bus/lib.mjs`의 `readRaw`, `nationalStops`, `officialRoutes`, `hhmm`, `writeCity`를 씁니다. 결과는 `data/bus/routes/<region>/<slug>.json`.
3. 굽기: `node scripts/bake-bus.mjs <region>` → `public/bus/<region>/`. 원본과 함께 커밋합니다.
4. 검사: `node tests/bus-routes.mjs <region>`.
5. 아래 표에서 자기 지역의 줄만 고칩니다.

찾기 도구:

```sh
node scripts/bus/find.mjs 해남군 터미널                # 전국 정류장에서 이름 찾기
node scripts/bus/find.mjs --routes 고흥군              # 공식 파일에 있는 노선, 기점과 종점, 하루 횟수
node scripts/bus/find.mjs --via 고흥군 고흥터미널 녹동  # 경유지 사이의 정류장을 길을 따라 채우기(추정)
```

## 형식 / Format

```json
{
  "city": "강원 평창군",
  "sources": [{ "name": "자료 이름", "license": "이용허락범위 제한 없음", "url": "https://...", "date": "2026-12-15", "for": "정류장 순서" }],
  "stops": [["PC1", "평창터미널", 37.366, 128.39]],
  "routes": [{ "id": "...", "no": "10", "kind": "rural", "from": "기점", "to": "종점", "turn": 21, "stops": [0, 1, 2], "wd": ["06:20", "19:30", 8], "sat": ["06:20", "19:30", 6], "sun": ["07:00", "18:00", 4], "est": ["hours"] }]
}
```

- `stops`는 `[번호, 이름, 위도, 경도]`, 노선의 `stops`는 그 순서(0부터)를 다니는 차례대로 적습니다. 왕복 노선은 갔다가 돌아오는 정류장까지 모두 적고 `turn`에 돌아서는 자리를 적습니다. 상행과 하행이 따로 있는 자료면 이어서 한 노선으로 적거나, 노선 둘로 적습니다.
- `wd`(평일), `sat`(토요일), `sun`(일요일과 공휴일)은 `[첫차, 막차, 하루 횟수]` 또는 출발 시각을 모두 적은 목록입니다. 자정을 넘긴 막차는 `"24:20"`. `sat`과 `sun`을 빼면 평일과 같고, 운행하지 않는 날은 `["06:00", "06:00", 0]`. 배차간격만 있으면 횟수로 바꿔 적습니다(운행 시간 / 간격 + 1).
- `kind`: `city` 시내, `express` 급행과 좌석, `metro` 광역, `village` 마을, `rural` 농어촌, `night` 심야, `airport` 공항, `loop` 순환. `highway` 고속버스와 `intercity` 시외버스는 [아래](#고속버스-시외버스-공항버스--coaches)처럼 따로 적습니다.
- `est`: 공식 자료가 아니라 추정한 칸. `stops`(정류장 차례), `runs`(횟수), `hours`(첫차와 막차). 실측처럼 쓰지 않습니다.
- 시군 사이를 다니는 노선은 기점이 있는 시군에만 적습니다. 정류장은 다른 시군 것도 됩니다.

게임의 기본 배차(1분에 한 대)에서도 어느 요일에도 05:30 ~ 21:30에 떠나는 차가 없는 노선, 곧 심야버스와 새벽버스는 여기 적힌 첫차부터 막차까지만 다닙니다. 그래서 `night` 노선의 시간이 틀리면 낮에 심야버스가 보입니다. 검사: `node tests/bus-night-hours.mjs`.

By default every route runs about once a minute, but a line with no departure between 05:30 and 21:30 on any day (night and dawn buses) runs only from its first to its last departure here.

추정하는 차례: 공식 정류장 순서가 있으면 그대로, 기점과 종점과 경유지만 있으면 `path.mjs`의 `viaStops`와 `fill`로 채우고 `est: ["stops"]`(평창에서 재 보니 채운 정류장의 95 %가 맞고, 실제 정류장의 70 %를 찾았습니다). 횟수를 모르면 같은 시군의 비슷한 노선으로 정하고 `est`에 적습니다. 기점과 종점도 모르면 넣지 않고 표에 적습니다.

## 쓸 수 있는 자료 / Sources

이용허락이 분명한 파일만 씁니다. 네이버, 카카오 지도와 각 시의 버스 안내 화면은 눈으로 맞춰 보는 데만 쓰고 옮겨 적지 않습니다. KTDB 전국 GTFS는 회원 약관이 재배포를 막아 쓰지 않습니다.

| 이미 정리해 둔 전국 자료 | 담긴 것 | 어디에 |
|---|---|---|
| 국토교통부 전국 버스정류장 15067528, 한국교통안전공단 정류장 15106249 | 정류장 207,426곳: 번호, 이름, 자리, 시군, 정류소 번호 | `data/bus/official/stops.tsv.gz`, `nationalStops()` |
| 한국교통안전공단 노선 15105964, 시간표 15150451 | 50개 시군 7,239개 노선: 번호, 기점과 종점, 일부는 요일별 첫차, 막차, 횟수. **정류장 차례는 없음** | `data/bus/official/routes.tsv.gz`, `officialRoutes()` |
| 국토교통부 대중교통 노선 현황 15129754 | 전국 29,969줄: 번호, 기점, 종점, 거리, 정류장 수. 빈칸이 많고 차례는 없음 | `get.mjs`로 받기 |
| 서울 열린데이터광장 OA-21220, OA-15066 | 서울 노선별 정류장 차례와 시간대별 운행 횟수(날마다), 평일, 토요일, 공휴일 배차와 첫차, 막차 | `get.mjs seoul:OA-21220:3:261221 seoul:OA-15066:1:75` |
| 경기데이터드림 버스노선 경유정류소, 노선 인가정보 | 경기도 5,260개 노선 중 4,508개의 정류장 차례와 번호(운행이 끝난 노선도 섞여 있음). 나머지 752개는 빠짐: 사이트가 보안 정책으로 자동 받기를 막아 멈췄습니다. **data.gg.go.kr에 스크립트로 접속하지 않습니다.** 사람이 브라우저로 받은 파일이 생기면 채웁니다 | `data/bus/official/gyeonggi.tsv.gz`, `gyeonggiRoutes()` |

해안 정류장의 게임 요금 구역은 SGIS 경계로 먼저 판정합니다. 경계에 잡히지 않은 울진, 울릉, 장흥, 고흥의 일부 정류장만 [국토교통부](https://www.data.go.kr/data/15067528/fileData.do)와 [한국교통안전공단](https://www.data.go.kr/data/15106249/fileData.do)의 기존 정류장 원장으로 보완합니다. 장흥 옹암의 K335000013은 한국교통안전공단 정류소노드 아이디 335000013에 저장소 구분자 K를 붙인 번호입니다. 노선 입력의 정류장 번호, 이름, 위경도, 관할 군이 일치하고 해당 타일의 모든 경유 기록이 같은 번호를 가리킬 때만 보완합니다. 정류장 순서의 추정 표시는 유지하며 실제 교통 요금이나 경계를 새로 정하지 않습니다.

공식 노선 파일이 있는 50개 시군: 태백, 홍천, 영월, 철원 / 단양, 영동, 진천, 괴산, 음성, 논산, 부여, 당진 / 정읍, 김제, 진안, 무주, 장수, 임실, 순창, 고창, 부안, 구례, 고흥, 장흥, 해남, 영암, 장성, 완도, 진도, 신안 / 영주, 상주, 문경, 의성, 청도, 고령, 성주, 칠곡, 봉화, 울진, 울릉 / 통영, 의령, 함안, 창녕, 고성, 남해, 하동, 산청, 함양, 거창, 합천. 시간까지 거의 다 있는 곳은 태백, 홍천, 단양, 정읍, 고흥, 영주, 통영, 함안, 고성, 남해입니다.

### 지방 버스 보정에 사용한 자료

시군별 JSON의 `sources`와 휴대폰 자료의 `hubSources`에 원문 및 연계 시설 표기를 남깁니다. 아래 공공데이터포털 파일은 해당 수록본의 이용허락범위 제한 없음 표시를 확인했습니다. 날짜가 다른 자료가 섞여 있어 현재 운행을 보장하지 않습니다.

- 전국 정류장은 [국토교통부](https://www.data.go.kr/data/15067528/fileData.do) 자료를 먼저 읽습니다. 같은 위치와 이름을 대조한 뒤 한국교통안전공단에만 남은 정류장은 [버스정류장정보](https://www.data.go.kr/data/15106249/fileData.do)의 노드 ID 앞에 K를 붙입니다. 이 번호가 홍천, 태백, 상주, 의성, 구미, 김천, 창녕, 당진의 입력에 포함됩니다.
- 홍천과 태백의 원본 노선 번호, 출발 및 도착 정류장 ID는 한국교통안전공단 [버스노선정보](https://www.data.go.kr/data/15105964/fileData.do)에서 옵니다. 같은 기준으로 상주, 의성, 당진의 양쪽 승강장을 구분합니다. [시간표정보](https://www.data.go.kr/data/15150451/fileData.do)와 [국토교통부 노선현황](https://www.data.go.kr/data/15129754/fileData.do)은 노선과 운행 시각을 대조하는 데 씁니다. 역순이나 중간 정류장 순서를 보장하지 않습니다.
- 구미 [운행시간표](https://www.data.go.kr/data/15179964/fileData.do)와 [버스노선](https://www.data.go.kr/data/15049478/fileData.do), 김천 [노선](https://www.data.go.kr/data/15091884/fileData.do)과 [정류소](https://www.data.go.kr/data/15160436/fileData.do), 창녕 [승강장별 운행정보](https://www.data.go.kr/data/15005337/fileData.do), 영양 [배차시간표](https://www.data.go.kr/data/15054389/fileData.do)에서 기점과 방향이 맞는 하루 세 번 운행편의 출발 시각을 뽑았습니다. 경유지 도착은 추정입니다.
- 시흥 11-A, 11-B, 11-C는 [시흥시 버스현황](https://www.data.go.kr/data/3074141/fileData.do)의 기점 시각과 배차간격을 [경기도 경유정류소](https://www.data.go.kr/data/15124068/fileData.do) 순서에 맞췄습니다. 경기버스정보 화면은 방향과 운행일 확인에만 사용했습니다.
- 위키백과 기여자의 [홍천군의 농어촌버스](https://ko.wikipedia.org/w/index.php?oldid=39207770)와 [태백시의 시내버스](https://ko.wikipedia.org/w/index.php?oldid=42135470)에서 가져온 경유지와 횟수의 가공 부분에는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 유지합니다. 기존 경유지에 공식 기종점 번호를 맞추고 잘못 붙은 양 끝 승강장을 구분했습니다. [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 도로 및 시설 자료에는 ODbL 1.0이 적용됩니다.

## 지역별 상태 / State by region

"차례 있음"은 정류장 순서가 파일로 있다는 뜻입니다. 번호는 공공데이터포털 자료 번호입니다.

| 지역 | 차례 있음 | 시간이나 경유지만 있음 | 남은 일 |
|---|---|---|---|
| seoul | 전체(OA-1095), 710개 노선 끝남 | 첫차와 막차 OA-15066, 실제 운행 횟수 OA-21220 | 심야A21의 횟수, 1132와 6020의 일요일 첫차만 추정. 쉬는 8002와 정류장 파일이 없는 관광 노선(TOUR) 5개는 뺌 |
| gyeonggi-south | 20개 시군 1,368개 노선(끝남). `gyeonggiRoutes()`, 안양 15175174 | 성남 15138309, 화성 15041828과 15052048, 안양 3045165, 시흥 3074141, 안산 3035822, 광주와 여주 3079770, 양평 3066397, 여주 15118663(2023년), 수원 15040660(횟수만). 지금 다니는지는 15129754로 확인 | 첫차, 막차, 횟수가 추정: 용인, 평택, 안성, 김포, 부천, 오산, 하남, 광명, 이천의 거의 전부, 수원의 첫차와 막차, 여주의 횟수 절반, 안산 N60, N70, N80의 시간(2022년 안산시 발표의 금, 토요일 23시 ~ 2시. 형식에 금요일이 없어 토요일만 다님). 차례를 몰라 못 넣음: 과천 전부, 화성 151(마을버스 대부분), 성남 52(마을버스 대부분), 광주 35, 안양 19, 시흥 17, 안산 11, 양평 7, 수원 4. 시 목록에도 전국 현황에도 없어 뺀 1,412개에는 지금 다니는 노선이 섞여 있을 수 있음(시 목록이 있는 곳에서 재면 전국 현황은 다니는 노선의 85 %를 담음). `node scripts/bus/cities/gyeonggi-south.mjs --report`가 모두 보여 줌 |
| gyeonggi-north | 인천 15048265(355개 노선), 경기도 파일(열 개 시군, 고양과 남양주 마을버스는 일부만), 의정부 마을버스 3072960(경유 정류장 이름) | 시간: 인천 시내버스 노선현황 2026-07-31(인천시 자료실 3084740, 공공누리 제1유형. 8월분부터는 변경금지라 쓰지 않음), 15045237, 15116325, 남양주 3033930과 3033941, 동두천과 연천 15162272, 고양 배차 3079226, 파주 마을버스 15083827, 양주 일부 15150947 | **추정:** 인천 98개 노선(강화, 옹진, 영종과 계양 공영버스 등)의 시간과 횟수, 고양의 첫차와 막차, 파주, 의정부, 양주, 구리, 포천, 가평 시내버스의 시간과 횟수, 고양, 남양주, 의정부 마을버스의 정류장 차례, 자리를 모르는 정류장이 많은 연천 노선. **없음:** 파주 마을버스와 고양 마을버스 일부(기점과 종점이 같거나 이름을 못 찾음), 옹진 북도면(신시모도) 버스 |
| gangwon | 평창 15179956, 강릉 15178624와 15179972, 춘천 15060075, 원주 15101024 | 춘천 시간표 15180236, 원주 15180308, 태백은 첫차, 막차, 횟수가 공식(15150451). 나머지 14개 시군의 지나는 곳과 횟수는 한국어 위키백과(CC BY-SA 4.0, `gangwon-wiki.mjs`에 문서 판) | 전부 넣음. 14개 시군(동해, 삼척, 태백, 속초, 고성, 양양, 인제, 양구, 화천, 철원, 홍천, 횡성, 영월, 정선)은 위키백과의 경유지를 정류장에 맞추고 그 사이를 길로 채운 추정(`gangwon-towns.mjs`). 거리는 15129754와 견줌. 횡성의 일부 노선은 돌아서는 곳까지 추정. 홍천은 2025년 4월 번호이고 새 번호의 길은 못 찾음. 강릉은 시각이 추정, 원주 공영 마을버스는 빠짐. 도구를 `-v`로 돌리면 뺀 노선이 나옴 |
| chungcheong | 끝남. 공식 차례: 청주 15178252, 세종 15114229(시간 3077230). 공식 경로 좌표에 길가 정류장을 맞춤: 대전과 계룡 15178240. 버스 위치 기록으로 맞춤: 충주 15131482 | 경유지: 청양 15029224, 단양 3072400, 아산 15122485. 다니는 길(OSM): 천안, 서산, 공주, 아산 일부. 나머지 시군은 15129754의 기점, 종점, 거리, 정류장 수로 길을 따라 채운 추정이고, 어느 마을을 도는지 자료가 없어 거리로 고른 노선은 id가 `guess-`로 시작 | 천안과 아산은 도는 곳을 모르는 노선 약 200개, 논산, 음성, 진천, 예산도 절반쯤 빠짐. 공주와 청양의 누리집 시간표를 받으면 추정을 바꿀 수 있음 |
| jeolla | 광주 노선의 40%와 순천 일부(OSM), 함평 15176672, 나주 일부 15038341(2020년) | 출발 시각이 실제: 광주 15055903과 15055904, 전주 3036634, 화순 15121395, 정읍과 고흥 대부분(15150451). 첫차, 막차, 횟수가 실제: 순천 15180274, 김제 3039628. 순천 15125349에는 서는 정류장만 있고 차례가 없어 풀었음 | 37개 시군 다 넣음. 나머지 시군은 번호와 두 끝만 공식이고 차례와 시각은 추정. 번호가 `○○ 방면`인 노선은 통째로 추정(구례, 곡성, 강진, 무안 전부, 군산, 남원, 목포, 여수, 영광, 진도 대부분). 보성은 공식 정류장 자료가 거의 없어 서는 곳이 드묾. 섬 안 버스 일부, 돌아오는 곳을 모르는 순환 노선, 전주 61, 220, 8-1, 8-2, 9와 광주 1187-1은 빠짐 |
| gyeongbuk | 대구 15060936(정류장별 첫차, 막차, 간격. 시각과 자리로 차례를 풂, 지선은 일부 추정), 경주 15179692(zip 안의 csv), 포항 3034960 | 대구 15050946과 15156114, 구미 15179964(모든 회차 시각)와 15049478, 김천 15091884와 15160436, 영양 15054389(모든 회차 시각), 경산 15087738과 15154372, 칠곡 15069094, 안동과 예천 15129754, 영주(시간 거의 다 있음), 상주(일부), 문경, 의성, 청도, 울진 공식 노선 | 23개 시군 끝남(3,270개, 갈래 포함). 정류장 차례 추정: 대구, 경주, 포항 말고 전부. 횟수와 시간까지 추정: 경주, 포항(차례는 공식), 경산, 칠곡, 안동, 예천, 문경, 의성과 청도와 울진과 상주의 대부분. 터미널과 읍면 소재지를 이어 만든 추정: 영천, 청송, 영덕(공개된 노선을 못 찾음), 고령, 성주, 봉화, 울릉(공식 파일에 번호만 있는 노선이 많음). 안동 3068539와 영덕 15179664는 포털에 파일이 없음 |
| gyeongnam | 부산 시내버스 15123610(2023년), 양산 15160339와 15160355, 창녕, 진주 15111077(2022년), 밀양 15111088(2022년), 울산은 버스 위치 기록 15157478에서 되살림 | 정류장 순서를 경유지나 노선별 정류장 묶음으로 추정: 창원, 김해, 사천, 통영, 부산 마을버스(7개 구와 군), 의령, 함안, 고성, 남해, 하동, 산청, 함양, 거창, 합천. 거제는 두 끝과 길이만 있어 가장 약함. 횟수와 시간 추정: 부산, 울산, 창원, 진주(횟수는 2026년 실제의 하루 평균), 사천, 거제, 의령, 고성, 산청, 함양, 거창, 합천 | 1,768개 노선 넣음. 못 넣은 것: 부산 마을버스 9개 구(해운대, 남, 사하, 동래, 사상, 연제, 수영, 동, 중), 거제의 순환 노선, 군 지역에서 어디를 도는지 모르는 순환 노선, 진주의 2023년 뒤 새 노선, 부산 106, 3001, 3003, 3006, 3008. 자세한 목록은 변환기가 출력함 |
| jeju | 못 찾음 | 시간표 엑셀 3043887(bus.jeju.go.kr에서 받음, 출발 시각과 방향별 경유지), 방향별 정류장 수 15129754(대조) | 끝남. 247개 번호를 방향, 평일과 휴일, 중간 출발에 따라 645개 노선으로 적음. 출발 시각과 다니는 요일은 전부 공식 시간표. 급행, 공항버스처럼 서는 곳이 모두 적힌 98개는 차례도 공식이고, 나머지 547개는 공식 경유지 사이를 길로 채운 추정(공식 정류장 수와 견준 373개 중 308개가 15 % 안). 중간에서 떠나거나 끝나는 차의 자리는 시간표의 칸을 거리로 맞춘 추정. 뺀 노선: 우도 921, 922, 924(전국 정류장 파일에 우도 정류장이 없음), 크루즈가 들어오는 날만 다니는 590, 시티투어, 741-1, 741-2, 742-2의 일요일(시각이 없는 호출 운행), 사이트의 파일이 비어 있는 202-3, 232-1, 281-1, 281-2, 888-8. 사이트가 중간 인증서를 보내지 않아 받을 때 CA 묶음이 필요함(`jeju.mjs` 머리말) |

표의 "시간이나 경유지만" 칸 중 일부는 제목만 보고 넣었습니다. 받아서 확인하고 고칩니다.

## 고속버스, 시외버스, 공항버스 / Coaches

`data/bus/coach/`의 `highway.json`(377개), `intercity.json`(3,029개), `airport.json`(148개)입니다. 시군 폴더가 아니라 전국을 한곳에 둡니다. 형식은 위와 같고, `one: 1`은 한 방향만 다니는 노선입니다.

| 내용 | 출처 |
|---|---|
| 노선, 거쳐 가는 곳, 첫차와 막차, 횟수 | 한국어 위키백과의 터미널 문서에 실린 노선 표, CC BY-SA 4.0. 읽은 문서와 판 번호는 `pages.tsv` |
| 터미널과 정류장 자리 | 국토교통부 전국 버스정류장 15067528. 고른 정류장은 `terminals.tsv` |
| 달리는 길 | 게임 지도의 도로(OpenStreetMap)에서 가장 빠른 길. 실제 경로 자료가 없어 추정 |

- 추정: 달리는 길, 거리, 운임(게임의 `coachFare`, 나이와 심야는 `coachQuote`), 표에 없는 횟수와 첫차, 막차, 거쳐 가는 곳(`est`). 위키백과 표가 오래되어 지금은 없는 노선이 섞여 있을 수 있습니다.
- 진도와 삼거리는 가까운 도로를 찾지 못해 빠졌습니다.
- 다시 만들기: `node scripts/bus/coach/wiki.mjs get`, `node scripts/bus/coach/build.mjs`, `node --max-old-space-size=9000 scripts/bake-coach.mjs`(4분쯤). 결과는 `public/bus/coach/`(3.2 MB, 둘레의 8 km 타일만 받음). 검사: `node tests/coach-routes.mjs`.
- 게임에서는 시내버스처럼 1분에 한 대가 기본이고, 설정의 '실제 버스 시간표'를 켜면 자료의 시각대로 다닙니다.

Coach routes come from the route tables in Korean Wikipedia's terminal articles (CC BY-SA 4.0) and the national bus stop file (15067528). The road between stops is the fastest way over the game's OpenStreetMap roads, so paths, distances and fares are estimates. By default a coach comes about once a minute; the real timetable is a setting.

## 전국 버스터미널 목록 / Bus terminal list

`data/bus/terminals/upstream.tsv`는 [iseohyun/transit](https://github.com/iseohyun/transit)의 `countries/kr/bus/terminals.json`을 줄인 것입니다(커밋 `7e18f771f700eee5c8331ecd2150be90a9c7b597`, OSM 2026-12-17). 자리와 이름은 OpenStreetMap(ODbL 1.0), 고속과 시외 터미널 번호는 국토교통부 TAGO(공공누리 제1유형)입니다. `scripts/bake-bus-terminals.mjs`가 위의 `coach/terminals.tsv` 392곳과 맞추어 시도마다 `public/data/bus-terminals/<시도>.json`을 씁니다. 게임은 고속버스 정류장에 섰을 때만 받아, 행선지를 실제 터미널 이름과 시군, 읍면으로도 찾게 합니다(`public/traffic-ext/bus-terminals-core.js`).

- 같은 곳으로 보는 규칙(`scripts/bus-terminals/reconcile.mjs`): 150 m 안이면 이름이 달라도 같은 곳, 곳 이름이 한쪽에 들어 있으면 400 m, 곳 이름이 같으면 1,200 m, 글자까지 같은 이름이면 5 km. 그보다 멀면 이름이 같아도 다른 곳입니다(전남 강진과 전북 임실 강진면).
- 새로 받는 조건: TAGO 번호가 있거나, 이름이 고속, 시외, 공용 터미널이거나, 그 밖의 정류장과 터미널은 250 m 안에 역 이름(터미널, 정류장, 정류소)을 가진 공식 정류장이 있을 때. 마을 정류장을 터미널로 잘못 넣지 않으려는 것이고, 그래서 실제 터미널 몇 곳(화성 송산, 임실 청웅 등)이 빠집니다.
- 추정: 시도, 시군, 읍면은 가장 가까운 읍면동 대표점(`public/data/kr-dong-points.json`)을 따르고, 터미널에 서는 버스는 거리로만 찾습니다(고속과 시외버스가 서는 곳 300 m, 시내와 농어촌버스 정류장 150 m). 찾지 못한 터미널은 자리와 이름만 있습니다. 노선과 시간표는 새로 만들지 않습니다.
- 새 터미널을 고속, 시외버스 노선의 정류장으로 쓰려면 `coach/terminals.tsv`에 넣고 위의 노선 만들기와 굽기를 다시 해야 합니다. 이 목록은 그 일을 하지 않습니다.
- 다시 만들기: `node scripts/fetch-bus-terminals.mjs`, `node scripts/import-bus-terminals.mjs`, `node scripts/bake-bus-terminals.mjs --report`. 검사: `node scripts/bake-bus-terminals.mjs --check`, `node tests/bus-terminals.mjs`, `node tests/bus-terminals-reconcile.mjs`.

The terminal list comes from OpenStreetMap through iseohyun/transit at a pinned commit (ODbL 1.0), with TAGO terminal ids (KOGL Type 1). The bake reconciles it with the 392 coach terminals by name and distance and writes one small file per province, which the game reads only at a coach stop so that a destination can also be found by its real terminal name, county and town. Province, town and the routes at a terminal are matched by distance and are estimates. A terminal with no route found nearby is listed as a place without service. No routes or timetables are created.

## 지방 공항 버스 안내 / Airport bus listing

`data/bus/airports/kac.json`은 [iseohyun/transit](https://github.com/iseohyun/transit)의 `countries/kr/bus/airport.json`(커밋 `7e18f771f700eee5c8331ecd2150be90a9c7b597`, 2026-12-22)에서 지방 공항 13곳의 171줄만 줄인 것입니다. 원자료는 한국공항공사 전국공항 버스노선(공공누리 제1유형)이고, 공사 누리집의 공항별 버스 안내 글 그대로입니다. 전화번호와 운수회사는 넣지 않았습니다.

- 원자료에 있는 것: 번호나 행선지, 종류, 타는 곳, 정류장 이름, 현금과 카드 요금, 첫차와 막차, 배차를 적은 글. 없는 것: 정류장의 자리, 줄마다의 날짜. 2020년 무렵의 운휴, 감회 알림이 남은 줄이 26개 있고, 울산공항은 줄이 없습니다.
- 그래서 노선을 새로 만들지 않습니다. `scripts/bake-airport-bus.mjs`는 게임이 이미 가진 노선에서 추정(`est`)인 첫차, 막차, 횟수만 공사가 실은 값으로 바꾸고, 어림셈이던 공항 리무진 요금을 실린 요금으로 바꿉니다. 공식 자료에서 온 게임 시각은 건드리지 않습니다. 결과는 `public/data/airport-bus/<공항>.json`(네 공항, 모두 합쳐 2.5 KB)이고 게임은 그 공항에 있을 때만 받습니다(`public/traffic-ext/airport-bus-core.js`).
- 청사 앞 정류장: 청사 가운데에서 `max(250, 청사 너비 / 2 + 150)` m 안의 게임 정류장(`scripts/airport-bus/game.mjs`).
- 맞추는 규칙(`scripts/airport-bus/match.mjs`): 시내버스는 번호가 같고, 청사 앞 정류장에 서고, 그 번호의 갈래가 하나뿐이고, 가는 쪽이 맞아야 합니다. 시외와 리무진은 공항 반대쪽 끝의 이름이 같아야 합니다. 운휴나 감회라고 적힌 줄, 공항이 노선 가운데에 적힌 줄은 쓰지 않습니다.
- 가정과 추정: 실린 시각은 그 줄에 처음 적힌 정류장에서 떠나는 시각으로 봅니다. 공항에서 떠나는 줄은 버스가 청사 앞 정류장을 그 시각에 지나도록 기점 출발을 앞당기는데, 거기까지 가는 시간은 게임의 표정 속도로 셈한 추정입니다. 배차간격만 있으면 횟수는 `(막차 - 첫차) / 간격 + 1`이고, 간격이 범위면 가운데 값으로 셈해 추정으로 남깁니다. 요금은 공항에서 종점까지의 어른 현금 요금이고 중간 정류장까지는 어림셈 그대로입니다.
- 채운 것: 김해 307(05:15 ~ 23:20, 55회)과 리무진 7개 노선(동대구 11,600원, 울산 8,800원, 대전 18,300원, 장유 4,200원, 진해 8,700원), 청주 747(29회의 시각)과 407(평일 59회, 휴일 55회), 대구 구미 리무진(4회, 8,000원), 무안 광주행 요금(6,500원). 나머지 줄을 쓰지 못한 까닭은 `node scripts/bake-airport-bus.mjs --report`가 보여 줍니다. 여수 31 ~ 35번, 사천 75와 95번, 군산 1, 5, 13번, 김해의 해운대와 서면 리무진처럼 게임에 번호가 없는 노선은 위의 [시군 변환기](#지역에서-하는-일--steps-for-one-region)로 노선을 넣어야 다닙니다.
- 다시 만들기: `node scripts/fetch-airport-bus.mjs`, `node scripts/import-airport-bus.mjs`, `node scripts/bake-airport-bus.mjs --report`. 시군 노선이나 고속버스 자료를 고친 뒤에는 굽기를 다시 합니다. 검사: `node scripts/bake-airport-bus.mjs --check`, `node tests/airport-bus.mjs`, `node tests/airport-bus-parse.mjs`, `node tests/airport-bus-match.mjs`.

`data/bus/airports/kac.json` holds the 171 rows of 13 provincial airports from the Korea Airports Corporation airport bus listing (KOGL Type 1) through iseohyun/transit at a pinned commit. The rows are undated listing text and stops have names only, so no route is created. The bake fills the estimated first and last bus and runs of routes the game already has and replaces the estimated airport limousine fare with the listed one. It leaves official game times alone and skips rows that say halted or reduced service. A terminal stop is a game stop within `max(250, frontage / 2 + 150)` m of the terminal centre. Listed times are read as departures from the first stop a row lists, and the travel time to the terminal stop uses the game's schedule speed (estimate).

## 고속, 시외버스 실제 시각표 / Real coach departures

`data/bus/tago/coach.json`은 [iseohyun/transit](https://github.com/iseohyun/transit)의 `countries/kr/bus/intercity.json`을 줄인 것입니다(커밋 `7e18f771f700eee5c8331ecd2150be90a9c7b597`). 원본은 국토교통부 TAGO 고속버스정보(15098522)와 시외버스정보(15098541), 공공누리 제1유형입니다. `scripts/bake-tago-coach.mjs`가 떠나는 시도마다 `public/data/coach-real/<시도>.json`을 씁니다(모두 43 KB, 목록 7 KB, 가장 큰 서울 11 KB).

- 담긴 것: 2026-12-23 하루를 조회한 터미널 쌍 234개(고속 163, 시외 71), 터미널 번호 82개. 쌍마다 출발 시각, 등급, 어른 요금, 걸리는 시간. **전체 노선이 아니고**, 지나는 곳과 요일별 차이는 없습니다. 위의 위키백과 노선(3,400여 개)을 대신하지 못하고 그 위에 겹쳐 씁니다.
- 터미널 맞추기(`scripts/tago-coach/reconcile.mjs`): 터미널 목록의 같은 TAGO 번호(`id`), 같은 OSM 객체(`osm`, 청주의 둘째 번호), 자리와 곳 이름(`place`, 경주, 울산, 천안의 고속터미널), 자리가 없는 번호는 글자까지 같은 이름의 서는 곳이 하나일 때(`name`, 영광, 마산남부). 82개 번호가 66곳이 되고 65곳에서 탈 수 있습니다. 남원고속버스터미널은 서는 곳이 없어 1.4 km 떨어진 남원공용버스터미널에서 타는 것으로 두었고(추정, `near`), 진도는 고속버스 노선에 서는 곳이 없어 네 쌍(광주, 목포와 오가는 43회)을 탈 수 없습니다.
- 게임에서: 고속버스 정류장의 행선지 목록에 실제 등급과 요금, 다음 출발, 하루 횟수가 보이고 그 요금을 냅니다(나이 할인은 게임 규칙). 설정의 '실제 버스 시간표'를 켜면 쌍의 두 터미널을 끝에서 끝까지 다니는 게임 노선 209쌍이 실제 시각에 떠납니다. 21쌍은 지나는 노선으로만 닿아 요금과 시각만 보입니다.
- 추정: 한 쌍을 게임 노선 여럿이 다니면(60쌍) 출발을 차례로 나누어 맡깁니다. 하루치 자료를 모든 요일에 씁니다. 시외버스의 23:59 출발 아홉 줄은 시각이 정해지지 않은 줄로 보고 수만 셉니다(가정). 길, 거리, 지나는 곳은 여전히 위의 추정입니다.
- 고속버스 노선을 다시 구우면 게임 노선 번호가 바뀌므로 이것도 다시 굽습니다(`tests/tago-coach.mjs`가 알립니다). 진도처럼 빠진 터미널은 `coach/terminals.tsv`와 노선 굽기에서 넣어야 합니다.
- 다시 만들기: `node scripts/fetch-tago-coach.mjs`, `node scripts/import-tago-coach.mjs`, `node scripts/bake-tago-coach.mjs --report`. 검사: `node scripts/bake-tago-coach.mjs --check`, `node tests/tago-coach.mjs`, `node tests/tago-coach-reconcile.mjs`, `node tests/coach-real-core.mjs`.

Real departures, grades, adult fares and trip minutes of 234 coach terminal pairs on one sampled day (MOLIT TAGO, KOGL Type 1, through iseohyun/transit at a pinned commit). It is a sample, not the network: it overlays the Wikipedia-derived coach routes above. At a coach stop the destination list shows the real fare and next departure, and with the real timetable setting 209 pairs leave at their real times on the game route that runs between the two terminals. Which game route carries which departure (when several share a pair), the weekday pattern and the reading of 23:59 intercity rows as unscheduled are estimates. Jindo has no coach stop in the game, so its four pairs cannot be boarded.

## 공유 도구 / Shared tools

- `scripts/bus/official.mjs`: 전국 공식 파일을 `data/bus/official/`로 정리합니다.
- `scripts/build-korea-bus-stops.mjs`: 게임에 서는 정류장(`public/korea/bs_*.json`)을 전국 공식 정류장으로 만들고, 60 m 안에 공식 정류장이 없는 곳만 OSM으로 채웁니다. 노선 자료가 1.5 km 안에 있는 곳은 그 노선이 서는 정류장만 세웁니다(단순화). 기다려도 버스가 오지 않는 쉘터를 막기 위해서이고, 노선을 더하면 정류장도 늘어납니다. 노선을 고친 뒤에는 이 스크립트도 다시 돌립니다.
- `public/traffic-ext/bus-net.js`: 구운 타일의 형식과, 게임이 타일을 이어 노선으로 만드는 코드입니다.

### 매일 운행 노선의 기점 시각

[한국교통안전공단 버스 노선 및 시간표 정보](https://www.data.go.kr/data/15150451/fileData.do)의 파일명 기준일은 2026-07-16입니다. 시군별 sources의 date는 같은 자료의 공공데이터포털 수정일(updtDt) 2026-07-22입니다. 이용허락범위 제한 없음(COEX07)을 확인했습니다. 실시간 운행 자료가 아닙니다.

시간표의 매일 항목 5,027건 중 기점 시각과 횟수가 일치하는 5,007건만 노선 파일의 선택 열에 보존합니다. 11번째 열은 기점 첫차, 막차, 일일 운행 횟수입니다. 기존 10개 열은 유지합니다. 평일, 토요일, 일요일과 공휴일 예외가 우선하며 같은 요일 정보가 충돌하면 매일 값을 쓰지 않습니다. 자정을 넘는 막차는 24시 이후로 적습니다. 종점 출발 시각을 역방향이나 기점 운행에 더하지 않습니다.

시군, 번호, 기점과 종점의 순서, 정류장 ID와 명칭 및 좌표를 대조합니다. 같은 구간에 파생 번호가 있으면 원칙적으로 제외합니다. 의성군에서는 전체 지선 번호가 양쪽 원장에 각각 한 번만 나오고 양끝 공단 정류장까지 일치하는 24개 노선에 한해 하루 한두 번의 기점 시각을 복원합니다. 요일별 예외나 중복 후보가 있으면 이 방식으로 복원하지 않습니다.

21개 군과 5개 시의 764개 노선에 공단 노선 ID를 dailyId로 기록합니다. 이 ID는 휴대폰이나 교통 타일에 넣지 않습니다. 하루 한두 번 운행하는 641개 노선은 기점 시각만 배열로 저장합니다. 나머지 123개 노선의 중간 회차는 보간값입니다. 정류장 순서는 여전히 추정이므로 정류장 사이 시각이나 환승을 보장하지 않습니다. 울진에서 호산으로 가는 12번은 시군 자료를 만들 때 기점과 시각을 바로잡으므로 이 집계에 포함하지 않습니다.

갱신 시 파일 기준일과 이용조건을 확인하고 포털 수정일이 달라지면 기존 출처도 함께 검토합니다. 다른 지역 원본을 다시 만들 때도 시군별 입력을 만든 뒤 아래 순서로 적용합니다.

```sh
node scripts/bus/get.mjs 15150451
node scripts/bus/official.mjs --daily
node scripts/bus/refresh-daily.mjs
node scripts/bake-bus.mjs chungcheong gyeongbuk gyeongnam jeolla
node scripts/bus/daily-phone.mjs
node scripts/journey/connection-bake.mjs
node scripts/bus/refresh-daily.mjs --check
node tools/regional-transit/cities.mjs --check
node tests/bus-daily-calendar.mjs
node tests/bus-daily-services.mjs
```

The 2026-07-16 timetable file was updated on the portal on 2026-07-22. Use the commands above to refresh origin clocks after municipal imports. The optional eleventh TSV column holds the daily origin window and count. Explicit day overrides take precedence. The 764 lines tagged with dailyId still have estimated stop order. Of these, 641 have one or two departures and 123 use interpolated intermediate runs. The count includes 24 Uiseong branches with unique full route numbers and matching national platforms at both ends. It excludes the Uljin to Hosan service corrected during the municipal import. No reverse trip or new connection is inferred.

### 부여군, 괴산군과 고흥군의 지선 시간표

한국교통안전공단 [노선](https://www.data.go.kr/data/15105964/fileData.do), [정류장](https://www.data.go.kr/data/15106249/fileData.do), [시간표](https://www.data.go.kr/data/15150451/fileData.do) 2026-07-16 자료를 대조했습니다. 세 자료 모두 이용허락범위 제한 없음입니다. `scripts/bus/county-clocks.mjs`의 원문 ID와 출발 시각은 압축 원장의 같은 이름 정류장 치환이나 방향 혼선을 검사하는 데에만 씁니다. 원문과 양 끝 정류장이 일치하는 부여 6개, 괴산 2개 지선의 매일 기점 시각을 반영했습니다. 괴산의 종점 출발은 기점이나 귀로에 합치지 않습니다.

부여 800-3번은 토요일과 공휴일, 고흥 400, 507, 508, 640, 641번의 해당 방향은 공휴일에만 기점 시각이 있습니다. 게임의 일요일은 공휴일 표를 따릅니다. 다른 날은 기존 추정 배차를 보존합니다. 자료에 없는 날이 휴무라는 뜻은 아닙니다. 추정 표시는 노선 공통이므로 유지합니다.

### 고흥군과 영암군의 휴일 운행

고흥군 38개, 영암군 3개 노선의 공휴일 운행은 휴대폰과 교통 타일을 만들 때 같은 `tools/regional-transit/holiday-services.mjs`에서 가져옵니다. 교통안전공단 시간표 15150451의 평일과 토요일이 같고 공휴일 운행이 다르며 시군, 노선 ID, 번호와 양 끝 정류장 ID가 일치하는 경우만 씁니다. 시군 자료의 토요일 또는 일요일 시각이 있거나 파생 노선과 구분되지 않는 경우에는 덮어쓰지 않습니다.

실제 시간표 설정에서 41개 노선의 평일과 토요일 합계는 하루 183회, 일요일과 공휴일은 111회입니다. 등록한 첫차와 막차는 양방향을 합친 자료일 수 있어 시각을 추정으로 표시합니다. 정류장 차례도 추정입니다. 기본 배차 설정은 바뀌지 않습니다.

`node scripts/bake-bus.mjs jeolla`와 `node scripts/journey/connection-bake.mjs`를 실행한 뒤 `node tests/regional-holiday-services.mjs`로 휴대폰과 실제 버스의 출발 시각을 대조합니다.

Goheung and Yeongam use the same holiday lookup for the phone and bus tiles. The simulation uses the holiday counts in real timetable mode. Time windows and stop order remain estimates.
