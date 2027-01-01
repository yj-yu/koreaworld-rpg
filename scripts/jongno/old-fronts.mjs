// Fronts of old eating places and tea rooms (노포) in Jongno and Euljiro, and first fronts for the other shops of Euljiro 3-ga to 5-ga.
//   DISTRICT=2 SHOPS=1 node scripts/snu-station/walls.mjs WALLS.json     (SHOPS: with the place and trade of every sign)
//   node scripts/jongno/old-fronts.mjs WALLS.json                then: node scripts/snu-station/fronts.mjs
// A shop gets an old front exactly when its room is an old one (public/interact/rooms/old-list.js), so outside and inside agree.
// Which of the old fronts, its colours and what stands before it are estimates. Walls whose note names something that was looked at stay as they are,
// but for the shops of the city's list of old shops.
import fs from 'node:fs';
import { fitOut } from '../../public/interact/interiors.js';
import { isOld, listed } from '../../public/interact/rooms/old-list.js';
import { rnd } from '../../public/props-ext/storefront-kit.js';
import { areaOf, draft, print, src } from '../snu-station/fronts.mjs';

const J = JSON.parse(fs.readFileSync(new URL('../../public/data/city-interact.json', import.meta.url))), rules = J.shop.map(([k, re]) => [k, re && new RegExp(re, 'i')]);
const trade = (name, cat) => { const k = rules.find(([, re]) => !re || re.test(name))[0]; return k === 'food' && cat !== 0 || cat === 0 && J.notFood?.includes(k) ? cat === 0 ? 'food' : null : k; };
const pick = (l, v) => l[Math.floor(v * l.length)];
const BRICK = ['#7a4a36', '#6b3f30', '#8a5a42', '#5f3c30'], TILE = ['#cbbf9f', '#b9b7a6', '#a9b7ae', '#d3cbb6'], CEMENT = ['#cfc4a8', '#bdb6a2', '#a9ab9f'], TARP = ['#3d6a50', '#2f5d8c', '#4b7a5c', '#7a3a30', '#5b6e76'], SASH = ['#a3a6a6', '#8f9391', '#6a4a30', '#3b4a44'];
export function oldFront(name, sk, seed) {
  const h = k => rnd(seed % 997 * .731, k), china = /반점|중화|짜장|짬뽕|^진아춘|^안동장/.test(name);
  if (sk === 'cafe') return { k: 'dabang', c: pick(BRICK, h(1)) };
  const k = china ? 'nopotile' : ['meat', 'pub', 'chicken'].includes(sk) ? pick(['daepo', 'daepo', 'nopo'], h(2)) : pick(['nopo', 'nopo', 'nopotile', 'nopowood'], h(2));
  const o = { k, c: pick(k === 'nopo' ? BRICK : k === 'nopowood' ? CEMENT : TILE, h(3)), trim: china ? '#8c2a22' : k === 'nopowood' ? '#5b3b24' : pick(SASH, h(4)) };
  const roof = h(5); if (roof < .55) { o.hood = 'tarp'; o.hc = pick(TARP, h(6)); o.deep = pick([.8, 1, 1.2], h(7)); } else if (roof < .8) { o.hood = 'metal'; o.hc = pick(['#6d7f84', '#7c8a7c', '#8b8d8c'], h(6)); o.deep = .8; } else o.hood = 'none';
  const all = k === 'daepo' ? ['drum', 'stools', 'gas', 'basins'] : ['stools', 'chairs', 'basins', 'gas', 'briquettes', 'crates']; o.out = all.filter((_, i) => h(10 + i) < .45).slice(0, 3); if (!o.out.length) o.out = [pick(all, h(20))];
  return o;
}

const walls = JSON.parse(fs.readFileSync(process.argv[2])), files = {}, count = {};
for (const w of walls) {
  const area = areaOf(...w.at); if (!area?.startsWith('jongno-') || !w.shops.some(s => s.length)) continue;
  const j = files[area] ||= JSON.parse(fs.readFileSync(src(area))), names = w.shops.map(l => l.map(s => s[0]));
  const old = w.shops.map(l => { for (const [name, x, z, cat] of l) { const sk = trade(name, cat), kind = J.rooms[sk]; if (kind !== 'rest' && kind !== 'cafe') continue; const shop = { x, z }, { seed } = fitOut(kind, sk, name, shop); if (isOld(kind, sk, name, shop, seed)) return [oldFront(name, sk, seed), !!listed(name, x, z)]; } return null; });
  let e = j.walls.find(q => Math.hypot(q.at[0] - w.at[0], q.at[1] - w.at[1]) < .6 && Math.abs(q.face - w.face) < 20);
  if (!e && area === 'jongno-euljiro') { const bays = draft({ ...w, shops: names }).map((o, i) => names[i].length ? o : o && ['old', 'shop', 'grill'].includes(o.k) ? { ...o, k: 'old' } : null); if (bays.some(Boolean) || old.some(Boolean)) j.walls.push(e = { at: w.at, face: w.face, bays, note: 'estimate' }); }
  else if (!e && old.some(Boolean)) j.walls.push(e = { at: w.at, face: w.face, bays: w.shops.map(() => null), note: 'estimate' });
  if (!e) continue;
  old.forEach((o, i) => { if (o && i < e.bays.length && (o[1] || /^estimate/.test(e.note))) { e.bays[i] = o[0]; count[area] = (count[area] || 0) + 1; } });
}
for (const [a, j] of Object.entries(files)) { if (a === 'jongno-euljiro') j.walls.sort((p, q) => p.at[0] - q.at[0] || p.at[1] - q.at[1]); fs.writeFileSync(src(a), print(j)); }
console.log('old fronts', count);
