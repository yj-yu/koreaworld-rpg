# Audit the whole current map

## Count the objects before taking pictures

For a request to review every building, count **instances placed in the scene**. The same model placed at two locations counts twice. Forty meshes that make up one building count once. For an unnumbered building, use its zone and a persistent scene ID.

| Where to look | What to extract | Easy to miss |
| --- | --- | --- |
| Three.js map loader, building registry, and separate landmark generators | Building ID and world position. Read placement transforms for instanced models. | Annexes sharing a main building record and passages added at runtime |
| Unity scenes and additive scenes, Unreal levels and streaming cells, Blender scene collections | Collect placements from the authoring files and reconcile them with the objects loaded in each zone. | Cells outside the spawn view, duplicate instances, and replacement meshes used at lower detail |
| Maps built from GeoJSON or GIS data | Preserve building relations and inner rings. Split roads and paths at branches or changes of surface. | Underpasses, steps, decks, grade-separated bridges, and disconnected segments |

Count source IDs by zone and compare them with objects actually loaded. List features seen only on a real-world map as candidates. Add them to the work queue if the user wants missing real-world features built. For a whole map, include road graph segments and junctions, trails, terrain tiles, or ridge zones. Keep terrain boundaries or tile IDs so gaps and overlaps are visible. Record any excluded floors or areas and why.

## Keep the inventory separate from review history

Export the inventory from the project's loader or scene API. The audit script consumes that export. Append observations as you go, leaving unvisited objects in the inventory so that omissions remain visible.

- **Inventory.** Use a JSON array or GeoJSON FeatureCollection with stable string `id`, `kind`, and `revision` fields. For GeoJSON, the script reads properties and falls back to `Feature.id` or Overpass `@id` for the identifier. Without an explicit kind, it recognizes OSM buildings, crossings, graded mountain trails with `sac_scale`, and ordinary highways. Decide whether a `building:part` belongs to its parent or counts as an annex. Unclassified features raise an error with their ID. Normalize kinds to the table below and retain other useful fields such as coordinates, outlines, and parent IDs.
- **Revision.** Identify the build or fingerprint the model and the terrain and materials it depends on. When a shared chunk or atlas changes, update every affected object's revision. If dependencies are unknown, use the whole build commit so earlier reviews reopen after a change.
- **History.** Append one JSONL row per object per round, in chronological order. Include a build or round in capture filenames to preserve earlier images. Resume from the most recent record when switching zones. If an ID disappears, document the removal or rename and keep that version's inventory and history together.
- **Evidence.** Put original links or source-record paths in `sources`. In `observation`, describe what is visible in the reference and what matches or differs in the corresponding game scene. Map view names to capture paths in `views`. Paths are relative to the history file. Open each image and identify the object and direction.

| Kind | Default view names |
| --- | --- |
| building, annex, passage | east, west, south, north, top |
| road | start, end, cross_section |
| crossing | approach, side |
| trail | trailhead, junction, profile |
| terrain | overview, profile, seam |
| landmark | approach, context |
| sports_ground | approach, sideline, top |
| waterbody | approach, shore, overview |

For a dead-end trail with no junction, set `"views":["trailhead","end","profile"]` on the inventory item. Add entrance or problem-face views to the five standard building views when needed. Specify views for new kinds. Decide which views to capture at the start. Mark a review blocked when the needed evidence is unavailable.

## Match facility records to street cameras

