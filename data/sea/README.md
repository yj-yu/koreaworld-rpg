# Sea of the coasts

`tide-tables.json`: minutes and heights (cm above the datum of each port) of high and low water at 14 ports on eight days of December 2026.
Source: Korea Hydrographic and Oceanographic Agency, tide forecast, read from the daily tables of Korean Today (thekorean.today, "오늘의 물때").

`node scripts/fit-tides.mjs` turns them into the partial tides of `public/data/nature/tides.json` and prints how well 25 December 2026, which is left out of the fit, is met.
Check against independent work: the M2 tide of Yeosu lags 359.6 degrees in the Journal of the Korean Society for Marine Environment and Energy, and its amplitude at Incheon is 285.7 cm in the Journal of the Korean Society of Coastal and Ocean Engineers 25(6), 2013.

The tide in the game is a model. Do not use it for navigation or for a walk on the flats.

`salterns.json`: hectares of salt pans by township and county with their sources. `node scripts/bake-salt-pans.mjs` lays out as many blocks of open ground near the sea.
On Sinuido and Hauido part of the pans is water on the land cover map, so fewer fit there than the county counts.
