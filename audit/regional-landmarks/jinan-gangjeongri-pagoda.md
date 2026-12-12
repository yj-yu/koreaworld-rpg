# Jinan Gangjeong-ri Five-story Stone Pagoda

## Selection and site

The worktree was clean at `ff6780eb` after the Wanju round. In tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both had committed GLBs and manifests. Jinan had no matching hero GLB, manifest, generator or runtime landmark entry. The live main and regional asset branch trees and open issues showed no Gangjeong-ri or Boheungsa assignment. The wishlist had no assignee or comments, and open PR #73 covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The designation gives 16-133 Wongangjeong 1-gil, Maryeong-myeon, Jinan. Its map link supplies provisional WGS84 coordinates **[127.375295198345, 35.7467173816303]** in lon/lat order. The HeritageWiki interpretation identifies the pagoda in front of Boheungsa's Daeungjeon. The April 2022 obliques show it inside a low fence in the same courtyard. The asset covers the pagoda down to the visible ground slab. Local +Z faces the modeled courtyard approach. The GLB uses meters and +Y up, with the base centered at Y=0. The asset remains unplaced pending independent checks of the stone-base center, geographic face bearing and contact grade. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113500730000) [Heritage interpretation](https://dh.aks.ac.kr/~heritage/wiki/index.php/강정리_오층석탑) [Courtyard and reverse views, taken 22 April 2022](https://99sangk.tistory.com/5551)

## Dimensions and construction

| Feature | Published or observed evidence | Model estimates |
| --- | --- | --- |
| Height and taper | The Academy reports **3.77 m** overall and a second body about 1/3.5 the height of the first. The KHS oblique shows five roofs, a tall first body and modest taper above it. | The first and second bodies are 0.63 and 0.18 m high. The maximum base span is 1.57 m square. Estimated eave spans are 1.23, 1.13, 1.06, 0.99 and 0.92 m. |
| Pedestal and first body | KHS describes a single pedestal with corner pilasters, also present on the first body stone. The dated photographs show the wide cap and its sloped upper shoulder. | The pedestal and first body have recessed face panels with 24 mm and 12 mm relief. Cap slope, plinth depth and all masonry course heights are estimated. |
| Eaves and crown | KHS describes four step courses under the thick roofs and slightly raised corners. The Academy describes a square crown support with a floral band and a flattened round stone above it. | The supports use estimated 22 mm rises. The lift, edge wear and crown shape are approximate. The crown band has a projecting profile with simplified surface detail. |

[KHS designation and representative oblique, capture date unspecified](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113500730000) [Academy of Korean Studies construction description](https://encykorea.aks.ac.kr/Article/E0001376) [Dated field photographs](https://99sangk.tistory.com/5551)

## Blender verification

- The [courtyard render](jinan-gangjeongri-pagoda-courtyard.jpg) approximates the dated courtyard oblique. It preserves the broad single pedestal, the first body's abrupt height change into the close-set upper tiers, and the low cap and crown. The photographed stone has more pronounced chipping and staining.
- The [low oblique render](jinan-gangjeongri-pagoda-roof-supports.jpg) exposes the stepped roof undersides and raised eave corners visible in the reverse field views. On the reimported GLB, 20 horizontal rays confirmed the four distinct support depths on each roof. Two paired depth probes confirmed the shallow relief at the pedestal and first body. Reimport also confirmed the centered base and 3.77 m overall height.

The focused asset check passed with **610,916 bytes, 11,572 triangles, one draw call and zero textures**, bounds of 1.57 x 3.77 x 1.57 m in glTF axes and a base at Y=0. The model uses original geometry and vertex colors. Photographs were used for visual comparison. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jinan_gangjeongri_pagoda.py -- --review`.

## Next regional revision

Queue the Buan Naesosa pagoda for the next revision. Its dated courtyard, low and reverse views show localized wear on the outer eaves where the current Blender model uses generalized insets. Match individual corners across the views before revising the rim, then recheck the courtyard silhouette and those corners from below. The continuity and section of the existing drip groove still require a Naesosa-specific underside drawing or closer images. Keep the asset unplaced and preserve its published 3.46 m height and 1.43 m pedestal span, with an envelope of 442,820 bytes, 8,588 triangles, one draw call and zero textures. [Buan asset baseline](buan-naesosa-pagoda.md) [31 January 2024 courtyard and underside views](https://dapsa.kr/blog/?p=127000)
