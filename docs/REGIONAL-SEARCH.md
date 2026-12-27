# Regional explorer

## English

Open place search with /, clear the input, then choose Explore regions under the nationwide shortcuts. Pick a category to browse near the player, or enter the beginning of a Korean or romanized name to search across categories. Use the ordinary preview or destination picker to travel. Browsing does not move the player. Back returns to ordinary search.

These are map references outside the Seoul focus area. They do not establish a building entrance, route, operating status, medical service or safe landing site. Nearby ranking uses distance in the game plane. Some offshore or border locations may be missing. A broad prefix can return a partial set. Enter more letters to narrow it.

### Districts and nearby stops

Choose Browse by district, then province, district and category. The counts are catalog entries, not a census. The [district labels](REGIONAL-AREAS.md) are estimates based on administrative polygons. Ambiguous or offshore positions remain searchable by name and proximity without a district.

From any list of places, choose Explore nearby and select a starting point. Add up to four more places. The 2, 10 and 30 km filters use straight-line distances, not walking directions or bus schedules. The temporary list is discarded on closing search. No GPS or travel history is needed.

### Sources and limits

- [Public toilets](https://www.data.go.kr/data/15012892/standard.do) and [fishing sites](https://www.data.go.kr/data/15021144/standard.do) use Ministry of the Interior and Safety national standard tables with unrestricted use. Both extracts date from 2017 through 2020. The year range is part of the category in search, trip planning and previews. The points do not establish current opening, access or fishing rights. The filters exclude temporary and privately opened toilets and indoor fishing businesses.
- [Korea Heritage Service sites](../data/heritage/README.md) reuse outdoor marker coordinates from the game's 16 km tiles. The importer excludes unassigned markers and nearby names already covered by the culture layer. The search does not load monuments or protected tree models.
- Rail station names and coordinates come from the Korail timetable via korean-train-stats (CC BY 4.0), as credited in [the data register](../LICENSE-DATA.md). The importer ignores neighbours, track geometry and buildings. Search does not report live arrivals.

- National public data standards on data.go.kr, unrestricted use as indicated on each file page. [Libraries](https://www.data.go.kr/data/15013109/fileData.do), [rural experiences](https://www.data.go.kr/data/15013113/fileData.do), [recreation forests](https://www.data.go.kr/data/15013111/fileData.do), [tourist information](https://www.data.go.kr/data/15013112/fileData.do), [traditional markets](https://www.data.go.kr/data/15012894/fileData.do) and [designated attractions](https://www.data.go.kr/data/15021141/fileData.do). Reporting dates vary. A tourist area's marker can be its centre. The offline extracts omit contact information.

- [Korea Institute of Educational Facility Safety, school locations, 2026-09-20](https://www.data.go.kr/data/15159184/fileData.do). Unrestricted use as listed by the portal. The importer keeps only the name and coordinates of operating schools outside the Seoul education office. Identical names at identical coordinates are merged.
- [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing), CC0. The two snapshots preserve the queries, entity IDs and class IDs. Direct classes and Korean labels only. Conflicting coordinates and a conservative Seoul rectangle are excluded. A mountain or island marker may be a centroid.
- Small Enterprise and Market Service business directory, September 2026, via existing SKRB signs. Categories inferred from sign text and industry codes can be wrong. Positions are estimated.
- MOLIT national bus stop positions (2026-11-09), Korea Transportation Safety Authority (2026-07-16) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Overture (2026-11-18.0, ODbL 1.0). See scripts/build-korea-bus-stops.mjs. The bus layer retains modeled roadside shelters and merges same-name pairs within 60 m. The derived bus database remains available under ODbL 1.0.

### Build and verification

Run `node scripts/regional-services/build.mjs` offline from the repository root. The command replaces the generated catalog and removes obsolete hash-named pages from public/korea/regional-pages. Commit the catalog and pages together. The optional source refresh commands contact public services. Review snapshot changes before rebuilding.

```sh
python scripts/regional-services/import-schools.py --download --check
python -B scripts/regional-services/import-portal.py --download --check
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

### 시군구와 주변 장소

시군구별 찾기에서 시도, 시군구, 종류를 차례로 고릅니다. 숫자는 목록에 등록된 건수입니다. [행정경계로 추정한 지역](REGIONAL-AREAS.md)이 불분명한 장소는 지역명을 비워 두고 이름과 주변 검색으로만 보여 줍니다.

검색 결과에서 주변 둘러보기를 누르고 기준 장소를 선택합니다. 2, 10, 30km 안에서 다음 장소를 골라 최대 다섯 곳까지 담을 수 있습니다. 거리는 게임 속 직선거리입니다. 실제 길이나 운행 여부는 알 수 없습니다. 검색을 닫으면 목록을 지웁니다.

### 출처와 한계

- 행정안전부 공중화장실과 낚시터 표준데이터는 2017년부터 2020년까지의 기록입니다. 현재 개방 여부나 낚시 허용 여부는 알 수 없습니다. 이동식 화장실과 개방화장실, 실내 낚시터는 제외했습니다.
- 국가유산청 목록에서 게임에 이미 반영한 야외 유산의 위치를 사용합니다. 같은 이름의 가까운 문화시설은 중복을 줄였습니다. 기차역은 기존 코레일 시간표의 역 이름과 좌표만 사용합니다. 열차 운행 여부와 도착 시간은 표시하지 않습니다.

- 공공데이터포털 전국 표준데이터의 도서관, 농어촌 체험마을, 휴양림, 관광안내소, 전통시장과 관광지 자료를 사용합니다. 이용허락범위 제한 없음. 각 원본 링크는 위 영문 출처에 있습니다. 자료 기준일은 지역마다 다릅니다. 관광지 대표 좌표는 입구에서 떨어진 구역 중심일 수 있습니다. 연락처는 저장하지 않습니다.

- [한국교육시설안전원 초중등학교위치 20260920](https://www.data.go.kr/data/15159184/fileData.do), 이용허락범위 제한 없음. 서울교육청을 제외한 운영 학교의 이름과 좌표만 사용합니다. 이름과 좌표가 모두 같으면 한 곳으로 묶습니다.
- 위키데이터 구조화 자료는 CC0입니다. 원본 질의와 항목 번호, 분류 번호를 보존합니다. 한국어 이름과 직접 분류가 있어야 하며 좌표가 충돌하거나 서울을 둘러싼 사각형 안에 있으면 제외합니다. 산이나 섬의 중심점일 수 있습니다.
- 소상공인시장진흥공단 2026년 9월 상가 자료를 반영한 게임 간판을 이용합니다. 이름과 업종 코드로 추정한 분류와 간판 위치는 실제와 다를 수 있습니다.
- 국토교통부 전국 버스정류장 위치정보, 한국교통안전공단 버스정류장정보, Overture를 통한 OpenStreetMap 기여자 자료를 이용합니다. 날짜와 이용 조건은 위 출처 목록에 있습니다. 게임 도로에 맞춘 정류장을 사용하며 60m 안에 있는 같은 이름의 정류장은 하나로 묶습니다. 정류장 파생 데이터베이스는 ODbL 1.0입니다.

### 생성과 확인

위 명령 중 build.mjs를 옵션 없이 실행하면 저장된 자료로 목록을 다시 만듭니다. 더 이상 참조하지 않는 해시 이름의 페이지는 정리합니다. 목록과 페이지를 함께 반영합니다. 원본 갱신 명령은 외부에 접속합니다. 변경 내역을 검토한 뒤 다시 생성합니다.

게임 시작 시 지역 탐색 자료를 읽지 않습니다. 조회할 때 목록 하나와 각각 32 KiB 이하인 페이지를 최대 세 개까지 순서대로 읽습니다. 시군구 탐색에서는 선택한 시도 목록도 한 번 받아 재사용합니다. 페이지당 640곳, 표시 결과는 14곳까지입니다. 일반 검색 목록에는 추가하지 않습니다. 화면을 닫거나 모드를 바꾸면 진행 중인 요청을 취소합니다. 용량 제한은 압축을 푼 데이터 기준입니다. 전체 메모리 사용량은 기기마다 다릅니다. 브라우저 시험은 휴대폰 화면 크기의 Chromium과 모의 지도를 사용합니다.
