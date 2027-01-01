# 농기계 보유 기록 / Farm equipment records

농기계 임대소 표지판 근처에서 걸어 다닐 때 농기계 기록 보기를 선택합니다. 표지판이 실제 화면에 생성되어야 안내가 나타납니다. 사업소가 보고한 기종별 보유 대수와 기준일을 확인할 수 있습니다. 항목을 선택하면 같은 분류를 보유한 다른 게임 속 임대소 세 곳을 직선거리 순으로 표시합니다. 지도에 표시하면 기존 목적지가 바뀝니다. 주변 지형과 도로에 따라 경로가 달라지거나 접근이 어려울 수 있습니다.

농작업 퀴즈의 질문은 이곳에서 양수로 보고한 항목에 한정합니다. 정답은 한 가지 등록 분류입니다. 분류별 대수는 작업기를 포함할 수 있고, 더하기 기호가 있는 수치는 분리된 원문 그대로 표시합니다. 수량을 합산하거나 실제 임대 가능 대수로 간주하지 않습니다. 화면의 농기계와 위치는 게임의 추정 배치입니다.

[전국농기계임대정보표준데이터](https://www.data.go.kr/data/15017325/standard.do)에서 2026년 12월 28일에 검토한 사업소 501곳 중 348곳이 기존 배치 자료와 일치했습니다. 100m 이내에서 도와 시군, 읍면동까지 확인되는 한 곳과 연결된 임대소는 211곳입니다. 표지판이 지형에 가려지는 해남군 옥천면 한 곳을 제외하고 74개 시군 210곳을 표시합니다. 이 중 44개 군에 135곳이 있습니다. 기록 날짜는 2025년 12월 30일부터 2026년 11월 26일까지입니다. 연결할 기록이 없는 곳에서는 다른 임대소만 조회할 수 있습니다. 전화번호나 상세 주소는 저장하지 않습니다.

## Data and matching

The [national farm machinery rental register](https://www.data.go.kr/data/15017325/standard.do) lists equipment by office. The [file terms](https://www.data.go.kr/catalog/15017325/fileData.json) specify unrestricted use. The importer checks the terms again before downloading. It excludes staff names, phone numbers, street addresses and unstructured notes.

The 2026-12-28 review used the same 501 records as the existing yard placement source. Its 348 screened entries must reproduce the existing snapshot exactly. A digest binds the eight count fields to those reviewed locations. The nine linked rows with paired entries preserve the plus sign and both figures. Blank and zero have different representations. Only a positive reported value makes a yard eligible for that category.

A yard needs a single screened office less than 100 metres away, the same province and district and the same unique [township polygon](REGIONAL-AREAS.md) for both locations. Markers point to game yards. The register does not give individual machinery positions or a sign bearing. The records run from 2025-12-30 to 2026-11-26.

Of 298 game yards, 211 had a unique match. The game terrain obscured the sign in Okcheon, Haenam, so its record is excluded. The shipped list covers 210 yards in 74 cities and counties. These include 135 yards in 44 counties. An unmatched yard can show other yards but has no inventory or local quiz. No additional facilities or terrain changes are introduced.

| Register field | Yards reporting equipment |
|---|---:|
| Tractors and implements | 210 |
| Power tillers and implements | 191 |
| Cultivators and implements | 208 |
| Root crop harvesters | 195 |
| Threshers and seed cleaners | 204 |
| Self-propelled seeders | 120 |
| Rice transplanters | 87 |
| Rice harvest and transport equipment | 83 |

The panel opens only within five metres of a placed sign. It reuses the town board provider. Opening the panel loads the guide and one compressed list for all distance comparisons. The guide keeps only three comparison results at a time. Closing drops the rows, cancels pending data requests and leaves no saved quiz state. Moving away, changing bodies and replacing a sign invalidate the previous controls.

## Reproduction

The first command reads the current register. If the location snapshot changes, review the placement inputs and the new licensing and source dates before updating counts. The other checks run offline.

```sh
python -B scripts/regional-services/yard-stock.py --download --check
python -B tests/yard-stock.py
node scripts/regional-services/yard-pages.mjs --check
node tests/yard-records.mjs
node tests/yard-guide.mjs
node tests/lib/yard-terrain.mjs --all
node tests/town-board.mjs
node tests/data-contracts.mjs
```
