# 화서역 앞 스타필드 수원 / Starfield Suwon by Hwaseo Station

[외부 여덟 시점의 낮과 밤 / Eight day and night pairs](suwon-hwaseo-mall.jpg)

![위는 1차, 아래는 수정본 / First study above, revision below](suwon-hwaseo-mall-review.jpg)

## 수성로에서 올려다본 모서리 / Entrance from Suseong-ro

[개점 당시의 전경](https://www.shinsegaegroupnewsroom.com/starfield-suwon-grand-opening-26/), [수원점 소개 사진](https://www.starfield.co.kr/suwon/about.do)과 [화서역 쪽 사진](https://commons.wikimedia.org/wiki/File:수원_화서역_스타필드_전면.jpg)을 대조했다. 아래쪽 유리는 안으로 접히고 금속판과 푸른 외피는 곡선을 따라 이어진다. 1차 모델은 청색과 은색 판이 넓은 쌍으로 묶여 보였고, 아래에서 올려다보면 계단 아랫면이 톱니 모양이었다. 상부의 접힌 판마다 한 쌍씩 빛이 갈리도록 폭과 반사색을 바꿨다. 계단 밑은 경사를 따라 막고 원형 기둥이 받치는 승강장에 유리 승강기와 난간, 천장 조명을 보탰다.

In the initial night view the storefronts looked like isolated apartment windows. The new texture groups the light by shop bay, with brighter ceiling lines, darker displays, cooler upper glazing and warm entrance lights. The folded facade has its own low reflected glow. Both time-of-day maps and all solid surfaces share one material. The comparison uses the web game loader and a flat review plane. Opposite views in Blender check the massing and rooftop.

## 규모와 자료 / Scale and sources

- [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/way/916917808). The 32-point building outline spans about 252 m east to west and 179 m north to south. The long facade faces Suseong-ro. The small separate structure beside the northwestern corner remains.
- [개점 자료](https://www.shinsegaegroupnewsroom.com/starfield-suwon-grand-opening-26/)와 [층별 안내](https://www.starfield.co.kr/suwon/tenant/floorInfo.do)에서 지상 8층을 확인했다. 지하층과 매장 내부는 제작 범위에 포함하지 않았다. [주차 안내](https://www.starfield.co.kr/suwon/about/parkingInfo.do)의 북쪽 진출입구 두 곳은 차량이 들어갈 수 없는 외관이다.
- The [roof garden](https://www.starfield.co.kr/suwon/entertainment/starGarden.do) has a timber reading room, red shade canopies, lawn, paths, fencing and pergolas. Its layout, the location of the library skylight, service equipment, heights (44.8 m terrace, 49.8 m maximum), floor spacing, 36 stair treads, entrance positions and all night lighting are estimates. No photos, lettering, logos or tenant graphics are embedded.
- 상부 외피와 뒤로 물러난 저층부, 기둥, 외부 계단, 승강기, 옥상 독서 공간에 충돌을 둔다. 외벽의 얇은 판, 옥상 식재, 난간, 설비는 시각 요소다.

## 검사 / Checks

`node scripts/gen-suwon-hwaseo-mall.mjs` and `node tests/suwon-hwaseo-mall.mjs`. One draw, 18,694 triangles and 1,008,288 bytes. The test checks which building is replaced, the approaches, all stair treads, the space beneath the landing, roof surfaces, lighting, interrupted loading, departure and repeat visits.
