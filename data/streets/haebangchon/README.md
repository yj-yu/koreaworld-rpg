# Haebangchon and Gyeongnidan-gil

The box runs from x 350 to 1500 and z 2250 to 3405: Sinheung-ro with its market, Sowol-ro 20-gil, Hoenamu-ro and its lanes, Noksapyeong-daero 46-gil.

| File | Seen in the road view of Kakao Map (July 2026, looked at 2026-12-30) | Estimated |
|---|---|---|
| `walls.json` | 1,300 buildings: wall colour, material, window pattern | roof, accent, bay width |
| `fronts.json` | 1,089 of 1,627 shop walls. 552 have fronts of their own, 537 were plain or hidden and keep the game's front | 538 shop walls drafted from the shop's name (`note` starts with `estimate`). Shades and bay limits everywhere |
| `heights.json` | 42 buildings whose storeys differ from the map | all heights, storeys counted, within about 1.5 m |

No picture, logo or brand colour from the road view is stored.

## Missing

- 114 of the 831 houses without a shop that were looked for show only trees, a garden wall or the sky. They keep the game's ordinary wall, as do houses narrower than 6.5 m or more than 11 m from a camera.
- Buildings behind scaffolding or hoardings in July 2026 stand in the game as the map has them.
- Pitched roofs, outside stairs, balustrades, red school zone paving and street trees are not part of these files.
- Buildings that other districts already describe are left alone.

`views.json` holds the camera places of the pictures: `VIEWS=data/streets/haebangchon/views.json node scripts/snu-station/look.mjs OUT`.
