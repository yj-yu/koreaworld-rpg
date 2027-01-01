// The wholesale shoe arcade (동대문 신발도매상가) on Cheonggyecheon-ro: four blocks A to D, 400 m of shop fronts under striped awnings, white shoe boxes on the pavement.
//   Road view of 23 June 2026: the signs over the shops of blocks B and D and all letters on the walls are the real ones (dongdaemun-signs.js), outer units in a row, awning colours by block. Which front sells what is an estimate.
import { builder, shade } from './dongdaemun-art.js';
import { SHOES, SHOE, rand } from './dongdaemun-rules.js';
import { truck } from './dongdaemun-toys.js';
import { outdoor, seats, cartons } from './dongdaemun-things.js';
import { ROWB, ROWD } from './dongdaemun-signs.js';
import { cages, hangSign, shop } from './dongdaemun-fronts.js';
const { atan2, hypot, round, floor, max } = Math;
export const TALK = ['신발 보고 가세요, 싸게 드려요!', '한 켤레도 팔아요', '사이즈 말씀하세요', '새벽에 들어온 거예요', '겨울 부츠 있어요!'];
const BOX = ['#f0eee8', '#e6e3da', '#f3f2ee', '#e9e8e2', '#dfe3e6'];

export function build(K) {
  const B = builder(K.THREE, 'shoes'), r = rand(374), solids = [], folk = [], spots = [], put = (pts, top) => solids.push({ pts: pts.map(([u, v]) => { const q = B.to(u, 0, v); return [q[0], q[2]]; }), top });
  const block = key => { const [, x0, z0, x1, z1] = SHOES.find(s => s[0] === key), l = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0); return { x0, x1, l, yaw, at(x) { const k = (x - x0) / (x1 - x0), z = z0 + (z1 - z0) * k, y = K.ground(x, z + .9); B.at(x, y, z, yaw).part('both'); return y; } }; };
  // stepped stands with shoes to the pavement, a merchant, now and then a customer
  const stands = (id, w, y, yaw, i) => {
    B.part('open'); const m = max(1, round(w / 2.3)); for (let q = 0; q < m; q++) { const sx = -w * .3 + q * (w * .66 / m) + .3; for (let s = 0; s < 3; s++) B.box(sx, 0, 1.33 - s * .27, 1.3, .2 + s * .27, .27, '#cfcabd', { sides: 'flrt' }).wall('shoes', sx, .2 + s * .27, 1.33 - s * .27 - .06, 1.26, .27, r(), '#ffffff'); }
    const p = B.to(w * .38, 0, .62); folk.push({ id, x: p[0], y, z: p[2], yaw, trade: 'goods', work: ['shelve', 'sit', null, 'shelve', 'call'] }); if (i % 3 === 1) { const s = B.to(-w * .08, 0, 1.95); spots.push({ kind: 'shoes', id, x: s[0], z: s[2] }); }
    if (i % 4 !== 1) { const g = B.to(-w * .1, 0, 1.95); folk.push({ id: 'guest-' + id, guest: true, x: g[0], y: K.ground(g[0], g[2]), z: g[2], yaw: yaw + Math.PI, trade: 'goods', work: [null, 'shelve'] }); } put([[-w * .4, .1], [w * .3, .1], [w * .3, 1.45], [-w * .4, 1.45]], y + .9); B.part('both');
  };
  const boxes = (w, i) => { const u = r() * .3, hh = .7 + r() * .45; B.wall('shoebox', -.05, 0, .74, 1.9, hh, u).box(-.05, 0, .42, 1.9, hh, .62, '#e6e4dd', { sides: 'lrt' }); cartons(B, r, 1.25, .5, 1 + i % 3, i % 2 ? BOX : null, .42); put([[-1, .1], [.95, .1], [.95, .75], [-1, .75]], B.to(0, 0, 0)[1] + 1); };
  const cool = (w, y, n) => { for (let q = 0; q < n; q++) outdoor(B, -w / 2 + w * (q + .3 + r() * .4) / n, y + (r() < .3 ? .22 : 0) + r() * .08); };
  // the painted wall over the shops with its band of windows; brown or lilac where the stairs are
  const upper = (key, y0, y1, hex, bays, bay, win) => { const S = block(key), cut = [S.x0, ...bays.flat(), S.x1]; for (let j = 0; j + 1 < cut.length; j++) { const dark = j % 2 === 1, l = cut[j + 1] - cut[j], n = max(1, round(l / 6)), c = dark ? bay : hex; if (l < .3) continue; for (let k = 0; k < n; k++) {
    const w = l / n; S.at(cut[j] + l * (k + .5) / n); const z = dark ? .06 : .12; B.box(0, y0, z / 2, w, y1 - y0, z, c, { sides: 'flrtb' }); B.box(0, y1 - .9, z + .002, w, .02, .004, '#8d9296', { sides: 'f' }).box(0, y0, z + .002, w, .18, .004, '#a9adb0', { sides: 'f' });
    const m = round(w / win), e = w / m, h = 1.12, y = dark ? 5.05 : 5.9; for (let q = 0; q < m; q++) { const x = -w / 2 + e * (q + .5), v = r(); B.face(x, y, z + .015, e - .05, h, '#dfe3e5').face(x, y + .05, z + .035, e - .15, h - .1, v < .14 ? '#8d8f86' : v < .3 ? '#56666f' : v < .4 ? '#6f8a96' : '#34434e'); if (v > .8) B.face(x - e * .16, y + .05, z + .055, e * .3, h - .1, '#5f727e'); }
    for (let q = 0; q < 3; q++) { const x = (r() - .5) * w * .9, t = y0 + r() * (y1 - y0 - .8); if (r() < .6) B.box(x, t, z + .003, .05 + r() * .05, .4 + r() * .5, .003, '#9a9284', { sides: 'f' }); }
  } } };
  upper('A', 4.25, 8.5, '#c9c8bd', [[2849.6, 2853.7], [2882.6, 2889], [2918.2, 2921.6]], '#a9a6b8', .93); upper('B', 3.2, 8.7, '#c8d2da', [[2963.2, 2967.4], [2996.9, 3003.3], [3032.2, 3035.5]], '#a08478', .92); upper('C', 3.5, 6.9, '#aab2bf', [[3082.9, 3088], [3120.6, 3124.6], [3157.7, 3162.4]], '#6f626c', 1.5);
  // ---- blocks B and D: every shop with its real sign
  for (const [key, row] of [['B', ROWB], ['D', ROWD]]) {
    const S = block(key); row.forEach(([x0, x1, q], i) => {
      const w = x1 - x0, y = S.at((x0 + x1) / 2), id = key + i; if (q.band) B.box(0, 3.55, .17, w, 1.2, .34, q.band, { sides: 'flrtu' });
      if (q.f === 'split') { for (let k = 0; k < 4; k++) { S.at(x0 + w * (k + .5) / 4); shop(B, r, w / 4, { f: k === 2 ? 'shut' : k ? 'open' : 'glass', g: [q.g[k]], aw: q.aw }); if (k % 2) stands(id + k, w / 4, y, S.yaw, k); else if (k) boxes(w / 4, k); } S.at((x0 + x1) / 2); hangSign(B, q.s, 0, q.y); for (const [n, dx, dy, k, o] of q.more) hangSign(B, n, dx, dy, k, o); return void cool(w, 6.3, 3); }
      shop(B, r, w, { y: 3.62, ...q }); if (q.s || q.f === 'open') cool(w, 4.86, max(1, round(w / 2.4)));
      const who = (dx = w * .32, z = .8) => { const p = B.to(dx, 0, z); folk.push({ id, x: p[0], y, z: p[2], yaw: S.yaw, trade: 'goods', work: ['shelve', null, 'call', 'sit'] }); };
      if (q.stand) stands(id, w, y, S.yaw, i); else if (q.goods === 'box') boxes(w, i); else if (q.goods === 'cage') { B.part('open'); cages(B, r, -w * .12, w * .62); B.part('both'); who(); put([[-w * .43, .3], [w * .19, .3], [w * .19, .72], [-w * .43, .72]], y + 1.6); }
      else if (q.goods === 'towel') { B.part('open'); const C = ['#e8a8b4', '#f1ede4', '#8fb4d4', '#d9d2c0', '#c9506a', '#5f7fb4', '#e6c8a0']; for (let k = 0, n = floor(w * .62 / .42); k < n; k++) { const cx = -w * .4 + k * .42; for (let e = 0; e < 7; e++) B.box(cx + (r() - .5) * .02, .5 + e * .085, .72 - e * .02, .38, .08, .5, C[floor(r() * 7)], { sides: 'flrt' }); } B.box(-w * .1, 0, .7, w * .64, .5, .7, '#d9d5ca', { sides: 'flrt' }); for (let k = 0; k < 7; k++) B.box(-w * .38 + k * .3, 1.55, .5, .24, .72, .02, C[(k * 3 + i) % 7], { sides: 'flrb' }); B.part('both'); who(); put([[-w * .42, .3], [w * .22, .3], [w * .22, 1.05], [-w * .42, 1.05]], y + .9); }
      else if (q.goods === 'brolly') { B.part('open'); for (let k = 0; k < 12; k++) { const cx = -w * .36 + k * .2, h = ['#c23b34', '#2f5f9a', '#26272b', '#3f8f5a', '#e8b52c', '#8a4fa0'][k % 6]; B.rod([cx, 1.5, .55 + (k % 2) * .2], [cx, 2.25, .55 + (k % 2) * .2], .012, .05, 6, h).rod([cx, 2.25, .55 + (k % 2) * .2], [cx, 2.42, .55 + (k % 2) * .2], .012, .012, 4, '#d9d9d4'); } B.box(-.4, 0, .6, 2.2, .6, .5, '#8f7a5c', { sides: 'lrt' }).wall('cartons', -.4, 0, .855, 2.2, .6, r()); for (let k = 0; k < 16; k++) B.rod([-1.4 + k * .13, .66, .42], [-1.38 + k * .13, .67, .82], .035, .03, 5, ['#c9506a', '#2f5f9a', '#26272b', '#d9b45a', '#3f8f7a'][k * 3 % 5], '#d9d9d4'); B.part('both'); who(); }
      else if (q.goods === 'food') { { const cw = w * .4, cx = -w * .2; B.box(cx, 0, .62, cw, .86, .5, '#b9bdc0'); for (let k = 0; k < 6; k++) B.face(cx - cw / 2 + cw * (k + .5) / 6, .1, .875, cw / 6, .62, k % 2 ? '#efece4' : i % 2 ? '#c4402f' : '#3f7f5a'); for (let k = 0; k < 5; k++) for (let e = 0; e < 2; e++) B.box(cx - cw / 2 + cw * (k + .5) / 5, .86, .5 + e * .22, cw / 5 - .03, .05, .2, '#d9dcdd', { sides: 'flrt', topHex: ['#8a3a22', '#4f7f3a', '#d9a83a', '#c9562f', '#6a4a2c', '#efe6c8', '#3a5f2f'][(k * 2 + e + i) % 7] }); B.box(cx, 1.2, .62, cw, .02, .5, '#dfe8ea', { sides: 'flrtu' }); for (const e of [-1, 1]) B.box(cx + e * (cw / 2 - .02), .86, .84, .03, .34, .03, '#c3c7c9', { sides: 'flr' }); } who(w * .25); }
      else if (i % 4 === 1) cartons(B, r, w * .3, .5, 2 + i % 3, null, .42); if (i % 6 === 5) for (let q = 0; q < 3; q++) truck(B, w * .3 + q * .42, 2.3, q % 2 ? '#2f8f84' : '#2f7f74');
    });
    if (key === 'B') { S.at(2985.2); hangSign(B, 'nameB1', 0, 7.2, 1, .14); S.at(2993.8); hangSign(B, 'nameB2', 0, 7.2, 1, .14); S.at(3008.8); hangSign(B, 'nameB3', 0, 7.2, 1, .14); }
  }
  // ---- block A under its long grey roof and block C with letters on slats: hardly any sign over the shops, awnings one after another
  for (const key of ['A', 'C']) {
    const S = block(key), m = round(S.l / 5.1), w = S.l / m, tarp = x => x > 2877 && x < 2898 || x > 2905 && x < 2915;
    for (let i = 0; i < m; i++) {
      const x = S.x0 + (S.x1 - S.x0) * (i + .5) / m, y = S.at(x), dead = r() < .5, id = key + i, kind = dead ? ['shut', 'pane', 'shut', 'glass'][i % 4] : i % 3 ? 'open' : 'glass';
      if (key === 'A' && tarp(x)) { for (let k = 0; k < 3; k++) B.quad([-w / 2 + k * w / 3, 2.05, 1.55], [-w / 2 + (k + 1) * w / 3, 2.05, 1.55 + (k % 2) * .05], [-w / 2 + (k + 1) * w / 3, 3.45, 1.25], [-w / 2 + k * w / 3, 3.45, 1.25], '#2456b8', B.pic('tarp')); shop(B, r, w, { f: kind, g: ['shoes', 'shoebox'], paper: .4 }); }
      else shop(B, r, w, { f: kind, half: i % 2, g: i % 3 === 2 ? ['front'] : ['shoes', 'shoebox'], paper: .4, steel: i % 2 ? '#e6e3d8' : '#cfd4d4', aw: key === 'A' ? i % 7 === 6 ? ['#9f8f86', 3.25, 1.7, .4] : ['awn0', 3.25, 1.6, .4] : [i % 9 === 3 ? 'awn0' : 'awn5', 3.45, 1.9, .42] });
      if (!dead) stands(id, w, y, S.yaw, i); else if (key === 'A' && i % 2) { // a stand put away under sheets, tied with rope
        for (let k = 0; k < 3; k++) { const c = ['#6b5fa8', '#2456b8', '#3f9f7a', '#7d8488'][(k + i) % 4], a = -w * .4 + k * w * .27, b = a + w * .27, h = 1.35 + ((k + i) % 3) * .22; B.quad([a, 0, 1.02], [b, 0, 1.06], [b, h, .92], [a, h, .9], c, B.pic('tarp')).quad([a, h, .9], [b, h, .92], [b, h + .1, .1], [a, h + .1, .1], shade(c, 1.12), B.pic('tarp', 0, .3, 1, .7)); for (const [x, s] of [[a, -1], [b, 1]]) if (k === (s < 0 ? 0 : 2)) B.quad([x, 0, 1.03], [x, 0, .1], [x, h + .1, .1], [x, h, .91], shade(c, .8)); B.box((a + b) / 2, h * .55, 1.0, w * .27, .02, .03, '#e8e4d8', { sides: 'fu' }); } put([[-w * .4, .1], [w * .41, .1], [w * .41, 1.03], [-w * .4, 1.03]], y + 1.4); }
      else if (i % 3) boxes(w, i); if (!dead && i % 3 === 0) cartons(B, r, w * .44, .42, 2 + i * 5 % 4, i % 2 ? BOX : null, .38); if (i % 6 === 5) for (let q = 0; q < 3; q++) truck(B, w * .3 + q * .42, 2.3, q % 2 ? '#2f8f84' : '#2f7f74');
      cool(w, key === 'A' ? 4.7 : 4, 1 + i * 7 % 3);
      if (key === 'A') { B.quad([-w / 2, 3.95, 1.25], [w / 2, 3.95, 1.25], [w / 2, 4.3, .08], [-w / 2, 4.3, .08], '#74787c').quad([-w / 2, 3.5, 1.27], [w / 2, 3.5, 1.27], [w / 2, 3.95, 1.25], [-w / 2, 3.95, 1.25], '#8d8f90').quad([-w / 2, 3.45, .08], [w / 2, 3.45, .08], [w / 2, 3.5, 1.27], [-w / 2, 3.5, 1.27], '#5b5d5f'); B.box(0, 3.9, 1.27, w, .05, .03, '#d9d8d2', { sides: 'fu' }); }
      else if (i % 3 === 1) B.rod([w * .3, 5.3, .1], [w * .3, 5.45, .5], .014, .014, 4, '#8f9496').rod([w * .3, 5.45, .5], [w * .3, 5.2, .52], .08, .16, 8, '#e8e2b8', null, null, true).rod([w * .3, 5.2, .52], [w * .3, 5.05, .52], .16, .05, 8, '#e8e2b8', '#e8e2b8', null, true);
    }
    // a white pipe along the wall over the outer units
    for (let k = 0; k < m; k++) { S.at(S.x0 + (S.x1 - S.x0) * (k + .5) / m); B.rod([-w / 2, 5.72, .17], [w / 2, 5.72, .17], .035, .035, 5, '#dfe2e2'); }
    if (key === 'A') { for (const [n, x, y, o] of [['money', 2840.6, 7.3, .14], ['joeun', 2852, 1.75, 1.72], ['ace', 2864.2, 1.95, 2.02], ['sinbal', 2869, 7.15, .11], ['seven', 2900.4, 7.15, .2], ['grego', 2926, 5.75, .16]]) { S.at(x); if (n === 'sinbal') { const [w, h] = B.size(n); B.face(0, y, .128, w, h, '#ffffff', B.pic(n), true); } else if (o > 1) { const [w, h] = B.size(n); B.face(0, y, o, w, h, '#ffffff', B.pic(n), true).quad([w / 2, y, o - .02], [-w / 2, y, o - .02], [-w / 2, y + h, o - .02], [w / 2, y + h, o - .02], B.tint(n)); } else hangSign(B, n, 0, y, 1, o, n === 'grego' ? .03 : .09); } }
    else { S.at(3121.5); B.box(0, 6.95, .16, 51.4, 1.64, .3, '#3b4a44', { sides: 'lrtu' }).wall('slat', 0, 6.95, .315, 51.4, 1.64); for (const [n, x] of [['nameC1', 3104.6], ['nameC2', 3122.3], ['nameC3', 3139.6]]) { S.at(x); hangSign(B, n, 0, n === 'nameC3' ? 7.3 : 7.18, n === 'nameC2' ? .98 : 1, .33); } }
  }
  seats(B, folk); return { B, solids, folk, spots, name: 'dongdaemun-shoe-arcade' };
}
export function play(K, Z) {
  let seen = '', busy = false; const near = {};
  near.near = (x, z, out, on) => { if (!on || busy) return; for (const s of Z.spots) { const d = hypot(s.x - x, s.z - z); if (d > 1.7) continue; const q = SHOE[Z.spots.indexOf(s) % SHOE.length]; out.push({ kind: 'visit', s: 'dongdaemun-shoes', x: s.x, z: s.z, d, r: 1.7, low: -1, icon: '👟', label: K.L('{name} 사기 ({n}원)', { name: K.L(q[0]), n: q[1].toLocaleString('ko-KR') }), run: () => buy(s, q) }); return; } };
  async function buy(s, [name, won]) {
    if (busy) return; busy = true; const who = Z.men.by(s.id); try { Z.men.busy(who, 'serve'); if (!await K.pay(won, () => Z.open())) return void (Z.open() && Z.men.say(who, '돈이 조금 모자라네요')); const k = K.kept; (k.shoes ||= {})[name] = (k.shoes[name] || 0) + 1; K.save(); globalThis.__koopSfx?.cue?.('card_pay', .3); Z.men.say(who, '상자에 담아 드릴게요. 안 맞으면 바꾸러 오세요'); K.say('{name} 한 켤레를 샀어요', { name: K.L(name) }); if (!seen) { seen = s.id; K.reward(4); } } finally { busy = false; Z.men.busy(who, null); }
  }
  return near;
}
