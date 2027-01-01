// Seonyudo Park and Seonyugyo: the footbridge as one mesh (seen across the river, colour light along the arch and a light band in the rails at
//   night), a walk along the old water works, a seat in the river pavilion and on the view deck, the crossing at night.
// What stands there and all sources: ../nature/seonyudo.js. Open 06:00 to 24:00, free (OpenStreetMap opening_hours, mediahub.seoul.go.kr 2018289, June 2026).
// Water walk: five hand wheels stand where the water of the works once ran (intake, settling, filter, store, pump). Each turned wheel lets the water
//   rise in its gauge glass and tells what the place was. Turned in the order of the water, the walk is timed. Wheels, glasses, times and rewards are
//   made for play. The colours of the bridge light and how fast they change are estimates after night photographs.
import { structure, WHEELS, wheelSpot, PAV, pavFloor, pavSeat, DECKSEATS, DECK, dp, alongBridge, deckY, PLANKS, PANEL, START, END } from '../nature/seonyudo.js';
const { hypot, sin, cos, PI, min, max, floor, round, abs } = Math;

// ---------------------------------------------------------------- rules, no game needed (tests/sights-seonyudo.mjs)
export const openAt = hour => hour >= 6 && hour < 24;
export const fresh = () => ({ done: [], t: 0, straight: true });
/** wheel i is turned at time now (s): what the walk is afterwards. again: it was turned before; end: all five; straight: in the order of the water */
export function turned(w, i, now) {
  if (w.done.includes(i)) return { ...w, again: true, end: false };
  const done = [...w.done, i], straight = w.straight && i === done.length - 1; return { done, straight, t: done.length === 1 ? now : w.t, again: false, end: done.length === WHEELS.length, time: now - (done.length === 1 ? now : w.t) };
}
/** crossing on foot: at 0 none, 1 came from the south, -1 from the island. s: metres along the bridge, on: is the walker on it. Returns [at, crossed] */
export function crossed(at, s, on) { if (!on) return [0, false]; if (at === 0) return [s > 215 ? 1 : s < 6 ? -1 : 0, false]; if (at === 1 && s < 6 || at === -1 && s > 215) return [-at, true]; return [at, false]; }
export const clock = t => `${floor(t / 60)}:${String(floor(t % 60)).padStart(2, '0')}`;
export const STORY = [
  '① 취수. 강물이 처음 들어오던 펌프실이에요. 지금은 강이 보이는 카페 나루예요.',
  '② 침전. 흙탕물을 가만히 두어 앙금을 가라앉히던 수조예요. 벽을 그대로 남겨 시간의 정원이 되었어요.',
  '③ 여과. 모래와 자갈로 물을 거르던 자리예요. 이제 수생식물이 물을 거르는 정원이에요.',
  '④ 저장. 맑아진 물을 모아 두던 지하 정수지예요. 지붕을 걷어 내고 기둥만 남겼어요.',
  '⑤ 송수. 다 된 수돗물을 서울 서남부로 보내던 펌프실이에요. 1978년부터 2000년까지 돌았어요.',
];

// ---------------------------------------------------------------- the wheel: rim, spokes and water of the glass, 1.06 m up on its stand
function wheelShape(S) { const n = 10, r = .2, P = i => [sin(i / n * 2 * PI) * r, cos(i / n * 2 * PI) * r, 0], c = [.72, .16, .10]; for (let i = 0; i < n; i++) S.bar(P(i), P(i + 1), .02, .02, 4, c); for (let i = 0; i < 5; i++) S.bar([0, 0, 0], P(i * 2), .014, .014, 3, c); S.bar([0, 0, -.06], [0, 0, .03], .03, .03, 6, [.5, .5, .5], 1); return S; }
const glassShape = S => S.bar([0, 0, 0], [0, 1, 0], .036, .036, 8, [.22, .55, .78], 1);

