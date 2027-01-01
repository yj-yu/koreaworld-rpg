#!/usr/bin/env node
// 도로 위로 지형이 솟아 길이 끊겨 보이는 문제(2026-12-12, 공릉동 태릉 학교 앞) 회귀 시험
//   1) grade-road-terrain --check: 표본 지역에서 더 낮출 지형 꼭짓점이 없다 (데이터 단계가 적용된 상태)
//   2) audit-road-terrain: 표본 지역의 지상 도로 위 10 cm 넘게 솟은 5 m 칸 수가 상한 아래
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { heightAt } from '../scripts/bake-props.mjs';
import { fitHdGrades } from '../scripts/lib/grade-hd.mjs';

// HD A2 경사 보정은 같은 방향으로 이어진 차도만 쓴다. 주변이 고정된 경우도
// 원래의 지형 경사, 기울기 변화를 악화시키지 않는 범위에서만 움직인다.
{
  const nx = 9, g = 4*nx+4, dirs = [-nx-1,-nx,1-nx,-1,1,nx-1,nx,nx+1];
  const runFit = (patch={}, protect=false, height=110, other=100) => {
    const H0 = new Int16Array(nx*nx).fill(100), V = new Uint8Array(nx*nx).fill(1);
    H0[g]=height;
    H0[g+nx]=other;
    const H=H0.slice(), keep=V.slice(), changedAll=new Set();
    keep[g]=+protect;
    const lane={link:'main',tx:1,tz:0,y:60};
    const grid=new Map([[g,lane],[g-1,lane],[g+1,{...lane,...patch}]]);
    fitHdGrades({grid,H,H0,V,keep,bld:new Uint8Array(H.length),floor:new Map(),dirs,nx,changedAll});
    for (const k of dirs) {
      const bend=(a,i)=>Math.abs(a[i-k]+a[i+k]-2*a[i]);
      assert.ok(Math.abs(H[g]-H[g+k])<=Math.max(6,Math.abs(H0[g]-H0[g+k])));
      for (const i of [g,g+k]) assert.ok(bend(H,i)<=Math.max(5,bend(H0,i)));
    }
    return H[g];
  };
  assert.ok(runFit()<=102, 'A2 relative grade keeps the local elevation datum');
  assert.equal(runFit({tx:-1}),110, 'opposing lane');
  assert.equal(runFit({link:'parallel'}),110, 'unrelated parallel lane');
  assert.equal(runFit({},true),110, 'ground under a fixed object');
  assert.equal(runFit({},false,110,120),110, 'moving the middle of a steep straight grade');
  assert.equal(runFit({},false,150),135, 'bounded correction');
}

