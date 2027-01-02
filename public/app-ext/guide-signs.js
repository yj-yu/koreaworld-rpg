// 번들 밖 모듈(public/app-ext): src 의 같은 이름 파일(번들 안, 작음)이 자료(JSON) 받기 J 와 의존성을 넘겨 make 를 부르고 같은 이름으로 내보냄(게임은 URL, node 는 파일 경로로 불러옴)
// 문형 도로 안내표지판(highway-gantry) 실제 행선지 글자
// - 행선지: public/data/guide-sign-dests.json (scripts/build-guide-sign-dests.mjs, 자치구 중심, 수도권 시청, 한강 교량, 지하철역 실제 좌표)
// - 표지판마다 위치와 진행 방향으로 고릅니다(도로표지 규칙처럼 가까운 지점 + 먼 중요지 두 곳, 위 국문 아래 영문).
//   왼쪽 판 = 직진 방향, 오른쪽 판 = 우회전 방향. 양면 표지판이라 반대 방향 운전자는 반대쪽 행선지를 봅니다.
// - 글자는 간판과 같은 공용 글리프 아틀라스(src/sign-glyphs.js) 재질 1개, 보이는 표지판 전체가 메시 1개(Draw Call 1)
export default function make(__lib) {
const { THREE, getSignAtlas, getSignMaterial, J, masts } = __lib;

// highway-gantry.glb 판면 치수(scripts/blender/gen_seoul_road_racing.py): 판 중심 x = ±4.25, 판면 중심 높이 7.52, 녹색 면 반폭 3.44, 앞면 z = ±0.47
const PANEL_X = 4.25, PANEL_Y = 7.52, FIELD_HW = 3.2, FACE_Z = .53, ARROW_X = 1.7;

// 한 줄 글자(행선지 사이는 가운뎃점 대신 넓은 빈칸)를 판 위 가운데에 폭 hw 안으로 맞춰 넣음. 판의 오른쪽 = (nz, -nx)
const line = (atlas, uv, P, U, I, text, cx, cz, nx, nz, hw, y0, h) => {
  const sl = [...text].map(ch => atlas.glyph(ch)), q = h / .78;
  let adv = 0;
  for (const t of sl) adv += atlas.adv(t);
  const k = Math.min(1, hw * 2 / (adv * h)) * h;
  let pen = -adv * k / 2;
  for (const t of sl) {
    const a = atlas.adv(t) * k, cu = pen + a / 2, v = P.length / 3;
    pen += a;
    if (!t) continue;
    atlas.uv(t, uv);
    for (const [e, y] of [[-1, 0], [1, 0], [1, q], [-1, q]]) { const w = cu + e * q * k / h / 2; P.push(cx + nz * w, y0 + h / 2 - q / 2 + y, cz - nx * w); }
    U.push(uv[0], uv[3], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1]);
    I.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
};

const legendMesh = (atlas, P, U, I, name, col = [1, 1, 1], em = .7) => {
  atlas.flush();
  const geo = new THREE.BufferGeometry(), n = P.length / 3;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => col[i % 3]), 3));
  geo.setAttribute('aSgEm', new THREE.BufferAttribute(new Float32Array(n).fill(em), 1));
  geo.setIndex(I);
  geo.computeVertexNormals();
  return Object.assign(new THREE.Mesh(geo, getSignMaterial()), { name, userData: { isSign: 1 } });
};

// 옥상 광고판 글자, 아파트 동 번호: 번들 밖 모듈(public/props-ext/sign-extras.js). 받기 전에는 아무것도 그리지 않음
let extP;
const ext = (name, ...args) => {
  let o = null, dead = 0;
  if (globalThis.document?.baseURI) (extP ||= import(/* @vite-ignore */ new URL('props-ext/sign-extras.js', document.baseURI).href)).then(m => { if (!dead) o = m[name]({ atlas: getSignAtlas(), line, legendMesh, mastSign, THREE, sceneryKit: __lib.sceneryKit, hanDecks: __lib.hanDecks, heroLandmarks: __lib.getHeroLandmarks?.() }, ...args); }, () => {});
  return { get busy() { return !!o?.busy; }, update: (...a) => o?.update(...a), dispose() { dead = 1; o?.dispose(); } };
};
const createRoofBillboards = host => ext('createRoofBillboards', host);
const createAptNumbers = (scene, heightAt) => ext('createAptNumbers', scene, heightAt);
const createBridgeNames = scene => ext('createBridgeNames', scene);
const createTowerNames = (scene, heightAt) => ext('createTowerNames', scene, heightAt);

