# Five-story Stone Pagoda in Naegye-ri, Jangseong

## Selection and site

The worktree was clean at `567603a5` after the Jinan round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, checked in queue order, both already had committed GLBs and manifests. The local hero, contribution, generator and placement inventories and the live main and art branch trees showed no Naegye-ri contribution or Jangseong hero. Wishlist #63 had no assignees or comments. The open asset PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The designation places the pagoda on the former Cheonbangsa grounds at parcel 51, Naegye-ri, Samgye-myeon. Its map link gives **[126.662219809895, 35.2707228140461]** in WGS84 longitude and latitude. The October 2023 views show the pagoda within a low perimeter fence near fields. The model includes the stone pavement through the crown. Local +Z faces the near-frontal photo approach, with a centered ground origin and +Y up. The asset stays unplaced until the pin is independently tied to the stone-base center and the approach bearing and contact grade are confirmed. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113601310000) [KHS site description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113601310000&ctptUid=13898859707616503568) [Front and oblique field photographs, 28 October 2023](https://12977705.tistory.com/8728274)

## Dimensions and construction

| Feature | Published or observed evidence | Model estimates |
| --- | --- | --- |
| Overall scale | The Academy and Jangseong County give **4.57 m** overall. The near-frontal photograph shows a broad low pavement, a single tall pedestal, five tapering roofs and a short crown. | Square 2.14 m pavement envelope. Eave spans of 1.43, 1.15, 0.94, 0.77 and 0.60 m. Crown head and pavement joints are simplified. |
| Pedestal and body joint | KHS identifies corner pilasters and the wide roof-like cap. The Academy records two stacked stones in the first body. The October detail shows the upper block is shorter and the seam crosses the visible face. | The first body is 0.77 m wide and 0.62 m tall, with the joint 0.38 m above the base of the body. Pilaster relief and bevels are estimated. |
| Eaves | The Academy records three stepped supports on roofs one through three and two on roofs four and five. Low field views show the course changes, thin outer edges and turned-up corners. | Support rises use 35 mm. The rim profile and corner lift approximate the photographed proportions. Hip ridges, wear and granite grain are simplified. |

[Academy of Korean Studies construction record](https://encykorea.aks.ac.kr/Article/E0048565) [Jangseong County dimensions and repair history](https://www.jangseong.go.kr/home/tour_new/spectacle/spectacle_02/spectacle_02_10/show/906?page=1) [KHS photographic archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13983502643880499112&ctptNo=2113601310000&ctptUid=13898859707616503568) [Dated field details](https://12977705.tistory.com/8728274)

## Blender verification

- The [approach render](jangseong-naegyeri-pagoda-approach.jpg) shows the same broad base, tall lower body, five progressively narrower roofs and short crown as the 2023 front photo. The model has cleaner, more regular stone edges.
- The [low oblique render](jangseong-naegyeri-pagoda-joint-and-soffits.jpg) exposes the split first body and the stepped supports. On reimport, five centerline eave widths confirmed the taper. Thirteen horizontal probes checked the individual corbel widths across the five roofs, and three probes confirmed the horizontal joint and the faces above and below it.

The focused asset check passed with **615,768 bytes, 11,084 triangles, one draw call and zero textures**. The GLB bounds were 2.14 x 4.57 x 2.14 m with the base at Y=0. The model uses original geometry and vertex colors. Photographs served as visual comparisons. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jangseong_naegyeri_pagoda.py -- --review`.

## Next regional revision

Queue the Buan Naesosa pagoda for the next revision, carrying forward the Jinan handoff. Match localized eave damage across the January 2024 front, side and rear views before adjusting individual corners. Compare the revised courtyard silhouette and low view against the existing audit. Leave the drip groove approximation in place until a Naesosa-specific underside source resolves its profile. Preserve the 3.46 m height, 1.43 m pedestal span and existing budget of 442,820 bytes, 8,588 triangles, one draw call and zero textures. Keep the revision unplaced pending the documented site checks. [Buan baseline](buan-naesosa-pagoda.md) [January 2024 views](https://dapsa.kr/blog/?p=127000)
