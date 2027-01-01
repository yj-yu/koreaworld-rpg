# Three-story Stone Pagoda in Sangnim-ri, Goheung

## Selection and site

The worktree was clean at `d2e7e4d6`. The previous regional asset was Changwon Jinhae Station. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both have committed GLBs, manifests and reviews. The hero inventory, manifests, generators and placement metadata showed no Goheung landmark. The wishlist had no claims and the open regional asset PR covers Busan Beomeosa. Cheomseongdae is assigned to its own branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Goheung County records the relocation from Pungyang-myeon office to the Buncheong Culture Museum in Duwon-myeon, at 99 Buncheongmunhwabangmulgwan-gil. The March 28, 2025 visit shows the pagoda outside, centered in a circular gravel bed in the museum courtyard. Its historical site and former office garden are distinct locations. The manifest uses the museum facility pin `[127.323169, 34.628185]` in longitude/latitude order. The model's local +Z faces the approximate approach. Validate the stone center, courtyard grade and geographic bearing before placing the asset. [County relocation list](https://tour.goheung.go.kr/front/M0000062/content/view.do) [Museum address](https://buncheong.goheung.go.kr/site/buncheong/54) [Public facility pin](https://rus.clubrichtour.co.kr/bbs/board.php?bo_table=public_museum_artgr&wr_id=1976) [March 2025 courtyard photographs](https://12977705.tistory.com/8728707)

## Dimensions and reference comparison

| Source evidence | Model estimates and treatment |
| --- | --- |
| The KHS record describes one pedestal carrying three bodies, each with corner pilasters. The courtyard front and obliques show the stepped footing, broad cap slab, taller first body, diminishing roof spans and restored stacked finial. | Overall 1.48 x 2.70 x 1.48 m in glTF X/Y/Z, in meters with +Y up and Y=0 at the footing center. Eave spans are 1.13, 0.99 and 0.89 m. With no scale measurement in the consulted sources, the envelope, body heights, relief and crown profile are estimates. |
| KHS records four soffit courses under each roof, slightly lifted eave ends and a drip groove. The 2025 face detail shows the stepped undersides and the irregular outer edges. | Each course rises 14 mm. The shallow continuous drip recess is 16 mm wide and 8 mm deep. These dimensions, exact groove route, corner continuity and corner lift are estimates. |
| The close photographs show weathered roof blocks, warmer pedestal stone and a carved lotus detail on the pedestal cap. | Original geometry and vertex colors approximate the stone. Irregular chips and the pedestal lotus and inscription are omitted. The museum and landscaping are outside the asset. |

[KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=3413601840000&ctptUid=13898859706988503515) [Courtyard face, oblique and detail photographs](https://12977705.tistory.com/8728707)

## Blender verification

The [approach render](goheung-sangnimri-pagoda-approach.jpg) shows the base and cap, tall first body, three progressively smaller roof stones and stepped crown visible in the museum obliques. The [soffit render](goheung-sangnimri-pagoda-soffits.jpg) shows the four stepped courses and the narrow recess outside them. Camera poses are approximate. The model has more regular edges than the stones in the photographs.

The reimported export passed bounds and grade checks, corner-rise checks on all three eaves, 12 eave-span measurements, 12 pilaster profiles, 48 soffit depth samples and 36 drip-groove samples. Those samples verify the modeled cross-section. The photographs and KHS description establish the feature, with the groove dimensions and continuity still to be measured. The focused validator passed at 283,796 bytes, 4,956 triangles, one draw call, zero textures and zero warnings.

Rebuild and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_goheung_sangnimri_pagoda.py -- --review`.

## Next regional revision

Queue the Buan Naesosa Three-story Stone Pagoda for the next revision round. The Academy describes a drip groove, and the 2024 courtyard sequence provides underside and opposite views. Obtain a scaled underside drawing or dated corner close-up to determine whether the groove turns the corner and where wear interrupts it. Revise the continuous 12 mm recess only if the additional evidence supports a change. Repeat the courtyard silhouette and low-oblique underside checks. Preserve the 3.46 m height, 1.43 m footing span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy entry](https://encykorea.aks.ac.kr/Article/E0012490) [2024 courtyard photographs](https://dapsa.kr/blog/?p=127000)
