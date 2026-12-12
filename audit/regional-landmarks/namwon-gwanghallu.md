# Namwon Gwanghallu Pavilion

## Scope and inventory

The worktree was clean at `ee09feb2`. The latest asset commit `cedeeb82` contains tier-two candidate 1, Jecheon Hanbyeongnu. Namwon was next in the queue. The hero GLBs, manifests, generators and placement inventory contained no Namwon Gwanghallu asset. Searches for Gwanghallu and 광한루 returned no issue. Wishlist #63 had no assignment or comments, and the open regional PR #73 covers Busan Beomeosa. The active asset branches and local worktrees were checked for competing work. One new exterior covers the pavilion and its two attached structures within Gwanghalluwon. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Architectural references and dimensions

| Feature | Evidence | Model |
| --- | --- | --- |
| Main pavilion | Heritage register records five front bays, four side bays, a paljak roof and double eaves. AKS describes square stone piers beneath the timber columns. | Six major pond-facing post lines, open undercroft and shallow plinth. |
| Main post grid and deck | A-05 plan scale bar gives about 15.3 x 10.9 m from the outer main post centers. A-06 elevation gives about 2.4 m from grade to the deck and 11.9 m to the raised ridge tips. These are readings rounded from the public survey thumbnails. | 15.30 x 10.90 m grid, 2.37 m deck, 12.00 m overall. |
| East Yoseongak | Three by two bays from the designation account, with an ondol room. A-05 shows the shallower east wing aligned with the pond-side deck and stepped in at the rear. A-06 shows a lower wing roof and a raised joining section. | Approximately 9.7 x 5.45 m at the outer posts. Shared deck, masonry lower enclosure and a lower roof with an intermediate junction. |
| North Wolrang | One by three bays and single eaves. A-05 shows the rear attachment at the middle bay, and A-07 through A-09 show the roof descending in three sections. | Approximately 3.2 x 7.4 m stair post grid and three descending roof sections, with a timber flight to the main deck. |

[KHS digital register](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123502810000&ctptUid=13898859668960200274) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0005330) [Scale-bar survey sheets](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274) [July 2026 designation coverage](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated)

Thicknesses, tile pitch, stone profiles, stair risers, apron openings and exact roof joins are modeling estimates. The bracket carving, decorative paint, doors and plaque lettering are simplified or omitted. Public images and scans were used for observation and scale readings. Meshes and vertex colors were authored in Blender.

## Site and bearing

The heritage register identifies the building at Cheongeo-dong 78, Namwon. The official map control returns WGS84 [127.379771273587, 35.4039546620623], within the main pavilion outline on OSM. The geometry origin is the main plinth center, at ground height. The manifest uses the rounded official locator provisionally.

