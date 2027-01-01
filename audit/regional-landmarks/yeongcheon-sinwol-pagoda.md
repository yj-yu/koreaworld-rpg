# Three-story Stone Pagoda in Sinwol-ri, Yeongcheon

## Selection and site

The worktree was clean at `21308e7e` after the Samcheok Dogyeong-ri Station contribution. In tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu each already had committed hero GLBs, manifests and generators. The hero inventory, manifests, generators, audits, runtime metadata, tracked main and art branches and the other local art worktrees showed no Yeongcheon or Sinwol-ri model. Wishlist #63 had no assignees or comments. Searches for Yeongcheon and 신월리 returned no competing GitHub issue. Open regional PR #73 covers Busan Beomeosa. Gyeongju Cheomseongdae has its own branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Korea Heritage Service (KHS), Yeongcheon City and the Academy of Korean Studies identify the pagoda at Sinheungsa, 360-29 Geumho-ro, Geumho-eup. The courtyard approach places it in front of Daeungjeon. The provisional WGS84 manifest origin is the designation-map pin `[128.898757611442, 35.9375009927072]`. The tourism page's map pin `[128.8986227579, 35.9377159743]` is about 27 m away. The public courtyard views establish the setting, but the surveyed center, ground height and azimuth remain unresolved. The local approach face is +Z by convention. The GLB remains unplaced. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123704650000) [City site record](https://www.yc.go.kr/tour/tourInfo/view.do?CATEGORY=H0100%2CH0200%2CH0300%2CH0400%2CH0500&idx=290&mId=0401000000) [Courtyard visit](https://blog.naver.com/yeongcheonsi/223521540483) [Tourism pin](https://ontrip.kr/travel-guides/details/252601)

## Geometry evidence

| Source-backed dimensions and construction | Model dimensions and estimates |
| --- | --- |
| KHS and Yeongcheon City report 4.75 m. The Academy reports 3.69 m. The measurement endpoints are unresolved. | Used the 4.75 m KHS and city value for ground-to-top height. Estimated the square base at 3.05 m and eave widths at 1.88, 1.61 and 1.40 m. |
| Two pedestal levels support a tall first story and two shorter upper stories. Upper pedestal faces carry paired guardian carvings. First-story faces have carved door panels. | Used shallow geometric guardian masses and door frames, with a hasp and paired bosses as simplified fittings. Pilasters, cap seams and relief depth are approximate. |
| Four soffit steps under each roof, slightly lifted corners and a missing finial. The Academy describes two roof-seat steps above the first roof and one above subsequent roofs. | Modeled four steps per soffit, with estimated corner lift and roof seat profiles. The third roof terminates without a finial assembly. |

The model includes the pagoda and its pedestal. The enclosure, paths, visitor signs and temple buildings are outside the asset scope. Geometry and vertex colors are original. Public photos were used for comparison. [KHS digital catalogue](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123704650000&ctptUid=13898859670085200367) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0037753)

## Blender verification

- Compared the [approach render](yeongcheon-sinwol-pagoda-approach.jpg) with the 2015 KHS front and the 2009 Academy low oblique. The broad two-level pedestal, tall first body, three narrowing roofs and empty finial position read in the same order. The render uses an approximate camera and regularizes edge damage and stone wear. [KHS front](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021040915054102.jpg) [Academy oblique](https://devin.aks.ac.kr/image/867cc170-4f98-4a34-8926-f5c7c675298e?preset=orig)
- The [carving render](yeongcheon-sinwol-pagoda-carving.jpg) shows the framed door and hardware raised on the first body stone, with the paired pedestal figures and the four stepped soffit courses visible below the first eave. The photographs show deeper weathering and less regular carving. The simple bosses indicate the ring positions. [Academy 2009 door detail](https://devin.aks.ac.kr/image/30b3425e-bfc6-4833-b23d-6be0de1dbfbc?preset=orig) [Academy guardian detail](https://devin.aks.ac.kr/image/3fd7c421-f869-459f-9794-20bd19b61e84?preset=orig)
- Blender 5.3 reimport verified the ground-centered bounds, 48 soffit samples and raised door hardware and paired pedestal reliefs on all four sides. Focused validation passed at 552,520 bytes, 9,428 triangles, one draw call, zero embedded textures and zero validator warnings. Export bounds are 3.05 x 4.75 x 3.05 m in X/Y/Z order with base Y=0.

Reproduce with `blender -b --python-exit-code 1 --python scripts/blender/gen_hero_yeongcheon_sinwol_pagoda.py -- --review`.

## Next regional revision

Carry forward the Uiryeong Bocheonsa pagoda for the next revision round. The Academy describes right-angle rebates in the corner supports, where each support meets adjoining slabs. Compare the Academy side view and KHS oblique against the generator's rectangular blocks. Revise the visible joint where the evidence agrees, then check the complete silhouette and joint from two sides. Keep the asset unplaced and at 4.34 m high, within the existing 482,008-byte, 9,480-triangle, one-draw-call envelope. [Uiryeong baseline](uiryeong-bocheonsa-pagoda.md) [Samcheok handoff](samcheok-dogyeongri-station.md#next-regional-revision) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0023558) [KHS oblique](https://www.heritage.go.kr/unisearch/images/treasure/1622535.jpg)
