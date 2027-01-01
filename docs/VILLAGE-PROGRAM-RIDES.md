# 체험마을 정류장과 버스 노선

지역 여행의 산지 장터에서 체험마을 찾기를 열고 시도를 고른 다음 **정류장과 버스 노선**을 누릅니다.
시군구와 체험 분류를 유지한 채 교통 정보가 있는 마을만 표시합니다.
**노선만 보기**로 게임에서 승하차 위치를 안내하는 마을을 고릅니다.
강원 춘천시 강언덕부엉이마을에서는 남면2-1 버스의 양방향을 볼 수 있습니다.
출발지와 목적지를 바꾸면 정류장 위치가 다를 수 있습니다.

노선의 요일은 게임 안 운행 기준입니다. 추정 표시가 있는 노선은 운행 정보 일부가 모델에 기반합니다.
등록 정류장만 표시된 곳에서는 지도 위치만 안내합니다.
거리는 게임 지도상의 직선거리이고 보행 경로, 실제 운행 또는 예약 가능 여부를 보장하지 않습니다.

## Sources and coverage

- [Village directory](VILLAGE-PROGRAMS.md) from the Korea Rural Community Corporation and Korea Fisheries Infrastructure Public Agency. Of 1,242 records, 750 have transport information across 134 districts, including 440 villages in 74 counties.
- [Game bus services](../data/bus/README.md) and the existing connecting station and terminal points. The generator excludes estimated stop orders, checks direction and service days, and permits at most 280 game metres at the hub and 400 at the village. It prefers documented service, then the lower connection cost. The 219 one-way options cover 126 villages.
- For the other 624 villages, a separate lookup checks the [MOLIT](https://www.data.go.kr/data/15067528/fileData.do) and [KOTSA](https://www.data.go.kr/data/15106249/fileData.do) stop register. The nearest eligible unique ID must be within 300 game metres, in the same eup or myeon and consistent with its recorded jurisdiction. These pins never imply service.
- [SGIS administrative boundaries](REGIONAL-AREAS.md) and game terrain derived from ESA WorldCover 2021 (CC BY 4.0) reject unmatched districts, missing terrain and water at the checked endpoints. An endpoint check cannot identify intervening obstacles.

## Maintenance

Run `node scripts/journey/program-pages.mjs` after rebuilding source layers. Use `--check` to verify the optional province pages and URL manifest without writing.
Run `node tests/village-programs.mjs` and `node tests/program-rides.mjs` to check directory and bus data.

The normal village list does not fetch a bus page. Opening bus mode loads one province. The request is cancelled on province change or closing the guide. Names and coordinates must match the active directory exactly. The largest page is 6,155 bytes gzipped. No map markers are installed automatically, and the feature does not poll, save progress or change rewards.
