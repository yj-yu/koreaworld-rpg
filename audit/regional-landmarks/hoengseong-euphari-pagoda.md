# Euphari Three-story Stone Pagoda, Hoengseong

## Selection and site

The regional worktree was clean at `310060e6`. The last asset commit added Eumseong Eupnaeri. Both tier-two candidates, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already have committed GLBs, manifests and review records. The hero models, manifests, generators, placement inventory and active regional worktrees showed no Hoengseong hero. The remote main and regional art trees had no Euphari asset. The open wishlist had no claims, the open regional art PR covers Busan Beomeosa, and Cheomseongdae has its own worktree. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Academy and Hoengseong Cultural Center place the relocated pagoda in March First Park in Hoengseong-eup. The Academy gives the street address as 15 Taegi-ro. The KHS designation map supplies the provisional WGS84 point `[127.985318933995, 37.4922806365779]`. The KHS photograph shows the pagoda outdoors. The Academy oblique shows the same three-tier stack inside a shelter. The capture dates are unlisted and the shelter sequence is unresolved. This contribution covers the stone pagoda. Local +Z faces the modeled approach, with the lowest body centered on Y=0. Placement needs a georeferenced check of the actual stone center, ground level and face bearing through the shelter. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113200230000) [Hoengseong Cultural Center listing, posted 2021](https://hs-culture.or.kr/board/board.php?b_id=hsculture) [Academy entry, revised 2024](https://encykorea.aks.ac.kr/Article/E0043066)

## Dimensions and construction

| Published or visible evidence | Model dimensions and estimates |
| --- | --- |
| The Academy and local cultural center report 2.20 m overall. The original pedestal and finial are missing. The park photographs show a tall first body followed by two much shorter bodies. | Used 2.20 m from the exposed base to the top roof. The bodies are 0.62, 0.27 and 0.23 m high. The 1.21, 1.07 and 0.88 m eave spans, body widths and height splits are visual estimates. |
| KHS records four stepped courses below each roof, steep upper slopes and slightly lifted corners. The Academy describes broad corner pilasters on all body faces. | Approximated the four treads as 0.021 m high, the corner lift as about 0.01 m and the pilasters as shallow relief on a continuous body stone. |
| KHS reports an approximately 0.06 m opening for the lost finial on the third roof. | Modeled a 0.06 m recess. The 0.035 m depth is an estimate. The stone chips, surface mottling and irregular edges are simplified. |

[KHS construction account](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113200230000&ctptUid=13898859688688401955) [KHS outdoor oblique](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/thumb/1637907.jpg) [Academy sheltered oblique](https://devin.aks.ac.kr/image/130ce64b-800f-4b05-8f21-53dc47e6085c?preset=page)

## Blender verification

- The [approach render](hoengseong-euphari-pagoda-approach.jpg) shows the tall exposed first body, two shorter bodies and three steep roofs that taper upward, consistent with the outdoor and sheltered photographs. The camera is approximate and the model has more regular stone edges.
- The [soffit render](hoengseong-euphari-pagoda-soffits.jpg) shows four courses stepping inward below each roof and the recessed fields between corner pilasters. The reimported GLB check sampled 48 soffit depths and 12 eave spans across four faces, confirmed 12 pilaster profiles, measured the corner rise on all three roofs and probed the crown recess. The bounds are 1.21 × 2.20 × 1.21 m with base Y=0.

The focused landmark check passed at 156,092 bytes, 2,728 triangles, one draw call, zero textures and zero warnings. The mesh and vertex colors are original. Regenerate and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_hoengseong_euphari_pagoda.py -- --review`.

## Next regional revision

Carry forward Tongyeong Sebyeonggwan for the next revision. The KHS guide counts 50 pillars and the current model has 28 perimeter posts with simplified interior framing. Use the KHS floor plan and the 2002 rear interior survey photograph to reconcile the post types and inner axes. Verify the interior rows from the rear while matching the existing courtyard silhouette. Keep the hall unplaced and preserve its budget of 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=IND) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [2002 rear interior survey photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
