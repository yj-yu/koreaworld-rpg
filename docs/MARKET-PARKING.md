# 상설시장 공영주차장 안내

지역 장날 찾기에서 상설시장 찾기를 열고 시도를 선택합니다. **주변 공영주차장**을 누르면 기존 시군구, 시장 이름과 품목 조건을 유지하면서 시장별로 가장 가까운 공영주차장을 보여 줍니다. **무료만**을 선택하면 유료 주차장이 더 가까워도 범위 안의 무료 주차장을 표시합니다. **전체**로 돌아가면 주차장 정보가 없는 시장도 다시 표시합니다.

강원 강릉동부시장에서 구 터미널주차장을 지도에 표시할 수 있습니다. 주차장 지점은 실제 진입구와 다를 수 있습니다. 시장과의 직선거리, 등록 면수와 요금 구분을 안내합니다. 주차 가능 여부나 현재 요금을 보장하지 않습니다.

## Data and matching

- [Permanent market source](https://www.data.go.kr/data/15012894/standard.do) from SEMAS, as processed by [daily-pages.mjs](../scripts/regional-services/daily-pages.mjs).
- 행정안전부 [전국주차장정보표준데이터](https://www.data.go.kr/data/15012896/standard.do), 2026-11-20, 공공누리 제1유형 (KOGL Type 1), via [iseohyun/transit](https://github.com/iseohyun/transit/tree/7e18f771f700eee5c8331ecd2150be90a9c7b597/countries/kr/parking). The game's [parking metadata](../data/parking-standard/meta.json) records the pinned upstream revision. The join uses registered lots and excludes private or shared approximate coordinates. Estimated individual stalls do not determine the position or capacity.
- Both points must fall in the same [SGIS district](REGIONAL-AREAS.md), within 350 game metres. Game terrain samples derived from ESA WorldCover 2021 (CC BY 4.0) must be available and clear of water at both ends. These checks cannot establish a walking route.
- Of 788 permanent markets, 604 have a match in 143 districts, including 44 of 48 markets in counties. Of the 290 with a free option, 116 have a closer paid or mixed-rate lot. Absence of a match does not establish absence of parking.

## Reproduction

Run `node scripts/journey/market-parking-bake.mjs` after rebuilding the market or parking sources. Append `--check` to compare output with committed pages. Run `node tests/market-parking.mjs` and `node tests/daily-markets.mjs` to check ownership, distance, fee choice and page integrity.

The map reads no parking tiles through this feature. The optional guide loads one regional page only on request, with a maximum of 3,233 gzip bytes in the current data. Province changes and closing the dialog abort the request. Failed loads leave the original market cards available.
