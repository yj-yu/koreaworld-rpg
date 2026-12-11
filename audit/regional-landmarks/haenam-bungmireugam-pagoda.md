# Bungmireugam Hermitage Three-story Stone Pagoda, Haenam

The worktree was clean at `8ac2ba28` after the Yeonggwang round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests and reviews. The local GLB, manifest, generator and placement inventory and the remote asset trees had no Haenam or Bungmireugam entry. The open wishlist had no claims, and the open regional PR concerns Busan Beomeosa. Gyeongju Cheomseongdae has its own worktree. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The KHS designation pin is [126.63090217, 34.47482548] in WGS84. The April 6, 2025 approach shows Treasure 301 at the hermitage beside low boulders and the interpretation plaque. The eastern pagoda is visible separately across the valley. The model covers the pagoda and its masonry footing. Its local +Z faces the photographed approach, with the footing centered at Y=0 in meters. The exact footing center, ground grade and geographic bearing require a georeferenced check before placement. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123603010000) [April 2025 approach](https://lovemountains.tistory.com/entry/두륜산전남-해남-고즈넉한-북미륵암과-동백숲길)

| Published or observed evidence | Modeled dimensions and estimates |
| --- | --- |
| The Academy gives 4.00 m. The KHS digital catalogue lists 4630 and the NRICH conservation database lists 7.5 m. Their height endpoints could not be reconciled. | Used the Academy's explicitly stated 4.00 m as provisional footing-to-crown scale. The 2.20 m square footing and individual vertical divisions are visual estimates. |
| The approach views show two pedestal levels, a tall first body, successively narrower eaves and a short crown. The Academy describes a lower cap of multiple slabs and a single upper cap. | Estimated eave spans of 1.40, 1.14 and 0.91 m. Defined the lower cap's visible front joints and approximated the other faces. |
| The Academy identifies four first-body slabs, upper bodies each of one stone, four/four/three roof-support courses, slight corner lift and the surviving crown seat and floral remnant. | The slab recesses, corbel depths, lift and crown profiles are approximations. Stone finish and irregular weathering are simplified. |

[Academy construction account and 2015 photograph](https://encykorea.aks.ac.kr/Article/E0015286) [KHS digital catalogue](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123603010000&ctptUid=13898859669086200285) [NRICH dimensions and 2002 conservation views](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=196)

## Blender verification

- The [approach render](haenam-bungmireugam-pagoda-approach.jpg) reproduces the silhouette of the April 2025 approach and the KHS oblique, with its two levels of pedestal, tall lower body, three diminishing roofs and compact crown. The approximate camera shows more of the right return and the rendered stone is more regular than the reference. [KHS oblique photo](https://www.heritage.go.kr/unisearch/images/treasure/1619025.jpg)
- The [soffit render](haenam-bungmireugam-pagoda-soffits.jpg) shows the four lower, four middle and three upper courses and the upward turn at the corners. Blender rays on the reimported GLB checked 44 course depths, 12 eave spans and 24 corner samples across all faces. Reimported bounds were 2.20 x 4.00 x 2.20 m, centered with the base at ground level. Public images informed original Blender geometry and vertex colors.

The focused asset check passed with 350,924 bytes, 4,772 triangles, one draw call, zero textures and zero warnings. Regenerate and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_haenam_bungmireugam_pagoda.py -- --review`.

## Next regional revision

Carry forward Tongyeong Sebyeonggwan for the next revision. The KHS guide counts 50 pillars and the existing model has 28 perimeter posts plus simplified interior framing. Use the KHS floor plan and 2002 rear interior survey view to reconcile post types and confirm inner axes before editing. Verify the revised rows from the rear interior and compare the courtyard silhouette. Keep the asset unplaced and preserve the existing ceilings of 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=IND) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [2002 rear interior survey photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
