# Three-story Stone Pagoda in Giseong-ri, Chilgok

## Selection

The worktree opened clean at `ce0253f6` after Sinan. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, checked in that order, already had GLBs, manifests and generators. This round considered the Naesosa handoff. Public photographs establish a shallow outer shoulder on its first roof, but the drip groove's corner profile remains unresolved. The existing runtime registry already points to that GLB, so the trial shoulder edit was discarded to keep this round's model unplaced. The local model, generator, manifest and placement inventories and the checked main and regional branch trees had no Giseong-ri asset. The wishlist had no assignees or comments, the issue search showed no claim, and the open asset PR covers Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open asset PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The designated pagoda stands at 1028 Giseong-ri, Dongmyeong-myeon, Chilgok County, beside the valley on the road from Songnimsa toward Gasansanseong. The oblique photos consistently show the isolated stone stack in a fenced clearing. The model represents the standing state after the 1971 restoration. The fence and terrain are outside the asset scope. The public KHS API mirror supplies the provisional WGS84 locator **[128.594494, 36.001399]** in longitude, latitude order. The GLB uses meters with +Y up, centered grade at Y=0, and local +Z toward the principal modeled view. A surveyed footing center, current contact grade and absolute face bearing remain pending. [KHS catalogue and restoration history](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123705100000&ctptUid=13898859670401200392) [KHS API mirror and site oblique](https://www.treasuremap.co.kr/treasures/TR-5100-001/n-5100-1)

| Evidence | Model interpretation |
| --- | --- |
| KHS lists depth 3350 and height 5560. The Academy reports 5.1 m high. Neither entry defines its measurement endpoints. | Uses the KHS dimensions as 3.35 m deep by 5.56 m high. The equal 3.35 m transverse span and model grade are estimates. |
| The Academy describes one broad, shallow ansang on each upper pedestal facing stone, with plain corners. The low site oblique shows the rounded upper shoulders, shallow scallops and near-vertical sides. | Four geometric recesses with estimated 2.04 m span and 17 mm depth. The lower contour, scallop radii, joints and exposed lower stonework are simplified. |
| KHS and the Academy describe three roofs with five underside courses apiece, lifted corners, body corner pilasters and a surviving square finial seat. | Estimated rim spans of 2.43, 1.94 and 1.58 m. Individual course heights, edge lift, molded transitions and stone wear are estimated from the visible silhouette. |

[Heritage catalogue](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123705100000&ctptUid=13898859670401200392) [Academy construction account and photographs](https://encykorea.aks.ac.kr/Article/E0058446)

## Verification

- The [approach render](chilgok-giseongri-pagoda-approach.jpg) reproduces the broad footing, tall first body below the widest eave, two compact upper stages, raised eave corners and short square finial seat visible in the two Academy obliques. The rendered rises and stone edges are more regular than the weathered references. [Academy first oblique](https://devin.aks.ac.kr/image/e4ac5647-e9ca-4f1e-b546-d86d643011d9?preset=page) [Academy second oblique](https://devin.aks.ac.kr/image/d31a9eaa-8329-48c2-a38f-35456e0a8e45?preset=page)
- The [pedestal render](chilgok-giseongri-pagoda-pedestal.jpg) shows the shallow scalloped recess across the facing stone and the projecting cap. The published low oblique has rounded, weathered scallops and a less legible lower edge. The render uses an approximate model-space camera. Blender checked the recess and two adjacent unrecessed points on each face, and measured every soffit course on all four faces after GLB reimport. [Low site oblique](https://www.treasuremap.co.kr/treasures/TR-5100-001/n-5100-1)

The focused asset check passed with **503,356 bytes, 10,204 triangles, one draw call and zero embedded textures**. Blender reimport checked the centered 3.35 × 5.56 × 3.35 m bounds at Y=0, 12 pedestal probes and 60 soffit spans. Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_chilgok_giseongri_pagoda.py -- --review`.

## Next regional revision

Queue Yangaktap in Jangsu. The designation oblique shows a broad sloping upper surface and a relatively thin outer edge on the lowest roof. The baseline approach render shows a deeper, rounded underside at the rim. Match that stone against the Cultural Center's relocated-site view and the Academy photograph before estimating the rim section. Leave hidden underside steps pending clearer evidence. Verify the four projecting roofs in the approach silhouette and the lowest roof from a low oblique. Keep the 2.00 m height, 329,664-byte and 4,444-triangle ceilings, one draw call, zero textures and unplaced status. [Jangsu baseline](jangsu-yangaktap.md) [Designation photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1639388.jpg) [Cultural Center](https://jangsuculture.or.kr/jangsu/heritages/04/) [Academy](https://encykorea.aks.ac.kr/Article/E0048603)
