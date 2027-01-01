// What a visitor does in Seoul Forest (서울숲): win the trust of the sika deer, climb through the giant and slide down his leg, run between the jets
// of the floor fountain, and walk the quiz posts. What stands still is public/nature/seoulsup.js, the animals are ./seoulsup-deer.js.
//   Facts: feed has not been sold since January 2020 (koreaclear.com, checked 2026) and visitors do not feed; feeding is part of the keeper's hour
//   "사육사가 들려주는 꽃사슴 이야기", May and June 2026, Tuesday and Thursday 10:30 to 11:30, free (seoul.go.kr, garden show programme). Since 26 March
//   2026 bicycles may only be pushed on the park ways (mediahub.seoul.go.kr), so nothing is rented here. The eco forest with the deer is open 05:30 to
//   21:30, the quiz walk 10 to 17 h (koreaclear.com). Race track 1954 to 1989, park since 2005 (mediahub.seoul.go.kr).
//   ESTIMATES and play: how fast deer trust somebody, their names, the season and hours of the fountain (May to September, 10 to 20 h) and its
//   rhythm, posts with O and X, speed on the slide.
import { HERD, herdMesh, newHerd, herdStep, fenceAt, inside, winterCoat } from './seoulsup-deer.js';
import { YARD, SAND_Y, RACKS, POSTS, GIANT, SLIDE_X, JETS, FOUNTAIN, POND, giantForm } from '../nature/seoulsup.js';
const { hypot, sin, cos, atan2, min, max, floor, round, PI, abs, sqrt } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'], AHEAD = ['KeyW', 'ArrowUp'], BACK = ['KeyS', 'ArrowDown'];
const MID = [5019, 2536], FEED = [4990.9, 2562.9];

// ---- rules, plain arithmetic
export const forestOpen = h => h >= 5.5 && h < 21.5;
/** the keeper's hour: t in ms, h: hour of the game's clock */
export const keeperHour = (t, h) => { const d = new Date(t + 324e5), m = d.getUTCMonth() + 1, w = d.getUTCDay(); return (m === 5 || m === 6) && (w === 2 || w === 4) && h >= 10.5 && h < 11.5; };
export const fountainOn = (month, h) => month >= 5 && month <= 9 && h >= 10 && h < 20;
/** height of jet i at time t, metres: waves that run over the square, with a rest in between */
export const jetHeight = (i, t) => { const [u, v] = JETS[i], a = sin(t * 1.25 - u * .22 - v * .13 + (floor(t / 14) % 2 ? i * 1.9 : 0)); return a < .1 ? 0 : min(1, (a - .1) * 2.4) * 2.1; };
export const quizOpen = h => h >= 10 && h < 17;
export const QUIZ = [
  { q: '서울숲이 되기 전, 이 자리에는 경마장이 있었다?', a: true, why: '1954년부터 1989년까지 뚝섬경마장이 있었어요. 달리는 말 동상이 그 기억이에요.', at: '군마상' },
  { q: '거울연못 옆에 선 메타세쿼이아는 겨울에도 잎이 푸르다?', a: false, why: '메타세쿼이아는 바늘잎나무인데도 가을에 붉게 물들고 겨울에는 잎이 다 떨어져요.', at: '거울연못' },
  { q: '서울숲 공원길에서는 자전거를 타고 달려도 된다?', a: false, why: '2026년 3월 26일부터 보행자전용길이에요. 자전거는 내려서 끌고 가야 해요.', at: '거인 놀이터' },
  { q: '수사슴의 뿔은 해마다 떨어지고 새로 자란다?', a: true, why: '봄에 떨어지고 여름 내내 보드라운 껍질에 싸여 자라다가 가을이면 단단해져요.', at: '꽃사슴 방사장' },
  { q: '이 은행나무숲은 서울숲을 만들 때 새로 심었다?', a: false, why: '묘목밭의 어린나무를 옮기지 않고 그대로 두었더니 이렇게 곧고 빽빽하게 자랐어요.', at: '은행나무숲' },
];
/** down the slide from rest: [seconds, top speed m/s, end speed]. mu: friction of cloth on steel */
const LEVEL = giantForm(() => 0).slide;
export function slideRun(P = LEVEL, mu = .17, dt = 1 / 60) { const s = slideState(P); let t = 0, top = 0; while (!s.done && t < 20) { slideStep(s, dt, P, mu); t += dt; top = max(top, s.v); } return [t, top, s.v]; }
export const slideState = (P = LEVEL) => ({ i: 0, d: 0, v: .8, done: false, z: P[0][0], y: P[0][1] });
export function slideStep(s, dt, P = LEVEL, mu = .17) {
  const L = i => hypot(SLIDE_X(P[i + 1][0]) - SLIDE_X(P[i][0]), P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), l = L(s.i), fall = (P[s.i][1] - P[s.i + 1][1]) / l; s.v = max(.35, s.v + 9.8 * (fall - mu * sqrt(1 - fall * fall)) * dt); s.d += s.v * dt;
  while (s.d >= L(s.i)) { s.d -= L(s.i); if (++s.i > P.length - 2) { s.i = P.length - 2; s.d = L(s.i); s.done = true; break; } }
  const t = s.d / L(s.i); s.z = P[s.i][0] + (P[s.i + 1][0] - P[s.i][0]) * t; s.y = P[s.i][1] + (P[s.i + 1][1] - P[s.i][1]) * t; return s;
}
const DIR = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
export const heading = (dx, dz) => DIR[round(((atan2(dx, -dz) + 2 * PI) % (2 * PI)) / (PI / 4)) % 8];

