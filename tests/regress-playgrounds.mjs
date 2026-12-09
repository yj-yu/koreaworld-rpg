#!/usr/bin/env node
// [B71e] 리뷰 Q24 P1 배포 검증: 도시 manifest에 운동장 표(manifest.playgrounds·playgroundsMeta)가 있고, 지금 청크·지형에서 다시 계산한 값과 같은지.
//   도시 빌더가 manifest를 새로 쓰고 운동장 재굽기를 빠뜨리면 런타임은 pg = [] 기본값으로 골대·조회대·게양대·철봉·충돌체를 조용히 잃는다 → 여기서 실패.
//   사용: node tests/regress-playgrounds.mjs [--dir <청크 폴더>]  (배포 전 · 데이터 재생성 뒤)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const ai = process.argv.indexOf('--dir'), DIR = ai > 0 ? path.resolve(process.argv[ai + 1]) : path.join(ROOT, 'public/chunks');
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const pg = man.playgrounds, meta = man.playgroundsMeta;

assert.ok(pg && typeof pg === 'object' && Object.keys(pg).length > 0, 'manifest.playgrounds 없음 — node scripts/build-playgrounds.mjs 실행 필요');
assert.ok(meta && meta.estimated === true && typeof meta.inputSha256 === 'string', 'manifest.playgroundsMeta(estimated·inputSha256) 없음');
const rows = Object.values(pg).flat();
assert.equal(rows.length, meta.count, 'playgroundsMeta.count와 행 수 불일치');
const chunkKeys = new Set(Object.keys(man.chunks));
for (const [k, R] of Object.entries(pg)) {
  assert.ok(chunkKeys.has(k), `운동장 소유 청크 ${k}가 manifest.chunks에 없음`);
  // [B73·B74] 행 = [x, z, t, L, g] 또는 6번째 생략 비트 1·2·3(1 조회대 · 2 스탠드)
  for (const r of R) assert.ok((r.length === 5 || r.length === 6 && [1, 2, 3].includes(r[5])) && r.every(Number.isFinite) && r[3] > 19 && Math.abs(r[4]) > 7, `운동장 행 형식 오류 ${k}: ${JSON.stringify(r)}`);
}
// 다시 계산해 같은지(입력 지문 = 청크·개요·읽은 타일 내용) — 다르면 build-playgrounds가 exit 1
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-playgrounds.mjs'), '--dir', DIR, '--check'], { stdio: 'inherit' });
console.log(`[regress-playgrounds] OK · 운동장 ${rows.length}곳(조회대 생략 ${rows.filter(r => r[5] & 1).length} · 스탠드 생략 ${rows.filter(r => r[5] & 2).length}) · ${Object.keys(pg).length}청크 · estimated`);
