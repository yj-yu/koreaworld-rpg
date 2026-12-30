# 지역 여행 코스 / Regional routes

## 한국어

휴대폰의 지역 여행에서 여행 코스를 연다. 출발점과 가까운 순으로 정렬하며, 분류를 바꾸면 걷던 구간과 완료한 구간도 찾을 수 있다. 경로 이름 뒤의 두 수는 끊김 없이 이어진 선의 번호와 그 안의 구간 순서다. 공식 코스 번호와는 별개다. 선택한 구간의 원은 진행 지점, 사각형은 도착점, 주황색 점은 전망대다. 아래쪽 선은 추정 고도를 나타낸다.

이름을 검색하거나 2 km 이하, 전망대가 있는 길, 연결 구간 시작점으로 좁혀 볼 수 있다. 경로 상세의 연결 구간에는 총거리, 기록한 거리와 구간 순서가 보인다. 이어서 기록을 켜면 도착점에서 바로 연결되는 미방문 구간만 자동으로 기록한다. 자료를 받지 못했거나 이전에 걷던 구간이 있으면 다음 구간을 직접 열어 계속한다.

출발점으로 이동하면 기록을 시작한다. 걸어서 이동하고 강변 자전거길에서는 자전거도 이용할 수 있다. 게임 지도에서 도로가 경로와 일치하지 않을 수 있다. 길 안내는 진행 방향의 가까운 한 지점을 지정한다. 경로를 벗어나거나 차량을 타면 거리가 늘어나지 않는다. 마지막 지점으로 돌아오거나 기록 지점으로 이동을 누른다. 한참 멀어지면 기록을 자동으로 일시 정지한다.

이탈한 뒤에는 이미 걸은 길에서 가까운 지점과 마지막 기록 지점을 구분해 안내한다. 이전 지점으로 복귀해도 같은 거리를 다시 계산하지 않는다. 주변 시설은 직선거리와 코스를 따라간 거리를 구분한다. 벤치와 쉼터 가까이에서는 기록을 멈추고 쉴 수 있다. 전망대에 잠시 들르는 동안 코스 진행 거리는 늘어나지 않는다. 앱을 배경으로 보내면 진행을 저장하고 위치 추적을 끊는다.

구간 완료는 게임 안에서만 유효하다. 두루누비나 지자체의 완보 인증이 아니며 현실의 통행 허가, 통제, 보호구역, 공사, 조수, 안전 여부를 나타내지 않는다. 파주의 평화누리길은 DMZ 평화의 길 예약 노선이 아니다. 금오도 비렁길, 호미반도, 이기대, 변산 등도 각 지역 길 이름을 유지한다. 해파랑길, 남파랑길, 서해랑길 전체로 간주하지 않는다.

지역 여행 기록은 이 기기에서 캐릭터별로 보관한다. 60 m 이상 진행하거나 전망대를 발견했을 때, 중지와 완주 때 저장한다. 새로 고침 후에는 최근 코스를 열어 이어 걷기를 선택한다. 경로 좌표나 높이가 바뀐 구간은 기존 인증과 섞지 않는다. 저장소에 문제가 있으면 기록을 시작하지 않는다. 돈을 지급하지 않는다.

## English

Open Regional travel, then Routes. Filter by region, by mode or by progress. The two numbers after each route identify a continuous path and its stage within that path. They are independent of official course numbering. The north-up view shows progress, finish and viewpoints as a dot, square and amber markers. The lower curve shows estimated elevation.

Search by name or filter for short routes, lookouts and linked starts. Expand Linked stages to check distances and progress. Continuous tracking hands off only at a shared endpoint to a fresh stage. Open the next stage manually if loading failed or a partial record already exists there.

Travel to start begins tracking. Walk, or cycle on a river ride. Game roads may differ from the line. Directions target one point ahead. Go back to the last tracked point after a detour. A long departure pauses tracking. Completion is a local game souvenir. It makes no claim about official certificates, access permissions, trail conditions, park closures, tides or real-world safety. Paju's Pyeonghwa Nuri routes are separate from reserved DMZ excursions. The coastal footpaths retain their local identities. They do not stand for complete Haeparang, Namparang or Seohaerang courses.

After a detour, the guide distinguishes the nearest point already walked from the checkpoint where progress resumes. Backtracking cannot earn distance twice. Facility cards distinguish direct range from along-trail distance to the turnoff. Rest at nearby benches and shelters, or step off the path to discover a lookout. Sending the page to the background flushes progress and discards the tracking fix.

One actor-local journal per device stores partial metres, completed days and lookout IDs. It checkpoints every 60 m and on discovery, pause or completion. Resume through Recent route after reload. The game rejects an unknown schema, stale actor or conflicting progress. Changes to the geometry or elevation invalidate that stage's certificate. There is no currency reward.

## 자료와 검증 / Sources and checks

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Overpass route relations and nearby facilities, 2026-12-27. The first number in each stage key identifies the source relation. The catalog and stage packs under `public/data/trails/` are a derived database under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). 경로, 표지판, 전망대와 휴게 지점은 OpenStreetMap 기여자 자료다. 데이터베이스에는 같은 ODbL 1.0 조건을 적용한다.
- [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) accessed 2026-12-27. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey, global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. [Attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The model interpolates Terrarium zoom 12, clamps below sea level to zero and ignores elevation changes below 5 m for ascent. Difficulty is estimated by horizontal metres plus ten times ascent, with boundaries at 3500 and 7500. 고도는 지형 타일을 보간한 값이며 누적 상승량과 거리를 합산해 난이도를 추정한다.
- [한국관광공사 두루누비 / Durunubi](https://www.data.go.kr/data/15101974/openapi.do) lists walking GPX and requires a service key. No API key, public website copy or official GPX is included. 인증키가 필요한 걷기 자료로, 이 버전에는 두루누비 원본을 넣지 않았다.

재생성에는 Python 3.10 이상과 Pillow가 필요하다. 원본을 별도 캐시에 유지한다. 최신 원본으로 갱신할 때는 새 캐시를 사용한다. 연결되지 않은 경로를 임의로 잇지 않는다. 웹에서는 선택한 구간에 공간 색인을 만든다. 이어서 기록을 켰다면 마지막 120 m에서 다음 한 구간도 준비한다. 기기 실측은 별도다.

Use Python 3.10+ and Pillow. Keep the source cache outside the shipped tree. A new cache requests current data. Inspect differences before replacing a release. No artificial straight lines bridge missing ways. Four-metre simplification precedes stage slicing. The selected stage builds a 120 m grid. Continuous tracking may prepare one adjacent stage in the last 120 m. Device measurements require a separate run.

```sh
python -B scripts/trails/bake.py ../trail-cache
node tests/regional-trails.mjs
node tests/regional-trails.mjs --full
```
