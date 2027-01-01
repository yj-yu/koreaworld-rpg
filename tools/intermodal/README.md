# 철도와 시외버스 환승 / Rail and coach connections

휴대폰 경로 검색은 저장소에 수록된 열차 시각과 고속, 시외, 공항버스 운행 자료를 읽습니다.
버스 경유지의 도착 시각과 환승 도보 시간은 추정값입니다. 실제 운행 변경, 좌석, 승차권,
보행로 개방 여부는 확인하지 않습니다. 역과 터미널이 이름이나 좌표를 공유해도 각각 표시합니다.

The phone searches a local snapshot. It does not query a live booking service or reserve a seat.
An itinerary can differ from the vehicle a player sees in the world. In particular, the game can
accelerate coach departures and simulate train delays. Search uses the packed schedule independently
of those settings.

## Rebuild and verify

Run from the repository root with the checked-in coach tiles, terminal registers and regional
train data. The build needs no API key, network fetch or private source directory.

```sh
node tools/intermodal/build.mjs
node tools/intermodal/build.mjs --check
node tests/intermodal-pack.mjs
node tests/intermodal-coach.mjs
node tests/intermodal-rail.mjs
node tests/intermodal-access.mjs
```

The first command replaces three files under [public/data/intermodal](../../public/data/intermodal/).
The second regenerates them in memory, compares every byte and fails on a missing or stale file.
The pack test also runs that read-only check in a child process. Keep the directory and both
binary files in the same commit. Stop numbers are local to that version.

| Output | Current contents | Bytes |
| --- | --- | ---: |
| `directory.json` | 886 named stops, 293 additional terminal names, source credits, line labels and 129 walking pairs | 57,150 |
| `coach.bin` | 614 coach stops, 7,520 patterns, 70,810 distinct starts within patterns | 349,664 |
| `rail.bin` | 272 stations, 1,080 trains, 11,439 passenger calls | 83,766 |

The coach adapter emits 70,855 rows before grouping. When the same pattern has the same start minute
twice, search offers it once. The totals therefore describe routing choices and cannot be used to
infer vehicle counts or available seats.

## Inputs, changes and attribution

Retain the [repository data credits](../../LICENSE-DATA.md), the two source strings in
`directory.json` and the revision list when distributing derived data. The source-specific terms
also apply to the corresponding material in these files.

### Coach

[coach.mjs](coach.mjs) joins [the route index](../../public/bus/coach/index.json) with its
`t_*.json` fragments by direction and stop sequence using the game's coach reader. Only passenger
calls are boardable. Road guide points are excluded. A reverse route needs evidence in the baked
tiles. A matching place name alone cannot establish a return journey.

[terminal-names.mjs](terminal-names.mjs) checks the full facility names in
[the highway and intercity sources](../../data/bus/coach/) against the
[provincial terminal register](../../public/data/bus-terminals/index.json).
The register credits OpenStreetMap contributors (ODbL) and TAGO (KOGL Type 1).
The name must identify a single source within 60 m and the register must link
the same short coach label and facility name within that radius. Article titles
and unresolved namesakes are omitted. The optional `coachNames.codes` string has
one character per coach platform. Its code point minus 64 selects a form, with
zero for no alias, a leading `+` for a suffix and other entries for full names.
Older directories still support the existing short labels.

