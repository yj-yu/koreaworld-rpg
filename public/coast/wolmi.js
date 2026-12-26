// 월미문화로 84 학공연장. 제물포문화재단의 무대 정면과 양쪽 사진을 기준으로 잡았다.
// https://www.jcf.or.kr/main/space/outdoor1.jsp
// 동쪽이 객석이고 서쪽이 바다다. 항공뷰의 지붕 폭은 약 26m다.
// 게임의 동쪽 보도와 열차를 비워 두기 위해 해안 평지 쪽으로 물렸다.
import { shapes } from '../places/shapes.js';

// 객석과 무대는 수평이다. 두 끝의 돌길은 보도와 열차를 비워 두고 산책로에 닿는다.
const spans = Array.from({ length: 22 }, (_, i) => 2 * i - 18);
const front = u => -.8 - Math.max(0, -8 - u) * .4 - Math.max(0, u - 18) * 2 / 3;

export function samples({ x, z }) {
  return spans.flatMap(u => [[x + front(u), z - u], [x - 12, z - u]]);
}

// 고속 비행 중 성긴 지형에서 북쪽 세 지점이 모두 바다인 동안만 기다린다.
export function ready({ x, z, height }) {
  return [-24, -20, -16].some(dz => height(x - 12, z + dz) > .12);
}

export function build({ THREE, x, z, height }) {
  const S = shapes(THREE).move(0, 0, 0, Math.PI / 2);
  const ground = spans.map(u => Math.max(height(x + front(u), z - u), height(x - 12, z - u)) + .055);
  const y = Math.max(...ground.filter((_, i) => Math.abs(spans[i]) <= 10)), solids = [];
  const edge = spans.map((u, i) => {
    const t = Math.max(0, (Math.abs(u) - 10) / (u < 0 ? 8 : 14));
    const end = u < 0 ? ground[0] : ground[ground.length - 1];
    const h = Math.max(ground[i], y + (end - y) * t) - y;
    return { u, h, west: -18.35 + 4.25 * Math.min(1, (u / 18) ** 2), east: front(u) };
  });
  // 무대를 바라볼 때 오른쪽(북)이 u, 객석 쪽(동)이 v. 충돌면도 같은 점을 쓴다.
  function solid(path, top, bottom, floor = false, slope) {
    const pts = path.map(([u, v]) => [x + v, z - u]);
    const X = pts.map(p => p[0]), Z = pts.map(p => p[1]);
    const part = { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), pts, top: y + top };
    part.bottom = y + (bottom ?? 0);
    if (floor) part.walkableRoof = true;
    if (slope) part.rise = [-slope[0].u, y + slope[0].h, -slope[1].u, y + slope[1].h];
    solids.push(part);
  }
  function block(u, v, w, d, top, bottom, floor) {
    const a = w / 2, b = d / 2;
    solid([[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]], top, bottom, floor);
  }
  const release = templates(S, THREE);
  quay(S, solid, edge);
  stage(S, solid, block, THREE);
  audience(S, solid, block);
  roof(S, solid, THREE);
  release();
  const mesh = S.mesh(undefined, 'wolmi-hak-stage');
  mesh.position.set(x, y, z);
  mesh.geometry.deleteAttribute('uv');
  return { mesh, solids };
}

