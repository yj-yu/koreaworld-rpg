# Hwaseokjeong Pavilion, Paju

The worktree started clean at `2c13db5e`, after the Taebaek Bonjeoksa revision. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu were checked in queue order and both had committed GLBs, manifests and generators. The local hero and placement inventories and the current main and art branch trees had no Hwaseokjeong hero. Wishlist #63 had no assignees or comments, English and Korean issue and PR searches found no claim, and the open regional asset PR covered Busan Beomeosa. Gyeongju Cheomseongdae has a separate branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Standing pavilion and site

The asset depicts the pavilion rebuilt in 1966 and painted in 1973 at 152-72 Hwaseokjeong-ro, Papyeong-myeon, on the Imjin River bluff. The survey summary describes a terrace approached from the south. The city and Gyeonggi Foundation photos show the central landward entry, with a low apron in each flanking bay and views through the upper openings. Local +Z faces that approach. [Korea Heritage Service](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113100610000&ctptUid=13898859692082402244) [Paju photo and description](https://tour.paju.go.kr/user/tour/place/BD_tourPlaceInfoView.do?cntntsSn=642&menuCode=30) [Gyeonggi Foundation photo](https://gjicp.ggcf.kr/mediaObjects/570) [Survey summary, printed p. 86](https://memory.library.kr/files/original/f8613fd27764e9a192d3edfea8716628.pdf#page=53)

The provisional WGS84 locator **[126.80537, 37.88791]** is the OpenStreetMap attraction node. The National Institute of Ecology entry puts the site in the same vicinity at whole-arcsecond precision, while the Commons category pin is roughly 180 m from the OSM node. The south approach establishes the entrance side. Its true azimuth, the platform center and the contact grade require independent georeferenced checks before placement. [OSM node 6958775492](https://www.openstreetmap.org/node/6958775492) [Coordinates shown by Mapcarta](https://mapcarta.com/N6958775492) [National Institute of Ecology inventory](https://www.nie.re.kr/nie/cmmn/file/fileDown.do?atchFileId=MFILE_0001TRJSK0e55p0&fileSn=13#page=88) [Commons category](https://commons.wikimedia.org/wiki/Category:Hwaseokjeong)

| Feature | Published evidence | Model dimension or treatment |
| --- | --- | --- |
| Grid and platform | Approx. 2.27 m per bay and about 0.4 to 0.5 m of granite platform in the library summary of the 2009 measured survey. KHS records three front bays and two side bays. | Derived nominal centerline grid of 6.81 x 4.54 m. Platform height 0.475 m and plan about 8.73 x 6.59 m are estimates. |
| Roof | The KHS record identifies a double-eaved hip-and-gable roof. The city oblique shows the recessed gable above the lower hip, lifted corners and rows of tile ends. | Roof span about 9.80 x 7.32 m and overall height about 5.43 m are visual estimates. Roof profile and tile pitch are simplified. |
| Open frame | The survey summary describes four open sides, entry through the middle front bay, and direct post-to-purlin joinery without a separate capital. KHS uses a more general projecting-bracket classification. The foundation gallery describes small decorative blocks beneath the frame. | Square posts bear into the continuous frame, with simplified small blocks. Low paneled aprons flank the clear center entry, continue along the sides and wrap the back. Apron and beam dimensions and rear panel rhythm are estimates. |

The photos served as visual references for original modeled geometry and vertex colors. The modeled plaque uses a plain backing. Painted patterns, tile stamps, floor joinery and individual stone profiles are simplified. The cliff, trees, terrace retaining wall and nearby buildings are outside the asset.

## Blender verification

- The [full approach render](paju-hwaseokjeong-approach.jpg) was compared with the city oblique for the lifted eaves, upper gable over the hip, square column rhythm and low stone platform.
- The [low approach render](paju-hwaseokjeong-eave-and-entry.jpg) was compared with the front photo for the two eave bands and the low green-paneled aprons beside the open central entrance. Blender ray checks on the reimported model confirmed four front columns, three open upper front bays, two open upper side bays and a clear path between the front apron panels. A separate check measured the rise from the front roof center to the corner at a common depth.
- The GLB and single-manifest validators passed with no errors or warnings. The asset has 874,000 bytes, 12,964 triangles, one draw call and zero textures. The Y-up envelope is 9.80 x 5.43 x 7.32 m, with its base centered at Y=0.

Reproduce with `PYTHONDONTWRITEBYTECODE=1 blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_paju_hwaseokjeong.py -- --review`.

## Next regional revision

Queue **Jeongseon Najeon Station House** for the next revision, carrying forward the Taebaek handoff. The county entrance photo shows pale lining with transverse joints behind the red front gable fascia. Use the July 2025 oblique to cross-check the gable profile, then confirm lining extent with a low entrance view before modeling any additional coverage. Verify the full gable silhouette and lining in separate Blender views. Preserve the unplaced status and the existing ceilings of 501,524 bytes, 6,405 triangles, one draw call and zero textures. [Taebaek handoff](taebaek-bonjeoksa-pagoda.md#next-regional-revision-after-taebaek) [Najeon baseline](jeongseon-najeon-station.md) [County entrance photograph](https://www.jeongseon.go.kr/upload/board/BDTOUR02/board_BDTOUR02_20210318.jpg) [July 2025 forecourt oblique](https://v.daum.net/v/QwTqrO3Ic9)
