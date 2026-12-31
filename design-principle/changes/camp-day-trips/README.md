# 야영장 근처 체험마을 / Activity villages near a campsite

- Before (main) `eaf264cd02dd8d8d0a3f057dfef92754826e6051`
- After (code) `e79b16ee58c674def289d23d1000edb81192c465`

실제 사계절 캠핑 도장 패널을 고정 색상과 너비의 테스트 화면에서 실행했습니다. `npm run ui:visual`로 1280 x 720 데스크톱과 320 x 640 터치 화면을 한국어와 영어로 비교했습니다. 좌표는 북위 37.5도, 동경 127도입니다. 도장과 목표가 없는 상태에서 강원, 봄, 모든 유형과 부대시설을 선택하고 거리순 세 번째인 홍천군 토리아이글램핑을 열었습니다.

기존 상세 화면의 지도 버튼 아래에 주변 체험마을 버튼이 생깁니다. 비교 화면은 그 버튼을 눌렀을 때 열립니다. 이전 버전에는 해당 기능이 없어 같은 야영장 상세 화면을 기준으로 삼았습니다. 세 마을의 거리와 활동 종류가 보이며 마을 버튼을 누르면 해당 위치가 지도에 표시됩니다. 도장 조건은 바뀌지 않습니다.

The comparison uses the production `openCamps` panel in a fixed test shell. The same coordinates (37.5 N, 127 E), empty passport, spring in Gangwon and default unfiltered camping types and amenities apply to both commits. Select the third result by distance in Hongcheon. Captures use Chrome at 1280 x 720 with mouse and 320 x 640 with touch, in Korean and English.

The detail card gains one button below the map action. The new village view displays up to three pins and program types. Its baseline is the same campsite detail card because main has no village action. Choosing a pin marks it on the map without awarding a stamp. The activity and distance information is for the game.

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| detail-ko pc | [before](detail-ko/pc-before.png) | [after](detail-ko/pc-after.png) | [diff](detail-ko/pc-diff.png) |
| detail-ko mobile | [before](detail-ko/mobile-before.png) | [after](detail-ko/mobile-after.png) | [diff](detail-ko/mobile-diff.png) |
| detail-en pc | [before](detail-en/pc-before.png) | [after](detail-en/pc-after.png) | [diff](detail-en/pc-diff.png) |
| detail-en mobile | [before](detail-en/mobile-before.png) | [after](detail-en/mobile-after.png) | [diff](detail-en/mobile-diff.png) |
| villages-ko pc | [before](villages-ko/pc-before.png) | [after](villages-ko/pc-after.png) | [diff](villages-ko/pc-diff.png) |
| villages-ko mobile | [before](villages-ko/mobile-before.png) | [after](villages-ko/mobile-after.png) | [diff](villages-ko/mobile-diff.png) |
| villages-en pc | [before](villages-en/pc-before.png) | [after](villages-en/pc-after.png) | [diff](villages-en/pc-diff.png) |
| villages-en mobile | [before](villages-en/mobile-before.png) | [after](villages-en/mobile-after.png) | [diff](villages-en/mobile-diff.png) |
