# 자전거도로 두 지점 찾기 / Cycle road endpoints

휴대폰의 지역 여행에서 여행 코스를 열고 코스 분류에서 자전거도로 두 지점 찾기를 선택합니다.
영월군을 찾아 봉래산로를 고른 뒤 기점 또는 종점을 지도에 표시할 수 있습니다.
도보나 자전거로 각 지점에서 80 m 안에 들어가 도착 확인을 누릅니다.
두 곳을 모두 방문하면 발자취에 기록됩니다. 순서는 자유입니다.

- 등록 자료에는 도로 모양이 없습니다. 두 지점을 잇는 선을 그리지 않으며, 방문 기록은 구간 완주나 실제 개통을 뜻하지 않습니다.
- 지역 순서는 각 시군구에 포함된 전체 지점의 평균 위치 기준입니다. 도로 목록은 두 지점 중 가까운 쪽까지의 직선거리 순입니다.
- 같은 시군구의 같은 이름은 이번 자료 안에서 순번으로 구분합니다. 거리순으로 정렬하거나 검색해도 번호가 유지됩니다.
- 휴대폰을 닫고 다시 열어도 선택한 한 구간을 이어 볼 수 있습니다. 다른 구간을 선택하거나 게임을 새로 고치면 미완료 기록은 사라집니다.

## Source and limits

[전국자전거도로표준데이터](https://www.data.go.kr/data/15100063/standard.do)
from the Korean Public Data Portal, contributed by local authorities.
The portal listed unrestricted use (이용허락범위 제한 없음) for this export.
The importer checks license, title, fields, declared count and page sizes.
Only road names, jurisdiction, type, length, endpoints and date are retained.
The snapshot has 4,387 non-Seoul candidates from 25,226 source rows.
Published dates range from 2023-01-05 through 2026-11-24.

Project both ends into the game's metre grid. Retain a pair only if both points
lie inside the same matching SGIS district and neither hits water or missing
land cover in the game grid. Require at least 250 m between the two points.
Allow a chord up to 110% of the registered length for rounding and projection.
Exclude lengths above four times the chord and retain the latest entry for
a pair, regardless of direction. These rules can omit valid cross-boundary
roads, bridges, loops and winding sections.

The result has 2,854 pairs in 91 districts, including 433 pairs in 36 counties.
This inventory is independent of the riverside trail polylines. It adds no
path routing, survey geometry, live access reports or movement tracking.
A visit checks the player state only on manual confirmation. The travel
journal stores completed visits using its existing 48-entry limit.
Only the selected pair survives panel closure. The district index loads
on demand. Each district uses one separate file and the reader rejects
decoded bodies over 26,000 bytes even without a content length.

## Rebuild and verify

Run the importer only for a deliberate source refresh. Review coverage,
terms and dates before regenerating packs. The remaining commands are offline.

```sh
python scripts/cycle-roads/source.py
node scripts/cycle-roads/bake.mjs
node scripts/cycle-roads/bake.mjs --check
python tests/cycle-roads-source.py
node --test tests/cycle-roads.mjs tests/cycle-visits.mjs
node tests/cycle-handset.mjs
node tests/data-contracts.mjs
```
