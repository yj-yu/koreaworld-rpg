# Code, Data and 3D Asset License Notice (코드, 지도 데이터 및 3D 에셋 라이선스 안내)

## Source Code: GNU AGPL-3.0-or-later

All source code in KO-OP (`src/`, `scripts/`, `tests/`, `index.html`, `public/**/*.js`, `research/`) is licensed under the **GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)**. See [LICENSE](LICENSE) for the full text.

Under AGPL-3.0 (including Section 13), anyone who modifies KO-OP and distributes it or operates it as a publicly accessible web app or network service must preserve copyright and attribution notices ([NOTICE](NOTICE)) and make the complete corresponding source code of their modified version available under AGPL-3.0.

### Compatibility with Prior MIT Contributions

Revisions of this repository prior to the AGPL-3.0 upgrade were published under the MIT License (`Copyright (c) 2026 Youngjae Yu and SeoulWorld RPG / KO-OP Contributors`). Those prior commits retain their original MIT license notices, and MIT-licensed contributions are combined into this project under `AGPL-3.0-or-later` with full preservation of original copyright attribution.

---

## Geodata, Elevation, Textures and 3D Assets

Geodata, elevation tiles, textures and 3D assets follow their respective open data and open content licenses (documented in full in [docs/ASSETS.md](docs/ASSETS.md)):

- Administrative labels and district estimates for facilities, towns and regional population capacity use [SGIS boundaries](docs/REGIONAL-AREAS.md), KOGL Type 1, adapted by vuski/admdongkor under CC BY 4.0. The polygons are offline inputs only.
  지역 이름을 표시하고 공공시설, 읍면 시설, 인구 수용력의 소속 시군구를 추정할 때 통계청 SGIS 행정경계(공공누리 제1유형)를 vuski/admdongkor가 가공한 자료(CC BY 4.0)를 사용합니다. 경계는 데이터 생성 시에만 사용합니다.
