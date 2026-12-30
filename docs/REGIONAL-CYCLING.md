# 강변 자전거 이용 환경 / Riverside cycling

울산 태화강, 대구 금호강, 대전 갑천의 기존 경로 중 주변에 자전거 시설이 기록된 경로를 자전거 이용자가 조금 더 자주 선택합니다. 시설이 현재 운영 중인지, 실제로 얼마나 많은 사람이 이용하는지는 알 수 없습니다. 경로와 이용자 수 상한, 화면 안에서 갑자기 나타나지 않도록 하는 조건은 유지합니다.

## 자료 / Sources

공공데이터포털의 두 전국 표준데이터는 이용허락범위 제한 없음으로 표시됩니다. 자료 갱신 시 제목과 이용 조건을 다시 확인합니다. 서울 주소와 서울 기관을 제외하고 좌표가 같은 시설은 자료별로 최신 기록을 사용합니다. 연락처는 저장하지 않습니다.

| Public Data Portal table | Locations | Reference years |
| --- | ---: | --- |
| [전국자전거보관소표준데이터 / Bicycle storage](https://www.data.go.kr/data/15017318/standard.do) | 7,678 | 2017 to 2020 |
| [전국자전거대여소표준데이터 / Bike rental](https://www.data.go.kr/data/15017319/standard.do) | 1,296 | 2020 to 2026 |

## 추정 방식 / Estimate

The compiler samples each existing bank path at intervals of at most 75 m. At each sample it takes the strongest facility signal within 220 m. The signal declines linearly to zero at that distance. Older storage records receive half the influence of rentals. Capacity contributes up to a quarter of the base signal at 20 spaces. The path's length-weighted average changes its relative selection weight by at most 25%. These parameters are estimates. Straight-line proximity does not account for road crossings, fences or the opposite bank.

경로에서 최대 75m 간격으로 주변 220m 안의 시설을 확인하고 가장 가까운 거리와 수용 규모 등을 고려해 가장 영향이 큰 시설 한 곳만 반영합니다. 직선거리라서 강 건너편이나 담장 너머 시설도 포함될 수 있습니다. 실제 통행량 자료가 없어 거리와 가중치는 추정했습니다.

The game receives only the integer percentages alongside the existing paths. Nine of 19 paths receive 1 to 5 percent more weight. The rider's position along a chosen path still uses its physical length. The facility snapshot stays outside the client.

## 갱신과 검사 / Reproduction

Run the first command only to compare a fresh download against the local snapshot. Review any changes in coverage and terms before dropping the final flag to replace it. The remaining checks run offline.

```sh
python scripts/regional-amenities/import-bicycles.py --download --check
python -B tests/regional-bike-import.py
node scripts/bake-regional-bike-paths.mjs --check
node --test tests/regional-bike-access.test.mjs tests/korea-cyclists.mjs
```
