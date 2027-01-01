# Five-story Stone Brick Pagoda in Hyeon-ri, Yeongyang

The worktree was clean at `02b91b18` after Jincheon. The tier-two queue was checked in order. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both have committed GLBs, manifests and generators. The hero inventory, manifests, generators, checked art branches and landmark metadata had no Yeongyang hero or matching pagoda. Wishlist #63 had no assignees or comments, the open issue search found no Yeongyang assignment, and the open regional PR #73 covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

Treasure 2069 stands at Hyeon-ri 464, Yeongyang-eup, in the open temple grounds near the Banbyeoncheon. The KHS designation map gives the provisional WGS84 locator [129.114161, 36.650477] in longitude, latitude order. The centered model base is at Y=0 and local +Z faces the recorded south niche. Exact azimuth, footing center and present ground level need independent confirmation before placement. The 2024 footing repair is listed in the registry. Its final exposed geometry remains unresolved, so this export isolates the pagoda and its immediate footing from the wider platform and temple grounds. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123720690000) [KHS record and repair chronology](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123720690000&ctptUid=13898859704239503283)

| Feature | Source evidence | Modeled interpretation |
| --- | --- | --- |
| Overall height | KHS lists 6,980 mm. Its height datum in relation to the outer platform is unclear. | 6.98 m from the modeled footing to the crown. |
| Roof profile | The designation-era oblique shows five stepped roofs above a tall first body. The July 2020 designation coverage reports an 81-degree outer-eave taper. | The five estimated outer spans are 3.32, 2.93, 2.59, 2.28 and 2.04 m. End-to-end taper is 80.66 degrees above horizontal. Individual course heights, the 2.73 m footing width and crown dimensions are estimates. |
| South niche and masonry | Designation coverage describes 12 first-body masonry courses and a south-facing niche. The KHS archive close-up shows raised scrollwork on a stone jamb beside a recessed opening. The designation-era oblique shows the framed opening with a protective grille. | Twelve first-body courses and a real blind recess behind two light stone jambs. Opening width, jamb shapes, scroll details, grille pattern, masonry bond and niche depth are estimated. |

[KHS designation-era oblique](https://www.heritage.go.kr/unisearch/images/treasure/2020072712561600.JPG) [KHS niche close-up, capture date unknown](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984737333085762949&type=T) [July 2020 course description](https://www.imaeil.com/page/view/2020072711450691764) [July 2020 taper figure](https://view.asiae.co.kr/article/2020072712095168062)

## Blender verification

The [south oblique render](yeongyang-hyeonri-stone-brick-pagoda-south-oblique.jpg) reproduces the reference's tall first body, broad lower eave, shorter upper stages and small crown. The [niche render](yeongyang-hyeonri-stone-brick-pagoda-niche.jpg) exposes the sill, both scroll-bearing jambs and the space behind the grille. The model simplifies the irregular stone faces, the historic relief pattern and the crown, and the verification cameras approximate the photographed views. Reference imagery was used for visual comparison. The GLB contains original mesh geometry and vertex colors.

Blender ray checks on the reimported GLB verified body and eave spans on all four faces at each tier. Focused probes hit the niche back between the grille bars, the center grille bar, the projecting jambs and solid masonry at equivalent heights on the other three faces. The bounds check verified the centered ground base and 6.98 m height. The focused validator passed with 1,389,908 bytes, 40,846 triangles, one draw call, zero textures and zero warnings.

Reproduce with `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_yeongyang_hyeonri_stone_brick_pagoda.py -- --review`.

## Next regional revision

Queue the exposed footing of the Hyangseongsa Site Three-story Stone Pagoda in Sokcho, carrying forward the Jincheon handoff. Survey A-07 gives edge lengths of 3.299 and 3.341 m on one axis and 3.297 and 3.273 m on the other. Compare A-07 and the A-18 south elevation with the conservation report to establish which edges correspond to the visible lowest course in the existing 3.60 m export. Compare the baseline and revised footing from a low oblique and recheck all three roofs from the approach. Preserve the 4.33 m modeled height pending datum reconciliation, the existing ceilings of 709,180 bytes and 15,468 triangles, one draw call, zero textures and unplaced status. [Sokcho audit](sokcho-hyangseongsa-pagoda.md) [November 2018 footing survey](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952162222659&type=T) [November 2018 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000952435222680&type=T)
