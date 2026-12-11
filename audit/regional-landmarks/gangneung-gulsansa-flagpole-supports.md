# Flagpole Supports at Gulsansa Temple Site, Gangneung

This contribution covers the pair of stone supports at Haksan-ri 1181, Gujeong-myeon. Baseline `56856d33` had no matching hero GLB, manifest, generator or hero placement. The GitHub wishlist and open work showed no claim for the site. The remote regional asset inventory and the local-assets and Cheomseongdae branch inventories showed no matching asset. All five existing manifests passed before this contribution began. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open contributions](https://github.com/yj-yu/koreaworld-rpg/pulls)

The package was present locally at `64cc6d62` and absent from the published regional branch at `619a824d`. It was the only regional contribution pending publication at the start of this round. The draft had blind upper recesses. The heritage photo archive shows upper openings on both outer faces as well as the gap-facing openings.

## Published evidence

| Feature | Source-backed detail |
| --- | --- |
| Height | 5.4 m reported for the monument. The model applies it to the taller support. |
| Stone | Two plain granodiorite monoliths with rougher tooling toward their bases. |
| Tips | The opposing faces are largely vertical. The other faces round toward the tops. The encyclopedia describes a damaged south tip. In the service’s labeled north and south views, the eastern shaft appears taller. |
| Fixing holes | The encyclopedia describes upper recesses facing the gap and lower holes piercing the shafts at roughly one-third height. Heritage photographs show outer openings at both heights, including upper exits absent from the draft. |
| Foundation | The stonework below grade is obscured. The model starts at the visible ground line. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0006751) [Korea Heritage Service digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200860000&ctptUid=13898859667550200155)

The Korea Heritage Service portal map gives a provisional WGS84 locator of [128.891837, 37.707306] in longitude, latitude order. The named GeoNames point is roughly 37 m away and neither record establishes the exact midpoint between the shafts. The manifest uses the heritage portal locator. [Korea Heritage Service portal](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200860000&pageNo=1_1_1_1) [GeoNames](https://www.geonames.org/6816482)

The Korea Heritage Service’s labeled east, northeast and northwest photographs show upper bore exits. The 2021 Gangneung survey catalog lists elevation drawings and individual bore records on pp. 137-148, labeling the shafts west and east. The survey measurements were not verified in this round. The portal’s published site map covers the surrounding area and cannot establish shaft spacing or azimuth at this scale. [Heritage photo archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13921921849344500012&ctptNo=1123200860000&ctptUid=13898859667550200155) [East view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?type=T&ichDataUid=13984216913555154611) [Northeast view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?type=T&ichDataUid=13984216911309153710) [Northwest view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?type=T&ichDataUid=13984216910556153438) [Survey catalog](https://dl.nanet.go.kr/detail/MONO12022000011347)

## Model estimates and visual references

- The modeled shafts have a 1.66 m center spacing, base sections of about 1.02 x 1.08 m and a 5.18 m estimated height for the shorter shaft. The exported 2.71 x 5.40 x 1.18 m bounds include the irregular stone profiles.
- Both lower bore centers are at 1.22 m in the model. The oblique photos show them in the lower quarter of the exposed shafts, below the approximate third in the encyclopedia description. Their modeled diameter is 0.21 m. The upper bores are modeled as straight passages 0.17 m in diameter, centered at 4.76 and 4.55 m. The openings are visible in the photos. Bore diameters, elevations, and the alignment and shape of their interiors remain estimates.
- The heritage portal photograph and the academy's opposing obliques show the staggered tips, narrowing tops, gap and hole arrangement. Their capture dates and camera poses are unknown. The surface mottling and asymmetry are procedural estimates. No photos, textures or existing models were incorporated into the asset. The preview isolates the stone pair from the fence, sign and fields. [Heritage portal photograph](https://www.heritage.go.kr/unisearch/images/treasure/1616342.jpg) [Academy oblique](https://devin.aks.ac.kr/image/de6f56c5-ff82-4c8d-a556-49f940cf3083?preset=page) [Academy opposite oblique](https://devin.aks.ac.kr/image/82545bf2-8cc8-4591-8b52-339d11f46e4c?preset=page)

## Verification and placement

- Blender 5.3 exported a 202 KiB GLB with 8,552 triangles, one material primitive and zero textures. The focused landmark check and all six manifest checks passed with zero warnings. The asset is in meters, with +Y up and the two base centers straddling the origin along local X at Y=0. The shorter shaft is on local +X for identification in a future bearing check.
- Matched oblique renders of the reimported draft and revision show the added outer openings on both shafts. The reference photos establish the visible openings. The preview cameras were illustrative, with no surveyed pose. Blender ray casts across each shaft from both ends confirmed that both upper and both lower bores pass through and that the stone between the openings stays solid. Both shafts were watertight after welding coincident vertices. The model surface is smoother and more regular than the photographed stone.
- The landmark remains unplaced. A georeferenced overhead image or survey is needed to confirm the base midpoint, separation, true bearing and ground height. Check the current fence line and public approach clearance before adding placement or collision. Field access and current fence condition remain unverified.
