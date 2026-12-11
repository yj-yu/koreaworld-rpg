# Flagpole Supports at Gulsansa Temple Site, Gangneung

This contribution covers the pair of stone supports at Haksan-ri 1181, Gujeong-myeon. Baseline `56856d33` had no matching hero GLB, manifest, generator or hero placement. The GitHub wishlist and open work showed no claim for the site. The remote regional asset inventory and the local-assets and Cheomseongdae branch inventories showed no matching asset. All five existing manifests passed before this contribution began. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open contributions](https://github.com/yj-yu/koreaworld-rpg/pulls)

## Published evidence

| Feature | Source-backed detail |
| --- | --- |
| Height | 5.4 m reported for the monument. The model applies it to the taller support. |
| Stone | Two plain granodiorite monoliths with rougher tooling toward their bases. |
| Tips | The opposing faces are largely vertical. The other faces round toward the tops. The south tip is damaged. |
| Fixing holes | Upper round sockets face the gap. Lower round holes pierce the shafts. The encyclopedia describes the lower holes as roughly one-third of the way up. |
| Foundation | The stonework below grade is obscured. The model starts at the visible ground line. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0006751) [Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200860000&ctptUid=13898859667550200155)

The Korea Heritage Service portal map gives a provisional WGS84 locator of [128.891837, 37.707306] in longitude, latitude order. The named GeoNames point is roughly 37 m away and neither record establishes the exact midpoint between the shafts. The manifest uses the heritage portal locator. [Korea Heritage Service portal](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200860000&pageNo=1_1_1_1) [GeoNames](https://www.geonames.org/6816482)

## Model estimates and visual references

- The modeled shafts have a 1.66 m center spacing, base sections of about 1.02 x 1.08 m and a 5.18 m estimated height for the shorter shaft. The exported 2.71 x 5.40 x 1.19 m bounds include the irregular stone profiles.
- Both lower bore centers are at 1.22 m in the model. The oblique photos show them in the lower quarter of the exposed shafts, below the approximate third in the encyclopedia description. Their modeled diameter is 0.21 m. The upper sockets are 0.17 m in diameter at 4.76 and 4.55 m. Bore sizes, elevations and socket depths remain unmeasured.
- The heritage portal photograph and the academy's opposing obliques show the staggered tips, narrowing tops, gap and hole arrangement. Their capture dates and camera poses are unknown. The surface mottling and asymmetry are procedural estimates. No photos, textures or existing models were incorporated into the asset. The preview isolates the stone pair from the fence, sign and fields. [Heritage portal photograph](https://www.heritage.go.kr/unisearch/images/treasure/1616342.jpg) [Academy oblique](https://devin.aks.ac.kr/image/de6f56c5-ff82-4c8d-a556-49f940cf3083?preset=page) [Academy opposite oblique](https://devin.aks.ac.kr/image/82545bf2-8cc8-4591-8b52-339d11f46e4c?preset=page)

## Verification and placement

- Blender 5.3 exported a 200 KiB GLB with 8,492 triangles, one material primitive and zero textures. The focused landmark check passed with zero warnings. The asset is in meters, with +Y up and the two base centers straddling the origin along local X at Y=0. The shorter shaft is on local +X for identification in a future bearing check.
- Two eye-level oblique renders of the reimported GLB were checked against the reference angles. The revised stone surfaces reduced the first render's horizontal banding. The tips, gap and hole arrangement read clearly from the two directions. The model surface is smoother and more regularly finished than the photographed stone. Reimport checks confirmed closed surfaces after welding coincident vertices, the vertical bounds, open lower bores and blind upper sockets.
- The landmark remains unplaced. A georeferenced overhead image or survey is needed to confirm the base midpoint, separation, true bearing and ground height. Check the current fence line and public approach clearance before adding placement or collision. Field access and current fence condition remain unverified.
