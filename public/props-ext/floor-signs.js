// Lit tenant signs on the second to eighth floors: clinics, academies, salons and offices.
//   Who: real tenants of the chunk (streamer.shopsAt) inside the building's own outline. Names are data. Beside the trades that sit
//   upstairs these are the shops of the building that found no room for a board over the ground floor (upstairs).
//   Which floor, colour and shape: estimates. The source lists no floor, so tenants fill the floors from the second one up.
//   Where: the wall that already carries the building's street signs. A stack of boxes stands out from one end of the wall,
//   wide names lie on the bands between floors, either as light boxes or as raised channel letters on a thin panel.
//   Sizes keep to Seoul's sign rules (easylaw.go.kr, projecting and wall signs): a projecting box ends 1 m from the wall at most,
//   all outer ends in one line, no longer than 3.5 m, 30 cm thick at most. Boards 80 cm high at most, single letters 45 cm.
//   Trades (estimate): the source lists hardly any tenant above the street, so shop buildings of three to seven storeys on main roads and in
//   busy shopping lanes (tradeShare) also carry plain trade words such as billiards or study room, one a floor at most, with the floor on the box.
//   Never a shop name, never a clinic (those are in the data), none in quiet lanes, none over a motel or inn (motels.js). The windows of the building repeat the same trades.
//   Share of channel letters, fading and pipes are estimates. Same material and glyphs as the shop signs, one draw call for all of them.
import { createRays } from './ray-cells.js';
import { sample } from './facade-relief.js';
import { cullToView } from './view-cull.js';
import { shopRow, shopWords, storeFronts } from './shop-words.js';
import { nameBoards, places, stamp } from './town-signs.js';
import { glassWords } from './glass-words.js';
import { KINDS } from './storefront-kit.js';
import { lodges } from './motels.js';
import { shopBand } from '../lib/shop-entries.js';
import { bandsOf, glassNames, glassRows, kindOf, tradeAt, windowRows, windowWords } from './window-words.js';
import { underArcade } from '../markets/namdaemun-line.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const RANGE = 300, WINDOWS = 180, TRADES = 130, BUSY = 45, FLOOR = 3.6, GROUND = 4.2, TOP = 8, GAP = .3;
const TENANT = /(의원|병원|한의원|치과|외과|내과|안과|피부과|산부인과|이비인후과|비뇨기과|소아과|소아청소년과|정신건강의학과|정형외과|신경외과|통증의학과|재활의학과|가정의학과|학원|교습소|어학원|스터디카페|헤어|미용실|에스테틱|네일|필라테스|요가|피트니스|헬스|센터|법무사|세무사|노무사|공인중개사|사무소|노래방|노래연습장|당구장|만화카페|PC방|피씨방)/;
// Endings that Korean signs put on a line of their own.
const KIND = /(소아청소년과의원|이비인후과의원|정신건강의학과의원|성형외과의원|정형외과의원|신경외과의원|산부인과의원|피부과의원|비뇨기과의원|통증의학과의원|재활의학과의원|가정의학과의원|치과의원|한의원|내과의원|외과의원|안과의원|소아청소년과|이비인후과|정신건강의학과|성형외과|정형외과|신경외과|산부인과|피부과|비뇨기과|통증의학과|재활의학과|가정의학과|치과|내과|안과|외과|의원|병원|어학원|학원|헤어|미용실|에스테틱|필라테스|센터|노래방|당구장|PC방|피씨방)$/;
// Board, letters: mostly white and charcoal, like the boards at street level (estimate, after road view of June 2026).
const COLORS = [['#efeeea', '#1f3a66'], ['#efeeea', '#26282b'], ['#26282b', '#efece4'], ['#efeeea', '#a5231f'], ['#e8e6df', '#235a40'], ['#303338', '#f1eee6'], ['#efeeea', '#26282b'], ['#1e3558', '#f1eee6'], ['#e6e5e0', '#4d3a66'], ['#8f2320', '#f1eee6'], ['#22483a', '#f1eee6'], ['#cfa638', '#2a2320']];

// Projecting box: gap to the wall, width, half its thickness. Wide names: board and single letters. Metres.
export const SIDE = { gap: .16, w: .8, half: .125 }, BOARD_H = .8, LETTER = .45;
export const isTenant = ([, , , cat, name]) => typeof name === 'string' && cat !== 6 && !/약국|동물|약방/.test(name) && TENANT.test(name);
// Phones draw at most 400 street boards a tile. There a shop without a board says nothing about its floor.
export const allBoards = (signInfo, shops) => (signInfo?.length || 0) * 1.2 > shops.length;
// A real shop inside the building without a board at street level: most likely upstairs (estimate). Kinds that need the street door are left
// out, and so are names the list cuts off at eleven letters.
const STREET = /약국|동물|약방|편의점|세븐일레븐|이마트24|미니스톱|^CU([^a-z]|$)|^GS25|은행|주차|스토어|플래그십|빌딩|아파트|오피스텔/;
export const upstairs = ([, , , cat, name], named) => typeof name === 'string' && cat < 6 && name.length > 1 && name.length < 11 && !named.has(name) && !STREET.test(name);
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ (h >>> 13)) >>> 0; };

// Two sign lines: the tenant's own name and what it is.
export function lines(name) {
  const text = name.replace(/\s+/g, ' ').trim(), kind = KIND.exec(text)?.[0], own = kind ? text.slice(0, -kind.length).trim() : text;
  return kind && own ? [own, kind] : [text];
}

// Raised letters instead of a light box for a wide name. About half of them (estimate).
export const isChannel = name => (hash(name) >>> 6) % 8 < 4;

// Paint after some years of sun, 0 new to 1 oldest: colours turn pale, white turns yellowish. Takes and returns linear rgb.
export function faded([r, g, b], age) {
  const pale = Math.min(r, g, b) > .6, k = age * (pale ? .3 : .2), to = pale ? [.74, .66, .47] : [.46, .43, .38];
  return [r, g, b].map((v, i) => v + (to[i] - v) * k);
}

export function inside(x, z, p) {
  let hit = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit;
  return hit;
}

// The collision grid keeps each tile's original building order. Its cells
// include protruding footprints, so use the actual probe point, even at seams.
const candidates = (collider, list, p) => collider._bc?.(list, p, 0) || list;
export function tenantAt(collider, list, x, z) {
  for (const b of candidates(collider, list, { x, z })) {
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 &&
      !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6 && inside(x, z, b.pts)) return b;
  }
}
export function wallBlocked(collider, tiles, b, base, x, z) {
  const point = { x, z };
  for (const { blds } of tiles) for (const o of candidates(collider, blds, point)) {
    if (o !== b && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && o.pts && o.top > base + 5 &&
      o.x1 > b.x0 - 3 && o.x0 < b.x1 + 3 && o.z1 > b.z0 - 3 && o.z0 < b.z1 + 3 && inside(x, z, o.pts)) return true;
  }
  return false;
}

