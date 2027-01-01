// Offline reference sections for the physics and rendering checks. Use a
// pinned data-hdmap revision. Neither that ref nor a Python job is needed at boot.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { python } from './lib/python.mjs';
import { HAN_BRIDGE_PROFILES, setHanBridgePacked } from '../src/han-geo.js';

const write = process.argv.includes('--write');
assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const river = JSON.parse(fs.readFileSync('public/data/han-river.json'));
setHanBridgePacked(river.packed, river.rail);
const { x1, z1, ux, uz } = HAN_BRIDGE_PROFILES[river.bridges.findIndex(b => b[0] === '한강대교')];
const file = 'data/roads/approach-sections.json';
const ref = '657649b55caa501460f009686f20dc0753d8617b';
const snapshot = {
  source: '국토교통부 국토지리정보원 정밀도로지도 A2, V-World WFS, KOGL Type 1',
  ref, southAndNorth: { x1, z1, ux, uz }, unit: 'm', step: 20, sections: {},
};

function query(x, z, radius) {
  const args = ['scripts/hd-survey.py', '--ref', ref, '--world', String(x), String(z),
    '--radius', String(radius), '--format', 'game', '--layers', 'A2'];
  return JSON.parse(execFileSync(python, args, { encoding: 'utf8', maxBuffer: 16 << 20,
    env: { ...process.env, PYTHONUTF8: '1' } })).features;
}
const flyover = query(323.6, 9976.3, 425);
const bank = query(-1525, 5600, 1850);
function ordinate(p, t) {
  for (let i = 1; i < p.length; i++) {
    const [a, v] = p[i - 1], [b, w] = p[i];
    if (a !== b && (a - t) * (b - t) <= 0)
      return Math.round(100 * (v + (w - v) * (t - a) / (b - a))) / 100;
  }
  throw Error('Missing section at ' + t);
}

