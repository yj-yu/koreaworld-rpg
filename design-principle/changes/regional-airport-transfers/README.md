# 원주공항 연계 버스 / Wonju Airport bus connections

|화면 / View|변경 전 / Before|변경 후 / After|차이 / Diff|
|---|---|---|---|
|PC 1366 × 768|[PC before](pc-before.png)|[PC after](pc-after.png)|[17.69%](pc-diff.png)|
|Mobile 360 × 740|[Mobile before](mobile-before.png)|[Mobile after](mobile-after.png)|[40.31%](mobile-diff.png)|

- Before, origin/main `d05acace97093c202ea669b072b29ca0d5463211`
- After, feat/regional-airport-transfers `9a2261b710c3ba62b16d1cfe9a906df5e84d2c9c`

강원 지역의 같은 위치(x 88161, z 11909)에서 수요일, 한국어, 모든 환승 유형, 모든 목적지, 환승 지점 출발로 설정하고 ‘원주공항’을 검색했습니다. 변경 전에는 결과가 없었고 변경 후에는 9개 목적지 중 첫 4개가 첫 페이지에 나옵니다. 첫 항목은 횡성풍수원천주교회로 가는 60번 버스입니다. 정류장과 환승 지점 사이 거리는 직선거리 추정값입니다.

두 화면 모두 `npm run ui:visual`로 해당 커밋의 연계 버스 대화상자, 스타일과 강원 자료를 Chrome에서 따로 열어 촬영했습니다. 모바일은 터치 화면 에뮬레이션입니다. 3D 배경과 탑승 장면, 실제 단말기는 비교하지 않았습니다.

Both captures use the same position in Gangwon (x 88161, z 11909), Wednesday, Korean, all hub types and destinations, departing from the hub. Searching for 원주공항 previously returned no results. The first page now lists four of nine destinations, starting with bus 60 to 횡성풍수원천주교회. Distances to stops are straight-line estimates.

The `npm run ui:visual` comparison in Chrome loaded the connection dialog, stylesheet and province data directly from each commit. The mobile view uses touch emulation. The comparison covers the isolated dialog and excludes the 3D scene, boarding and physical devices.
