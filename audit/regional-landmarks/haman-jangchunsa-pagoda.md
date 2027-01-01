# Jangchunsa Five-story Stone Pagoda, Haman

## Selection and site

The worktree was clean at `53ce482c`, after Jeongeup Eunseon-ri. The tier-two queue already had a GLB, manifest, generator and review record for both Jecheon Hanbyeongnu and Namwon Gwanghallu. The hero and manifest inventories had no Haman landmark. The asset wishlist had no assignee or comments, the open issue search found no Haman or Jangchunsa match, and the open regional asset PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Korea Heritage Service and the Academy identify the relocated pagoda in front of Jangchunsa's Daeungjeon in Yeongdong-ri, Chilbuk-myeon. The KHS overview shows the pagoda beside the steps to the hall. The November 2022 photo set shows the stone joints at ground level and oblique views beneath the eaves. The KHS locator gives **128.558476180598, 35.3272195787056** in WGS84 longitude and latitude. Local +Z faces the player approaching across the temple courtyard. The registry pin is provisional. Placement awaits independent base center, contact grade and geographic bearing checks. The model covers the stone monument from its exposed footing to the square crown seat. [KHS locator and overview](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113800680000) [November 2022 photographs](https://12977705.tistory.com/8728013)

## Dimensions and construction

| Feature | Published or observed evidence | Model dimensions and interpretation |
| --- | --- | --- |
| Height | The Academy of Korean Studies reports **3 m** and VisitKorea reports **3.90 m**. | The provisional model uses 3.00 m. The records do not explain the discrepancy. A measured elevation or on-site scale check is needed. |
| Standing silhouette | The Academy documents four surviving tiers, each with a roof and a tapered body, plus a square crown seat. The official overview shows the four diminishing eaves, raised corners and a broad footing. | Estimated eave widths are 1.13, 0.93, 0.78 and 0.61 m. The square plan, corner rise, roof pitch and crown seat proportions are approximate. The shape uses the square stone crown visible in the registry overview. The small rounded object in one 2022 detail is of uncertain status. |
| Pedestal | The Academy describes a partly buried lower level, an assembled cap and two raised seating steps. The 2022 base close-up shows slab joints around the stepped seat. | The lower cap is estimated at 1.78 m square. Modeled slab seams approximate the assembly. The exact slab boundaries, exposed footing height and local grade are unresolved. |
| Eave soffits | The Academy counts three stepped supports on each of the first two roofs and two on each upper roof. The low 2022 views show the expanding nested bands beneath the eave edge. | The supports have the published counts. Ledge widths and 24 mm vertical intervals are estimates. |

[Academy construction record](https://encykorea.aks.ac.kr/Article/E0048842) [VisitKorea site and height](https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=6c444015-ca79-4745-9463-23cfbcf3fb1e) [KHS overview photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/thumb/1641493.jpg)

## Blender verification

- The [courtyard render](haman-jangchunsa-pagoda-courtyard.jpg) approximates the official approach. It shows four diminishing eaves, the tall first body, a compact square crown and the two pedestal levels. Registry and field photos show more erosion, staining and slab irregularity than the model.
- The [low oblique render](haman-jangchunsa-pagoda-soffits.jpg) exposes the support profiles on all four roofs. Twenty horizontal rays on the reimported GLB checked the ten ledges from two directions. Vertex checks verified all four eave widths, lift at the corners, and centered ground bounds.

The focused validator passed without errors or warnings at **175,140 bytes, 2,884 triangles, one draw call and zero textures**. Bounds are 1.78 x 3.00 x 1.78 m in glTF axes with a centered Y=0 base. The geometry and vertex colors are original. Photographs served as visual references.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_haman_jangchunsa_pagoda.py -- --review`.

## Next regional revision

Carry forward the Buan Naesosa Three-story Stone Pagoda revision scheduled in the Jeongeup audit. Compare the current continuous 12 mm soffit groove with the NRICH sections and January 2024 oblique and reverse photos. Check where the outer lip meets the recess and whether it continues around the corners. Revise only a junction resolved by the references. Recheck the courtyard silhouette and corner profile on GLB reimport. Preserve the 3.46 m height, 1.43 m lower pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH archive](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [January 2024 photographs](https://dapsa.kr/blog/?p=127000)
