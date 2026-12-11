# Yongamsa East and West Three-story Stone Pagodas, Okcheon

## Selection

The round began with a clean worktree at `e9c0fb1f`, after Hanam Dongsa. The tier-two queue was checked in order. Jecheon Hanbyeongnu and Namwon Gwanghallu already have committed GLBs and manifests. The hero, manifest, generator and placement inventories showed no Okcheon landmark or Yongamsa duplicate. The local art worktrees and tracked art branch trees had no Yongamsa entry. The asset wishlist had zero comments or assignees, open issue searches for Yongamsa and 용암사 found no assignment, and the open regional PR covers Busan Beomeosa. Cheomseongdae has its own branch. [Jecheon audit](jecheon-cheongpung-hanbyeongnu.md) [Namwon audit](namwon-gwanghallu.md) [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and orientation

Treasure 1338 is the standing pair above the temple on the low knoll north of the main hall at San 51-1, Samcheong-ri, Okcheon-eup. The designation map supplies the provisional WGS84 locator `[127.564223954755, 36.2598244963343]` in longitude-latitude order. The Academy describes the towers side by side along an east-west axis on natural bedrock. The model places the east tower at local +X with +Z facing the modeled approach. The map locator alone gives no surveyed center or bearing. Both modeled bases share a flat datum at export Y=0. Placement requires a georeferenced check of each footing center, relative grade and the exact alignment. The GLB contains the towers and exposed footings. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123313380000) [Chungbuk heritage archive](https://archive.chungbuk.re.kr/prog/assetsDetail/0208/AS000000007929Pe1aE0/view.do?mno=0208_0_6344&searchFirst=6344) [Academy site description](https://encykorea.aks.ac.kr/Article/E0038803)

## Published evidence and modeled estimates

| Published or visible evidence | Model interpretation |
| --- | --- |
| The Academy assigns heights of 4.30 m to the east tower and 4.10 m to the west tower. NRICH lists 5.75 m with no tower or endpoints identified in its summary. | The generator uses the Academy's individual heights as nominal anchors. The 5.75 m figure remains unresolved. |
| Both have a tall first story, two much shorter upper stories and roof slabs with little reduction in span. | East body heights are 0.92, 0.28 and 0.27 m. East eave spans are 1.37, 1.31 and 1.24 m. The west profile uses the same proportions at its published height and 96.5% of the east widths. Eave lift and the three modeled support steps per level are visual estimates. |
| The Academy records corner pilasters on each face of the first body, multi-piece lower bases, four slabs in the lower cap, a raised border on the upper cap, and a surviving square finial seat, bowl and jewel. It records repairs to one base face and two upper west body blocks. | The mesh uses recessed stone joints, low cap relief and corner pilasters. The shared finial profile and color differences are simplified. The west repair boundary and roof-corner wind-bell holes need closer evidence. |
| The pair stands on bedrock with separate pedestals. | The east footing is estimated at 2.05 m square and the axes are 3.10 m apart. The export envelope is 5.11 m wide, 4.30 m high and 2.05 m deep. The surrounding rock, retaining elements, and access stair are outside the model. |

[Academy dimensions, construction and standing oblique](https://encykorea.aks.ac.kr/Article/E0038803) [NRICH conservation inventory](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=345) [KHS survey catalogue](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123313380000&ctptUid=13898859672233200544)

## Verification

- The [pair render](okcheon-yongamsa-twin-pagodas-approach.jpg) shows two separate two-tier bases, tall first stories, slight eave taper and both finials, as visible in the Academy's standing oblique. The rendering uses an approximate model-space camera. The real footings, eave edges and stone joints are less regular. The KHS designation thumbnail is an archival view with one tower incomplete and therefore documents a different condition. [Academy standing photograph, capture date unlisted](https://devin.aks.ac.kr/image/d358de11-930c-4a1a-88a7-64f01bebfbf1?preset=page) [KHS archival photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021052517044204.JPG)
- The [east detail render](okcheon-yongamsa-twin-pagodas-east-detail.jpg) shows the first-story corner relief and the low, stepped roof undersides visible in the Academy oblique. Reimported Blender geometry checks measured both ground-to-finial heights, all six eave spans and corner lifts, and the first-story pilaster and lower-cap seam depths on both towers. [Academy construction account and photograph](https://encykorea.aks.ac.kr/Article/E0038803)

Blender 5.3 Cycles rendered the reimported export. The focused validator passed with zero warnings at 487,064 bytes, 8,352 triangles, one draw call and zero textures. Both renders contain original geometry and vertex colors.

## Next regional revision

Queue Sebyeonggwan Hall in Tongyeong, carrying forward the open handoff from Hanam. The KHS guide records 50 pillars and the current GLB has 28 perimeter posts with simplified interior framing. Reconcile the inner post axes and types using the KHS floor plan and 2002 rear interior photo before editing. Check the supported changes from the rear interior and compare the full courtyard silhouette. Retain the hall's unplaced status and the existing ceiling of 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=IND) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [KHS rear interior photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
