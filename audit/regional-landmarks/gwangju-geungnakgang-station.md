# Geungnakgang Station House, Gwangju

The regional worktree was clean at `360c1c7e` after the committed Hambaek Station round in Jeongseon. Jecheon Hanbyeongnu and Namwon Gwanghallu, in tier-two order, already had committed GLBs, manifests and Blender generators. Searches for Geungnakgang and 극락강역 found no matching local hero, manifest, generator, placement entry or open issue. The main and regional art inventories showed no matching contribution. Wishlist #63 lists small railway stations and had no assignees or comments. The open regional batch PR concerned Busan Beomeosa, and Cheomseongdae had its own branch and worktree. Gwangju already has a regional hero contribution. This round adds its first Geungnakgang Station house. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Present site and bearing

Korail and the municipal feature identify the station at 310-23 Mongnyeon-ro, Singa-dong, Gwangsan-gu. The Gwangju cultural archive gives parcel Singa-dong 212-2 and a locator of [126.83028609, 35.17617398]. The rail-side view shows the crossing leading straight to the left-hand porch. The street panorama shows a door opposite the porch at the same end of the building. [Korail station guide](https://www.korail.com/ticket/train/stationGuide/station/view?stationSeq=10279715) [Municipal feature](https://news.jeonnam-gwangju.go.kr/gallery.es?act=view&bid=0009&list_no=4568&mid=a50101000000) [Gwangju cultural archive](https://dh.aks.ac.kr/~gwangju/wiki/index.php/제작기록:3d-극락강역) [Street panorama R06](https://dh.aks.ac.kr/~gwangju/asset/2023/ref/12_R06.jpg)

The provisional longitude/latitude origin [126.82999082, 35.17598021] is the locally projected centroid of OSM station way 583290437, version 8. It is roughly 34 m southwest of the archive locator. The way's rear edge, from nodes 7769360301 to 5576531936, runs approximately 54 degrees true toward the northeast. The nearby track and platform are southeast of the building, giving a provisional outward bearing of 144 degrees true for local +Z. The approximately 159 sq m mapped outline exceeds the reported building area. Verify the wall footprint, footing center, true bearing and grade with a georeferenced overhead or survey before placing the asset. The GLB origin is at the center of the nominal wall rectangle on Y=0. [OSM station way](https://www.openstreetmap.org/way/583290437) [OSM platform outline](https://www.openstreetmap.org/way/583290436) [OSM contributors and ODbL](https://www.openstreetmap.org/copyright)

## Dimensions and construction

| Feature | Published evidence | Modeling estimate |
| --- | --- | --- |
| Station walls | The Gwangju cultural archive lists one story, block construction, a slate roof and 79.33 sq m of gross floor and building area. It gives no heights. | A 16.80 x 4.90 m rectangle with a 4.30 x 0.68 m recess yields 79.40 sq m. Wall height, thickness and opening locations are estimates. |
| Roof silhouette | The 2022 published trackside view and archive photograph 01 show a long low ridge, narrow pale fascia, lower full-length lean-to and an offset ridge sign. | The main roof rises to 4.10 m before flashing. The lower fascia top is about 2.66 m. Roof rib pitch, glazing and paint colors are visually estimated. |
| Platform entrance | Archive panorama R03 shows two yellow posts ahead of the double door. The 2022 view places the porch at the left end as seen across the tracks. | Two 105 mm posts on the shallow porch slab stand 3.55 m apart. The door and its side return are recessed behind them. |

The generator uses original meshes and plain materials. The source photographs were consulted visually. The exterior includes a blank proxy for the ridge sign and simplified street-side openings. Murals, lettering, interior, tracks and freestanding objects are outside the model scope. [Gwangju cultural archive dimensional entry](https://dh.aks.ac.kr/~gwangju/wiki/index.php/제작기록:3d-극락강역) [Gwangju Dream, February 2022](https://www.gjdream.com/news/articleView.html?idxno=613002) [Archive trackside photo 01](https://dh.aks.ac.kr/~gwangju/asset/2023/ref/12_01.jpg) [Archive porch panorama R03](https://dh.aks.ac.kr/~gwangju/asset/2023/ref/12_R03.jpg)

## Blender verification

- The [platform render](gwangju-geungnakgang-station-platform.jpg) shows the two separate roof lines, offset sign and left-end porch in the same order as the February 2022 platform photograph. The camera approximates the approach. The archive photos are associated with the 2023 record and have no listed capture dates.
- The [porch oblique](gwangju-geungnakgang-station-porch.jpg) shows the two posts standing forward of the inset double door and the returned wall at the office end. On the GLB reimport, six downward rays confirmed the main ridge and lean-to heights at three stations each. Four horizontal rays confirmed both posts, inset glazing and the adjacent office wall.
- The focused validator passed with 242,688 bytes, 3,374 triangles, six draw calls, zero textures and zero warnings. The Y-up envelope is 17.67 x 4.59 x 6.90 m with a Y=0 footing.

Reproduce with `PYTHONDONTWRITEBYTECODE=1 blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gwangju_geungnakgang_station.py -- --review`.

## Next regional revision

Keep Taebaek's Bonjeoksa Three-story Stone Pagoda in the next revision slot. The May 2017 field visit establishes a first-roof drip groove. The 2023 survey catalogue indexes the comparison detail on p. 85, the underside plan on p. 121 and the section on p. 123. The public catalogue supplied the index in this round. Obtain the sheets or an equivalent low oblique to establish groove width, depth and corner returns before cutting the stone. Recheck the hill-backed silhouette and use a focused underside view. Preserve the finial socket, 2.97 m modeled height, unplaced status and ceiling of 341,164 bytes, 6,332 triangles, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 field account](https://12977705.tistory.com/8725416) [2023 measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
