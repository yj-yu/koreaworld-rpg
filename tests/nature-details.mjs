// River, stream, park and hill details (public/nature): every module gives the same sites for the same place, builds them without an error
// on plain ground, stays inside its triangle allowance and faces its triangles outwards. Run: node tests/nature-details.mjs [module]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as NS from '../src/three-ns.js';
import { sculpt, naturePool, CAP } from '../public/nature/kit.js';
import { SKIN } from '../public/nature/surfaces.js';
import '../scripts/lib/han-river.mjs';
import { hanDecks } from '../src/han-geo.js';
import { strip } from '../public/nature/index.js';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

// a crossing is one unbroken way: a floor at every 10 cm from bank to bank, above the water, in steps a person can take, and nothing beside it
function crossing(s, ways) {
  assert.equal(ways.length, 1, s.k); const reg = createSolids(), [x, z, y, yaw, P, hw, rail] = ways[0], fx = Math.cos(yaw), fz = -Math.sin(yaw), top = (t, v = 0) => reg.top(x + fx * t - fz * v, z + fz * t + fx * v, 1e9);
  for (const { t, parts } of strip(P, hw, rail)) reg.move(reg.add(parts), x + fx * t, y, z + fz * t, fx, fz);
  let last = null; for (let t = 0; t <= s.L; t += .1) { const h = top(t), w = s.w[Math.round(t) + 8]; assert.ok(Number.isFinite(h), `${s.k}: hole at ${t}`); if (w != null) assert.ok(h > y + w / 100 + .1, `${s.k}: under water at ${t}`); if (last != null) assert.ok(Math.abs(h - last) < .3, `${s.k}: step at ${t}`); last = h; assert.equal(top(t, hw + .3), -Infinity); }
}

