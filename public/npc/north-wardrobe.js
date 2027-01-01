// Anonymous walkers only. Photo-guided colour combinations and visual
// variety, not a census, an occupation, or a transferable player outfit.
// This module is fetched on the first KP crowd frame, never at KR boot.
import { packLin } from '../avatar/look.js';

const skin = ['#eabb99','#f0c8aa','#d8a181','#e0ae8c','#eac0a1'].map(packLin);
const hair = ['#221e1d','#312521','#1c1d22','#392a25','#262425'].map(packLin);
const grey = ['#434244','#827e79','#3d3837','#adaba6','#615c59'].map(packLin);
const trousers = ['#252935','#30383e','#272831','#383c4a','#353336','#373f49','#242935'].map(packLin);
const slacks = ['#46494b','#423b35','#353c3f','#46473f','#32313a','#3f4c57'].map(packLin);
const ink = [0x2e3544,0x323b48,0x424749,0x272a32,0x384454,0x55585d,0x242c39,0x3f424c];
const work = [0x52605d,0x635c4b,0x525b65,0x4d5149,0x535f72,0x655850,0x454747,0x6e6852];
const shirt = [0xf4f2eb,0xe6eef1,0xd3dfe6,0xe6e8e8,0xc9d4e7,0xdde4de,0xedeade];
const blouse = [0xe7eaed,0xacc8cb,0x7c98a7,0xf1ece3,0xd4bccb,0x9496af,0xcbe1e8,0x96b5b2];
const jacket = [0x655663,0x495c70,0x882f46,0x424458,0x39495b,0x557376,0x713f50,0x626d76];
const coat = [0x343947,0x252934,0x47505a,0x34576a,0x40353d,0x532d3b,0x3d4146,0x2e2f35];
const anoraks = [0xac3e30,0x643958,0x852b41,0x364b64,0x496e7d,0x3d4758,0xb65334,0x764774];
const uniform = [0x222e49,0x273a5a,0x252e41,0x243653], navy = packLin('#23334c');
const mix = n => {
  n = Math.imul(n ^ n >>> 16, 0x7feb352d);
  n = Math.imul(n ^ n >>> 15, 0x846ca68b);
  return (n ^ n >>> 16) >>> 0;
};

function set(capital, season) {
  const summer = season === 2, winter = season === 0;
  function pick(ids, usable, seed, older, adult, hour) {
    const r = mix(seed), p = r % 100;
    const child = !adult && !older && p < 8 && hour >= 7 && hour < 18;
    const kind = older ? 'senior' : child ? 'child' :
      p < (capital ? 16 : 37) ? 'worker' : p < (capital ? 64 : 58) ? 'office' : 'youth';
    const target = 'kr-' + kind + (kind === 'worker' ? '' :
      kind === 'child' ? (r & 1024 ? '-boy' : '-girl') : (r & 1024 ? '-m' : '-f'));
    const i = ids.indexOf(target);
    return usable.includes(i) ? i : usable[(r >>> 8) % usable.length];
  }
  function look(id, seed, garment) {
    const a = mix(seed), b = mix(a), d = mix(b), chance = b % 100;
    const child = id.startsWith('kr-child'), older = id.startsWith('kr-senior');
    const office = id.startsWith('kr-office'), field = id === 'kr-worker';
    const female = id.endsWith('-f'), city = capital && !field;
    let tops = city ? ink : work;
    if (child) tops = winter ? anoraks : !summer && chance < 44 ? uniform : shirt;
    else if (winter) tops = female && chance < 31 ? jacket : city ? coat : work;
    else if (female) tops = summer || !office && chance < (city ? 55 : 34) ? blouse : jacket;
    else if (summer && !office || !field && !office && chance < (city ? 32 : 14)) tops = shirt;
    // The original figures have one combined top. On the realistic
    // walkers the layer receiving the dye may be a shirt or a jacket.
    if (garment) {
      if (garment === 'vest-knit' && child) tops = uniform;
      else if (garment === 'shirt' || garment === 'shirt-short' || garment === 'polo') tops = field ? work : shirt;
      else if (garment === 'blouse') tops = blouse;
      else if (garment === 'blazer') tops = female ? jacket : city ? ink : work;
      else if (garment === 'jacket-work') tops = work;
    }
    const pants = city ? trousers : slacks;
    const bottom = child ? navy : pants[d % pants.length];
    // Existing meshes have a case, tote, walking stick or back pack.
    // The signs on skin and trousers are the shared shader's visibility flags.
    const carries = id === 'kr-senior-m' ? 9 : child ? 79 : female ? 68 : office ? 53 : 31;
    const head = older ? grey : hair;
    const glasses = (d >>> 9) % 100 < (older ? 42 : child ? 10 : 23);
    return {
      hs: .94 + (a >>> 12) % 13 * .01, wf: .95 + (b >>> 8) % 12 * .01,
      c: tops[(b >>> 18) % tops.length],
      lk: [skin[(a >>> 6) % skin.length] * ((d >>> 17) % 100 < carries ? 1 : -1),
        head[(a >>> 22) % head.length], bottom * (glasses ? -1 : 1)]
    };
  }
  return { pick, look };
}
const sets = [false, true].map(city => [0, 1, 2].map(season => set(city, season)));
// Use the same seasonal cutoffs as sleeveShare(), including its month
// fallback when weather has not arrived at this destination yet.
export function wardrobe(capital, sleeve) {
  return sets[capital ? 1 : 0][sleeve >= 1 ? 0 : sleeve <= .5 ? 2 : 1];
}

