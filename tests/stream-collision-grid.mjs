import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ChunkCollider } from '../src/streamer.js';
import { decodeChunk } from '../src/chunk-format.js';

// Actual footprints from a dense Seoul neighborhood. Count grids, not VM-dependent time.
const collider = new ChunkCollider(), center = { x: -8250, z: 8750 };
let count = 0;
for (let tx = -18; tx <= -16; tx++) for (let tz = 16; tz <= 18; tz++) {
  const bytes = fs.readFileSync(new URL('../public/chunks/c_' + tx + '_' + tz + '.bin', import.meta.url));
  const list = decodeChunk(new Uint8Array(bytes).buffer).buildings.map(({ pts, h }) => {
    const x = pts.filter((_, i) => !(i % 2)), z = pts.filter((_, i) => i % 2);
    return { pts, x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z), top: h };
  });
  count += list.length;
  collider.setChunk(tx + ',' + tz, list);
}
collider.roofAt(center.x, center.z, Infinity);
collider.hits(center, 1);
const grids = [...collider.byChunk.values(), ...collider._gn?.values() || []].filter(l => collider._bg.get(l)?.m).length;
console.log('Seoul footprints', count, 'grids on first roof and street contact', grids);
assert.equal(grids, 1);

// Footprints may protrude over the nominal chunk edge. Ground queries exclude roof props.
const box = (x, top, o) => ({ pts: [x,10,x+4,10,x+4,14,x,14], x0:x, x1:x+4, z0:10, z1:14, top, ...o });
const near = { x: 503, z: 12 };
const chunk = Array.from({ length: 64 }, (_, i) => box(i, 3));
chunk.push(box(501, 10, { bx: 501 }));
collider.setChunk('0,0', chunk);
assert.equal(collider.roofAt(near.x, near.z, Infinity), 10);
assert.equal(collider.hits(near, .3), false);
assert.ok(!collider.push({ ...near }, .3));
collider.setChunk('0,0', [...chunk, box(501, 8)]);
assert.equal(collider.hits(near, .3), true);
assert.equal(collider.hits({ x: 506, z: 12 }, 1.1), true);
assert.ok(collider.push({ ...near }, .3));
collider.setChunk('0,0', null);
assert.equal(collider.roofAt(near.x, near.z, Infinity), -Infinity);
console.log('[PASS] Shared collision grid with cross-chunk overhangs, radius and eviction');

// A neighbouring building can arrive after the first contact with a
// dense tile. Extend its bounds both before and after materialising the grid.
for (const warm of [false,true]) {
  const c=new ChunkCollider(), rows=Array.from({length:64},(_,i)=>box(20+i,3));
  c.setChunk('0,0',rows);
  if (warm) assert.equal(c.roofAt(22,11,Infinity),3);
  const hit={x:503,z:12};
  assert.equal(c.hits(hit,.35),false);
  const outside=box(501,21);
  rows.push(outside);
  assert.equal(c.roofAt(hit.x,hit.z,Infinity),21);
  assert.equal(c.lastRoof,outside);
  assert.equal(c.hits(hit,.35),true);
  assert.equal(c.hits({x:500.8,z:12},.35),true);
  assert.equal(c.push({...hit},.35).b,outside);
  rows.push(box(-6,9));
  assert.equal(c.roofAt(-4,12,Infinity),9);
  rows.length=64;
  assert.equal(c.roofAt(-4,12,Infinity),-Infinity);
  assert.equal(c.hits(hit,.35),false);
  c.setChunk('0,0',null);
  assert.equal(c.roofAt(22,11,Infinity),-Infinity);
}

