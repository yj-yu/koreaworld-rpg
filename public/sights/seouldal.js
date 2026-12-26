// The ride of Seouldal, the tethered balloon of Yeouido Park: buy a ticket at the booth, step into the ring shaped gondola, the crew shuts the gate
// and the winch pays out the cable. Aloft the ring can be walked all round, the city below is the game's own; six places can be found by looking at them.
// What stands still is public/nature/seouldal.js; its parts are used here again, so that the balloon that rises is the one that stood there.
//   Facts (mediahub.seoul.go.kr 2017639, culture.seoul.go.kr/night dtlId=29, make2t.kr November 2026; read December 2026): open every day of the year since April 2026,
//   12:00 to 22:00, last flight 21:30, Saturdays and Sundays of April to June and September to November from 10:00; August to October 2026 Fridays and
//   Saturdays to 23:00 (newspim 20260728). Adults 25,000 won, 13 to 18 and from 65 20,000, 3 to 12 15,000, younger free. Up to 20 riders, 130 m, about 15 minutes.
//   No winter break is announced. Rain and gusts stop it, the fare is given back.
//   Maker's speeds of the type: 50 m a minute up, 40 down (0.83 and 0.67 m/s). Here 1.25 m/s, so that a ride is five minutes and not fifteen: SHORTENED.
//   ESTIMATES: the wind limit for flights (10 m/s; the city names none), snow and fog stop it like rain, last flight 22:30 on late days, sway and lean, number of other riders.
// Draw calls: one while the ride is on (balloon, gondola and cable are one mesh), none otherwise.
import { AT, BALL, BOOTH, CAR, envelope, rig, gateLeaf, cable } from '../nature/seouldal.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { sin, cos, PI, hypot, min, max, atan2, sqrt, abs, round } = Math, T2 = 2 * PI;

export const RIDE = { top: 130, v: 1.25, a: .16, stay: 80, wind: 10 };
/** opening hours on a day: month 1 to 12, dow 0 Sunday */
export function hours(month, dow) {
  const peak = month >= 4 && month <= 6 || month >= 9 && month <= 11, late = month >= 8 && month <= 10 && (dow === 5 || dow === 6);
  return { from: peak && (dow === 0 || dow === 6) ? 10 : 12, to: late ? 23 : 22, last: late ? 22.5 : 21.5 };
}
/** fare in won by age; unknown age pays as an adult */
export const fare = age => !(age >= 0) ? 25000 : age < 3 ? 0 : age <= 12 ? 15000 : age <= 18 || age >= 65 ? 20000 : 25000;
/** why no flight may start now, or '' : 'rain' | 'wind' | 'fog' | 'early' | 'late'. W: the game's weather */
export function skies(W) {
  if (!W) return ''; const L = W.liveOn || W.climOn ? W.liveData : null;
  return W.mode === 'rain' || W.mode === 'snow' ? 'rain' : W.mode === 'wind' || L?.windSpeedMs >= RIDE.wind ? 'wind' : W.foggy || W.liveOn && L?.visM != null && L.visM < 1000 ? 'fog' : '';
}
export function closed({ hour, month, dow, weather }) { const h = hours(month, dow); return hour < h.from ? 'early' : hour >= h.last ? 'late' : skies(weather); }
/** one step of the winch. s: { phase: 'rise' | 'top' | 'down' | 'done', h, v, t } */
export function winch(s, dt, R = RIDE) {
  if (s.phase === 'rise' || s.phase === 'down') {
    const up = s.phase === 'rise', left = up ? R.top - s.h : s.h, want = min(R.v, sqrt(2 * R.a * max(0, left)) + .04); // slows down before both ends
    if (up && s.v < 0) s.v = min(0, s.v + R.a * dt * 3); else if (!up && s.v > 0) s.v = max(0, s.v - R.a * dt * 3); else s.v = up ? min(want, s.v + R.a * dt) : -min(want, -s.v + R.a * dt);
    s.h = max(0, min(R.top, s.h + s.v * dt)); if (up && s.h >= R.top - .02) { s.h = R.top; s.v = 0; s.phase = 'top'; s.t = 0; } else if (!up && s.h <= .01) { s.h = 0; s.v = 0; s.phase = 'done'; }
  } else if (s.phase === 'top') { s.t += dt; if (s.t >= R.stay) s.phase = 'down'; }
  return s;
}
/** lean of the cable from the vertical, radians [x, z]: downwind with the wind, and a slow swing that dies out near the ground */
export function sway(t, h, wind = 3, dir = 285, o = [0, 0]) {
  const k = min(1, h / 45), w = min(12, max(0, wind)), a = (dir + 180) * PI / 180, L = .0022 * w * k, S = (.0035 + .0009 * w) * k;
  o[0] = sin(a) * L + sin(t * T2 / 13.5) * S; o[1] = -cos(a) * L + sin(t * T2 / 17.2 + 1.1) * S; return o;
}
// what can be found from above: name, lat, lon
export const VIEWS = [['국회의사당', 37.53185, 126.91410], ['한강과 밤섬', 37.5385, 126.9275], ['남산서울타워', 37.55117, 126.98822], ['63빌딩', 37.51981, 126.94028], ['관악산', 37.44510, 126.96400], ['월드컵대교', 37.5503, 126.8860]];
/** index of the view a camera looks at from (x, z) with forward (fx, fz), or -1. At: [[x, z], ...] */
export function lookedAt(x, z, fx, fz, At, within = .16) { let b = -1, d = within; const l = hypot(fx, fz) || 1; for (let i = 0; i < At.length; i++) { const dx = At[i][0] - x, dz = At[i][1] - z, m = hypot(dx, dz), c = (dx * fz - dz * fx) / l / m, f = (dx * fx + dz * fz) / l / m; if (f > 0 && abs(c) < d) { d = abs(c); b = i; } } return b; }