// A realistic crowd has a fixed set of bodies, tinted as each walker
// arrives. Use pieces from the same library so near and far have the
// same cut. Regional weights still come from pick() above.
export function dressWalker(look, id, k, season, piece) {
  const child = id.startsWith('kr-child'), work = id === 'kr-worker';
  const office = id.startsWith('kr-office'), old = id.startsWith('kr-senior');
  if (!child && !work && !office && !old && !id.startsWith('kr-youth')) return false;
  const female = look.sex === 'f', cold = season === 'w', hot = season === 's';
  const skirt = female && (child ? !cold || k === 0 : !cold && (office ? k % 3 !== 2 : k % 3 === 1));
  let lower = 'slacks';
  if (skirt) lower = child ? 'skirt-school' : k === 3 || k === 4 ? 'skirt-long' : 'skirt-knee';
  else if (work && k % 2 === 0) lower = 'cargo';
  else if (!office && !child && k % 3 === 1) lower = 'chinos';
  const layers = [];
  const put = (name, colour = '#eeeede') => layers.push(piece(name, colour));
  if (cold && skirt) put('leggings', '#242731');
  put(lower, '#303441');
  // A tie fitted for an earlier shirt would sit on top of a new jacket.
  look.props = look.props.filter(p => p.name !== 'tie');
  if (child) {
    put(hot ? 'shirt-short' : 'shirt', '#f3f4ee');
    if (cold) put(k % 2 ? 'puffer-short' : 'coat');
    else if (!hot && k % 2) put('vest-knit');
    if (!cold) look.props.push({ name: 'neckerchief', colour: '#b91f24' });
    if (k === 2) look.props = look.props.filter(p => p.name !== 'backpack');
    const bag = look.props.find(p => p.name === 'backpack');
    if (bag) {
      bag.colour = (female ? ['#713844', '#394866'] : ['#30405a', '#4a5155'])[k % 2];
      bag.narrow = true;
    }
  } else if (work) {
    put(hot && k % 2 ? 'shirt-short' : 'shirt', '#bfc9c0');
    if (cold || !hot && k % 2 === 0) put(cold && k === 1 ? 'puffer' : 'jacket-work');
    const vest = look.wear.find(w => w.name.startsWith('work-vest'));
    if (k === 3 && vest) layers.push(vest);
    const cap = look.props.find(p => p.name === 'cap');
    if (cap) cap.colour = ['#434846', '#4e5247', '#514a45', '#394962'][k % 4];
  } else if (cold) {
    put(k % 3 ? 'sweater' : 'shirt', k % 3 ? '#55585c' : '#dee2e5');
    put(k % 4 === 1 ? 'puffer' : k % 2 || old ? 'coat-long' : 'coat');
    if (k === 2) layers.at(-1).pattern = 'herringbone';
  } else if (office || old && k % 2 === 0) {
    const suit = hot ? k % 4 === 1 : k % 4 !== 3;
    let inner = hot ? 'shirt-short' : 'shirt';
    if (suit && !female && k % 3) inner = 'shirt-tie';
    if (female && k % 2) inner = 'blouse';
    put(inner, '#f0f1e9');
    if (suit) {
      put('blazer');
      if (k % 4 === 0) layers.at(-1).pattern = 'pin';
    }
  } else {
    put(female ? 'blouse' : hot ? k % 3 === 0 ? 'polo' : 'shirt-short' : 'shirt');
    if (!hot && k % 3 !== 2) put(k % 3 === 0 ? 'cardigan' : female ? 'blazer' : 'jacket-work');
  }
  look.wear = layers;
  let shoes = female ? 'flats' : k % 2 ? 'loafers' : 'derby';
  if (work || cold && k % 2 === 0) shoes = 'ankle-boots';
  if (child || !office && !old && !work && k % 3 === 0) shoes = 'sneakers';
  look.shoes = piece(shoes, '#232325');
  return true;
}
