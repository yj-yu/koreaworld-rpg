# Samseong-dong I-Park

삼성역 사거리에서 영동대로를 따라 북쪽을 본다. 봉은사역 맞은편의 둥근 고리 사옥 뒤로 붉은 지붕선이 두 개 보인다. 청담대교 방향으로 더 가서 서쪽에서 단지를 돌아보면 낮은 동이 가운데로 나타난다.

## What the photographs show

* [IPARK Hyundai Development Company, 2004 to 2012](https://ipark-dvp.com/ko/company/history) has a [front view of 삼성동 아이파크](https://ipark-dvp.com/assets/images/company_history_era-3-a14c46fc0ae4935265517550bc972e59.jpg). Three light stone grids turn into green glazed corners. The east building, at the rear of this picture, has a much deeper setback. Slender struts support the projecting square canopies.
* The [view from ASEM Tower](https://commons.wikimedia.org/wiki/File:Seoul_(Sports_Complex)_from_ASEM_Tower_-_panoramio_-_ekeidar.jpg) and [Yeongdong-daero at street level](https://commons.wikimedia.org/wiki/File:Korea-Seoul-Gangnam-01.jpg) confirm the stepped silhouette, the lower eastern wing and the separate office tower in front.
* In kallerna's [December 2022 dusk view](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_3.jpg) the upper edge glows pink-red above narrow blue lines and white horizontal corner lights. In the [wide view from the same corner](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg), the south tower hides almost all of the west tower.
* [삼성동 아이파크](https://ko.wikipedia.org/wiki/삼성동_아이파크) places the complex at 640 Yeongdong-daero. Its summary gives 45, 46 and 39 storeys and 156, 160 and 133 m for the west, south and east wings. These are secondary reference heights. Different sections disagree on unit numbers, so none are applied.

No photographs, logos, apartment numbers or third-party textures ship with this model. The stated heights guide the tops of the canopies. Floor spacing, lower roof levels, canopy depth, cladding, room lights and their occupancy are visual estimates. The renderer blends one fixed night texture. It does not reveal individual households.

## Map and rendering

| Wing | Seoul chunk c_14_10 | Previous extrusion | New terrace | Top reference |
|---|---:|---:|---:|---:|
| West | 82 | 179.2 m | 143 m | 156 m |
| South | 83 | 199.6 m | 142 m | 160 m |
| East | 87 | 197.7 m | 102 m | 133 m |

The existing 28 corners of each building, terrain, roads, signs and addresses stay in the chunk. Its worker still builds the ground floor, balconies and street colliders. A folded skin clears the existing balcony fronts. Additional collision footprints fit inside the originals and cover the main landing surfaces. Projecting eaves, lights and individual fins are decorative.

The fit command checks the three rings and updates their height words, chunk maximum and architecture digests. It adjusts the matching three HLOD heights without removing or relocating any skyline instances. The small skyline batch adds only the shoulders and caps. The compressed near model has one material, a 512 px colour map and a 512 px emission map. The normal near radius is 1,380 m and the low preset switches at 828 m. The build adds no per-frame code.

## Rebuild and check

Use Node 22 from the repository root. Include the regenerated GLB in the normal watermark registry and asset index refresh.

```sh
node scripts/fit-samseong-ipark.mjs
node scripts/gen-samseong-ipark.mjs
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-ipark.glb --id models/heroes/samseong-ipark.glb
node scripts/fit-samseong-ipark.mjs --check
node tests/samseong-ipark.mjs
```

For the distant view, place the camera at 37.5082664 N, 127.0639469 E, 99.46 m above terrain, heading 305.62 degrees, pitch -6.08 degrees, vertical field 61.28 degrees. Compare the rightmost pair at 1,280 by 846. A second view at 37.516388 N, 127.056878 E, heading 46.43 degrees, pitch -19.5 degrees and a 44-degree field reveals all three terraces.
