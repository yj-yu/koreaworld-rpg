// 여의도역 사거리 주요 건물 외장 (에스트레뉴, The-K타워).
// 에스트레뉴: 서울 영등포구 국제금융로2길 37 (여의도동 26), 여의도역 3번 출구 앞, 지상 36층, 청크 높이 154.2m.
// The-K타워(한국교직원공제회관): 서울 영등포구 여의나루로 50 (여의도동 35-3), 여의도역 5번 출구 앞, 지상 27층, 청크 높이 120.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-10_9.bin).
// 에스트레뉴 근거: 매스스터디스 설계 설명(중앙 콘크리트 코어, 기울어진 철골 탑 두 개, 틈을 잇는 다리 32개와 발코니 정원, 14 ~ 15층 벨트 트러스),
//   위성 사진(끝 벽의 세로 네 칸 격자, 원형 헬기장, 옥상 설비). 청크 덩어리는 하나라서 틈은 벽 위 깊이로만 나타낸다.
// The-K타워 근거: 위성 사진(아래쪽 약 26 m와 꼭대기의 흰 세로 핀, 밝은 띠로 나뉜 유리 세 단, 모서리의 빈 정원, 옥상 철골 격자와 설비).
// 층별 높이, 띠 높이, 창 분할, 다리 위치, 색, 출입구, 야간 조명은 추정(approxFacade, approxDims).
// 지상 1층 상가는 가리지 않는다. 옥상 이름 글자 자리(지붕 아래 1.4 ~ 7 m)는 벽에서 0.12 m 안으로 얇게 둔다.
// 사용: node scripts/gen-yeouido-station.mjs [출력 폴더]
import { PNG } from 'pngjs';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { Kit, Wall, offset, writeTower } from './lib/tower-parts.mjs';

const raw = readFileSync('public/chunks/c_-10_9.bin');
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
const pick = (list, ...k) => list[Math.abs(k.reduce((s, v, i) => s + Math.round(v)*[7, 13, 5][i], 0)) % list.length];
const mix = (a, b, t) => a + (b-a)*t;

function site(h, corners) {
  const b = buildings.filter(b => Math.abs(b.h - h) < 0.2 && b.pts.length === corners*2);
  if (b.length !== 1) throw new Error('Footprint changed: ' + h);
  const { pts, ox, oz } = getRing(b[0]);
  return pts.map(([x, z]) => [x-ox, z-oz]);
}

// 사진에서 확인한 끝벽의 4칸 창과 가운데 두 개의 환기창, 측면의 세로 외장재.
// https://www.designboom.com/architecture/mass-studies-s-trenue/
// https://www.aurum.re.kr/Bits/BuildingDoc.aspx?mm=4&num=1838&ss=1
// 유리의 명암, 블라인드, 실내등은 추정. 층 양끝 2px는 축소 시 옆 줄이 섞이지 않게 남긴다.
function officeWindows(kit) {
  const width = 288, height = 192, image = () => new PNG({width, height});
  const day = image(), night = image();
  function rect(p, x, y, w, h, rgb) {
    for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++)
      p.data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], (j*width+i)*4);
  }
  rect(day, 0, 0, width, height, 0x283540);
  rect(night, 0, 0, width, height, 0);
  for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
    const end = row < 3, step = end ? 12 : 24, y = row*32 + 2;
    const on = ['100100','010000','001010','000010','100010','001001'][row][col] === '1';
    for (let k = 0; k < 48/step; k++) {
      const x = col*48 + k*step, w = step-1, vent = end && (k === 1 || k === 2);
      const blind = (col*3 + row + k*2) % 5;
      rect(day, x, y, w, 26, 0x465a70);
      rect(day, x, y+2, w, 17, [0x8998a6,0x637d99,0x6a829d,0x637890,0x58718d][blind]);
      rect(day, x, y+3, w, 1, 0x93a8b9);
      rect(day, x, y+20, w, 6, vent ? 0x182330 : 0x586e86);
      rect(day, x, y+26, w, 1, 0x7a8c9f);
      if (vent) rect(day, x, y+20, w, 1, 0x9eacb7);
      if (!on || blind === 0) continue;
      rect(night, x+1, y+2, w-2, 17, blind === 1 ? 0x829ab5 : 0xb59973);
      rect(night, x+1, y+4, w-2, 1, 0xf7e4c8);
      rect(night, x+1, y+14+blind, w-2, 5-blind, 0x584f47);
    }
  }
  return {
    day: PNG.sync.write(day), night: PNG.sync.write(night),
    pane(w, l, r, b, t, d, count, seed, end, tint, L=l, R=r) {
      // 같은 위치에 불이 켜진 층이 일정 간격으로 반복되지 않게 한다.
      const pattern = Math.imul(seed+1, 0x9e3779b1) >>> 16;
      const u = (pattern%6)/6, v = ((Math.floor(pattern/6)%3) + (end ? 0 : 3))/6;
      const a = v+2/height, z = v+30/height, e = u+count/6;
      kit.face([w.p(l,b,d), w.p(r,b,d), w.p(R,t,d), w.p(L,t,d)], w.n, tint, 1,
        [[u,z], [e,z], [e,a], [u,a]]);
    }
  };
}