// 행선지 고르기: 진행 방향 (dx, dz) 기준 각도 구간 [a0, a1](도, 오른쪽 +). 가까운 지점(4.5km 안) 하나 + 먼 중요지(시,구,교량,환승역) 하나
function pickDests(D, x, z, dx, dz, a0, a1, skip = []) {
  const near = [], far = [], m = (a0 + a1) / 2, by = (p, q) => p[0] - q[0];
  for (const d of D) {
    const vx = d[5] - x, vz = d[6] - z, L = Math.hypot(vx, vz), a = Math.atan2(dx * vz - dz * vx, dx * vx + dz * vz) * 57.3, o = Math.abs(a - m);
    if (L < 700 || a < a0 || a > a1 || skip.includes(d) || (/교$/.test(d[0]) && L > 5e3)) continue; // 교량은 가까울 때만
    if (L <= 4500) near.push([o * 25 + L * .12 - d[4] * 250, d]);
    else if (L <= 22e3 && d[4] > 1) far.push([o * 40 + L * .04 - d[4] * 400, d]);
  }
  near.sort(by); far.sort(by);
  return [near[0], far[0] || near[1]].filter(Boolean).map(e => e[1]);
}

// 표지판 한 면(face=±1)의 두 판 행선지 [왼쪽 판(직진), 오른쪽 판(우회전)]. 면 법선 = 로컬 +z*face, 운전자는 법선 반대로 달림
function faceDests(D, g, face) {
  const dx = -Math.sin(g.yaw) * face, dz = -Math.cos(g.yaw) * face, f = (a, b, k) => pickDests(D, g.x, g.z, dx, dz, a, b, k), s = f(-28, 28);
  const r = f(50, 125, s);
  return [s, r.length ? r : f(20, 60, s)];
}

// 삼성역 서쪽 테헤란로. 구운 행은 행선지 조회 기준을 유지하고 실제로 빈 중앙분리대에 한 기둥만 세운다.
// 사진과 차도 검사, 추정 치수는 docs/samseong-guide-sign.md 참고. 좌표는 기둥 중심, 판은 북쪽 차로 위.
const mast = { x: 7308.04, y: 28.7, z: 6475.9, yaw: -1.13 };
const OFFSET = -4.85, HALF = 1.45;
const onMast = r => r[0] === 7 && r[1] === 7393.2 && r[3] === 6451.1 && r[4] === mast.yaw ? mast : null;

