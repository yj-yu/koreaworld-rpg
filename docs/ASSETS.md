# External PBR Assets & Provenance (`public/textures/`)

All photographic PBR texture maps in `public/textures/` are derived from verified **Poly Haven** assets published under the **CC0-1.0 Universal (Public Domain Dedication)** license. Each 1K source PNG was downsampled with Lanczos filtering to 512×512 WebP so the original PBR atlas stays compact (**459.5 KiB** total, well within the `< 1.5 MB` texture budget and `< 8 MB` initial boot budget).

| Local File | Material Role | Poly Haven Asset ID | Map Type | Source URL (1K PNG) | Format & Size | SHA-256 (local WebP) | License |
|---|---|---|---|---|---:|---|---|
| `public/textures/wall_normal.webp` | `mats.wall` (`normalMap`) | `brushed_concrete` | `nor_gl` | https://polyhaven.com/a/brushed_concrete (`brushed_concrete_nor_gl_1k.png`) | 512×512 WebP · 31,266 B | `9822b53ed8d2937518e0b3f8a037625e3fecb3207a6ce7736c619c24d1e4f1da` | CC0-1.0 |
| `public/textures/wall_rough.webp` | `mats.wall` (`roughnessMap`) | `brushed_concrete` | `Rough` | https://polyhaven.com/a/brushed_concrete (`brushed_concrete_rough_1k.png`) | 512×512 WebP · 27,868 B | `66c6e700faff58d781225602d70d53c5410849ec09d873cf24eb543b1bee128e` | CC0-1.0 |
| `public/textures/shop_normal.webp` | `mats.shop` (`normalMap`) | `brick_wall_04` | `nor_gl` | https://polyhaven.com/a/brick_wall_04 (`brick_wall_04_nor_gl_1k.png`) | 512×512 WebP · 112,416 B | `1742f07c670f5840613545aaa9417ebd52565ae31f436ee5b32157b6691bf926` | CC0-1.0 |
| `public/textures/shop_rough.webp` | `mats.shop` (`roughnessMap`) | `brick_wall_04` | `Rough` | https://polyhaven.com/a/brick_wall_04 (`brick_wall_04_rough_1k.png`) | 512×512 WebP · 21,798 B | `367e1305300a19f6efaafb78359c3a88e9c595231a6ffafcfaee280ea91a33f0` | CC0-1.0 |
| `public/textures/road_albedo.webp` | `mats.road` (`map`, brightness-normalized for vertex-color asphalt/sidewalk blending) | `asphalt_02` | `Diffuse` | https://polyhaven.com/a/asphalt_02 (`asphalt_02_diff_1k.png`) | 512×512 WebP · 98,284 B | `d0f4cdd4ed7f6f748f8d9422361766fef2bfd1a3c3c89d48be22f993721e84f5` | CC0-1.0 |
| `public/textures/road_normal.webp` | `mats.road` (`normalMap`) | `asphalt_02` | `nor_gl` | https://polyhaven.com/a/asphalt_02 (`asphalt_02_nor_gl_1k.png`) | 512×512 WebP · 75,930 B | `bfc5c67205158e74b76aff0aa26107c01b2464b487b4b288d1401041ecbb9e22` | CC0-1.0 |
| `public/textures/road_rough.webp` | `mats.road` (`roughnessMap`) | `asphalt_02` | `Rough` | https://polyhaven.com/a/asphalt_02 (`asphalt_02_rough_1k.png`) | 512×512 WebP · 73,448 B | `9aa51f535729dab87df11794ec8131abc247ae92fe6730690d1a177216b93927` | CC0-1.0 |
| `public/textures/glass_normal.webp` | `mats.glass` (`normalMap`, curtain-wall architectural panel joints) | `rectangular_facade_tiles` | `nor_gl` | https://polyhaven.com/a/rectangular_facade_tiles (`rectangular_facade_tiles_nor_gl_1k.png`) | 512×512 WebP · 27,196 B | `1be237a05b0f12602ee874e6b159ab5eb0c59699ef828c468c836571ac7343d3` | CC0-1.0 |
| `public/textures/glass_rough.webp` | `mats.glass` (`roughnessMap`, 16-bit linear scaled to 8-bit) | `rectangular_facade_tiles` | `Rough` | https://polyhaven.com/a/rectangular_facade_tiles (`rectangular_facade_tiles_rough_1k.png`) | 512×512 WebP · 2,370 B | `745083e38e42c7da976972cd64ab6505a06183233de2981c4d948e187fd0bef2` | CC0-1.0 |

**Original atlas size:** `470,576 B` (`459.5 KiB`)

## Roof, Plinth, Sidewalk & Bark Detail Maps

