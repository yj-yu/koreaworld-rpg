# 공원 연계 버스 / Park connections

## 이용 방법

장소 검색에서 **지역 탐색**, **시군구별 찾기**를 차례로 선택하고 시군구의 **공원** 목록에서 **공원 연계 버스**를 누릅니다. 경기 양평군을 예로 들면 갈산공원을 선택했을 때 대신터미널에서 11번 버스를 타고 양평읍사무소에서 내리는 경로가 나옵니다. 양평읍사무소에서 공원 대표 지점까지 직선거리는 171m입니다.

출발 방향과 운행 요일을 확인하세요. 시간이나 횟수에 추정 표시가 있는 노선은 제외할 수 있습니다. 돌아오는 편은 반대 방향으로 실제 정류장 순서가 기록된 경우에만 나옵니다. 승차 지점과 하차 지점은 기존 지도 검색 결과처럼 선택할 수 있습니다. 뒤로 가면 공원 선택 화면과 원래 검색 목록 순으로 복귀합니다.

## Directions

In place search, open regional exploration, browse districts and choose parks. Select **Buses to parks**. In Yangpyeong, Gyeonggi, Galsan Park has a connection from Daesin Terminal on bus 11 to Yangpyeong township office. Select the boarding stop, alighting stop or destination to use the existing map actions. Switch travel direction or day to see independently recorded services. **Hide estimated schedules** removes routes with estimated frequency or hours.

The directory covers 999 named parks in 112 districts outside Seoul. The 8,241 directional choices link 3,011 hub and park pairs, 2,042 of which have weekday service both ways. For 544 parks, 3,721 choices have no estimate flags. All routes require recorded stop order. Forty parks are in nine counties.

## 자료와 한계 / Sources and limits

- [전국도시공원정보표준데이터 / National urban park registry](https://www.data.go.kr/data/15012890/standard.do), [이용허락범위 제한 없음 / terms](https://www.data.go.kr/data/15012890/fileData.do). The importer retains a reference to a park pin, official category and reference date. It does not store addresses, contact details or raw portal responses. The digest covers only the ordered park names and six-decimal coordinates in the leisure snapshot.
- Use one exact archive match by name ignoring whitespace and by coordinates rounded to six decimals. Include neighborhood, cultural, historical, sports, waterfront and urban farming parks with reference dates since 2025. Exclude generic planning numbers, children's parks and labels suggesting closure or construction. Check the search pin within one game metre and match its SGIS district to the stop on the park side.
- [Regional bus sources](../data/bus/README.md) include TAGO and regional feeds. Interchange positions include © OpenStreetMap contributors (ODbL). Keep the game’s ordered stops, turn restrictions and service-day masks. Both stops and the park pin must fall on mapped land. The straight-line limits are 280 m for stations or terminals and 200 m for parks. These are representative locations, with no guarantee of a usable footpath, entrance, current opening or live service.
- 이동 거리는 정류장과 지도 대표 지점 사이의 직선거리입니다. 도보 경로, 출입구, 운영 여부와 현재 시간표를 보장하지 않습니다. 실제로 방문할 때는 별도로 확인하세요.
- The option loads a single district on demand. The current largest file is 39,716 bytes raw or 11,802 bytes gzip. Switching direction, filtering or paging makes no additional data requests. A missing district falls back to the original park results via Back.

## 갱신과 검사 / Refresh and verification

Only the first command contacts the portal. Recheck the license and snapshot counts before replacing the data. The offline replay validates every selected route against game tiles, including direction, next stop, service days and distances.

```sh
python -B scripts/regional-services/import-park-types.py
python -B tests/regional-park-types.py
node scripts/journey/park-bake.mjs
node scripts/journey/park-bake.mjs --check
node --test tests/park-bus-data.mjs tests/park-bus-guide.mjs
npm run shaders
node scripts/regional-services/park-bus-browser.mjs
```