* The terminal tables are adaptations of Korean Wikipedia contributors' work under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  [pages.tsv](../../data/bus/coach/pages.tsv) identifies each article and revision, including
  [this example revision](https://ko.wikipedia.org/w/index.php?oldid=41422576).
* Stop locations come from the Ministry of Land, Infrastructure and Transport national bus stop
  file [15067528](https://www.data.go.kr/data/15067528/fileData.do).
  [The selected terminals](../../data/bus/coach/terminals.tsv) and
  [source and rebuild notes](../../data/bus/README.md) document the inputs and omissions.
* Estimated journey distances use the game's road network, ©
  [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The same service repeats seven days a week. Explicit departures survive as listed.
When a source gives a count and two bounds, the adapter interpolates and rounds intermediate
starts. It marks those starts, uncertain source hours and reused reverse departures as estimates.
Every coach leg has estimated travel time. The adapter divides cumulative distance by the
[fleet speed](../../public/traffic-ext/bus-service.js) and allows at least one minute between
consecutive calls. Downstream boarding times inherit that uncertainty. Terminal tables can omit
routes or include discontinued services.

### Rail

[rail.mjs](rail.mjs) uses the complete [passenger timetable](../../data/transit/regional-trains.json)
before track tiling. It checks station names, projected positions, train identity, endpoints and
service masks against [the game index](../../public/data/regional-trains.json). A gap in track
geometry does not remove a published station call.

* Korail station times from Mikołaj Kuranowski's [KorailGTFS](https://github.com/MKuranowski/KorailGTFS)
  and [korean-train-stats](https://github.com/Bttlbmb/korean-train-stats),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The snapshot covers 2026-09-08
  through 2026-11-13. Operating weekdays are derived from observed runs.
* Station coordinates include © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  via [iseohyun/transit](https://github.com/iseohyun/transit), 2026-12-17, ODbL 1.0.
  See [the rail import notes](../../data/transit/README.md) before refreshing the source.

The adapter rotates the source's Sunday-first weekday mask to Monday-first and retains the origin's
service day through midnight. For example, 24:06 remains minute 1446. Search intersects the
boarding window with the first and last runs after applying each platform's departure offset.
An overnight service keeps its original weekday even after a second midnight.
The timetable omits freight and commuter
services. The pack carries no date-specific exceptions, cancellations or live delay data.

### Transfers and local signs

The builder compares rounded game coordinates in metres. It stores each pair within 750 m once.
The [planner](../../public/phone/intermodal/route.js) traverses pairs both ways. The current
snapshot includes 62 coach-rail pairs, 66 coach-coach pairs and one rail-rail pair.
Walking time uses straight-line distance rounded up at 65 m per minute, with a one-minute minimum
even for two distinct stops at the same coordinates. Each change also takes eight minutes.
The search allows two changes by default, up to three, over a 24-hour horizon. Only mixed-mode
search enables walks. A transfer may include one walk between vehicles. Access and egress walks
are outside the route. Barriers, road crossings and accessibility have not been surveyed.

For each earliest arrival with a given number of changes, search works back through the chosen
platforms to find a later first departure. It keeps the same walking links and transfer buffers.
It never substitutes an estimated departure for a published one. This reduces waiting without
building a separate reverse network. Other equally fast interchange choices are not enumerated.

[access.js](../../public/phone/intermodal/access.js) separately reads the
[regional sign index](../../public/data/korea-bus-stops.json) and nearby 16 km cells.
Its sources are the national stop file above, Korea Transportation Safety Authority
[15106249](https://www.data.go.kr/data/15106249/fileData.do) and OpenStreetMap via Overture Maps.
See [the stop builder](../../scripts/build-korea-bus-stops.mjs) for matching and placement.
The closest 12 signs within 650 m can include opposite platforms. A blank route field means the
sign lacks a recorded route list. Missing tiles yield partial results. These signs provide local
wayfinding and do not establish a timed feeder connection.

## Binary contract

[pack.mjs](pack.mjs) groups trips by line label, weekday mask, estimate flags, ordered stop IDs
and the arrival and departure offsets from the first departure. Repeated visits remain separate.
The first arrival is clamped to zero when a train waits before its initial departure.

* A file starts with ASCII `KWI1`, a 32-bit pattern count, then one 32-bit absolute byte offset
  per pattern plus the end offset. Integers are little endian.
* A pattern begins with four 16-bit words for label ID, calendar and flags, call count and start
  count. Calendar bits 0-6 represent Monday through Sunday. Bit 8 marks estimated travel and
  bit 9 marks estimated origin departure.
* Each call contains three 16-bit words for the mode-local stop ID, arrival offset and departure
  offset. Strictly increasing 16-bit origin start minutes follow. Origins must precede minute 2880
  and each journey must take less than one day.
* The [reader](../../public/phone/intermodal/service.js) uses typed views on little-endian devices.
  It adds the directory's mode base when the planner addresses a combined stop. Equal names and
  positions do not collapse a station and a coach stop into one ID.