// 1. 에스트레뉴: 코어와 기울어진 두 탑, 그 사이 틈의 다리와 정원
async function buildSTrenue() {
  const ring = site(154.2, 4), kit = new Kit(), H = 154.2;
  const glazing = officeWindows(kit);
  const frame = '#9ba8b3', rib = '#c6cdd4', shade = '#616d7b', soffit = '#58625f';
  const glass = ['#dae4ec', '#cdd7e1', '#e3e9f0', '#e2e7ea', '#d4dee9'];
  const gapDark = '#151d28', garden = ['#4f6b43', '#5d7a4a', '#456040'];
  const base = 4.65, first = 13.5, storey = 4.1, floors = 32, name = H - 7.2;
  // 양 날개와 코어 사이가 벨트 트러스에서 가장 좁다.
  // 아래 왼쪽, 아래 오른쪽, 위 왼쪽, 위 오른쪽 순서. 0은 남서쪽 끝이다.
  const join = first+10*storey;
  const TOWERS = [[0, .335, 0, .285], [.395, .60, .395, .60], [.645, 1, .715, 1]];

  for (let i = 0; i < 4; i++) {
    const w = new Wall(kit, ring, i), W = w.w, long = W > 40;
    const westFirst = ring[i][0] < ring[(i+1)%4][0];
    const parts = (long ? TOWERS : [[0, 1, 0, 1]]).map(q => long && !westFirst ? [1-q[1], 1-q[0], 1-q[3], 1-q[2]] : q)
      .map(q => q.map(v => v*W)).sort((a, b) => a[0]-b[0]);
    const edge = (q, y) => {
      const t = (y-first)/(H-first);
      const pinch = Math.max(0, y < join ? (y-first)/(join-first) : (name-y)/(name-join));
      let l = mix(q[0], q[2], t), r = mix(q[1], q[3], t);
      if (long && q === parts[0]) r = mix(r, parts[1][0]-1.25, pinch);
      if (long && q === parts[2]) l = mix(l, parts[1][1]+1.25, pinch);
      return [l, r];
    };

    // 저층부 두 층: 기둥 뒤로 물린 유리와 얇은 처마
    w.pane(0, W, base, first, .06, '#223138');
    const cols = Math.round(W/5.2);
    for (let k = 0; k < cols; k++) {
      const l = k*W/cols, r = (k+1)*W/cols;
      glazing.pane(w, l+.45, r-.45, base+.5, 8.6, .13, 1, k+i, true, '#a9b8c5');
      glazing.pane(w, l+.45, r-.45, 9.2, first-.9, .14, 1, k+i+2, true, '#c0cfdc');
    }
    for (let k = 0; k <= cols; k++) w.fin(Math.min(W-.3, Math.max(.3, k*W/cols)), .6, base, first-.55, .06, .5, rib, shade);
    w.ledge(0, W, 8.6, 9.15, .06, .34, frame, { under: soffit });
    w.ledge(0, W, first-.55, first+.25, .06, .95, '#d0d5d0', { under: '#4b5553', top: '#a9b1ad' });
    if (long) w.ledge(W/2-9, W/2+9, base+.05, base+.4, .06, 2.4, '#46504f', { under: '#8f9793', top: '#59625f', ends: '#46504f' });

    if (long) w.pane(0, W, first, H-.9, .05, gapDark);
    parts.forEach((q, s) => {
      const core = long && s === 1, n = long ? (core ? 1 : 5) : 4;
      const d = core ? .2 : .5;
      for (let f = 0; f < floors + 2; f++) {
        const y = first + f*storey, top = Math.min(y+storey, H-1.3), belt = f === 9 || f === 10;
        const [l, r] = edge(q, y), [L, R] = edge(q, top);
        if (y >= H-1.4) break;
        // 끝벽에는 네 조씩, 양쪽 날개에는 다섯 조씩 세로 골조 안쪽에 유리를 넣는다.
        if (core) w.pane(l, r, y, top, .08, '#515b66', 0, L, R);
        else glazing.pane(w, l, r, y, top, .08, n, f+37*i+149*s, !long, pick(glass, f, s, i), L, R);
        w.pane(l, r, y, y+.11, .115, core ? '#69747d' : '#384450');
        if (long && !core && belt) for (let k = 0; k < n; k++) {
          const up = (k+f) % 2, a = mix(l, r, (k+up)/n), b = mix(L, R, (k+1-up)/n);
          kit.face([w.p(a-.36, y, .2), w.p(a+.36, y, .2), w.p(b+.36, top, .2), w.p(b-.36, top, .2)], w.n, '#c2c9cf');
        }
      }
      // 유리와 골조에 같은 꺾임점을 써서 층마다 칸 수가 유지된다.
      const levels = long && !core ? [first+.25, join, name, H-1] : [first+.25, name, H-1];
      for (let j = 1; j < levels.length; j++) {
        const from = levels[j-1], to = levels[j], [a,b] = edge(q,from), [A,B] = edge(q,to);
        for (let k = 0; k <= n; k++) {
          const e = k === 0 ? .36 : k === n ? -.36 : 0;
          const x = mix(a,b,k/n)+e, X = mix(A,B,k/n)+e;
          const width = k%n ? (long ? 1.12 : .88) : .72;
          if (from < name) w.fin(x, width, from, to, .08, d, rib, shade, X);
          else w.pane(x-width/2, x+width/2, from, to, .12, rib, 0, X-width/2, X+width/2);
        }
      }
      const [l, r] = edge(q, first);
      if (core) for (let k = 1; k < 36; k++) {
        const x = mix(l, r, k/36);
        w.pane(x-.04, x+.04, first, name, .13, '#858f98');
      }
    });
    // 틈을 잇는 다리와 양쪽 발코니 정원. 한 면에 열여섯 곳
    if (long) for (let g = 0; g < 2; g++) for (let k = 0; k < 8; k++) {
      const f = 1 + k*4 + (g ? 2 : 0) + (k%2), y = first + Math.min(f, floors-1)*storey;
      const a = edge(parts[g], y)[1]+.05, b = edge(parts[g+1], y)[0]-.05;
      if (y > name-3 || b-a < .8) throw Error('Check S-Trenue bridge clearance');
      w.ledge(a, b, y-.25, y+.3, .05, .42, '#cfd4cf', { under: soffit, top: '#8b948f' });
      w.pane(a, b, y+.3, y+1.25, .4, '#39556b');
      w.pane(a, b, y+1.2, y+1.29, .42, '#94a6b2');
      w.pane(a, mix(a, b, .45), y+1.25, y+1.9+(k%3)*.4, .3, pick(garden, k, g, i), 0, a+.3, mix(a, b, .3));
      w.pane(mix(a, b, .7), b, y+1.25, y+1.75, .3, pick(garden, k+1, g, i));
      if (k%2) glazing.pane(w, a+.2, b-.2, y+2.1, y+3.3, .14, 1, k+g, true, '#828e99');
    }
  }

  // 옥상: 원형 헬기장, 북동쪽 설비, 끝이 갈라진 벽체
  const mid = (p, q) => [(p[0]+q[0])/2, (p[1]+q[1])/2];
  const ends = ring.map((p, i) => [p, ring[(i+1)%4]]).filter(([p, q]) => Math.hypot(p[0]-q[0], p[1]-q[1]) < 40).map(([p, q]) => mid(p, q));
  const [sw, ne] = ends.sort((p, q) => p[0]-q[0]), l = Math.hypot(ne[0]-sw[0], ne[1]-sw[1]), ax = [(ne[0]-sw[0])/l, (ne[1]-sw[1])/l];
  const at = (u, v) => [u*ax[0]-v*ax[1], u*ax[1]+v*ax[0]];
  kit.parapet(ring, H-1.3, H+1.1, .32, .3, '#c9cfca', '#8f9995');
  kit.deck(offset(ring, -.3), H+.05, '#7f8a84');
  const pad = kit.drum(0, 0, 9.85, 9.85, ax, 24, H, H+3.6, '#a8b1ac');
  kit.deck(pad, H+3.6, '#8d9791');
  const lip = kit.drum(0, 0, 10.3, 10.3, ax, 24, H+3.1, H+3.75, '#ccd2cd');
  kit.band(pad, lip, H+3.75, '#ccd2cd');
  kit.helipad(0, 0, ax, H+3.66, 7.2);
  for (const [u, v, w, e, h, hex] of [[17, -4.5, 9, 8, 4.8, '#a2aba6'], [17.5, 5.5, 7, 6, 3.4, '#98a29d'], [28, 0, 8, 15, 5.6, '#b2bab5'], [-19, 0, 10, 14, 3.6, '#a2aba6']])
    kit.box(...at(u, v), ax, w, e, H, H+h, hex, { top: '#8b958f' });
  for (const [u, v] of [[28, -4], [28, 3.5]]) kit.unit(...at(u, v), ax, 5, 5, H+5.6, 1.6);
  for (const [u, v] of [[-29, -5], [-29, 1], [-29, 7]]) kit.unit(...at(u, v), ax, 5, 4.4, H+.05, 1.9);
  for (const v of [-9.2, 9.2]) kit.box(...at(33, v), ax, 7, .5, H, H+4.4, '#c2c9c4');
  await writeTower(kit, { names: ['STrenue_panel', 'STrenue_glow'], glazing, emissive: [.65, .64, .62], out: outDir + '/s-trenue.glb' });
}

