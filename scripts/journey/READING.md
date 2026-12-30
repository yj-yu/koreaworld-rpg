# 공공도서관 장서와 열람석 / Public library collections

도시 도장 > 지역 탐방에서 시도와 시군구를 선택합니다. 도서관 이름이나 초성으로 찾거나
열람석과 장서 수 조건을 조합할 수 있습니다. 장서 수는 도서 기준이며, 연속간행물과 비도서 자료는 제외합니다.
현재 남은 좌석이나 대출 가능 권수는 알 수 없습니다. 0이거나 확인되지 않은 값은 카드에서 생략합니다.

Under City stamps, open regional exploration and choose Public library collections.
Filters use recorded seats and book holdings. The date is the record date.
The catalog does not describe live occupancy, opening hours or eligibility to borrow.
Select a result to mark the registered location or visit it in the game.
The existing transit directory separately lists routes that meet its stop and service requirements.

## 도서관에서 연계 버스 찾기 / Connecting buses

장서와 열람석 화면에서 연계 버스가 있는 도서관을 선택하면 기존 검색어, 시군구,
열람석과 장서 조건을 유지하면서 연계 노선이 있는 도서관만 남는다.
도서관 카드에서 공공도서관 가는 버스를 누르면 해당 분관으로 가는 노선과
복귀 노선을 확인할 수 있다. 노선 창을 닫으면 같은 검색 결과로 돌아온다.

The optional filter joins both datasets by the original library name, district
and exact game coordinates. Sejong uses one label for province and district.
It does not assign a route from a nearby branch. A missing link means that
the two snapshots could not establish service. It says nothing about actual
transit availability. The regional bus files retain their original TAGO and
OpenStreetMap attribution. Walking distances are straight lines.

After refreshing either catalog, run the following from the repository root.

```sh
node scripts/journey/reading-buses.mjs
node scripts/journey/reading-buses.mjs --check
node --test tests/reading-buses.mjs
node scripts/journey/reading-bus-smoke.mjs
```

## Source and validation

[전국도서관표준데이터](https://www.data.go.kr/data/15013109/standard.do) supplies the registered
library type, district, seat count, book count and date. Its [terms](https://www.data.go.kr/data/15013109/fileData.do)
allow unrestricted reuse. No contact names, addresses or phone numbers are exported.

The importer follows the name and coordinate normalization of `import-portal.py`. Coordinates are
rounded to six decimal places before forming a key. Multiplying first can produce a different key
at half a microdegree. Duplicate matches are rejected. A digest binds pin numbers to the existing
library list in `data/places/portal-regions.json` so a reorder requires a fresh classification.

Only public libraries dated 2025 or later qualify. Both guides require a matching public map pin,
district and dry game terrain. The catalog separately checks renamed branches and excludes
ambiguous shared locations. It never sums two registrations or averages their positions.
Each page contains one province or metropolitan area. Changing it cancels the prior request.

## Rebuild and test

The second command compares the archive to the live portal. To review a new snapshot,
run it without `--check` and inspect the diff before rebuilding the two directories.
The JavaScript checks and mobile fixture run offline.

```sh
python -B tests/public-library-classification.py
python -B scripts/regional-services/import-public-libraries.py --check
node scripts/journey/library-bake.mjs --check
node scripts/journey/reading-bake.mjs --check
node tests/connection-libraries.mjs
node tests/reading-catalog.mjs
node scripts/journey/reading-smoke.mjs
```

## Reviewed operator changes

The earlier bus selection considered map pins in page order. An old record
could mask the current library inside the 75 m exclusion area. The five
pairs below are specific to the [national library register](https://www.data.go.kr/data/15013109/standard.do)
snapshot in this repository. Each pair has matching district, road and
building number after the provincial change. We compared the dates,
coordinates, holdings and seats of both registrations with the portal.
The provider code identifies an operator shared by several libraries.
The numbers here are row positions bound to the checked snapshot digest.

| Area | Earlier pin | Current pin | Matching address and institution source |
| --- | ---: | ---: | --- |
| 순천시 | 2151 | 2124 | [생태배움길 22](https://jseco.jne.go.kr/menu.es?mid=d40603010000) |
| 남구 | 216 | 2115 | [중앙로 15](https://lib.jge.go.kr/geumho/contents.do?idx=1839) |
| 북구 | 219 | 2132 | [설죽로 315번길 8](https://lib.jge.go.kr/seokbong/contents.do?idx=2049) |
| 광산구 | 217 | 2123 | [송정공원로 8-13](https://lib.jge.go.kr/songjung/contents.do?idx=2308) |
| 보성군 | 2149 | 2121 | [벌교읍 월곡길 13](https://jnelib.jne.go.kr/menu.es?mid=a90601020000) |

The archived catalog omits road addresses. Review the portal again before
updating the digest or adding a pair. Both pins must match their own
public record and map page. Skip the retired pin and evaluate all stops
and routes afresh for the current coordinates. Keep the original district,
land, walk distance and service checks. The register does not establish
a physical relocation. A shared building or similar name alone cannot
establish a revision.

To reproduce offline, run the library bus bake before the reading bus
bake. This also picks up the Yeongheung terminal for Siheung, Ansan
and Namdong. Then run both with `--check` and run the connection and
reading bus tests listed above.

### Yuseong stop mismatch

The reading catalog and bus data share a source. Their agreement alone
cannot validate the Wonsinheung Library pin at (30214, 131409) in Yuseong.
The [district register](https://www.data.go.kr/data/15161552/fileData.do)
distinguishes the two libraries. Both directions of route 655 in pack 67
use the Noeun Library stop near that pin. Exclude this specific join until
the locations are reconciled and the routes rebuilt. Do not transfer the
service or inventory to the other library by name.
