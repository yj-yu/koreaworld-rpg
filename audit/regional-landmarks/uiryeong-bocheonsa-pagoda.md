# Uiryeong Bocheonsa Three-story Stone Pagoda

The worktree started clean at `e269a679` after the Yeongdong round. Both tier-two candidates already have committed GLBs and manifests. Uiryeong had no hero GLB, and searches of the local manifests, generators, placement inventory, branch trees and GitHub issues and PRs found no Bocheonsa match. Wishlist #63 has no Bocheonsa assignment. Open PR #73 covers Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

Treasure 373 stands near the entrance to Suamsa on the slopes of Byeokhwasan in Hari, Uiryeong-eup. The KHS designation locator gives provisional WGS84 `[128.234263821251, 35.3097461566871]` in longitude, latitude order. The 2021 local heritage dataset mirror puts its pin about 8.5 m away. Neither pin establishes the surveyed base center. The Blender approach faces local +Z in the meter-scaled, Y-up GLB. The asset remains unplaced pending footing center, grade and bearing validation. The nearby stupa and modern fence are outside the model footprint. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123803730000) [County site description](https://www.uiryeong.go.kr/tour/board/view.uiryeong?boardId=ATTRACTION&contentsSid=275&cpath=%2Ftour&dataSid=4414&menuCd=DOM_000000503003004000) [2021 dataset mirror](https://rus.clubrichtour.co.kr/bbs/board.php?bo_table=public_nvpc_cltur&wr_id=2189)

| Published evidence | Model interpretation |
| --- | --- |
| The KHS digital catalogue lists 4.34 m height and 2.43 m depth. The Academy gives 4.57 m height. | The model adopts the KHS pair, with an estimated matching transverse span. The measurement endpoints behind the 0.23 m height difference remain unresolved. |
| KHS and the Academy describe two pedestal tiers, offset corner supports and a lower cap assembled from two long slabs holding two shorter inserts. A central pilaster appears on each lower-tier face. | Lower cap joints and the lower-only center pilasters are modeled. The exact joint widths and fitted shoulders of the corner support blocks are unresolved. |
| Both accounts describe five soffit courses per roof, upturned corners and a surviving square finial base. | Eave spans of 1.35, 1.15 and 0.93 m, body widths, rise per step and roof curvature are visual estimates. The missing finial ornament is absent. |

[KHS digital catalogue](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123803730000&ctptUid=13898859669485200318) [Academy construction account and photos](https://encykorea.aks.ac.kr/Article/E0023558)

## Blender verification

- Compared the [model approach](uiryeong-bocheonsa-pagoda-approach.jpg) with the KHS oblique and the Academy's near-square view. The broad lower cap, tall first body, three narrowing eaves and low square finial base match the main silhouette. The model has more even joints and simpler stone wear. Reference capture dates are unlisted and the model camera pose is approximate. [KHS oblique](https://www.heritage.go.kr/unisearch/images/treasure/1622535.jpg) [Academy side view](https://devin.aks.ac.kr/image/072bc31a-d496-405f-a2d6-6fcc237411a1?preset=orig)
- Compared the [model soffits](uiryeong-bocheonsa-pagoda-soffits.jpg) with the Academy's low oblique. The five stepped bands and lifted corners are visible on the three roofs. Blender ray casts on the reimported GLB checked 60 soffit positions, 12 eave extents, the lower-only center pilasters, and the four exposed lower cap pieces plus a joint. [Academy soffit detail](https://devin.aks.ac.kr/image/504a11df-f609-4623-acf1-62159026208f?preset=orig)

The focused check passed at 482,008 bytes, 9,480 triangles, one draw call and zero textures or warnings. GLB bounds are 2.43 x 4.34 x 2.43 m with a centered Y=0 base. Regenerate and check the model and both renders with `blender -b --python-exit-code 1 --python scripts/blender/gen_hero_uiryeong_bocheonsa_pagoda.py -- --review`.

## Next regional revision

Queue Geochang Galgye-ri for the next revision, carrying forward the Yeongdong handoff. The construction account describes two steps above the roof stones, while the generator shows one ledge. Compare the KHS southeast view and roadside photographs before deciding which tiers support a second step. Verify any supported change in a low oblique and the full three-roof silhouette. Keep the landmark unplaced within its 582,508-byte, 11,640-triangle, one-draw-call budget. [Yeongdong handoff](yeongdong-yeongguksa-pagoda.md#next-regional-revision) [Geochang baseline](geochang-galgye-pagoda.md) [KHS detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802892522157543&type=T) [Roadside construction account](https://12977705.tistory.com/8728111)

## Corner support revision

The worktree was clean at `b34dec46` after the Yeongcheon Sinwol asset. Both tier-two pavilions have committed GLBs and manifests. The Yeongcheon handoff queued this Uiryeong revision, and the checked inventories show one Bocheonsa asset and no placement. Wishlist #63 has no assignees or comments, and open PR #73 covers Busan Beomeosa. [Yeongcheon handoff](yeongcheon-sinwol-pagoda.md#next-regional-revision) [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Academy describes a right-angle rebate at each of the four corners to catch the two adjoining base stones. The KHS oblique and Academy near-square view show the exposed offset at the foot of the lower pedestal. Fence bars and grass obscure parts of the joints. The baseline uses a level rectangular top on each support. The revision adds a recessed seat behind a continuous L-shaped shoulder, with an estimated 45 mm lip width and 60 mm seat depth. The photos establish the exposed offset, and the construction account establishes the rebate. The hidden stone boundaries, exact rebate profile and weathering remain approximate. [Academy construction account](https://encykorea.aks.ac.kr/Article/E0023558) [Academy side view](https://devin.aks.ac.kr/image/072bc31a-d496-405f-a2d6-6fcc237411a1?preset=orig) [KHS oblique](https://www.heritage.go.kr/unisearch/images/treasure/1622535.jpg)

- The [baseline approach](uiryeong-bocheonsa-pagoda-approach.jpg) and [revised approach](uiryeong-bocheonsa-pagoda-revision-approach.jpg) use the same approximate camera. The two pedestal levels, tall first body, three narrowing roofs and square finial base retain the silhouette visible in the KHS view.
- The [front corner](uiryeong-bocheonsa-pagoda-revision-footing.jpg) and [opposite corner](uiryeong-bocheonsa-pagoda-revision-opposite-footing.jpg) show the raised shoulders wrapping the two exposed faces. Blender reimport checks located the four corners of each seat and sampled both arms and the elbow of every lip. The existing checks for bounds, soffits, eaves, pilasters and lower cap seam still pass.

Focused validation passed at 479,896 bytes, 9,464 triangles, one draw call and zero textures or warnings. Meter-scale bounds remain 2.43 x 4.34 x 2.43 m with +Y up and a centered Y=0 base. The KHS locator remains provisional at WGS84 `[128.234263821251, 35.3097461566871]`. Placement awaits a surveyed footing center, grade and true bearing.

## Next regional revision after Uiryeong

Queue Uljin Jukbyeon Lighthouse for a gallery railing review. The IALA elevated oblique shows an intermediate horizontal member on visible gallery bays. The generator has uprights and a top rail. Compare the IALA view with the dated ground approach to establish where the intermediate members are visible, then verify the open gallery and tower silhouette with a close oblique and full approach. Preserve the 15.60 m height and existing limits of 105,248 bytes, 1,504 triangles, four draw calls and zero textures. Keep the asset unplaced pending bearing and grade validation. [Uljin baseline](uljin-jukbyeon-lighthouse.md) [IALA elevated oblique](https://heritage.iala.int/content/uploads/2023/09/Photo-7.jpg) [August 2022 ground approach](https://www.ibiblio.org/lighthouse/krulji.htm)
