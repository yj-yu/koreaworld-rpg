# 읍면 버스 찾기 / Rural bus routes

지역 탐색에서 시군구별 찾기, 읍면 버스 찾기를 차례로 누릅니다. 시도와 시군구, 읍면을 고르면 마을 이름을 쓴 정류장이 나옵니다. 전남광주 함평군 나산면에서 평일, 전통시장, 양방향만을 고른 뒤 모정마을을 누르면 79번으로 월야정류장에 내리고 월야시장으로 가는 방법이 나옵니다. 반대편 운행 보기에서는 57번을 안내합니다. 두 노선 모두 운행 횟수 추정 표시가 있습니다.

Open Browse by district, then Rural bus routes. On weekdays, filter by traditional market and both directions in Nasan-myeon, Hampyeong County. Select the Mojeong village label. Bus 79 goes to Worya stop near the market. The opposite direction uses bus 57, verified independently. Both use estimated frequencies.

The snapshot covers 2,442 distinct township and stop-label combinations across 276 townships in 46 districts. Of these, 1,194 are outside Gyeonggi, 574 are in twelve counties and 1,621 have service in both directions for the same destination on weekdays. Of 25,556 directional choices, 7,194 at 812 labels have neither estimated hours nor estimated frequency.

## Sources and limits / 자료와 한계

- [National bus stops](https://www.data.go.kr/data/15067528/fileData.do) and [Korea Transportation Safety Authority stops](https://www.data.go.kr/data/15106249/fileData.do) via `data/bus/official/stops.tsv.gz`. See [bus data](../data/bus/README.md) for municipal route and OpenStreetMap attribution and licensing.
- Use [traditional market records](https://www.data.go.kr/data/15012894/standard.do) only where the name and rounded coordinates match the regional directory in the same SGIS district. Terminals and stations come from the existing regional transfer files in `public/data/connection-local`. A destination must be within 220 rounded game metres of its bus stop.
- The SGIS township and national stop municipality must agree. Exclude ambiguous clusters spanning over 200 m. Prefer a matching official ID with matching name and position within one metre. For another municipal ID, require exactly one matching national name within five metres in the same township. Conflicting IDs and ties fail closed.
- Match the recorded order after the bus compiler removes non-boarding markers. Check actual game stops, including the game shelter offset of at most 45 m, and exclude water or absent land cover. Never infer a return, ride across a route turnaround, or use estimated stop orders. Use the game calendar for holidays and preserve explicit player filters.
- Keep up to three route numbers per direction, destination and service day separately for documented and estimated schedules. The guide uses archived service day masks.

정류장의 명칭과 관할 지역, 노선상의 순서, 지도에 실제 놓인 위치를 확인합니다. 마을 중심을 추정하지 않습니다. 정류장 번호가 충돌하거나 이름과 좌표에 해당하는 후보가 여럿이면 제외합니다. 거리는 게임 지도 직선거리이며 출입구나 실제 보행 경로를 확인한 값이 아닙니다. 양방향 표시는 같은 요일에 두 방향의 운행 자료가 있다는 뜻입니다. 당일 귀가나 현재 운행을 보장하지 않습니다.

## 법정리 정류장 / Registered village names

행정안전부 [법정동 코드 전체자료](https://www.code.go.kr/stdcode/regCodeL.do)에서 현재 존재하는 리 이름 15,194개를 읍면별로 대조합니다. 도와 시군구, 읍면이 모두 맞아야 하며 정류장 이름에서 입구나 괄호를 떼어 맞추지 않습니다. 같은 읍면에 이미 같은 이름의 마을회관 정류장이 있으면 기존 승강장을 유지합니다. 이름이 일치해도 정류장이 법정리 경계 안에 있다는 뜻은 아닙니다.

The build uses the Ministry of the Interior and Safety legal district code table. It adds 548 township and stop combinations including new service in Hongcheon, Iksan and Jeju City. The table validates names only. The bus feed supplies every stop coordinate and the game supplies its township. The compressed lookup is offline only.

Download the full ZIP from the link above and run `python scripts/journey/legal_ri.py codes.zip --check`. For a changed release, review status values, province mapping, the digest of the extracted CP949 table and affected journeys before updating the pin. Omit `--check` to write the snapshot and then rebuild the rides.

## Refresh / 갱신

1. Follow the existing bus source and tile refresh process. When regional sources change, rebuild the regional directory and transport connections first. Reread the input licences before replacing archived extracts.
2. Run `node scripts/journey/rural-bake.mjs`, review obsolete files if reported, then `node scripts/journey/rural-bake.mjs --check`. Regeneration uses local archives only.
3. Run `node --test tests/rural-ride-data.mjs tests/rural-ride-guide.mjs` and `node scripts/regional-services/rural-ride-browser.mjs`. The fixture requires Playwright Chromium or `CHROMIUM_PATH`.
4. Verify the filters and return in both languages. Confirm no rural module before opening the guide, no data until selecting a township, and no fetch on switching directions. The 80 district shards split at township boundaries and peak at 23,886 bytes raw and 7,753 bytes gzip. The bake splits multi-town files above 24,000 bytes. A single township must fit 32,000 bytes raw and all files must fit 11,000 bytes gzip.

기존 버스와 지역 탐색 자료를 갱신한 뒤 위 순서로 다시 생성하고 검사합니다. 읍면 선택 전에는 노선 자료를 내려받지 않으며 방향이나 요일을 바꿀 때 기존 자료를 씁니다.
