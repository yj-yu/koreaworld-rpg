# 시군 순환과 숨은 산책 주변 시설 / Facilities along district tours

각 코스 카드의 주변 시설은 선택한 시군만 조회한다. 목록의 검색 조건과 진행 중인 투어, 지도 핀, 여권 도장을 바꾸지 않는다. 첫 투어가 끝나기 전에는 숨은 산책의 시설을 노출하지 않는다.

Choose Nearby facilities on a district circuit or unlocked walk. The dialog uses one district file and keeps the current filters, tour progress, map pins and passport stamps intact. Switching checkpoints needs no additional request.

## 생성과 검증 / Generation and verification

Run these from the repository root with the checked-in data. Generation does not download anything. Include the generated district JSON files with the code changes.

```sh
node scripts/regional-access/district-sites.mjs
node scripts/regional-access/district-sites.mjs --check
node tests/district-sites.mjs
node tests/district-sites-ui.mjs
node tests/district-walk-directory.mjs
node scripts/i18n-extract.mjs --check
```

The generator reads districtRows and loadWalks with the same stop signatures and order as the directories. It never reads the passport index, supplements or saved itineraries. It uses the existing ranking math and normalized snapshots. Each district file contains the original stop names and coordinates for validation and up to three names, rounded distances in metres and compass sectors per type at each stop. A null list means the district could not be verified. An empty list means the sources yielded no qualifying facilities. Files are limited to 6,144 bytes raw and 2,048 bytes gzip. Changing an itinerary, district geometry, source dates or source data requires rerunning the checks.

시군명과 위치가 일치하지 않는 지점은 보류한다. 같은 시군에서 경유지와 직선거리 2km 이내에 있는 유형별 상위 세 곳만 선택한다. 수면이나 도로로 끊긴 현지 보행 경로, 현재 개방 여부, 비용, 접근성은 확인하지 않는다. 화장실 자료의 기준일이 오래된 점에 유의한다. 실제 기기에서는 영문 긴 이름, 취소 후 재시도, 닫기 후 메모리와 첫 조회 지연을 비교한다.

## 원자료와 변경 사항 / Sources and modifications

- [행정안전부 전국주차장정보표준데이터](https://www.data.go.kr/data/15012896/standard.do), KOGL Type 1. The [iseohyun/transit snapshot](https://github.com/iseohyun/transit/tree/7e18f771f700eee5c8331ecd2150be90a9c7b597/countries/kr/parking) was converted to representative coordinates. Private lots and shared points are excluded.
- [전국공중화장실표준데이터](https://www.data.go.kr/data/15012892/standard.do), [전국도서관표준데이터](https://www.data.go.kr/data/15013109/standard.do), [전국관광안내소표준데이터](https://www.data.go.kr/data/15013112/standard.do). The source snapshots in sources.mjs record 이용허락범위 제한 없음. Names and coordinates are normalized, filtered and ranked. The public toilet records are historical.
- [SGIS](https://sgis.kostat.go.kr), KOGL Type 1, boundaries adapted by [vuski/admdongkor](https://github.com/vuski/admdongkor), CC BY 4.0. See [district boundary attribution](../../docs/REGIONAL-AREAS.md). The simplified polygons are used for approximate offline district joins.
- Existing stop names and coordinates are preserved from [district circuits](../../public/journey/district-tour-data.js) and [walks](../../public/journey/district-walk-data.js). The generator excludes a stop when its estimated district conflicts with the route. It never guesses a replacement location.
