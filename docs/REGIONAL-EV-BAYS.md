# 지방 도로변 전기차 충전 칸 / Regional EV bays

## 한국어

한국환경공단의 [전국전기차충전소표준데이터](https://www.data.go.kr/data/15013115/standard.do) 5,961행을 공공누리 제1유형으로 이용합니다. 공공데이터포털의 표준자료 내려받기에서 확인한 **2015년부터 2020년까지**의 기록입니다. 현재 운영, 충전 속도, 개방 시간, 비용이나 실제 진입로를 안내하는 자료가 아닙니다. 게임에서 추정한 충전 칸만 추가합니다.

- 서울, 실내와 입주민 전용 등으로 표시된 곳, 좌표나 충전기 수를 확인할 수 없는 곳은 제외합니다. 좌표와 시도가 같은 행은 가장 최근 기준 연도, 같은 연도라면 더 큰 충전기 수를 택합니다. 원본 명칭과 주소, 전화번호는 저장하지 않습니다.
- 오프라인 기준점 3,254개 중 해당 읍면동의 40m 이내 도로변에 놓을 수 있는 320곳만 추가합니다. 109개 시군구 중 41개 군에 96곳이 있습니다. 채택한 자료는 2015년 1곳, 2017년 1곳, 2019년 58곳, 2020년 260곳입니다. 게임에서는 313곳에 두 칸, 7곳에 네 칸을 배치해 654칸을 더합니다.
- 기존 충전소와 주유소, 도로, 주차 차량, 건물, 선로, 물과 겹치는 후보를 걸러 냅니다. 실제 게임 지형에서 가운데와 네 꼭짓점 높이 차가 새 충전소 표시 한도 1.6m를 넘으면 배치하지 않습니다. 밤낮 모두 기존 충전 상호작용을 씁니다.
- 프로젝트의 [행정구역 자료](REGIONAL-AREAS.md)와 [데이터 출처](../LICENSE-DATA.md)를 참고하세요. 통계청 SGIS 행정동 경계 공공누리 제1유형, vuski/admdongkor 가공 CC BY 4.0, ESA WorldCover 2021 CC BY 4.0, OpenStreetMap 기여자 및 Overture Maps 도로와 충전소 자료 ODbL 1.0을 사용합니다.

## English

The Korea Environment Corporation published the [national EV charging station standard export](https://www.data.go.kr/data/15013115/standard.do) under KOGL Type 1. The downloaded rows have reference years 2015 to 2020. Each row that survives deduplication keeps coordinates, province, year and a charger count capped at four. The 320 new locations use estimated two or four bay layouts. They do not represent live charging service, public access, operator information or real navigation.

The supplement checks the source province against the district polygons, matches the town at both ends and keeps the game position within 40 m. It avoids bridges and uses the existing fuel placement checks for roads, buildings, parked vehicles and rail. Use all 12 parked vehicle groups, including the additional parking standard tiles, to clear the footprint and vehicle body. Leave 85 m around existing game stations and mapped Overture charging points and 120 m between new stations. Check land cover and apply the client arrival slope limit on the streamed terrain before packing the result.

The game reads the usual `fuel-osm.bin` once. Bit 4 marks a survey record and bit 3 still selects EV geometry. Existing record order, model assets, draw call budget, vehicle slots and active site limit stay unchanged. Added records cost 3,520 bytes, with no extra cars. The local grid uses a typed bucket table in place of a Map. Exact cell checks preserve file order and prevent collisions from affecting a nearby search. Tow requests continue to exclude EV charging sites.

## 재현 / Reproduce

The first command checks the portal release online. Omit `--check` only when refreshing that snapshot. The local supplement reads the existing FUEL records, removes just the marked rows and recreates them from the snapshot. A full OSM rebuild also applies this step. Neither the portal export nor its metadata ships to clients.

```sh
python scripts/regional-services/import-ev.py --check
python tests/regional-ev-standard.py
node scripts/bake-regional-osm-fuel.mjs --standard-ev --check
node tests/regional-osm-fuel-ev.mjs
node tests/fuel-grid.mjs
node tests/fuel-render-refresh.mjs
node --test tests/regional-survey-ev.test.mjs
```
