// Myeongdong: every wall entry on its own building, heights applied, fronts say what is seen and what is estimated. Run: node tests/myeongdong-walls.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { registry } from '../scripts/myeongdong/build.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
const json = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
assert.equal(registry().text, fs.readFileSync(new URL('../public/data/building-colors.json', import.meta.url), 'utf8'), 'run node scripts/myeongdong/build.mjs');
execFileSync(process.execPath, ['scripts/jongno/heights.mjs', '--district=myeongdong', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'inherit' });
const { buildings } = json('data/myeongdong/myeongdong.json'), seen = new Set(), lin = (h, i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2;
for (const e of buildings) {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts);
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.ok(e.source && e.estimated.includes('roof') && e.estimated.includes('bayWidth'), `${e.id}: source or estimates missing`);
  assert.ok(!['frames', 'columns', 'stripe'].includes(e.windows), `${e.id}: ${e.windows} belongs to new apartment estates, which get a stone porch before the door`);
  if (e.floors) assert.ok(b.h / e.floors > 2.5 && b.h / e.floors < 6, `${e.id} ${e.n}: ${e.floors} storeys in ${b.h.toFixed(1)} m`);
  const [r, g, bl] = [1, 3, 5].map(k => lin(e.wall, k)); // a bluish wall turns into the shader's own cladding palette
  if (e.style !== 'glass') assert.ok(bl - r < .055 * (r + g + bl), `${e.id} ${e.n}: ${e.wall} is too blue for ${e.style}`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.equal(buildingsOf(chunk).filter(q => { const [u, v] = centre(q.pts); return Math.hypot(u - x, v - z) < 2; }).length, 1, `${e.id}: another building has the same centre`);
}
const { walls } = json('data/myeongdong/fronts/myeongdong.json');
for (const w of walls) assert.ok(/^(estimate|Kakao road view, June 2026)/.test(w.note), `${w.at}: the note says neither what was seen nor that it is an estimate`);
console.log('myeongdong walls ok:', buildings.length, 'buildings,', walls.length, 'shop walls,', walls.filter(w => w.note.startsWith('Kakao')).length, 'of them seen');
