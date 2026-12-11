# Seven-story Stone Pagoda in Tappyeong-ri, Chungju

## Selection

The worktree was clean at `557048fb`. The preceding asset commit `8dd05388` added Yecheon Gaesimsa. Both tier-two candidates, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had committed generators, GLBs and manifests. Chungju had no matching landmark in the hero, manifest, generator or placement inventory, including the live main and three asset branch trees. The public wishlist had no Chungju entry, assignee or comment. Open art PR #73 concerned Busan Beomeosa. Cheomseongdae has a dedicated branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open asset PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and bearing

The designation puts the pagoda at 11 Tappyeong-ri, Jungangtap-myeon. Korea Tourism Organization identifies it in Jungangtap Park beside the Namhan River. The designation map pin gives provisional WGS84 `[127.8666301, 37.0158885]` in longitude-latitude order. The Academy's full-height photograph shows the mound approach and stairs leading toward the pagoda behind the fence. The export covers the stone exterior through its footing. Local +Z faces the review camera side and has no assigned geographic azimuth. Confirm the actual footing center, aligned face bearing, mound grade and approach clearance with georeferenced overhead imagery or a site survey before placement. [Designation and map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113300060000) [Korea Tourism Organization park record](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=85954) [Academy approach photograph, Yu Nam-hae, 2013](https://devin.aks.ac.kr/image/92f974a2-1ca2-44d7-ac61-77639438df67?preset=orig)

## Published dimensions and estimates

| Evidence | Model interpretation |
| --- | --- |
| KHS size fields give height 14.50 m and depth 5.50 m. The Academy corroborates the 14.50 m height. | The GLB is 5.50 x 14.50 x 5.50 m in X/Y/Z. Applying the depth to the footing and giving it the same width are modeling decisions. |
| The Academy describes a two-tier pedestal, seven roof stones with five underside steps apiece, raised eave corners and two stacked square crown blocks under a banded bowl and upturned lotus. It describes three intermediate plinth pilasters per lower face and two per upper face. | Footing courses, eave spans of 3.69 to 1.85 m, plinth panels, tier heights and crown dimensions are visual estimates. Stone joints, tool marks, corner bell holes and weathering are simplified or omitted. |
| The Chungbuk archive reports 18.6 m in its prose and 14.5 m in its size field. | The export adopts the 14.50 m stone height corroborated by KHS and the Academy. The archive's discrepancy is unresolved. The mound is outside the export. |

