// The toy and stationery street (문구완구거리, 종로52길): a green lane with orange edges, low awnings on both sides, boards over them, toys in front of every shop.
//   As in the road view of July 2026: the lane, its arrows, the banner over the entrance, awning colours, covers over closed stands, hand trucks, cartons, balls in nets.
//   The signs over the shops are the real ones (dongdaemun-signs.js). Estimates: which shop sells what, what stands in front of which shop.
import { visitor } from '../lib/visitor.js';
import { builder, shade } from './dongdaemun-art.js';
import { CAPSULE, HOURS, TOYS, LANE, GREEN, along, bays, off, prize, rand } from './dongdaemun-rules.js';
import { FIGS, FRONTS, hang } from './dongdaemun-signs.js';
import { awning, cartons, seats, parasol } from './dongdaemun-things.js';
const { max, min, sin, cos, atan2, hypot, floor, round } = Math;
const TEE = [0x2f3a4a, 0xb23a34, 0x3f6f4a, 0xd8d4c8, 0x44505c, 0x6a4a7a];
// what stands before a shop of each trade: walls of shelves, heaps on the stand
const SHOW = {
  toy: { wall: ['shelf', 'plush'], heap: ['boxes', 'mixed', 'packs'] }, pen: { wall: ['pens', 'pens'], heap: ['packs', 'boxes'] }, ball: { wall: ['hang', 'shelf'], heap: ['balls', 'mixed'] },
  party: { wall: ['cards', 'hang'], heap: ['packs', 'mixed'] }, bag: { wall: ['bags', 'bags'], heap: ['packs', 'boxes'] }, doll: { wall: ['plush', 'cards'], heap: ['mixed', 'packs'] }, book: { wall: ['pens', 'shelf'], heap: ['boxes', 'packs'] },
};
const KINDS = ['stand', 'half', 'crates', 'deep', 'racks', 'stand', 'crates'];
export const TALK = ['찾는 장난감 있으세요?', '도매도 하고 낱개도 팔아요', '새로 나온 거 구경하세요!', '학용품 싸게 드려요!', '아이 선물 골라 보세요!'];

/** Lays a painted strip on the ground: rows [middle x, z, along x, z], columns across in metres. Neighbours in one plane become one piece */
function drape(B, ground, rows, cols, lift, hexOf, uvOf) {
  const Y = rows.map(r => cols.map(c => ground(r[0] - r[3] * c, r[1] + r[2] * c) + lift)), at = (i, j) => [rows[i][0] - rows[i][3] * cols[j], Y[i][j], rows[i][1] + rows[i][2] * cols[j]];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < cols.length;) {
    let k = j + 1; const hex = hexOf(j); const even = r => { for (let q = j + 1; q < k + 1; q++) { const t = (cols[q] - cols[j]) / (cols[k + 1] - cols[j]); if (Math.abs(Y[r][q] - Y[r][j] - (Y[r][k + 1] - Y[r][j]) * t) > .012) return false; } return true; };
    while (k + 1 < cols.length && hexOf(k) === hex && even(i) && even(i + 1)) k++;
    B.quad(at(i, j), at(i, k), at(i + 1, k), at(i + 1, j), hex, uvOf?.(i, j, k)); j = k;
  }
}

