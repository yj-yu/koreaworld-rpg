// 지방 외벽(scripts/patches/regional-walls.mjs → public/data/streamer-shaders.json 벽 셰이더) 검사
//  1. 스크립트: 패치 전 JSON(원본 git HEAD에 이미 적용됐으면 그 결과에서 되돌린 것)에 적용 성공, 두 번째는 실패, 결과 JSON 정상,
//     벽 common,color_fragment 2곳만 바뀌고 다른 셰이더,벽 발광(emissivemap_fragment, 밤 창)은 글자 하나 안 바뀜
//  2. 함수 1개, 호출 2곳(창 격자 면, 창 없는 면), 덮어쓴 외벽(wOv)과 지붕 깊이 값(vR01D ≥ 5000)은 건너뜀
//  3. 규칙의 JS 사본(같은 상수, GLSL 문자열에 그 상수가 들었는지 확인)으로: 서울 안 0, 부산 산비탈 벽돌색 다세대 칠함, 부산 평지 안 칠함,
//     지방 회청색 상가 벽돌(씨앗 60%), 상가,산업 외 모든 용도 팔레트(지터 포함)는 부산 밖에서 대상 아님, 씨앗 32개 중 칠함,벽돌 비율
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { WORKER_TABLES } from '../src/worker-tables.js';