// 간판 글자와 한 번에 그린다. 첫 방문 때 한 번 만든 뒤 주변 안내판이 바뀌면 글자만 이어 붙인다.
function samseongFrame(atlas) {
  const P = [], U = [], I = [], C = [], E = [], uv = atlas.solidUv([]);
  const c = Math.cos(mast.yaw), s = Math.sin(mast.yaw);
  const steel = [.35, .405, .43], dark = [.085, .106, .129], zinc = [.55, .59, .60];
  const white = [.91, .95, .89], field = [.006, .182, .078];
  function face(col, pts, glow = 0) {
    const i = P.length / 3;
    for (const [x, y, z] of pts) {
      P.push(mast.x + x * c + z * s, mast.y + y, mast.z - x * s + z * c);
      U.push(...uv); C.push(...col); E.push(glow);
    }
    for (let j = 1; j + 1 < pts.length; j++) I.push(i, i + j, i + j + 1);
  }
  const solid = (a, b, col) => {
    face(col, a); face(col, b.slice().reverse());
    for (let i = 0, j = a.length - 1; i < a.length; j = i++)
      face(col, [a[j], b[j], b[i], a[i]]);
  };
  const box = (x, y, z, w, h, d, col) => {
    const ring = dy => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [x+u*w/2, y+dy, z+v*d/2]);
    solid(ring(-h/2), ring(h/2), col);
  };
  const tube = (x, y, u, v, r, t, col, z = 0) => {
    const L = Math.hypot(u-x, v-y);
    const ring = (cx, cy, rad) => Array.from({length:8}, (_, i) => {
      const a = i * Math.PI / 4, k = Math.cos(a) * rad / L;
      return [cx+(v-y)*k, cy-(u-x)*k, z+Math.sin(a)*rad];
    });
    solid(ring(x, y, r), ring(u, v, t), col);
  };

  // 사진 속 기둥 곁 낮은 관목과 연석. 두 차도 사이에 들어가는 부분만 표시한다.
  const bed = [[-.52,-1.65],[-.26,-1.99],[1.48,-1.99],[1.73,-1.66],
    [1.73,3.05],[1.46,3.36],[-.25,3.36],[-.52,3]];
  const ring = (k,h) => bed.map(([x,z]) => [.6+(x-.6)*k, h, .68+(z-.68)*k]);
  solid(ring(1,-.21), ring(1,.12), [.36,.355,.326]);
  face([.079,.06,.044], ring(.91,.137).reverse());
  const hedge = [];
  for (let i=0; i<=8; i++) {
    const z=-1.76+i*.61, w=(i===0 || i===8) ? .36 : .472+.03*Math.cos(i*3);
    const h=.616+.054*Math.sin(i*9.7);
    hedge.push([[1.08-w,.135],[1.08-w,h-.12],[.80,h],[1.33,h+.019],[1.08+w,h-.1],[1.08+w,.135]]
      .map(([x,y]) => [x,y,z]));
  }
  const leaves = [[.035,.064,.023],[.051,.088,.027],[.072,.121,.037]];
  face(leaves[0],hedge[0]);
  face(leaves[0],hedge[8].slice().reverse());
  for (let i=1; i<hedge.length; i++) {
    const a=hedge[i-1], b=hedge[i];
    for (let j=0; j<5; j++) face(leaves[[0,1,2,1,0][j]], [a[j],b[j],b[j+1],a[j+1]]);
  }

  // 콘크리트 기초와 볼트, 상부로 가늘어지는 강관, 두 가로대와 인장재.
  box(0, -.07, 0, .86, .56, .86, [.33, .32, .29]);
  box(0, .25, 0, .65, .08, .65, dark);
  for (const x of [-.24,.24]) for (const z of [-.24,.24]) box(x, .33, z, .075, .08, .075, zinc);
  tube(0, .29, 0, 9.55, .168, .103, steel);
  tube(0, .29, 0, .49, .233, .202, dark);
  for (const y of [6.62,8.36]) {
    tube(0, y-.16, 0, y+.16, .18, .18, dark);
    tube(0, y, -2.07, y, .113, .077, zinc);
    box(-1.97, y, 0, .20, .34, .27, steel);
  }
  tube(0, 9.25, 0, 9.57, .141, .141, dark);
  for (const x of [-2.27,-6.35]) {
    tube(0, 9.43, x, 8.86, .037, .037, zinc);
    box(x, 8.85, 0, .21, .135, .19, dark);
  }
  box(OFFSET, PANEL_Y, 0, 4*HALF, 2.64, .22, dark);
  box(OFFSET, 8.85, 0, 4*HALF+.04, .048, .32, steel);
  for (const side of [-1,1]) {
    // 운전자 기준 세로 두 줄씩. 판 테두리와 차로 화살표도 같은 아틀라스의 흰 칸 사용.
    const rect = (x, y, z, w, h, col) => face(col, [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) =>
      [x + side*u*w/2, y + v*h/2, side*z]), .58);
    rect(OFFSET, PANEL_Y, .115, 4*HALF-.035, 2.60, white);
    for (const x of [OFFSET-HALF, OFFSET+HALF]) {
      rect(x, PANEL_Y, .125, 2*HALF-.104, 2.46, field);
      rect(x, 6.62, .136, .125, .205, white);
      face(white, [[x,6.36,side*.136],[x+side*.236,6.52,side*.136],[x-side*.236,6.52,side*.136]], .58);
    }
  }
  // 기둥의 발판과 관목만 보행을 막는다. 판 아래 차도에는 충돌체를 두지 않는다.
  function footprint(x0,x1,z0,z1,h) {
    const pts = [], X = [], Z = [];
    for (const [u,v] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]) {
      const x = mast.x+c*u+s*v, z = mast.z-s*u+c*v;
      pts.push(x,z); X.push(x); Z.push(z);
    }
    return { pts, x0:Math.min(...X), x1:Math.max(...X), z0:Math.min(...Z), z1:Math.max(...Z), top:mast.y+h };
  }
  const obstacles = [footprint(-.32,.32,-.32,.32,9.57), footprint(.61,1.55,-1.76,3.12,.67)];
  return { P, U, I, C, E, obstacles };
}

