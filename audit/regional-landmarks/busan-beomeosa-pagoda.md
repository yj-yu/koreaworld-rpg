# Three-story Stone Pagoda of Beomeosa Temple, Busan

Treasure No. 250 stands in the courtyard in front of Daeungjeon, at 250 Beomeosa-ro, Geumjeong-gu. The standalone model represents the pagoda as seen from the courtyard after the 2010 restoration. The halls, stone posts and low timber barriers visible in the 2018 archive view provide site context and are outside this mesh. [Korea Heritage Service designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122102500000) [2018 south elevation](https://www.heritage.go.kr/unisearch/images/treasure/2021070615203600.jpg)

## Baseline and duplicate check

At local head `a754b034`, Beomeosa pagoda was the only regional contribution absent from the published regional head `3dedf653`. The local hero models and manifests and the tracked local-assets inventory contained one standalone pagoda, the pending contribution. The existing `palace-kr-beomeosa.glb` is the placed temple complex. An earlier reimport sampled the approximate courtyard window on a 5-by-5 grid of downward rays at 1 m intervals and found no complex geometry at the sampled points. Clearance still depends on confirming the pagoda's position and bearing. The open asset wishlist had no claims in its comments. Cheomseongdae is covered by PR #71. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

At local head `70354803`, the Beomeosa survey revision was the only asset difference from the remote regional head `dd6bb5db`. The wishlist had no comments or matching claim, and the only open asset pull request was Cheomseongdae. This pass completes the pending Beomeosa revision.

## Published measurements and restoration evidence

The 2018 National Research Institute of Cultural Heritage survey, *Stone Pagodas in Gyeongsangnam-do III*, pp. 95-99 (PDF pp. 96-100), records the restored geometry. The older municipal history's rounded 4 m figure served as the baseline scale. The new model follows the overall height from the survey's measured description on p. 95 and the component sizes in its tables. The wording about inclusion of the finial in the height range on p. 99 differs from the component breakdown on pp. 95-98. [2018 measured survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046) [Earlier municipal history, p. 167](https://busandabom.net/data/history/ebook/hangdobusan_19_5_jowonyeong.pdf#page=10)

| Feature | Survey measurements in meters | Model in meters |
| --- | --- | --- |
| Overall and component heights | 4.047 overall, 1.430 base, 2.274 tower body, 0.343 finial assembly | 4.047 overall, with the same component heights |
| Ground course and base caps | 2.265 to 2.303 ground-course width, 2.296 to 2.346 lower-cap width, 1.614 to 1.661 upper-cap width | Square widths of 2.296, 2.316 and 1.638 |
| Body stone widths, lowest first | 0.800 to 0.806, 0.622 to 0.633, 0.516 to 0.529 | 0.804, 0.628 and 0.524 |
| Roof widths, lowest first | 1.388 to 1.414, 1.178 to 1.196, 0.908 to 0.947 | 1.402, 1.187 and 0.929 |
| Roof profile, lowest first | Eave heights 0.058-0.061, 0.052-0.056 and 0.047-0.056. Slope rises 0.140-0.152, 0.124-0.145 and 0.124-0.149. Slope runs 0.299-0.313, 0.239-0.253 and 0.262-0.268. | Eave heights 0.060, 0.054 and 0.052. Slope rises 0.151, 0.132 and 0.139. Slope runs 0.306, 0.246 and 0.265. |
| Crown | Finial block 0.183 high, 0.224 to 0.245 wide at its foot, 0.343 to 0.350 wide at the main upper ridge. Jewel approximately 0.162 in diameter and 0.160 high. | 0.183 high with a 0.234 foot and 0.346 upper ridge. Jewel 0.162 wide and 0.160 high. |

The survey describes the finial block being turned upright in 2010. Its 2018 photos and elevation show the wider ridges above the foot. The survey also records four underside courses and two upper pads per roof, three six-petal ansang recesses on each lower face and one seven-petal recess on each upper face. The district white paper documents the removal of the added lowest tier and granite railing in 2010. [Survey pp. 92-95, 109-117 and 125](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046) [2015 Geumjeong District white paper](https://www.geumjeong.go.kr/download/tong/2015_tong/5-1.pdf#page=3)

## Model estimates

The draft used an estimated base and a 4 m nominal height. The revision uses regularized square sections and level joints, including a 0.050 m visible ground course to close the height budget for the modeled base. That thickness is a modeling assumption. The survey section on p. 118 shows courtyard grade varying across the footing. The roof corners are symmetric, with rises of 0.055, 0.041 and 0.033 m based on reported values for individual faces. The revised roof profile uses separate survey-based dimensions for each level, including the four underside courses and two upper pads. The curved interpolation between the measured eave and pad is estimated. The recess depths of 0.012 and 0.018 m, exact carved profiles, actual stone joints, chips, erosion and color remain approximations. Blender generates the mesh and mottled vertex color from scratch. Photographs and survey drawings were consulted as references, with no source imagery, drawings, scan data or third-party meshes included. [Survey pp. 95-99 and 118](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)

## Coordinates and placement

The heritage designation map gives WGS84 [129.068414124906, 35.2840296177467] in longitude, latitude order. The manifest uses its six-decimal rounding as a provisional locator. The August 2026 district public inventory lists [129.0676164, 35.28304107], about 132 m away. The survey locates the pagoda off the main hall's centerline beside the lantern, describes the courtyard arrangement as east-facing, and labels the cardinal elevations. The draft's local +Z faces the nominal south side. The asset remains unplaced pending a georeferenced courtyard view or surveyed control to confirm the foundation center and true bearing, plus checks of grade, barriers, approach and clearance from the existing temple complex. [Heritage designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122102500000) [District inventory](https://www.data.go.kr/data/15133699/fileData.do) [Survey pp. 90, 94-95 and 114-118](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)

## Verification

- Reimported the final GLB in Blender 5.3 and checked exact bounds of 2.316 x 4.047 x 2.316 m with the ground at Y=0 in glTF axes. Twenty-eight horizontal rays checked the carved panels, intervening stone and lower cap on all four sides within 1 mm of the authored surfaces. Sixty more rays sampled the fourth underside course, eave, midpoint of the slope and both upper pads across all three roofs and four faces at the same tolerance.
- Inspected south and opposing oblique renders from the baseline's approximate camera poses and checked the revised roof slopes and stepped pads against the survey elevation and section on pp. 114 and 118. The concave roof slopes and two upper pads are visible in the revised oblique preview. Also inspected a low-light render. The previews isolate the asset from the courtyard.
- The focused landmark check passed with 21,402 triangles, one draw call, 793 KiB, zero textures and zero warnings.
