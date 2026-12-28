# 권역 간 환승 / Transfers between service areas

## 한국어

정류장과 노선을 다시 만들거나 시간표를 교체한 뒤 저장소 루트에서 아래 명령을 실행한다.
첫 명령은 지역별 원본 파일을 유지하고 색인만 갱신한다. 나머지 명령은 읽기 전용이다.

```sh
node tools/regional-transit/links.mjs
node tools/regional-transit/links.mjs --check
node tests/regional-links.mjs
node tests/regional-official-links.mjs
```

`public/data/regional-transit/index.json`의 각 권역에 `transfers` 배열을 둔다.
도착 권역의 원본 배열 위치(0부터 시작), `same`, `walk`를 순서대로 반복한다.
거리순으로 정렬하기 전의 위치를 사용하고 저장 기록에는 권역 ID를 쓴다. 출발 권역 노선에서 내린 뒤 도착 권역 노선으로 갈아탈 수 있는
정류장 쌍을 방향별로 한 번씩 센다. 같은 정류장을 여러 노선이 거쳐도 중복 계산하지 않는다.
`same`은 하나의 OSM 정류장 노드 또는 확인된 전국 정류장 번호를 함께 쓰는 승강장 쌍의 수다.
`walk`는 별개 정류장 사이의
게임 내 승하차 지점의 직선거리가 180 m 이하인 쌍의 수다. 매칭된 승강장이 있으면 그 위치를
사용한다. 이름이 같아도 별개 승강장은 이동 시간이 필요하다.
서비스 날짜가 서로 다르거나 운행편이 명시적으로 없으면 연결을 만들지 않는다.

서로 다른 지자체 자료의 경우 전국 번호, 정류장 이름, 위도와 경도, 게임에서 승차하는 좌표가
모두 같아야 한다. 색인을 만들 때 [전국 정류장 자료](../../data/bus/README.md)의
`official/stops.tsv.gz`에서 해당 번호를 한 번만 찾을 수 있고 이름과 좌표가 일치하는지 확인한다.
없거나 중복되거나 값이 다르면 생성을 중단한다. 휴대폰에서는 이 전국 파일을 받지 않는다.
전국 번호 10,580개로 확인한 방향별 환승 26,732건에서 도보 시간만 빠지며, 환승 여유 2분은 유지한다.

색인의 연결은 환승 후보다. 보행 경로, 실제 횡단 가능 여부, 시간표상 연결을 보장하지 않는다.
실제 검색은 선택한 두 권역의 정류장 순서와 운행 시각을 확인한다.
예를 들어 오전 10시 영덕 금음3리에서 울진 본동으로 검색하면 금음1리에서
230번에서 204번으로 갈아탄다. 이 예시의 배차는 추정치다.

2026년 12월 28일 월요일 게임 시각 07:11에 전주대학교에서 삼례터미널을 검색하면
07:15 출발, 삼례시외버스터미널(`GGB312500010`) 07:59 도착, 같은 승강장에서 08:01 환승,
08:02 도착으로 나온다. 기존에는 도보 1분이 더해져 이 연결을 놓치고 08:15에 도착했다.
이 시각은 게임 내 추정치다.

## English

After rebuilding stops, routes or schedules, run the commands above from the repository root.
The first updates only the manifest. The others verify it without writing files.

Each area's `transfers` array in `public/data/regional-transit/index.json` repeats triples of
destination slot, `same`, and `walk`. Slots are zero-based offsets before sorting by distance.
Saved journeys use stable area IDs. A directed pair requires a previous call in the origin area and a subsequent call in the
destination area. Each pair of platforms counts once across repeated visits and multiple routes.
`same` counts pairs sharing an OSM node or a verified national stop code.
`walk` counts distinct platforms no more than
180 m apart in a straight line between in-game boarding points, including matched shelter offsets.
Matching names never remove the walking time. Mismatched service
dates and routes with explicitly empty departures are excluded.

For two municipalities, the national code, name, latitude, longitude and in-game boarding
position must all agree. The compiler checks these matches against the [national stop
register](../../data/bus/README.md) in `official/stops.tsv.gz`. Missing codes, duplicate
records and conflicting names or coordinates stop the build. The phone never downloads
the register. The 26,732 directed transfer pairs across 10,580 national codes keep the
two-minute transfer buffer without an extra walk.

Links are spatial candidates. They do not guarantee a usable crossing, a walkable path or a
scheduled connection. The planner checks route order and service times for the selected areas.
For example, a 10:00 search from Geumeum 3-ri in Yeongdeok to Bondong in Uljin changes from
line 230 to line 204 at Geumeum 1-ri. Times in this example are estimated.

At 07:11 on Monday, December 28, 2026, search from Jeonju University to Samnye Terminal.
The simulated trip leaves at 07:15 and reaches Samnye Intercity Bus Terminal
(`GGB312500010`) at 07:59. The 08:01 connection at that platform arrives at 08:02.
The previous one-minute walk penalty missed this connection and gave an 08:15 arrival.
These are in-game estimates.
