# Three-story Stone Pagoda of Sudeoksa, Yesan

The regional worktree started clean at `c5f346e1` after Ulleung Taeha Lighthouse. Tier two already had GLBs, manifests and generators for Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu. Both were passed over to avoid duplicate assets. The hero inventory, manifests, placement registry, regional batch branch and GitHub issue search showed no Sudeoksa pagoda asset or assignment. Wishlist #63 had no assignees or comments. The open regional PR #73 covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and source dimensions

The Korea Heritage Service identifies the designated three-story pagoda at 79 Sudeoksa-an-gil, Deoksan-myeon, Yesan County. Its map link gives WGS84 **[126.622645998349, 36.6631399062818]** in longitude, latitude order. The reference approach shows the pagoda in the Daeungjeon courtyard with the hall behind it, distinguishing it from the temple's other pagodas. The coordinates serve as a provisional locator. Local +Z faces the courtyard approach, and the center of the footing is at Y=0. Confirm the footing center, grade and true bearing against a registered site plan or georeferenced view before placement. [Korea Heritage Service designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113401030000) [VisitKorea temple listing](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=96644) [Courtyard photographs by younghwan, 29 October 2008](https://dapsa.kr/blog/?p=34651)

| Feature | Published or observed evidence | Model interpretation |
| --- | --- | --- |
| Scale and silhouette | The Academy of Korean Studies reports a height of 4 m. The axial photograph shows a tall first body and compact upper stories over a broad two-tier pedestal. | Overall height is 4 m. The square footing span of 2.72 m, story and pedestal heights, and eave spans of 1.28, 1.10 and 0.93 m are visual estimates. The height record gives no survey datum. |
| Pedestal | The Academy describes three footing steps and carved upright relief on both pedestal tiers. The oblique shows the rise from the shallow lower tier to the tall upper tier. | The tread sizes, cap slopes and relief depths are estimated. The prominent central and corner pilasters visible in the photographs are modeled. |
| Eaves and crown | The Academy describes four roof support courses, mostly level eaves with small corner lifts, losses on the first and second roof stones, and the square crown base integral with the third roof. The oblique shows a broad bite at one first-roof corner. | Four courses sit beneath each slightly lifted eave. The two corner losses are simplified, with the second-roof loss placed approximately. The third roof and square crown base share one continuous mesh profile. The rounded crown profiles and small joints are estimated. |

[Academy construction and height record](https://encykorea.aks.ac.kr/Article/E0031279) [Dated axial, oblique and reverse views](https://dapsa.kr/blog/?p=34651)

## Blender verification

The [courtyard approach](yesan-sudeoksa-pagoda-approach.jpg) was compared with photograph 003 for the low lower base, taller upper base, descending roof widths and compact crown. The [eave detail](yesan-sudeoksa-pagoda-eaves.jpg) was compared with photograph 002 for the projecting roof supports and cut-back first roof corner. The result captures the main forms in the source views. The dressed edges, granite finish and smaller chips are simplified. Current fine weathering and hidden stone joints still need closer dated photographs or measured drawings. Only original geometry, vertex colors and review renders are included.

Blender reimport checks cover centered 2.72 x 4.00 x 2.72 m glTF bounds, all three eave spans, twelve corbel widths, the center relief on both pedestal tiers and the first-roof corner loss relative to its intact counterpart. Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yesan_sudeoksa_pagoda.py -- --review`.

The focused GLB and manifest validators passed with 493,372 bytes, 8,928 triangles, one draw call, zero embedded textures and no warnings.

## Next regional revision

Carry forward the Buan Naesosa pagoda for the next revision round. The Academy records a drip groove, while the current model uses an estimated continuous 12 mm recess. Seek a site-specific underside drawing or clear corner close-up that shows whether the groove continues around the corners. Use the January 2024 low and reverse courtyard views to identify the corresponding faces. Revise only if the new evidence resolves the corner detail. Repeat the low-oblique detail and courtyard silhouette checks. Preserve the 3.46 m height, 1.43 m footing span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy construction description](https://encykorea.aks.ac.kr/Article/E0012490) [January 2024 photographs](https://dapsa.kr/blog/?p=127000) [NRICH survey catalogue](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046)
