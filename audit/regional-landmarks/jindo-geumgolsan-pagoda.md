# Jindo Geumgolsan Five-story Stone Pagoda

## Selection and site

The worktree was clean at `89aa5359` after the Icheon Jung-ri round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed GLBs, manifests and generators. The local hero, manifest, generator and placement inventories and the live main and regional art branch inventories had no Geumgolsan asset. The wishlist had no comments or assignments and listed city halls, rural railway stations and Han River pylons under landmarks. Searches for Geumgolsan and 금골산 returned no issue or PR. The sole open PR was the Busan Beomeosa revision. Jindo had no existing landmark manifest. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The pagoda stands at Geumseong Elementary School, 58 Geumgol-gil, on parcel Dunjeon-ri 356-2 in Jindo County. The county's 2026 inventory corroborates the parcel and NRICH records the 2011 dismantling and repair at the same site. The KHS map pin gives provisional WGS84 longitude and latitude **[126.292486693719, 34.53741327621]**. Local +Z faces the near-front comparison camera. The model stays unplaced until the pedestal center, grade and azimuth of that face are confirmed. The scope covers the exposed pagoda geometry. [KHS record and map pin](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123605290000) [County inventory](https://www.data.go.kr/data/3069658/fileData.do) [2011 repair record](https://portal.nrich.go.kr/kor/inventoryUsrView.do?m_number=1383&menuIdx=597)

## Dimensions and construction evidence

| Feature | Public evidence | Model interpretation |
| --- | --- | --- |
| Scale and silhouette | The Academy reports 4.50 m overall and describes a narrow, unusually tall first body, short upper bodies and five broad roofs. The KHS front photograph shows the narrowing eaves and round cap. | The published 4.50 m sets the total height. The 1.50 m maximum width and depth, 1.08 m first-body height and 1.50, 1.28, 1.08, 0.91 and 0.64 m roof spans are visual estimates. |
| Roof undersides | The Academy records 5/5/4/5/3 soffit courses from bottom to top and slant-cut corner undersides. Its low oblique shows the steps and lifted corners. | The export has individual square-ring steps and a rising planar cut near the ends of each eave. Tread widths, rises and cut angles are approximate. |
| Base and crown | The Academy describes a single pedestal with corner and middle pilasters and an unornamented capstone, a buried groundstone, and a surviving rounded finial. | The visible pedestal has a plain cap and shallow pilaster relief. The model ends at the visible pedestal foot. Stone joints and weathering are simplified. |

[KHS near-front photograph](https://www.heritage.go.kr/unisearch/images/treasure/1619268.jpg) [Academy description and image gallery](https://encykorea.aks.ac.kr/Article/E0007594) [Academy low oblique](https://devin.aks.ac.kr/image/918b5f37-4272-4cf9-a284-ef05efa79a67?preset=page)

The photo capture dates and precise measurement datum are unresolved. The front and oblique photographs were used for visual comparison. The GLB contains original geometry and vertex colors.

## Blender verification

- The [near-front render](jindo-geumgolsan-pagoda-approach.jpg) shows the single pedestal and cap, elongated first body, five roofs tapering toward the top, and the round finial in the same order as the KHS photo. The tallest body occupies roughly a quarter of the total height. Modeled edges are more regular than the worn stone visible in the photograph.
- The [low oblique render](jindo-geumgolsan-pagoda-soffits.jpg) shows the short upper bodies, projecting stepped soffits and clipped eave corners visible in the Academy oblique. Blender verified the 1.50 x 4.50 x 1.50 m centered bounds at Y=0 on the reimported GLB. It matched 88 upward rays to the expected tread elevations across all four faces and confirmed greater underside height at one eave corner per roof.
- The focused landmark checker passed with 427,916 bytes, 8,300 triangles, one draw call and zero embedded images.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jindo_geumgolsan_pagoda.py -- --review`.

## Next regional revision

Queue the Taebaek Bonjeoksa Site Three-story Pagoda for the next revision round, carrying forward the Icheon handoff. The KHS construction record describes a finial socket and the current generator closes the top roof with a solid cap. Compare the measured survey and an elevated restoration view to determine if the socket is exposed. If the evidence supports an edit, verify the recess from above and recheck the hill-backed silhouette. Keep the existing 2.97 m height and the current ceilings of 358,632 bytes, 6,796 triangles, one draw call and zero textures. The Taebaek asset remains unplaced. [Icheon handoff](icheon-jungri-pagoda.md#next-regional-revision) [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=3413201260000&ctptUid=13898859688436401933) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
