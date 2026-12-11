# Sinan Eupri three-story stone pagoda

The round began on clean head `4d6298cd` after Hongseong. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, checked in tier-two order, both had committed GLBs, manifests and generators. The local inventory and tracked main and art branches had no Sinan Eupri duplicate. The open asset wishlist had no assignees or comments. The only open PR covered Busan Beomeosa, and Cheomseongdae had a separate worktree. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The Korea Heritage Service places the pagoda at Eupri 350-1, Palgeum-myeon, Sinan County. Its map button supplies WGS84 `[126.142576273544, 34.7816636540783]`. The 1 March 2026 photos show the standing pagoda inside the fence and give two views from the public approach. The GLB has its base center at Y=0 with local +Z toward the modeled approach. The register pin is provisional for placement until the footing center, grade and true face bearing are independently checked. The fence, loose stones around the footing and landscaping are outside the model. [KHS register](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113600710000) [2026 photographs](https://sajin365.net/3427)

The Academy reports an overall height of 3.4 m. The model applies that figure from grade to the surviving crown. The measurement endpoints are unspecified in the source. Model estimates include a 1.80 m footing span, a 1.59 m cap span, eave spans of 1.13, 1.03 and 0.89 m, 14 mm support course rises and 21 to 33 mm eave corner lifts. [Academy construction account](https://encykorea.aks.ac.kr/Article/E0033171)

## Blender verification

- The [approach render](sinan-eupri-pagoda-courtyard.jpg) was compared with the KHS image and the March 2026 views. The broad cap above a single tall plinth, tall first body and abrupt reduction to the two short upper bodies reproduce the major profile. Thick roof stones and the low broken crown distinguish this stack. The photographs show rougher edges, more irregular footing joints and mottled stone.
- The [low oblique render](sinan-eupri-pagoda-soffits.jpg) shows the stepped undersides and lifted eave corners. KHS describes four underside courses and the Academy describes three. The photos establish the stepped profile but leave the exact count unresolved. The model uses the KHS count provisionally. A close underside view or measured section would resolve the counting convention and the exact edge profiles.

Blender 5.3 reimported the final GLB and checked centered grade bounds, 12 eave spans and 48 soffit widths. The focused validator passed with 254,720 bytes, 3,472 triangles, one draw call, zero embedded textures and zero warnings. Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_sinan_eupri_pagoda.py -- --review`.

## Next regional revision

Queue Buan Naesosa for the next regional round. The Academy describes drip grooves below the eroded eaves. Its cited 2007 study distinguishes grooves cut separately into the underside from grooves connected to the roof-stone supports. The 2024 courtyard and return views leave the corner transitions unclear. Use the full study, a scaled underside drawing or a dated close-up to establish Buan's corner profile before editing the modeled 12 mm groove. Verify the overall profile and the groove in a low oblique render or geometry check. Preserve the existing 3.46 m height, 1.43 m footing, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Existing Buan audit](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy account](https://encykorea.aks.ac.kr/Article/E0012490) [2024 return views](https://dapsa.kr/blog/?p=127000)
