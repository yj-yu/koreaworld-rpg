# Heukseok and Chung-Ang University (흑석, 중앙대)

Heukseok-ro, Seodal-ro and the market streets in front of Chung-Ang University. The buildings and shop walls were looked at in the road view of Kakao Map (mostly pictures of June 2026) on 2026-12-30. No picture of it is kept here.

- `walls.json`: 549 buildings, colour, material and window shape after the pictures. 117 use a common shade (`wall` marked as estimated). Roof, accent and bay width are estimates.
- `fronts.json`: 371 shop walls. 187 show shops seen in the pictures, 76 were seen without a shop or hidden and keep the front of the game, 108 are estimates from the shop's name (`note` begins with `estimate`).
- `heights.json`: 17 heights, storeys counted at 3.5 m, within about 1.5 m, all marked as estimates.

Gaps: 1422 of about 1968 buildings are not visible from a camera, or hidden by trees, and keep the ordinary wall. Heukseok 9 and 11 are building sites (`data/seoul-sites/sites.json`, `heukseok9` and `heukseok11`) and Heukseok High School, opened in March 2026 in its corner, stands with its yard (`scripts/level-heukseok-high.mjs` levels the plot). The other redevelopment blocks still have the old houses of the map. Low buildings in front of a taller one were not raised, they can be its base.