// 한강변 동행 차도의 고립된 1.8 m 함몰. 국토지리정보원 A2 A223AD000124
// 인근 차로에서 확인한 완만한 종단 경사에 맞게, 절대 고도 대신 이웃과의 차이를 본다.
{
  const y = s => heightAt(-8150+s,1870+s);
  assert.ok(Math.abs(y(0)-(y(-10)+y(10))/2)<.4, 'Han riverside isolated dip');
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const run = (s, a) => spawnSync(process.execPath, ['--max-old-space-size=6000', path.join(ROOT, 'scripts', s), ...a], { encoding: 'utf8' });
const AREAS = [
  // [이름, 범위, 도로 삼각형 1천 개당 남아도 되는 칸 수]: 언덕 동네는 옹벽, 절벽 옆 길(CLIFF 규칙으로 남김)이 많다
  ['taereung-school', '37.6185,127.0747,250', .2],
  ['gongneung', '37.6173,127.0753,700', .25],
  ['sillim-hills', '37.4800,126.9300,400', 1.8],
  ['bukchon', '37.5826,126.9836,400', .3],
];
for (const [name, near, perK] of AREAS) {
  const g = run('grade-road-terrain.mjs', ['--check', `--near=${near}`]);
  assert.equal(g.status, 0, `${name}: grade-road-terrain --check\n${g.stdout}${g.stderr}`);
  const a = run('audit-road-terrain.mjs', [`--near=${near}`, '--top=0']);
  assert.equal(a.status, 0, `${name}: audit failed\n${a.stderr}`);
  const sum = JSON.parse(a.stdout.split('\n')[0]), k = sum.byKind || {};
  const ground = (k.carriageway || 0) + (k.sidewalk || 0) + (k.marking || 0) + (k.minor || 0);
  console.log(`[road-terrain] ${name}: ground spots over 10 cm ${ground}, deck ${k.deck || 0}, road tris ${sum.roadTris}`);
  // 고치기 전 공릉 일대는 1천 개당 2.6
  assert.ok(ground <= sum.roadTris / 1000 * perK, `${name}: ${ground} ground road spots still under terrain`);
}
// OSM 다리나 복개가 있는데 골짜기로 꺼진 도로가 없어야 한다
const sc = run('fix-stream-crossings.mjs', ['--check']);
assert.equal(sc.status, 0, `fix-stream-crossings --check\n${sc.stdout}${sc.stderr}`);
// 도로 종단과 횡단이 지형 굴곡을 따라 출렁이지 않아야 한다 (고치기 전 1 km당 출렁임 80, 옆기울기 47)
const sm = run('smooth-road-profiles.mjs', ['--check', '--lim-bump=38', '--lim-xs=10', '--lim-curv=6.8', '--lim-art-xs=3.8']);
assert.equal(sm.status, 0, `smooth-road-profiles --check\n${sm.stdout}${sm.stderr}`);
console.log(sm.stdout.trim().split('\n').pop());
// 인접 지형 타일(height_*.bin)의 공유 경계 및 halo 꼭짓점 고도와 지표 분류가 모두 일치해야 한다
{
  const DIR = path.join(ROOT, 'public/chunks');
  const hFiles = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort();
  assert.ok(hFiles.length > 0, 'no height_*.bin tiles found');
  let gx0 = Infinity, gz0 = Infinity, gx1 = -Infinity, gz1 = -Infinity, cell = 10;
  const tiles = hFiles.map(f => {
    const b = fs.readFileSync(path.join(DIR, f));
    const tx = b.readInt16LE(6), tz = b.readInt16LE(8), c = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
    cell = c;
    const x0 = tx * 1000 - halo * c, z0 = tz * 1000 - halo * c;
    gx0 = Math.min(gx0, x0); gz0 = Math.min(gz0, z0);
    gx1 = Math.max(gx1, x0 + (n - 1) * c); gz1 = Math.max(gz1, z0 + (n - 1) * c);
    return { b, n, x0, z0 };
  });
  const nx = (gx1 - gx0) / cell + 1, nz = (gz1 - gz0) / cell + 1;
  const H = new Int16Array(nx * nz), C = new Uint8Array(nx * nz), V = new Uint8Array(nx * nz);
  let hMm = 0, cMm = 0, maxDm = 0;
  for (const t of tiles) {
    const oi = (t.x0 - gx0) / cell, oj = (t.z0 - gz0) / cell, n = t.n, b = t.b, cOff = 16 + n * n * 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const idx = j * n + i, g = (oj + j) * nx + oi + i;
      const h = b.readInt16LE(16 + idx * 2), c = b[cOff + idx];
      if (!V[g]) { H[g] = h; C[g] = c; V[g] = 1; }
      else {
        if (H[g] !== h) { hMm++; const d = Math.abs(H[g] - h); if (d > maxDm) maxDm = d; }
        if (C[g] !== c) cMm++;
      }
    }
  }
  assert.equal(hMm, 0, `height_*.bin cross-tile seam mismatches: ${hMm} (max ${(maxDm / 10).toFixed(1)} m)`);
  assert.equal(cMm, 0, `height_*.bin cross-tile cover mismatches: ${cMm}`);
  console.log(`[road-terrain] tile seams: ${tiles.length} height tiles, 0 height/cover mismatches`);
}
console.log('[road-terrain] ok');
