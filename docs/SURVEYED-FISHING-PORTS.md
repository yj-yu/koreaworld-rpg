# 어항 주변 도로 찾기 / Roads by surveyed fishing ports

지역 탐색에서 **어항 찾기**를 누르거나 검색창에 `어항`을 입력하면 게임 위치에서 가까운 순으로 최대 14곳을 보여 줍니다. `어항 강원 고성군 ㄱㅈㅎ`, `어항 신안군 장병도 선착장`처럼 지역과 이름을 함께 쓸 수 있습니다. `가진항`만 쓰면 종전대로 일반 명소와 정류장을 찾습니다.

표시는 조사 지점에서 150m 이내인 게임 도로입니다. 조사 연도나 자료 연도를 결과마다 표시합니다. 실제 승선 지점이나 통행 가능 여부, 현재 영업 상태를 알려 주는 자료가 아닙니다.

Select **Fishing ports** or use `fishing port` or `fishing port Gajin` in the regional guide. The closest 14 matches use straight-line game distances. The road positions are estimates. Check the year on each result. These locations cannot establish actual access, boarding or current operation.

## 자료 / Sources

- 해양수산부 [지방어항](https://www.data.go.kr/data/15147449/fileData.do)과 [소규모항](https://www.data.go.kr/data/15148635/fileData.do), 공공데이터포털 이용허락범위 제한 없음. 국립해양조사원 2017년과 2020년 조사 및 2022년 12월 31일자 소규모항 자료를 사용합니다.
- The [fishing shore release](../data/sea/fishing-shores.md) documents these unrestricted MOF releases, coordinate checks and a missing geometry. Join names in source order only after reproducing all 241 local and 556 small port anchors with the original importer. A digest of the normalized coordinate file guards against drift.
- 통계청 [SGIS](https://sgis.kostat.go.kr) 공공누리 제1유형 행정동 경계, [vuski/admdongkor](https://github.com/vuski/admdongkor) 가공, CC BY 4.0. See [district processing](REGIONAL-AREAS.md). Roads and buildings use the game map including OpenStreetMap contributors via Overture Maps (ODbL). Land cover uses ESA WorldCover 2021 (CC BY 4.0). See [data credits](../LICENSE-DATA.md).
- Choose the nearest rounded non-bridge road vertex of class 3 through 7 within 150 m, requiring a known district and matching any supplied district. Reject water or unknown cover at the point and 5 m away on each cardinal axis. Check for buildings within 1 m and exclude shared vertices. Audit the final points against the streamed game surface.
- The resulting page contains 160 entries from the 2017 survey and 412 from the 2022 release in 44 districts. None of the 2020 survey points passed the filters. Of the 572 results, 407 are in 26 counties. The 549 distinct names include names reused at separate sites.

## 재생성 / Rebuild

Only a source refresh needs the original CP949 CSV files, Python and pyproj. Verify the two files against the committed labels with the first command. Omit `--check` to regenerate each output.

```sh
python scripts/regional-services/import-port-names.py 15147449.csv 15148635.csv --check
node scripts/regional-services/surveyed-ports.mjs --check
node scripts/regional-services/check-port-terrain.mjs
node --test tests/regional-surveyed-ports.test.mjs
```

The client loads the module and one page only on an explicit port query. The guide's 32 KiB decoded limit and 640-row cap apply. The page is 22,373 UTF-8 bytes, about 7.9 kB gzip. The guide retains only the displayed matches. No new map objects, recurring position checks or save data are required.