function templates(S, THREE) {
  // 같은 단면을 재사용한다. 열린 관은 연결부에 묻히는 끝면을 생략한다.
  const pipes = new Map(), box = new THREE.BoxGeometry(), sheet = new THREE.PlaneGeometry();
  // 문과 손잡이는 벽 속으로 들어가는 +u 면을 빼고, 맞은편은 반 바퀴 돌려 쓴다.
  const inset = new THREE.BoxGeometry();
  inset.setIndex(Array.from(inset.index.array).filter(i => inset.attributes.normal.getX(i) !== 1));
  const panel = new THREE.BufferGeometry(), points = new THREE.Float32BufferAttribute(12, 3);
  panel.setAttribute('position', points);
  panel.setIndex([0, 1, 2, 0, 2, 3]);
  const axis = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), d = new THREE.Vector3();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), scale = new THREE.Vector3();
  // S.geo가 즉시 좌표, 색, 법선을 복사하므로 다음 판에 같은 버퍼를 쓴다.
  S.quad = (a, b, c, d, color) => {
    points.array.set(a);
    points.array.set(b, 3);
    points.array.set(c, 6);
    points.array.set(d, 9);
    panel.computeVertexNormals();
    S.geo(panel, color);
  };
  S.box = (u, h, v, w, t, b, color, yaw = 0, hidden = null, back = 0) => {
    S.unseen = hidden;
    S.geo(back ? inset : box, color, m.makeRotationY(back < 0 ? Math.PI : yaw)
      .scale(scale.set(w, t, b)).setPosition(u, h + t / 2, v));
    S.unseen = null;
  };
  S.face = (u, h, v, w, t, yaw, uv, color) =>
    S.geo(sheet, color, m.makeRotationY(yaw).scale(scale.set(w, t, 1)).setPosition(u, h + t / 2, v), uv);
  S.bar = (a, b, r, color, sides = 4) => {
    if (!pipes.has(sides)) pipes.set(sides, new THREE.CylinderGeometry(1, 1, 1, sides, 1, true));
    d.set(...b).sub(p.set(...a));
    p.addScaledVector(d, .5);
    // 육각 관과 평균 투영 폭이 비슷하도록 사각 단면의 외접 반지름을 조절한다.
    if (sides === 4) r *= 1.06;
    scale.set(r, d.length(), r);
    S.geo(pipes.get(sides), color, m.compose(p, q.setFromUnitVectors(axis, d.normalize()), scale));
  };
  return () => {
    box.dispose(); inset.dispose(); sheet.dispose(); panel.dispose();
    for (const pipe of pipes.values()) pipe.dispose();
  };
}

const caps = (y, z, ny) => ny !== 0, bottom = (y, z, ny) => ny < 0, top = (y, z, ny) => ny > 0;
const white = '#f2f0e6', paint = '#e0e1d9', steel = '#bbc4c7', trim = '#878e91';
const teak = ['#9b6b49', '#996448', '#905d42', '#956046', '#89563d'];

