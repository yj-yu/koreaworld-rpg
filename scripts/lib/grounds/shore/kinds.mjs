// What a run of the map is built like. ESTIMATED from its width, its length and how open the water beside it is; the map only tells breakwater, pier and quay, and now and
// then that a pier floats. Korean breakwaters of fishing harbours are rubble mounds with a concrete cap and armour units on the weather side; upright caissons
// belong to the long outer breakwaters of trading ports in deep water; piers of the islands are mostly solid concrete landings.
export const WIDEST = 45;     // metres: anything wider is made ground
const DEEP = { long: 550, wide: 14, open: 8000 }; // metres: from here on a breakwater stands on caissons
const GROYNE = { long: 130, wide: 14 };
const SHELTER = 1500;         // metres of open water up to which stones are enough
const LIGHT_PIER = 4.2;       // metres of width up to which a pier stands on piles
const PONTOON = 60;           // metres of the longest pontoon among the lines without a width
const TRESTLE = 220;          // metres from which a pier is a jetty for ships

/** item: { kind, tags }, run: { long, wide, sea (share of it in water), river, sand (it begins at a beach), afloat (no end on land), open: [left, right], port, look, berths (it lies in a marina or among other such piers) } */
export function formOf({ kind, tags }, { long, wide, sea, river, sand, afloat, open, port, look, berths }) {
  if (kind === 'pier' && berths && wide <= LIGHT_PIER && tags.floating !== 'no') return 'float';
  if (tags.floating === 'yes') return 'float';
  const most = Math.max(...open);
  if (kind === 'breakwater') {
    if (river) return wide < 6 || long < 40 ? 'groyne' : 'stone';
    if (long > DEEP.long && wide > DEEP.wide && most > DEEP.open) return 'caisson';
    if (afloat && sea > .95 && most > SHELTER) return 'detached';
    if (sand && !port && long < GROYNE.long && wide < GROYNE.wide) return 'groyne';
    if (wide < 5) return most > SHELTER ? 'groyne' : 'quay';
    return most > SHELTER ? 'units' : 'stone';
  }
  if (kind === 'quay') return 'quay';
  if (['wood', 'metal', 'steel'].includes(tags.material) || tags.surface === 'wood') return 'deck';
  if (tags.material === 'stone' || tags.material === 'soil') return 'stone';
  if (tags.floating !== 'no' && !tags.shape) return sea > .9 && long < PONTOON && most < DEEP.open && look % 4 ? 'float' : 'deck';
  if (wide <= LIGHT_PIER) return 'deck';
  if (long > TRESTLE && wide < 16 && sea > .8) return 'trestle';
  return river && wide < 7 ? 'deck' : 'quay';
}

/** 0 to 3: how high the waves are that come in over so much open water. Decides the mass of the armour units (public/grounds/shore/armour.js) */
export const wavesOf = ({ open }) => [SHELTER, 6000, 11000].filter(m => Math.max(...open) >= m).length;

/** Metres of the top over the water. A breakwater rises with the waves before it (항만 및 어항 설계기준: 0.6 of their height and more over the highest tide) */
export function topOf(form, { open, river }) {
  const wave = [0, .5, 1, 1.6][wavesOf({ open })];
  if (river) return { float: .5, groyne: .8, stone: 1.2, deck: 1.3, quay: 1.1 }[form] ?? 1.5;
  return { units: 2.7 + wave, caisson: 3.2 + wave, stone: 2.5, groyne: 1.5, detached: 1.8 + wave / 2, quay: 2.1, deck: 2.7, trestle: 4, float: .55 }[form];
}

/** Faces and parapets: { faces: [left, right], parapet: [left, right] } */
export function sidesOf(form, { open, wide, river, look }) {
  const weather = open[0] >= open[1] ? 0 : 1;
  const pair = (out, lee) => (weather ? [lee, out] : [out, lee]);
  const both = Math.min(...open) > .6 * Math.max(...open) && Math.min(...open) > SHELTER; // water without shelter on either side
  if (form === 'units') return { faces: both ? ['units', 'units'] : pair('units', wide > 9 && look % 3 ? 'wall' : 'stone'), parapet: wide > 7 ? pair(true, both && wide > 12) : [false, false] };
  if (form === 'detached') return { faces: ['units', 'units'], parapet: [false, false] };
  if (form === 'stone') return { faces: pair('stone', !river && wide > 8 && look % 2 ? 'wall' : 'stone'), parapet: [false, false] };
  if (form === 'groyne') return { faces: ['stone', 'stone'], parapet: [false, false] };
  if (form === 'caisson') return { faces: ['wall', 'wall'], parapet: pair(true, false) };
  return { faces: form === 'quay' ? ['wall', 'wall'] : ['none', 'none'], parapet: [false, false] };
}
