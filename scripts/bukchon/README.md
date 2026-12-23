# Bukchon city hanok

`node scripts/bukchon/build.mjs <area>` rebuilds one area. No Blender. About 5 seconds.

| Area file | Model | Where |
|---|---|---|
| `gahoe.json` | `palace-hanok-bukchon-1` | Gahoe-dong |
| `gyedong.json` | `palace-hanok-bukchon-2` | Gye-dong, Wonseo-dong |
| `samcheong.json` | `palace-hanok-bukchon-3` | Samcheong, Palpan, Sogyeok, Hwa, Sagan-dong |
| `jaedong.json` | `palace-hanok-bukchon-4` | Jae, Anguk, Songhyeon-dong |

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
| `floor` | metres | Raises the floor, for a stone platform |
| `hw`, `pitch`, `eave` | metres, factor, metres | Wall height, roof slope, eaves beyond the outline |

`walls`: `[{ "line": [[lat, lon], ...], "h": 1.9, "base": "sago", "top": "plaster" }]`, tiled walls that climb with the ground.
`gates`: `[{ "at": [lat, lon], "heading": 180, "kind": "pyeong", "w": 1.8 }]`. `heading` is the way the gate looks, 180 is south.

Houses give way to lanes by themselves: edges move back, and a lane through the middle splits the house. The build prints houses that lose more than half. An `outline` can improve them. Houses listed as `nothing left` stood on the lane: mark them `hide`.

`node scripts/bukchon/build.mjs --list <area> <key> ...` prints the wings of a house.

## Rules

- Fine parts (rafters, hip ridges, eaves edges, coping ends) follow the standard ones, sorted in strips across the longer side of the area. The game draws only the strips within 60 m. Watch the printed `standard`: that part is always drawn. The copying is `nearStrips` in `public/props/landmark-ground.js`.
- Plain colours are swatches in the atlas. A new one goes at the end of `SWATCHES`, in `kit.mjs` and in `atlas.py`.
- New shapes go in `kit.mjs`, one thread at a time. `plan.mjs` decides, `kit.mjs` draws, `atlas.py` paints the shared picture.
- After a merge conflict in the models, `landmarks-meta.json`, `world-static.json`, `worker-tables.json` or `src/bukchon-mask.js`, take either side and run the build without a name.
- Old gate props beside the houses are taken out of `public/chunks/bake*.json` by `node scripts/bukchon/clear-gates.mjs`. Run it again after adding houses.
- Check: `node tests/bukchon-hanok.mjs`.
