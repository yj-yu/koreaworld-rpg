// 강남역 사거리 서편 주요 건물 외장 (아라타워, 파고다타워).
// 아라타워: 서울 서초구 서초대로77길 3 (서초동 1317-20), 강남역 9번 출구 바로 앞, 지상 20층, 청크 높이 67.0m.
// 파고다타워: 서울 서초구 강남대로 419 (서초동 1306-6), 강남역 10번 출구 북서측, 지상 19층, 청크 높이 80.2m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_8_15.bin, public/chunks/c_8_14.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 커튼월과 석재 프레임 외관)에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

function loadBuildings(chunkPath) {
  const raw = readFileSync(chunkPath);
  return decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)).buildings;
}

function signedArea(pts) {
  let a = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const x0 = pts[2 * i], z0 = pts[2 * i + 1];
    const x1 = pts[2 * ((i + 1) % n)], z1 = pts[2 * ((i + 1) % n) + 1];
    a += (x0 * z1 - x1 * z0) / 2;
  }
  return a;
}

function getRing(b) {
  const n = b.pts.length / 2;
  const pts = Array.from({ length: n }, (_, i) => [b.pts[2 * i], b.pts[2 * i + 1]]);
  if (signedArea(b.pts) < 0) pts.reverse();
  const ox = pts.reduce((s, q) => s + q[0], 0) / n;
  const oz = pts.reduce((s, q) => s + q[1], 0) / n;
  return { pts, ox, oz };
}

