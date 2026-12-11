# Three-story Stone Pagoda at Sinboksa Temple Site, Gangneung

The contribution covers one exterior at 403-2 Naegok-dong, Gangneung. The baseline at `e77c5d1a` had no dedicated Sinboksa pagoda GLB, manifest, generator or hero placement. The worktree was clean and all three previous regional manifests passed validation. The asset wishlist and its comments, open issues and PRs, and the local and tracked branch asset inventories showed no competing Sinboksa pagoda work. Cheomseongdae was already in a separate PR. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Published evidence

| Feature | Evidence used |
| --- | --- |
| Overall height and material | The Academy of Korean Studies gives 4.55 m and identifies the stone as granite. |
| Structure | The Academy describes a lotus-carved footing, two plinth levels, three body stones with shallow roofs, three steps under each eave, separate bearing slabs and a stacked finial. The first body is taller than the other two and contains a recessed rectangular niche. |
| Site locator | The Korea Heritage Service portal's map control gives longitude 128.885595908644 and latitude 37.7427897304027. The manifest uses these rounded values as a provisional WGS84 locator. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0033010) [Korea Heritage Service portal](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200870000) [Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200870000&ctptUid=13898859667562200156)

The heritage portal photograph shows the broad footing, thick bearing slabs, projecting eaves and complete finial from an oblique view. Its camera pose and date are unknown. The photograph was consulted visually. The GLB contains original geometry and procedural granite vertex colors. The separately designated seated bodhisattva, fences and site surfaces are outside the model footprint. [Heritage portal photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/1616364.jpg)

## Model estimates

The 2.71 m square base span includes the lotus relief. The first roof spans about 2.13 m and the niche is approximately 0.34 m wide by 0.37 m tall. All horizontal dimensions, individual member heights, roof corner rise, and carving depths are estimates. The lotus lobes, shallow rounded recesses in the lower plinth, and finial ornament simplify the carving. Weathering and edge damage remain unresolved.

## Verification and placement

- Blender 5.3 exported one vertex-colored mesh in meters. The GLB is +Y up with a centered base at Y=0 and the niche on local +Z. The focused check reported 2.71 x 4.55 x 2.71 m, 8,388 triangles, one draw call, approximately 734 KiB and zero warnings.
- Two CPU Cycles renders of the reimported GLB showed the niche, three progressively narrower eaves, plinth tiers and finial. The front and rear oblique poses were illustrative. The modeled stone is smoother and its relief more regular than in the published oblique photograph.
- The asset remains unplaced. Verify the footing center against a survey or dated overhead view, establish ground grade and true bearing, and check clearance from the public approach and seated statue. Current camera-matched site views and independently confirmed footing dimensions remain open.
