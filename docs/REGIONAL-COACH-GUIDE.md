# 주변 시외버스 찾기

지역 탐색에서 **평창버스터미널**을 찾아 주변 둘러보기의 출발지로 선택하세요. **주변 시외버스 찾기**를 누르고 평창에서 영월을 선택하면 영월삼거리를 거치는 경로가 나옵니다. 승하차 위치를 일정에 추가하면 노선이 지나는 쪽의 도로 위치를 지도에서 확인할 수 있습니다.

- 마지막 일정 지점 반경 30km 안에서 출발 가능한 곳을 가까운 순서로 표시합니다. 거리는 게임 지도의 직선거리입니다.
- 이름 뒤 괄호의 방위는 같은 이름을 가진 가장 가까운 다른 정류장에 비해 해당 핀이 어느 쪽에 있는지 나타냅니다. 버스 진행 방향과 다를 수 있습니다.
- 시외버스, 고속버스, 공항버스를 구분합니다. 같은 종류의 여러 노선이 한 목적지로 가면 중간 정류장이 가장 적은 예시를 표시합니다. 별표는 정류 순서가 추정된 경우입니다.
- 출발지와 하차 지점은 최대 다섯 곳인 일정에 추가됩니다. 이미 해당 승차 위치에서 출발하면 한 자리만 필요합니다. 지도 미리보기와 이동은 기존 일정 기능을 사용합니다.
- 실제 배차, 좌석, 승차권을 확인하는 기능은 없습니다. 게임 안에서 이동을 계획하는 안내입니다.

## Nearby coaches

From a regional itinerary, choose **Nearby coaches**. Browse the boarding points within 30 game kilometres, choose a stop and select a direct destination. The guide previews the intermediate calls and lets you add the boarding and arrival kerbs. Compass labels distinguish pins relative to their nearest namesake. An asterisk indicates an estimated stop order. The game may place different directions of the same route on opposite sides of the road.

## Source and maintenance

The guide derives from the existing [game coach routes](../data/bus/README.md) and road tiles. See the [data credits](../LICENSE-DATA.md) for Korean Wikipedia contributors, CC BY-SA 4.0 and OpenStreetMap contributors, ODbL 1.0. Adapted route content and road data retain their respective licences.

After baking the coach network, run `node scripts/coach-guide/build.mjs`. Use `--check` to verify the files. Run `node --test tests/regional-coach-guide.test.mjs tests/regional-browser.mjs tests/app-files.mjs` for direction and kerb checks, phone interaction and pack selection.

The compiler uses only directions present in the game road tiles. It checks each ordered call against the original route, excludes pass-through road vertices and keeps the kerb of each direction. The station directory and each origin page are separately limited to 32 KiB. Route details reuse the selected board.