These illustrative surfaces use Poly Haven [CC0-1.0 assets](https://polyhaven.com/license). The 1K PNGs were resized to 512 x 512 WebP with Lanczos3. The roof albedo was also converted to grayscale. Texture repeats are artistic settings.

| Local File | Material Role | Poly Haven Asset ID | Source Map (1K PNG) | Size | SHA-256 (local WebP) | License |
|---|---|---|---|---:|---|---|
| `public/textures/hanok_giwa_albedo.webp` | Giwa roof detail | [grey_roof_tiles](https://polyhaven.com/a/grey_roof_tiles) | [diff](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/grey_roof_tiles/grey_roof_tiles_diff_1k.png) | 35,902 B | `827f0115f1411538e60e7f445f8135a90256874d0e3e6ed8f49ff046e5a1af01` | CC0-1.0 |
| `public/textures/hanok_giwa_normal.webp` | Giwa roof detail | [grey_roof_tiles](https://polyhaven.com/a/grey_roof_tiles) | [nor_gl](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/grey_roof_tiles/grey_roof_tiles_nor_gl_1k.png) | 27,194 B | `899567abb402d4d545538cfae9e1785d27b974512eff30e6c2401240daf06fcf` | CC0-1.0 |
| `public/textures/granite_wall_albedo.webp` | Facade plinth detail | [granite_tile_03](https://polyhaven.com/a/granite_tile_03) | [diff](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/granite_tile_03/granite_tile_03_diff_1k.png) | 54,042 B | `2e199f088e6bef5ee5bb66ef9635d1eceb7353e7c4015420699ef89b79b2523b` | CC0-1.0 |
| `public/textures/granite_wall_normal.webp` | Facade plinth detail | [granite_tile_03](https://polyhaven.com/a/granite_tile_03) | [nor_gl](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/granite_tile_03/granite_tile_03_nor_gl_1k.png) | 14,898 B | `9b9f23bfd19fb854fad0df3166413989c7c191c7e6374a15480bfdbd9644ee14` | CC0-1.0 |
| `public/textures/sidewalk_granite_albedo.webp` | Sidewalk detail | [granite_tile](https://polyhaven.com/a/granite_tile) | [diff](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/granite_tile/granite_tile_diff_1k.png) | 9,740 B | `0b253840aa39a37082abb348eab3c25c784a2fd3bfbede594a401926a5bad7fc` | CC0-1.0 |
| `public/textures/sidewalk_granite_normal.webp` | Sidewalk detail | [granite_tile](https://polyhaven.com/a/granite_tile) | [nor_gl](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/granite_tile/granite_tile_nor_gl_1k.png) | 2,520 B | `e48821c6b5a47412b81071f1ba29b53f455b82c1aa8307655e49ac517736b362` | CC0-1.0 |
| `public/textures/bark_albedo.webp` | Shared trunk material | [japanese_zelkova_bark](https://polyhaven.com/a/japanese_zelkova_bark) | [diff](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/japanese_zelkova_bark/japanese_zelkova_bark_diff_1k.png) | 43,336 B | `26389627a4705cf89e71b9dec14b01893619d32b1173f9a3ce516b4146b7535a` | CC0-1.0 |
| `public/textures/bark_normal.webp` | Shared trunk material | [japanese_zelkova_bark](https://polyhaven.com/a/japanese_zelkova_bark) | [nor_gl](https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/japanese_zelkova_bark/japanese_zelkova_bark_nor_gl_1k.png) | 52,432 B | `140a64851837b9ff5cad3dcd761b55c03b5e2e6feb0596ed98fb0ac5403fd0f1` | CC0-1.0 |

**Detail maps** 240,064 B (234.4 KiB). **All photographic maps** 710,640 B (694.0 KiB).

## Procedural Albedo & Emissive Hybrid Maps
- `mats.wall`, `mats.glass`, and `mats.shop` pair these Poly Haven CC0 normal/roughness maps with procedural 2D Canvas albedo (`map`) and night-emissive (`emissiveMap`) textures in `src/streamer.js` so per-building vertex colors, window bays, 1F commercial storefronts, and `applyTod` night glow work with **0 extra Draw Calls**.
- If any WebP texture fails to load at runtime, `src/streamer.js` gracefully leaves the material with its procedural canvas maps and default scalar roughness/normal without throwing uncaught errors.

## Rooftop Color Data Provenance (`src/chunk-format.js` & `scripts/sample-rooftop-colors.mjs`)
- Building `flags` bits `2..7` (`BFLAG_ROOF_SHIFT = 2`, `BFLAG_ROOF_MASK = 0xFC`) store a 6-bit index into `ROOF_PALETTE` (index `0` = legacy default for 100% v1 chunk backward compatibility, 0-byte chunk size overhead).
- `scripts/sample-rooftop-colors.mjs` supports two modes with explicit provenance labeling per `CLAUDE.md` §2:
  - `--ortho-dir=<dir>`: real RGB pixel sampling from orthophotos licensed for derivative use (`rooftopSource: "ortho-measured"`). Seoul S-Map is a visual reference only under the project data rules.
  - `--calibrate-chunks`: deterministic Seoul architectural typology calibration (Korean green urethane waterproofing `#2d6e57` / `#3a7a63`, weathered concrete grey, Hanok dark charcoal giwa, steel/concrete high-rise mechanical roofs, terracotta waterproof) explicitly recorded as `rooftopSource: "calibrated-estimate"` in `public/chunks/manifest.json` (never presented as ortho-measured).

## Hero Landmark Geometry Provenance (`src/landmarks/index.js`)
- **A01 숭례문 · 흥인지문** (`buildHanyangGate`, `HANYANG_GATE_SPECS`): 100% procedural `BufferGeometry` built at runtime from the shared 7-PBR-bucket assembler. **No external textures, GLBs or images were added** (0 B). Stone, heritage and accent buckets reuse the Poly Haven CC0 maps listed above via `pbrSource` borrowing.
- Coordinates are WGS84 (`37.55998, 126.97530` / `37.571153, 127.009639`). Ground height comes from the project HDEM tiles and synchronizes through `heightAt()`. [Published Heunginjimun object coordinates](https://commons.wikimedia.org/wiki/Category:Heunginjimun)
- Dimensions (석축, 홍예 통로, 문루 칸살, 지붕 높이, 옹성 반경) are **approximations** that match public reference drawings and photos only roughly. They are not survey measurements and carry `approxDims: true` in `SEOUL_TOP15_META`.
- **A02 독립문 · 영은문 주초** (`buildDokripmun`): procedural geometry with shared stone, accent, dark and glow materials. The center, bearing and plinth positions derive from the existing OSM footprints (ODbL). The model dimensions remain approximate.
  - **No external textures, GLBs or images were added** (0 B, no new SHA-256 entries); stone/accent buckets reuse the Poly Haven CC0 maps above. Taegeuk reliefs and the inscription panel are flat vertex-colour geometry. No text or logo is rendered.
  - WGS84 center `37.572402, 126.959533` = centroid of OSM building #330 in `c_-4_-2` (16.1×7.7 m incl. plinth). Bearing `ry = 0.691 rad` comes from its short edge, so the front faces SE toward the 영은문 주초 (OSM #331·#332, round Ø≈1.8 m, local `(-3.0, 11.4)` / `(4.2, 11.3)`). HDEM ground is 53.7 m (±10 m range 53.4–54.2 m), re-synced live through `heightAt()`.
  - Height 14.28 m and width 11.48 m follow published specifications. The modeled depth, arch opening (3.6×7.2 m), attic/cornice split and pillar height (2.8 m) are **estimates** (`approxDims: true`). The orientation is OSM-derived, not survey-measured. `audit-conflicts --fix` removed the three duplicate building footprints (chunk indices 330–332) and two orphan signs in `s_-4_-2.json` that sat inside the 22 m exclusion. [Seoul Metropolitan Archives](https://archives.seoul.go.kr/contents/dongnimmun2)
- **A03 고척스카이돔** (`buildGocheokDome`, `GOCHEOK_DOME_OUTLINE`, `GOCHEOK_SPEC`): procedural geometry merged into the shared stone, glass, accent, metal and glow buckets (5 Near draw calls plus 1 Far skyline call). The new `polyPrism`/`polyDome` helpers extrude the OSM outline and build an off-centre shell dome.
  - **No external textures, GLBs or images were added** (0 B, no new SHA-256 entries). No logos or text are rendered.
  - Outline: 34 vertices of OSM way [#258637347](https://www.openstreetmap.org/way/258637347) (ODbL, `building=stadium`, `height=62`), relative to its area centroid `37.498196, 126.867048` (≈6 m from the queue coordinate). Roof apex: centroid of OSM way [#842076947](https://www.openstreetmap.org/way/842076947) (`building=roof`, `maxheight=67.5`), offset (−1.0, +15.9) m south. Model height follows the OSM roof tag of 67.5 m.
  - The tier heights are **estimates** (`approxDims: true`): lobby glass to 11 m, louvered wall to 36 m, eave at 37.6 m. The louver spacing (~3 m), LED band positions and the parabolic roof profile (`expo 2.0`) are also estimates. HDEM ground is 12.0 m (centroid 11.95 m, perimeter 11.1–17.5 m), with a −9 m skirt in both LODs and live `heightAt()` sync. The model depicts the exterior shell. The chunk update removes 10 building footprints that overlap the shared plinth polygon (chunks `c_-20_14`, `c_-20_15`).

## Procedural streetlights

R02 uses original procedural geometry and vertex colors. Placement derives from existing detailed chunk roads based on OpenStreetMap (ODbL). Fixture dimensions and spacing are illustrative.
