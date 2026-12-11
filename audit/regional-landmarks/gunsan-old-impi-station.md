# Former Impi Station, Gunsan

## Selection and scope

The round began on a clean worktree at `f33e1920` after Boeun Palsangjeon. Both tier-two candidates, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs and manifests. Old Impi Station fulfills wishlist #63's rural station category in a city with no existing hero. Checks covered hero GLBs, manifests, generators, placement data, active art refs and local worktrees. Searches for Impi and 임피역 found no GitHub issue, and the active regional PR covers Busan Beomeosa. This asset covers the standing station house and its attached platform canopy, office projection and entry hoods. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and bearing

The Korea Heritage Service (KHS) designation lists 37 Seowonseokgok-ro, Impi-myeon, Gunsan. Its map locator `[126.864144, 35.953964]` is the provisional WGS84 origin. The OSM station outline and abandoned rail-station node corroborate this site. The road lies on the north side of the building, matching the road approach photo and the north elevation on survey sheet A-007. The long outline edge runs approximately 108.5 degrees true, giving a road-facing normal near 18.5 degrees. The survey elevations identify the opposite facade as the platform side. The tourism page's embedded pin falls roughly 314 m east of the registered site and was excluded from the placement evidence. The model stays unplaced pending a confirmed ground tie to the main block center, independent bearing validation and court/platform grade. The GLB uses meters and +Y up, with Y=0 at the base and local +Z toward the forecourt. [KHS designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4413502080000) [OSM outline](https://www.openstreetmap.org/way/1358094146) [OSM station node](https://www.openstreetmap.org/node/14289134644) [OSM road](https://www.openstreetmap.org/way/105107019) [KHS road approach, capture date unlisted](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236306106535850&type=T)

## Dimensions and construction

| Published evidence | How it was used |
| --- | --- |
| KHS describes a single story with a reported station building area of 86.48 m². The hipped office projects on the track side. | The registry area remains a separate source value. Multiplying the two survey grid spans already gives 98.38 m² before projections. The sources' area conventions remain unresolved. |
| The 2018 survey plan A-006 gives 17.140 m and 5.740 m across the main grid, with a 3.077 m wide office projecting 1.900 m. It shows three freestanding canopy posts, with 4.105 m and 3.215 m between their axes. | The model applies those spans, projection and post spacing. The canopy extends to the office return. At the return, the end support is integrated into the adjoining wall. |
| A-007 through A-009 show the long ridge datum at 6.582 m and transverse ridge datum at 7.532 m. The elevations record copper roofing in 440 x 440 mm pieces. | Both ridge heights are applied. Diamond seams suggest the copper sheets with regularized spacing. The chimney cap, wall and eave profiles, canopy and hood heights, individual opening sizes, timber sections and paint colors remain estimates. |

[KHS construction and repair record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4413502080000&ctptUid=13898859681539301347) [2018 KHS measured survey](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748267247900507&ctptNo=4413502080000&ctptUid=13898859681539301347) [A-006 floor plan](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13897468918171717911&type=L) [A-007 north elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13897468918189717912&type=L) [A-009 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13897468918214717914&type=L)

## Blender verification

The references were viewed for comparison. The asset uses original geometry and procedural vertex colors. These three renders were made in Blender 5.3 Cycles from the final reimported GLB. Camera positions approximate the public approaches.

| Check | Render | Comparison |
| --- | --- | --- |
| North forecourt silhouette | [Forecourt oblique](gunsan-old-impi-station-forecourt.jpg) | A-007 and the city entrance oblique show a transverse ridge higher than the long roof, a short hood under the gable, and tall sash. An early export carried the long eaves across the tympanum. The final valleys end the eaves at the gable rakes. |
| South platform silhouette | [Platform oblique](gunsan-old-impi-station-platform.jpg) | A-009 and the KHS platform oblique show the long shallow canopy ending at the projecting office beneath its own hip. The export follows that arrangement and uses simplified paired sash. |
| Canopy construction | [Post and rafter detail](gunsan-old-impi-station-canopy-detail.jpg) | The KHS underside photo shows diagonal braces at the timber posts and exposed members running back toward the wall. The render shows the brace meeting the fascia and the rafters visible underneath. Joinery, gutters and station board lettering are simplified or omitted. |