export function create(ctx) {
  let visit = 0, hint = null;
  const { G, tr, say, cue } = ctx, near2 = (x, z, a, b, r) => (x - a) ** 2 + (z - b) ** 2 < r * r;
  function push(out, x, z, r, icon, label, action, s, low) {
    const id = visit;
    out.push({ kind: 'sight', x, z, d: hypot(x - ctx.P.x, z - ctx.P.z), r, icon, label, s, low,
      run() { if (id === visit) return action(); } });
  }
  const rec = () => ctx.save('seoulsup'), day = () => floor((Date.now() + 324e5) / 864e5), H = (x, z) => G().heightAt(x, z), once = (k, n, why) => { const r = rec(); if (r[k]) return false; r[k] = 1; ctx.keep(); ctx.xp(n, why); return true; };
  let speed = 0, lx = NaN, lz = 0;

  // ---- deer
  let herd = null, brain = null, shown = false, holding = false, fed = 0, tock = 0, greeted = 0, said = 0; const F = {}, body = HERD.map((h, i) => ({ i }));
  function showDeer(on) {
    if (on === shown) return; if (!on) { shown = false; herd.mesh.removeFromParent(); return; }
    if (!herd) { const h = herdMesh(ctx.THREE, ctx.month); brain = newHerd(YARD, RACKS.map(([x, z, a]) => [x + sin(a) * 1.4, z + cos(a) * 1.4])); brain.obs = [...RACKS.map(([x, z]) => [x, z, .75]), [4999.2, 2523.4, 1.5], [5046.7, 2533, 1.5], [5025.3, 2517, .5], [5030.7, 2516, .5], [5050.9, 2552.8, .5], [5031.7, 2561.3, .5], [5012.4, 2569.7, .5]]; for (const d of brain.D) d.y = H(d.x, d.z); h.mesh.position.set(MID[0], 0, MID[1]); h.mesh.updateMatrixWorld(); herd = h; }
    ctx.scene.add(herd.mesh); shown = true;
  }
  function deer(dt, P) {
    const f = fenceAt(P.x, P.z, YARD, F), food = holding && keeperHour(Date.now(), ctx.hour); herdStep(brain, dt, P, ctx.st.mode === 'walk' ? speed : max(speed, 4), { still: holding, food, up: P.y - H(P.x, P.z) });
    const A = herd.U.uDeerAt.value, B = herd.U.uDeerGo.value, C = herd.U.uDeerSee.value; tock++;
    for (const d of brain.D) { if ((tock + d.i) % 3 === 0) d.gy = H(d.x, d.z); d.y += ((d.gy ?? d.y) - d.y) * min(1, dt * 12); const run = d.v > 2 ? abs(sin(d.phase)) * .09 : 0; const o = d.i * 4; A[o] = d.x - MID[0]; A[o + 1] = d.y + run + SAND_Y - .02; A[o + 2] = d.z - MID[1]; A[o + 3] = d.yaw; B[o] = d.phase; B[o + 1] = d.amp; B[o + 2] = d.neck; B[o + 3] = d.head; C[o] = d.look; C[o + 1] = d.tail; C[o + 2] = d.ear; C[o + 3] = d.k; }
    if (!holding || !brain.came) return; const n = brain.D[brain.order[0]]; if (!greeted) { greeted = 1; const nm = tr(HERD[n.i].name); if (food) say('{name} 코가 손바닥에 닿았어요. 사료를 오물오물 먹어요.', { name: nm }); else say('{name} 다가와 철망 너머로 손 냄새를 맡아요. 촉촉한 코가 닿았어요.', { name: nm }); cue('note', .35); once('friend', 30, '꽃사슴과 친해지기'); }
    if (food && (fed += dt) > 6 && rec().fed !== day()) { rec().fed = day(); ctx.keep(); ctx.xp(40, '사육사와 사슴 먹이 주기'); say('사료 한 줌을 다 먹었어요. 손을 씻고 가세요.'); }
  }
  function hold() {
    const h = G().hands, f = fenceAt(ctx.P.x, ctx.P.z, YARD, {}), y = H(f.x, f.z) + 1.0; if (!h || holding) return; holding = true; greeted = 0; fed = 0;
    const food = keeperHour(Date.now(), ctx.hour); say(food ? '손을 펴고 사료를 보여 주세요. 움직이면 사슴이 놀라요.' : '손을 내밀고 가만히 서 있어요. 뛰면 사슴이 달아나요.');
    h.do('use_at', { x: f.x - f.nx * .06, y, z: f.z - f.nz * .06 }, { away: .55, hold: 1, hand: 'cup', palm: [0, 1, .1], reach: .8, back: .5, until: () => !holding }).then(() => { holding = false; });
  }
  const stopHold = () => { holding = false; G().hands?.stop?.(); };
  function snap(d) {
    const r = rec(), a = r.album ||= {}, nm = tr(HERD[d.i].name), fresh = !a[d.i]; cue('shutter', .5); G().hands?.busy || G().hands?.react?.('talk_hand', { seconds: .8 }); a[d.i] = 1; const n = Object.keys(a).length; ctx.keep();
    if (!fresh) say('{name} 사진을 한 장 더 찍었어요.', { name: nm }); else { say('{name} 사진을 찍었어요. 사슴 사진첩 {n}/{all}', { name: nm, n, all: HERD.length }); ctx.xp(10, '꽃사슴 사진'); if (n === HERD.length) { cue('reward', .5); once('album6', 80, '꽃사슴 여섯 마리 사진첩'); say('여섯 마리를 모두 찍었어요. 이제 사슴들이 얼굴을 알아봐요.'); } }
  }
  function nearDeer(x, z, out) {
    if (!shown || !ctx.foot && !holding || ctx.P.y - H(x, z) > 1.5) return; if (near2(x, z, ...FEED, 2)) push(out, ...FEED, 1.9, '🪙', '먹이 기계 살펴보기', () => { cue('switch', .3); say('비어 있어요. 2020년 1월부터 먹이를 팔지 않아요. 5월과 6월 화, 목요일 오전 10시 30분 사육사 시간에만 먹이를 줄 수 있어요.'); }, 'feed');
    const f = fenceAt(x, z, YARD, {}); if (f.d > 2.8 || inside(x, z, YARD)) return;
    if (!forestOpen(ctx.hour)) { push(out, f.x, f.z, 2.9, '🌙', '생태숲은 5시 30분부터 21시 30분까지', () => say('사슴도 쉬는 시간이에요. 아침에 다시 오세요.'), 'deer', 1); return; }
    const a = rec().album || {}; let best = null, bd = 2.6; for (const d of brain.D) { const l = hypot(d.x - x, d.z - z) + (a[d.i] ? .8 : 0); if (l < bd) { bd = l; best = d; } }
    if (best && (!holding || greeted)) push(out, best.x, best.z, 3.2, '📷', tr('{name} 사진 찍기', { name: tr(HERD[best.i].name) }), () => snap(best), body[best.i], -1);
    if (holding) push(out, f.x, f.z, 2.9, '✋', '손 거두기', stopHold, 'deer'); else push(out, f.x, f.z, 2.9, '🦌', keeperHour(Date.now(), ctx.hour) ? '사육사와 함께 먹이 주기 (무료)' : '손 내밀고 조용히 기다리기', hold, 'deer');
  }

  // ---- the giant: up the stairs behind him, through his chest, down his leg
  const c = cos(GIANT.yaw), s = sin(GIANT.yaw), out3 = (u, v) => [GIANT.x + c * u + s * v, GIANT.z - s * u + c * v]; let ride = null, best = 0;
  const [FX, FZ] = out3(0, -6.9), [EX, EZ] = out3(1, 9.9);
  // A map jump may reach leave() before walking.js next calls the seat.
  const onGiant = (st, r) => st.seat === r.ctl && st.mode === 'walk' && st.tpFrom === r.from && hypot(st.pos.x - GIANT.x, st.pos.z - GIANT.z) <= 16;
  function leaveGiant(x, z) {
    const st = ctx.st, r = ride; if (!r) return;
    const local = onGiant(st, r); ride = null; if (st.seat === r.ctl) st.seat = null;
    if (!local) return;
    const g = G(), y = g.surfaceAt?.(x, z, H(x, z) + .5, 1) ?? H(x, z); st.pos.set(x, Number.isFinite(y) ? y : H(x, z), z); g.velVec?.set(0, 0, 0); st.vy = 0; st.onGround = true; g.getPerson?.()?.position.copy(st.pos); }
  function climb() {
    const g = G(), st = ctx.st; if (ride || st.seat || st.mode !== 'walk' || !near2(st.pos.x, st.pos.z, FX, FZ, 2.6)) return; const form = giantForm(H), r = ride = { from: st.tpFrom, part: 'up', z: form.stairs[0][0], y0: form.y, t: 0, slide: null, held: 1 }; say('거인의 등 뒤로 올라가요.');
    r.ctl = dt => {
      if (ride !== r) return false; if (!onGiant(st, r)) { ride = null; if (st.seat === r.ctl) st.seat = null; return false; }
      const k = g.keys, fwd = AHEAD.some(q => k.has(q)), back = BACK.some(q => k.has(q)); r.t += dt; let u = 0, y = 0, yaw = GIANT.yaw, moves = false; const [[z0, h0], [z1, h1]] = form.stairs;
      if (r.part === 'up') { r.z += (back ? -1.2 : 1.05) * dt; moves = true; if (r.z < z0 - .1) { leaveGiant(FX, FZ); return false; } if (r.z >= z1 + 1.1) { r.part = 'top'; r.t = 0; say('거인의 가슴속이에요. 앞으로 밀거나 E를 누르면 미끄러져요.'); } y = h0 + max(0, min(1, (r.z - z0) / (z1 - z0))) * (h1 - h0); if (back) yaw += PI; }
      else if (r.part === 'top') { r.z = min(.55, r.z + (r.go || fwd && r.t > .5 ? 1.2 * dt : 0)); y = h1; if (r.z >= .5) { r.part = 'down'; r.slide = slideState(form.slide); r.t = 0; r.top = 0; st.camYaw = GIANT.yaw + PI; cue('descend', .25); } else if (back && r.t > .5) { r.part = 'up'; r.z = z1 + .5; } moves = !!(r.go || fwd); }
      else { const q = slideStep(r.slide, min(dt, .05), form.slide); r.top = max(r.top, q.v); r.z = q.z; y = q.y; u = SLIDE_X(q.z); yaw += .3 * (q.z > .9 && q.z < 3.5 ? 1 : 0); if (q.done) { const T = r.t, r0 = rec(); leaveGiant(EX, EZ); cue('step_land_1', .5); say('{t}초 만에 내려왔어요. 가장 빠를 때 시속 {v}km!', { t: T.toFixed(1), v: round(r.top * 3.6) }); r0.slides = (r0.slides || 0) + 1; ctx.keep(); if (r0.slides === 1) ctx.xp(25, '거인 미끄럼틀'); return false; } }
      const [x, z] = out3(u, r.z), who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; st.pos.set(x, r.y0 + y, z); const dy = yaw - st.yaw; st.yaw += (dy - 2 * PI * round(dy / (2 * PI))) * min(1, dt * 8); st.vy = 0; st.onGround = true; g.velVec?.set(0, 0, 0); if (who) { who.position.copy(st.pos); who.rotation.set(0, st.yaw, 0); }
      r.ctl.doing = r.part === 'down' ? SEAT : null; if (r.part === 'down') av?.sit?.(.1); else { if (moves) st.walkPhase += dt * 1.8; st.onWalk?.(who, moves); } return true;
    };
    r.ctl.focusY = 1.25; st.seat = r.ctl; st.camYaw = GIANT.yaw + PI;
  }
  const SEAT = { sit: .1 };
  function nearGiant(x, z, out) {
    if (ride) { if (ride.part === 'top') push(out, x, z, 3, '🛝', '미끄럼틀 타기', () => { if (ride) ride.go = 1; }, 'giant', -1); else if (ride.part === 'up') push(out, x, z, 3, '↩️', '내려가기', () => leaveGiant(FX, FZ), 'giant', -1); return; }
    if (ctx.foot && near2(x, z, FX, FZ, 2.6)) push(out, FX, FZ, 2.6, '🧒', '거인 몸속으로 올라가기', climb, 'giant');
  }

  // ---- floor fountain
  let jets = null, hOf = null, wet = 0, dry = null, wasOn = false; const fc = cos(FOUNTAIN.yaw), fs = sin(FOUNTAIN.yaw), jetAt = ([u, v]) => [FOUNTAIN.x + fc * u + fs * v, FOUNTAIN.z - fs * u + fc * v];
  function makeJets() {
    const T = ctx.THREE, P = [], N = [], I = []; JETS.forEach((j, i) => { const [x, z] = jetAt(j), y = H(x, z) + .04; for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI, b = (k + 1) / 6 * 2 * PI, q = (t, r, h) => [x + sin(t) * r - FOUNTAIN.x, h, z + cos(t) * r - FOUNTAIN.z]; const R = [[.05, 0], [.035, .55], [.085, .9], [.02, 1]]; for (let n = 0; n < 3; n++) { const A = q(a, ...R[n]), B = q(b, ...R[n]), C = q(b, ...R[n + 1]), D = q(a, ...R[n + 1]); for (const [p, t] of [[A, a], [B, b], [C, b], [A, a], [C, b], [D, a]]) { P.push(...p); N.push(sin(t), .3, cos(t)); I.push(i, y); } } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aJet', new T.BufferAttribute(new Float32Array(I), 2)); hOf = new Float32Array(JETS.length);
    const m = new T.MeshLambertMaterial({ color: 0xe6f0f4, emissive: 0x2a3338 }); m.onBeforeCompile = q => { q.uniforms.uJet = { value: hOf }; q.vertexShader = 'attribute vec2 aJet;uniform float uJet[25];\n' + q.vertexShader.replace('#include <begin_vertex>', 'float jh=uJet[int(aJet.x+.5)];vec3 transformed=vec3(position.x,aJet.y+position.y*jh,position.z);if(jh<.03)transformed.y-=1.;'); }; m.customProgramCacheKey = () => 'seoulsup-jets';
    jets = new T.Mesh(g, m); jets.name = 'sight-seoulsup-jets'; jets.position.set(FOUNTAIN.x, 0, FOUNTAIN.z); g.boundingSphere = new T.Sphere(new T.Vector3(0, H(FOUNTAIN.x, FOUNTAIN.z), 0), 22);
  }
  // ---- mirror pond: a hand of still water over dark stone, which shows the sky and the trees beside it. One flat sheet, one draw call near by
  let pond = null;
  function mirror(on) {
    if (!on) { pond?.removeFromParent(); return; } if (pond?.parent) return;
    if (!pond) {
      const T = ctx.THREE, g = new T.PlaneGeometry(POND.a * 2, POND.b * 2); g.rotateX(-PI / 2);
      pond = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x141b1e, roughness: .07, metalness: 0, envMapIntensity: 1.15 })); pond.name = 'sight-seoulsup-pond'; pond.receiveShadow = true;
      pond.position.set(POND.x, H(POND.x, POND.z) + .1, POND.z); pond.rotation.y = POND.yaw;
    }
    ctx.scene.add(pond);
  }
  function fountain(dt, P, on) {
    if (on !== wasOn) { wasOn = on; if (on) { if (!jets) makeJets(); ctx.scene.add(jets); } else jets?.removeFromParent(); dry = null; } if (!on) return;
    const t = Date.now() / 1000 % 86400; for (let i = 0; i < hOf.length; i++) hOf[i] = jetHeight(i, t); wet = max(0, wet - dt);
    const dx = P.x - FOUNTAIN.x, dz = P.z - FOUNTAIN.z, u = fc * dx - fs * dz, v = fs * dx + fc * dz, M = FOUNTAIN.half, inn = abs(u) < M && abs(v) < M && ctx.st.mode === 'walk';
    if (inn) { if (!dry) dry = { u, v, ok: true }; for (let i = 0; i < JETS.length; i++) if (hOf[i] > .5 && (JETS[i][0] - u) ** 2 + (JETS[i][1] - v) ** 2 < .16) { dry.ok = false; if (!wet) { cue('puddle', .5, P.x, P.z); if (!said) { said = 1; say('앗, 차가워! 물줄기에 맞았어요.'); } } wet = 1.2; } }
    else if (dry) { const far = hypot(u - dry.u, v - dry.v); if (far > M * 1.6) { if (dry.ok) { say('물 한 방울 맞지 않고 바닥분수를 건넜어요!'); cue('reward', .4); const r = rec(); if (r.dry !== day()) { r.dry = day(); ctx.keep(); ctx.xp(20, '바닥분수 건너기'); } } else say('흠뻑 젖었어요. 물이 쉬는 틈을 노려 보세요.'); } dry = null; said = 0; }
  }

  // ---- quiz walk
  let read = -1; const plate = POSTS.map(([x, z, a]) => [-1, 1].map(e => [x + cos(a) * e * 1.3 + sin(a) * 1.1, z - sin(a) * e * 1.3 + cos(a) * 1.1])), quiz = () => { const r = rec(), d = day(); if (r.quiz?.d !== d) r.quiz = { d, a: {} }; return r.quiz.a; };
  const ask = i => { clearTimeout(hint); read = i; cue('kiosk_tap', .3); say('{n}번 문제. {q} O나 X 발판에 올라서 답하세요.', { n: i + 1, q: tr(QUIZ[i].q) }); };
  function answer(i, yes) {
    const A = quiz(); if (A[i] || read !== i) return;
    const ok = QUIZ[i].a === yes; A[i] = ok ? 1 : 2; ctx.keep(); cue(ok ? 'race_cp' : 'race_beep', .4); say(ok ? '맞아요! {why}' : '아쉬워요. {why}', { why: tr(QUIZ[i].why) }); if (ok) ctx.xp(8, '서울숲 탐험 문제');
    const id = visit, left = QUIZ.map((_, j) => j).filter(j => !A[j]);
    if (!left.length) once('explorer', 60, '서울숲 탐험가'); // the reward is earned even if the visitor leaves before the toast
    clearTimeout(hint); hint = setTimeout(() => {
      if (id !== visit) return;
      if (!left.length) { const n = Object.values(A).filter(v => v === 1).length; say('다섯 문제를 모두 풀었어요. 정답 {n}개, 오늘의 서울숲 탐험가예요!', { n }); cue('reward', .5); return; }
      const j = left.sort((a, b) => hypot(POSTS[a][0] - ctx.P.x, POSTS[a][1] - ctx.P.z) - hypot(POSTS[b][0] - ctx.P.x, POSTS[b][1] - ctx.P.z))[0], dx = POSTS[j][0] - ctx.P.x, dz = POSTS[j][1] - ctx.P.z; say('다음 문제: {place}, {dir}으로 {m}m', { place: tr(QUIZ[j].at), dir: tr(heading(dx, dz)), m: round(hypot(dx, dz) / 10) * 10 });
    }, 4200);
  }
  function nearQuiz(x, z, out) {
    if (!ctx.foot || holding) return; for (let i = 0; i < POSTS.length; i++) { const [px, pz] = POSTS[i]; if (!near2(x, z, px, pz, 3.4)) continue; if (!quizOpen(ctx.hour)) { push(out, px, pz, 2, '🧭', '서울숲 탐험 문제 (10시부터 17시까지)', () => say('탐험 문제는 오전 10시부터 오후 5시까지 풀 수 있어요.'), 'quiz'); return; }
      const A = quiz(); if (A[i]) { push(out, px, pz, 2, '🧭', '푼 문제 다시 보기', () => say('{why}', { why: tr(QUIZ[i].why) }), 'quiz'); return; }
      if (read !== i) { push(out, px, pz, 3.2, '🧭', '서울숲 탐험 문제 읽기', () => ask(i), 'quiz'); return; }
      plate[i].forEach(([a, b], k) => { if (near2(x, z, a, b, .95)) push(out, a, b, 1, k ? '❌' : '⭕', k ? 'X, 아니에요' : 'O, 맞아요', () => answer(i, !k), 'quiz' + k, -1); }); push(out, px, pz, 2.4, '🧭', '문제 다시 읽기', () => ask(i), 'quiz'); return; }
  }

  function reset() { visit++; clearTimeout(hint); hint = null; read = -1; stopHoldQuiet(); if (ride) leaveGiant(FX, FZ); if (herd) showDeer(false); if (wasOn) { jets.removeFromParent(); wasOn = false; } dry = null; lx = NaN; }
  const stopHoldQuiet = () => { if (holding) stopHold(); };
  return {
    near(x, z, out) { nearDeer(x, z, out); nearGiant(x, z, out); nearQuiz(x, z, out); },
    tick(dt, P) {
      if (!(dt > 0)) return; if (Number.isFinite(lx)) speed += (min(20, hypot(P.x - lx, P.z - lz) / dt) - speed) * min(1, dt * 8); lx = P.x; lz = P.z;
      if (holding && fenceAt(P.x, P.z, YARD, F).d > 5) stopHold(); // carried off (map travel) with the hand still out
      const d = hypot(P.x - MID[0], P.z - MID[1]); if (d < (shown ? 170 : 150)) { showDeer(true); deer(dt, P); } else if (shown) showDeer(false);
      mirror(near2(P.x, P.z, POND.x, POND.z, pond?.parent ? 230 : 210));
      fountain(dt, P, !shown && near2(P.x, P.z, FOUNTAIN.x, FOUNTAIN.z, 110) && fountainOn(ctx.month, ctx.hour));
    },
    leave: reset, dispose() { reset(); herd?.dispose(); for (const m of [jets, pond]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } },
    // for tests and pictures
    get herd() { return brain; }, get riding() { return ride?.part || ''; }, get holding() { return holding; },
  };
}
export { winterCoat };
