# Regional construction site play contract

This cloud-only implementation adds a data-free, resumable work-order contract for existing construction-site geometry. It does not add a new site, coordinate, machine mesh, or claim that a mapped site is an active real-world project.

## Play path

1. The player controls the existing excavator and dump truck through the existing vehicle/input layer.
2. `scoop` commits only when the live tool pose is inside the source zone and the excavator is stopped.
3. `load` commits only when the live truck, bucket and bed zone agree.
4. `unload` commits only when the truck is stopped inside the target zone; the stage advances only after the exact unit count arrives.
5. A snapshot stores only order id, stage, delivered units, bed units, bucket flag and revision. Live positions are never restored from the save.

Invalid controls, stale revisions, vehicle substitution, unfinished loads and duplicate completion attempts return `false`. A caller should persist the returned snapshot atomically and pay only when `complete` becomes true.

## Existing systems reused

- `public/grounds/construction/theme.js` and `format.js` remain the source of site zones and site keys.
- `public/grounds/construction/machines.js` remains the visual machine implementation.
- `public/grounds/motion/machines/diggers.js` remains the automatic excavator/dump animation.
- `public/grounds/motion/claims.js` remains the still/moving ownership agreement; this module does not create a second motion system.

## Source and uncertainty

The construction site outline and existing site data remain governed by the repository's current OSM/Overture-derived construction ground pipeline and its documented licence notes. All work-order quantities, durations, prices and progress are game-model values. No new facility or active construction claim is generated here.

## Verification

`tests/construction-site.mjs` covers multi-stage excavation, loading, unloading, stale revision rejection, save/restore, invalid geometry, vehicle-control mismatch and completion idempotence. Browser/mobile heap, GPU, frame p50/p95, input, load, draw, triangle, network and resource-recovery measurements remain a CI/runtime integration responsibility because this connector cannot launch the repository's browser harness.