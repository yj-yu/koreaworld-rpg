# Five-story Stone Pagoda in Wanggung-ri, Iksan

The worktree was clean at `6443847d` after the Namwon round. The tier-two queue was checked first. Jecheon Hanbyeongnu and Namwon Gwanghallu each already had a committed hero GLB and manifest. The hero GLBs, contribution manifests, generators, placement data, tracked asset branches and the two other local art worktrees showed no Iksan Wanggung-ri asset. The asset wishlist had no comments or assignees. Open art PR #73 covers Busan Beomeosa, and Gyeongju Cheomseongdae has its own branch. Iksan had no existing hero in the checked inventory. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Beomeosa PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and documented dimensions

The pagoda stands at San 80-1, Wanggung-ri, Wanggung-myeon, Iksan, within the archaeological site. The Korea Heritage Service map control gives longitude 127.054583714475 and latitude 35.9731253112553. The manifest uses those WGS84 coordinates rounded to seven decimal places as a provisional locator. Commons lists coordinates for the two photographers' positions. The 2019 photo was taken roughly 71 m south-southeast of the heritage pin. The 2012 photo tags place the photographer roughly 9 m northeast of the pin. These support the identified site and viewing sides. The camera metadata leaves the footing center and true face azimuth unresolved. Local +Z is the preview front and the origin is at the footing center on the Y=0 plane. [KHS map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113502890000) [VisitKorea site listing](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=83774)

| Feature | Published evidence | Modeling decision |
| --- | --- | --- |
| Height and depth | The digital record lists height 8500 and depth 4460, with no identified depth member in the catalog entry. Iksan's 2023 municipal guide gives 8.5 m total height. | Use 8.50 m overall. Roof and footing spans remain photo-based estimates until the 4.46 m dimension can be assigned from the survey drawings. |
| Granite plinth and body | The digital record describes a single base, five body-and-roof stories, corner pilasters and two intermediate pilasters on each face of the base and first body. | Model shallow pilaster relief and a taller first body. Individual joints, underside construction and tooling are simplified. |
| Roof profile | The digital record identifies the thin, wide roof stones, shallow corner lift and first roof wider than the plinth. The Jeonbuk provincial guide identifies three underside steps. | Model five diminishing roof stones with three support steps below each eave. The compact top stone is a visual approximation. |

[KHS digital designation and survey catalog](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1113502890000&ctptUid=13898859666651200081) [Jeonbuk provincial guide](https://tour.jb.go.kr/travel/info/view.do?category_top_id=a&contentsSid=30&ctnt_id=9717&menuCd=DOM_000000110002000000) [Iksan municipal guide, 2023](https://www.youtube.com/watch?v=m9vM9XJYquE)

## Modeling estimates and verification

The model estimates the five roof spans at 5.60, 5.00, 4.48, 4.02 and 3.47 m, with a 5.36 m plinth cap. Subtle edge variation brings the exported bounds to 5.61 x 8.50 x 5.61 m in X, Y, Z. Stone color, pilaster projection, course heights and edge wear are procedural or visual estimates. Eave bell holes, individual masonry joints, the enclosure and archaeological grounds are outside this exterior model. The public images were used for visual comparison. The GLB uses original geometry and vertex colors.

| Blender render of reimported GLB | Reference comparison |
| --- | --- |
| [Approach silhouette](iksan-wanggungri-pagoda-approach.jpg) | The 2019 view and KHS representative photograph show five progressively narrower roofs, a tall first story, a low single plinth and a compact surviving crown. The render preserves these relationships and the first roof projects past the plinth. The crown reads as a low cap and the modeled edges are smoother than the stone edges. [Jjw, 2019-05-06](https://commons.wikimedia.org/wiki/File:Five_stories_stone_pagoda_in_Wanggungri_20190506002.jpg) [KHS representative photo, capture date unlisted](https://www.heritage.go.kr/unisearch/images/national_treasure/1612376.jpg) |
| [Eave undersides](iksan-wanggungri-pagoda-eaves.jpg) | The 2012 low oblique shows the narrow stacked ledges tucked below thin, broad roof edges with slight corner lift. The focused render resolves the three projecting steps throughout the visible stack. The preview uses an illustrative camera pose. [Jjw, 2012-04-28](https://commons.wikimedia.org/wiki/File:Wanggungri_5_story_stone_pagoda.jpg) |

Blender 5.3 exported one vertex-colored primitive with no textures, in meters and with +Y up. The focused landmark check passed with 989,448 bytes, 14,280 triangles, one draw call, base Y=0 and zero warnings. The asset stays unplaced pending a georeferenced verification of footing center, true bearing, grade and clearance from the current public approach.

## Next revision round

Carry forward the Andong Unheung-dong Five-story Brick Pagoda revision. The baseline uses a plain granite slab on the south face of the second tier. The Academy of Korean Studies describes two guardian figures carved into that slab, and the Korea Heritage Service archive has a south elevation and a dedicated niche photograph. Use them to verify inset depth, surround and panel placement, and compare an updated south-oblique Blender render with the baseline. Keep the 8.35 m documented height, existing landmark budget and unplaced status. [Andong baseline audit](andong-unheung-pagoda.md) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0034609) [KHS south elevation and niche detail](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13905569506817001496&ctptNo=1123700560000&ctptUid=13898859667286200133)