[Gunsan tourism photo set, capture dates unlisted](https://www.gunsan.go.kr/tour/m2093/view/305283) [KHS platform oblique, capture date unlisted](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236306311535861&type=T) [KHS canopy underside, capture date unlisted](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236306251535858&type=T)

The focused validator passed with 536,684 bytes, 6,858 triangles, one draw call, zero textures and zero warnings. Bounds are 18.33 x 7.98 x 8.89 m in GLB X/Y/Z order, with a Y=0 base.

## Next revision

Carry forward the Geochang Galgye-ri Three-story Stone Pagoda review queued in the Boeun round. The construction account describes two steps in the seat above the roof stones, while the generator uses a single ledge. The KHS southeast detail and low roadside view can test which tiers expose both steps. Compare a low oblique of the revised seats and a full three-roof silhouette. Preserve the unplaced asset's existing 582,508-byte, 11,640-triangle, one-draw-call envelope. [Boeun handoff](boeun-beopjusa-palsangjeon.md#next-revision-after-boeun) [Geochang baseline](geochang-galgye-pagoda.md) [KHS southeast detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802892522157543&type=T) [Construction photo account](https://12977705.tistory.com/8728111)

## Forecourt rainwater revision

This clean round followed the Sunchang handoff. Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed assets. Wishlist #63 had no claims, the open regional PR covered Busan Beomeosa, and an Impi issue search found no active assignment. [Sunchang handoff](sunchang-sunhwari-pagoda.md#next-regional-revision) [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The 2018 north elevation A-007 shows three rainwater drops, one near each outer wall corner and one just left of the cross-gable. The city's near oblique shows all three and resolves the offset between the eave and the wall. The KHS road view corroborates the arrangement of the roof, gable and entry hood. Its image metadata records September 2019; its distance limits what can be resolved about the fittings. [A-007 north elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13897468918189717912&type=L) [Gunsan forecourt oblique, capture date unlisted](https://www.gunsan.go.kr/upload_data/board_data/CULTURES/150589253703831.jpg) [KHS road view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236306106535850&type=T)

The three new drops follow the visible positions and turn in toward the wall under the eave. Their modeled section is about 0.08 m wide. Section size, elbow angles, terminations and finish are estimates. Clips and detailed gutter fittings are simplified. The roof's diagonal joints use folded profiles with the existing seam spacing to offset the cost of the pipe geometry. The published plan spans and ridge heights are listed above. The station remains unplaced with provisional WGS84 origin `[126.864144, 35.953964]`; exact site tie, true bearing and forecourt grade require independent validation.

| Check | Before | After |
| --- | --- | --- |
| Approximate forecourt oblique. The long roof and higher cross-gable frame the short entry hood as in the public views. | [Forecourt baseline](gunsan-old-impi-station-rainwater-baseline-forecourt.jpg) | [Forecourt revision](gunsan-old-impi-station-rainwater-revision-forecourt.jpg) |
| Detail at the right-hand corner in the photo. The elbow joins the eave edge to the vertical wall run. | [Elbow baseline](gunsan-old-impi-station-rainwater-baseline-east-elbow.jpg) | [Elbow revision](gunsan-old-impi-station-rainwater-revision-east-elbow.jpg) |

The before and after renders use matching cameras on the reimported GLBs. Blender ray checks recovered both published ridge heights and the modeled chimney top in both exports. Twelve facade probes picked up the new stems and elbows at heights of 0.8, 2.1, 3.4 and 3.7 m. Three upward probes confirmed the eave connections. The focused check passed with 481,748 bytes, 5,910 triangles, one draw call, zero textures and zero warnings. Bounds are 18.33 x 7.98 x 8.89 m in X/Y/Z order, with +Y up and the base at Y=0. Regenerate with `blender -b -t 5 --python-exit-code 1 -P scripts/blender/gen_hero_gunsan_old_impi_station.py`.

## Next regional revision after Gunsan

Queue the Jungheungsanseong Three-story Stone Pagoda in Gwangyang. The current upper pedestal uses matching low-relief shapes on all four faces. The Academy and Gwangyang City distinguish the paired guardians on the front, standing figures on the sides and bodhisattvas on the rear. Verify face attribution and visible profiles from the KHS photo set before changing any relief. Compare a full approach and a low two-face detail against the existing render. Preserve the 3.80 m height, 652,608-byte and 6,884-triangle ceilings, one draw call, zero textures and unplaced status. [Gwangyang baseline](gwangyang-jungheungsanseong-pagoda.md) [Academy record](https://encykorea.aks.ac.kr/Article/E0053983) [Gwangyang City construction notes](https://gwangyang.go.kr/tour/gallery.es?act=view&bid=0008&list_no=11001&mid=a30201030000) [KHS photo set](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123601120000)
