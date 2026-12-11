#!/usr/bin/env node
// [ARCH-QA2] 복합형(ㄱ,ㄷ자 39~46) 인스턴스 중 원본 용도가 저층 주거(k=2)가 아닌 레코드를 arch-inst에서 걸러 낸다.
// 복합형 모델,팔레트는 저층 주거용이라 상가,업무 건물(약 3200동, 12m 이상 상가 다수)이 주거 외벽으로 바뀌어 보였다
// (상계 17.5m 상가 → 40, 목동 12m 업무 → 41). 걸러진 건물은 워커가 원본 메시로 그린다.
// cluster-buildings.mjs에도 같은 규칙(group.kind !== 2)을 넣었지만, main의 청크가 랜드마크 병합 뒤 카탈로그보다 새로워
// 전체 재생성은 ID 1~20을 재배열한다 → 그 재생성 전까지는 이 스크립트로 기존 파일만 거른다(멱등, 리드 지시 ARCH-QA2 1안).
// 헤더 SHA-256은 원본 청크 파일 해시라 레코드를 지워도 그대로 유효하다. 해시가 현재 청크와 다른 파일은 엔진이 어차피
// 거부하므로 건드리지 않는다. 사용: node scripts/filter-compound-kinds.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { COMPOUND_FIRST_ID, COMPOUND_LAST_ID } from './lib/compound-footprints.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const instDir = path.join(root, 'public/data/arch-inst');
const chunkDir = path.join(root, 'public/chunks');
const check = process.argv.includes('--check');
const HEADER = 48, RECORD = 28, FIRST = COMPOUND_FIRST_ID, LAST = COMPOUND_LAST_ID, RESIDENTIAL = 2;

// 청크 레이아웃(src/chunk-format.js decodeChunk): 헤더 20B(magic,version,tx*tz,건물 수@10,도로 수,예약 6), 건물마다 h u16, k u8, flags u8, 점 수 u16, 점(i16×2)
function buildingKinds(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), n = dv.getUint16(10, true), kinds = new Uint8Array(n);
  let o = 20;
  for (let i = 0; i < n; i++) {
    kinds[i] = dv.getUint8(o + 2);
    o += 6 + dv.getUint16(o + 4, true) * 4;
  }
  return kinds;
}

let files = 0, changed = 0, removed = 0, skippedStale = 0;
const byId = {};
for (const name of fs.readdirSync(instDir).filter(f => f.endsWith('.bin')).sort()) {
  const file = path.join(instDir, name), bin = fs.readFileSync(file);
  const n = bin.readUInt16LE(12);
  assert.equal(bin.toString('ascii', 0, 4), 'ARCH', name);
  assert.equal(bin.length, HEADER + n * RECORD, name);
  files++;
  let compound = false;
  for (let k = 0; k < n && !compound; k++) {
    const id = bin.readUInt16LE(HEADER + k * RECORD + 24);
    compound = id >= FIRST && id <= LAST;
  }
  if (!compound) continue;
  const [tx, tz] = name.slice(0, -4).split('_').map(Number);
  const chunk = fs.readFileSync(path.join(chunkDir, `c_${tx}_${tz}.bin`));
  if (!createHash('sha256').update(chunk).digest().equals(bin.subarray(16, 48))) { skippedStale++; continue; }
  const kinds = buildingKinds(chunk);
  assert.equal(kinds.length, bin.readUInt16LE(14), name);
  const keep = [];
  for (let k = 0; k < n; k++) {
    const start = HEADER + k * RECORD, id = bin.readUInt16LE(start + 24), bi = bin.readUInt16LE(start + 26);
    if (id >= FIRST && id <= LAST && kinds[bi] !== RESIDENTIAL) { removed++; byId[id] = (byId[id] || 0) + 1; continue; }
    keep.push(bin.subarray(start, start + RECORD));
  }
  if (keep.length === n) continue;
  changed++;
  const out = Buffer.concat([bin.subarray(0, HEADER), ...keep]);
  out.writeUInt16LE(keep.length, 12);
  assert.ok(!check, `Stale output: ${path.relative(root, file)} (${n - keep.length} non-residential compound records)`);
  // 레코드가 모두 빠지면 엔진은 n=0 파일을 거부(원본 메시)하므로 파일 자체를 지운다
  if (keep.length) fs.writeFileSync(file, out); else fs.rmSync(file);
}
// 카탈로그의 인스턴스 집계(instanceData, 39~46 safetyAccepted,activatedAdditional, compoundCoverage)를 남은 파일에 맞춤
// (tests/arch-residual-models,data-contracts가 파일과 대조). 걸러 낸 누적 수는 compoundCoverage.nonResidentialFiltered.
const catalogPath = path.join(root, 'public/data/building-archetypes.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const counts = new Map();
let records = 0, bytes = 0, binFiles = 0;
for (const name of fs.readdirSync(instDir).filter(f => f.endsWith('.bin'))) {
  const bin = fs.readFileSync(path.join(instDir, name)), n = bin.readUInt16LE(12);
  binFiles++; records += n; bytes += bin.length;
  for (let k = 0; k < n; k++) {
    const id = bin.readUInt16LE(HEADER + k * RECORD + 24);
    if (id >= FIRST && id <= LAST) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
}
let compound = 0;
for (const a of catalog.archetypes) {
  if (a.id < FIRST || a.id > LAST) continue;
  const c = counts.get(a.id) ?? 0;
  compound += c;
  a.safetyAccepted = c;
  a.activatedAdditional = c;
}
const cov = catalog.compoundCoverage;
// 재생성 산출물(cluster-buildings가 같은 규칙을 적용)에는 걸러 낼 것이 없으므로 필드를 새로 만들지 않는다
const filteredBefore = cov.nonResidentialFiltered === undefined ? cov.activated - compound : cov.nonResidentialFiltered + removed;
if (cov.nonResidentialFiltered !== undefined || filteredBefore > 0) cov.nonResidentialFiltered = filteredBefore;
cov.accepted = cov.activated = compound;
Object.assign(catalog.instanceData, { files: binFiles, records, bytes });
const text = JSON.stringify(catalog, null, 2) + '\n';
if (check) assert.equal(fs.readFileSync(catalogPath, 'utf8').replaceAll('\r\n', '\n'), text, 'Stale output: public/data/building-archetypes.json');
else fs.writeFileSync(catalogPath, text);
console.log(`[filter-compound-kinds] ${check ? 'checked' : 'filtered'} ${files} files, changed ${changed}, removed ${removed} ${JSON.stringify(byId)}, stale-hash skipped ${skippedStale}, compound ${compound}, records ${records}`);
