# External PBR Assets & Provenance (`public/textures/`)

All photographic PBR texture maps in `public/textures/` are derived from verified **Poly Haven** assets published under the **CC0-1.0 Universal (Public Domain Dedication)** license. Each 1K source PNG was downsampled with Lanczos filtering to 512×512 WebP so the entire citywide PBR atlas stays compact (**459.5 KiB** total, well within the `< 1.5 MB` texture budget and `< 8 MB` initial boot budget).

| Local File | Material Role | Poly Haven Asset ID | Map Type | Source URL (1K PNG) | Format & Size | SHA-256 (12) | License |
|---|---|---|---|---|---:|---|---|
| `public/textures/wall_normal.webp` | `mats.wall` (`normalMap`) | `brushed_concrete` | `nor_gl` | https://polyhaven.com/a/brushed_concrete (`brushed_concrete_nor_gl_1k.png`) | 512×512 WebP · 31,266 B | `9822b53ed8d2` | CC0-1.0 |
| `public/textures/wall_rough.webp` | `mats.wall` (`roughnessMap`) | `brushed_concrete` | `Rough` | https://polyhaven.com/a/brushed_concrete (`brushed_concrete_rough_1k.png`) | 512×512 WebP · 27,868 B | `66c6e700faff` | CC0-1.0 |
| `public/textures/shop_normal.webp` | `mats.shop` (`normalMap`) | `brick_wall_04` | `nor_gl` | https://polyhaven.com/a/brick_wall_04 (`brick_wall_04_nor_gl_1k.png`) | 512×512 WebP · 112,416 B | `1742f07c670f` | CC0-1.0 |
| `public/textures/shop_rough.webp` | `mats.shop` (`roughnessMap`) | `brick_wall_04` | `Rough` | https://polyhaven.com/a/brick_wall_04 (`brick_wall_04_rough_1k.png`) | 512×512 WebP · 21,798 B | `367e1305300a` | CC0-1.0 |
| `public/textures/road_albedo.webp` | `mats.road` (`map`, brightness-normalized for vertex-color asphalt/sidewalk blending) | `asphalt_02` | `Diffuse` | https://polyhaven.com/a/asphalt_02 (`asphalt_02_diff_1k.png`) | 512×512 WebP · 98,284 B | `d0f4cdd4ed7f` | CC0-1.0 |
| `public/textures/road_normal.webp` | `mats.road` (`normalMap`) | `asphalt_02` | `nor_gl` | https://polyhaven.com/a/asphalt_02 (`asphalt_02_nor_gl_1k.png`) | 512×512 WebP · 75,930 B | `bfc5c6720515` | CC0-1.0 |
| `public/textures/road_rough.webp` | `mats.road` (`roughnessMap`) | `asphalt_02` | `Rough` | https://polyhaven.com/a/asphalt_02 (`asphalt_02_rough_1k.png`) | 512×512 WebP · 73,448 B | `9aa51f535729` | CC0-1.0 |
| `public/textures/glass_normal.webp` | `mats.glass` (`normalMap`, curtain-wall architectural panel joints) | `rectangular_facade_tiles` | `nor_gl` | https://polyhaven.com/a/rectangular_facade_tiles (`rectangular_facade_tiles_nor_gl_1k.png`) | 512×512 WebP · 27,196 B | `1be237a05b0f` | CC0-1.0 |
| `public/textures/glass_rough.webp` | `mats.glass` (`roughnessMap`, 16-bit linear scaled to 8-bit) | `rectangular_facade_tiles` | `Rough` | https://polyhaven.com/a/rectangular_facade_tiles (`rectangular_facade_tiles_rough_1k.png`) | 512×512 WebP · 2,370 B | `745083e38e42` | CC0-1.0 |

**Total size:** `470,576 B` (`459.5 KiB`)

## Procedural Albedo & Emissive Hybrid Maps
- `mats.wall`, `mats.glass`, and `mats.shop` pair these Poly Haven CC0 normal/roughness maps with procedural 2D Canvas albedo (`map`) and night-emissive (`emissiveMap`) textures in `src/streamer.js` so per-building vertex colors, window bays, 1F commercial storefronts, and `applyTod` night glow work with **0 extra Draw Calls**.
- If any WebP texture fails to load at runtime, `src/streamer.js` gracefully leaves the material with its procedural canvas maps and default scalar roughness/normal without throwing uncaught errors.

## Rooftop Color Data Provenance (`src/chunk-format.js` & `scripts/sample-rooftop-colors.mjs`)
- Building `flags` bits `2..7` (`BFLAG_ROOF_SHIFT = 2`, `BFLAG_ROOF_MASK = 0xFC`) store a 6-bit index into `ROOF_PALETTE` (index `0` = legacy default for 100% v1 chunk backward compatibility, 0-byte chunk size overhead).
- `scripts/sample-rooftop-colors.mjs` supports two modes with explicit provenance labeling per `CLAUDE.md` §2:
  - `--ortho-dir=<dir>`: real RGB pixel sampling from NGII / V-World / S-Map orthoimage tiles (`rooftopSource: "ortho-measured"`).
  - `--calibrate-chunks`: deterministic Seoul architectural typology calibration (Korean green urethane waterproofing `#2d6e57` / `#3a7a63`, weathered concrete grey, Hanok dark charcoal giwa, steel/concrete high-rise mechanical roofs, terracotta waterproof) explicitly recorded as `rooftopSource: "calibrated-estimate"` in `public/chunks/manifest.json` (never presented as ortho-measured).