// Repeated animation ticks share only the neighbouring chunk lookup.
// Include a tie across x=0, negative tiles, a live height change and
// replacement of one neighbour while the observer stays in place.
{
  const c=new ChunkCollider(), p={x:-.2,z:12};
  const west=box(-2,10), east=box(-1,10);
  c.setChunk('0,0',[east]);
  c.setChunk('-1,0',[west]);
  let reads=0;
  const get=c._n.get.bind(c._n);
  c._n.get=k=>{ reads++; return get(k); };
  assert.equal(c.roofAt(p.x,p.z,Infinity),10);
  assert.equal(c.lastRoof,west);
  assert.equal(reads,9);
  for (let i=0;i<10;i++) {
    assert.equal(c.hits(p,.4),true);
    assert.ok(c.push({...p},.4));
    east.top=12+i;
    assert.equal(c.roofAt(p.x,p.z,Infinity),east.top);
    assert.equal(c.lastRoof,east);
  }
  assert.equal(reads,9);
  c.setChunk('0,0',[box(7,25)]);
  assert.equal(c.roofAt(p.x,p.z,Infinity),10);
  assert.equal(c.lastRoof,west);
  assert.equal(reads,18);
  assert.equal(c.roofAt(.2,p.z,Infinity),10);
  assert.equal(reads,27);
  c.setChunk('-1,0',null);
  assert.equal(c.hits(p,.4),false);
  const fixture=box(-1,1);
  assert.equal(c.hits(p,.4,[fixture]),true);
  assert.equal(c.hits(p,.4),false);
}
console.log('[PASS] Reused owner lists, late arrivals, tied roofs and neighbour replacement');

// A 24 m leg straddles a cell edge. Obstacles along either 1.5 m detour
// must give the same answer as a full query, including the body radius.
const props = new ChunkCollider(), L=23.99;
const pole=(x,z)=>({x0:x-.06,x1:x+.06,z0:z-.06,z1:z+.06,top:2,
  pts:[x-.06,z-.06,x+.06,z-.06,x+.06,z+.06,x-.06,z+.06]});
const fixtures=props.propObstacles=Array.from({length:96},(_,i)=>pole(700+i,120));
for (const [x,z,yaw] of [[20,20,0],[-12,-32,Math.PI/2],[64,16,-Math.PI/4],[30,73,Math.PI]]) {
  const ux=Math.cos(yaw), uz=Math.sin(yaw);
  const pt=(d,w=0)=>({x:x+d*ux-w*uz,z:z+d*uz+w*ux});
  for (const side of [-1.5,1.5]) {
    fixtures.length=96;
    for (const d of [0,L/2,L]) {
      const p=pt(d,side);
      fixtures.push(pole(p.x,p.z));
    }
    const a=props.nearbyProps(pt(L*.25)), b=props.nearbyProps(pt(L*.75)), list=a===b?a:a.concat(b);
    assert.ok(list.length<fixtures.length/4);
    for (let i=0;i<=48;i++) for (const offset of [-1.5,0,1.5]) {
      const p=pt(i*L/48,offset);
      assert.equal(props.hits(p,.38,list),props.hits(p,.38));
    }
    assert.ok(props.hits(pt(0,side),.38,list) && props.hits(pt(L,side),.38,list));
  }
}
props.addExtra([pole(12,14)]);
assert.equal(props.hits({x:12,z:14},.38,[]),true);
props.propObstacles=[pole(10,10)];
assert.equal(props.nearbyProps({x:10,z:10}),props.propObstacles);
props.propObstacles=null;
assert.deepEqual(props.nearbyProps({x:10,z:10}),[]);
console.log('[PASS] Full and narrowed street fixture checks on both sides of a cell boundary');

// Boxes taken out of the long extra list leave the grid without a rebuild, and every cell stays what a new grid would hold.
{
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = new ChunkCollider();
  const mk = () => { const x = rnd() * 900, z = rnd() * 900, w = 1 + rnd() * 30; return { pts: [x, z, x + w, z, x + w, z + w], x0: x, x1: x + w, z0: z, z1: z + w, top: 5 }; };
  c.addExtra(Array.from({ length: 1500 }, mk));
  const p = { x: 0, z: 0 }, at = (o, x, z) => { p.x = x; p.z = z; return o._bc(o.extra, p, 1); };
  const same = what => {
    const fresh = new ChunkCollider(); fresh.extra = c.extra.slice();
    for (let x = -16; x < 960; x += 32) for (let z = -16; z < 960; z += 32) assert.deepEqual(at(c, x, z).map(b => c.extra.indexOf(b)), at(fresh, x, z).map(b => c.extra.indexOf(b)), what);
  };
  at(c, 100, 100); const map = c._bg.get(c.extra).m;
  for (let round = 0; round < 40; round++) {
    const e = c.extra, some = Array.from({ length: 1 + (rnd() * 40 | 0) }, () => e[rnd() * e.length | 0]);
    if (round % 3 === 0) c.removeExtra(some);
    else if (round % 3 === 1) for (const b of some) { const i = e.indexOf(b); if (i >= 0) e.splice(i, 1); }
    if (round % 2) c.addExtra(Array.from({ length: 1 + (rnd() * 50 | 0) }, mk));
    if (round % 5 === 0) c.extra.splice(0, 1);
    same('round ' + round);
  }
  assert.equal(c._bg.get(c.extra).m, map, 'the grid was kept');
  const moved = c.extra[300]; moved.x0 += 200; moved.x1 += 200; c.extra.splice(10, 1); same('a box that moved');
  c.removeExtra(c.extra.slice(0, 900)); same('most of the list gone');
}

