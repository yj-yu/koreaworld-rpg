# Three-story Stone Pagoda at Biroam Hermitage, Daegu

The asset covers the stone pagoda in the courtyard of Daejeokgwangjeon at Donghwasa's Biroam Hermitage. The baseline was `76ee87ab`. The worktree was clean, and the four earlier regional manifests passed validation before modeling began. The hero GLBs, manifests, Blender scripts, tracked branch inventories, and remote regional branch contained no Biroam match. The open wishlist and its comments, open issues, and open pull requests showed no assignment for this pagoda. Cheomseongdae has its own branch and pull request. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae pull request](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Published evidence

| Feature | Evidence | Use in the asset |
| --- | --- | --- |
| Overall height | The 2004 conservation report and Academy of Korean Studies give 3.71 m. The conservation catalog summary gives 4 m. | Uses 3.71 m. The catalog's measurement basis is unclear. |
| Masonry | The 2004 survey identifies biotite granite. The Academy describes two platforms with raised corner and center pillars, then three stories with corner pillars and four underside steps per roof. It describes the surviving finial seat, bowl and bud. | Relief is modeled into the platform and body faces. All three roofs have stepped undersides and a slight corner rise. The finial has three simplified elements. |
| Site and orientation | The Korea Heritage Service's map control provides WGS84 `[128.702764, 35.991914]` in longitude-latitude order. The Wikimedia Commons category pin converts to approximately `[128.7027556, 35.9918667]`, about 5 m away. The 2004 report describes the front as north-facing. | The manifest uses the agency pin as a provisional locator. The local front is +Z. The footing center and true azimuth remain unverified. |

[Korea Heritage Service record and map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122202470000) [Academy of Korean Studies architectural description](https://encykorea.aks.ac.kr/Article/E0016915) [National Research Institute of Cultural Heritage conservation catalog and photos](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=365) [2004 conservation report, pp. 1-3 and 5-9](https://portal.nrich.go.kr/kor/includeFileDownLoad.do?file_idx=611320&menuidx=738&filetype=org) [Wikimedia Commons site pin](https://commons.wikimedia.org/wiki/Category:Donghwasa_Biroam_Samcheungseoktap)

## Model estimates

The 2004 conservation catalog's overall, front and left photographs guided the blockout. The courtyard reference shows the pagoda next to the hall behind a railing. The front and left views show the broad footing, tall first body stone, short upper bodies and narrow finial. These photos informed the geometry through visual comparison. The GLB contains original Blender geometry and procedural vertex colors with zero images.

- The footing is estimated at 2.66 m square. Roof spans are estimated at 1.56 m, 1.30 m and 1.07 m from bottom to top. The individual tier heights, eave rise, roof slopes and finial profile are estimated.
- The weathering is approximate. The 2004 survey describes moss and lichen around the base and roof slopes. The export uses localized gray-green coloring and keeps the masonry upright and regular. The 2004 report recorded a slight southeast lean and the periodic survey recorded separation in the front platform coping. Exact stone seams, cracks, shifts and current growth need additional evidence. [2010 periodic survey](https://portal.nrich.go.kr/kor/includeFileDownLoad.do?file_idx=611321&menuidx=738&filetype=org)
- The asset scope ends at the stone footing. The earthen terrace, fence, sign, hall and adjoining paths are site context.

## Verification and placement

- Blender 5.3 exported a centered, meter-scale GLB with +Y up and the base on Y=0. The focused landmark validator measured 2.66 x 3.71 x 2.66 m, 7,896 triangles, one draw call and approximately 401 KiB. Both the focused check and manifest validation passed with zero warnings.
- Front and oblique Cycles renders of the reimported GLB were compared with the conservation photos. They showed the base relief, stepped roof undersides, raised eave corners and finial. The stone faces and edges are smoother and more regular than the photographed masonry. The cameras were chosen for asset inspection and have no surveyed world poses.
- The asset remains unplaced. Placement requires a current overhead view or site survey to establish the footing center, grade and true northward bearing and confirm clearance from the courtyard approach and enclosure.
