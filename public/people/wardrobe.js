// From a saved avatar or a citizen profile of today's characters to the look of a realistic person (people.js).
// Pure: no THREE, no page, and the profile is only read. A saved avatar stays exactly as it was stored, so the old
// characters can still draw it. Everything today's wardrobe can choose is in one of the tables below; tests/people-wardrobe.mjs
// holds them against the wardrobe itself.
import { faceFor, readFaceCode, skinTone, PRESETS } from './faces.js';
import { beanieShare, maskShare, scarfShare } from '../npc/walk-style.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = x => (Number.isInteger(x) ? clamp(x, -2, 2) : 0), round = x => Math.round(x * 1000) / 1000;
const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), number = c => parseInt(c.slice(1), 16);
const linear = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4));
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const random = h => () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (r, list) => { let q = r() * list.reduce((a, x) => a + x[1], 0); for (const [k, w] of list) if ((q -= w) <= 0) return k; return list.at(-1)[0]; };

// ---- clothes: each part of today's wardrobe, what stands for it now, and its colour when none was chosen.
// '*' takes the chosen colour. A piece without a colour keeps the colours it is painted in; '*own' does so until a colour
// is chosen. `costume` marks the reward outfits: scripts/people/costumes.py sews them, costume-props.js makes their hard parts.
export const TOPS = {
  'm-casualhoodie': { wear: ['hoodie *'], own: '#47375b' },
  'm-casual2': { wear: ['tee *'], long: ['sweater *'], own: '#969083' },
  'm-suit': { wear: ['shirt-tie #f1f0ec', 'blazer *'], own: '#21282e' },
  'm-worker': { wear: ['tee *', 'work-vest-orange'], long: ['shirt *', 'work-vest-orange'], own: '#969083' },
  'm-beach': { wear: ['tank *'], long: ['sweater *'], own: '#969083' },
  'm-punk': { wear: ['tee #b9b9b6', 'vest *'], long: ['sweater #b9b9b6', 'vest *'], own: '#242424' },
  'm-adventurer': { wear: ['shirt *'], own: '#464025' },
  'm-farmer': { wear: ['tee *'], long: ['shirt *'], props: ['bib #333f47'], own: '#756440' },
  'm-spacesuit': { wear: ['suit-space'], props: ['space-rig *'], own: '#a35e31', costume: 'spacesuit' },
  'm-king': { wear: ['tunic-king'], props: ['plate-armour *'], own: '#636463', costume: 'king' },
  'm-swat': { wear: ['sweater #4f535a', 'vest-tactical *own'], props: ['pouches *'], own: '#312e2b', costume: 'swat' },
  'f-casual': { wear: ['tee *'], long: ['sweater *'], own: '#b4b4b4' },
  'f-formal': { wear: ['blouse *'], own: '#466843' },
  'f-suit': { wear: ['shirt #f1f0ec', 'blazer *'], own: '#312e2b' },
  'f-worker': { wear: ['tee *', 'work-vest-orange'], long: ['shirt *', 'work-vest-orange'], own: '#b4b4b4' },
  'f-punk': { wear: ['tee #242424', 'cardigan *'], own: '#681d65' },
  'f-adventurer': { wear: ['shirt *'], own: '#585236' },
  'f-scifi': { wear: ['sweater #312e2b', 'jacket-scifi *own'], own: '#104e6d', costume: 'scifi' },
  'f-medieval': { wear: ['tunic-medieval *own'], own: '#312e2b', costume: 'medieval' },
  'f-witch': { wear: ['dress-witch *own'], own: '#421968', costume: 'witch' },
  'f-soldier': { wear: ['tee *', 'vest-tactical'], long: ['sweater *', 'vest-tactical'], props: ['pouches #2b2a29'], own: '#312e2b', costume: 'soldier' },
};
export const LEGS = {
  'm-casualhoodie': ['shorts', '#333f47'], 'm-casual2': ['jeans', '#333f47'], 'm-suit': ['slacks', '#21282e'], 'm-worker': ['cargo', '#756440'], 'm-beach': ['shorts', '#7d2734'], 'm-punk': ['jeans', '#333f47'],
  'm-adventurer': ['chinos', '#756440'], 'm-farmer': ['jeans', '#333f47'], 'm-spacesuit': ['trousers-space', '#303c3f'], 'm-king': ['slacks', '#636463'], 'm-swat': ['cargo', '#4f535a', 'knee-pads #1c1d1f'],
  'f-casual': ['jeans', '#9e6238'], 'f-formal': ['skirt-knee', '#466843'], 'f-suit': ['slacks', '#312e2b'], 'f-worker': ['cargo', '#756440'], 'f-punk': ['jeans', '#312e2b'],
  'f-adventurer': ['shorts', '#585236'], 'f-scifi': ['trousers-scifi', '#312e2b'], 'f-medieval': ['slacks-wide', '#312e2b'], 'f-witch': ['leggings', '#31251c'], 'f-soldier': ['cargo', '#4f535a', 'knee-pads #1c1d1f'],
};
export const FEET = {
  'm-casualhoodie': ['sneakers', '#47375b'], 'm-casual2': ['sneakers', '#7d2734'], 'm-suit': ['derby', '#242424'], 'm-worker': ['ankle-boots', '#3f3f3f'], 'm-beach': ['slides', '#7d2734'], 'm-punk': ['derby', '#242424'],
  'm-adventurer': ['ankle-boots', '#3f3f3f'], 'm-farmer': ['ankle-boots', '#756440'], 'm-spacesuit': ['winter-boots', '#a35e31'], 'm-king': ['ankle-boots', '#636463'], 'm-swat': ['winter-boots', '#312e2b'],
  'f-casual': ['sneakers', '#3f3f3f'], 'f-formal': ['flats', '#68220c'], 'f-suit': ['pumps', '#312e2b'], 'f-worker': ['ankle-boots', '#312e2b'], 'f-punk': ['ankle-boots', '#312e2b'],
  'f-adventurer': ['winter-boots', '#756440'], 'f-scifi': ['runners', '#747474'], 'f-medieval': ['ankle-boots', '#6e4624'], 'f-witch': ['ankle-boots', '#5c4e32'], 'f-soldier': ['winter-boots', '#3f3f3f'],
};
// Heads bring hair, sometimes a beard and a hat. Hair chosen on its own (profile.hair) names a head or one of the cuts, of
// either sex: the wardrobe lets everybody wear all of them, and every style fits both bodies.
export const HEADS = {
  'm-casualhoodie-head': ['curls', '#492e18'], 'm-casual2-head': ['comma', '#492e18'], 'm-suit-head': ['side-part', '#492e18'], 'm-beach-head': ['up', '#492e18'], 'm-adventurer-head': ['down', '#492e18', { beard: 'full' }],
  'm-worker-head': ['crop', '#492e18', { beard: 'moustache', hat: 'helmet #d9a51c' }], 'm-farmer-head': ['part', '#492e18', { hat: 'straw #d9c9a0' }], 'm-king-head': ['slick', '#c2c2c2', { beard: 'full', hat: 'crown #c79a3a' }],
  'm-punk-head': ['crop', '#7c0f1f', { beard: 'chin' }], 'm-spacesuit-head': ['crop', '#492e18', { hat: 'helmet-space #a35e31' }], 'm-swat-head': ['crop', '#2b2622', { hat: 'helmet-tactical #2c2f33' }],
  'f-casual-head': ['mid', '#8b7547'], 'f-suit-head': ['bob', '#8b7547'], 'f-adventurer-head': ['bun', '#3e3429'], 'f-soldier-head': ['long', '#3e3429'], 'f-scifi-head': ['bob-open', '#292829'], 'f-formal-head': ['bun-top', '#68220c'],
  'f-worker-head': ['girl-bob', '#3e3429', { hat: 'helmet #d9a51c' }], 'f-punk-head': ['pony', '#681d65'], 'f-medieval-head': ['mid', '#b8b8b8', { hat: 'hood #492e18' }], 'f-witch-head': ['long', '#292829', { hat: 'pointed #421968' }],
};
export const CUTS = { 'm-crop': 'crop', 'm-volume': 'part', 'm-wolf': 'leaf', 'f-lowpony': 'pony-low', 'f-curl': 'c-curl', 'f-layer': 'hush' };
export const TRIMS = ['varsity', 'stripe', 'track', 'argyle', 'pin', 'check', 'work', 'puffer'];

