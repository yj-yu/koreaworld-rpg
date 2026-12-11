# Five-story Stone Pagoda at Gaesimsa Temple Site, Yecheon

The worktree was clean at `bfacb77a` after the Gangneung Sinboksa round. Both tier-two destinations, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had committed hero GLBs and manifests. The hero, manifest, generator, placement and tracked art branch inventories showed no Gaesimsa or Yecheon contribution. Wishlist #63 had no claims or assignees. The open regional PR covers Busan Beomeosa, and Cheomseongdae has its own branch. The selected scope is the standing pagoda in Nambon-ri, Yecheon-eup. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Published evidence and modeling decisions

| Feature | Published evidence | Model interpretation |
| --- | --- | --- |
| Scale | Korea Heritage Service lists granite, 4.38 m height and 2.58 m depth. The National Research Institute lists 4.33 m height and 2.15 m plinth width. | The export uses 4.38 m height and 2.58 m footing depth. The square footing width and the assignment of 2.15 m to the lower plinth body are estimates. |
| Silhouette | The county describes a two-level plinth, five diminishing stories and a surviving finial seat and bowl. The published south view shows the tall first story, broad plinth caps and short crown. | Estimated roof spans descend from 1.43 m to 0.93 m. The projected widths, story heights and shallow roof curves are reconstructed visually. |
| Construction | The county and Academy describe four eave bearing steps. The provincial oblique shows the steps under overhanging roofs and slightly lifted corners. | Every roof has four modeled steps and an estimated 33 mm of outer corner rise. Drain grooves, bell holes and local erosion are omitted. |
| Relief | The lower plinth has three arched zodiac fields on each face, the upper plinth has two guardians per face and the first story has a south door motif between two guardians. The Academy also identifies a separate lotus seat. | Reliefs and petals use shallow original profiles that approximate placement and bulk. Figure poses, individual attributes, inscriptions and carved detail remain simplified or omitted. |

[Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123700530000&ctptUid=13898859667262200131) [National Research Institute dimensions](https://portal.nrich.go.kr/kor/ksmUsrView.do?menuIdx=584&ksm_idx=3126) [Yecheon County](https://www.ycg.kr/open.content/tour/culture.history/national/national.treasure/?id=484) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0001683)

The asset excludes landscaping, the enclosure and approach surfaces. All references were used for visual and textual comparison. The mesh and granite vertex colors are original and the GLB embeds no source images.

## Comparison and verification

| View | Reference | Blender reimport result |
| --- | --- | --- |
| South approach | The south-facing door and guardian layout identify the face in the county-supplied photograph published by Newsis on 19 December 2025. Capture date and camera pose are unknown. | The [south render](yecheon-gaesimsa-pagoda-south.jpg) shows the two plinth levels, taller first story, five diminishing roofs and low bowl, with the door centered between the two figures. The model has straighter stone edges and simpler carving. [Newsis photograph](https://www.newsis.com/view/NISX20251219_0003447214) |
| Opposite oblique | The provincial photograph shows a first-story face without a door and reveals the roof undersides. Capture date and azimuth are unknown. The heritage portal has a second near-frontal view with a plain first-story face. | The [opposite oblique render](yecheon-gaesimsa-pagoda-oblique.jpg) shows the corner pilasters, roof overhang and tier taper. The exact reference camera was estimated visually. [Provincial record](https://www.gb.go.kr/Main/open_contents/section/archive/page.do?cmd=2&id=000057&mnu_uid=5109) [Heritage portal photograph](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021041209241002.jpg) |
| Eave detail | County and Academy descriptions agree on four bearing steps per roof. | The [low oblique detail](yecheon-gaesimsa-pagoda-roof-detail.jpg) exposes the ledges. Blender BVH checks on the reimported GLB hit each of the four underside step heights from below on all four faces of all five roofs, for 80 hits. |

Blender 5.3 reimport verified centered 2.58 x 4.38 x 2.58 m bounds and a base at glTF Y=0. The focused check passed with 538,496 bytes, 9,082 triangles, one draw call, zero textures and zero warnings.

## Site and placement

Yecheon County lists 200-3 Nambon-ri, Yecheon-eup. The heritage portal map pin is at provisional WGS84 longitude 128.4547744, latitude 36.6520043. The Academy identifies the door motif as south-facing. That face is local +Z in the GLB. Placement remains pending a georeferenced footing center and azimuth, grade check and clearance from the present public approach. [Heritage portal locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123700530000) [County address](https://www.ycg.kr/open.content/tour/culture.history/national/national.treasure/?id=484)

## Next regional revision

Queue the Buseoksa Stone Lantern in Yeongju. The Academy describes two arched panels on each face of the square base stone, which the current asset omits. Compare the Academy's lower assembly photographs to a close oblique render, then add relief only where the outline and position are clear. Verify two panels per face and the full lantern silhouette. Retain the 2.97 m height, 260,076-byte and 3,692-triangle envelope, one draw call and unplaced status. [Yeongju baseline](yeongju-buseoksa-stone-lantern.md) [Academy account and detail photographs](https://encykorea.aks.ac.kr/Article/E0024300)
