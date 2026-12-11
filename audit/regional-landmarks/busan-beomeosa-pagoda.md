# Three-story Stone Pagoda of Beomeosa Temple, Busan

Treasure No. 250 stands in the courtyard in front of Daeungjeon, at 250 Beomeosa-ro, Geumjeong-gu. The study covers the visible pagoda and the later stone platform beneath it. The south courtyard view shows the tall first body stone, compressed upper stories, thin turned-up roof corners and a much wider base. Neighboring halls, stone posts and courtyard barriers provide context for review. [Korea Heritage Service designation and 2018 south elevation photograph](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122102500000) [Korea Heritage Service site interpretation](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1122102500000&ccgbGbtype=IND&ccgbGbtypeNo=1&pageNo=1_5_0_0)

## Baseline and duplicate check

At `d40ae429`, all six regional manifests passed and their asset files matched published regional head `3dedf653`. No regional asset remained pending publication. The asset wishlist, open issues and PRs, local hero models and manifests, and tracked regional, main, Cheomseongdae and local-assets inventories showed no standalone pagoda or competing claim. The current local-assets tree also had only the existing Beomeosa temple complex under that name. PR #71 covers Cheomseongdae. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open contributions](https://github.com/yj-yu/koreaworld-rpg/pulls)

The existing `palace-kr-beomeosa.glb` is placed as a complex model. A Blender reimport and 5-by-5 grid of downward rays at 1 m intervals around the provisional pagoda pin hit no geometry in that GLB. This sampled the approximate courtyard window using the complex origin and zero rotation. It established the local blockout baseline and does not resolve the footprint, terrain or runtime clearance at placement precision.

## Published evidence

| Feature | Source-backed detail |
| --- | --- |
| Height | Jo Won-yeong reports 4 m for the pagoda in *Hangdo Busan* 19, p. 167. The model uses this nominal ground-to-tip height. The publication gives no measurement endpoints or precision. |
| Form | Two-tier base, three successively narrower body and roof stones, and a surviving crown. The second and third bodies shrink markedly relative to the first. |
| Carving | Three ansang recesses per lower-base face, one large ansang per upper-base face, and corner pilasters on the body stones. |
| Eaves | Four underside courses per roof stone, thin slabs, and turned-up upper corner lines above a level lower edge. |
| Repairs | The lower stone platform and surrounding railing were added during colonial-era repairs. The 2018 south archive image shows low timber barriers. The photographed barrier configuration is dated evidence. |

[Municipal history article, pp. 167-169](https://busandabom.net/data/history/ebook/hangdobusan_19_5_jowonyeong.pdf#page=10) [Korea Heritage Service interpretation](https://www.heritage.go.kr/heri/cul/culGuidePostDetail.do?ccbaCpno=1122102500000&ccgbGbtype=IND&ccgbGbtypeNo=1&pageNo=1_5_0_0) [2018 south archive image](https://www.heritage.go.kr/unisearch/images/treasure/2021070615203600.jpg)

The designation page's map link provides [129.068414124906, 35.2840296177467] in WGS84 longitude, latitude order. The manifest rounds this to six decimal places for a provisional locator. The published point alone cannot establish the exact center of the platform or its bearing. [Korea Heritage Service designation map link](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122102500000)

## Model estimates

The estimated platform is 2.36 m square and 0.36 m tall. The first body is 0.67 m tall and about 0.91 m wide. The first, second and third eaves span approximately 1.37, 1.17 and 0.91 m. These are authored proportions informed by the south view and published descriptions. The plan assumes square, centered courses. Recess depths, exact moldings, corner rise, crown profile and weathered gray color are estimates. The model simplifies individual joints, wear and asymmetry. The barrier, posts and halls lie outside the standalone mesh. All geometry and vertex colors are original. Archive images served as visual references only.

## Verification and placement

- Blender 5.3 reimport and inspection covered a south-facing comparison against the 2018 photo, an opposing oblique and a low-light preview. The south comparison used an approximate pose. The reviewed silhouette preserves the progression of the three eaves and the tall first body. The model is cleaner and more symmetrical than the photographed monument.
- Ray checks on opposing faces confirmed that the upper and lower cut panels have inset surfaces and that the stone between adjacent lower panels stays solid.
- The focused validator reported 8,856 triangles, one draw call, 403 KiB, zero textures, zero warnings, and bounds of 2.36 x 4.00 x 2.36 m. The export uses meters, +Y up, and Y=0 at the platform center on the ground. Local +Z faces the illustrative south side.
- Keep unplaced until a georeferenced overhead image or measured plan establishes the foundation center and bearing. Confirm the courtyard grade, current barriers and clearance from the placed temple complex before any runtime placement or collision work.
