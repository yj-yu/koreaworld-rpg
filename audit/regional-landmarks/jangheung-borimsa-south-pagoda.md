# South Three-story Stone Pagoda of Borimsa Temple, Jangheung

The worktree was clean at `26d05ea8` after Damyang. Checked Jecheon Hanbyeongnu and Namwon Gwanghallu in tier-two order. Both have committed GLBs and manifests. Jangheung had no hero, manifest, generator or placement match in the local inventory. The live main, regional, regional batch and local-assets trees had no Jangheung or Borimsa asset. The wishlist had no assignees or comments, the Borimsa and Jangheung issue search was empty, and the open regional asset PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The Academy places the pair in its original courtyard, with the lantern between the towers. The Korea Heritage Service designation locator is WGS84 `[126.896264, 34.807744]` in longitude-latitude order, rounded from the group record. The courtyard photographs distinguish the south tower from the taller north tower. The asset covers the south tower and footing. The worship stone, lantern, north tower and enclosure are outside its scope. The model uses meters and +Y up with the footing center at Y=0 and local +Z facing the worship-stone side. The group locator is provisional for the individual tower. Placement awaits the surveyed footing center, grade and face azimuth. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113600440000) [Academy site record](https://encykorea.aks.ac.kr/Article/E0023323) [March 2, 2017 courtyard photographs](https://dapsa.kr/blog/?p=34713)

| Published or observed evidence | Implementation and estimates |
| --- | --- |
| The Academy gives 5.40 m for the south tower. KJAH 307 table 1 reports 0.166 m average upper pedestal cap thickness and a 0.039 m underside prop. | The mesh uses all three dimensions. The 3.05 m footing span, 1.84/1.44/1.05 m eave spans and intermediate tier heights are estimates from the front and side photographs. |
| The Academy describes a tall upper pedestal over a shallow lower pedestal, a rounded and square pair of first-body seating steps and five soffit courses under each upturned roof. | The mesh uses shallow pilaster relief, a segmented first-body seat and stepped soffits. The cap slopes, edge curves, corner lifts, joints and stone finish are simplified. |
| The Academy distinguishes the south tower's three bead rings from the north tower's five. The dated crown close-up also shows a separate canopy and jewel above the rings. | All three rings, canopy and jewel are separate profiles. Their radii and profiles are estimates. Fine carving and chips are omitted. |

[Academy construction account](https://encykorea.aks.ac.kr/Article/E0023323) [KJAH 307, table 1](https://www.kjah.org/upload/pdf/kjah-307-202009-002.pdf#page=4)

## Blender verification

- The [approach render](jangheung-borimsa-south-pagoda-approach.jpg) was compared with the March 2, 2017 south-tower front and side photos. The short lower pedestal, tall upper panel, tall first body, three shrinking roofs and stacked crown read in sequence. The render uses an approximate courtyard camera. [Front and side photographs](https://dapsa.kr/blog/?p=34713)
- The [low oblique render](jangheung-borimsa-south-pagoda-eaves-and-crown.jpg) shows the five projecting courses per roof and the three rings below the canopy. The published low oblique and crown close-up show the same arrangement, with irregular stone edges and carved detail. On the reimported GLB, rays checked 60 corbel samples, 24 lifted corners, eave midpoints and the gaps above all three rings from four directions. The checks also verified the centered 3.05 x 5.40 x 3.05 m envelope and base at Y=0. [Soffit and crown photographs](https://dapsa.kr/blog/?p=34713)

The focused check passed at 673,824 bytes, 9,288 triangles, one draw call and zero textures, with zero warnings. Geometry and vertex colors are original. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jangheung_borimsa_south_pagoda.py -- --review`.

## Next regional revision

Schedule Tongyeong Sebyeonggwan for the next revision round, carrying forward the Damyang audit's post-layout finding. The Tongyeong audit records 28 perimeter posts and a simplified interior frame, against the KHS total of 50 pillars. Before editing, compare the current inner post rows with the KHS floor plan and 2002 interior photo and reconcile which post types the guide counts. If the axes can be confirmed, check the revised layout from the rear interior camera and preserve the courtyard silhouette and existing ceiling of 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [2002 interior view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
