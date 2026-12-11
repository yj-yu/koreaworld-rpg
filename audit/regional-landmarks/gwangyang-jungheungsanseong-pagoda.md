# Three-story Stone Pagoda of Jungheungsanseong Fortress, Gwangyang

## Selection and site

The worktree was clean at `47cb63f0` after the Hoengseong asset round. Both tier-two entries, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs and manifests. The hero, manifest, generator and placement inventory, other local art worktrees and live main and regional art trees showed no Gwangyang pagoda. The wishlist had no claims, issue searches for Gwangyang and 중흥산성 found no assignment, and the open regional PR covers Busan Beomeosa. Cheomseongdae has a separate branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

KHS and the Academy identify the standing pagoda at Jungheungsa, 263-100 Jungheung-ro, Okryong-myeon, Gwangyang. The KHS map link supplies the provisional WGS84 point `[127.607355149932, 35.0245400884225]`. Local +Z faces the photographed approach and +Y is up in meters. The model origin is centered on the lowest modeled slab at Y=0. Placement still requires checking the physical slab center, grade and front bearing against a georeferenced survey or aerial view. The surrounding worship stone, fence and temple buildings are outside the asset. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123601120000) [Academy record](https://encykorea.aks.ac.kr/Article/E0053983)

## Published evidence and estimates

| Published or visible evidence | Modeled extent or approximation |
| --- | --- |
| Gwangyang City and the Academy give an overall height of 3.8 m. The KHS front photo shows a wide double pedestal, a tall first body and two short upper bodies under successively narrower roofs. | Overall 3.80 m. Estimated square base span of 2.67 m, first body height of 0.71 m, and eave spans of 1.22, 1.04 and 0.91 m. Stone subdivisions and vertical splits are visual estimates. |
| KHS describes three soffit courses and level eave undersides. The Academy records uplift near the roof corners. | Three level stepped courses on each roof, with lift concentrated along the outer ends of the roof lip. Step heights and corner rises are estimates. |
| The Academy records three intermediate supports on each lower pedestal face. The upper pedestal has a center pier and paired relief, with differing subjects by face. The first body carries a seated figure on each face. | Modeled the three lower supports, the upper center pier and paired relief and the first-story seated relief fields. The figures are original low-relief masses with simplified anatomy and no face-specific iconography. Weathering, joints, carved ornament and the crown profile are approximate. |

[Gwangyang City dimensions](https://gwangyang.go.kr/tour/gallery.es?act=view&bid=0008&list_no=11001&mid=a30201030000) [KHS construction account](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123601120000&ctptUid=13898859667750200172) [KHS front photograph, capture date unlisted](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021042617272502.JPG)

## Verification

The [Blender approach render](gwangyang-jungheungsanseong-pagoda-approach.jpg) shows the broad double pedestal, taller first body and diminishing upper roofs seen in the KHS front photograph, from an approximate oblique that exposes the support courses and relief fields. The render uses more regular edges and simplified stone figures.

Blender reimport and ray checks verified all 12 face-level eave spans, 36 roof support depths, and the center pier and paired upper-pedestal relief on all four faces. The focused landmark check passed with zero warnings at 652,608 bytes, 6,884 triangles, one draw call and zero textures. The full manifest run reported zero errors and one existing origin warning for the wall AC unit.

## Next regional revision

Queue Tongyeong Sebyeonggwan for the next revision. The KHS guide records 50 pillars and the current model has 28 perimeter posts with simplified interior framing. Reconcile the interior post axes and types with the KHS floor plan and the 2002 rear interior survey photograph. Recheck the rear interior and the courtyard silhouette. Preserve the unplaced status and the existing budget of 1,149,924 bytes, 36,232 triangles, one draw call and zero textures. [Tongyeong baseline](tongyeong-sebyeonggwan.md) [KHS pillar count](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1113803050000&ccgbGbtype=IND) [KHS floor plan](https://digital.khs.go.kr/recommend/partRecordDetail.do?ctptNo=1113803050000&ichaccessoriesUid=13905501600410100130) [2002 rear interior survey](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984449977146421509&type=T)
