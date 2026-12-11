# Five-story Stone Pagoda of Bultapsa Temple, Jeju

One exterior landmark at 41 Wondang-ro 16-gil, Samyang-dong, Jeju City. Baseline `2e664840` had no matching hero GLB, Blender generator, manifest or placement. The worktree was clean and the two existing regional contributions, Busan Tower and the Andong Unheung-dong pagoda, were on the remote regional branch and passed manifest validation. No competing Bultapsa contribution appeared in the asset wishlist or its comments, open issues or pull requests, or the searched local and tracked remote asset trees. Cheomseongdae was handled on its separate branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Published evidence

| Feature | Published evidence | Use in the model |
| --- | --- | --- |
| Overall height | VisitJeju gives 3.85 m. The Academy of Korean Studies gives 4 m. | Uses 3.85 m. The reason for the difference is unresolved. |
| Front and side widths | VisitJeju gives 0.89 m across the front and 0.84 m along the side. | The text leaves the measured member unspecified. Footing and roof spans are independently estimated. |
| Structure | The Academy describes basalt masonry, a single plinth, five body-and-roof pairs, shallow roof slopes with upturned corners and a square niche on the south face of the lowest body stone. It describes carved plinth faces on three sides. | Five modeled roof stones, a recessed niche and simplified recessed plinth motifs on three sides. |
| Site locator | The Korea Heritage Service map control returns longitude 126.598544211899 and latitude 33.5293780667049 for the named pagoda. | The manifest rounds this provisional WGS84 locator to [126.5985442, 33.5293781]. Its surveyed relationship to the footing center is unknown. |

[VisitJeju dimensions](https://www.visitjeju.net/kr/detail/view?contentsid=CONT_000000000500262) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0025044) [Korea Heritage Service record](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123911870000)

The heritage portal's front photograph dated 2016-12-19 shows the pagoda behind a low enclosure on the courtyard approach. Tearoom kr's 2013-03-30 near-front photograph shows the recessed niche, stepped stone profile and rough edge surfaces in more detail. Both photographs are concentrated on the niche-bearing elevation and their exact camera poses are unknown. The photos served as visual references. The model uses original Blender geometry and procedural vertex colors. [Korea Heritage Service front photograph](https://www.heritage.go.kr/unisearch/images/treasure/2017011214281702.JPG) [Tearoom kr photograph, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Five_layers_stone_pagoda.jpg)

## Model estimates

- The ground slab is approximately 1.41 m wide and 1.35 m deep in the export. Estimated roof widths decrease from 1.35 m to 0.76 m in the generator before minor edge variation. The roof seats, tier heights and top stone profile are approximate.
- The niche opening is estimated at 0.174 m square. Plinth motifs are simplified shallow depressions. Fine carving, basalt pores and individual damaged edges are unresolved.
- The model covers the pagoda exterior. The separate offering slab, enclosure, temple buildings and courtyard surfaces are outside its footprint.

## Verification and placement

- Blender 5.3 exported one vertex-colored mesh in meters, with +Y up and the niche face at local +Z. Bounds are approximately 1.41 x 3.85 x 1.35 m, with the footing centered at Y=0. The 242 KiB GLB has 2,934 triangles, one draw call and zero embedded images.
- The focused landmark validator and the manifest validator passed with zero warnings. Two CPU Cycles renders of the reimported GLB showed the square recess, five progressively narrower eaves and corner rise from near-front and oblique angles. The preview poses were illustrative. The modeled basalt has broader color variation and smoother edges than the pitted stone in the close reference.
- The asset remains unplaced. Confirm the footing center, local grade, true bearing and current clearance from the public courtyard approach with a dated overhead image or survey and additional side and rear views. The published south-facing description identifies the front face, while the exact azimuth remains unverified.
