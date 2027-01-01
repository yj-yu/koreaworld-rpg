# Naver in Jeongja-dong and the towers around Pangyo Station

`node scripts/pangyo-towers/build.mjs [name ...]` builds the models and enters them in the shared catalogue.

- One file per model. `site` gives the place, `build` returns the GLB, collision and far shapes. `walks` are pavements without parking stalls.
- `kit.mjs`: rooms behind real panes, skins of changing panels, slats, trees with benches. One picture and two draws per model. Parts inside `detail()` end 170 m from the player.
- `ground.json` holds the heights of the game before the earthworks, `grades.json` the levelled streets and lots. The elevation data is older than the district. Do not sample `ground.json` again while the pads are installed. `north.json` is the same for the Techno Valley north of z 18690: `fit-north.py` levels it after the Copernicus GLO-30 surface model (© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved).
- Pictures: `VIEWS=views.json node scripts/pangyo2/look.mjs OUT`. Test: `node tests/pangyo-towers.mjs`.
- Plans and heights follow OpenStreetMap (OpenStreetMap contributors, ODbL). Photographs were looked at, never copied. Storey heights, rooms, roof gear, planting and lights are estimates. Walls carry building names in plain letters. Company names and logos stay out.
