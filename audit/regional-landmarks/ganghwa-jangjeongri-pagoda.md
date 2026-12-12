# Five-story Stone Pagoda in Jangjeong-ri, Ganghwa

The worktree started clean after the Goryeong Jisan-ri round. Both tier-two entries already had GLBs, manifests and audit records, so neither qualified for a new asset. No Jangjeong-ri entry appeared in the model or manifest inventory, active art branches, or the wishlist discussion. The open regional art assignment was Busan Beomeosa in PR #73. Ganghwa had no hero landmark in the inventory. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Present site and origin

The Korea Heritage Service registry and Ganghwa County identify the present site as Jangjeong-ri san 193, Hajeom-myeon, Ganghwa County, Incheon. The county describes the 1960 reassembly from scattered granite components and shows the standing remains on an enclosed hillside clearing. The KHS page supplies a provisional WGS84 pin of 126.420042864761 E, 37.7800208605254 N. Model front (+Z in the GLB) is the face in the KHS representative photo. Leave the asset unplaced until a mapped footprint or georeferenced site survey confirms the footing center, grade and true-north bearing. [KHS registry and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122300100000) [Ganghwa County site record](https://www.ganghwa.go.kr/tour/assets/trsptAllDetail.do?content_id=128824&trsptdiv=cultural)

## Dimensions and construction

| Feature | Published evidence | Modeled dimensions and estimates |
| --- | --- | --- |
| Surviving silhouette | The Academy of Korean Studies lists 3.50 m overall and records the loss of bodies three and above, the fifth roof and the finial. The KHS front and county oblique show four roofs and two bodies, with the upper roofs sitting directly on one another. | The 3.50 m height sets the scale. The rendered footing spans about 2.09 by 2.10 m. The pedestal cap top is estimated at 1.34 m, and the eaves are nominally 1.39, 0.99, 0.87 and 0.75 m wide from bottom to top. Depths, stone offsets and intermediate heights are visual estimates. |
| Pedestal and first body | The Academy describes four pedestal side slabs, corner relief, a single thick cap and a two-piece first body. The front photo shows the body seam and pedestal corner returns. | The front and rear panels are inset between two side slabs. The softened cap and block edges, the first-body joint width, and the continuous simplified ground footing are approximations. Individual footing joints and buried structure need survey evidence. |
| Eaves and support courses | The Academy describes four stepped courses below the first roof and three below roofs two through four, with shallow roof slopes and substantial corner losses. | Each stepped course is modeled in geometry. Widths, individual course heights, edge wear and corner chamfers are estimates. Small fractures, surface mottling and the precise asymmetry of the roof edges are simplified. |

[Academy construction account](https://encykorea.aks.ac.kr/Article/E0001536) [KHS front photo, EXIF dated 2009-07-08](https://www.heritage.go.kr/unisearch/images/treasure/1615330.jpg) [Ganghwa County oblique, capture date unknown](https://www.ganghwa.go.kr/foreigner/img/contents/treasures_photo3.jpg)

## Blender verification

- The [approach render](ganghwa-jangjeongri-pagoda-approach.jpg) reproduces the broad pedestal cap, tall split first body, abrupt reduction at the second body, and compact stack of upper roofs visible in the KHS front photo. The reference stones have rounder wear and a finer first-body joint.
- The [low oblique render](ganghwa-jangjeongri-pagoda-soffits.jpg) shows the tier transitions and stepped undersides. The county oblique confirms the short, stacked upper silhouette. Ray casts on the reimported GLB confirmed 13 course widths across the four roofs, the decreasing eave spans, setback of the second body, separation between the first-body blocks, Y=0 base and 3.50 m height.
- The focused asset validator passed with 190,548 bytes, 2,572 triangles, one draw call, zero textures and zero warnings. The GLB uses original Blender geometry and vertex colors. The reference photographs were viewed for comparison.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_ganghwa_jangjeongri_pagoda.py -- --review`.

## Next regional revision

Queue **Buan Naesosa Three-story Stone Pagoda** for the next revision round, carrying forward the Goryeong handoff. The generator treats the 12 mm drip groove as continuous. Check the NRICH underside sections and lower-angle site views for whether it turns the corners and where it meets the outer lip. Revise only what the evidence establishes, then compare the full courtyard silhouette and the same low oblique soffit view. Preserve the 3.46 m height, 1.43 m lower-pedestal span, 442,820-byte and 8,588-triangle ceilings, single draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 site views](https://dapsa.kr/blog/?p=127000)
