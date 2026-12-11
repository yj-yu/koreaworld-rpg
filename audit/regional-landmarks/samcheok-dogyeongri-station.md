# Former Dogyeong-ri Station, Samcheok

The worktree started clean at `977b3be1` after the Bonghwa Buncheon Station round. Jecheon Hanbyeongnu and Namwon Gwanghallu already have committed GLBs and manifests. Samcheok had no hero GLB in the branch inventory. The manifests, generators, placement data, regional and Gyeongju branch trees, and open GitHub work showed no Dogyeong-ri assignment. Wishlist #63 lists small rural railway station buildings and had no comments. The open regional asset PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and reference observations

- National Registered Cultural Heritage 298 identifies the 1939 station house in Dogyeong-dong, Samcheok. The Gangwon provincial record gives 121 Dogyeongbuk-gil. The 2019 inspection aerial places the house between the forecourt and the rail alignment, and the November 2025 KBS feature identifies the surviving station at Samcheok. The Wikimedia station point converts to WGS84 `[129.115389, 37.4424]` in longitude, latitude order. It is a provisional locator. The true forecourt bearing, model-to-footprint offset and local grade need a georeferenced plan or orthophoto before placement. [KHS designation](https://heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4413202980000&pageNo=1_1_2_0) [Gangwon provincial record](https://state.gwd.go.kr/page/gwprovin/download/08.pdf#page=713) [KBS 2025 feature](https://www.youtube.com/watch?v=n_oTM9M_acE) [Station locator](https://commons.wikimedia.org/wiki/Category:Dogyeong-ri_Station)
- The May 2010 forecourt photo shows the long green gabled roof, an offset cross gable over the entrance, a small chimney, three tall windows, a service door with its own hood and a wider entrance hood beneath a shallow transom. The KHS inspection aerial shows the office cross gable on the platform side at a different point along the ridge. The November 2019 rear elevation and underside show the lean-to canopy beside the office projection, with a longitudinal beam, square timber posts, short diagonal braces and individual stone bases. [Forecourt photo](https://commons.wikimedia.org/wiki/File:Dogyeongni_Station.JPG) [KHS 2019 inspection gallery](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262698900097&ctptNo=4413202980000&ctptUid=13898859682342301416) [Platform elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236355776939300&type=T) [Canopy underside](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898236355727939296&type=T)

## Dimensions and scope

| Published evidence | Model estimates |
| --- | --- |
| KHS records one story, 102.4 m² building area, a timber structure with cement finish and offset gabled projections on opposite sides. | A 14.00 x 6.90 m main wall rectangle plus 4.00 x 0.75 m and 3.50 x 0.80 m projections gives 102.4 m² before the open canopy. The aspect ratio and projection depths are visual estimates. |
| The designation includes platform and track extending 150 m to either side. | The exterior envelope, including the canopy and chimney, is 15.36 x 5.69 x 10.43 m in X/Y/Z order. Main eaves and ridge are estimated at 3.23 and 4.96 m. The model covers the station house and attached canopy. |

The local origin is centered on the main wall rectangle at ground level. The GLB uses meters, +Y up and local +Z toward the forecourt. Openings and tile rows are simplified, and the roof ridge heights, canopy post spacing and less visible return elevations are estimates. Signboards, neighboring buildings, platform paving, tracks and interiors are outside the model scope. All geometry and colors are original. Reference photos were used for visual comparison.

## Blender verification

- The [forecourt render](samcheok-dogyeongri-station-forecourt.jpg) checks the low main roof, chimney and right-offset entrance cross gable against the 2010 forecourt photo. The separate door hoods and three tall windows read in the same order. The model approximates the roof tiles as shallow courses and simplifies the glazing subdivisions.
- The [platform oblique](samcheok-dogyeongri-station-platform.jpg) checks the offset office gable and how the lean-to terminates beside it. The raised metal seams, beam, diagonal braces and individual stone bases are visible against the 2019 elevation and underside references. Camera poses are approximate. The paired renders show that the two gables join the main ridge at opposite offsets.
- Blender 5.3 exported and reimported the GLB before rendering. The focused landmark validator passed with 231,288 bytes, 2,952 triangles, one draw call, zero textures and zero warnings. Base Y is 0. The asset remains unplaced.

Reproduce with `blender -b --python-exit-code 1 --python scripts/blender/gen_hero_samcheok_dogyeongri_station.py -- --review`.

## Next regional revision

Queue the Bocheonsa Three-story Stone Pagoda in Uiryeong for the next revision round. The current generator uses rectangular corner footing blocks. The Academy describes corner supports with right-angle rebates that engage both adjoining slabs. Compare the Academy side view and KHS oblique before editing and limit changes to the visible joint profile. Verify the full silhouette and the two sides of the joint in Blender. Keep the unplaced asset at 4.34 m high and within its current budget of 482,008 bytes, 9,480 triangles, one draw call and zero textures. [Uiryeong baseline](uiryeong-bocheonsa-pagoda.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0023558) [KHS oblique](https://www.heritage.go.kr/unisearch/images/treasure/1622535.jpg)