// 2. The-K타워: 세로 핀 기단, 띠로 나뉜 유리 세 단, 모서리 정원, 옥상 철골 격자
async function buildTheKTower() {
  const ring = site(120, 6), kit = new Kit(), H = 120;
  const fin = '#d9d8d0', finShade = '#8e918c', band = '#dedcd3', line = '#8fa09f', soffit = '#69716f';
  const glass = ['#49636a', '#526d73', '#43595f', '#5a757a'], deep = '#1d2a2e', green = ['#55713f', '#647f4c'];
  const base = 4.65, plinth = 25.8, crown = 112, cut = [43.4, 77.8, crown], storey = 4.1;

  ring.forEach((p, i) => {
    const w = new Wall(kit, ring, i), W = w.w, major = W > 16;
    const n = Math.max(2, Math.round(W/1.95)), bays = Math.max(2, Math.round(W/4.7));

    // 기단: 여섯 층 높이의 흰 세로 핀 뒤로 물린 유리
    w.pane(0, W, base, plinth, .06, '#2a3b41');
    for (let f = 0; f < 5; f++) {
      const y = base + .35 + f*4.15;
      w.pane(0, W, y+3.35, y+4.1, .2, '#66777a');
      if (major) for (let k = 0; k < bays; k++) if ((k*5 + f*7 + i) % 9 < 2) w.pane(k*W/bays+.3, (k+1)*W/bays-.3, y+.6, y+3.1, .14, '#41565c', 1);
    }
    for (let k = 0; k <= n; k += major && W < 40 ? 2 : 1) w.fin(Math.min(W-.25, Math.max(.25, k*W/n)), .5, base, plinth, .06, .95, fin, finShade);
    w.ledge(0, W, plinth, plinth+.9, .06, 1.05, band, { under: soffit, top: '#aeb0a9' });
    if (W > 40) w.ledge(W/2-8, W/2+8, base+.05, base+.45, .06, 2.6, '#4b5654', { under: '#a5aaa6', top: '#5d6765', ends: '#4b5654' });

    // 유리 세 단. 층 줄, 가는 세로 살, 켜지는 방
    let from = plinth + .9;
    cut.forEach((to, s) => {
      const rows = Math.round((to-from-.5)/storey), dy = (to-from)/rows;
      w.pane(0, W, from, to, .08, glass[s]);
      for (let f = 0; f < rows; f++) {
        const y = from + f*dy;
        w.ledge(0, W, y, y+.6, .08, .22, line, { under: '#4a5a5c' });
        if (major) for (let k = 0; k < bays; k++) {
          const v = (k*11 + f*13 + i*7 + s*3) % 19;
          if (v < 3) w.pane(k*W/bays+.2, (k+1)*W/bays-.2, y+.75, y+dy-.2, .15, '#506a70', 1);
          else if (v < 6) w.pane(k*W/bays+.2, (k+1)*W/bays-.2, y+.75, y+dy-.2, .14, glass[(s+v)%4]);
        }
      }
      for (let k = 1; k < bays; k++) w.fin(k*W/bays, .12, from, to, .08, .26, '#b9c3c0', '#66787a');
      // 단 끝의 빈 정원: 서쪽 모서리는 위 네 층, 반대쪽은 가운데 세 층
      if (W > 40) for (const [t, r, lo, hi] of [[W*.8, W-.5, to-dy*4, to-.3], [.5, W*.17, from+dy, from+dy*3.6]]) {
        const [a, b] = i === 1 || W < 45 ? [t, r] : [W-r, W-t];
        w.pane(a, b, lo, hi, .3, deep);
        w.side(a, 1, lo, hi, .3, .62, '#c6c8c0');
        w.side(b, -1, lo, hi, .3, .62, '#c6c8c0');
        w.pane(a-.35, a, lo-.4, hi+.35, .62, band);
        w.pane(b, b+.35, lo-.4, hi+.35, .62, band);
        w.ledge(a, b, lo-.4, lo, .3, .62, band, { under: soffit, top: '#9c9f98' });
        w.pane(a, b, lo, lo+1.1, .55, '#7f9594');
        for (let k = 0; k < 4; k++) {
          const c = mix(a, b, (k+.5)/4), h = 1.9 + (k*7+s*3)%4*.6;
          w.pane(c-.9, c+.9, lo+1.1, lo+h, .5, green[(k+s)%2], 0, c-.45, c+.45);
        }
      }
      if (s < 2) w.ledge(0, W, to-.35, to+.75, .08, .75, band, { under: soffit, top: '#aeb0a9' });
      from = to + (s < 2 ? .75 : 0);
    });

    // 왕관: 이름 글자 뒤는 얇게, 양 끝은 깊은 핀
    w.ledge(0, W, crown-.35, crown+.5, .08, .75, band, { under: soffit, top: '#aeb0a9' });
    w.pane(0, W, crown+.5, H-1.2, .07, '#4d5f62');
    for (let k = 0; k <= n; k += major ? 2 : 1) {
      const t = Math.min(W-.25, Math.max(.25, k*W/n));
      if (t < W*.14 || t > W*.86) w.fin(t, .5, crown+.5, H-1.2, .07, .75, fin, finShade);
      else w.pane(t-.25, t+.25, crown+.5, H-1.2, .1, '#aeb2ab');
    }
  });

  // 옥상: 난간 높이로 덮인 철골 격자, 가운데 열린 자리의 냉각탑과 기계실
  kit.parapet(ring, H-1.2, H+1.5, .4, .35, band, '#9a9f99');
  kit.deck(offset(ring, -.35), H+.05, '#59645f');
  const [a, b] = [ring[1], ring[2]], l = Math.hypot(b[0]-a[0], b[1]-a[1]), ux = [(b[0]-a[0])/l, (b[1]-a[1])/l], uz = [-ux[1], ux[0]];
  const at = (u, v) => [u*ux[0]+v*uz[0], u*ux[1]+v*uz[1]];
  const inner = offset(ring, -.35), local = inner.map(([x, z]) => [x*ux[0]+z*ux[1], x*uz[0]+z*uz[1]]);
  const clip = (axis, c) => {
    const hit = [];
    local.forEach((p, i) => {
      const q = local[(i+1)%6], o = 1-axis;
      if ((p[axis]-c)*(q[axis]-c) < 0) hit.push(p[o] + (c-p[axis])/(q[axis]-p[axis])*(q[o]-p[o]));
    });
    return hit.sort((x, y) => x-y);
  };
  for (const axis of [0, 1]) {
    const lo = Math.min(...local.map(p => p[axis])), hi = Math.max(...local.map(p => p[axis])), n = Math.round((hi-lo)/5);
    for (let k = 1; k < n; k++) {
      const c = lo + (hi-lo)*k/n, h = clip(axis, c), big = k%3 === 0;
      for (let j = 0; j+1 < h.length; j += 2) {
        // 가운데 설비 자리는 비운다
        const hole = 11.5, cuts = Math.abs(c) < hole ? [[h[j], -hole], [hole, h[j+1]]] : [[h[j], h[j+1]]];
        for (const [s, e] of cuts) if (e > s) {
          const p = axis ? at(s, c) : at(c, s), q = axis ? at(e, c) : at(c, e);
          kit.bar(p, q, big ? .5 : .24, H+(big ? 1.1 : 1.3), H+1.6, big ? '#d3d5cd' : '#aab0aa');
        }
      }
    }
  }
  kit.box(...at(0, 0), ux, 23, 23, H, H+3.5, '#a7ada7', { top: '#7b857f' });
  for (const [u, v, w, d, h, hex] of [[-5, -4, 9, 11, 3.2, '#c3c8c1'], [6.5, 4, 7, 12, 2.4, '#b3b9b3']]) kit.box(...at(u, v), ux, w, d, H+3.5, H+3.5+h, hex, { top: '#dfe1da' });
  for (const [u, v] of [[6, -7], [0.8, -7], [-6, 7], [-.6, 7]]) kit.unit(...at(u, v), ux, 4.6, 4.2, H+3.5, 1.7);
  await writeTower(kit, { names: ['TheKTower_panel', 'TheKTower_glow'], emissive: [.62, .56, .48], out: outDir + '/the-k-tower.glb' });
}

await buildSTrenue();
await buildTheKTower();