// 뒤편의 둥근 조망로. 돌출부와 두 출입로 모두 물 경계 안에 둔다.
function quay(S, solid, edge) {
  const wave = [[.04, .25], [.22, .34], [.33, .55], [.32, .72], [.2, .79], [.135, .68]];
  const tiles = ['#c8bba4', '#cbbda9', '#c6b9a5', '#beb19a', '#c4b59e'];
  const floor = (p, q) => {
    const path = [[p.u, p.west], [q.u, q.west], [q.u, q.east], [p.u, p.east]];
    solid(path, Math.max(p.h, q.h), Math.min(p.h, q.h) - 3.6, true, p.h === q.h ? null : [p, q]);
  };
  // 산책로 단면을 그대로 보행면에 쓴다. 가운데 평평한 부분은 한 다각형이다.
  const center = edge.filter(p => Math.abs(p.u) <= 10);
  solid([...center.map(p => [p.u, p.west]), [10, front(10)], [-8, front(-8)], [-10, front(-10)]], 0, -3.6, true);
  // 북쪽 직선 호안의 경사도 일정할 때만 수평재를 잇는다.
  const straight = i => i > 0 && i + 1 < edge.length &&
    edge[i - 1].west === edge[i].west && edge[i].west === edge[i + 1].west &&
    Math.abs(edge[i - 1].h + edge[i + 1].h - 2 * edge[i].h) < 1e-9;
  for (let i = 0; i + 1 < edge.length; ++i) {
    const p = edge[i], q = edge[i + 1];
    if (p.u < -10 || q.u > 10) floor(p, q);
    const line = (t, h, d = 0) => [
      p.u + (q.u - p.u) * t, p.h + (q.h - p.h) * t + h, p.west + (q.west - p.west) * t + d,
    ];
    if (!straight(i)) {
      let n = 1;
      while (straight(i + n)) ++n;
      S.quad(line(0, -3.6), line(0, -.32), line(n, -.32), line(n, -3.6), '#72777a');
      S.quad(line(0, -.32), line(0, 0), line(n, 0), line(n, -.32), '#aaa99f');
      S.quad(line(0, 0), line(0, 0, .62), line(n, 0, .62), line(n, 0), '#d0ccc1');
      for (const h of [.19, .88, 1.09]) {
        const t = h === 1.09 ? .073 : .044;
        S.quad(line(0, h, .35), line(n, h, .35), line(n, h + t, .35), line(0, h + t, .35), steel);
        S.quad(line(0, h, .29), line(0, h + t, .29), line(n, h + t, .29), line(n, h, .29), steel);
        S.quad(line(0, h + t, .29), line(0, h + t, .35), line(n, h + t, .35), line(n, h + t, .29), white);
      }
    }
    S.quad(line(0, 0, .62), [p.u, p.h, -13], [q.u, q.h, -13], line(1, 0, .62), i % 2 ? '#b4afa2' : '#bab4a9');
    const tile = (s, j) => [s.u, s.h, -13 + j * (s.east + 13) / 16];
    // 가운데 평지는 1, 12, 14열이 같은 색으로 이어진다. 12열은 타일 색 공식의 i항이 5의 배수다.
    const middle = p.u >= -8 && q.u <= 10;
    const end = p.u < -8 || q.u > 10 ? q : p.u === -8 ? center.at(-1) : null;
    const color = j => i === 1 || i === edge.length - 3 || j === 1 || j === 14 ?
      '#918779' : tiles[(j * 7 + i * 3 + i * j) % tiles.length];
    // 같은 색이 이어지는 타일은 합치고 단상 안쪽에 가린 바닥을 건너뛴다.
    for (let j = 0; j < 16;) {
      const tint = color(j), start = j++;
      while (j < 16 && color(j) === tint && !(middle && (j === 12 || j === 13))) ++j;
      const width = Math.max(Math.abs(p.u), Math.abs(q.u));
      if (start >= 2 && (width <= 6 && j <= 9 || width <= 4 && j <= 10)) continue;
      const stop = start === 1 || start === 12 || start === 14 ? end : q;
      if (stop) S.quad(tile(p, start), tile(p, j), tile(stop, j), tile(stop, start), tint);
    }
    if (end) S.quad([end.u, end.h - 1, end.east], [end.u, end.h, end.east],
      [p.u, p.h, p.east], [p.u, p.h - 1, p.east], '#afa99f');
    for (const t of i === 0 ? [0, .5, 1] : [.5, 1]) {
      const [u, h, v] = line(t, 0, .32);
      S.box(u, h - .01, v, .075, 1.14, .075, steel, 0, caps);
      S.box(u, h - .02, v, .15, .12, .15, trim, 0, bottom);
    }
    for (const base of [0, .5]) for (let k = 0; k + 1 < wave.length; ++k) {
      const [t, h] = wave[k], [r, e] = wave[k + 1];
      const a = line(base + t, h, .32), b = line(base + t + .04, h - .056, .32);
      const c = line(base + r + .04, e - .056, .32), d = line(base + r, e, .32);
      S.quad(a, b, c, d, white);
      S.quad(d, c, b, a, steel);
    }
    solid([[p.u, p.west + .27], [q.u, q.west + .27], [q.u, q.west + .37], [p.u, p.west + .37]], Math.max(p.h, q.h) + 1.165, Math.min(p.h, q.h));
  }
  for (const p of [edge[0], edge[edge.length - 1]]) {
    const [a, b] = p.u > 0 ? [p.west, p.east] : [p.east, p.west];
    S.quad([p.u, p.h, a], [p.u, p.h, b], [p.u, p.h - 1, b], [p.u, p.h - 1, a], '#afa99f');
  }
}