/** walls (thicker away from the walkway than they look, so that no slow frame lets a runner through) and floor of the gondola as moving-solids.js wants them, [side, ahead] in metres; heights above the ground. The last part is the shut gate */
export function gondolaParts() {
  const { r0, r1, n, floor, net, y0 } = CAR, st = T2 / n, P = [], q = (r, a) => [sin(a) * r, cos(a) * r], ring = (a, b, i) => { const u = (i - .5) * st, v = u + st; return [q(a, u), q(a, v), q(b, v), q(b, u)]; };
  const W = { in: true, see: true, guard: 3 };
  for (let i = 0; i < n; i++) P.push({ low: y0, top: floor, pts: ring(r0 - .04, r1 + .04, i) });
  for (let i = 0; i < n; i++) P.push({ low: floor, top: net, pts: ring(r0 - .7, r0 + .02, i), ...W });
  for (let i = 1; i < n; i++) P.push({ low: floor, top: net, pts: ring(r1 - .02, r1 + .5, i), ...W });
  P.push({ low: floor, top: net, pts: ring(r1 - .02, r1 + .5, 0), ...W }); return P;
}
const WHY = { rain: '비나 눈이 와서 서울달이 쉬고 있어요. 날이 개면 다시 떠요.', wind: '바람이 세서 서울달이 쉬고 있어요. 바람이 잦아들면 다시 떠요.', fog: '안개가 짙어서 서울달이 쉬고 있어요. 안개가 걷히면 다시 떠요.' };

