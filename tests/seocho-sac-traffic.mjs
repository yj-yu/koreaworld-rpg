// Seoul Arts Center surface approaches. Source geometry from the two Seoul
// chunks, checked against OSM ways 523257332, 550649022, 218877836 and 560607464.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { pickDests } from '../src/props/guide-signs.js';

const json = path => JSON.parse(fs.readFileSync('public/' + path, 'utf8'));
const m = json('chunks/manifest.json');
const g = buildRoadGraph(m.mapRoads, [], [], m.mapOW, m.mapW, m);
const edge = ri => {
  const list = g.edges.filter(e => e.ri === ri);
  assert.equal(list.length, 1, 'One directed edge for road ' + ri);
  return list[0];
};
const roads = [18, 19].flatMap(z => decodeChunk(fs.readFileSync('public/chunks/c_6_' + z + '.bin')).roads);
for (const ri of [12011, 12012, 12013, 12015, 12017, 12019, 12020]) {
  const e = edge(ri);
  assert.ok(e.pts.length > 4);
  for (let i = 0; i < e.pts.length; i += 2) {
    assert.ok(roads.some(r => r.c === 1 && (r.flags & 2) && Math.abs(r.w - e.w) < .01 &&
      r.pts.some((x,j) => j % 2 === 0 && Math.hypot(e.pts[i]-x, e.pts[i+1]-r.pts[j+1]) < .75)),
      'Follow the rendered one-way surface, road ' + ri + ', point ' + i/2);
  }
}
for (const ri of [12013, 12017, 12020]) {
  const incoming = edge(ri), northbound = edge(12021);
  assert.equal(incoming.v, northbound.u);
  assert.deepEqual(incoming.pts.slice(-2), northbound.pts.slice(0,2));
}
// The compact graph joins both northbound approaches on the same 5.4 m
// connector. Test the centres on its two ends instead of just its nodes.
const through=edge(12017), slip=edge(12020), main=edge(12021);
assert.deepEqual(through.pts.slice(-4),slip.pts.slice(-4));
assert.ok(slip.cl+slip.cr>=3 && slip.cl+slip.cr<3.7,'one entering lane');
assert.ok(through.cl+through.cr>=6 && through.cl+through.cr<7.5,'two through lanes');
for(const t of [.25,.75]) {
  const a=(through.cl+through.cr)*t-through.cl, b=(main.cl+main.cr)*t-main.cl;
  assert.ok(Math.hypot(through.dz1*a-main.dz0*b,through.dx1*a-main.dx0*b)<.1,
    'northbound lane jumps sideways at '+t);
}
const merge=(slip.cr-slip.cl)/2;
assert.ok(merge>2 && merge<3,'slip approaches the outer side of the connector');
// The wide turning ribbons include swept area. A four-lane shortcut
// would share the inside through lane before clearing the junction.
for (const id of [12012,12013]) {
  const e=edge(id);
  assert.ok(e.cl+e.cr>=3 && e.cl+e.cr<3.7,'one surveyed lane at '+id);
  assert.ok(Math.abs(e.cr-e.cl)<1.2,'stay near the surveyed centre at '+id);
}
// The default road widths span the open ramp. Sweep a 10 x 2.5 m body
// down both surface lanes and retain clearance from the outer retaining wall.
const L=Math.hypot(57,149.3), east=57/L, south=149.3/L;
for (let id=12021; id<=12025; id++) {
  const {cl,cr,pts}=edge(id);
  assert.ok(cl+cr>=6 && cl+cr<7.5,'two usable through lanes at '+id);
  let checked=0;
  for (let i=2; i<pts.length; i+=2) {
    const x=pts[i-2], z=pts[i-1], dx=pts[i]-x, dz=pts[i+1]-z;
    const length=Math.hypot(dx,dz), ux=dx/length, uz=dz/length;
    for (let s=0; s<=length; s++) for (const t of [.25,.75])
      for (const a of [-5,5]) for (const b of [-1.25,1.25]) {
        const o=(cl+cr)*t-cl+b;
        const X=x+ux*(s+a)-uz*o-3015.2, Z=z+uz*(s+a)+ux*o-9307.4;
        const along=X*east+Z*south;
        if (along<0 || along>L) continue;
        assert.ok(Math.abs(X*south-Z*east)>9,'surface lane crosses the ramp wall at '+id);
        checked++;
      }
  }
  assert.ok(checked,'no Umyeon samples for '+id);
}
const ix = json('data/intersections.json').rows.find(r => r[0] === '예술의전당');
assert.equal(ix[1], 'Seoul Arts Center');
const {lon,lat,kx,kz} = m.origin;
const signs = json('data/guide-sign-dests.json').map(r => [...r, (r[3]-lon)*kx, (lat-r[2])*kz]);
const sac = signs.find(r => r[0] === ix[0]);
assert.ok(Math.hypot(sac[5]-ix[2],sac[6]-ix[3]) < 1);
assert.ok(pickDests(signs, 2717, 8520, .38, 1, -28, 28).includes(sac));
assert.ok(!pickDests(signs, 2717, 8520, -.38, -1, -28, 28).includes(sac));
console.log('[PASS] Seoul Arts Center approach geometry, northbound merge and sign directions');
