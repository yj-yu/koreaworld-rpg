# 지역 탐색에서 버스 노선 보기

평창버스터미널을 지역 탐색에서 찾아 주변 둘러보기의 출발지로 선택합니다. **다음 정류장과 버스 노선**을 열면 하2리, 약수, 상리, 녹주한아름처럼 연결된 정류장과 노선 번호의 수가 나옵니다. 다음 정류장을 누르면 해당 방향의 번호를 볼 수 있습니다. 위치를 일정에 추가해 다음 구간을 계속 살펴보거나 지도로 확인하세요.

방향은 두 정류장의 게임 좌표 기준입니다. 가까운 양쪽 승강장이 같은 장소로 묶일 수 있습니다. 별표는 정류장 순서가 추정된 노선입니다. 지도 자료의 누락, 게임 도로 배치와 배차 설정에 따라 실제 탑승 가능 여부는 달라집니다. 연결이 없다는 표시는 정류장 폐쇄나 운행 중단을 뜻하지 않습니다.

## Regional bus connections

Choose a bus stop as the last stop of a nearby itinerary. Select **Next stops and bus routes**, then a direction, to see line numbers. Only the next mapped stop is added. Line numbers alone do not identify a through service. A star indicates estimated stop order. Opposite boarding positions can share a pin. Distances and directions describe the game map.

## Sources and regeneration

The [bus source files](../data/bus/README.md) retain per-city attribution and estimation flags. This view groups the game's existing stop pairs by route number. The [data credits](../LICENSE-DATA.md) cover the shelter database (OpenStreetMap contributors via Overture, ODbL 1.0, MOLIT and TS) and Korean Wikipedia contributors for adapted Gangwon routes (CC BY-SA 4.0). The adapted stop database is shared under ODbL 1.0 and adapted route content under its original terms.

Run `node scripts/regional-bus-guide/build.mjs` after updating both regional search and local bus tiles. Use `--check` to verify the output. Run `node --test tests/regional-bus-guide.test.mjs tests/regional-browser.mjs tests/app-files.mjs` for coverage, phone layout, retries and offline pack selection.

The compiler joins the eight non-Seoul route regions. It matches normalized stop names to a unique nearest shelter within 60 game metres and keeps only consecutive stop indices. A missing match breaks the connection. Each query reads a single page of at most 32 KiB. Only links for the selected pin stay in memory while the user browses routes.

## 휴대폰에서 갈아타지 않는 버스 찾기

지역 버스에서 권역을 선택하고 출발 정류장 검색창에 입력합니다. 화살표는 키보드에서 `->`로 입력해도 됩니다.

| 검색 예시 | 찾는 내용 |
|---|---|
| `인제공영터미널 -> 인제읍사무소` | 터미널에서 승차한 뒤 읍사무소에서 내릴 수 있는 버스 |
| `→ 인제중학교앞` | 그 정류장까지 한 번에 가는 가까운 승차 지점 |
| `인제-01번 합강2리` | 인제-01 노선이 지나는 합강2리 정류장 |
| `인제-01 @ 합강2리 → 서호교` | 합강2리에서 타고 서호교까지 가는 인제-01 버스 |

검색 결과에서 승차 지점을 누르면 조건에 맞는 출발편만 표시됩니다. **전체**를 누르면 그 정류장의 다른 노선도 나옵니다. 같은 이름의 정류장이 여러 곳이면 정류장 번호를 입력하세요. 도착 정류장 검색에서는 노선과 정류장을 함께 찾을 수 있습니다. 환승이 필요한 여정은 기존 목적지 찾기를 사용하세요.

## Finding a direct bus on the phone

In the regional bus app, choose an area and enter `from -> to` in the boarding search. Leave the first stop blank to look for nearby boarding points. Use `line @ stop` to find a stop on one line, or `line @ from -> to` to narrow the direction as well. Stop IDs work at either end. Select **All** on the board to see other services. This searches the game's stop sequence, including estimated routes. Check the board for ended service and departure estimates. Use the regular destination planner for transfers.
