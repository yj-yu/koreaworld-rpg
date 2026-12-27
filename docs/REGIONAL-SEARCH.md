# Regional explorer

## English

Open place search with /, clear the input, then choose Explore regions under the nationwide shortcuts. Pick a category to browse near the player, or enter the beginning of a Korean or romanized name to search across categories. Use the ordinary preview or destination picker to travel. Browsing does not move the player. Back returns to ordinary search.

These are map references outside the Seoul focus area. They do not establish a building entrance, route, operating status, medical service or safe landing site. Nearby ranking uses distance in the game plane. Some offshore or border locations may be missing. A broad prefix can return a partial set. Enter more letters to narrow it.

### Island arrivals

A water label means the game puts the map pin on water. When a separate walking start is available, the result shows the distance. Only walking travel uses this offset. The preview, coordinates for sharing and saved pin stay at the Wikidata point. These estimates describe game terrain and say nothing about real access or landing permission.

### Districts and nearby stops

Choose Browse by district, then province, district and category. The counts are catalog entries, not a census. The [district labels](REGIONAL-AREAS.md) are estimates based on administrative polygons. Ambiguous or offshore positions remain searchable by name and proximity without a district.

From any list of places, choose Explore nearby and select a starting point. Add up to four more places. The 2, 10 and 30 km filters use straight-line distances, not walking directions or bus schedules. The temporary list is discarded on closing search. No GPS or travel history is needed.

### Sources and limits