// ---- face: today's drawn eyes, brows and mouths as changes to a real face
const EYES = [
  {}, { face: { eyeSize: .25, eyeOpen: .2 } }, { face: { eyeSize: .7, eyeOpen: .45 } }, { face: { eyeFold: -.5, eyeOpen: -.8 }, crease: .05, mood: { blink: .15 } }, { face: { cheekFull: .3 }, mood: { smile: .6, blink: .32 } },
  { face: { eyeSize: -.9, eyeWide: -.7, eyeOpen: .15 } }, { face: { eyeTilt: .35, eyeWide: -.2 }, mood: { smile: .5, blink: .14 } }, { face: { eyeOpen: -.7 }, mood: { blink: .3 } }, { face: { eyeTilt: .95, eyeInner: .6, eyeWide: .35, eyeSize: .2 } }, { face: { eyeTilt: -.9, eyeSize: .55 } },
  { face: { eyeOpen: .3, eyeWide: .2 }, lashes: 1.8 }, { iris: '#1d1512' }, { iris: '#3f7fc4' }, { iris: '#3f8f62' }, { face: { eyeOpen: .9 }, mood: { brows: .8 } },
  { face: { eyeSize: .95, eyeOpen: .5 }, crease: .6 }, { face: { eyeWide: .85, eyeTilt: .3, eyeOpen: -.1 } }, { face: { eyeTilt: .9, eyeWide: .9, eyeOpen: -.5 } }, { face: { eyeSize: .85, eyeTilt: -.5, eyeOpen: .6 } },
  { face: { eyeOpen: -.5, eyeTilt: -.45 }, crease: .9, mood: { blink: .1 } }, { face: { eyeOpen: .75, eyeWide: -.65 } }, { face: { eyeFold: .75, eyeOpen: .15 }, crease: 1 }];
const BROW = [null, ['straight'], ['soft'], ['full', { density: 1, powder: .7 }], ['natural', {}, { browTilt: -.95 }], ['arched', {}, { browTilt: .95 }]];
const MOUTH = [
  {}, { mood: { smile: .35 } }, { mood: { smile: .3 }, face: { mouthTilt: .8, mouthWidth: -.6, lipUpper: .5 } }, { mood: { smile: .95, open: .3 } }, { mood: { round: .75, open: .1 } }, { mood: { smile: .4, open: .5 } },
  { mood: { round: .3, frown: .2, smile: 0 }, face: { lipLower: .9, lipUpper: .7, mouthWidth: -.6 } }, { mood: { smile: 0, frown: .12 }, face: { mouthTilt: -.3, mouthWidth: .3, lipUpper: -.3 } }, { mood: { smile: .8 } }, { mood: { smile: .5, open: .12 }, face: { mouthWidth: .7, cheekFull: .3 } }];
const CHEEK = [null, { blush: .45 }, { freckles: 1 }, { mole: 1 }, { blush: 1 }];
const FORM = [{}, { form: { long: .3 } }, { form: { heart: .95 }, face: { jawWidth: -.9, faceFull: -.3 } }, { form: { round: .95 }, face: { cheekFull: .8 } }, { face: { chinHeight: -.95, jawWidth: .3 } }];
const NOSE = [{}, { face: { noseWidth: -.6, noseVolume: -.55 } }, { face: { noseBridge: .95, noseWidth: -.2 } }];
const BEARD = [null, 'stubble', 'moustache', 'chin', 'full'];
const BUILD = [{ light: .85 }, { light: .4 }, {}, { heavy: .32 }, { heavy: .7 }];          // today's five body widths
export const OPTIONS = { face: EYES.length, brow: BROW.length, mouth: MOUTH.length, cheek: CHEEK.length, fs: FORM.length, ns: NOSE.length, bd: BEARD.length };

// ---- body: height of the plain body and what each shape adds to it, metres (measured on the body packs)
const TALL = { f: { base: 1.6237, tall: .2889, short: -.2107, old: -.0073, child: -.3045 }, m: { base: 1.7404, tall: .2892, short: -.2037, old: -.0307, child: -.3341 } };
const STATURE = { f: 1.61, m: 1.74 };          // look.js baseHeight

// Middle colour of each piece's texture, linear: a tint is the wanted colour divided by it.
const PLAIN = { jeans: [.141, .216, .332], 'jeans-wide': [.223, .305, .434], 'jeans-barrel': [.102, .133, .202], 'skirt-denim': [.216, .301, .423], polo: [.7, .7, .7], 'top-shoulder': [.9, .9, .9], 'top-strap': [.82, .82, .82], 'blouse-tied': [.81, .81, .82], 'long-boots': [.8, .784, .753], 'fur-boots': [.8, .784, .753], sneakers: [.803, .79, .765], runners: [.8, .785, .757], derby: [.8, .784, .753], 'ankle-boots': [.8, .784, .753], 'winter-boots': [.8, .784, .753], flats: [.8, .784, .753], pumps: [.8, .784, .753], slides: [.807, .8, .768] }, CLOTH = [.6, .585, .565];
const tint = (piece, hex) => { const p = PLAIN[piece] || CLOTH; return linear(hex).map((x, i) => round(clamp(x, .004, .82) / p[i])); };          // no cloth reflects more than white cotton
export const piece = (name, hex) => ({ name, tint: tint(name, hex) });
// Pieces painted in several colours: they show their own, or lean towards a chosen one as far as the trimmings bear it.
const PAINTED = { 'trousers-space': [.66, .655, .63], 'trousers-scifi': [.03, .029, .03], 'work-vest': [.62, .80, .06], 'jacket-leather': [.05, .042, .038], overalls: [.141, .216, .332], 'jeans-skinny': [.061, .074, .133], 'shorts-denim': [.074, .089, .15], 'skirt-plaid': [.22, .22, .22] };
const painted = (name, hex, own) => { const p = PAINTED[name] || (own && linear(own)); return { name, tint: hex && p ? linear(hex).map((x, i) => round(clamp(x / p[i], .2, 3))) : [1, 1, 1] }; };
const OWN = /^(jacket-(varsity|varsity-green|denim|shearling)|cardigan-nordic|sweater-cable|biker-boots|slip-ons|mary-janes)$/;          // shown as they were painted
export const keepsColour = name => OWN.test(name);
// the same garment in one given colour, to be dyed later (walkers.js)
export const inColour = (name, hex) => (keepsColour(name) || PAINTED[name] ? painted(name, keepsColour(name) ? null : hex) : piece(name, hex)).tint;
// Denim is blue, grey or black. Trousers of another colour are cotton.
const denim = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return b >= r - 4 && b >= g - 6 && Math.max(r, g, b) < 190; };
const trousers = (name, hex) => (name === 'jeans' && !denim(hex) ? 'chinos' : name);

// Skin as today's characters show it is 14 L* lighter at the average than it was measured (look.js SHOW_L); the new light needs no help.
function skinOf(hex) {
  const [r, g, b] = linear(hex), f = t => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return skinTone((116 * y - 16) * .82, 500 * (x - y), 200 * (y - z));
}
const irisOf = hex => linear(hex).map(x => round(x * .55 + .006));

// ---- the profile as the wardrobe would read it (avatar.js normalize), old and damaged ones included
const SETS = { hoodie: 'm-casualhoodie', casual: 'm-casual2', 'casual-f': 'f-casual', office: 'm-suit', 'office-f': 'f-suit', lab: 'm-casual2 m-worker m-casualhoodie m-casual2', 'punk-f': 'f-punk', astro: 'm-spacesuit', 'pastel-hoodie': 'm-casualhoodie', 'mint-picnic': 'f-casual', 'lavender-campus': 'f-adventurer', 'butter-beach': 'm-beach' };
const SET_COLOURS = { 'pastel-hoodie': ['#f7c6d9', '#a8c8e8', '#fff6e0'], 'mint-picnic': ['#bfe3d0', '#f3e6d3', '#f7c6d9'], 'lavender-campus': ['#d9c8f0', '#c9d7f5', '#fff6e0'], 'butter-beach': ['#fff1b8', '#bfe3d0', '#f2f2f2'] };
const SLOTS = ['head', 'top', 'legs', 'feet'], TABLE = { top: TOPS, legs: LEGS, feet: FEET };
const setOf = id => { const s = SETS[id]?.split(' '); return s && SLOTS.map((_, i) => s[i] || s[0]); };
const knows = (slot, id) => typeof id === 'string' && (slot === 'head' ? Object.hasOwn(HEADS, id) : id.endsWith('-' + slot) && Object.hasOwn(TABLE[slot], id.slice(0, -slot.length - 1)));
const within = (x, n, other) => (Number.isInteger(x) && x >= 0 && x < n ? x : other);

