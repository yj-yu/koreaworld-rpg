# Regional explorer

## English

Open place search with /, clear the input, then choose Explore regions under the nationwide shortcuts. Pick a category to browse near the player, or enter the beginning of a Korean or romanized name to search across categories. Use the ordinary preview or destination picker to travel. Browsing does not move the player. Back returns to ordinary search.

These are map references outside the Seoul focus area. They do not establish a building entrance, route, operating status, medical service or safe landing site. Nearby ranking uses distance in the game plane. Some offshore or border locations may be missing. A broad prefix can return a partial set. Enter more letters to narrow it.

### Search by Korean initials

In Explore regions, try ㄷㄷㅂㅁㄱ for 독도박물관 or 울릉군 / ㄷㄷㅂㅁㄱ to restrict the search to Ulleung. Type the initial consonants of the Korean syllables in order. Spaces between consonants are optional. Digits and Latin text in names are skipped. A short prefix may show only part of the results. Add consonants to narrow it.

The compiler builds a separate initial directory from the same destinations. The browser requests it only for consonant searches, in place of the usual catalog. The directory and each result page are capped at 32 KiB each. The three-page limit still applies.

### Local sports and community venues

The [national cultural festival register](https://www.data.go.kr/data/15013104/standard.do) also identifies public parks, sports grounds and cultural halls. We use the venue coordinates as reference points only. They do not identify gates or confirm current events. Check the address district against SGIS, inspect nearby names in the atlas and regional search, and exclude private sites, ambiguous names, multi-site listings and points on water before adding a reviewed match. The importer keeps only matches from 2023 to 2026 by normalized name, rounded location and district, then selects the latest listing. No organizer, contact or event description is retained.

Run `python -B scripts/regional-services/import-festival-venues.py --download --check` to verify the [terms](https://www.data.go.kr/data/15013104/fileData.do) and snapshot. To refresh after review, omit `--check`, rebuild the regional pages and run `python -B tests/festival-venues-import.py` and `node --test tests/regional-*.test.mjs`.

Search for a venue such as 남해스포츠파크 or narrow the results with 남해군 체육시설 and 남해군 문화시설. The [public facilities register](https://www.data.go.kr/data/15013117/standard.do) covers spaces managed by local governments and other public bodies. A result marks the parent site and does not establish opening times, admission or reservations. The source includes historical records from 2017 onward.

Refresh with `python scripts/regional-services/import-portal.py --download --venues` before running the usual build. The [license](https://www.data.go.kr/data/15013117/fileData.do) is checked on each download. The extract omits room names, contact details and fees. We retain named venues with a district match and exclude ambiguous labels, duplicate sites and water or missing samples on the [ESA WorldCover game grid](../scripts/lib/korea-landcover.mjs).

### Island arrivals

A water label means the game puts the map pin on water. When a separate walking start is available, the result shows the distance. Only walking travel uses this offset. The preview, coordinates for sharing and saved pin stay at the Wikidata point. These estimates describe game terrain and say nothing about real access or landing permission.

### Districts and nearby stops

To narrow a place name, enter the full district and name (경북 울릉군 독도박물관), or separate a region and prefix with a slash (Ulleung / Dokdo). A slash searches only assigned places in matching districts. For a short region name without a slash, ordinary name matches take priority. The two lookups share a three-page limit.

Type a region and a service separated by a space, for example “Gangwon pharmacy” or “Busan park”. If several places share a name, choose the area above the results. “Goseong pharmacy” offers both Gangwon and Gyeongnam. Results are ranked from the current game position and may be partial. Only places with a district assignment qualify.


Choose Browse by district, then province, district and category. The counts are catalog entries, not a census. The [district labels](REGIONAL-AREAS.md) are estimates based on administrative polygons. Ambiguous or offshore positions remain searchable by name and proximity without a district.

From any list of places, choose Explore nearby and select a starting point. Add up to four more places. The 2, 10 and 30 km filters use straight-line distances, not walking directions or bus schedules. Closing search discards the draft. Choose **Pin for this session** to keep one itinerary of up to five stops in memory. Reopen search with an empty query and choose **Pinned itinerary** to resume after travelling. No GPS or travel history is needed.

To add a distant stop, search for it in Explore regions, choose Explore nearby, then Add to pinned itinerary. Editing lets you move or remove a stop, reverse the draft, or shorten the sum of straight-line distances while preserving both endpoints. Apply changes to preview the draft. Replace the pinned itinerary to keep it. Recheck transit connections after reordering. Unpin to discard the saved copy, or reload the game. No itinerary is written to storage.

### Sources and limits

- The park and museum filters combine Wikidata with the public portal's [urban parks](https://www.data.go.kr/data/15012890/standard.do) and [museums and art galleries](https://www.data.go.kr/data/15017323/standard.do). The extracts contain site names and representative coordinates from local reports dated 2019 to 2026. See the portal's [park terms](https://www.data.go.kr/data/15012890/fileData.do) and [museum terms](https://www.data.go.kr/data/15017323/fileData.do). The offline importer checks for unrestricted use. These points do not establish current access, opening times, or specific entrances.
- Preserve existing pins. Suppress a matching museum in the same district, or within 150 m across boundaries. For similar park names use the ordinary 400 m merge radius. This can hide nearby namesakes. Unassigned new points and village gate collisions are skipped.

- Village entrances are game estimates. The [village model](../public/data/country/index.json) groups houses from V-World (KOGL Type 1) and Overture Maps with OpenStreetMap (ODbL). The [national bus stop files](../data/bus/README.md) supply a locality label within 100 m of the modeled entrance. The stop, housing cluster and entrance must agree on the [SGIS township](REGIONAL-AREAS.md). The search skips ambiguous matches, nearby visitor village markers and stops sharing the same spot. A label identifies the nearby locality, without establishing a legal village boundary, a village office or visitor access to private property.

- Township notice boards and farm equipment rental yards use the placement of game objects in [towns.json](../public/data/country/towns.json). These modeled sites draw on Overture Maps places, bus stop names and the game terrain. [SGIS](REGIONAL-AREAS.md) must place the group centre and the individual object in the same township or neighbourhood. Labels describe their location and role in the game. They do not verify a real rental service or government office.
- Additional equipment yards use the [national machinery rental register](https://www.data.go.kr/data/15017325/standard.do) ([unrestricted reuse](https://www.data.go.kr/data/15017325/fileData.do)). The offline extract retains the district, reference date and coordinates only. A record must report equipment and be at most 365 days old on the snapshot date. Keep existing yards first. Find clear road-facing ground less than 100 m from the point, in the same verified township and at least 1 km from another yard. Skip points that would hide an existing lodging or repair sign in search. The machines shown follow the game's seasonal calendar. They do not represent actual stock, access or reservations.

- The [Korea Forest Service register](../data/heritage/README.md) supplies species and village addresses for protected trees. Some records share a map point even across different villages. For example, the register gives the same coordinates for trees in Muhak-ri, Insa-ri and Gukhwa-ri in Ganghwa County. Search labels these positions as estimates. Named natural monuments from the Korea Heritage Service keep their registered titles and separate heritage category.

- [Public toilets](https://www.data.go.kr/data/15012892/standard.do) and [fishing sites](https://www.data.go.kr/data/15021144/standard.do) use Ministry of the Interior and Safety national standard tables with unrestricted use. Both extracts date from 2017 through 2020. The year range is part of the category in search, trip planning and previews. The points do not establish current opening, access or fishing rights. The filters exclude temporary and privately opened toilets and indoor fishing businesses.
- [Korea Heritage Service sites](../data/heritage/README.md) use outdoor marker coordinates from the game's 16 km tiles and registered positions from the KHS extract where a hand-built model suppresses a marker. Proximity to a model does not establish that it is the same building. The importer excludes unassigned markers and nearby names already covered by the culture layer. The search does not load monuments or protected tree models.
- Rail station names and coordinates come from the Korail timetable via korean-train-stats (CC BY 4.0), as credited in [the data register](../LICENSE-DATA.md). The importer ignores neighbours, track geometry and buildings. Search does not report live arrivals.

- National public data standards on data.go.kr, unrestricted use as indicated on each file page. [Libraries](https://www.data.go.kr/data/15013109/fileData.do), [rural experiences](https://www.data.go.kr/data/15013113/fileData.do), [recreation forests](https://www.data.go.kr/data/15013111/fileData.do), [tourist information](https://www.data.go.kr/data/15013112/fileData.do), [traditional markets](https://www.data.go.kr/data/15012894/fileData.do) and [designated attractions](https://www.data.go.kr/data/15021141/fileData.do). Reporting dates vary. A tourist area's marker can be its centre. The offline extracts omit contact information.

- For Boseoksa in Geumsan, the [municipal temple directory](https://geumsan.go.kr/site/tour/html/sub04/040205.html?mng_no=b630f85c89ba7fced024fe7f21f0668d&mode=V) and the county's 2026-07-07 tourism record agree on the site at 30 Boseoksa 1-gil, Nam-myeon. The search build pairs [Q12598374](https://www.wikidata.org/wiki/Q12598374) with the temple's own entry in the [attractions register](https://www.data.go.kr/data/15021141/standard.do). Its reference point lies about 44 game metres from the main hall, compared with 8.59 km for the previous pin. It does not identify an entrance. Both categories retain the destination. General name searches show one temple result and keep the ginkgo tree separate. Existing saved coordinates stay unchanged.
- The [Korea Heritage Service register](../data/heritage/README.md) supplies the existing reference points for Buseoksa in Seosan (31/195/34), Gyerim in Gyeongju (13/19/37) and the Joyang-dong site in Sokcho (13/376/51). The search build matches these to Wikidata Q11558548, Q491088 and Q54974128 by reviewed ID, title and district. These are site coordinates, not gates. The Yeongju temple of the same name is unchanged. Both categories retain each site, while name searches show it once.
- Suhyeonsa in Boryeong (31/142/34) houses memorial tablets, as recorded by the [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0037142). Keep the registered monument and omit the conflicting Buddhist temple pin Q12603359. No register text or images are included.

- [Korea Institute of Educational Facility Safety, school locations, 2026-09-20](https://www.data.go.kr/data/15159184/fileData.do). Unrestricted use as listed by the portal. The importer keeps only the name and coordinates of operating schools outside the Seoul education office. Identical names at identical coordinates are merged.
- [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing), CC0. The two snapshots preserve the queries, entity IDs and class IDs. Direct classes and Korean labels only. Conflicting coordinates and a conservative Seoul rectangle are excluded. A mountain or island marker may be a centroid.
- Small Enterprise and Market Service business directory, September 2026, via existing SKRB signs. Categories inferred from sign text and industry codes can be wrong. Positions are estimated.
- For guesthouse and auto repair signs, try `민박` and `카센터` after a district name. The SEMAS lodging and service filters accept named signs ending in 민박, 카센터, 카센타 or 자동차공업사. They use the same township, terrain and spacing checks as groceries. Points are approximate signs. They do not establish a current business, an entrance, vacancy, booking or vehicle repair.
- A full Korean district suffix can touch the category, as in `완도군버스정류장`. A single unambiguous district opens directly. If a real name also matches, the index preserves those results and waits for a district selection before loading its pages.
- Search for rural grocery signs by name or district, for example `신안군 슈퍼` or `Ongjin grocery`. Only named SEMAS retail signs ending in 슈퍼, 수퍼 or their 마켓 and 마켙 forms qualify. Mixed labels such as cafés and guesthouses are omitted. Both the source point and the rounded pin must be in the same 읍 or 면, with no water or missing ground at the four surrounding terrain vertices. We skip pins within 15 m of another indexed destination and spelling variants of the same name within 80 m. A sign does not confirm an operating store.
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

### 초성으로 찾기

지역 탐색에서 ㄷㄷㅂㅁㄱ을 입력하면 독도박물관을 찾을 수 있습니다. 울릉군 안에서만 찾으려면 ‘울릉군 / ㄷㄷㅂㅁㄱ’처럼 입력하세요. 이름에서 숫자와 영문을 건너뛰고 한글 음절의 초성만 차례로 입력합니다. 초성 사이에 공백을 넣어도 됩니다. 결과가 일부만 보이면 초성을 더 입력하세요.

초성 검색에는 기존 장소 목록에서 생성한 전용 색인만 사용합니다. 색인과 개별 결과 페이지의 상한은 각각 32 KiB이고 결과는 최대 세 페이지까지 읽습니다.

### 생활체육시설과 주민문화시설

[전국문화축제표준데이터](https://www.data.go.kr/data/15013104/standard.do)에서 2023~2026년 개최 장소로 등록된 공원, 체육시설, 문화시설도 찾을 수 있습니다. 주소와 행정구역 경계, 주변의 기존 지명, 지형을 대조해 한 곳으로 특정할 수 있는 장소만 추가했습니다. 좌표는 개최지의 참고 위치이며 출입구나 현재 행사 일정을 뜻하지 않습니다. [이용 조건](https://www.data.go.kr/data/15013104/fileData.do)과 원본 일치 여부는 `python -B scripts/regional-services/import-festival-venues.py --download --check`로 확인합니다.

이름으로 찾으려면 남해스포츠파크를, 지역과 종류로 찾으려면 남해군 체육시설 또는 남해군 문화시설을 입력합니다. [전국공공시설개방정보](https://www.data.go.kr/data/15013117/standard.do)의 개방장소명을 사용합니다. 같은 건물의 방마다 표시하지 않고 장소를 하나로 묶습니다. 2017년 이후 자료로 현재 운영 여부, 요금, 예약 가능 여부는 확인할 수 없습니다. 대표 위치가 겹치거나 경계와 지형이 불분명한 곳은 제외합니다.

### 섬 도착 위치

게임 지형에서 대표 좌표가 수면이면 검색 결과에 표시합니다. 보행 후보가 확인된 곳은 이동 거리를 표시하고 걷기 모드에서만 그만큼 옮겨 도착합니다. 미리보기, 공유 좌표와 최근 기록의 대표 위치는 위키데이터 좌표를 유지합니다. 실제 상륙 가능 여부는 판단하지 않습니다.

### 물가의 도보 도착점

‘가학선착장’처럼 게임 속 수면에 표시되는 일부 공원, 시설, 국가유산도 걷기 모드에서는 인근 육지에 도착합니다. 검색 결과에 이동 거리가 표시됩니다. 원래 핀은 지도와 공유 링크, 비행에 그대로 쓰입니다. 영업 여부나 실제 현장의 출입 가능성은 판단하지 않습니다.

위치 자료를 갱신할 때는 다음 순서로 확인합니다.

1. `node scripts/regional-services/shore-starts.mjs`로 현재 공간 색인의 후보를 검사합니다. 원본 핀이 바뀌어 색인 생성이 막히면 `data/places/shore-starts.json`을 임시로 빈 배열로 두고 `node scripts/regional-services/build.mjs`로 새 핀을 먼저 반영합니다.
2. 게임에서 수면인 원본 핀과 같은 시군구의 50m 이내 격자를 검사합니다. 다른 강둑과 구별하기 어렵거나 다리,건물과 겹치는 후보는 제외합니다. 실제 보행 경로 탐색으로 12m 이상 걸어 나갈 수 있는 경우만 사용합니다.
3. `node scripts/regional-services/build.mjs`로 한글, 로마자, 초성, 주변 장소 색인을 함께 빌드합니다. 여섯 번째 값의 `shore`는 원래 핀에서의 x, z 차이입니다. 별도 도착점 파일을 휴대폰에서 내려받지 않습니다.
4. `node scripts/regional-services/shore-starts.mjs --check`와 `node scripts/regional-services/build.mjs --check`로 재현성을 확인합니다.

### 시군구와 주변 장소

‘경북 울릉군 독도박물관’처럼 전체 지역명과 장소명을 입력하세요. ‘울릉/독도’처럼 지역과 이름 앞부분을 나누면 해당 지역으로 분류된 장소만 검색합니다. 줄인 지역명에 빗금을 쓰지 않으면 장소명 일치를 먼저 확인합니다. 두 검색을 합쳐 최대 세 페이지를 읽습니다.

지역과 시설 종류를 띄어 쓰면 도 전체에서도 찾을 수 있습니다. ‘강원 약국’이나 ‘부산 공원’을 입력해 보세요. ‘고성 약국’처럼 같은 이름이 여러 곳에 있으면 결과 위에서 강원 고성군과 경남 고성군 중 한 곳을 고릅니다. 행정구역이 확인된 장소만 현재 게임 위치에서 가까운 순으로 표시하며, 결과가 일부만 나올 수 있습니다.


시군구별 찾기에서 시도, 시군구, 종류를 차례로 고릅니다. 숫자는 목록에 등록된 건수입니다. [행정경계로 추정한 지역](REGIONAL-AREAS.md)이 불분명한 장소는 지역명을 비워 두고 이름과 주변 검색으로만 보여 줍니다.

검색 결과에서 주변 둘러보기를 누르고 기준 장소를 선택합니다. 2, 10, 30km 안에서 다음 장소를 골라 최대 다섯 곳까지 담을 수 있습니다. 거리는 게임 속 직선거리입니다. 실제 길이나 운행 여부는 알 수 없습니다. 검색을 닫으면 임시 목록을 지웁니다. **이번 플레이에 보관**을 누르면 최대 다섯 곳을 담은 일정 하나만 메모리에 남습니다. 이동한 뒤 검색창을 비우고 **보관한 일정**을 누르면 이어서 볼 수 있습니다.

다른 지역을 검색해 ‘주변 둘러보기’에서 ‘보관한 일정에 추가’를 누르면 먼 곳도 넣을 수 있습니다. 일정 편집에서 장소를 옮기거나 빼고, 순서를 뒤집거나 출발지와 도착지를 유지한 채 경유지 직선거리 합을 줄일 수 있습니다. 순서를 적용해 확인한 뒤 보관 일정을 교체하세요. 순서가 바뀌면 교통편은 다시 확인하세요. 보관 해제 또는 게임 새로고침으로 보관 목록을 지울 수 있습니다. 일정 자체는 기기에 저장하지 않습니다.

### 출처와 한계

- 공원과 박물관 검색에는 위키데이터와 공공데이터포털의 [전국도시공원정보](https://www.data.go.kr/data/15012890/standard.do), [전국박물관미술관정보](https://www.data.go.kr/data/15017323/standard.do)를 함께 사용합니다. 2019~2026년 기준의 명칭과 대표 좌표만 보관합니다. 현장 출입구나 현재 운영 여부, 관람 시간은 알 수 없습니다.
- 같은 시군구 또는 150m 안의 동명 박물관은 기존 위치를 우선합니다. 비슷한 이름의 공원은 400m 이내에서 묶기 때문에 가까운 동명 장소가 빠질 수 있습니다. 행정구역이 불확실하거나 기존 마을 어귀와 겹치는 신규 지점은 제외합니다.

- 마을 어귀는 브이월드(공공누리 제1유형), Overture Maps와 OpenStreetMap(ODbL)의 건물로 추정한 [게임 속 마을](../public/data/country/index.json)의 길가 지점입니다. 100 m 이내 [국가 버스 정류장 자료](../data/bus/README.md)의 마을 이름이나 행정리 표기를 사용합니다. 정류장과 주택 무리의 중심, 어귀가 [SGIS 경계](REGIONAL-AREAS.md)에서 같은 읍면에 속해야 합니다. 이름이 모호하거나 기존 체험마을, 정류장 표시와 겹치는 경우는 제외합니다. 해당 이름은 주변 지명을 나타내며 법정리 경계, 마을회관 위치, 사유지 출입 가능 여부는 확인하지 않습니다.

- 읍면 안내판과 농기계 임대소는 Overture Maps 장소 자료, 버스 정류장 이름과 게임 지형으로 배치한 [게임 속 시설](../public/data/country/towns.json)입니다. [SGIS 행정경계](REGIONAL-AREAS.md)에서 시설 무리의 중심과 개별 시설이 같은 읍면동에 속하는 경우에만 표시합니다. 검색 이름은 게임 속 위치와 역할을 설명합니다. 실제 임대 가능 여부나 관공서 위치는 확인되지 않았습니다.
- 추가 임대소는 [전국농기계임대정보표준데이터](https://www.data.go.kr/data/15017325/standard.do)의 [이용허락범위 제한 없음](https://www.data.go.kr/data/15017325/fileData.do)을 확인하고 시군, 자료 기준일, 좌표만 추출합니다. 자료 수집일 기준 365일 이내에 장비 보유 내역을 등록한 지점만 사용합니다. 기존 시설을 유지하고 원래 좌표에서 100m 미만인 같은 읍면의 빈 도로변에 추가합니다. 다른 임대소와는 1km 이상 거리를 둡니다. 기존 민박 또는 정비소 검색 결과를 가리는 지점은 제외합니다. 화면의 농기계는 게임 속 농사철에 맞춰 표시합니다. 실제 보유량이나 대여 가능 여부와는 다를 수 있습니다.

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

## 일정 구간별 직행버스

일정에서 두 장소를 잇는 구간을 선택하면 양쪽 각각 30 km 안에서 환승 없이 이어지는 승하차 지점을 최대 8개 표시합니다. 정류장 중심에서 양 끝 장소까지의 직선거리 합으로 정렬합니다. 차량 운행 거리, 소요 시간, 도보 접근 가능 여부와는 무관합니다. 방향별 정차 순서를 쓰므로 반대편 노선이 자동으로 추가되지 않습니다.

구간을 선택할 때만 정류장 목록과 방향별 연결 파일을 읽고, 선택한 한 쌍의 실제 게임 노선은 출발지 자료 한 쪽에서 다시 확인합니다. 이미 일정에 있는 양 끝 좌표는 그대로 유지합니다. 노선별 추정 승하차 위치를 넣어 5곳을 넘거나 같은 장소를 반복하면 세부 정보만 볼 수 있습니다.

노선 자료 변경 시 `node scripts/coach-guide/build.mjs`로 목록과 연결 파일을 함께 만들고 `node scripts/coach-guide/build.mjs --check`로 배포 자료를 대조합니다.

## 일정 구간별 직행열차

일정의 두 장소에서 각각 30 km 이내에 있는 역을 대상으로 운행 요일에 맞는 직행 연결을 찾습니다. 역까지의 직선거리 합이 짧은 순서로 최대 8개를 제안합니다. 역을 고르면 출발역 시간표를 대조하고 선택한 시각 이후에 출발하는 열차를 도착이 빠른 순서로 보여 줍니다. (+1)은 운행일 다음 날입니다. 시간표는 게임에 수록된 기간의 자료입니다. 접근에 걸리는 시간과 실시간 변경 사항은 반영하지 않습니다.

`node scripts/bake-regional-links.mjs`는 역별 시간표와 함께 `direct.json`을 생성합니다. 매일 운행하는 역 쌍은 1비트씩 저장하고, 일부 요일 운행은 도착역 번호와 운행일 비트마스크를 사용합니다. `--check`로 두 자료를 모두 검증합니다. 시간과 요일 선택은 기기에 읽어 둔 자료를 사용합니다.

## 여객선으로 다음 장소 찾기

‘목포역’ 검색 결과에서 주변 둘러보기를 열고 시작 장소를 고릅니다. ‘주변 여객선으로 다음 장소 찾기’에서 목포항 → 제주항을 선택하면 제주 쪽 선착장에서 2 km 안에 있는 지역 시설을 찾을 수 있습니다. 시설 종류를 고르고 다음 장소를 추가하세요. 이미 두 장소 이상을 고른 일정에서는 ‘구간별 여객선 찾기’에서 구간을 확인하거나 마지막 장소에서 출발할 항로를 찾습니다.

여객선과 크루즈의 시간과 운임은 게임 속 추정치입니다. 거리에는 선착장까지의 실제 접근 경로나 탑승 대기 시간이 반영되지 않습니다. 물 위의 선석 좌표는 거리 계산에만 사용합니다.

## 주변 검색과 버스 환승

주변 검색에서 첫 14건 외에도 이전과 다음으로 페이지를 이동할 수 있습니다. 한 번에 최대 세 개의 장소 파일을 읽고 현재 묶음 안에서 가까운 순으로 표시합니다. 반경만 바꾸면 이미 받은 결과를 다시 사용합니다.

두 시내버스 구간의 가장 가까운 정류장이 서로 멀면 같은 운행 방향에서 중간 장소 주변의 대체 정류장을 노선별로 여섯 곳까지 확인합니다. 환승 정류장 사이의 직선거리는 최대 200 m입니다. 같은 운행 요일이 있어도 시간에 맞춰 갈아탈 수 있는지는 별도로 확인해야 합니다.

## 시내버스와 농어촌버스

구간을 고르면 양 끝에서 각각 1.2 km 이내의 정류장을 찾습니다. 같은 권역의 동일한 노선 ID에서 승차 순번이 하차 순번보다 앞서야 하며, 회차점을 넘어 계속 타는 방안은 제안하지 않습니다. 정류장까지의 직선거리 합이 두 장소 사이의 직선거리보다 짧은 경우만 표시합니다. 노선별로 이 합이 가장 작은 한 쌍을 골라 최대 12개 노선을 안내합니다.

운행 횟수는 노선 전체의 평일, 토요일, 일요일 자료를 사용합니다. 주말 자료가 없으면 게임과 같은 순서로 대체합니다. 표시는 실제 도착 시각이나 정류장 접근 가능 여부를 보장하지 않습니다. 추정 자료에 별표를 붙입니다.

`node scripts/regional-bus-guide/cells.mjs`는 서울을 제외한 8개 권역 버스 타일 목록에서 권역이 겹치는 셀을 포함한 색인을 만듭니다. 타일 목록이 달라지면 다시 만들고 `--check`로 검증합니다. 검색마다 공통 권역의 기존 타일을 최대 4개까지 순차로 읽으며, 타일이나 노선 수 제한에 걸린 경우 일부 결과임을 알립니다.

### 중간 지점 근처에서 한 번 갈아타기

일정에 세 곳 이상을 담고 시내버스와 농어촌버스 찾기에서 연속된 세 장소를 선택합니다. 예를 들어 병동마을, 장흥시외버스터미널, 내동마을을 고르면 터미널 근처에서 내리는 정류장과 다음 차를 타는 정류장을 각각 지도에서 확인할 수 있습니다. 중간 장소는 환승 검색의 중심입니다. 그 장소까지 들르는 일정은 별도로 계획하세요.

두 구간에서 각각 최대 12개 직행 후보를 고릅니다. 노선 번호가 다르고, 공통 운행 요일이 있으며, 갈아타는 두 정류장이 직선거리 200m 이내인 조합을 비교합니다. 출발지에서 첫 정류장까지, 환승 정류장 사이, 마지막 정류장에서 목적지까지의 직선거리 합이 출발지와 목적지 사이의 직선거리보다 짧아야 합니다. 합계가 짧은 순으로 최대 12개를 표시합니다. 운행 시각이나 횡단보도, 실제 보행 경로가 맞는지는 확인하지 않습니다.

환승을 선택한 경우에만 두 구간의 타일을 총 8개까지 순차로 읽습니다. 같은 타일은 한 번 읽어 양쪽에 필요한 정류장만 남깁니다. 상세 화면과 목록을 오갈 때는 추가 요청이 없습니다.