// 양옆 통로를 막지 않는 둥근 앞무대, 무대 오른쪽과 왼쪽의 창과 문.
function stage(S, solid, block, THREE) {
  const lip = [], deck = .73, half = 7.05;
  for (let i = 0; i < 48; ++i) {
    const t = 1 - i / 23.5;
    lip.push([half * t, -4.92 - 1.23 * t * t]);
  }
  for (let i = 0; i < 35; ++i) {
    const a = -12 + i * 5.85 / 35, b = -12 + (i + 1) * 5.85 / 35;
    S.quad([half, deck, a], [-half, deck, a], [-half, deck, b], [half, deck, b], teak[i % 5]);
  }
  solid([[-half, -12], [half, -12], ...lip], deck, null, true);
  for (let i = 0; i < lip.length - 1; ++i) {
    const [u, a] = lip[i], [v, b] = lip[i + 1];
    if (v > 0) S.quad([u, deck, a], [-u, deck, a], [-v, deck, b], [v, deck, b], teak[(3 * i) % 5]);
    const p = u + .95 * (v - u), q = a + .95 * (b - a), h = deck - .042;
    S.quad([u, 0, a], [u, h, a], [p, h, q], [p, 0, q], teak[(3 * i + 2) % 5]);
    S.quad([p, 0, q], [p, h, q], [v, h, b], [v, 0, b], '#674231');
    S.quad([u, h, a], [u, deck, a], [v, deck, b], [v, h, b], '#c0a686');
  }
  S.box(0, 0, -12.18, 14.76, 5.75, .4, paint, 0, caps);
  block(0, -12.18, 14.76, .4, 5.75);
  // 뒤 산책로와 맞닿은 외벽은 무대보다 한 톤 어두운 줄눈과 기단을 둔다.
  S.box(0, .01, -12.41, 14.8, .31, .09, '#adaea9');
  for (let i = -3; i <= 3; ++i)
    S.face(i * 2.1, .32, -12.429, 2.072, 5.15, Math.PI, null, i % 2 ? '#ebeae4' : '#e8e7dd');
  S.box(0, 3.32, -12.441, 14.72, .056, .042, '#cdd0ca');
  S.box(0, 5.48, -9.18, 16.4, .78, 6.45, '#d8d5c7');
  block(0, -9.18, 16.4, 6.45, 6.26, 5.48, true);
  for (let i = -3; i <= 3; ++i) {
    S.box(i * 2.2, 5.45, -5.93, 2.185, .93 + .04 * Math.abs(i), .14, i % 2 ? white : '#eae8de', 0, top);
    S.box(i * 2.2, 6.37 + .04 * Math.abs(i), -5.93, 2.19, .04, .19, steel);
  }
  S.box(0, 6.26, -8.32, 15.9, .42, 3.4, '#505967', 0, bottom);
  for (const s of [-1, 1]) {
    S.box(s * 7.05, .01, -9.07, .04, deck - .01, 5.86, '#84543d', 0, (y, z, ny, nz) => nz < 0);
    S.box(s * 7.19, .03, -10.12, .38, 5.48, 3.8, white, 0, (y, z, ny, nz) => ny > 0 || nz < 0);
    block(s * 7.19, -10.12, .38, 3.8, 5.5);
    S.box(s * 6.988, deck, -10.36, .038, 2.08, 1.48, '#b3b0a6', 0, bottom, s);
    for (const d of [-1, 1]) {
      S.box(s * 6.959, deck, -10.36 + d * .36, .025, 2.052, .701, paint, 0, bottom, s);
      S.box(s * 6.9, 1.72, -10.36 + d * .12, .11, .05, .16, trim, 0, null, s);
    }
    // 양쪽 전면의 타공판과 환기 그릴
    const u = s * 8.25, grille = (y, z, ny, nz) => !ny && nz <= 0;
    S.box(u, 0, -5.96, 2.4, 6.42, 1.32, white, 0, bottom);
    block(u, -5.96, 2.4, 1.32, 6.42);
    for (const h of [.83, 2.34]) {
      S.face(u, h, -5.2775, 2.2, 1.18, 0, null, '#bcbcb4');
      for (let i = 0; i < 10; ++i) S.box(u, h + i * .115, -5.26, 2.2, .076, .04, paint, 0, grille);
    }
    for (let a = -2; a <= 2; ++a) for (let b = 0; b < 7; ++b)
      S.face(u + a * .34, 3.88 + .3 * b, -5.284, .078, .078, 0, null, trim);
  }
  S.box(-6.962, 3.41, -10.36, .09, .47, 1.3, trim, 0, null, -1);
  for (const v of [-10.67, -10.05]) S.face(-6.88, 3.46, v, .55, .37, Math.PI / 2, null, '#41494c');
  const light = new THREE.CircleGeometry(.112, 8);
  // 팔각형 지름과 방향을 보존하고 첫 꼭짓점에서 여섯 면만 잇는다.
  light.setIndex([1,2,3, 1,3,4, 1,4,5, 1,5,6, 1,6,7, 1,7,8]);
  for (const u of [-5.28, -2.64, 0, 2.64, 5.28]) for (const v of [-7.34, -9.06, -10.78])
    S.geo(light, '#ffefcb', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(u, 5.46, v));
  light.dispose();
  screen(S, THREE);
}