// A long list can lose a handful of boxes from either end. Remove every
// occurrence and keep the old array available to an outstanding visitor.
{
  const c = new ChunkCollider();
  const first = box(8, 2), last = box(48, 3), kept = box(208, 4);
  const within = Array.from({length: 4128}, (_, i) => box(i * 16, 8));
  c.addExtra([first, ...within, last, kept, first, last]);
  const original = c.extra;
  c.removeExtra([box(14, 5), last, last, first]);
  assert.equal(original.length, within.length + 5);
  assert.deepEqual(c.extra, [...within, kept]);
  c.extra.splice(2, 0, last);
  delete c.extra[1];
  c.removeExtra([kept]);
  assert.deepEqual(c.extra, [within[0], last, ...within.slice(2)]);
}

// A local prop can leave while every landmark keeps its map position.
// Terrain fitting can still adjust a roof. Dynamic boxes in front of,
// after or spliced into the same span still have to be checked.
{
  const c = new ChunkCollider(), first = box(-130, 5);
  const fixed = Array.from({length: 84}, (_, i) => box(i * 48, 8));
  const roof = fixed[51], home = roof.x0;
  let reads = 0;
  Object.defineProperty(roof, 'x0', { get() { reads++; return home; } });
  const cell = x => c._bc(c.extra, { x, z: 12 }, 1);
  c.addExtra([first]);
  c.addExtra(fixed, true);
  const post = box(-818, 9);
  c.addExtra([post]);
  assert.ok(cell(home).includes(roof));
  roof.top = 13;
  c.removeExtra([post]);
  reads = 0;
  assert.equal(cell(home).find(b => b === roof).top, 13);
  assert.equal(reads, 0, 'a local replacement did not reread distant fixed bounds');

  // A movable box takes the old index of the last landmark.
  c.addExtra([post]);
  c.extra.splice(0, 1);
  assert.ok(cell(-818).includes(post));
  assert.ok(!cell(first.x0).includes(first));
  post.x0 += 640; post.x1 += 640;
  for (let i = 0; i < post.pts.length; i += 2) post.pts[i] += 640;
  c.removeExtra([fixed[20]]);
  assert.ok(!cell(-818).includes(post));
  assert.ok(cell(-178).includes(post));
  c.removeExtra(fixed);
  assert.ok(!c._fixedXZ);
  assert.deepEqual(c.extra, [post]);

  const many = Array.from({length: 150000}, (_, i) => i % 2 ? post : first);
  c.addExtra(many, true);
  assert.equal(c.extra.length, many.length + 1);
  assert.equal(c.extra.at(-2), first);
  assert.equal(c.extra.at(-1), post);
  c.removeExtra(many);
  assert.ok(!c._fixedXZ);
  assert.equal(c.extra.length, 0);
}

