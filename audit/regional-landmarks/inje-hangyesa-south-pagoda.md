# South Three-story Stone Pagoda at Hangyesa Temple Site, Inje

The worktree started clean at `1071f2b6`, after the Hwacheon asset commit `7a91dc12`. Tier two was checked in order. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both had committed GLBs, manifests and generators. Local hero, manifest, generator and placement inventory and the current main and art branch trees had no Hangyesa asset or Inje hero. Wishlist #63 had no assignees or comments, English and Korean issue and PR searches found no Hangyesa claim, and the only open PR was for Busan Beomeosa. Cheomseongdae has a separate branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Installed site and scale

The Korea Heritage Service identifies this as the pagoda in front of the main hall foundations at the Jangsudae site, Han'gye-ri 90-4. The Academy documents its return during the 1985 restoration and describes the north pagoda as a separate monument about 50 m away. The Korea National Park Service landscape inventory gives a provisional WGS84 locator of **[128.3411, 38.1207]** in longitude/latitude order. Its precision is insufficient for footing placement. Use the path outside the fenced enclosure shown by gallery images 2 and 4 as the visual approach. Local +Z faces one pedestal face. The survey archive labels south and southwest views, but the gallery views have no stated capture dates or bearings. Confirm the center, grade and true azimuth on georeferenced survey control before runtime placement. [KHS history and gallery](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123212750000&ctptUid=13898859671986200523) [Academy record](https://encykorea.aks.ac.kr/Article/E0060986) [Park Service inventory mirror](https://gmg.purpleo.co.kr/article/1876) [2020 survey photo archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13983502677453515974&ctptNo=1123212750000&ctptUid=13898859671986200523)

| Feature | Published evidence | Blender model |
| --- | --- | --- |
| Size | The Academy gives 3.32 m overall. KHS catalogs a height of 3320 and a plan depth of 2280 without explicit units or measurement endpoints. | 3.32 m high with a 2.28 m plan depth, interpreting the KHS entries as millimeters. The 2.28 m perpendicular width is a square-plan estimate. |
| Silhouette | Gallery images 2, 4 and 5 show two pedestal tiers, a taller first body, two short upper bodies, three successively narrower roof stones and the small rounded restored finial. The Park Service culture inventory describes the finial as about 0.20 m across. | Estimated roof spans of 1.14, 0.97 and 0.87 m, with restrained corner lift and a 0.214 m finial. The individual elevations and profiles are visual estimates. |
| Construction | KHS and the Academy record five soffit courses under the first and second roofs and four under the third. The Academy also records three shallow blind arches per lower pedestal face and corner and center pilasters above. | Course heights, tread widths, arch depths and pilaster projections are estimates. The lower arches recess into the mesh. Stone assembly joints, chipped corners and lichen are simplified. |

The photographs served as visual references for original geometry and vertex colors. The north pagoda, fence, signage and terrain are outside this asset. KHS catalogs measured CAD elevations and underside drawings that could refine the estimated profiles and joint layout. [Park Service culture inventory](https://gmt.purpleo.co.kr/article/39) [KHS drawing catalog](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748268380900611&ctptNo=1123212750000&ctptUid=13898859671986200523&nation=&stakeholdersSes=)

## Blender verification

- The [approach render](inje-hangyesa-south-pagoda-approach.jpg) checks the broad two-tier pedestal, narrowing roof stack and restored rounded finial against gallery views 2 and 4.
- The [low oblique render](inje-hangyesa-south-pagoda-soffits.jpg) checks the shallow roof profile, turned-up corners and step sequence against the gallery and the KHS construction description. Blender reimport sampled 56 soffit faces, 12 eave spans and 20 points across the recessed arches and the intervening stone. It also checked the centered envelope and ground contact.
- The focused GLB and single-manifest checks passed with zero errors or warnings. The unplaced GLB is 760,796 bytes, 14,668 triangles, one draw call and zero textures.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_inje_hangyesa_south_pagoda.py -- --review`.

## Next regional revision

Queue the Taebaek Bonjeoksa pagoda for the next revision, carrying forward the Hwacheon handoff. Compare measured drawing 3-38 (page 127) and section 3-41 (page 129) with an elevated view of the installed third roof. Revise the closed cap if both establish an exposed finial socket. Check any supported recess from above and verify the hill-backed approach silhouette. Preserve the 2.97 m height, 358,632-byte and 6,796-triangle ceilings, one draw call, zero textures and unplaced status. [Hwacheon handoff](hwacheon-gyeseongri-lantern.md#next-regional-revision) [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
