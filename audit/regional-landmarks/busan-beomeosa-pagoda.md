# Three-story Stone Pagoda of Beomeosa Temple, Busan

Treasure No. 250 stands in the courtyard in front of Daeungjeon, at 250 Beomeosa-ro, Geumjeong-gu. The standalone model represents the pagoda as seen from the courtyard after the 2010 restoration. The halls, stone posts and low timber barriers visible in the 2018 archive view provide site context and are outside this mesh. [Korea Heritage Service designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122102500000) [2018 south elevation](https://www.heritage.go.kr/unisearch/images/treasure/2021070615203600.jpg)

## Baseline and duplicate check

At local head `eb4e5302`, Beomeosa pagoda was the only regional contribution absent from the published regional head `3dedf653`. The local hero models and manifests and the tracked local-assets inventory contained one standalone pagoda, the pending contribution. The existing `palace-kr-beomeosa.glb` is the placed temple complex. An earlier reimport sampled the approximate courtyard window on a 5-by-5 grid of downward rays at 1 m intervals and found no complex geometry at the sampled points. Clearance still depends on confirming the pagoda's position and bearing. The open asset wishlist had no claims in its comments. Cheomseongdae is covered by PR #71. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Cheomseongdae PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Published evidence

| Feature | Source-backed detail |
| --- | --- |
| Height | Jo Won-yeong reports 4 m in *Hangdo Busan* 19, p. 167. The article describes the earlier configuration and does not specify measurement endpoints. A post-restoration ground-to-tip measurement is still needed. |
| Base | Geumjeong District records removal of the extra lowest tier and granite railing by 2010. The August 2011 base close-up and rear view and the 2018 south elevation show a low lower tier, a broad cap and a tall upper tier. |
| Carving | The municipal sources document three ansang recesses per lower face and one large ansang per upper face. The body stones have corner pilasters. |
| Eaves and crown | Three shrinking stories with four underside courses per roof, thin eaves with raised corners, and a surviving inverted finial base supporting a later jewel. |

[Municipal history article, pp. 167-169](https://busandabom.net/data/history/ebook/hangdobusan_19_5_jowonyeong.pdf#page=10) [2015 Geumjeong District white paper, cultural heritage section](https://www.geumjeong.go.kr/download/tong/2015_tong/5-1.pdf#page=3) [Geumjeong architectural description](https://www.geumjeong.go.kr/tour/index.geumj?menuCd=DOM_000000412001002000) [August 2011 courtyard photographs](https://dapsa.kr/blog/?p=34090) [2018 south elevation](https://www.heritage.go.kr/unisearch/images/treasure/2021070615203600.jpg)

The designation page's map link gives WGS84 [129.068414124906, 35.2840296177467] in longitude, latitude order. The manifest retains its six-decimal rounding as a provisional locator. Geumjeong District's August 2026 public inventory lists [129.0676164, 35.28304107], about 132 m away. The discrepancy requires a georeferenced courtyard view or surveyed control before deriving the base center or bearing. [Korea Heritage Service designation map link](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122102500000) [Geumjeong District public heritage inventory](https://www.data.go.kr/data/15133699/fileData.do)

## Model estimates

The pending baseline included an extra floor-level platform below the carved lower course. The revised Blender geometry removes that tier and uses a shallow lower course with one broad cap, as seen in the post-restoration views. The lower cap crest is about 0.50 m high and its maximum width is 2.36 m. The first body is 0.65 m tall and approximately 0.84 m wide. The eaves span approximately 1.37, 1.17 and 0.91 m. The mesh retains the 4 m nominal overall scale from the earlier published dimension. The individual widths and heights are visual estimates. Exact scale after restoration, recess depths, corner rise, crown profile, stone joints, plan squareness and color remain uncertain. Procedural vertex colors approximate the mottled stone seen in the 2018 view. All geometry and color are original, with photographs used for visual review only.

## Verification and placement

- Reimported the revision into Blender 5.3 and compared renders from the same illustrative south and oblique cameras as the pending baseline. The revision has one broad ledge below the tall upper base and a shallower ground course. The 2011 rear photo checks the base silhouette from the opposite side. The camera poses are approximate. A low-light preview was also inspected.
- Twenty-eight horizontal rays through the reimported GLB sampled the carved recesses, intervening solid stone and lower cap on all four sides. All sampled depths matched the authored profile within 4 mm.
- The focused asset validator reported 20,675 triangles, one draw call, 745 KiB, zero warnings, and a 2.36 x 4.00 x 2.36 m bounding box. The texture-free export uses meters, +Y up, and a centered ground origin at Y=0. Local +Z faces the illustrative south side.
- The asset remains unplaced. Resolve the locator discrepancy and confirm the foundation center, true bearing, courtyard grade, current barriers and clearance from the temple complex before runtime placement.
