#!/usr/bin/env node
// 전국 간척지(송도, 새만금, 부산 신항, 광양 등) 수몰 오류 보정기
// public/korea/m_*.bin(건물) + public/korea/r_*.bin(비교량 공식 도로)에 실제 건물,도로가 존재하는
// public/data/korea-overview.bin(HDEO) 해수(cover=3) 셀을 육지(cover=0, h>=3.0m)로 승격한다.
// 해상교량(RFLAG_BRIDGE, 예: 인천대교, 영종대교, 광안대교) 구간은 그대로 해수(cover=3)를 유지한다.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { CHUNK_SIZE, RFLAG_BRIDGE, decodeTerrainOverview, QUANT } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OV_PATH = path.join(ROOT, 'public/data/korea-overview.bin');
const KR_DIR = path.join(ROOT, 'public/korea');

const rawOv = fs.readFileSync(OV_PATH);
const ov = decodeTerrainOverview(rawOv.buffer.slice(rawOv.byteOffset, rawOv.byteOffset + rawOv.byteLength));
const { nx, nz, x0, z0, cell } = ov;

// Count buildings and non-bridge road vertices per 2km overview cell
const bldgHits = new Uint32Array(nx * nz);
const roadHits = new Uint32Array(nx * nz);

const markCell = (arr, wx, wz) => {
  const i = Math.round((wx - x0) / cell), j = Math.round((wz - z0) / cell);
  if (i >= 0 && i < nx && j >= 0 && j < nz) arr[j * nx + i]++;
};

// 1) Scan SKRB building macro-tiles
for (const f of fs.readdirSync(KR_DIR)) {
  if (!/^m_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const [, gx, gz] = f.match(/^m_(-?\d+)_(-?\d+)\.bin$/).map(Number);
  const buf = zlib.inflateRawSync(fs.readFileSync(path.join(KR_DIR, f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = buf.readUInt32LE(4 + sl * 4), o1 = buf.readUInt32LE(8 + sl * 4);
    if (o1 <= o0 + 2) continue;
    const nb = buf.readUInt16LE(o0);
    if (nb < 3) continue; // ignore isolated 1-2 coastal pier/buoy artifacts
    const tx = (gx << 5) | (sl & 31), tz = (gz << 5) | (sl >> 5);
    const wx = tx * CHUNK_SIZE + 250, wz = tz * CHUNK_SIZE + 250;
    markCell(bldgHits, wx, wz);
  }
}

// 2) Scan SKRR road macro-tiles (non-bridge roads ONLY!)
for (const f of fs.readdirSync(KR_DIR)) {
  if (!/^r_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const [, gx, gz] = f.match(/^r_(-?\d+)_(-?\d+)\.bin$/).map(Number);
  const buf = zlib.inflateRawSync(fs.readFileSync(path.join(KR_DIR, f)));
  for (let sl = 0; sl < 1024; sl++) {
    const o0 = buf.readUInt32LE(4 + sl * 4), o1 = buf.readUInt32LE(8 + sl * 4);
    if (o1 <= o0 + 2) continue;
    const nr = buf.readUInt16LE(o0);
    let o = o0 + 2, nonBridge = 0;
    for (let k = 0; k < nr; k++) {
      const fl = buf[o + 1];
      const np = buf.readUInt16LE(o + 4);
      o += 6 + np * 4;
      if (!(fl & RFLAG_BRIDGE)) nonBridge++;
    }
    if (nonBridge < 2) continue;
    const tx = (gx << 5) | (sl & 31), tz = (gz << 5) | (sl >> 5);
    const wx = tx * CHUNK_SIZE + 250, wz = tz * CHUNK_SIZE + 250;
    markCell(roadHits, wx, wz);
  }
}

// 3) Patch underwater cells (cover === 3) that have real buildings or non-bridge roads
const out = Buffer.from(rawOv);
const len = nx * nz;
let reclaimed = 0;
for (let q = 0; q < len; q++) {
  if (ov.cover[q] !== 3) continue;
  if (bldgHits[q] > 0 || roadHits[q] >= 2) {
    // Set cover = 0 (urban/reclaimed land) and ensure height >= 3.0m
    out[20 + len * 2 + q] = 0;
    const curH = out.readInt16LE(20 + q * 2);
    const minH = Math.round(3.0 * QUANT);
    if (curH < minH) out.writeInt16LE(minH, 20 + q * 2);
    reclaimed++;
  }
}

fs.writeFileSync(OV_PATH, out);
console.log(`[reclaimed] Upgraded ${reclaimed} underwater reclaimed-land cells in korea-overview.bin to dry land (cover=0, h>=3.0m)`);
