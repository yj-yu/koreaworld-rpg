// Dongdaemun Design Plaza: light on the real curve of the west wall, the park with the water gate and the stadium's lamp towers,
// and what a visitor does there: watch and join in, design a chair, walk the roof, find three things the ground remembers.
import { wall, roof, COLS, FIRST, STEP, COURSE } from './ddp-visit-wall.js';
import { edition, wallOn, laserOn, laserFrom, pieceAt, PIECE, PROGRAM, heatColor, SHAPES, COLORS, THEMES, themeOf, score, along, roofOpen } from './ddp-visit-rules.js';
import { createShow, W, H } from './ddp-visit-show.js';
import { chairDraw } from './ddp-visit-chair.js';
import { makeSheet, buildStill, addChair, GATE, TOWERS, TORCH, PLINTH, POSTS, BENCHES, BOARD, DESK, SPOT, PLYAW, plinthTop } from './ddp-visit-build.js';
const { hypot, min, max, floor, sin, cos, PI } = Math, tick = () => new Promise(r => requestAnimationFrame(r));
const NAMES = { box: '거대한 선물 상자', stars: '별을 줍는 밤', seasons: '벽에 부는 사계절', line: '한 줄로 그린 동대문', chairs: '시민 의자 행진', hills: '빛으로 쌓은 산', water: '물의 문' };
const SHAPE_N = ['한 장으로 접은 리본', '등받이 살 의자', '감싸는 껍데기', '둥근 다리 스툴', '비스듬히 접은 판'], MAT_N = ['솔질한 알루미늄', '자작나무 합판', '유리섬유', '두꺼운 펠트'];
const LIGHTS = [['따뜻한 불꽃', [255, 170, 70], 'burst'], ['분홍 하트', [255, 90, 140], 'heart'], ['초록 불꽃', [110, 240, 150], 'burst'], ['파란 하트', [90, 160, 255], 'heart']];
// lookouts along the roof walk, metres from the start
const VIEW = [[14, '북쪽 끝', '앞은 흥인지문과 낙산 능선이에요. 성곽이 저 언덕을 타고 올라가요'], [118, '운동장 자리', '발아래 공원이 야구장이던 자리예요. 조명탑 두 기가 그대로 서 있어요'], [205, '서쪽 어깨', '남산이 한눈에 들어와요. 이간수문을 지난 물이 저 산에서 내려왔어요'], [350, '동쪽 끝', '신당동 지붕들이 펼쳐져요. 지나온 은빛 등줄기가 뒤로 길게 누워 있어요']];

