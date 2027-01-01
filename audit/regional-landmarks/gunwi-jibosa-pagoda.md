# Three-story Stone Pagoda of Jibosa Temple, Gunwi

## Selection and site

The worktree was clean at `41bda977`, whose last asset change was in Sokcho. Jecheon Hanbyeongnu and Namwon Gwanghallu, in queue order, each already had a committed GLB and manifest. The GLB, manifest and regional audit inventories had no Jibosa entry or Gunwi County asset. The wishlist had no claims in its comments, the open regional PR covered Busan Beomeosa, and Cheomseongdae had a separate branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Korea Heritage Service record identifies Treasure 682 at Jibosa, 233 Sanggok-gil, Gunwi County, Daegu. Its map control gives WGS84 [128.601954562692, 36.2576913064738], rounded for the manifest. The 2015 front photo shows the standing pagoda within its fenced terrace at the temple. The centered footing is the geometry origin at Y=0. Local +Z denotes the nominal front for review, and the exported GLB is Y-up. True azimuth, precise footing center and terrace grade await a georeferenced site plan or orthophoto. The asset remains unplaced. [KHS designation, site locator and front photo listing](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=12,06820000,22)

## Dimensions and construction evidence

| Feature | Published evidence | Model |
| --- | --- | --- |
| Overall height | The Academy of Korean Studies gives 4.2 m. | 4.20 m from footing base to surviving crown tip. The publication gives no footing datum. |
| Pedestal | The 2015 front and the Academy rear oblique show two pedestal stages with a tall upper panel course, a heavy projecting cap and pilasters. | Footing width and depth are each estimated at 2.46 m. The upper panel course is estimated at 0.82 m high. Pedestal panel faces remain plain between pilasters. |
| Lotus support | The Academy describes a separate, square upturned-lotus bearing stone beneath the first body. Both views show a shallow projection below the first story and above the upper pedestal cap. | A separate 0.16 m high modeled stone with shallow lobes. The number and layout of lobes and their size are approximate. |
| Three roofs | The Academy describes high bodies, thick roofs and four underside steps on each roof. The front photo shows the tall first body, tapering roof spans and short crown. | Eave spans are estimated at 1.28, 1.09 and 0.90 m. Four flat treads per roof sit below a slightly lifted rim. Only the first body has false-door frames, one on each face. The square crown support and low bowl are simplified. |

