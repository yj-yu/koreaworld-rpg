# Verify the reconstruction in the game

## Capture comparable views

- **Pin both versions.** Run the base-branch commit and the asset-change commit. Wait for the engine and model to load, then match the viewport, graphics settings, season, weather, and time of day. Changes in sky or glass reflections can mask the actual facade edit.
- **Choose a viewpoint you can identify.** For a street scene, match the panorama camera's horizontal position and heading. A survey vehicle may carry its camera above a pedestrian's eyes. Record the photo-matching height and the walking-test height separately. Claim a matched overhead view only when the photographer's position is known. If an institutional photo shows a different side, identify the corresponding face in the caption.
- **Match height to the type of view.** For a road whose elevation changes, match X/Z and viewing direction and place each camera at the same eye height above its build's final walking surface. For a fixed overhead or distant view, match world Y as well. Record the camera the engine actually used for each frame. Use the aspect ratio to convert a provider's horizontal field of view to the engine's vertical one.
- **Wait for visibility and level of detail to update.** After a long teleport, railings or passages may retain the previous area's visibility. Update distance checks that use the player's position as well as the camera. Wait for chunks, meshes, and materials, then confirm the subject remains visible in successive frames. If walking to the spot gives a different result, check capture timing.
- **Record occlusion.** Hide building-name overlays and quest trails. Leave physical signs and numbers visible. Keep the view with realistic tree cover and supplement it with an oblique or winter view. Aim the five cameras for each annex or passage at that object's own center. A complete set of screenshots aimed at the main building can miss the passage entirely.

## Decide whether an edit worked

| Observed difference | First comparison | Independent check |
| --- | --- | --- |
| The activity room appears to float in front of the main building | Mark the overlap of the main corner and the edge of the windows in the front view. Locate the feet of the columns. | Look for the glass wall beneath the room from a courtyard angle. Walk beside the columns. |
| A window band or roofline is too high | Align the camera with the curb and a neighboring building corner. Compare sill and eaves heights on the same wall. | Count exposed floors from the other side of the hill. Recheck the registered floor count and the opposite entrance threshold. |
| The ridge or trail is misplaced | From the same overlook, compare the order and relative heights of the summit, saddle, and adjoining ridge. | Check from a second overlook and at a junction on the recorded track. Cross the terrain tile boundary in both directions. |

With a matched reference camera, record corner positions as fractions of image width and height to track changes across rounds. For a building photograph with unknown viewpoint or field of view, use left-to-right order, occlusion, and the floor where two features meet. Pixel offsets in that image do not establish a distance on site. Reopen an item if one view improves but a second silhouette or the walking route regresses. Close it once the original discrepancy is resolved and the independent view and route still agree.

### Check the camera records

Run the example from the skill directory. For a real comparison, export the engine's capture records in the same format. The script compares position, viewing direction, vertical field of view, and viewport. It identifies mismatching scenes and exits with code 1. The default tolerances of 3 cm and 0.1° measure consistency between game cameras. Judge the accuracy of the reconstruction against field evidence separately.

```sh
python3 scripts/check_captures.py assets/capture-example.json
```

The optional `reference` in the sample describes a rectilinear panorama crop. Export its parameters independently from the street view. The checker compares each game frame to that crop as well as to its game counterpart. Supply `xz_m` in metres in the same east/+X, north/−Z frame, `eye_above_surface_m`, true-north clockwise `heading_deg`, upward-positive `pitch_deg`, `horizontal_fov_deg` and the crop's `viewport_px`. For a crop of width W and height H the vertical FOV is `2 × atan(tan(horizontal_FOV / 2) × H / W)` in radians. Use the rectilinear crop dimensions even when the provider supplies a 360° source. If the panorama viewer reports yaw relative to its front face, apply that face's true heading first. Check a road bend or a second corner to catch a reversed axis. An unknown camera gets a labeled illustrative comparison, with `reference` omitted from the ledger.

The example's street crop and game frame have different pixel dimensions but the same aspect ratio. Game-to-game viewport dimensions must match. The tolerances check reproduction of the recorded pose. Record uncertainty in the actual surveyed position separately.

In the example, the ground rises 3 m after the edit and both cameras remain 2 m above it. For a fixed overhead scene use `mode: fixed` and optionally omit `surface_y_m`. Keep camera roll level in both builds. Inspect the images themselves for pixel content, overlays, weather, and subject visibility.

## Test ordinary player movement

| Feature | Test | First places to investigate |
| --- | --- | --- |
| Entrance and open ground floor | Walk in from the sidewalk, use the original door, and leave again. The character should collide with a column and pass beside it. | Arrival node, collider derived from the roof outline, threshold height |
| Stairs and ramps | Cast vertical rays against the rendered surface and compare with player foot height. Check each tread at left, center, and right, plus both landings. Walk up and down. | Duplicate shared stair logic, sidewalk curb, terrain encroaching on one edge, center rail |
| Mountain terrain and trails | Compare heights on both sides of tile boundaries. Check ridge silhouettes, saddles, and junction alignment. Inspect decks and valley paths from the side and below. | Vertical datums, interpolation over missing cells, canopy in surface models, flattened tile edges |
| Shared materials and existing props | Inspect the edited building and others using the same atlas slot. Revisit existing landmarks and entrances at near and far detail settings. | Texture-slot conflicts, load order, detail transitions, duplicate models |

## Test fields, water and through routes

| Site | Probe in the running scene | Check using ordinary controls |
| --- | --- | --- |
| Playing field on a slope | Cast separate downward rays against the playing surface and the **visible terrain** at corners, along the boundary and throughout the interior. Sample only inside the polygon. Record sample count, the greatest gap above ground and the deepest burial, in metres. Distinguish paint, nets and bases from the playing surface. | Approach at eye level from the low side, step across the sideline and leave from the high side. Match a level terrace or surveyed drainage grade to its surrounding banks. |
| Pond, waterfall or deck | Inside the shoreline, compare bed and water elevations and count samples where terrain breaks the intended water surface. Sample a separate deck mesh and walking height on its approach and outer edge. Check a waterfall in profile from crest to plunge pool. | Walk to the shore, onto the deck and into the water where the game permits it. Confirm which surface catches the character. Check exposed banks against the season of the reference. |
| Garage or covered passage | Cast horizontal rays through each open lane, plus control rays at a column and back wall. Sample the ramp at intervals and compare mesh, walking and vehicle heights through the portal. Limit underground cuts to the photographed entrance and its transitions. | Approach from the road in each usable lane. Check the arrival node and the clearance beneath the slab. Record where the reference stops showing the interior. |

After moving a route or plaza, try the actions attached to it. For a festival stall, start the relevant game day, walk to the counter and interact with the attendant. Check visitor destinations and an ordinary day too. On low and high graphics, approach the physical sign until its letters can be read and check the same opening in near and far models. Keep a representative gameplay frame alongside any overlay-free comparison.

## Publish a comparison

Arrange representative scenes as **Before / After / Reference photo**. Label game captures with the pinned commit and location, and real photos with the capture date, source, and face shown. If redistribution rights are unclear, link the original in the reference column. Identify game-only props in captions and alt text.

For a multi-building request, reconcile three sets of IDs: inventoried, photographed, and actually inspected. Record the visible feature, any residual discrepancy, and the reason for uncertainty for each building. After publication, open the image URL embedded in the rendered page and decode the **entire image**. In the Gwanak pull request, one PNG was truncated even though the original opened and GitHub's image proxy returned HTTP 200.