export async function create(kit) {
  const { THREE: T, scene, st, g } = kit, [ax, az] = kit.xz(37.5665, 127.0092), ay = kit.ground(ax, az), G = () => globalThis.__game, now = () => Date.now() / 1000;
  // ---- still things
  const sheet = makeSheet(kit), { s, C } = sheet; await tick();
  const solids = await buildStill(kit, sheet, ax, az, tick), keep = { p: s.p, n: s.n, u: s.u, c: s.c, i: s.i }; await tick();
  const own = () => { const c = kit.note('chair'); return Array.isArray(c) && c.length === 3 ? c : null; };
  const withChair = () => { for (const k in keep) s[k] = keep[k].slice(); const c = own() || [2, 3, 3]; addChair(s, C, kit, ax, az, c, COLORS[c[2]][1]); return s; };
  const still = withChair().mesh({ roughness: .72 }); still.name = 'ddp-visit'; scene.add(still); const unglow = kit.glow(still.material, 1.1), unsolid = kit.solid(solids);
  const refit = () => { const old = still.geometry; still.geometry = withChair().geometry(); old.dispose(); for (const k in keep) s[k] = []; };
  await tick();

  // ---- light: the wall's own triangles moved out by a hand, the ground in front, laser fans, lamp beams. One mesh, one moving picture
  const show = createShow((c, chair, x, y, size, col, t) => chairDraw(c, chair, x, y, size, col, t));
  const P = [], U = [], V = [], K = [], I = [], push = (x, y, z, u, v, a, b, k) => { P.push(x, y, z); U.push(u, v); V.push(a, b); K.push(k, k, k); return P.length / 3 - 1; };
  const wl = wall(), RN = COURSE.length, at = (c, r) => { c = min(COLS - 1, max(0, c)); r = min(RN - 1, max(0, r)); const i = (c * RN + r) * 3; return [wl[i] / 100, wl[i + 1] / 100, wl[i + 2] / 100]; };
  const LIT = [[-62, 8], [-24, -78]], y0 = COURSE[0], y1 = COURSE[RN - 1], NX = [], base = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < RN; r++) {
    const p = at(c, r), a = at(c + 1, r), b = at(c - 1, r), d = at(c, r + 1), e = at(c, r - 1), t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], q = [d[0] - e[0], d[1] - e[1], d[2] - e[2]];
    let n = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]]; const l = hypot(...n) * (n[1] * (r > 15 ? 1 : 0) + (r <= 15 ? 1 : 0) < 0 ? -1 : 1) || 1; n = n.map(v => v / l);
    if (r === 10) NX.push(n); base.push(n);
    P.push(...p.map((v, i) => v + n[i] * .13)); U.push(1 - c / (COLS - 1), 1 - (127 - 126 * (COURSE[r] - y0) / (y1 - y0)) / H); V.push((FIRST + c * 2) * STEP / 2 / 1.3 / 8, COURSE[r] / 8); K.push(0, 0, 0);
  }
  // which way is out: away from the building's spine, decided once for the whole grid
  let sum = 0; for (let c = 0; c < COLS; c++) { const a = at(c, 12), b = at(c, RN - 1), n = NX[c]; sum += n[0] * (a[0] - b[0]) + n[2] * (a[2] - b[2]); } const flip = sum < 0;
  for (let c = 0; c < COLS; c++) for (let r = 0; r < RN; r++) {
    const i = c * RN + r, p = at(c, r), n = base[i], f = flip ? -1 : 1; if (flip) for (let k = 0; k < 3; k++) P[i * 3 + k] = p[k] - n[k] * .13;
    let m = 0; for (const [x, z] of LIT) { const d = [x - p[0], 5 - p[1], z - p[2]], l = hypot(...d); m += max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) * f / l) ** .7 * min(1, 60 / l); }
    // sheet metal takes the light from in front and loses it where it bends away; the picture has soft ends
    const k = min(1, .12 + m * .95) * min(1, c / 3, (COLS - 1 - c) / 3) * min(1, .3 + r / 3) * min(1, (RN - 1 - r) / 3); K[i * 3] = K[i * 3 + 1] = K[i * 3 + 2] = k;
    if (c < COLS - 1 && r < RN - 1) { const a = i, b = i + RN, d = i + RN + 1, e = i + 1; flip ? I.push(a, d, b, a, e, d) : I.push(a, b, d, a, d, e); }
  }
  const PV = [.5 / 8, .5 / 8]; // middle of a bright sheet: light that does not fall on the skin
  { const D = [[-1.5, 0], [2, .5], [7, .3], [14, 0]], k0 = P.length / 3; for (let c = 0; c < COLS; c += 2) for (const [d, k] of D) { const p = at(c, 9), n = NX[c], l = hypot(n[0], n[2]) * (flip ? -1 : 1) || 1, x = p[0] + n[0] / l * d, z = p[2] + n[2] / l * d; push(x, kit.ground(ax + x, az + z) - ay + .1, z, 1 - c / (COLS - 1), 1 - 135 / H, ...PV, k * min(1, c / 6, (COLS - 1 - c) / 6)); } const n = COLS / 2 | 0; for (let c = 0; c < n - 1; c++) for (let r = 0; r < 3; r++) { const a = k0 + c * 4 + r; I.push(a, a + 5, a + 4, a, a + 1, a + 5); } }
  const beam = (a, b, wa, wb, col, k0, k1) => { // two crossed strips from a to b
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(d[0], d[2]) || 1, L = hypot(...d), A = [-d[2] / l, 0, d[0] / l], B = [-d[0] * d[1] / l / L, l / L, -d[2] * d[1] / l / L], u = (col * 16 + 8) / W, v = 1 - 152 / H;
    for (const q of [A, B]) { const i = [push(...a.map((x, j) => x - q[j] * wa), u, v, ...PV, k0), push(...a.map((x, j) => x + q[j] * wa), u, v, ...PV, k0), push(...b.map((x, j) => x + q[j] * wb), u, v, ...PV, k1), push(...b.map((x, j) => x - q[j] * wb), u, v, ...PV, k1)]; I.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
  };
  POSTS.forEach(([x, z], j) => { const y = kit.ground(ax + x, az + z) - ay + 1.1, to = Math.atan2(100 - x, -104 - z); for (let i = 0; i < 20; i++) { const t = to + (i - 9.5) * .085; beam([x, y, z], [x + sin(t) * 34, y + 3 + 7 * sin(i / 19 * PI), z + cos(t) * 34], .02, .05, j * 20 + i, 1, .12); } });
  TOWERS.forEach(([x, z], j) => { const y = kit.ground(ax + x, az + z) - ay; for (let i = 0; i < 3; i++) { const t = -PI / 2 + .25 + (i - 1) * .3; beam([x + sin(t), y + 31.4, z + cos(t)], [x + sin(t) * 46, y + 1, z + cos(t) * 46], 1.2, 8, 40 + j * 3 + i, .085, 0); } const f = -PI / 2 + .25, q = (a, h) => [x + sin(f) * .85 + cos(f) * a, y + h, z + cos(f) * .85 - sin(f) * a], u = ((41 + j * 3) * 16 + 8) / W, v = 1 - 152 / H, i = [[-4.4, 28.9], [4.4, 28.9], [4.4, 33.7], [-4.4, 33.7]].map(([a, h]) => push(...q(a, h), u, v, ...PV, .42)); I.push(i[0], i[1], i[2], i[0], i[2], i[3]); });
  { const y = plinthTop(kit, ax, az) - ay; beam([PLINTH[0], y, PLINTH[1]], [PLINTH[0], y + 3, PLINTH[1]], 1.1, 1.7, 47, .2, 0); } // the chair is lit from its plinth
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); geo.setAttribute('uv1', new T.BufferAttribute(new Float32Array(V), 2)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(K), 3)); geo.setIndex(I); geo.computeBoundingSphere();
  await tick();
  // sheets of the skin: every one hangs a little differently and answers the projector differently, joints stay dark, some are perforated
  const pc = document.createElement('canvas'); pc.width = pc.height = 512; { const c = pc.getContext('2d'); c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 64; i++) { const r = (sin(i * 78.2 + 11) * 43758.5 % 1 + 1) % 1, v = i === 56 ? 255 : 118 + r * 137 | 0, x = i % 8 * 64, y = (i >> 3) * 64, q = c.createLinearGradient(x, y, x + 64 * (r - .3), y + 64); q.addColorStop(0, `rgb(${v},${v},${v})`); q.addColorStop(1, `rgb(${v * .8 | 0},${v * .8 | 0},${v * .8 | 0})`); c.fillStyle = q; c.fillRect(x + 1.5, y + 1.5, 61, 61); if (r < .35 && i !== 56) { c.fillStyle = 'rgba(0,0,0,.45)'; for (let a = 6; a < 60; a += 6) for (let b = 6; b < 60; b += 6) c.fillRect(x + a, y + b, 3, 3); } } }
  const skin = new T.CanvasTexture(pc); skin.wrapS = skin.wrapT = T.RepeatWrapping; skin.anisotropy = 4; skin.channel = 1;
  const film = new T.CanvasTexture(show.canvas); film.colorSpace = T.SRGBColorSpace; film.generateMipmaps = false; film.minFilter = T.LinearFilter;
  const mat = new T.MeshBasicMaterial({ map: film, alphaMap: skin, vertexColors: true, transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, forceSinglePass: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const light = new T.Mesh(geo, mat); light.name = 'ddp-visit-light'; light.position.set(ax, ay, az); light.matrixAutoUpdate = false; light.updateMatrix(); light.renderOrder = 3; light.visible = false; scene.add(light);
  let shown = 0; light.onBeforeRender = () => { shown = 2; }; // the picture is painted only while someone looks at the wall

  // ---- what runs now
  let test = 0, lampTill = [0, 0], wait = 0, seen = 0;
  const piece = () => { const t = now(), id = wallOn(Date.now(), kit.hour()); if (id) return { id, ...pieceAt(id, t % (PIECE * PROGRAM[id].length)) }; const d = t - test; return test && d < PIECE * 5 ? { id: 'test', ...pieceAt('test', d) } : null; };
  const heat = () => heatColor(G()?.weather?.liveData?.tempC), OFF = null;
  const beamAt = i => { const t = now(); if (i >= 46) return i === 47 ? [255, 232, 196] : OFF; if (i >= 40) { const j = i < 43 ? 0 : 1, l = lampTill[j] - t; return l > 0 ? [255, 246, 222].map(v => v * min(1, l / 2) * (l > 88 ? floor(l * 9) % 2 : 1)) : OFF; } if (!laserOn(Date.now(), kit.hour())) return OFF; const k = i % 20, w = Math.abs(((t * (i < 20 ? 7 : 5.5)) % 38) - 19) - (i < 20 ? k : 19 - k), a = max(0, 1 - Math.abs(w) / 2.2) + (sin(t * .8) > .55 ? .5 : 0); return a > .03 ? heat().map(v => min(255, v * a)) : OFF; };
  const paint = () => { const p = piece(); show.draw(now(), p, heat(), own(), beamAt); film.needsUpdate = true; return p; };
  const clock = h => String(floor(h) % 24).padStart(2, '0') + ':' + String(Math.round(h % 1 * 60)).padStart(2, '0');

  // ---- play
  const seenOf = id => { const o = kit.note('seen') || {}; return o[id] || []; };
  const go = (x, z) => { st.pos.set(ax + x, kit.ground(ax + x, az + z), az + z); st.vy = 0; const p = g.getPerson?.(); p?.position.copy(st.pos); };
  function lights() {
    const p = piece(), e = edition(), dark = kit.night() > .35, rows = [];
    if (dark) rows.push([kit.tr('내 빛 쏘아 올리기'), null, () => { send(); return true; }]);
    if (!p && dark) rows.push([kit.tr('투사팀에게 시험 상영 부탁하기'), null, () => { test = now(); wait = 0; kit.toast('투사기가 켜졌어요. 다섯 작품을 이어서 틀어 준대요'); kit.sfx('chime'); }]);
    if (p) { const L = PROGRAM[p.id], i = L.indexOf(p.name); L.forEach((_, k) => { const n = L[(i + k) % L.length], m = Math.round(k * PIECE - p.t); rows.push([kit.tr(NAMES[n]), k ? kit.fill('{n}초 뒤', { n: m }) : kit.tr('지금 벽에'), () => { kit.toast(k ? '{n}초 뒤에 시작해요' : '고개를 들어 보세요. 지금이에요', { n: m }); return true; }]); }); }
    const L = p && PROGRAM[p.id], got = p ? seenOf(p.id).length : 0;
    if (p && got >= L.length && !kit.done('five-' + p.id)) rows.unshift([kit.tr('다섯 작품을 모두 봤어요: 관람 도장 받기'), null, async () => { await kit.once('five-' + p.id, 40); kit.toast('관람 도장을 받았어요. 다음 계절에는 다른 작품이 걸려요'); kit.act('gift', '✨'); }]);
    const sub = p ? [p.id === 'test' ? kit.tr('시험 상영 중이에요') : kit.fill('서울라이트 DDP, 오늘 {a}부터 {b}까지', { a: clock(edition()?.from ?? 18), b: clock(edition()?.to ?? 25) }), kit.fill('본 작품 {a} / {b}', { a: got, b: L.length })]
      : [e ? kit.fill('오늘 상영은 {a}부터 {b}까지예요', { a: clock(e.from), b: clock(e.to) }) : kit.tr('큰 상영은 여름, 9월, 12월 하순에 열려요. 평소 밤에는 외벽이 그날 기온의 색으로 숨 쉬어요'), kit.fill('유구전시장 레이저는 매일 {a}부터 30분마다 5분씩이에요', { a: clock(laserFrom(Date.now())) })];
    return kit.menu(kit.tr('빛 보는 자리'), sub, rows.length ? rows : [[kit.tr('해가 지면 다시 오기'), null, () => {}]]);
  }
  const send = () => kit.menu(kit.tr('내 빛 쏘아 올리기'), kit.tr('고른 빛이 지금 서 있는 자리 앞 벽에서 터져요'), LIGHTS.map(([n, col, kind]) => [kit.tr(n), null, async () => {
    let best = 0, bd = 1e9; for (let c = 2; c < COLS - 2; c++) { const p = at(c, 11), d = hypot(ax + p[0] - st.pos.x, az + p[2] - st.pos.z); if (d < bd) { bd = d; best = c; } }
    show.send(1 - best / (COLS - 1), col, kind, now() + .3); wait = 0; kit.sfx('chime'); kit.act('flash', '🎆'); if (await kit.once('light', 20)) kit.toast('벽 전체가 대답했어요');
  }]));
  function design() {
    const c = own(), th = themeOf(Date.now()), rows = [[kit.tr('전시 보고 의자 만들기'), null, () => { shape(); return true; }]];
    if (c) rows.push([kit.tr('내 의자에 앉아 사진 찍기'), null, () => { sitOn(); }]);
    kit.menu(kit.tr('디자인 전시: 앉는다는 것'), [kit.fill('오늘의 주제: {t}', { t: kit.tr(THEMES[th].name) }), c ? kit.fill('받침대 위: {a}, {b}, {c}', { a: kit.tr(SHAPE_N[c[0]]), b: kit.tr(MAT_N[c[1]]), c: kit.tr(COLORS[c[2]][0]) }) : kit.tr('받침대에는 견본 의자가 놓여 있어요'), kit.fill('맞힌 주제 {n} / {m}', { n: THEMES.filter((_, i) => kit.done('theme' + i)).length, m: THEMES.length })], rows);
  }
  const shape = () => kit.menu(kit.tr('어떤 모양으로 앉을까요?'), kit.fill('오늘의 주제: {t}', { t: kit.tr(THEMES[themeOf(Date.now())].name) }), SHAPE_N.map((n, i) => [kit.tr(n), null, () => { mater(i); return true; }]));
  const mater = a => kit.menu(kit.tr('무엇으로 만들까요?'), kit.tr(SHAPE_N[a]), MAT_N.map((n, i) => [kit.tr(n), null, () => { color(a, i); return true; }]));
  const color = (a, b) => kit.menu(kit.tr('마지막으로 색이에요'), kit.tr(SHAPE_N[a]) + ', ' + kit.tr(MAT_N[b]), COLORS.map(([n], i) => [kit.tr(n), null, async () => {
    const c = [a, b, i]; kit.note('chair', c); refit(); kit.sfx('chime'); kit.act('gift', '🪑'); const th = themeOf(Date.now()), n = score(c, th);
    if (n === 3) { const first = await kit.once('theme' + th, 30); kit.toast(first ? '오늘의 주제에 꼭 맞아요! 지나던 사람들이 멈춰 서요' : '이 의자는 여전히 인기예요'); }
    else kit.toast(n === 2 ? '거의 다 왔어요. 하나만 바꾸면 주제에 꼭 맞아요' : n ? '개성 있는 의자예요. 주제와는 조금 멀어요' : '아무도 예상 못 한 의자예요. 그래서 더 눈에 띄어요'); await kit.once('chair', 20);
  }]));
  let rideOn = null;
  function sitOn() { const [x, z] = PLINTH, c = own(), h = (c[0] === 2 ? .40 : .46) * 2, y = still.geometry.boundingSphere && solids.at(-1).y1; rideOn = kit.ride({ at: () => ({ x: ax + x + sin(PLYAW) * .1, y: y + h - .46, z: az + z + cos(PLYAW) * .1, yaw: PLYAW }), sit: .46, leave: true, done: () => { rideOn = null; go(x + sin(PLYAW) * 3, z + cos(PLYAW) * 3); } }); kit.act('flash', '📸'); kit.toast('두 배로 큰 의자라 발이 땅에 안 닿아요'); }
  const bench = ([x, z, yaw]) => { const y = kit.ground(ax + x, az + z); rideOn = kit.ride({ at: () => ({ x: ax + x, y, z: az + z, yaw }), sit: .46, leave: true, done: () => { rideOn = null; go(x + sin(yaw) * .8, z + cos(yaw) * .8); } }); };

  // roof: on a safety line, forward and back with the walking keys
  const rf = roof(), R = []; for (let i = 0; i < rf.length; i += 3) { const p = [ax + rf[i] / 100, ay + rf[i + 1] / 100 + .02, az + rf[i + 2] / 100, 0]; if (i) { const q = R.at(-1); p[3] = q[3] + hypot(p[0] - q[0], p[2] - q[2]); } R.push(p); } const LEN = R.at(-1)[3];
  let tour = null; const ROPE = '안전줄을 단단히 맸어요. 앞으로 가면 줄을 따라 걸어요';
  function roofDesk() {
    const h = kit.hour(), no = roofOpen(h, G()?.weather?.mode), best = (kit.note('roof') || []).length;
    kit.menu(kit.tr('지붕 둘레길'), [no === 'weather' ? kit.tr('지금은 지붕이 미끄러워서 쉬어요. 날이 개면 열어요') : no ? kit.tr('10:00부터 18:30까지 올라갈 수 있어요. 해 질 무렵이 가장 예뻐요') : kit.tr('안전모와 안전줄을 매고 29 m 지붕 위를 걸어요'), kit.fill('찾은 전망 {a} / {b}', { a: best, b: VIEW.length })],
      no ? [[kit.tr('다음에 오기'), null, () => {}]] : [[kit.tr('지붕 둘레길 투어'), 26000, async () => { if (!await kit.pay(26000, ROPE)) return false; up(); }], ...(kit.done('story') && !kit.done('ticket') ? [[kit.tr('성벽 탐방 기념 초대권 쓰기'), null, async () => { await kit.once('ticket'); kit.toast(ROPE); up(); }]] : [])]);
  }
  function up() {
    tour = { s: 2, v: 0, t: 0, got: new Set() }; const p0 = along(R, 2); st.camYaw = p0.yaw + PI;
    const has = (...k) => k.some(c => g.keys?.has(c));
    rideOn = kit.ride({ eye: 1.6, at: (t, dt) => {
      if (!tour || tour.off) return null; const m = G()?.mobile?.moveVector, f = m?.mag > .15 ? m.fwd : has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), p = along(R, tour.s);
      const face = cos((st.camYaw ?? 0) + PI - p.yaw) >= 0 ? 1 : -1, v = f * face * (has('ShiftLeft', 'ShiftRight') ? 3.2 : 1.5); tour.v += (v - tour.v) * min(1, dt * 6); if (Math.abs(tour.v) < .02) tour.v = 0; // forward is where one looks
      tour.s = min(LEN - .5, max(.5, tour.s + tour.v * dt)); if (tour.v) { tour.dir = tour.v > 0 ? 0 : PI; st.walkPhase += dt * Math.abs(tour.v) * 1.7; } const q = along(R, tour.s); return { x: q.x, y: q.y, z: q.z, yaw: q.yaw + (tour.dir || 0) };
    }, done: () => { tour = null; rideOn = null; go(DESK[0] - 2, DESK[1] - 3); } });
  }
  async function look(i) {
    const [, , text] = VIEW[i], h = kit.hour(), all = new Set(kit.note('roof') || []); all.add(i); kit.note('roof', [...all]); tour.got.add(i); kit.sfx('chime'); kit.act('flash', '📷');
    kit.toast(i === 2 && h >= 16.5 ? '해가 남산 어깨로 내려가요. 은빛 패널이 전부 주황색이 됐어요' : text); if (all.size >= VIEW.length && await kit.once('roof', 40)) kit.toast('네 전망을 모두 봤어요. 지붕이 이제 길로 보여요');
  }

  // story: three things that stayed when everything else changed
  const FIND = [['gate', '이간수문', '무지개문이 두 칸이라 이간수문이에요. 1396년 무렵부터 남산 물이 이 문으로 도성을 빠져나갔고, 운동장 밑에 묻혔다가 2008년에 다시 나왔어요'], ['lamp', '야간 경기 조명탑', '1968년에 세운 야구장 조명탑이에요. 고교야구 결승전 밤이면 동네가 대낮 같았대요'], ['panel', '은빛 외벽', '알루미늄 판 45,133장이 덮고 있어요. 굽은 정도가 달라서 판마다 자리가 정해져 있어요']];
  const found = () => FIND.filter(f => kit.done(f[0])).length;
  const board = () => kit.menu(kit.tr('땅이 기억하는 것'), [kit.tr('이 자리는 성벽이었다가 운동장이었다가 광장이 됐어요. 남은 것 세 가지를 찾아보세요'), kit.fill('찾은 것 {a} / 3', { a: found() })], FIND.map(([k, n], i) => [kit.tr(n), kit.done(k) ? kit.tr('찾음') : kit.tr(['성벽 북쪽 끝', '공원 동쪽', '아주 가까운 곳'][i]), () => { kit.toast(kit.done(k) ? FIND[i][2] : ['공원 쪽 성벽을 따라 북쪽으로 가면 물이 드나들던 문이 있어요', '기념관 옆에서 하늘을 보면 등이 스물네 개 달린 탑이 보여요', '광장에서 벽 가까이 다가가 판 하나를 골라 보세요'][i]); return true; }]));
  async function find(i) { const [k, , text] = FIND[i]; kit.toast(text); kit.sfx('chime'); if (await kit.once(k, 15) && found() === 3) { await kit.once('story', 40); kit.toast('성벽, 운동장, 광장. 세 시간을 모두 만났어요. 지붕 둘레길 초대권을 한 장 받았어요'); } }
  const lampOn = i => { lampTill[i] = now() + 90; wait = 0; kit.sfx('door'); void find(1); };
  const wet = () => /rain|storm|thunder/.test(G()?.weather?.mode || '');

  const pt = (out, x, z, o) => kit.point(out, x, z, { ...o, x: ax + o.x, z: az + o.z });
  const gx = d => [GATE.x + GATE.tz * d, GATE.z - GATE.tx * d];
  return {
    near(x, z, out) {
      if (tour) { VIEW.forEach(([s0, n], i) => { if (Math.abs(tour.s - s0) < 5 && !tour.got.has(i)) out.push({ kind: 'site', id: 'ddp-view' + i, x, z, d: 0, r: 5, low: -1, icon: '📷', label: kit.tr('전망 보기') + ': ' + kit.tr(n), run: () => look(i) }); }); out.push({ kind: 'site', id: 'ddp-down', x, z, d: 1, r: 5, low: 3, icon: '🪜', label: kit.tr('지붕에서 내려가기'), run: () => { tour.off = true; } }); return; }
      if (rideOn) { if (kit.night() > .35 && hypot(x - ax - SPOT[0], z - az - SPOT[1]) < 60) out.push({ kind: 'site', id: 'ddp-send', x, z, d: 0, r: 2, icon: '🎆', label: kit.tr('내 빛 쏘아 올리기'), run: send }); return; }
      if (hypot(x - ax - 70, z - az + 60) > 260) return;
      pt(out, x, z, { id: 'ddp-light', x: SPOT[0], z: SPOT[1], r: 4, low: -1, icon: '✨', label: kit.tr('빛 보는 자리'), run: lights });
      pt(out, x, z, { id: 'ddp-chair', x: PLINTH[0] + sin(PLYAW) * 3.4, z: PLINTH[1] + cos(PLYAW) * 3.4, r: 3, low: -1, icon: '🪑', label: kit.tr('디자인 전시'), run: design });
      pt(out, x, z, { id: 'ddp-roof', x: DESK[0] - .8, z: DESK[1] - 1, r: 2.6, low: -1, icon: '🧗', label: kit.tr('지붕 둘레길'), run: roofDesk });
      pt(out, x, z, { id: 'ddp-story', x: BOARD[0] - .8, z: BOARD[1] - 1, r: 2.4, low: -1, icon: '📜', label: kit.tr('땅이 기억하는 것'), run: board });
      for (const d of [-7, 7]) { const [a, b] = gx(d); pt(out, x, z, { id: 'ddp-gate', x: a, z: b, r: 4, low: -1, icon: '🌊', label: kit.tr('이간수문 들여다보기'), run: () => { void find(0).then(() => { if (wet()) { kit.toast('비 오는 날이라 물길이 되살아났어요. 두 칸 문으로 물소리가 들려요'); kit.act('heal', '🌧️'); } }); } }); }
      TOWERS.forEach(([a, b], i) => pt(out, x, z, { id: 'ddp-lamp' + i, x: a, z: b, r: 5.5, low: -1, icon: '💡', label: kit.night() > .35 ? kit.tr('조명탑 불 켜기') : kit.tr('야간 경기 조명탑 보기'), run: () => kit.night() > .35 ? lampOn(i) : find(1) }));
      pt(out, x, z, { id: 'ddp-torch', x: TORCH[0], z: TORCH[1], r: 4.2, icon: '🔥', label: kit.tr('성화대 보기'), run: () => kit.toast('1966년 전국체육대회 때 불을 밝힌 성화대예요. 운동장이 사라진 뒤에도 여기 남았어요') });
      pt(out, x, z, { id: 'ddp-yard', x: 114, z: -103, r: 4.5, icon: '🏺', label: kit.tr('유구전시장 보기'), run: async () => { const on = laserOn(Date.now(), kit.hour()) && kit.night() > .35; kit.toast(on ? '옛 주춧돌 위로 레이저가 지나가요. 빛깔은 지금 기온이에요' : '주춧돌과 우물 자리예요. 군사들이 훈련하던 하도감 터에서 나왔어요'); await kit.once(on ? 'laser' : 'yard', 10); } });
      for (const b of BENCHES) pt(out, x, z, { id: 'ddp-bench', x: b[0], z: b[1], r: 1.7, low: 1, icon: '🪑', label: kit.tr('앉아서 보기'), run: () => bench(b) });
      if (!kit.done('panel')) for (let c = 6; c < COLS - 4; c += 3) { const p = at(c, 0); pt(out, x, z, { id: 'ddp-panel', x: p[0], z: p[2], r: 4.5, icon: '🔎', label: kit.tr('외벽 판 하나 고르기'), run: () => find(2) }); }
    },
    step(dt, metres) {
      if (tour && tour.v) { const p = along(R, tour.s); g.velVec?.set(sin(p.yaw) * tour.v, 0, cos(p.yaw) * tour.v); } // the legs follow this
      const n = kit.night(), on = n > .3; if (light.visible !== on) { light.visible = on; wait = 0; shown = 2; }
      if (!on || (wait -= dt) > 0 || shown < 1) return; shown--;
      const p = paint(), near = metres < 300; wait = p || lampTill[0] > now() || lampTill[1] > now() || laserOn(Date.now(), kit.hour()) ? near ? .125 : .5 : .25;
      mat.color.setScalar(n * (p ? 1.5 : 1.3));
      if (p && p.t > 22 && now() - seen > 5 && hypot(st.pos.x - ax + 40, st.pos.z - az + 40) < 110) { seen = now(); const o = kit.note('seen') || {}, l = o[p.id] || []; if (!l.includes(p.name)) { l.push(p.name); o[p.id] = l; kit.note('seen', o); } }
    },
    keep: () => !!rideOn,
    dispose() { rideOn?.stop?.(); unglow(); unsolid(); s.dispose(); still.geometry.dispose(); still.removeFromParent(); light.removeFromParent(); geo.dispose(); mat.dispose(); film.dispose(); skin.dispose(); show.dispose(); pc.width = 0; },
    info: { refit, still, light, show, up, look, lights, design, send, get tour() { return tour; }, at: [ax, az], set test(v) { test = v; wait = 0; }, get test() { return test; }, piece },
  };
}
