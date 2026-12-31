// 종각역 6번 출구와 광화문역 5번 출구의 기존 건물에 덧대는 외장.
// 높이와 평면은 서울 청크, 외장 색과 분할, 층 간격, 실내 점등은 추정치다.
// 사진은 형태 대조용이며 결과물에는 이미지나 로고를 넣지 않는다.
// https://drawingoffice.co.kr/building/123 (stepped corner, blue returns and twin peaks)
// https://commons.wikimedia.org/wiki/File:Jong_gak_st.JPG
// https://data.si.re.kr/photo/06w08206dc10000 (영풍빌딩 남동쪽 석재와 창틀)
// https://commons.wikimedia.org/wiki/Category:Dong-a_Media_Center
// https://commons.wikimedia.org/wiki/File:Cheonggyecheon_evening_2.jpg
// https://ko.wikipedia.org/wiki/동아미디어센터 (5~20층의 여덟 가지 색유리)
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);

// 모서리 양쪽 패널은 깊이마다 같은 점에서 만나게 한다. 곡면이 잘게 쪼개진
// 동아미디어센터에서 고정 길이로 연장하면 틈이 생기거나 겹쳐서 깜빡인다.
async function facade(id, chunk, height, count, decorate, emissive) {
  const { buildings } = decodeChunk(readFileSync('public/chunks/c_' + chunk + '.bin'));
  const matches = buildings.filter(b => b.h === height && b.pts.length === 2 * count);
  if (matches.length !== 1) throw Error(id + ': expected one building footprint');
  const p = matches[0].pts;
  const points = Array.from({ length: count }, (_, i) => [p[2*i], p[2*i+1]]);
  const cx = points.reduce((a, q) => a + q[0], 0) / count;
  const cz = points.reduce((a, q) => a + q[1], 0) / count;
  const next = i => (i + 1) % count;
  if (points.reduce((s, [x, z], i) => s + x * points[next(i)][1] - z * points[next(i)][0], 0) < 0) points.reverse();
  const edges = points.map(([x, z], i) => {
    const dx = points[next(i)][0] - x, dz = points[next(i)][1] - z;
    const w = Math.hypot(dx, dz);
    return { w, nx: dz/w, nz: -dx/w };
  });
  const corners = edges.map(({nx, nz}, i) => {
    const prev = edges[(i + count - 1) % count];
    const dot = 1 + prev.nx * nx + prev.nz * nz;
    return [(nx + prev.nx) / dot, (nz + prev.nz) / dot];
  });
  const punched = id === 'youngpoong-jonggak';
  const batches = [0, 1].map(() => ({ pos: [], uv: [], normal: [], color: [], indices: [] }));
  for (const [i, {w, nx, nz}] of edges.entries()) {
    const at = (u, y, d) => {
      const j = u === w ? next(i) : i;
      let [mx, mz] = u === 0 || u === w ? corners[j] : [nx, nz];
      // 날카로운 모서리에서 깊은 띠가 0.57 m보다 멀리 나가지 않게 한다.
      const reach = d * Math.hypot(mx, mz);
      if (reach > .57) { mx *= .57/reach; mz *= .57/reach; }
      const offset = u === w ? 0 : u;
      return [points[j][0] - cx - nz * offset + d * mx, y, points[j][1] - cz + nx * offset + d * mz];
    };
    const rect = (l, r, b, t, d, hex, lit = false, finish = 'stone', rightTop = t, rightBase = b) => {
      const batch = batches[+lit], k = batch.pos.length / 3;
      const color = new Color(hex).toArray();
      for (const [u,y] of [[l,b],[l,t],[r,rightTop],[r,rightBase]]) {
        batch.pos.push(...at(u,y,d));
        batch.normal.push(nx, 0, nz);
        batch.color.push(...color);
        // Reserve half the UV range for pane coordinates, the rest for
        // the atrium, brushed metal and granite. No extra material pass.
        if (finish === 'atrium') batch.uv.push(u === l ? 156 : 184, Math.round((y-4.9)*20));
        else if (punched) batch.uv.push(finish === 'pane' ? (u === l ? 0 : 128) : finish === 'metal' ? 192 : 255, y === b ? 0 : 255);
      }
      batch.indices.push(k, k+1, k+2, k, k+2, k+3);
    };
    // 돌출된 띠와 기둥의 두께. 수평면(ledge)과 측면(jamb)은 필요한 곳에만 둔다.
    const quad = (pts, n, hex) => {
      const batch = batches[0], k = batch.pos.length / 3, color = new Color(hex).toArray();
      for (const q of pts) { batch.pos.push(...q); batch.normal.push(...n); batch.color.push(...color); }
      // Ledges and jambs trace their corners from the inner edge out.
      // Wind them toward the exposed side, keeping the vertices in place.
      batch.indices.push(k, k+2, k+1, k, k+3, k+2);
    };
    const ledge = (l, r, y, near, far, hex, up = true) => quad(
      up ? [at(l,y,near), at(r,y,near), at(r,y,far), at(l,y,far)].reverse() : [at(l,y,near), at(r,y,near), at(r,y,far), at(l,y,far)],
      [0, up ? 1 : -1, 0], hex);
    const jamb = (u, b, t, near, far, hex, end) => {
      const q = [at(u,b,near), at(u,b,far), at(u,t,far), at(u,t,near)];
      quad(end ? q.reverse() : q, end ? [-nz,0,nx] : [nz,0,-nx], hex);
    };
    // 안으로 꺾인 모서리에서는 세로틀이 옆 벽을 파고들지 않게 뺀다.
    const prev = edges[(i + count - 1) % count], inner = prev.nx*nz - prev.nz*nx < -.02;
    decorate(i, w, rect, (b,t,d,color) => rect(0,w,b,t,d,color), { nx, nz, ledge, jamb, inner });
  }
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const attr = (a, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
  for (const [lit, { pos, uv, normal, color, indices }] of batches.entries()) {
    const material = doc.createMaterial().setRoughnessFactor(0.48).setMetallicFactor(0.16);
    if (lit) material.setEmissiveFactor(emissive);
    // 1/256 m 단위의 비정규화 좌표. 청크와 맞추는 오차는 축별 2 mm 미만이다.
    const scale = 256;
    if (pos.some(v => Math.abs(v * scale) > 32767)) throw Error(id + ': position overflow');
    const primitive = doc.createPrimitive().setMaterial(material)
      .setIndices(attr(new Uint16Array(indices), 'SCALAR'))
      .setAttribute('POSITION', attr(Int16Array.from(pos, v => Math.round(v * scale))))
      .setAttribute('NORMAL', attr(Int8Array.from(normal, v => Math.round(v * 127))).setNormalized(true))
      .setAttribute('COLOR_0', attr(Uint8Array.from(color, v => Math.round(v * 255))).setNormalized(true));
    if (punched) {
      material.setName(lit ? 'JonggakLit' : 'JonggakStone').setRoughnessFactor(lit ? .34 : .72).setMetallicFactor(.015);
      primitive.setAttribute('TEXCOORD_0', attr(Uint8Array.from(uv), 'VEC2').setNormalized(true));
    }
    scene.addChild(doc.createNode(id + (lit ? '-office' : '-cladding')).setScale([1/scale, 1/scale, 1/scale])
      .setMesh(doc.createMesh().addPrimitive(primitive)));
  }
  await io.write('public/models/heroes/' + id + '.glb', doc);
  console.log(id, batches.map(b => b.indices.length / 3).join(' + '), 'triangles');
}

// 영풍빌딩. 분홍빛 석재에 사각창이 줄지어 있고 두 모서리가 계단식으로 파인다.
function youngpoong(i, w, rect, band) {
  const granite = '#876259', shade = '#59423d';
  const glass = ['#305271','#365772','#244460','#446883','#293f52'];
  const main = w > 30;
  const recess = !main && (i === 3 || i === 4 || i === 9 || i === 10);
  band(4.9, 84.8, 0.16, recess ? '#1e4167' : granite);
  band(4.9, 8.3, 0.21, '#493f40');
  band(8.3, 8.9, 0.32, '#ac7362');
  band(8.9, 9.16, 0.22, shade);
  band(81.3, 82.15, 0.27, shade);
  band(84.6, 85.5, 0.33, '#aa7865');
  // Two glazed peaks across four SW returns. Camera orientation, heights
  // and the 5 by 7 module grid are estimates. Leave the entrance clear.
  if (i >= 2 && i <= 5) {
    const high = 17.45, low = 9.35, left = i%2 ? high : low, right = i%2 ? low : high;
    rect(0,w,4.9,left,.35,'#346695',false,'atrium',right);
    rect(0,w,left-.13,left,.36,'#374552',false,'metal',right,right-.13);
  }
  if (recess) {
    for (let k = 1; k < 4; k++) rect(k*w/4-0.055, k*w/4+0.055, 9.2, 84.6, 0.24, '#77919f', false, 'metal');
    for (let f = 0; f < 19; f++) band(9.2 + f*3.8, 9.63 + f*3.8, 0.20, '#1c303f');
    return;
  }
  const bays = main ? 12 : 1;
  const pitch = (w - 2.5) / bays;
  for (let k = 0; k < bays; k++) {
    const c = 1.25 + pitch * (k + 0.5);
    rect(c-1.05, c+1.05, 5.05, 8.15, 0.24, '#354857', false, 'pane');
    rect(c-0.85, c+0.85, 7.68, 7.83, 0.28, '#a59c88', true, 'metal');
    for (let f = 0; f < 19; f++) {
      const b = 10.03 + f * 3.8;
      const hash = (i * 37 + k * 23 + f * 31 + f*k*11) % 97;
      const lit = hash < 12 && f !== 0;
      rect(c-1, c+1, b, b+2.05, 0.205, lit ? '#738391' : glass[hash % glass.length], lit, 'pane');
      // Projecting sill below the near floors on the two street elevations.
      if (i < 2 && f < 6) rect(c-1.03,c+1.03,b-.07,b+.025,.31,'#977f71',false,'metal');
    }
  }
  if (main) {
    // 창 아래 반사광과 세로 돌줄눈.
    for (let f = 0; f < 19; f++) rect(1,w-1,9.41+3.8*f,9.45+3.8*f,0.19,'#754737');
    for (let k = 0; k <= bays; k++) {
      const x = 1.25 + k*pitch;
      rect(x-0.017,x+0.017,9.16,81.3,0.24,'#744638');
    }
    for (let k = 0; k < 4; k++) band(82.6+0.44*k,82.76+0.44*k,0.26,'#856e68');
  }
}

// 동아미디어센터. 청계광장 쪽 원통과 그 뒤로 뻗은 얇은 판상 건물.
// 위성 사진(Esri World Imagery, 눈으로만 대조)의 동쪽 끝은 넓은 흰 패널과 좁은 가로창이
// 5층에서 20층까지 되풀이되고 그 위 두세 층 높이는 창 없는 밝은 패널이다. 북쪽은 매끈한
// 청회색 유리, 원통 위에는 넓은 흰 테가 있다. 색유리는 기자협회보 기사(창 979개, 16개 층,
// 층마다 한 색, 여덟 색을 가나다순으로 아래에서 위로)를 따른다. 창 폭 2.4 m는 979개에서
// 거꾸로 잰 값이다. 필름이 아직 남아 있는지, 띠의 높이와 돌출, 저층부 분할은 추정치다.
// 상가와 옥상 표지는 기존 청크에 맡긴다. 간판과 광고는 추가하지 않는다.
function donga(i, w, rect, band, { nx, nz, ledge, jamb, inner }) {
  // 노랑, 보라, 오렌지, 진빨강, 초록, 파랑, 터키블루, 핑크. 낮에는 유리 뒤에서 차분하게 비친다.
  const films = ['#7b7857','#5b5870','#7a6552','#694b52','#4a6a60','#416080','#45747d','#776577'];
  const panes = ['#33495a','#3a5264','#2d4252','#415a6b'];
  const small = w < 3.5, north = nz < -.75 && !small, east = nx > .75 && w > 4;
  const white = '#dcdedb', G = .15;
  const bays = Math.max(1, Math.round(w / 2.4)), pitch = w / bays;
  // 앞면과 위아래 두께를 함께 만든 가로띠.
  const belt = (b, t, near, d, color, soffit = '#4d585e') => {
    band(b, t, d, color); ledge(0, w, b, near, d, soffit, false); ledge(0, w, t, near, d, color);
  };
  const post = (u, half, b, t, near, d, color, sides) => {
    if (u === 0 && inner) return;
    rect(u-half, u+half, b, t, d, color);
    if (sides) { jamb(u-half, b, t, near, d, '#8d989d', false); jamb(u+half, b, t, near, d, '#8d989d', true); }
  };

  // 저층부. 두 층을 묶은 로비와 스튜디오 유리, 층마다 얇은 바닥띠, 밝은 기둥.
  belt(4.8, 5.42, G, .55, white, '#a59f92');
  band(5.42, 18.5, G, '#2b3e4b');
  for (const y of [9.75, 14.1]) belt(y, y+.42, G, .3, '#aeb9bd');
  for (let k = 0; k < bays; k++) {
    for (const [f, b] of [5.42, 10.17, 14.52].entries()) {
      const t = [9.75, 14.1, 18.5][f], tint = ['#4b6673','#56727e','#405a68'][(k*5 + f*7 + i) % 3];
      rect(k ? k*pitch+.07 : 0, k < bays-1 ? (k+1)*pitch-.07 : w, b+.95, t-.1, .2, tint);
      if ((k + 2*f + i) % 5 === 1) {
        // 안쪽 천장등 두 줄. 밤에만 켜진다.
        rect(k*pitch+.3, (k+1)*pitch-.3, t-.62, t-.5, .24, '#5f7682', true);
        rect(k*pitch+.3, (k+1)*pitch-.3, b+1.3, t-1.1, .23, tint, true);
      }
    }
    if (!small || k === 0 && i % 2) post(k*pitch, .13, 5.42, 18.5, G, .46, white, true);
  }
  belt(18.5, 19.98, G, .5, white);

  for (let f = 0; f < 16; f++) {
    const y = 20 + f * 4.52, top = east ? y + 2.55 : north ? y + 1.35 : y + 1.95;
    // 북쪽은 유리면과 거의 나란하다. 나머지는 흰 띠가 창 앞으로 나온다.
    const d = north ? .26 : .42;
    belt(y, top, G, d, north ? '#74858f' : white, north ? '#35424b' : '#59646a');
    if (!small && !north && !east) band(y + (top-y)*.5 - .02, y + (top-y)*.5 + .02, d+.012, '#a8adac');
    for (let k = 0; k < bays; k++) {
      const hash = (29*i + 43*f + 7*k + f*k*5 + i*f*11) % 83;
      const l = k*pitch, r = k < bays-1 ? (k+1)*pitch : w, lit = hash < 11;
      // 색 필름은 창 전체가 아니라 유리 뒤 한 겹이다. 반쯤은 유리색에 묻힌다.
      const color = hash % 5 < 2 && !north ? films[f % 8] : panes[hash % 4];
      if (lit) {
        rect(l, r, top, y+4.52, G, panes[(hash+1) % 4]);
        rect(l+.09, r-.09, top+.75, y+4.4, G+.05, '#4c626f', true);
      } else rect(l, r, top, y+4.52, G, color);
    }
    if (!small && !north) band(top+.62, top+.67, .23, '#7d8c94');
  }
  // 창 사이 세로틀. 흰 띠 뒤로 지나가 층마다 끊겨 보인다.
  for (let k = 0; k < bays; k++) {
    if (small && k === 0 && i % 2 === 0) continue;
    post(k*pitch, .05, 20, 92.32, G, north ? .275 : .25, north ? '#8b9ba3' : '#6f7f88', !small && !north);
  }

  // 꼭대기 두 층은 밝은 패널과 세로핀, 그 위 넓은 테.
  belt(92.32, 93.5, G, .46, white);
  band(93.5, 99.2, G, east ? '#aebabd' : '#8296a0');
  for (let y = 0; y < 3; y++) band(94.8+y*1.4, 94.94+y*1.4, .2, '#5c6d77');
  for (let k = 0; k < bays; k++) if (!small || i % 2) post(k*pitch, .06, 93.5, 99.2, G, .34, white, false);
  belt(99.2, 100.5, G, .56, '#e6e6e1');
}
if (!process.argv.includes('--donga-only')) await facade('youngpoong-jonggak', '0_-1', 88, 12, youngpoong, [0.52,0.38,0.23]);
if (!process.argv.includes('--youngpoong-only')) await facade('donga-media-center', '-1_-1', 103, 33, donga, [0.54,0.49,0.38]);
