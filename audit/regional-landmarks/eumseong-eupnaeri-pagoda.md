# Eupnaeri Three-story Stone Pagoda, Eumseong

The worktree was clean at `29235d71` after the Haenam round. Both tier-two candidates, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already have committed GLBs and manifests. The regional worktrees, branch inventories, model files, manifests, generators and placement inventory showed no Eumseong pagoda asset. The open wishlist had no claims and the active regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

KHS records the move from Pyeonggok-ri to the forecourt of Gyeonghojeong in 1934. The county aerial photograph published on July 25, 2025 shows the pagoda in its enclosure beside the pavilion and pond. The October 2026 county register gives parcel Eupnaeri 817-2. The KHS map point is [127.691504258671, 36.9320955509897] in WGS84. It is a provisional origin. The model is centered at its footing at Y=0, with local +Z facing the modeled park approach. Placement still needs a georeferenced footing center, local grade and bearing. [KHS digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113301290000&ctptUid=13898859712770603974) [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113301290000) [2025 county photograph](https://v.daum.net/v/brlnc0xpyv) [2026 county register](https://www.data.go.kr/data/3039618/fileData.do)

| Published or observed evidence | Modeled dimensions and estimates |
| --- | --- |
| The Academy reports a height of 3.80 m. The account gives no measurement endpoints. | Used 3.80 m provisionally from footing to upper roof peak. The square 1.85 m footing and the 1.65, 1.43 and 1.24 m eave spans are visual estimates. The vertical splits and base exposure are approximate. |
| The Academy records a single pedestal, corner pilasters at the pedestal and each body stone, a plain underside to the pedestal cap and no seat molding atop the roof slabs. KHS and the Academy describe three support courses per roof and lifted eave corners. | The corner relief, support dimensions and curved eave profiles are approximations. The footing and stone finish are more regular in the model than in the photos. |
| The Academy and KHS descriptions mention a loose floral crown stone. The Academy park oblique and the county aerial published in 2025 show an exposed top roof without a discernible crown. | Followed the photographed silhouette. The dates of any changes to the crown and the Academy height datum remain unresolved. |

[Academy construction account and park photography](https://encykorea.aks.ac.kr/Article/E0043014) [KHS approach photo](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/thumb/1638593.jpg)

## Blender verification

- The [approach render](eumseong-eupnaeri-pagoda-approach.jpg) shows the tall single pedestal, broad cap, tall first body and three shallow roofs that narrow upward. It matches the Academy park oblique on the major masses. The camera angle, weathering and cap irregularity differ.
- The [soffit render](eumseong-eupnaeri-pagoda-soffits.jpg) shows three nested supports under each eave and the slight upward turn at the corners. Reimported Blender rays checked 36 course depths, 12 eave spans, 24 lifted corners and pedestal pilaster relief on four faces. The model bounds are 1.85 × 3.80 × 1.85 m with Y=0 at the footing. Public photographs informed original geometry and vertex colors.

The focused check passed with 156,828 bytes, 2,756 triangles, one draw call, zero textures and zero warnings. Regenerate and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_eumseong_eupnaeri_pagoda.py -- --review`.

## Next regional revision

Keep Tongyeong Sebyeonggwan queued for the next regional revision. The KHS guide counts 50 pillars and the current model has 28 perimeter posts and simplified interior framing. Reconcile the post types and inner axes against the floor plan and 2002 rear interior survey photograph before editing. Verify the resulting interior rows and retain the courtyard silhouette. Keep the hall unplaced and within its current 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=IND) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [2002 rear interior survey photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