// In Sadang, measure z at fixed x. At the river, measure distance s along the
// bridge at fixed lateral offset l. Link numbers are sorted by travel lane.
// A lane can run across a bridge, a short ground section and a second
// bridge. Follow explicit A1 joins. Never glue tracks by distance alone.
function sample(name, data, prefix, chains, types, start, end, laneNumber = 1) {
  const vertical = name.startsWith('wonhyo');
  const lanes = chains.map((chain, i) => {
    let node, last;
    const links = [], points = [];
    for (const n of chain) {
      const id = prefix + String(n).padStart(3, '0');
      const hits = data.filter(f => f.properties.id === id);
      assert.equal(hits.length, 1, id + ' ambiguous or absent');
      const [{ properties: p, geometry, id: fid }] = hits;
      assert.equal(geometry.coordinates.length, 1);
      assert.deepEqual(p.warnings, []);
      assert.ok(types.includes(+p.roadtype));
      assert.equal(+p.linktype, laneNumber === 5 ? 14 : 6);
      assert.equal(+p.laneno, i + laneNumber);
      const line = geometry.coordinates[0];
      if (node) {
        assert.equal(p.fromnodeid, node);
        assert.ok(Math.hypot(line[0][0]-last[0],line[0][1]-last[1]) < .15, 'A1 join '+id);
      }
      links.push({id, fid, updated:p.updatedate, structure:+p.roadtype});
      for (const [x,z] of line) {
        // The west approach turns nearly parallel to the bridge axis.
        // Sample at constant z there. Exclude the loop before the entry.
        if (vertical && z < start-10 && name==='wonhyoArm') continue;
        points.push(vertical ? [z,x] : data === flyover ? [x,z] :
          [(z-z1)*ux-(x-x1)*uz, (x-x1)*ux+(z-z1)*uz]);
      }
      node = p.tonodeid;
      last = line.at(-1);
    }
    const dir = Math.sign(points.at(-1)[0] - points[0][0]);
    // A2238C800396 doubles back 22 mm at l=194.97. Reject any
    // reversal large enough to obscure the path or cross a sample.
    assert.ok(dir && points.slice(1).every(([t],k) => {
      const u = points[k][0];
      return (t-u)*dir >= 0 || Math.abs(t-u) < .03 &&
        Math.floor((u-start)/snapshot.step) === Math.floor((t-start)/snapshot.step);
    }), name);
    const values = [];
    for (let t = start; t <= end; t += snapshot.step) values.push(ordinate(points, t));
    return { links, dir, values };
  });
  for (let i = 1; i < lanes.length; i++) {
    assert.equal(lanes[i].dir, lanes[0].dir);
    for (const [j, v] of lanes[i].values.entries()) {
      // The cross section can be oblique on a bend.
      const k=Math.max(0,j-1), h=Math.min(j+1,lanes[i].values.length-1);
      const slope=(lanes[i].values[h]-lanes[i].values[k])/((h-k)*snapshot.step);
      const gap = Math.abs(v - lanes[i - 1].values[j])/Math.hypot(1,slope);
      assert.ok(gap >= 2.7 && gap < 4.85, name + ' check adjacent lanes at ' + j);
    }
  }
  snapshot.sections[name] = { start, lanes };
}
sample('sadangEast', flyover, 'A223AD593', [[731],[729],[727]], [5], 120, 600);
sample('sadangWest', flyover, 'A223AD593', [[734],[736],[738]], [5], 120, 600);
sample('northEast', bank, 'A2238C800', [[395],[396],[397],[398]], [1], -840, 920);
sample('northUnder', bank, 'A2238C800', [[588],[587]], [4], 506, 586);
sample('northEntry', bank, 'A2238C800', [[50]], [1], 420, 920);
sample('northJoined', bank, 'A2238C800', [[403],[402],[401],[400],[399]], [1], 940, 1120);
sample('northWest', bank, 'A2238C800', [[603,627],[602,628],[601,626],[600,629]], [1], -600, 80);
sample('northForkInner', bank, 'A2238C800', [[631],[630]], [1], -800, -620);
sample('northForkOuter', bank, 'A2238C800', [[632],[633]], [1], -800, -620);
sample('wonhyoMain', bank, 'A2238C800', [[377],[376],[375],[374]], [3], 3860, 4340);
sample('wonhyoArm', bank, 'A2238C800', [[372,373,382]], [3], 4120, 4400);
sample('wonhyoAfter', bank, 'A2238C800', [[381],[380],[379],[378]], [3], 4360, 4400, 2);
sample('northApproach', bank, 'A2238C800', [[389],[390],[391],[392]], [1], -909, -869, 2);
sample('northFly', bank, 'A2238C800', [[388,394,393,52]], [3,1], -900, -680);
sample('northMerge', bank, 'A2238C800', [[54]], [1], -180, 80, 5);
sample('southEastOuter', bank, 'A223AD000', [
  [879,883,892,898,899,237], [880,884,893,900,901,238]
], [1,3], -480, 1840);
sample('southEastInner', bank, 'A223AD000', [
  [877,881,890,894,895], [878,882,891,896,897]
], [1,3], -480, 1840);
sample('southWest', bank, 'A223AD000',
  Array.from({length:5}, (_,i) => [402+i,902+i,907+2*i,908+2*i,885+i,971+2*i,972+2*i]),
  [1,3], -1000, 1860);

// The lower intersection includes turns that double back along either
// axis. Sample by arc length instead, keeping no elevations or raw tiles.
snapshot.street = {};
for (const id of ['A223AD591046','A2241D593473',...[442,445,454,443,446,
    464,506,476,437,447,462,463,465,494,495,496].map(n=>'A223AD593'+n)]) {
  const hits=flyover.filter(f=>f.properties.id===id);
  assert.equal(hits.length,1);
  const [{properties:p,geometry}]=hits;
  assert.equal(+p.roadtype,1);
  assert.deepEqual(p.warnings,[]);
  assert.equal(geometry.coordinates.length,1);
  let d=0, next=0;
  const positions=[], a=geometry.coordinates[0];
  for (let i=1;i<a.length;i++) {
    const [x,z]=a[i-1], dx=a[i][0]-x, dz=a[i][1]-z, len=Math.hypot(dx,dz);
    while (next < d+len) {
      const t=(next-d)/len;
      positions.push(Math.round((x+dx*t)*100)/100,Math.round((z+dz*t)*100)/100);
      next+=4;
    }
    d+=len;
  }
  const [x,z]=a.at(-1);
  if (Math.hypot(x-positions.at(-2),z-positions.at(-1))>.5) positions.push(x,z);
  snapshot.street[id] = { approach:+p.linktype===6, values:positions };
}
const text = JSON.stringify(snapshot, null, 2).replace(/"values": \[[^\]]+\]/g, m =>
  '"values": ' + JSON.stringify(JSON.parse(m.slice(m.indexOf('['))))) + '\n';
if (write) fs.writeFileSync(file, text);
else assert.equal(fs.readFileSync(file, 'utf8'), text);
console.log('A2 sections, ' + Object.values(snapshot.sections).reduce((sum, a) => sum + a.lanes.length, 0) + ' lanes');
