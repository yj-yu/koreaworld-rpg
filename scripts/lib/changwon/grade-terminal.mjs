// From the repo root, with TERRARIUM_CACHE and optionally MVT_DIR set:
// node scripts/lib/changwon/grade-terminal.mjs --write
// Omit --write to verify. --grid FILE accepts a private, ungraded 10 m
// terrain window (id, x, z, ry, points). The pad is a model fit, not a survey.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { terminalAngle } from './busterm-walk.mjs';

const id = 'terminal-changwon', level = 2.9;
const a = terminalAngle*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
const taper = (from, end, d) => Math.min(1, Math.max(0, (end-d)/(end-from)));

// A node of the triangular mesh influences six triangles. Intersect that
// hexagon with each rotated rectangle on all five separating axes. This
// levels every triangle under a deck, an island or an approach, including
// the last stride, without flattening a world-aligned box around the plot.
const paving = [[-36,43,-27.2,-11], [-28.6,32.6,-11,12.4], [-20,24,12.4,16.7]];
function supportsPaving(u, v) {
  return paving.some(([l,r,b,f]) => {
    const U = u-(l+r)/2, V = v-(b+f)/2, w = (r-l)/2, d = (f-b)/2;
    return Math.abs(U) <= w+10*c && Math.abs(V) <= d+10*(c+s)
      && Math.abs(c*U-s*V) <= 10+c*w+s*d && Math.abs(s*U+c*V) <= 10+s*w+c*d
      && Math.abs((s+c)*U+(c-s)*V) <= 10+(s+c)*w+(c-s)*d;
  });
}

export function terminalGrade({ id: name, x: x0, z: z0, ry, points }) {
  assert.ok(name === id && ry === 0 && terminalAngle === 34, 'Review terminal axes');
  const tx = Math.floor(x0/1000), tz = Math.floor(z0/1000);
  const index = (x,z) => (z/10-tz*100+2)*105 + (x/10-tx*100+2);
  const q = index(Math.round(x0/10)*10, Math.round(z0/10)*10);
  const heights = new Map(), area = [], fixed = [];
  const adjacent = i => [i-1,i+1,i-105,i+105];
  for (const [x,z,h,cover] of points) {
    assert.ok(x%10 === 0 && z%10 === 0 && Number.isFinite(h), 'Bad terrain grid');
    const i = index(x,z), u = (x-x0)*c+(z-z0)*s, v = (z-z0)*c-(x-x0)*s;
    heights.set(i,h);
    // Stop before the east street, the back buildings and the north road.
    if (v>108 || v< -86 || u>82 || u< -101 || (v< -55 && Math.abs(u)<48)
        || (u>50 && v< -30) || (u< -98 && v> -32 && v<26)) continue;
    assert.ok(cover !== 3, 'Review water at terminal');
    if (supportsPaving(u,v)) {
      heights.set(i,level);
      fixed.push(i);
      continue;
    }

    // Street centre lines in the turned model frame, fitted to the two
    // neighbouring roads. Give carriageways more weight than planting beds.
    const west = u+73.03-.01545*v, front = v-76.647-.04039*u;
    const side = taper(16,21,Math.abs(west))*taper(51,79,-v)*taper(50,76,v);
    const main = taper(21,29,Math.abs(front))*taper(52,85,u)*taper(68,88,-u);
    const walk = taper(30,45,Math.abs(u))*taper(54,68,v)*(1-taper(16,30,v));
    const road = 5.69+.019*Math.abs(u)+.019*Math.max(0,u-13);
    // Rise to the west junction and ease back to the lower end of the street.
    const street = Math.max(2.6,5.9+.018*Math.max(0,v)+.036*Math.max(0,Math.min(18,-v-12))
      +.075*Math.min(0,v+35)+.015*west);
    const apron = Math.min(road,level+.079*Math.max(0,v-27));
    const outside = Math.max(-u-42,u-50,-v-40,v-30,0);
    const weight = .014+.9*Math.min(1,outside/65)**4 + 65*side**2 + 35*(main**2+walk**2);
    let target = h+(street-h)*side;
    target += (road-target)*main;
    target += (apron-target)*walk;
    heights.set(i,target);
    area.push({i, near: adjacent(i), target, weight});
  }
  assert.ok(fixed.includes(q) && tx === 146 && tz === 258 && q === 5941, 'Review Changwon tile');
  // Relax against the unchanged boundary, then limit the change to 1 m
  // per 10 m edge. Recheck after quantisation, including the outer seam.
  area.sort((a,b) => a.i%105-b.i%105 || a.i-b.i);
  for (let pass=0; pass<85; pass++) for (const {i,near,target,weight} of area) {
    const n = near.map(k => heights.get(k));
    let y = (weight*target+n.reduce((a,b)=>a+b,0))/(4+weight);
    if (pass>30) {
      const lo = Math.max(...n)-1, hi = Math.min(...n)+1;
      y = lo>hi ? (lo+hi)/2 : Math.min(hi,Math.max(lo,y));
    }
    heights.set(i,y);
  }
  const cells = fixed.concat(area.map(p => p.i)).sort((a,b) => a-b);
  for (const i of cells) heights.set(i,Math.round(heights.get(i)*10)/10);
  for (const i of cells) for (const j of adjacent(i))
    assert.ok(Math.abs(heights.get(i)-heights.get(j)) <= 1.0001, 'Check terrain edge '+[i,j]);
  // needsDem = 1. Never carve the coarse overview down to a fixed height.
  return [tx,tz,q,cells.map(i => [i-q, Math.round((heights.get(i)-level)*10)]),1,[],[],level];
}

