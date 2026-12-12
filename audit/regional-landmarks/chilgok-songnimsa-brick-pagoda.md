# Five-story Brick Pagoda of Songnimsa Temple, Chilgok

Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests, generators and audits. The hero, contribution, generator and runtime inventories and the main and regional branch trees contained no Songnimsa pagoda asset. Chilgok has a separate model of the Giseong-ri stone pagoda. The asset wishlist has no assignment for Songnimsa, searches found no corresponding issue or pull request, and the open regional PR covers Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and orientation

The Korea Heritage Service and the 21 August 2026 temple visit put the pagoda in the courtyard south of Daeungjeon, inside the stone railing. The KHS register's map link gives **[128.577599383772, 35.9821378028502]** in WGS84 longitude and latitude. This is a provisional site locator. The photographs identify the approach and the Academy identifies the sealed first-story niche as the south face. Local +Z faces that side. A surveyed or independently georeferenced footprint is needed to confirm the pedestal center and true face azimuth, and a spot level is needed for the contact grade. The asset remains unplaced. The fence, temple halls and site terrain are outside the model scope. [KHS register and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123701890000) [August 2026 visit](https://www.yeongnam.com/web/view.php?key=20260822023353413) [Academy of Korean Studies construction description and oblique](https://encykorea.aks.ac.kr/Article/E0030791)

## Published dimensions and model estimates

| Feature | Public reference | Model interpretation |
| --- | --- | --- |
| Total height and pedestal | The 2022 sign reports 16.1 m height and 7.3 m base width. KHS Digital reports about 15.8 m and 7.4 m. It identifies four intermediate pilasters between the corners and an earth-filled upper platform with a natural stone rim. | The exported 7.30 x 16.10 x 7.30 m envelope uses the sign's figures and assumes a square plan. The base height, panel projection, earthen platform slope and rim stones are estimated. Datum and endpoints may differ across records. |
| Brick shaft and roofs | KHS Digital counts 31, 10, 9, 8 and 7 body courses, 9, 7, 7, 6 and 4 projecting soffit courses, and 11, 9, 8, 7 and 5 inward roof courses. It reports two brick formats based on a 0.27 m square unit, about 0.055 m high. The Academy describes infill in the former south niche. | The model uses the documented course counts and a nominal 0.27 m stretcher rhythm. Course rise, mortar and horizontal step sizes are visual estimates fitted to the full silhouette. The first body span is estimated at 3.83 m and the five eave spans at 5.48, 4.48, 3.63, 2.83 and 2.23 m. The infill is suggested by color variation in continuous masonry. Its edge and brick bonding are uncertain. |
| Finial | The 2012-2013 conservation account identifies the metal assemblies above the square seat. The KHS front photo and August 2026 oblique show three openwork wheels below a slender shaft and upper beads. | The openwork wheel profiles, seat details and metal colors are simplified. The modeled crown assembly above the fifth roof is 3.97 m high, estimated from photographs. The published figures of about 4.5 to 4.6 m may use different endpoints and were not used for its height. |

[KHS on-site sign record](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1123701890000&ccgbGbtype=IND&ccgbGbtypeNo=1&pageNo=1_5_0_0) [KHS digital record and photos](https://digital.khs.go.kr/recommend/chilgokV02.do) [NRICH conservation record](https://portal.nrich.go.kr/kor/inventoryUsrView.do?m_number=1425&menuIdx=)

## Blender verification

- The [courtyard oblique](chilgok-songnimsa-brick-pagoda-courtyard.jpg) shows the tall first shaft, progressively narrower eaves and the three wheels below the finial tip. The August 2026 photo shows the same silhouette, with more variable brick edges and a less regular stone rim. The camera pose is approximate.
- The [low oblique](chilgok-songnimsa-brick-pagoda-roof-courses.jpg) shows the widest first eave between courses that project below and recede above. The KHS front close view and Academy oblique show the same change in direction. The reimport check casts horizontal rays on two adjoining faces through all 73 documented roof courses and checks the five shaft spans, centered ground origin and total height.
- The focused GLB validator passed with zero warnings at **1,410,856 bytes, 18,176 triangles, one draw call and zero textures**. The asset uses original geometry and vertex colors. The public photographs informed visual comparison.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_chilgok_songnimsa_brick_pagoda.py -- --review`.

## Next regional revision

Queue **Deungnyang Station in Boseong** for a comparison of the two canopy returns. Its generator uses the same estimated span and projection on both faces. Compare the county guide and April 2024 forecourt photograph against the May 2017 platform oblique. The 2023 drone approach supplies an overhead cross-check for the relative outlines and can help identify the building corresponding to the two conflicting public locator pins. Revise canopy geometry only where the views establish the difference. Retest the roof silhouette in a full forecourt render and the canopy returns from close obliques on both sides. Keep the station unplaced pending independent footprint and bearing checks, within 835,384 bytes, 10,834 triangles, one draw call and zero textures. [Station baseline and dated views](boseong-deungnyang-station.md) [County guide](https://www.boseong.go.kr/download/tour/tour_guide_min.pdf#page=35) [Drone approach](https://www.youtube.com/watch?v=6zPfG0hJYXk)

## 한국어 요약

칠곡 송림사 오층전탑의 다섯 지붕과 금속 상륜부를 블렌더로 제작했다. 현장 안내판의 높이 16.1 m와 기단 너비 7.3 m를 적용했다. 국가유산 디지털 서비스의 수치는 높이 약 15.8 m와 너비 약 7.4 m다. 각 층의 너비와 높이, 벽돌 줄눈, 상륜부 세부 치수는 사진을 바탕으로 한 추정치다. 블렌더에서 GLB를 다시 불러와 전체 윤곽과 지붕의 내쌓기와 들여쌓기 73단을 두 면에서 검사했다. 국가유산청 지도 좌표는 임시 위치이며 기단 중심과 지면 높이, 실제 방위가 확인될 때까지 배치하지 않는다. 다음 수정 대상으로 보성 득량역의 양쪽 차양을 기록했다.
