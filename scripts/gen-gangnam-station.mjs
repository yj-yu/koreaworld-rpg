// 강남역 사거리 이즈타워 외장: 서울 강남구 강남대로 406 (역삼동 821), 강남역 11번 출구 앞, 지상 15층, 청크 높이 57.6m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_8_15.bin).
// 위성 사진에서 본 것: 서쪽 둥근 모서리 위의 흰 타원 고리와 그 살, 옥상 가운데를 채운 설비.
// 층별 높이, 창 분할, 핀, 색, 고리 높이, 야간 조명은 추정(approxFacade, approxDims).
// 지상 1층 상가는 가리지 않는다. 메리츠타워는 scripts/blender/block_meritz.py 와 scripts/gen-hero-tower-roofs.mjs 가 만든다.
// 사용: node scripts/gen-gangnam-station.mjs [출력 폴더]
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { Kit, Wall, offset, writeTower } from './lib/tower-parts.mjs';

const raw = readFileSync('public/chunks/c_8_15.bin');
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

const outDir = process.argv[2] || 'public/models/heroes';

async function buildEzTower() {
  const target = buildings.find(b => Math.abs(b.h - 57.6) < 0.2 && b.pts.length === 42);
  if (!target) throw new Error('EZ Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const ring = pts.map(([x, z]) => [x-ox, z-oz]), kit = new Kit(), H = 57.6;
  const silver = '#d3d7d8', band = '#b9c1c4', shade = '#747d82', soffit = '#596268', stone = '#a9adab';
  const glass = ['#3d5a64', '#466570', '#37525c', '#4d6d76'];
  const base = 4.65, floors = 14, storey = 3.55, top = base + floors*storey;

  ring.forEach((_, i) => {
    const w = new Wall(kit, ring, i), W = w.w;
    if (W < .3) return;
    const curve = i >= 2 && i <= 10, wing = i === 1 || i === 12;
    if (!curve && !wing) {
      // 이웃 건물을 보는 석재 면. 층 줄눈과 틀이 튀어나온 창
      w.pane(0, W, base, H-1.2, .06, stone);
      for (let f = 0; f < floors; f++) {
        const y = base + f*storey;
        w.pane(0, W, y, y+.12, .1, '#7f8583');
        if (W < 4) continue;
        const n = Math.max(1, Math.round(W/2.8));
        for (let k = 0; k < n; k++) {
          const l = k*W/n+.5, r = (k+1)*W/n-.5, lit = +((k*3 + f*5 + i) % 7 === 0);
          w.pane(l, r, y+.95, y+2.75, .12, lit ? '#425760' : glass[(k+f)%4], lit);
          w.ledge(l-.12, r+.12, y+.78, y+.95, .06, .26, '#cfd2ce', { under: soffit, top: '#dfe1dc' });
          w.ledge(l-.12, r+.12, y+2.75, y+2.9, .06, .2, '#8c9290', { under: soffit });
        }
      }
      return;
    }
    // 둥근 모서리와 양쪽 날개: 물린 유리, 층마다 튀어나온 띠, 가는 세로 살
    w.pane(0, W, base, H-1.2, .06, '#33474f');
    const n = Math.max(1, Math.round(W/(wing ? 1.9 : 1.2)));
    for (let f = 0; f < floors; f++) {
      const y = base + f*storey, proud = wing ? .34 : .48;
      w.pane(0, W, y+.75, y+storey, .1, glass[(f*3 + (curve ? 1 : i)) % 4]);
      for (let k = 0; k < n; k++) if ((k*7 + f*5 + i*3) % 13 < 3) w.pane(k*W/n+.08, (k+1)*W/n-.08, y+.95, y+storey-.15, .16, '#4c646c', 1);
      w.ledge(0, W, y, y+.75, .06, proud, f ? band : silver, { under: soffit, top: '#8d979b' });
    }
    for (let k = 0; k < n; k++) w.fin(k*W/n+.05, .09, base+.75, top, .1, .3, '#4b565b', '#333c40');
    // 큰 세로 핀이 날개와 곡면을 나눈다
    if (wing) for (const t of [.35, W-.35]) w.fin(t, .7, base, H-1.2, .06, .7, silver, shade);
    w.ledge(0, W, top, H-1.2, .06, .5, '#6a767b', { under: soffit });
    w.pane(0, W, top+.55, top+.72, .56, '#dfe6e6', 1);
    // 저층부 위 처마
    w.ledge(0, W, base, base+.3, .06, 1.25, silver, { under: '#8f9799', top: '#9aa2a4' });
  });

  // 옥상: 난간, 서쪽 둥근 모서리의 타원 고리, 설비
  kit.parapet(ring, H-1.2, H+1.35, .3, .3, silver, '#969e9f');
  kit.deck(ring, H+.06, '#7c827d');
  const axis = [.92, .39], c = [-4.6, -1.7], n = 20, y = H + 5.2;
  const o = kit.drum(...c, 6.7, 4.7, axis, n, y, y+1.1, '#e3e5e1'), q = kit.drum(...c, 5.5, 3.6, axis, n, y, y+1.1, '#b5bbb9', true);
  kit.band(q, o, y+1.1, '#eceeea');
  for (let k = 0; k < n; k++) {
    const j = (k+1)%n;
    kit.face([[o[k][0],y,o[k][1]], [o[j][0],y,o[j][1]], [q[j][0],y,q[j][1]], [q[k][0],y,q[k][1]]], [0, -1, 0], '#8d9695');
    if (k%2 === 0) kit.box((o[k][0]+q[k][0])/2, (o[k][1]+q[k][1])/2, axis, .36, .36, H, y, '#c3c8c6', { top: null });
  }
  for (const t of [-.55, 0, .55]) {
    const at = s => { const a = t*5.5, b = s*3.6*Math.sqrt(1-t*t); return [c[0]+a*axis[0]-b*axis[1], c[1]+a*axis[1]+b*axis[0]]; };
    kit.bar(at(-1), at(1), .28, y+.3, y+.8, '#cfd3d0', '#8d9695');
  }
  // 게임이 만드는 옥탑 상자(9.3 m 정사각)는 기계실 안에 들어간다
  kit.box(.3, -1, [1, 0], 10.4, 10.4, H, H+3.5, '#a2a9a6', { top: '#838b87' });
  for (const [x, z, s] of [[3, -3.4, 3.4], [3, .8, 3.4]]) kit.unit(x, z, [1, 0], s, 3, H+3.5, 1.5);
  for (const [x, z] of [[7.6, -5.5], [8.4, 0], [8.6, 5]]) kit.unit(x, z, axis, 3, 2.6, H+.06, 1.7);
  await writeTower(kit, { names: ['EzTower_panel', 'EzTower_glow'], emissive: [.62, .56, .46], rough: [.44, .36], metal: [.18, .08], out: outDir + '/ez-tower.glb' });
}

await buildEzTower();
