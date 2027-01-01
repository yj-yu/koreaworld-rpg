# Isu Station and Bangbae Cafe Street / 이수, 방배 카페거리

Box x -150 to 850, z 8250 to 9250. How the files are read: [scripts/streets/README.md](../../../scripts/streets/README.md).

| What | Count |
|---|---:|
| Buildings with wall colour, material and windows (`walls.json`) | 1,519 of 2,444 |
| of these with one of eleven common shades, `wall` marked estimated | 798 |
| Shop walls (`fronts.json`) | 1,660 |
| of these after the road view | 1,361 |
| of these drafted from the shop name, marked `estimate` | 299 |
| Raised buildings (`heights.json`) | 24 |

Seen in the road view of Kakao Map on 2026-12-30: most walls in pictures of June and July 2026, 31 of June 2025, 12 of August 2024. The month stands on each row. The pictures were looked at only, none of them is stored here. Before a picture was read, the line from the camera to the wall was tested against the outlines of the map, so that no other house stood in the way.

388 of the 1,361 walls are plain walls, car parks or hidden by trees and cars. They keep the front of the game.

## Estimates

- Wall and front shades are read by eye. Dark walls are drawn a little lighter, because the game made them black.
- Roof, accent colour and bay width of every building, and where one shop ends and the next begins.
- Heights: storeys counted or top read in the picture, within about 1.5 m. A building with a taller one within 20 m behind it was left alone.

## Missing

- 925 buildings without a wall of their own: mostly second rows that no camera sees freely, and flats behind trees.
- The rebuilding site north of Sadang-ro at the west edge (about x -150 to -15, z 8890 to 9105) stands behind tall hoardings in June 2026. The map still has the old houses there. Nothing was changed on that ground.
- Market awnings over Dongjak-daero 29-gil, paving, trees, outside stairs of the brick houses.
