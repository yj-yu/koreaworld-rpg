# Gwangamdang Hall, Gwangmyeong

## Selection and site

The worktree was clean at `9a36d667` after Paju. Both tier-two candidates already had committed GLBs and manifests. The local hero, manifest and audit inventories had no Gwangamdang entry, and searches of the regional batch and asset branch inventories found none. Wishlist #63 was unassigned with no comments, the Korean-name issue search found no claim, and the open regional PR concerned Busan Beomeosa. This round covers one new landmark in Gwangmyeong. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The asset depicts the surviving 1916 hall in the outdoor museum compound at 5-6 Ori-ro 347beon-gil, Soha-dong. The site plan identifies the hall as the detached straight building west of the courtyard residence and south of the shrine. The KHS map link gives the provisional compound locator `[126.878134, 37.433569]` in WGS84. The north arrow in the survey puts the five-bay front approximately south-facing. The GLB origin is centered at the ground-level architectural plinth, with local +Z facing the courtyard, +Y up and meters as units. A georeferenced hall center, platform grade and measured front bearing are still required for placement. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=3413100900000) [Survey plan, fig. 4-5, printed p. 182](https://memory.library.kr/files/original/1ccc746f6126afb1ce1d0f8dfc96b656.pdf#page=7) [Gwangmyeong museum guide](https://www.gm.go.kr/tour/gmNine/nine06.jsp)

## Geometry and evidence

| Feature | Basis |
| --- | --- |
| Scale and structure | KHS documents a five-by-one-and-a-half-bay hall under a hip-and-gable roof. The plan dimensions the front intervals at 2.38, 2.38, 2.38, 2.37 and 2.40 m for a total of 11.91 m. Its western depth chain totals 4.41 m (2.45 + 1.16 + 0.80 m). The surveyed rear setback east of the extended western rooms is represented in the shell. |
| Silhouette | The Foundation's first photograph shows a long ridge, lifted corners and a low veranda across the first four front bays. Its third and fourth photos show the lower hips and return eaves from opposing obliques. The frontage lattice is modeled in a closed configuration as in the first photograph. The gallery paths date to February 2023. Capture dates are unknown. |
| Right-front wall | The Foundation's third photo and city oblique show the pale mortar and irregular stone infill extending from the plinth to the sill under the rightmost front lattice. The raised timber veranda stops at this masonry. The same views show exposed dark rafters between pale soffit panels. |
| Model estimates | GLB bounds are 14.52 m wide, 4.88 m high and 6.47 m deep. The 0.58 m deck level, 0.24 m local plinth, 0.82 m masonry field, 32 mm modeled stone relief, roof heights, tile pitch, window patterns and member sizes are visual estimates. The terrace retaining wall and stairs are site geometry beyond this individual building asset. Rear fenestration, interior fittings, fine joinery, exact stone courses and plaque lettering remain unresolved or simplified. |

[KHS record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=3413100900000&ctptUid=13903520028869000068) [Dimensioned plan](https://memory.library.kr/files/original/1ccc746f6126afb1ce1d0f8dfc96b656.pdf#page=7) [Foundation gallery](https://gjicp.ggcf.kr/mediaObjects/107) [City courtyard oblique](https://www.gm.go.kr/resources/tour/images/sub01/TR-MT-0007_img1.gif)

## Verification

- The [front render](gwangmyeong-gwangamdang-front.jpg) and [courtyard oblique](gwangmyeong-gwangamdang-courtyard.jpg) show five bays under a long, single roof, low end hips and raised eave corners. Reimport rays hit all six front posts and found the near-corner roof 0.437 m above the middle of the eave at the sampled depth. The rendered roof ribs turn more sharply at the hip than in the reference.
- The [right-front detail](gwangmyeong-gwangamdang-masonry-and-eave.jpg) shows the panel reaching the sill beside the veranda gap and exposed timber under the eave. Reimport rays sampled both stone and mortar on the same row, measured 0.032 m of relief and confirmed an adjacent gap below the deck. Render camera positions are approximate.
- The focused GLB and manifest checks passed with 819,236 bytes, 23,244 triangles, one draw call and zero textures or warnings. Reimport confirmed a centered ground base. The source photographs were viewed as references. Renders show the original Blender geometry.

Rebuild and render with `PYTHONDONTWRITEBYTECODE=1 blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gwangmyeong_gwangamdang.py -- --review` after installing repository npm dependencies.

## Next regional revision

Queue **Hoeamsa Temple Site Sarira Pagoda in Yangju** for the plain lower pedestal fields. The Academy describes alternating dragons and winged horses among cloud motifs, while the municipal and KHS descriptions identify a dragon and a qilin. Compare those accounts with the low KHS photograph and obtain a clear view of both adjacent motifs before fixing face order or relief profiles. Reimport the GLB and check a low pedestal oblique and the full approach with the globe, upturned roof and finial. Preserve the 6.00 m height, 216,464-byte and 10,188-triangle ceilings, one draw call, zero textures and unplaced status. [Yangju audit](yangju-hoeamsa-sarira-pagoda.md#upper-pedestal-guardian-revision) [Academy account](https://encykorea.aks.ac.kr/Article/E0065531) [Yangju museum account](https://www.yangju.go.kr/museum/contents.do?key=1658) [KHS low photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021062409430400.jpg)
