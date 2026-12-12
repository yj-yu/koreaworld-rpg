# Yeongwol Station House

## Selection

The worktree was clean at `2ca9ccdf`. Its latest asset commit added Old Hwabon Station in Gunwi. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed GLBs, manifests and generators when checked in tier-two order. The local asset and placement inventories and the active art refs showed no Yeongwol Station. The wishlist's rural station category had no assignees or comments. A search for Yeongwol and 영월역 found no issue, and the only open regional PR covered Busan Beomeosa. Yeongwol County already has the Jucheon pagoda, and this is its first station-house asset. Scope covers the station exterior and attached roofs. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Current site and scale

Yeongwol County identifies the Hanok-style station at 2106 Yeongwol-ro, Deokpo-ri, and records its completion in 1955. The forecourt and platform photographs dated 1 November 2026 show the same station house and distinguish the street side from the track side. The OpenStreetMap station-building polygon has the same address. Its trace places the plaza northwest of the building. The separately mapped station point is on the rail side. [Yeongwol County record](https://www.yw.go.kr/eng/contents.do?key=1051) [OpenStreetMap building way 852529617 v6](https://www.openstreetmap.org/way/852529617/history/6) [OpenStreetMap station point](https://www.openstreetmap.org/node/368636680)

| Evidence | Value |
| --- | --- |
| County record | One publicly described floor in the main station. The detached facilities are listed separately. |
| Map-derived envelope | About 53.2 m long and 12.9 m deep. The southwest end has a forecourt-side recess about 8.5 m long and 6.4 m deep. Dimensions come from projecting the OSM trace into a local metric plane. |
| Photo estimates | Main wall height 4.06 m to the upper band, main ridge body 7.12 m before ridge cap and end lift, and main entrance eaves about 4.62 m at center. The porch eaves project about 2.55 m beyond the wall. Bay spacing, roof junctions and bracket sections are approximate. |
| Export | 55.10 x 7.74 x 18.00 m in X/Y/Z, including the roof overhangs. Meters, +Y up, base at Y=0. The main footprint envelope is centered in plan. |

The manifest uses the provisional WGS84 envelope center **[128.4807282, 37.1823244]** in longitude/latitude. The outward normal of the mapped long wall is approximately **325 degrees true** toward the forecourt. Local glTF +Z faces that forecourt. The asset remains unplaced pending an independent georeferenced check of the mapped outline, true bearing and grade.

## Reference comparison

- The [forecourt render](yeongwol-station-forecourt.jpg) checks the long raised-end ridge, lower end volume and entrance gable set above a separate skirt of swept tiles. The 2011 oblique shows the long roof slope and projecting entrance return. The 2026 forecourt photo shows the current gable, plaster panels and painted timber frame. [2011 oblique by 김해시민](https://commons.wikimedia.org/wiki/File:Korail_Yeongwol_Station.jpg) [2026 forecourt photo by YanggoK](https://commons.wikimedia.org/w/index.php?oldid=1297683866)
- The [porch detail](yeongwol-station-porch-detail.jpg) shows the four round red posts on stone bases, layered painted bracket blocks, exposed rafter ends and recessed glazed entrance under the swept eaves. The construction is visible in the 2026 photograph. The model simplifies the painted ornament and uses a plain plaque. [2026 forecourt photo by YanggoK](https://commons.wikimedia.org/w/index.php?oldid=1297683866)
- The [trackside render](yeongwol-station-trackside.jpg) shows the principal four-post porch and the smaller gabled porch toward the northeast. The November 2026 photo and the county's oblique establish their relative positions. The smaller porch's support spacing, the obstructed openings at the ends and the upper roof junctions remain approximate. [2026 trackside photo by YanggoK](https://commons.wikimedia.org/w/index.php?oldid=1297683922) [County trackside oblique, capture date unlisted](https://www.yw.go.kr/eng/contents.do?key=1051)

Photographs served as visual references. The GLB and these three Cycles renders use original geometry and vertex colors. Camera poses approximate the reference approaches. Nineteen rays on the reimported GLB checked two points on the main ridge, the lower end roof, two gable peaks, eight porch posts, both recessed entrances and the eave lift on both sides. The focused asset check passed at **1,405,392 bytes, 24,833 triangles, one draw call, zero embedded images and zero warnings**.

Reproduce with `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_yeongwol_station.py -- --review` and `npm run assets:check -- --file public/models/heroes/yeongwol-station.glb --kind landmark`.

## Next regional revision

Carry forward the **Old Dangsa Island Lighthouse in Wando**. The KHS left-side photo provides a sight line along the ladder's upper termination. Compare it with a matched low side render of the existing straight stiles, which stop at 6.51 m in the generator. Check where the rails turn toward the dome before adding the returns and record any obscured fixings. Confirm the ladder termination and the tapered tower and gallery silhouette on the reimported GLB. Preserve the unplaced status and existing budget of 433,452 bytes, 10,892 triangles, two draw calls and zero embedded images. [Wando audit](wando-dangsa-old-lighthouse.md) [KHS left-side photograph](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=4413607310000&type=O&sn=4&isDetail=true)
