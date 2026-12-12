# Eunseon-ri Three-story Stone Pagoda, Jeongeup

## Selection and site

The worktree was clean at `11231f97`, after the Anyang flagpole supports contribution. Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed GLBs, manifests, generators and review records. The hero and manifest inventories had no Jeongeup landmark. The asset wishlist had no assignees or comments, the open issue search for Jeongeup and Eunseon returned no match, and regional PR #73 covers Busan Beomeosa. This round covers the standing pagoda and its immediate footing. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Jeongeup lists the site as Eunseon-ri 43, Yeongwon-myeon. The Academy locates it below the southwest foot of Cheontaesan, and the 2022 survey shows the standing pagoda within a small fenced plot. The heritage registry's map button supplies provisional WGS84 longitude and latitude **126.793662830857, 35.6436797484952**. The local +Z face corresponds to the south face in the survey. Exact geographic bearing, grade and footing center still need independent verification. The asset is unplaced and omits the fence, marker and site terrain. [Jeongeup site record](https://www.jeongeup.go.kr/culture/board/view.jeongeup?boardId=BBS_0000004&dataSid=160&menuCd=DOM_000000601004001000) [Academy description](https://encykorea.aks.ac.kr/Article/E0050742) [KHS map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123501670000)

## Dimensions and construction

| Feature | Source evidence | Model dimensions and choices |
| --- | --- | --- |
| Overall height and base | Jeongeup and the Academy publish a 6 m height. The Academy describes a single low pedestal with corner stones and inserted panels. | The model uses 6.00 m. The 2.62 m square ground footprint, 2.35 m cap span and 1.06 m height to the top of the cap are photo-based estimates. |
| Silhouette and eaves | The survey's south, east and southwest views show a tall first body, two much shorter upper bodies and three diminishing shallow roof slabs. The Academy describes a single first-roof support, straight eaves and two stacked seating stones above the roofs. | Estimated first body height 2.06 m, upper body heights 0.40 and 0.35 m, and eave spans 2.04, 1.63 and 1.23 m. The model uses a straight edge and a shallow sloping top for each slab, with a low cap at the summit based on the survey crown detail. |
| Second-story south niche | The KHS record identifies paired stone leaves on the south face. The 2022 close-up shows the center joint, softened corners and two small depressions near the joint. | Separate modeled leaves are approximately 0.25 x 0.38 m each with an 11 mm center seam and 20 mm diameter surface dimples. Leaf depth, dimple depth and the hidden interior are unresolved. The model represents the exterior surface. |

[KHS designation](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123501670000&ctptUid=13898859668179200208) [2022 survey archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13983502699424527558&ctptNo=1123501670000&ctptUid=13898859668179200208) [Survey east face](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984458686394997899&type=T) [Survey crown detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984458700443000856&type=T)

The published height is the scale anchor. All other dimensions are model estimates. Survey photo perspective limits individual stone proportions. Roof slab joints and weathering are simplified. The generator uses original Blender geometry and vertex colors. Reference photographs were used for visual comparison.

## Blender verification

- The [south render](jeongeup-eunseonri-pagoda-south.jpg) and [southwest render](jeongeup-eunseonri-pagoda-southwest.jpg) show the tall first body, thin diminishing eaves, stacked upper seats and low crown. The simulated approaches approximate the survey photos. The actual stones show more edge wear, staining and variation between slabs. [Survey south face](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984458683461997231&type=T) [Survey southwest face](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984458689052998434&type=T)
- The [south detail render](jeongeup-eunseonri-pagoda-south-doors.jpg) shows the two slightly proud leaves and central seam beneath the second roof. Ray casts on the reimported GLB hit each leaf and both shallow dimples, reach the stone behind the seam and confirm a plain north face at the same height. Centered ground bounds, 6 m height, and straight eave spans on both horizontal axes also passed after reimport. [Survey niche close-up](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984458697502000244&type=T)

The focused landmark validator passed without errors or warnings at **216,404 bytes, 2,352 triangles, one draw call and zero textures**. The GLB is in meters, +Y up, with a centered Y=0 base.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jeongeup_eunseonri_pagoda.py -- --review`.

## Next regional revision

Carry forward **Buan Naesosa Three-story Stone Pagoda**. The current GLB has a continuous 12 mm soffit groove. Use the NRICH sections and January 2024 low and reverse views to establish whether the groove continues at the eave corner and how the outer lip meets it. Revise only where a section or photograph resolves the junction, then recheck the courtyard silhouette and corner geometry after GLB reimport. Preserve the unplaced status, 3.46 m height, 1.43 m lower pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call and zero textures. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey archive](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [January 2024 photographs](https://dapsa.kr/blog/?p=127000)