export function create(ctx) {
  const T = ctx.THREE, G = ctx.G, ORG = [WHEELS[0][0] - 130, WHEELS[0][1] + 60], U = { uNight: { value: 0 }, uTime: { value: 0 } }, tr = ctx.tr;
  // one mesh: the bridge first, then the wheel that is near the player with its glass
  const S = structure(ctx.sculpt(), ...ORG), solid = S.done(), wh = wheelShape(ctx.sculpt()).done(), gl = glassShape(ctx.sculpt()).done(), n0 = solid.n, N = n0 + wh.n + gl.n;
  const pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), col = new Uint8Array(N * 4), lit = new Uint8Array(N * 4); let o = 0; for (const g of [solid, wh, gl]) { pos.set(g.p, o * 3); nor.set(g.v, o * 4); col.set(g.c, o * 4); lit.set(g.k, o * 4); o += g.n; }
  pos.fill(0, n0 * 3); for (let i = n0 + wh.n; i < N; i++) lit[i * 4 + 1] = 90; const geo = new T.BufferGeometry(), aP = new T.BufferAttribute(pos, 3), aN = new T.BufferAttribute(nor, 4, true); aP.usage = aN.usage = T.DynamicDrawUsage;
  geo.setAttribute('position', aP); geo.setAttribute('normal', aN); geo.setAttribute('color', new T.BufferAttribute(col, 4, true)); geo.setAttribute('aLit', new T.BufferAttribute(lit, 4, true)); geo.boundingSphere = new T.Sphere(new T.Vector3(60, 10, 40), 380);
  for (let i = 0; i < n0; i++) { // walking surfaces, for planks and the glow of the rails: 1 bridge, .5 view deck, .25 the red ramp over the arch
    if (nor[i * 4 + 1] < 90) continue; const x = pos[i * 3] + ORG[0], y = pos[i * 3 + 1], z = pos[i * 3 + 2] + ORG[1], [b, v] = alongBridge(x, z), on = b > START - .1 && b < END + .1 && abs(v) < 2.2; let f = 0;
    if (on && col[i * 4] > col[i * 4 + 1] * 1.8 && y > DECK - 2.5) f = 64; else if (abs(y - (on && b > 140 ? deckY(b) : DECK)) < .02) f = on ? 255 : 128; lit[i * 4 + 2] = f;
  }
  const vec = (a, b) => `vec2(${a.toFixed(4)}, ${b.toFixed(4)})`, axes = i => { const [o, d] = PLANKS[i]; return `vec2(dot(q, ${vec(...d)}), dot(q, ${vec(d[1], -d[0])}))`.replaceAll('q,', `position.xz - ${vec(o[0] - ORG[0], o[1] - ORG[1])},`); };
  const mat = new T.MeshLambertMaterial({ vertexColors: true }); // light at night: x the colours that wander along the arch, y warm lamps
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec4 aLit;\nvarying vec3 vLit;\nvarying vec3 vWalk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = vec3(aLit.xy, position.z); vWalk = vec3(aLit.z > .4 && aLit.z < .6 ? ' + axes(1) + ' : ' + axes(0) + ', aLit.z);');
    s.fragmentShader = 'varying vec3 vLit;\nvarying vec3 vWalk;\nuniform float uNight;\nuniform float uTime;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