// 재단 사진의 전광판에 글자나 영상 대신 서해 낙조를 단색 면으로 그린다.
function screen(S, THREE) {
  S.box(0, 2.04, -11.9, 5.84, 3.32, .18, '#1d2427', 0, (y, z, ny, nz) => nz < 0);
  const face = (u, h, w, d, c, offset = 0) => S.face(u, h, -11.8 + offset, w, d, 0, null, c);
  const dusk = ['#2e5165', '#35627a', '#497887', '#56929e', '#689eac', '#73a9b1', '#f3bb76', '#ed9d68', '#d98974', '#b57f81', '#877d94', '#5b7891'];
  const shade = new THREE.Color();
  for (let i = 0; i < dusk.length; ++i) {
    const next = new THREE.Color(dusk[i === 5 ? 5 : Math.min(i + 1, dusk.length - 1)]);
    const count = shade.set(dusk[i]).equals(next) ? 1 : 4;
    for (let j = 0; j < count; ++j)
      face(0, 2.14 + .26 * i + .065 * j, 5.62, .26 / count, shade.set(dusk[i]).lerp(next, j / 4));
  }
  for (let i = 0; i < 17; ++i) {
    const t = (i - 8) / 8.5;
    face(.67, 3.7 + i * .043, .73 * Math.sqrt(1 - t * t), .043, '#ffdf9f', .02);
    face(.67 + .08 * Math.sin(4 * i), 3.58 - i * .077, .13 + (17 - i) * .031, .022, i % 2 ? '#edb881' : '#e89c73', .02);
  }
  for (const [u, w, h] of [[-1.86, 1.86, .29], [1.98, 1.61, .14]]) {
    S.quad([u - w / 2, 3.59, -11.76], [u + w / 2, 3.59, -11.76], [u + .19, 3.68 + h, -11.76], [u - .3, 3.72 + h, -11.76], '#384e60');
  }
}

// 굽은 무대를 따라 배치한 흰 콘크리트 등받이 없는 의자. 한가운데와 양옆은 통로다.
function audience(S, solid, block) {
  for (const s of [-1, 1]) {
    for (let row = 0; row < 2; ++row) for (let i = 0; i < 3; ++i) {
      const u = s * (2.03 + 3.18 * i), v = -3.56 + row * 1.85 - .007 * u * u;
      const yaw = Math.atan(.014 * u), c = Math.cos(yaw), d = Math.sin(yaw);
      const at = (a, b) => [u + c * a + d * b, v - d * a + c * b];
      S.box(u, 0, v, 2.3, .405, .64, white, yaw, caps);
      // 판자 사이의 8mm 틈은 목재 받침이 보인다. 양끝 단면은 줄마다 하나다.
      S.box(u, .405, v, 2.31, .052, .642, teak[2], yaw, (y, z, ny, nz) => ny !== 0 || Math.abs(nz) > .9);
      S.box(u, .405, v, 2.31, .043, .642, '#674231', yaw, (y, z, ny) => ny < 1);
      for (let j = -2; j <= 2; ++j) {
        const [p, q] = at(0, .13 * j);
        S.box(p, .405, q, 2.31, .052, .122, teak[j + 2], yaw, (y, z, ny, nz) => ny < 1 && j * nz < 1);
      }
      solid([at(-1.15, -.32), at(1.15, -.32), at(1.15, .32), at(-1.15, .32)], .457, null, true);
    }
    for (const [u, v, h] of [[9.97, -5.31, 7.22], [2.95, -1.09, 7.35]]) {
      S.bar([s * u, 0, v], [s * u, h, v], .112, white, 10);
      S.box(s * u, 0, v, .36, .1, .36, steel, 0, bottom);
      block(s * u, v, .23, .23, h);
    }
  }
}

