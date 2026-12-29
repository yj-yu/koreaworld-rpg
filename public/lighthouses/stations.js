// Lighthouses of the coast that have no landmark model yet: where they stand, how they look and how they flash. This small table is read by
//   public/nature/sea-lights.js (the beams at night) and by list.js, everything else of a station is fetched when the player is near.
// Every figure told to the player is given in two places. Rhythm: "List of lighthouses in South Korea" (Wikipedia, after the NGA List of Lights, Publication 112) and
//   the Lighthouse Directory (ibiblio.org/lighthouse: krsok, krulji, krjind). Heights: Daejin 31 m and Hajodo 14 m by the regional offices of the Ministry of Oceans
//   and Fisheries (audit/regional-landmarks) and the Directory; Geojin 13 m by the Directory and the building of the game map; Hupo 11 m by the county, 10 m by the
//   Directory; Sokcho 28 m with its observatory by the Korea Institute of Aids to Navigation, one source, so it is built but not told. Years: the same pages,
//   Hupo also imaeil.com 2006031809293085423. Ranges differ between the sources except for Daejin, so only that one is told.
// Places: coordinates of that list, each checked against the land, sea and buildings of the game map (tests/lighthouses.mjs). Daejin and Geojin are moved 6 m and 3 m
//   off the outline of the building beside them, about the rounding of the source.
// Harbour mouths, PIERS: buoyage region B of IALA, red to starboard of a ship that comes in, green to port, on a red and on a white tower. Place, colour and rhythm by
//   marinetraffic.com (lights 1000023277, 1000023278 and 1000023297) and by the Lighthouse Directory (krsok, krgang), which has the heights and forms of the towers.
//   They stand up to 29 m from the listed point, on the breakwater as the 40 m cells of the game map have it.
//   Left out: lamps whose place is given in one source only (Geumjin south, both of Daejin) and the one of Geojin, whose breakwater the game map does not have.
// ESTIMATED: colours, widths, windows, railings and door sides.

/** high: m from the ground to the tip, red: turns red and white by turns, horn: has a fog signal,
 *  door: heading of the door, ground: least height of the foot */
export const STATIONS = [
  { id: 'daejin', name: '대진등대', lat: 38.503721, lon: 128.4287, form: 'observatory', high: 31, since: 1973, period: 12, flashes: 1, range: 20, ground: 0, door: 240 },
  { id: 'geojin', name: '거진등대', lat: 38.449463, lon: 128.464549, form: 'round', high: 13, since: 2008, period: 32, flashes: 1, red: true, ground: 0, door: 270 },
  { id: 'sokcho', name: '속초등대', lat: 38.213694, lon: 128.600167, mouth: 'sokcho', form: 'drum', high: 28, since: 2006, period: 45, flashes: 4, horn: true, ground: 0, door: 200 },
  { id: 'hupo', name: '후포등대', lat: 36.680556, lon: 129.462056, form: 'octagon', high: 11, since: 1968, period: 10, flashes: 1, horn: true, ground: 0, door: 180 },
  { id: 'hajodo', name: '하조도등대', lat: 34.311083, lon: 126.087889, form: 'gallery', high: 14, since: 1909, period: 10, flashes: 1, horn: true, ground: 0, door: 200 },
];

/** Towers on breakwaters. mouth: harbour they belong to, side: hand of a ship that comes in, lamp: colour of the light */
export const PIERS = [
  { id: 'sokcho-north', mouth: 'sokcho', lat: 38.205484, lon: 128.602325, side: 'starboard', lamp: 'red', form: 'pier', high: 11, period: 4, flashes: 1, ground: 2.4, door: 300 },
  { id: 'sokcho-south', mouth: 'sokcho', lat: 38.206218, lon: 128.599466, side: 'port', lamp: 'green', form: 'pier', high: 11, period: 4, flashes: 1, ground: 2.4, door: 300 },
  { id: 'geumjin', mouth: 'geumjin', name: '금진항 방파제등대', lat: 37.6479, lon: 129.050873, side: 'starboard', lamp: 'red', form: 'pier', high: 10, period: 5, flashes: 1, ground: 2.4, door: 0 },
];
/** What wakes together and shares one mesh: a lighthouse and the lamps of the harbour below it */
export const GROUPS = [...STATIONS, PIERS.at(-1)].map(s => [s, ...PIERS.filter(p => p !== s && s.mouth === p.mouth)]);
