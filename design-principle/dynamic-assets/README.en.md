# Dynamic asset design principles

**Dynamic asset baseline 0.1**　[한국어](README.md)　[All design principles](../README.en.md)

Dynamic assets are the models that move in the game: people, animals and vehicles. The **triangle budgets and three versions apply to every dynamic asset**. The detailed rules for shape and color cover only vehicles for now. Dashboards and driving controls follow the [UI/UX design principles](../ui-ux/README.en.md). **Baseline** describes the rules settled while rebuilding six groups of vehicles. **Proposal** marks an option to consider for the next models.

Write down three things before modelling: the **features that identify the subject from afar**, the **distance players usually see it from**, and its **triangle budget** from the table below.

The budget depends on **how common** and **how large** the subject is.

| Class | Examples | Standard version | Detailed version | Far version |
| --- | --- | ---: | ---: | ---: |
| Common and small | People, animals, cars, motorcycles, bicycles | about 5,000 | up to 10,000 | up to 1,500 |
| Common and large | Trucks, buses | about 10,000 | up to 20,000 | up to 3,000 |
| Rare and small | Tractors, parachutes | about 10,000 | up to 20,000 | up to 3,000 |
| Rare and large | Planes, helicopters, trains, boats | about 20,000 | up to 40,000 | up to 6,000 |

**Realistic people have their own budget.** At a picture height of 1080, a person from `public/people/` uses up to 130,000 triangles within 3 m, 26,000 up to 8 m, 6,500 up to 40 m and 1,800 beyond. That includes hair, which is drawn twice up close. Only 4 and 14 people on a PC, 2 and 6 on a phone, may hold the two closest levels, and everybody together takes about nine draws.

A subject is common if several often share one street view. It is small if it is no larger than a car. When in doubt, choose the class with the smaller budget.

### Realistic people (targets)

**Proposal** The new realistic people, who will replace citizens and the player avatar together, get their own targets below. **People in the game today keep to the table above.** The new people are not connected to the game yet, so these are targets set before measuring. Distances and counts will be corrected once measured in the game.

| Class | Very close (within 3 m, only a few people) | Detailed | Standard | Far |
| --- | ---: | ---: | ---: | ---: |
| Realistic people | up to 120,000 | up to 25,000 | about 5,000 | up to 1,500 |

- The two test people draw 114,000 and 118,000 triangles very close up. More than half is hair, which is drawn twice.
- The limits for a whole view, in triangles and draw calls, stay as in [section 4 of the working rules](../../CLAUDE.md). When a view goes over, cut the number of people in the very close version first.

