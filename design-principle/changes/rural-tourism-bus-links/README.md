# 관광지와 마을 연계 버스 / Buses to sights and villages

- Before / origin/main `62c029f06b5ea9e318d769aa383e07c07736cef7`
- After / feature `61b3bff0e50cb779da4c5d1b679a9a3a81d79f5c`

|화면 / View|기기 / Device|변경 전|변경 후|차이 / Diff|
|---|---|---|---|---|
|기본 목록 / Regular|PC 1366 × 768|[Before](regular/pc-before.png)|[After](regular/pc-after.png)|[0.61%](regular/pc-diff.png)|
|봉황마을 / Village|PC 1366 × 768|[Before](pc-before.png)|[After](pc-after.png)|[17.95%](pc-diff.png)|
|기본 목록 / Regular|Mobile 360 × 740|[Before](regular/mobile-before.png)|[After](regular/mobile-after.png)|[27.58%](regular/mobile-diff.png)|
|봉황마을 / Village|Mobile 360 × 740|[Before](mobile-before.png)|[After](mobile-after.png)|[31.24%](mobile-diff.png)|

강원 대화터미널(x 130144, z 7344)에서 수요일, 모든 환승 유형, 모든 목적지, 환승 지점 출발 조건으로 비교했습니다. 기본 목록에 ‘관광지와 마을 보기’ 버튼이 추가됩니다. 같은 ‘봉황마을’ 검색어에 대해 기존 목록은 0건이고 새 목록은 개수2리에서 내리는 1개 경로를 표시합니다. 두 번째 화면에서만 변경 후 새 버튼을 눌렀습니다.

The comparison starts at Daehwa terminal in Gangwon on Wednesday with all hub types and destinations, departing from the hub. The regular list adds a button for sights and villages. Both search captures use 봉황마을. Only the After search selects the new mode. It returns one hub and destination pair with an alighting stop at Gaesu 2-ri.

Chrome에서 `npm run ui:visual`로 각 커밋의 실제 대화상자와 스타일, 지역 자료를 한국어로 비교했습니다. 모바일은 터치 화면 에뮬레이션입니다. 영문 기능 검사는 별도로 실행했습니다. 3D 장면과 실제 기기는 비교하지 않았습니다.

The isolated comparison uses the directory module, CSS and provincial data from each commit in Korean. The mobile viewport emulates touch. English interactions were tested separately. The captures exclude the 3D scene and physical devices.