[KHS digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1113300060000&ctptUid=13898859665736200007) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0053906) [Chungbuk archive](https://archive.chungbuk.re.kr/prog/assetsDetail/0208/AS000000007850Ju9dC0/view.do?mno=0208_0_6335&searchFirst=6335)

## Verification

- The [approach render](chungju-tappyeongri-pagoda-approach.jpg) shows the broad two-tier pedestal below a tall first body and seven successively narrower roofs. The crown ends in a low flared lotus above two square courses. The model has more regular eave edges and masonry faces than the photographed pagoda. [Academy approach photograph, Yu Nam-hae, 2013](https://devin.aks.ac.kr/image/92f974a2-1ca2-44d7-ac61-77639438df67?preset=orig)
- The [low crown render](chungju-tappyeongri-pagoda-crown.jpg) exposes the two separate square courses, lotus edge and five stepped bearing bands under the upper eaves. The render simplifies the carved lotus and the bowl is partly hidden at this angle. Blender ray casts on the reimported mesh verified all five distinct underside heights on all four faces of all seven roofs, for 140 successful hits. [Academy crown detail, Yu Nam-hae, 2013](https://devin.aks.ac.kr/image/da5e6a26-5fa7-4abf-a48b-9de9fa9f2115?preset=orig)

Both views are Blender 5.3 Cycles renders of the reimported GLB. Camera poses are approximate and photos were consulted visually. The focused check passed with zero warnings at 575,572 bytes, 11,312 triangles, one draw call, zero textures and a centered Y=0 base.

## Next regional revision

Carry forward the Yeongju Buseoksa Stone Lantern revision. The Academy records two arched panels on each of the four faces of the lantern's square base stone, and the current asset omits them. Compare the Academy's lower assembly images with a close model oblique. Add the panels where the photographs establish their outline and position, then verify the count on every face and the full lantern silhouette. Preserve the 2.97 m height, 260,076-byte and 3,692-triangle envelope, one draw call and unplaced status. [Yeongju baseline](yeongju-buseoksa-stone-lantern.md) [Academy account and lower assembly photographs](https://encykorea.aks.ac.kr/Article/E0024300)

## Roof profile revision

The worktree was clean at `e2966634`, following the Geochang round. Both tier-two destinations have committed GLBs, manifests and generators. The Geochang audit queued Chungju, whose existing asset and placement inventory were checked before editing. Wishlist #63 had no matching entry, assignee or comments, and the open regional art PR covered Busan Beomeosa. [Geochang queue entry](geochang-galgye-pagoda.md) [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open art PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Academy records small bell-hanging holes at the roof corners. Plate 32 shows the stepped underside, but its crop does not identify a tier and corner with enough detail to establish a bore. The 2013 survey elevation and the Academy close views also leave the surviving hole layout unresolved. A tier-indexed set of close corner views or measured roof plans and sections showing the bores would support that edit. [Academy account](https://encykorea.aks.ac.kr/Article/E0053906) [Published detail, plate 32](https://uci.k-heritage.tv/data/ori/2205001/001/O/2205001-001-O00340.pdf#page=50) [KHS 2013 survey catalogue](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748264835900290&ctptNo=1113300060000&ctptUid=13898859665736200007)

The south survey elevation 1-2 and Academy lower-body oblique show thin eave rims and roof surfaces that flatten toward the edge. The baseline had tall rim faces and an outer slope steeper than the inner run. The revised rim is 12% of each roof stone's modeled height, down from 18%. The upper surface uses a flatter outer run and a steeper inner run to the seat. These ratios and the slope break are estimates from visual comparison. The source drawing and imagery were consulted as references for original geometry. [KHS 2013 south elevation 1-2](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000672882000976&type=T) [Academy lower-body oblique, capture date unlisted](https://devin.aks.ac.kr/image/7ee51acd-4322-4484-ad27-d0efc56e45af?preset=page)

| Check | Before | After | Reference and finding |
| --- | --- | --- | --- |
| Mound approach silhouette | [Baseline](chungju-tappyeongri-pagoda-baseline-approach.jpg) | [Revision](chungju-tappyeongri-pagoda-revision-approach.jpg) | The broad two-tier pedestal, tall first body, seven narrowing eaves with raised corners and short crown remain legible. The model regularizes the stone edges and excludes the mound. [Academy approach photograph, Yu Nam-hae, 2013](https://devin.aks.ac.kr/image/92f974a2-1ca2-44d7-ac61-77639438df67?preset=orig) |
| Lower roof slope and soffit | [Baseline](chungju-tappyeongri-pagoda-baseline-eaves.jpg) | [Revision](chungju-tappyeongri-pagoda-revision-eaves.jpg) | The close oblique shows the thinner rim and the flatter outer run above the stepped underside. The modeled slope break is faceted and the original stones have irregular joints and wear. [Academy lower-body oblique](https://devin.aks.ac.kr/image/7ee51acd-4322-4484-ad27-d0efc56e45af?preset=page) |

Both matched pairs use the same approximate cameras and lighting in Blender 5.3 Cycles on the reimported GLBs. Downward ray casts sampled two points on each run and confirmed that the inner slope exceeds the outer slope on all 28 roof faces. Upward ray casts checked all 140 soffit treads. Focused validation passed with zero warnings at 575,572 bytes, 11,312 triangles, one draw call and zero textures. Bounds are 5.50 x 14.50 x 5.50 m with the base centered at Y=0. WGS84 [127.8666301, 37.0158885] remains a provisional locator. The asset is unplaced pending validation of the footing center, grade, true bearing and approach clearance.

## Next regional revision after Chungju

Queue the Dopiansa Temple Three-story Stone Pagoda in Cheorwon. The Academy describes an ornamental recessed panel on each face of the lower octagonal pedestal, and the current export omits these carvings. Use the 2017 KHS archive and low courtyard views to establish which contours are legible on the extant stone, then verify supported relief in a base close-up and check the full three-roof silhouette from the courtyard. Preserve the 4.10 m height, 350,092-byte and 5,544-triangle budget, one draw call, zero textures and unplaced status. [Cheorwon baseline](cheorwon-dopiansa-pagoda.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0015906) [KHS survey listing](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123202230000&ctptUid=13898859668549200239)