// Metres to lift a board from y0 to y1 so that a ledge with its top at this height does not hide it. A coping at the roof is no reason to lift.
export const clearOf = (top, y0, y1, roof) => { const lift = Math.max(0, top + .35 - y0); return y1 + lift <= roof - .8 ? lift : 0; };

// Wall i of the outline: start, direction along it (left to right seen from the street), outward, length. Null under 6 m.
function edge(p, i) {
  const j = (i * 2 + 2) % p.length;
  let ax = p[i * 2], az = p[i * 2 + 1], bx = p[j], bz = p[j + 1];
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 6) return null;
  let nx = (bz - az) / len, nz = (ax - bx) / len;
  if (inside((ax + bx) / 2 + nx * .3, (az + bz) / 2 + nz * .3, p)) { nx = -nx; nz = -nz; }
  if ((bx - ax) * nz - (bz - az) * nx < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
  return { ax, az, rx: (bx - ax) / len, rz: (bz - az) / len, nx, nz, len };
}
// Top of the shop front on wall i, or NaN.
const frontOf = (b, i) => b.tops?.[i] > -1e8 ? b.tops[i] : NaN;

// A shop building (use 3), or a house, school or office block (2, 4, 6) whose street floor is let to several real shops.
const shopHouse = (b, names, signs) => b.k === 3 || (b.k === 2 || b.k === 4 || b.k === 6) && names.size + signs.filter(s => s[0] > b.x0 - 1 && s[0] < b.x1 + 1 && s[1] > b.z0 - 1 && s[1] < b.z1 + 1).length > 2;
// Up to two other walls with a shop front that turn away from this one, the longest first.
export function otherFronts(b, wall) {
  const out = [];
  for (let i = 0; i < b.pts.length / 2; i++) {
    const w = frontOf(b, i) > -1e8 ? edge(b.pts, i) : null;
    if (w && w.nx * wall.nx + w.nz * wall.nz < .7) out.push(w);
  }
  return out.sort((a, c) => c.len - a.len).slice(0, 2);
}

// Share of the upper floors with a trade sign. shops: real shops within BUSY m of the wall, main: the wall faces a main road.
export const tradeShare = (shops, main) => main ? Math.min(.75, .55 + shops / 100) : Math.max(0, Math.min(.55, (shops - 26) / 35));
// Does this wall face a road at least 10 m wide close by? roads: { w, ax, az, bx, bz }.
export function facesMain(w, roads) {
  const x = w.ax + w.rx * w.len / 2, z = w.az + w.rz * w.len / 2;
  return roads.some(r => {
    const dx = r.bx - r.ax, dz = r.bz - r.az, t = Math.max(0, Math.min(1, ((x - r.ax) * dx + (z - r.az) * dz) / (dx * dx + dz * dz || 1)));
    const vx = r.ax + dx * t - x, vz = r.az + dz * t - z, d = Math.hypot(vx, vz);
    return r.w >= 10 && d < r.w / 2 + 11 && vx * w.nx + vz * w.nz > d * .7;
  });
}
// Trade words of one building from the second floor up. free: how many floors have no sign yet.
export function trades(seed, floors, share, free) {
  const out = [];
  for (let f = 0; f < floors && out.length < free; f++) if (sample(seed, f, 733) < share) {
    let k = 0, word;
    do word = tradeAt(sample(seed, f * 9 + k, 739)); while (out.includes(word) && ++k < 9);
    if (!out.includes(word)) out.push(word);
  }
  return out;
}

// The wall with the most street signs, or the longest one with a shop front (b.tops) where no sign hangs yet, on the main road if there is one.
export function streetWall(b, signs, roads = []) {
  let best = null, most = 0;
  for (let i = 0; i < b.pts.length / 2; i++) {
    const w = edge(b.pts, i);
    if (!w) continue;
    let k = 0;
    for (const s of signs) {
      const u = (s[0] - w.ax) * w.rx + (s[1] - w.az) * w.rz, d = (s[0] - w.ax) * w.nx + (s[1] - w.az) * w.nz;
      if (s[5] * w.nx + s[6] * w.nz > .95 && u > -.5 && u < w.len + .5 && Math.abs(d) < 1.2) k++;
    }
    if (!k && !(frontOf(b, i) > -1e8)) continue;
    const score = k * 100 + w.len + (!k && facesMain(w, roads) ? 60 : 0);
    if (score <= most) continue;
    most = score;
    best = w;
  }
  return best;
}

// Signs of one building: { t, y, w, h, name, side } in metres. side: a box standing out from the wall.
//   link: top of the box right below on the same stack, which shares its pipe.
//   taken: [t0, t1, y0, y1] of signs already on the wall. y is the bottom edge, measured from base.
//   open(t): false where a neighbour stands in front of the wall there.
//   bands: middle heights of the solid wall between the windows from the second floor up, where they are known. Else
//   step, sill: storey height and ground level of the drawn facade, so that wide names centre on its floor lines and not on the windows.
//   id(name): what paint and style follow, so that one trade word looks different on every building.
//   grid: storeys of a glass front (glassRows, y from base). There a wide name fills whole fields between two uprights, on the panel at the floor.
export function layout(wall, height, tenants, taken, open = () => true, step = 0, sill = 0, bands = [], grid = [], id = n => n) {
  const top = Math.min(TOP, Math.floor((height - 1.2 - GROUND) / FLOOR) + 1), out = [];
  if (top < 2) return out;
  const free = (t0, t1, y0, y1) => !taken.some(o => t0 < o[1] + GAP && t1 > o[0] - GAP && y0 < o[3] + GAP && y1 > o[2] - GAP);
  const add = (t, y, w, h, name, side, floor) => {
    const half = side ? .15 : w / 2;
    if (t - half < .3 || t + half > wall.len - .3 || y + h > height - .8 || !free(t - half, t + half, y, y + h)) return false;
    taken.push([t - half, t + half, y, y + h]);
    out.push({ t, y, w, h, name, side, floor, id: id(name) });
    return out.at(-1);
  };
  let list = [...tenants];
  const first = hash(id(list[0] || '')) & 1 ? wall.len - .6 : .6, ends = [first, wall.len - first].filter(open);
  // Long walls carry a second stack at the other end.
  for (const t of ends.slice(0, wall.len > 18 ? 2 : 1)) {
    let below = null;
    for (let floor = 2; floor <= top && list.length > (floor > 2 ? 1 : 0); floor++) {
      // Names are written downwards on the narrow box, unless they are too long for it.
      const name = list[0], own = [...lines(name)[0]].length, tall = own <= 7 && (own > 3 || hash(id(name)) % 3 < 2);
      const s = add(t, GROUND + (floor - 2) * FLOOR + .4, SIDE.w, tall ? 2.9 : 1.3, name, true, floor);
      if (s) { if (below) s.link = below.y + below.h; list.shift(); }
      below = s;
    }
  }
  // Names on the bands between floors, no more than about a third of the wall on each. Tenants without a box go first,
  // then some of the others: a box and a wide name together are common.
  list = [...list, ...out.map(s => s.name).filter(n => hash(id(n)) % (id(n) === n ? 4 : 2))];
  for (let floor = 2; floor <= top && list.length; floor++) {
    const row = grid.length ? grid.filter(r => r.y > GROUND - .5)[floor - 2] : null;
    if (grid.length ? !row : bands.length && !bands[floor - 2]) break;
    const y = row ? row.y + row.h * .135 - BOARD_H / 2 : bands.length ? bands[floor - 2] - BOARD_H / 2 : step ? sill + floor * step - BOARD_H / 2 : GROUND + (floor - 1) * FLOOR - .475;
    let used = 0;
    for (const f of [.3, .7, .5]) {
      if (!list.length) break;
      const name = list[0];
      let t = wall.len * f, w = Math.min(7, Math.ceil(([...name].length * (isChannel(id(name)) ? .5 : .62) + .5) / 1.2) * 1.2); // few widths, so that boards over each other line up
      if (row) {
        const field = row.bay * 2, all = Math.floor((row.n - row.odd) / 2), k = Math.max(1, Math.round((w - .4) / field));
        if (k > all) continue;
        t = row.u + row.odd * row.bay + (Math.min(all - k, Math.max(0, Math.round((t - row.u) / field - k / 2))) + k / 2) * field;
        w = k * field - .16;
      }
      if (used + w > wall.len / 3 + 2 || !open(t) || !add(t, y, w, BOARD_H, name, false, floor)) continue;
      used += w; list.shift();
    }
  }
  return out;
}

