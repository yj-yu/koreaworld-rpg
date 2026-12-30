# 대치동 학원가, 한티 (daechi)

What was looked at: road view of Kakao Map, mostly 2026, looked at on 2026-12-30 (KST). By eye only, no picture, logo or name was stored. A house or a wall was only read from a place that sees it freely: the line from the camera was first tested against the outlines on the map.

| | Number |
|---|---:|
| Buildings with wall colour, material and window pattern after the road view | 900 |
| Shop walls after the road view | 655 |
| of them plain, hidden by cars or trees, or a garage: they keep the front of the game | 185 |
| Shop walls drafted from the shop names (`estimate`) | 118 |
| Heights corrected | 3 |

## Estimates

- `roof`, `accent` and `bayWidth` of every building. Shades follow daylight pictures and were calmed so that walls do not glow or turn black. Where the picture gave no clean shade, a common shade of the material was used and `wall` is marked as estimated. Mirror glass shows the sky in the pictures, so its shade is a darker guess.
- Greys that the sky had tinted blue were turned back to a warm grey, brick likewise.
- Limits between two shops on one wall follow the bays of the game.
- The new heights come from the pictures, within about 1.5 m.
- Bright sign colours are muted, so that no chain is copied.

## Missing

- Two buildings of Daechi-dong looked taller than the map in the pictures (13_14/481, 14_14/247), and three low outlines stand in front of a taller house (14_14/482 the porch of a church, 13_14/508, 14_15/1). They were left alone.
- Buildings in second rows that no camera passed keep the wall of the game.
- Mirror glass can show a brown or green coat that the game deals out by itself, a wall file cannot choose it.
- Not looked at on a real phone or in the PC client.

`views.json` holds the camera places of the pictures in `design-principle/changes/streets-daechi/` (left before, right after).
