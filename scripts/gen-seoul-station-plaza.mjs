// 서울역 광장 맞은편 주요 건물 외장 (서울스퀘어, 연세세브란스빌딩).
// 서울스퀘어: 서울 중구 한강대로 416 (남대문로5가 541), 지상 23층, 청크 높이 81.9m, 101m 폭 적갈색 벽돌 슬래브와 야간 미디어 파사드.
// 연세세브란스빌딩: 서울 중구 통일로 10 (남대문로5가 84-11), 지상 24층, 청크 높이 105.0m, 둥근 청색 커튼월과 은색 측면 띠.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-1_2.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk } from '../src/chunk-decode.js';
import { decodeSurfaceTile, sampleTri } from '../src/streamer.js';

const raw = readFileSync('public/chunks/c_-1_2.bin');
const { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));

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

// 서울스퀘어의 서쪽 보도는 앵커보다 6~9m 낮고 남쪽으로 기운다.
// Sample both sides of the northwest corner on the same triangles as the player.
function squareGrade([south, north, east]) {
  const id = 'seoul-square';
  const { yOff } = JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(a => a.id === id);
  const base = JSON.parse(readFileSync('public/data/world-static.json')).landmarkDemY[id] + yOff;
  const tile = decodeSurfaceTile(Uint8Array.from(readFileSync('public/chunks/height_-1_1.bin')).buffer);
  const { heights, n, x0, z0, cell, cover } = tile;
  function samples(a, b, count) {
    const dx = b[0] - a[0], dz = b[1] - a[1], k = .055 / Math.hypot(dx, dz);
    return Array.from({ length: count+1 }, (_, i) => sampleTri(heights, n, n, x0, z0, cell,
      a[0] + dx * i/count - dz*k, a[1] + dz * i/count + dx*k, cover) - base);
  }
  return [samples(north, south, 50), samples(east, north, 19)];
}

function exterior(id, height, count, script) {
  const matches = buildings.filter(b => Math.abs(b.h - height) < 0.2 && b.pts.length === count * 2);
  if (matches.length !== 1) throw new Error(id + ' footprint changed');
  const { pts, ox, oz } = getRing(matches[0]);
  const outline = pts.map(([x, z]) => [x - ox, z - oz]);
  execFileSync('blender', ['-b', '-t', '1', '--python-exit-code', '1',
    '-P', 'scripts/blender/' + script, '--', JSON.stringify(outline),
    ...(id === 'Seoul Square' ? [JSON.stringify(squareGrade(pts))] : [])], { stdio: 'inherit' });
}

if (!process.argv.includes('--severance-only')) exterior('Seoul Square', 81.9, 37, 'station_square.py');
if (!process.argv.includes('--square-only')) exterior('Yonsei Severance', 105, 16, 'station_severance.py');
