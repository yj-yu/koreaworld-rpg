# Three-story Stone Pagoda of Tongdosa Temple, Yangsan

## Selection and site

The worktree was clean at `e649f879` after the Seosan Bowonsa round. In tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both had committed hero GLBs, manifests and generators. Yangsan had no matching asset, generator or placement, and Tongdosa searches in English and Korean found no competing GitHub issue. The asset wishlist had no assignees or comments. The open regional PR covers Busan Beomeosa and Gyeongju Cheomseongdae has a separate branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The 2018 National Research Institute of Cultural Heritage survey records the pagoda's move to its present position during the 1987 repairs. Its courtyard plan and southwest photograph show the current location by Yeongsanjeon in the lower court. The published 2017 courtyard photographs independently identify the same placement. The KHS map control gives provisional WGS84 `[129.064931732911, 35.4878679276122]` in longitude-latitude order. The public standard dataset has a conflicting point outside the photographed courtyard, so the manifest uses the designation locator. The survey's south elevation labels local +Z for model review. Confirm the precise footing center, true azimuth and ground grade before placement. The model starts at the structural footing and excludes the surrounding stone court, modern plaques, detached objects and adjacent halls. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123814710000) [2018 survey, printed pp. 323 and 332-340](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046) [2017 courtyard views](https://dapsa.kr/blog/?p=34254) [Public standard dataset](https://www.data.go.kr/data/15021147/standard.do)

## Dimensions and construction

| Feature | Published survey dimensions | Model |
| --- | --- | --- |
| Height from footing to crown | 3.797 to 3.806 m, summarized as 3.803 m. Printed section p. 348 gives 3.789 m at its cut line. | 3.803 m. The model uses the survey summary as its vertical datum and adjusts small courses to reconcile the section and tabulated measurements. |
| Footing | 2.273 to 2.301 m across the measured faces | 2.285 x 2.290 m, with estimated edge transitions |
| Lower and upper platform face spans | 1.770 to 1.810 m and 1.244 to 1.248 m | 1.788 and 1.246 m |
| Body stone width, bottom to top | 0.673-0.679, 0.583-0.600, 0.483-0.501 m | 0.677, 0.590, 0.493 m |
| Eave spans, bottom to top | 1.154-1.175, 1.042-1.056, 0.885-0.900 m | 1.164, 1.051, 0.895 m |
| Corner lift | 0.030 m on the surviving lowest south eave and roughly 0.046 m on average at the middle eave. The survey could not measure the upper eave lift because of corner loss. | Representative lifts of 0.030 and 0.046 m. Estimated 0.013 m on the top roof. |

[2018 NRICH measured survey, printed pp. 324-331, 348 and 358-361](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)

The survey documents three shallow ansang on each lower platform face, corner and center pilasters on the upper platform, and four soffit courses and a drip groove beneath each roof. The model uses a regularized ansang profile with estimated 0.50 m openings, 0.586 m center spacing and 15 mm maximum depth. The square crown seat and surviving upper stone follow the visible envelope with estimated profiles. Drip-groove sections, cap transitions and granite colors are approximate. Individual joints, repaired cracks, lost corners and asymmetry are omitted. Geometry and vertex colors are original. Survey measurements are used as factual references and photographs were consulted visually. [2018 survey, printed pp. 323-328 and 358-361](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0059282)

## Verification

- The [southwest render](yangsan-tongdosa-pagoda-southwest.jpg) shows the wide two-tier base, tall first body, rapidly shortened upper bodies, three diminishing roof stones and low surviving crown. These correspond to the 2018 survey southwest view and section. The local camera is an approximate comparison pose. [2018 southwest view and section, printed pp. 336 and 348](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046) [KHS south photograph, 2018](https://www.heritage.go.kr/unisearch/images/treasure/2021070615551302.jpg)
- The [lower platform render](yangsan-tongdosa-pagoda-base-detail.jpg) shows the three shallow recesses repeating around the corner and the upper-tier pilasters above. The south detail drawing confirms the three scalloped openings. Thirty-six ray samples on the reimported GLB verified the recessed panel fields and the adjacent stone on all four faces. Twelve upward samples verified the four underside tread levels on each roof. The check also confirmed all three eave spans and the base and crown extrema. [2018 platform detail and roof sections, printed pp. 358 and 361](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=8440&menuIdx=1046)

Blender 5.3 exported and reimported the GLB. The focused check passed with 433,872 bytes, 6,932 triangles, one draw call, zero textures and zero warnings. Export bounds are 2.285 x 3.803 x 2.290 m in +Y-up GLB axis order, with Y=0 at the centered footing.

## Next regional revision

Queue Uiryeong's Bocheonsa Three-story Stone Pagoda for the next revision round, carrying forward the Seosan handoff. The Academy describes four corner stones with right-angle shoulders that engage both adjoining footing stones. The current generator uses rectangular corner blocks. Compare the Academy side photo and KHS oblique with a ground-level render before changing the visible joints. Keep the 4.34 m height, 482,008-byte and 9,480-triangle ceilings, one draw call, zero textures and unplaced status. [Seosan handoff](seosan-bowonsa-pagoda.md#next-revision-after-seosan) [Uiryeong baseline](uiryeong-bocheonsa-pagoda.md) [Academy construction account and photos](https://encykorea.aks.ac.kr/Article/E0023558) [KHS record](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123803730000)
