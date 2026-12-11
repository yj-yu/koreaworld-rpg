# Three-story Stone Pagoda in Sincheon-ri, Yeonggwang

The worktree was clean at `2f760d40`. The first two tier-two entries, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already have committed hero GLBs and manifests. The local model, manifest, generator and placement inventory and the live main and art asset trees showed no Yeonggwang or Sincheon-ri match. The wishlist had no claims and no open issue covered this site. The open regional PR concerns Busan Beomeosa, and Gyeongju Cheomseongdae has its own branch. Yeonggwang adds a county to the landmark inventory after the Yeongdeok round. [Asset wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The KHS designation puts the pagoda at Sincheon-ri 1226 in Myoryang-myeon. The March 1, 2026 approach photographs show it in the fenced enclosure beside the stone lantern and two relocated stupas. The asset covers the pagoda and visible footing. The designation map pin [126.527874, 35.252298] is a provisional WGS84 locator. The origin is at the footing center, with model ground at Y=0 in meters. Model +Z faces the visitor side shown in the photographs. The site enclosure is identified and the exact footing center, ground grade and geographic bearing still require a georeferenced check before placement. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123605040000) [March 1, 2026 approach and site sign](https://sajin365.net/m/3425)

| Published or observed evidence | Implementation and estimates |
| --- | --- |
| The photographed site sign gives a height of 3.50 m. The Academy gives 4.18 m and describes the lower pedestal as buried. The March 2026 close view shows the lower pedestal exposed and a rounded terminal above the crown seat. | Used the sign's 3.50 m as visible ground-to-tip. The sources give no common endpoints and the cause of the height difference remains unresolved. The square 1.94 m footing and rounded terminal profile are visual estimates. |
| The Academy gives heights of 0.62 m and 0.175 m for the first and second bodies. Its roof description records four underside corbel courses, two upper seating steps, steep slopes and lifted corners. | Used the two documented body heights. Eave spans of 0.91, 0.82 and 0.73 m, third body height, corner lift and corbel depths are estimated. |
| The Academy records two interior pilasters per lower pedestal face and one per upper face, in addition to corner pilasters. It describes a two-stone lower cap and a single upper cap. | Modeled both pilaster patterns, the seam on the lower cap's fascia and a continuous upper cap. Pilaster projection, cap bevels and stone finish are simplified. |

[Academy construction account and elevation photographs](https://encykorea.aks.ac.kr/Article/E0037217) [KHS description and digital records](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123605040000&ctptUid=13898859670340200387)

## Blender verification

- The [oblique approach render](yeonggwang-sincheonri-pagoda-approach.jpg) shows the same silhouette as the March 2026 close view, with a broad footing and stepped pedestal, one tall body beneath two short bodies, three diminishing roofs and a compact rounded crown. The comparison camera is approximate. The model has more regular masonry edges and lighter, more uniform stone. [March 1, 2026 oblique approach](https://sajin365.net/m/3425)
- The [low-angle roof render](yeonggwang-sincheonri-pagoda-soffits.jpg) shows the four courses under each eave and the upward turn at the corners. Blender rays on the reimported GLB verified 48 corbel samples, 24 lifted corner samples, 12 interior pedestal pilasters with clear gaps, and centered bounds of 1.94 x 3.50 x 1.94 m. Public images were consulted as reference for original mesh geometry and vertex colors. [Academy roof and pedestal detail](https://encykorea.aks.ac.kr/Article/E0037217)

The focused landmark check passed with 431,168 bytes, 5,904 triangles, one draw call, zero textures and zero warnings. Regenerate and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yeonggwang_sincheonri_pagoda.py -- --review`.

## Next regional revision

Carry forward Tongyeong Sebyeonggwan. The KHS guide counts 50 pillars and the current asset has 28 perimeter posts and simplified interior framing. Reconcile the post types and inner axes with the KHS floor plan and the 2002 rear interior survey photograph before revising. Compare the interior rows from the rear and recheck the courtyard silhouette. Preserve its unplaced status and existing ceilings of 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=UNI) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [KHS rear interior photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
