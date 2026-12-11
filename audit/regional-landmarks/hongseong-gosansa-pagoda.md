# Three-story Stone Pagoda of Gosan Temple, Hongseong

## Inventory

The worktree was clean at `68115c4d` after the committed Goheung asset. Jecheon Hanbyeongnu and Namwon Gwanghallu each had a committed hero GLB, manifest, generator and audit. The local inventory and live trees for main and the regional and local art branches had no Hongseong hero. Wishlist #63 had no assignees or comments, the site search found no open assignment, and open PR #73 covers Busan Beomeosa. Cheomseongdae has a separate branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The Korea Heritage Service registers the pagoda at Gosan Temple, 35-99 Manhae-ro 127beon-gil in Gyeolseong-myeon. The 2013 KHS detail places the pedestal in front of the hall. The 25 December 2020 photo sequence shows the same stack in the courtyard on a pale square footing and supplies front, reverse and oblique views. WGS84 `[126.53733, 36.545033]` is a temple facility locator. The GLB origin is the center of the pale footing at grade with +Y up and local +Z toward the modeled courtyard approach. Confirm the footing center, grade and true face bearing before placement. [Heritage designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=3413404190000) [KHS detail, 4 July 2013](https://www.heritage.go.kr/unisearch/images/cultural_material/1661601.jpg) [2020 courtyard sequence](https://sajin365.net/2838) [Temple facility locator](https://nagaja.kr/place/125901)

Two published visitor records give 2.18 m and 2.19 m overall without identifying their measurement endpoints. The National Archives catalogs a detail survey sheet. A usable scaled view of that sheet would resolve the height datum and individual stone dimensions. The model provisionally uses 2.19 m inclusive of the pale footing. Its 1.28 m square footprint, 0.87/0.76/0.59 m roof spans, 11 mm course rises and 12 to 14 mm eave corner lifts are visual estimates. [2012 height account](https://kelim.tistory.com/15714698) [2015 height account](https://twj4689.tistory.com/3331) [National Archives detail sheet record](https://www.archives.go.kr/next/newsearch/showDetailPopup.do?rc_code=1310377&rc_rfile_no=201003359976&rc_ritem_no=&sitePage=)

## Construction and exported model

| Blender view | Comparison |
| --- | --- |
| [Courtyard oblique](hongseong-gosansa-pagoda-courtyard.jpg) | The 2020 front and return views show a low footing, broad pedestal cap, tall first body, two short upper bodies and compact rounded crown. The model carries through that silhouette and the visible joints between body and roof stones. The roof edges and worn pedestal are simplified. The early 2012 account describes an inverted upper roof and names a different surviving crown component from the photographed interpretive sign. The model follows the later visible profiles, with upper roof orientation and crown identification still to be confirmed. |
| [Low soffit oblique](hongseong-gosansa-pagoda-soffits.jpg) | The 2020 sign documents three underside courses and shallow corner lift. The KHS 2013 photograph exposes the bands under the lowest roof. The low render shows the three modeled bands below each eave and the corner pilaster recesses. The lower pedestal relief and the footing split are omitted. |

[2020 photographs and sign](https://sajin365.net/2838) [2013 KHS construction detail](https://www.heritage.go.kr/unisearch/images/cultural_material/1661601.jpg) [2012 observations](https://kelim.tistory.com/15714698)

The final packed GLB was reimported into Blender 5.3 and rendered from two approximate viewpoints. Geometry checks passed for centered grade bounds, 12 eave spans and 36 stepped soffit widths. The focused validator passed at 212,392 bytes, 2,896 triangles, one draw call, zero embedded textures and zero warnings. Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_hongseong_gosansa_pagoda.py -- --review`.

## Next regional revision

Carry forward the Buan Naesosa pagoda handoff. The Academy documents drip grooves below eroded eaves, while the 2024 courtyard sequence leaves the corner transitions ambiguous. Check the Academy's cited 2007 study of Jeolla pagoda drip grooves and seek a scaled underside plate or dated corner close-up. Revise the modeled continuous 12 mm recess only if a source identifies a break or change of direction. Verify with the courtyard silhouette and a low corner view. Keep the 3.46 m height, 1.43 m footing, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan audit](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy account and bibliography](https://encykorea.aks.ac.kr/Article/E0012490) [2024 photos](https://dapsa.kr/blog/?p=127000)
