# 지방 열차 한 번 갈아타기

지역 탐색에서 동대구역을 찾아 주변 둘러보기를 열고 출발지로 선택합니다. 열차 시간표에서 월요일을 고른 뒤 **한 번 갈아타기**를 누릅니다. ㄱ을 선택하고 가남역을 누르면 충주역에서 75분 대기하는 경로가 나옵니다. 경로를 누르면 충주역과 가남역이 함께 일정에 들어갑니다. 같은 역을 다시 추가하거나 일정이 다섯 곳을 넘는 경우에는 시간만 표시합니다.

같은 역에서 10~120분 사이에 열차를 갈아타는 예시입니다. 환승역마다 가장 먼저 도착하는 조합을 한 건씩 보여 줍니다. 도착이 같으면 늦게 출발하는 조합을 우선합니다. 요일은 첫 열차의 운행일이며 (+1)은 다음 날입니다. 예매 가능 여부, 승강장 이동 시간이나 실시간 지연은 다루지 않습니다.

## One transfer on regional trains

In Explore regions, open a station in the nearby itinerary. Select a weekday in the train guide, choose One transfer, then choose the first Korean consonant of the arrival station and the station itself. Select a connection to append both stops when there is space. Returning to the direct list allows another weekday.

The game shows one earliest arrival per interchange with a wait of 10 to 120 minutes at that station. The weekday belongs to the first train's service day. The second train may have started on a different service day. The [timetable snapshot](../LICENSE-DATA.md) does not establish seat availability, safe transfer times or live departures.

## Data and tests

Run `node scripts/bake-regional-links.mjs` and `node scripts/bake-regional-inbound.mjs` after a timetable update. Both accept `--check`. Run `node --test tests/regional-rail-links.test.mjs tests/regional-rail-transfer.test.mjs tests/regional-browser.mjs` to compare station calls and exercise the guide at phone width.

Inbound pages reverse the stop order and reflect each minute about the end of the second day. This allows the outbound validation rules to check direction, dates and station coordinates. A 12 KiB directory limit and a 32 KiB page limit apply. Only the destination page is needed in addition to the open origin and the station picker. It is released after computing the options.
