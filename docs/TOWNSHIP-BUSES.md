# 읍면 생활권 버스 / Township bus connections

기차역과 터미널 연계 버스에서 읍면 생활권 버스를 누른 뒤 지역과 환승 지점을 선택합니다. 읍면 이름, 간판, 노선 번호와 정류장으로 검색할 수 있습니다. 왕복 노선만 고르면 같은 환승 지점과 같은 표지 사이 양쪽 노선을 각각 확인합니다. 당일 귀가 가능 여부를 보장하지 않습니다.

예를 들어 함평 터미널에서 학교면을 검색하면 지도 속 안내판과 방앗간 간판을 구분할 수 있습니다. 휴대폰에는 한 페이지에 최대 네 곳이 표시됩니다. 운행 횟수나 시각이 추정인 노선을 숨길 수 있습니다. 표지 주변의 거리는 직선 기준입니다. 가게의 실제 위치, 영업 또는 보행 경로는 확인되지 않았습니다.

마을 어귀, 민박과 생활시설 보기를 고르면 기존 안내판 목록과 별도로 역과 터미널을 선택할 수 있습니다. 함평 터미널에서 월야면의 민박 간판을 찾거나 함평역에서 함평읍의 체육시설을 찾아보세요. 낚시터는 2017~2020년 자료입니다. 시설 이용이나 출입 가능 여부는 확인되지 않았습니다.

## Sources and selection

- Township boards use the rendered placements in `public/data/country/towns.json`, decoded by `scripts/regional-services/town-services.mjs`. They mark in-game boards. They do not identify municipal buildings.
- Grocers, mills and produce outlets are inferred from mapped signs in the September 2026 SEMAS business snapshot. See `scripts/regional-services/grocers.mjs`, `mills.mjs` and `community.mjs`. The directory consumes only the existing regional search name, category, map position and district. It adds no contact details, addresses, stock or opening hours.
- Township and district checks use the SGIS polygons in `data/places/regional-town-parts.json.gz` and `regional-areas.json.gz`. Both the destination and its serving stop must resolve to the same eup or myeon and district. Exclude water and unknown cover at each endpoint using the game projection of ESA WorldCover 2021 (CC BY 4.0).
- Terminal and station references reuse `public/data/connection-local` and its TAGO, korean-train-stats and OpenStreetMap (ODbL) sources. City bus provenance and dates are in [the bus data guide](../data/bus/README.md) and the corresponding municipal files. Routes with unknown stop order are excluded. Timing estimates are retained and labelled.
- Use a maximum of 280 game metres from the hub and 250 from the sign. Existing visitor destinations, parks and libraries exclude nearby pins. Only one board position can represent a repeated township label. Its outbound and return legs must come from that same point. Competing signs with the same name in one township are excluded.
- Select at most three representative route numbers per day and direction with the shared connection matcher. Holiday fallback is the existing game timetable. The links only describe the game map and its schedules.

## Village entrances and facilities

The second catalog loads when the player changes directories. Each hub request returns only the selected collection. Changing directories cancels the prior request and clears its actions.

- Village entrances are game placements named from nearby MOLIT stops by scripts/regional-services/hamlets.mjs. Guesthouses and auto repair shops are SEMAS sign estimates from travel-signs.mjs.
- Farm equipment rental yards, public sports and community facilities, and historical fishing sites use the district search records. See official-machinery.json, portal-venues.json and regional-fishing.json in data/places for provenance.
- The original board and shop pins keep priority. The second directory rejects candidates within 65 game metres of those pins, or within 250 metres for the same normalized name. The same district, township, dry ground and documented stop sequence checks apply.

## Refresh

Run from the repository root after rebuilding regional pages, hub references or bus tiles. Review changed counts and removed hub files before committing.

```sh
node scripts/journey/township-bake.mjs
node scripts/journey/township-bake.mjs --check
node scripts/journey/township-bake.mjs --villages
node scripts/journey/township-bake.mjs --villages --check
node scripts/journey/tour-bake.mjs --check
node tests/township-buses.mjs
node scripts/journey/township-smoke.mjs
```

Both bake commands rebuild the shared index from connection terms and published filenames. Bit 1 selects sign packs and bit 2 selects village packs. Switching directories loads no second index. The optional index creates entries for the selected province only. A hub selection loads one versioned file. Every hub file is capped at 50,000 bytes before compression and 14,000 bytes with gzip. Changing the selection cancels its predecessor. Closing or leaving the mode cancels pending loads. The directory keeps no pack cache.