1. Join each facility number to a placed instance, wing, or compound using coordinates and neighbors. Keep the unmatched entries from both lists. A registry pin can fall in the driveway, and two numbers can share one photo. When files from different URLs look identical, compare their bytes if copies are available. Check the roof outlines against an aerial image or as-built plan before assigning either number.
2. Choose a real observation point on the approach of interest. Include candidate panoramas on the opposite approach and beside the entrance. Project each camera and the target into the game's ground plane. Check for a camera inside a building or a line of sight crossing a nearer footprint. These checks rank candidates; open the image to identify the facade, including trees or a passage through the nearer building.
3. Save the panorama ID and share link, capture date, metric camera position, bearing, pitch, rectilinear crop and eye height above local ground. One panorama can show two buildings in different directions. Record both the number of facilities and the number of distinct observation points. Use the [camera check](verification.md#check-the-camera-records) when the reference pose is known.
4. Inspect a row per site with an identifying institutional photo, the oriented street view and the game frame. Record one feature that can be located in both images, or what prevents the comparison. Keep the representative photo's own date and viewpoint. For the public change review, show the pinned base branch, revised game and actual photo. Label a previous PR revision explicitly if used for an intermediate comparison.
5. Recapture affected rows after integrating edits to neighbors, vegetation, lighting, terrain or shared materials. Generate the index from these final captures. Keep the site ID, camera ID, build and source with each row. Retain full images where the provider permits storage, and link to the original for publication when needed.

Report scene instances and external registry entries as separate populations with their overlap. In the Gwanak survey, 419 placed structures were photographed from five directions. The street comparison covered 239 numbered facilities from 200 panorama positions. The 46 rows with a recognizable feature describe what could be checked from that view; 87 still showed differences, 100 were obscured and six had a date conflict. [Dated observations by facility](https://github.com/yj-yu/gwanak-rpg/blob/8e34f3c3931c774711b7e221efd8ef5ee5c5c894/project/reviews/campus-realism/field-review/survey/거리뷰-대조.md)

## Report real facade coverage

On a building, annex or passage review row, optionally set `facade_coverage` to describe the real evidence the reviewer could identify. The five game captures document the model. Assess the following categories from the real sources.

| Value | Meaning for this site |
| --- | --- |
| `principal` | The principal elevations relevant to the review can be read. Name them and any unresolved returns or rear walls. |
| `partial` | A particular face or feature can be identified, but key elevations remain obscured, ambiguous or out of date. Record the visible span. |
| `aerial_only` | Only the plan or roof outline can be attributed to the site. Record which ground approaches or alternate photos were tried. |

For example, a shed visible from above with its door hidden behind the next building can have `"facade_coverage":"aerial_only"`, `"status":"blocked"` and `"blocked_reason":"occluded"` when the question is where to place the door. A clearly photographed facade can still have `"status":"differs"` when its window rows are wrong. Describe the finding and the next useful view in the review record.

The CLI's `facade_coverage` counts cover building, annex and passage instances in the selected scope. It reports `unreported` for unseen sites, stale revisions and current records without the field. Existing status counts and completion rules are independent of these coverage counts. [Worked comparisons at KAIST](facade-review.md)

## Find the next item and verify it again

Run these examples from the skill directory. The synthetic inventory returns three unseen building-related objects for the first command and eight unseen map objects for the second. For a real project, substitute the exported inventory.

```sh
python3 scripts/audit_map.py assets/inventory-example.json --scope buildings
python3 scripts/audit_map.py assets/inventory-example.json --scope map
```

You can also read road and building GeoJSON with OSM tags. Check the extract against the whole game and add game-only objects to the final inventory. Replace `game-build-42` with the current build identifier.

```sh
python3 scripts/audit_map.py campus.geojson --revision game-build-42 --scope map
```

For example, the Gwanak game's logical building registry is available in the browser as `window.__g.B`. After loading the game, the following expression exports basic rows, including buildings with no number. Before finalizing the inventory, check the passage generator for structures folded into a main building and add any landmarks loaded separately.

```js
const inventory = window.__g.B.map(b => ({
  id: "building:" + b.i,
  kind: "building",
  label: b.dong || b.name || String(b.i),
  center_xz: b.c
}));
console.log(JSON.stringify(inventory));
```

These two example rounds record a crossing that requires an approach and a side view. Replace source and capture paths with the project's evidence.

```jsonl
{"id":"crossing:gate","revision":"scene-v1","status":"differs","observation":"The site photo shows the curb dropping before the ramp. In the game a raised lip blocks the approach.","sources":["survey/gate.md"],"views":{"approach":"v1/gate-front.webp","side":"v1/gate-side.webp"},"next":"Locate the drop in the site photo and adjust the curb and walking surface together."}
{"id":"crossing:gate","revision":"scene-v2","status":"verified","observation":"The lowered curb connects the road to the ramp. I walked it in both directions.","sources":["survey/gate.md"],"views":{"approach":"v2/gate-front.webp","side":"v2/gate-side.webp"},"comparison_view":"side","resolution":"Kept the original entrance coordinates and matched the curb end to the bottom of the ramp."}
```

Update the inventory revision to the new build and rerun the check.

```sh
python3 scripts/audit_map.py inventory.json --reviews rounds.jsonl --scope map --mode improve
```

- **differs** records an observed discrepancy. Review mode counts it as examined. Improvement mode keeps it in the queue. If occlusion prevents a judgment, set **blocked**, describe the alternative sources you tried in `observation`, and record the evidence needed in `next`. Blocked items remain open in both modes. Use an optional `blocked_reason` such as `occluded`, `date_conflict`, `missing_source`, or `runtime` to report why. The `blocked_reasons` counts subdivide current blocked rows; older records without a reason appear under `unspecified`.
- **verified** records the reviewer's judgment from the required views and play conditions. After a fix, name the matched earlier and later view in `comparison_view` and explain what changed and how you checked it in `resolution`. Identical captures cannot establish a fix. If an earlier assessment was mistaken, document the new evidence and reason for correcting it.
- **reused_views** flags buildings sharing an identical set of views, even when the files have different names. Also inspect the camera target and visible subject. A change in time or an NPC moving through the frame can give the wrong subject a new image hash.
- **counts** summarizes states and **queue** lists outstanding items and reasons. Review the output for unseen items, stale revisions, missing evidence, remaining differences, blocked judgments, and IDs absent from the inventory. Exit code 0 means the records meet the chosen mode's requirements, 1 means work remains, and 2 means invalid input. Work through actionable items first. If only externally blocked items remain, report the reasons.
- The script checks local evidence files, distinct before and after captures, and the revision under review. Judge visual fidelity by inspecting the actual photographs and playing the scene. Use the camera check to test viewpoint consistency. [Before and after camera checks](verification.md)
