# Sarira Pagoda at Hoeamsa Temple Site, Yangju

The worktree was clean at `5348796b` after the Ganghwa Jangjeong-ri round. In tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu each had a committed GLB, manifest and audit. The local hero, manifest, generator and placement inventories and the live main and art branch trees had no matching Yangju asset. The open wishlist had no comments and the open regional PR covers Busan Beomeosa. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Present site and origin

The Korea Heritage Service (KHS) registry gives Hoeam-dong san 14-3 and a provisional WGS84 pin of **[127.106684, 37.846186]** in longitude and latitude order. The Academy locates the pagoda below the northern catchment at the excavated temple site, and the KHS oblique shows the standing stone above the terraced ruins. The model covers this pagoda alone. Its local +Z faces the display approach shown in the representative photograph. The GLB uses meters, +Y up and a centered Y=0 base. The exact footing center, contact grade and cardinal bearing still require independent georeferencing before placement. [KHS registry and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123121300000) [Academy site and construction account](https://encykorea.aks.ac.kr/Article/E0065531) [Gyeonggi site visit, published April 2024](https://gnews.gg.go.kr/news/news_detail.do?number=202404081403526205C094&s_code=C094)

| Feature | Published or observed evidence | Model interpretation |
| --- | --- | --- |
| Overall scale | The Korea Culture Information Service reports a height of about 6 m. | The model uses 6.00 m to set scale. The 2.79 m square bounding footprint and internal elevations are visual estimates. |
| Pedestal and body | The Academy records two octagonal pedestal stages and three body-support courses under a rounded body. The reference photographs show the broad footing, two projecting caps and a compact globe. | The lower cap ends at 1.84 m and the upper cap at 2.87 m. The rounded body is about 1.18 m at its widest. The lotus seat and foliate cap bands use shallow original relief. Figurative carvings and irregular stone joints are omitted. |
| Roof and crown | The Academy describes an octagonal roof stone with pronounced hips and upturned eaves, without tile grooves, then a lotus seat, stacked rings and a jewel finial. | Eight integrated ribs run from the upswept eave to the neck. The roof has an estimated 1.28 m corner span in plan. The amount of curl, rib projection and individual finial ring profiles are estimates. |

[Published approximate height](https://www.kogl.or.kr/recommend/recommendDivView.do?division=img&recommendIdx=139721) [KHS representative low view](https://www.heritage.go.kr/unisearch/images/treasure/2021062409430400.jpg) [KHS site oblique](https://www.heritage.go.kr/unisearch/images/treasure/2023030617270400.jpg). Capture dates for the KHS images are unconfirmed.

## Blender verification

The [approach render](yangju-hoeamsa-sarira-pagoda-approach.jpg) shows the two tall pedestal stages, globe, concave roof and narrow finial in the same order and approximate proportions as the KHS views. The [low oblique roof render](yangju-hoeamsa-sarira-pagoda-roof-hips.jpg) shows the projecting raised hips over the smooth body. The photographed eave edges are more irregular and the rib crests are sharper. Render camera poses are approximate.

Ray casts on the reimported export checked the two projecting caps, near-circular body cross section, narrowing upper silhouette and the projection of each of the eight hip corners relative to the face midpoints. The focused validator passed at **430,648 bytes, 10,188 triangles, one draw call and zero textures**, with Y=0 base and no warnings. The Blender generator builds the mesh from original profiles and vertex colors. The source images were viewed for reference.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yangju_hoeamsa_sarira_pagoda.py -- --review`.

## Next regional revision

Queue **Buan Naesosa Three-story Stone Pagoda** for the next revision round. The current generator models a continuous 12 mm drip groove. Compare the NRICH measured sections against the January 2024 low-angle and reverse photographs to establish whether the channel turns the corners and how it meets the outer lip. Where the references establish a difference, repeat the courtyard silhouette and low oblique soffit checks after revision. Preserve the 3.46 m height, 1.43 m lower-pedestal span, 442,820-byte and 8,588-triangle ceilings, single draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 site views](https://dapsa.kr/blog/?p=127000)
