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
      prim.setAttribute(k, k === 'COLOR_0' ? attr(Uint8Array.from(a, c => Math.round(c * 255))).setNormalized(true) : attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const result = watermarkGlbBuffer(await new NodeIO().writeBinary(doc), outPath.slice('public/'.length));
  if (check) assert.ok(readFileSync(outPath).equals(result.buffer), 'rebuild ' + outPath);
  else writeFileSync(outPath, result.buffer);
}

// 스타시티영존 (아차산로 272, 건대입구역 5번 출구 연결 쇼핑몰, 청크 높이 60.0m)
// 위성 사진(Esri World Imagery, 눈으로만 대조)에서 확인한 것: 남쪽 끝 벽의 층마다 짝지은 작은 창, 밝은 석재 외벽,
// 네모 구멍이 줄지은 넓은 크림색 옥상 테두리, 초록 방수 옥상과 화단, 흰 실외기.
// 추정: 긴 두 면의 창 간격, 저층 유리와 출입 차양, 층고. 사진의 기울기로 보면 실제 높이는 60m보다 낮아 보이지만 청크 높이를 따른다.
async function buildStarCityYoungZone() {
  const buildings = loadBuildings('public/chunks/c_16_5.bin');
  const target = buildings.find(b => Math.abs(b.h - 60.0) < 0.2 && b.pts.length === 16);
  if (!target) throw new Error('Star City Young Zone footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const cream = '#ddd5c4', stone = '#c9bfae', stoneB = '#b9ae9d', sill = '#e6e0d2', shade = '#8d8578';
  const metal = '#59636b', dark = '#2a323a', pierDark = '#4a4c4e';
  const glass = ['#35525f', '#3f5f6c', '#2d4754', '#4a6a75'];
  // 낮에는 어두운 유리로 보이고 밤에만 재질의 발광색으로 켜진다.
  const lampGlass = ['#4d6670', '#5b7078', '#435a65'];
  const base = 4.65, podiumTop = 14.5, stride = 3.9, floors = 11, roofY = 60, crown = podiumTop + floors * stride;

  const wallOf = ([ax, az], [bx, bz]) => {
    const w = Math.hypot(bx - ax, bz - az), u = (bx - ax) / w, v = (bz - az) / w;
    const pt = (a, y, d) => [ax - ox + u * a + v * d, y, az - oz + v * a - u * d];
    const put = (q, n, hex, lit) => buckets[lit].push([q, n, new Color(hex).toArray()]);
    const out = [v, 0, -u], along = [u, 0, v];
    const neg = n => n.map(c => -c);
    const f = {
      w, pt,
      rect(l, r, b, t, d, hex, lit = 0) {
        if (l < r && b < t) put([pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], out, hex, lit);
      },
      back(l, r, b, t, d, hex) { put([pt(r, b, d), pt(r, t, d), pt(l, t, d), pt(l, b, d)], neg(out), hex, 0); },
      // 위나 아래를 보는 수평면. d < e.
      flat(l, r, y, d, e, up, hex, lit = 0) {
        const q = [pt(l, y, d), pt(r, y, d), pt(r, y, e), pt(l, y, e)];
        put(up ? q : q.reverse(), [0, up ? 1 : -1, 0], hex, lit);
      },
      cheek(a, b, t, d, e, sign, hex) {
        const q = [pt(a, b, d), pt(a, b, e), pt(a, t, e), pt(a, t, d)];
        put(sign < 0 ? q.reverse() : q, sign < 0 ? neg(along) : along, hex, 0);
      },
      band(l, r, b, t, d, e, hex, under = shade) {
        f.rect(l, r, b, t, e, hex); f.flat(l, r, t, d, e, true, sill); f.flat(l, r, b, d, e, false, under);
      },
      pier(a, half, b, t, d, e, hex) {
        f.rect(a - half, a + half, b, t, e, hex); f.cheek(a - half, b, t, d, e, -1, stoneB); f.cheek(a + half, b, t, d, e, 1, stoneB);
      },
      box(l, r, b, t, d, e, hex, top = hex) {
        f.rect(l, r, b, t, e, hex); f.back(l, r, b, t, d, hex); f.flat(l, r, t, d, e, true, top);
        f.cheek(l, b, t, d, e, -1, hex); f.cheek(r, b, t, d, e, 1, hex);
      },
    };
    return f;
  };

  let deck = null;
  for (let i = 0; i < pts.length; i++) {
    const f = wallOf(pts[i], pts[(i + 1) % pts.length]), { w } = f;
    if (w < 0.5) continue;
    const L = -0.06, R = w + 0.06;
    f.rect(L, R, base, podiumTop, 0.1, dark);
    f.rect(L, R, podiumTop, crown, 0.1, glass[0]);
    if (w > 100) {
      deck ||= f;
      const bays = Math.round(w / 6.1), bw = w / bays;
      // 두 층 유리 상점: 층 띠, 칸 기둥, 얇은 유리살과 칸마다 다른 진열창.
      f.band(L, R, base, base + 0.55, 0.05, 0.5, metal, '#6d6a62');
      f.band(L, R, 9.2, 9.95, 0.1, 0.36, cream);
      f.band(L, R, podiumTop - 0.75, podiumTop + 0.35, 0.1, 0.62, cream);
      for (let k = 0; k < bays; k++) {
        const x = k * bw;
        for (const [j, y0, y1] of [[0, base + 0.55, 9.2], [1, 9.95, podiumTop - 0.75]]) {
          const h = (k * 7 + j * 5 + i * 3) % 9;
          f.rect(x + 0.4, x + bw - 0.4, y0 + 0.12, y1 - 0.85, 0.13, h < 5 ? lampGlass[h % 3] : glass[h % 4], h < 5 ? 1 : 0);
          f.rect(x + 0.4, x + bw - 0.4, y1 - 0.72, y1 - 0.1, 0.13, glass[(h + 1) % 4]);
          for (const m of [0.36, 0.64]) f.rect(x + bw * m - 0.05, x + bw * m + 0.05, y0, y1, 0.17, metal);
        }
        // 본체 창: 칸마다 두 짝, 층 띠 사이로 깊이 20cm.
        f.pier(x + bw / 2, 0.42, podiumTop + 0.35, crown, 0.1, 0.27, stone);
        for (const m of [0.27, 0.73]) f.rect(x + bw * m - 0.045, x + bw * m + 0.045, podiumTop + 0.35, crown, 0.14, metal);
        for (let j = 0; j < floors; j++) {
          const h = (k * 11 + j * 7 + i * 5 + k * j) % 17, y = podiumTop + j * stride;
          if (h < 4) {
            const l = x + (h % 2 ? 0.45 : bw / 2 + 0.42);
            f.rect(l, l + bw / 2 - 0.87, y + 1.35, y + stride - 0.4, 0.12, lampGlass[h % 3], 1);
          }
        }
      }
      for (let k = 0; k <= bays; k++) {
        const x = Math.min(w - 0.45, Math.max(0.45, k * bw)), end = k === 0 || k === bays;
        if (end) f.pier(x, 0.45, 0, podiumTop, 0, 0.55, pierDark);
        else f.pier(x, 0.3, base + 0.55, podiumTop - 0.75, 0.1, 0.42, stone);
        f.pier(x, end ? 0.62 : 0.5, podiumTop + 0.35, crown, 0.1, 0.38, cream);
      }
      for (let j = 1; j < floors; j++) f.band(L, R, podiumTop + j * stride - 0.35, podiumTop + j * stride + 1.3, 0.1, 0.32, stone);
      f.rect(L, R, podiumTop + 0.35, podiumTop + 1.3, 0.32, stone);
      f.flat(L, R, podiumTop + 1.3, 0.1, 0.32, true, sill);
      // 출입구 세 곳의 유리 차양과 테두리 (위치는 추정).
      for (const t of [0.17, 0.5, 0.83]) {
        const c = Math.round(t * bays) * bw + bw / 2, a = c - bw * 0.62, b = c + bw * 0.62;
        f.band(a, b, 4.72, 5.06, 0.1, 2.3, metal);
        f.cheek(a, 4.72, 5.06, 0.1, 2.3, -1, metal); f.cheek(b, 4.72, 5.06, 0.1, 2.3, 1, metal);
        f.flat(a + 0.2, b - 0.2, 4.71, 0.7, 2.1, false, '#c8c2b0', 1);
        for (const x of [a + 0.2, b - 0.2]) f.pier(x, 0.2, 5.06, podiumTop + 1.6, 0.1, 0.85, cream);
        f.band(a, b, podiumTop + 0.9, podiumTop + 1.6, 0.1, 0.87, cream);
      }
    } else if (w >= 14) {
      // 양 끝 벽: 돌벽에 짝지은 작은 창이 층마다 줄지어 있다.
      f.rect(L, R, podiumTop, crown, 0.3, stone);
      f.rect(L, R, base, podiumTop, 0.3, cream);
      f.flat(L, R, base, 0, 0.3, false, shade);
      f.band(L, R, podiumTop - 0.3, podiumTop + 0.35, 0.3, 0.55, cream);
      const cols = Math.round(w / 3.6), cw = w / cols;
      for (let k = 0; k < cols; k++) {
        const x = (k + 0.5) * cw;
        for (let j = 0; j < floors; j++) {
          const y = podiumTop + j * stride + 1.15, lit = (k * 5 + j * 3 + i) % 7 < 2 ? 1 : 0;
          for (const s of [-1, 1]) f.rect(x + s * 0.46 - 0.4, x + s * 0.46 + 0.4, y, y + 1.6, 0.34, lit ? lampGlass[(k + j) % 3] : glass[(k + j) % 4], lit);
          f.rect(x - 1, x + 1, y - 0.2, y - 0.06, 0.44, sill); f.flat(x - 1, x + 1, y - 0.06, 0.3, 0.44, true, sill);
        }
        for (const y of [base + 0.7, base + 5.1]) {
          f.rect(x - cw * 0.39, x + cw * 0.39, y, y + 3.4, 0.32, dark);
          for (const s of [-1, 1]) f.rect(x + s * cw * 0.19 - cw * 0.17, x + s * cw * 0.19 + cw * 0.17, y + 0.12, y + 3.28, 0.34, lampGlass[(k + 1) % 3], k % 2);
          f.band(x - cw * 0.42, x + cw * 0.42, y - 0.16, y, 0.3, 0.46, sill);
        }
      }
      for (let j = 1; j < floors; j++) f.rect(L, R, podiumTop + j * stride - 0.03, podiumTop + j * stride + 0.03, 0.31, stoneB);
      f.pier(0.4, 0.4, 0, crown, 0, 0.42, cream);
      f.pier(w - 0.4, 0.4, 0, crown, 0, 0.42, cream);
    } else {
      f.rect(L, R, base, crown, 0.3, stone);
      f.flat(L, R, base, 0, 0.3, false, shade);
    }
    // 옥상 테두리: 처마 돌림띠, 네모 구멍 줄, 폭 2.8m 덮개. 안쪽은 옥상 바닥에 닿는다.
    const top = roofY + 0.5, wide = w >= 14 ? 2.8 : 0.4;
    f.rect(L, R, crown, top, 0.34, cream);
    f.band(-0.3, w + 0.3, crown - 0.25, crown + 0.15, 0.3, 0.62, sill);
    f.band(-0.3, w + 0.3, top - 0.32, top, 0.34, 0.62, cream);
    f.flat(-0.3, w + 0.3, top, -wide, 0.62, true, cream);
    if (w >= 14) {
      f.back(0, w, roofY, top, -wide, stoneB);
      const n = Math.round(w / 3.05), sw = w / n;
      for (let k = 0; k < n; k++) {
        f.rect((k + 0.24) * sw, (k + 0.76) * sw, crown + 0.6, roofY - 0.45, 0.36, k % 5 ? dark : glass[1]);
        if (k > 0 && k < n - 1) f.flat((k + 0.3) * sw, (k + 0.7) * sw, top + 0.05, -1.9, -0.9, true, '#4b4a45');
      }
    }
  }
  // 옥상: 초록 방수면 위 화단, 낮은 채광창과 실외기. 모두 충돌면이 없으므로 낮게 둔다.
  const f = deck, W = f.w;
  f.flat(3, W - 3.2, roofY + 0.1, -19, -2.8, true, '#5f8f74');
  for (const [a, b, d, e] of [[8, 40, -7.4, -4.4], [46, 70, -7.4, -4.4], [98, 134, -7.4, -4.4]]) {
    f.box(a, b, roofY, roofY + 0.45, d, e, stoneB, '#56683c');
    for (let x = a + 1.5; x < b - 2; x += 7) f.box(x, x + 4, roofY + 0.45, roofY + 1.05, d + 0.6, e - 0.6, '#4a5c34', '#657a45');
  }
  for (const [a, b] of [[84, 128]]) {
    f.box(a, b, roofY, roofY + 0.7, -13.4, -10.6, metal, '#5d8189');
    for (let x = a + 2; x < b; x += 8) f.flat(x - 0.08, x + 0.08, roofY + 0.75, -13.4, -10.6, true, sill);
  }
  for (let x = 58; x < 80; x += 5) {
    f.box(x, x + 2.4, roofY, roofY + 1.5, -14.4, -12.2, '#d8dad6', '#eceee9');
    f.flat(x + 0.4, x + 2, roofY + 1.55, -14.1, -12.5, true, metal);
  }
  await exportBuckets(buckets, ['StarCity_panel', 'StarCity_glow'], [0.72, 0.66, 0.56], 'public/models/heroes/starcity-youngzone.glb');
  console.log(check ? 'Checked' : 'Generated', 'public/models/heroes/starcity-youngzone.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

const check = process.argv.includes('--check');
// --youngzone: 이웃 두 건물은 두고 스타시티영존만 다시 만든다.
for (const file of process.argv.includes('--youngzone') ? [] : ['gen-classic-500','gen-lotte-star-city']) {
  execFileSync(process.execPath, ['scripts/' + file + '.mjs', check ? '--check' : '--write'], { stdio: 'inherit' });
}
await buildStarCityYoungZone();
