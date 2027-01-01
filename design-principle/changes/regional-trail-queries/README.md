# 걷기와 자전거 지역 검색 / Trail search

Before `62c029f06b5ea9e318d769aa383e07c07736cef7`

After `24ce333b415d8b763492da169f2666ace926213e`

최신 main `58a993119eada5c8fc8b26e36b967d87446103c0`과 비교해 모든 화면 입력 파일과 비교 도구의 내용이 동일함을 확인했습니다. The latest main revision has identical capture inputs and comparison code.

한국어 Chrome에서 PC 1280×720, 모바일 터치 390×844로 비교했습니다. 각 커밋의 실제 화면 코드와 데이터를 불러오고 주변 게임 상태만 고정했습니다.

The ui:visual comparison uses the Korean interface in Chrome at 1280×720 and 390×844 with touch. Each local fixture uses the revision’s shipped panel and data with simulated game state.

플레이어 위치를 북위 38.096도, 동경 127.075도로 고정하고 각 커밋의 걷기와 자전거 화면을 열었습니다. 연천군과 영월군의 붙여 쓴 검색어를 비교하고 띄어 쓴 검색 결과가 유지되는지 확인했습니다. 검색 중에는 경로 상세 페이지를 받지 않습니다.

The trail panel uses the same fixed player location at 38.096 N, 127.075 E. Search covers joined Yeoncheon and Yeongwol names and the spaced Yeoncheon control. Filtering reads the shipped trail index without fetching section detail pages.

### 연천군평화누리길, Yeoncheon

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![yeoncheon pc before](yeoncheon/pc-before.png) | ![yeoncheon pc after](yeoncheon/pc-after.png) | ![yeoncheon pc diff](yeoncheon/pc-diff.png) |
| mobile 390×844 | ![yeoncheon mobile before](yeoncheon/mobile-before.png) | ![yeoncheon mobile after](yeoncheon/mobile-after.png) | ![yeoncheon mobile diff](yeoncheon/mobile-diff.png) |

### 강원영월군외씨버선길, Yeongwol

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![yeongwol pc before](yeongwol/pc-before.png) | ![yeongwol pc after](yeongwol/pc-after.png) | ![yeongwol pc diff](yeongwol/pc-diff.png) |
| mobile 390×844 | ![yeongwol mobile before](yeongwol/mobile-before.png) | ![yeongwol mobile after](yeongwol/mobile-after.png) | ![yeongwol mobile diff](yeongwol/mobile-diff.png) |

### 연천군 평화누리길, spaced control

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![control pc before](control/pc-before.png) | ![control pc after](control/pc-after.png) | ![control pc diff](control/pc-diff.png) |
| mobile 390×844 | ![control mobile before](control/mobile-before.png) | ![control mobile after](control/mobile-after.png) | ![control mobile diff](control/mobile-diff.png) |