async function main() {
  const read = path => readFileSync(path,'utf8');
  const atlas = 'public/data/korea-atlas.json', world = 'public/data/world-static.json';
  const terrain = read(atlas), raw = read(world), {heroLandmarks,landmarkDemY} = JSON.parse(raw);
  const {cfg:{pads}} = JSON.parse(terrain);
  const site = heroLandmarks.find(s => s.id === id);
  const {origin} = JSON.parse(read('public/chunks/manifest.json'));
  const x = (site.lon-origin.lon)*origin.kx, z = (origin.lat-site.lat)*origin.kz;
  const arg = process.argv.indexOf('--grid');
  let grid;
  if (arg !== -1) {
    grid = JSON.parse(read(process.argv[arg+1]));
    assert.ok(Math.hypot(x-grid.x,z-grid.z)<.01, 'Wrong survey centre');
  } else {
    const {koreaGround} = await import('../korea-ground.mjs');
    const {H,cover} = await koreaGround(x-190,z-190,x+190,z+190,{natural:true});
    const points = [];
    for (let u=Math.ceil((x-190)/10)*10;u<x+190;u+=10)
      for (let v=Math.ceil((z-190)/10)*10;v<z+190;v+=10)
        points.push([u,v,H(u,v),cover(u,v)]);
    grid = {id,x,z,ry:0,points};
  }
  const pad = terminalGrade(grid);
  const at = pads.findIndex(p => p[0]===pad[0] && p[1]===pad[1] && p[2]===pad[2]);
  if (process.argv.includes('--write')) {
    const before = JSON.stringify(pads), old = JSON.stringify(landmarkDemY);
    assert.ok(terrain.includes(before) && raw.includes(old), 'Review table format');
    assert.ok([2.93,level].includes(landmarkDemY[id]), 'Review Changwon datum');
    if (at<0) pads.push(pad);
    else {
      assert.ok(pads[at][4] === 1 && pads[at][7] === level, 'Conflicting terrain anchor');
      pads[at] = pad;
    }
    landmarkDemY[id] = level;
    if (JSON.stringify(pads) !== before) writeFileSync(atlas,terrain.replace(before,JSON.stringify(pads)));
    if (JSON.stringify(landmarkDemY) !== old) writeFileSync(world,raw.replace(old,JSON.stringify(landmarkDemY)));
  } else {
    assert.deepEqual(pads[at],pad,'Stale terminal grade');
    assert.equal(landmarkDemY[id],level);
  }
  console.log('Changwon terminal grade',pad[3].length,'nodes');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
