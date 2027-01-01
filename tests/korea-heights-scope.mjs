// 전국 타일 높이 채움(scripts/fill-korea-heights.py, 80c0ff142)의 범위와 그 뒤 드러난 실외기,방범창 검사
//  1. 채움 범위 = Overture 보강 범위: 파이썬 load_scope(서울 manifest 청크, 남한 범위 규칙 밖 = 손대지 않음)가 scripts/patch-korea-buildings-overture.mjs makeInRegion + manifest와
//     표본 청크(서울, 부산, 제주, 울릉, 개성, 해주, 쓰시마, 백령, 휴전선 근처)에서 같음
//  2. scripts/repair-korea-heights-scope.mjs --check: 범위 밖 청크가 모두 채움 전(488bb3b6d) 그대로(git 기록 없으면 건너뜀), 두 번 돌려도 같음(멱등은 --check 0)
//  3. src/wall-units.js: 낮은 k 2 이웃(옥상 − 지반 ≤ 8.5 m) 풋프린트 위 옥상 + 3.3 m 아래에는 실외기,방범창 없음(한옥 곡선 지붕 몫), 높은 이웃(9 m)은 예전대로 옥상 위면 걸림
import { python, hasNumpy } from '../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { CHUNK, toXZ, toLL, makeInRegion } from '../scripts/patch-korea-buildings-overture.mjs';
import { placeUnits } from '../src/wall-units.js';
import * as sp from '../src/street-props.js';

// 1
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const inR = makeInRegion(JSON.parse(fs.readFileSync('data/overture-korea-cores.json', 'utf8')).region);
const sample = [[37.5665, 126.978], [35.1578, 129.0597], [33.4996, 126.5312], [37.484, 130.905], [37.97, 126.55], [38.04, 125.71], [34.2, 129.29], [37.96, 124.68], [38.2, 127.2], [37.95, 126.68], [35.815, 127.153], [36.5391, 128.518]]
  .map(([la, lo]) => { const [x, z] = toXZ(la, lo); return [Math.floor(x / CHUNK), Math.floor(z / CHUNK)]; });
const js = sample.map(([tx, tz]) => { if (manifest.chunks[`${tx},${tz}`]) return false; const [la, lo] = toLL((tx + 0.5) * CHUNK, (tz + 0.5) * CHUNK); return inR(lo, la); });
const py = hasNumpy() && spawnSync(python, ['-c', `import importlib.util, json, sys
s = importlib.util.spec_from_file_location('fk', 'scripts/fill-korea-heights.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)
ok = m.load_scope(); print(json.dumps([ok(a, b) for a, b in json.loads(sys.argv[1])]))`, JSON.stringify(sample)], { encoding: 'utf8' });
if (py) {
  if (py.error) throw py.error;
  assert.equal(py.status, 0, py.stderr);
  assert.deepEqual(JSON.parse(py.stdout.trim().split('\n').at(-1)), js, 'fill scope = Overture scope');
  assert.ok(js.filter(Boolean).length >= 5 && js.filter(v => !v).length >= 5, `both sides sampled ${js}`);
} else console.log('  (Python or NumPy missing: scope comparison skipped)');
// 2
let gitOk = true;
try { execFileSync('git', ['cat-file', '-e', '488bb3b6d^{commit}'], { stdio: 'ignore' }); } catch { gitOk = false; }
if (gitOk) {
  const r = spawnSync(process.execPath, ['scripts/repair-korea-heights-scope.mjs', '--check'], { encoding: 'utf8', maxBuffer: 1 << 24 });
  assert.equal(r.status, 0, `out-of-scope slots equal the tiles before the fill: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /slots restored 0, tiles to write 0/);
} else console.log('  (no git history: repair check skipped)');
// 3. 높은 다세대(12 m, 20 × 12 m) 남쪽 벽에 낮은 집(3.5 m 또는 9 m)이 붙음
const box = (x0, z0, x1, z1, top, k = 2) => ({ pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, z0, x1, z1, top, k });
function units(lowTop) {
  const tall = box(0, 0, 20, 12, 12), low = box(2, 12 - 0.05, 18, 20, lowTop);
  const coll = [tall, low], bAt = sp.gridIndex(coll, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return placeUnits({ coll: [tall], rd: () => false, bAt, H: () => 0, ter: () => true, maxCount: 4000 }).map(it => ({ ...it, over: it.z > 11.9 && it.x > 2 && it.x < 18 }));
}
const lowH = units(3.5), midH = units(9);
const badLow = lowH.filter(it => it.over && it.y < 3.5 + 3.3);
assert.equal(badLow.length, 0, `no unit or bar over a 3.5 m house below its roof allowance (${badLow.length})`);
assert.ok(lowH.filter(it => !it.over).length >= 3, 'units still hang on the other walls of the tall building');
assert.ok(lowH.every(it => !(it.z > 11.9 && it.x > 2 && it.x < 18 && it.y < 6.8)), 'shared wall: nothing below the low roof allowance');
console.log(`[PASS] korea-heights-scope fill scope = Overture scope on ${sample.length} sample chunks${py ? '' : ' (skipped)'} | repair ${gitOk ? 'clean' : 'skipped'} | wall units over a 3.5 m house below +3.3 m: 0 (${lowH.length} items), next to a 9 m house: ${midH.length} items`);
