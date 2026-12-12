# Assets and data provenance

New model or texture? See [CONTRIBUTING-ASSETS.md](CONTRIBUTING-ASSETS.md) for budgets, license rules and the `contributions/assets/` manifest. This page lists where the assets and data already in the game come from. Generator scripts in `scripts/` are the detailed record for each file.

## Textures (`public/textures/`)

Photographic PBR maps come from [Poly Haven](https://polyhaven.com) (CC0-1.0), resized to 512 px WebP: `brushed_concrete` (wall), `brick_wall_04` (shop), `asphalt_02` (road), `rectangular_facade_tiles` (glass), `grey_roof_tiles` (giwa roof), `granite_tile_03` (plinth), `granite_tile` (sidewalk), `japanese_zelkova_bark` (tree bark). Albedo and night glow for building walls are drawn procedurally in the browser.

Ordinary buildings (wall shader, `scripts/patches/facade-pbr.mjs`, built by `scripts/textures/build-facade-pbr.py`, records in `contributions/assets/facade-*.json`), all Poly Haven CC0-1.0:

| File | Source | Used for |
|---|---|---|
| `villa_brick_albedo.webp` (512 px, sRGB) | [`red_brick_03`](https://polyhaven.com/a/red_brick_03) albedo, mortar made neutral grey from its displacement map | Red brick villa and house walls; the palette colour keeps the tone |
| `facade_detail_atlas.webp` (1024 px grey, four 512 px tiles) | [`painted_concrete`](https://polyhaven.com/a/painted_concrete) luminance, [`painted_plaster_wall`](https://polyhaven.com/a/painted_plaster_wall) luminance, [`long_white_tiles`](https://polyhaven.com/a/long_white_tiles) luminance (rotated), `red_brick_03` displacement | Flat roof coating with worn patches on green urethane roofs, painted wall mottling, small glazed tiles on beige villas, brick relief |

Which walls are brick, tiled or painted and which roofs are green is the existing procedural palette rule (estimated, not surveyed).

## Characters

- Player avatar and citizens (`public/avatar-assets/`, `public/models/citizens/`): Quaternius Ultimate Modular Characters, CC0-1.0 (`public/avatar-assets/LICENSE-Quaternius.txt`), assembled and recolored in Blender.
- Citizen traits: NVIDIA Nemotron-Personas-Korea (CC-BY-4.0), synthetic personas, no real people.

## Third-party CC0 models

| File | Source | License | Changes |
|---|---|---|---|
| `public/models/wall-ac-unit-polyhaven.glb` (outdoor AC units on villa walls, `src/wall-units.js`) | [Poly Haven `exterior_aircon_unit`](https://polyhaven.com/a/exterior_aircon_unit) by Monsta3D | CC0-1.0 ([polyhaven.com/license](https://polyhaven.com/license)), record in `public/models/LICENSE-PolyHaven.txt` and `contributions/assets/wall-ac-unit-polyhaven.json` | Clean variant only, grille removed, decimated to 299 triangles, albedo baked to vertex colours and lifted toward off-white. No labels or text remain. Placement is the existing procedural rule (estimated) |

## 3D models made for this project (MIT)

Everything else under `public/models/` and `public/zones/*.glb` is original geometry built by scripts in this repository (Blender `scripts/blender/*.py`, Node `scripts/gen-*.mjs`), with vertex colors or the shared atlas `public/models/arch/atlas.png`. Apart from the CC0 models listed above, no third-party meshes, logos or brand artwork are embedded.

| Group | Files | Placement data | Notes |
|---|---|---|---|
| Landmarks and palaces | `public/models/heroes/*.glb` | OSM and Overture footprints (ODbL) | Shapes and heights of landmark buildings, palace halls and city walls are simplified and partly estimated from public photos and maps |
| Bukchon hanok | `public/models/heroes/palace-hanok-bukchon-*.glb` | Existing Seoul footprints (V-World, Overture), `scripts/blender/gen_palaces.py` | Four sectors, 830 single-storey footprints up to 5.5 m. Village boundary, house types and roof forms are estimated. 북촌 4개 구역의 단층 건물 830동으로, 경계와 한옥 여부, 지붕 형태는 추정값입니다. |
| Building archetypes | `public/models/arch/*.glb` | V-World building footprints, Overture | Generic Seoul building types, not specific buildings |
| Street props, transit, parks | `public/models/seoul-*.glb`, `park-*`, `market-*`, `trail-*`, `stream-*`, `hanriver-*` | OSM, Overture, Seoul Open Data | Generic designs. Dimensions are typical values, marked estimated where not measured |
| Launch pad and two stage rocket | `public/space/space.js` (built in code) | | Generic original design; pad position near Naro Space Center is approximate and placed on the nearest clear flat ground |
| Vehicles | `public/models/*-pack.fmb` | | Generic vehicles with generic names, not modeled on specific products |
| Gas station canopies | `public/models/gas-canopy-*.glb` | Overture places | Plain canopy, no logos |
| Campus plaza | `public/zones/snu-gate-plaza.glb` | OSM | The floor inlay uses the Seoul National University emblem (`data/zone-src/snu_seal.webp`, from the university's public UI download, used with the university's knowledge for this depiction). It is not covered by the MIT license and must not be reused elsewhere |

## Map and world data

| Data | Source | License |
|---|---|---|
| Buildings, roads, places, land use, rail, street furniture | OpenStreetMap contributors, Overture Maps Foundation | ODbL-1.0 (Overture non-OSM parts CDLA-Permissive-2.0) |
| Building footprints and floors | MOLIT V-World GIS building data, Building HUB | KOGL Type 1 |
| Regional building footprints outside Seoul (`public/korea/m_*.bin` patch: polygons for rectangles, chunks past the old 440 cap) | Overture Maps Foundation buildings release 2026-11-18.0 (sources: OpenStreetMap contributors; East Asia building footprints by Shi et al., doi:10.5281/zenodo.8174931) | ODbL-1.0 (the Zenodo source is CC BY 4.0) |
| Road names | Ministry of the Interior and Safety road name address map | KOGL Type 1 |
| Building completion year and structure (era facade palettes, `public/data/bldg-era.bin`) | V-World GIS building integrated data (AL_D010, approval date and structure from the building register), baked by scripts/bake-building-eras.mjs | KOGL Type 1 |
| Elevation | AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1) | public domain and open |
| Land cover | ESA WorldCover 2021 v200 | CC BY 4.0 |
| School and pitch ground (dirt, turf, plants, paved) | Copernicus Sentinel-2 L2A 2024 to 2025, classified by scripts/build-korea-school-grounds.py | Copernicus free and open data licence (contains modified Copernicus Sentinel data) |
| District boundaries | Statistics Korea SGIS boundaries via vuski/admdongkor | KOGL Type 1, CC BY 4.0 |
| Subway stations and lines | Wikidata, OpenStreetMap | CC0-1.0, ODbL-1.0 |
| Street trees, bus lanes, intersections, safety centres, senior halls, living population | Seoul Open Data Plaza (OA-22904, OA-22396, OA-21072, OA-15052, OA-15439) | KOGL Type 1 |
| Shop names on signs | Small Enterprise and Market Service commercial district data | KOGL Type 1 |
| Statistics for the population, economy and governance simulations | Statistics Korea KOSIS, MOIS resident registration population | KOGL Type 1 |
| Earth coastline in the space scene (`public/space/earth-land.png`, built by `scripts/space/build-earth-mask.py`) | Natural Earth 1:50m land | public domain |
| Planet orbits and sizes in the space scene | JPL approximate J2000 orbital elements, NASA planetary fact sheets (scaled for play, circular orbits) | public facts |

Real business and institution names appear as written in public data. Trademarks belong to their owners. Sign colors of chain stores are approximate and no logos are drawn. Values the data does not give (heights, colors, shapes, exit positions and the like) are estimates and flagged `est` in the data files where possible.