export function create(ctx) {
  const G = ctx.G, [cx, cz, yaw] = AT, FX = sin(yaw), FZ = cos(yaw), at = (u, v) => [cx + cos(yaw) * u + sin(yaw) * v, cz - sin(yaw) * u + cos(yaw) * v], booth = at(BOOTH[0], BOOTH[1] + 1.95), gate = at(0, CAR.r1 + 1), views = VIEWS.map(v => ctx.xz(v[1], v[2]));
  const parts = gondolaParts(), open = parts.slice(0, -1), S = { phase: 'idle', h: 0, v: 0, t: 0 }, lean = [0, 0], buyAt = {}, gateAt = {}, dropAt = {}, rec = () => ctx.save('seouldal');
  let body = null, mesh = null, making = false, mat = null, base = NaN, clock = 0, wait = 0, aboard = false, off = 0, hold = 0, look = -1, busy = false, crew = null, crewKey = '', snd = null, hide = 0, asked = false, half = false, checkT = 0, hinted = false;
  let dead = false, visit = 0, held = 0, hand = null, cancelBuild = null, registry = null, host = null;
  const uGlow = { value: 0 }; let lamp = null;
  const dow = () => new Date(Date.now() + 324e5).getUTCDay(), why = () => closed({ hour: ctx.hour, month: ctx.month, dow: dow(), weather: G().weather });
  const age = () => { const n = G().npc, N = typeof n === 'function' ? n() : n; return +N?.life?.n?.age; }, price = () => fare(age()), won = n => n.toLocaleString('en-US');
  const flying = () => S.phase === 'rise' || S.phase === 'top' || S.phase === 'down';
  function tellClosed(w) { const h = hours(ctx.month, dow()); if (WHY[w]) ctx.say(WHY[w]); else ctx.say('서울달은 {a}시부터 {b}시까지 떠요. 마지막 탑승은 {c}이에요.', { a: h.from, b: h.to, c: `${h.last | 0}:30` }); }

  // ---- the moving balloon: one mesh, built in small steps when a ticket is bought or the player comes near
  // A new visit can start before the old renderer's compile promise settles.
  function pause() {
    return new Promise(resolve => {
      const id = setTimeout(() => { cancelBuild = null; resolve(); });
      cancelBuild = () => { clearTimeout(id); resolve(); };
    });
  }
  async function build() {
    if (dead || mesh || making) return;
    const here = visit; making = true;
    try {
      const T = ctx.THREE, s = ctx.sculpt();
      for (const _ of envelope(s, .75, true)) { await pause(); if (visit !== here) return; }
      for (const _ of rig(s, s, true)) { await pause(); if (visit !== here) return; }
      gateLeaf(s); cable(s, -RIDE.top - 4, BALL.ring - 1.2); await pause(); if (visit !== here) return;
      const d = s.done(), g = new T.BufferGeometry(); for (let i = 0; i < d.n; i++) d.c[i * 4 + 3] = d.k[i * 4 + 1]; // alpha of the colour: how much a corner glows after dark
      g.setAttribute('position', new T.BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.BufferAttribute(d.v, 4, true)); g.setAttribute('color', new T.BufferAttribute(d.c, 4, true)); g.computeBoundingSphere();
      mat = new T.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = p => { p.uniforms.uMoon = uGlow; p.fragmentShader = 'uniform float uMoon;\n' + p.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vColor.a * uMoon * 2.2;'); }; mat.customProgramCacheKey = () => 'seouldal';
      mesh = new T.Mesh(g, mat); mesh.name = 'sight-seouldal'; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; ctx.scene.add(mesh);
      try { await G().renderer?.compileAsync?.(mesh, G().camera, ctx.scene); } catch { /* compiled at first sight then */ }
    } finally { if (here === visit) making = false; }
  }
  function release() {
    visit++;
    if (hand?.h.busy && ctx.st.seat === hand.ctl) hand.h.stop?.();
    hand = null; cancelBuild?.(); cancelBuild = null; making = busy = false;
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose(); mesh = mat = null; }
    if (body) registry.remove(body);
    body = registry = lamp = null; base = NaN; checkT = off = hide = 0; hinted = false;
  }
  function glow() { lamp ||= ctx.scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null; uGlow.value = lamp ? lamp.value : 0; }
  // the still balloon of the park gives way and comes back
  function still(on) { const u = ctx.scene.userData; u.seouldalUp = !on; if (!on) { const b = u.nature?.built?.get('seouldal:ball'); if (b) b.R = -1e9; } }
  const up = { x: 0, y: 1, z: 0 }; let vU = null, vY = null, qT = null, qY = null;
  function pose(dt) {
    const L = G().weather?.liveData; clock += dt; sway(clock, S.h, L?.windSpeedMs ?? 3, L?.windDirDeg ?? 285, lean); const l = hypot(lean[0], 1, lean[1]); up.x = lean[0] / l; up.y = 1 / l; up.z = lean[1] / l;
    const x = cx + up.x * S.h, y = base + up.y * S.h, z = cz + up.z * S.h, ahead = -(up.x * FX + up.z * FZ) / up.y, side = -(up.x * FZ - up.z * FX) / up.y;
    if (body) registry.move(body, x, y, z, FX, FZ, ahead, side);
    if (mesh?.visible) { const T = ctx.THREE; vU ||= new T.Vector3(); vY ||= new T.Vector3(0, 1, 0); qT ||= new T.Quaternion(); qY ||= new T.Quaternion().setFromAxisAngle(vY, yaw); mesh.quaternion.setFromUnitVectors(vY, vU.set(up.x, up.y, up.z)).multiply(qY); mesh.position.set(x, y, z); }
  }
  function ground() { // stand the gondola on the ground of the finest tile there is
    const g = G(); if (!g.streamer?.hasTerrainAt || !g.streamer.hasTerrainAt(cx, cz)) return; const y = g.heightAt(cx, cz), reg = solidsOf(); if (!reg) return; if (reg !== registry) {
      if (body) registry.remove(body);
      registry = reg; body = reg.add(parts); body.parts = open; base = NaN;
    } if (y !== base) { base = y; pose(0); }
  }

  // ---- other riders and the pilot, kept in their places on the ring
  const YAW = a => yaw + a, place = {};
  function people(near) {
    const g = G(), n = g.npc, N = typeof n === 'function' ? n() : n; if (host && (host !== N || !near || !body || N?.guestOnly || g.home?.room)) {
      if (host.guests === crew) host.guests = []; host = crew = null; crewKey = '';
    }
    if (!N || !near || !body || N.guestOnly || g.home?.room) return;
    if (N.guests?.length && N.guests !== crew) return; const h = ctx.hour, w = why(), key = w ? 'x' : (h | 0) + '/' + (rec().rides | 0);
    if (key !== crewKey && !flying()) { crewKey = key; crew = []; if (!w) { const k = h < 15 ? 2 : h < 18 ? 3 : 4; for (let i = 0; i <= k; i++) { const a = i ? PI * (.42 + 1.16 * (i - 1) / max(1, k - 1)) : .55; crew.push({ id: `seouldal/${i ? key + '/' + i : 'pilot'}`, seatHeight: .46, mode: 'stand', duty: !i, a, y: -1e4 }); } } }
    if (!crew) return; for (const q of crew) { registry.place(body, [sin(q.a) * 2.62, CAR.floor, cos(q.a) * 2.62], place); q.x = place.x; q.y = place.y; q.z = place.z; q.yaw = YAW(q.duty && !flying() ? q.a - 1.2 : q.a); } N.guests = crew; host = N;
  }

  // ---- sound: wind in the net and the winch, both made here and only while the ride is on
  function sound(on) {
    const A = globalThis.__koopAC, ok = on && globalThis.__koopSfx?.on && A?.state === 'running'; if (!ok) { if (snd) { const o = snd; snd = null; o.w.gain.setTargetAtTime(0, A.currentTime, .3); o.m.gain.setTargetAtTime(0, A.currentTime, .2); setTimeout(() => { for (const x of o.src) try { x.stop(); } catch { /* ended */ } }, 1500); } return; }
    if (!snd) {
      const n = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = A.createBufferSource(), f = A.createBiquadFilter(), w = A.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .7; w.gain.value = 0; s.connect(f).connect(w).connect(A.destination); s.start();
      const o = A.createOscillator(), p = A.createOscillator(), lp = A.createBiquadFilter(), m = A.createGain(); o.type = 'sawtooth'; p.type = 'triangle'; o.frequency.value = 58; p.frequency.value = 116.7; lp.type = 'lowpass'; lp.frequency.value = 420; m.gain.value = 0; o.connect(lp); p.connect(lp); lp.connect(m).connect(A.destination); o.start(); p.start(); snd = { src: [s, o, p], f, w, m, o };
    }
    const ws = G().weather?.liveData?.windSpeedMs ?? 3, t = A.currentTime, k = min(1, S.h / 100); snd.w.gain.setTargetAtTime(.012 + k * (.035 + .006 * ws) * (1 + .35 * sin(clock * .9) * sin(clock * .37)), t, .4); snd.f.frequency.setTargetAtTime(330 + 160 * sin(clock * .6) + 20 * ws, t, .4); snd.m.gain.setTargetAtTime(abs(S.v) > .03 ? .05 * (1 - .8 * k) : 0, t, .25); snd.o.frequency.setTargetAtTime(38 + 22 * abs(S.v) / RIDE.v, t, .3);
  }

  // ---- the eye at the rail: while the camera is pulled in close the view is the rider's own (wheel, pinch or C changes it)
  let hidden = null, view = null;
  function reveal() {
    if (hidden) hidden.person.visible = hidden.visible;
    hidden = null;
  }
  const eye = { model: null, step() {}, dispose() {}, // fleet.js drives the views of aircraft by these
    apply(camera, tgt) {
      const st = ctx.st;
      if (st.airView !== eye || dead) return;
      const who = G().getPerson?.(), on = st.camDist <= 3.2 && st.mode === 'walk';
      if (!on || hidden?.person !== who) reveal();
      if (!on) return;
      if (who) { hidden ||= { person: who, visible: who.visible }; who.visible = false; }
      const c = cos(st.camPitch), fx = -sin(st.camYaw) * c, fz = -cos(st.camYaw) * c, fy = -sin(st.camPitch); camera.position.set(st.pos.x + fx * .22, st.pos.y + 1.62, st.pos.z + fz * .22); tgt.set(camera.position.x + fx, camera.position.y + fy, camera.position.z + fz);
    },
    next() { if (view && ctx.st.airView === eye) view.zoom = ctx.st.camDist = ctx.st.camDist <= 3.2 ? 7 : 2.6; }, act: () => false,
  };
  function camera(on) {
    const st = ctx.st;
    if (on) {
      if (st.airView) return;
      view = { st, dist: st.camDist, pitch: st.camPitch, zoom: 2.6 };
      st.airView = eye; st.camDist = view.zoom; st.camPitch = .12;
    } else {
      if (view?.st.airView === eye) {
        const prev = view.st;
        prev.airView = null;
        if (prev.camDist === view.zoom) prev.camDist = view.dist;
        if (prev.camPitch === .12) prev.camPitch = view.pitch;
      }
      reveal(); view = null;
    }
  }

  // ---- the ride
  async function buy(p) {
    if (busy || dead) return true;
    const g = G(), here = visit, from = ctx.st.tpFrom, who = () => (typeof g.npc === 'function' ? g.npc() : g.npc)?.life?.n?.uuid, person = who();
    const valid = () => here === visit && !ctx.signal?.aborted && from === ctx.st.tpFrom && person === who() && ctx.foot &&
      hypot(ctx.P.x - p[0], ctx.P.z - p[1]) < (p === booth ? 2.4 : 1.7);
    if (!valid()) return true;
    const w = why(), r = rec();
    if (r.ticket) {
      if (!w) { ctx.say('표가 있어요. 문으로 들어가 곤돌라에 타면 떠나요.'); return true; }
      // Keep the ticket when leaving cancels the refund or the wallet is unavailable.
      const back = r.ticket;
      busy = true;
      try {
        if (await ctx.pay(-back, null, null, () => valid() && r.ticket === back && !!why())) {
          r.ticket = 0; ctx.keep();
          if (valid()) ctx.say('오늘은 못 떠서 표값 {n}원을 돌려받았어요.', { n: won(back) });
        }
      } finally { if (here === visit) busy = false; }
      return true;
    }
    if (w) { tellClosed(w); return true; }
    busy = true; try {
      const h = g.hands, n = price();
      if (p === booth && h?.do) {
        const job = h.do('use_at', { x: booth[0] - sin(yaw) * .55, y: ctx.P.y + 1.05, z: booth[1] - cos(yaw) * .55 }, { facing: yaw + PI, hold: .4, away: .5 });
        if (h.busy && ctx.st.seat) hand = { h, ctl: ctx.st.seat };
        if (!await job) return true;
      }
      if (!valid() || n && !await ctx.pay(n, null, null, valid)) return true;
      r.ticket = n || 1; ctx.keep(); if (!valid()) return true;
      build(); ctx.say('서울달 표를 샀어요. 노란 문으로 곤돌라에 타면 떠나요.');
    } finally { if (here === visit) { hand = null; busy = false; } } return true;
  }
  function begin() { if (dead || !mesh || !body || S.phase !== 'idle') return; const r = rec(); held = r.ticket; r.ticket = 0; ctx.keep(); S.phase = 'wait'; S.h = S.v = S.t = 0; wait = 3.2; asked = half = false; look = -1; hold = 0; body.parts = parts; mesh.visible = true; pose(0); still(false); ctx.cue('switch', .5); ctx.say('문을 닫아요. 천천히 올라가니 난간을 잡으세요.'); }
  function end() { if (S.phase === 'wait' && held) { rec().ticket = held; ctx.keep(); } held = 0; S.phase = 'idle'; S.h = S.v = 0; body.parts = open; pose(0); still(true); hide = .7; camera(false); sound(false); }
  function landed() {
    body.parts = open; S.phase = 'land'; sound(false); camera(false); const r = rec(), first = !r.rides; r.rides = (r.rides | 0) + 1; ctx.keep(); ctx.cue('lift_ding', .5); if (!aboard) return;
    ctx.say('땅에 닿았어요. 열린 문으로 내리세요.'); if (first) ctx.xp(120, '서울달을 처음 탔어요');
  }
  function down(said) { if (S.phase === 'rise' || S.phase === 'top') { S.phase = 'down'; asked = true; if (said) ctx.say(said); ctx.cue('switch', .4); } return true; }
  function find(dt, P) {
    if (S.h < 45 || !aboard) return; const y = ctx.st.camYaw, i = lookedAt(P.x, P.z, -sin(y), -cos(y), views); if (i !== look) { look = i; hold = 0; return; } if (i < 0) return; hold += dt; if (hold < 1.1 || hold - dt >= 1.1) return;
    const r = rec(), seen = r.seen ||= {}, k = VIEWS[i][0], km = (hypot(views[i][0] - P.x, views[i][1] - P.z) / 1000).toFixed(1), name = ctx.tr(k), had = seen[k]; if (!had) { seen[k] = 1; ctx.keep(); ctx.cue('shutter', .35); } const n = VIEWS.filter(v => seen[v[0]]).length;
    if (had) return void ctx.say('{a}, {b}km', { a: name, b: km }); ctx.say('찾았어요! {a}, {b}km ({n}/{m})', { a: name, b: km, n, m: VIEWS.length }); if (n === VIEWS.length && !r.all) { r.all = 1; ctx.keep(); ctx.xp(150, '하늘에서 서울의 명소를 모두 찾았어요'); }
  }
  const runBooth = () => buy(booth), runGate = () => buy(gate), runDown = () => Promise.resolve(down('조종사가 알겠다고 해요. 이제 내려가요.')), stand = {};
  const label = () => { const w = why(), r = rec(); return r.ticket ? (w ? '표값 돌려받기' : '표 확인하기') : w ? '운항 안내 보기' : '표 사기 ({n}원)'; };
  function offer(o, x, z, d, r, text, run, s) { o.kind = 'sight'; o.x = x; o.z = z; o.d = d; o.r = r; o.icon = '🌕'; o.name = ctx.tr('서울달'); o.label = ctx.tr(text, { n: won(price()) }); const id = visit; o.run = () => id === visit ? run() : Promise.resolve(true); if (s) { o.s = s; o.low = -1; } return o; }

  return {
    get state() { return S; }, get body() { return body; }, get mesh() { return mesh; }, get aboard() { return aboard; }, begin, down, build,
    near(x, z, out) {
      if (dead) return;
      if (S.phase === 'rise' || S.phase === 'top') { if (aboard && S.h > 4) out.push(offer(dropAt, x, z, .2, 2, '내려 달라고 하기', runDown, stand)); return; } if (S.phase !== 'idle' || aboard && rec().ticket) return;
      let d = hypot(x - booth[0], z - booth[1]); if (d < 2.4) out.push(offer(buyAt, booth[0], booth[1], d, 2.4, label(), runBooth));
      else if (!rec().ticket && (d = hypot(x - gate[0], z - gate[1])) < 1.7) out.push(offer(gateAt, gate[0], gate[1], d, 1.7, label(), runGate));
    },
    tick(dt, P) {
      if (dead) return;
      if ((checkT -= dt) <= 0) { checkT = .5; if (S.phase === 'idle') ground(); if (!body) return; const d = hypot(P.x - cx, P.z - cz); if (d < 60 && !mesh && !making && (rec().ticket || d < 25)) build(); if (mesh) glow(); if (S.phase === 'idle' || S.phase === 'land') people(d < 45); if (flying() && !asked) { const w = skies(G().weather); if (w) down(w === 'rain' ? '비가 와서 일찍 내려가요.' : w === 'wind' ? '바람이 세져서 일찍 내려가요.' : '안개가 짙어져서 일찍 내려가요.'); } }
      if (!body) return;
      if (hide > 0) { if (ctx.scene.userData.nature?.built?.has('seouldal:ball') || hypot(P.x - cx, P.z - cz) > 280 || !ctx.scene.userData.nature) hide -= dt; if (hide <= 0 && mesh) mesh.visible = false; }
      if (S.phase === 'idle') { // with a ticket, a moment inside the ring starts the ride
        const d = hypot(P.x - cx, P.z - cz); aboard = d < CAR.r1 && d > CAR.r0 - .1 && ctx.foot && abs(P.y - base - CAR.floor) < .3; if (!aboard || !mesh || !rec().ticket) { off = 0; hinted &&= aboard; if (aboard && !rec().ticket && !hinted) { hinted = true; const w = why(); if (w) tellClosed(w); else ctx.say('표를 사면 곤돌라가 떠나요.'); } return; }
        if ((off += dt) > .9) { const w = why(); off = 0; if (w) { if (!hinted) { hinted = true; tellClosed(w); } } else begin(); } return;
      }
      aboard = ctx.st.mode === 'walk' && registry.under(P, 1.6) === body;
      if (S.phase === 'wait') { if (!aboard) return end(); if ((wait -= dt) <= 0) { S.phase = 'rise'; camera(true); ctx.cue('lift_ding', .4); } }
      else if (S.phase === 'land') { if (!aboard) end(); return; }
      else {
        const was = S.phase; winch(S, dt); if (aboard) { off = 0; camera(true); } else if ((off += dt) > 2) { camera(false); if (S.phase !== 'done') { S.phase = 'down'; if (hypot(P.x - cx, P.z - cz) > 60) { S.h = max(0, S.h - 6 * dt); } } } // whoever flew off leaves the winch to bring it down
        if (!half && S.phase === 'rise' && S.h > 60) { half = true; ctx.say('바깥을 바라보면 무엇이 보이는지 알려 드려요. 고리를 따라 한 바퀴 걸어 보세요.'); }
        if (was === 'rise' && S.phase === 'top') ctx.say('지상 130미터예요. 잠시 머물렀다가 내려가요.'); if (was === 'top' && S.phase === 'down' && !asked) ctx.say('이제 천천히 내려가요.');
        find(dt, P); if (S.phase === 'done') landed();
      }
      pose(dt); people(true); sound(flying() && aboard); if (S.phase === 'land' && !aboard) end();
    },
    leave() {
      if (S.phase !== 'idle' && body) end();
      camera(false); people(false); sound(false); aboard = false; release();
    },
    dispose() { if (dead) return; dead = true; this.leave(); },
  };
}
