# Permanent market directory

지역 장날 찾기에서 상설시장 찾기를 선택합니다. 시도 한 곳을 고르면 직선거리 순으로 상설시장을 표시합니다. 시군구, 시장명 또는 지역명, 취급 품목 두 가지를 조합할 수 있습니다. 농산물과 가공식품을 고르면 두 품목이 모두 등록된 시장만 표시합니다. 지도 표시와 이동은 기존 탐색 기능을 씁니다. 상설시장에는 오일장 노점을 추가하지 않으며, 실제 영업일이나 재고를 보장하지 않습니다.

Select permanent markets from the regional market calendar. The first selection loads one province. Filter by district, Korean or English name and up to two product groups. When two categories are selected, a market must list both. The resulting location is a representative point in the register. The existing map actions mark or travel to a game location. Opening the directory or moving to it does not create a market event, change inventory or award a passport stamp.

## Data and exclusions

[SEMAS, 전국전통시장표준데이터](https://www.data.go.kr/data/15012894/standard.do), Small Enterprise and Market Service, 2026-11-09. The importer requires [unrestricted reuse](https://www.data.go.kr/data/15012894/fileData.do). Only the market type, schedule and product labels are needed in addition to the registered names and coordinates in data/places/portal-regions.json. No personal information, telephone numbers, links or street addresses are added to the snapshots.

The 1,190 reviewed traditional market pins outside Seoul include 820 with both 시장유형 상설장 and 시장개설주기 매일. A mixed schedule or conflicting product record excludes a pin. The source file uses positions in the reviewed table, guarded by a SHA-256 checksum. A second offline step drops both records at each of seven shared pins, one point without a distinct district, three points touching water or lacking a ground sample and 14 points near existing event locations. The result covers 788 markets across 153 districts, including 48 in 25 counties.

The event check covers the five-day directory, journey market list and rural fair delivery points. It excludes any event within 15 m, or a matching market name within 500 m after removing spaces and parenthesized aliases. This conservative rule keeps a shared venue from inheriting the other listing's product flags. A daily register entry does not prove a particular business is open today.

Districts come from the existing [SGIS boundaries via vuski/admdongkor](https://github.com/vuski/admdongkor), as in [regional search](REGIONAL-SEARCH.md). Terrain uses the game's local [ESA WorldCover 2021](https://esa-worldcover.org/en) derivative, CC BY 4.0. Four surrounding vertices must have data and be out of the water. These samples do not establish pedestrian access.

## Maintenance

The first command queries the public register. The remaining checks run against local fixtures. To refresh after review, omit the --check options on the two generators. Update the parent portal snapshot first if the registered coordinates or publication date have changed.

```sh
python -B scripts/regional-services/daily-markets.py --download --check
python -B tests/daily-market-source.py
node scripts/regional-services/daily-pages.mjs --check
node tests/daily-markets.mjs
node tests/daily-markets-ui.mjs
node tests/market-directory.mjs
node tests/market-directory-ui.mjs
```

The permanent market screen is a dynamic import. It loads no region by default. Selecting a different province cancels a pending fetch, discards the previous result set and resets the controls. At most six cards are on screen. The largest province is 2,929 bytes gzipped. There is no per-frame scan or persistent market cache.
