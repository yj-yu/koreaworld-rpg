# Village halls in the regional guide

도시 도장의 오늘과 지역 탐방에서 마을회관 찾기를 엽니다. 시군구를 고른 뒤 회관 이름, 읍면동, 건립 연도 구간, 경로당 겸용 여부로 좁힐 수 있습니다. 이곳에서 거리 비교를 누르면 같은 시군구의 다른 회관을 선택 지점에서 가까운 순으로 보여 줍니다. 지도와 이동은 게임 안의 대표 좌표를 사용합니다. 직선거리는 길이나 도보 접근 가능성을 나타내지 않으며 실제 시설의 출입, 이용 시간, 운영을 보장하지 않습니다.

Choose Find village halls in the city stamp overview. Select one district and use the township or city neighborhood, name, building period and facility type filters. The default order uses straight-line distance from the character. A hall can be the starting point for a comparison with other halls in that district. Clearing filters returns to the character. Map marking and travel reuse the game controls. There are no new modeled buildings or claims about public access.

## Coverage and provenance

The [national village hall and senior center register](https://www.data.go.kr/data/15114136/standard.do) combines local authority records. The [file export metadata](https://www.data.go.kr/catalog/15114136/fileData.json) dated 2026-12-28 identifies this file as 이용허락범위 제한 없음. This uses the public file download, capped at 50,000 rows. It covers part of the country. No missing area should be interpreted as lacking village halls.

The importer accepts reported operating village halls or combined village halls and senior centers. Names must be explicit hall labels with a recognizable suffix. The initial file excludes 38,685 other facility types, 9 inactive records and 7,603 other labels. It retains only the name, province token, coordinates, combined-use flag, reported construction year and registry date. It does not save street or lot addresses, contacts, phone numbers, or management details. Years before 1950, invalid dates and future construction dates are treated as unknown. The year refers to the registered building, not the origin of a village.

Of 3,703 screened rows, the bake excludes all 8 rows at repeated coordinates, 42 without unique township membership, 63 with a conflicting province, 6 with water or missing ground, and 47 ambiguous names within the same local area. The result has 3,537 points across 296 local areas in 36 districts. This includes 1,255 in 12 counties. 590 are combined facilities. Eight do not show a construction year. Reporting dates range from 2026-01-01 to 2026-10-15.

Township membership uses the existing [SGIS boundaries via vuski/admdongkor](REGIONAL-AREAS.md). The bake checks four game terrain samples from the [ESA WorldCover 2021](https://esa-worldcover.org/en) derivative under CC BY 4.0. The coordinates are representative points. The game does not move a pin to another building or resolve uncertain access.

## Verification

The first command reads the live file. To refresh, inspect the licence and changes in coverage, then rerun the generators without --check. The other checks are offline.

```sh
python -B scripts/regional-services/village-halls.py --download --check
python -B tests/village-hall-source.py
node scripts/regional-services/village-hall-pages.mjs --check
node tests/village-halls.mjs
node tests/village-halls-ui.mjs
node tests/data-contracts.mjs
```

The overview imports the guide only on selection. The guide requests one district, at most 5,706 bytes gzipped in this snapshot. Switching districts discards the previous list and cancels pending requests. At most four result cards render at once. Closing clears the view without adding map layers, saved state or frame callbacks.