export function readProfile(raw) {
  const p = raw && typeof raw === 'object' ? raw : {}, id = SETS[p.outfit] ? p.outfit : p.preset, body = p.body === 'm' || p.body === 'f' ? p.body : setOf(id)?.[0][0] || 'm';
  const set = setOf(id)?.[0][0] === body ? setOf(id) : setOf(body === 'm' ? 'hoodie' : 'casual-f'), out = { body, colors: {}, acc: p.acc && typeof p.acc === 'object' ? p.acc : {}, trim: TRIMS.includes(p.trim) ? p.trim : null, outer: p.outer, sleeve: !!p.sleeve };
  SLOTS.forEach((s, i) => { out[s] = knows(s, p[s]) && p[s][0] === body ? p[s] : `${set[i]}-${s}`; });
  out.hair = typeof p.hair === 'string' && (Object.hasOwn(CUTS, p.hair) || Object.hasOwn(HEADS, p.hair)) ? p.hair : null;
  for (const k of ['eyeSize', 'eyeGap', 'eyeTilt', 'irisSize', 'ht', 'hs', 'bw']) out[k] = step(p[k]);
  out.face = within(p.face, EYES.length, 1); out.brow = within(p.brow, BROW.length, 0); out.mouth = within(p.mouth, MOUTH.length, 1); out.cheek = within(p.cheek, CHEEK.length, 1); out.fs = within(p.fs, FORM.length, 1); out.ns = within(p.ns, NOSE.length, 1); out.bd = within(p.bd, BEARD.length, 0);
  out.irisColor = isHex(p.irisColor) ? p.irisColor : null; out.heightM = Number.isFinite(p.heightM) && p.heightM >= .8 && p.heightM <= 2.3 ? p.heightM : null;
  const old = p.version !== 2 && SET_COLOURS[id] && setOf(id)[0][0] === body ? SET_COLOURS[id] : [];
  for (const [k, c] of [['top', old[0]], ['bottom', old[1]], ['shoes', old[2]], ['hair'], ['skin']]) { const x = p.colors?.[k] ?? c; if (isHex(x)) out.colors[k] = x.toLowerCase(); }
  return out;
}

// ---- accessories
const EXTRAS = {
  glasses: { round: 'glasses-round', square: 'glasses-square', sun: 'sunglasses' }, mask: null, ear: { studs: 'ear-studs', hoops: 'ear-hoops', phones: 'headphones' },
  hat: { beanie: 'beanie', cap: 'cap', bucket: 'bucket-hat', beret: 'beret', bow: 'hair-bow', duty: 'duty-cap', helmet: 'helmet', fire: 'helmet-fire', ride: 'helmet-open', full: 'helmet-full', straw: 'straw', tactical: 'helmet-tactical', riot: 'helmet-riot' }, back: { backpack: 'backpack', cross: 'crossbody' }, scarf: { wrap: 'scarf' },
};
const EXTRA_COLOUR = { glasses: '#1d1d1d', mask: '#f2f3f4', ear: '#d9b45a', hat: '#2c2b30', back: '#2f3338', scarf: '#8a2f35' };
export const accessory = (kind, item) => (kind === 'mask' ? 'mask' : EXTRAS[kind]?.[item] || null);
// Glasses on Korean streets by age: [shape, how often, colours]. Estimates. Thin metal and large light frames are for the young, slim ones for the old.
const FRAMES = { gold: '#9c8460', silver: '#8f9296', dark: '#33343a', black: '#1a1a1c', brown: '#4a2f20', amber: '#7a5232', clear: '#b9b4ab', wine: '#4b2027' };
const GLASSES = age => (age < 40
  ? [['round', 24, 'gold silver silver dark black'], ['square', 26, 'black black brown dark'], ['big', 20, 'black brown amber clear clear'], ['oval', 14, 'silver gold dark'], ['slim', 6, 'dark silver'], ['brow', 10, 'black brown']]
  : age < 60 ? [['round', 14, 'gold silver dark'], ['square', 34, 'black dark brown wine'], ['big', 8, 'brown black'], ['oval', 14, 'gold silver'], ['slim', 16, 'dark silver black'], ['brow', 14, 'black brown dark']]
    : [['round', 6, 'gold silver'], ['square', 28, 'brown wine black dark'], ['oval', 30, 'gold gold silver'], ['slim', 28, 'gold silver dark'], ['brow', 8, 'brown black']]).map(([k, n, c]) => [['glasses-' + k, c.split(' ')], n]);
// What sets people of the street apart beyond the citizen's profile. Its own stream of chances, so nothing else about anybody changes. Shares are estimates.
function ownLook(look, props, { id, sex, years, job, bw }) {
  const r = random(hash('own:' + id)), m = sex === 'm', any = [r(), r(), r(), r(), r(), r(), r(), r()], adult = years >= 18;
  // build: nobody is exactly one of five widths, and some train or work with their hands
  const wide = (look.shape.heavy || 0) - (look.shape.light || 0) + (any[0] + any[1] - 1) * (adult ? .26 : .12); delete look.shape.heavy; delete look.shape.light;
  if (Math.abs(wide) > .03) look.shape[wide > 0 ? 'heavy' : 'light'] = round(Math.min(.95, Math.abs(wide)));
  if (adult && years < 65 && any[2] < (job === 'worker' ? .6 : m ? .24 : .1) && bw > -2) look.shape.strong = round((m ? .35 : .2) + any[3] * (m ? .45 : .25));
  // sun: outdoor work and the old of the fields and markets are darker, on top of the undertone that the face code gives
  const under = ((readFaceCode(look.code)?.under ?? 4) - 4) / 4, sun = job === 'worker' ? .5 + any[4] * .5 : years > 60 && any[4] < .3 ? .5 : years > 17 && any[4] < (m ? .12 : .05) ? .6 : 0;
  look.skin = look.skin.map((x, i) => round(x * [1 - sun * .10, 1 - sun * .17, 1 - sun * .20][i] * (1 + under * [.014, .004, -.045][i])));
  const worn = props.get('glasses'); if (worn && worn.name !== 'sunglasses') { const [name, colours] = pick(r, GLASSES(years)); props.set('glasses', { name, colour: FRAMES[colours[Math.floor(any[5] * colours.length)]] }); }
  if (adult && !props.has('ear') && any[6] < (m ? (years < 32 ? .10 : 0) : years < 40 ? .38 : years < 65 ? .3 : .1)) props.set('ear', { name: any[7] < (m || years > 50 ? .1 : .35) ? 'ear-hoops' : 'ear-studs', colour: any[5] < .5 ? '#d9b45a' : any[5] < .85 ? '#c9ccd0' : '#efe8df' });
}
// ---- what the cold puts on a head, a neck and a face, and what hangs from a shoulder: only for people of the street, out of doors.
// How many wear a scarf, a knitted hat or a mask is what npc/walk-style.js says for the day (scarfShare, beanieShare, maskShare:
// 12%, 8% and 10% near freezing). Who wears them, in which colours, and the bags are estimates (추정), nobody has counted them:
// a scarf goes with a coat far more often than with the high collar of a padded jacket, knitted hats sit mostly on the young,
// masks are white, black or grey, and a young man has a backpack about every second time. Simplified: the dust of the day is
// not known here, so the extra masks of a bad air day (maskShare's third argument) are left out.
const SCARVES = ['#3b3f47', '#8a8d92', '#c9b79a', '#7a2a2e', '#22304a', '#1b1c20', '#5b6b4a', '#b9a48a', '#d9d4c8', '#6b5a49'], BEANIES = ['#1b1c20', '#1b1c20', '#2a2d36', '#3b3f47', '#22304a', '#6b6f76', '#5a2a2e', '#d8d2c4', '#8a7358', '#3f4d43'];
const SLINGS = ['#1c1d20', '#1c1d20', '#2a2c31', '#3a2c22', '#55585e', '#6b4a30', '#d8cfbd', '#23304a'];
// A hood pulled up. Padded jackets have one, and in a Seoul street it mostly stays down: at 5 below zero only a few heads are under
// one, more in hard frost, and about three times as many while snow or rain falls on people who carry no umbrella in their hand
// anyway. HOOD_UP are the shares of padded jackets with the hood up below -8, below -3 and below 1 degree, HOOD_WET the factor in
// snow and rain: all estimates (추정), nobody has counted them. Simplified: the wind is not known here (a windy day would add
// more), the hood is plain cloth in the jacket's colour, and jackets with the hood down show none. Nobody pulls a hood over a
// knitted hat, a cap or headphones.
const HOOD_UP = [.12, .06, .02], HOOD_WET = 3, HOODED = /^puffer(-long|-short)?$/;
export const hoodShare = (temp, wet) => Math.min(.4, (temp < -8 ? HOOD_UP[0] : temp < -3 ? HOOD_UP[1] : temp < 1 ? HOOD_UP[2] : 0) * (wet ? HOOD_WET : 1));
const hexOf = t => '#' + t.map((x, i) => Math.round(255 * (c => (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055))(clamp(x * CLOTH[i], 0, 1))).toString(16).padStart(2, '0')).join('');          // the colour a tint gives plain cloth
function outdoors(look, props, { id, sex, years, job, temp, wet }) {
  const r = random(hash('cold:' + id)), u = [r(), r(), r(), r(), r(), r(), r(), r()], one = (a, x) => a[Math.floor(x * a.length)], kid = years < 13, young = !kid && years < 35, over = look.wear.at(-1)?.name || '';
  if (job !== 'worker') {          // a work vest and a hard hat or cap stay as they are
    if (!props.has('scarf') && u[0] < scarfShare(temp, 0) * (/^coat/.test(over) ? 2.3 : /^puffer(-long)?$/.test(over) ? .6 : .8) * (kid ? .7 : 1)) props.set('scarf', { name: 'scarf', colour: one(SCARVES, u[1]) });
    if (!props.has('hat') && u[2] < beanieShare(temp, 0) * (kid ? 1.4 : young ? 1.5 : years < 65 ? .6 : .9) * (job === 'office' ? .5 : 1)) props.set('hat', { name: 'beanie', colour: one(BEANIES, u[3]) });
  }
  const outer = look.wear.at(-1); if (job !== 'worker' && !props.has('hat') && HOODED.test(over) && props.get('ear')?.name !== 'headphones' && r() < hoodShare(temp, wet)) props.set('hat', { name: 'hood', colour: hexOf(outer.tint) });
  if (!props.has('mask') && u[4] < maskShare(temp, 0)) props.set('mask', { name: 'mask', colour: u[5] < .68 ? '#eef0f1' : u[5] < .92 ? '#1c1d20' : '#9aa0a6' });
  // bags: the pack that every young man's profile brings stays on half of them, a quarter wear a small bag across the chest instead
  const back = props.get('back'), sling = () => props.set('back', { name: 'crossbody', colour: one(SLINGS, u[7]) });
  if (back?.name === 'backpack' && job === 'youth') { if (u[6] >= .5) { props.delete('back'); if (u[6] < .76) sling(); } }
  else if (!back && years >= 15 && job !== 'worker' && u[6] < (sex === 'm' ? (years >= 60 ? .25 : .12) : .1)) sling();
}
// In the cold a coat is worn buttoned up. Most coats of the street are the one that is closed to the neck; where one stays open,
// or a jacket shows what is under it, that is more often a dark knit than a white one. The shares are estimates (추정) from
// winter photographs of Seoul streets. Its own stream of chances, so nothing else about anybody changes.
const UNDER = ['#1f2024', '#2a2c31', '#3a3c42', '#23304a', '#55585e', '#6b5a49', '#4a3a30', '#5d3338', '#3f4d43', '#8b8d90', '#a99b86'];
function buttoned(look, { id, job, temp }) {
  const r = random(hash('closed:' + id)), [shut, dark, which] = [r(), r(), r()], over = look.wear.at(-1), under = look.wear.at(-2); if (!/^(coat|puffer|jacket|fleece|windbreaker)/.test(over?.name)) return;
  if (/^coat(-long)?$/.test(over.name) && shut < (over.name === 'coat' ? .8 : .55) - (temp > 10 ? .3 : 0)) over.name = 'coat-mac';
  if (temp < 12 && dark < (job === 'office' ? .5 : .7) && /^(sweater|knit-fit|sweatshirt|top-crop|sweater-aran)$/.test(under?.name)) under.tint = tint(under.name, UNDER[Math.floor(which * UNDER.length)]);
}
const named = s => { const [name, colour] = s.split(' '); return { name, colour }; };

