# Regional discovery / 지방 도시 발견

## 한국어

서울 밖 도시 도장, 오일장, 철도 여행, 전망대가 쓰는 좌표와 이름을 맞춘다.
기존 도장책에 필수 도장을 늘리면 완주가 취소될 수 있어, 신규 시군에만 탐방 지점을 더한다.

- 국가유산청 목록과 보호수의 수집일과 출처는 [국가유산 자료](../data/heritage/README.md)에 있다.
  시도와 시군을 함께 대조한다. 강원 고성과 경남 고성은 별도 도장책이다.
- 시군 중심은 기존 지도 원을 우선하고, 없으면 [시군구 자료](../data/gov/korea-sigungu-2025.json)의
  Wikidata P625 좌표에 추정 반경 8 km를 적용한다. 이 원은 행정 경계가 아니다.
  사천시의 원본 좌표는 함안군에 있어 사천시청 정류장 두 곳의 중간점으로 대체했다.
- 대표 지점은 기존 지도에 등록된 명소, 가까운 야외 유산, 다른 유형의 유산 순으로 고려한다.
  새 지점 간 최소 거리는 850 m다. 좌표는 등록 위치이고 현장 출입 가능 여부를 뜻하지 않는다.
  동두천은 이동 가능한 문서만 유산 목록에 있어 보호수를 쓴다.
- 오일장은 [전국전통시장표준데이터](https://www.data.go.kr/data/15012894/standard.do)의
  이름과 장날을 대조한다. 영업 시간과 노점 위치는 추정이다.
- 역 출구는 게임 내 이동 지점이다. 실제 역사의 측량 위치와 다를 수 있다.

## English

City stamps use the Korea Heritage Service register and the Korea Forest Service protected tree list.
The [register notes](../data/heritage/README.md) describe their provenance.
Unmapped city centres use Wikidata P625, with an estimated 8 km arrival circle.
Sacheon uses the midpoint of two City Hall bus stops because its source point falls in Haman.
Site eligibility uses the province and municipality, including both distinct Goseong counties.
The rank and variety rules select gameplay destinations. They do not indicate public access.
Existing books retain their required stamps. The source tables stay outside the client.

### Rebuilding

Run from the repository root. Refresh rail travel before discovery because a shared station
uses the same estimated exit as the intercity service. Refresh the labels last.

~~~sh
node scripts/bake-rail-travel.mjs
node scripts/bake-market-days.mjs
node scripts/bake-city-discovery.mjs
node scripts/refresh-journey-labels.mjs
~~~

The fast label rebuild retains the bus rows and map bounds. Use the full regional atlas
bake if the bus stop tiles, coordinate origin or terrain changed. To audit market days
against locally saved SEMAS table pages, run
`node scripts/check-market-standard.mjs path/to/table.html` using the
[national market register](https://www.data.go.kr/data/15012894/standard.do).

### Verification

~~~sh
node scripts/refresh-journey-labels.mjs --check
node tests/county-journeys.mjs
node tests/city-proximity.mjs
node tests/market-regions.mjs
node tests/rail-journey-exits.mjs
node tests/view-regional.mjs
~~~

The proximity test compares an exhaustive search with the indexed implementation.
It includes exact-radius probes, ties in reverse coordinate order and invalid positions.
Run the existing city discovery, quiz, tour, search, language and crowd tests after a refresh.
Measure device performance separately, including opening the full city list on a phone.