async function exportBuckets(buckets, names, emissive, outPath, prefix) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      for (const q of pts) {
        pos.push(...q);
        norm.push(...n);
        color.push(...c);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.35 : 0.43).setMetallicFactor(lit ? 0.08 : 0.19);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), prefix));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    execFileSync('node_modules/.bin/gltf-transform', ['meshopt', file, outPath, '--level', 'medium']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// 1. 아라타워 (강남역 9번 출구 앞, 20층, 67.0m, 짙은 청회색 커튼월 + 밝은 석재 필라스터)
async function buildAraTower() {
  const buildings = loadBuildings('public/chunks/c_8_15.bin');
  const target = buildings.find(b => Math.abs(b.h - 67.0) < 0.2 && b.pts.length === 14);
  if (!target) throw new Error('Ara Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#2e556e', '#36617c', '#284c63', '#3e6c88'];
  const stone = '#d3d0c8';
  const silver = '#cdd5dd';
  const mullion = '#24323d';

  const base = 4.8;
  const podiumTop = 12.6;
  const floors = 14;
  const stride = 3.45;
  const shaftTop = podiumTop + floors * stride; // 60.9m
  const crownTop = 64.2; // roof 67.0m (leave 2.8m for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.8) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const bays = Math.max(1, Math.round(w / 4.8));
    const bw = w / bays;

    // 1) 저층 상가 및 로비 포디엄 (4.8 ~ 12.6m)
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, '#244457');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.34), Math.min(w, cx + 0.34), base, podiumTop, 0.26, stone);
    }
    rect(-0.08, w + 0.08, podiumTop - 0.55, podiumTop + 0.2, 0.32, silver);
    if (w >= 6.0) {
      rect(0.4, w - 0.4, podiumTop - 0.4, podiumTop - 0.22, 0.34, '#f2dcb6', 1);
    }

    // 2) 본체 커튼월 + 양끝 밝은 석재 기둥 (12.6 ~ 60.9m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    if (w >= 8.0) {
      rect(-0.06, 0.85, base, crownTop, 0.28, stone);
      rect(w - 0.85, w + 0.06, base, crownTop, 0.28, stone);
    }
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.09, cx + 0.09, podiumTop, shaftTop, 0.21, mullion);
    }

    // 14개 기준층: 수평 은색 스팬드럴과 자연스러운 야간 창 불빛
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      rect(w >= 8.0 ? 0.8 : 0, w >= 8.0 ? w - 0.8 : w, y, y + 0.55, 0.23, silver);
      for (let k = 0; k < bays; k++) {
        const hash = (k * 11 + f * 13 + i * 7) % 15;
        if (hash < 4) {
          const pad = w >= 8.0 ? 0.95 : 0.2;
          const l = Math.max(pad, k * bw + 0.22);
          const r = Math.min(w - pad, (k + 1) * bw - 0.22);
          rect(l, r, y + 0.72, y + stride - 0.22, 0.18, hash === 0 ? '#dbe8f4' : '#eddcb6', 1);
        }
      }
    }

    // 3) 최상층 크라운과 야간 테두리 빛 (60.9 ~ 64.2m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.19, '#263645');
    rect(-0.08, w + 0.08, shaftTop, shaftTop + 0.5, 0.29, silver);
    rect(-0.08, w + 0.08, crownTop - 0.65, crownTop, 0.31, '#e1e7ed');
    if (w >= 6.0) {
      rect(0.3, w - 0.3, crownTop - 0.45, crownTop - 0.22, 0.33, '#dceaf7', 1);
    }
  }

  await exportBuckets(buckets, ['AraTower_panel', 'AraTower_glow'], [0.64, 0.58, 0.47], 'public/models/heroes/ara-tower.glb', 'ara-tower-');
  console.log('Generated public/models/heroes/ara-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 파고다타워 (강남역 10번 출구 북서측, 19층, 80.2m, 밝은 은색 알루미늄 패널 + 청색 유리 + 둥근 모서리)
async function buildPagodaTower() {
  const buildings = loadBuildings('public/chunks/c_8_14.bin');
  const target = buildings.find(b => Math.abs(b.h - 80.2) < 0.2 && b.pts.length === 56);
  if (!target) throw new Error('Pagoda Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#3b6a85', '#447692', '#335f78', '#4c809c'];
  const panel = '#dce2e8';
  const silver = '#c4cdd6';
  const mullion = '#2a3946';

  const base = 4.8;
  const podiumTop = 13.0;
  const floors = 16;
  const stride = 3.8;
  const shaftTop = podiumTop + floors * stride; // 73.8m
  const crownTop = 77.6; // roof 80.2m (leave 2.6m for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.45) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isMainFace = w >= 10.0;
    if (!isMainFace) {
      // 둥근 모서리 은색 필라스터 마감
      rect(-0.04, w + 0.04, base, crownTop, 0.22, panel);
      rect(-0.04, w + 0.04, podiumTop - 0.5, podiumTop + 0.2, 0.28, silver);
      rect(-0.04, w + 0.04, crownTop - 0.6, crownTop, 0.28, '#e6ecf2');
      continue;
    }

    const bays = Math.max(4, Math.round(w / 4.0));
    const bw = w / bays;

    // 1) 저층부 포디엄 (4.8 ~ 13.0m)
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, '#294c61');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.26), Math.min(w, cx + 0.26), base, podiumTop, 0.24, panel);
    }
    rect(-0.08, w + 0.08, podiumTop - 0.5, podiumTop + 0.25, 0.32, panel);
    rect(0.3, w - 0.3, podiumTop - 0.35, podiumTop - 0.18, 0.34, '#f5e1b8', 1);

    // 2) 본체 청색 유리 커튼월과 수직 알루미늄 핀 (13.0 ~ 73.8m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.06, 0.65, base, crownTop, 0.27, panel);
    rect(w - 0.65, w + 0.06, base, crownTop, 0.27, panel);
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.09, cx + 0.09, podiumTop, shaftTop, 0.21, k % 2 === 0 ? silver : mullion);
    }

    // 16개 기준층: 수평 알루미늄 스팬드럴과 활발한 야간 강의실, 오피스 불빛
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      rect(0.6, w - 0.6, y, y + 0.64, 0.24, panel);
      for (let k = 0; k < bays; k++) {
        const hash = (k * 13 + f * 7 + i * 5) % 13;
        if (hash < 4) {
          const l = Math.max(0.75, k * bw + 0.2);
          const r = Math.min(w - 0.75, (k + 1) * bw - 0.2);
          rect(l, r, y + 0.82, y + stride - 0.2, 0.18, hash === 0 ? '#e0eef8' : '#f0dfb8', 1);
        }
      }
    }

    // 3) 최상층 크라운 루버와 야간 테두리 선 (73.8 ~ 77.6m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.19, '#2a3b4a');
    rect(-0.08, w + 0.08, shaftTop, shaftTop + 0.55, 0.29, panel);
    rect(-0.08, w + 0.08, crownTop - 0.7, crownTop, 0.31, '#e6ecf2');
    rect(0.25, w - 0.25, crownTop - 0.48, crownTop - 0.24, 0.34, '#e2effa', 1);
  }

  await exportBuckets(buckets, ['PagodaTower_panel', 'PagodaTower_glow'], [0.64, 0.60, 0.50], 'public/models/heroes/pagoda-tower.glb', 'pagoda-tower-');
  console.log('Generated public/models/heroes/pagoda-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildAraTower();
await buildPagodaTower();