// An item near the start can leave on every alley change. Check each
// remaining footprint once, even when the survivors occupy many runs.
{
  const c = new ChunkCollider();
  const blocks = Array.from({ length: 112 }, (_, i) => box(12 + i * 40, 6));
  const moving = blocks[75], home = moving.x0;
  let reads = 0, x = home;
  Object.defineProperty(moving, 'x0', { get() { reads++; return x; } });
  const cell = u => c._bc(c.extra, { x: u, z: 12 }, .5);
  c.addExtra(blocks);
  assert.ok(cell(home).includes(moving));
  const grid = () => c._bg.get(c.extra).m, initial = grid();
  for (const group of [[1, 2, 5, 30, 52, 53, 54, 94], [10, 31, 74, 76, 111]]) {
    c.removeExtra(group.map(i => blocks[i]));
    c.addExtra([box(-818, 7)]);
    reads = 0;
    assert.ok(cell(home).includes(moving));
    assert.equal(grid(), initial);
    assert.equal(reads, 1, 'a shifted survivor needs only one cell check');
  }
  // Changing the saved extent after two compactions must still rebuild.
  x += 192;
  moving.x1 += 192;
  for (let i = 0; i < moving.pts.length; i += 2) moving.pts[i] += 192;
  c.removeExtra([blocks[0]]);
  assert.ok(!cell(home).includes(moving));
  assert.ok(cell(x).includes(moving));
}

// A batched shoreline exit can replace hundreds of boxes before the next contact.
{
  const c = new ChunkCollider(), p = { x: 12, z: 12 };
  const at = () => c._bc(c.extra, p, .4), grid = () => c._bg.get(c.extra).m;
  const roof = h => box(10, h, { walkableRoof: true });
  const left = roof(5), right = roof(5), repeated = roof(18);
  const old = Array.from({ length: 620 }, () => box(10, 7));
  c.addExtra([left, repeated, ...old.slice(0, 310), right, ...old.slice(310), repeated]);
  c.addExtra(Array.from({ length: 20000 }, (_, i) => box(200 + (i % 300), 4)));
  assert.equal(c.roofAt(p.x, p.z, Infinity), 18);
  const before = c.extra, copy = before.slice(), first = grid();
  const replacement = Promise.resolve().then(() => c.addExtra([right, left]));
  c.removeExtra([...old, repeated, repeated]);
  assert.equal(c.lastRoof, null);
  await replacement;
  assert.notEqual(c.extra, before);
  assert.ok(before.length === copy.length && before.every((b, i) => b === copy[i]));
  const expected = [left, right, right, left], cell = at();
  assert.ok(cell.length === expected.length && expected.every((b, i) => cell[i] === b));
  assert.equal(grid(), first);
  assert.equal(c.roofAt(p.x, p.z, Infinity), 5);
  assert.equal(c.lastRoof, left);

  // Replacement before retirement, with unchanged length and both endpoints.
  c.addExtra([...old, right]);
  at();
  const snapshot = c.extra;
  await Promise.resolve().then(() => c.addExtra([...old.slice(1).map(() => box(600, 7)), right]));
  c.removeExtra(old);
  assert.equal(c._bc(snapshot, p, .4).length, old.length + 6);
  assert.equal(at().length, 6);
  assert.equal(grid(), first);

  // A direct edit can remove only the second occurrence of the same object.
  c.addExtra([repeated, right, repeated, ...old]);
  at();
  c.extra.splice(-621, 621);
  const tail = at().slice(-2);
  assert.equal(tail[0], repeated);
  assert.equal(tail[1], right);

  // A small owner can also reuse its boxes before the next query.
  const small = new ChunkCollider(), group = [left, right, left, repeated];
  small.addExtra([...copy.slice(-64), ...group]);
  small._bc(small.extra, p, .4);
  small.removeExtra(group);
  small.addExtra([left, right, repeated]);
  assert.equal(small._bc(small.extra, p, .4)[0], left);

  // Moving a survivor invalidates its old cells, even on a large removal.
  c.addExtra(old);
  at();
  left.x0 += 128; left.x1 += 128;
  c.removeExtra(old);
  assert.equal(at().includes(left), false);
  assert.ok(c._bc(c.extra, { x: 140, z: 12 }, .4).includes(left));

  const previous = c.extra;
  c.removeExtra(previous);
  assert.equal(c.extra.length, 0);
  assert.equal(c._bg.has(c.extra), false, 'retired boxes must not be held by an empty owner');
  assert.ok(c._bc(previous, p, .4).includes(right));
}
console.log('[PASS] Bulk extra replacement, previous owners, duplicates and cell changes');