- Regional cycle access / 지역 자전거 이용 환경 ([data.go.kr bicycle storage and rental records / 공공데이터포털 자전거 보관소와 대여소](docs/REGIONAL-CYCLING.md)). Unrestricted use. Historical infrastructure informs estimated path weights.
- Regional explorer / 지역 탐색 ([sources and limits / 자료와 한계](docs/REGIONAL-SEARCH.md)) uses KOIES schools, Wikidata (CC0), SEMAS signs and MOLIT, TS and OpenStreetMap via Overture bus stops (ODbL for the derived bus layer).
- North Korea / 북한 (`public/north/`) uses OSM and Overture (ODbL-1.0), Copernicus DEM, Sentinel, ESA WorldCover and 3D-GloBFP. See [source credits and terms / 자료 출처와 이용 조건](docs/NORTH.md).
- Ground of the first Pangyo Techno Valley / 판교테크노밸리 지형 (`scripts/pangyo-towers/north.json`): levels after the Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Rock peaks of Maisan and Sanbangsan / 마이산과 산방산 (`public/nature/maisan-ground.js`, `sanbang-ground.js`, `public/data/nature/`): heights after the Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Outlines and summits from OpenStreetMap (ODbL-1.0)
- Stream bed at Museom village / 무섬마을 내성천 (`public/nature/museom-ground.js`): river and footbridge lines from OpenStreetMap (ODbL-1.0); width of the water from ESA WorldCover 2021 (CC BY 4.0). Water level and sand heights are estimates
- Seonbichon, Sosuseowon, Sosu Museum and Museom village / 영주 선비촌, 소수서원, 소수박물관, 무섬마을 (`scripts/lib/yeongju-houses.mjs`, `yeongju-ground.json`, `scripts/lib/r4-north/{seonbichon-outer,sosu-yard,sosu-museum,museom-houses}.mjs`, `public/nature/sosu-ground.js`): plans from the building outlines of the game; heights from the Terrarium elevation tiles the game reads. Names, roof kinds and looks were compared by eye with pages of Yeongju City (영주시, www.yeongju.go.kr): the academy and museum pages are KOGL Type 1 (공공누리 제1유형, source: 영주시 소수서원관리사무소); the Seonbichon pages, the tour pages and press photographs carry no such mark. No image is stored. Heights, bays, courts and walls are estimates
- Okgye brook of Seonbichon and halls of Buseoksa / 영주 선비촌 옥계, 부석사 (`scripts/lib/r4-north/{okgye,buseoksa}.mjs`, `public/nature/sosu-ground.js`): line of the brook from OpenStreetMap (ODbL-1.0); plans of the halls from the building outlines of the game; upper pagoda at its registered point (Korea Heritage Service). Compared by eye with the guide leaflet and the aerial panorama of Yeongju City (www.yeongju.go.kr/open_content/tour/page.do?mnu_uid=11915, www.yeongju.go.kr/vr/170620busuk/tour.html) and its photo gallery (KOGL type 1); none of these are stored. Floor areas of the Seonbichon market shops: letting notices 2024-94 to 2024-103 of the Yeongju Culture and Tourism Foundation (www.yctf.or.kr), figures only. Depths, terraces, heights and bays are estimates.
- Yeongju Station footbridge and platform roofs / 영주역 안전연결통로 (`scripts/lib/r4-north/yeongju-link.mjs`): platforms and tracks from OpenStreetMap (ODbL-1.0). Press photographs were compared by eye and are not stored. Heights and exact line are estimates.
- Crags of Wolchulsan, Seoraksan, Palyeongsan, Gayasan, Juwangsan and Woraksan / 월출산, 설악산, 팔영산, 가야산, 주왕산, 월악산 바위 (`public/data/nature/crags-*.json`): contains modified Copernicus Sentinel data 2023 to 2025 (class of bare rock only, no imagery), mapped paths and buildings from OpenStreetMap (ODbL-1.0)
- Summit of Hallasan / 한라산 정상 (`public/nature/halla-ground.js`, `public/data/nature/halla-ground.json`, `hallasan-rock.json`): contains modified Copernicus Sentinel data 2022 to 2025 (class of wood, scrub and open ground only, no imagery); lake, grass and rock outlines and the summit from OpenStreetMap (ODbL-1.0); heights from the Terrarium elevation tiles the game reads. The rock of the walls is sculpted with Blender and is an estimate
- Ulsanbawi of Seoraksan / 설악산 울산바위 (`public/nature/ulsan-ground.js`, `public/data/nature/ulsan-ground.json`, `ulsanbawi-rock.json`): outline of the rock, paths, viewpoints and heights of the three peaks from OpenStreetMap (ODbL-1.0); foot and crest from the Terrarium elevation tiles the game reads. The walls, the clefts between the domes and the joints are sculpted with Blender and are an estimate
- Stone columns of Seoseokdae and Ipseokdae on Mudeungsan / 무등산 서석대와 입석대 (`public/nature/mudeung-ground.js`): cliff lines and bare rock from OpenStreetMap (ODbL-1.0), heights compared with the Copernicus DEM GLO-30 named above
- Summits outside Seoul / 서울 밖 산 정상 (`public/mountains/`, `data/mountains/`): positions of the peak nodes from OpenStreetMap (ODbL-1.0); list, heights and districts from the Korea Forest Service (facts)
- Posted speed limits outside Seoul / 서울 밖 도로 제한속도 (`public/data/regional-speed/`, `data/roads/osm-maxspeed-kr.bin.gz`), © OpenStreetMap contributors (ODbL-1.0)
- Map and Vector Footprint Data (`public/chunks/`, `public/data/`, OpenFreeMap MVT):
  (c) OpenStreetMap contributors (ODbL-1.0) and Overture Maps Foundation (ODbL-1.0)