const SRC = 'public/data/streamer-shaders.json', SCRIPT = path.resolve('scripts/patches/regional-walls.mjs');
const cur = fs.readFileSync(SRC, 'utf8');
const applied = cur.includes('vec3 r12Rg(');
// 패치 전 본: 현재 파일이 적용본이면 삽입분을 빼서 만듦(정확히 되돌려지는지도 확인)
const FN = cur.match(/vec3 r12Rg\(.*?return c;\}/)?.[0];
let base = cur;
if (applied) {
  base = cur.split(FN).join('')
    .split('if(wOv<.5){int rA;vec3 rC=r12Rg(bC,wCl.x,vR01W.y-vR01D,rA);if(rA>0){bC=rC;wA=rA;}}').join('')
    .split('if(vR01D<5000.){int rA;vec3 rC=r12Rg(pC,wCl.x,vR01W.y-vR01D,rA);if(rA>0){diffuseColor.rgb*=rC/max(pC,vec3(.02));pC=rA==1?vec3(.5):rC;}}').join('');
  assert.ok(!base.includes('r12Rg'), 'revert removes every insertion');
}
// 임시 사본 트리에 스크립트를 돌림(스크립트는 ../../public/data를 씀)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rw-'));
try {
  fs.mkdirSync(path.join(tmp, 'scripts/patches'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'public/data'), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(tmp, 'scripts/patches/regional-walls.mjs'));
  fs.writeFileSync(path.join(tmp, SRC), base);
  execFileSync('node', [path.join(tmp, 'scripts/patches/regional-walls.mjs')], { stdio: 'pipe' });
  const out = fs.readFileSync(path.join(tmp, SRC), 'utf8');
  if (applied) assert.equal(out, cur, 'script reproduces the shipped file');
  assert.throws(() => execFileSync('node', [path.join(tmp, 'scripts/patches/regional-walls.mjs')], { stdio: 'pipe' }), 'second run fails');
  const A = JSON.parse(base), B = JSON.parse(out);
  for (const k of Object.keys(A)) if (k !== 'wall') assert.deepEqual(B[k], A[k], `${k} unchanged`);
  const hook = (S, n) => S.wall.find(([h]) => h === n)[1];
  for (const [n] of A.wall) if (n !== 'common' && n !== 'color_fragment') assert.equal(hook(B, n), hook(A, n), `wall ${n} unchanged (night windows)`);
  assert.equal((hook(B, 'common').match(/vec3 r12Rg\(/g) || []).length, 1, 'one function');
  assert.equal((hook(B, 'color_fragment').match(/r12Rg\(/g) || []).length, 2, 'two calls');
  assert.ok(hook(B, 'color_fragment').includes('if(wOv<.5){int rA;') && hook(B, 'color_fragment').includes('if(vR01D<5000.){int rA;'), 'overrides and roof depth values skipped');
  assert.ok(hook(B, 'common').indexOf('vec3 r12Rg(') > hook(B, 'common').indexOf('float t45Sample('), 'after t45Sample');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// 3. 규칙 JS 사본
const GL = (FN || JSON.parse(fs.readFileSync(SRC, 'utf8')).wall[0][1].match(/vec3 r12Rg\(.*?return c;\}/)?.[0]) ?? (() => { const t = fs.readFileSync(SCRIPT, 'utf8'); return t; })();
for (const lit of ['floor(vR01W.xz/100.)', '-194.', '188.', '-150.', '163.', '1633.', '2067.', '2403.', '2870.', 'rb>=.125', 'h<.7', 'by>18.+t45Sample(sd,-43,-47)*20.', 'rb<-.075', 'h<.6'])
  assert.ok(GL.includes(lit), `GLSL has ${lit}`);
const t45 = (seed, bay, row) => { let h = Math.imul(seed + 1, 73856093) ^ Math.imul(bay, 19349663) ^ Math.imul(row, 83492791); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); return ((h ^ (h >>> 15)) & 65535) / 65536; };
const rule = (c, sd, by, x, z) => {
  const px = Math.floor(x / 100), pz = Math.floor(z / 100);
  if (px > -194 && px < 188 && pz > -150 && pz < 163) return 0;
  const rb = (c[0] - c[2]) / Math.max(c[0] + c[1] + c[2], 1e-4), h = t45(sd, -29, -31);
  if (rb >= 0.125) return px > 1633 && px < 2067 && pz > 2403 && pz < 2870 && h < 0.7 && by > 18 + t45(sd, -43, -47) * 20 ? 1 : 0;
  return rb < -0.075 && h < 0.6 ? 4 : 0;
};
const lin = c => c.map(v => Math.pow(Math.max(0, Math.min(1, v)), 2.2));
// 워커 외벽색: 팔레트 색 × 밝기 지터(rb 불변) + 채널 기울기 (i − 1) × tw, tw ∈ [−.02, .02]
const variants = (c) => [-0.02, 0, 0.02].map(tw => lin(c.map((v, i) => v + (i - 1) * tw)));
const PAL = WORKER_TABLES[2];
const GAM = [179000, 50, 273500], SEO = [0, 100, 0], DOWN = [181000, 5, 268000], GJ = [-5000, 40, 268500];
const seeds = [...Array(32).keys()];
const frac = (c, [x, by, z], want) => seeds.filter(sd => rule(c, sd, by, x, z) === want).length / 32;
// 서울: 어떤 팔레트도 안 바뀜
for (const k of Object.keys(PAL)) for (const c of PAL[k]) for (const v of variants(c)) assert.equal(frac(v, SEO, 0), 1, `Seoul unchanged k${k}`);
// 상가(k3),산업(k6) 외 모든 용도 팔레트: 부산 밖 지방에서 대상 아님(지터 양끝 포함)
for (const k of ['0', '1', '2', '4', '5', '7']) for (const c of PAL[k]) for (const v of variants(c)) assert.equal(frac(v, GJ, 0), 1, `k${k} unchanged ${c}`);
// 부산 산비탈(발치 50m) 벽돌색 다세대: 칠함 비율, 부산 평지(5m): 0
const brickV = PAL[2].filter(c => { const l = lin(c); return (l[0] - l[2]) / (l[0] + l[1] + l[2]) >= 0.125; });
assert.equal(brickV.length, 7, 'seven brick-hued villa colours');
const painted = frac(lin(brickV[0]), GAM, 1), paintedLow = frac(lin(brickV[0]), DOWN, 1);
assert.ok(painted >= 0.5 && painted <= 0.85, `hillside painted share ${painted}`);
assert.equal(paintedLow, 0, 'flat downtown villas are not painted');
// 광주(부산 밖) 벽돌색 다세대: 칠하지 않음
assert.equal(frac(lin(brickV[0]), [-5000, 80, 268500], 1), 0, 'colour walls only in Busan');
// 지방 상가: 회청색 2색(지터 가운데) → 벽돌 ≈ 60%, 회색,베이지 2색은 대상 아님
const shop = PAL[3].map(c => frac(lin(c), GJ, 4));
assert.ok(shop[0] > 0.4 && shop[0] < 0.8 && shop[2] > 0.4 && shop[2] < 0.8 && shop[1] === 0 && shop[3] === 0, `commercial brick shares ${shop}`);
console.log(`[PASS] regional-walls script reproduces shipped JSON ${applied} | hillside villa painted ${(painted * 100).toFixed(0)}% (flat 0) | commercial brick ${shop.map(f => (f * 100).toFixed(0) + '%').join('/')}`);
