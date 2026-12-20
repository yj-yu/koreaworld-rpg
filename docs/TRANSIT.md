# 대중교통 길찾기 / Transit directions

[한국어](#한국어) | [English](#english)

## 한국어

게임에서 U를 누른 뒤 **대중교통 길찾기**를 선택한다. 휴대폰(I)의 지하철 앱에서도 열 수 있다. 출발지, 목적지, 운행일, 출발 시각을 고르고 최단 시간과 최소 환승을 비교한다. 구간을 펼치면 중간 정차 지점이 보인다. 예를 들어 평일 08:00에 서울역에서 강남까지 최소 환승을 선택하면 사당에서 4호선과 2호선을 갈아탄다. 운행이 없을 때는 노선만 미리 볼 수 있다. 기존 U 노선도의 빠른 이동과 승강장 투시는 그대로 쓸 수 있다.

출발지 근처에서는 경로에 걸리는 시간을 깃든 시민의 시계에 더해 목적지로 이동한다. 출발지로 이동과 목적지로 바로 이동은 게임의 빠른 이동 기능이다. 시각을 바꿔 경로를 볼 때도 여행에 걸리는 시간만 더한다. 시계를 지정한 날짜나 시각으로 맞추지는 않는다.

- 서울과 인근 310개 역을 393개 구간으로 연결한다. 응암순환의 방향, 2호선 지선, 구로와 강동의 갈림길을 구분한다. 수서에서 서울역까지의 GTX-A 직통 구간은 이 자료에 없다. 경의중앙선 신촌과 2호선 신촌은 별개다.
- 서울 1~9호선 일반열차는 같은 열차 번호의 정차 순서와 출발 시각을 사용한다. 급행과 임시 운행은 제외한다. 현지 03시 전에는 전날 운행일을 쓴다. 환승 보행은 4분으로 추정한다. 예측 도착 시각에는 정차와 대기가 들어가며 실제 운행 변경은 알 수 없다.
- [지역 노선과 자료 출처](REGIONAL-TRANSIT.md)에는 부산, 대구, 대전, 광주, 인천 철도와 울산, 제주 버스의 범위가 적혀 있다. 지역 배차 값은 대표 간격이다. 시간표가 없는 구간은 표준 운행시간 또는 거리로 추정한다. 서로 다른 승강장 사이의 도보 연결도 추정이다.
- 서울 버스 712개 노선, 12,767개 정류소의 기점 출발 시각, 배차 간격, 순서와 거리를 사용해 도착 시간을 추정한다. 버스 앱에서 다음 정류장, 후속 차량, 첫차와 막차를 확인한다. 현장 차량 위치와 시각표 기반 예상은 다르다. 8772번은 시각 자료가 빠져 있어 도착을 추정하지 않는다.
- 서울과 지역 시내버스가 정류장에 서는 기본 시간은 낮에 8~14초, 심야에는 5~7초다. 승객이 문까지 걷고 승차할 시간을 계산해 보행자와 정류장 대기열을 합쳐 한 번 정차할 때 최대 8초 더 기다린다. 남은 시간에 문까지 갈 수 없는 대기자는 줄을 유지한다. 이 값은 게임용 추정치다.
- 서울 시민의 출퇴근 일정에는 도보, 버스, 철도, 버스에서 철도로 갈아타는 후보를 비교한다. 가까운 정류장과 역으로 후보를 제한하고 별도 워커에서 계산한다. 비와 혼잡이 선택에 영향을 줄 수 있다. 화면 밖의 이동은 구간별 경과 시간으로 정차 지점을 찾는다. 자동 생활에서는 승차 전후에 걷고 탑승 구간은 시간과 위치를 전환한다. 자료가 없거나 워커를 쓸 수 없으면 기존 일과로 돌아간다.
- 경기와 인천 등에서 서울 시간표 범위에 들어오는 지역 시민도 도보나 자가용으로 지정된 출퇴근 일과를 그대로 따른다. 대중교통으로 지정된 경우에만 이 범위에서 경로를 계산한다.

아래 명령은 저장소 루트에서 실행한다. 원본 CSV 파일은 [출처 표](#sources)에 있는 배포판을 사용한다. 저장소에 내려받은 원본이나 인증 정보를 넣지 않는다. 휴대폰 결제 검사는 Playwright와 Chromium을 사용한다. 휴대폰 화면에서 경로를 미리 보고, 역 목록과 노선도에서 각각 승차해 환승과 잔액 부족을 확인한다. 게임 지갑과 이동 호출은 테스트용으로 대체한다. 전국 정류장 중복 행과 공개 시각 미상은 경고다. 잘못된 참조, 시간, 운행 방향, 통계 형식 같은 오류가 있으면 검사가 실패한다.

열차의 최단 시간과 최소 환승은 `node scripts/check-seoul-journeys.mjs`로 추가 확인할 수 있다. 몇 분 걸릴 수 있다. 11개 출발역과 세 운행일에 05:30, 08:00, 12:00, 18:01, 22:59, 23:50, 다음 날 00:05를 검사한다. 수록 시각표를 별도로 풀어 직통과 환승 2회까지의 모든 열차를 순회한다. 최단 시간 검색은 가장 빠른 후보보다 늦게 도착하면 실패한다. 최소 환승 검색은 환승이 더 많거나, 환승 횟수가 같을 때 더 늦게 도착하면 실패한다. 두 경로의 모든 구간을 방향별로 따라가며 역 순서와 환승 보행 시간을 확인한다. 시각표가 있는 구간에서는 한 열차로 이어 타는지, 승차와 정차 시각이 기록에 있는지도 검사한다. 2호선 순환선은 한 바퀴를 돌면 열차 번호가 바뀔 수 있다. 이 검사는 시각표에 없는 열차나 현장의 지연을 검증하지 않는다.

## English

Press U, then **Transit directions**, or open the subway app on the phone (I). Choose the two stops, service day and time. Compare the fastest trip with the fewest transfers. Expand each leg for intermediate stops. For example, choose fewest transfers from Seoul Station to Gangnam at 08:00 on a weekday to change from Line 4 to Line 2 at Sadang. Outside operating hours, the panel can still preview the route. The U map retains fast travel and the platform cutaway.

Near the origin, travelling the route advances the possessed citizen's clock by the estimated duration. Jumping to either endpoint is a separate game convenience. Preview times do not set the clock.

- There are 310 stations and 393 links in and around Seoul. The graph distinguishes the one-way Eungam loop, Line 2 shuttles, forks at Guro and Gangdong and the two Sinchon stations. There is no direct Suseo to Seoul Station GTX-A link in this release.
- Seoul Lines 1 to 9 use local train runs grouped by service day and stop sequence. Express and temporary services are excluded. Times before 03:00 belong to the preceding service day. The model allows four minutes for a station transfer. Journey times include waits and dwell. There is no live service feed.
- [Regional coverage and sources](REGIONAL-TRANSIT.md) describe rail around Busan, Daegu, Daejeon, Gwangju and Incheon and selected Ulsan and Jeju buses. Regional headways are representative. Other running times use standard intervals or distance estimates. Walking connections between platforms are estimates.
- Seoul bus estimates use the origin service window, headway, stop order and distance across 712 routes and 12,767 stops. The phone lists the next stop and following bus, with service hours in the expanded view. Simulated vehicles and estimated arrivals are separate. Route 8772 has no published times in the input.
- Estimated base dwell is 8 to 14 seconds on daytime city buses in Seoul and other regions and 5 to 7 seconds at night. Walk-up riders and the shelter queue share up to eight extra seconds per stop for walking to the door and boarding. Riders who cannot reach the door in the remaining time keep their place.
- Named Seoul commuters compare walking, a bus, rail or a bus feeding rail. A worker limits candidates to nearby platforms and considers rain and crowding. Off-screen journeys use elapsed time at successive stops. Automatic life walks to and from transit and advances position and time during the ride. Missing data or unavailable workers fall back to existing routines.
- Regional residents inside the Seoul timetable area, including parts of Gyeonggi and Incheon, keep their local walking and driving routines. Only regional commuters assigned to transit use the planner.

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
node tests/phone-transit.mjs
npm run audit:transit
node scripts/audit-transit.mjs --json
```

The phone test uses Playwright and Chromium. It taps the station list and map to check previews, transfers and insufficient funds with a simulated wallet and recorded travel calls.

For a slower, independent timetable scan, run `node scripts/check-seoul-journeys.mjs`. Allow several minutes. The scan uses 11 origins, all three service days and seven departures between 05:30 and 00:05 the following morning. It decodes the published trips separately and finds the best available arrivals with zero, one or two transfers. Each search mode must meet or beat its corresponding bound. The scan also replays both itineraries to check directions, stop order and transfer walks. On scheduled links it matches boarding and intermediate times to the same train, allowing a change of train number after a full circuit on Line 2. This checks the planner against the local timetable and cannot detect missing trains or real delays.

The first command verifies the checked-in topology without downloading data. Omit its `--check` to rebuild links. Regional inputs are listed in [REGIONAL-TRANSIT.md](REGIONAL-TRANSIT.md). The audit reports duplicate legacy stop rows and missing service times as warnings. Invalid references, inconsistent directions, broken clocks or malformed statistics fail the audit.