- Turn restrictions outside Seoul / 서울 밖 회전 금지 (`public/data/regional-turns/`, `data/roads/osm-turns-kr.json.gz`), © OpenStreetMap contributors (ODbL-1.0)
- Stop signs, height bars, parking entrances and speed humps outside Seoul / 서울 밖 정지 표지, 높이 제한 막대, 주차장 입구, 과속방지턱 (`data/road-furniture/`, `public/data/road-furniture/`): © OpenStreetMap contributors (ODbL-1.0), facing and shapes estimated / 방향과 모양은 추정
- Pedestrian protection reminders / 지방 보행자 보호 안내판 (`data/road-furniture/care.json`, KRF2 in `public/data/road-furniture/`): 지방자치단체 [전국노인장애인보호구역표준데이터](https://www.data.go.kr/data/15034532/standard.do), 이용허락범위 제한 없음. Coordinates matched to OpenStreetMap roads (ODbL-1.0). The signs are estimates / 안내판 위치와 외형은 추정. [Method and dates / 기준과 날짜](docs/REGIONAL-CARE.md)
- Municipal mid-block crossings / 지방 일반형 횡단보도 (`data/roads/survey-crosswalks.json.gz`, `public/korea/xw_*.bin`): 지방자치단체 [전국횡단보도표준데이터](https://www.data.go.kr/data/15028201/standard.do), 이용허락범위 제한 없음. Existing road and crossing geometry © OpenStreetMap contributors, ODbL-1.0. [Coverage and fit](docs/MUNICIPAL-CROSSINGS.md)
- Pedestrian overpasses / 지방 보행 육교 (`data/roads/pedestrian-overpasses.json`, `public/data/regional-footways/index.json`): 지방자치단체 [전국육교정보표준데이터](https://www.data.go.kr/data/15025444/standard.do), 이용허락범위 제한 없음. Road fits based on © OpenStreetMap contributors (ODbL-1.0) and ESA WorldCover 2021 (CC BY 4.0). [Assumptions and dates / 추정 범위와 기준일](docs/REGIONAL-OVERPASSES.md)
- Regional trail atlas / 지역 탐방로 자료 (`public/data/trails/`), © OpenStreetMap contributors (ODbL-1.0), Mapzen Terrain Tiles (USGS, NOAA). [Sources and limits / 출처와 범위](docs/TRAIL-ATLAS.md)
- Elevation / DEM (`public/chunks/terrain_*.bin`, `public/data/korea-overview.bin`):
  AWS Terrain Tiles (SRTM / ETOPO1 / GMTED2010 public domain sources)
- Offline elevation estimates in Jeongseon and Danyang / 정선과 단양의 오프라인 고도 추정값 (`public/data/arihills.bin`, `public/data/yangbangsan.bin`). [Sources and terms / 자료 출처와 이용 조건](docs/ASSETS.md). Produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Wind turbines and solar parks (`data/energy/`, `public/data/nature/wind-farms.json`, `public/data/solar/`): Korea Energy Agency (data.go.kr 15085304, no restriction on use)
  and Global Renewables Watch v1.0, Copyright (c) Microsoft Corporation, MIT License
  (https://github.com/microsoft/global-renewables-watch/blob/main/LICENSE; the permission notice printed below for Rocketbox applies in the same words).
  Solar outlines marked 1 in `data/energy/solar-parks.json` come from OpenStreetMap contributors (ODbL-1.0).
  풍력발전기와 태양광 단지 위치: 한국에너지공단 풍력기 위치정보(이용허락범위 제한 없음), Global Renewables Watch(MIT, 일부 외곽선은 OpenStreetMap ODbL).
- Public cemeteries and hot springs outside Seoul / 서울 밖 공원묘지와 온천 (`public/data/country/cemeteries.json`, `springs.json`): bus stop names from data.go.kr (no restriction on use) and OpenStreetMap contributors via Overture Maps (ODbL-1.0); clearings from ESA WorldCover 2021 (CC BY 4.0); outlines of buildings from the regional tiles named here (V-World KOGL Type 1, OpenStreetMap ODbL-1.0); firms from Overture Maps places (CDLA-Permissive-2.0). Grounds and choice of building are estimated
- Arboretums, garden parks and public zoos / 수목원, 국가정원, 공영 동물원 (`data/gardens/`, `public/data/country/gardens.json`): facts from the tourism information of the Korea Tourism Organization (KOGL Type 1), cities, arboretums and press, every row in `data/gardens/README.md`;
  outlines, names, ways and water in `data/gardens/osm.json` from OpenStreetMap contributors (ODbL-1.0) via OpenFreeMap
- Seongbukcheon / 성북천 (`data/seongbukcheon-line.json`, `data/seongbukcheon-footbridges.json`, `public/data/seongbukcheon.json`): stream line, paths and footbridges from OpenStreetMap contributors via Overture Maps (ODbL-1.0); street heights from the NGII HD road map (국토지리정보원 정밀도로지도, KOGL Type 1). Width, banks and depth are estimates. See [docs/SEONGBUKCHEON.md](docs/SEONGBUKCHEON.md)
- Trees along Seongbukcheon / 성북천 가로수 (`public/data/seongbukcheon-trees.json`): species by 50 m cell from 서울시 가로수 위치정보 2026 (서울 열린데이터광장, 공공누리 제1유형). Side and spacing are estimates.
- Recreational forests, camp sites and hot springs / 자연휴양림, 캠핑장, 온천 (`data/retreats/`, `public/data/country/retreats.json`): national standard data of recreational forests
  (data.go.kr 15013111, no restriction on use), tourism information of the Korea Tourism Organization (KOGL Type 1), facts of the Ministry of the Interior and Safety and the Korea Forest Service.
- Traditional making places outside Seoul / 서울 밖 전통 공예와 장, 술의 현장 (`data/workshops/`, `public/data/country/crafts.json`): positions from OpenStreetMap contributors and Overture Maps (ODbL-1.0,
  CDLA-Permissive-2.0) and the tourism information of the Korea Tourism Organization (KOGL Type 1); facts of public halls. Every single spot is estimated
- Heritage sites and protected old trees outside Seoul (`data/heritage/`, `public/data/heritage-kr/`): register of the Korea Heritage Service (open API of www.khs.go.kr: names, classes and positions only)
  and protected trees of the Korea Forest Service (end of 2025) with the positions of the national protected tree data set (data.go.kr, no restriction on use), joined by github.com/cirmax82-beep/boho-finder.
  국가유산 위치: 국가유산청 국가유산 목록 Open API. 보호수: 산림청 보호수 지정현황, 공공데이터포털 전국보호수표준데이터(이용허락범위 제한 없음). 설명글과 사진은 쓰지 않았습니다.
- Regional rail crossings / 지방 철도 건널목 (`data/roads/korail-*.json`, `public/korea/rw_*.json`): 한국철도공사 [철도 건널목 위치정보](https://www.data.go.kr/data/15167060/fileData.do), 2026-01-01, 이용허락범위 제한 없음. Rail and road geometry © OpenStreetMap contributors, ODbL-1.0, via Overture Maps. [Fitting and limitations](docs/REGIONAL-RAIL-GATES.md)
- Regional passenger train times and station list (`data/transit/regional-trains.json`, `public/data/regional-trains.json`, `public/data/small-stations.json`, `public/korea/tt_*.json`, regional connections in `public/korea/rail-links/*.json` and `public/korea/rail-inbound/*.json`): Korail timetable via Mikołaj Kuranowski's GTFS feed
- Estimated platforms and station buildings of regional stations (rows marked 1 in `public/korea/rw_*.json`, `data/transit/station-buildings.json`): laid beside tracks of OpenStreetMap contributors via Overture Maps, ODbL-1.0
  (https://github.com/MKuranowski/KorailGTFS) and korean-train-stats (https://github.com/Bttlbmb/korean-train-stats), CC BY 4.0, reduced and re-cut into tiles. The routes follow
  OpenStreetMap tracks (`data/transit/korea-rail-tracks.json`, (c) OpenStreetMap contributors, ODbL-1.0).
- Water works, sewage works, concrete plants and rice mills outside Seoul (`public/data/country/works.json`): names and rough places from the national bus stops (Korea Transportation Safety Authority, data.go.kr, no restriction on use) and OpenStreetMap via Overture Maps (ODbL-1.0); the ground beside a stop from OpenStreetMap and V-World building tiles and ESA WorldCover 2021 (CC BY 4.0). Which yard or building it is, is estimated
- Ends of village bus lines and bus depots outside Seoul (`public/data/country/termini.json`, `public/data/turn-veh/`, `public/data/depot-veh-3/`): names and rough places from the national bus stops (Korea Transportation Safety Authority, data.go.kr, no restriction on use) and OpenStreetMap via Overture Maps (ODbL-1.0); the ground beside a stop from OpenStreetMap and V-World building tiles, ESA WorldCover 2021 (CC BY 4.0) and Sentinel-2 ground classes. Which ground it is, sizes, layout and the buses there are estimated
- Small monuments, old houses and mineral springs by the roads outside Seoul (`public/data/country/relics.json`): kinds and rough places from the names of the national bus stops (Korea Transportation Safety Authority, data.go.kr, no restriction on use) and OpenStreetMap via Overture Maps (ODbL-1.0); the ground beside a stop from OpenStreetMap and V-World building tiles and ESA WorldCover 2021 (CC BY 4.0). Exact ground, form and size are estimated
- Logistics halls, stores, auction halls, cattle markets, scrap yards and lorry parks outside Seoul (`public/data/country/freight.json`): rough places from the national bus stops (Korea Transportation Safety Authority, data.go.kr, no restriction on use) and OpenStreetMap via Overture Maps (ODbL-1.0); buildings and ground from OpenStreetMap and V-World building tiles and ESA WorldCover 2021 (CC BY 4.0). Which building or yard it is and the days of the cattle markets are estimated
- Bus terminal list (`data/bus/terminals/upstream.tsv`, `public/data/bus-terminals/`): places and names (c) OpenStreetMap contributors (ODbL-1.0), taken from
  [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/bus/terminals.json` at commit `7e18f771f700eee5c8331ecd2150be90a9c7b597` (OSM extract of 2026-12-17).
  Express and intercity terminal ids in that file come from the Ministry of Land, Infrastructure and Transport TAGO bus information (KOGL Type 1).
  KO-OP reduced the rows, matched them to its coach terminals and attached province, town and nearby routes by distance (estimates). Share adapted versions of this list under ODbL-1.0.
  버스터미널 목록의 자리와 이름은 OpenStreetMap(ODbL-1.0), 고속, 시외 터미널 번호는 국토교통부 TAGO(공공누리 제1유형)입니다. 고친 목록도 ODbL-1.0으로 공유합니다.
- Airport bus listing of 13 provincial airports (`data/bus/airports/kac.json`, `public/data/airport-bus/`): Korea Airports Corporation airport bus routes (한국공항공사 전국공항 버스노선, KOGL Type 1), taken from [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/bus/airport.json` at commit `7e18f771f700eee5c8331ecd2150be90a9c7b597` (built 2026-12-22). Changed: phone numbers and operators removed, punctuation normalised; listed first and last bus, runs and fares are laid over routes the game already has. 지방 공항 버스 안내: 한국공항공사 전국공항 버스노선(공공누리 제1유형), iseohyun/transit 수집본.
- Express and intercity coach departures (`data/bus/tago/coach.json`, `public/data/coach-real/`): departure times, grades, adult fares and trip minutes of 234 terminal pairs on one sampled day (2026-12-23) from the Ministry of Land, Infrastructure and Transport TAGO express bus information (data.go.kr 15098522) and intercity bus information (15098541), KOGL Type 1, taken from [iseohyun/transit](https://github.com/iseohyun/transit) `countries/kr/bus/intercity.json` at commit `7e18f771f700eee5c8331ecd2150be90a9c7b597`. KO-OP reduced the rows and matched the terminals to its coach stops; which game route carries which departure is an estimate.
  고속, 시외버스 실제 출발 시각, 등급, 요금은 국토교통부 TAGO 고속버스정보와 시외버스정보(공공누리 제1유형)입니다. 하루 조회한 234개 터미널 쌍이며 전체 노선은 아닙니다.
- Provincial urban rail times (`public/data/metro-times/*.json`: Busan, Daegu, Daejeon and Gwangju lines, first and last train, trains a day, link running times):
  national urban rail standard data (도시철도 표준데이터, 운행정보; Ministry of Land, Infrastructure and Transport, Korea National Railway), KOGL Type 1, release 2026-06-30,
  as reduced by iseohyun/transit (https://github.com/iseohyun/transit, commit 7e18f77, `countries/kr/subway/schedules.json`, source id `kr-subway-standard`).
  지방 도시철도 첫차, 막차, 운행 횟수, 역간 소요시간: 국토교통부, 국가철도공단 도시철도 표준데이터(공공누리 제1유형), iseohyun/transit 가공본.
- Domestic flight timetable (`data/transit/domestic-flights.json`, `public/data/airports/domestic-flights.json`): Ministry of Land, Infrastructure and Transport, TAGO domestic flight
  information (https://www.data.go.kr/data/15098526/openapi.do, no restriction on use), as collected by iseohyun/transit (https://github.com/iseohyun/transit, commit 7e18f77),
  which lists it as KOGL Type 1. Reduced to routes, times and flight digits; airline names are left out.
  국내선 항공 시각표: 국토교통부 TAGO 국내항공운항정보(공공누리 제1유형, 이용허락범위 제한 없음), iseohyun/transit 수집본.
- Overhead power lines and towers (`data/energy/power-metro.json`, `public/data/power/`, `public/data/power-grid.json`): (c) OpenStreetMap contributors (ODbL-1.0),
  through Overture Maps (Seoul area) and the extract in PyPSA-KR (https://github.com/RogerKwak/PyPSA-KR, rest of the country).
  송전탑과 송전선: OpenStreetMap 기여자 (ODbL-1.0), Overture Maps(수도권)와 PyPSA-KR 추출본(그 밖의 전국).
- Electric substations outside Seoul (`data/energy/substations-osm.json`, `public/data/country/substations.json`): (c) OpenStreetMap contributors (ODbL-1.0), through the extract in
  PyPSA-KR (https://github.com/RogerKwak/PyPSA-KR). Reduced to places and ends of lines; size, direction and layout of the yards are estimated.
  서울 밖 변전소: OpenStreetMap 기여자 (ODbL-1.0), PyPSA-KR 추출본. 자리와 송전선 끝만 추렸고 크기, 방향, 배치는 추정.
- Power plants (`data/energy/power-plants-wri.csv`, `public/data/energy/power-plants.json`): Global Energy Observatory, Google, KTH Royal Institute of Technology in Stockholm,
  Enipedia, World Resources Institute. 2019. Global Power Plant Database. Published on Resource Watch and Google Earth Engine. Version 1.3.0 (June 2021), CC BY 4.0
  (https://github.com/wri/global-power-plant-database, commit 7a91cfb). Changed: only the South Korean lines are kept, solar and wind entries are left out, and a province is added by estimate.
  발전소 (원자력, 석탄, 가스, 석유, 수력, 조력 등): Global Power Plant Database 1.3.0 (2021년 6월, CC BY 4.0). 2021년 자료 그대로이며 그 뒤의 폐지와 신설은 반영하지 않은 추정치입니다.
- PBR Textures and Modular Citizen / Avatar Meshes (`public/textures/`, `public/avatar-assets/`):
  Poly Haven and Quaternius (CC0-1.0 Public Domain)
- Realistic people (`scripts/people/`, packs `*.kpl`, in preparation, not shown to visitors yet):
  bodies, skin, eyes and brows from MakeHuman data 1.1.1 (CC0-1.0), sewing patterns by FreeSewing 4.10.2
  (MIT, Joost De Cock and contributors), three layered hairstyles rebuilt after hair by Elvaerwyn
  (MakeHuman asset pack hair02, CC BY, scripts/people/HAIR-CREDITS.md), some garments and shoes by MakeHuman
  community authors (CC0, CC BY 3.0, CC BY 4.0, changed by KO-OP, listed one by one in docs/ASSETS.md),
  everything else by KO-OP (CC-BY-SA-4.0).
  실사풍 인물(준비 중): 몸, 피부, 눈, 눈썹은 MakeHuman(CC0), 재단 패턴은 FreeSewing(MIT),
  레이어드 머리 세 가지는 Elvaerwyn의 머리(CC BY)를 따라 다시 만든 것, 일부 기성 옷과 신발은
  MakeHuman 공동체 제작자들(CC0, CC BY, 목록은 docs/ASSETS.md), 나머지는 KO-OP 제작입니다.
- Recorded human motion (`public/avatar-assets/motion.bin`), retargeted and shortened by KO-OP:
  The 100STYLE Dataset - Ian Mason (Ian Mason, Sebastian Starke, Taku Komura; CC-BY-4.0,
  https://www.ianxmason.com/100style/) and the CMU Graphics Lab Motion Capture Database. "The data used in
  this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
  CMU allows copying, modifying and redistributing, also inside products that are sold, but not selling the
  motion data itself, even converted. This file is therefore not covered by AGPL or CC-BY-SA-4.0.
  사람 움직임 녹화 자료(100STYLE, CMU)를 KO-OP이 뼈대에 맞춰 옮기고 줄인 파일입니다. CMU 자료는 변환한
  것이라도 움직임 데이터 자체를 팔 수 없습니다.
- Long recordings of standing, waiting, talking, laughing and sitting (`public/avatar-assets/motion-more.bin`), retargeted,
  shortened and looped by KO-OP from the animations of the Microsoft Rocketbox Avatar Library
  (https://github.com/microsoft/Microsoft-Rocketbox, MIT). None of its characters, faces or clothes are used.
  The rhythm and course of waving, clapping and yawning in `public/people/gestures.js` were measured on the same library. Its licence:
  서기, 기다리기, 대화, 웃음, 앉기를 길게 녹화한 움직임입니다. Microsoft Rocketbox(MIT)의 동작만 옮겨 다듬었고 인물, 얼굴,
  옷은 쓰지 않았습니다. `public/people/gestures.js`의 손 흔들기, 박수, 하품도 같은 녹화에서 박자와 흐름을 쟀습니다. 원문 라이선스:

  ```
  MIT License

  Copyright (c) 2020 Microsoft

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
  ```
- Korean Public Administrative, Commercial and Building Records (when imported):
  MOLIT V-World, Architecture HUB, SBIZ, Seoul Open Data Plaza (KOGL Type 1 / 공공누리 제1유형)
- Regional beach exclusions and salt pond overlap / 지방 해변 배치 제한과 염전 경계 (`data/osm-bathing-areas.json`, `data/sea/osm-salt-overlap.json`): © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Geofabrik South Korea](https://download.geofabrik.de/asia/south-korea.html) 2026-12-10, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Beach source / 해변 출처](docs/BATHING-AREAS.md), [salt pond source / 염전 출처](docs/SALT-PLACEMENT.md).
- Land cover (`public/korea/lc_*.bin`, Seoul terrain cover): ESA WorldCover 2021 v200
- Race course maps / 레이스 코스 지도 (`public/racing/maps/`, `public/data/racing-maps.json`): drawn by `scripts/bake-race-maps.mjs` from the game map (OpenStreetMap and Overture Maps, ODbL-1.0) and the land cover above (ESA WorldCover 2021, CC BY 4.0)
  (CC BY 4.0, (c) ESA WorldCover project / Contains modified Copernicus Sentinel data)
- Places and facilities: Overture Maps Foundation places/base themes (CDLA-Permissive-2.0,
  OpenStreetMap-derived parts ODbL-1.0)
- Street trees outside Seoul (`public/data/regional-street-trees/`, `data/regional-street-trees/`, `scripts/bake-regional-street-trees.mjs`):
  Korea Forest Service per-tree survey (산림청_도시숲가로수관리 가로수 현황, data.go.kr 15120900, 2025-08-26) and Daegu street trees (대구광역시_가로수정보, data.go.kr 15109655, 2022-12-09),
  both marked free of restrictions (이용허락범위 제한 없음). Reduced to the species of each 10 m square.
- Public service points outside Seoul (`public/data/civic-kr/`, `data/gov/overture-korea-services.json`, `scripts/bake-civic-kr.mjs`):
  Overture Maps Foundation places 2026-11-18.0 (CDLA-Permissive-2.0, OpenStreetMap-derived parts ODbL-1.0). Points only, no names.
  서울 밖 공공시설 점(학교, 행정복지센터, 병원, 도서관, 보건소, 경찰, 소방): Overture Maps places. 이름과 학교급은 없습니다.
- 지방 어린이보호구역 접근로 / Estimated regional school approaches (`data/places/school-approaches.json`, KSA1 section of `public/data/school-zones-korea.bin`):
  local governments, [전국어린이보호구역표준데이터](https://www.data.go.kr/data/15012891/standard.do),
  2026 reference dates, 이용허락범위 제한 없음. [Selection, estimates and limits](docs/REGIONAL-SCHOOL-APPROACHES.md).
- Nationwide governance school and library estimates outside Seoul (`public/data/gov/korea-gov.json`):
  Korea Institute of Educational Facility Safety, [초중등학교위치](https://www.data.go.kr/data/15159184/fileData.do) (2026-09-20)
  and the [national library directory](https://www.data.go.kr/data/15013109/standard.do) (2019 to 2026). Both directories permit unrestricted use.
  Local name checks use the administrative names in `public/data/kr-dong-points.json` from [vuski/admdongkor](https://github.com/vuski/admdongkor) (2025-04-01, SGIS, KOGL Type 1, CC BY 4.0).
  서울 밖 국정 모형의 학교와 도서관 수 보완에 한국교육시설안전원의 학교 위치와 전국도서관표준데이터를 사용했습니다. 두 자료 모두 이용허락범위 제한 없음입니다.
- Subway stations and lines (`data/transit/`): Wikidata (CC0-1.0)
- Bus routes adapted from [Korean Wikipedia](https://ko.wikipedia.org) by its contributors, under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): 14 cities and counties in Gangwon (`data/bus/routes/gangwon/`,
  `public/bus/gangwon/`) and express, intercity and airport coaches (`data/bus/coach/`, `public/bus/coach/index.json`). KO-OP merged
  the tables, matched places to official stops and estimated missing values. Share adapted versions under the same license.
  Page versions: each Gangwon file and `data/bus/coach/pages.tsv`. Coach road points (`public/bus/coach/t_*.json`):
  (c) OpenStreetMap contributors (ODbL-1.0). Stop places: Ministry of Land, Infrastructure and Transport file 15067528 (no restriction on use).
  한국어 위키백과를 고쳐 쓴 버스 노선(강원 14개 시군, 고속, 시외, 공항버스)은 CC BY-SA 4.0입니다. 고친 자료도 같은 조건으로 공유합니다.
- Road names: Ministry of the Interior and Safety road name address map (KOGL Type 1)
- Junction names outside Seoul / 서울 밖 교차로 이름 (`public/data/junction-names/`): (c) OpenStreetMap contributors (ODbL-1.0), with data.go.kr 15063101 충청남도, 15110217 대전광역시, 15084050 부산광역시 (이용허락범위 제한 없음). The English lines are romanised by the game
- Additional junction names / 지방 교차로 이름: [국토교통부 전국표준노드링크](https://www.data.go.kr/data/15025526/fileData.do), 2026-12-17, 이용허락범위 제한 없음. Name positions derived from MOCT_NODE. Matched to © OpenStreetMap contributors (ODbL-1.0) and 국토지리정보원 정밀도로지도 (공공누리 제1유형). [Method](docs/NATIONAL-JUNCTIONS.md)
- Road signs outside Seoul / 서울 밖 도로 표지 (`public/data/road-signs/`): junction names, exit numbers, destinations and route numbers (c) OpenStreetMap contributors (ODbL-1.0). Positions are estimates
- Direction signs before large junctions outside Seoul / 서울 밖 큰 교차로 방향 표지 (`public/data/guide-boards/`): route numbers and signed destinations (c) OpenStreetMap contributors (ODbL-1.0), place points from Wikidata (CC0) and the repository's dong points. Positions and unsigned choices of names are estimates
- Apartment block numbers and tower names outside Seoul / 서울 밖 아파트 동 번호와 건물 이름 (`public/data/building-names/`): Overture Maps buildings theme, names (c) OpenStreetMap contributors (ODbL-1.0). Size, place and colour of the lettering are estimates
- Enforcement cameras / 무인교통단속카메라 (`public/data/enforcement/`, `data/enforcement-cameras/`): National Police Agency and local governments, 전국무인교통단속카메라표준데이터 (data.go.kr 15028200, fetched 2026-12-28), no restriction on use (이용허락범위 제한 없음). Places are moved to the nearest road of the game
- 지방 전기차 충전 칸 / Estimated EV bays outside Seoul (`public/data/fuel-osm.bin`, `data/places/ev-standard.json`):
  한국환경공단 Korea Environment Corporation, [전국전기차충전소표준데이터](https://www.data.go.kr/data/15013115/standard.do),
  2015 to 2020 reference dates, 공공누리 제1유형 (KOGL Type 1). [Filtered points and estimated layouts](docs/REGIONAL-EV-BAYS.md).
- Parking lots outside Seoul (`public/data/parking-std/`): Ministry of the Interior and Safety national parking lot standard data
  (전국주차장정보표준데이터, data.go.kr 15012896, data of 2026-11-20), KOGL Type 1 (공공누리 제1유형), read from the per-province files of
  `iseohyun/transit` at commit `7e18f771` (`scripts/fetch-parking-standard.mjs`). Place, name, bay count, hours and tariff are the
  source values. Stall positions inside a lot and how full it is are estimated.
- Some chairs and baked goods inside shops (`public/zones/interior-goods.glb`, `public/textures/interior-goods.webp`): NVIDIA SimReady assets (CC-BY-4.0),
  simplified by KO-OP, listed in docs/ASSETS.md
- Citizen persona attributes (`public/data/npc/`): NVIDIA Nemotron-Personas-Korea (CC-BY-4.0)
- Original procedural 3D models made for KO-OP (`public/models/`, `public/models/heroes/`,
  `public/models/arch/`, `public/zones/*.glb`, excluding third-party CC0 items such as
  `public/models/wall-ac-unit-polyhaven.glb`, `public/models/citizens/`, `public/avatar-assets/`,
  and `public/textures/`): **CC-BY-SA-4.0**, attribution `KO-OP (yj-yu/koreaworld-rpg)`,
  unless a file states otherwise. Own-work GLB models carry dual invisible watermarks and
  provenance metadata; do not strip them. Generator scripts (`scripts/blender/`,
  `scripts/gen-*.mjs`) are licensed under `AGPL-3.0-or-later`, same as the source code.
- Own synthesized sound effects (`public/sfx/own/*.mp3`, generator `scripts/sfx-synth.mjs`): **CC-BY-SA-4.0**,
  attribution `KO-OP (yj-yu/koreaworld-rpg)`.
- Street and recorded sounds (`public/sfx/street/*.mp3`, `public/sfx/recorded/*.mp3`): cut from Freesound recordings,
  **CC0** or **CC BY 3.0** per file, authors in the `LICENSE.txt` of each folder.
- Sound effects (`public/sfx/*.mp3`): generated with ElevenLabs on a paid plan. **Not** licensed under
  CC-BY-SA-4.0 or AGPL; they may be used only as part of KO-OP and must not be extracted or redistributed
  as standalone audio, samples or a sound library. Without them `public/sfx/sfx.js` synthesizes each sound.
- Real business and institution names come from the public records above. Trademarks
  and logos belong to their owners; the game does not draw brand logos.
- Community Contributions (`contributions/**`, `public/zones/**`):
  Contributed under CC0-1.0, CC-BY-4.0, CC-BY-SA-4.0, ODbL-1.0, MIT or AGPL-3.0-or-later as declared per entry.
- Regional nature search / 지역 자연 지명 검색 (`public/data/nature-search/`). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Names, locations and administrative boundaries from the [Geofabrik South Korea extract](https://download.geofabrik.de/asia/south-korea.html), 2026-12-10. Rebuild and limitations / 재생성과 한계 [Nature search](docs/NATURE-SEARCH.md).
- Regional route and facility data / 지역 여행길과 시설 자료 (`public/data/trails/`), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), derivative database under ODbL 1.0. Estimated terrain from Mapzen Terrain Tiles (USGS, NOAA). [Sources and processing / 출처와 가공](docs/trails.md).
