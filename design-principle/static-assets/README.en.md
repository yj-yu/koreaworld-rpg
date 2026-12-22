# Static asset design principles

**Static asset baseline 0.1**　[한국어](README.md)　[All design principles](../README.en.md)

Static assets are models that stay in place. They fall into the seven kinds below. So far **only props have a triangle budget**. Other budgets, and baselines for shape and color, will be added as the models are refined.

## 1. Kinds

| Kind | Examples | How it is made | Triangle budget |
| --- | --- | --- | --- |
| Ordinary buildings | Apartments, villas, shops | Generated from map outlines | None yet |
| Landmarks | Lotte Tower, 63 Building, stations, bridges | Model files | None yet |
| Heritage surveys | Geunjeongjeon, Gwanghwamun | Model files converted from measured surveys | None yet |
| Campuses and interiors | Seoul National University buildings, cafes, homes | Model files | None yet |
| Street props | Benches, hydrants, bollards | Model files | **about 500 to 3,000 for the standard version** ([by class](#2-prop-budget)) |
| Trees and plants | Street trees, mountain trees | Generated in code | None yet |
| Roads and facilities | Roads, subway stations, harbours, rest areas | Generated in code | None yet |

Models designed by hand have [three versions](#3-three-versions-of-the-same-model): detailed, standard and far.

New contributed files must still meet the limits in the [asset contribution guide](../../docs/CONTRIBUTING-ASSETS.md#budgets), including kinds without a budget here.

## 2. Prop budget

**Baseline**　Props fall into three classes by size and complexity.

| Class | Examples | Standard | Detailed | Far |
| --- | --- | ---: | ---: | ---: |
| Small | Tongs, meters, manhole covers, bollards | about 500 | up to 1,000 | up to 150 |
| Medium | Benches, hydrants, postboxes, air conditioner units | about 1,000 | up to 2,000 | up to 300 |
| Large and complex | Bus stops, market stalls, pavilions, playgrounds | about 3,000 | up to 6,000 | up to 900 |

- This is not a target to fill. If a cut makes no visible difference, make it. A prop can be drawn thousands of times in one view.
- If a prop goes clearly over budget, say in the PR what the triangles are for.
- The [asset validator](../../public/contribute/asset-checks.mjs) does not tell versions apart yet and stops props listed in a contribution manifest at 5,000. Update it before accepting detailed versions of large props as contributions.

The 194 kinds of props in the game have a median of 470 triangles. 158 have 1,000 or fewer and 3 have more than 3,000. (Counted on `main`, December 22, 2026.)

## 3. Three versions of the same model

This works like the [three versions of dynamic assets](../dynamic-assets/README.en.md#3-the-three-versions-are-the-same-vehicle). It applies to **models designed by hand**, such as landmarks, campuses and interiors, and street props. It does not yet apply to buildings, trees and roads generated from maps or code. Heritage surveys will be decided separately.

**Baseline**

| Version | When it is used | What it holds |
| --- | --- | --- |
| Detailed | Up close at medium quality or higher | The standard version plus details visible up close, such as window frames, railings, eaves and joints |
| Standard | Up close at low quality, or a little further away at medium or higher | Real proportions, roof lines, windows and doors, material boundaries, prominent parts |
| Far | At a distance at every quality level | Silhouette, color, large masses, window lights at night |

- All three share position, size, silhouette and color. Collision, doors and walkable floors do not change between versions.
- The standard version alone must make clear which building or object it is.
- Spend the detailed version's triangles on visible details. A version that is only rounder is not a detailed version.
- Compare neighbouring versions side by side at the switching distance. If the difference shows, fix the lighter one or move the switch further out.
- Very small props may stop being drawn once they are too far to see, instead of having a far version.
- Street prop files are `name.glb` (standard), `name-hi.glb` (detailed) and `name-far.glb` (far), listed by `node scripts/prop-levels.mjs`. The [shared switch](../../public/app-ext/prop-levels.js) picks the distances from the placed size. Props made in code use `attachLevels` from the same file.

Static assets on `main` do not meet this yet. Of 1,664 landmark placements, 393 have a distant silhouette made from a few boxes, and the rest have one version only. Start with models that are new or being redesigned.
