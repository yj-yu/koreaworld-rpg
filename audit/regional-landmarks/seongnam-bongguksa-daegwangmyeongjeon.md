# Daegwangmyeongjeon Hall of Bongguksa Temple, Seongnam

## Selection and site

The worktree was clean at `835f7f0e` after the Goseong Jabangnu round. In queue order, Jecheon Hanbyeongnu and Namwon Gwanghallu both had committed GLBs, manifests and generators. Seongnam had no regional hero match in the local hero and manifest inventories or the live main, regional and regional batch branch trees. Wishlist #63 had zero comments and assignees. The open asset PR concerned Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan Beomeosa PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Seongnam lists the hall at Bongguksa, 79 Taepyeong-ro, Sujeong-gu. The courtyard photograph identifies it behind the stone pagoda, between neighboring halls. The named OpenStreetMap node gives the provisional WGS84 origin **[127.1350230, 37.4508221]**, longitude first. The Academy describes the entrance as south-facing. GLB local +Z faces the courtyard, +Y points up, and Y=0 is the center of the modeled platform base. The site remains unplaced pending a georeferenced platform center, exact true bearing and confirmation of grade at the platform and stairs. [Seongnam heritage inventory](https://www.seongnam.go.kr/tour/tu030400) [OpenStreetMap contributors, locator node](https://www.openstreetmap.org/node/5110687021) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0023812)

## Dimensions and construction

| Feature | Published or visible evidence | Model estimate and limitations |
| --- | --- | --- |
| Hall and platform | The Academy describes three bays on the front and side, four front posts and two flights of seven to eight steps. The heritage oblique shows exposed stonework and high rounded post bases. | Estimated 9.00 x 6.90 m post grid and 1.52 m platform height. The centered and right-hand stairs use eight and seven risers. Grade, platform extent and masonry coursing are approximate. |
| Roof | Seongnam identifies the large gabled roof. The dated courtyard photograph shows lifted ridge tips and eave corners. The Gyeonggi oblique exposes the full-height, vertically boarded gable and the deep front overhang. | The ridge and eave curves are visual estimates. The model uses a 0.46 m ridge rise and 0.29 m eave corner lift. The end ornaments, tile size and trim are simplified. |
| Front brackets and doors | The Academy describes two tiers of projecting column brackets, a four-leaf square lattice in each entrance bay and one side door. The oblique shows the projecting eave structure above three grouped lattice bays. | Two modeled bracket arms project at every front post. Bracket sections, lattice cells, painted fields and joinery are simplified. The plaque is blank. Side mural panels are represented as colored fields. |

The public survey catalogue lists measured elevations and sections. The displayed catalogue supplies no numeric dimensions for this model. All metric sizes above and the **11.62 x 8.61 x 11.96 m** exported bounds are model estimates. The asset covers the exterior and immediate platform. It omits courtyard statuary, surrounding buildings and interior fittings. Reference photographs were used for visual comparison. [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0023812) [Gyeonggi heritage gallery and oblique](https://gjicp.ggcf.kr/mediaObjects/240) [14 September 2017 courtyard photograph by Korearoadtour](https://commons.wikimedia.org/wiki/File:봉국사-대광명전-Bongguksa-Daegwangmyeongjeon-1.jpg) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12026000012073)

## Blender verification

- The [courtyard render](seongnam-bongguksa-daegwangmyeongjeon-courtyard.jpg) checks the raised ridge ends, wide roof against the shorter wall, three lattice groups and two stairs against the September 2017 approach. The reference view includes landscaping and neighboring structures.
- The [gable oblique](seongnam-bongguksa-daegwangmyeongjeon-gable-oblique.jpg) checks the boarded gable from ridge to eave, projecting front brackets and tall stone supports against the Gyeonggi gallery's front-left view. The reference has denser roof tiles and more elaborate painted brackets.
- Blender reimport probes verified the ground datum, ridge lift at both ends, both eaves, six points across the two boarded gables and distinct upper and lower bracket projections at all four front post centers.

The focused landmark validator passed with zero warnings at **650,088 bytes, 18,616 triangles, one draw call and zero textures**. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_seongnam_bongguksa_daegwangmyeongjeon.py -- --review` and `npm run assets:check -- --file public/models/heroes/seongnam-bongguksa-daegwangmyeongjeon.glb --kind landmark`.

## Next regional revision

Carry forward the queued **Naesosa Three-story Stone Pagoda in Buan**. The Academy documents a drip groove, and the current generator estimates a 12 mm recess. Use an unobstructed underside corner view or a measured section to establish depth and corner continuity before changing geometry. If the evidence supports an edit, compare matched courtyard and low oblique renders and probe the groove against the adjacent soffit. Preserve the 3.46 m height, 1.43 m pedestal width, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline and rim revision](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0012490) [January 2024 photographs](https://dapsa.kr/blog/?p=127000) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046)
