# Three-story Stone Pagoda of Jung-ri, Icheon

The branch was clean at `d673ceaa` after the Hampyeong round. Jecheon Hanbyeongnu and Namwon Gwanghallu already had committed GLBs, manifests and generators. The hero inventory and placement registry had no Jung-ri pagoda. The wishlist had no Icheon assignment, and open PR #73 covered Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional art PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The modeled subject is the pagoda moved from Jinri and restored in 1972 beside the former city hall, now the Jungni-dong welfare complex. The Korea Heritage Service designation locates it at Jungni-dong 187 with provisional WGS84 longitude and latitude **[127.441058463821, 37.277743727388]**. The Gyeonggi Cultural Foundation locates it beside the welfare complex entrance. Local +Z faces the near broad face in the comparison oblique. The asset remains unplaced pending a survey or georeferenced view that resolves the exact footing center, grade and true bearing. [KHS designation and map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113101060000) [Gyeonggi Cultural Foundation site and construction account](https://ggc.ggcf.kr/p/5bb2030f2fe91a16f080c11c)

| Feature | Public evidence | Model interpretation |
| --- | --- | --- |
| Overall scale | Icheon City reports 4.55 m total height and 1.37 m pedestal width. The Foundation and Academy report 4.65 m. | The export adopts the city's 4.55 m height and applies 1.37 m to the upright pedestal band. The published height discrepancy and the course used for the width remain unresolved. The 2.025 by 2.020 m ground slab envelope and all individual tier heights and spans are estimates. |
| Pedestal | The Foundation describes two ground slabs, corner pilasters with no central pilaster, and a broad single-stone cap with a molded first-story seat. | A narrow ground-slab joint, shallow corner relief and an integral stepped and beveled seat reproduce those features. Joint width, exact molding section and irregular cap damage are approximate. |
| Stone roofs and bodies | The Foundation records five underside steps on the first and second roofs and four on the third, as well as replacement second and third bodies. The photos show lifted corners and a top roof without a surviving finial. | Original square-ring profiles form the roofs and a taller, broader first body. Corner lift and granite tones are visual estimates. Stone wear is simplified. |

[Icheon City dimension record](https://www.icheon.go.kr/tour/cultureTour/manage/view.do?idx=97&mid=0101000000) [Foundation construction account](https://ggc.ggcf.kr/p/5bb2030f2fe91a16f080c11c) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0046227)

## Blender verification

- The [approach render](icheon-jungri-pagoda-approach.jpg) shows the broad pedestal cap, molded body seat, tall first body and three narrowing eaves ending at the bare top roof. The reference stones show more irregularities than the modeled edges. [2017 Gyeonggi Cultural Heritage Research Institute oblique](https://ggc.ggcf.kr/p/5bb2030f2fe91a16f080c11c) [Academy side photograph, capture date unlisted](https://encykorea.aks.ac.kr/Article/E0046227)
- The [low soffit render](icheon-jungri-pagoda-soffits.jpg) exposes the 5/5/4 underside profiles. Four upward rays per outward tread checked the tread elevations on the reimported GLB, for 44 hits across the three roofs. An additional bounds check confirmed the centered ground contact and 4.55 m height.

Blender 5.3 Cycles rendered the exported GLB from approximate local viewpoints. The public photographs were visual references for original geometry and vertex colors. The GLB uses one material and has no embedded images. The focused check passed with zero warnings at 351,792 bytes, 6,596 triangles and one draw call.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_icheon_jungri_pagoda.py -- --review`.

## Next regional revision

Carry forward Taebaek's Bonjeoksa Site Three-story Pagoda from the Hampyeong handoff. The KHS record describes a finial socket on the smallest surviving roof stone, and the current generator closes the roof with a solid cap. Use the measured survey and any elevated view of the 2012 restoration to determine whether the socket remains exposed and establish its section before editing. If verified, check the recess from above and repeat the hill-backed silhouette view. Keep the unplaced 2.97 m export within 358,632 bytes, 6,796 triangles, one draw call and zero textures. [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=3413201260000&ctptUid=13898859688436401933) [2023 measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701) [Taebaek City gallery](https://tour.taebaek.go.kr/tour/go/culture?cid=8046&mode=read)
