# 박물관과 미술관 / Museums and galleries

## 한국어

도시 도장의 오늘과 지역 탐방에서 박물관과 미술관을 선택합니다.
도와 시군을 고른 뒤 미술, 역사, 과학, 기념, 문학, 어린이 등 이름에 쓰인 주제어로 좁힙니다.
여러 주제어가 있는 곳은 각 주제에서 찾을 수 있고 나머지는 그 밖의 이름에서 확인할 수 있습니다.
전체 목록은 현재 위치에서 가까운 순입니다. 이름과 시군, 한글 초성, 영문 표기를 검색할 수 있습니다.

설립 유형과 편의시설을 함께 선택할 수 있습니다. 충북 증평군에서 공립과 수유실을 선택하면 증평민속체험박물관이 나옵니다.
카드 날짜는 공공자료 기준일입니다. 편의시설 기록이 비어 있어도 실제 시설이 없다는 뜻은 아닙니다.

현재 140개 시군에 631곳이 있고 이 중 70개 군에 205곳이 있습니다.
기존 지도 표시와 바로 이동을 이용합니다. 도장이나 저장 항목을 추가하지 않습니다.
게임 속 참고 위치로 현재 운영 여부, 관람 시간, 출입 경로는 확인되지 않았습니다.

## English

In City stamps, open the regional exploration card and choose Museums and galleries.
Pick a province, district or theme. The themes are based on words in the registered names.
One place may match several themes. Other names includes every place without a theme keyword.
Results sort by distance from the player. Search accepts Korean names, Korean initials,
district names and English labels.

Combine the registration type with one listed facility. Selecting local public museums with storage in
Namhae County finds 남해유배문학관. Each date is the source record date. An omitted amenity may still exist.

The guide covers 631 places in 140 municipalities, including 205 in 70 counties.
It uses existing map and travel controls without creating stamps or changing saves.
The locations are game references. Opening status, visiting hours and access paths are unverified.

## 자료 및 검증 / Sources and checks

- [전국박물관미술관정보표준데이터 / Museum register](https://www.data.go.kr/data/15017323/standard.do),
  `data/places/portal-leisure.json`, 2019-09-17 to 2026-11-25, 이용허락범위 제한 없음.
- [통계청 SGIS / Statistics Korea](https://sgis.kostat.go.kr), KOGL Type 1, adapted by
  [vuski/admdongkor](https://github.com/vuski/admdongkor), 2026-10-01,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  [시군 경계 / District assignment](../regional-relay/README.md).
- [ESA WorldCover 2021](https://esa-worldcover.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

공공자료를 지역 지도와 대조합니다. 이름, 미터 단위 지도 좌표, 시군이 일치하고 게임 지형에서 육지인 곳을 남깁니다.
이름이 다른 시설의 좌표가 같은 경우에는 임의로 선택하지 않고 제외합니다. 원본과 지역 지도가 불일치할 경우 자료를 다시 검토해야 합니다.

Each portal name, rounded map pin and municipality must agree with regional search.
SGIS and game terrain checks run offline. Ambiguous shared pins and conflicting register
positions are omitted pending source review. The guide loads one province at a time.
The largest current file is 10,248 decoded bytes or 3,643 gzip bytes.

The same register supplies operator types and explicit facilities in `data/places/museum-facilities.json`.
The importer matches names and six-decimal coordinates, then selects the most recent record.
For equally recent records it requires one operator and keeps only the shared facilities.
It omits descriptions, prices, opening hours and contact details. Each provincial page adds
one integer per venue, aligned with the original rows before the distance sort. Bits 0 and 1
encode the operator, bits 2 through 11 record amenities, and higher bits encode the number
of days since 2019-01-01. Refresh both source extracts together and review mismatches.

The first command checks the live register. Omit `--check` only to update the reviewed snapshot.

```sh
python -B scripts/regional-services/import-museum-facilities.py --download --check
python -B tests/museum-facilities-import.py
node scripts/journey/museum-bake.mjs
node scripts/journey/museum-bake.mjs --check
node tests/museum-directory.mjs
node tests/museum-facilities.mjs
```
