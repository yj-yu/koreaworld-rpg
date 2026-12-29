# 관광안내소 찾기 / Tourist information centres

지방 여행 수첩에서 코스 주변 시설을 열고 관광안내소 언어와 운영 시간 찾기를 선택합니다.
예를 들어 고령군을 검색하고 일본어와 연중무휴를 고르면 고령군 관광안내소를 볼 수 있습니다.
경유지 하나를 지정하면 그 지점부터의 직선거리 순으로 정렬합니다. 코스 전체를 선택하면
각 안내소에서 가장 가까운 경유지까지의 거리를 사용합니다. 이 목록은 전국 검색이므로
일반 주변 시설 목록의 같은 시군 2 km 제한이 적용되지 않습니다.

여름과 겨울의 오전 9시, 오후 5시는 등록된 시간대에 포함되는지만 확인합니다.
종료 시각은 제외합니다. 계절이 바뀌는 날짜나 오늘의 영업 여부를 추정하지 않습니다.
언어별 가능, 불가, 미기재를 구분하며 연중무휴가 명시된 곳만 별도 조건에 포함합니다.
휴무일과 당일 안내 가능 여부는 직접 확인해야 합니다.

## Source and boundaries

The [national tourist information centre register](https://www.data.go.kr/data/15013112/standard.do)
is provided by local authorities on the Korean Public Data Portal.
The [terms](https://www.data.go.kr/data/15013112/fileData.do) allowed unrestricted reuse at import.
The exporter joins by the normalized Korean name and both coordinates at six decimal places.
It retains no telephone numbers, free-form descriptions, street addresses or staff information.
A source refresh that removes any existing pin requires reviewing the regional snapshot first.

- 593 source records, 548 previously reviewed locations matched by name and coordinates.
- For conflicting reports on the latest date, show only agreed facts. If multiple names occupy
  a single point, keep a unique newest registration or exclude all latest ties.
- Use SGIS polygons at both the published position and the rounded game position.
  Exclude ambiguous districts, water and missing land cover using the ESA WorldCover grid.
  These conservative checks can omit island or waterfront desks.
- 525 retained locations in 170 districts. The 67 counties account for 195 desks.
  English, Japanese and Chinese guidance are listed at 216, 189 and 193 desks respectively.
  515 have usable intervals for both seasons. 191 explicitly list daily operation.
- A nearby facility card requires an exact match. If unavailable, the directory explains
  the mismatch instead of applying a neighbour's information to the card.

Only the new action imports the register reader and fetches one file (45,688 bytes,
14,003 gzip). Bound decoded input to 58,000 bytes and show five results per page.
Reuse distance calculations and search keys within the view. Returning to facilities
abandons pending reads. The existing detour marker preserves journey progress.

## Verification

Refresh only after checking the terms and the current portal snapshot. Omit the first two
commands for offline checks against the repository copy.

```sh
python -B scripts/regional-services/desk_services.py
python -B scripts/regional-services/desk_services.py --check
python -B tests/tourism-desks-source.py
node scripts/journey/desk-register.mjs
node scripts/journey/desk-register.mjs --check
node --test tests/regional-desks.mjs tests/regional-desks-ui.mjs
node tests/data-contracts.mjs
```
