# Octagonal Stone Lantern at Mireukdaewon, Chungju

The worktree was clean at `af0a7d09` after the Nonsan Yeonsan water tower round. Jecheon Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests and audit records. Chungju is represented by the Tappyeong-ri pagoda. The GLB and manifest inventory, tracked regional and main trees, wishlist and open issues showed no Mireukdaewon lantern or assignment. The open regional PR covers Busan Beomeosa. Cheomseongdae has a dedicated worktree. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

- **Present site.** The octagonal lantern stands between the standing Buddha and the five-story pagoda at Mireukdaewon, in Suanbo-myeon, Chungju. KHS archive view 4 also shows the separate square lantern in the background. The KHS map control gives provisional WGS84 **[128.095112402163, 36.8218512638421]**. The national park cultural inventory gives **[128.095100, 36.821800]**, about 6 m away, and identifies the pagoda to the north. The site axis helps identify the object, while the precise pedestal center, grade and azimuth of the window faces still need a survey or an oriented close-up. Local +Z faces one chamber opening. The export stays unplaced. [KHS registry and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113300190000&pageNo=1_1_1_0) [National park cultural inventory](https://gmt.purpleo.kr/article/31)
- **Published dimension.** The Academy of Korean Studies and the national park inventory give an overall height of **2.30 m**. The Academy describes a square groundstone integrated with the lower lotus seat, a plain octagonal shaft, eight petals on each of the opposing seats and four windows in the octagonal chamber. [Academy entry](https://encykorea.aks.ac.kr/Article/E0053897) [KHS description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113300190000&ctptUid=13898859712281603933)
- **Model estimates.** The base spans 0.92 m, the roof is about 0.77 m corner to opposite corner, and the chamber spans roughly 0.39 m corner to corner. Joint elevations, wall thickness, carved petal profiles and the finial contours are estimated. Relief and erosion are simplified. Most of the square groundstone is visually subdued in the source views, and its exposed edge in the render is an estimate. The model covers the lantern itself.

## Blender verification

| Reimported GLB | Comparison with KHS archive photographs |
| --- | --- |
| [Full approach](chungju-mireukdaewon-lantern-approach.jpg) | Views 4 and 5 show the broad low lotus foot, tall shaft, upturned cup, narrow chamber, shallow spreading roof and bud finial. The render preserves that sequence, including the roof overhang and slightly raised eave corners. |
| [Chamber oblique](chungju-mireukdaewon-lantern-chamber-oblique.jpg) | Views 1 and 2 show open windows separated by a broad solid diagonal face, with continuous stone at the sill and lintel. The render shows both recessed openings and the solid facet between them. Twenty-four radial rays on the reimported mesh confirmed clear centerlines across the four windows, solid intermediate facets and continuous sill and lintel bands. |

The archive photographs are undated and the review angles are approximate. The GLB uses original geometry and vertex colors. The focused check passed with **142,272 bytes, 3,596 triangles, one draw call and zero textures**, with centered Y-up bounds of **0.92 x 2.30 x 0.92 m** and base Y=0. [KHS archive views and lower pedestal detail](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748261807900015&ctptNo=2113300190000&ctptUid=13898859712281603933)

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_chungju_mireukdaewon_lantern.py -- --review`.

## Next regional revision

Queue the **Jucheon Three-story Stone Pagoda in Yeongwol**, carrying forward the prior round's finding. The county identifies a missing corner on the lower pedestal cap, which the baseline generator represents as a complete square course. Use the county views and KHS close-ups to locate the corner and assess the loss before editing. Verify the cut from above and retain the roadside silhouette. Preserve the existing limits of 307,332 bytes, 5,232 triangles, one draw call and zero textures. Retain the published 3.40 m height and keep the asset unplaced. [Yeongwol baseline](yeongwol-jucheon-pagoda.md) [Yeonsan handoff with county and archive references](nonsan-yeonsan-water-tower.md#next-regional-revision)
