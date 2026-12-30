# 정류장 표지와 도로 위 승하차 지점 / Regional bus calls

지역 검색에서 버스 정류장을 고른 뒤 다음 정류장별 노선을 펼칩니다. 기존 표지 사이의 안내를 먼저 표시하고, 다음 정류장에 지도 표지가 없어 빠졌던 노선을 뒤에 붙입니다. 다음 정류장을 일정에 넣으면 그 노선 자료가 속한 권역에서 다음 구간을 이어서 찾습니다.

이 안내는 이동 방향과 바로 다음 정류장의 순서를 보여 줍니다. 위치는 게임 속 추정 위치입니다. 실제 쉼터 유무, 현장 보행로, 현재 운행 시각이나 탑승 가능 여부를 보장하지 않습니다.

## Evidence and limits

Regional search pages under `public/korea/regional-pages` supply the searchable stop pins. The order and operator come from the same `public/bus/<region>` route fragments used by the game. See [the bus data guide](../data/bus/README.md) and the source records and licences in `data/bus/routes/<region>/<city>.json`. This pass copies no new outside feed.

Use an exact origin label and rounded coordinates. Reject ambiguous source networks, equal-distance shelter matches, inferred stop order, gaps in the sequence, same-name destinations, nearby calls below 40 metres and destinations on a tile boundary after rounding. A missing sign is not a reason to skip over the call or to infer the opposite direction. Current time and service count estimates do not change stop order.

The original first four columns of each shelter board are unchanged. An optional fifth column stores an operator index in the existing order and a list of confirmed exits. The old reader ignores it. A direct road arrival still prefers its own full board if no ordinary shelter exit exists. Do not suppress an existing road page when adding a board for search alone.

The hash, 640 buckets and file requests are unchanged. Each decoded page stays within 32 KiB and 256 origins. A combined board is limited to 40 destinations and 512 route numbers. View state retains only the selected board. The extension adds no request to the initial search or journey.

## Refresh and test

Run the following after changing bus route tiles or regional stop placements.

```sh
node scripts/regional-bus-guide/build.mjs
node scripts/regional-bus-guide/build.mjs --check
node --test tests/regional-bus-guide.test.mjs
node --test tests/regional-local-board.test.mjs
node --test tests/regional-bus-boundary-corpus.test.mjs
```

The coverage test rebuilds the road graph independently of the shelter lookup. Each new link must resolve to a recorded pair of adjacent calls and a documented route number. Existing board and road tests cover mixed users, continuation over an 8 km cell boundary, malformed columns and the four-file local search budget.
