# Five-story Stone Pagoda at Bingsansa Temple Site, Uiseong

The regional worktree was clean at `9e24d760` after the Hapcheon Haeinsa Jeongjungtap round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed tier-two GLBs and manifests. The Uiseong inventory contains the separate Tamni-ri pagoda. The local models, manifests, generators, placement inventory and regional branch tree had no Bingsansa match. The wishlist had no assignees or comments, the open regional PR covered Busan Beomeosa, and Cheomseongdae had its own branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

| Evidence | Finding |
| --- | --- |
| KHS locator and Uiseong County Geopark | Treasure 327 stands at Binggye-ri san 70 in Chunsan-myeon, inside Binggye Valley County Park. The KHS monument pin is **[128.755646798823, 36.2308026426701]** in WGS84 longitude and latitude. |
| Academy of Korean Studies | The recorded height is **8.15 m**. The front niche measures **1.53 m high, 1.16 m wide and 0.56 m deep**. The first body tapers above its corner stones. The one-level pedestal has a centered upright on each face, and five brick-like roofs have four underside and five upper steps each. The square base of the finial survives. |
| Modeled estimates | The footing is **5.36 m square**. Eave spans from bottom to top are **3.85, 3.52, 3.18, 2.90 and 2.63 m**. Footing exposure, other stone dimensions, joint positions, individual surface wear and color are interpretive. |

Local **+Z faces the niche** and **+Y is up**, with the center of the footing at ground level. The Academy's front oblique identifies the niche face, and the rear oblique shows the pagoda inside a fenced enclosure. The photos do not establish a true azimuth. The Wikidata location is roughly 33 m west of the KHS pin, so it only corroborates the general site. The GLB is unplaced pending independent confirmation of the footing center, the true niche bearing and ground elevation. Scope covers the standing pagoda. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123703270000&pageNo=1_1_1_1) [Uiseong County Geopark](https://www.usc.go.kr/geopark/page.do?mnu_uid=1766) [Wikidata location](https://www.wikidata.org/wiki/Q13426929)

## Silhouette and construction

- The [approach render](uiseong-bingsansa-pagoda-approach.jpg) shows the broad single pedestal, elongated first body, five narrowing stepped eaves and low square crown. Compare the Academy's 2014 front oblique and site overview (media `b5d58399` and `c73c774d`). The render uses simplified, more regular stone edges and joints. [Academy photographs and construction account](https://encykorea.aks.ac.kr/Article/E0043277)
- The [niche and soffit render](uiseong-bingsansa-pagoda-niche-and-soffit.jpg) shows the recessed opening under a separate lintel, the jamb returns, and the four progressively wider courses underneath the first roof. Compare the Academy's 2014 low oblique (media `5b229731`). Blender reimport checked the centered **5.36 x 8.15 x 5.36 m** envelope, seven samples of the niche interior and boundaries, and 45 samples across the four lower and five upper courses of the five roofs. Reference photos were used for visual comparison. [Academy close-up](https://encykorea.aks.ac.kr/Article/E0043277)

Original Blender geometry and vertex colors yield **1,318,784 bytes, 18,000 triangles, one draw call and zero textures**. The focused validator passed with zero warnings.

Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_uiseong_bingsansa_pagoda.py -- --review`. Check the asset with `npm run assets:check -- --file public/models/heroes/uiseong-bingsansa-pagoda.glb --kind landmark`.

## Next regional revision

Queue the **Anguksa temple-site pagoda in Dangjin** for the next revision round. Its current generator repeats the seated figure across the south, east and west faces. Compare those faces individually against the 2017 survey elevations and the Academy's relief photographs. Adjust the silhouette of a figure only where the evidence distinguishes it, then repeat the courtyard silhouette and compare the reliefs in focused oblique views. Keep the modeled height at 3.30 m and preserve the existing ceilings of 647,588 bytes, 8,660 triangles, one draw call and zero textures. Keep the asset unplaced. [Hapcheon handoff](hapcheon-haeinsa-jeongjungtap.md#next-regional-revision) [Dangjin evidence and baseline](dangjin-anguksa-pagoda.md) [Academy photographs](https://encykorea.aks.ac.kr/Article/E0034541)