// A solid wall rules out a shop sign. A sash window carries a paper menu.
// Track just those bays for each wall queried, even while a street is still loading.
// Recheck them once per catalogue change, never on ordinary drawing frames.
function glassReader() {
  const seen = [];
  const marks = bays => bays?.reduce((s, b, i) => {
    if (b?.win === 'solid') return s + 'b' + i + ',';
    return (b?.win || KINDS[b?.k]?.win) === 'sash' ? s + i + ',' : s;
  }, '') || '';
  let token = globalThis.__storefronts?.wallSet;
  function wallAt(x, z, nx, nz) {
    const bays = globalThis.__storefronts?.wallAt?.(x, z, nx, nz);
    seen.push([x, z, nx, nz, marks(bays)]);
    return bays;
  }
  function current() {
    const fronts = globalThis.__storefronts;
    if (token === fronts?.wallSet) return true;
    for (const [x, z, nx, nz, before] of seen) if (marks(fronts?.wallAt?.(x, z, nx, nz)) !== before) return false;
    token = fronts?.wallSet;
    return true;
  }
  return { wallAt, current };
}

export function createFloorSigns({ atlas, THREE }, scene) {
  const game = () => globalThis.__game;
  // rects: every board and word as in the street signs' userData.rects, so that outdoor units keep off them. rev: grows with each build.
  // budget: milliseconds of work per frame. longest and total: what the last build took.
  const stats = globalThis.__floorSigns = { signs: 0, trades: 0, buildings: 0, words: 0, glass: 0, films: 0, budget: 2, longest: 0, total: 0, busy: false, rects: [], shops: [], rev: 0 };
  let mesh = null, cull = null, key = '', reader = null, job = null, raf = 0, dead = false;
  const color = new THREE.Color(), parsed = new Map(); // a dozen paints, asked for by every sign
  const rgb = (hex, k = 1) => {
    let c = parsed.get(hex);
    if (!c) { color.set(hex); parsed.set(hex, c = [color.r, color.g, color.b]); }
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  const white = [0, 0], frame = [0, 0, 0, 0], cell = [0, 0, 0, 0], ray = new THREE.Raycaster(), rays = createRays(THREE);
  ray.layers.enable(27); // models drawn together by app-ext/block-draw.js

  let years = 0; // how worn the sign being drawn is, 0 to 127, for the surface shader (aSgAge in src/signs.js)
  // Flat rectangle facing (nx, nz), d in front of (x, z), from x0 to x1 to the right as the viewer sees it.
  function quad(B, x, z, nx, nz, d, x0, x1, y0, y1, uv, col, em) {
    // Every letter comes through here, so the room is made once and the numbers are written side by side.
    const P = B.pos.add(12), N = B.nor.add(16), C = B.col.add(12), U = B.uv.add(8), E = B.em.add(4);
    const pos = B.pos.a, nor = B.nor.a, colors = B.col.a, uvs = B.uv.a, ems = B.em.a, spread = uv.length === 4;
    for (let k = 0; k < 4; k++) {
      const right = k === 1 || k === 2, a = right ? x1 : x0, i = P + k * 3, n = N + k * 4, c = C + k * 3, u = U + k * 2;
      pos[i] = x + nx * d + nz * a; pos[i + 1] = k < 2 ? y0 : y1; pos[i + 2] = z + nz * d - nx * a;
      nor[n] = Math.round(nx * 127); nor[n + 2] = Math.round(nz * 127); nor[n + 3] = years;
      colors[c] = col[0]; colors[c + 1] = col[1]; colors[c + 2] = col[2]; ems[E + k] = em;
      uvs[u] = (spread && right ? uv[2] : uv[0]) * 65535 + .5; uvs[u + 1] = (spread && k < 2 ? uv[3] : uv[1]) * 65535 + .5;
    }
    corners(B, P / 3);
  }
  function corners(B, o) {
    const i = B.idx.add(6), v = B.idx.a;
    v[i] = v[i + 3] = o; v[i + 1] = o + 1; v[i + 2] = v[i + 4] = o + 2; v[i + 5] = o + 3;
  }
  // Lid or underside of a box.
  function cap(B, x, z, nx, nz, hw, d0, d1, y, up, col) {
    const o = B.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      // corners in the order (-hw, d1), (hw, d1), (hw, d0), (-hw, d0) for a lid, the other way round underneath
      const a = k === 1 || k === 2 ? hw : -hw, d = (k < 2) === !!up ? d1 : d0;
      B.pos.p3(x + nx * d + nz * a, y, z + nz * d - nx * a);
      B.nor.a[B.nor.add(4) + 1] = up ? 127 : -127; B.col.p3(col[0], col[1], col[2]); B.em.p1(0); B.uv.p2(white[0] * 65535 + .5, white[1] * 65535 + .5);
    }
    corners(B, o);
  }
  // side: colour of the returns of a raised letter, drawn as a darker copy behind the face. em: glow after dark, for letters that carry no lamp.
  function text(B, x, z, nx, nz, d, str, w, y, h, col, side, em = side ? 1 : col[0] + col[1] + col[2] > 1.2 ? 1.5 : .5) {
    const slots = [...str].map(c => [c, atlas.glyph(c)]), adv = slots.reduce((s, [, g]) => s + atlas.adv(g), 0);
    if (!(adv > 0)) return;
    const squeeze = Math.min(1, Math.max(.7, w / (adv * h))), size = Math.min(h, w / (adv * squeeze)), q = size / .78;
    let pen = -adv * size * squeeze / 2;
    for (const [c, g] of slots) {
      const a = atlas.adv(g) * size * squeeze, m = pen + a / 2;
      pen += a;
      if (!g || c === ' ') continue;
      atlas.uv(g, cell);
      quad(B, x, z, nx, nz, d, m - q * squeeze / 2, m + q * squeeze / 2, y - q / 2, y + q / 2, cell, col, em);
      if (side) quad(B, x, z, nx, nz, d - .035, m - q * squeeze / 2, m + q * squeeze / 2, y - q / 2, y + q / 2, cell, side, 0);
    }
  }
  // A board with a trade word where the shop's own name is not known (estimate), drawn by the street signs' own maker.
  function tradeBoard(B, x, z, nx, nz, d, word, free, y, up) {
    const h = hash(word + Math.round(x * 2) + ',' + Math.round(z * 2));
    join(B, globalThis.__signBake(word, x, z, nx, nz, d, free, y, h | 1, !up && (h >>> 21) % 5 < 2, up));
  }
  function join(B, M) {
    const n = M.v, o = B.pos.length / 3;
    const P = B.pos.add(n * 3), N = B.nor.add(n * 4), C = B.col.add(n * 3), U = B.uv.add(n * 2), E = B.em.add(n), I = B.idx.add(M.i);
    B.pos.a.set(M.pos.subarray(0, n * 3), P); B.nor.a.set(M.norm.subarray(0, n * 4), N); B.col.a.set(M.col.subarray(0, n * 3), C);
    B.uv.a.set(M.uv.subarray(0, n * 2), U); B.em.a.set(M.em.subarray(0, n), E);
    for (let i = 0; i < M.i; i++) B.idx.a[I + i] = M.idx[i] + o;
  }
  function sign(B, wall, base, off, s) {
    years = 10 + ((hash(s.id) >>> 9) % 100 / 100) ** 2 * 110;
    paintSign(B, wall, base, off, s);
    years = 0; // glass films and doors stay as they are
  }
  function paintSign(B, wall, base, off, s) {
    const [bg, ink] = COLORS[hash(s.id) % COLORS.length], age = (hash(s.id) >>> 9) % 100 / 100, board = faded(rgb(bg), age), edge = rgb('#8b9094', .8), arm = rgb('#4c5054'), face = faded(rgb(ink), age * .6), [own, part] = lines(s.name), kind = part || (s.id !== s.name ? s.floor + '층' : '');
    const y0 = base + s.y, y1 = y0 + s.h, x = wall.ax + wall.rx * s.t + wall.nx * off, z = wall.az + wall.rz * s.t + wall.nz * off;
    if (inMarket(x, z, y0)) return;
    B.rects.push(x, z, y0, y1, s.side ? .15 : s.w / 2, wall.nx, wall.nz);
    const write = (cx, cz, nx, nz, d, w) => {
      if (s.side && s.h > 2) {
        const c = [...own].slice(0, 7), step = Math.min(w * .82, (s.h - .55) / c.length);
        c.forEach((ch, i) => text(B, cx, cz, nx, nz, d, ch, w, y1 - .2 - step * (i + .5), step * .9, face));
        if (kind) text(B, cx, cz, nx, nz, d, kind.replace(/의원$/, '') || kind, w * .88, y0 + .2, .24, face);
      } else if (s.side && kind) {
        text(B, cx, cz, nx, nz, d, own, w * .9, y0 + s.h * .69, s.h * .34, face);
        text(B, cx, cz, nx, nz, d, kind, w * .9, y0 + s.h * .28, s.h * .27, face);
      } else text(B, cx, cz, nx, nz, d, s.name, w * .92, (y0 + y1) / 2, s.h * (s.side ? .4 : .6), face);
    };
    if (!s.side) {
      const hw = s.w / 2;
      // About half of the wide ones are no box: letters alone, round or slanted ends, tiles (src/signs.js).
      if (globalThis.__signBake && (hash(s.id) >>> 5) % 9 < 5) return tradeBoard(B, x, z, wall.nx, wall.nz, 0, s.name, s.w / .94, (y0 + y1) / 2, true);
      if (isChannel(s.id)) {
        // A thin unlit panel and lit letters that stand 7 cm off it. A pale panel keeps coloured letters, a dark one bright letters.
        const pale = Math.min(...board) > .4, c = pale || Math.max(...face) > .6 ? face : board, tray = rgb(pale ? '#cfccc4' : age < .5 ? '#2b2e33' : '#3b332d'), side = tray.map(v => v * .6), y = (y0 + y1) / 2, h = LETTER * .75;
        quad(B, x, z, wall.nx, wall.nz, .06, -hw, hw, y - h, y + h, white, tray, 0);
        cap(B, x, z, wall.nx, wall.nz, hw, -.05, .06, y + h, true, side); cap(B, x, z, wall.nx, wall.nz, hw, -.05, .06, y - h, false, side);
        for (const e of [-1, 1]) quad(B, x + wall.nz * hw * e, z - wall.nx * hw * e, wall.nz * e, -wall.nx * e, 0, -.06, .06, y - h, y + h, white, side, 0);
        return text(B, x, z, wall.nx, wall.nz, .13, s.name, s.w - .3, y, LETTER, c, c.map(v => v * .3));
      }
      quad(B, x, z, wall.nx, wall.nz, .2, -hw, hw, y0, y1, frame, board, .95);
      cap(B, x, z, wall.nx, wall.nz, hw, -.05, .2, y1, true, edge); cap(B, x, z, wall.nx, wall.nz, hw, -.05, .2, y0, false, edge);
      for (const e of [-1, 1]) {
        const ex = x + wall.nz * hw * e + wall.nx * .075, ez = z - wall.nx * hw * e + wall.nz * .075;
        quad(B, ex, ez, wall.nz * e, -wall.nx * e, 0, -.125, .125, y0, y1, white, edge, 0);
      }
      return write(x, z, wall.nx, wall.nz, .235, s.w);
    }
    // Box standing out from the wall on two arms, written on both sides. In a stack a square pipe on the wall carries them all.
    const cx = x + wall.nx * (SIDE.gap + s.w / 2), cz = z + wall.nz * (SIDE.gap + s.w / 2), T = SIDE.half, foot = s.link === undefined ? 0 : base + s.link - .3;
    const round = globalThis.__signRound && (hash(s.id) >>> 7) % 4 < 1;
    if (round) join(B, globalThis.__signRound(cx, cz, wall.rx, wall.rz, T, s.w / 2, y0, y1, board, edge, years));
    for (const e of [-1, 1]) {
      const fx = wall.rx * e, fz = wall.rz * e;
      if (!round) quad(B, cx, cz, fx, fz, T, -s.w / 2, s.w / 2, y0, y1, frame, board, .95);
      write(cx, cz, fx, fz, T + .012, s.w);
      for (const y of [y0 + .18, y1 - .24]) quad(B, x + wall.nx * .08, z + wall.nz * .08, fx, fz, .03, -.1, .1, y, y + .06, white, arm, 0);
      if (foot) quad(B, x + wall.nx * .04, z + wall.nz * .04, fx, fz, .03, -.04, .04, foot, y1 - .1, white, arm, 0);
    }
    if (foot) quad(B, x, z, wall.nx, wall.nz, .08, -.03, .03, foot, y1 - .1, white, arm, 0);
    // Plates bolted to the wall behind the arms of a single box.
    else if (s.id === s.name) for (const y of [y0 + .1, y1 - .32]) quad(B, x, z, wall.nx, wall.nz, .02, -.1, .1, y, y + .22, white, arm, 0);
    if (round) return;
    quad(B, cx, cz, wall.nx, wall.nz, s.w / 2, -T, T, y0, y1, white, edge, 0);
    if (s.id === s.name) quad(B, cx, cz, -wall.nx, -wall.nz, s.w / 2, -T, T, y0, y1, white, edge, 0); // 16 cm from the wall
    cap(B, cx, cz, wall.nx, wall.nz, T, -s.w / 2, s.w / 2, y1, true, edge); cap(B, cx, cz, wall.nx, wall.nz, T, -s.w / 2, s.w / 2, y0, false, edge);
  }

  // Modelled buildings stand a little in front of or behind the outline: metres from the outline to the drawn wall.
  // Meshes are taken one by one, with a pause after each.
  function* wallOffset(models, wall, t, y) {
    let far = 8;
    ray.ray.origin.set(wall.ax + wall.rx * t + wall.nx * 4, y, wall.az + wall.rz * t + wall.nz * 4);
    ray.ray.direction.set(-wall.nx, 0, -wall.nz);
    for (const o of models) {
      while (!(globalThis.__koopRest?.whole(o.geometry) ?? true)) yield; // the block's numbers may rest on disk (lib/geometry-rest.js)
      ray.far = far;
      const hit = yield* rays.first(ray, o);
      if (hit) far = hit.distance;
      yield;
    }
    return models.length && far < 8 ? 4 - far : 0;
  }

  // A ledge between two floors can stand half a metre out and hide a flat board from the pavement: metres to lift the board clear of it.
  function* overLedge(frames, wall, t, off, y0, y1, roof) {
    let top = -Infinity;
    ray.ray.origin.set(wall.ax + wall.rx * t + wall.nx * (off + .35), y1 + .4, wall.az + wall.rz * t + wall.nz * (off + .35));
    ray.ray.direction.set(0, -1, 0);
    ray.far = y1 - y0 + 1.2;
    for (const o of frames) {
      while (!(globalThis.__koopRest?.whole(o.geometry) ?? true)) yield;
      const hit = yield* rays.first(ray, o);
      if (hit) top = Math.max(top, hit.point.y);
      yield;
    }
    return clearOf(top, y0, y1, roof);
  }

  // Finished signs of a building stay as they are until its street signs or the modelled blocks around it change.
  // A landmark that comes or goes elsewhere is no reason to measure a wall again: that was most of the work while moving.
  let made = new Map();
  // The numbers of a part go straight into typed arrays that double when full. Plain arrays of numbers grown over many frames
  // reached the old generation and were most of the garbage behind the long memory clean-up pauses while moving.
  class Grow {
    constructor(T) { this.a = new T(64); this.length = 0; }
    room(n) { if (this.length + n > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.length + n)); b.set(this.a); this.a = b; } }
    add(n) { this.room(n); const at = this.length; this.length = at + n; return at; } // where to write the next n numbers
    p1(a) { this.room(1); this.a[this.length++] = a; }
    p2(a, b) { this.room(2); const v = this.a, n = this.length; v[n] = a; v[n + 1] = b; this.length = n + 2; }
    p3(a, b, c) { this.room(3); const v = this.a, n = this.length; v[n] = a; v[n + 1] = b; v[n + 2] = c; this.length = n + 3; }
    trim() { this.a = this.a.slice(0, this.length); } // finished parts are kept for a while: without the spare room
    get view() { return this.a.subarray(0, this.length); }
  }
  const empty = () => ({ pos: new Grow(Float64Array), nor: new Grow(Int8Array), uv: new Grow(Uint16Array), col: new Grow(Float32Array), em: new Grow(Float32Array), idx: new Grow(Uint32Array), rects: [] });
  const around = (models, wall) => wall ? models.filter(m => Math.hypot(m.x - wall.ax, m.z - wall.az) < m.r) : [];
  const idsOf = list => list.map(m => m.id).join();
  function* house(B, b, wall, close, names, data, tiles, faces, glass, share, seed) {
    let count = 0;
    yield;
    if (!wall) return [0, []];
    const base = game().streamer.terrainHeightAt(wall.ax + wall.rx * wall.len / 2, wall.az + wall.rz * wall.len / 2);
    const height = b.top - (b.ridge ? b.ridge[4] : 0) - base;
    if (!(height > 9)) return [0, []];
    // The glass of an office tower stays clear: its tenants have their names low on the lobby front (officeGlass in src/signs.js).
    if (b.fl === false && !b.glassLobby && !b.tops && height > 20) return [0, []];
    const along = (x, z) => Math.abs((x - wall.ax) * wall.nx + (z - wall.az) * wall.nz) < 2 ? (x - wall.ax) * wall.rx + (z - wall.az) * wall.rz : NaN, taken = [];
    const r = data.rects || [], v = data.blades || [];
    for (let i = 0; i < r.length; i += 7) { const t = along(r[i], r[i + 1]); if (t === t) taken.push([t - r[i + 4], t + r[i + 4], r[i + 2] - base, r[i + 3] - base]); }
    for (let i = 0; i < v.length; i += 4) { const t = along(v[i], v[i + 1]); if (t === t) taken.push([t - .4, t + .4, v[i + 2] - base, v[i + 3] - base]); }
    // Trades for floors that show no real name yet, on the wall of an ordinary building
    const floors = Math.min(6, Math.round(height / 3.5)) - 1;
    const guess = share && height < 27 ? trades(seed, floors, share, floors - names.size - (taken.filter(o => o[2] > GROUND + .5 && o[1] > 0 && o[0] < wall.len).length >> 1)) : [], id = n => guess.includes(n) ? n + seed : n;
    yield;
    const collider = game().streamer.collider;
    const open = t => ![[-1, .3], [1, .3], [0, 1.4]].some(([side, depth]) => {
      const x = wall.ax + wall.rx * (t + side) + wall.nx * depth, z = wall.az + wall.rz * (t + side) + wall.nz * depth;
      return wallBlocked(collider, tiles, b, base, x, z);
    });
    const near = close.flatMap(m => m.walls), frames = close.flatMap(m => m.frames), probed = new Map();
    // Rows of the worker's facade (b.fl). A modelled building nearby may have rows of its own.
    let cx = 0, cz = 0;
    for (let i = 0; i < b.pts.length; i += 2) { cx += b.pts[i] * 2 / b.pts.length; cz += b.pts[i + 1] * 2 / b.pts.length; }
    const ground = game().streamer.terrainHeightAt(cx, cz), storey = close.length || !b.fl ? 0 : (base + height - .9 - ground) / b.fl, step = storey > 2.4 && storey < 5 ? storey : 0;
    const bands = faces && !close.length ? bandsOf(windowRows(faces, wall), base + 3.5).map(y => y - base) : [];
    // Before the relief pass is ready there may be no window rows yet.
    if (!close.length && !bands.length && b.shopHead != null)
      for (let fl = 2; fl < b.fl; fl++) bands.push(shopBand(b.shopHead, b.top - .9, b.fl, fl) - base);
    const grid = glass && !close.length ? glassRows(glass, wall).map(r => ({ ...r, y: r.y - base })) : [];
    yield;
    for (const s of layout(wall, height, [...[...names].sort((a, b) => hash(a) - hash(b)), ...guess.filter(n => !names.has(n))], taken, open, step, ground - base, bands, grid, id)) {
      // The floor bands of a modelled building are not known, so its trades hang on boxes only.
      if (close.length && !s.side && s.id !== s.name) continue;
      if (globalThis.__realWall?.(wall.ax + wall.rx * s.t, wall.az + wall.rz * s.t, wall.nx, wall.nz)) continue;
      if (underArcade(wall.ax + wall.rx * s.t + wall.nx * .5, wall.az + wall.rz * s.t + wall.nz * .5)) continue; // behind the white panels of Namdaemun's roof
      // A stack shares one probe per three floors. Wide names are probed one by one.
      const at = s.side ? s.t.toFixed(1) + '|' + Math.floor(s.y / 10.8) : s;
      if (!probed.has(at)) probed.set(at, yield* wallOffset(near, wall, s.t, base + s.y + s.h / 2));
      const off = probed.get(at);
      // No wall within reach here: a step back, a recess or open air.
      if (Math.abs(off) > 1.6) continue;
      const lift = s.side ? 0 : yield* overLedge(frames, wall, s.t, off, base + s.y, base + s.y + s.h, base + height);
      sign(B, wall, base, off, lift ? { ...s, y: s.y + lift } : s); count++;
      yield;
    }
    return [count, guess];
  }

  // Hanging blades as boards of half a metre, so that no word or film lies behind one. They stand out from the wall, whose side is not given.
  const bladeRects = v => { const out = []; for (let i = 0; i < v.length; i += 4) out.push(v[i], v[i + 1], v[i + 2], v[i + 3], .5, 0, 0); return out; };
  // Words on the upper windows of every wall with a shop front.
  function* lettered(b, F, names, boards, tower, guess) {
    const B = empty(), clinics = tower ? [...names].filter(n => isTenant([0, 0, 0, 0, n])).sort((p, q) => hash(p) - hash(q)) : [], kinds = [...[...names].map(kindOf).filter(Boolean), ...guess];
    let count = 0;
    for (let i = 0; i < b.pts.length / 2; i++) {
      const top = frontOf(b, i), wall = top > -1e8 && edge(b.pts, i);
      if (!wall) continue;
      if (tower && !clinics.length) break;
      const rows = tower ? glassRows(F, wall) : windowRows(F, wall), taken = [];
      yield;
      for (const r of boards) for (let k = 0; k < r.length; k += 7) {
        const t = (r[k] - wall.ax) * wall.rx + (r[k + 1] - wall.az) * wall.rz;
        if (Math.abs((r[k] - wall.ax) * wall.nx + (r[k + 1] - wall.az) * wall.nz) < 1.2) taken.push([t - r[k + 4], t + r[k + 4], r[k + 2], r[k + 3]]);
      }
      // A tower shows every name once, on its first wall with glass
      const words = tower ? glassNames(rows, clinics, hash(clinics[0]) & 65535, taken) : windowWords(rows, rows.seed + i, { floor: top - .5, taken, kinds: kinds.splice(0, 2) });
      if (tower && words.length) clinics.length = 0;
      for (const s of words) {
        const x = wall.ax + wall.rx * s.t, z = wall.az + wall.rz * s.t;
        if (globalThis.__realWall?.(x, z, wall.nx, wall.nz)) continue;
        years = tower ? 0 : 10 + (hash(s.text || words[0].text || '') % 107 / 107) ** 2 * 110; // film in the sun: a band and its word fade together
        if (s.band) quad(B, x, z, wall.nx, wall.nz, .012, -s.w / 2, s.w / 2, s.y - s.h / 2, s.y + s.h / 2, white, rgb(s.band), .04);
        else { text(B, x, z, wall.nx, wall.nz, .022, s.text, s.w, s.y, s.h, rgb(s.ink), null, tower ? .3 : .04); count++; }
        // The bars of a tower stand in front of the letters, so they need no gap (tower-fins.js)
        years = 0;
        if (!tower) B.rects.push(x, z, s.y - s.h / 2, s.y + s.h / 2, s.w / 2, wall.nx, wall.nz);
      }
      yield;
    }
    return [B, count];
  }

  // Shop fronts of the tile as it is drawn now. They can come later than the signs, so their arrival builds the words again.
  const shownFront = e => (e.waiting ? e.back : e)?.group?.userData.shopGeo;
  const LIGHT = rgb('#f3ead6'), DARK = rgb('#171310');
  // Closed shutters hide the glass (shuttered in shop-frames.js).
  const late = () => { const st = game().streamer, night = st.relief?.night?.value ?? 0; return { night, rate: night > .85 ? Math.round((st.windowRates?.[3] ?? 1) * 5) / 5 : 1 }; };
  // a board of the map where a market has its own (markets/floor.js)
  const inMarket = (x, z, y) => globalThis.__marketFloor?.(x, z, y - game().heightAt(x, z));
  function* build(px, pz, tiles, models, wallAt) {
    const street = empty(), parts = [street], kept = new Map();
    const roads = game().streamer.roadSegsAround?.(px, pz, RANGE, 5).filter(r => r.w >= 10) || [];
    let count = 0, houses = 0, trade = 0, words = 0, glass = 0, films = 0;
    atlas.solidUv(white);
    // Spread over a board, the white cell makes the sign shader draw an aluminium edge (lettering.1.glsl).
    [17, 17, 47, 47].forEach((px, i) => { frame[i] = white[i & 1] * px / 32; });
    const collider = game().streamer.collider, porches = [];
    for (const { blds } of tiles) for (const b of blds) if (b.porch) porches.push(b.porch);
    const stores = storeFronts(scene.getObjectByName('seoul-convenience-front'), px, pz);
    const open = []; // boards with a trade word are shops one can enter (city-interact.js)
    for (const { front, data } of tiles) words += yield* shopWords(front, [...data.rects || [], ...stores, ...globalThis.__motels?.rects || []], px, pz, (x, z, nx, nz, d, word, w, y, h, dark, free) => {
      if (inMarket(x, z, y - h * .8) || globalThis.__realWall?.(x, z, nx, nz)) return; // a recorded wall (street-signs.js)
      if (free && globalThis.__signBake) tradeBoard(street, x, z, nx, nz, d, word, free, y);
      else text(street, x, z, nx, nz, d, word, w, y, h, dark ? LIGHT : DARK);
      street.rects.push(x, z, y - h * .8, y + h * .8, w / 2, nx, nz);
      const row = shopRow(x, z, nx, nz, word, y - h * .8); if (row) open.push(row);
    }, porches, data.wide || [], wallAt);
    for (const { front, data } of tiles) glass += yield* glassWords(front, data.signInfo || [], px, pz, (x, z, nx, nz, d, word, w, y, h, ink) => inMarket(x, z, y - h) || globalThis.__realWall?.(x, z, nx, nz) || text(street, x, z, nx, nz, d, word, w, y, h, rgb(ink), null, .04), { ...late(), open: front?.userData?.open, wallAt });
    const named = new Set(tiles.flatMap(t => (t.data.signInfo || []).map(s => s[3])));
    // Guessed shop fronts outside Seoul
    const town = globalThis.__signBake ? places.near(px, pz) : [];
    if (town.length) {
      const close = tiles.flatMap(t => t.shops).filter(s => Math.hypot(s[0] - px, s[1] - pz) < RANGE);
      yield;
      for (const q of nameBoards(town, [...tiles.flatMap(t => t.data.rects || []), ...globalThis.__motels?.rects || []], close, named)) {
        if (inMarket(q.x, q.z, q.y - q.h / 2) || globalThis.__realWall?.(q.x, q.z, q.nx, q.nz)) continue;
        if (q.letters) text(street, q.x, q.z, q.nx, q.nz, q.d, q.name, q.w * .8, q.y, q.letters, LIGHT);
        else tradeBoard(street, q.x, q.z, q.nx, q.nz, q.d, q.name, q.w, q.y);
        street.rects.push(q.x, q.z, q.y - q.h / 2, q.y + q.h / 2, q.w / 2, q.nx, q.nz);
        open.push([q.x, q.z, q.y - q.h / 2, q.name, q.cat, q.nx, q.nz]);
        if (q.real) named.add(q.name);
        words++;
        yield;
      }
    }
    for (const { shops, blds, data, id, faces, towers } of tiles) {
      const of = new Map(), full = allBoards(data.signInfo, shops);
      let n = 0;
      for (const s of shops) {
        if (Math.hypot(s[0] - px, s[1] - pz) > RANGE || !isTenant(s) && !(full && upstairs(s, named))) continue;
        const b = tenantAt(collider, blds, s[0], s[1]);
        if (b) (of.get(b) || of.set(b, new Set()).get(b)).add(s[4]);
        if (!(++n & 15)) yield;
      }
      if (faces) for (const b of blds) if (b.tops && b.pts?.length >= 6 && Math.hypot((b.x0 + b.x1) / 2 - px, (b.z0 + b.z1) / 2 - pz) < WINDOWS && !of.has(b)) of.set(b, new Set());
      for (const [b, names] of of) {
        // The range can cut a building in two, so its tenant count is part of the key.
        const tower = b.fl === false && b.tops && b.top - Math.min(...Object.values(b.tops)) > 16;
        const far = Math.hypot((b.x0 + b.x1) / 2 - px, (b.z0 + b.z1) / 2 - pz), rooms = lodges(b, data.signInfo || []), guessed = !rooms && shopHouse(b, names, data.signInfo || []) && b.fl > 2 && b.tops && far < TRADES;
        const lit = !rooms && (tower ? towers : faces) && b.tops && far < WINDOWS, k = id + '|' + (scene.userData?.marketFloorTurn || 0) + '|' + names.size + (faces ? 'f' : '') + (tower && towers ? 't' : '') + (lit ? 'w' : '') + (guessed ? 'g' : '');
        let e = made.get(b);
        if (e?.k !== k || e.close !== idsOf(around(models, e.wall))) {
          const wall = streetWall(b, data.signInfo || [], roads), close = around(models, wall);
          const part = empty(), seed = hash(Math.round(b.x0) + ',' + Math.round(b.z0));
          const share = w => {
            if (!guessed || !w) return 0;
            const x = w.ax + w.rx * w.len / 2, z = w.az + w.rz * w.len / 2;
            let near = 0;
            for (const t of tiles) for (const s of t.shops) if (Math.hypot(s[0] - x, s[1] - z) < BUSY) near++;
            return tradeShare(near, facesMain(w, roads));
          };
          let [signs, guess] = yield* house(part, b, wall, close, names, data, tiles, faces, tower && towers, share(wall), seed);
          // A corner building shows the same trades on its other fronts too.
          if (guessed && wall) for (const side of otherFronts(b, wall)) {
            const more = yield* house(part, b, side, around(models, side), new Set(), data, tiles, faces, null, share(side), seed);
            signs += more[0]; guess = [...new Set([...guess, ...more[1]])];
          }
          e = { k, wall, close: idsOf(close), part, signs, guess, panes: null, films: 0 };
          // A modelled building has windows of its own.
          if (lit && !close.length) [e.panes, e.films] = yield* lettered(b, tower ? towers : faces, names, [data.rects || [], part.rects, bladeRects(data.blades || [])], tower, guess);
        }
        if (!e.slim) { e.slim = true; for (const p of [e.part, e.panes]) for (const g of Object.values(p || {})) g.trim?.(); }
        kept.set(b, e);
        if (e.films) { parts.push(e.panes); films += e.films; }
        if (!e.signs) { yield; continue; }
        parts.push(e.part);
        count += e.signs; houses++; trade += e.guess.length;
        yield;
      }
    }
    // One array of the final size each: growing them number by number left tens of megabytes of garbage per street.
    // Counted from a point near the street: far from Seoul a float32 is too coarse to keep letters in front of their board (src/signs.js).
    let points = 0, corners = 0, at = 0, c = 0;
    const ox = globalThis.__signOrigin?.(px) || 0, oz = globalThis.__signOrigin?.(pz) || 0;
    for (const part of parts) { points += part.em.length; corners += part.idx.length; }
    const B = { pos: new Float32Array(points * 3), nor: new Int8Array(points * 4), uv: new Uint16Array(points * 2), col: new Float32Array(points * 3), em: new Float32Array(points), idx: new (points > 65535 ? Uint32Array : Uint16Array)(corners), rects: parts.flatMap(part => part.rects), ox, oz };
    for (const part of parts) {
      for (let k = 0, p = at * 3, P = part.pos.a, n = part.pos.length; k < n; k += 3) { B.pos[p++] = P[k] - ox; B.pos[p++] = P[k + 1]; B.pos[p++] = P[k + 2] - oz; }
      B.nor.set(part.nor.view, at * 4); B.uv.set(part.uv.view, at * 2); B.col.set(part.col.view, at * 3); B.em.set(part.em.view, at);
      for (let k = 0, I = part.idx.a, n = part.idx.length; k < n; k++) B.idx[c++] = I[k] + at;
      at += part.em.length;
      yield;
    }
    made = kept;
    stats.signs = count; stats.trades = trade; stats.buildings = houses; stats.words = words; stats.glass = glass; stats.films = films; stats.rects = B.rects; stats.shops = open; stats.rev++;
    return B;
  }

  function show(B, material) {
    cull?.dispose(); cull = null;
    mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
    if (!B.idx.length) return;
    atlas.flush();
    const g = new THREE.BufferGeometry(), put = (n, a, k, small) => g.setAttribute(n, new THREE.BufferAttribute(a, k, small));
    put('position', B.pos, 3); put('uv', B.uv, 2, true); put('color', B.col, 3); put('aSgEm', B.em, 1);
    if (globalThis.__signTurn) globalThis.__signTurn(g, B.nor); else put('normal', B.nor, 4, true);
    g.setIndex(new THREE.BufferAttribute(B.idx, 1)); g.computeBoundingSphere();
    mesh = new THREE.Mesh(g, material);
    mesh.name = 'floor-signs'; mesh.position.set(B.ox, 0, B.oz);
    scene.add(mesh);
    // One part is one triangle. Those near the view keep their order.
    const { pos, idx } = B;
    cull = cullToView(scene, mesh, { plain: true, count: () => idx.length / 3, boxOf(i, b) {
      for (let q = 0; q < 3; q++) { const u = pos[idx[i * 3] * 3 + q], v = pos[idx[i * 3 + 1] * 3 + q], w = pos[idx[i * 3 + 2] * 3 + q]; b[q] = Math.min(u, v, w); b[q + 3] = Math.max(u, v, w); }
    } });
  }

  async function tick() {
    const G = game(), st = G?.streamer, P = G?.camera?.position;
    if (dead || job || globalThis.__koopRush || !P || !st?.shopsAt || !st.collider?.byChunk) return;
    // Rebuild after 60 m of travel, or when signs or modelled blocks near the camera change.
    const px = Math.round(P.x / 60) * 60, pz = Math.round(P.z / 60) * 60, near = [];
    for (let tx = Math.floor((px - RANGE) / 500); tx <= Math.floor((px + RANGE) / 500); tx++) for (let tz = Math.floor((pz - RANGE) / 500); tz <= Math.floor((pz + RANGE) / 500); tz++) {
      const tile = st.relief?.tiles.get(tx + ',' + tz), e = tile?.waiting ? tile.back : tile;
      if (e?.signMesh) near.push([tx, tz, e, e.signMesh]);
    }
    // Street furniture, and a set of a few buildings along Yonsei-ro with plain ones between, say nothing about the walls beside them.
    const heroes = (scene.getObjectByName('seoul-hero-landmarks')?.children || []).filter(o => o.visible && /^lm-near-/.test(o.name) && !/(street|yonsei-ro)$/.test(o.name));
    const turn = scene.userData?.marketFloorTurn || 0;
    const { night, rate } = late(), next = [px, pz, turn, stamp(places.near(px, pz)), night > .85 ? rate : 'day', st.relief?.hoursRevision, globalThis.__motels?.rects.length || 0, ...near.map(n => n[2].signMesh.id + (globalThis.__reliefStats?.of?.(n[0] + ',' + n[1]) ? 'w' : '') + (globalThis.__towerFins?.of?.(n[0] + ',' + n[1]) ? 't' : '') + (shownFront(n[2]) ? 's' : '')), ...heroes.map(o => o.id), storeFronts(scene.getObjectByName('seoul-convenience-front'), px, pz).length, ...near.map(n => n[2].group?.userData.shopGeo?.userData.cafe?.size || 0), ...near.map(n => n[2].group?.userData.shopGeo?.userData.garage?.size || 0)].join();
    if (next === key && reader.current()) return;
    // Both fetching and shaping can span a swap. A retired layer must
    // not publish text onto the incoming wall, even if it has the same key.
    const hours = st.relief?.hoursRevision;
    const current = () => !dead && turn === (scene.userData?.marketFloorTurn || 0) && hours === st.relief?.hoursRevision && near.every(([tx, tz, e, mesh]) => {
      const tile = st.relief?.tiles.get(tx + ',' + tz);
      return (tile?.waiting ? tile.back : tile) === e && e.signMesh === mesh;
    });
    job = {}; stats.busy = true; stats.longest = stats.total = 0;
    try {
      const tiles = [];
      for (const [tx, tz, e] of near) tiles.push({ id: e.signMesh?.id, shops: await st.shopsAt(tx, tz) || [], blds: st.collider.byChunk.get(tx + ',' + tz) || [], data: e.signMesh?.userData || {}, faces: globalThis.__reliefStats?.of?.(tx + ',' + tz), towers: globalThis.__towerFins?.of?.(tx + ',' + tz), front: shownFront(e) });
      if (!current()) return;
      const box = new THREE.Box3(), models = [];
      for (const o of heroes) {
        box.setFromObject(o);
        const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2, r = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
        if (Math.hypot(x - px, z - pz) < RANGE + r) {
          const walls = [], frames = [];
          o.traverse(m => { if (m.isMesh && /^(Masonry|Sky glazing)$/.test(m.material?.name)) walls.push(m); else if (m.isMesh && m.material?.name === 'Window frames') frames.push(m); });
          models.push({ id: o.id + ':' + walls.length + ':' + frames.length, walls, frames, x, z, r });
        }
      }
      const glass = glassReader(), g = build(px, pz, tiles, models, glass.wallAt);
      const shop = near[0]?.[2].signMesh?.material, material = shop?.userData.plain || shop || globalThis.__signBake?.material?.();
      await new Promise(done => {
        const run = () => {
          if (dead || !glass.current()) return done();
          const t0 = performance.now();
          let r;
          do r = g.next(); while (!r.done && performance.now() - t0 < stats.budget);
          const ms = performance.now() - t0;
          stats.total += ms; stats.longest = Math.max(stats.longest, ms);
          if (!r.done) { raf = nextTurn(run); return; }
          if (!current()) return done();
          if (material || !r.value.idx.length) show(r.value, material);
          reader = glass; key = next; done();
        };
        run();
      });
    } finally { job = null; stats.busy = false; rays.endBatch(1024 * 1024); }
  }
  const timer = setInterval(() => tick().catch(e => { clearInterval(timer); console.warn('floor signs', e); }), 1000);
  return { dispose() { dead = true; clearInterval(timer); dropTurn(raf); cull?.dispose(); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; } };
}