// Ordinary streets: one post on the right-hand pavement with an arm and a green board over the kerb lanes, not a lattice portal.
//   Which signs: public/data/guide-masts.json (scripts/build-guide-masts.mjs, Seoul's guidance on sign forms, news.seoul.go.kr/traffic/archives/859).
//   The board is the usual three-way advance sign: names ahead above the arrow, names to the left and right over its arms.
//   The post stands where the script found free pavement behind the kerb, off guide strips, stairs and other props.
//   Estimates: all sizes, the spot, the names (nearest known places in each direction), and that a cross street follows.
const BOARD = { w: 4.8, h: 3, y: 6.8, gap: 1.1, top: 8.35 };
const byPlace = new Map();
const placeKey = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
//   One entry per direction with a post: [side, metres to the driver's right, metres along the street, metres above the row].
for (let i = 0, m = masts?.m || []; i < m.length; i += 8) byPlace.set(m[i] + ',' + m[i + 1], [2, 5].flatMap(q => m[i + q] ? [[q === 2 ? 1 : -1, m[i + q] / 10, m[i + q + 1] / 10, m[i + q + 2] / 100]] : []));
const spotsOf = r => byPlace.get(placeKey(r[1], r[3]));
// Portals over a one-way carriageway: the only side a driver sees (1 = face +z, -1 = face -z). The other side is bare metal.
const oneFace = new Map();
for (let i = 0, p = masts?.p || []; i < p.length; i += 3) oneFace.set(p[i] + ',' + p[i + 1], p[i + 2] === 1 ? 1 : -1);
const facesOf = g => { const f = oneFace.get(placeKey(g.x, g.z)); return f ? [f] : [1, -1]; };
// one post per direction of travel: base x, z, face normal, board scale
function postsOf(g) {
  const s = Math.sin(g.yaw), c = Math.cos(g.yaw), { posts } = g.mount;
  let k = Math.max(.75, Math.min(1, 10.5 * g.sx / 7));
  // the boards of two posts facing each other across a narrow street must not meet in the middle
  if (posts.length > 1) k = Math.min(k, ((posts[0][1] + posts[1][1]) / 2 - BOARD.gap - .1) / BOARD.w);
  return posts.map(([f, out, along, up]) => ({ x: g.x + (c * out + s * along) * f, y: g.y + up, z: g.z + (c * along - s * out) * f, nx: s * f, nz: c * f, k }));
}
const STEEL = [.4, .43, .45], METAL = [.5, .53, .54], BACK = [.3, .33, .34], BASE = [.33, .32, .29], WHITE = [.91, .95, .89], FIELD = [.006, .182, .078];
// .7 = the reflective sheeting finish of the sign material (lettering.1.glsl), the same as the names: it returns light, it is no lamp.
const REFLEX = .7;
// Paint, sheet, arrows and letters stand 8 mm apart. m.lift widens that, for signs read from farther off, where 8 mm of depth is lost
const layer = (m, n) => .11 + n * .008 * (m.lift || 1);
function mastFrame(m, dests, uv, B) {
  const { P, U, I, C, E } = B, { nx, nz, k } = m, W = BOARD.w * k / 2, H = BOARD.h * k / 2, mid = -(BOARD.gap + W);
  // a = to the driver's right, y = up, d = towards the driver
  const at = (col, em, pts, tri) => {
    const o = P.length / 3;
    for (const [a, y, d] of pts) { P.push(m.x + nz * a + nx * d, m.y + y, m.z - nx * a + nz * d); U.push(uv[0], uv[1]); C.push(...col); E.push(em); }
    for (const i of tri) I.push(o + i);
  };
  const Q = [0, 1, 2, 0, 2, 3];
  const rect = (col, em, a, y, w, h, d) => at(col, em, [[a - w, y - h, d], [a + w, y - h, d], [a + w, y + h, d], [a - w, y + h, d]], Q);
  const box = (col, a0, a1, y0, y1, d) => {
    at(col, 0, [[a0, y0, d], [a1, y0, d], [a1, y1, d], [a0, y1, d]], Q); at(col, 0, [[a1, y0, -d], [a0, y0, -d], [a0, y1, -d], [a1, y1, -d]], Q);
    at(col, 0, [[a1, y0, d], [a1, y0, -d], [a1, y1, -d], [a1, y1, d]], Q); at(col, 0, [[a0, y0, -d], [a0, y0, d], [a0, y1, d], [a0, y1, -d]], Q);
    at(col, 0, [[a0, y1, d], [a1, y1, d], [a1, y1, -d], [a0, y1, -d]], Q); at(col, 0, [[a0, y0, -d], [a1, y0, -d], [a1, y0, d], [a0, y0, d]], Q);
  };
  const N = 8, tube = (upright, a, y, to, r0, r1, d = 0) => {
    const pts = [], tri = [];
    for (const [e, r] of [[0, r0], [1, r1]]) for (let i = 0; i < N; i++) {
      const u = Math.cos(i * 2 * Math.PI / N) * r, v = Math.sin(i * 2 * Math.PI / N) * r;
      pts.push(upright ? [a + u, e ? to : y, d + v] : [e ? to : a, y + v, d + u]);
    }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri.push(i, i + N, j + N, i, j + N, j); }
    at(STEEL, 0, pts, tri);
  };
  box(BASE, -.32, .32, -.6, .1, .32); box(STEEL, -.24, .24, .1, .14, .24);
  tube(1, 0, .14, BOARD.top, .17, .115); box(STEEL, -.13, .13, BOARD.top, BOARD.top + .04, .13);
  // The arms pass behind the board.
  for (const y of [BOARD.y - H * .5, BOARD.y + H * .5]) { tube(0, 0, y, mid - W * .8, .085, .06, -.02); box(STEEL, -.2, .2, y - .14, y + .14, .2); }
  box(BACK, mid - W, mid + W, BOARD.y - H, BOARD.y + H, .11);
  rect(WHITE, REFLEX, mid, BOARD.y, W - .03, H - .03, layer(m, 1)); rect(FIELD, REFLEX, mid, BOARD.y, W - .085, H - .085, layer(m, 2));
  const y0 = BOARD.y, D = layer(m, 3), [ahead, left, right] = dests;
  if (!ahead.length && !left && !right) return;
  const t = .075 * k, bar = y0 - .78 * k, reach = 2.02 * k, tip = .2 * k;
  if (ahead.length) { rect(WHITE, REFLEX, mid, y0 - .5 * k, t, .8 * k, D); at(WHITE, REFLEX, [[mid - tip, y0 + .3 * k, D], [mid + tip, y0 + .3 * k, D], [mid, y0 + .58 * k, D]], [0, 1, 2]); }
  else rect(WHITE, REFLEX, mid, y0 - 1.04 * k, t, .26 * k, D);
  for (const [q, d] of [[-1, left], [1, right]]) if (d) {
    rect(WHITE, REFLEX, mid + q * reach / 2, bar, reach / 2, t, D);
    const a = mid + q * reach, e = q * .24 * k;
    at(WHITE, REFLEX, [[a, bar - tip, D], [a + e, bar, D], [a, bar + tip, D]], q > 0 ? [0, 1, 2] : [2, 1, 0]);
  }
}
// The two boards of a portal, on every side that somebody drives towards. The model's own green is plain dark paint and reads black against the sky, so the same sheeting as
//   on the one-post signs is laid over it, with the model's white rule and lane arrows (sizes from gantry() in scripts/lib/prop-kit/road.mjs).
function portalFrame(g, uv, { P, U, I, C, E }) {
  const s = Math.sin(g.yaw), c = Math.cos(g.yaw);
  const seen = facesOf(g);
  for (const f of [1, -1]) for (const q of [-1, 1]) {
    const lit = seen.includes(f), at = (col, pts, d, em = REFLEX) => {
      const o = P.length / 3;
      for (const [a, y] of pts) { const x = (q * PANEL_X + a) * f * g.sx, z = d * f; P.push(g.x + c * x + s * z, g.y + PANEL_Y + y, g.z - s * x + c * z); U.push(uv[0], uv[1]); C.push(...col); E.push(em); }
      for (let i = 2; i < pts.length; i++) I.push(o, o + i - 1, o + i);
    };
    const rect = (col, x, y, w, h, d, em) => at(col, [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], d, em);
    // Nobody drives towards this side: a plain sheet with three stiffening rails (their number and size are estimates).
    if (!lit) { rect(METAL, 0, 0, 3.55, 1.24, .495, 0); for (const y of [-.8, 0, .8]) rect(STEEL, 0, y, 3.5, .045, .51, 0); continue; }
    rect(FIELD, 0, 0, 3.44, 1.13, .495); rect(WHITE, 0, -.36, 3.1, .0175, .508);
    for (const u of [-ARROW_X, ARROW_X]) { rect(WHITE, u, -.6, .085, .17, .508); at(WHITE, [[u - .3, -.72], [u, -1.07], [u + .3, -.72]], .508); }
  }
}
function mastText(atlas, uv, P, U, I, m, [ahead, left, right]) {
  const { nx, nz, k } = m, mid = -(BOARD.gap + BOARD.w * k / 2), y = m.y + BOARD.y, D = layer(m, 4);
  const put = ([ko, en], a, h, half, up) => {
    const cx = m.x + nz * (mid + a * k) + nx * D, cz = m.z - nx * (mid + a * k) + nz * D;
    line(atlas, uv, P, U, I, ko, cx, cz, nx, nz, half * k, y + up * k, h * k); line(atlas, uv, P, U, I, en, cx, cz, nx, nz, half * k, y + (up - .27) * k, .2 * k);
  };
  ahead.forEach((d, i) => put(d, ahead.length > 1 ? (i * 2 - 1) * 1.13 : 0, .46, ahead.length > 1 ? 1.02 : 2, .92));
  if (left) put(left, -1.25, .44, .98, -.3); if (right) put(right, 1.25, .44, .98, -.3);
}
// The same sign for the roads outside Seoul (props-ext/road-signs/guide-boards.js), put into the buffers of another mesh of this material.
function mastSign(m, dests, B) {
  const atlas = getSignAtlas();
  mastFrame(m, dests, atlas.solidUv([]), B);
  mastText(atlas, [0, 0, 0, 0], B.P, B.U, B.I, m, dests);
  while (B.E.length < B.P.length / 3) { B.C.push(1, 1, 1); B.E.push(REFLEX); }
}
// what a driver reads: up to two names ahead, one to the left, one to the right
function mastDests(D, g, m) {
  if (!D) return [[], null, null];
  const f = (a, b, k) => pickDests(D, g.x, g.z, -m.nx, -m.nz, a, b, k), ahead = f(-28, 28), left = f(-125, -50, ahead)[0], right = f(50, 125, left ? [...ahead, left] : ahead)[0];
  return [ahead, left, right];
}