const only = process.argv[2], dir = new URL('../public/nature/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url)));
const { origin: O } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
// Summit stone does not need UVs. A later net in the same batch still has its own coordinates.
{
  const face = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [.52, .51, .5]];
  const sample = () => sculpt().skin('stone').tri(...face).skin().tri(...face);
  const rock = sample().done(), net = () => ['net', { of: p => [p[0], p[1]] }];
  assert.equal(rock.u, undefined);
  assert.deepEqual(Array.from(rock.k.filter((_, i) => i % 4 === 2)), [20, 20, 20, 0, 0, 0]);
  const mixed = sample().skin(...net()).tri(...face).done();
  const alone = sculpt().skin(...net()).tri(...face).done();
  assert.deepEqual(mixed.u.slice(12), alone.u);
  assert.equal(mixed.k[26], SKIN.net);
}
// closed solids: signed volume > 0 when every face looks outwards
{
  const vol = s => { const { p } = s.done(); let v = 0; for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) + p[i + 1] * (p[i + 5] * p[i + 6] - p[i + 3] * p[i + 8]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]); return v / 6; };
  const c = [.5, .5, .5], near = (a, b, t, m) => assert.ok(Math.abs(a - b) < t, `${m}: ${a} against ${b}`);
  near(vol(sculpt().at(3, 0, 2, .7).box(0, 0, 0, 1, 2, 3, c, { bottom: true, yaw: .4 })), 6, .01, 'box');
  near(vol(sculpt().bar([0, 0, 0], [0, 2, 0], 1, 1, 24, c, 2)), 2 * Math.PI, .1, 'upright bar'); near(vol(sculpt().bar([0, 0, 0], [2, 0, 1], .5, .5, 24, c, 2)), Math.PI * .25 * Math.hypot(2, 1), .05, 'lying bar');
  near(vol(sculpt().rock(0, 0, 0, 1, 1, 1, c, { rough: 0, sunk: 0, sides: 20, rows: 12 })), 4.19, .2, 'rock');
  for (const L of [[[0, 0], [2, 0], [2, 3], [0, 3]], [[0, 3], [2, 3], [2, 0], [0, 0]]]) assert.ok(vol(sculpt().at(0, -1, 0).slab(L, 0, 1, c)) !== 0);
}
{
  const scene = new THREE.Scene(), pool = naturePool(NS, scene), g = sculpt().box(0, 0, 0, 1, 1, 1, [1, 0, 0]).done();
  assert.equal(pool.show([{ id: 'a', g }, { id: 'b', g }]), g.n * 2); assert.equal(scene.children.length, 1); assert.ok(pool.show([]) === 0 && !pool.mesh.visible); assert.ok(g.n * 2 < CAP);
  // a pool that starts small makes room when more is shown, and keeps what it holds
  const tight = naturePool(NS, new THREE.Scene(), undefined, null, 'tight', g.n), room = () => tight.mesh.geometry.attributes.position.count; assert.equal(room(), g.n); tight.show([{ id: 'a', g }]); assert.equal(room(), g.n);
  assert.equal(tight.show([{ id: 'a', g }, { id: 'b', g }]), g.n * 2); assert.equal(room(), 3000); const Q = tight.mesh.geometry.attributes; for (const k in Q) assert.equal(Q[k].count, 3000, k); assert.deepEqual([...Q.position.array.slice(g.n * 3, g.n * 6)], [...Q.position.array.slice(0, g.n * 3)]); assert.ok(Q.color.array[g.n * 4]);
}
{ // the silvergrass of Haneul Park: its size, and the straw stands all winter, is cut in spring and flowers in autumn
  const { cells, silverSeason } = await import('../public/nature/silver-field.js'), n = cells(J('nature/silver-field.json')).length * 4, S = silverSeason;
  assert.ok(n > 50000 && n < 110000, `field of ${n} m2`); assert.ok(S(10).h > .8 && S(355).h > .8 && !S(355).green); assert.ok(S(85).h < .2); assert.ok(S(210).green === 1 && !S(210).plume && S(290).plume === 1);
}
if (!only || only === 'han-bridge') { // the footways of the bridges: posts, phones and shelters are solid from the deck up, and a person 0.7 m wide still gets past all of them
  const m = await import('../public/nature/han-bridge.js');
  const grid = await m.load({ hanDecks, json: async p => J(p) }), all = [...grid.values()].flat();
  const geo = hanDecks(), B = m.bridges(geo), solid = B.map(() => []); let n = 0;
  assert.equal(B.length, J('han-river.json').packed.length);
  { // Mapo fittings must sit on the two real caps, including the last wet station.
    const { mapoPiers: p } = await import('../public/app-ext/han-parts.js');
    const b = B[8], rows = all.filter(q => q.k.startsWith('p8-'));
    const river = p.stations.filter(p.wet);
    assert.equal(rows.length, 40);
    for (const e of [-1, 1])
      assert.deepEqual(rows.filter(q => q.side === e).map(q => q.s).sort((a, c) => a - c), river);
    assert.deepEqual(b.joints.map(s => s - p.jointLength / 2), p.joints);
    const channel = all.find(q => q.k === 'n8');
    assert.deepEqual([channel.s - channel.half, channel.s + channel.half], river.slice(b.ship, b.ship + 2));
    for (const row of rows) {
      const { s, i } = row, labels = [], out = { far: sculpt(), near: sculpt(), text(...a) { labels.push(a); } };
      for (const _ of m.build(row, {}, out));
      assert.ok(out.far.tris + out.near.tris <= 6000, row.k);
      assert.equal(labels.length, 1);
      const mid = p.centre(geo.mapoEdge, s, row.side);
      assert.deepEqual([row.x, row.z], b.pt(s, mid));
      const [name, a, c] = labels[0], [x, z] = b.pt(s, mid + row.side * (p.columns.at(-1) + p.radius));
      assert.equal(name, 'P' + (i + 1));
      assert.ok(Math.hypot(a - x, c - z) < .05, row.k + ': number plate on outside shaft');
    }
  }
  for (const b of B) {
    const { curve, decks: [d] } = geo.profiles[b.bi];
    // Include both sets of knots. A walk can be clear in its own local
    // coordinates while its railing runs through the real cycle strip.
    for (const s of [...b.brk, ...(curve || []).map(p => p[0]), ...(d.grade || []).map(p => p[0])]) {
      assert.equal(b.off(s), geo.offsetAt(curve, s));
      assert.equal(b.y(s), geo.deckYAt(d, s));
    }
  }
  assert.equal(all.filter(s => s.k[0] === 'c').length,2);
  assert.equal(all.filter(s => s.k==='b12').length,1);
  assert.equal(all.filter(s=>s.k[0]==='d').length,2);
  const painted = all.filter(s => s.k.startsWith('a'));
  for (const [bi,least] of [[8,90],[12,43],[17,23],[24,24]]) {
    const rows = painted.filter(s=>s.b.bi===bi).flatMap(s=>s.rows);
    assert.ok(rows.length>=least, 'missing direction arrows on bridge '+bi);
    assert.ok(rows.every(([s,l],i)=>!rows.slice(i+1).some(([t,r])=>Math.abs(t-s)<5 && Math.abs(l-r)<2)),
      'overlapping arrows on bridge '+bi);
  }
  const pad = all.filter(s => s.k==='h12');
  assert.equal(pad.length,1);
  assert.equal(m.sites(grid,134.6,6730.9,10).filter(s=>s.k==='h12').length,1);
  assert.ok(!m.sites(grid,276,6731,60).includes(pad[0]));
  const slope = (x,z) => 11+(x-134)*.04+(z-6730)*.03-.37*Math.max(0,z-6740);
  for (const s of all) {
    if (s.k[0] === 'p' || s.k[0] === 'n') continue; const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid(x, z, r, top) { out.coll.push({ x, z, r, top }); } }; for (const _ of m.build(s, { H:slope }, out));
    if (s.k[0]==='d') {
      const { b, e }=s;
      assert.equal(out.near.tris+out.coll.length,0,'C4 type 2 is paint');
      assert.ok(out.far.tris>=20 && out.far.tris<=150,'bounded apron paint');
      const {p,v}=out.far.done(), [ox,oz]=b.pt(0,0);
      const scale=b.ux*b.ux+b.uz*b.uz;
      for (let i=0,j=0;i<p.length;i+=3,j+=4) {
        const x=p[i]-ox, z=p[i+2]-oz, t=(x*b.ux+z*b.uz)/scale;
        const l=e*((z*b.ux-x*b.uz)/scale+b.off(0)-b.off(t));
        assert.ok(t>b.sA && l>17.4 && l<b.edge(t,e)-2.45,'no stripe on the footway');
        assert.ok(Math.hypot(p[i]-s.x,p[i+2]-s.z)<s.r);
        assert.ok(Math.abs(p[i+1]-b.y(t)-.024)<.001 && v[j+1]>125,'level parking paint');
      }
      continue;
    }
    if (s.k[0]==='a') {
      const {b,rows}=s, {p,v}=out.far.done();
      assert.equal(out.near.tris+out.coll.length,0);
      assert.ok(p.length/9>=3*rows.length && p.length/9<=64);
      const [x,z]=b.pt(0,0), scale=b.ux*b.ux+b.uz*b.uz;
      for (let i=0,j=0;i<p.length;i+=3,j+=4) {
        const dx=p[i]-x, dz=p[i+2]-z, t=(dx*b.ux+dz*b.uz)/scale;
        const l=(dz*b.ux-dx*b.uz)/scale+b.off(0)-b.off(t);
        assert.ok(rows.some(([a,c])=>Math.abs(a-t)<2.51 && Math.abs(c-l)<1.36),'inside the painted lane');
        assert.ok(t>b.sA && t<b.sB && Math.hypot(p[i]-s.x,p[i+2]-s.z)<s.r);
        assert.ok(Math.abs(p[i+1]-b.y(t)-.024)<.001 && v[j+1]>125,'upward facing paint on the upper deck');
      }
      continue;
    }
    if (s.k==='h12') {
      assert.ok(out.far.tris>=100 && out.far.tris<=280);
      assert.equal(out.near.tris+out.coll.length,0);
      const {p,v}=out.far.done();
      for (let i=0,j=0;i<p.length;i+=3,j+=4) {
        const h=p[i+1]-slope(p[i],p[i+2]);
        assert.ok(h>.05 && h<.13 && v[j+1]>115,'pad follows the ground and faces up');
        if (i%9===0) {
          const z = [p[i+2],p[i+5],p[i+8]];
          assert.ok(Math.max(...z)<=6740 || Math.min(...z)>=6740,'apron crosses the terrain crease');
        }
        assert.ok(Math.hypot(p[i]-s.x,p[i+2]-s.z)<s.r);
      }
      continue;
    }
    if (s.k==='b12') {
      // Collision only. Drawing the bridge again here would double it.
      assert.equal(out.near.tris+out.far.tris,0);
      assert.equal(out.coll.length,22);
      let columns=0;
      for (const {pts,low,top} of out.coll) {
        assert.ok(pts.every(Number.isFinite) && top>low && top<s.b.y(27)-2);
        if (pts.length===12) { columns++; assert.ok(low<6 && top>20); }
        else assert.ok(pts.length===8 && low>21);
        for (let i=0;i<pts.length;i+=2)
          assert.ok(Math.hypot(pts[i]-s.x,pts[i+1]-s.z)<s.r,'support outside its site');
      }
      assert.equal(columns,18);
      continue;
    }
    if (s.k[0] === 'c') {
      assert.equal(s.b.bi,12);
      assert.equal(out.coll.length,4);
      const y = s.b.y(s.s), [,l] = s.b.bays[+(s.e>0)].cafe;
      const [x,z] = s.b.pt(s.s,l*s.e);
      for (const [i,c] of out.coll.entries()) {
        assert.ok(c.pts.every(Number.isFinite) && c.top>c.low);
        assert.ok(i === 0 ? c.low<11 : c.low>=y+2.19, 'clearance below Dongjak glazing');
        if (i !== 3) assert.ok(c.x0<x && c.x1>x && c.z0<z && c.z1>z);
        assert.ok(Math.max(x-c.x0,c.x1-x,z-c.z0,c.z1-z)<12, 'no wall over the through lanes');
      }
      assert.ok(out.far.tris >= 20 && out.far.tris+out.near.tris <= 160);
      const {p} = out.far.done();
      for (let i=0; i<p.length; i+=9) {
        const ux = p[i+3]-p[i], uz = p[i+5]-p[i+2], vx = p[i+6]-p[i], vz = p[i+8]-p[i+2];
        assert.ok(uz*vx-ux*vz > .01, 'markings must face the sky');
      }
      continue;
    }
    if (s.k.startsWith('s12-')) assert.deepEqual([s.x,s.z],s.b.pt(s.s,s.e*s.b.edge(s.s,s.e)));
    for (const c of out.coll) { assert.ok(c.low < c.top && Math.abs(c.low + .6 - s.b.y(s.s)) < 3, `${s.k}: height of a solid`); solid[s.b.bi].push(c); n++; }
    if (s.tel) for (const p of s.tel) {
      const hw = s.b.bi === 8 ? geo.mapoEdge(p, s.e, true) : s.b.hw;
      const [x, z] = s.b.pt(p, s.e * (hw - .72));
      assert.ok(out.coll.some(c => Math.abs(c.x - x) < c.r && Math.abs(c.z - z) < c.r), `${s.k}: walk through telephone`);
    }
    if (s.b.bi === 8 && s.tel) {
      const b = geo.profiles[8];
      for (const c of out.coll) {
        const x = c.x - b.x1, z = c.z - b.z1, p = x * b.ux + z * b.uz;
        const l = Math.abs(z * b.ux - x * b.uz - geo.offsetAt(b.curve, p));
        assert.ok(l - c.r * Math.SQRT2 > 22.01 + 1.04, `${s.k}: solid on cycle lane`);
        assert.ok(l + c.r * Math.SQRT2 < geo.mapoEdge(p, s.e, true), `${s.k}: solid outside parapet`);
        assert.ok(Math.abs(c.low + .6 - geo.deckYAt(b.decks[0], p) - .14) < .001, `${s.k}: solid off pavement`);
      }
    }
  }
  const R = .35, hit = (b, L, s, v, e) => { const [x, z] = b.pt(s, e * (b.edge(s, e) - v)); return L.some(c => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.r), Math.max(0, Math.abs(z - c.z) - c.r)) < R); };
  for (const b of B) if (solid[b.bi].length) for (const e of [1, -1]) {
    const V = []; for (let v = .5 + R; v <= b.hw - b.road + .001; v += .05) V.push(v); let open = V.map(() => true), L = [], at = -1e9;
    for (let s = b.sA + 2; s < b.sB - 2; s += .1) {
      if (s > at + 10) { at = s; const [x, z] = b.pt(s, e * b.edge(s, e)); L = solid[b.bi].filter(c => Math.hypot(c.x - x, c.z - z) < 20); }
      const free = V.map(v => !hit(b, L, s, v, e)), next = free.map((f, i) => f && (open[i] || open[i - 1] || open[i + 1])); for (let i = 1; i < V.length; i++) next[i] ||= free[i] && next[i - 1]; for (let i = V.length - 2; i >= 0; i--) next[i] ||= free[i] && next[i + 1]; assert.ok(next.some(Boolean), `bridge ${b.bi} side ${e}: footway closed at ${s.toFixed(1)}`); open = next; }
  }
  assert.ok(n > 600, `${n} solids`); console.log(`[PASS] han-bridge.js: ${n} solids, every footway stays open`);
}
// small parks: nothing solid on the way in from the street, on a tree or outside the park; parks differ from each other; open squares stay open
if (!only || only === 'play-parks') {
  const m = await import('../public/nature/play-parks.js'), env = { H: () => 20, free: () => true, road: () => null, winter: true, json: async p => J(p) }, all = [...(await m.load(env)).values()].flat(), kinds = {}, sets = new Set();
  assert.ok(!all.some(s => /광장|테니스장|옥상|탑골/.test(s.nm) && s.rest)); let ways = 0, n = 0;
  const pip = (x, z, P) => { let c = false; for (let i = 0, k = P.length / 2, j = k - 1; i < k; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
  for (const s0 of all.filter((_, i) => i % 9 === 0)) {
    const taken = [], s = { ...s0, taken }, solid = []; for (let x = Math.ceil(s.x0 / 17) * 17; x < s.x1; x += 17) for (let z = Math.ceil(s.z0 / 17) * 17; z < s.z1; z += 17) if (pip(x, z, s.P)) taken.push([x, z, 3]);
    for (const _ of m.build(s, env, { far: sculpt(), near: sculpt(), text() {}, path() {}, solid(...a) { solid.push(a); } }));
    if (!s.kinds) continue; n++; sets.add(s.kinds.join()); for (const k of s.kinds) kinds[k] = (kinds[k] || 0) + 1; if (s.way) ways++;
    for (const [x, z, r] of solid) {
      assert.ok(pip(x, z, s.P), `${s.k}: a solid outside the park`); for (const t of taken) assert.ok(Math.hypot(t[0] - x, t[1] - z) > r + .25, `${s.k}: a solid on a tree`);
      for (const [a, b] of (s.way || []).slice(0, -1)) assert.ok(Math.hypot(a - x, b - z) > r + .4, `${s.k}: a solid of ${r} m on the way in, ${Math.hypot(a - x, b - z).toFixed(2)} m from its middle`);
    }
  }
  assert.ok(ways > n * .6, `${ways} of ${n} parks have a way in`); assert.ok(Object.keys(kinds).length === 9 && sets.size > 40, `kinds ${JSON.stringify(kinds)}, ${sets.size} mixes`); console.log(`[PASS] small parks: ${n} laid out, ${ways} with a way in, ${sets.size} mixes, ${JSON.stringify(kinds)}`);
}
if (!only || only === 'han-park') { // the courts and fields of the river parks: laid on the ground, open somewhere, and no fitting stands on them
  const m = await import('../public/nature/han-park.js'), all = [...(await m.load({ json: async p => J(p) })).values()].flat(), C = all.filter(s => s.kind > 9 && s.kind < 15), G = (x, z) => 12 + .2 * Math.sin(x / 40) + .3 * Math.sin(z / 55), n = {}; let most = 0;
  assert.equal(C.length, 34); for (const s of C) {
    const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid() {} }; for (const _ of m.build(s, { H: G, road: () => null, cover: () => 1 }, out)); n[s.kind] = (n[s.kind] || 0) + 1; most = Math.max(most, out.far.tris + out.near.tris);
    for (const g of [out.far.done(), out.near.done()]) for (let i = 0; i < g.p.length; i += 3) { const y = g.p[i + 1] - G(g.p[i], g.p[i + 2]); assert.ok(y > -.6 && y < 11, `${s.k}: ${y} m from the ground`); }
    const c = Math.cos(s.yaw), q = Math.sin(s.yaw); for (const o of all) if (o.kind < 10) { const u = o.x - s.x, v = o.z - s.z; assert.ok(s.kind === 14 || Math.abs(q * u + c * v) > s.L / 2 || Math.abs(c * u - q * v) > s.W / 2, `${o.k} stands on ${s.k}`); }
  }
  assert.ok(most < 4000, `${most} triangles in a court`); { // car parks and squares: every corner near the ground and facing up or out, the bays inside the outline, no fitting on them
    const big = all.filter(s => s.kind === 15 || s.kind === 16); let top = 0, bays = 0; assert.equal(big.length, 17);
    for (const s of big) { const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid() {} }; for (const _ of m.build(s, { H: G, road: () => null, cover: () => 1, free: () => true }, out)); const t = out.far.tris + out.near.tris; top = Math.max(top, t); assert.ok(t > 100 && t < 5500, `${s.k}: ${t} triangles`);
      for (const g of [out.far.done(), out.near.done()]) for (let i = 0; i < g.p.length; i += 3) { const y = g.p[i + 1] - G(g.p[i], g.p[i + 2]); assert.ok(y > -.25 && y < 4, `${s.k}: ${y} m from the ground`); assert.ok(Math.hypot(g.p[i] - s.x, g.p[i + 2] - s.z) < s.r + 3, `${s.k}: a corner outside`); }
      if (s.kind === 15) { const P = s.P, inside = (x, z) => P.every((a, i) => { const b = P[(i + 1) % P.length]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) > -Math.hypot(b[0] - a[0], b[1] - a[1]); }); for (const [x, z, a, n] of s.rows) { bays += n; const u = Math.sin(a / 1000), v = Math.cos(a / 1000); for (const [t, d] of [[0, 0], [n * 2.5, 0], [n * 2.5, 5], [0, 5]]) assert.ok(inside(x + u * t - v * d, z + v * t + u * d), `${s.k}: a bay outside`); } for (const o of all) if (o.kind < 10) assert.ok(!inside(o.x, o.z), `${o.k} stands on ${s.k}`); }
    }
    console.log(`[PASS] river park car parks and squares: ${big.length}, ${bays} bays, at most ${top} triangles`);
  }
  { // baseball grounds: near the ground, inside the outline, the whole diamond on it, the net shut behind the plate, no fitting on it
    const B = all.filter(s => s.kind === 17); assert.equal(B.length, 1);
    for (const s of B) { const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid() {} }; for (const _ of m.build(s, { H: G, road: () => null, cover: () => 1 }, out)); const t = out.far.tris + out.near.tris; assert.ok(t > 300 && t < 4000, `${s.k}: ${t} triangles`);
      const inside = (x, z, r) => s.P.every((a, i) => { const b = s.P[(i + 1) % s.P.length]; return ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]) > r; }), q = Math.sin(s.yaw), c = Math.cos(s.yaw), k = 19.4;
      for (const [t, u] of [[0, 0], [k, k], [k, -k], [2 * k, 0]]) assert.ok(inside(s.x + q * t + c * u, s.z + c * t - q * u, .5), `${s.k}: a base outside`);
      for (const g of [out.far.done(), out.near.done()]) for (let i = 0; i < g.p.length; i += 3) { const y = g.p[i + 1] - G(g.p[i], g.p[i + 2]); assert.ok(y > -.25 && y < 6.5, `${s.k}: ${y} m from the ground`); assert.ok(inside(g.p[i], g.p[i + 2], -.3), `${s.k}: a corner outside`); }
      assert.equal(out.coll.length, 3, 'three sides of the net'); for (const o of all) if (o.kind < 10) assert.ok(!inside(o.x, o.z, 0), `${o.k} stands on ${s.k}`); console.log(`[PASS] river park baseball ground: ${t} triangles`); }
  }
  { // no car park model stands on a field or doubles a car park drawn here
    const slot = J('../chunks/bake-meta.json').names.indexOf('parking-lot'), M = J('../chunks/bake.json').filter(r => r[0] === slot); assert.ok(slot >= 0 && M.length > 100);
    for (const s of all) { if (s.kind < 10 || s.kind === 14 || s.kind === 16) continue; const inside = s.P ? (x, z) => s.P.every((a, i) => { const b = s.P[(i + 1) % s.P.length]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0; }) : (x, z) => { const u = x - s.x, v = z - s.z, q = Math.sin(s.yaw), c = Math.cos(s.yaw); return Math.abs(q * u + c * v) < s.L / 2 && Math.abs(c * u - q * v) < s.W / 2; };
      for (const [, x, , z] of M) assert.ok(!inside(x, z), `a car park model stands on ${s.k} at ${x},${z}`); }
  }
  { // the chunks sow trees on every grass cell: none on a court, a car park or a baseball ground
    const T = J('landmark-tree-clear.json').circles.map(([la, lo, r]) => [(lo - 126.978) * 88237.38, (37.5665 - la) * 110950, r]).filter(c => Math.abs(c[1]) < 9000 && Math.abs(c[0]) < 16000); let n = 0;
    for (const s of all) { if (s.kind < 10 || s.kind === 16) continue; const near = T.filter(c => Math.hypot(c[0] - s.x, c[1] - s.z) < s.r + c[2]), P = s.kind === 14 ? s.yard.o : s.P || [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [s.x + Math.sin(s.yaw) * s.L / 2 * a + Math.cos(s.yaw) * s.W / 2 * b, s.z + Math.cos(s.yaw) * s.L / 2 * a - Math.sin(s.yaw) * s.W / 2 * b]);
      P.forEach((a, i) => { const b = P[(i + 1) % P.length]; for (let k = 0; k < 8; k++) for (const f of [0, .3, .6, .9]) { const x = (a[0] + (b[0] - a[0]) * k / 8) * (1 - f) + s.x * f, z = (a[1] + (b[1] - a[1]) * k / 8) * (1 - f) + s.z * f; assert.ok(near.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + .15), `a tree may grow on ${s.k} at ${x.toFixed()},${z.toFixed()}`); n++; } }); }
    console.log(`[PASS] river park courts and car parks: no tree at ${n} places`);
  }
  const { dry } = hanGround(new URL('..', import.meta.url).pathname), spots = all.filter(s => s.kind < 10); // the game draws nothing in the water: a fitting there would be missing from the park
  for (const s of spots) assert.ok(dry(s.x, s.z, .3), `${s.k} of ${s.parks[s.p][0]} stands in the water`); console.log(`[PASS] river park fittings: ${spots.length} on dry ground`);
  console.log(`[PASS] river park courts: ${JSON.stringify(n)}, at most ${most} triangles`);
}
{ // the granite domes: every index in range, faces outwards, never over the allowance, solids that rise, pines that stand on the rock
  const { assemble, picture, LIMIT } = await import('../public/nature/rock-domes.js'), D = J('nature/rock-domes.json'), run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, M = run(assemble(D)), n = M.p.length / 3;
  assert.ok(M.p.every(Number.isFinite) && M.i.every(i => i < n)); const all = M.groups.reduce((s, g) => s + g.far[1] / 3, 0); let most = 0; for (const g of M.groups) most = Math.max(most, all + (g.fine[1] - g.far[1]) / 3); assert.ok(most <= LIMIT, `domes: ${most} triangles`);
  for (const g of M.groups) for (const [a, c] of [g.fine, g.far]) { let ok = 0, m = 0; for (let i = a; i < a + c; i += 3) { const [p, q, r] = [0, 1, 2].map(k => M.i[i + k]); if (M.k[p * 4 + 3]) continue; const v = (s, k) => M.p[s * 3 + k], u = [0, 1, 2].map(k => v(q, k) - v(p, k)), w = [0, 1, 2].map(k => v(r, k) - v(p, k)), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; m++; ok += f[0] * M.a[p * 4] + f[1] * M.a[p * 4 + 1] + f[2] * M.a[p * 4 + 2] > 0; } assert.ok(ok > m * .97, `${g.k}: ${ok} of ${m} faces look outwards`); }
  for (const g of D.groups) { assert.ok(g.solid.length > 5); for (const [top, L] of g.solid) assert.ok(top > 200 && top < 840 && L.length >= 8 && L.length % 2 === 0); }
  // A simplifier can erase a whole shelf. Check the rendered rock below
  // each trunk on both sides of the switch, not just the input heightfield.
  const insu = D.groups.find(g => g.k === 'insubong'), shown = M.groups.find(g => g.k === insu.k);
  assert.equal(insu.pines.length, 34);
  const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0)), hit = new THREE.Vector3();
  const point = Array.from({ length: M.p.length / 3 }, (_, i) => new THREE.Vector3().fromArray(M.p, i * 3));
  for (const level of ['fine', 'far']) {
    const [first, count] = shown[level];
    for (const [x, y, z, h] of insu.pines) {
      ray.origin.set(x, y + h, z);
      let top = -Infinity;
      for (let i = first; i < first + count; i += 3) {
        if (M.k[M.i[i] * 4 + 3]) continue; // only stone can carry the tree
        if (ray.intersectTriangle(point[M.i[i]], point[M.i[i + 1]], point[M.i[i + 2]], true, hit)) top = Math.max(top, hit.y);
      }
      assert.ok(top >= y && top <= y + 1.2, `Insubong ${level} pine at ${x},${z} has ${top - y} m under rock`);
    }
  }
  const px = run(picture()); for (const k of ['stone', 'slope']) assert.equal(px[k].length, 384 * 384 * 4); { let m = 0; for (let i = 0; i < px.slope.length; i += 4) m += px.slope[i]; assert.ok(Math.abs(m / 384 / 384 - 127.5) < 1.5, 'the slopes even out, so the wall is flat from afar'); } console.log(`[PASS] rock-domes.js: ${M.groups.length} groups, at most ${most} triangles`);
}
const H = (x, z) => 20 + x * .03 + Math.sin(z / 30);
{ // the waterfall of Hongjecheon: within its allowance, faces outwards, no step that holds up a frame; ice in winter and falling water in summer on wet dark rock
  const { shape, paint, solidRow, LIMIT, Y0 } = await import('../public/nature/hongje-falls.js'), run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, G = (x, z) => 28 + Math.max(0, (x + 3548) * .4), white = []; let most = 0;
  for (const [ice, bare] of [[true, true], [false, true], [false, false]]) {
    const M = run(shape(G, ice, bare)), n = M.p.length / 3; assert.ok(n < 65536 && M.p.every(Number.isFinite) && M.n.every(Number.isFinite) && M.f.every(v => v >= 0 && v <= 1.3) && M.i.every(i => i < n)); most = Math.max(most, M.i.length / 3); let ok = 0, m = 0;
    for (let i = 0; i < M.i.length; i += 3) { const q = [0, 1, 2].map(k => M.i[i + k]); if (M.f[q[0] * 4 + 2] > .5) continue; const v = (s, k) => M.p[s * 3 + k], u = [0, 1, 2].map(k => v(q[1], k) - v(q[0], k)), w = [0, 1, 2].map(k => v(q[2], k) - v(q[0], k)), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; m++; ok += f[0] * M.n[q[0] * 3] + f[1] * M.n[q[0] * 3 + 1] + f[2] * M.n[q[0] * 3 + 2] > 0; } assert.ok(ok > m * .97, `falls: ${ok} of ${m} faces look outwards`);
    if (ice || !bare) { const px = run(paint(ice, bare)); assert.equal(px.length, 640 * 576 * 4); let w = 0; for (let i = 0; i < 640 * 448 * 4; i += 4) w += px[i] > 170 && px[i + 2] > px[i]; white.push(w / 640 / 448); }
  }
  assert.ok(most <= LIMIT, `falls: ${most} triangles`); assert.ok(white[0] > .1 && white[0] < .45 && white[1] > .02 && white[1] < .15, `white share ${white}`); let n = 0; for (let u = 1; u < 60; u += 2) for (const [x, z, y] of solidRow(u, G)) { n++; assert.ok(y > G(x, z) + .8 && y < Y0 + 28); } assert.ok(n > 150 && n < 420, `${n} solids`); console.log(`[PASS] hongje-falls.js: at most ${most} triangles, white share ${white.map(v => v.toFixed(3))}, ${n} solids`);
}
{ // a deck walk is one floor from end to end: over the ground everywhere, never a step a person cannot take, level across
  const m = await import('../public/nature/hill-walks.js'), G = (x, z) => 60 + x * .12 + 3 * Math.sin(z / 9) + 2 * Math.sin(x / 7), env = { H: G, cover: () => 1, json: async p => J(p) }, D = await m.load(env), reg = createSolids();
  for (const way of new Set(D.demo.filter(s => s.t === 'e').map(s => s.w))) {
    const runs = D.demo.filter(s => s.w === way && s.t === 'e'), P = way.pts; assert.ok(runs.length > 1);
    for (const s of runs) for (const _ of m.build(s, env, { far: sculpt(), near: sculpt(), text() {}, solid() {}, path(x, z, y, yaw, L, hw, rail) { const fx = Math.cos(yaw), fz = -Math.sin(yaw); for (const { t, parts } of strip(L, hw, 0)) reg.move(reg.add(parts), x + fx * t, y, z + fz * t, fx, fz); } }));
    let last = null; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += .2) { const x = a[0] + (b[0] - a[0]) * d / l, z = a[1] + (b[1] - a[1]) * d / l, h = reg.top(x, z, 1e9); assert.ok(h > G(x, z) - .03, `deck: ${h - G(x, z)} over the ground at ${d} of ${i}`); if (last !== null) assert.ok(Math.abs(h - last) < .32, `deck: step of ${h - last}`); last = h; } }
  }
}
{ // the houses the tiles hold in place of open pavilions are left out, the slots of all other buildings stay
  const { clearPavilions } = await import('../public/structs/pavilion-lots.js'), sq = (x, z) => ({ h: 9.5, pts: [x - 2, z - 2, x + 2, z - 2, x + 2, z + 2, x - 2, z + 2] }), B = [sq(-2700, -876), sq(-2785, -876), sq(-2770, -876)], veto = []; clearPavilions(B, veto);
  assert.deepEqual(veto, [1]); assert.equal(B.length, 3); assert.equal(B[1].pts.length, 2); assert.equal(B[0].pts.length, 8);
}
{ // the tethered balloon of Suwon: it takes a person who steps aboard up and brings them back, and nobody leaves the gondola on the way
  const { shape, gondola, altitude, CYCLE, WAIT, TOP, FLOOR } = await import('../public/nature/hwaseong-balloon.js'), g = shape(), { parts, gate } = gondola(), reg = createSolids(), b = reg.add(parts), out = {};
  assert.ok(g.n / 3 < 2200 && g.p.every(Number.isFinite), `balloon: ${g.n / 3} triangles`); assert.equal(altitude(WAIT - 1), 0); assert.equal(altitude(CYCLE / 2), TOP); let last = 0; for (let t = 0; t <= CYCLE; t += .05) { const h = altitude(t); assert.ok(Math.abs(h - last) < .2); last = h; }
  reg.move(b, 0, 10, 0, 0, 1); for (let i = 0; i < 64; i++) { const a = i / 64 * 2 * Math.PI; assert.ok(Math.abs(reg.top(Math.sin(a) * 2.1, Math.cos(a) * 2.1, 99) - 10 - FLOOR) < .01, 'floor of the gondola'); }
  let closed = 0, n = 0; const wall = () => { closed = n = 0; for (let i = 0; i < 64; i++) { const a = i / 64 * 2 * Math.PI, p = { x: Math.sin(a) * 2.96, y: 10 + FLOOR, z: Math.cos(a) * 2.96 }; n++; if (reg.push(p, .3, p.y + .05, p.y + .05, out)) closed++; } }; wall(); assert.equal(closed, n, 'rail all the way round');
  gate.low = -9; gate.top = -8; wall(); assert.ok(closed >= n * .8 && closed < n, 'the way in is open'); { const p = { x: .1, z: 6 }; let y = 9.96; for (let i = 0; i < 100; i++) { p.z = Math.max(2.1, p.z - .04); reg.push(p, .35, y + .5, y + .5, out); y = Math.max(9.96, reg.top(p.x, p.z, y + 1.6)); } assert.ok(p.z < 2.2 && Math.abs(y - 10 - FLOOR) < .01, 'a walker steps aboard'); } console.log(`[PASS] hwaseong-balloon.js: ${g.n / 3} triangles, floor, rail and gate`);
}
{ // the woods of hills and parks: baked from the present ground, every tree in one of the two layers, spots stay apart
  const { build, encode } = await import('../scripts/nature/park-woods.mjs'), { readWoods, treesOf, spot, N } = await import('../public/nature/park-woods.js'), { inflateSync } = await import('node:zlib');
  const file = fs.readFileSync(new URL('../public/data/nature/park-woods.bin', import.meta.url)), made = build(), raw = inflateSync(file); {
    // A change of terrain or roads elsewhere may move a few single trees. Only a real change asks for a new bake
    const now = inflateSync(encode(made)); let off = now.length === raw.length ? 0 : Infinity; for (let i = 0; i < raw.length && off < 1e6; i++) for (let b = now[i] ^ raw[i]; b; b &= b - 1) off++;
    assert.ok(off <= 400, `${off} trees differ, rerun scripts/nature/park-woods.mjs`);
  }
  const D = readWoods(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); assert.equal(D.size, made.length);
  for (const t of made.filter((_, i) => i % 97 === 0)) { const b = D.get(t.i + ',' + t.j), A = treesOf(t.i, t.j, b, true), B = treesOf(t.i, t.j, b, false), n = [A, B].map(o => o.pine.length + o.zelk.length); let set = 0; for (const v of b) for (let q = v; q; q &= q - 1) set++; assert.equal(n[0] + n[1], set); for (const [x, z, h] of [...A.pine, ...B.zelk]) assert.ok(x > t.i * 250 - .1 && x < t.i * 250 + 250.1 && z > t.j * 250 && z < t.j * 250 + 250 && h > 8 && h < 14); }
  for (let k = 0; k + 1 < N; k++) assert.ok(Math.hypot(spot(3, 4, k)[0] - spot(3, 4, k + 1)[0], spot(3, 4, k)[1] - spot(3, 4, k + 1)[1]) > 2);
  console.log(`[PASS] park-woods.js: ${made.reduce((a, t) => a + t.n, 0)} trees on ${made.length} tiles, ${file.length} bytes`);
}
{ // the woods round Seokchon Lake: baked from the present ground and ways, cherries by the water, all inside their balls
  const { build } = await import('../scripts/nature/lake-woods.mjs'), { stands, mark } = await import('../public/nature/lake-woods.js'), file = JSON.parse(fs.readFileSync(new URL('../public/data/nature/lake-woods.json', import.meta.url)));
  assert.deepEqual(file.woods, build().woods, 'rerun scripts/nature/lake-woods.mjs'); const f = x => { const v = Math.fround(x) * 8 + .03; return v - Math.floor(v); };
  for (const w of file.woods) {
    const S = stands(w), n = S.reduce((a, s) => a + s.m.length / 16, 0), few = stands(w, true).reduce((a, s) => a + s.m.length / 16, 0); assert.equal(n, w.t.length / 5); assert.ok(n > 1000 && few > n * .3 && few < n * .5);
    for (let i = 0; i < w.t.length; i += 5) { const x = w.x + w.t[i] / 100, c = w.t[i + 4] === 0, m = mark(x, c); assert.ok(Math.abs(m - x) < .07 && (f(m) < .17) === c, 'cherry mark'); }
    for (const { m, ball } of S) for (let i = 0; i < m.length; i += 16) assert.ok(Math.hypot(m[i + 12] - ball[0], m[i + 13] - ball[1], m[i + 14] - ball[2]) < ball[3]);
    console.log(`[PASS] lake-woods.js: ${w.n} ${n} trees in ${S.length} squares`);
  }
}
{ // the weir at Jamsil: small, faces outwards, lies from bank to bank, its blocks stand on it
  const { shape, solids, at, LEN, LIMIT, PIERS, WY } = await import('../public/nature/jamsil-weir.js'), g = shape(); let wrong = 0;
  assert.ok(g.i.length / 3 <= LIMIT && g.p.every(Number.isFinite) && g.n.every(Number.isFinite), `weir: ${g.i.length / 3} triangles`); assert.ok(LEN > 600 && LEN < 660);
  for (let i = 0; i < g.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => g.i[i + k] * 3), u = [0, 1, 2].map(k => g.p[b + k] - g.p[a + k]), v = [0, 1, 2].map(k => g.p[c + k] - g.p[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * g.n[a] + n[1] * g.n[a + 1] + n[2] * g.n[a + 2] < -1e-6) wrong++; }
  assert.equal(wrong, 0, 'faces of the weir that look inwards'); const S = solids(), [x, z] = at(PIERS[2], 0); assert.ok(S.some(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.top > WY + 2));
  console.log(`[PASS] jamsil-weir.js: ${g.i.length / 3} triangles`);
}
globalThis.location ??= { search: '' };
{ // the weir at Singok: from the Goyang bank to the island, the buoys above it, the gates between the island and Gimpo
  const { shape, solids, LEN, LIMIT, BUOYS, GA, GB, A, B, WY } = await import('../public/nature/singok-weir.js'), g = shape(); let wrong = 0;
  assert.ok(g.i.length / 3 <= LIMIT && g.p.every(Number.isFinite) && g.n.every(Number.isFinite), `Singok weir: ${g.i.length / 3} triangles`); assert.ok(LEN > 860 && LEN < 900);
  for (let i = 0; i < g.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(q => g.p[g.i[i + k] * 3 + q])), u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), m = g.i[i] * 3; if ((u[1] * v[2] - u[2] * v[1]) * g.n[m] + (u[2] * v[0] - u[0] * v[2]) * g.n[m + 1] + (u[0] * v[1] - u[1] * v[0]) * g.n[m + 2] <= 0) wrong++; }
  assert.equal(wrong, 0, 'faces of Singok weir that look inwards');
  for (const [x, z] of BUOYS) { const d = ((z - A[1]) * (B[0] - A[0]) - (x - A[0]) * (B[1] - A[1])) / LEN; assert.ok(d < -12 && d > -24, `buoy ${d} m from the crest, not above it`); }
  const S = solids(), m = [(GA[0] + GB[0]) / 2, (GA[1] + GB[1]) / 2]; assert.ok(S.some(s => m[0] > s.x0 && m[0] < s.x1 && m[1] > s.z0 && m[1] < s.z1 && s.top > WY + 4), 'the gates stop a boat');
  console.log(`[PASS] singok-weir.js: ${g.i.length / 3} triangles`);
}
for (const f of fs.readdirSync(dir).filter(f => !/^(kit|surfaces|index|seoulsup-tent|jamsil-weir|singok-weir|lake-woods|park-woods|silver-field|bird-motion|rock-domes|hongje-falls|sea|hwaseong-balloon|maisan-ground|sanbang-ground|mudeung-ground|halla-ground|ulsan-ground|museom-ground|sosu-ground|jeju|jeju-(?:ground|rocks|falls|palms|places|fields)|canola-field|wind-farms|sea-lights|solar-parks|farmland|farmland-plan|imun-estates|imun-ground|imun-shapes|daejo-estate|daejo-shapes|deungchon-estate|deungchon-shapes|deungchon-walls|forestpath-plan|forestpath-shapes|forestpath-figures|farmland-shapes|tides|tidal-flats|sea-farms|sea-farms-plan|sea-farms-shapes|salt-pans|drying-racks|squid-fleet|squid-boats|flat-ground|flat-walk|mud-prints|mud-life|mud-life-plan|mud-life-shapes|near|ice-fishing|ice-fishing-plan|drying-sheds|drying-paint|hanging|hanging-plan|hanging-shapes|mainland-falls|falls-list|falls-flow|falls-site|falls-rock|falls-water|falls-climbers|yard-crew|yard-crew-plan|yard-crew-shapes|ice-fishing-shapes|work-boats|work-boats-plan|work-boats-shapes|lake-ice|ice-map|ice-plan|dig-pits|winter-birds|winter-birds-plan|bird-flocks|bird-flock-shader|field-birds|field-bird-shape|yongdap-estate|yongdap-shapes|haengdang-estate|haengdang-shapes|trinione-estate|trinione-shapes)\.js$/.test(f) && (!only || f === only + '.js'))) {
  // The district decoder supplies farmland, it has no geometry of its own.
  // Exercise the shipped rows and boundary lookups instead of a mesh contract.
  if (f === 'farm-districts.js') {
    await import('./farm-districts.mjs');
    continue;
  }
  const m = await import(new URL(f, dir)), env = { THREE: NS, hanDecks, H, cover: () => 1, free: () => true, road: () => null, bare: true, winter: true, low: false, xz: (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], json: async p => J(p) };
  if (f === 'uiam-lake.js') {
    // The regional streamer draws these pieces. A clip can include an
    // island as a hole or a notch at the tile edge.
    const levels = new Map();
    let tiles = 0;
    for (let x=60; x<67; x++) for (let z=-40; z<-29; z++) {
      const [map] = m.uiam(x,z,levels);
      if (!map) continue;
      tiles++;
      for (const w of map.w) {
        assert.ok(w.lake && !w.id && levels.get(w) === 72.9);
        for (const r of [...w.o,...w.h]) {
          assert.ok(r.pts.length >= 6 && !(r.pts.length % 2) && r.pts.every(Number.isFinite));
          assert.ok(r.x0 >= map.x0-40 && r.x1 <= map.x1+40 && r.x0 < r.x1);
          assert.ok(r.z0 >= map.z0-40 && r.z1 <= map.z1+40 && r.z0 < r.z1);
        }
      }
    }
    assert.equal(tiles,34);
    continue;
  }
  if (f === 'river-rows.js') { assert.equal(m.rows('rose', 65).id, 'rows-rose'); continue; } // one file, four groups of sites: built in full by river-rows.mjs
  if (f === 'deokjin-pond.js') {
    // This outline feeds the terrain water pass. There is no separate
    // nature instance. Check its source geometry here and the clipped
    // triangles on both sides of X 13000 in deokjin-pond.mjs.
    const [map] = m.deokjin([]);
    assert.equal(map.w.length, 1);
    const [pond] = map.w;
    assert.ok(pond.lake && pond.wholePond && !pond.id);
    assert.equal(pond.o.length, 1);
    assert.equal(pond.h.length, 2);
    for (const r of [...pond.o, ...pond.h]) {
      assert.ok(r.pts.length >= 6 && r.pts.length % 2 === 0 && r.pts.every(Number.isFinite));
      assert.ok(r.x0 >= map.x0 && r.x1 <= map.x1 && r.z0 >= map.z0 && r.z1 <= map.z1);
      assert.ok(r.x0 < r.x1 && r.z0 < r.z1);
    }
    assert.ok(map.x0 < 13000 && map.x1 > 13000 && map.x1 < 13002);
    continue;
  }
  assert.equal(m.id + '.js', f); assert.ok(m.R > 0 && m.R <= (m.OWN ? 2500 : 900), f + ' R');
  const data = await m.load?.(env), seen = new Map();
  if (m.id === 'hwaseong-fort') { assert.equal(m.sites(data, 0, 0, 500, env).length + !!data.wait, 0); m.sites(data, 3400, 31400, 500, env); await data.wait; }
  for (let x = -14000; x <= 14000; x += 700) for (let z = -15500; z <= (m.id === 'hwaseong-fort' ? 33000 : 15500); z += 700) for (const s of m.sites(data, x, z, 500, env)) { const o = seen.get(s.k); if (o) assert.ok(o.x === s.x && o.z === s.z, `${f} ${s.k} moved`); seen.set(s.k, s); }
  let max = 0, n = 0, step = Math.max(1, Math.floor(seen.size / 150));
  for (const s of [...seen.values()].filter((_, i) => i % step === 0)) {
    const out = { far: sculpt(), near: sculpt(), text(t, ...a) { assert.ok(typeof t === 'string' && a.slice(0, 7).every(Number.isFinite)); }, solid(...a) { assert.ok(a.every(Number.isFinite)); }, path(...a) { ways.push(a); }, crown(pool, ...a) { assert.ok(['pine', 'zelk', 'gink'].includes(pool) && a.every(Number.isFinite) && a[3] > 1 && a[3] < 40, 'crown of ' + s.k); } }, ways = [];
    for (const _ of m.build(s, env, out) || []);
    const t = out.far.tris + out.near.tris, a = out.far.done(), b = out.near.done(); for (const g of [a, b]) assert.ok(g.p.every(Number.isFinite), `${f} ${s.k}: not a number`);
    if (m.id === 'hill-tops' && s.k === 'baegundae') {
      for (const part of [a, b]) {
        const tags = part.k.filter((_, i) => i % 4 === 2);
        assert(tags.includes(SKIN.stone) && tags.includes(0), 'stone, flag and grass stay separate');
        assert.equal(part.u, undefined);
      }
    }
    max = Math.max(max, t); n++; if (m.id === 'stream-stones' && s.kind < 2) crossing(s, ways);
  }
  assert.ok(max <= 6000, `${f}: ${max} triangles in one site`);
  console.log(`[PASS] ${f}: ${seen.size} sites, ${n} built, at most ${max} triangles`);
}
{ // a nest goes with its tree, a short gap in the list does not take it away, and other sites stay
  const { left } = await import('../public/nature/index.js'), { follows, id } = await import('../public/nature/tree-details.js'), pre = id + ':' + follows, nest = pre + '1:2z90', built = new Map([[nest, {}], [id + ':w1:2', {}], ['stream-banks:n3', {}]]), none = new Set(), all = new Set([nest]);
  for (let i = 0; i < 5; i++) assert.deepEqual(left(built, none, pre), []); assert.deepEqual(left(built, all, pre), []);
  for (let i = 0; i < 5; i++) assert.deepEqual(left(built, none, pre), []); assert.deepEqual(left(built, none, pre), [nest]);
  console.log('[PASS] nests leave with their trees');
}
