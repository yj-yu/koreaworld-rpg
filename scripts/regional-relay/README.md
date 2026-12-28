# 마을 배달 코스 / Rural delivery runs

각 코스는 정류장 세 곳을 잇는 게임용 배달 미션입니다. 우체국 이름이 붙은 정류장을 출발점으로 우선 선택하고, 그런 정류장이 부족한 지역에서는 주민센터, 보건소, 시장, 선착장 등 지역 거점을 사용합니다. **우정사업본부의 실제 배달 구역이나 버스 노선이 아닙니다.** 시설명은 정류장 표지에서 따왔습니다. 좌표는 시설 출입구가 아닌 게임 속 정류장 위치입니다.

Each run links three named bus stops for a game delivery. Postal stops get priority. Other starting points include civic offices, health centres, markets and piers. The sequence is fictional. It describes neither Korea Post operations nor a scheduled bus route. A stop named for a building does not establish its address or current operation.

## 원천 자료 / Inputs and attribution

- `public/korea/bs_*.json` - 국토교통부 전국 버스정류장 위치정보 및 한국교통안전공단 버스정류장정보([공공데이터포털](https://www.data.go.kr/), 이용허락범위 제한 없음). 없는 위치는 Overture Maps 2026-11-18.0의 OpenStreetMap 자료를 사용합니다. 정류장 타일의 출처와 도로 옆 배치 방식은 `scripts/build-korea-bus-stops.mjs`를 참조하세요.
- Stop positions and Korean names come from the project's nationwide stop tiles. They combine Ministry of Land, Infrastructure and Transport and Korea Transportation Safety Authority data with © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Overture Maps (2026-11-18.0). The derived stop database in `packs/*.json` is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The upstream tile builder places shelters beside roads. The relay reverses the decimetre projection using `public/chunks/manifest.json`, retaining six decimal places.
- `data/gov/korea-sigungu-2025.json` - [한국어 위키백과의 대한민국 기초자치단체 목록](https://ko.wikipedia.org/wiki/대한민국의_기초자치단체_목록)과 세종-제주-서귀포 문서의 행정구역 사실 정보(CC BY-SA), Wikidata P625 기준점과 QID(CC0). 행정구역 명칭은 원본의 기준 시점을 따릅니다.
- District facts and reference points use the Korean Wikipedia and Wikidata snapshot documented in the source file. English district names are supplied locally. English stop labels translate the service and approximately romanize the local name. They are not official readings.
- `data/places/regional-areas.json.gz` - 통계청 [SGIS](https://sgis.kostat.go.kr) 행정동 경계(공공누리 제1유형)를 [vuski/admdongkor](https://github.com/vuski/admdongkor)가 가공한 2026-10-01 기준 자료([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))입니다. 시군별 분류에만 오프라인으로 사용합니다.
- District assignment uses administrative-dong boundaries released by Statistics Korea SGIS under KOGL Type 1, adapted by vuski/admdongkor and distributed under CC BY 4.0. We map municipal subdivisions to the parent city and discard ambiguous points. The polygons never enter the mobile packs. See [regional area provenance](../../docs/REGIONAL-AREAS.md).
- 원본 기준점이 행정 경계 밖에 놓인 두 곳은 기존 공개 자료로 교정합니다. 사천시는 [사천시청 건물](https://www.openstreetmap.org/way/1058437045) 중심점, 아산시는 국토교통부 아산시청 정류장 ASB288000775를 사용합니다.
- Two outlying reference points are replaced. Sacheon uses the OSM town hall centre recorded in `scripts/journey/heritage.mjs` at revision `7e5f7151ac`. Asan uses the city hall stop in `data/bus/routes/chungcheong/asan.json`. Neither correction changes the government data file.

## 재생성과 점검 / Rebuild and check

저장소 루트에서 실행합니다. 외부 API나 서버는 필요하지 않습니다.

Run from the repository root with the checked-in tiles. No network requests or external credentials are needed.

```sh
node scripts/regional-relay/build.mjs
node scripts/regional-relay/build.mjs --check
node tests/relay-data.mjs
node tests/relay-data-rules.mjs
```

`--check`는 파일을 쓰지 않습니다. 별도 추출본으로 검사할 때는 빌더와 자료 검사에 `--source <root>`를 지정합니다. 빌더의 `--output <root>`는 결과 경로만 바꿉니다.

The builder writes the directory and nine province packs. Use `--check` for a read-only comparison, `--source <root>` for another source tree and `--output <root>` to redirect the generated files. The data test checks every label and position against the original tiles, verifies directory and pack counts, and rebuilds in memory. The rule test covers ambiguous areas, reversed axes, directional duplicates, spacing and saved IDs.

## 한계 / Interpretation

- 각 정류장과 시군 기준점이 해당 경계 안에 들어가는지 검사합니다. 경계선과 중첩 구역 등 소속을 확정하기 어려운 위치는 제외합니다. 경계 자료를 단순화하고 정류장 위치를 도로에 맞추는 과정에서 오차가 생길 수 있습니다.
- Every stop and directory reference point must fall in its district polygon. Shared borders and overlaps with no unique assignment are excluded. Simplified boundaries and roadside placement still introduce positional uncertainty. A straight line between stops need not stay within the district.
- 경유지는 서로 220 m를 초과해 떨어져 있습니다. 한 구간은 4.8 km 이하, 두 구간 합은 7.6 km 이하입니다. 섬과 해안에서는 실제 이동에 다리나 배가 필요할 수 있습니다. 직선거리는 도로 길이나 이동 시간이 아닙니다.
- Spacing is checked on both the game plane and a spherical Earth. Leg and journey limits use straight-line distances. Coastlines and islands can require a bridge or ferry. These are destinations, not road directions.
- 저장 ID는 기준점 ID와 정류장 이름-좌표-순서에서 정합니다. 번역이나 목록 순서 변경은 ID에 영향을 주지 않습니다.
- Saved identifiers include the district key and a digest of the ordered Korean labels and coordinates. Reordering a list or fixing an English label preserves the ID. Changing an itinerary gives it a new ID.

## 외곽 배송과 저장 기록 / Outlying deliveries and saves

기존 배달 코스를 먼저 배치하고, 이미 선택된 지점에서 2.6km 이상 떨어진 후보로 추가 코스를 만듭니다. 코스가 적은 시군부터 한 번에 한 코스씩 최대 네 차례 보강합니다. 기존 코스가 90개 이상인 도는 추가하지 않습니다.

도로 보정 전 개발판 c07540f2436의 정류장 원본 좌표는 같은 정류장으로 이어지는 저장 기록을 유지하는 데만 씁니다. `stop-origins.json`은 위 정류장 자료에서 추출한 ODbL 자료입니다. 행정구역과 이름이 같고 원본에서 60m 이내인 경우에만 ID 계산에 사용합니다. 게임 내 좌표는 최신 타일을 따릅니다.

After the initial allocation, each round prioritizes districts with fewer routes. Extra stops must be at least 2.6 km from previously allocated stops. Expansion ends after four rounds or at 90 routes in a province. Existing larger packs remain intact.

The offline ID builder uses ODbL stop coordinates from c07540f2436 for small road corrections. Only matching district IDs and Korean names within 60 metres of the recorded position qualify. These original positions never enter the client.
