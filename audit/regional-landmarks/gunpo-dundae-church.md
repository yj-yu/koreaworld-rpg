# Dundae Church, Gunpo

The round started clean at `80fca1ee`, following the committed Bucheon Sosa Farm Silo. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests and Blender generators. The hero, manifest, generator and placement inventory, regional branch trees and local art worktrees showed no Dundae Church or Gunpo hero. Wishlist #63 had no assignees or comments, the open issue search returned no Gunpo assignment, and open regional PR #73 covered Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and bearing

The Gyeonggi Cultural Foundation identifies the surviving 1936 chapel at **15 Dundae-ro 11beon-gil**, on the historical Dundae-dong 434 parcel. The 2010 field visit identifies the same old chapel separately from the newer worship space. The KHS API record supplies a photo and reports zero coordinates. The manifest uses **[126.8867651, 37.3253990]**, the area centroid of Eum parcel 4141010600104340000 calculated from the polygon in EPSG:5179 and transformed to WGS84. The centroid locates the parcel. The chapel's footprint center, true entrance bearing and grade at the front steps still need independent verification. In the GLB, +Z faces the porch, +Y is up, and the origin at Y=0 is centered on the chapel's main wall rectangle. The asset is unplaced. [Foundation address and description](https://gjicp.ggcf.kr/mediaObjects/783) [2010 field visit](https://memory.library.kr/files/original/046817f1dbd8c90c3a80dd6a5e9e3771.pdf#page=243) [KHS API record](https://www.khs.go.kr/cha/SearchKindOpenapiDt.do?ccbaKdcd=25&ccbaAsno=0000120000000&ccbaCtcd=31) [Eum parcel](https://www.eum.go.kr/web/ar/lu/luLandDet.jsp?pnu=4141010600104340000) [Eum parcel polygon](https://www.eum.ne.kr:9003/MapPlan/MapPlan?req=search&version=20261014&layer=FA&code=4141010600104340000)

## Dimensions and construction

| Feature | Published or visible evidence | Model interpretation |
| --- | --- | --- |
| Chapel body | Yonhap reports **53 m²**. The Foundation describes four bays along the long elevation and two across, with square timber posts. The gallery shows the two broad middle windows and the end door on the exposed long elevation. | The **5.30 x 10.00 m** wall rectangle is estimated from the reported area and the side/oblique proportions. The door and timber bay divisions are modeled on the visible side. Opposite-side window spacing is approximate and rear openings are omitted. |
| Main roof | The side and entrance photographs show a low blue hipped tile roof with lifted corners, a pale eave edge and exposed timber below it. | Ridge height, eave lift and overhang are estimates. Tile cover rolls and timber ends are modeled with simplified geometry. |
| Porch and plinth | The entrance photograph and heritage oblique show the cross above a small centered gable, two lower blue sheet roofs over flanking enclosures, and short steps in the exposed stone platform. | Estimated porch projection is 1.09 m to the door plane, and the model platform is 0.46 m high. The door is represented closed using inset opaque glazing. The adjoining modern building, plaques, utilities and interior are omitted. |

[Reported floor area](https://www.yna.co.kr/view/AKR20220405032600061) [Foundation gallery, capture dates unlisted](https://gjicp.ggcf.kr/mediaObjects/783) [KHS registration oblique, capture date unlisted](https://www.heritage.go.kr/unisearch/images/register_sd/2022040710564200.jpg)

## Blender verification

- The [entrance render](gunpo-dundae-church-entrance.jpg) was compared with the Foundation's straight-on entrance photograph. It isolates the lifted main eave corners, the centered cross and gable, the lower roofs to either side, and the three-step approach. The camera approximates the public approach.
- The [oblique render](gunpo-dundae-church-approach.jpg) was compared with the KHS approach and Foundation side view. The main hip and ridge, long timber elevation, and raised stone platform read together. Rafter spacing, stonework and exact tile courses remain estimates.
- Vertical rays on the reimported GLB checked the higher central ridge against the lower side and front roof plane, the lift of the rear corner relative to the side midpoint, and the separate hit heights of the cross, porch gable and adjacent sheet roof.

The focused validator passed with zero warnings at **927,848 bytes, 25,488 triangles, one draw call and zero textures**, with a Y=0 base and bounds of 6.89 x 5.08 x 12.86 m. A single vertex-colored material supplies the finish. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gunpo_dundae_church.py -- --review` and `npm run assets:check -- --file public/models/heroes/gunpo-dundae-church.glb --kind landmark`. The source photos served as visual references.

## Next regional revision

Carry forward **Namwon Gwanghallu's pond-side railing apron** from the Bucheon handoff. The 2015 KHS photograph shows repeated narrow lobed apertures in the green lower strip. The existing `pond_rail` builds rectangular clearances with straight trim. Confirm the outline and apparent section depth against the south elevation and a dated close oblique, then check the revised openings and the full pond-side silhouette with the lower east wing in Blender. Retain the **1,530,160-byte, 36,824-triangle, one-draw-call** envelope and provisional placement status. [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [KHS south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [Namwon baseline](namwon-gwanghallu.md)
