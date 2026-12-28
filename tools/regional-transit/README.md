# Regional bus data / 지방 버스 자료

## 한국어

[Geofabrik 대한민국 추출본](https://download.geofabrik.de/asia/south-korea.html)의 버스 관계와
게임의 정류장 타일을 결합한다. © OpenStreetMap contributors,
[ODbL 1.0](https://www.openstreetmap.org/copyright). 기존 정류장 자료도 OSM 기반이며
Overture Maps를 통해 받았다. 생성된 파생 데이터베이스는 ODbL 1.0으로 배포한다.
자료 날짜와 SHA-256은 `public/data/regional-transit/index.json`에 있다.

아래 명령을 저장소 루트에서 실행한다. 원본 파일은 저장소 밖에 둔다.
노선 이름으로 분류할 수 있는 운행권만 포함한다. 정류장 노드가 80% 미만으로
확인되거나, 정류장이 5곳 미만이거나, 연속 정류장 간격이 8km를 넘으면 제외한다.
역할이 없는 노드나 누락된 노드가 있으면 `orderEstimated`로 표시한다.
역할이 전혀 없는 노선은 출발지와 도착지가 거꾸로 일치할 때 순서를 뒤집고
연이어 등장하는 같은 이름의 가까운 승강장은 진행 방향 오른쪽을 추정해 선택한다.
공식 시간표와 완전한 정차 순서를 보장하지 않는다.

쉘터 좌표는 이름, 거리, 도로 쪽, 진행 방향이 일치하고 다른 정류장과 겹치지 않을 때만
게임 좌표계의 미터 단위로 추가한다. 이 좌표는 추정 매칭이며 원본 위경도를 보존한다.
각 운행권 파일은 독립적이다. 갱신할 때 색인에서 빠진 오래된 파일은 배포 전에 확인한다.

휴대폰의 버스 앱에서 지역 버스와 환승을 열고 운행권을 선택한다. 출발지와 도착지를
정류장 이름 또는 ID로 검색한다. 출발 정류장 40 m 이내에서 도보 상태로 승차한다.
기존 거리의 B 키 버스와는 별개로, 휴대폰 여행은 대기와 이동을 단축하고 하차를
확인할 때 게임 위치를 옮긴다. 시계와 요금 잔액은 바꾸지 않는다.
환승은 출발 권역과 선택한 인접 운행권 안에서 최대 두 번이며 걸어서 갈아타는 거리는 직선 180 m 이내로 추정한다.
정류장 주변 650 m의 기차역, 버스터미널, 선착장은 길 안내 대상으로만 사용한다.
운행권의 이름은 노선의 출처를 나타내며 행정 경계와 일치하지 않을 수 있다.

정류장 순서 확인과 시간표 확인은 별개다. 배포한 OSM 자료에는 공식 시간표가 없다.
영덕, 울진, 청송, 울릉의 배차 정보 없는 일반 노선에는 농어촌 배차 추정치를 사용한다.
아래 TAGO 명령은 환경 변수 TAGO_SERVICE_KEY를 사용한다. 도착 정보는 노선 소속 점검에만
쓴다. GTFS는 지정한 운행일에만 해당한다. 두 명령 모두 별도 폴더에 출력하고
승인된 이용 조건, 운행일, 누락 구간을 검토한 뒤 배포한다.

## English

The packs combine bus route relations in the [Geofabrik South Korea extract](https://download.geofabrik.de/asia/south-korea.html)
with existing OSM bus shelters via Overture Maps. © OpenStreetMap contributors,
[ODbL 1.0](https://www.openstreetmap.org/copyright). The derived database is distributed under
ODbL 1.0. See `public/data/regional-transit/index.json` for the extract timestamp and SHA-256.

Run from the repository root, keeping the raw extract outside the repository.
The bake groups recognized service names and rejects routes with less than 80% resolved
member nodes, fewer than five calls or gaps over 8 km. Missing or roleless members set
`orderEstimated`. Fully roleless lists can be reversed when both terminals match in reverse.
For successive nearby same-name platforms the compiler estimates the right-hand kerb.
OSM does not guarantee completeness or verified timetables.

The optional shelter match uses metres in game coordinates. It retains source latitude and
longitude and requires agreement on name, distance, kerb side, heading and unique assignment.
Each service area is independent. Review any files dropped from the index before release.

```sh
python -m pip install osmium==4.4.0
python -B tools/regional-transit/bake.py ../south-korea-261226.osm.pbf
python -B tools/regional-transit/hubs.py ../south-korea-261226.osm.pbf
node tools/regional-transit/cities.mjs
node tools/regional-transit/coach-hubs.mjs
node tools/regional-transit/shelters.mjs
node tools/regional-transit/links.mjs
node tools/regional-transit/nearby.mjs
node tools/regional-transit/cities.mjs --check
node tools/regional-transit/coach-hubs.mjs --check
node tests/regional-coach-hubs.mjs
node tests/regional-island-hubs.mjs
node tests/regional-holiday-services.mjs
node tools/regional-transit/links.mjs --check
node tools/regional-transit/nearby.mjs --check
node tests/regional-cities.mjs
node tests/regional-published-service.mjs
node tests/regional-holiday-services.mjs
node tests/regional-jeju-timetable.mjs
node tests/regional-jeju-short-turns.mjs
node tests/regional-nearby.mjs
node tests/regional-calendar.mjs
python -B tools/regional-transit/test_stops.py
node tests/regional-transit-shelters.mjs
node tests/regional-transit-packs.mjs
node tools/regional-transit/shelters.mjs --check
```


## Gameplay and checks / 게임과 검증

In the phone's Bus app, open Regional buses and transfers. Select a service area,
then search for the two stops by name or ID. Board on foot within 40 m. The phone
compresses waiting and travel. It moves the player at confirmed alighting without
changing the world clock or wallet. Street buses using the B key remain separate.
Routes allow two transfers across the starting area and one selected neighbor, with straight-line walking estimates up to
180 m between platforms. Nearby rail, coach and ferry locations within 650 m are
navigation targets. Service names do not define administrative boundaries.

The OSM packs have no verified timetable. Unclassified bus services in Yeongdeok,
Uljin, Cheongsong and Ulleung use estimated rural frequencies. For independent staging, put the TAGO
key in the environment as TAGO_SERVICE_KEY. Arrival estimates only check route
membership. GTFS output describes one service date. Check the license, date,
coverage and audit before publication. Keep the raw feed and API key private.

```sh
node tools/tago/collect.mjs --list
node tools/tago/collect.mjs --city 25 --arrivals 4 --out work/tago
python -B scripts/regional-gtfs/build.py --help
node tests/regional-tago.mjs
node tests/regional-gtfs.mjs
node tests/regional-roads.mjs
node tests/regional-roads-stream.mjs
node tests/regional-planner.mjs
node tests/regional-planner-worker.mjs
node tests/regional-journey.mjs
node tests/regional-links.mjs
node tests/regional-resume.mjs
node tests/regional-history.mjs
python tests/regional-phone.py
python tests/regional-phone.py --world
python tests/regional-phone.py --cross
python tests/regional-phone.py --world --cross
```


## 권역 간 환승 / Changing areas

목적지 찾기에서 다른 지역을 선택하면 해당 지역 자료만 추가로 불러온다.
첫 하차가 확인된 시점에 환승할 정류장과 목적지를 저장한다.
앱을 다시 열고 환승 이어가기를 선택하면 남은 구간을 다시 검색한다.
정류장 좌표나 명칭, 운행일이 바뀌면 저장한 경로를 폐기한다.
권역 연결 기준은 [환승 색인 설명](LINKS.md)을 참고한다.

Selecting another area during destination search loads just that additional pack.
After confirmed alighting, Resume transfer recalculates the remaining trip using
the saved transfer stop and destination. Changes to platform coordinates, names
or the service date invalidate the checkpoint. See [transfer links](LINKS.md).

## 지자체 시간표 / Municipal timetables

OSM 28개와 [지자체 137개 권역](cities-list.mjs)의 노선 변형 15,416개 중 12,313개는 정류장 순서가 추정이다.
[제주 원본](../../data/bus/routes/jeju/jeju.json)의 노선 번호 247개와 정류장 3,836곳을 모두 포함한다.
평일 시각 목록이 있는 기존 360개에 농어촌, 마을, 야간, 주말 전용 운행 등을 더해 487개를 제공한다.
추가한 127개 중 96개는 정류장 순서가 추정이다. 하루 한두 번 운행하는 편은 기점 출발 시각을 그대로 쓴다.
기존 노선과 번호와 종류가 같고 정류장 ID가 연속으로 일치하는 구간 운행 147개를
별도 출발편으로 더했다. 정류장 순서는 추정이며 기점 출발은 평일 192회, 토요일과
일요일 각 188회다. 전체 634개 중 구간 운행은 원본 노선의 정류장 배열을 공유한다.
연속 일치하지 않은 11개는 제외했다.
밀양의 휴일 노선 12개는 해당일에만 제공한다.
구미 13번 1310 항목은 [운행 자료](https://www.data.go.kr/data/15179964/fileData.do)와
[경유지 자료](https://www.data.go.kr/data/15049478/fileData.do)가 달라 제외했다.
위키백과에서 가공한 강원 노선은 CC BY-SA 4.0, OSM 파생 승강장과 환승 자료는 ODbL 1.0을 유지한다.
야간에는 21시 이후 검색 시 다음 날 03시 이전 출발편도 연결한다. 운행 횟수로 보간한 시간은 추정이다.
주변 정류장은 32 km 격자에 2 km 여유를 둔 색인 파일 16개 중 하나만 내려받는다.

세종과 원주는 기존 OSM 노선 번호와 겹치는 지자체 자료 18건을 제외했다.
별도 운행 자료 105건은 정류장 순서가 있는 노선이다. 지역별 정류장 ID를
유지하고 두 자료에서 같은 표지판을 가리킬 때는 승차 바로가기를 만들지 않는다.
울산 414번과 1154번은 [울산 버스 위치 기록](https://www.data.go.kr/data/15157478/fileData.do)의
지점 순번으로 정류장 순서를 복원하고 [양산시 출발 시각](https://www.data.go.kr/data/15160355/fileData.do)을
적용한다. 하루 중 한 시간의 위치 기록만으로 운행 횟수를 추정한 노선은 울산 보충 자료에서 제외한다.

인천은 [인천광역시 버스노선별 정류장 현황](https://www.data.go.kr/data/15048265/fileData.do)의
정류장 순서와 [인천시 시내버스 노선현황](https://www.incheon.go.kr/traffic/TR060002/3084740)
(2026년 7월 31일, 공공누리 제1유형) 등으로 134개 노선의 운행 자료를 만들었다.
강화터미널, 영흥버스터미널, 영종역도 연결한다. 기존 OSM 노선과 기본 번호가 겹치거나
시간이 추정된 노선, 문자 접두사와 접미사가 있는 노선은 보충 자료에서 제외했다.
첫차와 막차 사이 출발 시각은 추정이다.

[남양주](../../data/bus/routes/gyeonggi-north/namyangju.json) 67개,
[경기 광주](../../data/bus/routes/gyeonggi-south/gwangju.json) 71개,
[부산](../../data/bus/routes/gyeongnam/busan.json) 42개 노선은 기존 OSM 노선과
번호가 겹치지 않고 정류장 순서와 기점 첫차와 막차가 있는 자료를 사용한다.
부산은 2023년 승하차 자료의 정류장 순서와 기장군과 영도구의 운행 시각을 결합한다.
운행 횟수에 따른 중간 출발 시각과 경유지 도착 시각은 추정이다.
남양주 6-6번은 모든 요일의 운행 횟수가 0이라 제외한다. 경기 광주 정류장과
노선은 별도 식별자를 쓰며 광주광역시의 이전 저장 기록은 유지한다.

The Namyangju, Gyeonggi Gwangju and Busan feeds linked above add 67, 71
and 42 routes respectively. Each has a stop sequence, published first and
last departures, and a number absent from the corresponding OSM area.
Busan combines 2023 boarding records with operating hours from Gijang
and Yeongdo. Intermediate departures interpolated from counts and travel
times are estimates. Namyangju 6-6 has zero runs on all days and is
excluded. Province-qualified IDs for Gyeonggi Gwangju leave existing
Gwangju Metropolitan City bookmarks unchanged.

Sejong and Wonju keep the OSM services. The municipal supplements add 105
ordered variants after excluding 18 with overlapping numbers. Distinct agency
IDs never establish a common platform. Ambiguous shelters have no shortcut.
Ulsan routes 414 and 1154 use the stop sequence reconstructed from the
city's GPS observations and departure lists from Yangsan. This supplement
excludes frequencies extrapolated from the single hour of GPS observations.

The Incheon supplement adds 134 routes and 4,306 stops including Ganghwa,
Yeongheung and Yeongjong. It uses Incheon Metropolitan City's ordered stops
and July 31, 2026 service table (KOGL Type 1, sources linked above). It omits
estimated feeds, nonnumeric labels and number families already served by OSM.
Departures between the published bounds are estimates.

The 137 selected municipal feeds supplement 28 OSM packs. Of 15,416 variants,
12,313 have estimated stop order. See `sources` and `hubSources` in each pack.
Adapted Wikipedia routes in Gangwon retain CC BY-SA 4.0 and OSM-derived stop
and interchange data retain ODbL 1.0. See `coverage` for exclusions.
Jeju covers all 247 public numbers and 3,836 stops in the [source feed](../../data/bus/routes/jeju/jeju.json).
The 360 original weekday lists retain their indices. The 127 additional variants
include rural, village, night and weekend-only services. Of these, 96 have
estimated stop order. For single and double runs the published times specify
every departure at the origin. An additional 147 short turns bring the total to 634 variants, with
192 extra weekday departures and 188 on each weekend day. Their inferred
platform sequences exactly match consecutive portions of existing routes
of the same number and kind. Eleven unmatched variants remain excluded.
Each `shortTurns` row stores its source ID, parent route index, start index,
call count and independent service calendar. The phone shares only the
platform array, never the longer journey's timetable or destination.
Miryang includes
12 holiday-only variants. Gumi route 1310 is excluded pending reconciliation
of the two sources above. Interpolated times are estimates. The game considers
next-day service before 03:00 for searches starting at 21:00 or later.
A 2 km margin around the 32 km cells covers the search diameter. The phone
fetches only one of 16 lookup files, at most 23,662 bytes in this release.
The KSB3 header prevents mixing these pages with cached KSB1 or KSB2 grids.
Four consecutive rows start on pages 0, 2, 4 and 13. Each new band shifts
four pages east. The shifts minimize the largest file for this shelter set
among four-row patterns with distinct pages at each corner and this band stride.

```sh
node tests/regional-city-hubs.mjs
node tests/regional-hub-navigation.mjs
node tests/regional-service-midnight.mjs
node tests/regional-service-weekend.mjs
node tests/regional-service-transfers.mjs
```

## 시외 및 고속버스 승차 위치 / Coach boarding locations

지방 버스 검색과 하차 안내에 36개 권역의 승차 위치 37곳을 추가했다.
한 곳이 여러 권역과 연결되는 경우를 포함하면 48건이다. [기존 승차 자료](../../data/bus/README.md)와
[배치한 노선](../../scripts/coach-guide/calls.mjs)을 대조한다. 시외 및 고속 노선 중
정차 순서가 추정이 아닌 편이 출발하는 곳만 사용한다. 공항, 휴게소, 역 이름만 있는
표지와 기존 터미널 350 m 이내 지점은 제외한다. 지역 버스 승하차가 모두 가능한 곳을
찾아 새 지점의 안내 반경을 직선 180 m로 제한한다. 실제 보행로, 운행 시각, 연계 승차는 보장하지 않는다.

The [coach supplement](coach-hubs.mjs) reads the baked coach boards offline.
It keeps a real in-game boarding kerb for each uniquely matched stop within
60 m of its source position. It requires local boarding and alighting within
140 m before shelter adjustment. A sixth field on the hub row limits both
wayfinding and stop search to 180 m after adjustment. Older hubs keep their
650 m search radius. No extra directory is requested on the phone.
The local planner does not sell through tickets or promise a walkable route.
See the [MOLIT stop register](https://www.data.go.kr/data/15067528/fileData.do),
[Korean Wikipedia source revisions](../../data/bus/coach/pages.tsv) (CC BY-SA 4.0)
and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL 1.0).

## 고흥과 영암의 휴일 운행 / Holiday services in Goheung and Yeongam

[한국교통안전공단 노선 및 시간표정보](https://www.data.go.kr/data/15150451/fileData.do)의
2026년 7월 22일 자료를 [저장소의 운행표](../../data/bus/official/routes.tsv.gz)에서 읽는다.
고흥 38개와 영암 3개 노선의 일요일과 공휴일 운행 횟수를 평일 기준 183회에서 111회로
바로잡았다. 평일과 토요일 횟수는 그대로다. 예를 들어 고흥터미널에서 녹동터미널로
가는 100번은 평일 18회, 휴일 9회다. 두 종점의 시각이 합쳐져 있어 실제 기점 출발
시각과 경유 정류장 순서는 추정으로 표시한다.

The [offline compiler](holiday-services.mjs) matches the county, route ID,
public number, both endpoint IDs and weekday schedule. It requires an
identical Saturday row and a separate Sunday or holiday row. Missing rows,
ambiguous branch families and inconsistent counts leave the source service
unchanged. [The national importer](../../scripts/bus/official.mjs) pools the
times at both termini. All departure times on these 41 services therefore
carry the estimate flag, including weekdays. The local bus app uses the
reported counts without fetching the national registry at runtime.

## 섬 여행 집결지 / Island meeting points

`coach-hubs.mjs`를 실행하면 `island-hubs.mjs`가 섬 여행의 육상 집결지를
같이 반영한다. 버스 승차와 하차가 모두 가능한 곳만 추가한다. 집결지에서
직선거리 350 m까지 검색하며 승강장 좌표 보정에 45 m를 남긴다.
실제 보행 경로나 여객선 출항 시각은 보장하지 않는다.

The offline build uses the island journey's road meeting points. The
350 m search limit is independent of the recovery radius. Run the island
hub test after moving a pier or changing the stop order. It checks both
directions of bus access and the transfer guide against the packed data.
