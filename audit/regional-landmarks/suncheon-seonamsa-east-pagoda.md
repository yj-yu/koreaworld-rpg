# East Three-story Stone Pagoda of Seonamsa Temple, Suncheon

## Selection and site

The worktree was clean at `cdce991a` after the Gwangyang Jungheungsanseong round. Both tier-two pavilions, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs, manifests, generators and audit renders. The local asset inventory, placement data, other art worktrees and live main and regional art trees showed no Seonamsa pagoda. Suncheon had no hero asset in this regional inventory. Wishlist #63 showed no assignee or comments, issue searches for Seonamsa found no active claim, and the open regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The designation and Academy account place the pair in front of Daeungjeon at 450 Seonamsa-gil, Seungju-eup. The Academy's individually labeled 2015 east-tower front and the KHS southwest view identify the modeled tower within that courtyard. The manifest uses the designation's **pair-level** WGS84 locator, [127.331204443346, 34.9964273194268], provisionally. The mesh origin is the center of the modeled footing at Y=0 in meters. Local +Z faces the modeled courtyard approach. A georeferenced plan or site survey still needs to locate the east footing center, check its grade and determine the true bearing. The west tower, modern fence and temple buildings are outside the asset. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123603950000&pageNo=1_1_1_1) [Academy account and 2015 images](https://encykorea.aks.ac.kr/Article/E0028794) [KHS southwest courtyard view, capture date unlisted](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037563863717656&type=T)

## Published evidence and modeled estimates

| Published or visible evidence | Modeled dimensions and approximations |
| --- | --- |
| The Academy gives a nominal height of 4.7 m in its description of the pair. The east-tower front shows a wide two-tier pedestal, high first body, two shorter upper bodies and a small stone at the crown. | The nominal height sets the model at 4.70 m. The 2.92 m square base, 0.83 m first body and 1.78, 1.43 and 1.22 m eave spans are visual estimates. The finial is an irregular stone proxy. |
| The Academy documents four soffit courses below each roof, two angular steps above and a nearly level eave underside. The 2015 image shows the eave edges lifting at the corners. | Four level support courses on each roof and two projecting steps above the sloped roof stone. Course depth, corner lift and roof-seat proportions are estimated. |
| The construction account identifies corner piers and one intermediate pilaster per face on each pedestal tier. The 2015 front also shows the tall upper pedestal wall below its projecting cap. | Original recessed panel profiles set back from the center and corner piers. Carving depth, individual stone joints, chips and finish are approximate. |

[Academy construction and height](https://encykorea.aks.ac.kr/Article/E0028794) [NRICH conservation archive, labeled east front, sides and rear, 2002](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=201)

## Verification

The [Blender approach](suncheon-seonamsa-east-pagoda-approach.jpg) was compared with the Academy's 2015 labeled front and the KHS southwest courtyard photograph. The broad pedestal, more prominent first body, three diminishing roofs and compact crown read in the export. The model has more regular stone edges and pilasters than the reference. The [low eave detail](suncheon-seonamsa-east-pagoda-soffits.jpg) shows the successive soffit steps and the upper roof seats described by the Academy. Cameras approximate the viewing angles. Both renders use the GLB reimported into Blender 5.3. Public images were viewed for reference only.

Reimported geometry checks measured all 12 face-level eave spans and all 48 soffit course depths, sampled the roof seats at three elevations per face and tested the pilaster relief on both pedestal tiers. The focused validator passed with zero warnings at 224,116 bytes, 4,224 triangles, one draw call, zero textures and bounds of 2.92 x 4.70 x 2.92 m with a Y=0 base.

## Next regional revision

Carry forward Tongyeong Sebyeonggwan for the next revision round. The KHS guide counts 50 pillars, and the asset audit records 28 perimeter posts with simplified interior framing. Reconcile post types and interior axes against the floor plan and 2002 rear interior photo before changing the geometry. If the axes are established, verify the interior rows from the rear and compare the courtyard silhouette. Keep the hall unplaced and within its existing 1,149,924-byte, 36,232-triangle, one-draw-call and zero-texture budget. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=IND) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [2002 rear interior](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
