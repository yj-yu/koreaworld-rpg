# 스타필드 안성 / Starfield Anseong

[낮과 밤 열여섯 시점 / Sixteen day and night pairs](anseong-gongdo-mall.jpg)

![위 두 줄은 초안, 아래 두 줄은 수정본 / First two rows before and last two after](anseong-gongdo-mall-review.jpg)

## 전망대에서 분수까지 / From the lookout to the fountain

[공식 소개와 사진](https://www.starfield.co.kr/anseong/about.do)의 북측 63m 전망대, 남측 유리 출입구와 원형 분수, 서쪽의 물결 모양 금속 날개와 동쪽의 육각 무늬를 기준으로 삼았다. [주차 안내](https://www.starfield.co.kr/anseong/about/parkingInfo.do)에서 본관과 주차동의 관계와 지붕 채광창 배치를, [층별 안내](https://www.starfield.co.kr/anseong/tenant/floorInfo.do)에서 쇼핑층을 확인했다. 지도 평면은 OpenStreetMap contributors (ODbL)의 [본관](https://www.openstreetmap.org/way/817325682), [주차동](https://www.openstreetmap.org/way/975026514), [분수](https://www.openstreetmap.org/way/1416115293) 자료다.

The [aerial photograph](https://www.starfield.co.kr/assets/images/starfield/anseong/about-gallery-img05.jpg) shows the changes in depth along the front. The [evening view](https://www.starfield.co.kr/assets/images/starfield/anseong/about-gallery-img07.jpg) shows light on the still basin and the [north approach](https://www.starfield.co.kr/assets/images/starfield/anseong/about-gallery-img10.jpg) shows the split brick piers below the glazed observation deck. The facade, original abstract display panels and reflected light are generated locally. No photograph or logo is included in the model.

## 수정한 점 / Review

- 처음에는 서쪽 차양이 단조로웠고, 아래쪽 유리창에 표현한 에스컬레이터가 유리 밖으로 돌출됐다. 금속 날개의 하단 높이와 깊이를 각각 조절하고 경사선과 난간을 유리면에 맞췄다. 전망대 벽돌에는 반복되는 가로 조명 띠가 보여 색과 줄눈을 조정했다.
- An early night view left the fountain black. A small region of the existing texture now gives the water a warm, broken reflection that fades towards the rim. It is fixed to the basin and follows the lighting cycle. There is no simulation of jets, moving water or reflected people.
- Compared the massing in Blender and inspected the day and night views through the game loader at the local terrain height. Eleven rooflights follow the two galleries. Service ducts separate the groups of rooflights. Parking stripes follow the outline of the garage. The main eaves, lift cores, panel depths, planting, storey heights and light levels are estimates. Interior shops, the inside of the lookout and underground floors are omitted.

## 검사 / Checks

모델은 한 번에 그리며 삼각형 19,166개, 1,042,048바이트다. 기존 건물 하나를 교체한다. 본관과 전망대, 출입구, 주차동, 분수와 화단의 충돌을 구분한다. 가는 금속 날개와 배관, 표시선은 장식이다.

Run `node scripts/gen-anseong-gongdo-mall.mjs` and `node tests/anseong-gongdo-mall.mjs`. The test covers walking around the basin, the upper part of the screen, the lower glass, roof and tower heights, garage outline, lighting and repeat visits.