// Things a role wears on top (role-people.js, police): hat, chest list, sleeve colour, colours of cloth.
function roleProps(gear, out) {
  if (gear.hat) { out.delete('hat'); out.set('hat', { name: accessory('hat', gear.hat[0]) || 'cap', colour: gear.hat[1] || EXTRA_COLOUR.hat }); }
  if (gear.gloves) out.set('gloves', { name: 'gloves', colour: gear.gloves });
  for (const x of gear.chest || []) { const [k, c] = Array.isArray(x) ? x : [x], name = { badge: 'badge', name: 'name-tag', radio: 'radio', police: 'police-mark', rescue: 'rescue-mark', belt: 'belt', strap: 'guitar-strap', apron: 'apron', swat: 'swat-mark', carbine: 'carbine', mask: 'mask', bands: 'turnout-bands', tank: 'air-tank' }[k]; if (name) out.set('gear-' + k, { name, colour: c || { badge: '#d8b24a', name: '#e9ebee', radio: '#17181a', police: '#e8edf0', rescue: '#e8edf0', belt: '#141518', strap: '#3a2a20', apron: '#7d3b3f', swat: '#e8edf0', carbine: '#17181a', bands: '#c3da2a', tank: '#d9c22a' }[k] }); }
}

// ---- dressing for the season and the weather: only for people of the street. Shares are estimates of what is worn in Korean cities:
// wide jeans lead among the young, light down and fleece grow (sales of November 2026: light padded jackets up 40 to 69%, fleece up
// 88%, heavy padded jackets as the year before, https://www.mt.co.kr/article/2026120415515263253), long down comes out in hard frost, when four in ten leave the wool coat at home.
// Who wears a padded jacket and who a wool coat is decided in avatar/look.js (PUFF_P, with its sources).
// In the cold nobody shows skin below the knee: tights under every skirt, and socks in every shoe (look.shoes.sock, a linear colour:
// people.js dyes the skin of foot and ankle, materials.js packSock). So the shoes that leave an instep or an ankle open are worn
// in winter too: office men in loafers, women in loafers, flats or pumps over tights or dark socks. They are fewer than in spring,
// boots take their place, and fewer again in hard frost. Under a skirt the sock is the foot of the tights. All shares and sock
// colours are estimates (추정), nobody has counted them: dark socks with leather shoes, white and grey ones among the young.
// Tights are black for three in four, the rest sheer dark or charcoal (estimate, 추정).
const SOCKS = { dress: ['#17181b', '#17181b', '#1c1d20', '#1f2533', '#2c2d31', '#3a3c42'], sheer: ['#2a2224', '#2a2224', '#1d1d21', '#33282a'], young: ['#1c1d20', '#1c1d20', '#e4e2dc', '#e4e2dc', '#8b8d90', '#2c2d31', '#cfc7b8'], plain: ['#1c1d20', '#1c1d20', '#2c2d31', '#55585e', '#8b8d90', '#e4e2dc'], old: ['#1c1d20', '#2c2d31', '#3a3c42', '#6b5a49', '#8b8d90', '#a99b86'] };
const NEUTRAL = ['#e9e6df', '#cfcac0', '#8b8d90', '#55585e', '#2a2c31', '#23304a', '#6b5a49', '#a99b86', '#5d3338', '#3f4d43', '#aab6c2', '#d8c7bd'], DRESSY = ['#f1f0ec', '#dfe6ee', '#c9d3df', '#e8e2d6', '#2a2c31'];
const RUBBER = ['#ecebe6', '#1c1d20', '#6d7178', '#d9d3c6'], LEATHER = ['#17181b', '#2a1e18', '#4a3022', '#1c1d20'], SUEDE = ['#8a6a48', '#6b4a30', '#b8976f', '#2a2523'];
const WASH = ['#a3b2c2', '#8599b0', '#64798f', '#4a5668', '#363f4f', '#252a35', '#1d1f25', '#8d9096'], DARK_WASH = ['#363f4f', '#2d333e', '#252a35', '#252a35', '#1d1f25', '#1d1f25', '#3a3f49', '#64798f'], CHECK = ['#8a7358', '#5a6478', '#6d6f73', '#7a4a4a'], SWEATS = ['#8b8d90', '#b5b6b8', '#2a2c31', '#4d5057', '#23304a', '#cfc7b8'];
const CALM = ['#2a2c31', '#3a3c42', '#23304a', '#55585e', '#8b8d90', '#b9a88c', '#6b5a49', '#1f2126'];          // trousers and skirts that go with anything
const loud = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), most = Math.max(r, g, b), least = Math.min(r, g, b); return most - least > .16 * most && !(r >= g && g >= b && most - least < .38 * most) && !(b >= g && g >= r && most - least < 46) && !(g >= r && r > b && g - r < 12 && most - least < .3 * most); };          // neither grey, beige, brown, navy nor khaki
const pale = hex => [1, 3, 5].every(i => parseInt(hex.slice(i, i + 2), 16) > 185);          // white trousers are for summer
const USUAL = { w: 1, m: 15, s: 28 };          // degrees when nobody knows the weather
// Spring and autumn feet. In March nobody shows a bare ankle: socks in every shoe, tights under every skirt that ends above the
// calf. In May a loafer, a flat or a pump on a bare foot (or over a sock that does not show) is normal, and legs are bare under
// most skirts. between(t) is how much of the cold habit is left: all of it up to COOL_FEET degrees, none from WARM_FEET on, a
// straight line between. With an open shoe BARE_MOST of women and of men go without a visible sock once it is warm. The two
// temperatures and the shares are estimates (추정), nobody has counted ankles. Summer stays as it was (no sock is drawn).
const COOL_FEET = 9, WARM_FEET = 19, BARE_MOST = [.8, .55], BARE = /^(loafers|flats|pumps|mary-janes|slip-ons)$/;
const between = t => clamp((WARM_FEET - t) / (WARM_FEET - COOL_FEET), 0, 1);
// What a month is like in Seoul when nobody knows the weather: mean temperature of the month, January first. Korea Meteorological
// Administration climate normals 1991 to 2020, station Seoul (108), https://data.kma.go.kr/climate/average30Years/selectAverage30YearsKoreaList.do
// Written from memory to a tenth of a degree and not checked against the table here: treat as an estimate (추정) until somebody does.
const SEOUL_MONTH = [-1.9, .7, 6.1, 12.6, 18.2, 22.7, 25.3, 26.1, 21.6, 15, 7.5, .2];
export const monthTemp = month => SEOUL_MONTH[(Math.round(month) + 11) % 12];
// Which pattern a garment is really sold in, and how many of the people whose profile names one wear it. The rest wear plain cloth,
// which is what most people in a Korean street have on. The shares are estimates.
const WOVEN = { blazer: { pin: .3, check: .45 }, coat: { pin: ['herringbone', .45], check: ['herringbone', .65] }, 'coat-long': { pin: ['herringbone', .45], check: ['herringbone', .65] }, shirt: { pin: .3, check: .4 }, 'shirt-short': { pin: .2, check: .4 }, tee: { stripe: .3 }, sweater: { stripe: .35, argyle: .1 }, 'sweater-v': { argyle: .2 }, cardigan: { stripe: .15, argyle: .15 }, hoodie: { varsity: .2, track: .1 } };
const woven = (garment, pattern, chance) => { const w = WOVEN[garment]?.[pattern] || 0, [name, share] = Array.isArray(w) ? w : [pattern, w]; return chance < share ? name : null; };
// Colours in which these are sold, whatever colour somebody likes.
const SOLD = { 'jacket-field': ['#434837', '#575344', '#756d5e', '#363a35', '#26272a'], 'jacket-suede': ['#6f4a30', '#83603f', '#4a3527', '#3a3533', '#a08566'], 'jacket-fur': ['#e2d8c6', '#7b6a5b', '#3a3230', '#2a2829', '#b9a892'], 'sweatshirt-number': ['#e9e6df', '#b9bbbd', '#d8cfbd', '#c3cbd6', '#dcc3c4'] };
// How many of those walking a street in work clothes still have the hi-vis vest on. It belongs to the site: most take it off for lunch and
// for the way home, a street cleaner keeps it. Nobody has counted it, so this is an estimate (추정).
export const VEST = .3;
function streetWear({ sex, age, season, job, colours, trim, outer, temp, wet, chance, vest = chance < VEST }, r) { // chance: 0 to 1, how willing somebody is to wear a pattern
  const pupil = age >= 13 && age < 19 && r() < .45; // on a school day about half of them are seen in uniform
  const f = sex === 'f', cold = season === 'w', warm = season === 's', { bottom } = colours, one = a => a[Math.floor(r() * a.length)], top = loud(colours.top) && r() < (warm ? .4 : .75) ? one(NEUTRAL) : colours.top, kid = age < 13, old = age >= 65, wear = [], office = job === 'office', props = [];
  const t = Number.isFinite(temp) ? temp : USUAL[season], young = age >= 13 && age < 35, mid = !kid && !young && !old, frost = t < -3, mild = cold ? t >= 4 : !warm && t < 14, cool = !cold && !warm && t < 12;          // mild: a light jacket is enough, or is wanted. cool: hardly anybody goes without
  const inner = cold ? one(office ? DRESSY : NEUTRAL) : top;          // in winter the profile's colour is that of the outer layer
  // below
  let low = pupil ? (f && r() < .8 ? 'skirt-school' : 'slacks') : pick(r, job === 'worker' ? [['cargo', 6], ['chinos', 2]] : office ? (f ? [['slacks', 5], ['slacks-wide', 3], ['skirt-knee', cold ? 1 : 2], ['skirt-slim', 2], ['skirt-long', .7]] : [['slacks', 7], ['chinos', 2]])
    : kid ? [['joggers', 4], ['jeans', 3], ['sweatpants', 1.5], [warm ? 'shorts' : 'joggers', 4]] : old ? (f ? [['slacks', 5], ['slacks-wide', 4], ['skirt-long', warm ? 2 : 0]] : [['slacks', 5], ['chinos', 5], ['jeans', .7]])
    : f ? [['jeans', young ? 2.5 : 6], ['jeans-wide', young ? 6 : 2.5], ['jeans-barrel', young ? 1.5 : .8], ['jeans-skinny', young ? .7 : 1.6], ['slacks-wide', 4], ['slacks', young ? 1 : 3], ['sweatpants', young ? 1.5 : .6], ['skirt-long', 1.2], ['skirt-slim', warm ? .8 : 2], ['skirt-pleats', 1.3], ['skirt-denim', young ? 1.3 : .8], ['skirt-plaid', age < 30 && !frost ? .8 : 0], ['skirt-tiered', age < 30 && !cold ? .6 : 0], ['joggers', .7], ['shorts', warm ? 2 : 0], ['shorts-denim', warm ? (young ? 3 : .8) : 0], ['cargo', 1], ['track-pants', .7], ['skirt-short', warm && age < 40 ? 1.5 : frost ? 0 : .3]]
      : [['jeans', young ? 3 : 6], ['jeans-wide', young ? 5 : 1], ['jeans-barrel', young ? 1.2 : 0], ['chinos', young ? 2 : 4], ['slacks-wide', young ? 2.5 : 1], ['slacks', mid ? 1.5 : 0], ['sweatpants', young ? 1.8 : .5], ['joggers', 1.2], ['cargo', 1.5], ['track-pants', 1], ['shorts', warm ? 5 : 0]]);
  low = trousers(low, bottom); const tiny = /skirt-(plaid|tiered)/.test(low), high = f && !kid && !old && /jeans-wide|^slacks|skirt-(slim|long|denim)/.test(low);          // their folds need a short top
  const frock = f && !cold && !office && !job?.match(/worker/) && !kid && !pupil && r() < (warm ? .16 : .07); if (frock) low = !warm ? 'dress-shirt' : age < 45 ? 'dress-summer' : 'dress-long';          // in one piece
  const tights = f && (cold ? /skirt|dress/ : !warm && chance < between(t) ? /skirt-(?!long)|dress-shirt/ : /^$/).test(low) ? (!cold || chance < .76 ? '#1d1d21' : chance < .9 ? '#33282a' : '#34353b') : null; if (tights) wear.push(piece('leggings', tights));
  const blue = /^jeans-|denim/.test(low), below = frock ? top : pupil ? one(['#3b3f47', '#23304a', '#4a4b4f']) : blue ? (denim(bottom) && !loud(bottom) && r() < .4 ? bottom : one(cold && r() < .75 ? DARK_WASH : WASH)) : low === 'sweatpants' ? one(SWEATS) : low === 'skirt-plaid' ? one(CHECK) : low === 'jeans' ? (loud(bottom) || cold && r() < .5 ? one(cold ? DARK_WASH : WASH) : bottom) : !kid && loud(bottom) || !warm && pale(bottom) && r() < .95 ? one(CALM) : bottom;
  wear.push(PAINTED[low] ? painted(low, below) : piece(low, below));
  // above
  const layer = (name, colour, pattern) => { if (SOLD[name]) colour = one(SOLD[name]); const w = keepsColour(name) ? painted(name) : piece(name, colour); const cloth = woven(name, pattern, chance); if (cloth) w.pattern = cloth; wear.push(w); };
  const pattern = trim && trim !== 'puffer' ? trim : null, tee = () => layer(tiny ? 'top-crop' : 'tee', one(DRESSY));
  if (frock) { /* nothing above a dress */ } else if (pupil) {
    layer(warm ? 'shirt-short' : f ? 'blouse-ribbon' : 'shirt-tie', '#f1f0ec'); if (!warm) layer('vest-knit', one(['#23304a', '#5b5f66', '#8b8d90'])); if (cold) layer(outer === 'coat' ? 'coat' : frost ? pick(r, [['puffer', 4], ['puffer-long', 5]]) : pick(r, [['puffer', 5], ['puffer-short', 3], ['fleece', 1]]), one(['#1f2126', '#2a2c31', '#23304a']));
  } else if (job === 'worker') { layer(warm ? 'tee' : 'shirt', inner, !cold && pattern === 'check' ? 'check' : null); if (cold) layer(frost && r() < .4 ? 'puffer' : 'jacket-work', top); r(); if (vest) wear.push(painted(r() < .5 ? 'work-vest' : 'work-vest-orange')); }
  else if (cold) {
    const over = outer ? pick(r, outer === 'puffer' ? [['puffer', 5], ['puffer-short', office ? .4 : young ? 4 : kid ? 2 : .8], ['puffer-long', kid ? 0 : frost ? 6 : office ? 3 : 2], ['puffer-light', frost ? 0 : old ? 4 : mid ? 3 : 1.5], ['fleece', office ? .3 : frost ? .5 : old || kid ? 1.5 : 2.2]]
      : [['coat', young && !office ? 4 : 5], ['coat-long', young && !office ? 3 : 5], ['jacket-varsity', mild && young && !office ? 1.5 : 0], ['jacket-leather', mild && young && !office ? 1 : 0], ['windbreaker', mild && !office ? 1 : 0],
        ['jacket-field', office || kid || frost || /skirt/.test(low) ? 0 : young ? 2.4 : mid ? .5 : 0], ['jacket-shearling', office || kid ? 0 : young ? 1.8 : mid ? .4 : 0], ['jacket-fur', f && young && !office && !frost && !wet ? 1.8 : 0], ['jacket-suede', mild && !wet && !office && !kid ? (young ? 1.5 : mid ? .3 : 0) : 0]]) : null;
    const under = office ? pick(r, [['shirt', 4], ['sweater', 5]]) : tiny ? 'top-crop' : old ? pick(r, [['sweater', 6], ['cardigan-nordic', f && !over ? 1 : 0]]) : pick(r, [['sweater', 6], ['knit-fit', high ? 4 : 0], ['sweatshirt', young ? 4 : 1.5], ['sweatshirt-number', young ? .9 : 0], ['sweater-cable', kid ? 0 : 1], ['sweater-aran', f && !kid ? 1.3 : 0], ['hoodie', over ? 0 : 3]]);          // no hood under a high collar
    layer(under, over ? inner : top, over ? null : pattern); if (tiny && !over) layer('cardigan-crop', top); if (over) layer(over, top, /jacket|windbreaker/.test(over) ? null : pattern);
  } else if (office) {
    const jacket = !warm && r() < (cool ? .95 : .6) || r() < .15, over = cool && jacket && r() < .45; layer(f && r() < .5 ? 'blouse' : warm && !f && r() < .3 ? 'polo' : 'shirt', jacket ? one(DRESSY) : top, jacket ? null : pattern); if (wear.at(-1).name === 'polo') delete wear.at(-1).pattern; else if (over) layer(r() < .7 ? 'coat' : 'puffer-light', one(CALM)); else if (jacket) { layer('blazer', top, pattern); if (!f && r() < .4) props.push({ name: 'tie', colour: one(['#2b3346', '#4a2530', '#3b3f45']) }); }
  } else {
    const style = pick(r, tiny ? (warm ? [['top-crop', 2], ['top-strap', 2], ['blouse-tied', 2]] : [['cardigan-crop', 5], ['jacket-denim', mild ? 1 : 2], ['jacket-varsity', 1], ['puffer-short', mild ? 1 : 0]])
      : warm ? [['tee', 6], ['tee-stripe', old ? .4 : 1.4], ['shirt-short', kid ? .5 : old ? 4 : 2], ['shirt', kid ? 0 : 1], ['blouse', f && !kid ? 2.5 : 0], ['polo', f || kid ? 0 : old ? 4 : mid ? 4 : 1.5], ['top-strap', f && young ? .7 : 0], ['top-crop', f && young ? .7 : 0], ['top-shoulder', f && young ? .5 : 0], ['blouse-tied', f && young ? .6 : 0]]
      : [['sweater', 4], ['knit-fit', high ? 3 : 0], ['hoodie', old ? 0 : 3], ['hoodie-zip', old ? 0 : young ? 3 : 1.5], ['sweatshirt', old ? .5 : young ? 4 : 2], ['sweatshirt-number', young ? 1 : 0], ['shirt', kid ? 0 : 3], ['cardigan', kid ? 0 : f ? 2 : 1.5], ['cardigan-crop', f && young ? 2 : 0], ['cardigan-nordic', f && !kid && !young ? .5 : 0], ['sweater-v', kid ? 0 : 1.5], ['sweater-cable', kid ? 0 : .7], ['sweater-aran', f && !kid ? 1 : 0], ['vest', old ? 3 : young ? 1 : 0], ['track-top', kid || old ? 1 : .8],
        ['windbreaker', (wet ? 3 : 1.5) + (old || mid ? 1.5 : 0)], ['jacket-crop', kid || old ? 0 : young ? 2.5 : 1.2], ['jacket-denim', kid || old ? 0 : young ? 1.8 : 1], ['jacket-varsity', young ? 1.2 : 0], ['jacket-varsity-green', young ? .5 : 0], ['jacket-field', kid || old || /skirt/.test(low) ? 0 : young ? 1.4 : .5], ['jacket-suede', kid || old || wet ? 0 : young ? 1.2 : .4], ['puffer-light', mild ? (old ? 5 : mid ? 3 : 1.5) : 0], ['coat', cool && !kid ? (old ? 2 : 4) : 0], ['fleece', cool ? 2 : 0]].map(([k, w]) => [k, cool && !/jacket|puffer|coat|fleece|windbreaker|track-top|hoodie-zip/.test(k) ? w * .2 : w]));
    if (/^cardigan$|sweater-v/.test(style)) layer('shirt', one(DRESSY)); else if (/^jacket-(crop|field|suede)/.test(style)) layer(f ? 'knit-fit' : 'sweater', one(NEUTRAL)); else if (/^cardigan-|jacket|track-top|hoodie-zip|windbreaker/.test(style) || tiny && style === 'puffer-short') tee(); else if (/^vest$|puffer|coat|fleece/.test(style)) layer('sweater', one(NEUTRAL)); layer(style, style === 'sweatshirt' && r() < .5 ? one(SWEATS) : top, /^(sweater|hoodie|shirt|shirt-short|tee|blouse|cardigan|vest)$/.test(style) ? pattern : null);
  }
  let dress = /skirt|dress/.test(low), shut = (name, w, inCold = 0) => [name, cold ? inCold * (frost || wet ? .4 : 1) : w], shoes = dress ? pick(r, office ? [shut('pumps', 5, 2), shut('flats', 4, 1), shut('loafers', 0, 2), ['ankle-boots', cold ? 5 : 0], ['long-boots', cold ? 3 : 0], ['derby', cold ? 1.5 : 0]] : [['ankle-boots', cold ? 5 : 0], ['long-boots', cold ? (young ? 4 : 2) : warm ? 0 : young ? 1 : .4], ['fur-boots', cold && young && !wet ? 1.2 : 0], shut('mary-janes', young ? 2 : 1, young ? 1 : .4), shut('loafers', 1.5, 2), ['derby', cold ? 1.5 : 0], shut('flats', 2.5, .8), ['sneakers', cold ? 3 : 5]]) : job === 'worker' ? 'work-boots'
    : office ? (f ? pick(r, [shut('pumps', 2, 1), shut('flats', 4, 1.5), shut('loafers', 3, 3), ['derby', cold ? 3.5 : 0], ['ankle-boots', cold ? 4 : 0], ['sneakers', 2]]) : pick(r, [['derby', cold ? 7.5 : 6], shut('loafers', 2.5, 2), ['ankle-boots', cold ? 1.5 : 0], ['sneakers', 2]])) : pick(r, [['sneakers', 6], ['runners', old || kid ? 6 : 3], ['ankle-boots', cold && !kid ? 1.5 : 0], ['biker-boots', young && !warm ? .4 : 0], ['fur-boots', f && cold && !wet && !old ? (young ? 1.5 : .6) : 0], shut('slip-ons', old ? 1 : .5, old ? .7 : .3), ['mary-janes', f && young && !cold ? .5 : 0], ['winter-boots', cold ? (kid ? 2 : frost ? 1.5 : .6) : 0], ['slides', warm && !old ? 1.2 : 0]]);
  if (cold && low === 'jeans-skinny' && /sneakers|runners|fur-boots/.test(shoes)) shoes = 'ankle-boots';          // their narrow hem ends above a low shoe
  const colour = colours.shoes && (office || kid) ? colours.shoes : one(shoes === 'fur-boots' ? SUEDE : /derby|boots|pumps|flats|loafers/.test(shoes) ? LEATHER : RUBBER);
  const on = keepsColour(shoes) ? painted(shoes) : piece(shoes, colour);
  const socks = () => linear(tights || one(/derby|loafers/.test(shoes) && (office || mid) ? SOCKS.dress : /pumps|flats/.test(shoes) ? SOCKS.sheer : old ? SOCKS.old : young || kid ? SOCKS.young : SOCKS.plain)).map(round);
  if (cold) on.sock = socks();
  else if (!warm) { const bare = BARE.test(shoes) && !tights && r() < (1 - between(t)) * (f ? BARE_MOST[0] : BARE_MOST[1]); if (!bare) on.sock = socks(); }          // spring and autumn: asked last, so nobody's clothes change with it
  return { wear, props, shoes: on };
}
// Few heads in Seoul are pure black: most are black brown or dark brown, and younger people often wear it brown, ash or
// reddish. The shares are an estimate from street and salon photographs, not a count. Grey hair and bright dyes stay as they are.
// Each row: colour, share under 30, 30 to 44, from 45, how much more often women wear it.
const SHADES = [
  ['#17120f', 24, 20, 26, 1], ['#211713', 27, 30, 34, 1], ['#2c1c15', 16, 22, 24, 1], ['#3a2417', 11, 14, 12, 1.2],   // black, soft black, black brown, dark brown
  ['#41342a', 5, 4, 1, 1], ['#3b3328', 4, 2, .5, 1], ['#4a2f20', 5, 5, 3, 1.4], ['#4a261b', 3, 3, 2, 1.8],             // ash, khaki, cocoa, reddish brown
  ['#5a3a30', 2, 1, .4, 2.5], ['#614936', 3, 1.2, .3, 1.6], ['#6f5b49', 1.4, .3, 0, 1.4], ['#a08a6c', .5, .1, 0, .8]];  // rose, milk tea, beige brown, bleached
