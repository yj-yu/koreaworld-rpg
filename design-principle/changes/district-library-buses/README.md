# 공공도서관 가는 버스 / Buses to public libraries

- Before / origin/main `fec6b61adf47b65e3e32c0c658852bdec0fe5aae`
- After / feature `61b0b8441ad5e966f69f71477b398697a77ac997`

|화면 / View|기기 / Device|변경 전|변경 후|차이 / Diff|
|---|---|---|---|---|
|기본 목록 / Regular|PC 1366 × 768|[Before](regular/pc-before.png)|[After](regular/pc-after.png)|[13.27%](regular/pc-diff.png)|
|평창교육도서관 / Library|PC 1366 × 768|[Before](pc-before.png)|[After](pc-after.png)|[21.04%](pc-diff.png)|
|기본 목록 / Regular|Mobile 360 × 740|[Before](regular/mobile-before.png)|[After](regular/mobile-after.png)|[35.01%](regular/mobile-diff.png)|
|평창교육도서관 / Library|Mobile 360 × 740|[Before](mobile-before.png)|[After](mobile-after.png)|[39.81%](mobile-diff.png)|

강원 평창교육도서관(x 124983, z 21844)에서 수요일, 모든 환승 유형, 환승 지점 출발 조건으로 비교했습니다. 첫 화면에서는 공공도서관 노선을 여는 버튼이 추가되었습니다. 두 번째 화면에서만 변경 후 새 버튼을 눌러 기본 지역인 강원 평창군을 선택한 상태에서 양쪽 모두 평창교육도서관을 검색했습니다. 기존 목록은 결과가 없고 새 목록은 세 환승 지점을 표시합니다.

The comparison starts at Pyeongchang Education Library in Gangwon, on Wednesday, all hub types, outbound. The regular list gains a button for public libraries. Only the After search uses this button, with Pyeongchang as the default district. Both search captures use 평창교육도서관. It returns three interchanges instead of zero.

Chrome에서 `npm run ui:visual`로 각 커밋의 실제 대화상자와 스타일, 지역 자료를 한국어로 비교했습니다. 모바일은 터치 화면 에뮬레이션입니다. 영문 기능 검사는 별도로 실행했습니다. 3D 장면과 실제 기기는 비교하지 않았습니다.

The isolated comparison uses the directory module, CSS and provincial data from each commit in Korean. The mobile viewport emulates touch. English interactions were tested separately. The captures exclude the 3D scene and physical devices.