function roof(S, solid, THREE) {
  // 4개의 장선을 따라 휘는 막과 하부 장력재. 표면의 윗면과 아랫면은 색을 달리한다.
  const rib = (i, j) => {
    const t = i / 6, f = j / 4;
    return [t * (10.2 + 2.68 * f), 6.79 + .66 * (1 - t * t) + .27 * Math.sin(f * Math.PI),
      -12.28 + f * (11.51 - 1.68 * t * t)];
  };
  const low = ([u, h, v], d) => [u, h - d, v];
  for (let j = 0; j < 4; ++j) {
    for (let i = -6; i < 6; ++i) {
      const a = rib(i, j), b = rib(i, j + 1), c = rib(i + 1, j + 1), d = rib(i + 1, j);
      S.quad(a, b, c, d, i % 2 === 0 ? white : '#e9e8db');
      S.quad(d, c, b, a, j % 2 ? '#f0deba' : '#f4e3c4');
      if (j === 3) S.bar(b, c, .086, white, 6);
      if (j > 0) S.bar(low(a, .085), low(d, .085), .067, paint);
    }
    for (const i of [-6, -4, -2, 0, 2, 4, 6]) S.bar(low(rib(i, j), .065), low(rib(i, j + 1), .065), .079, white, 6);
  }
  // 상부에서 내려와도 둥근 천막 밖 허공에 착지하지 않도록 가로와 세로를 나눈다.
  for (let i = -6; i < 6; i += 2) for (let j = 0; j < 4; j += 2) {
    const path = [[i, j], [i + 2, j], [i + 2, j + 2], [i, j + 2]];
    solid(path.map(([u, v]) => {
      const [p, , q] = rib(u, v);
      return [p, q];
    }), rib(i + 1, j + 1)[1], 6.55, true);
  }
  for (const j of [3, 4]) {
    const map = i => low(rib(i, j), .29 + .07 * Math.cos(i));
    for (let i = -5; i < 5; ++i) S.bar(map(i), map(i + 1), .051, white);
    for (const i of [-4, -2, 0, 2, 4]) {
      const [u, h, v] = map(i);
      S.bar([u, h, v], rib(i, j), .031, steel, 3);
      S.box(u, h - .18, v, 1.18, .117, .25, '#586165');
      const point = (a, b) => [u + a * .535, h - .182, v + b * .0975];
      S.quad(point(-1,-1), point(1,-1), point(1,1), point(-1,1), '#fff5d4');
    }
  }
  for (const s of [-1, 1]) {
    S.bar([s * 2.95, 6.12, -1.09], low(rib(s, 4), .06), .066, white);
    S.bar([s * 2.95, 4.16, -1.09], low(rib(s * 3, 4), .05), .072, white);
    S.bar([s * 9.97, 5.49, -5.31], rib(s * 6, 3), .085, paint);
  }
  for (let i = -4; i <= 4; ++i) S.box(1.81 * i, 6.67, -7.46, .07, 1.05 - .018 * i * i, .07, steel, 0, bottom);
  crane(S, THREE);
}

// 항공뷰의 중앙 학과 옛 정면 사진에서 읽히는 종이 접기 윤곽. 상부 높이와 경사는 추정값.
function crane(S, THREE) {
  const sheet = new THREE.BufferGeometry();
  const triangle = (a, b, c, color) => {
    sheet.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    sheet.computeVertexNormals();
    S.geo(sheet, color);
    sheet.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b], 3));
    sheet.computeVertexNormals();
    S.geo(sheet, paint);
  };
  const breast = [0, 7.61, -5.4], ridge = [0, 8.92, -7.65], tail = [0, 11.98, -11.42];
  const crown = [0, 12.95, -4.14], jaw = [0, 12.32, -4.28], beak = [0, 12.62, -2.12];
  for (const s of [-1, 1]) {
    const wing = [s * 7.27, 10.99, -7.28], tip = [s * 11.68, 9.94, -6.92];
    const root = [s * 1.75, 7.47, -8.23], neck = [s * .49, 12.41, -4.54];
    triangle(root, tail, ridge, white);
    triangle(root, ridge, breast, '#cbd4db');
    triangle(root, wing, ridge, '#d1dce2');
    triangle(ridge, wing, breast, white);
    triangle(wing, tip, breast, '#f7f7f2');
    triangle(root, neck, breast, s === 1 ? '#e8ecee' : '#f9f8f1');
    triangle(neck, crown, breast, '#e0e7e9');
    triangle(neck, crown, beak, white);
    triangle(neck, beak, jaw, '#b7c2c8');
  }
  sheet.dispose();
}