The photographs served as visual references for original Blender geometry. Pedestal figures, stone joints, major first-roof damage and precise weathering remain simplified or omitted. [2015 KHS front photo](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021040610162001.jpg) [Academy construction account and rear oblique, captured before 1987](https://encykorea.aks.ac.kr/Article/E0054212)

## Blender verification

- [Front approach](gunwi-jibosa-pagoda-approach.jpg) reproduces the broad low footing, tall upper pedestal, first-story body taller than the upper bodies, three receding eaves and compact surviving crown in the 2015 view. The camera approximates the view direction.
- [Rear-oblique detail](gunwi-jibosa-pagoda-lotus-and-soffit.jpg) shows the separately projecting lotus stone, the shallow door frames on adjacent faces and the stepped underside. Upward rays through a face midpoint on each reimported roof hit four distinct tread levels. Heights in meters from bottom to top were 2.6900, 2.7204, 2.7509, 2.7813 on the first roof, 3.2300, 3.2594, 3.2888, 3.3182 on the second and 3.7500, 3.7773, 3.8046, 3.8319 on the third.

The focused asset check passed with zero warnings. The export has 4,724 triangles, one draw call, zero images and bounds of 2.46 x 4.20 x 2.46 m, with its base at Y=0.

## Next regional revision

Carry forward Gimje Geumsansa's five-story pagoda for the next revision, as queued after Sokcho. The Academy describes a two-piece first roof, while the current model uses a continuous stone. Locate the joint exits with the dated west and oblique views and the published roof detail before modeling the split. Recheck the silhouette and first-roof soffit, retaining the 7.20 m height, unplaced status and budget of 1,226,900 bytes, 18,620 triangles, one draw call and zero images. [Gimje audit and dated views](gimje-geumsansa-pagoda.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0007810) [Published roof detail](https://www.kjah.org/upload/pdf/kjah-307-202009-002.pdf#page=9)

## Roof-rim revision

The worktree was clean at `89968549` after Gwangyang. Both tier-two candidates already had committed GLBs and manifests. The Gwangyang audit queued Gunwi. Inventory, wishlist and issue checks found one Jibosa asset with no placement entry or claim. Open regional PR #73 covers Beomeosa. [Gwangyang handoff](gwangyang-jungheungsanseong-pagoda.md#next-regional-revision-after-gwangyang) [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The NRICH survey's first- and second-roof plans locate the larger losses on the first roof's south and north spans and toward the south end of its east rim. They show shallower interruptions on the second roof's north and west rims. The surveyed northwest oblique and the 2013 north view show the three stacked roofs and stepped undersides. The east detail on p. 282 shows a chipped first rim with continuous inner treads. Its backdrop and angle identify the east face in the 2015 KHS approach by the pole and planting. The pre-1987 Academy rear oblique supplies an independent check on the battered lower rim and the tall first body. Local +Z represents the east face for this comparison. The local axis does not establish a placement rotation. [NRICH report, pp. 278-282 and 294-295](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=1944&menuIdx=1046) [2015 KHS photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021040610162001.jpg) [Academy rear oblique](https://encykorea.aks.ac.kr/Article/E0054212)

The Academy gives a published height of 4.20 m. The NRICH report gives about 4.10 m from ground to crown, with first- and second-roof face spans of 1.078-1.115 m and 0.949-0.977 m. This revision retains the baseline height and nominal 1.28, 1.09 and 0.90 m roof spans. The estimated 0.086 m maximum setback on the first roof and 0.042 m on the second are simplified Blender geometry based on the distribution of losses. The exact breaks, minor chips, drip grooves, weathering and pedestal relief remain simplified or omitted. The model is centered on the footing at Y=0 in meters with +Y up. The KHS locator [128.601955, 36.257691] is provisional. The asset remains unplaced pending exact footing center, true bearing and terrace grade checks.

| Blender view | Baseline GLB | Revised GLB |
| --- | --- | --- |
| Near-east approach. The tall first body, double pedestal, three diminishing roofs and compact crown read as in the KHS photograph. The crown and relief are simplified. | [Approach before](gunwi-jibosa-pagoda-rim-baseline-approach.jpg) | [Approach after](gunwi-jibosa-pagoda-rim-revision-approach.jpg) |
| Southeast oblique. The first roof's south and east rim losses interrupt the edge above the four stepped treads. The north and west losses were checked with rays. | [Detail before](gunwi-jibosa-pagoda-rim-baseline-detail.jpg) | [Detail after](gunwi-jibosa-pagoda-rim-revision-detail.jpg) |

Blender reimport verified the 2.46 x 4.20 x 2.46 m bounds, 12 soffit treads, five damaged and three intact rim samples. Removing collinear samples from plain stone courses kept the export within its previous budget. The focused check passed at 284,764 bytes, 4,508 triangles, one draw call, zero textures and zero warnings. Reproduce the revised checks and renders with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/review_hero_gunwi_jibosa_pagoda.py`.

## Next regional revision after Gunwi

Queue the Three-story Stone Pagoda of Naesosa Temple in Buan. The current model uses a continuous 12 mm drip groove with generalized roof-edge loss. The Academy describes substantial erosion and a carved drip groove. Compare the 2024 front, rear and side views against the modeled edge losses and trace where the actual groove remains visible. Use the published survey and roof-detail study to resolve the profile before changing its depth or continuity. Verify the courtyard silhouette and any supported changes in a low oblique. Preserve the 3.46 m height, 1.43 m lower pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [Academy construction account and survey bibliography](https://encykorea.aks.ac.kr/Article/E0012490) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 views](https://dapsa.kr/blog/?p=127000)
