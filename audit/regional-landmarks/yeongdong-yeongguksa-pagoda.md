# Yeongdong Yeongguksa Three-story Stone Pagoda

The worktree was clean at `846c7c28` after the Jinju Cheonggoksa round. Jecheon Hanbyeongnu and Namwon Gwanghallu, in queue order, both had committed GLBs and manifests. The local heroes, manifests, generators and placement inventory and the live main and art branch trees showed no Yeongguksa match. Wishlist #63 had no assignees or comments. Korean and English searches found no matching issue or PR, and open regional PR #73 covers Busan Beomeosa. Cheomseongdae has its own branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and bearing

Treasure 533 stands in the Daeungjeon courtyard at 225-35 Yeonggukdong-gil, Yangsan-myeon. The 2008 frontal photograph shows the standing pagoda against the hall uphill. The county and Academy describe the courtyard face as eastward, following the hall. The designation locator gives provisional WGS84 `[127.610713905151, 36.1583335575777]` in longitude-latitude order. The export centers the pedestal at Y=0 in meters, uses +Y up and faces the carved door toward local +Z. Exact footing center, grade and face azimuth remain unverified. The asset is unplaced. The scope covers the stone structure within its footprint. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123305330000) [County site description](https://www.yd21.go.kr/site/tour/html/sub02/020201.html) [2008 courtyard approach](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0000900119)

## Dimensions and construction

| Published evidence | Model interpretation |
| --- | --- |
| Chungbuk Archibium reports 3.41 m and discusses the 2005 dismantling and restoration. The Academy reports 3.15 m. | The export uses 3.41 m. The measurement endpoints are unavailable, so the 0.26 m difference remains unresolved. The 1.95 m square footing and other individual dimensions are visual estimates. |
| The Academy describes a two-tier pedestal, three broad roof stones with raised corners and four support courses under each roof. | Photo-based eave spans are 1.38, 1.15 and 0.91 m. Corner rise, soffit depth and block heights are estimated. The two pedestal tiers follow the visible massing. The documented pedestal carving patterns and bell holes are omitted from this version. |
| The first-story door has a double raised border, two leaves, one lock and two round handles. The photographs show a compact rounded crown above the upper roof. | The door uses shallow modeled relief. The profiles of the lock and handles, as well as the crown ornament and weathering, are simplified. |

[Chungbuk archive](https://archive.chungbuk.re.kr/prog/assetsDetail/0208/AS000000007887Ok7vC0/view.do?mno=0208_0_6347&searchFirst=6347) [Academy dimensions and construction](https://encykorea.aks.ac.kr/Article/E0037236) [KHS 2018 survey project listing](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748267748900553&ctptNo=1123305330000&ctptUid=13898859670542200403)

## Blender verification

- The [courtyard render](yeongdong-yeongguksa-pagoda-courtyard.jpg) was compared with the KHS oblique and the Academy's opposite oblique. The broad lower pedestal, upper cap projecting past the first roof, three narrowing roofs with upturned eaves and rounded crown read at courtyard distance. The model has more regular edges and simpler surface wear. Photo capture dates are unlisted and the render viewpoint is approximate. [KHS oblique](https://www.heritage.go.kr/unisearch/images/treasure/1617067.jpg) [Academy oblique](https://devin.aks.ac.kr/image/254aaa2c-c75e-4b96-b9a5-857d378f1f40?preset=orig)
- The [door and soffit render](yeongdong-yeongguksa-pagoda-door-soffits.jpg) was compared with the frontal photograph published in May 2008 and the Academy description. The carved frame, center seam, pair of rings and transverse lock appear together under the first eave. Blender ray casts on the reimported GLB checked the paired handles and lock, 48 soffit samples and 12 eave extents. [Frontal photograph published May 2008](https://ojsfile.ohmynews.com/STD_IMG_FILE/2008/0514/IE000907826_STD.jpg)

The focused validator passed with 444,632 bytes, 7,788 triangles, one draw call, zero textures and zero warnings. Exported bounds are 1.95 x 3.41 x 1.95 m with a centered Y=0 base. Regenerate the GLB and both renders with `blender -b --python-exit-code 1 --python scripts/blender/gen_hero_yeongdong_yeongguksa_pagoda.py -- --review`.

## Next regional revision

Queue the Geochang Galgye-ri pagoda roof seats for the next round. The construction account describes two steps above the roof stones and the generator uses a single ledge. Use the KHS southeast detail and roadside photos to establish which tiers visibly support a second step. Verify the seats in a low oblique and retain the full three-roof silhouette. Keep the asset unplaced within its existing 582,508-byte, 11,640-triangle, one-draw-call budget. [Jinju handoff](jinju-cheonggoksa-pagoda.md#next-regional-revision) [Geochang baseline](geochang-galgye-pagoda.md) [KHS southeast detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802892522157543&type=T) [Roadside construction account](https://12977705.tistory.com/8728111)
