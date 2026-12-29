# 공공도서관 장서와 열람석 / Public library collections

도시 도장 > 지역 탐방에서 시도와 시군구를 선택합니다. 도서관 이름이나 초성으로 찾거나
열람석과 장서 수 조건을 조합할 수 있습니다. 장서 수는 도서 기준이며, 연속간행물과 비도서 자료는 제외합니다.
현재 남은 좌석이나 대출 가능 권수는 알 수 없습니다. 0이거나 확인되지 않은 값은 카드에서 생략합니다.

Under City stamps, open regional exploration and choose Public library collections.
Filters use recorded seats and book holdings. The date is the record date.
The catalog does not describe live occupancy, opening hours or eligibility to borrow.
Select a result to mark the registered location or visit it in the game.
The existing transit directory separately lists routes that meet its stop and service requirements.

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