export function build(K) {
  const { THREE } = K, B = builder(THREE, 'toys'), ground = (x, z) => K.ground(x, z), shops = bays(), solids = [], folk = [], spots = [], line = along(LANE);
  // ---- the lane. The world is left-handed on the ground (x east, z south), so the side to the right of the walk is +c
  B.at(0, 0, 0).part('both'); const rows = []; for (let s = 11.5; s <= line.length - 1; s += 1) { const q = line.at(s); rows.push([q.x, q.z, q.tx, q.tz]); }
  for (let i = 1; i + 1 < rows.length; i++) { const a = rows[max(0, i - 2)], b = rows[min(rows.length - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]); rows[i][2] = (b[0] - a[0]) / l; rows[i][3] = (b[1] - a[1]) / l; }
  const cols = [-GREEN, -GREEN + .16, -1, -.75, -.5, -.25, 0, .25, .5, .75, 1, GREEN - .16, GREEN].map(c => -c); // from right to left, so that the pieces face up
  drape(B, ground, rows, cols, .022, j => j === 0 || j === cols.length - 2 ? '#f08a55' : '#a4ecca', (i, j, k) => B.pic('lane', (GREEN - cols[j]) / 2 / GREEN, i % 3 / 3, (GREEN - cols[k]) / 2 / GREEN, (i % 3 + 1) / 3));
  for (const s of [-1, 1]) drape(B, ground, rows, [s * 2.42 + .05, s * 2.42 - .05], .018, () => '#c9a23a');
  // arrows of the one way lane, and the yellow and white hump
  const ink = (s, pts, hex) => { const q = line.at(s), w = ([a, b]) => { const x = q.x + q.tx * b - q.tz * a, z = q.z + q.tz * b + q.tx * a; return [x, ground(x, z) + .034, z]; }; B.quad(...pts.map(w), hex); };
  for (const s of [16, 62, 108, 152, 196]) { ink(s, [[.09, -1.2], [-.09, -1.2], [-.09, .4], [.09, .4]].map(([a, b]) => [a, b]).reverse(), '#f1f0ea'); ink(s, [[.42, .4], [0, 1.3], [0, 1.3], [-.42, .4]], '#f1f0ea'); }
  for (let k = 0; k < 9; k++) { const a = -1.4 + k * .312; ink(131, [[a, -.7], [a, .7], [a + .3, .7], [a + .3, -.7]], k & 1 ? '#f1f0ea' : '#e8b92c'); }

  shops.forEach((q, i) => {
    const r = rand(900 + i), y = max(ground(q.x + sin(q.yaw) * .5, q.z + cos(q.yaw) * .5), ground(q.x + sin(q.yaw) * q.stand, q.z + cos(q.yaw) * q.stand)), w = q.w, D = q.stand + .35, R = q.roof, t = q.trade, S = SHOW[t]; q.y = y; B.at(q.x, y, q.z, q.yaw);
    const pick = a => a[floor(r() * a.length)];
    // ---- the board: raised letters and figures on a wall painted in one colour, over the awning
    const [wall, nth] = q.id.split('-').map(Number), F = FRONTS[wall], top = F.aw, row = shops.filter(b => b.id.startsWith(wall + '-')); B.part('both'); if (!nth) signs(B, r, row, F, wall, ground); B.at(q.x, y, q.z, q.yaw);
    // ---- awning, steeper where the wall is high
    awning(B, 0, w - .04, top, R, F.a[floor((row.length - 1 - nth) * F.a.length / row.length)], (top - 2.42) / R); for (const s of [-1, 1]) if (s > 0 || i % 2) B.rod([s * (w / 2 - .14), 0, D + .06], [s * (w / 2 - .14), top - (top - 2.42) / R * D - .06, D + .06], .02, .02, 5, '#a9acad');
    if (!q.shut) {
      B.part('open'); const gap = i % 2 ? 1 : -1, kind = KINDS[(i * 5 + wall) % KINDS.length], half = kind === 'half', gw = .82, sw = (w - gw - .1) * (half ? .56 : 1), sx = -gap * (gw / 2 + (half ? (w - gw - .1) * -.22 : 0)), bz = .34 + (q.stand < .8 ? 0 : .2), sd = D - bz, h = kind === 'crates' ? .42 : t === 'pen' || t === 'book' ? .76 : .62;
      // the front of the shop: goods up to the awning, dark towards the inside, a doorway beside them
      B.face(0, 0, .05, w - .04, top - .08, '#161412'); B.wall(S.wall[i % 2], sx, .42, .07, sw, 2, r(), kind === 'racks' ? '#6f6a62' : '#c4beb4'); B.face(gap * (w / 2 - gw / 2 - .02), 0, .07, gw - .1, 2.1, '#0e0d0c'); B.wall(S.wall[(i + 1) % 2], gap * (w / 2 - gw / 2 - .02), .5, .075, gw - .24, 1.5, r(), '#5f5a52'); B.box(gap * (w / 2 - gw), 0, .1, .07, 2.75, .1, '#8d9294', { sides: 'flr' });
      // a folding shutter pushed to one side, ribs of beige steel
      if (half) { const fw = (w - gw - .1) * .42, fx = -gap * (w / 2 - fw / 2 - .04), m = max(3, round(fw / .16)); for (let k = 0; k < m; k++) { const x0 = fx - fw / 2 + fw * k / m, x1 = x0 + fw / m, z = k % 2 ? [.3, .42] : [.42, .3]; B.quad([x0, .02, z[0]], [x1, .02, z[1]], [x1, 2.62, z[1]], [x0, 2.62, z[0]], k % 2 ? '#d3c6a8' : '#bdb092'); } if (sd > .5) cartons(B, r, fx, D - .1, 1 + i % 2); }
      // the stand: boxes, bags and trays edge to edge on a board that tips to the lane; or crates of plastic, or no stand but turning racks and cartons
      const y0 = h + .26 * min(1, sd), y1 = h;
      if (kind === 'racks' && sd > .5) { for (let k = 0; k < 3; k++) rack(B, r, sx - sw * .34 + k * sw * .34, D - .28 - (k % 2) * .3, true); cartons(B, r, sx + sw * .3, bz + .2, 1); B.box(sx - sw * .2, 0, bz + .12, sw * .5, .5, .4, '#c9b08a', { sides: 'flrt' }).heap(S.heap[i % S.heap.length], sx - sw * .2, sw * .5, bz - .08, .56, bz + .32, .5, r()); }
      else {
        const parts = max(1, round(sw / (kind === 'crates' ? .62 : 1.2))), pw = sw / parts, C = ['#3a5f8f', '#4d6f5a', '#3a5f8f', '#5b6068', '#a8843f', '#8f9698'];
        for (let k = 0; k < parts; k++) { const x = sx - sw / 2 + (k + .5) * pw, up = kind === 'crates' ? [.12, 0, .2, .06][(k + i) % 4] : 0; B.heap(S.heap[(k + i) % S.heap.length], x, pw - (up || kind === 'crates' ? .07 : .02), bz, y0 + up, D - (kind === 'crates' ? .05 : 0), y1 + up, r(), 0, 1); if (kind === 'crates') { const c = C[(k * 2 + i) % 6]; B.box(x, 0, (bz + D) / 2, pw - .03, y1 + up + .03, sd, c, { sides: 'flr' }); for (let e = 1; e < 3; e++) B.box(x, (y1 + up) * e / 3, D + .006, pw - .06, .02, .012, shade(c, .7), { sides: 'f' }); if (k % 3 === 1) price(B, x, y0 + up + .02, bz + .12); } }
        if (kind !== 'crates') {
          if (i % 3 === 1) { const c = pick(['#35589a', '#7a3040', '#3f6f5a', '#d9d5ca', '#6a5a8a']), m = max(3, round(sw / .4)); for (let k = 0; k < m; k++) { const x0 = sx - sw / 2 + sw * k / m, x1 = x0 + sw / m, z = v => D - .05 + (v % 2 ? .05 : -.02); B.quad([x0, .04, z(k)], [x1, .04, z(k + 1)], [x1, h, D - .01], [x0, h, D - .01], shade(c, k % 2 ? 1 : .86)); } } else B.wall('cartons', sx, .02, D - .05, sw, h - .1, r(), '#d9d2c6');
          B.quad([sx - sw / 2, h - .1, D + .012], [sx + sw / 2, h - .1, D + .012], [sx + sw / 2, h + .05, D + .012], [sx - sw / 2, h + .05, D + .012], pick(['#d9d5ca', '#2f5f96', '#b9a888', '#8b8f91']));
          for (const s of [-1, 1]) B.quad([sx + s * sw / 2, 0, D - .05], [sx + s * sw / 2, 0, bz], [sx + s * sw / 2, y0 + .05, bz], [sx + s * sw / 2, y1 + .05, D - .05], '#c9b08a', B.pic('box1', 0, 0, .7, .62));
          for (let k = 0; k < parts; k++) price(B, sx - sw / 2 + (k + .3 + r() * .4) * pw, y0 - .06, bz + sd * .35);
        }
        if (sd > .7 && kind === 'stand') { const m = pick(['boxes', 'packs']); B.box(sx, y0 - .02, bz - .06, sw, .3, .16, '#7b6a52', { sides: 'lrt' }); B.wall('shelf', sx, y0 - .02, bz + .025, sw, .3, r()); B.heap(m, sx, sw, bz - .15, y0 + .27, bz + .02, y0 + .27, r(), 0, .5); }
      }
      // bags, umbrellas and dolls in a row under the edge of the awning
      if (kind === 'deep' || t === 'bag' || t === 'doll') B.wall(t === 'doll' ? 'plush' : t === 'bag' ? 'bags' : 'hang', sx, 1.72, bz + sd * .55, sw * .9, .62, r(), '#e4dfd6');
      // cards that hang from a rod under the awning, every one by itself
      if (t !== 'ball' && r() < .75) { const z = bz + sd * .35, yy = 2.12, n = floor(min(sw, 2.2) / .145), rows = 1 + (i % 2); B.rod([sx - n * .0725, yy + .02, z], [sx + n * .0725, yy + .02, z], .01, .01, 4, '#b9bcbe'); for (let e = 0; e < rows; e++) for (let k = 0; k < n; k++) card(B, r, sx + (k - (n - 1) / 2) * .145, yy - .22 - e * .24, z + r() * .03); }
      if (i % 3 === 0) rack(B, r, sx + (gap > 0 ? -1 : 1) * (sw / 2 - .25), D + .3, off(LANE, ...at(B, sx, D + .3)) > GREEN + .55);
      if (i % 5 === 2) { const x = gap * (w / 2 - .32), z = D - .05; B.box(x, 0, z, .5, 1.24, .42, '#8f2a2c', { sides: 'lrt' }).face(x, 0, z + .215, .5, 1.24, '#ffffff', B.pic('capsule'), true); if (!spots.some(s => s.kind === 'capsule' && hypot(s.x - q.x, s.z - q.z) < 26)) { const p = B.to(x, 0, D + .75); spots.push({ kind: 'capsule', id: q.id, x: p[0], z: p[2] }); } }
      // lamps over the goods
      for (const k of [-1, 1]) { const x = k * w * .22, z = bz + sd * .4; B.rod([x, 2.42, z], [x, 2.5, z], .05, .03, 6, '#fff3d6', null, null, true); B.rod([x, 2.5, z], [x, 2.8, z], .006, .006, 3, '#2a2a2a'); }
      const m0 = B.to(gap * (w / 2 - gw / 2 - .04), 0, max(.42, D - .62)); if (i % 2 === 0 || w > 3.6) folk.push({ id: q.id, x: m0[0], y, z: m0[2], yaw: q.yaw, trade: 'goods', col: TEE[floor(r() * TEE.length)], work: i % 3 ? ['shelve', null, 'shelve', 'sit', 'call'] : ['shelve', 'till', null, 'call'] });
      const p = B.to(sx, 0, D + .7); if (i % 4 === 1) spots.push({ kind: 'toys', id: q.id, x: p[0], z: p[2], trade: t }); if (i % 3 !== 2 && q.d > 2.5) { const g = B.to(sx + .3, 0, D + .5); folk.push({ id: 'guest-' + q.id, guest: true, x: g[0], y: ground(g[0], g[2]), z: g[2], yaw: q.yaw + Math.PI, trade: 'goods', age: i % 2 ? 34 + i % 9 : 11 + i % 5, work: [null, 'shelve', null] }); }
    }
    // ---- shut: a sheet tied over the stand from the awning to the ground, or a shutter
    B.part(q.shut ? 'both' : 'shut'); const cover = pick(['#2f4f9a', '#6b4038', '#2f4f9a', '#7f858a', '#8a7a52']);
    if (i % 3) for (let k = 0, m = max(1, round(w / 2)); k < m; k++) { const a = -w / 2 + .05 + (w - .1) * k / m, b = a + (w - .1) / m; B.quad([a, 0, D + .03], [b, 0, D + .03], [b, 1.05, D - .06], [a, 1.05, D - .06], cover, B.pic('tarp', 0, 0, 1, .45)).quad([a, 1.05, D - .06], [b, 1.05, D - .06], [b, 2.5, .2], [a, 2.5, .2], cover, B.pic('tarp', 0, .45, 1, 1)); if (!k) for (const s of [-1, 1]) B.quad([s * (w / 2 - .05), 0, D + .03], [s * (w / 2 - .05), 0, .1], [s * (w / 2 - .05), 2.5, .2], [s * (w / 2 - .05), 1.05, D - .06], shade(cover, .7)); }
    else for (let k = 0, m = max(1, round(w / 2.4)); k < m; k++) B.face(-w / 2 + (w - .06) * (k + .5) / m, 0, .06, (w - .06) / m - .04, 2.7, i % 2 ? '#d5d8d6' : '#8fb0c8', B.pic('shutter'));
    B.part('both'); if (i % 4 === 3) cartons(B, r, w / 2 - .46, D + .3, 2 + i % 3);
    if (i % 9 === 4 && q.d > 3.2) truck(B, -w / 2 + .4, D + .22);
    const e = [[-w / 2 + .08, 0], [w / 2 - .08, 0], [w / 2 - .08, D], [-w / 2 + .08, D]].map(([a, b]) => { const p = B.to(a, 0, b); return [p[0], p[2]]; }); solids.push({ pts: e, top: y + 1.1 });
  });
  banner(B, ground, line);
  seats(B, folk); return { B, solids, folk, spots, shops, at: { x: 3156, z: -566 }, name: 'dongdaemun-toy-street' };
}
/** The painted panel over the shops of one wall and the real signs on it, in the order of the street */
function signs(B, r, L, F, wall, ground) {
  const a = L[0], b = L.at(-1), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = L.length * a.w, y = ground(x + sin(a.yaw) * .6, z + cos(a.yaw) * .6); B.at(x, y, z, a.yaw); let out = .08;
  if (F.wall) {
    const [h, hex, trim] = F.wall; out = .3;
    if (hex === 'rainbow') { const C = ['#5fae4a', '#c9304a', '#ea8a34', '#2b6fae', '#e8c42e', '#6cbf52', '#2b6fae', '#e8c42e'], n = round(l / .55); for (let k = 0; k < n; k++) B.box(-l / 2 + (k + .5) * l / n, F.aw, .15, l / n, h, .3, C[k % 8], { sides: 'flrtb' }); }
    else if (hex === 'tarp') { const n = round(l / 2); for (let k = 0; k < n; k++) B.box(-l / 2 + (k + .5) * l / n, F.aw - .3, .15, l / n, h + .3, .3, '#4a6fb4', { sides: 'flrtb', front: B.pic('tarp') }); }
    else { B.box(0, F.aw, .15, l - .04, h, .3, hex, { sides: 'flrtb' }); for (let k = 1; k * 2.4 < l; k++) B.box(-l / 2 + k * 2.4, F.aw, .303, .015, h, .006, shade(hex, .8), { sides: 'f' }); B.box(0, F.aw + h, .16, l, trim ? .2 : .05, trim ? .5 : .36, trim || shade(hex, .7), { sides: 'flrtbu' }); }
    if (F.panes) { for (let k = 1; k * .6 < l; k++) B.box(-l / 2 + k * .6, F.aw, .302, .008, F.wall[0], .004, '#b3b6b2', { sides: 'f' }); for (let k = 1; k < 4; k++) B.box(0, F.aw + k * .42, .302, l, .008, .004, '#b3b6b2', { sides: 'f' }); for (let k = 0; k < F.panes; k++) { const x = -l / 2 + l * (k + .5) / F.panes; B.box(x, F.aw + .5, .31, 1.3, .92, .03, '#e6e9ea').face(x - .31, F.aw + .56, .33, .58, .8, '#3f525e').face(x + .31, F.aw + .56, .33, .58, .8, k % 2 ? '#56707c' : '#35454f'); } }
    for (const [cx, cy] of F.clouds || []) for (const [dx, dy, s] of [[-.26, 0, .16], [0, .08, .22], [.26, 0, .17]]) B.rod([cx + dx, cy + dy, .3], [cx + dx, cy + dy, .312], s, s, 12, '#f4f6f7', null).rod([cx + dx, cy + dy, .3], [cx + dx, cy + dy, .312], s, 0, 12, '#f4f6f7');
  }
  for (const s of hang(wall, l, B.size)) {
    const [w, h] = B.size(s.n).map(v => v * s.k), free = !B.flat1(s.n), left = s.x - w / 2, deep = s.n === 'camp' || s.n === 'lucky' || s.n === 'gyemun' ? .02 : .12, z0 = out + (free ? .03 : deep);
    if (free) B.cut(s.n, left, s.y, out, h, .05); else { B.board(s.n, s.x, s.y, out, w, { deep, h }); if (deep > .1) for (const e of [-.42, .42]) B.box(s.x + e * w, s.y - .05, out + .05, .05, .06, .1, '#6b5f52', { sides: 'flru' }); }
    for (const [n, dx, dy, fh] of FIGS[s.n] || []) B.cut('f-' + n, left + dx * s.k, s.y + dy * s.k, z0 + .02, fh * s.k, .04);
    // a lamp on an arm here and there
    if (!F.wall && r() < .5) B.rod([s.x + w * .3, s.y + h + .04, out], [s.x + w * .3, s.y + h + .16, out + .5], .012, .012, 3, '#3a3d40').box(s.x + w * .3, s.y + h + .08, out + .52, .16, .07, .12, '#2a2c2e', { sides: 'flrtu' });
  }
  // the wires that hang along every wall
  for (let k = 0; k < 2; k++) { const h = F.aw + .12 + r() * .25, n = 6; for (let i = 0; i < n; i++) { const p = i => [-l / 2 + l * i / n, h - Math.sin(i / n * 9 + k) * .05 - (i % 2) * .05, out + .05 + k * .04]; B.rod(p(i), p(i + 1), .009, .009, 3, '#26262a'); } }
}
const at = (B, x, z) => { const p = B.to(x, 0, z); return [p[0], p[2]]; };
/** a hand written price on card, on a stick */
function price(B, x, y, z) { B.rod([x, y, z], [x, y + .3, z], .006, .006, 3, '#8a7a5c'); B.quad([x - .11, y + .26, z + .01], [x + .11, y + .26, z + .01], [x + .11, y + .42, z - .01], [x - .11, y + .42, z - .01], '#f4efcf'); for (let k = 0; k < 2; k++) B.box(x, y + .3 + k * .055, z + .008, .15 - k * .05, .022, .004, k ? '#2a2a2e' : '#c9302c', { sides: 'f' }); }
/** one packed toy on a hook: a part of the wall of cards, a little turned */
function card(B, r, x, y, z) { const a = floor(r() * 9), b = floor(r() * 5), u = (a * .134 + .065) / 1.2, v = (1.1 - b * .25) / 1.2, t = (r() - .5) * .05, k = (r() - .5) * .02, w = .062, h = .1; B.quad([x - w, y - h + k, z + t], [x + w, y - h - k, z - t], [x + w, y + h - k, z - t], [x - w, y + h + k, z + t], '#ffffff', B.pic('cards', u - .049, v - .082, u + .049, v + .082)); }
/** a wire rack that turns, full of small bags */
function rack(B, r, x, z, ok) { if (!ok) return; B.rod([x, 0, z], [x, 1.85, z], .015, .015, 5, '#c3c6c8'); B.rod([x, 0, z], [x, .05, z], .24, .24, 8, '#8a8d8f', '#8a8d8f'); for (let j = 0; j < 5; j++) { B.rod([x, 1.72 - j * .31, z], [x, 1.73 - j * .31, z], .2, .2, 8, '#b9bcbe'); for (let k = 0; k < 8; k++) { const t = k / 8 * 6.2832 + j * .3, cx = x + sin(t) * .21, cz = z + cos(t) * .21, a = floor(r() * 9), b = floor(r() * 5), u = (a * .134 + .065) / 1.2, v = (1.1 - b * .25) / 1.2, dx = cos(t) * .058, dz = -sin(t) * .058, y = 1.42 - j * .31; B.quad([cx - dx, y, cz - dz], [cx + dx, y, cz + dz], [cx + dx, y + .27, cz + dz], [cx - dx, y + .27, cz - dz], '#ffffff', B.pic('cards', u - .049, v - .082, u + .049, v + .082)); } } }
/** a folding hand truck leaning on the stand */
export function truck(B, x, z, hex = '#2f6fb0') { for (const s of [-.17, .17]) { B.rod([x + s, .1, z + .1], [x + s * .85, 1.15, z - .16], .016, .016, 4, hex); B.rod([x + s * 1.5 - .02, .1, z + .02], [x + s * 1.5 + .02, .1, z + .02], .1, .1, 8, '#1f2022', '#2a2b2d'); } B.rod([x - .15, 1.15, z - .16], [x + .15, 1.15, z - .16], .016, .016, 4, hex); for (const y of [.45, .8]) B.rod([x - .16, y, z + .1 - (y - .1) * .25], [x + .16, y, z + .1 - (y - .1) * .25], .01, .01, 3, hex); B.box(x, .03, z + .2, .38, .02, .24, '#9aa0a4', { sides: 'flrt' }); }
/** the cloth banner over the entrance, the same on both sides, with ropes to the houses */
function banner(B, ground, line) {
  const q = line.at(8.5), yaw = atan2(-q.tx, -q.tz), y = ground(q.x, q.z), p = B.pic('banner-0', 0, 0, 1, 1), N = 6, W = 5.9, H = 1.48, at = (k, e) => [-W / 2 + W * k / N, 4.4 + e * H - .1 * sin(k / N * Math.PI), .06 * sin(k * 1.9)]; B.at(q.x, y, q.z, yaw).part('both');
  for (let k = 0; k < N; k++) { const u = v => p[0] + (p[2] - p[0]) * v / N, a = at(k, 0), b = at(k + 1, 0), c = at(k + 1, 1), d = at(k, 1), back = v => [v[0], v[1], v[2] - .02]; B.quad(a, b, c, d, '#ffffff', [u(k), p[1], u(k + 1), p[3]]).quad(back(b), back(a), back(d), back(c), '#ffffff', [u(N - k - 1), p[1], u(N - k), p[3]]); }
  for (const s of [-1, 1]) B.rod([s * W / 2, 5.86, 0], [s * 4.4, 6.5, 0], .008, .008, 3, '#3a3a3a').rod([s * W / 2, 4.42, 0], [s * 4.4, 4.1, 0], .008, .008, 3, '#3a3a3a');
}

