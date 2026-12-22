#!/usr/bin/env node
// audit-conflicts --fix가 청크 건물을 지운 뒤 ARCH 아카이브(arch-map, arch-inst, building-archetypes 집계)를 맞춘다.
// cluster-buildings.mjs 전체 재실행은 전 청크를 다시 클러스터링해 무관한 2,000개 파일을 바꾸므로, 지워진 건물만 빼는 증분 동기화.
// 전제: 바뀐 청크는 건물을 지우기만 했고 남은 건물의 순서와 좌표는 그대로다 (audit-conflicts --fix 동작).
// 사용: node scripts/palaces/sync-arch-after-removal.mjs [기준 git 커밋, 기본 HEAD]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const base = process.argv[2] || 'HEAD';
const pub = f => path.join(ROOT, 'public', f);
const sha = b => createHash('sha256').update(b).digest();
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const key = B => Array.from(B.pts, v => Math.round(v * 100)).join(',') + '|' + Math.round(B.h * 10);

const idxPath = pub('data/arch-map/index.json'), asgPath = pub('data/arch-map/assignments.bin'), catPath = pub('data/building-archetypes.json');
const index = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const asg = fs.readFileSync(asgPath);
const catalog = JSON.parse(fs.readFileSync(catPath, 'utf8'));
const arch = new Map(catalog.archetypes.map(a => [a.id, a]));
const removedResidual = new Map();
const parts = [];
let offset = 0, changed = 0, removedTotal = 0, recDelta = 0;

for (const [name, ref] of Object.entries(index.chunks).sort(([, a], [, b]) => a.offset - b.offset)) {
  const cur = fs.readFileSync(pub('chunks/' + name));
  let part = asg.subarray(ref.offset, ref.offset + ref.count);
  if (sha(cur).toString('hex') !== ref.chunkSha256) {
    const old = execFileSync('git', ['show', `${base}:public/chunks/${name}`], { cwd: ROOT, maxBuffer: 1 << 28 });
    assert.equal(sha(old).toString('hex'), ref.chunkSha256, `${name}: ${base} 청크가 아카이브 기준과 다르다`);
    const ob = decodeChunk(ab(old)).buildings, nb = decodeChunk(ab(cur)).buildings;
    assert.equal(ob.length, ref.count, name);
    // 순서 보존 부분열 매칭: 새 건물 j → 옛 건물 map[j]
    const map = [];
    for (let i = 0, j = 0; j < nb.length; i++) {
      assert.ok(i < ob.length, `${name}: 새 건물 ${j}을 옛 청크에서 못 찾음 (지우기 외 변경)`);
      if (key(ob[i]) === key(nb[j])) { map.push(i); j++; }
    }
    const inv = new Map(map.map((o, n) => [o, n]));
    part = Buffer.from(map.map(o => part[o]));
    const tag = name.slice(2);
    const ip = pub('data/arch-inst/' + tag);
    const inst = fs.readFileSync(ip);
    const recs = [];
    for (let o = 48; o < inst.length; o += 28) {
      const id = inst.readUInt16LE(o + 24), b = inst.readUInt16LE(o + 26);
      if (inv.has(b)) { const r = Buffer.from(inst.subarray(o, o + 28)); r.writeUInt16LE(inv.get(b), 26); recs.push(r); }
      else if (arch.get(id)?.activatedAdditional > 0 && id >= 21) removedResidual.set(id, (removedResidual.get(id) || 0) + 1);
    }
    const head = Buffer.from(inst.subarray(0, 48));
    head.writeUInt16LE(recs.length, 12);
    head.writeUInt16LE(nb.length, 14);
    sha(cur).copy(head, 16);
    fs.writeFileSync(ip, Buffer.concat([head, ...recs]));
    recDelta += recs.length - (inst.length - 48) / 28;
    removedTotal += ob.length - nb.length;
    ref.chunkSha256 = sha(cur).toString('hex');
    ref.count = nb.length;
    changed++;
  }
  ref.offset = offset;
  offset += part.length;
  parts.push(part);
}
const out = Buffer.concat(parts);
index.total = out.length;
index.sha256 = sha(out).toString('hex');
fs.writeFileSync(asgPath, out);
fs.writeFileSync(idxPath, JSON.stringify(index, null, 2) + '\n');

for (const [id, n] of removedResidual) {
  const a = arch.get(id);
  a.activatedAdditional -= n;
  if (id >= 31 && Number.isFinite(a.safetyAccepted)) a.safetyAccepted -= n;
  if (id <= 30) catalog.activation.additional -= n;
  else if (id <= 38) catalog.tallCoverage.activated -= n;
  else { catalog.compoundCoverage.activated -= n; catalog.compoundCoverage.accepted -= n; }
}
catalog.activation.combined += recDelta;
catalog.instanceData.records += recDelta;
catalog.instanceData.bytes += recDelta * 28;
const catText = fs.readFileSync(catPath, 'utf8');
fs.writeFileSync(catPath, JSON.stringify(catalog, null, catText.startsWith('{\n  ') ? 2 : 0) + (catText.endsWith('\n') ? '\n' : ''));
console.log(`[sync-arch] ${changed} chunks, -${removedTotal} buildings, ${recDelta} instance records, residual ${JSON.stringify([...removedResidual])}`);
