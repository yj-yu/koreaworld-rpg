# Five-story Brick Pagoda in Unheung-dong, Andong

One exterior model at 231 Unheung-dong, the site beside the former Andong Station plaza. Baseline `31c72332` had no matching hero GLB, generator, contribution manifest or hero placement. The asset wishlist and comments, open issues and PRs, and the regional, local-assets and Cheomseongdae branch inventories showed no competing Unheung-dong contribution. The previous Busan Tower package was present on the remote regional branch and passed its standalone and manifest checks. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Separate Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Published dimensions and site evidence

| Feature | Published value |
| --- | --- |
| Extant pagoda height | 8.35 m overall |
| Unpatterned bricks | 0.275 m long, 0.125 m wide and 0.060 m thick |
| Three-step granite base | Approximately 0.42 m high |
| First-tier south niche | 0.55 m wide by 0.47 m high, with a granite surround |
| Secondary niches | Two brick courses high on tier two and on the south face of tier three. The south face of tier two carries a granite relief slab. |

The Academy of Korean Studies records these dimensions and architectural details. The Korea Tourism Organization confirms the overall height and brick dimensions. [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0034609) [VisitKorea](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=107436)

The Korea Heritage Service map control supplies the provisional WGS84 locator [128.731387, 36.562549] in longitude, latitude order. OpenStreetMap node 13206060930 v1 (2025-10-10) marks the named archaeological site at [128.7314608, 36.5625423], roughly 6.6 m east. The model origin is the base center on local ground. The manifest uses the heritage portal locator pending confirmation of the base center. [Korea Heritage Service](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=12%2C00560000%2C37&pageNo=1_1_1_0) [OpenStreetMap node](https://www.openstreetmap.org/node/13206060930/history) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright)

## Modeling estimates

- Estimated 4.15 m square bottom step and body spans of 3.34, 2.70, 2.08, 1.58 and 1.13 m from bottom to top. Tier heights, corbel counts, roof slopes, tile spacing and cap dimensions are visual estimates.
- The face pattern uses staggered long and short faces with procedural color variation and 66 mm course spacing. Actual bond, individual stone joints, weathering and brick color vary. The light stone panel is a plain proxy for the south relief slab.
- The 2012 northeast photo shows the receding tiers, tiled overhangs and small second-tier recesses. The VisitKorea south oblique and doorway detail show the three base steps and deep south niche. Its upward detail shows the relationship between the relief slab and the tiled edge. Capture dates and exact camera poses for the VisitKorea images are unknown. The photos served as visual references for original Blender geometry and vertex colors. [Korea Heritage Service northeast photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021070216424304.jpg) [VisitKorea south oblique](https://tong.visitkorea.or.kr/cms/resource/06/1919406_image2_1.jpg) [South niche detail](https://tong.visitkorea.or.kr/cms/resource/07/1919407_image2_1.jpg) [Relief slab and eaves](https://tong.visitkorea.or.kr/cms/resource/08/1919408_image2_1.jpg)

## Verification and placement

- Blender 5.3 exported a single vertex-colored mesh in meters. The GLB has 10,578 triangles, one material primitive, zero images and no glTF extensions. It is 807 KiB with bounds of 4.15 x 8.35 x 4.15 m and base Y=0. Local +Z represents the niche-bearing south face. The focused landmark and manifest checks passed with zero warnings.
- Reimported the GLB and inspected two eye-level CPU Cycles renders with illustrative south-oblique and northeast-oblique poses. The south view exposes the granite surround and recessed opening. The northeast view shows the paired second-tier recesses, tile silhouette and stepping between tiers. The generated eave edges are more regular than the weathered reference edges. The preview isolates the pagoda from the fence, flagpole supports and surrounding terrain.
- The asset remains unplaced. A dated georeferenced overhead image or survey is needed to resolve the locator discrepancy, true bearing and base elevation. Check the current public approach and fence clearance at the former station site before adding placement or collision. The model covers the exterior only.
