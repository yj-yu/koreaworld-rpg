# 관광지와 마을 연계 버스 / Buses to sights and villages

## 한국어

여행의 **기차역과 터미널 연계 버스**에서 출발 지역을 고르고 **관광지와 마을 보기**를 누릅니다. 강원에서 봉황마을을 검색하면 대화터미널 근처 대화신용협동조합에서 승차해 개수2리에서 내리는 경로가 나옵니다. 돌아올 때는 요일을 고르고 반대 방향 노선의 승차 지점을 다시 확인하세요. **기본 노선 보기**로 원래 목록으로 돌아갑니다.

군 지역의 공원 277곳, 전통시장 9곳, 지역 장터 14곳은 **모든 목적지**에서 이름으로 찾을 수 있습니다. 경기에서 전곡전통시장을 검색해 보세요. 전곡근린공원은 환승 지점으로 복귀하는 방향만 확인됐습니다. 지역 장터는 간판 이름으로 분류한 농협 매장과 로컬푸드 판매점 등을 포함합니다.

14개 지역의 게임 내 환승 거점에서 117개 시군구의 목적지 845곳으로 갈 수 있는 연결을 양방향으로 조사했습니다. 거점과 목적지 2,781쌍 중 1,977쌍은 평일 양쪽 방향 모두 기록이 있습니다. 8,308건 모두 승하차 정류장 순서가 확인된 노선입니다. 이 중 3,389건은 운행 횟수와 시각에도 추정 표시가 없으며 목적지 416곳을 포함합니다. 나머지는 노선 카드에 추정 여부를 표시합니다.

평택지제역, 진주역, 조치원역, 만종역은 게임에서 도장을 받을 수 있는 출구를 기준으로 정류장을 다시 찾았습니다. 평택지제역과 진주역은 기본 노선에서 찾을 수 있어 관광 목록에서 중복을 뺐습니다. 진주역관광안내소도 진주역 출구에서 50m 이내라 별도 목적지로 세지 않습니다.

게임의 버스 자료와 공공시설 대표 좌표를 비교한 결과입니다. 환승 지점에서 정류장까지는 최대 280m, 관광지와 가까운 정류장까지는 최대 250m로 제한했습니다. 직선거리이므로 실제 횡단 가능 여부나 출입구까지의 거리를 보장하지 않습니다. 실제 운행 일정과 시설 운영 여부는 달라질 수 있습니다. 확인된 연결이 없는 지역에서는 기본 노선을 계속 이용할 수 있습니다.

## English

In the journey bus directory, choose the hub region and select **Show sights and villages**. For example, search for 봉황마을 in Gangwon. From the Daehwa terminal area, board at 대화신용협동조합 and get off at 개수2리. Check the day and return boarding point separately. Select **Show regular routes** to switch back.

With all destinations selected, search by name for 277 county parks, nine traditional markets and 14 local markets. For example, try 전곡전통시장 in Gyeonggi. Jeongok Neighborhood Park has verified service only towards a hub. Local market labels include agricultural co-op shops and local produce outlets inferred from business names.

The 14 regional packs cover 845 destinations across 117 districts. Of the 2,781 hub and destination pairs, 1,977 have service in both directions on weekdays. All 8,308 route choices have recorded stop order. Of these, 3,389 choices reaching 416 destinations also have no estimate flags for frequency or times. The route cards flag any estimates.

The bus search now uses the exits where players can collect station stamps at Pyeongtaek Jije, Jinju, Jochiwon and Manjong. The regular directory now covers Pyeongtaek Jije and Jinju, so the tourism list omits those two duplicate pins. The Jinju Station tourist information desk also falls within the 50 m exclusion radius around the station exit.

Distances use straight lines from representative points, up to 280 m at a hub and 250 m at a destination. A nearby stop cannot establish a safe walking route, the location of an entrance, current opening hours or real-time service. Where the dataset lacks a qualifying link, regular routes remain available.

## 자료와 재검증 / Sources and checks

- 공공데이터포털 / Korean Public Data Portal, 이용허락범위 제한 없음. [농어촌체험휴양마을](https://www.data.go.kr/data/15013113/standard.do), [자연휴양림](https://www.data.go.kr/data/15013111/standard.do), [관광안내소](https://www.data.go.kr/data/15013112/standard.do), [관광지](https://www.data.go.kr/data/15021141/standard.do), [박물관미술관](https://www.data.go.kr/data/15017323/standard.do).
- 군 지역 / County destinations use [parks](https://www.data.go.kr/data/15012890/standard.do), [traditional markets](https://www.data.go.kr/data/15012894/standard.do) and the SEMAS business directory through [regional search](../scripts/regional-services/community.mjs). The bake matches SGIS districts ending in 군. It retains the original destination types and appends records after existing bus data to preserve references.
- 지역 검색 색인 / Regional search pages also include Wikidata (CC0) and Korail timetable points via korean-train-stats (CC BY 4.0). The bake verifies SGIS district membership and excludes water or missing land cover at the point and both stops.
- 버스 자료 / The existing [bus route tiles](../data/bus/README.md) supply the service day masks and stop order. Existing station and terminal points come from the connection directory, including TAGO and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). A trip cannot cross the route turnaround. Each return requires its own recorded downstream stops.
- 지역별 자료는 사용자가 선택할 때만 불러옵니다. / The tour index and one selected region load on demand. The largest current tour pack is 51,530 bytes gzipped. Changing regions or switching back cancels any pending request.

저장소 최상위에서 지역 검색 자료와 버스 자료를 갱신한 후 아래 순서로 실행합니다. / After updating source pages and bus tiles, run from the repository root.

```sh
node scripts/journey/tour-bake.mjs
node scripts/journey/tour-bake.mjs --check
node --test tests/connection-routes.mjs tests/connection-onward.mjs tests/connection-tours.mjs
node scripts/journey/connection-smoke.mjs
```