- The park and museum filters combine Wikidata with the public portal's [urban parks](https://www.data.go.kr/data/15012890/standard.do) and [museums and art galleries](https://www.data.go.kr/data/15017323/standard.do). The extracts contain site names and representative coordinates from local reports dated 2019 to 2026. See the portal's [park terms](https://www.data.go.kr/data/15012890/fileData.do) and [museum terms](https://www.data.go.kr/data/15017323/fileData.do). The offline importer checks for unrestricted use. These points do not establish current access, opening times, or specific entrances.
- Preserve existing pins. Suppress a matching museum in the same district, or within 150 m across boundaries. For similar park names use the ordinary 400 m merge radius. This can hide nearby namesakes. Unassigned new points and village gate collisions are skipped.

- Village entrances are game estimates. The [village model](../public/data/country/index.json) groups houses from V-World (KOGL Type 1) and Overture Maps with OpenStreetMap (ODbL). The [national bus stop files](../data/bus/README.md) supply a locality label within 100 m of the modeled entrance. The stop, housing cluster and entrance must agree on the [SGIS township](REGIONAL-AREAS.md). The search skips ambiguous matches, nearby visitor village markers and stops sharing the same spot. A label identifies the nearby locality, without establishing a legal village boundary, a village office or visitor access to private property.

- Township notice boards and farm equipment rental yards use the placement of game objects in [towns.json](../public/data/country/towns.json). These modeled sites draw on Overture Maps places, bus stop names and the game terrain. [SGIS](REGIONAL-AREAS.md) must place the group centre and the individual object in the same township or neighbourhood. Labels describe their location and role in the game. They do not verify a real rental service or government office.

- The [Korea Forest Service register](../data/heritage/README.md) supplies species and village addresses for protected trees. Some records share a map point even across different villages. For example, the register gives the same coordinates for trees in Muhak-ri, Insa-ri and Gukhwa-ri in Ganghwa County. Search labels these positions as estimates. Named natural monuments from the Korea Heritage Service keep their registered titles and separate heritage category.

- [Public toilets](https://www.data.go.kr/data/15012892/standard.do) and [fishing sites](https://www.data.go.kr/data/15021144/standard.do) use Ministry of the Interior and Safety national standard tables with unrestricted use. Both extracts date from 2017 through 2020. The year range is part of the category in search, trip planning and previews. The points do not establish current opening, access or fishing rights. The filters exclude temporary and privately opened toilets and indoor fishing businesses.
- [Korea Heritage Service sites](../data/heritage/README.md) use outdoor marker coordinates from the game's 16 km tiles and registered positions from the KHS extract where a hand-built model suppresses a marker. Proximity to a model does not establish that it is the same building. The importer excludes unassigned markers and nearby names already covered by the culture layer. The search does not load monuments or protected tree models.
- Rail station names and coordinates come from the Korail timetable via korean-train-stats (CC BY 4.0), as credited in [the data register](../LICENSE-DATA.md). The importer ignores neighbours, track geometry and buildings. Search does not report live arrivals.

- National public data standards on data.go.kr, unrestricted use as indicated on each file page. [Libraries](https://www.data.go.kr/data/15013109/fileData.do), [rural experiences](https://www.data.go.kr/data/15013113/fileData.do), [recreation forests](https://www.data.go.kr/data/15013111/fileData.do), [tourist information](https://www.data.go.kr/data/15013112/fileData.do), [traditional markets](https://www.data.go.kr/data/15012894/fileData.do) and [designated attractions](https://www.data.go.kr/data/15021141/fileData.do). Reporting dates vary. A tourist area's marker can be its centre. The offline extracts omit contact information.

- [Korea Institute of Educational Facility Safety, school locations, 2026-09-20](https://www.data.go.kr/data/15159184/fileData.do). Unrestricted use as listed by the portal. The importer keeps only the name and coordinates of operating schools outside the Seoul education office. Identical names at identical coordinates are merged.
- [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing), CC0. The two snapshots preserve the queries, entity IDs and class IDs. Direct classes and Korean labels only. Conflicting coordinates and a conservative Seoul rectangle are excluded. A mountain or island marker may be a centroid.
- Small Enterprise and Market Service business directory, September 2026, via existing SKRB signs. Categories inferred from sign text and industry codes can be wrong. Positions are estimated.
- MOLIT national bus stop positions (2026-11-09), Korea Transportation Safety Authority (2026-07-16) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Overture (2026-11-18.0, ODbL 1.0). Confirmed stop sequences from Pyeongchang, Sejong, Miryang and Yangsan fill gaps of at least 60 m in both the original and snapped positions. See scripts/build-korea-bus-stops.mjs. The bus layer retains modeled roadside shelters and merges same-name pairs within 60 m. The derived bus database remains available under ODbL 1.0.

### Build and verification

After changing terrain, island sources or walking rules, regenerate the island snapshot from a full checkout with prepared shaders and Python 3.10+ with Shapely 2.x. Use a temporary path outside the repository for the large audit file.

```sh
node scripts/regional-services/audit-island-walks.mjs ../island-audit.json 120
python scripts/regional-services/island_components.py ../island-audit.json data/places/island-starts.json
node scripts/regional-services/build.mjs
python tests/regional-island-components.py
node --test tests/regional-island-starts.test.mjs tests/regional-browser.mjs
```

The offline check tries a 12 m walk on game terrain within 120 m of the pin. It excludes ambiguous or shared SGIS polygons, holes and large components, using ESA WorldCover cells to reject continuous land extending outside the polygon. A zero in the snapshot marks water without a selected start. A pair gives the x and z displacement in game metres. Dynamic obstacles can still affect arrival.

Run `node scripts/regional-services/build.mjs` offline from the repository root. The command replaces the generated catalog and removes obsolete hash-named pages from public/korea/regional-pages. Commit the catalog and pages together. The optional source refresh commands contact public services. Review snapshot changes before rebuilding.

```sh
python scripts/regional-services/import-schools.py --download --check
python -B scripts/regional-services/import-portal.py --download --check
python -B scripts/regional-services/import-portal.py --download --leisure --check
python -B scripts/regional-services/import-attractions.py --download --check
python -B scripts/regional-services/import-restrooms.py --download --check
python -B scripts/regional-services/import-fishing.py --download --check
node scripts/regional-services/import-areas.mjs --download --check
node scripts/regional-services/nature.mjs
node scripts/regional-services/culture.mjs
node scripts/regional-services/build.mjs --check
node --test tests/regional-*.test.mjs
node scripts/regional-services/audit-areas.mjs --check-boundaries
node scripts/regional-services/audit-school-pages.mjs --all
node tests/regional/regional-interactions.mjs
node tests/regional-browser.mjs
node tests/regional/regional-mobile-bench.mjs
```

The browser test uses Chromium with a phone viewport and a stub map. It does not measure a physical phone. The game does not load the explorer at boot. A lookup reads one catalog and up to three 32 KiB place pages sequentially. District mode also reads one small province directory and reuses it while browsing that province. A page contains at most 640 points. The search manager retains at most 14 result rows and never appends the nationwide database to its regular pool. Switching modes or closing cancels pending work. The byte ceilings describe decoded payloads, not total JS heap.

## 한국어

/ 키로 장소 검색을 열고 입력을 비운 다음 전국 바로가기에서 지역 탐색을 누릅니다. 종류를 고르면 게임 속 현재 위치 주변을 보여 줍니다. 한글 이름이나 로마자 표기의 첫 부분을 입력하면 종류와 관계없이 전국을 찾습니다. 목록만 둘러볼 때는 캐릭터가 움직이지 않습니다. 기존 미리보기나 목적지 선택을 통해 이동합니다. 뒤로를 누르면 일반 검색으로 돌아갑니다.

서울 밖을 중심으로 모은 지도상의 대표 위치입니다. 건물 입구, 교통편, 영업 여부, 의료 서비스나 안전한 착륙 지점을 보장하지 않습니다. 거리는 게임 평면 좌표로 계산합니다. 섬과 접경 지역 일부가 빠질 수 있습니다. 검색 결과가 일부만 나올 때는 이름을 더 길게 입력합니다.

### 섬 도착 위치

게임 지형에서 대표 좌표가 수면이면 검색 결과에 표시합니다. 보행 후보가 확인된 곳은 이동 거리를 표시하고 걷기 모드에서만 그만큼 옮겨 도착합니다. 미리보기, 공유 좌표와 최근 기록의 대표 위치는 위키데이터 좌표를 유지합니다. 실제 상륙 가능 여부는 판단하지 않습니다.

### 시군구와 주변 장소

시군구별 찾기에서 시도, 시군구, 종류를 차례로 고릅니다. 숫자는 목록에 등록된 건수입니다. [행정경계로 추정한 지역](REGIONAL-AREAS.md)이 불분명한 장소는 지역명을 비워 두고 이름과 주변 검색으로만 보여 줍니다.

검색 결과에서 주변 둘러보기를 누르고 기준 장소를 선택합니다. 2, 10, 30km 안에서 다음 장소를 골라 최대 다섯 곳까지 담을 수 있습니다. 거리는 게임 속 직선거리입니다. 실제 길이나 운행 여부는 알 수 없습니다. 검색을 닫으면 목록을 지웁니다.

### 출처와 한계

- 공원과 박물관 검색에는 위키데이터와 공공데이터포털의 [전국도시공원정보](https://www.data.go.kr/data/15012890/standard.do), [전국박물관미술관정보](https://www.data.go.kr/data/15017323/standard.do)를 함께 사용합니다. 2019~2026년 기준의 명칭과 대표 좌표만 보관합니다. 현장 출입구나 현재 운영 여부, 관람 시간은 알 수 없습니다.
- 같은 시군구 또는 150m 안의 동명 박물관은 기존 위치를 우선합니다. 비슷한 이름의 공원은 400m 이내에서 묶기 때문에 가까운 동명 장소가 빠질 수 있습니다. 행정구역이 불확실하거나 기존 마을 어귀와 겹치는 신규 지점은 제외합니다.

- 마을 어귀는 브이월드(공공누리 제1유형), Overture Maps와 OpenStreetMap(ODbL)의 건물로 추정한 [게임 속 마을](../public/data/country/index.json)의 길가 지점입니다. 100 m 이내 [국가 버스 정류장 자료](../data/bus/README.md)의 마을 이름이나 행정리 표기를 사용합니다. 정류장과 주택 무리의 중심, 어귀가 [SGIS 경계](REGIONAL-AREAS.md)에서 같은 읍면에 속해야 합니다. 이름이 모호하거나 기존 체험마을, 정류장 표시와 겹치는 경우는 제외합니다. 해당 이름은 주변 지명을 나타내며 법정리 경계, 마을회관 위치, 사유지 출입 가능 여부는 확인하지 않습니다.

- 읍면 안내판과 농기계 임대소는 Overture Maps 장소 자료, 버스 정류장 이름과 게임 지형으로 배치한 [게임 속 시설](../public/data/country/towns.json)입니다. [SGIS 행정경계](REGIONAL-AREAS.md)에서 시설 무리의 중심과 개별 시설이 같은 읍면동에 속하는 경우에만 표시합니다. 검색 이름은 게임 속 위치와 역할을 설명합니다. 실제 임대 가능 여부나 관공서 위치는 확인되지 않았습니다.

- [산림청 보호수 자료](../data/heritage/README.md)의 수종과 마을 주소를 사용합니다. 서로 다른 마을의 기록에 같은 좌표가 쓰인 경우가 있습니다. 강화군 교동면 무학리, 인사리와 강화읍 국화리의 일부 나무가 한 지점에 기록된 사례가 있어 보호수 검색 결과에는 추정 위치라고 표시합니다. 국가유산청에 등록된 천연기념물은 등록 명칭과 국가유산 분류를 유지합니다.

- 행정안전부 공중화장실과 낚시터 표준데이터는 2017년부터 2020년까지의 기록입니다. 현재 개방 여부나 낚시 허용 여부는 알 수 없습니다. 이동식 화장실과 개방화장실, 실내 낚시터는 제외했습니다.
- 국가유산청의 야외 유산 좌표를 사용합니다. 전용 모델 근처에서 표시가 생략된 유산도 등록 좌표로 찾을 수 있습니다. 가까운 모델이 같은 건물이라는 뜻은 아닙니다. 같은 이름의 가까운 문화시설은 중복을 줄였습니다. 기차역은 기존 코레일 시간표의 역 이름과 좌표만 사용합니다. 열차 운행 여부와 도착 시간은 표시하지 않습니다.

- 공공데이터포털 전국 표준데이터의 도서관, 농어촌 체험마을, 휴양림, 관광안내소, 전통시장과 관광지 자료를 사용합니다. 이용허락범위 제한 없음. 각 원본 링크는 위 영문 출처에 있습니다. 자료 기준일은 지역마다 다릅니다. 관광지 대표 좌표는 입구에서 떨어진 구역 중심일 수 있습니다. 연락처는 저장하지 않습니다.

- [한국교육시설안전원 초중등학교위치 20260920](https://www.data.go.kr/data/15159184/fileData.do), 이용허락범위 제한 없음. 서울교육청을 제외한 운영 학교의 이름과 좌표만 사용합니다. 이름과 좌표가 모두 같으면 한 곳으로 묶습니다.
- 위키데이터 구조화 자료는 CC0입니다. 원본 질의와 항목 번호, 분류 번호를 보존합니다. 한국어 이름과 직접 분류가 있어야 하며 좌표가 충돌하거나 서울을 둘러싼 사각형 안에 있으면 제외합니다. 산이나 섬의 중심점일 수 있습니다.
- 소상공인시장진흥공단 2026년 9월 상가 자료를 반영한 게임 간판을 이용합니다. 이름과 업종 코드로 추정한 분류와 간판 위치는 실제와 다를 수 있습니다.
- 주유소 간판은 같은 상가 자료에서 추린 읍면 지역의 소매업 간판입니다. [게임의 주유소 앞마당](../scripts/bake-fuel-stations.mjs) 자료와 50 m 안에서 서로 하나씩 대응하고 동일한 [SGIS 읍면](REGIONAL-AREAS.md)에 속할 때만 간판 위치를 표시합니다. 간판이나 앞마당에서 15 m 안에 다른 목적지가 있거나 간판에서 80 m 안에 주유소나 충전소 이름을 쓴 정류장 등 기존 목적지가 있으면 제외합니다. 앞마당은 게임의 도로와 건물 자료(브이월드, OpenStreetMap과 Overture Maps)를 반영한 추정 배치로, 지형에 따라 보이지 않을 수 있습니다. 영업 여부, 판매 유종과 현장 진입로는 확인하지 않습니다.
- 떡방앗간과 정미소 간판은 [게임의 상가 간판 자료](../scripts/upgrade-korea-signs.mjs)에서 찾습니다. [SGIS 경계](REGIONAL-AREAS.md)로 확인한 읍면에서 상호가 떡방앗간으로 끝나는 음식점 업종 간판과 해당 읍면 이름을 쓴 정미소 소매업 간판만 표시합니다. 다른 목적지에서 15 m 이내에 있거나 80 m 이내에 같은 상호가 있으면 중복 표시하지 않습니다. 간판은 게임 안의 길 찾기 표지이며 실제 영업 여부나 도정 서비스 제공 여부를 확인한 자료가 아닙니다.
- 국토교통부 전국 버스정류장 위치정보, 한국교통안전공단 버스정류장정보, Overture를 통한 OpenStreetMap 기여자 자료를 이용합니다. 날짜와 이용 조건은 위 출처 목록에 있습니다. 평창, 세종, 밀양, 양산에서 노선별 정차 순서가 확인된 곳은 원래 좌표와 도로에 맞춘 좌표 모두 기존 정류장에서 60m 이상 떨어져 있을 때 보완합니다. 게임 도로에 맞춘 정류장을 사용하며 60m 안에 있는 같은 이름의 정류장은 하나로 묶습니다. 정류장 파생 데이터베이스는 ODbL 1.0입니다.

### 생성과 확인

위 명령 중 build.mjs를 옵션 없이 실행하면 저장된 자료로 목록을 다시 만듭니다. 더 이상 참조하지 않는 해시 이름의 페이지는 정리합니다. 목록과 페이지를 함께 반영합니다. 원본 갱신 명령은 외부에 접속합니다. 변경 내역을 검토한 뒤 다시 생성합니다.

게임 시작 시 지역 탐색 자료를 읽지 않습니다. 조회할 때 목록 하나와 각각 32 KiB 이하인 페이지를 최대 세 개까지 순서대로 읽습니다. 시군구 탐색에서는 선택한 시도 목록도 한 번 받아 재사용합니다. 페이지당 640곳, 표시 결과는 14곳까지입니다. 일반 검색 목록에는 추가하지 않습니다. 화면을 닫거나 모드를 바꾸면 진행 중인 요청을 취소합니다. 용량 제한은 압축을 푼 데이터 기준입니다. 전체 메모리 사용량은 기기마다 다릅니다. 브라우저 시험은 휴대폰 화면 크기의 Chromium과 모의 지도를 사용합니다.

## 마을 어귀와 생활시설 검색

버스 정류장에 기록된 마을 이름을 주변의 게임 속 마을 입구와 대조한다. 입구는 추정 위치다. 100m 이내 이름과 읍면 경계를 확인하고 이름이나 위치가 모호한 후보를 제외한다.

버스, 학교, 의원, 약국, 공중화장실의 위치 자료는 지도상 범위와 시군구가 몇 쪽에 걸치는지 함께 고려해 나눈다. 가장 가까운 세 쪽과 다음 쪽의 거리만 기억한다. 네 번째 쪽에 더 가까운 결과가 있을 수 있으면 일부 결과라는 안내를 유지한다.

## Village entrances and local searches

Village labels are estimates for rendered village entrances. The offline join checks named stops within 100 m and township boundaries, and excludes ambiguous matches. It does not identify a legal address or certify a passenger service.

For five large layers, the build compares splits along both axes. The cost combines the area of the two search envelopes, district fragmentation and an imbalance penalty. The 5 km and 20 km envelopes are partitioning heuristics. Other categories and name indexes retain their existing layouts. The client keeps the three nearest boxes and a fourth lower bound for the partial-results notice.

Compare a checkout before this change with the current one using `node scripts/regional-services/audit-local.mjs ../previous .`. The inputs are repository roots with their published catalogs. The report counts decoded place pages separately from the catalog and province directories. Its nearby totals include the village entrances, which are also reported separately. Requests are logical reads before browser caching. The check compares against exhaustive distances for all district queries and any nearby search truncated in either layout. Equidistant alternatives count as equivalent.
