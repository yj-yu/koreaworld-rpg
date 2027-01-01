# Regional nature search / 지역 자연 지명 검색

Type a name such as 대청봉 or Daecheongbong. Add a district to narrow a
shared name, for example 임실군 국사봉. Try Sinan islands, 신안 섬, 제주시 해변,
강원 고성군 산 or 경남 고성군 산. The closest 14 matching pins can appear in
the existing search list. The nearby index, recent places, links and GPS
still work independently. The first uncached lookup needs the data files.

대청봉처럼 지명을 입력하거나 임실군 국사봉처럼 지역을 붙여 검색합니다.
신안 섬, 제주시 해변, 강원 고성군 산, 경남 고성군 산처럼 지역과 종류를
조합할 수도 있습니다. 기존 검색 목록에 가까운 지명부터 최대 14건을
표시합니다. 주변 시설, 최근 기록, 지도 링크와 GPS는 별도로 동작합니다.
처음 검색할 때는 해당 데이터 파일에 접근할 수 있어야 합니다.

## Source and interpretation / 출처와 해석

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL 1.0. [Geofabrik South Korea](https://download.geofabrik.de/asia/south-korea.html),
2026-12-10 21:21:06 UTC. The pinned SHA-256 is in
`scripts/nature/build_search.py`. Boundaries and names use this same snapshot.

The spatial join skips Seoul and ambiguous boundaries. Sejong uses the city
as its own district. Names within 400 m in one district are consolidated.
Water polygons use an exterior shoreline vertex. Island and harbour areas
use an interior label point. Positions are approximate map references.
A search result does not certify a safe route, public access, drinking
water, a sailing schedule or a corresponding 3D model.

지명과 행정 경계는 같은 날짜의 오픈스트리트맵에서 가져옵니다.
서울과 경계가 모호한 지점은 제외하고 세종시는 자체 시군구로 처리합니다.
시군구 안에서 같은 이름의 지점은 400m 이내일 때 합칩니다.
수면은 외곽선 꼭짓점, 섬과 항구의 면은 내부 대표점을 사용합니다.
검색 위치는 근삿값입니다. 통행 안전, 출입 가능 여부, 음용 가능 여부,
운항 일정이나 현장 3D 모델의 존재를 보장하지 않습니다.

## Rebuild / 재생성

Python 3.10+, osmium 4.4.0, Shapely 2.1.2 and the repository Node environment.
Run at the repository root. 저장소 루트에서 실행합니다.

~~~sh
python scripts/nature/build_search.py south-korea-261210.osm.pbf
python -B -m unittest discover -s scripts/upland-source
python -B -m unittest discover -s scripts/inland-source
python -B -m unittest discover -s scripts/coast-source
node tests/nature-modal.mjs
~~~

The key is a Korean two-character prefix, four Latin letters or a
romanized district and category. Each key selects one of 256 pages. Each
page contains a local region table and encoded groups. Decode only the
matching group. A row stores name, normalized English key, region index,
kind, latitude and longitude in hundred-thousandths of a degree and an OSM
node, way or relation ID prefixed by n, w or r. Count unique IDs across keys.

한글 두 글자, 영문 네 글자 또는 지역 로마자와 종류로 256개 파일 중
하나를 찾습니다. 파일에는 지역명 표와 검색 키별 묶음이 들어 있습니다.
일치하는 묶음만 해석합니다. 각 행에는 지명, 정규화한 영문 키, 지역 번호,
종류, 십만분의 일 도 단위 위도와 경도, OSM 원본 ID가 있습니다.
여러 키에 같은 지점이 들어가므로 고유 ID로 집계합니다.
