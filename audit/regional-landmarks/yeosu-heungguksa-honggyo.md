# Heungguksa Arched Bridge, Yeosu

The round began on the clean regional worktree at `76b8148a` after Namhae Boriam. Both tier-two sites, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already have committed GLBs and manifests. The hero inventory, live art and main trees, open wishlist and regional PR showed no Heungguksa bridge or Yeosu hero assignment. The open regional PR covers Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The KHS designation locates the bridge in Jungheung-dong at the temple entrance, at a provisional WGS84 **[127.696946810684, 34.8227440617598]**. A geotagged 2015 creek-side photograph was taken about 19 m from that pin, within the immediate bridge vicinity. Its camera heading provides a viewing direction, with insufficient evidence to derive the deck azimuth. The city's tourism locator is about 350 m away toward the temple precinct. Keep the bridge unplaced until map evidence establishes the crossing center, absolute bearing and both landing elevations. The model has local X along the deck, local +Z toward the rendered creek elevation, and Y=0 below the deck at the arch springing. Channel bed, natural rock and paths are outside the mesh. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123605630000) [Geotagged creek view](https://commons.wikimedia.org/wiki/File:여수_흥국사_홍교.JPG) [City tourism listing](https://www.yeosu.go.kr/tour/travel/mt_temple?idx=266&mode=view)

| Feature | Published evidence | Model interpretation |
| --- | --- | --- |
| Length and opening | Yeosu City reports 40 m overall, 5.5 m high, 11.3 m across the opening and 3.45 m across the interior barrel. KHS's sign labels 11.3 m as width. | The opening and barrel use the city's explicit dimension labels. The export measures 40 x 5.50 x 6.09 m in glTF axes, where 6.09 m includes the flared coping. The modeled clear crown is 4.94 m. The deck profile, bank cuts and flare are estimated. |
| Arch bond | Yeosu City and KHS record 86 fitted granite stones. The city underside photo shows transverse courses and staggered longitudinal joints. | 86 visible granite pieces across 29 modeled courses. The number and widths of courses, exact joint pattern and 0.48 m radial ring thickness are estimates. |
| Crown and wings | City views show a projecting centerpiece under each fascia at the crown, rubble wings, earth deck and low coping. The KHS sign identifies the projections as dragon heads and documents repairs after the 1981 flood in 1982. | Crown blocks project approximately 0.42 m beyond the dressed fascia and carry a simplified silhouette. Small carved faces, individual rubble joints, localized curvature and wing contacts need closer measurements. |

[Yeosu City construction description and photo gallery](https://www.yeosu.go.kr/tour/travel/mt_temple?idx=266&mode=view) [KHS 2020 interpretation and photos](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1123605630000&ccgbGbtype=IND&ccgbGbtypeNo=1)

## Blender verification

- The [full elevation](yeosu-heungguksa-honggyo-elevation.jpg) shows one broad opening below a shallow deck crest and long rubble wings. Compare the city gallery's eighth image for the opening and the seventh for the crest. The source views obscure much of the wings behind vegetation and grade. The model exposes those contacts for review.
- The [low oblique](yeosu-heungguksa-honggyo-barrel.jpg) shows the barrel joints, dressed arch ring and projecting crown piece. Compare the third, fourth and sixth gallery photos. The soft rubble outlines and vertex colors are original model geometry and materials.
- Blender reimport checked 40 m length, 5.50 m maximum height and zero footing datum. Five cross-stream rays cleared the modeled opening, and three upward rays verified the clear crown across the barrel. Paired probes verified projection relative to the adjacent arch face on both sides and checked the wing flare. The focused validator passed at **1,468,376 bytes, 21,480 triangles, one draw call and zero textures**, with zero warnings.

Rebuild and generate review views with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_yeosu_heungguksa_honggyo.py -- --review`.

## Next regional revision

Queue **Neungpagyo Bridge at Geonbongsa, Goseong** for a voussoir joint-spacing review. Its generator divides the arch into equal angles, while the Academy describes smaller stones toward the crown. Compare the published east elevation from the repair documentation with the KHS creek photos to establish whether the visible angular spacings narrow toward the crown and reconcile the repair numbering with the existing 29-piece interpretation. Use matched full elevation and low soffit views to check the silhouette and joints. Preserve the existing 14.3 x 5.4 x 3 m bounds, 249,872-byte and 3,508-triangle ceilings, one draw call, zero textures and unplaced status. [Goseong baseline](goseong-geonbongsa-neungpagyo.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0067046) [East repair elevation and photographs](https://kwnews.co.kr/article/202503270057784) [National repair record](https://portal.nrich.go.kr/kor/inventoryUsrView.do?m_number=723&menuIdx=597)