**Every model has three versions: detailed, standard and far.** [Section 3](#3-the-three-versions-are-the-same-vehicle) says when each one shows, and [section 4](#4-build-within-the-budget) how to count.

| Helicopter | Airliner | Sightseeing boat |
| --- | --- | --- |
| ![Helicopter with separate doors, windows and dark paint](../changes/aircraft/helicopter-after.png) | ![Airliner with a row of windows and upturned wing tips](../changes/aircraft/airliner-after.png) | ![Sightseeing boat with several decks of windows and railings](../changes/boats/river-cruiser-after.png) |

## 1. Start with real proportions

**Baseline**

- Take overall length, width and height from real vehicles of the same class. Then match the dimensions that shape the impression, such as wheelbase, wheel diameter, rotor or wing span.
- Compare the side, front and top outlines with photographs before adding detail. A nose, roof line, pillar angle or axle that is slightly off makes it look like a different vehicle. Use photographs for visual comparison only and keep them out of the repository.
- Label unconfirmed dimensions and shapes as estimates in code, comparison notes and PRs. Never present them as measurements.
- Never make one vehicle type by recoloring or scaling another. A rural motorcycle is an underbone, not a scooter, and a sightseeing boat is not a large river bus.
- Street vehicles and the ones players drive use the same model.
- Collision size, boarding positions, lanes and berths must still fit after a visual change. Check them whenever dimensions change.

## 2. Keep the edges and lines

**Baseline**　Spend triangles in this order: **proportions, creases, doors and windows, paint edges, noticeable parts**. Smoothing round surfaces comes last, except on wheels and window corners. Those show facets first up close, so keep them round.

- Where the real vehicle has a crease, the model has one too. Rounding every edge makes vehicle types hard to tell apart. Build flat sheet metal from flat panels. Wrapping it in one curved surface bends the roof and pillars.
- Cut windows, door gaps and stripes into the surface. Thin panels laid on top flicker at a distance and appear to float from the side.
- Keep moving parts such as wheels, rotors and doors separate, with pivots at their real positions.
- Leave people out of the model. Separate character models ride as drivers and passengers.

## 3. The three versions are the same vehicle

**Baseline**

| Version | Used | Contains |
| --- | --- | --- |
| Detailed | Up close at medium graphics quality or higher | The standard version plus finer wheels, lamps, window frames, interior and small fittings |
| Standard | Up close at low quality, or a little further away at medium or higher | Proportions, creases, doors and windows, paint, noticeable parts |
| Far | At a distance, at every quality | Outline, colors, windows, main masses |

- All three share size, outline, colors and paint layout. Collisions, boarding positions and handling never change with graphics quality.
- The standard version alone must make the vehicle type clear. Phones start at low quality, so many players see this version.
- Spend the detailed version's triangles on detail players can see. A rounder standard version is not a detailed version.
- The far version drops small parts such as railings, handles and aerials, and thin lines such as door gaps, which break into dots at a distance.
- When you drop a part, check what was attached to it. Without their wire, light bulbs float in the air. Without frames, separate windows merge into one long band.
- Keep dark colors such as tires from turning lighter in the far version. A color change shows before a shape change does.
- Switch where the surface difference falls below one pixel on screen, calculated for a height of 1080 pixels and a 60 degree field of view. Extend the distance with the field of view when the camera zooms in.
- Capture neighboring versions side by side at the switch distance. If the difference shows, fix the lighter one or move the switch further away.
- **If a lighter version looks the same up close, the heavier one is wasting triangles.** Reduce it, or spend them on visible detail.

**Proposal**　Download the detailed version only when it is needed, so low-quality devices transfer no more data.

## 4. Build within the budget

**Baseline**

- Follow the budget table at the top. Count one car of a train, and one whole vehicle, person or animal for everything else. Include moving parts and glass, and a person's clothes, hair and belongings. Leave riders out of the vehicle and count them under their own budget.
- The far budget is 30% of the standard budget.
- The budget is not a target to fill. Reduce further when no difference is visible. If a model is clearly over, say in the PR what the triangles are for.
- Build to the budget from the start. Making tens of thousands of triangles and then cutting them means refining the same shape twice.
- Remove **hidden undersides and interiors, small triangles on flat surfaces, then roundness on small parts**, in that order. Features such as doors, windows and paint go last.
- For models that appear in groups, such as people and cars, also measure the total and the draw calls in a busy scene.

These are the triangle counts of models on `main`. The aircraft, boats, cars and emergency vehicles have all three versions. People and animals, two-wheelers, trucks and buses, and trains are being fitted to the budget and will be added once they reach `main`.

| Model | Detailed | Standard | Far | Switch to standard | Switch to far |
| --- | ---: | ---: | ---: | ---: | ---: |
| Street cars and emergency vehicles | 9,877 to 11,490 | 4,741 to 4,998 | 1,472 to 1,499 | 25 m | 60 m |
| Drivable cars and emergency vehicles | 7,457 to 12,113 | 4,697 to 5,525 | 1,242 to 1,596 | 25 m | 60 m |
| Light plane | 18,186 | 7,667 | 1,979 | 25 m | 90 m |
| Helicopter | 26,602 | 10,359 | 3,141 | 25 m | 90 m |
| A321neo class airliner | 39,293 | 18,112 | 4,960 | 80 m | 200 m |
| Rocket | 27,110 | 14,960 | 4,066 | 45 m | 140 m |
| Parachute | 6,464 | 3,858 | 781 | 25 m | 60 m |
| Fishing boat | 15,152 | 7,528 | 1,636 | 120 m | 180 m |
| River bus | 15,118 | 7,696 | 1,000 | 200 m | 400 m |
| Sightseeing boat | 28,182 | 13,556 | 1,228 | 200 m | 400 m |
| Car ferry | 25,866 | 11,662 | 1,074 | 220 m | 500 m |
| Passenger ship | 37,144 | 15,980 | 1,418 | 220 m | 500 m |

The [triangle reducer](../../scripts/lib/craft/mesh-reduce.mjs) takes its tolerance in meters and preserves paint edges. It can be used for other vehicles. Keep the tolerance below the height of lamps, plates and gaps raised off the surface, or the surface behind them shows through.

## 5. Color and markings

**Baseline**

- Never imitate the names, logos or distinctive liveries of real makers, airlines or operators. Create a generic scheme that still makes the vehicle type clear.
- Vehicles that must announce a role, such as police and 119, use the color layout and lettering seen in Korea. Korean lettering on the body stays Korean in the English game.
- Reserve glass, headlamp, tail lamp and tire colors for those parts. Street vehicles [identify parts by color](../../data/shaders/traffic-meta/veh.3.glsl) to light lamps at night and find wheels.
- Check day and night. Windows and lamps should glow only where intended, and dark paint should keep a readable outline.
- Subway trains carry the color of the line they serve on a body stripe, so players can recognize a train without reading its line name.
- When a headlamp or wheel moves, move the anchor for its light or pivot too.

## 6. Check before the PR

Use the [boat](../changes/boats/README.md) and [aircraft](../changes/aircraft/README.md) comparisons as examples.

- [ ] Does the PR body include Before, After and Diff images with the same camera, light and frame? For a new model, does it say why there is no Before?
- [ ] Does it list triangle counts for the previous model and the detailed, standard and far versions, and the switch distance? Is the model within its budget?
- [ ] Did you check the front, side, top and the usual in-game angle for flipped faces, flicker and gaps?
- [ ] Did you compare proportions with photographs and state what is estimated?
- [ ] Do all three versions exist and look like the same vehicle at the switch distances? Did you check at both low and medium quality?
- [ ] Did you check boarding, moving doors and wheels, collisions and night lamps in the game? If you used only a viewer, does the PR say so?
- [ ] After editing the shape source, did you bake again and pass the model's test? If several vehicle types share one file, did you merge the sources before baking?
- [ ] Did you reshoot the garage and job pictures with `node scripts/render-vehicle-stills.mjs`? The menus show these pictures, not the 3D model.