export function streetShade(colour, age, r, sex = 'f') {
  const n = parseInt(String(colour).slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], top = Math.max(...c);
  return !(top < 110) || top - Math.min(...c) > 70 ? colour : pick(r, SHADES.map(([hex, young, mid, older, f]) => [hex, age < 13 ? (young > 10 ? young : 0) : (age < 30 ? young : age < 45 ? mid : older) * (sex === 'f' ? f : 1)]));
}
const STREET_HAIR = {
  f: age => (age < 13 ? [['girl-bob', 4], ['pigtails', 2], ['pony', 2], ['pony-bangs', 2], ['bangs', 2], ['braids', 2], ['half-up', 1]]
    : age < 30 ? [['long', 3], ['s-wave', 4], ['layered', 3], ['layered-bangs', 3], ['layered-bob', 2], ['pony-bangs', 2], ['wave', 3], ['bangs', 3], ['mid', 3], ['hush', 3], ['c-curl', 3], ['bob', 2], ['pony', 2], ['pony-low', 2], ['tied-soft', 2], ['sleek', 3], ['tied-loose', 2], ['tassel', 3], ['tassel-bangs', 2.5], ['wolf', 2], ['pigtails-low', age < 24 ? 1 : .3], ['half-up', 1], ['bun-top', 1], ['short', .5], ['braid', .3]]
    : age < 55 ? [['mid', 3], ['s-wave', 3], ['layered', 2], ['layered-bob', 3], ['c-curl', 3], ['bob', 2], ['bob-open', 3], ['wave', 3], ['long', 2], ['pony-low', 3], ['tassel', age < 42 ? 2 : .7], ['tassel-bangs', age < 38 ? .7 : 0], ['wolf', age < 38 ? .5 : 0], ['tied-soft', 2], ['sleek', 2], ['tied-loose', 1], ['short', 2], ['bun', 1], ['perm', .7]]
    : age < 68 ? [['bob-open', 3], ['perm', 4], ['short', 4], ['silver', 2], ['bob', 2], ['pony-low', 1]] : [['perm', 6], ['silver', 4], ['short', 1], ['bob-open', 1], ['bun', 1]]),
  m: age => (age < 13 ? [['boy', 3], ['boy-short', 2]]
    : age < 30 ? [['down', 5], ['comma', 4], ['dandy', 4], ['part-perm', 3], ['shag', 1.5], ['ivy', 1.5], ['leaf', 2], ['curls', 2], ['part', 1], ['side-part', 1], ['up', 1], ['crop', 1], ['slick', 1], ['buzz', .5]]
    : age < 55 ? [['dandy', 4], ['side-part', 4], ['part', 2], ['part-perm', age < 42 ? 1.5 : .3], ['ivy', 2], ['shag', age < 36 ? .3 : 0], ['comma', 2], ['crop', 3], ['up', 2], ['down', 2], ['swept', 2], ['slick', 1], ['thin-top', age < 42 ? .2 : .8]]
    : [['side-part', 4], ['crop', 4], ['slick', 2], ['thin-top', age < 65 ? 2 : 4], ['thin', age < 65 ? 1 : 4]]),
};

