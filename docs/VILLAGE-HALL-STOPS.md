# Village hall bus stop map

## 마을회관에서 정류장 찾기

마을회관 찾기에서 전북 진안군을 고르고 정류장 찾기를 누릅니다.
강촌마을회관으로 검색하면 주천면 강촌과 어자 정류장을 지도에 표시할 수 있습니다.
회관과 정류장 사이의 게임 지도상 직선거리입니다.
실제 보행 경로와 탑승 방향, 현재 운행 여부는 제공하지 않습니다.
표시된 정류장이 없어도 실제 교통편이 없다는 뜻은 아닙니다.

## Sources and matching

- The existing [village hall register](https://www.data.go.kr/data/15114136/standard.do)
  supplies 3,537 selected halls in 36 districts. The source export is partial.
- The [MOLIT](https://www.data.go.kr/data/15067528/fileData.do) and
  [KOTSA](https://www.data.go.kr/data/15106249/fileData.do) national stop records
  are the 207,426 rows documented in [the bus register](../data/bus/README.md).
- The existing [SGIS boundaries](REGIONAL-AREAS.md) must place both points in
  the same eup or myeon. The recorded jurisdiction must also agree.
  The terrain screen uses the four surrounding game samples derived from
  ESA WorldCover 2021 (CC BY 4.0). Water and missing samples disqualify a stop.

Use `node scripts/regional-services/hall-stop-pages.mjs` to rebuild, or
append `--check` to compare against the committed files. The generator rejects
ambiguous stop IDs and excludes temporary, retired and placeholder names.
It keeps up to two pins within 300 game metres, coalescing positions closer
than three metres. Sides of a road can share a stop name. This does not assign
a route to a platform or imply the intervening terrain is walkable.

## Loading and tests

The first stop request imports the optional catalogue. One district at a time
is fetched, with at most 6,698 gzip bytes in this snapshot. Source coordinates
identify halls independently of display order. District changes and closing
the dialog cancel pending reads. A failed request leaves the ordinary hall
list usable. Neither the route network nor national stop data is sent to the phone.

Run `node tests/hall-stops.mjs` to check all 4,028 links at 2,241 halls in
31 districts. Run `node tests/village-halls-ui.mjs` for both languages,
including retry, reset, detached map actions and the absence of stop
downloads during ordinary hall searches.
