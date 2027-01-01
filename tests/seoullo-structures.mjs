// Synthetic interleaving deliberately breaks fixed array offsets. The fixtures
// below describe the obsolete *game-generated* decks and stairs in decimetres.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {retireSeoullo, seoulloSpan, retireMojeon, mojeonSpan} from '../scripts/fit-seoullo-structures.mjs';

const sites = [
  [[-2746,10683,555],[-2824,10532,555],[-2826,10501,555]],
  [[-2746,10683,555],[-2738,10697,546],[-2677,10665,503],[-2670,10661,502]],
  [[-2826,10501,555],[-2827,10485,546],[-2903,10489,498],[-2911,10489,495]],
  [[-2672,10994,553],[-2796,10709,553]],
  [[-2672,10994,553],[-2665,11009,543],[-2731,11038,499],[-2738,11041,496]],
  [[-2796,10709,553],[-2803,10695,543],[-2739,10667,500],[-2732,10664,500]],
  [[-3167,10872,532],[-3104,10996,532],[-3072,11066,532],[-2942,11340,532]],
  [[-3167,10872,532],[-3174,10857,522],[-3251,10896,468],[-3258,10900,467]],
  [[-2942,11340,532],[-2936,11353,523],[-2933,11359,521]],
  [[-7757,10609,369],[-7785,10555,369],[-7855,10451,369],[-7858,10425,369],[-7853,10388,369],[-7838,10321,369]],
  [[-7757,10609,369],[-7749,10623,359],[-7686,10590,315],[-7679,10586,311]],
  [[-7838,10321,369],[-7820,10243,319],[-7818,10236,316]],
];
function row(t,w,points) {
  const b = Buffer.alloc(4+10*points.length);
  b[0] = t; b[1] = w; b.writeUInt16LE(points.length,2);
  for (const [i,[x,z,y]] of points.entries()) {
    b.writeInt32LE(x,4+i*10); b.writeInt32LE(z,8+i*10); b.writeInt16LE(y,12+i*10);
  }
  return b;
}
function binary(rows,names) {
  const header = Buffer.from('RSTR0000'), n = Buffer.alloc(2);
  header.writeUInt32LE(rows.length,4); n.writeUInt16LE(names.length);
  const out = [header,...rows,n];
  for (const [index,label] of names) {
    const b = Buffer.from(label), h = Buffer.alloc(3);
    h.writeUInt16LE(index); h[2]=b.length;
    out.push(h,b);
  }
  return Buffer.concat(out);
}
const stale = sites.map((p,i)=>row(i%3 ? 1 : 0, i%3 ? 26 : 50,p));
for (const [i,P] of sites.entries()) {
  const pts = P.map(([x,z])=>[x/10,z/10]);
  assert.equal(seoulloSpan(pts), i%3===0);
  assert.equal(seoulloSpan(pts.reverse()), i%3===0);
}
const keep = [
  row(2,90,[[50,10,-2],[0,10,-5]]),
  row(4,80,[[7,40,101],[6,40,100]]),
  row(0,50,[[-2513,11213,598],[-2487,11662,598]]),
  row(7,20,[[0,20,40],[30,50,60]]),
];
const mixed = [keep[0],...stale.slice(0,3),keep[1],keep[2],...stale.slice(3),keep[3]];
const source = binary(mixed, [[15,'위치 표시'],[0,'서쪽터널'],[4,'동쪽지하차도']]);
const snapshot = Buffer.from(source);
const out = retireSeoullo(source);
assert.deepEqual(source,snapshot, 'must not mutate input');
assert.deepEqual(out,binary(keep, [[3,'위치 표시'],[0,'서쪽터널'],[1,'동쪽지하차도']]));
assert.equal(retireSeoullo(out),out);
assert.throws(()=>retireSeoullo(binary(stale.slice(1),[])),/partial/);
assert.throws(()=>retireSeoullo(binary(stale,[[4,'보존항목']])),/named/);
const changed = Buffer.from(source); changed[8+keep[0].length+12]++;
assert.throws(()=>retireSeoullo(changed),/changed/);
assert.throws(()=>retireSeoullo(source.subarray(0,-1)),/name record/);

// The shorter, single-span west sidewalk at Mojeongyo is joined to the
// street. Interleave it with other bridges and even a named stair.
const arch = [
  row(0,36,[[1014,-2834,455],[1030,-3021,455]]),
  row(1,26,[[1014,-2834,455],[1010,-2805,437],[1006,-2751,404],[1006,-2745,401]]),
  row(1,26,[[1030,-3021,455],[1032,-3101,400]]),
];
const archWay = [[101.4,-283.4],[103,-302.1]];
assert.ok(mojeonSpan(archWay) && mojeonSpan(archWay.slice().reverse()));
assert.ok(!mojeonSpan([archWay[0],[103,-301]]) && !seoulloSpan(archWay));
const both = binary([...arch.slice(0,1),...stale,...arch.slice(1),...keep],[[16,'서쪽터널']]);
assert.deepEqual(retireMojeon(retireSeoullo(both)),binary(keep,[[1,'서쪽터널']]));
assert.deepEqual(retireSeoullo(retireMojeon(both)),binary(keep,[[1,'서쪽터널']]));
assert.throws(()=>retireMojeon(binary(arch.slice(1),[])),/partial/);
assert.throws(()=>retireMojeon(binary(arch,[[1,'보존항목']])),/named/);
const wider = Buffer.from(both); wider[9]++;
assert.throws(()=>retireMojeon(wider),/changed/);

const deployed = readFileSync(new URL('../public/data/road-structures.bin',import.meta.url));
assert.equal(retireMojeon(deployed),deployed,'Mojeongyo pavement duplicated by a flyover');
assert.equal(retireSeoullo(deployed),deployed,'Seoullo duplicated by generic decks');
console.log('[PASS] Seoullo RSTR removes only the 12 generated rows and preserves attached names');
