# Regional district labels and coverage

## English

When a category spans more than three pages, its province directory includes the bounding box of district members on each page. The client can discard distant pages even when the same page also covers a nearby town. It still stops after three place pages and marks incomplete results. The school compiler compares both median cuts by the area covered within 30 km of the child boxes. The manual school audit reports both increases and decreases in page reads.

District names distinguish places with the same name, such as Goseong in Gangwon and Goseong in South Gyeongsang. The offline compiler tests each map point against the administrative polygons for 1 October 2026. The district is an estimate for the map marker. It does not identify a verified postal address. The Seoul districts are excluded. A point outside the polygons, on an edge or in overlapping districts stays searchable without a district. Small coastal islands may be missing from the source boundaries.

The regional catalogue contains only district names and a numeric lookup on each point. Zero means unknown. IDs are local to that catalogue and are unsuitable as permanent save keys. Neither the geometry nor the coverage checks ship to the browser.

### Attribution

This data is derived from administrative-dong boundaries released by Statistics Korea SGIS (https://sgis.kostat.go.kr) under KOGL Type 1, modified by vuski/admdongkor (https://github.com/vuski/admdongkor), distributed under CC BY 4.0.

The offline snapshot groups the source polygons by district, shortens province names, omits Seoul, rounds to one millionth of a degree and delta-encodes coordinates. The published labels come from point-in-polygon joins on rounded game coordinates. The boundary dataset and its modifications remain available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [source data notice](https://github.com/vuski/admdongkor/blob/master/LICENSE-DATA) and [KOGL Type 1](https://www.kogl.or.kr/info/licenseType1.do).

### Reproduction

The importer checks the SHA-256 digest of the pinned [GeoJSON release](https://github.com/vuski/admdongkor/blob/3bc00489b76696db864bdbea4b19985cdfa8b403/ver20261001/HangJeongDong_ver20261001.geojson). Pass a local GeoJSON path in place of `--download` for an offline check. Omit `--check` on the importer only when rebuilding the boundary snapshot.

```sh
node scripts/regional-services/import-areas.mjs --download --check
node scripts/regional-services/build.mjs
node scripts/regional-services/audit-areas.mjs --check-boundaries
node scripts/regional-services/audit-areas.mjs --json
node --test tests/regional-areas.test.mjs tests/regional-area-audit.test.mjs
```

The audit counts each spatial row once. It reports unassigned places separately. The JSON report includes category totals by district, absent categories, districts without entries and review examples. The review flags same-category pairs with equivalent normalized labels within 30 game metres, and coordinates containing three or more distinct names. Shared campuses, mixed-use buildings and bus platforms can explain these cases. No point is removed by the audit. Zero entries indicate a catalogue gap only.

## 한국어

강원 고성군과 경남 고성군처럼 이름이 같은 곳을 구분하기 위해 시군구를 표시합니다. 2026년 10월 1일 기준 행정동 경계와 지도 좌표를 대조한 추정 지역입니다. 우편 주소와 다를 수 있습니다. 서울은 제외합니다. 경계 밖이거나 경계선 위에 있거나 여러 시군구가 겹치는 지점은 지역을 비워 두고 검색 대상으로 남깁니다. 원자료에 작은 섬이 빠진 경우도 있습니다.

지역 목록에는 시군구 이름과 장소별 참조 숫자만 담습니다. 0은 미확인이며 이 숫자는 목록을 다시 만들면 달라질 수 있어 저장용 식별자로 쓰지 않습니다. 브라우저에서 경계 파일이나 점검 코드를 받을 필요가 없습니다.

### 출처

본 데이터는 통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor, https://github.com/vuski/admdongkor), CC BY 4.0으로 배포됩니다.

시군구별로 경계를 묶고 시도 이름을 줄였습니다. 서울은 제외하고 좌표는 소수점 여섯째 자리까지 반올림한 뒤 변화량으로 저장했습니다. 게임 좌표를 미터 단위로 반올림해 경계 안에 들어가는지 판정합니다. 가공한 경계 자료에도 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko)이 적용됩니다.

### 재현과 점검

위 명령에서 `--download` 대신 저장한 GeoJSON 경로를 넣으면 오프라인으로 원본과 비교할 수 있습니다. 경계 파일을 다시 만들 때만 가져오기 명령의 `--check`를 뺍니다. 등록한 원본과 해시가 일치해야 합니다.

점검은 공간 색인만 한 번 집계합니다. 지역 미확인 지점은 별도로 셉니다. JSON 보고서에서 시군구별 종류별 수, 빠진 종류, 등록된 곳이 없는 지역과 검토할 사례를 볼 수 있습니다. 같은 종류와 정규화한 이름의 지점이 게임 거리 30m 이내에 있거나 같은 좌표에 다른 이름이 세 개 이상 있으면 표시합니다. 학교 부지나 복합 건물, 양방향 정류장일 수도 있어 자동으로 삭제하지 않습니다. 0건은 게임 자료에 없다는 뜻이며 현실에 해당 시설이 없음을 뜻하지 않습니다.

## Village membership / 마을 소속

The village compiler checks each packed village centre against the same release. It changes only the two-byte township reference if the province, district and township match an existing registry entry. A village is still an estimated group of buildings. A boundary crossing the group can leave individual houses in a different township. Ambiguous polygons and missing names retain the previous estimate.

기존 마을의 저장 좌표를 같은 행정경계에 대조합니다. 시도, 시군구, 읍면동 이름이 기존 목록과 일치하면 2바이트 소속 번호만 바꿉니다. 마을은 집을 묶어 추정한 범위이므로 경계에 걸친 집은 마을 중심과 다른 읍면동에 속할 수 있습니다. 경계가 불분명하거나 기존 목록에 없는 이름은 이전 추정값을 유지합니다.

- Verify the name crosswalk / 이름 대응 확인 `node scripts/lib/country/town-boundaries.mjs --download --check`
- Inspect or update current tiles / 기존 타일 점검과 갱신 `node scripts/relabel-villages.mjs` then `--write`
- Check packed memberships / 소속 번호 확인 `node scripts/relabel-villages.mjs --check`
- Rebuild in memory and compare / 전체 재생성 대조 `node scripts/bake-villages.mjs --check`

## Bus boarding districts / 버스 승차 정류장 시군구

The [SGIS attribution](#attribution) above applies to bus stop labels. We joined
the 1 October 2026 boundaries modified by vuski/admdongkor to the game's rounded
stop coordinates. The derived labels are distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Actual operator fare jurisdictions may differ.

The optional `a` dictionary in each 8 km tile contains province and district pairs
such as `강원|양구군`. A stop's optional sixth field indexes that tile alone, starting at
zero. Fares follow the original stop even when a shelter moves to fit the road.
Unresolved stops and old tiles retain the previous estimate.

버스 정류장 시군구는 2026년 10월 1일 기준 SGIS 경계와 게임 정류장 좌표를 대조해
만들었습니다. 실제 운송 사업자의 운임 적용 구역은 다를 수 있습니다.
8km 타일의 `a`에 시도와 시군구를 한 번씩 기록합니다. 정류장 배열의 여섯 번째 값은
그 타일 안에서만 유효한 0부터 시작하는 번호입니다. 쉼터를 옮겨도 원래 정류장 좌표를
씁니다. 경계가 모호하거나 옛 타일에 번호가 없으면 기존 추정값으로 계산합니다.

- Verify labels / 지역 번호 확인 `node scripts/bus/refresh-stop-areas.mjs --check`
- Compare fares / 운임 대조 `node scripts/bus/audit-stop-fares.mjs`
- Check tiles / 타일 대조 `node scripts/bake-bus.mjs --check`
