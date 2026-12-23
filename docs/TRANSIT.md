# 대중교통 길찾기 / Transit directions

[한국어](#한국어) | [English](#english)

## 한국어

게임에서 U를 누른 뒤 **대중교통 길찾기**를 선택한다. 휴대폰(I)의 지하철 앱에서도 열 수 있다. 출발지, 목적지, 운행일, 출발 시각을 고르고 최단 시간과 최소 환승을 비교한다. 구간을 펼치면 중간 정차 지점이 보인다. 예를 들어 평일 08:00에 서울역에서 강남까지 최소 환승을 선택하면 사당에서 4호선과 2호선을 갈아탄다. 운행이 없을 때는 노선만 미리 볼 수 있다.

태화강역에서 바로 앞 정류소까지처럼 걷기만 하는 경로는 **출발지 길안내**와 **도착지 길안내**로 위치만 표시한다. 도시간 철도역 안에서 U를 누르면 별도의 [도시간 철도 노선도](metro-platforms/intercity.md)가 열린다. 도시간 열차표를 결제하면 앞선 시내 교통의 환승 할인이 끝난다. 결제를 취소하거나 잔액이 부족하면 할인 기회가 유지된다.

철도 구간이 포함되면 **출발역 길안내** 또는 **도착역 길안내**로 지도에 위치를 표시한다. 승차와 결제는 역에서 진행한다. 경로를 보거나 위치를 표시해도 캐릭터 위치와 시각, 잔액은 바뀌지 않는다. 게임에 승강장이 없는 역이나 노선을 지나는 경로에는 별도 안내가 나온다. 버스만 이용하는 경로에서는 출발지나 목적지로 바로 이동할 수 있다. 출발지 근처에서 운행 중인 경로로 이동하면 깃든 시민의 시계가 예상 소요 시간만큼 흐른다.

- 수도권 25개 노선의 661개 역과 782개 구간을 사용한다. 기존 역 순서를 보존하고 서울과 인근 310개 역, 393개 구간에 해당하는 자료를 대조한다. 응암순환 방향, 2호선 지선과 운행 계통을 구분한다. 예를 들어 1호선 연천에서 인천까지는 직통이지만 신창까지는 열차를 갈아타야 한다. 수서와 서울역 사이에 GTX-A 직통 구간은 없다. 경의중앙선 신촌과 2호선 신촌은 별개다.
- 서울 1~9호선 일반열차는 같은 열차 번호의 정차 순서와 출발 시각을 사용한다. 급행과 임시 운행은 제외한다. 현지 03시 전에는 전날 운행일을 쓴다. 환승 보행은 4분으로 추정한다. 예측 도착 시각에는 정차와 대기가 들어가며 실제 운행 변경은 알 수 없다.
- [지역 노선과 자료 출처](REGIONAL-TRANSIT.md)에는 부산, 대구, 대전, 광주, 인천 철도와 울산, 제주 버스의 범위가 적혀 있다. 지역 배차 값은 대표 간격이다. 시간표가 없는 구간은 표준 운행시간 또는 거리로 추정한다. 서로 다른 승강장 사이의 도보 연결도 추정이다.
- 서울 버스 712개 노선, 12,767개 정류소의 기점 출발 시각, 배차 간격, 순서와 거리를 사용해 도착 시간을 추정한다. 버스 앱에서 다음 정류장, 후속 차량, 첫차와 막차를 확인한다. 현장 차량 위치와 시각표 기반 예상은 다르다. 8772번은 시각 자료가 빠져 있어 도착을 추정하지 않는다.
- 가까운 두 정류장 사이에서는 안내에 뜬 정류장 이름을 확인하고 F 키를 누르거나 화면의 버스 버튼을 누른다. ‘다음 버스 기다리기’는 승차할 때 요금을 한 번 낸다. 대기 위치에서 3m 넘게 벗어나거나 먼저 직접 타면 자동 승차가 취소된다. 차량을 놓치면 요금을 내지 않고 다음 차를 기다린다.
- 서울 정류장의 예상 대기 인원은 승강장별 시간당 승차 인원과 운행 중인 노선의 배차 간격으로 계산한다. 이 값이 없으면 30m 안의 정류장 시간대별 수요를 쓰고, 두 자료가 모두 없으면 일반 보행량을 따른다. 승차 인원이 0명이거나 운행 중인 노선이 없으면 대기열에 새 승객을 넣지 않는다.
- 서울과 지역 시내버스가 정류장에 서는 기본 시간은 낮에 8~14초, 심야에는 5~7초다. 승객이 문까지 걷고 승차할 시간을 계산해 보행자와 정류장 대기열을 합쳐 한 번 정차할 때 최대 8초 더 기다린다. 남은 시간에 문까지 갈 수 없는 대기자는 줄을 유지한다. 이 값은 게임용 추정치다.
- 서울 시민의 출퇴근 일정에는 도보, 버스, 철도, 버스에서 철도로 갈아타는 후보를 비교한다. 가까운 정류장과 역으로 후보를 제한하고 별도 워커에서 계산한다. 비와 혼잡이 선택에 영향을 줄 수 있다. 화면 밖의 이동은 구간별 경과 시간으로 정차 지점을 찾는다. 같은 날 이미 계산한 출퇴근 경로가 근무나 식사 시간까지 이어지면 예상 도착까지 그 경로를 따른다. 새 일과표나 다른 출퇴근 경로로 바뀌면 이전 경로는 쓰지 않는다. 새로 불러온 세션에서는 지난 이동을 복원하지 않는다. 예정된 통근 시간이 지난 뒤 직접 시민을 선택하면 현재 일과의 장소에서 시작한다. 이 위치 계산은 급여와 일과 시각을 바꾸지 않는다. 자동 생활에서는 승차 전후에 걷고 탑승 구간은 시간과 위치를 전환한다. 자료가 없거나 워커를 쓸 수 없으면 기존 일과로 돌아간다.
- 경기와 인천 등에서 수도권 노선망 범위에 들어오는 지역 시민도 도보나 자가용으로 지정된 출퇴근 일과를 그대로 따른다. 대중교통으로 지정된 경우에만 이 범위에서 경로를 계산한다.

아래 명령은 저장소 루트에서 실행한다. 원본 CSV 파일은 [출처 표](#sources)에 있는 배포판을 사용한다. 저장소에 내려받은 원본이나 인증 정보를 넣지 않는다. 휴대폰 검사는 Playwright와 Chromium을 사용한다. 역 목록, 노선도, 길찾기와 실제 승강장 시계의 연결을 확인한다. 테스트 지갑의 잔액이 0원일 때도 경로를 볼 수 있고, 길안내로 요금이 나가거나 강제로 이동하지 않는지 검사한다. 승차권과 요금 정산은 별도 개찰구 검사에서 다룬다. 전국 정류장 중복 행과 공개 시각 미상은 경고다. 잘못된 참조, 시간, 운행 방향, 통계 형식 같은 오류가 있으면 검사가 실패한다.

열차의 최단 시간과 최소 환승은 `node scripts/check-seoul-journeys.mjs`로 추가 확인할 수 있다. 몇 분 걸릴 수 있다. 11개 출발역과 세 운행일에 05:30, 08:00, 12:00, 18:01, 22:59, 23:50, 다음 날 00:05를 검사한다. 수록 시각표를 별도로 풀어 직통과 환승 2회까지의 모든 열차를 순회한다. 최단 시간 검색은 가장 빠른 후보보다 늦게 도착하면 실패한다. 최소 환승 검색은 환승이 더 많거나, 환승 횟수가 같을 때 더 늦게 도착하면 실패한다. 두 경로의 모든 구간을 방향별로 따라가며 역 순서와 환승 보행 시간을 확인한다. 시각표가 있는 구간에서는 한 열차로 이어 타는지, 승차와 정차 시각이 기록에 있는지도 검사한다. 2호선 순환선은 한 바퀴를 돌면 열차 번호가 바뀔 수 있다. 이 검사는 시각표에 없는 열차나 현장의 지연을 검증하지 않는다.

## English

Press U, then **Transit directions**, or open the subway app on the phone (I). Choose the two stops, service day and time. Compare the fastest trip with the fewest transfers. Expand each leg for intermediate stops. For example, choose fewest transfers from Seoul Station to Gangnam at 08:00 on a weekday to change from Line 4 to Line 2 at Sadang. Outside operating hours, the panel can still preview the route.

On a walking route such as Taehwagang Station to the bus stop outside, both buttons set a map marker. Inside an intercity station, U opens the separate [intercity rail map](metro-platforms/intercity.md). Paying for an intercity ticket ends the previous local transfer discount. Cancelling or running out of funds preserves eligibility.

For rail trips, **Guide to origin** and **Guide to destination** mark a location on the map. Board and pay at the station. Neither previewing a route nor setting directions changes your position, time or wallet. The panel flags stops and lines without playable platforms. On bus-only routes, you can jump to either endpoint. Taking an available route near its origin advances the possessed citizen’s clock by the estimated duration.

- The planner uses 661 capital area stations, 25 lines and 782 links. It preserves station order and cross-checks a local extract of 310 stations and 393 links. It respects the one-way Eungam loop, Line 2 shuttles and service patterns across shared track. For example, a through Line 1 train runs from Yeoncheon to Incheon. Reaching Sinchang requires a change. The graph keeps the two Sinchon stations separate and has no direct GTX-A link between Suseo and Seoul Station.
- Seoul Lines 1 to 9 use local train runs grouped by service day and stop sequence. Express and temporary services are excluded. Times before 03:00 belong to the preceding service day. The model allows four minutes for a station transfer. Journey times include waits and dwell. There is no live service feed.
- [Regional coverage and sources](REGIONAL-TRANSIT.md) describe rail around Busan, Daegu, Daejeon, Gwangju and Incheon and selected Ulsan and Jeju buses. Regional headways are representative. Other running times use standard intervals or distance estimates. Walking connections between platforms are estimates.
- Seoul bus estimates use the origin service window, headway, stop order and distance across 712 routes and 12,767 stops. The phone lists the next stop and following bus, with service hours in the expanded view. Simulated vehicles and estimated arrivals are separate. Route 8772 has no published times in the input.
- Between two nearby stops, check the name on the prompt and press F or tap the bus button. Waiting for the next bus charges one fare when you board. Moving more than 3 m from the waiting position or boarding manually cancels automatic boarding. If a bus leaves before you can board, you keep waiting at no charge.
- Seoul shelter queues use hourly boardings at the platform and headways of active routes. If that estimate is unavailable, the game uses the hourly demand profile of a stop within 30 m, then the general pedestrian pattern. Zero boardings or no active routes mean nobody joins the queue.
- Estimated base dwell is 8 to 14 seconds on daytime city buses in Seoul and other regions and 5 to 7 seconds at night. Walk-up riders and the shelter queue share up to eight extra seconds per stop for walking to the door and boarding. Riders who cannot reach the door in the remaining time keep their place.
- Named Seoul commuters compare walking, a bus, rail or a bus feeding rail. A worker limits candidates to nearby platforms and considers rain and crowding. Off-screen journeys use elapsed time at successive stops. A trip already computed that day continues until its estimated arrival even if work or a meal has started. A new plan or another commute replaces it. Reloading does not recreate past trips. Taking over after the scheduled commute starts the player at the current activity. Position estimates leave pay and scheduled hours unchanged. Automatic life walks to and from transit and advances position and time during the ride. Missing data or unavailable workers fall back to existing routines.
- Regional residents inside the capital area network, including parts of Gyeonggi and Incheon, keep their local walking and driving routines. Only regional commuters assigned to transit use the planner.

### Sources

| Data | Publisher and release | Use |
|---|---|---|
| Seoul railway links | [Seoul Metro map](https://data.seoul.go.kr/dataList/OA-22535/L/1/datasetView.do), [Korea National Railway stations](https://www.data.go.kr/data/15013205/standard.do), [Seoul Metro interstation times](https://data.seoul.go.kr/dataList/OA-12034/S/1/datasetView.do) | Station membership and 258 standard running times. Existing Overture and OpenStreetMap locations remain subject to ODbL. |
| Local schedules | [Seoul Metro OA-22522](https://data.seoul.go.kr/dataList/OA-22522/F/1/datasetView.do), 2025-09-30, UTF-8 | CSV with train number and arrival and departure fields. Five-second resolution. Unrestricted public data. |
| Rail counts | [Seoul Metro OA-12921](https://data.seoul.go.kr/dataList/OA-12921/F/1/datasetView.do), 2025-12-31, CP949 | December daily mean by station and line. Pre-06 and post-24 totals occupy the 05 and 00 buckets. Unrestricted public data. |
| Bus | Seoul Open Data Plaza [route data](https://data.seoul.go.kr/dataList/OA-15066/F/1/datasetView.do), [ordered stops](https://data.seoul.go.kr/dataList/OA-1095/L/1/datasetView.do), [hourly passengers](https://data.seoul.go.kr/dataList/OA-12913/S/1/datasetView.do) | November 2026 snapshot. Route and stop input checksums are pinned in the importer. Unrestricted public data. |

### Rebuild and verify / 재생성과 검사

Run at the repository root with the specified public releases. Keep raw files outside the tracked tree.

```sh
node scripts/build-seoul-subway-network.mjs --check
node scripts/import-seoul-rail.mjs timetable.csv ridership.csv 2025-12
python scripts/import-seoul-bus.py --fetch
python scripts/build-regional-transit.py --source raw/regional-transit --check
npm run test:transit
node tests/kpass.mjs
node tests/metro-stations.mjs
node tests/phone-transit.mjs
npm run audit:transit
node scripts/audit-transit.mjs --json
```

The Playwright and Chromium phone test checks station lists, maps, directions and the platform clock. A zero balance still allows a preview. Navigation must leave position, clock and wallet untouched. The station test covers tickets and fares at the gates.

For a slower, independent timetable scan, run `node scripts/check-seoul-journeys.mjs`. Allow several minutes. The scan uses 11 origins, all three service days and seven departures between 05:30 and 00:05 the following morning. It decodes the published trips separately and finds the best available arrivals with zero, one or two transfers. Each search mode must meet or beat its corresponding bound. The scan also replays both itineraries to check directions, stop order and transfer walks. On scheduled links it matches boarding and intermediate times to the same train, allowing a change of train number after a full circuit on Line 2. This checks the planner against the local timetable and cannot detect missing trains or real delays.

The first command verifies the checked-in topology without downloading data. Omit its `--check` to regenerate the timing and direction table in `public/journey/rail-times.js`. Regional inputs are listed in [REGIONAL-TRANSIT.md](REGIONAL-TRANSIT.md). The audit reports duplicate legacy stop rows and missing service times as warnings. Invalid references, inconsistent directions, broken clocks or malformed statistics fail the audit.
