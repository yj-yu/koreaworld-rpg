# Three-story Stone Pagoda at Sinboksa Temple Site, Gangneung

The contribution covers one exterior at 403-2 Naegok-dong, Gangneung. The baseline at `e77c5d1a` had no dedicated Sinboksa pagoda GLB, manifest, generator or hero placement. The worktree was clean and all three previous regional manifests passed validation. The asset wishlist and its comments, open issues and PRs, and the local and tracked branch asset inventories showed no competing Sinboksa pagoda work. Cheomseongdae was already in a separate PR. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

The draft was already in the local history at `b60a7b0d` and absent from the remote regional branch at `9b2552e8` when this review began. This pass finishes the same contribution using newly located survey drawings.

## Published evidence

| Feature | Evidence used |
| --- | --- |
| Overall height and material | The Academy of Korean Studies gives 4.55 m and identifies the stone as granite. |
| Footing | The August 2018 plan labels the outer span 2459 mm across the front and 2425 mm in depth. The model uses these overall dimensions. |
| Structure | The Academy describes a lotus-carved footing, two plinth levels, three body stones with shallow roofs, three steps under each eave, separate bearing slabs and a stacked finial. The first body is taller than the other two and contains a recessed rectangular niche. |
| Site locator | The Korea Heritage Service portal's map control gives longitude 128.885595908644 and latitude 37.7427897304027. The manifest uses these rounded values as a provisional WGS84 locator. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0033010) [Korea Heritage Service portal](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200870000) [Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200870000&ctptUid=13898859667562200156)

The heritage portal photograph shows the broad footing, thick bearing slabs, projecting eaves and complete finial from an oblique view. Its camera pose and date are unknown. The photograph was consulted visually. The GLB contains original geometry and procedural granite vertex colors. The separately designated seated bodhisattva, fences and site surfaces are outside the model footprint. [Heritage portal photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/1616364.jpg)

[2018 survey plan](https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13903000772934808785) [2018 front and rear elevations](https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13903000772961808787)

## Model estimates

The front elevation's 3 m scale bar gives estimated roof widths of 1.46 m, 1.27 m and 1.08 m from bottom to top. The first-story niche is approximately 0.13 m wide by 0.26 m tall. The elevation also guides tier heights and the stacked finial profile. The current Blender revision uses extra profile rings to flatten each roof toward its eave and steepen it below the bearing seat. The finial rings approximate the broad bowl and rounder stacked stones shown in both elevations. Their radii and transition heights are visual estimates. The model uses rounded proportions and a near-square plan. The front and rear survey elevations show a continuous row of elongated lotus petals following the sloped footing. The revised model uses tapered relief along that slope on all four faces, with estimated petal spacing, depth and corner treatment. It omits individual joints, chipped corners and stone damage.

## Verification and placement

- The draft measured 2.71 m across the base and used a 2.13 m first roof. The revised Blender 5.3 export measures 2.46 x 4.55 x 2.43 m, with the base centered at Y=0 and the niche at local +Z. The focused landmark check passed with 9,316 triangles, one draw call and zero warnings. The 784 KiB GLB uses procedural vertex colors and zero embedded images.
- Front and rear oblique CPU Cycles renders of the reimported GLB were compared with the prior preview and the 2018 elevations. Both show the revised roof curvature and rounder finial outline. The front view also shows the recessed niche on the approach side. The previews show the relief following the slope of the footing, with more regular spacing and edges than the survey shows. The preview angles were illustrative. The uneven relief and chipped stone edges visible in the survey remain simplified.
- The manifest check also passed with zero warnings. The pagoda remains unplaced. Confirm the footing center against a georeferenced survey or dated overhead view, establish ground grade and true bearing, and check clearance from the public approach and seated statue. The elevation shows local front and rear faces without establishing their true azimuth.
