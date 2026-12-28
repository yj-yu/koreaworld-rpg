// The well known waterfalls of the mainland and Ulleungdo that no model shows yet. `at` comes from the source named and is the park, the path or the
// middle of the scenic area. `lip` is the steepest stretch of a stream bed within `reach` metres of it on the terrain of the game, `turn` the way downhill in sixteenths of a circle from
// east over south (scripts/nature/find-fall-lips.mjs).
//   h: height in m. steps: how the drop is shared, top first. w: width of the water in a normal month in m. rock: kind of stone (falls-rock.js).
//   steady: 0 lives on rain alone, 1 runs all year. climb: known for ice climbing.
// Sources: Gugok: Korea Tourism Organization, 50 m, frozen from late December to early February, climbed since 1975 (Telltrip 2026-01). Towangseong: OpenStreetMap, 150, 80 and 90 m
//   (Wikipedia). Biryong: Wikipedia. Daeseung: Wikidata, 88 m, thin outside the rains (Encyclopedia of Korean Culture, Namuwiki). Bongnae: OpenStreetMap, three steps, some 25 to 30 m, 3,000 t a
//   day from springs (Digital Ulleung Culture Grand). Wibong and Yongchu: Korea Heritage Service. Miin: 30 to 50 m, red rock of the Cretaceous (Digital Samcheok Culture Grand).
//   Suok: name of the bus stop beside it.
// ESTIMATED: the lips, heights of Biryong, Wibong, Yongchu and Suok, all widths, steps other than those of Towangseong and Bongnae, how steady they are.

export const FALLS = [
  { id: 'gugok', at: [37.79517, 127.61079], reach: 170, lip: [37.794791, 127.611583], turn: 11, h: 50, steps: [.12, .88], w: 3.2, rock: 'gneiss', steady: .45, climb: true },
  { id: 'towangseong', at: [38.15447, 128.49457], reach: 160, lip: [38.15447, 128.493459], turn: 13, h: 320, steps: [.47, .25, .28], w: 5, rock: 'granite', steady: .25, climb: true },
  { id: 'biryong', at: [38.16017, 128.50008], reach: 120, lip: [38.160422, 128.499128], turn: 2, h: 16, steps: [1], w: 3, rock: 'granite', steady: .55 },
  { id: 'daeseung', at: [38.12527, 128.34138], reach: 170, lip: [38.123882, 128.341539], turn: 3, h: 88, steps: [1], w: 3.4, rock: 'granite', steady: .15 },
  { id: 'bongnae', at: [37.49831, 130.8833], reach: 170, lip: [37.497679, 130.883459], turn: 14, h: 28, steps: [.4, .32, .28], w: 3.6, rock: 'lava', steady: 1 },
  { id: 'wibong', at: [35.911805, 127.263343], reach: 170, lip: [35.911679, 127.262867], turn: 2, h: 60, steps: [.62, .38], w: 3, rock: 'gneiss', steady: .3 },
  { id: 'yongchu', at: [35.683795, 127.766022], reach: 150, lip: [35.683038, 127.76507], turn: 14, h: 15, steps: [1], w: 4.5, rock: 'granite', steady: .7 },
  { id: 'miin', at: [37.18003, 129.05519], reach: 420, lip: [37.177254, 129.055666], turn: 11, h: 40, steps: [1], w: 3, rock: 'red', steady: .5 },
  { id: 'suok', at: [36.804338, 128.023298], reach: 260, lip: [36.806357, 128.022505], turn: 1, h: 20, steps: [.55, .2, .25], w: 3, rock: 'granite', steady: .5 },
];
