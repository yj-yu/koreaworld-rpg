# Flagpole supports in Eupnae-dong, Asan

The worktree was clean at `495b7964` after Gwangju Seonggeosa. In tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed hero GLBs and manifests. Asan Eupnae-dong had no match in the hero, manifest, generator or placement inventories, tracked art branch trees or live main and regional branch trees. The open asset wishlist had no assignees or comments, the Asan and Eupnae-dong issue and PR searches were empty, and the open regional PR covers Busan Beomeosa. Cheomseongdae has a dedicated worktree. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

KHS locates the pair at **[127.016374592385, 36.7612756115363]** WGS84 lon/lat, in Asan's Eupnae-dong. The Academy lists lots 255-5 and 255-1 and describes the pair as east-west. The 2024 excavation report places the standing landmark in the current excavation area. The model's +X runs from the west pillar to the east pillar, and +Z is the local front used for the KHS frontal comparison. The pin is provisional. Establish the actual midpoint, axis azimuth and contact grade before placement. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123405370000) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0034346) [May 2024 excavation report](https://www.yna.co.kr/view/AKR20240507033700063)

| Feature | Source evidence | Model interpretation |
| --- | --- | --- |
| Scale and silhouette | KHS records a 4.10 m height. The sign survey records 0.55 m width and 0.39 m thickness. The KHS front and side views show two narrow granite shafts with little taper and crowns curved toward the outside. | Maximum shaft dimensions use the published values. The 0.86 m clear base gap, 0.06 m crown height difference, taper and longitudinal chamfers are estimates. |
| Pole attachment | KHS and the Academy describe square sockets cut into the inward crown faces. The Academy records damage to one edge on the east pillar. | Two rectangular cuts open at the top of the inward faces. An extra shallow cut represents the damaged east edge. The 0.156 m nominal opening width, 0.175 m drop, depth and break profile are estimates. |
| Ground contact | KHS describes a buried base. The Academy records restoration following earlier burial, and the KHS front and side images show the upright stones in a paved depression. Capture dates are unknown. | The local ground plane meets the two shaft bases at Y=0. The small stone visible between them in the front view and the surrounding paving are outside this asset. Their current exposure and height relative to the feet require field confirmation. |

[KHS digital record and gallery](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123405370000&ctptUid=13898859670579200406) [Sign survey](https://heritagekorea.kr/wiki/index.php/토론:아산_읍내동_당간지주) [KHS oblique photo](https://www.heritage.go.kr/unisearch/images/treasure/thumb/1617800.jpg)

## Blender verification

- The [approach render](asan-eupnaedong-flagpole-supports-approach.jpg) approximates the KHS frontal gallery view. It shows the open slot, nearly parallel shafts, and outward shoulder curves. The granite faces and surface wear are simplified compared with the oblique photograph.
- The [crown detail](asan-eupnaedong-flagpole-supports-crown-sockets.jpg) shows how the rectangular sockets open through the tops. Rays on the reimported GLB verified the 4.10 m maximum height, base contact, clear gap, the drop at each outer shoulder, the recessed socket walls and floors, and the enlarged cut on one east socket edge.

The focused validator passed with **135,008 bytes, 1,594 triangles, one draw call and zero textures**. glTF bounds are 1.96 x 4.10 x 0.39 m. The source photos were used for visual comparison. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_asan_eupnaedong_flagpole_supports.py -- --review`.

## Next regional revision

Carry forward the Buan Naesosa pagoda review from the Gwangju round. Compare the current continuous 12 mm drip recess with the NRICH roof sections and the 2024 low and oblique views. Check continuity at each corner before changing geometry. Repeat the courtyard silhouette and soffit checks if a revision is supported. Preserve the 3.46 m height, 1.43 m lower-pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 photographs](https://dapsa.kr/blog/?p=127000)