OSM way 666037082 identifies the same building and shows the stepped east extension. The west-to-east direction of its pond-side edge (nodes 6235574177 to 6235574176) is approximately 97 degrees true, using longitude scaled by cosine of latitude. Its parallel north edge (6235574172 to 6235574173) gives approximately the same bearing. The outward pond-facing normal is therefore about 187 degrees true, consistent with the documented south-facing elevation. OSM is the source of the angular estimate. A georeferenced survey or recent orthophoto is still needed to validate the exact center, angle and grade before runtime placement. Local +Z faces the pond and local +Y is up. [Official map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123502810000&pageNo=1_1_1_1) [OpenStreetMap building](https://www.openstreetmap.org/way/666037082) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright)

## Blender verification

The exported GLB was reimported into Blender 5.3 and rendered with Cycles from four illustrative viewpoints. The camera poses approximate the source approaches. The views isolate the building from the pond, bridge, landscaping and paths.

| View | Comparison |
| --- | --- |
| [South across the pond](namwon-gwanghallu-south.jpg) | KHS's photograph dated 2015 and the July 2026 publication show the long raised central ridge, lifted corners, six pond-side main post lines and the lower attached east wing. The front render was checked against those landmarks. |
| [Southwest](namwon-gwanghallu-southwest.jpg) | The July 2026 KHS photograph from Ojakgyo shows the timber-board end gable above the low hip, paired eave lines, open undercroft and square tapering piers. The oblique render exposes the same construction. |
| [Pond rail and east joint](namwon-gwanghallu-detail.jpg) | The southwest photograph shows a continuous handrail, timber uprights and repeated pierced panels above the raised floor. The render verifies that the model uses openings in the apron below the uprights, continuing toward the masonry-backed wing under the lower roofs. The opening shapes and joint flashing are approximate. |
| [North stair](namwon-gwanghallu-north.jpg) | A-07 through A-09 and the KHS survey archive image show the stair meeting the rear middle bay under three roof sections. The final model has a continuous flight under those sections, with a landing at deck height. |

[2015 KHS representative photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS pond approaches published 2026-07-01](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated) [KHS survey archive stair photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453162556246907&type=T)

The focused landmark check passed with 37,301 triangles, one draw call, zero embedded images, base Y=0 and bounds 30.23 x 12.00 x 22.41 m. The GLB is 1,540,380 bytes and uses supported position quantization. Placement and in-game access are pending the site verification above.

## Next revision round

Queue Andong Unheung-dong Five-story Brick Pagoda as the next revision in a different city. The current model has a plain slab where the Korea Heritage Service photographs and south survey show a relief panel on the second tier. Compare its position, projection and surround with the survey and a focused south-oblique Blender render. Revise the slab where the reference supports the change while retaining the existing landmark budget and published 8.35 m height. [Andong baseline verification](andong-unheung-pagoda.md) [KHS survey and niche detail](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13905569506817001496&ctptNo=1123700560000&ctptUid=13898859667286200133)

## Main ridge revision

At clean head `eb5269de`, the last asset commit covered Danyang Hyangsan-ri. Both tier-two entries already had committed assets, and the Danyang audit queued this Namwon revision. The inventory and active art branches showed one Gwanghallu asset. Wishlist #63 had no assignees or comments, and the open regional PR #73 covered Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The top edge of the main ridge rises gradually from its center to both tips in the 2000 south elevation A-06 and the 2015 pond-side photograph. The baseline kept the center nearly flat and concentrated the rise at the ends. At halfway from center to tip, it had 0.038 m of its 0.60 m center-to-tip rise. The revised quadratic gives 0.15 m at that point and blends into the hip shoulder through the upper tile courses. The curve, symmetry and retained 0.60 m rise are modeling estimates. The survey thumbnail establishes the broad profile. Individual ridge-end shapes and asymmetry still need higher-resolution evidence. [A-06 south elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [2015 pond-side photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg)

- [Baseline south](namwon-gwanghallu-south.jpg) and [revised south](namwon-gwanghallu-ridge-south.jpg) use the same approximate approach. The revised silhouette shows the broader ridge sag above the double eaves, open undercroft and lower east wing. The intermediate roof still steps down from the main roof to the wing as visible in A-06.
- [Baseline southwest](namwon-gwanghallu-southwest.jpg) and [revised southwest](namwon-gwanghallu-ridge-southwest.jpg) use the same approximate oblique camera. The revised GLB still shows the boarded end gable above the lower hip and the paired eaves, with the east wing meeting the raised deck. The overlaps and timber decoration are simplified. [Published southwest view from Ojakgyo](https://en.sedaily.com/culture/2026/07/01/namwons-gwanghallu-setting-of-chunhyangjeon-designated)

The revised views are Cycles renders of the final GLB reimported into Blender. A small increase in mesh simplification keeps the export within its previous envelope. The focused validator passed with zero warnings at 1,530,160 bytes, 36,824 triangles, one draw call, zero textures and bounds of 30.23 x 12.00 x 22.41 m with a Y=0 base. The existing provisional origin and estimated pond-facing bearing still require independent site validation before placement.

## Next regional revision round

Queue Jecheon Cheongpung Hanbyeongnu for a focused roof review. The heritage front photo shows a broad shallow main-ridge sag, while the generator uses an eighth-power rise concentrated near the ends. Match the current front and stair-wing oblique cameras to the public views, check the amount of rise across the span, and revise the main profile where both approaches support it. Verify the hip-and-gable silhouette and lower stair-wing junction. Keep the asset unplaced within 1,356,972 bytes, 25,324 triangles and one draw call. [Jecheon baseline](jecheon-cheongpung-hanbyeongnu.md) [KHS front photograph](https://www.heritage.go.kr/unisearch/images/treasure/1617057.jpg) [Dated wing oblique](https://commons.wikimedia.org/wiki/File:Korea-Jecheon-Cheongpung_Cultural_Properties_Center_Hanbyeong-nu_3309-07.JPG)

## Pond-side railing apron revision

The worktree was clean at `fb15f054` after Daegu's former Banyawol Station. The GLB and manifest inventory showed that Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed assets. Wishlist #63 had no assignees or comments, the open regional PR covered Busan Beomeosa, and the open issue search for Gwanghallu and 광한루 returned no matches. This revision follows the [Dongducheon handoff](dongducheon-normash.md) in a different city from the latest asset round. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The full-resolution 2015 KHS front photograph shows a green apron board between each pair of red stiles, with a wide central lobe and two smaller side lobes. The south elevation establishes the apron band above the deck and its continuation toward the east wing. The KHS oblique published on 24 April 2026 shows the band under the handrail and the same raised pavilion, open undercroft and lower east roof from Ojakgyo. The exact board thickness, cut profile and corner joinery are unresolved. The updated pond-facing runs use 39 cut-through boards in the existing model's rail spacing. At the modeled pitch of roughly 0.67 m, each simplified opening is about 0.28 m wide and 0.09 m high in a 0.055 m thick board. All these dimensions and the board count are modeling estimates. [2015 KHS front photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [KHS south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [KHS oblique published by Dong-A Ilbo](https://www.donga.com/news/Culture/article/all/20260424/133805970/1)

- [Baseline apron](namwon-gwanghallu-apron-baseline.jpg) and [revised apron](namwon-gwanghallu-apron-detail.jpg) are matched Cycles renders of the reimported GLBs. The close oblique shows the modeled cut walls in the lobed openings. On the revised GLB, 273 short rays checked the unobstructed center and side lobes, the solid valleys and the solid bands above and below on all 39 pond-facing panels.
- The [revised south approach](namwon-gwanghallu-apron-south.jpg) was compared with A-06 and the KHS photographs for the broad main-ridge curve, lifted corners, tall posts, open undercroft and stepped east wing. Camera poses are illustrative. Export simplification was adjusted to stay inside the existing asset envelope.
- Focused asset validation passed with 1,524,756 bytes, 36,679 triangles, one draw call and zero embedded images or warnings. Bounds are 30.23 x 12.00 x 22.41 m in X/Y/Z with the base at Y=0. The pavilion remains unplaced. The provisional origin `[127.379771, 35.403955]`, estimated pond-facing bearing of 187 degrees true and ground grade still need independent georeferenced confirmation.

## Next regional revision after the railing apron

Carry forward the first-roof drip groove review for Taebaek's Bonjeoksa Site Three-story Stone Pagoda. The May 2017 field visit identifies the groove and the 2023 measured survey catalogue indexes a comparison figure on p. 85. The public catalogue provides the index. The underside detail and section were unavailable this round. Obtain those views to establish the path, corner treatment and depth before cutting the stone. Compare the full hill-backed silhouette and a low soffit view after any supported edit. Preserve the 2.97 m height, upper finial socket, unplaced status and current ceilings of 341,352 bytes, 6,412 triangles, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 field visit](https://12977705.tistory.com/8725416) [2023 measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
