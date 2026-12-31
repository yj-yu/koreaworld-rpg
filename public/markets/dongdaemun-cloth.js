// The streets round the fabric market (동대문종합시장): the row of loaded motorbikes and the door on Jong-ro, porters, parasols and hand trucks in Jong-ro 40-gil,
// cartons and red awnings on the Cheonggyecheon side. What it looks like: road view of June and July 2026. Which load stands where is an estimate.
import { builder, shade } from './dongdaemun-art.js';
import { DOORS, rand } from './dongdaemun-rules.js';
import { NORTH, SOUTH } from './dongdaemun-signs.js';
import { glass, hangSign, pillar, shop, shutters, table } from './dongdaemun-fronts.js';
import { truck } from './dongdaemun-toys.js';
import { awning, cartons, bolt, sack, parasol, seats, stool, bike, pick, CLOTHS } from './dongdaemun-things.js';
const { PI, min, round } = Math;
export const TALK = ['짐 지나갑니다!', '원단은 안으로 들어가세요', '퀵 필요하세요?', '일요일은 쉬어요', '부자재는 1층이에요'];

export function build(K) {
  const B = builder(K.THREE, 'cloth'), r = rand(266), solids = [], folk = [], spots = [], g = (x, z) => K.ground(x, z);
  const solid = (x0, z0, x1, z1, top) => solids.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top: g((x0 + x1) / 2, (z0 + z1) / 2) + top });
  const man = (id, x, z, yaw, o = {}) => folk.push({ id, x, y: g(x, z), z, yaw, trade: 'goods', sex: '남자', age: 46 + folk.length * 7 % 24, ...o });
  // ---- Jong-ro: the wall runs from (2559.5, -490.3) to (2623, -493.4), its shops look north
  const N = x => -490.3 - (x - 2559.5) * 3.1 / 63.5; B.part('both');
  for (let i = 0; i < 38; i++) { const x = 2562 + i * 1.56 + r() * .3; if (Math.abs(x - 2590.5) < 3.2 || x > 2622) continue; const z = -497.1 + r() * .3; B.at(x, g(x, z), z, PI + (r() - .5) * .35); bike(B, r, 0, 0); if (i % 9 === 4) man('rider' + i, x + .8, z + .2, PI, { age: 40 + i, work: [null, 'sit', null] }); }
  solid(2561.4, -498.1, 2587.1, -496.2, 1.1); solid(2593.9, -498.1, 2622.4, -496.2, 1.1);
  // the shops with their real signs, from the bank to the corner
  const stand = (id, w, q, yaw, guest) => { // goods before the shop, the merchant beside them
    const x0 = -w * .16, tw = min(w * .52, 3); if (q.heap) { B.part('open'); table(B, r, x0, tw, .42, 1.05, .7, q.g.includes('tubes')); for (let k = 0; k < 4; k++) bolt(B, x0 + tw / 2 + .2 + k * .2, .74, 1.3 + r() * .4, .3, pick(r, CLOTHS)); B.part('both'); const c = [[x0 - tw / 2, .1], [x0 + tw / 2 + .8, .1], [x0 + tw / 2 + .8, 1.05], [x0 - tw / 2, 1.05]].map(([a, b]) => B.to(a, 0, b)); solids.push({ pts: c.map(p => [p[0], p[2]]), top: c[0][1] + .8 }); }
    if (q.who) { const m = B.to(q.heap ? w * .4 : w * .2, 0, q.heap ? .5 : .85); folk.push({ id, x: m[0], y: g(m[0], m[2]), z: m[2], yaw, trade: 'cloth' }); if (guest) { const v = B.to(x0, 0, 1.6); folk.push({ id: 'guest-' + id, guest: true, x: v[0], y: g(v[0], v[2]), z: v[2], yaw: yaw + PI, trade: 'goods', work: [null, 'shelve'] }); } }
  };
  NORTH.forEach(([x0, x1, q], i) => {
    const x = (x0 + x1) / 2, w = x1 - x0; B.at(x, g(x, N(x) - 1), N(x), PI + .049); shop(B, r, w, q); stand('front' + i, w, q, PI + .049, true);
    // posters in the windows of the bank, paint that peels off the wall beside it
    if (q.bank) for (let k = 0; k < 5; k++) { const c = -4.6 + k * 1.25 + (k > 3 ? .6 : 0); B.face(c, .75, .19, 1, 1.75, ['#2f6fb4', '#5fa0d4', '#e6ecf2', '#3f86c4', '#dfe8f0'][k]).face(c, 1.95, .194, .8, .16, k % 2 ? '#1d3f7a' : '#f2f5f8').face(c, 1.05, .194, .6, .7, ['#e8c86a', '#c8dcec', '#3f7fc0', '#f0e8d8', '#7fb08a'][k]); }
    if (q.scar) for (let k = 0; k < 14; k++) B.box(-.7 + r() * 1.3, 3.5 + r() * .9, .202, .06 + r() * .2, .05 + r() * .2, .003, '#2c2d30', { sides: 'f' });
  });
  B.at(2600.6, g(2600.6, N(2600.6) - 1), N(2600.6), PI + .049).part('both').box(0, 5.04, .12, 14, 1.9, .24, '#1f5fa8', { sides: 'flrtu' }); for (let k = 1; k < 9; k++) B.box(-7 + k * 1.56, 5.04, .242, .012, 1.9, .004, '#17497f', { sides: 'f' }); hangSign(B, 'mg', -.9, 5.55, .9, .24);
  // ---- the doors into the hall, with the name of the market
  for (const d of DOORS) {
    const z0 = d.yaw ? N(d.x) : -379.2 - (d.x - 2570.8) * 9 / 133.5; B.at(d.x, g(d.x, z0 + (d.yaw ? -1 : 1)), z0, d.yaw ? PI + .049 : .068).part('both');
    if (d.yaw) { // Jong-ro: a white frame with the blue board, two pairs of glass doors, dark transoms
      for (const e of [-1, 1]) B.box(e * 2.75, 0, .22, .6, 4.05, .44, '#dfe2e2'); B.box(0, 3.72, .22, 6.1, .34, .44, '#dfe2e2', { sides: 'flrtu' }); hangSign(B, 'dDoor', 0, 4.06, 1.1, .34); B.box(2.75, 1.7, .445, .26, .3, .02, '#26346a', { sides: 'flrtu' });
      glass(B, r, 0, 4.9, 3.72, ['bolts', 'ribbon', 'bolts'], { frame: '#b9bdc0', door: null, paper: 0, back: '#a59d90' }); B.box(0, 2.42, .16, 4.9, .1, .16, '#c9ccce', { sides: 'ftu' }); for (const x of [-1.25, 1.25]) for (const e of [-1, 1]) B.box(x + e * .1, .9, .22, .03, .5, .04, '#e6e8e9', { sides: 'flr' }); B.box(0, 0, 1, 4.9, .03, 1.4, '#6f6a62', { sides: 'flrt' });
    } else { // Cheonggyecheon-ro: the dark red cloth over the door, the row of pictures of the building through the years, a navy board, one half behind a shutter
      for (const e of [-1, 1]) pillar(B, e * 3.7, .8, false); hangSign(B, 'years', 0, 2.92, 1, .4, .03); B.box(-1.62, 2, .3, 3.2, .92, .28, '#20386a', { sides: 'lru' }).board('aDoor', -1.62, 2, .44, 3.1, { deep: .02, h: .92 }); glass(B, r, -1.6, 3.2, 2, ['ribbon', 'bolts'], { frame: '#b9bdc0', door: .5, paper: 0, back: '#a59d90' }); shutters(B, r, 1.65, 3.1, 2.92, '#eceeee');
      const y0 = 3.86, y1 = 6.2, z1 = 1.15; B.quad([-3.9, y0, z1], [3.9, y0, z1], [3.7, y1, .1], [-3.7, y1, .1], '#6d1f2c', B.pic('awn4')).quad([-3.9, y0 - .3, z1], [3.9, y0 - .3, z1], [3.9, y0, z1], [-3.9, y0, z1], '#611a26'); for (const e of [-1, 1]) B.tri([e * 3.9, y0, z1], [e * 3.9, y0, .1], [e * 3.7, y1, .1], '#55161f'); { const u = v => [y0 + (y1 - y0) * v, z1 - (z1 - .1) * v + .012], [ya, za] = u(.12), [yb, zb] = u(.42); B.quad([-3.7, ya, za], [3.7, ya, za], [3.6, yb, zb], [-3.6, yb, zb], '#ffffff', B.pic('valance')); }
    }
    const a = B.to(0, 0, 1.7); spots.push({ kind: 'door', name: d.name, x: a[0], z: a[2] });
  }
  // ---- Jong-ro 40-gil: the porters' corner on the small square, trucks along the wall, sacks and motorbikes by the kerb
  for (const [x, z, c] of [[2544.2, -434.6, ['#d8344a', '#f2c22e', '#2f86d0', '#35a861']], [2549.2, -434.9, ['#f3f1ea', '#e86a8a', '#35a861', '#f3f1ea']], [2553.8, -434.4, ['#f3f1ea', '#e9e7df']]]) { B.at(x, g(x, z), z, 0); parasol(B, 0, 0, c, 2.35, 1.35); stool(B, .8, .5); stool(B, -.7, .6, '#c9503a'); solid(x - .2, z - .2, x + .2, z + .2, 2); man('porter' + x, x + .8, z + .5, -.5, { seat: .38, age: 58 }); man('porterb' + x, x - 1.1, z - .6, 1.2, { work: [null, 'call'] }); }
  for (let i = 0; i < 7; i++) { const x = 2548.4 + i * .54, z = -437.1; B.at(x, g(x, z), z, .1); truck(B, 0, 0, i % 3 ? '#2f7f74' : '#2f6fb0'); } solid(2548.1, -437.7, 2552, -436.6, 1.1);
  { const x = 2554.4, z = -437.2; B.at(x, g(x, z), z, 0); for (let i = 0; i < 4; i++) i % 3 === 1 ? bolt(B, -.8 + i * .5, .1, 1.5, .25, pick(r, CLOTHS), .13) : sack(B, -.8 + i * .5, .1 + (i % 2) * .2, .3, .85 + r() * .4); solid(x - 1.1, z - .5, x + 1.1, z + .5, 1.1); }
  for (let i = 0; i < 15; i++) { const z = i < 11 ? -441.4 - i * 1.05 : -463 - i * 1.05, x = 2541; B.at(x, g(x, z), z, -PI / 2 + (r() - .5) * .2); bike(B, r, 0, 0); } solid(2540, -452.6, 2542.2, -440.8, 1.1); solid(2540, -478.4, 2542.2, -473.8, 1.1); man('rider-west', 2542.8, -453.4, -PI / 2, { work: [null, 'sit', null] });
  { const WY = -PI / 2 + .045; // the west side, from the grey houses with letters on the wall to the shop of An C: z from north to south
    const wall = z => { const x = 2546.75 + (z + 441) * .045; return B.at(x, g(x - 1, z), z, WY).part('both'); }, unit = (z0, z1, q) => { wall((z0 + z1) / 2); shop(B, r, z1 - z0, q); }, W0 = -468.4, W1 = -438.4;
    wall((W0 + W1) / 2).box(0, 4.86, .13, W1 - W0, 2.1, .26, '#aeadaa', { sides: 'flrtu' }); for (let k = 1; k < 20; k++) B.box(-15 + k * 1.5, 4.86, .262, .014, 2.1, .004, '#8a8986', { sides: 'f' }); B.box(0, 5.9, .262, 30, .014, .004, '#8a8986', { sides: 'f' });
    wall(-461.2).box(0, 4.3, .2, 14.4, .62, .4, '#2b2c31', { sides: 'flrtu' }).box(0, 3.4, .16, 14.4, .92, .32, '#303136', { sides: 'flrtu' }); for (const z of [-468.2, -465.3, -458.6, -457.4, -454.2]) wall(z).box(0, 0, .16, .36, 3.4, .32, '#303136', { sides: 'flr' });
    unit(-468, -465.4, { f: 'glass', g: [''], hh: 3.4, frame: '#3a3c40', paper: .3 }); unit(-465, -461.4, { f: 'glass', g: [''], hh: 2.6, frame: '#7a7d80', paper: .8 }); { wall(-463.2); for (const e of [-1, 1]) B.box(e * 1.55, 0, .3, .6, 3.3, .6, '#b3202c', { sides: 'flr' }); B.box(0, 2.62, .3, 3.7, .68, .6, '#b3202c', { sides: 'flrtu' }); }
    unit(-461.3, -458.8, { f: 'shut', half: 1, hh: 3.4, steel: '#d9d9d3' }); wall(-456).face(0, 0, .05, 2.4, 3.4, '#1b1b1d'); for (let k = 0; k < 9; k++) B.box(.2, k * .2, .06 + k * .001, 1.3, .1, .02, '#8a4a34', { sides: 'f' }).box(.2, k * .2 + .1, .06, 1.3, .1, .015, '#5f3324', { sides: 'f' });
    wall(-456); hangSign(B, 'under', 0, 3.42, 1, .52, .12); wall(-463.2); hangSign(B, 'dental', .2, 3.5, 1, .32); hangSign(B, 'yeongchang', -.6, 6.1, 1, .26); hangSign(B, 'tk', -1.2, 5.2, 1, .26); wall(-460.4); hangSign(B, 'sena', -.2, 6.08, 1, .26); hangSign(B, 'hibest', -1, 5.2, 1, .26);
    unit(-454, -451.2, { s: 'zipup', y: 2.86, k: .98, out: .62, f: 'glass', g: ['ribbon', 'tubes'], hh: 2.86, frame: '#c9b46a', who: 1 }); stand('west1', 2.8, { who: 1, g: [] }, WY, true); unit(-451.2, -442.9, { f: 'glass', g: ['ribbon', 'charms', 'tubes', 'swatch'], hh: 3.5, frame: '#26282b', door: .6, paper: .1, aw: ['awn3', 4.5, 1.2, .5] }); hangSign(B, 'anc', .5, 4.95, 1, .3); stand('west2', 5, { who: 1, heap: 1, g: ['tubes'] }, WY, true);
    B.box(0, 4.5, .2, 8.4, .36, .4, '#ecebe6', { sides: 'flrtu' }); B.part('open').box(3.1, .1, .62, 2, 1.7, .5, '#2a2b2e', { sides: 'flrt' }).wall('strings', 3.1, .2, .878, 1.96, .9, r()).wall('strings', 3.1, 1.1, .878, 1.96, .66, r()); unit(-442.9, W1, { f: 'glass', g: ['', 'drapes', ''], hh: 3.1, frame: '#f0f0ec', door: .85, paper: .2 }); B.box(0, 3.1, .18, 4.5, 1.74, .36, '#edece8', { sides: 'flrtu' });
    solids.push({ pts: [[2545.2, -451], [2546.4, -451], [2546.4, -443], [2545.2, -443]].map(p => p), top: g(2545.5, -446) + .9 });
  }
  // ---- the lane between A and the other blocks: bolts, red awnings, trucks
  for (let i = 0; i < 6; i++) { const z = -481 + i * 6.2, x = 2631.2; B.at(x, g(2629, z), z, -PI / 2); awning(B, 0, 4.8, 3, 1.1, '#9f2f34', .32); for (let k = 0; k < 5; k++) bolt(B, -1.4 + k * .3, .34, 1.4 + r() * .3, .26, pick(r, CLOTHS)); if (i % 2) cartons(B, r, 1.2, .4, 3); if (i % 3 === 1) man('lane' + i, 2629.9, z + 1.6, -PI / 2, { trade: 'cloth', work: ['shelve', null] }); solid(2630.4, z - 1.6, 2631.3, z + 1.7, 1.2); }
  // ---- Cheonggyecheon side: the wall from (2704.3, -388.2) to (2570.8, -379.2), shutters under dark red awnings, cartons and trucks on the pavement
  const S = x => -379.2 - (x - 2570.8) * 9 / 133.5, south = x => B.at(x, g(x, S(x) + 1.4), S(x), .068).part('both');
  SOUTH.forEach((v, i) => { if (typeof v === 'number') return void pillar(south(v), 0); const [x0, x1, q] = v, x = (x0 + x1) / 2; south(x); shop(B, r, x1 - x0, { y: 2.88, ...q }); stand('south' + i, x1 - x0, q, .068, i % 3 !== 0); });
  // pale panels over the signs, as on the real wall; they also cover the plain signs of the map
  for (const [x0, x1] of [[2572, 2593.4], [2601.3, 2630.3], [2638.8, 2667], [2675.4, 2702.2]]) { const n = round((x1 - x0) / 5); for (let k = 0; k < n; k++) { south(x0 + (x1 - x0) * (k + .5) / n); const w = (x1 - x0) / n; B.box(0, 3.72, .13, w, 1, .26, '#c6ccce', { sides: 'flrtb' }); for (let e = 0; e < 4; e++) B.box(-w / 2 + e * w / 4, 3.72, .262, .016, 1, .004, '#8f979a', { sides: 'f' }); } }
  { // the door of block B, shut here: glass, pictures of the years, its two boards; and the way through the building with sacks and hand trucks on both sides
    south(2597.4); glass(B, r, 0, 5.6, 2, ['ribbon', 'bolts', 'tubes'], { frame: '#a9adb0', door: .7, paper: .1 }); hangSign(B, 'years', 0, 2.94, .86, .4, .03); B.box(0, 2, .3, 5.8, .94, .3, '#d6d3c8', { sides: 'lru' }).board('bDoor', -1.45, 2, .45, 2.9, { deep: .02, h: .92 }).board('bdong', 1.45, 2, .45, 2.9, { deep: .02, h: .92 }); B.quad([-3.1, 3.8, 1.1], [3.1, 3.8, 1.1], [3, 6.1, .28], [-3, 6.1, .28], '#6d1f2c', B.pic('awn4')).quad([-3.1, 3.52, 1.1], [3.1, 3.52, 1.1], [3.1, 3.8, 1.1], [-3.1, 3.8, 1.1], '#611a26'); for (const e of [-1, 1]) B.tri([e * 3.1, 3.8, 1.1], [e * 3.1, 3.8, .1], [e * 3, 6.1, .28], '#55161f'); B.quad([-3, 4.08, 1.012], [3, 4.08, 1.012], [2.96, 4.72, .784], [-2.96, 4.72, .784], '#ffffff', B.pic('valance'));
    south(2634.6); B.face(0, 0, .04, 8.2, 5.4, '#1b1d1f'); for (let k = 0; k < 5; k++) { const q = 1 - k * .17; B.face(0, .02 + k * .1, .045 + k * .002, 7.4 * q, 3 * q, ['#26292b', '#2f3335', '#262a2c', '#363b3d', '#8fa0a6'][k]); B.box(0, .02 + k * .1 + 3 * q - .12, .05 + k * .002, 1.6 * q, .04, .01, '#fffdf4', { sides: 'f', glow: true }); } B.box(0, 3.1, .08, 7.6, 1.8, .1, '#6f7577', { sides: 'fu' }); for (let k = 1; k < 7; k++) B.box(-3.8 + k * 1.09, 3.1, .134, .014, 1.8, .004, '#585d5f', { sides: 'f' }); B.box(0, 5.4, .2, 8.6, .5, .4, '#c9cfd1', { sides: 'flrtu' }); for (const e of [-1, 1]) B.box(e * 1.6, 2.7, .1, 1.1, .05, .1, '#fffdf4', { sides: 'fu', glow: true });
    for (const e of [-1, 1]) { for (let k = 0; k < 3; k++) sack(B, e * (3.4 - k * .5), .5 + (k % 2) * .3, .3, .6 + r() * .3); truck(B, e * 1.7, .5, e > 0 ? '#2f6fb0' : '#2f7f74'); const c = [[e * 1.4, .1], [e * 3.8, .1], [e * 3.8, 1], [e * 1.4, 1]].map(([a, b]) => B.to(a, 0, b)); solids.push({ pts: c.map(p => [p[0], p[2]]), top: c[0][1] + .9 }); }
  }
  // cartons and hand trucks by the kerb
  for (let i = 0; i < 11; i++) { const x = 2577 + i * 11.6; if (Math.abs(x - 2634.6) < 5 || Math.abs(x - 2671) < 5) continue; if (i % 2) { const z = S(x) + 4.6; B.at(x, g(x, z), z, .1).part('both'); for (let k = 0; k < 5; k++) cartons(B, r, -1.1 + k * .52, (k % 2) * .4, 1 + (k * 7 + i) % 4); solid(x - 1.5, z - .4, x + 1.4, z + .7, 1); } else { const z = S(x) + 4.4; B.at(x, g(x, z), z, .3).part('both'); for (let k = 0; k < 3; k++) truck(B, k * .5, 0, k % 2 ? '#2f6fb0' : '#3a3d41'); if (i % 4 === 0) man('south-porter' + i, x + 1.7, z + .3, .4, { work: [null, 'sit', null, 'call'] }); } }
  seats(B, folk); return { B, solids, folk, spots, name: 'dongdaemun-cloth-street' };
}

/** going in through one of the doors */
export function play(K, Z) {
  let going = false;
  return {
    near(x, z, out, on) {
      for (const s of Z.spots) { const d = Math.hypot(s.x - x, s.z - z); if (d > 2.8) continue;
        if (on) out.push({ kind: 'visit', s: 'dongdaemun-door', x: s.x, z: s.z, d, r: 2.8, low: -1, icon: '🧵', label: K.L('동대문종합시장 들어가기'), run: enter });
        else out.push({ kind: 'visit', s: 'dongdaemun-door', x: s.x, z: s.z, d, r: 2.8, low: 0, icon: '🌙', label: K.L('동대문종합시장: 8시부터 18시까지, 일요일은 쉬어요'), run: () => K.say('문이 잠겨 있어요. 월요일부터 토요일, 8시에 다시 오세요') }); }
    },
    dispose() { Z.hall?.exit?.(true, true); },
  };
  async function enter() { if (going) return; going = true; try { const m = await import('./dongdaemun-hall.js'); if (!K.signal.aborted) await m.enter(K); } finally { going = false; } }
}
