# Stone Lantern of Yongcheonsa Temple, Hampyeong

## Selection and site

The worktree was clean at `1acdff00`, after the Haman Jangchunsa round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed GLBs, manifests, generators and audit renders. The local inventory and current art branches checked for Hampyeong and Yongcheonsa had no matching hero asset. The wishlist had no assignee or comments, and the only open asset PR covered Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open asset PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The KHS entry identifies the lantern at Yongcheonsa, 209 Yongcheonsa-gil, Gwangam-ri, Haebo-myeon. May 2022 field views show the lantern and its neighboring pagoda on the same narrow platform beside Daeungjeon. From the end of that platform, a player can look through the near aperture toward the pagoda. The KHS locator gives **126.545183045715, 35.1834483747698** in WGS84 longitude and latitude. The axis from that approach through the lantern toward the pagoda is represented by local -Z. The geographic bearing, exact base center and ground contact are still unresolved. The GLB covers the historic lantern including its exposed ground slab. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113600840000) [KHS overview photo](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/thumb/1639925.jpg) [May 2022 field views, posted November 12](https://dbsqkqh.tistory.com/5915)

## Dimensions and construction

| Feature | Published or observed evidence | Model dimensions and interpretation |
| --- | --- | --- |
| Overall height | The Academy of Korean Studies and VisitKorea report **2.38 m**. NRICH's inscription catalog reports **242.8 cm**. | The model uses 2.38 m as its scale anchor. The 48 mm difference remains unexplained. |
| Shaft and pedestal | The Academy describes a rectangular ground slab, an octagonal shaft with an inscription, lotus seats and turtle relief at the lower seat. The field photos show that the lower relief is unevenly preserved. | Ground slab 1.06 x 0.94 m. The octagonal shaft spans approximately 0.36 m across flats. Lotus relief is simplified. The inscription and remaining turtle and foliage carving are omitted pending close detail that establishes their profiles on each face. |
| Roof silhouette | The Academy identifies a hip-and-gable roof. The official and May 2022 views show a short horizontal ridge, a deep flared soffit, and upturned corners. | Eave extent approximately 1.106 x 1.062 m. Corner lift on the outer edge is estimated at 0.122 m. Ridge profile and eave wear are simplified. |
| Light chamber | The Academy describes round openings in a square chamber. Opposing 2022 obliques show two pierced faces each. A view along the platform shows the neighboring pagoda through the chamber. | Square chamber 0.51 m wide. Each aperture has an estimated 0.254 x 0.280 m exterior mouth that narrows toward the interior. The bevel and wall depth are estimated. |

[Academy construction and height](https://encykorea.aks.ac.kr/Article/E0062266) [VisitKorea height](https://access.visitkorea.or.kr/ms/detail.do?cotId=8bc448f7-08c3-455b-b2b7-3e950565a96f) [NRICH inscription catalog and alternate height](https://portal.nrich.go.kr/kor/ksmUsrView.do?ksm_idx=1523&menuIdx=584)

## Blender verification

- The [courtyard render](hampyeong-yongcheonsa-lantern-courtyard.jpg) approximates the May 2022 end-of-platform approach. The narrow shaft, square chamber and broad roof read in the same order as the field view. The model uses regular stone edges and simpler surface relief than the weathered original.
- The [low oblique render](hampyeong-yongcheonsa-lantern-roof-and-window.jpg) exposes the roof corner and the thickness of two chamber walls. It approximates the May 2022 underside close-up. On GLB reimport, 24 rays from four directions verified passage through the apertures and solid stone at each sampled jamb, sill and lintel. Vertex checks verified centered ground bounds, the short ridge and more than 0.12 m of lift at all four outer corners.

The focused validator reported **223,104 bytes, 3,340 triangles, one draw call and zero textures**, with zero errors or warnings. The GLB is in meters with +Y up and a centered Y=0 base. Placement is pending. The asset uses original Blender geometry and vertex colors. Source photos served for visual comparison.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_hampyeong_yongcheonsa_lantern.py -- --review`.

## Next regional revision

Carry forward **Buan Naesosa Three-story Stone Pagoda**. Compare the current continuous 12 mm soffit groove with the NRICH sections and the January 2024 low and reverse views to determine whether the groove continues around the eave corner and how its outer lip joins the recess. Revise only a junction the evidence resolves. Recheck the courtyard silhouette and corner geometry on GLB reimport. Preserve the 3.46 m height, 1.43 m lower pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey archive](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [January 2024 photographs](https://dapsa.kr/blog/?p=127000)
