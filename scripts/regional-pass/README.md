# 지방 여행 수첩 / Regional journeys

J 창의 시티 투어에서 지방 여행 수첩을 엽니다. 기본 코스는 바로 선택할 수 있습니다.
더 많은 지역 보기를 누르면 선택한 종류의 자료를 받습니다. 지명, 영문 이름, 한글 초성으로 검색할 수 있습니다.
지역별 도장은 출발 지점의 시군구로 계산합니다. 두 고성군은 도 이름으로 구별합니다.
한 장소에서 다음 목적지까지는 게임 지도상의 방향과 직선거리를 사용합니다.
표시된 거리는 실제 도로 길이와 다르며, 도착 판정은 기존처럼 반경 120m 안입니다.

오일장 날짜는 한국 시간 기준입니다. 수령지와 배송지의 장날을 각각 표시합니다.
연결 코스 추천에서 두 장날이 맞는 순서로 일정을 찾을 수 있습니다.
장날이 아니어도 게임에서는 배송할 수 있습니다. 지역의 실제 거래나 운송 계약을 가정하지 않습니다.
문화유산이나 경관 코스는 공식 탐방로가 아닙니다. 대중교통은 공개 자료의 일부 경유지만 이으며
실제 운행, 환승, 출입 가능 여부를 보장하지 않습니다.

Open Regional journeys on the City tour card. The five category lists are available independently.
Load more areas fetches the selected pack and enables search, filtering and sorting.
The directory groups completed trips by the starting district. It fetches its own compact index.
A selected journey loads only its category. No geographic permission is requested.

## Data and reproduction

Run commands from the repository root. Keep the original UTF-8 text encodings.
Use local copies of the same releases when checking reproducibility.
Different source vintages should be reviewed before replacing a pack.

| Content | Source and selection | Rebuild check |
| --- | --- | --- |
| Heritage and scenery | [Korea Heritage Service](https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1), catalogue references in the heritage selection modules, municipality and land checks | `node scripts/regional-pass/heritage-build.mjs --check` |
| Market deliveries | [National traditional market standard data](https://www.data.go.kr/data/15012894/standard.do), regular cycles and selected pairs in market-pairs.txt | `python scripts/regional-pass/market-build.py SOURCE.html --check` |
| Bus legs | Municipal stop and trip releases identified by portal ID and snapshot date in transit-sources.mjs | `node scripts/regional-pass/transit-build.mjs --check PATH_TO_REGIONAL_TRANSIT` |
| Island calls | [Yeosu public data](https://www.data.go.kr/data/15039994/fileData.do), selected sequences in port-courses.mjs | `node tests/regional-pass-port-islands.mjs PATH_TO_YEOSU_CSV` |
| Stamp directory | Existing modules plus the five generated packs | `node scripts/regional-pass/atlas-build.mjs --check` |

Rebuild the directory after editing any itinerary. Check the two Goseong counties separately.
Keep route IDs stable. A stop's index identifies the current objective in saved games.
Never recycle an ID to represent a different trip.

Before editing any course, write a checkpoint snapshot outside the checkout.
After editing, compare the new catalogue with that snapshot.

```sh
node scripts/regional-pass/check-saves.mjs > ../prior-journeys.json
node scripts/regional-pass/atlas-build.mjs
node scripts/regional-pass/check-saves.mjs --before ../prior-journeys.json
node tests/regional-pass-restore.mjs
```

A nonzero migration check means a saved position could point at another stop or disappear.
Review transfers, closures, and route direction before assigning a new ID.
Minor name or date changes are reported separately. These commands only read public routes.

## Coverage and connections

```sh
node scripts/regional-pass/audit-journeys.mjs
node scripts/regional-pass/audit-journeys.mjs --format geojson > ../journeys.geojson
node scripts/regional-pass/audit-journeys.mjs --route cargo-boseong --link 10000
node scripts/regional-pass/market-plan.mjs --region jeonnam --date 2027-02-25 --days 15 --trips 3
```

The connectivity report measures endpoint to starting point distance in metres.
A shared stop can be intentional, for example a port used by different boats.
Inspect water, roads and the local terrain before treating a nearby route as walkable.
The planner uses a bounded search and may suggest a shorter list than requested.

## Browser checks

```sh
node scripts/regional-pass/payload.mjs
node scripts/regional-pass/browser-mobile.mjs
node scripts/regional-pass/browser-atlas.mjs
node scripts/regional-pass/browser-compare.mjs --base 047222fdd3 --cycles 100
```

The browser scripts use Playwright Chromium with an isolated origin and local source files.
The comparison requires the base commit in the local Git object store.
It replays the same basic market route in both versions, alternating the two builds.
Record cold and warm measurements separately. Forced garbage collection is diagnostic only.
Inspect retained heap, peak heap, DOM nodes and listeners together.
The browser fixture does not render the whole world. Verify the final build separately with
the repository performance checks and a phone before drawing device-level conclusions.
