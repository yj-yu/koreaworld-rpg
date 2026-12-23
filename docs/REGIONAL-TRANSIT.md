# 지역 대중교통 경로 자료 / Regional public transport routes

[한국어](#한국어) | [English](#english)

## 한국어

경로 안내에서 수도권 노선망과 함께 읽는 [지역 자료](../public/data/regional-transit.json)에는 역 374곳과 버스 정류소 294곳이 있다. 부산 1~4호선, 부산김해경전철, 동해선, 대구 1~3호선, 대경선, 대전 1호선, 광주 1호선, 인천 1~2호선이 들어 있다. 서울 1, 7호선은 온수, 공항철도는 김포공항에서 인천 방면으로 이어진다. 재사용하는 경계역 두 곳은 수도권 자료에만 있다. 동해선 서생부터 태화강까지 여섯 역은 부산권과 울산에서 모두 검색할 수 있다. 해당 역을 직접 열면 울산으로 표시한다.

이 중 인천 88개 역과 93개 구간은 수도권 자료와 겹쳐 같은 역으로 연결한다. 게임에서 역 입구를 찾을 수 있는 곳은 인천 88곳과 부산 96곳, 대구 55곳, 광주 20곳, 대전 22곳이다. 나머지 93곳은 경로 안내만 지원한다. 지역 역은 게임의 첫 번째 출입구를 기준으로 안내하며 이 중 다섯 곳은 추정 위치다. 부산 동래처럼 역이 있어도 일부 노선만 탈 수 있다. 대구 1호선과 2호선에는 게임 속 열차가 정차하지 않는 역이 각각 네 곳씩 있다. 길찾기 화면에서 해당 구간을 확인할 수 있다.

울산 5001~5005번, 제주 101, 102, 111, 181, 182번에서 선정한 20개 방향별 운행 경로를 다룬다. 제주 102번은 하귀하나로마트 경유와 하귀초등학교 경유를 구분한다. 단축 운행, 임시 운행, 심야 추가편, 모든 지선이 포함되지는 않는다. 태화강역과 울산 5001번 정류소처럼 같은 시설 안에서도 서로 다른 승강장은 구분하고, 걸어서 갈아타는 후보는 별도 연결로 둔다. 보행 거리와 시간은 추정이며 실제 횡단 경로와 무장애 동선을 검증한 결과는 아니다.

[정류소 연결표](../data/transit/regional-bus.json)에는 제주공항과 태화강역 등의 도보 연결 26쌍과 반대 방향 정류소 70쌍이 있다. 후자는 방위 표기를 제외한 이름이 같고 같은 노선 번호의 다른 종점으로 가는 100m 이내의 정류소다. 명시한 번호만 연결한다. 예를 들어 무릉리 사장동은 102번 방향별 안내를 유지하고 두 정류소 사이는 걸어서 이동한다.

울산 5001, 5002, 5003, 5005번의 하차 전용 종점에서 출발하면 돌아오는 버스를 탈 수 있는 기점까지 도보로 안내한다. 두 승강장 사이의 직선거리는 약 20~36m다. 5001번과 5002번은 종점 이름이 모두 꽃바위여서 노선별로 정류소 번호를 짝지었다. 출발 시각은 기점에서만 안내한다.

버스 첫차는 기점 출발 30분 전부터 안내한다. 중간 정류소에서는 기점부터 걸리는 시간을 더하므로 첫차까지 30분 넘게 기다릴 수도 있다. 막차도 정류소별로 도착 시각을 추정한다.

### 추정과 원자료

- 철도는 아래 국가철도공단 노선표의 순서대로 잇는다. 역번호 순서와 다른 동해선 부산원동, 경인선 소사 등을 확인했다. 인천 1호선 검단 구간은 역사표와 [인천교통공사](https://www.ictr.or.kr/main/railway/intro.jsp)를 따른다. 같은 이름의 역끼리 자동 환승시키지 않는다. 동해선 동래역은 역사표 좌표가 4호선 동래역과 겹쳐 [Wikidata Q1234185](https://www.wikidata.org/wiki/Q1234185) 좌표로 바꾸고 추정으로 표시했다.
- 일반열차의 같은 열차 내 연속 정거장 출발 시각 차이 중앙값을 양방향으로 합쳐 구간 시간으로 쓴다. 종착역은 도착 시각을 쓸 수 있다. 인천 2호선은 시각표 파일에 배차 설명만 있어 [역간 운행시간](https://www.ictr.or.kr/main/railway/intro.jsp)에 전 구간 53.8분에서 역간 운행시간 합을 뺀 나머지를 중간역 정차 시간으로 나눠 더했다. [첫차와 막차](https://www.ictr.or.kr/main/railway/guidance/timetable2_se.jsp), [대표 운행 간격](https://www.ictr.or.kr/main/railway/guidance/timetable2.jsp)을 함께 쓴다.
- 시간표는 평일, 토요일, 휴일 세 종류다. 토요일 표가 없으면 휴일을 적용한다. 각 값은 첫 출발 분, 마지막 출발 분, 평시와 혼잡 시간의 대표 배차 분이다. 자정 이후는 1440분부터 센다. 배차는 같은 정거장과 방향에서의 간격을 모아 중앙값으로 계산한다. 오전 7시 30분부터 9시 전, 오후 6시부터 8시 전이 혼잡 시간이다. 철도 첫차와 막차는 노선 전체 범위이며 역별 탑승을 보장하지 않는다.
- 버스는 운행 방향별 첫 정류소의 시각표를 쓴다. 제주에서는 선정한 경로의 시각표 지점을 모두 운행하는 편만 집계했다. 제주 101번 공항 출발 막편 중 성산까지만 가는 차는 남원행으로 세지 않는다. 주요 지점까지의 누적 시간 중앙값에 맞춰 중간 구간을 직선거리 비율로 나눴다. 울산은 역간 시각이 없어 0으로 기록하며 경로 엔진에서 거리로 추정한다. 실시간 도착 정보와 다를 수 있다.

## English

The [regional file](../public/data/regional-transit.json) contains 374 rail stations and 294 bus stops. It covers Busan lines 1 to 4, Busan-Gimhae light rail, Donghae, Daegu lines 1 to 3, Daegyeong, Daejeon 1, Gwangju 1 and Incheon 1 and 2. Three extensions use Seoul's existing stations at Onsu (1 and 7) and Gimpo Airport (AREX).

The planner reuses 88 stations and 93 links already in the capital network for Incheon. In-game stations cover those 88 plus 96 in Busan, 55 in Daegu, 20 in Gwangju and 22 in Daejeon. The remaining 93 stations support directions only. Regional guidance uses each station’s first entrance in the game, including five estimated locations. An entrance does not imply service on every line at that station. For example, Dongnae in Busan has only part of its service in the game. Daegu lines 1 and 2 each have four stops missing from the in-game train pattern. The planner flags affected journeys.

The 20 directional bus patterns cover selected services on Ulsan 5001 to 5005 and Jeju 101, 102, 111, 181 and 182. Jeju 102 has two branches in each direction at Hagwi. Short turns, temporary and additional night services and other branches may be absent. Distinct platforms keep their stop IDs. Selected walking connections, including Taehwagang rail to the two Ulsan 5001 platforms, use estimated distances and times. Pedestrian crossings and step-free access have not been surveyed.

The six Donghae stations from Seosaeng to Taehwagang appear in both the Busan area and Ulsan lists. Opening one directly selects Ulsan.

The [stop list](../data/transit/regional-bus.json) specifies 26 walking links at terminals and interchanges such as Jeju Airport and Taehwagang, plus 70 pairs of opposing stops within 100 m. Each of the 70 pairs shares a name apart from compass labels and serves the same bus number toward different terminals. Only listed IDs connect. For example, Mureungni Sajang-dong keeps separate 102 departure boards and a short walk between them.

At the outer terminals of Ulsan routes 5001, 5002, 5003 and 5005, the planner suggests a walk from the drop-off stop to the return stop. The paired stops are about 20 to 36 m apart in a straight line. Routes 5001 and 5002 both end at Kkotbawi, so each pair uses the stop IDs for its own route. Only the boarding stop lists departures.

The first bus appears 30 minutes before its departure from the route origin. The estimate includes travel to each downstream stop, so the displayed wait may exceed 30 minutes. The last bus also uses the estimated time at each stop.

### Estimates and source facts

- Rail adjacency follows the route sheet, including out-of-number stops such as Busanwondong and Sosa. The station sheet and Incheon Transit supply the Geomdan extension. Explicit transfer pairs keep namesakes apart. Donghae's Dongnae station uses [Wikidata Q1234185](https://www.wikidata.org/wiki/Q1234185) with an estimated flag because the source point overlaps a different station on Busan 4.
- Rail travel times are median consecutive departure differences on local trains, pooled by segment across directions. A terminal arrival may replace the last departure. Incheon 2 publishes intervals in the operating sheet. We use Incheon Transit's [running times](https://www.ictr.or.kr/main/railway/intro.jsp), distributing the remainder of its 53.8 minute end-to-end trip across intermediate stops as estimated dwell. [First and last departures](https://www.ictr.or.kr/main/railway/guidance/timetable2_se.jsp) and [representative intervals](https://www.ictr.or.kr/main/railway/guidance/timetable2.jsp) follow the operator.
- Each service has weekday, Saturday and holiday profiles. A missing Saturday uses the holiday profile. The fields are first and last departures in minutes, then off-peak and peak headways in minutes. After midnight, the count continues from 1440. Headways are median gaps at each stop in each direction, pooled over normal or peak periods. Peaks run from 07:30 until 09:00 and 18:00 until 20:00. Rail operating windows span the service and may differ from a particular platform's last departure.
- Bus profiles use the first modeled stop. Jeju aggregates include only runs serving the selected timing points, excluding short turns such as the late Jeju 101 departures ending at Seongsan. Intermediate durations interpolate by direct distance between median cumulative timing points. Ulsan has no segment schedule in this source, so zero requests a distance-based estimate. These profiles estimate journeys without a live vehicle feed.

## 재생성 / Rebuilding

아래 원본을 저장소 밖 또는 `raw/regional-transit/`에 표의 이름으로 저장한다. 공단 파일은 2026-06-30 배포본이며 기관별 기준일이 다르다. 정류소는 2026-11-09 수집본이다. 파일이 갱신되면 환승과 첫차, 막차, 정류소 순서를 재확인한다.

Use the following filenames in `raw/regional-transit/` or a separate input directory. The KRIC release is 2026-06-30 and reference dates vary by operator. The bus stop snapshot is 2026-11-09. Check transfers, operating windows and stop order again when refreshing the originals.

| 파일 / File | 원자료 / Public source | 내려받기 / Download |
|---|---|---|
| `kric.xlsx` | [국가철도공단 역사 / Stations](https://www.data.go.kr/data/15013205/standard.do) | [KRIC 32](https://data.kric.go.kr/rips/M_01_01/detail.do?id=32) |
| `lines.xlsx` | [국가철도공단 노선 / Lines](https://www.data.go.kr/data/15013203/standard.do) | [KRIC 18](https://data.kric.go.kr/rips/M_01_01/detail.do?id=18) |
| `trains.xlsx` | [국가철도공단 운행 / Train services](https://www.data.go.kr/data/15013206/standard.do) | [KRIC 900](https://data.kric.go.kr/rips/M_01_01/detail.do?id=900) |
| `stops.csv` | [국토교통부 TAGO 정류소 / Bus stops](https://www.data.go.kr/data/15067528/fileData.do) | CSV, CP949 |

공공데이터포털의 위 네 자료는 이용허락범위 제한 없음이다. Wikidata는 CC0이다. [집계한 버스 자료](../data/transit/regional-bus.json)는 아래 지자체 노선도와 시각표에서 정류소 ID 순서와 운행 시간 통계를 추린 것이다. 울산은 노선 ID, 제주는 노선과 시간표 ID로 대조한다.

The public data portal marks the four datasets above as unrestricted. Wikidata uses CC0. The [curated bus inputs](../data/transit/regional-bus.json) record ordered stop IDs and timing statistics from these municipal route maps and schedules. Use the Ulsan route IDs and Jeju route and schedule IDs to cross-check each pattern.

- 울산 / Ulsan [노선 / Routes](https://www.its.ulsan.kr/route/route.do), [시간표 / Timetables](https://www.its.ulsan.kr/route/timetable.do), [BIS](https://www.data.go.kr/data/15159637/openapi.do).
- 제주 / Jeju [노선 / Routes](https://bus.jeju.go.kr/search/line), [시간표 / Timetables](https://bus.jeju.go.kr/publicTrafficInformation/generalBusSchedule).

```sh
python scripts/build-regional-transit.py --source raw/regional-transit
python scripts/build-regional-transit.py --source raw/regional-transit --check
node tests/regional-transit.mjs
```
