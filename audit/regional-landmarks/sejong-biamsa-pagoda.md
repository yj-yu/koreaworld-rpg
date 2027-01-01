# Three-story Stone Pagoda of Biamsa Temple, Jeonui, Sejong

The round started from clean HEAD `3ad4051e` after the Asan flagpole supports. The tier-two queue was checked in order. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both have committed GLBs, manifests and generators. The hero inventory, manifests, landmark metadata and active regional branch showed no Biamsa asset. Wishlist #63 had no assignees or comments, open issue searches for Biamsa and 비암사 found no assignment, and the open regional PR #73 covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and reference comparison

The pagoda stands in the courtyard in front of Geungnakbojeon at Biamsa, Dabang-ri 4, Jeonui-myeon, Sejong. Use the provisional WGS84 temple locator [127.192036, 36.611355] in longitude, latitude order. Local +Z in glTF faces the modeled approach side toward the courtyard entrance. The asset stays unplaced pending independent confirmation of the exact footing center, contact grade and geographic bearing. The reference gallery and March 2022 photos show different railings around the pagoda. The render isolates the stonework and immediate footing. [KHS designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2114500030000) [VisitKorea temple locator](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=80536) [VisitKorea courtyard description](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=4eb5cf5d-997d-417b-9e24-ff50aa0d7219)

| Feature | Source evidence | Modeled interpretation |
| --- | --- | --- |
| Scale and silhouette | The Academy encyclopedia gives an overall height of 4.05 m. The KHS oblique shows one tall pedestal, a tall first body, two shorter upper bodies, and a small rounded top on a square cap. | 4.05 m overall on an estimated 2.12 m square footing. Body heights, crown proportions and individual eave widths of 1.99, 1.58 and 1.32 m are estimates. The published height datum relative to the exposed footing is unclear. |
| Eaves | The heritage interpretation records four supports under each roof and sharply upturned corners. The March 2022 low frontal view shows the nested square supports under each projecting eave. | Four continuous, increasingly broad support courses per roof, set beneath the separate eave lip. Individual steps, roof profiles and corner rises are estimates. |
| Pedestal and body carving | The interpretation describes corner and center pillars on the pedestal and corner pillars on the body stones. The March 2022 front and side views show the pedestal panel relief. | The pillars are part of the stone cross section. The estimated pedestal field recess is 29 mm and the estimated body recess is 20 mm. Surface erosion, slab joints and footprint asymmetry are simplified. |

[Academy of Korean Studies height and construction record](https://encykorea.aks.ac.kr/Article/E0025194) [Heritage interpretation](https://dh.aks.ac.kr/~heritage/wiki/index.php/전의_비암사_삼층석탑) [KHS oblique photograph, capture date unverified](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/thumb/1643365.jpg) [March 6, 2022 multi-angle photographs](https://99sangk.tistory.com/5388?category=670197)

## Blender verification

The [courtyard render](sejong-biamsa-pagoda-courtyard.jpg) shows the single pedestal, abrupt reduction above the first body, three contracting eaves and the compact crown. The [low soffit render](sejong-biamsa-pagoda-soffits.jpg) shows the four ledges under each roof and the rise toward the corners. Compared with the photographs, the rendered stones have more regular edges and surface color. Camera positions approximate the reference viewpoints. The photos served as visual references and the GLB contains original mesh geometry and vertex colors.

Blender ray checks on the reimported GLB verified the narrowing body stones, twelve individual roof support spans, three mid-face eave spans, raised corners and the pedestal's recessed panels. Bounds establish a centered ground contact at Y=0 and a 4.05 m overall height. The focused validator passed at **426,436 bytes, 6,844 triangles, one draw call and zero textures**, with zero warnings.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_sejong_biamsa_pagoda.py -- --review`.

## Next regional revision

Queue the Naesosa pagoda in Buan. Compare the exported continuous 12 mm drip recess with the NRICH roof sections and the 2024 low and oblique photos. Check each corner for interruptions before revising, then repeat the existing courtyard and underside views if the evidence supports a change. Preserve the 3.46 m height, 1.43 m lower-pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures, and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 photographs](https://dapsa.kr/blog/?p=127000)
