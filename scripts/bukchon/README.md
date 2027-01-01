# Bukchon city hanok

`node scripts/bukchon/build.mjs <area>` rebuilds one area. No Blender. About 5 seconds.

| Area file | Model | Where |
|---|---|---|
| `gahoe.json` | `palace-hanok-bukchon-1` | Gahoe-dong |
| `gyedong.json` | `palace-hanok-bukchon-2` | Gye-dong, Wonseo-dong |
| `samcheong.json` | `palace-hanok-bukchon-3` | Samcheong, Palpan, Sogyeok, Hwa, Sagan-dong |
| `jaedong.json` | `palace-hanok-bukchon-4` | Jae, Anguk, Songhyeon-dong |
| `ikseon.json` | `palace-hanok-bukchon-5` | Ikseon-dong |
| `eunpyeong.json` | `palace-hanok-bukchon-6` | Eunpyeong Hanok Village |
| `seongbuk.json` | `palace-hanok-bukchon-7` | Seongbuk-dong: the furniture museum, Gilsangsa, Simujang, Suyeon Sanbang, Choi Sunu's old home and the alleys between Seonjam-ro and Seongbuk-ro |
| `buam.json` | `palace-hanok-bukchon-8` | Buam-dong: Seokpajeong, Mugyewon, Seongbulsa and single houses |

The files are in `data/palaces/bukchon/`. They hold estimates, made from outlines, heights, lanes and the ground.

## Area file

`name` and `center` (the origin of the model) stay as they are: the project atlas is sorted by them. `houses` lists every ordinary building that a hanok replaces, as `"chunk/number"` (`"1,-4/123"`). Adding a key adds a house and hides the box. Removing a key brings the box back. A key may be in one area only. Height does not matter.

`{}` lets the script decide everything. Options, all optional:

| Option | Values | Effect |
|---|---|---|
| `outline` | `[[lat, lon], ...]` | Replaces the outline, for lanes that cross a house |
| `hide` | `true` | Hides the box, no new house |
| `angle` | degrees | Main direction, clockwise from east |
| `front` | `north` `south` `east` `west` | Side of the court and gate |
| `form` | `L` `U` `square` `block` | Wings of a thick outline. `block` keeps one roof |
| `ends` | `[["hip","gable"], ...]` | Roof ends of each wing, in the order of `--list` |
| `base` | `sago` `brick` | Granite blocks or brick below the plaster |
| `shop` | `north` `south` `east` `west` | Glazed shop front on that side |
| `gate` | `false` | No gate |
| `gateKind` | `pyeong` `soseul` | Level gate or raised gate |
| `court` | `false` | No walls round the court |
| `wallH`, `wallTop` | metres, `plaster` `brick` `sago` | Court walls |
| `bare` | `true` | No fine parts, for a house that no street or lane can see. Saves memory |
| `parts` | list of options | Several houses on one outline, each with its own `outline` and options (a large house with separate halls) |
| `terrace` | `true` | Dressed stone platform with steps and double eaves, for the main hall of a large house (`shapes-south.mjs`) |
| `floor` | metres | Raises the floor, for a stone platform |
| `storeys` | `2` | A second storey over the first, for houses the map gives 7.8 m or more |
| `pent` | `true` | A tiled skirt roof between the two storeys, as on the new houses of Eunpyeong |
| `wallBase` | `brick` `sago` | Foot of the court walls when it differs from `base` |
| `hw`, `pitch`, `eave` | metres, factor, metres | Wall height, roof slope, eaves beyond the outline |
| `full` | `true` | Real depth near the camera for a public building: posts, beams, door frames, lattice, round rafters, cover tiles, gable timbers. About 4,000 triangles for each 10 x 6 m wing, so keep it to a few buildings and check the 20,000 limit of a PR |
| `lanes` | `map` | Gives way to the lanes of the map in an area file that has `lanes` of its own (`ikseon.json`) |
| `kind` | `hall` | A government hall from `shapes-west.mjs` instead of a home, with `size` `big` (7 x 5 bays) or `small` (5 x 3). `front` picks the long side with the doors. Other options do not apply |

`walls`: `[{ "line": [[lat, lon], ...], "h": 1.9, "base": "sago", "top": "plaster" }]`, tiled walls that climb with the ground.
`unseen`: `{ "under": 6, "fine": 15 }`, metres from the nearest lane beyond which the undersides of eaves, and all fine parts, are left out to save memory.
`relief`: `true` gives every house of the area light real depth near the camera: posts, rails, door and window frames, the stone foot and every second rafter, only within `unseen.under` of a lane. In narrow alleys set `reach` too (24 m in `ikseon.json`: up to 18,600 more triangles in view, 1.5 MB more file) and count the 20,000 limit of a PR. A house can set `relief` itself (`false` keeps it flat); `full` houses keep their own depth.
`openBack`: metres from the edge of the nearest lane beyond which yards have no wall. Saves a quarter of the walls in a new village.
`all`: options for every house of the area. A house's own options win. `bases`: list of `base` values, one picked for each house without its own.
`picture`: another picture of the same layout in `tex/`, such as `eunpyeong-atlas` (light timber, grey brick) or `buam-atlas` (black brick). Both are recoloured by `atlas-looks.py`.
`gates`: `[{ "at": [lat, lon], "heading": 180, "kind": "pyeong", "w": 1.8 }]`. `heading` is the way the gate looks, 180 is south.

Houses give way to lanes by themselves: edges move back, and a lane through the middle splits the house. The build prints houses that lose more than half. An `outline` can improve them. Houses listed as `nothing left` stood on the lane: mark them `hide`.

`node scripts/bukchon/build.mjs --list <area> <key> ...` prints the wings of a house.

## Rules

- Fine parts (rafters, hip ridges, eaves edges, coping ends) follow the standard ones, sorted in strips across the longer side of the area. The game draws only the strips within 60 m. Watch the printed `standard`: that part is always drawn. The copying is `nearStrips` in `public/props/landmark-ground.js`.
- Behind them come three plain forms of the standard part for the distance (`FAR` in build.mjs: from 70, 220 and 450 m), sorted in cells of 48 m. `levels` in the same file draws each cell in the form of its distance. A house stands in one cell with all its pieces.
- Plain colours are swatches in the atlas. A new one goes at the end of `SWATCHES`, in `kit.mjs` and in `atlas.py`.
- New shapes go in `kit.mjs`, one thread at a time. `plan.mjs` decides, `kit.mjs` draws, `atlas.py` paints the shared picture.
- After a merge conflict in the models, `landmarks-meta.json`, `world-static.json`, `worker-tables.json` or `src/bukchon-mask.js`, take either side and run the build without a name.
- The street props had gates on the walls of the old boxes. After a change of houses run `node scripts/bukchon/clear-gates.mjs`, also after a merge conflict in `public/chunks/bake*.json`.
- Check: `node tests/bukchon-hanok.mjs`.
