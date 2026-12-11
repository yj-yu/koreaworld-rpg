# Nine-story Stone Pagoda of Unjusa Temple, Hwasun

## Selection

The worktree was clean at `1dbb9286` after Hamyang Seungansa. The tier-two check found committed GLBs, manifests and generators for Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, in queue order. The hero, manifest, generator, audit and placement inventories had no Hwasun Unjusa counterpart. Wishlist #63 had no comments or assignees, PR #73 covers Busan Beomeosa, and Cheomseongdae has a dedicated branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The designation record identifies the standing pagoda in Doam-myeon, Hwasun, at Yonggang-ri San 36. Its map control gives the provisional WGS84 locator `[126.879201036192, 34.9232926352116]` (longitude, latitude). The Academy places the pagoda beside the route from the temple gate to the main hall. The heritage photo shows two adjoining faces and the surrounding open valley. Its capture date and camera bearing are unspecified. The review camera approximates that oblique with local +Z as the front. Verify true bearing, exact footing center and approach grade before placing the asset. [Designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123607960000) [Designation photo](https://www.heritage.go.kr/unisearch/images/treasure/1619338.jpg) [Academy site and construction description](https://encykorea.aks.ac.kr/Article/E0040380)

- **Published dimension.** The Academy gives the overall height as 10.7 m. Its description records a rock footing with three to four carved steps, a recessed pedestal capped by the first roof, double diamonds with flowers on the body faces, and a conical crown with a ring element. [Academy description](https://encykorea.aks.ac.kr/Article/E0040380)
- **Modeled estimates.** The rock bounds are 4.01 x 3.25 m in plan. The estimated roof widths taper from 2.89 to 1.23 m. Course heights, corner lift, crown profiles, four footing treads and carved relief depths are visual estimates. The mesh regularizes surface erosion, simplifies the flower relief, and omits individual slab seams and the documented V-shaped soffit incisions. Reference images were used for visual comparison. All delivered geometry and vertex colors are original.

## Verification

- The [approach render](hwasun-unjusa-pagoda-approach.jpg) shows the rock footing, tall paneled pedestal, nine narrowing roofs and compact crown seen in the designation photograph. The modeled edges are more regular than the weathered stone. Blender BVH rays confirmed the nine progressively narrower projected roof edges on the reimported GLB. [Designation photo](https://www.heritage.go.kr/unisearch/images/treasure/1619338.jpg)
- The [carved stonework render](hwasun-unjusa-pagoda-carved-stonework.jpg) shows the double diamonds above the first roof. Horizontal Blender BVH probes on all four faces of that body confirmed two separate groove bottoms and the raised stone between them. The modeled 14 mm and 12 mm depths are illustrative. [Academy carving description](https://encykorea.aks.ac.kr/Article/E0040380)
- The focused landmark check passed with zero warnings. The GLB is 313,592 bytes, with 5,052 triangles, one draw call and zero textures. Its Y-up bounds are 4.01 x 10.70 x 3.25 m with the origin at ground level on the tower axis.

## Next regional revision

Queue the Changnyeong Suljeong-ri East Pagoda upper cap, carrying forward the Hamyang audit. The generator uses a continuous cap profile. The 2018 measured survey's printed page 43 documents the four-slab plan. Check where the plan and elevations establish visible joint exits, then verify a close oblique and the full silhouette after revision. Preserve the 5.75 m height, 561,944-byte and 11,092-triangle budget, one draw call, zero textures and unplaced status. [Hamyang queue entry](hamyang-seungansa-pagoda.md) [Changnyeong baseline](changnyeong-suljeong-east-pagoda.md) [2018 measured survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)