const TOY_SHOW = 7; // seconds of bubbles
export function play(K, Z) {
  let busy = false, bubbles = null; const wonOf = n => n.toLocaleString('ko-KR');
  const act = f => async (...a) => { if (busy) return; busy = true; try { await f(...a); } finally { busy = false; } }, poor = who => { if (Z.open()) Z.men.say(who, '돈이 조금 모자라네요'); };
  const buy = act(async (s, t, valid) => {
    if (!valid()) return;
    const who = Z.men.by(s.id); Z.men.busy(who, 'serve'); try { if (!await K.pay(t.won, valid)) return void (valid() && poor(who)); (K.kept.toys ||= {})[t.name] = (K.kept.toys[t.name] || 0) + 1; K.save(); globalThis.__koopSfx?.cue?.('card_pay', .3); if (K.signal.aborted) return; Z.men.say(who, '포장은 봉지로 해 드릴게요'); K.say('{name} 하나를 샀어요', { name: K.L(t.name) }); if (t.id === 'bubble') blow(); } finally { Z.men.busy(who, null); }
  });
  const capsule = act(async valid => {
    if (!valid()) return;
    if (!await K.pay(CAPSULE.won, valid)) return void (valid() && K.say('동전이 모자라요. 한 번에 {n}원이에요', { n: wonOf(CAPSULE.won) })); const p = prize(Math.random()), k = K.kept, had = k.capsule ||= {}; had[p] = (had[p] || 0) + 1; const n = Object.keys(had).length, all = CAPSULE.prizes.length; K.save(); globalThis.__koopSfx?.cue?.('switch', .4); if (K.signal.aborted) return;
    K.say(had[p] > 1 ? '드르륵, {name}! 또 나왔네요 ({a}/{b}가지)' : '드르륵, {name}! 새로 나왔어요 ({a}/{b}가지)', { name: K.L(p), a: n, b: all }); if (n === all && !k.capsuleAll) { k.capsuleAll = 1; K.save(); K.say('여덟 가지를 다 모았어요!'); K.reward(30); }
  });
  async function choose(s, valid) { const { sideCard } = await import('../god/visit.js'); if (!valid()) return; const esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); sideCard(`<h4>${esc(K.L('장난감 고르기'))}</h4><p>${esc(K.L('도매 거리라 낱개도 싸게 팔아요. 무엇을 살까요?'))}</p>`, TOYS.map(t => ({ t: K.L('{name} ({n}원)', { name: K.L(t.name), n: wonOf(t.won) }) })), i => buy(s, TOYS[i], valid), '다음에', '', K.signal); }
  // the bubble gun: one small mesh for a few seconds
  function blow() {
    const { THREE } = K, st = K.G().st; end(); const n = 46, m = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 7, 5), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: .34, roughness: .08, metalness: .1, envMapIntensity: 2.2, depthWrite: false }), n); m.name = 'dongdaemun-bubbles'; m.frustumCulled = false; K.show(m);
    const a = st.yaw || 0, q = Array.from({ length: n }, (_, i) => ({ t: -i * .07, x: 0, y: 0, z: 0, vx: sin(a + (Math.random() - .5) * .8) * (1.2 + Math.random()), vz: cos(a + (Math.random() - .5) * .8) * (1.2 + Math.random()), vy: .5 + Math.random() * .5, r: .5 + Math.random() * .9 })); bubbles = { m, q, t: 0, o: new THREE.Object3D() };
    bubbles.go = dt => { const P = st.pos, B = bubbles; B.t += dt; B.q.forEach((b, i) => { const was = b.t; b.t += dt; if (was < 0 && b.t >= 0) { b.x = P.x + sin(a) * .5; b.y = P.y + 1.35; b.z = P.z + cos(a) * .5; } if (b.t > 0) { const k = Math.exp(-b.t * .8); b.x += b.vx * k * dt; b.z += b.vz * k * dt; b.y += (b.vy * k + .12) * dt; } B.o.position.set(b.x, b.y + sin(b.t * 3 + i) * .02, b.z); B.o.scale.setScalar(b.t <= 0 || b.t > 3.6 + (i % 5) * .3 ? 0 : b.r); B.o.updateMatrix(); m.setMatrixAt(i, B.o.matrix); }); m.instanceMatrix.needsUpdate = true; if (B.t > TOY_SHOW) end(); }; bubbles.go(0);
  }
  function end() { if (bubbles) { const { m } = bubbles; bubbles = null; K.drop(m); m.dispose(); } }
  return {
    near(x, z, out, on) {
      if (busy) return;
      let b = null, bd = 1.8;
      for (const s of Z.spots) {
        const d = hypot(s.x - x, s.z - z);
        if (d < bd) { bd = d; b = s; }
      }
      if (!b) return;
      const prompt = { kind: 'visit', x: b.x, z: b.z, d: bd, r: 1.8, low: -1 };
      if (!on) {
        out.push({ ...prompt, low: 0, s: 'dongdaemun-hours', icon: '🕒', label: K.L('영업시간 보기'),
          run: () => K.say('이 가게는 {a}시부터 {b}시까지 열어요.', { a: HOURS.toys.from, b: HOURS.toys.to }) });
        return;
      }
      const current = visitor(K);
      const valid = () => {
        const p = K.G().st.pos;
        return current() && Z.open() && K.onFoot() && hypot(b.x - p.x, b.z - p.z) < 1.8;
      };
      out.push(b.kind === 'capsule'
        ? { ...prompt, s: 'dongdaemun-capsule', icon: '🔮', label: K.L('캡슐 뽑기 ({n}원)', { n: wonOf(CAPSULE.won) }), run: () => capsule(valid) }
        : { ...prompt, s: 'dongdaemun-toys', icon: '🧸', label: K.L('장난감 고르기'), run: () => choose(b, valid) });
    },
    step(dt) { bubbles?.go(dt); }, dispose: end,
  };
}
