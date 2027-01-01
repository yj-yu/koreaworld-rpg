# Historic Palmido Lighthouse, Incheon

## Selection and site

The worktree was clean at `6aa02d38` after Cheongju Yongdusa. The tier-two queue already had committed GLBs, manifests and generators for Jecheon Hanbyeongnu and Namwon Gwanghallu. The hero inventory, manifests, generators, placement registry and active art branch trees showed no Palmido model or Incheon hero entry. The open issue list showed no Palmido claim, wishlist #63 had no assignees or comments, and open PR #73 covers Busan Beomeosa. Cheomseongdae has a dedicated branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional asset PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The KHS record locates the preserved 1903 tower at Palmi-ro 28, with a heritage map pin at **[126.510835975616, 37.358272056926]** (WGS84 lon/lat). The maritime office and 2023 photograph distinguish it from the adjacent 2003 tower. This asset covers the historic tower, attached stone entrance stairs and lantern exterior. The yard, adjoining wall, modern tower, plaques and interior are outside the model scope. Model +Z faces the stairs, +Y is up, and the ground-level origin is under the shaft center. Placement remains pending an independent shaft-center position, entrance compass bearing, wall junction and ground grade check. [KHS designation and map pin](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1332305570000) [Maritime office](https://incheon.mof.go.kr/ko/page.do?menuIdx=1755) [2023 approach showing both towers](https://www.segye.com/newsView/20230926517731)

## Dimensions and construction

| Feature | Published or observed evidence | Model interpretation and estimates |
| --- | --- | --- |
| Overall scale | The Academy of Korean Studies and maritime office give 7.9 m. The Academy gives a circular plan of 4.67 m diameter. The maritime office and the lighthouse museum nomination give 2 m diameter, with an unclear measurement section relative to the Academy figure. | Uses 7.90 m at the cap. The vane raises the modeled extent to 8.49 m. The model takes 4.67 m as the gallery span and uses an estimated 3.54 m nominal shaft and 2.17 m glazing diameter. These assignments are provisional pending a dimensioned section. |
| Shaft and gallery | The published obliques show a white circular shaft widening abruptly at two stone bands below the balcony, with slender vertical pickets around the gallery. | The ring profiles, picket count and spacing, and simple dark opaque glazing are visual approximations. |
| Entry | The Academy records a stone entrance. The 2023 approach shows staggered granite jamb blocks, a curved lintel and a short stair with solid sloped cheeks. | Individual blocks surround a recessed boarded door. The photographed door is shown open, while the model represents it closed. Stair count and rise, block sizes and the door position in the recess are estimates. |
| Lantern | The 2022 oblique shows a ring of dark panes below the shallow projecting cap and its slender weather vane. | Mullion layout and vane are simplified. The workings of the lantern are outside the model scope. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0076940) [Incheon maritime office dimensions](https://incheon.mof.go.kr/ko/page.do?menuIdx=1755) [National Lighthouse Museum nomination with IALA](https://heritage.iala.int/lighthouses/palmido-lighthouse/) [2022 oblique](https://www.fnnews.com/news/202209150845514952) [2023 entry-side approach](https://www.segye.com/newsView/20230926517731)

## Blender verification

- The [full tower approach](incheon-palmido-old-lighthouse-tower-approach.jpg) compares with the low 2022 and 2023 obliques. The stepped gallery flares beyond the shaft, with the railing visible against the smaller lantern drum and the shallow cap. The model simplifies the stone joints and surface wear.
- The [entry oblique](incheon-palmido-old-lighthouse-entry-oblique.jpg) shows the arrangement of the 2023 entry photo from the opposite side of the opening. The staggered jambs project around a recessed door beneath a curved lintel, with the stair between sloped cheeks. The actual stair grade and masonry profiles require closer evidence.
- Blender reimported the GLB and checked minimum and maximum height, the shaft face, gallery rim and lantern cap. Ray probes checked both projecting jambs, the recessed door, the lintel, a picket and the adjacent open gap, plus the height of each modeled tread.

The focused asset check passed with **287,100 bytes, 6,881 triangles, one draw call and zero textures**. GLB bounds are **4.67 x 8.49 x 5.65 m**, with base Y=0. All surfaces use original geometry and vertex colors. Photographs served as visual references. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_incheon_palmido_old_lighthouse.py -- --review`.

## Next regional revision

Queue the Buan Naesosa pagoda, following the Cheongju handoff. Compare the same eave corners in the dated front, side and rear views before changing localized edge losses. Then compare a matching full courtyard view and a low view of the affected roof. The water-break groove remains approximate pending a closer Naesosa-specific underside view. Preserve the 3.46 m height, 1.43 m pedestal span and the existing ceiling of 442,820 bytes, 8,588 triangles, one draw call and zero textures. Keep the asset unplaced pending its site checks. [Buan baseline](buan-naesosa-pagoda.md) [Reference approaches](https://dapsa.kr/blog/?p=127000)