// profile: a saved avatar, a saved look, a decoded share code or a citizen profile (citizen-avatar.js).
//   age, season ('w' winter, 'm' spring and autumn, 's' summer), job ('office', 'worker', 'youth', 'child', 'senior')
//   temp: degrees outside and wet: rain or snow is falling, both only with a season
//   id: a person of the street. Without it nothing is made up: a player gets what was saved and nothing else.
//   vest: whether somebody in work clothes has the hi-vis vest on (left out: VEST of them)
//   gear: what a role wears on top, dye: { top, legs, feet } its cloth colours
// Returns a look for people.make() plus age, props [{ name, colour }], scale (what the body cannot grow itself) and height (metres).
export function lookFrom(profile, { age, season, temp, wet, job, id, gear, dye, vest } = {}) {
  const p = readProfile(profile), sex = p.body, street = id != null, height = p.heightM || STATURE[sex] * (1 + .04 * p.ht), years = age ?? (height < 1.42 ? clamp(4 + (height - 1) * 17, 3, 11) : 27), r = random(hash('wear:' + id));
  const weight = p.bw / 2, code = profile?.faceCode, base = street || code ? faceFor(code || id, { sex, age: years, weight }) : structuredClone(PRESETS[sex][0]), look = { ...base, sex, face: { ...base.face }, form: { ...base.form }, mood: { ...base.mood }, brows: { ...base.brows }, shape: { ...base.shape } };
  if (!street && years < 13) { const kid = faceFor('child', { sex, age: years }); look.shape = { ...kid.shape }; look.skinSmooth = true; look.lashes = .75; }

  // body
  for (const k of ['heavy', 'light']) delete look.shape[k]; Object.assign(look.shape, BUILD[p.bw + 2]);
  const t = TALL[sex]; delete look.shape.short; delete look.shape.tall;
  const now = () => t.base + ['tall', 'short', 'old', 'child'].reduce((a, k) => a + t[k] * (look.shape[k] || 0), 0), miss = height - now();
  if (Math.abs(miss) > .004) look.shape[miss > 0 ? 'tall' : 'short'] = round(clamp(miss / (miss > 0 ? t.tall : t.short), 0, 1));
  look.height = round(height); look.age = years; look.scale = round(clamp(height / now(), .6, 1.25));

  // face. A person of the street has a face of their own; the drawn eyes and mouths of today only stand in for one.
  const add = (o, k = 1) => { if (!o) return; for (const f in o.face) look.face[f] = round(clamp((k < 1 ? look.face[f] || 0 : 0) + o.face[f] * k, -.95, .95)); for (const f in o.form) look.form[f] = o.form[f] * k; };
  if (!street) {
    const eyes = EYES[p.face], mouth = MOUTH[p.mouth], brow = BROW[p.brow];
    add(FORM[p.fs]); add(NOSE[p.ns]); add(eyes); add(mouth); look.mood = { smile: .12, ...eyes.mood, ...mouth.mood }; if (mouth.mood && eyes.mood?.smile) look.mood.smile = Math.max(eyes.mood.smile, mouth.mood.smile || 0);
    if (eyes.crease != null) look.crease = eyes.crease; if (eyes.lashes) look.lashes = eyes.lashes; if (eyes.iris) look.iris = irisOf(eyes.iris);
    if (brow) { look.brows = { ...look.brows, style: brow[0] === 'full' && sex === 'm' ? 'bold' : brow[0], ...brow[1] }; add({ face: brow[2] }); }
    if (CHEEK[p.cheek]) look.cheek = { ...CHEEK[p.cheek] };
    if (p.irisSize) look.irisSize = round(clamp((look.irisSize || 0) + p.irisSize * .45, -1, 1));
    const nudge = { eyeSize: p.eyeSize * .42, eyeApart: p.eyeGap * .45, eyeTilt: p.eyeTilt * .42, headWidth: p.hs * .36, headLength: p.hs * .36 }; for (const k in nudge) if (nudge[k]) look.face[k] = round(clamp((look.face[k] || 0) + nudge[k], -.95, .95));
  }
  if (street && !code && years > 18) {
    // Interpolate the profile as well as the front view. The face packs
    // have separate depth shapes. Use small, correlated amounts so a
    // projecting bridge flows into the tip and a cheek has a hollow below.
    // Saved codes and the player's sliders keep their original meaning.
    const r = random(hash('profile:' + id)), cheek = r() - .5, bridge = r() - .5, jaw = r() - .5;
    const fullness = p.bw / 2, mature = clamp((years - 26) / 34, 0, 1);
    add({ face: {
      browOut: .18 + .48 * bridge, noseOut: .22 + .58 * bridge, noseBridge: .12 + .27 * bridge,
      cheekBone: .29 + .48 * cheek, cheekFull: -.16 - .31 * cheek + .20 * fullness,
      chinForward: .12 + .56 * jaw, jawWidth: .26 * jaw, underChin: .18 * fullness,
      laughLines: .12 + .38 * mature, eyeBag: .18 * mature,
    } }, .82 * clamp((years - 18) / 6, 0, 1));
  }
  if (p.irisColor) look.iris = irisOf(p.irisColor);
  if (p.colors.skin) look.skin = skinOf(p.colors.skin);

  // hair and beard
  const head = HEADS[p.head], style = p.hair ? CUTS[p.hair] || HEADS[p.hair][0] : head[0], natural = p.colors.hair || (p.hair && HEADS[p.hair] ? HEADS[p.hair][1] : head[1]), hairColour = street && years >= 15 ? streetShade(natural, years, random(hash('shade:' + id)), sex) : natural;
  look.hair = { style: street ? pick(random(hash('hair:' + id)), STREET_HAIR[sex](years)) : style, colour: number(hairColour) };
  const props = new Map(), beard = BEARD[p.bd] || (!street && !p.hair ? head[2]?.beard : null);
  if (beard === 'stubble') look.stubble = 1; else if (beard) { look.stubble = .45; props.set('beard', { name: 'beard-' + beard, colour: hairColour }); } else if (!street) look.stubble = 0;

  // clothes
  const topId = p.top.slice(0, -4), T = TOPS[topId], [legs, legsOwn, legsProp] = LEGS[p.legs.slice(0, -5)], [feet, feetOwn] = FEET[p.feet.slice(0, -5)], colours = { top: dye?.top || p.colors.top || T.own, bottom: dye?.legs || p.colors.bottom || legsOwn, shoes: dye?.feet || p.colors.shoes || feetOwn };
  if (street && season && !gear) {
    const w = streetWear({ vest, sex, age: years, season, temp, wet, job, colours: { ...colours, shoes: p.colors.shoes }, trim: p.trim, outer: p.outer === 'puffer' || p.trim === 'puffer' || season === 'w' && temp < -3 && random(hash('frost:' + id))() < .4 ? 'puffer' : p.outer || (season === 'w' ? 'coat' : null), chance: random(hash('cloth:' + id))() }, r); look.wear = w.wear; look.shoes = w.shoes; for (const x of w.props) props.set(x.name, x);
  } else {
    const long = gear?.sleeve || p.sleeve, chosen = dye?.top || p.colors.top, list = (gear?.wear || long && T.long || T.wear).map(named), main = list.findIndex(x => x.colour === '*');
    const police = !!gear?.chest?.some(x => x === 'police' || x[0] === 'police'); if (gear?.chest?.includes('swat')) for (const x of list) if (/^(tee|sweater)$/.test(x.name)) x.colour = '*'; else if (x.name === 'vest-tactical') x.colour = '*own'; // the special unit: a shirt in the colour of the sleeves, the vest dyed too
    if (police && list[main]?.name === 'shirt') list[main].name = season === 's' ? 'police-shirt-short' : 'police-shirt';
    const top = list.map(x => (!x.colour || x.colour === '*own' ? painted(x.name, x.name === 'work-vest-orange' ? dye?.vest : x.colour && chosen, x.name === 'work-vest-orange' ? '#d07025' : T.own) : piece(x.name, x.colour === '*' ? (gear?.sleeve && isHex(gear.sleeve) ? gear.sleeve : colours.top) : x.colour)));
    if (p.trim === 'puffer') { if (list.length === 1) { top[0] = piece(/shirt|blouse/.test(list[0].name) ? list[0].name : 'sweater', '#cfcac0'); top.push(piece('puffer', colours.top)); } } else if (p.trim && main >= 0) top[main].pattern = p.trim;
    const low = dye?.legs || p.colors.bottom; look.wear = [PAINTED[legs] ? painted(legs, low) : piece(trousers(legs, colours.bottom), colours.bottom), ...top];
    if (topId === 'm-farmer' && p.legs === 'm-farmer-legs') { look.wear[0] = painted('overalls', low); props.set('bib', null); } look.shoes = piece(gear?.boots || (police ? 'ankle-boots' : feet), colours.shoes); // boots one can run in
    for (const x of [...(T.props || []), ...(legsProp ? [legsProp] : [])].map(named)) if (!props.has(x.name)) props.set(x.name, { name: x.name, colour: x.colour === '*' ? colours.top : x.colour }); if (!props.get('bib')) props.delete('bib');
    const costume = [topId, p.legs.slice(0, -5)].map(x => TOPS[x]?.costume).find(Boolean); if (costume) look.costume = costume;
  }

  // a whole set of clothes for a place or a role (hanbok, palace guard): { wear: ['chima #7c2a3a', 'jeogori #f0e6d8'], shoes: 'gomusin #f4f1ea', props: ['hat-name #colour'], pattern: { 'jacket-field': 'camo' } }
  const outfit = gear?.outfit; if (outfit) {
    const put = s => { const x = named(s); return x.colour ? piece(x.name, x.colour) : painted(x.name, null); };
    look.wear = outfit.wear.map(put); if (outfit.pattern) for (const w of look.wear) if (outfit.pattern[w.name]) w.pattern = outfit.pattern[w.name]; if (outfit.shoes) look.shoes = put(outfit.shoes); delete look.costume;
    if (isHex(outfit.socks)) look.shoes.sock = linear(outfit.socks);
    if (Number.isInteger(outfit.number) && outfit.number>=1 && outfit.number<=99 && look.wear.length) {
      Object.assign(look.wear[0], { pattern: 'jersey', number: outfit.number });
    }
    for (const x of (outfit.props || []).map(named)) props.set(x.name, x);
  }

  // accessories: a chosen hat replaces the one that belongs to the head
  if (!street && !p.hair && head[2]?.hat) props.set('hat', named(head[2].hat));
  for (const [k, v] of Object.entries(p.acc)) { const name = Array.isArray(v) && accessory(k, v[0]); if (name) props.set(k, { name, colour: isHex(v[1]) ? v[1] : EXTRA_COLOUR[k] }); }
  if (street && season && !gear) buttoned(look, { id, job, temp: Number.isFinite(temp) ? temp : USUAL[season] });
  if (street) ownLook(look, props, { id, sex, years, job, bw: p.bw });
  if (street && season && !gear) outdoors(look, props, { id, sex, years, job, temp: Number.isFinite(temp) ? temp : USUAL[season], wet });
  if (gear) roleProps(gear, props);
  // things put on over whatever is worn, a helmet instead of the hat: ['helmet-miles #2f6fd0', ...]
  for (const x of (gear?.over || []).map(named)) { if (/^helmet/.test(x.name)) for (const [k, v] of props) if (k === 'hat' || /hat|cap|helmet|beanie|beret/.test(v?.name || '')) props.delete(k); props.set(x.name, x); }
  // A ceremonial uniform supplies its own headwear and grooming, after
  // the street has chosen accessories. Never overwrite a player's look.
  if (street && outfit?.grooming) {
    const { hair, colour, beard } = outfit.grooming;
    for (const key of ['glasses', 'ear', 'hat', 'beard']) props.delete(key);
    look.hair = { style: hair, colour: number(colour) };
    look.stubble = 0;
    if (beard) props.set('beard', { name: 'beard-' + beard, colour });
  }
  look.props = [...props.values()];
  return look;
}
