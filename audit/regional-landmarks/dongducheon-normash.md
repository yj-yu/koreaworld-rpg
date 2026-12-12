# Norwegian Mobile Surgical Hospital Memorial, Dongducheon

The regional worktree started clean after the Gunpo round. Both tier-two entries already have committed GLBs, manifests and audit records. The GLB inventory, manifest ids, open asset wishlist and its comments, local worktrees, remote art heads and open PRs revealed no Dongducheon memorial duplicate or assignment. The active Busan batch PR and dedicated Gyeongju branch are separate. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63)

## Present building and site

- The Korea Heritage Service registers one timber building at 27 Habongam-ro, designated on 2024-04-05. The Foundation describes the surviving structure as a later memorial built to the size of the wartime tent and moved roughly 50 m north in 2020. The KHS narrative relates the timber building directly to wartime use. The scope here is the exterior shown in the post-move gallery. [KHS register](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4423100230000) [Gyeonggi Cultural Foundation description and gallery](https://gjicp.ggcf.kr/mediaObjects/807)
- The Foundation identifies parcel 330-4, Habongam-dong. Eum polygon 4125011000103300004 has an area centroid of approximately (961279.18, 1995523.88) in EPSG:5179. Its WGS84 position [127.0592223, 37.9588313] is a provisional parcel locator. The KHS detail API returns zero coordinates, and the OSM bounding-box query around the address supplied no building polygon. The GLB stays unplaced pending an independently georeferenced building center, true entry bearing and sill grade. Local +Z faces the centered gable doorway, with +Y up and Y=0 centered at the sill base. [Eum parcel polygon](https://www.eum.ne.kr:9003/MapPlan/MapPlan?req=search&version=20261014&layer=FA&code=4125011000103300004) [KHS detail API](https://www.khs.go.kr/cha/SearchKindOpenapiDt.do?ccbaKdcd=25&ccbaAsno=0000230000000&ccbaCtcd=31) [OpenStreetMap query](https://api.openstreetmap.org/api/0.6/map?bbox=127.0583,37.9575,127.0608,37.9596)

## Form and scale

| Evidence | Reading |
| --- | --- |
| Foundation description | Rectangular lightweight timber building with a gable roof and vertical lap siding. The foundation reports a roughly 50 m relocation. No measured building dimensions were found. |
| Foundation gallery images 5 and 28 in the full-size gallery (entry elevation and siding close-up, file upload paths dated April 2026, capture dates unknown) | The front roof rises gently to the center, overhangs the walls and has a small blue ridge-end tab. The central flush door is flanked by red four-light sash windows. Alternating raised lap faces cast vertical shadows and end at the sash openings. |
| Foundation gallery images 19 and 54 (rear corners), and KHS register oblique (capture dates unknown) | The blue corrugated roof continues uninterrupted along the long rectangle. The rear gable has two windows. One long wall shows alternating doors and windows and the other shows three windows. |
| Modeled dimensions in meters | The main wall rectangle is 7.20 x 17.00, estimated from door-relative front proportions and the long-wall obliques. The wall eave datum is 2.60 high and the ridge datum is 3.58. The siding pitch is approximately 0.19 with 0.030 of visible relief. The GLB bounds are 8.64 x 3.82 x 17.96 (X, Y, Z). |

Only the building exterior is modeled. Timber weathering uses simplified vertex colors. Roof pitch, siding section, sash depth and opening positions are approximate. Source imagery was consulted visually. [KHS oblique](https://www.heritage.go.kr/unisearch/images/register_sd/2024041813041800.jpg) [Foundation gallery](https://gjicp.ggcf.kr/mediaObjects/807)

## Blender verification

- [Entry approach](dongducheon-normash-approach.jpg) compares the low gable and overhang, centered entry and continuous blue ridge against the KHS oblique and Foundation entry elevation.
- [Rear oblique](dongducheon-normash-rear-oblique.jpg) checks the uninterrupted roof, doorless rear gable and alternating side openings against the Foundation rear-corner view.
- [Siding detail](dongducheon-normash-siding-detail.jpg) compares raised vertical laps terminating at the recessed four-light sash with the Foundation close-up. In the reimported GLB, rays hit the ridge at the same height in two longitudinal sections, showed symmetric shoulders about one meter below it, measured 30 mm relief at two heights on one lap, and distinguished the glass plane from the raised sash bar.

The focused validator reported 840,444 bytes, 10,776 triangles, one draw call, zero embedded images and a Y=0 base, with zero errors or warnings.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_dongducheon_normash.py -- --review`. Run `npm run assets:check -- --file public/models/heroes/dongducheon-normash.glb --kind landmark` for the focused budget and origin check.

## Next regional revision

Queue **Namwon Gwanghallu's pond-side railing apron** for the next round. The 2015 KHS view shows horizontally elongated lobed apertures in the lower green apron, and the current `pond_rail` frames rectangular clearances with straight trim. Confirm the contour and apparent panel depth with the south elevation and a dated closer oblique before editing. Verify the openings and the full pond-side silhouette with the lower east wing. Keep the existing envelope of 1,530,160 bytes, 36,824 triangles and one draw call, and retain the provisional placement status. [2015 KHS pond photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [KHS south elevation A-06](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) [Namwon baseline](namwon-gwanghallu.md)
