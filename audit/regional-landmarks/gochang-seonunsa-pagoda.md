# Six-story Stone Pagoda of Seonunsa Temple, Gochang

## Selection

The worktree was clean at `e6cad233`, following the Sejong Biamsa round. The queue was checked in order. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu each had committed GLBs, manifests and generators. The hero inventory, manifests, generators, placement registry and branch history showed no Seonunsa asset. Wishlist #63 had no assignee or comments. Open searches for Seonunsa and 선운사 returned no assignment. The open regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and evidence

The pagoda stands in front of Daeungjeon at 250 Seonunsa-ro, Asan-myeon, Gochang. The KHS courtyard photograph and the September 2021 views establish its position relative to the hall stairs and Manseru. The KHS object pin is **[126.578298, 35.497151]** in WGS84 longitude/latitude order. The Wikidata object pin is about 2.5 m away. The GLB origin is at the center of the immediate stone footing at Y=0. Its local +Z faces the approach from across the court toward Daeungjeon. Placement awaits confirmation of the footing center, contact grade and true face bearing. The enclosure, sign and hall sit outside the modeled footprint. [County inventory](https://www.gochang.go.kr/tour/index.gochang?menuCd=DOM_000000401007001000) [KHS designation and map pin](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113500290000) [Wikidata object record](https://www.wikidata.org/wiki/Q12584431)

| Feature | Published or visible evidence | Model interpretation |
| --- | --- | --- |
| Scale and silhouette | The heritage interpretation records six surviving stories and a height of **6.2 m**. The front and opposite oblique photographs show a tall first body, a pronounced drop at the second body and a narrower third roof. | The published height sets the model scale. The exposed 2.25 m square footing, individual stone heights and eave spans of 1.65, 1.41, 1.15, 0.92, 0.74 and 0.62 m are visual estimates. The published height datum relative to the exposed footing is unclear. |
| Roof underside | The heritage description records five supports per roof and a slight upward turn at the eave ends. The low oblique shows the nested square bands, especially below the first two roofs. | Five full-width stepped courses support a separate swept lip on each roof. Course depths, corner geometry and the reduction toward the upper stories are estimates. |
| Pedestal and crown | The Dankook Museum study illustrates the pedestal and identifies the long carved panels. The site plaque and photographs show an inverted bowl, a flowered canopy and a tall finial. | The pedestal keeps a recessed field and projecting cap. The carved ornament, wear and stone joints are simplified. The crown uses an eight-lobed canopy and a tapered finial. Their profiles are approximate. |

[Heritage interpretation and published height](https://heritagekorea.kr/wiki/index.php/고창_선운사_육층석탑) [KHS side view, capture date unknown](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/thumb/1639405.jpg) [Moon Hyun-jun's multi-angle photos and site plaque, capture date listed as September 20, 2021](https://sajin365.net/2953) [Dankook University Museum study, printed p. 68](https://museum.dankook.ac.kr/html_repositories/doc/museum_giyo25.pdf#page=68)

## Blender verification

The [courtyard render](gochang-seonunsa-pagoda-courtyard.jpg) approximates the hall-facing approach and shows the tall first body, six contracting roofs and the flared crown. The [low oblique render](gochang-seonunsa-pagoda-soffits.jpg) makes the separate roof support bands visible. The real stones have more weathering and less regular edges than the model.

Checks on the reimported GLB verified the centered ground contact, 6.20 m height, six narrowing eaves, the sharp first-to-second body reduction, thirty support spans, lifted eave corners, the pedestal recess and the canopy flare. The focused asset validator passed at **810,296 bytes, 10,876 triangles, one draw call and zero textures**, with zero warnings. The photos served as visual references. The GLB uses original geometry and vertex colors.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gochang_seonunsa_pagoda.py -- --review`.

## Next regional revision

Carry forward Buan's Naesosa pagoda for the next revision round. Compare the continuous 12 mm drip recess in the current GLB with the NRICH roof sections and the 2024 low and oblique photographs. Check whether the recess carries through the corners before changing it. If the evidence supports a correction, repeat the courtyard and underside views and retain the 3.46 m height, 1.43 m lower-pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 photographs](https://dapsa.kr/blog/?p=127000)
