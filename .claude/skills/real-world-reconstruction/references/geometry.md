# From photographs to geometry and walkable surfaces

## Put sources in the same coordinate system

Check each source's coordinate reference system and axis order. Project the site into a local metric plane. Verify orientation and scale with well-separated control points such as a doorway, a street corner, and the end of a bridge. For a Y-up engine with north along negative Z, an offset of (east, north) from the origin maps to (x, z) = (east, -north). Keep conversions for other axes and units in one place. Record the source elevation datum, the game's vertical origin, and the entrance floor elevation separately.

### Locate a projecting feature from two photographs

For Building 139, the team measured bearings to the **same corner of the glass stair tower** from two Kakao viewpoints and checked the intersection against a third view from Naver. Run this synthetic courtyard example from the skill directory.

```sh
python3 scripts/intersect_bearings.py --ray 0 0 45 --ray 40 0 315 --check 20 -10 0
```

Each camera position is (east, north) in meters. Bearings run clockwise from north. The rays meet at (20, 20) m, and the predicted bearing from the independent viewpoint differs from the observed bearing by 0°. In a real photo, level the view and center the target before reading the bearing. For a level rectilinear image with zero roll, horizontal field of view H, width W, and pixel offset Δx from center, the horizontal bearing correction is `atan(2 × Δx/W × tan(H/2))`. A raw 360° panorama or a steeply pitched view needs a different projection.

If the rays are nearly parallel, move one viewpoint farther around the feature. If the intersection falls behind a camera or misses the check bearing, verify that both observations identify the same corner. Interpret the error at the working distance. At 40 m, a 3° discrepancy represents about 2.1 m sideways. If that is the width of the walkway, the observations leave the support location uncertain.

## Build the exterior

1. **Trace the ground floor, upper floors, and roof separately.** Mark the main block, wings, eaves, and courtyards on the aerial outline. Find the same corner in the street and courtyard photographs and check what it hides. Give an open undercroft its own ground-floor footprint and collision geometry. The feet of the columns should meet the courtyard and their tops should meet the underside of the slab.
2. **Count floors on both sides of a slope.** Match ground lines, thresholds, floor slabs, and parapets from the uphill and downhill roads. A building with four recorded stories above ground may show fewer rows of windows from uphill. Placing the entire structure at the highest ground elevation exposes a false plinth downhill.
3. **Give windows depth.** Read column spacing, floor bands, sash divisions, and the setback of the glass from the frame. Cut large openings into the wall and model their reveals, sills, and recessed glass. Instance frames and railings at close range and batch repeated parts at a distance. Painted shadows on a flat tile cannot reproduce the change in depth as a player moves. Check other buildings sharing any edited texture-atlas slot.
4. **Preserve the proportions of lettering.** For a Korean building sign, load the intended font before measuring the line. Add padding and give the sign mesh the canvas aspect ratio. Scale it uniformly on the wall. Adjust tracking, line breaks, or the width of the board to fit long names. Walk up with building-name overlays hidden and check legibility and the face that carries the number against the photograph.

## Connect the street to the entrance

Mark the mapped access point, the game's logical entrance node, and the modeled threshold. Draw a section from road center through curb, sidewalk, first tread, landing, last tread, and doorway. Trace which terrain, road, or stair code controls the **visible surface** and which controls the **height under the player's feet** on that segment.

Fix the elevations at both ends before choosing the tread count, rise, and run. If the OSM line ends at the road center, trim the stairs to the carriageway edge and join the landing to the sidewalk. Give overlapping stair and railing generators one owner for that segment. If players walk on a continuous ramp beneath visible treads, set an acceptable tread-to-foot gap in project units and check both ends for jumps. Preserve separate elevations for a bridge deck and the road beneath it.

When a surveyed footprint or entrance moves, update the map generator and any derived navigation or field map. Keep stable IDs used by saves, labels and quests. In the running game, search for the facility number, inspect its actual arrival node, then follow a route from an existing public path to the modeled door. Sample nearby path segments through the affected area for intersections with the new solid footprint. A connected graph can still route someone through a wall. At Gwanak 56-1 the new hall occupied part of the old stair route. The replacement passed between the two buildings. [As-built plan, corrected routes and checks](https://github.com/yj-yu/gwanak-rpg/blob/8e34f3c3931c774711b7e221efd8ef5ee5c5c894/project/reviews/campus-realism/field-review/physics-56-1.md)

## Shape mountains, cut slopes, and trails

Build nearby terrain from high-resolution contours and spot heights. Preserve contour continuity, both sides of valleys, ridges, and saddles during triangulation or interpolation. Before filling gaps with a coarser elevation model, compare heights on stable ground in the overlap. Record any seam correction and residual error if the vertical datum is unknown. Compare heights and normals on both sides of the campus tile boundary at matching coordinates before increasing distant mesh density.

Limit cuts for roads and sidewalks to their widths and approaches. Flattening across a valley damages the opposite slope. Snapping only the trail endpoints leaves the middle suspended above a saddle. Split the path at bends and grade changes and project both edges onto the surface at each station. Set deck heights and supports separately for boardwalks and bridges. Walk from the trailhead through junctions to the summit, then inspect the descent and the view from an adjacent ridge for floating paths, buried sections, and abrupt grades.
