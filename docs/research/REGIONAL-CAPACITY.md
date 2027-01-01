# 서울 밖 생활 수용력과 섬 지역 인구 시뮬레이션

[English](#regional-capacity-and-island-populations)

500 m 칸별 거주, 일자리, 학교, 상점 방문, 여가 수용력은 건물 연면적과 상가 간판 수로 추정한다. 서울 전용 인구 모형이 맡는 칸은 제외한다. 거주 수용력은 시군구 주민등록 인구에, 일자리는 시도 고용에 맞춰 보정한다. 보정 배율에 상한과 하한이 있고 칸별로 반올림하므로 통계와 차이가 난다. 게임 속 통근량과 시간대별 인구도 추정치다.

## 지역을 정하는 방법

생성기는 [2026년 10월 1일 SGIS 경계 자료](../REGIONAL-AREAS.md)를 사용한다. 칸 중앙점이 한 시군구 안에 있으면 행정 중심지까지의 거리와 관계없이 그 지역을 쓴다. 일반구는 소속 시에 합치고 자치구는 구별한다. 인구 자료에 없는 인천 검단구와 영종구는 인천 내 45 km 이내 중심지로 추정한다. 경계가 겹치거나 작은 섬이 빠진 경우에는 기존 45 km 기준을 유지한다. 해안의 한 칸이 여러 지역에 걸칠 수 있다.

이번 자료에서 기존 방식과 비교해 52,766칸의 배정이 달라졌고 옹진군 171칸과 신안군 67칸을 포함해 296칸을 복원했다. 223,611칸 중 5,885칸은 경계가 불확실하고 592칸은 인천의 대체 중심지를 쓴다.

## 실행 중 동작

행정 경계 좌표는 생성기에만 필요하다. 16 km 타일의 칸당 16바이트 형식은 그대로다. 보통은 가까운 행정 중심지로 지역명을 붙인다. 주변에 중심지가 없으면 색인의 `islands`에 기록한 22개 타일의 시군구를 참고한다. 각 항목은 `[gx, gz, short, name]`이다. 한 타일 안에서도 다른 지역이나 소속이 불확실한 칸이 있을 수 있다. 빈 땅과 바다에 배정하는 지역 번호는 -1이다.

플레이어 주변 28 x 28칸의 중심을 8칸 간격으로 맞추면 경계가 확인된 외딴 지역 45곳 중 40곳에서 인구를 생성한다. 나머지 5곳은 추정 거주 수용력이 50명 이하다. 시뮬레이션 표본은 최소 3,000명이다. 주민이 더 적은 곳에서는 표본 한 명이 주민 한 명보다 작은 비중을 차지한다.

## 지역별 연령 구성

행정안전부의 2026년 11월 [주민등록 연령별 인구](../../data/social/korea-sigungu-age-2026-11.json)는 외국인을 제외한다. 시군구별 0~14세와 65세 이상 비율을 경계가 확인된 칸의 거주 수용력으로 가중 평균한다. 인천 영종구와 검단구도 연령 비율은 자체 자료를 쓴다. 566개 타일 중 526개에 확인된 거주 수용력이 있다. 총 41,769,959명분 중 41,563,956명분이다.

색인에 타일마다 두 연령 비율과 확인된 수용력 비율을 각각 1바이트로 담는다. 플레이어 주변에서 실제 읽은 칸의 거주 수용력에 비례해 이 값을 합산한다. 서울의 같은 달 등록 인구 9,267,084명 중 0~14세 787,559명과 65세 이상 1,974,574명을 기준으로 아동과 학생, 은퇴자 역할의 표본 추출 가중치를 조정한다. 확인되지 않은 비중은 시도 모형을 쓰며 시도 유소년 비율이 없으면 그 부분의 아동과 학생 가중치를 유지한다. 한 타일 안의 차이는 반영하지 못한다. 연령만으로 개별 주민의 재학이나 은퇴 여부를 알 수 없다.

## 통학 목적지 보정

[한국교육시설안전원 초중등학교 위치](https://www.data.go.kr/data/15159184/fileData.do)의 [2026년 9월 20일 자료](../../data/places/koies-schools.json) 10,691건을 500 m 칸으로 묶는다. 같은 칸의 학교와 분교는 한 번만 센다. 확인된 시군구 안에서 학교가 없는 칸의 기존 통학 가중치를 최대 절반까지 학교 위치가 있는 칸에 옮긴다. 보내는 칸마다 중심 간 직선거리 2.5 km 이내에서 가까운 곳부터 고른다. 한 칸에 추가하는 가중치는 750 이하로 제한한다. 거리 기준은 학생 목적지 모형의 감쇠 거리이고, 절반과 750은 한쪽으로 쏠리지 않게 정한 게임 설정이다. 대학이나 목록에 없는 학교를 고려해 공공건물 기반 추정치도 남긴다.

기존 타일과 겹치는 8,182개 학교 칸 중 통학 가중치가 없던 칸은 374개에서 46개로 줄었다. 205개 시군구별 총량은 유지했다. 전체 8,673,658 중 학교 칸에 배정한 가중치는 3,851,085에서 5,845,110으로 늘었다. 건물 칸이나 학교 위치가 빠진 곳, 경계가 불확실한 곳에는 새 칸을 만들지 않는다. 이 추정치는 학교별 정원이나 실제 등록 학생 수가 아니다. 학구, 학교급, 섬 사이의 이동 가능 여부는 반영하지 않으며 플레이어 주변의 일부 칸만 합산한 값은 달라질 수 있다.

## 동네 방문 목적지

[공공데이터포털의 위치 자료](../../data/places/portal-regions.json) 중 [전통시장](https://www.data.go.kr/data/15012894/standard.do)은 상점 방문에, [도서관](https://www.data.go.kr/data/15013109/standard.do), [농어촌체험휴양마을](https://www.data.go.kr/data/15013113/standard.do), [휴양림](https://www.data.go.kr/data/15013111/standard.do)은 여가에 반영한다. 위치와 칸 중심이 동일한 시군구 안에 있을 때만 사용한다. 자료별 기준일은 2019~2026년에 걸쳐 있다. 현재 운영 여부, 영업시간, 방문객 수나 이동 경로는 확인할 수 없다.

인구 모형이 가까운 목적지를 고르는 4 x 4칸 구역(2 km 정사각형)을 시군구별로 나눈다. 각 구역에서 기존 칸의 평균보다 가중치가 낮은 목적지만 평균의 정수 부분까지 보완한다. 같은 종류의 목적지가 없는 칸에서 평균을 넘는 분량과 기존 가중치의 25% 중 작은 값까지만 나눈다. 25%는 건물과 상가 정보도 유지하기 위한 게임 설정이다. 나눌 양이 부족하면 부족분에 비례해 나누고, 정수로 나눈 뒤 남은 단위는 나머지가 큰 순으로 배분한다. 새 칸을 만들지 않으며 상점과 여가의 합계를 각각 유지한다.

197개 시군구의 3,874칸에서 가중치가 바뀌었다. 전통시장 126칸, 도서관 781칸, 농어촌체험휴양마을 326칸, 휴양림 43칸에서 해당 가중치가 올랐다. 같은 칸의 여가 시설은 한 번만 보정하므로 종류별 수가 일부 겹친다. 예를 들어 산청군 가마실마을의 여가 가중치는 1에서 3으로, 임실군 관촌시장의 상점 가중치는 7에서 83으로 올랐다. 개인별 외출 장소와 상점 주인의 일터, 시간대별 이동 추정치는 달라질 수 있다.

## Regional capacity and island populations

The model estimates residents, jobs, school places, shop visits and leisure capacity in 500 m cells using building floor area and shop signs. It skips cells handled by Seoul's separate simulation. It scales housing to registered district populations and jobs to provincial employment. Scale limits and rounding per cell leave differences from published totals. Commuter flows and hourly populations are simulated estimates.

The offline compiler checks each cell centre against [SGIS boundaries dated 1 October 2026](../REGIONAL-AREAS.md). A unique district wins even far from its administrative centre. City wards roll up to their city while autonomous districts remain distinct. Geomdan and Yeongjong lack matching population figures, so they use a proxy within Incheon and within 45 km. Missing small islands and ambiguous boundaries retain the previous 45 km fallback. One coastal cell can span several districts.

Compared with the former centre-based method, 52,766 cells changed assignment. Another 296 cells were recovered, including 171 in Ongjin and 67 in Sinan. Of 223,611 cells, 5,885 have uncertain boundaries and 592 use Incheon proxies.

The client reads the same 16-byte rows in 16 km tiles. Boundary vertices stay offline. Runtime labels normally use nearby administrative centres. When none is nearby, the index supplies 22 tile hints in `islands`, each formatted as `[gx, gz, short, name]`. A tile can include other districts and unverified cells. Empty ground and water have district index -1.

The 28 by 28 player window snaps to an eight-cell grid. Of 45 isolated windows containing confirmed cells, 40 produce populations. The other five have estimated resident capacity of 50 or less. The minimum sample of 3,000 agents represents a weighted population, even in a village with fewer residents.

### Local age profiles

The [November 2026 MOIS register](../../data/social/korea-sigungu-age-2026-11.json) excludes foreign residents. The compiler averages district shares aged 0 to 14 and 65 or older across verified cells, weighted by their estimated resident capacity. Yeongjong and Geomdan use their own age records even when their capacity calibration relies on a nearby district. Verified cells account for 41,563,956 of 41,769,959 resident places across 526 of 566 tiles.

The optional `ages` block stores three bytes per tile in index order, encoded as base64. They are the two age shares and the fraction of resident capacity with confirmed coverage, each rounded to the nearest 1/255. Only resident capacity in the loaded window contributes to the runtime average. Child and student role weights use the younger share relative to Seoul's 787,559 of 9,267,084 residents. The retiree weight uses the older share relative to Seoul's 1,974,574. Unverified capacity retains the provincial model, with no youth adjustment where the projection lacks that series. The estimates cannot resolve differences inside a tile or establish individual student and retirement status.

### School destinations

The [KOIES school directory](https://www.data.go.kr/data/15159184/fileData.do) contains [10,691 records dated 20 September 2026](../../data/places/koies-schools.json). Multiple schools or branches in one 500 m cell count once. Each cell without a listed site may transfer up to half its student weight to nearby school cells in the same confirmed district. Each donor considers the nearest eligible cells first, within 2.5 km between cell centres, the decay distance of the student destination model. A receiving cell gains at most 750. Both the half-share and the 750 cap are modelling choices to limit concentration. Keeping public-building weight also accommodates universities and missing schools.

Of 8,182 school cells in the published tiles, those with zero student weight fell from 374 to 46. All 205 district totals stayed constant. Of 8,673,658 units of weight, the share at listed sites rose from 3,851,085 to 5,845,110. No new cells are introduced. Unknown districts retain their previous weights. These are synthetic destination weights. The model cannot establish enrolment, capacity, catchments, school level or feasible crossings between islands. A player window covering only part of a district can gain or lose weight.

### Local visit destinations

The compiler reads four directories from the [public data snapshot](../../data/places/portal-regions.json). [Traditional markets](https://www.data.go.kr/data/15012894/standard.do) inform retail visits. [Libraries](https://www.data.go.kr/data/15013109/standard.do), [rural experience villages](https://www.data.go.kr/data/15013113/standard.do) and [recreation forests](https://www.data.go.kr/data/15013111/standard.do) inform leisure. Both the point and the cell centre must resolve to the same jurisdiction. Reference dates range from 2019 to 2026. The directories cannot establish present operation, opening hours, visitor counts or travel routes.

Within each 4 x 4 local destination zone (2 km square), the compiler partitions existing cells by district. A listed cell below the local mean can gain at most enough to reach its integer part. Unlisted cells contribute only their surplus above this level, capped at a quarter of their original weight. That cap is a modelling choice to preserve building and shop evidence. Contributions and receipts follow surplus and deficit proportions, using largest remainders for whole units. Retail and leisure totals remain separate and unchanged in each partition. No new cells are introduced.

Weights changed in 3,874 cells across 197 districts. They rose at 126 market cells, 781 library cells, 326 village cells and 43 forest cells. Co-located leisure types share a single adjustment, so counts overlap. For example, leisure weight in Gamasil village in Sancheong rose from 1 to 3, while retail weight at Gwanchon market in Imsil rose from 7 to 83. Individual outings, shopkeeper workplaces and hourly movement estimates can change.

## 재현 및 검증 / Reproduce and verify

전체 건물 타일과 [경계 자료](../REGIONAL-AREAS.md)가 필요하다. 아래 두 생성 명령은 결과 파일을 덮어쓴다. 검증 명령만 실행해도 된다.

Use the complete building tiles and [boundary snapshot](../REGIONAL-AREAS.md). The first two commands overwrite generated outputs. The remaining commands only check them.

```sh
node scripts/bake-korea-capacity.mjs
node scripts/bake-korea-pulses.mjs
node scripts/bake-korea-capacity.mjs --audit --check
node scripts/bake-korea-pulses.mjs --check
node --test tests/capacity-districts.mjs tests/capacity-ages.mjs tests/capacity-schools.mjs tests/capacity-visits.mjs tests/region-island-data.mjs
```

테스트는 타일 조회 횟수와 인구 객체가 참조하는 배열의 크기를 검사한다. 휴대폰 전체 메모리나 프레임 지연 시간은 기기에서 따로 측정해야 한다.

The tests bound tile lookups and typed array storage reachable from a population. Total mobile memory and frame latency require separate device measurements.
