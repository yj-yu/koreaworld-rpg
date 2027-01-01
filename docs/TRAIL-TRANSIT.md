# 걷기 구간과 지역 버스 / Trail access by local bus

여행 코스에서 버스 정류장이 있는 구간을 고르면 정류장 자료가 있는 코스만 남습니다.
구간 상세 화면에서 구간 양끝 버스 찾기를 눌러 요일과 위치를 고릅니다.
걷기를 시작하는 쪽은 내릴 정류장, 걷기를 마치는 쪽은 탈 정류장을 안내합니다.
버스가 다니는 요일은 게임 속 평일, 토요일, 일요일과 공휴일 구분을 따릅니다.
같은 역이나 터미널로 돌아오는 노선이 있더라도 걷기를 마친 시각의 출발편과
환승 가능 여부는 따로 확인해야 합니다. 실제 운행 정보는 제공하지 않습니다.

## Offline inputs

The compiler reads the deployed trail catalog and revisioned survey packs.
It uses the two actual ends of each section. The next section may start elsewhere.
Station and terminal anchors come from the existing connection guide. Local
service comes from the game bus tiles, excluding Seoul, coaches and estimated
stop sequences. See the source notes for the respective game datasets.

A trail stop must be within 500 game metres of its endpoint, in the same SGIS
district and on dry WorldCover cells. For the walk between anchor and stop,
sample the segment at intervals of at most 10 metres to reject obvious water
crossings. This can omit bridged approaches. Neither this check nor the
straight-line distance establishes a walkable route.

A ride between a hub and the trail uses the same ordered stop and turnaround
checks as the connection guide. A local call without a hub shows the adjacent
stop for direction only. It cannot establish a ride from a station. Each service
class has at most one hub ride and two other line numbers per endpoint.

## Reproduction

Run `node scripts/trail-transit/bake.mjs` to refresh the selection and
`node scripts/trail-transit/bake.mjs --check` to verify the committed packs.
Run `node --test tests/trail-transit.test.mjs` for service-day overrides,
terminus handling, shared hubs, revision matching and per-day bounds.

The current 308 sections include 79 with at least one result in 19 districts.
22 have information at both ends. 13 have a hub in common on at least one
service day. There are 61 selected hub rides and 129 additional local calls.
The largest of three files is 11,723 bytes uncompressed.
