# Semadae Pavilion, Osan

## Inventory and site

The worktree started clean at `2905fbda` after the Hongseong Gosansa asset commit. Both tier-two candidates, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had committed GLBs, manifests and generators. An inventory of hero GLBs, manifests, generators, audits and runtime landmark metadata found no Semadae or other Osan regional landmark. The live main, regional, regional batch and local asset branch trees showed no Osan asset path. The wishlist and matching issue search showed no Semadae claim. The only open PR covers Busan Beomeosa, and Cheomseongdae has a separate worktree. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The asset represents the restored pavilion on the Doksanseong summit above Bojeoksa in Jigok-dong. Korea Tourism Organization describes the approach from the east gate past Bojeoksa and dates the restoration to 1957. The Korea Heritage Service records full dismantling and repair in 2004-2005 and further repair in 2015. The model covers the pavilion and its immediate stone-edged pad. [KTO approach, published May 2022](https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=85f34942-0f71-4a42-b677-5515c7f71970) [KHS heritage and repair record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1333101400000&ctptUid=13898859674762300761)

OpenStreetMap contributors map the pavilion separately from the fortress point. The four corners of way 1189067065, last edited February 2024, average to WGS84 **[127.01944465, 37.18332583]** in longitude/latitude order. Converted to local meters, its mapped long and short sides are about 8.73 m and 4.88 m. The long edge runs about 88.4 degrees true, giving candidate face normals of 178.4 and 358.4 degrees. The polygon does not say which building edge it follows or identify the plaque face. Model +Z faces the close plaque view. Matching that view to a georeferenced image and verifying pad center and grade remain placement checks. The asset remains unplaced. [OSM pavilion outline](https://www.openstreetmap.org/way/1189067065) [OSM data attribution and license](https://www.openstreetmap.org/copyright)

## Form and dimensions

| Feature | Published or visible evidence | Model |
| --- | --- | --- |
| Roof | The Osan cultural study describes a hip-and-gable roof and includes 1977 front and side images and a 1979 elevation. The 2023 foundation oblique shows swept eaves and an upper end gable above the lower hip. | Tiled slopes with upturned corners, a shallow ridge sag, an end gable above each hip and exposed rafter tails. Estimated exported envelope 10.23 x 5.66 x 6.53 m in X/Y/Z. |
| Columns, pad and brackets | KTO gives three front bays and two side bays. The 2023 city contributor front view shows four red posts, individually exposed stone feet, and a stone-edged earthen pad. Painted arms project below the eaves at the posts and between them. | Estimated 7.24 x 3.88 m outer post grid and 0.23 m pad height. Separate polygonal footings, round shafts, framed projecting arms and layered painted backing beams. |
| Inside the pavilion | The close front photo shows a low timber sitting platform with an open baluster rail visible through the center bay. The perimeter stays open. | A low freestanding platform and rear rail occupy the central opening below the sightline through the bays. Furniture geometry and placement are approximate. |

The reviewed text establishes the bay counts and roof type. The only numerical plan dimensions above come from the mapped outline or the Blender estimates. The street-facing paint banding is simplified. Joinery, roof ornaments, actual pad grade, roof and stone profiles, and the hidden faces of the sitting platform remain uncertain. Plaque lettering is omitted. The 2023 dates refer to publication. Camera positions and exact capture dates are unknown. Photos and drawings served as visual references for original geometry and colors. [2016 Osan cultural study, pp. 46-48](https://memory.library.kr/files/original/e6732422a503645a01929ecce1ffc001.pdf#page=46) [Osan city contributor front view, June 2023](https://www.welfarehello.com/community/hometownNews/809c4384-6d51-4932-b38c-fd21d7a5460a) [Gyeonggi Cultural Foundation oblique, November 2023](https://ggc.ggcf.kr/p/654ad78777e5f81f54e4a703)

## Blender verification

- The [front render](osan-semadae-approach.jpg) shows the broad swept roof over three open front bays, the individual stone feet, low pad and freestanding sitting platform. Rays through the reimported GLB hit all four front shafts and cleared all three front bays at 1.65 m.
- The [oblique render](osan-semadae-oblique.jpg) shows the upper gable, lower hip, lifted corner and brackets on the return. Rays found all three short-side post positions, a rise of over 0.11 m near the ridge end and more than 0.26 m near the front eave corner. Offset rays hit the stone feet clear of the shafts, and upward rays hit projecting brackets forward of each front post.

The cameras approximate the public views. Both renders use the reimported GLB. The focused validator passed with 1,455,012 bytes, 24,338 triangles, one draw call, zero textures, and zero warnings. The GLB is in meters with +Y up and base at Y=0.

Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_osan_semadae.py -- --review` with repository npm dependencies installed.

## Next regional revision

Queue the Eupri Three-story Stone Pagoda in Sinan for the next revision, carrying forward the Hongseong handoff. The current mesh uses four underside courses per roof, following the KHS description. The Academy describes three. Use the recorded approach sequence and seek a low view or measured section that distinguishes the eave lip from the bearing courses. Revise only a tier with observable evidence, and verify its underside and the overall silhouette in Blender. Preserve the 3.40 m height, 254,720-byte and 3,472-triangle ceilings, one draw call, zero textures and unplaced status. [Sinan baseline](sinan-eupri-pagoda.md) [KHS register](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113600710000) [Academy construction description](https://encykorea.aks.ac.kr/Article/E0033171)