// host(): 문형 표지판 InstancedMesh(행 7). 글자 메시를 그 자식으로 달아 표시,숨김,저사양 처리를 그대로 따름
function createGuideSigns(host, toX, toZ) {
  let D = null, mesh = null, key = '', on = null, pending = null, frame = null, mounted = false, samseong = false;
  const atlas = getSignAtlas(), uv = [0, 0, 0, 0];
  J['data/guide-sign-dests.json']().then(r => r.json()).then(rows => {
    D = rows.map(r => [...r, toX(r[3]), toZ(r[2])]);
    if (pending) { draw(pending); pending = null; }
  }).catch(() => {});

  function draw(gs) {
    const k = (D ? '+' : '-') + gs.map(g => `${g.x | 0},${g.z | 0}`).join(), H = host();
    // The gantry model may load after its place is known, or be replaced. The text belongs to one model, so draw it again for a new one.
    if (k === key && on === H) return;
    key = k; on = H;
    mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
    if (!gs.length || !H) return;
    const body = { P: [], U: [], I: [], C: [], E: [] }, text = [], flat = atlas.solidUv([]);
    if (samseong) for (const n in body) body[n] = frame[n].slice();
    for (const g of gs) if (!g.mount) portalFrame(g, flat, body); else if (g.mount.posts) for (const m of postsOf(g)) { const d = mastDests(D, g, m); mastFrame(m, d, flat, body); text.push([m, d]); }
    const { P, U, I } = body;
    for (const [m, d] of text) mastText(atlas, uv, P, U, I, m, d);
    if (D) for (const g of gs) for (const face of g.mount?.posts ? [] : g.mount ? [1, -1] : facesOf(g)) {
      const s = Math.sin(g.yaw), c = Math.cos(g.yaw), nx = s * face, nz = c * face;
      faceDests(D, g, face).forEach((ds, pi) => {
        if (g.mount) {
          // 위치와 방위는 원래 행으로 조회. 가까운 곳과 먼 곳을 국문, 영문 한 쌍씩 쌓는다.
          const x = OFFSET + HALF * (pi ? face : -face);
          const cx = mast.x + c * x + nx * .154, cz = mast.z - s * x + nz * .154;
          ds.forEach(([ko, en], j) => {
            const y = mast.y + 8.155 - j * .99;
            line(atlas, uv, P, U, I, ko, cx, cz, nx, nz, 1.26, y, .54);
            line(atlas, uv, P, U, I, en, cx, cz, nx, nz, 1.26, y - .36, .34);
          });
          return;
        }
        // 이 면을 보는 사람의 오른쪽 = 로컬 +x*face, 왼쪽 판 = 직진, 오른쪽 판 = 우회전
        const lx = PANEL_X * (pi ? 1 : -1) * face * g.sx, cx = g.x + c * lx + nx * FACE_Z, cz = g.z - s * lx + nz * FACE_Z, y = g.y + PANEL_Y, hw = FIELD_HW * g.sx;
        if (!ds.length) return;
        // One name over each lane arrow (1.7 m either side of the middle), filling the field above the white rule.
        ds.forEach(([ko, en], j) => {
          const w = ds.length > 1 ? (j * 2 - 1) * ARROW_X * g.sx : 0, x = cx + nz * w, z = cz - nx * w, half = ds.length > 1 ? hw * .47 : hw;
          line(atlas, uv, P, U, I, ko, x, z, nx, nz, half, y + .19, .76);
          line(atlas, uv, P, U, I, en, x, z, nx, nz, half, y - .22, .33);
        });
      });
    }
    H.add(mesh = legendMesh(atlas, P, U, I, 'guide-sign-legends'));
    mesh.geometry.attributes.color.array.set(body.C);
    mesh.geometry.attributes.aSgEm.array.set(body.E);
  }
  return {
    // The baked Samseong mast, a post at the roadside, or null for a portal.
    fit: r => { const m = onMast(r), s = !m && spotsOf(r); return m || (s ? { x: r[1], z: r[3], posts: s } : null); },
    get mounted() { return mounted; },
    update(gs, obstacles) {
      mounted = !!host() && gs.some(g => g.mount);
      samseong = mounted && gs.some(g => g.mount === mast);
      if (samseong) {
        frame ||= samseongFrame(atlas);
        obstacles.push(...frame.obstacles);
      }
      // Only the post stops people and cars. Nothing solid hangs over the lanes.
      if (mounted) for (const g of gs) if (g.mount?.posts) for (const m of postsOf(g)) {
        const q = .32, pts = [m.x - q, m.z - q, m.x + q, m.z - q, m.x + q, m.z + q, m.x - q, m.z + q];
        obstacles.push({ pts, x0: m.x - q, x1: m.x + q, z0: m.z - q, z1: m.z + q, top: m.y + BOARD.top });
      }
      // 행선지 자료가 늦게 와도 현재 위치에 머무는 동안 바로 글자를 표시한다.
      if (!D) pending = gs;
      draw(gs);
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = frame = pending = D = null; },
  };
}
return { createRoofBillboards, createAptNumbers, createBridgeNames, createTowerNames, pickDests, faceDests, postsOf, mastSign, createGuideSigns };
}
