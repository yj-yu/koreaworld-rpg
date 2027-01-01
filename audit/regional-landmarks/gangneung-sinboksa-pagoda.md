# Three-story Stone Pagoda at Sinboksa Temple Site, Gangneung

The contribution covers one exterior at 403-2 Naegok-dong, Gangneung. The baseline at `e77c5d1a` had no dedicated Sinboksa pagoda GLB, manifest, generator or hero placement. The worktree was clean and all three previous regional manifests passed validation. The asset wishlist and its comments, open issues and PRs, and the local and tracked branch asset inventories showed no competing Sinboksa pagoda work. Cheomseongdae was already in a separate PR. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

The draft entered local history at `b60a7b0d` and was still absent from the published regional branch at `9b2552e8` when this round began. It was the only regional contribution pending publication. The starting model at `7635218e` had plain story faces. The 2018 left and right elevations show raised corner pilasters at each story, consistent with the Academy's description of corner posts.

## Published evidence

| Feature | Evidence used |
| --- | --- |
| Overall height and material | The Academy of Korean Studies gives 4.55 m and identifies the stone as granite. |
| Footing | The August 2018 plan labels the outer span 2459 mm across the front and 2425 mm in depth. The model uses these overall dimensions. |
| Structure | The Academy describes a lotus-carved footing, two plinth levels, three body stones with shallow roofs, three steps under each eave, separate bearing slabs and a stacked finial. The first body is taller than the other two and contains a recessed rectangular niche. |
| Site locator | The Korea Heritage Service portal's map control gives longitude 128.885595908644 and latitude 37.7427897304027. The manifest uses these rounded values as a provisional WGS84 locator. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0033010) [Korea Heritage Service portal](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200870000) [Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200870000&ctptUid=13898859667562200156)

The heritage portal photograph shows the broad footing, thick bearing slabs, projecting eaves and complete finial from an oblique view. Its camera pose and date are unknown. The photograph was consulted visually. The GLB contains original geometry and procedural granite vertex colors. The separately designated seated bodhisattva, fences and site surfaces are outside the model footprint. [Heritage portal photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/1616364.jpg)

[2018 survey plan](https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13903000772934808785) [2018 front and rear elevations](https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13903000772961808787) [2018 left and right elevations](https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13903000772985808789)

## Model estimates

The front elevation's 3 m scale bar gives estimated roof widths of 1.46 m, 1.27 m and 1.08 m from bottom to top. The first-story niche is approximately 0.13 m wide by 0.26 m tall. The elevation also guides tier heights and the stacked finial profile. The current Blender revision uses extra profile rings to flatten each roof toward its eave and steepen it below the bearing seat. The finial rings approximate the broad bowl and rounder stacked stones shown in both elevations. Their radii and transition heights are visual estimates. The model uses rounded proportions and a near-square plan. The front and rear survey elevations show a continuous row of elongated lotus petals following the sloped footing. The revised model uses tapered relief along that slope on all four faces, with estimated petal spacing, depth and corner treatment. It omits individual joints, chipped corners and stone damage.

Each story now has four continuous raised corners formed by setting back the middle of each face. The estimated setback is about 0.015 to 0.021 m, with the pilasters occupying about 15% of the face width at each end. The profile repeats symmetrically, while the survey shows uneven outlines and cracking.

## Verification and placement

- The Blender 5.3 export measures 2.46 x 4.55 x 2.43 m, with the base centered at Y=0 and the niche at local +Z. The focused landmark check passed with 9,792 triangles, one draw call and zero warnings. The 826 KiB GLB uses procedural vertex colors and zero embedded images.
- The baseline and revised GLBs were reimported into Blender and rendered with the same right-side orthographic and front-oblique cameras. Compared with the 2018 side elevations, the revised side shows the raised corners on all three stories. The front-oblique view shows those corners framing the first-story niche and confirms that the recess remains visible. The footing relief and stone edges remain more regular than in the survey. The camera angles were chosen for asset review and have no verified world bearing.
- The manifest check also passed with zero warnings. The pagoda remains unplaced. Confirm the footing center against a georeferenced survey or dated overhead view, establish ground grade and true bearing, and check clearance from the public approach and seated statue. The elevation shows local front and rear faces without establishing their true azimuth.

## Lower plinth revision

The worktree at `41b03cab` was clean after the Changnyeong East Pagoda round. Jecheon Hanbyeongnu and Namwon Gwanghallu both had committed GLBs and manifests, so neither tier-two entry was eligible as a new asset. The hero, manifest and placement inventory, open wishlist and active PRs were checked. Wishlist #63 was unassigned and had no comments, and PR #73 concerns Busan Beomeosa. The Changnyeong audit queued this revision. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73) [Previous round](changnyeong-suljeong-east-pagoda.md)

The August 2018 front, rear, left and right elevations show three panels above the lotus footing on each face, corroborating the Academy's count. The panels have broad low crowns with shallow valleys between lobes, rounded shoulders and near-flat sills. The baseline used beveled rectangular slots. The revision uses an original, simplified cutting profile for all twelve panels. Estimated opening width is 0.456 m, height 0.118 m, center spacing 0.55 m and inset up to 0.045 m before the near-square plan adjustment. Individual wear, asymmetry and carving depth remain uncertain. The published 4.55 m height and the surveyed footing spans of 2.459 x 2.425 m remain the scale data. [2018 front and rear sheet](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000772961808787&type=T) [2018 side sheet](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000772985808789&type=T) [Academy description](https://encykorea.aks.ac.kr/Article/E0033010)

Blender reimport verified the bounds and matched baseline triangles outside the lower-plinth height band. On all four faces, 96 BVH rays checked the crown lobes and valleys, panel field, sill and flanking stone. The [low oblique render](gangneung-sinboksa-pagoda-revision-plinth.jpg) shows the recesses above the lotus petals. The [full oblique render](gangneung-sinboksa-pagoda-revision-oblique.jpg) shows the broad footing, three stepped roofs, tall first story and stacked finial against the survey silhouette. The asset check passed with 788,856 bytes, 9,358 triangles, one draw call, zero images and base Y=0. The asset remains unplaced pending verification of its footing center, grade and bearing.

## Next regional revision

Queue the Buseoksa Stone Lantern in Yeongju to review the square pedestal block. The Academy describes two carved panels on each of its four faces and provides archival lower-stone photographs, while the existing model omits those panels. Compare the archival lower-stone and lower assembly views to a matched close oblique before modeling. Confirm the panel outline and placement, and estimate the recess depth only if the views support it. Verify the two panels per face and the overall lantern silhouette in Blender. Preserve the documented 2.97 m height, 260,076-byte and 3,692-triangle envelope, one draw call and unplaced status. [Yeongju baseline](yeongju-buseoksa-stone-lantern.md) [Academy description and detail photographs](https://encykorea.aks.ac.kr/Article/E0024300)
