# Three-story Stone Pagoda of Naesosa Temple, Buan

## Selection

The worktree was clean at `46278eed`, following the Ulsan former Namchang Station round. In queue order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both had committed GLBs and manifests. The local hero, manifest, generator and placement inventories and the live main and asset branch trees had no Buan or Naesosa match. Open issues showed no Naesosa assignment, the wishlist had no assignees or comments, and open PR #73 covers Busan Beomeosa. The contribution models the pagoda in Daeungbojeon courtyard. The hall, rope enclosure, sign and grounds are outside the asset scope. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and evidence

The KHS map pin for the pagoda is **[126.587016659127, 35.6174731758099]** in WGS84 lon/lat order. Buan County gives 243 Naesosa-ro, Jinseo-myeon, and identifies the feature in front of Daeungbojeon. The dated approach photographs confirm the courtyard setting and the offset from the hall stair. The pin is provisional. Local +Z is the approach from across the courtyard toward the hall. A surveyed or independently mapped stone-base center, absolute face bearing and contact grade are still needed before placing the asset. The GLB is in meters with +Y up and its origin centered at Y=0. [KHS pagoda locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113501240000) [Buan County designation](https://www.buan.go.kr/tour/board/view.buan?boardId=BBS_0000242&dataSid=246532&menuCd=DOM_000000210002008000) [Courtyard photographs by younghwan, 31 January 2024](https://dapsa.kr/blog/?p=127000)

| Feature | Published or observed evidence | Model interpretation |
| --- | --- | --- |
| Scale | The national park cultural-resource entry gives an overall height of **3.46 m** and a lower-pedestal width of **1.43 m**. | The lower pedestal cap uses the published width. The square depth, precise ground exposure and layer dimensions are estimates. |
| Pedestal | The Academy of Korean Studies describes a low lower tier with center and corner pilasters, a two-piece lower cap, and a taller upper tier with a one-piece cap and moldings. The rear photograph shows the split seam. | The model has two cap pieces with a narrow joint, shallow pilaster relief and separate upper molding profiles. Joint width and alignment, the amount of buried footing and finer masonry joints remain approximate. |
| Taper and crown | The dated approach and reverse views show the first body much taller than the upper two, with narrower roof stones above it and two rounded crown stones on a square seat. | All three body heights and eave widths reduce upward. The nominal roof widths are 1.03, 0.87 and 0.70 m. Corner pilasters, tapered roof slopes, small edge losses and crown dimensions are modeled from visual proportions. |
| Roof underside | The Academy describes three stepped support courses and a water-break groove. The county counts four supports. The dated low view shows multiple bands and a separate outer lip. | Three inner courses plus the grooved outer lip follow the Academy's more detailed profile. The groove is a simplified continuous 12 mm recess. The exact course count convention, groove section and loss around individual corners need close inspection. |

[National park cultural-resource data, public mirror](https://gmt.purpleo.kr/article/116) [Academy of Korean Studies construction description](https://encykorea.aks.ac.kr/Article/E0012490) [County description](https://www.buan.go.kr/tour/board/view.buan?boardId=BBS_0000242&dataSid=246532&menuCd=DOM_000000210002008000) [Dated front, underside and rear photographs](https://dapsa.kr/blog/?p=127000)

## Blender verification

- The [courtyard render](buan-naesosa-pagoda-courtyard.jpg) approximates the 2024 approach. It shows the low lower pedestal and taller upper pedestal, the abrupt reduction above the first body, and the paired crown at the top. The photographs show more irregular erosion than the simplified edge geometry.
- The [low oblique render](buan-naesosa-pagoda-soffits.jpg) exposes the stepped bands beneath all three eaves. On the reimported GLB, nine horizontal rays checked the three increasing support widths per roof. Nine vertical rays compared the groove against its flanking underside surfaces and confirmed the recess at each roof.

The focused validator passed with **442,820 bytes, 8,588 triangles, one draw call and zero textures**, with bounds of 1.43 x 3.46 x 1.43 m in glTF axes and a base at Y=0. The original Blender geometry uses vertex colors. The photographs served as visual references. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_buan_naesosa_pagoda.py -- --review`.

## Next regional revision

Queue former Gokseong Station, carrying forward the Ulsan handoff. The Gokseong baseline identifies simplified or omitted supports under the main eave. Compare the 15 April 2017 street oblique and the county gallery's opposite approach to locate the main-eave supports and distinguish them from the entry-hood braces. Capture the matching full roof and offset cross-gable, plus a below-eave detail of the supported bays. Preserve the existing envelope of 633,108 bytes, 8,098 triangles, one draw call and zero textures. Keep the station unplaced pending its documented site checks. [Ulsan handoff](ulsan-old-namchang-station.md#next-regional-revision) [Gokseong baseline](gokseong-old-station.md) [April 2017 street photograph](https://commons.wikimedia.org/wiki/File:Oldgokseongst.jpg) [Gokseong County gallery](https://www.gokseong.go.kr/tour/experience/village?idx=9&mode=view)
