# Daejeonsa Three-story Stone Pagoda, Cheongsong

The clean regional worktree followed Hwaseong Yongjusa. The two tier-two landmarks, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs, manifests and generators. The hero inventory, manifests, placement metadata, regional worktrees and GitHub assignment search showed no Daejeonsa pagoda. Wishlist #63 had no claim for this site. Open regional PR #73 covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Present site and approach

The pagoda stands in front of Bogwangjeon Hall at Daejeonsa, 226 Gongwon-gil, Juwangsan-myeon, Cheongsong County. The November 2004 restoration report and later courtyard photographs establish one standing pagoda assembled from surviving material. The academy's temple article mentions two pagodas, consistent with the earlier pair discussed in the restoration report. The asset follows the single assembled tower visible in the 2021 views. [November 2004 restoration report](https://www.kbmaeil.com/article/200411231270485) [Academy temple record and photograph](https://encykorea.aks.ac.kr/Article/E0014717) [2021 frontal and oblique views](https://king6113.tistory.com/6716)

The manifest's provisional WGS84 locator is **[129.14593, 36.39671]** in longitude, latitude. It is approximately 8 m outward from the midpoint of the mapped hall's southwest long edge, based on the courtyard relationship in the frontal and oblique views. That edge suggests an approach around 235 degrees clockwise from true north, assuming the pagoda face follows the hall. Local +Z faces the approach. A georeferenced close aerial view or a site survey is still needed for the footing center, its actual face bearing and its base grade. The asset remains unplaced. [OpenStreetMap contributors, hall outline](https://www.openstreetmap.org/way/376622631)

## Evidence and dimensions

- The 2024 national park resource inventory describes two pedestal tiers, three stories, a tall first body and four roof underside courses. Its historical description counts two lower pedestal pilasters and one upper pedestal pilaster per face. The model uses the visible paired historic panels and their center seams on the reconstructed upper tier. The restoration report confirms that eight figural carvings were retained. [National park cultural resource data, public mirror](https://gmt.purpleo.kr/article/2048) [Restoration report](https://www.kbmaeil.com/article/200411231270485)
- The 2021 courtyard front and opposing obliques show a broad beveled footing, high upper pedestal, tall first body, three progressively narrower roofs and a small stacked crown. Panel photographs show different wear and carving poses. The procedural relief represents the broad masses of eight figures. Individual poses, tools, fractures and weathering remain generalized. [2021 views](https://king6113.tistory.com/6716)
- **Visual estimates in meters.** The overall height is 3.60, the square footing is 2.50 and the roof spans from lowest to highest are 1.54, 1.29 and 1.06. The first body is about 0.49 high and the relief is a few centimeters deep. The cited records establish construction counts and relative proportions. A measured height or section for the assembled pagoda was unavailable in those records.

## Verification

- The [courtyard oblique](cheongsong-daejeonsa-pagoda-courtyard.jpg) checks the two-tier pedestal, taller first body, decreasing roof spans, shallow corner lifts and compact stacked crown against the 2021 courtyard views.
- The [low oblique](cheongsong-daejeonsa-pagoda-soffits-and-panels.jpg) checks the stepped undersides and paired panel arrangement. On the reimported GLB, rays sampled four soffit reaches under each roof on each face, the three eave spans on each face and the relief against the adjacent surface for all eight panels.
- The focused check passed with **739,332 bytes, 17,816 triangles, one draw call, zero textures and zero warnings**. The bounds are 2.50 x 3.60 x 2.50 m in glTF axes, with +Y up and a centered base at Y=0. The mesh and vertex colors are original Blender geometry. Reference imagery was used for visual comparison.

Rebuild and verify with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_cheongsong_daejeonsa_pagoda.py -- --review`.

## Next regional revision

Queue the Buan Naesosa pagoda drip-groove corner review from the Hwaseong handoff. The Academy documents the groove, and the dated low and reverse views identify the faces to examine. Check the provincial survey and roof-stone drip-groove study for a site-specific underside section or close-up that shows whether the groove turns the corner. If the evidence supports a correction, check the revised corner in a low oblique and repeat the courtyard silhouette. Keep the model unplaced and retain the 3.46 m height, 1.43 m footing span, 442,820-byte and 8,588-triangle ceilings, one draw call and zero textures. [Hwaseong handoff](hwaseong-yongjusa-pagoda.md#next-regional-revision) [Buan baseline](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy description and bibliography](https://encykorea.aks.ac.kr/Article/E0012490) [31 January 2024 photographs](https://dapsa.kr/blog/?p=127000)
