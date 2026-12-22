// 건대입구역 스타시티 주요 거리뷰 건물 외장 (더클래식500, 롯데백화점 건대스타시티점, 스타시티영존).
// 더클래식500 두 동과 건대스타시티점의 형상, 건물 목록과 충돌면을 함께 갱신한다.
// 스타시티영존: 서울 광진구 아차산로 272 (자양동 227-342), 건대입구역 5번 출구 연결, 청크 높이 60.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_16_6.bin, c_16_5.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 스타시티영존은 1층 점포와 옥상 표지가 보이도록 기존 건물 위에 외장만 덧댄다.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

function loadBuildings(fn) {
  const raw = readFileSync(fn);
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

async function exportBuckets(buckets, names, emissive, outPath) {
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.44).setMetallicFactor(lit ? 0.08 : 0.20);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const result = watermarkGlbBuffer(await new NodeIO().writeBinary(doc), outPath.slice('public/'.length));
  if (check) assert.ok(readFileSync(outPath).equals(result.buffer), 'rebuild ' + outPath);
  else writeFileSync(outPath, result.buffer);
}

// 스타시티영존 (아차산로 272, 건대입구역 5번 출구 연결 쇼핑몰, 청크 높이 60.0m, 웜스톤 + 유리 쇼핑몰 외장)
async function buildStarCityYoungZone() {
  const buildings = loadBuildings('public/chunks/c_16_5.bin');
  const target = buildings.find(b => Math.abs(b.h - 60.0) < 0.2 && b.pts.length === 16);
  if (!target) throw new Error('Star City Young Zone footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const stoneA = '#cfc5b7', stoneB = '#bfb5a7', silver = '#d4dbe2';
  const pierDark = '#373e47';
  const glass = ['#2b546b', '#35647d', '#23475c'];

  const base = 4.65;
  const podiumTop = 14.5;
  const floors = 10;
  const stride = 3.9;
  const shaftTop = podiumTop + floors * stride; // 53.5m
  const crownTop = 57.4; // roof 60.0m (leave space for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.5) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isMajor = w >= 14.0;
    const bays = Math.max(2, Math.round(w / 6.2)), bw = w / bays;

    // 1) 저층부 아케이드 기둥(y=0..base) + 2~3층 쇼윈도 포디엄 (4.65..14.5m)
    rect(0, 0.75, 0, base, 0.25, pierDark);
    rect(w - 0.75, w, 0, base, 0.25, pierDark);
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
    rect(-0.08, w + 0.08, base, base + 0.52, 0.26, silver);
    rect(-0.08, w + 0.08, podiumTop - 0.6, podiumTop + 0.28, 0.28, stoneA);
    if (isMajor) {
      rect(0.8, w - 0.8, base + 0.12, base + 0.28, 0.29, '#f5e0b4', 1);
      rect(1.4, w - 1.4, base + 1.5, podiumTop - 1.6, 0.17, '#f0dbb2', 1);
    }

    // 2) 본체 웜스톤 + 청록 유리 리본 커튼월 (14.5..53.5m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      const pw = (k === 0 || k === bays) ? 0.62 : 0.26;
      rect(Math.max(-0.06, cx - pw), Math.min(w + 0.06, cx + pw), podiumTop, crownTop, 0.25, k % 2 ? stoneA : stoneB);
    }

    if (isMajor) {
      for (let f = 0; f < floors; f += 2) {
        const y = podiumTop + f * stride;
        rect(0.5, w - 0.5, y, y + 0.9, 0.23, f % 4 === 0 ? silver : stoneA);
        for (let k = 0; k < bays; k++) {
          const h = (k * 9 + f * 7 + i * 5) % 13;
          if (h < 3) {
            rect(k * bw + 0.34, (k + 1) * bw - 0.34, y + 1.1, y + stride * 1.75, 0.18, h === 0 ? '#dceeff' : '#f2dfb8', 1);
          }
        }
      }
      // 3) 최상층 크라운과 야간 테두리 빛 (53.5..57.4m)
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.19, '#243644');
      rect(-0.08, w + 0.08, crownTop - 0.72, crownTop, 0.28, silver);
      rect(0.6, w - 0.6, crownTop - 0.50, crownTop - 0.24, 0.31, '#cfe8ff', 1);
    } else {
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.20, stoneA);
    }
  }

  await exportBuckets(buckets, ['StarCity_panel', 'StarCity_glow'], [0.72, 0.66, 0.56], 'public/models/heroes/starcity-youngzone.glb');
  console.log(check ? 'Checked' : 'Generated', 'public/models/heroes/starcity-youngzone.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

const check = process.argv.includes('--check');
for (const file of ['gen-classic-500','gen-lotte-star-city']) {
  execFileSync(process.execPath, ['scripts/' + file + '.mjs', check ? '--check' : '--write'], { stdio: 'inherit' });
}
await buildStarCityYoungZone();
