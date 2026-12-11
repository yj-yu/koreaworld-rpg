# Buyeo Jeongnimsa five-story stone pagoda

## Selection

The worktree was clean at `dd1f1f16`, with Andong Unheung-dong as the previous asset round. Both tier-two entries, Jecheon Hanbyeongnu and Namwon Gwanghallu, already have committed GLBs and manifests. The hero inventory, manifests, generator paths, branch history and placement metadata showed no Jeongnimsa pagoda asset. Wishlist #63 and issue searches in Korean and English showed no assignment for it. The open regional PR #73 covers Busan Beomeosa, and Gyeongju Cheomseongdae has a dedicated branch. This round adds the standing pagoda in Buyeo, South Chungcheong. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Evidence and dimensions

| Feature | Documented evidence | Model |
| --- | --- | --- |
| Overall height | Baekje Historic Areas gives 8.3 m. | 8.30 m above the base. |
| First story and platform | The same account cites Yoneda Miyoji's proportions of seven cheok for the first story's height and width and 3.5 cheok for the platform. The account gives roughly 0.30 m per cheok and does not define the precise endpoints used for those dimensions. | Tall first stage over a low tiered platform. The first-story roof edge is at 3.57 m and the platform reaches 1.30 m. Member dimensions are estimates. |
| Roofs and crown | Five thin roof stones with lifted ends, a marked reduction in the upper bodies and a surviving fragment of the finial base. | Five progressively smaller roof profiles with lifted corners, sloping undersides and a low crown remnant. The first roof spans approximately 4.05 m. |
| First-story construction | Separate corner pillars flank stone infill, giving the faces a double-door appearance. The 2022 front and 2011 oblique photographs show vertical joints and gently convex pillars. | Four modeled corner stones and paired recessed infill slabs on each side. |

The approximately 4.05 m square overall envelope, each individual tier dimension, masonry joints, color and weathering are modeled estimates. Roof stones use continuous simplified shells, and the first-story inscription is omitted. The fence, archaeological footprints and hall are context for reviewing the approach. The GLB contains the stone pagoda alone. All geometry and vertex colors are original Blender work. [Korea Heritage Service designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113400090000) [Baekje Historic Areas dimensions and construction](https://new.baekje-heritage.or.kr/html/en/historic/historic_010302.html) [Bernard Gagnon, front elevation, 2022-09-29](https://commons.wikimedia.org/wiki/File:Jeongnimsa_Temple_03.jpg) [Straitgate, oblique photograph, 2011-11-28 as catalogued](https://commons.wikimedia.org/wiki/File:PaekjePagodaJeongnimsaji3.jpg)

## Site and bearing

The KHS map control gives WGS84 `[126.9133634, 36.2792974]` in longitude-latitude order. OSM way 860922356 v5 identifies the pagoda and describes a roughly 9.3 x 9.5 m outline, consistent in scale with the fenced enclosure in the 2022 approach photograph. Its center, `[126.913286, 36.279343]`, serves as a provisional manifest origin. The KHS point lies about 8.6 m southeast of that center. The mapped south edge (nodes 888281345 to 8023994746) runs approximately 88.6 degrees true eastbound, so its outward normal is approximately 178.6 degrees true. The 2022 axial approach and the heritage account of the hall and southern gate support the south-facing interpretation. The angular estimate comes from the mapped outline. Confirm the pagoda base center, the alignment of the stone faces to the enclosure and the ground elevation from a georeferenced survey or orthophoto before runtime placement. Local +Z faces the preview approach and local +Y is up. [Heritage map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113400090000) [OSM way history](https://www.openstreetmap.org/way/860922356/history) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright) [2022 approach and enclosure](https://commons.wikimedia.org/wiki/File:Jeongnimsa_Temple_02.jpg)

## Blender verification

The GLB was reimported into Blender 5.3 and rendered in Cycles. The [south approach](buyeo-jeongnimsa-pagoda-approach.jpg) checks the silhouette against the 2022 axial view. Five separated eaves taper upward above the dominant first story, and the crown is a low remnant. The [low oblique masonry view](buyeo-jeongnimsa-pagoda-masonry.jpg) checks the independent corner pillars and paired inset slabs against the oblique and front references. It also shows the roof underside transitioning from the thicker inner support to the thin lifted eave. The render uses approximate view directions and a plain ground plane.

The focused GLB and manifest checks passed with zero warnings. The export is 978,800 bytes with 13,604 triangles, one draw call and zero textures. Its Y-up bounds are 4.05 x 8.30 x 4.05 m with the base at Y=0. All 13 asset-validator self-tests passed.

## Next revision round

Queue Namwon Gwanghallu in Jeonbuk for a focused main-ridge revision. The KHS pond-side photograph shows a broad shallow sag across the main ridge, and the generator's quartic lift concentrates its rise nearer the ends. Compare the existing south render to the 2015 photograph and KHS survey sheet A-06 after matching the ridge endpoints and view. Revise the curve where the survey and photograph agree. Check the full pavilion silhouette and the visible wing junction from the south and southwest. Retain the current 1,540,380-byte, 37,301-triangle, one-draw-call envelope or improve it. [Namwon baseline and survey sources](namwon-gwanghallu.md) [KHS pond-side photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021051117363802.jpg) [KHS survey sheets](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274)