// A long trip should not leave an empty bucket at every previous stop.
{
  const c = new ChunkCollider(), p = { x: 12, z: 12 };
  const read = () => c._bc(c.extra, p, .42);
  c.addExtra(Array.from({ length: 64 }, () => box(10, 5)));
  assert.equal(read().length, 64);
  const base = c._bg.get(c.extra).m, size = base.size;
  for (let j = 1; j <= 96; j++) {
    p.x = j * 64 + 12;
    const walls = [box(p.x-2, 4), box(p.x-1, 6)];
    c.addExtra(walls);
    assert.deepEqual(read(), walls);
    c.removeExtra(walls);
    assert.equal(read().length, 0);
  }
  assert.equal(c._bg.get(c.extra).m, base);
  assert.equal(base.size, size, 'empty cells retained across visits');
}
console.log('[PASS] Released cells on repeated short visits');

// The table of cells that goes with the long extra list (four numbers a box): a list that grows or needs a grid from scratch must
// not leave the old table for the browser's clean up (1.4 to 1.7 MB in a 20 s flight over Pyongyang). The cells are those of a
// collider that never empties or hands on anything (the plain reference: no transfer(), a new collider for every question).
{
  const p = { x: 0, z: 0 }, at = (o, x, z) => { p.x = x; p.z = z; return o._bc(o.extra, p, 1); };
  const T = globalThis.Int32Array, made = [];
  const play = plain => {
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
    const mk = () => { const x = rnd() * 900, z = rnd() * 900; return { pts: [x, z, x + 6, z, x + 6, z + 6, x, z + 6], x0: x, x1: x + 6, z0: z, z1: z + 6, top: 5 }; };
    const c = new ChunkCollider(), cells = [];
    const look = () => {
      const o = plain ? Object.assign(new ChunkCollider(), { extra: c.extra.slice() }) : c, ids = new Map(c.extra.map((b, i) => [b, i]));
      for (let x = -16; x < 960; x += 64) for (let z = -16; z < 960; z += 64) cells.push(at(o, x, z).map(b => ids.get(b)).join());
      // One table at most is alive, and it belongs to the grid in use.
      if (!plain) { const alive = made.filter(a => a.byteLength); assert.ok(alive.length === 1 && alive[0] === c._bg.get(c.extra).c, 'tables left behind: ' + alive.map(a => a.length)); }
    };
    c.addExtra(Array.from({ length: 3000 }, mk)); look();
    const first = made.length;
    // Grows past the table four times.
    for (let round = 0; round < 24; round++) { c.addExtra(Array.from({ length: 400 }, mk)); look(); }
    const grown = made.length;
    if (!plain) assert.ok(grown - first >= 3, 'the table grew: ' + (grown - first));
    // Grids from scratch: a box that moved, a list put in another order, most of the list replaced.
    for (let round = 0; round < 6; round++) {
      const b = c.extra[100 + round * 50]; b.x0 += 300; b.x1 += 300; c.extra.splice(20, 1); look();
      c.extra.reverse(); look();
      c.removeExtra(c.extra.slice(500, 500 + 40)); c.addExtra(Array.from({ length: 30 }, mk)); look();
    }
    if (!plain) assert.equal(made.length, grown, 'a grid from scratch takes over the table: ' + (made.length - grown) + ' new');
    c.removeExtra(c.extra.slice(40)); assert.equal(c.extra.length, 40);
    c.addExtra(Array.from({ length: 200 }, mk)); look();
    return cells;
  };
  const transfer = ArrayBuffer.prototype.transfer;
  assert.equal(typeof transfer, 'function', 'this part needs ArrayBuffer.prototype.transfer (Node 22)');
  delete ArrayBuffer.prototype.transfer;
  let plain;
  try { plain = play(true); } finally { ArrayBuffer.prototype.transfer = transfer; }
  globalThis.Int32Array = new Proxy(T, { construct(t, a) { const r = Reflect.construct(t, a); made.push(r); return r; } });
  try { assert.deepEqual(play(false), plain); } finally { globalThis.Int32Array = T; }
  console.log('[PASS] Cell table of the extra list: ' + plain.length + ' cells equal a plain rebuild, ' + made.length + ' tables made, none left behind');
}