bool deckP = vWalk.z > .4 && vWalk.z < .6; if (vWalk.z > .4) { vec2 w = vWalk.xy; if (deckP) { float cell = mod(floor(w.x / ${PANEL.toFixed(3)}) + step(0., w.y), 2.); if (cell > .5) w = w.yx; }
  float a = w.x / .15, f = fwidth(a), k = floor(a), n = fract(sin(k * 12.9898 + (deckP ? 3. : 0.)) * 43758.5453), g = abs(fract(a) - .5) * 2., gap = smoothstep(.9 - f * 2., .9 + f * .5, g) * clamp(1.2 - f * 1.6, 0., 1.);
  diffuseColor.rgb *= mix(1., .82 + .34 * n, clamp(1.4 - f * 1.5, 0., 1.)) * (1. - .62 * gap); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 q = clamp(abs(fract(vLit.z * .0062 + uTime + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); totalEmissiveRadiance += uNight * diffuseColor.rgb * (vLit.x * (q * 1.15 + .06) + vLit.y * vec3(2.4, 1.75, 1.0) + step(.2, vWalk.z) * exp(-1.1 * max(0., (deckP ? ' + PLANKS[1][2].toFixed(2) + ' : ' + PLANKS[0][2].toFixed(2) + ') - abs(vWalk.y))) * vec3(.62, .43, .23)); }'); };
  mat.customProgramCacheKey = () => 'seonyugyo-2'; const mesh = new T.Mesh(geo, mat); mesh.name = 'sight-seonyugyo'; mesh.position.set(ORG[0], 0, ORG[1]); mesh.castShadow = mesh.receiveShadow = true; mesh.updateMatrixWorld();

  let visit = 0, hand = null, notice = null;
  let shown = -1, spin = 0, fill = 0, level = 0, act = -1, beat = 0, walk = fresh(), at = 0, seat = null, glow = null, told = 0, dead = false, clockS = 0;
  const save = () => ctx.save('seonyudo'), H = (x, z) => G().heightAt(x, z);
  function draw() { // the wheel and its water into the tail of the buffer
    if (shown < 0) return; const [x, z, yaw] = WHEELS[shown], q = wheelSpot(WHEELS[shown]), y = H(x, z), c = cos(yaw), s = sin(yaw), cr = cos(spin), sr = sin(spin);
    const put = (g, off, f) => { for (let i = 0; i < g.n; i++) { f(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); const j = (off + i) * 3; pos[j] = X; pos[j + 1] = Y; pos[j + 2] = Z; f(g.v[i * 4], g.v[i * 4 + 1], g.v[i * 4 + 2], 1); const k = (off + i) * 4; nor[k] = X; nor[k + 1] = Y; nor[k + 2] = Z; } }; let X = 0, Y = 0, Z = 0;
    put(wh, n0, (a, b, d, dir) => { const u = cr * a - sr * b, v = sr * a + cr * b; X = c * u + s * d + (dir ? 0 : q.x - ORG[0]); Y = v + (dir ? 0 : y + q.y); Z = -s * u + c * d + (dir ? 0 : q.z - ORG[1]); });
    put(gl, n0 + wh.n, (a, b, d, dir) => { const u = dir ? a : a + .42, v = dir ? b : .54 + b * max(.012, level) * .9; X = c * u + s * d + (dir ? 0 : x - ORG[0]); Y = v + (dir ? 0 : y); Z = -s * u + c * d + (dir ? 0 : z - ORG[1]); });
    for (const b of [aP, aN]) { b.clearUpdateRanges(); b.addUpdateRange(n0 * b.itemSize, (N - n0) * b.itemSize); b.needsUpdate = true; }
  }
  async function turn(i) {
    if (!openAt(ctx.hour)) return ctx.say('선유도공원은 06시부터 24시까지 열어요. 지금은 물길 바퀴가 잠겨 있어요.'); if (act >= 0) return;
    const [x, z, yaw] = WHEELS[i], q = wheelSpot(WHEELS[i]), y = H(x, z);
    const id = visit, from = ctx.st.tpFrom, h = G().hands;
    const nearby = () => from === ctx.st.tpFrom && hypot(ctx.P.x - q.x, ctx.P.z - q.z) < 1.9;
    if (dead || !nearby() || h?.busy) return;
    shown = i; act = i; level = walk.done.includes(i) ? 1 : 0; fill = level;
    let touched = false;
    const go = () => {
      if (id !== visit || act !== i || !nearby() || touched) return;
      touched = true; fill = 1; beat = 2.4; ctx.cue('switch', .4, x, z); ctx.cue('shower', .22, x, z);
    };
    const job = h?.do('valve', { x: q.x, y: y + q.y, z: q.z }, { stand: { x: q.x + sin(yaw) * .5, z: q.z + cos(yaw) * .5 }, facing: yaw + PI, hold: 2.1, touch: go });
    if (h?.busy && ctx.st.seat) hand = { h, ctl: ctx.st.seat };
    const ok = await job;
    if (id !== visit || act !== i) return; // even the same wheel can belong to a later visit
    hand = null; act = -1;
    if (!ok || !touched || !nearby()) { if (!walk.done.includes(i)) fill = level = 0; draw(); return; }
    finish(i);
  }
  function finish(i) {
    walk = turned(walk, i, clockS); ctx.say(STORY[i]); if (walk.again) return; if (!walk.end) { ctx.cue('puddle', .3); return; }
    const sv = save(), t = round(walk.time), best = walk.straight && (!sv.best || t < sv.best); if (!sv.walk) { sv.walk = 1; ctx.xp(80, '선유도 물길 따라 걷기'); } if (best) { if (sv.best) ctx.xp(20, '선유도 물길 새 기록'); sv.best = t; } ctx.keep(); ctx.cue('ripple_chime', .5);
    const id = visit; notice = setTimeout(() => { if (id !== visit) return; ctx.say(walk.straight ? best ? '💧 물이 흐르던 순서대로 다섯 곳을 모두 돌았어요. {t}, 가장 빠른 기록이에요.' : '💧 물이 흐르던 순서대로 다섯 곳을 모두 돌았어요. {t} 걸렸어요.' : '💧 옛 정수장의 다섯 곳을 모두 찾았어요. 다음에는 ①부터 물이 흐르던 순서대로 걸어 보세요.', { t: clock(t) }); walk = fresh(); }, 4200);
  }
  // ---- sitting: walking.js calls st.seat each frame and leaves the walker alone while it answers true
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  function stand() { const c = seat; if (!c) return; seat = null; const st = ctx.st; if (st.seat === c) { st.camDist = c.dist; st.seat = null; if (hypot(st.pos.x - c.x, st.pos.z - c.z) < 3) { st.pos.set(c.back[0], c.back[1], c.back[2]); st.vy = 0; } } }
  function sit(x, y, z, yaw, h, word) {
    const g = G(), st = ctx.st; if (st.seat || !ctx.foot) return; if (!openAt(ctx.hour)) return ctx.say('선유도공원은 06시부터 24시까지 열어요. 문 닫을 시간이라 앉아 쉴 수 없어요.');
    let age = 0; const ctl = dt => { age += dt || .016; if (seat !== ctl || st.mode !== 'walk' || age > .3 && MOVE.some(k => g.keys.has(k)) || hypot(st.pos.x - x, st.pos.z - z) > 4) { if (seat === ctl) stand(); else if (st.seat === ctl) st.seat = null; return false; }
      g.velVec?.set(0, 0, 0); st.pos.set(x, y, z); st.yaw = yaw; st.vy = 0; st.onGround = true; const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(st.pos); who.rotation.set(0, yaw, 0); } av?.sit?.(h); return true; };
    Object.assign(ctl, { x, z, focusY: 1.15, doing: { sit: h }, dist: st.camDist, back: [st.pos.x, st.pos.y, st.pos.z] }); seat = ctl; st.seat = ctl; st.camYaw = yaw + PI; st.camPitch = .1; st.camDist = min(st.camDist, 3.4); ctx.say(word); const sv = save(); if (!sv.sat) { sv.sat = 1; ctx.xp(15, '선유정에서 쉬기'); ctx.keep(); }
  }
  const E = []; const cand = (out, key, x, z, d, r, icon, label, run) => { const c = E[key] ||= { kind: 'sight' }; c.x = x; c.z = z; c.d = d; c.r = r; c.icon = icon; c.label = label; const id = visit; c.run = () => { if (id === visit) return run(); }; out.push(c); };
  const seats = [-2.4, -.8, .8, 2.4].map(u => pavSeat(u, -PAV.b + .5)), benches = DECKSEATS.map(([t, x]) => [dp(t, x + .75), dp(t, x + .5)]), river = PAV.yaw + PI, out1 = Math.atan2(...dp(0, 1).map((v, i) => v - dp(0, 0)[i]));
  function near(x, z, out) {
    if (dead || !ctx.foot || act >= 0) return; const y = ctx.P.y;
    WHEELS.forEach((w, i) => { const q = wheelSpot(w), d = hypot(q.x - x, q.z - z); if (d < 1.9 && abs(y - H(w[0], w[1])) < 1.5) cand(out, i, q.x, q.z, d, 1.9, '💧', walk.done.includes(i) ? tr('옛 정수장 이야기 다시 듣기') : tr('물길 바퀴 돌리기 ({n}/5)', { n: walk.done.length }), () => turn(i)); });
    if (hypot(x - PAV.x, z - PAV.z) < 6) { const f = pavFloor(H); if (abs(y - f) < .9) { let b = seats[0], bd = 9; for (const s of seats) { const d = hypot(s[0] - x, s[1] - z); if (d < bd) { bd = d; b = s; } } if (bd < 3) cand(out, 6, b[0], b[1], bd, 3, '🪑', tr('선유정에 앉아 강 보기'), () => sit(b[0], f, b[1], river, .42, '한강이 내다보이는 선유정이에요. 움직이면 일어나요.')); } }
    if (abs(y - DECK) < .8) for (let i = 0; i < benches.length; i++) { const [p, q] = benches[i], d = hypot(p[0] - x, p[1] - z); if (d < 1.9) { cand(out, 7, p[0], p[1], d, 1.9, '🪑', tr('전망데크 의자에 앉기'), () => sit(q[0], DECK, q[1], out1, .45, '선유교 끝 전망데크예요. 움직이면 일어나요.')); break; } }
  }
  function tick(dt, P) {
    if (dead) return;
    if (!mesh.parent) { ctx.scene.add(mesh); shown = -1; } clockS += dt; U.uNight.value > .02 && (U.uTime.value = (clockS / 26) % 1);
    beatT -= dt; if (beatT <= 0) { beatT = .4; slow(P); }
    if (beat > 0 || abs(fill - level) > .002) { beat = max(0, beat - dt); if (beat > .3) spin -= dt * 2.6; level += max(-dt * 1.5, min(dt * .5, fill - level)); draw(); }
  }
  let beatT = 0;
  function clearWheel() { pos.fill(0, n0 * 3); aP.clearUpdateRanges(); aP.addUpdateRange(n0 * 3, (N - n0) * 3); aP.needsUpdate = true; }
  function slow(P) {
    glow ||= ctx.scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null; U.uNight.value = glow ? min(1, glow.value) : 0;
    let b = -1, bd = 60; for (let i = 0; i < WHEELS.length; i++) { const d = hypot(WHEELS[i][0] - P.x, WHEELS[i][1] - P.z); if (d < bd) { bd = d; b = i; } } if (b !== shown && act < 0) { shown = b; if (b < 0) clearWheel(); else { fill = level = walk.done.includes(b) ? 1 : 0; draw(); } }
    const [s, v] = alongBridge(P.x, P.z), on = s > -8 && s < END + 3 && abs(v) < 4 && ctx.st.mode === 'walk' && abs(P.y - deckY(s)) < 1.2; const [a, yes] = crossed(at, s, on); at = a;
    if (on && !openAt(ctx.hour) && clockS > told) { told = clockS + 90; ctx.say('선유교와 선유도공원은 06시부터 24시까지 열어요. 지금은 문을 닫은 시간이에요.'); }
    if (yes && openAt(ctx.hour)) { const sv = save(); if (U.uNight.value > .5) { if (!sv.night) { sv.night = 1; ctx.xp(50, '불 켜진 선유교 건너기'); ctx.keep(); ctx.say('🌈 불 켜진 선유교를 걸어서 건넜어요. 빛깔이 아치를 따라 천천히 바뀌어요.'); } } else if (!sv.day) { sv.day = 1; ctx.xp(25, '선유교 건너기'); ctx.keep(); ctx.say('선유교를 걸어서 건넜어요. 해가 지면 아치에 색색의 불이 들어와요.'); } }
  }
  function leave() {
    visit++; clearTimeout(notice); notice = null; E.length = 0;
    if (hand?.h.busy && ctx.st.seat === hand.ctl) hand.h.stop?.();
    hand = null; stand(); if (shown >= 0) clearWheel();
    act = shown = -1; spin = fill = level = beat = beatT = at = 0; walk = fresh(); mesh.removeFromParent();
  }
  return { near, tick, leave, dispose() { dead = true; leave(); geo.dispose(); mat.dispose(); }, mesh, turn, get walk() { return walk; }, get seated() { return !!seat; }, act: { sitPav: () => { const f = pavFloor(H), b = seats[1]; sit(b[0], f, b[1], river, .42, '한강이 내다보이는 선유정이에요. 움직이면 일어나요.'); } }, tris: N / 3 };
}
