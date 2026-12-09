# Yeouido phone booth

This delivery is one unplaced, illustrative street prop. It uses original geometry and a texture-free palette under ISC. The assigned branch's R13 entry already marks the earlier street-prop pack complete. This booth is a separate addition for the lead's integration.

- Asset · [yeouido-phone-booth.glb](../../../public/models/yeouido-phone-booth.glb)
- Generator · [gen_yeouido_phone_booth.py](../../../scripts/blender/gen_yeouido_phone_booth.py)

## Viewpoint evidence

| Public viewpoint in Yeouido-dong | Capture | Visible evidence |
|---|---|---|
| Sidewalk, **37.522019, 126.918983** | 30 April 2024, 20:26:31 | Street-level view into two adjacent bays. The left bay informs the teal uprights, clipped canopy corners, pale header, framed side and rear openings, and dark threshold. [Wide photo](https://commons.wikimedia.org/wiki/File:Two_KT_telephone_booths_in_Seoul_20240430202631.jpg) |
| Same sidewalk, **37.522042, 126.918953** | 30 April 2024, 20:27:33 | Closer view into the booth. The charging cabinet sits left of the metal payphone, which has a dark handset, display, keypad, and lower recess above the shelf. [Close photo](https://commons.wikimedia.org/wiki/File:Pay_phone_and_powerbank_sharing_box_in_KT_telephone_booth_Seoul_20240430202733.jpg) |

Both photos are by TurnOnTheNight and licensed CC BY-SA 4.0. They were used as visual references. The GLB uses a blank fascia, simplified controls, and open frame geometry to suggest the glazed sides within a single opaque material. The photos document the front and partial interior on one evening. Camera heading, rear construction, daylight finish, and whether the installation is still present remain unverified. The coordinates mark the cameras. [Photo license](https://creativecommons.org/licenses/by-sa/4.0/)

## Estimated dimensions

| Feature | Model estimate |
|---|---:|
| Overall width × depth × height | 0.88 × 0.84 × 2.20 m |
| Clear front opening between posts | 0.74 m |
| Shelf top above ground | 1.09 m |
| Payphone enclosure width × depth × height | 0.234 × 0.157 × 0.47 m |

The model uses meters, a ground-level origin centered in the footprint, Y up in glTF, and an entrance facing +Z. All dimensions derive from visual proportion and pedestrian scale.

## Reproduction and validation

Run from the repository root with local Blender 5.3.0.

```sh
blender -b --python-exit-code 1 -P scripts/blender/gen_yeouido_phone_booth.py
```

The generator follows the repository's one-material vertex-color export pattern from [gen_seoul_street_prop_kit.py](../../../scripts/blender/gen_seoul_street_prop_kit.py) at `e775fef1` (ISC). New geometry was authored for the booth.

- Two headless exports produced the same 43,228-byte GLB. SHA-256 `22a4753a1faeb3d9d859ce0a7e0e8bd64b458492972a36f01b2f50bf281182df`.
- Binary inspection checked one identity-transform node, one mesh, one indexed triangle primitive, one opaque material, and tightly packed `POSITION`, `NORMAL`, and `COLOR_0` accessors compatible with the layout read by [glb-lite.js](../../../src/glb-lite.js). The primitive has 604 nondegenerate triangles, 1,200 exported vertices, and eight colors. Index bounds, normal length, winding agreement, and the ground-centered bounds passed.
- Blender re-imported the exported GLB with its color attribute and material intact. A front-oblique render confirmed the base, open doorway, fascia, shelf, and both devices. Placement and browser performance remain integration checks.

## Next art round

If the lead places a booth, first verify the current installation and sidewalk clearance independently. Check its footprint and entrance orientation against the pedestrian route and adjacent roadway. Then compare a pedestrian-eye front and oblique game view, confirm the shared material's day/night response, and measure the impact of instancing on the target graphics tiers.
