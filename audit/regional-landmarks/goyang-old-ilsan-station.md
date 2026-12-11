# Former Ilsan Station, Goyang

## Round and scope

The worktree was clean at `0019ceff` after Jecheon Hanbyeongnu. Both tier-two candidates, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs and manifests. The regional hero files, manifests, Blender generators, runtime landmark inventory and active art worktrees showed no former Ilsan Station model or Goyang regional contribution. The asset wishlist calls for small station buildings and had no assignees or comments. Searches for Ilsan and 일산역사 returned no competing assignment. The open regional PR covers Busan Beomeosa. This round covers the one-story station exterior and its attached canopy. The modern station, exhibition fit-out, signage lettering and surrounding site furnishings are outside the model's scope. [Asset wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Evidence and dimensions

| Feature | Public evidence | Model |
| --- | --- | --- |
| Building and scale | KHS reports one timber story and 174.48 m² of building area. The OSM outline measures about 26.1 x 9.9 m in plan. Its simple rectangle can include overhangs and gives no measured wall dimensions. | The main wall rectangle is 22.80 x 7.10 m, plus a lower end outshot. The export spans 25.80 x 5.89 x 10.74 m including roofs and hoods. These are modeling estimates informed by the references and map scale. |
| Roof and elevations | The 2015 KHS forecourt oblique and the archived elevated and straight-on photographs show the long tiled roof, broad offset cross gable, lower end outshot, chimney and shallow entry hood. Goyang's exhibition-era platform photo corroborates the crossing roof and distinguishes the platform plaque from the forecourt plaque and transom. | Two intersecting roof volumes, raised tile courses, lighter rake boards, a lower end roof and separate entry hood. Ridge heights, slopes, roof color and window dimensions are estimated. |
| Platform canopy | The KHS close-up shows two timber diagonals meeting each post below a horizontal member. The canopy approach shows the underside boards, transverse members and open edges. The Goyang gallery shows the braced line in exhibition use. | The post, paired square braces, beam, transverse members and soffit are distinct geometry. Repeated spacing and section sizes are visual estimates. The platform wall openings and small projections are simplified. |

[KHS record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4413102940000&ctptUid=13898859682287301412) [2015 KHS forecourt photo](https://www.heritage.go.kr/unisearch/images/register/2021030508282904.JPG) [KHS elevated oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898242904202010634&type=T) [KHS straight-on forecourt view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898242904317010643&type=T) [KHS brace joint](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898242904364010647&type=T) [KHS under-canopy view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898242904387010649&type=T) [Goyang exhibition-era platform photograph](https://www.goyang.go.kr/visitgoyang/DATA/tourRsrc/20230103015211132_0eb0.jpg)

The KHS archive thumbnails and city gallery do not list capture dates for the individual detail photographs. Public images were used for visual comparison. The mesh and vertex colors were built in Blender, with no reference images embedded.

## Site and bearing

Goyang's exhibition-hall map gives WGS84 [126.768549, 37.683003]. The OSM station node and building outline identify the same building just northeast of the present railway. The KHS map pin [126.768535, 37.682966] is about 4 m southwest of the city marker. The archival elevated oblique shows the railway on the canopy side and the street on the forecourt side. This resolves the facing direction independently of the locator.

OSM nodes 4631850776 to 4631850777 give a long-axis bearing of about 118° true after scaling longitude by cosine of latitude. The forecourt-facing outward normal is about 28° true, and the trackside canopy faces the other way. The bearing is a map-derived estimate. The Blender origin is at ground level near the center of the main wall rectangle. The GLB uses meters, +Y up and local +Z toward the forecourt. Confirm the wall-center datum, true azimuth and grade against dated georeferenced imagery or a survey before placement. [Goyang map and gallery](https://www.goyang.go.kr/visitgoyang/www/tourRsrcView.do?key=205&searchCtgry=1669872887926&tourRsrcNo=530) [KHS map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4413102940000&pageNo=1_1_1_1) [OSM footprint](https://www.openstreetmap.org/way/468707077) [OSM station node](https://www.openstreetmap.org/node/9184365030) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright)

## Blender verification

The first reimport showed a gap at the roof-wall junction. The final model carries the upper wall and gable into the roof and limits the transom to the forecourt. After reimporting the final GLB into Blender 5.3, three Cycles renders were compared with the public references. All poses are illustrative.

- [Forecourt oblique](goyang-old-ilsan-station-forecourt.jpg) shows the long ridge, shallow offset cross gable, end outshot, chimney and entry hood in the order visible in the 2015 KHS photograph.
- [Platform oblique](goyang-old-ilsan-station-platform.jpg) checks the opposite gable and the continuous canopy with forked supports against the KHS archive and city platform view. The relative height and fascia are approximate.
- [Brace close-up](goyang-old-ilsan-station-brace.jpg) checks the two arms rising from one square post to the underside of the horizontal beam, as in the archived joint photo. The exact joinery and fasteners remain unresolved.

The focused landmark validator passed with 886,988 bytes, 11,358 triangles, one draw call, zero embedded images and zero warnings. The base is at Y=0. The export remains unplaced. Rebuild with `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_goyang_old_ilsan_station.py`.

## Next regional revision

Queue the Bonjeoksa Site Three-story Pagoda in Taebaek for the next revision. KHS documents a finial socket in the smallest roof stone, and the current Blender generator closes that roof with a cap. Compare the measured survey and an elevated view of the assembled monument to establish whether the socket is exposed today, then model it only if the evidence supports an opening. Check any supported recess from above and repeat the hill-backed silhouette. Retain the 2.97 m published reconstruction height, 358,632-byte and 6,796-triangle ceilings, one draw call, zero embedded images and unplaced status. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=3413201260000&ctptUid=13898859688436401933) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
