# Dongchundang Hall in Hoedeok, Daejeon

## Selection and site

The worktree was clean at `728b4809`, following the Incheon Palmido asset round. Checked in tier-two order, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu both had committed hero GLBs, manifests and generators. The local hero, manifest, generator and placement inventories had no Dongchundang match or Daejeon hero contribution. The live regional tree and GitHub issue searches for Dongchundang and 동춘당 showed no competing work. Wishlist #63 had no assignee or comments, and the only open PR covered Busan Beomeosa. Cheomseongdae has a dedicated branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

KHS identifies the listed hall at **[127.441416, 36.364856]** (WGS84 lon/lat), at 80 Dongchundang-ro in Songchon-dong, Daedeok-gu. The courtyard photos separate the hall from the perimeter gate and the nearby head family's residence. The model covers the hall exterior, veranda and stone platform. The city identifies the front as south-facing. The GLB uses meters, +Y up, the base center at Y=0 and +Z toward the courtyard. The heritage locator is provisional until the hall-center position, exact compass bearing and contact grade can be checked independently on a map or survey. The asset is unplaced. [KHS heritage locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122502090000) [Daejeon city site account, 2014](https://www.daejeon.go.kr/drh/drhStoryDaejeonView.do?boardId=blog_0001&boardSeq=1624&menuSeq=4180&ntatcSeq=1031894&pageIndex=140)

## Evidence and dimensions

| Feature | Documented or observed | Model dimensions and interpretation |
| --- | --- | --- |
| Post layout | KHS documents three front bays and two depth bays. Its published plan labels several square posts 240 x 240 mm. The Academy describes square columns directly supporting round purlins in a plain timber frame. | Nominal 0.24 m square posts use the published callout. Estimated 7.32 x 4.84 m post-center spans use plan and photo proportions. |
| Roof silhouette | The KHS front and opposing obliques show a single raised and slightly sagged ridge, upper end gables, lower hips and broadly upturned eaves. | The estimated GLB envelope is 9.99 x 5.39 x 7.11 m in X/Y/Z. Roof curvature, individual tile courses and ridge ornaments are simplified. |
| Split under the deck | The plan puts the ondol room in the two left cells and the raised timber hall in the four right cells. The front photographs show solid fill at the left and light between the separate stone footings on the right. | The modeled deck is about 0.79 m above the base. Plinth, steps, lattice spacing and closed panel positions are estimated. |
| Low smoke outlet | KHS describes a smoke opening at footing height in the ondol side wall. The Korean Local Culture portal locates the small opening below the west window. | A recessed west opening is modeled with an estimated 0.22 m width, 0.14 m height and 0.08 m reveal. Its section and exact offset require close survey evidence. |

[KHS digital record and plan](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1122502090000&ctptUid=13898859668478200233) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0065464) [Korean Local Culture outlet description](https://ncms.nculture.org/house/story/6595)

## Blender verification

- The [courtyard render](daejeon-dongchundang-courtyard.jpg) matches the KHS front approach in the relative span of the ridge and eave, the lifted corners and the three front bays. The left plaster bay sits over the solid ondol base. The right two bays have timber lattice and an open undercroft between footings. The nameboard is represented by an unlettered block. [KHS front photo, date not stated](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1122502090000&type=O&sn=2&isDetail=true)
- The [west oblique render](daejeon-dongchundang-west-oblique.jpg) exposes the upper end gable over the lower hip and shows the low smoke outlet modeled beneath the west window. The oblique confirms the larger features, including the two windows and contrasting footing conditions. The published smoke-outlet description supplies the location for the small recess. [KHS west oblique, date not stated](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1122502090000&type=O&sn=4&isDetail=true) [Korean Local Culture outlet description](https://ncms.nculture.org/house/story/6595)
- Blender reimported the model and checked base and top height, main ridge rise and eave lift. Horizontal probes verified a solid front-left base, open space beneath both right-hand bays, and the setback of the smoke outlet from the surrounding west base.

The focused validator passed with **1,336,736 bytes, 17,368 triangles, one draw call and zero textures**. All surfaces use original Blender geometry and vertex colors. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_daejeon_dongchundang.py -- --review`.

## Next regional revision

Carry forward the Buan Naesosa pagoda revision from the Palmido handoff. Compare corresponding eave corners in the dated front, underside and rear views before adjusting localized edge losses. Validate the existing silhouette from the courtyard and the revised corner geometry in a low oblique. Preserve the 3.46 m height, 1.43 m pedestal span and existing ceiling of 442,820 bytes, 8,588 triangles, one draw call and zero textures. Keep the pagoda unplaced. [Palmido handoff](incheon-palmido-old-lighthouse.md#next-regional-revision) [Buan baseline](buan-naesosa-pagoda.md) [Dated reference approaches](https://dapsa.kr/blog/?p=127000)
