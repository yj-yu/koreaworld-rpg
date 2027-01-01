// Things to do at hongdae-play besides busking: a claw machine whose dolls are bodies with weight, a photo booth, a wall to spray, a dance battle, a slide.
// Prices are estimates (claw 1,000 won a go, four pictures 4,000 won). The grip of the claw changes from go to go, as on the street.
import { shapes } from './shapes.js';
import { grabKeys, panel, board, flash, strip, ownEyes, clamp } from './hongdae-play-kit.js';
import { wallCanvas } from './hongdae-play-art.js';
import { holdMusic } from './hongdae-play-music.js';
const { sin, cos, PI, min, max, abs, random, hypot, sqrt } = Math, D = document;

// ---- doll: a small bear, .19 m tall, about its own middle. Kept under 260 triangles
export function dollShape(THREE) {
  const S = shapes(THREE), w = '#ffffff', p = '#e9dfd2'; S.ball(0, -.028, 0, .058, w, 9, .98).ball(0, .052, .004, .05, w, 9, .92).ball(0, .04, .045, .021, p, 6, .8).ball(.036, .09, 0, .018, w, 6).ball(-.036, .09, 0, .018, w, 6).ball(.053, -.015, .022, .021, w, 6, 1.5).ball(-.053, -.015, .022, .021, w, 6, 1.5).ball(.034, -.076, .03, .024, w, 6, .9).ball(-.034, -.076, .03, .024, w, 6, .9).ball(0, .046, .064, .007, '#241a18', 4);
  for (const s of [-1, 1]) S.ball(s * .02, .06, .047, .0065, '#241a18', 4); return S.geometry();
}
export const DOLL = ['#d98f6a', '#f0c9d3', '#8fb7cf', '#e7d9a8', '#b8a2cf', '#a9c79a', '#c96a5c', '#f1ede2', '#8a6a52'];

/** m: { x, y, z, yaw } foot of the playable machine, its front toward yaw. Inside: play box in metres of the machine */
export const BOX = { w: .35, d: .33, floor: .86, top: 1.66, hole: [-.13, .12] }; // half width, half depth, the hole is the front left corner
export function createClaw(K, { band, m, geometry, onWin }) {
  const g = K.g, st = g.st, THREE = K.THREE, N = 11, R = .066, c0 = cos(m.yaw), s0 = sin(m.yaw), W = (x, y, z) => [m.x + c0 * x + s0 * z, m.y + y, m.z - s0 * x + c0 * z];
  const O = new THREE.Object3D(), col = new THREE.Color(); let dolls = null, claw = null, S = null, busy = false, tries = 0, open0 = null, open1 = null;
  const B = []; const inHole = b => b.x < BOX.hole[0] && b.z > BOX.hole[1];
  const fillBox = () => { for (let i = B.length; i < N; i++) { let x, z; do { x = (random() * 2 - 1) * (BOX.w - R); z = (random() * 2 - 1) * (BOX.d - R); } while (x < BOX.hole[0] + R && z > BOX.hole[1] - R); B.push({ x, z, y: BOX.floor + R + i * .05, vx: 0, vy: 0, vz: 0, a: random() * 6.28, b: random() * 1.2 - .6, w: 0, c: DOLL[random() * DOLL.length | 0], held: 0 }); } };
  function build() {
    dolls = K.add(new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), N + 1)); dolls.name = 'hongdae-play-dolls'; dolls.frustumCulled = false; dolls.count = 0;
    // three prongs under a round head, on a rod that goes up into the roof. Two poses of the same points: open and shut
    const make = k => { const q = shapes(THREE), a = '#c9ccd0'; q.tube(0, .045, 0, .034, .03, .05, a, 10).tube(0, .095, 0, .012, .012, .75, '#8c9094', 6); for (let i = 0; i < 3; i++) { const t = i / 3 * 6.283 + .5, X = sin(t), Z = cos(t), r1 = .05 + .055 * k, r2 = .012 + .085 * k; q.bar([X * .022, .055, Z * .022], [X * r1, .005, Z * r1], .0055, a, 5).bar([X * r1, .005, Z * r1], [X * r2, -.075, Z * r2], .005, a, 5).ball(X * r2, -.078, Z * r2, .008, '#d9574f', 5); } return q.geometry(); };
    const go = make(1), gs = make(0); open1 = go.attributes.position.array.slice(); open0 = gs.attributes.position.array; claw = K.add(new THREE.Mesh(go, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .5 }))); claw.name = 'hongdae-play-claw'; for (const q of [dolls, claw]) { q.userData.place = K.site.id; q.receiveShadow = false; } fillBox(); for (let i = 0; i < 90; i++) step(1 / 60); dress(); }
  const dress = () => { B.forEach((b, i) => dolls.setColorAt(i, col.set(b.c))); dolls.instanceColor && (dolls.instanceColor.needsUpdate = true); draw(); };
  function draw() { B.forEach((b, i) => { const p = W(b.x, b.y, b.z); O.position.set(...p); O.rotation.set(b.b, m.yaw + b.a, b.w * .4); O.updateMatrix(); dolls.setMatrixAt(i, O.matrix); }); dolls.count = B.length; dolls.instanceMatrix.needsUpdate = true; if (S) { claw.position.set(...W(S.x + S.sx, S.y, S.z + S.sz)); claw.rotation.set(0, m.yaw, 0); const a = claw.geometry.attributes.position; if (S.k !== S.kd) { for (let i = 0; i < a.array.length; i++) a.array[i] = open0[i] + (open1[i] - open0[i]) * S.k; a.needsUpdate = true; S.kd = S.k; } } }
  // bodies: balls of doll size with weight, pushed apart, rubbing on floor and each other
  function step(dt) {
    let won = null; for (const b of B) { if (b.held) continue; b.vy -= 9.81 * dt; const f = Math.exp(-dt * (b.low ? 9 : .6)); b.vx *= f; b.vz *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.low = 0; }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, o = 2 * R * .96 - d; if (o > 0) { const k = o / d * .5, wa = a.held ? 0 : b.held ? 2 : 1, wb = b.held ? 0 : a.held ? 2 : 1; a.x -= dx * k * wa; a.y -= dy * k * wa; a.z -= dz * k * wa; b.x += dx * k * wb; b.y += dy * k * wb; b.z += dz * k * wb; const v = ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy + (b.vz - a.vz) * dz) / d; if (v < 0) { const q = v / d * .55; a.vx += dx * q * wa; a.vy += dy * q * wa; a.vz += dz * q * wa; b.vx -= dx * q * wb; b.vy -= dy * q * wb; b.vz -= dz * q * wb; } if (dy < 0) a.low = 1; else b.low = 1; } }
      for (const b of B) { if (b.held) continue; const h = inHole(b), fl = h ? .3 : BOX.floor; const hw = BOX.w - R * .9, hd = BOX.d - R * .9; if (b.x < -hw) { b.x = -hw; b.vx *= -.2; } if (b.x > hw) { b.x = hw; b.vx *= -.2; } if (b.z < -hd) { b.z = -hd; b.vz *= -.2; } if (b.z > hd) { b.z = hd; b.vz *= -.2; } if (h && b.y < BOX.floor) { b.x = min(b.x, BOX.hole[0] - .01); b.z = max(b.z, BOX.hole[1] + .01); } if (b.y < fl + R) { b.y = fl + R; if (b.vy < 0) b.vy *= -.12; b.low = 1; if (h) won = b; } }
    }
    for (const b of B) { const v = hypot(b.vx, b.vz); b.a += b.vx * dt * 3; b.w += (clamp(b.vz * 2, -.8, .8) - b.w) * min(1, dt * 6); if (v < .02 && b.low) b.vx = b.vz = 0; } return won;
  }
  // ---- one go
  async function play() {
    if (busy || S) return; busy = true; const ok = await K.pay(1000); busy = false; if (!ok || K.closed) return; tries++; for (let i = B.length; i--;) if (inHole(B[i]) && B[i].y < BOX.floor) B.splice(i, 1); fillBox(); dress(); band.ding(1); K.cue('kiosk_tap', .4);
    const p = W(0, 0, BOX.d + .62), y = K.ground(p[0], p[2], m.y), J = W(-.08, .98, .44), at = { x: p[0], y, z: p[2], yaw: m.yaw + PI };
    S = { x: BOX.hole[0] - .08, z: BOX.hole[1] + .06, y: BOX.top - .2, k: 1, kd: 1, sx: 0, sz: 0, vx: 0, vz: 0, ph: 'aim', t: 0, left: 20, hold: null, keys: new Set(), grip: .5 + random() * .65, got: null, off: null, won: null };
    S.hold = K.hold(at, { doing: 'use_at', arg: { k: 1 }, onStop: () => end() }); if (st.seat?.doing) st.seat.doing.at = { point: { x: J[0], y: J[1], z: J[2] } };
    S.back = ownEyes(g, at.yaw, .42); const press = (code, down) => { const c = { KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight', Enter: 'Space', KeyE: 'Space' }[code] || code; if (c === 'Escape') { if (down) S?.hold.stop(); return true; } if (!/^(Arrow(Up|Down|Left|Right)|Space)$/.test(c)) return false; if (!S) return true; down ? S.keys.add(c) : S.keys.delete(c); if (c === 'Space' && down && S.ph === 'aim') { S.ph = 'down'; S.t = 0; band.blip(76); } return true; };
    S.press = press; S.free = grabKeys(press); S.ui = panel(K.tr('집게를 인형 바로 위로 옮기고 내려요'), [[['◀', 'ArrowLeft'], ['▲', 'ArrowUp'], ['▼', 'ArrowDown'], ['▶', 'ArrowRight'], [K.tr('집게 내리기'), 'Space', 'on'], ['✕', () => S?.hold.stop()]]], press); claw.visible = true;
  }
  function end() { const s = S; if (!s) return; if (s.got) s.got.held = 0; s.free?.(); s.ui?.close(); s.back?.(); S = null; claw.visible = false; }
  function current(s) {
    if (S !== s) return false;
    if (!K.closed && s.hold.on) return true;
    s.hold.stop();
    return false;
  }
  async function result(s) {
    if (!current(s)) return;
    const won = s.won;
    s.ph = 'done';
    if (won) {
      band.ding(1);
      s.ui.text(K.tr('뽑았다! 밑에서 꺼내요'));
      B.splice(B.indexOf(won), 1);
      dress();
      // The win belongs to the player at the chute. A later visit owns its own hands.
      K.reward('claw', 40, { fx: 'fun', icon: '🧸' });
    } else {
      band.ding(0);
      s.ui.text(K.tr(s.near ? '아, 거의 됐는데!' : '빈손이네요'));
    }
    await new Promise(r => setTimeout(r, 900));
    if (!current(s)) return;
    if (won) {
      s.hold.stop();
      onWin(won.c);
      fillBox();
      dress();
      return;
    }
    const i = await K.ask('행운 인형뽑기', s.near ? '집게 힘이 풀렸어요. 한 번 더 할까요?' : '인형 머리 바로 위에서 내려야 잡혀요.', ['한 번 더 (1,000원)'], '그만하기');
    if (!current(s)) return;
    s.hold.stop();
    if (i === 0 && !K.closed) play();
  }
  return {
    get playing() { return !!S; }, get state() { return S; }, B, play, get dolls() { return dolls; }, get tries() { return tries; },
    prompt: { ...(() => { const p = W(0, 0, BOX.d + .62); return { x: p[0], z: p[2] }; })(), r: 1.5, icon: '🧸', label: '인형뽑기 (1,000원)', ok: () => !S && !busy && K.onFoot(), run: play },
    tick(dt) {
      const near = K.away(m) < 13; if (!dolls) { if (!near) return; build(); claw.visible = false; } dolls.visible = near; if (!S) return; const s = S; s.t += dt; const n = max(1, Math.ceil(dt / .012)), h = dt / n;
      for (let i = 0; i < n && S; i++) {
        let ax = 0, az = 0; const lim = [BOX.w - .07, BOX.d - .07], v0 = .27;
        if (s.ph === 'aim') { ax = (s.keys.has('ArrowRight') ? 1 : 0) - (s.keys.has('ArrowLeft') ? 1 : 0); az = (s.keys.has('ArrowDown') ? 1 : 0) - (s.keys.has('ArrowUp') ? 1 : 0); s.left -= h; if (s.left <= 0) { s.ph = 'down'; s.t = 0; } }
        else if (s.ph === 'home') { const dx = BOX.hole[0] - .1 - s.x, dz = BOX.hole[1] + .09 - s.z; ax = clamp(dx * 12, -1, 1); az = clamp(dz * 12, -1, 1); if (abs(dx) + abs(dz) < .02 && s.t > .3) { s.ph = 'open'; s.t = 0; } }
        const jx = s.vx, jz = s.vz; s.vx += (ax * v0 - s.vx) * min(1, h * 9); s.vz += (az * v0 - s.vz) * min(1, h * 9); s.x = clamp(s.x + s.vx * h, -lim[0], lim[0]); s.z = clamp(s.z + s.vz * h, -lim[1], lim[1]);
        // the claw hangs on a cable: it lags and swings
        s.wx = (s.wx || 0) + (-(s.vx - jx) / h * .5 - s.sx * 60 - (s.wx || 0) * 2.2) * h; s.wz = (s.wz || 0) + (-(s.vz - jz) / h * .5 - s.sz * 60 - (s.wz || 0) * 2.2) * h; s.sx += s.wx * h; s.sz += s.wz * h; const cx = s.x + s.sx, cz = s.z + s.sz;
        if (s.ph === 'down') { s.y -= .42 * h; let top = BOX.floor + .085; for (const b of B) if (hypot(b.x - cx, b.z - cz) < .055) top = max(top, b.y + .028); if (s.y <= top) { s.y = top; s.ph = 'shut'; s.t = 0; K.cue('kiosk_tap', .2); } }
        else if (s.ph === 'shut') { s.k = max(0, 1 - s.t / .5); if (s.t > .55) { let best = null, bd = .066; for (const b of B) { const d = hypot(b.x - cx, b.z - cz) + max(0, abs(b.y - s.y + .03) - .05); if (d < bd) { bd = d; best = b; } } s.near = !!best; if (best) { best.held = 1; s.got = best; s.k = .38; s.off = [best.x - cx, best.y - s.y, best.z - cz]; s.hug = s.grip * (1.12 - bd / .1); } s.ph = 'up'; s.t = 0; } }
        else if (s.ph === 'up') { s.y = min(BOX.top - .2, s.y + .34 * h); if (s.y >= BOX.top - .2) { if (!s.jolt) { s.jolt = 1; s.wx += .16 * (random() - .5); s.t = 0; } if (s.t > .3) { s.ph = 'home'; s.t = 0; } } }
        else if (s.ph === 'open') { if (s.got) { const b = s.got; b.held = 0; b.vx = s.vx; b.vz = s.vz; b.vy = 0; s.got = null; s.drop = 1; } s.k = min(1, s.k + h * 3.2); if (s.t > 1.5) { result(s); } }
        if (s.got) { const b = s.got, need = .44 + hypot(s.wx || 0, s.wz || 0) * .75 + (s.ph === 'up' && s.y > BOX.top - .23 ? .1 : 0); s.off[1] -= max(0, need - s.hug) * h * .42; b.x = clamp(cx + s.off[0], -BOX.w + R, BOX.w - R); b.y = s.y + s.off[1]; b.z = clamp(cz + s.off[2], -BOX.d + R, BOX.d - R); b.vx = b.vy = b.vz = 0; if (s.off[1] < -.098) { b.held = 0; b.vx = s.vx; b.vz = s.vz; s.got = null; s.k = 0; } }
        const w = step(h); if (w && !s.won && s.ph !== 'done') { s.won = w; result(s); }
      }
      if (S === s) { if (s.ph === 'aim') s.ui.text(K.tr('집게를 인형 바로 위로 옮기고 내려요') + '  ' + Math.ceil(s.left)); if (s.ph === 'aim' && hypot(s.vx, s.vz) > .05 || s.ph === 'up' || s.ph === 'down') if ((s.hum = (s.hum || 0) - dt) < 0) { s.hum = .15; band.motor(1); } const e = K.g.st; if (performance.now() - (e.lastMouse || 0) > 1500) { e.camPitch += ((s.ph === 'done' ? .75 : .42 + (BOX.top - .2 - s.y) * .25) - e.camPitch) * min(1, dt * 3); } }
      draw();
    },
    dispose() { S?.hold.stop(); end(); },
  };
}

// ---- a doll in the arms
export function createDoll(K, geometry) {
  const g = K.g, st = g.st; let mesh = null, bones = null;
  const drop = () => { if (!mesh) return; g.hands?.carry?.(null); K.drop(mesh); mesh = null; };
  const inside = (b, p) => { for (let o = b; o; o = o.parent) { if (o.visible === false) return false; if (o === p) return true; } return false; };
  const hand = (n, e) => { const b = bones[n], u = bones[e]; if (!b) return null; b.updateWorldMatrix(true, false); const a = b.matrixWorld.elements, q = u?.matrixWorld.elements; if (!q) return [a[12], a[13], a[14]]; const x = a[12] - q[12], y = a[13] - q[13], z = a[14] - q[14], l = hypot(x, y, z) || 1; return [a[12] + x / l * .08, a[13] + y / l * .08, a[14] + z / l * .08]; };
  return {
    get on() { return !!mesh; }, drop,
    take(colour) { drop(); mesh = K.add(new K.THREE.Mesh(geometry.clone(), new K.THREE.MeshStandardMaterial({ vertexColors: true, color: colour, roughness: .92 }))); mesh.name = 'hongdae-play-doll'; mesh.userData.place = K.site.id; mesh.scale.setScalar(1.45); g.hands?.carry?.('carry_thing', { arg: { two: true, wide: .075 } }); },
    prompt: { x: 0, z: 0, r: 9, icon: '🎒', label: '인형 가방에 넣기', ok: () => !!mesh && K.onFoot(), run: () => { drop(); K.toast('인형을 가방에 넣었어요 🧸'); } },
    tick() {
      if (!mesh) return; const p = g.getPerson?.(); if (!p) return; if (!bones?.WristR || !inside(bones.WristR, p)) { bones = {}; p.traverse(b => { if (/^(Wrist|LowerArm)[LR]$/.test(b.name) && inside(b, p)) bones[b.name] = b; }); }
      const a = hand('WristR', 'LowerArmR'), b = hand('WristL', 'LowerArmL'), s = sin(st.yaw), c = cos(st.yaw); if (a && b) mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .04, (a[2] + b[2]) / 2); else mesh.position.set(st.pos.x + s * .3, st.pos.y + 1.08, st.pos.z + c * .3); mesh.rotation.set(-.12, st.yaw, 0); mesh.visible = !g.cj?.fp;
    },
  };
}

// ---- four pictures
const POSES = [['브이', 'v_sign'], ['하트', 'big_heart'], ['만세', 'cheer'], ['꽃받침', 'think'], ['깜짝', 'surprise'], ['춤', 'dance']];
export function createBooth(K, { band, at }) {
  const g = K.g, st = g.st; let S = null, busy = false, off = null;
  const grab = () => new Promise(done => setTimeout(() => requestAnimationFrame(() => { try { g.renderer.render(g.scene, g.camera); const s = g.renderer.domElement, c = D.createElement('canvas'); c.width = 300; c.height = 226; const h = s.height * .74, w = min(s.width, h * 300 / 226), x = (s.width - w) / 2, y = s.height * .15; c.getContext('2d').drawImage(s, x, y, w, h, 0, 0, 300, 226); done(c); } catch { done(null); } })));
  const pose = i => { const s = S; if (!s) return; s.pose = i; if (st.seat?.doing) st.seat.doing = { do: POSES[i][1], fresh: true, arg: null }; };
  async function run() {
    if (busy || S) return; busy = true; const ok = await K.pay(4000); busy = false; if (!ok || K.closed) return; const cam = [st.camYaw, st.camPitch, st.camDist], s = S = { shots: [], pose: 0, time: 0, cam };
    let left = false; s.hold = K.hold(at, { doing: 'v_sign', onStop: () => { left = true; end(); } }); st.camYaw = at.yaw; st.camPitch = .02; st.camDist = 1.75; const key = (c, d) => { if (c === 'Escape') { if (d) s.hold.stop(); return true; } const m = /^Digit([1-6])$/.exec(c); if (!m) return false; if (d) pose(m[1] - 1); return true; }; s.free = grabKeys(key);
    s.ui = panel('', [POSES.map(([n], i) => [`${i + 1} ${K.tr(n)}`, () => { pose(i); K.cue('kiosk_tap', .3); }]), [[K.tr('그만하기'), () => s.hold.stop()]]], key);
    s.keep = () => { st.camYaw = at.yaw; st.camPitch = .02; st.camDist = 1.75; };
    const tick = async sec => { for (let t = sec; t > 0 && !left; t--) { s.ui.text(K.fill(K.tr('{n}번째 사진, 포즈를 골라요  {t}'), { n: s.shots.length + 1, t })); band.blip(t === 1 ? 84 : 72, .05); await new Promise(r => { const e = s.time + 1; s.wait = () => s.time >= e && (s.wait = null, r(), 1); }); } };
    for (let k = 0; k < 4 && !left; k++) { pose(k); await tick(4); if (left) return; K.cue('shutter', .6); const c = await grab(); if (left) return; flash(); if (c) s.shots.push(c); }
    if (left) return; s.done = 1; s.hold.stop(); show(s.shots);
  }
  function end() { const s = S; if (!s) return; S = null; s.wait?.(); s.free?.(); s.ui?.close(); [, st.camPitch, st.camDist] = s.cam; st.camYaw = at.yaw + .4; }
  function show(p) {
    if (!p.length) return; const c = D.createElement('canvas'), x = c.getContext('2d'); c.width = 340; c.height = 1040; x.fillStyle = '#f7ded6'; x.fillRect(0, 0, 340, 1040); x.fillStyle = 'rgba(184,71,79,.16)'; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(i % 9 * 42 + (i / 9 & 1) * 21, (i / 9 | 0) * 108 + 6, 5, 0, 7); x.fill(); }
    p.forEach((q, i) => { x.fillStyle = '#fff'; x.fillRect(16, 16 + i * 238, 308, 234); x.drawImage(q, 20, 20 + i * 238); }); x.textAlign = 'center'; x.fillStyle = '#b8474f'; x.font = '900 34px system-ui,sans-serif'; x.fillText('골목네컷', 170, 1002); const d = new Date(Date.now() + 324e5).toISOString().slice(0, 10).replace(/-/g, '.'); x.font = '600 16px system-ui,sans-serif'; x.fillText(`${d}  HONGDAE`, 170, 1026);
    const gone = strip(c); off = () => { gone(); u.close(); off = null; }; const u = panel(K.tr('네 컷이 나왔어요!'), [[[K.tr('사진 저장'), () => { try { const a = D.createElement('a'); a.download = 'hongdae-4cut.png'; a.href = c.toDataURL('image/png'); a.click(); } catch {} }], [K.tr('간직하기'), () => off?.()]]], () => {}); K.reward('booth', 20, { fx: 'flash', icon: '📸' }); K.booth = p.length;
  }
  return { get playing() { return !!S; }, get state() { return S; }, run, show, prompt: { x: at.x, z: at.z, r: 1.7, icon: '📸', label: '네 컷 사진 찍기 (4,000원)', ok: () => !S && !busy && !off && K.onFoot(), run }, tick(dt) { const s = S; if (!s) { if (off && hypot(st.pos.x - at.x, st.pos.z - at.z) > 9) off(); return; } s.time += dt; s.keep(); s.wait?.(); }, dispose() { S?.hold.stop(); end(); off?.(); } };
}

// ---- spraying. wall: { x, y, z, yaw, w, h } middle of the lower edge of the picture, facing yaw
const PAINT = ['#f4f1ea', '#1b1b20', '#e2373f', '#f28a2e', '#f6d13c', '#3aa765', '#2f86d6', '#8c50c8', '#ff6fa8'];
export function createSpray(K, { band, wall, bake }) {
  const g = K.g, st = g.st, THREE = K.THREE, cv = wallCanvas(), c = cv.getContext('2d'); let S = null; const v = new THREE.Vector3(), sn = sin(wall.yaw), cs = cos(wall.yaw);
  const spotOn = (px, py) => { const cam = g.camera; v.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(cam).sub(cam.position); const n = v.x * sn + v.z * cs, k = ((wall.x - cam.position.x) * sn + (wall.z - cam.position.z) * cs) / n; if (!(k > 0) || k > 12) return null; const X = cam.position.x + v.x * k, Y = cam.position.y + v.y * k, Z = cam.position.z + v.z * k; return { x: X, y: Y, z: Z, u: ((X - wall.x) * cs - (Z - wall.z) * sn) / wall.w + .5, v: 1 - (Y - wall.y) / wall.h }; };
  const dab = (u, w, k = 1) => { const s = S, x = u * 512, y = w * 256, r = s.fat ? 15 : 7; c.fillStyle = s.col; c.globalAlpha = .3; for (let i = 4; i > 0; i--) { c.beginPath(); c.arc(x, y, r * i / 4.4, 0, 7); c.fill(); } c.globalAlpha = .5; for (let i = 0; i < 16 * k; i++) { const a = random() * 6.28, d = r * (.4 + random() * 1.1); c.fillRect(x + cos(a) * d, y + sin(a) * d, 1.2, 1.2); } c.globalAlpha = 1; const key = (x / 14 | 0) * 40 + (y / 14 | 0); s.wet[key] = (s.wet[key] || 0) + k; if (s.wet[key] > 15) { s.wet[key] = -30; s.drip.push({ x: x + random() * 8 - 4, y: y + r * .5, v: 20 + random() * 20, l: 14 + random() * 42, c: s.col, w: 1.4 + random() * 1.8 }); } s.dabs++; s.tex.needsUpdate = true; };
  function start() {
    if (S) return; const at = { x: wall.x + sn * 1.95, z: wall.z + cs * 1.95, yaw: wall.yaw + PI }; at.y = K.ground(at.x, at.z); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = K.add(new THREE.Mesh(new THREE.PlaneGeometry(wall.w, wall.h), new THREE.MeshStandardMaterial({ map: tex, roughness: .88 }))); m.position.set(wall.x + sn * .012, wall.y + wall.h / 2, wall.z + cs * .012); m.rotation.y = wall.yaw; m.receiveShadow = true; m.name = 'hongdae-play-wet'; m.userData.place = K.site.id;
    const q = shapes(THREE); q.tube(0, 0, 0, .032, .032, .16, '#d8dadd', 12).tube(0, .035, 0, .0326, .0326, .09, '#33363c', 12).tube(0, .16, 0, .03, .014, .02, '#b9bcc0', 12).tube(0, .18, 0, .012, .011, .018, '#f2f2f0', 8); const can = K.add(q.mesh(null, 'hongdae-play-can')); can.castShadow = false; can.userData.place = K.site.id; can.visible = false;
    const s = S = { tex, m, can, col: PAINT[2], fat: false, wet: {}, drip: [], dabs: 0, down: null, last: null, hiss: band.hiss(), old: c.getImageData(0, 0, 512, 256) }; s.hold = K.hold(at, { doing: 'use_at', arg: { k: 1 }, onStop: () => end() }); s.eyes = ownEyes(g, at.yaw, .02); band.rattle();
    const lay = s.lay = D.createElement('div'); lay.className = 'hp-paint'; const move = e => { const p = spotOn(e.clientX, e.clientY); s.at = p; if (e.type === 'pointerdown') { s.down = p; s.last = null; lay.setPointerCapture?.(e.pointerId); } }; lay.onpointerdown = lay.onpointermove = move; lay.onpointerup = lay.onpointercancel = () => { s.down = null; s.last = null; }; D.body.append(lay);
    const pick = (i, b) => { s.col = PAINT[i]; b.parentNode.querySelectorAll('.on').forEach(q => q.classList.remove('on')); b.classList.add('on'); band.rattle(); };
    s.ui = panel(K.tr('벽을 누른 채 움직여 그려요'), [PAINT.map((p, i) => ['', b => pick(i, b), 'hp-c' + (i === 2 ? ' on' : ''), p]), [[K.tr('굵게'), b => { s.fat = !s.fat; b.classList.toggle('on', s.fat); }], [K.tr('지우기'), () => { c.putImageData(s.old, 0, 0); s.dabs = 0; s.wet = {}; s.drip = []; tex.needsUpdate = true; }], [K.tr('완성'), () => s.hold.stop()]]], () => {}); s.free = grabKeys((k, d) => { if (k === 'Escape' || k === 'Enter') { if (d) s.hold.stop(); return true; } return false; });
  }
  function end() { const s = S; if (!s) return; S = null; s.hiss(null); s.free(); s.ui.close(); s.lay.remove(); s.eyes(); for (const d of s.drip) run(d, 9); bake(); K.drop(s.m); K.drop(s.can); if (s.dabs > 60) { K.reward('tag', 40, { fx: 'fun', icon: '🎨' }); K.toast('벽에 내 그림이 남았어요 🎨'); } }
  const run = (d, dt) => { const n = min(d.l, d.v * dt); c.fillStyle = d.c; c.globalAlpha = .85; c.fillRect(d.x, d.y, d.w, n + 1); c.globalAlpha = 1; d.y += n; d.l -= n; };
  return { get playing() { return !!S; }, get state() { return S; }, dab, start, prompt: { x: wall.x + sn * 1.6, z: wall.z + cs * 1.6, r: 1.9, icon: '🎨', label: '벽에 스프레이로 그리기', ok: () => !S && K.onFoot(), run: start },
    tick(dt) {
      const s = S; if (!s) return; const p = s.at, on = s.down && p && p.u > 0 && p.u < 1 && p.v > 0 && p.v < 1; s.hiss(on ? .12 : 0); s.can.visible = !!p;
      if (p) { s.can.position.set(p.x + sn * .16 + cs * .02, p.y - .165, p.z + cs * .16 - sn * .02); s.can.rotation.set(.12 * cs, 0, -.12 * sn); if (st.seat?.doing) st.seat.doing.at = { point: { x: p.x + sn * .3, y: p.y - .1, z: p.z + cs * .3 } }; }
      if (on) { const a = s.last || p, d = hypot((p.u - a.u) * 512, (p.v - a.v) * 256), n = max(1, min(60, Math.ceil(d / 3))); for (let i = 1; i <= n; i++) dab(a.u + (p.u - a.u) * i / n, a.v + (p.v - a.v) * i / n, 1); s.last = p; }
      if (s.drip.length) { for (const d of s.drip) run(d, dt); s.drip = s.drip.filter(d => d.l > .1); s.tex.needsUpdate = true; }
    }, dispose() { S?.hold.stop(); end(); } };
}

// ---- dance battle: the other one shows four or eight moves on the beat, you answer them on the beat
const MOVE = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1, ArrowUp: 2, KeyW: 2, ArrowDown: 3, KeyS: 3 }, SIGN = ['◀', '▶', '▲', '▼'], TINT = ['#ff6b57', '#7aa6ff', '#ffd05a', '#5fd6b0'], ACT = ['wave', 'big_heart', 'jump', 'duck'];
export function createDance(K, { band, crowd, ring, rival, say }) {
  const g = K.g, st = g.st; let S = null, busy = false; const BPM = 104, B = 60 / BPM, ROUND = [4, 4, 8, 8], me = { x: ring.x - sin(ring.yaw) * 1.05, z: ring.z - cos(ring.yaw) * 1.05 };
  async function start() {
    if (S || busy) return; busy = true; const i = await K.ask('새벽 춤판', '상대가 보여 주는 동작을 외웠다가 박자에 맞춰 그대로 따라 해요. 방향키로 춰요.', ['한판 붙자!'], '구경만 할게요'); busy = false; if (i !== 0 || K.closed || !K.onFoot() || !rival()) return; holdMusic(true); const clock = await band.clock(); if (K.closed) return holdMusic(false);
    const seq = ROUND.map(n => Array.from({ length: n }, () => random() * 4 | 0)), s = S = { clock, t0: clock() + .6 + 4 * B, beat: -4, seq, hits: [], ok: 0, all: ROUND.reduce((a, b) => a + b), move: null, cheerT: 0, shown: -1, word: '', wordT: 0, cam: [st.camDist, st.camPitch], lat: band.live ? band.ctx?.outputLatency || 0 : 0 }; let b = 0; s.plan = seq.map((q, r) => { const p = { r, a: b, b: b + q.length, e: b + 2 * q.length, q, got: q.map(() => 0) }; b = p.e; return p; }); s.end = b;
    s.at = { x: me.x, y: K.ground(me.x, me.z), z: me.z, yaw: ring.yaw }; s.y = s.at.y; s.hold = K.hold(s.at, { doing: 'dance', onStop: () => { if (S === s) finish(true); } });
    const press = (c, d, again) => { if (c === 'Escape') { if (d) s.hold.stop(); return true; } if (!(c in MOVE)) return false; if (d && !again) strike(MOVE[c]); return true; }; s.free = grabKeys(press); s.ui = board(460, 170, (x, y) => { if (y > s.ui.h - 58) strike([0, 3, 2, 1][clamp((x - (s.ui.w / 2 - 128)) / 64 | 0, 0, 3)]); }, K.tr('그만하기'), () => s.hold.stop()); st.camYaw = ring.yaw + PI + .5; st.camPitch = .2; st.camDist = 5;
  }
  const doIt = d => { const s = S; s.move = { d, t: 0 }; if (st.seat?.doing) st.seat.doing = { do: d === 1 ? 'cheer' : ACT[d], arg: { k: 1, v: 1 }, fresh: true }; };
  function strike(d) { const s = S; if (!s) return; const t = (s.clock() - s.lat - s.t0) / B; doIt(d); band.blip([57, 60, 64, 69][d], .045); const p = s.plan.find(p => t > p.b - .4 && t < p.e + .4); if (!p) return; const i = Math.round(t - p.b); if (i < 0 || i >= p.q.length || p.got[i]) return; const e = abs(t - p.b - i); const good = p.q[i] === d && e < .3; p.got[i] = good ? 1 : -1; if (good) { s.ok += e < .14 ? 1 : .8; s.word = K.tr(e < .14 ? '딱!' : '좋아'); if (random() < .5) hype('cheer'); } else s.word = K.tr('앗'); s.good = good; s.wordT = .5; }
  const hype = a => { const l = crowd.list.filter(q => q.dance && q.mode === 'stand'); for (let i = 0; i < 3 && l.length; i++) crowd.act(l[random() * l.length | 0], a); };
  function finish(quit) {
    const s = S; if (!s) return; S = null; s.free(); s.ui.close(); s.hold.stop(); holdMusic(false); [st.camDist, st.camPitch] = s.cam; const p = s.ok / s.all; if (quit) return; const A = rival(); band.applause(.5 + p * .5, 2.6); for (const q of crowd.list) if (q.dance) crowd.act(q, random() < .5 ? 'cheer' : 'clap');
    if (p >= .6) { if (A) { A.d?.acts?.start('bow', { side: 'R' }); say(A, '졌다! 너 뭐야, 진짜 잘 춘다.', 5); } K.reward('dance', 50, { fx: 'fun', icon: '🕺' }); K.say('배틀 승리! {p}% 맞췄어요 🕺', { p: Math.round(p * 100) }); } else { if (A) { A.d?.acts?.start('thumb_up', { side: 'R' }); say(A, '좋은데? 한 번 더 붙자!', 5); } K.reward('dance-try', 20, { fx: 'fun', icon: '🕺' }); K.say('아쉽게 졌어요. {p}% 맞췄어요', { p: Math.round(p * 100) }); } last = p;
  }
  let last = null;
  return { get playing() { return !!S; }, get state() { return S; }, get last() { return last; }, start, strike, prompt: { x: ring.x, z: ring.z, r: 3.2, icon: '🕺', label: '댄스 배틀 붙기', ok: () => !S && !busy && !!rival() && K.onFoot(), run: start },
    tick(dt) {
      const s = S; if (!s) return; const now = s.clock(), t = (now - s.lat - s.t0) / B, A = rival(); while (band.live && s.t0 + s.beat * B < now + .25 && s.beat < s.end) { const at = max(now, s.t0 + s.beat * B); if (s.beat < 0) band.hat(at, .2); else band.groove(s.beat, at, B); s.beat++; }
      const p = s.plan.find(p => t < p.e) || s.plan[3], k = Math.floor(t + .06); if (t >= 0 && k !== s.shown && k < s.end) { s.shown = k; if (k < p.b && A) { const d = p.q[k - p.a]; A.do = { d, t: 0 }; A.d?.acts?.start(ACT[d] === 'duck' ? 'land' : d === 1 ? 'cheer' : ACT[d], { side: 'R', seconds: .55, arg: { force: 1.3, v: 1 } }); band.blip([57, 60, 64, 69][d], .04); } if (!(k & 3)) hype(k & 4 ? 'clap' : 'dance'); }
      for (let i = 0; i < p.q.length; i++) if (!p.got[i] && t > p.b + i + .42) { p.got[i] = -1; s.word = K.tr('앗'); s.good = false; s.wordT = .4; }
      const m = s.move; if (m) { m.t += dt / (B * .8); const u = min(1, m.t); s.at.yaw = ring.yaw + (m.d === 1 ? u * u * (3 - 2 * u) * 2 * PI : m.d === 0 ? sin(u * PI) * -.5 : 0); s.at.y = s.y + (m.d === 2 ? sin(u * PI) * .42 : 0); if (u === 1) { s.move = null; s.at.yaw = ring.yaw; s.at.y = s.y; if (st.seat?.doing) st.seat.doing = { do: 'dance', arg: null }; } }
      s.wordT -= dt; draw(s, t, p); if (t > s.end + .5) finish(false);
    }, dispose() { S?.hold.stop(); } };
  function draw(s, t, p) {
    const { g: c, w, h } = s.ui; if (!c) return; c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(12,13,20,.66)'; c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); const n = p.q.length, mine = t >= p.b - .5, step = min(52, (w - 30) / n), x0 = w / 2 - step * (n - 1) / 2, y = 72; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 15px system-ui,sans-serif'; c.fillStyle = mine ? '#ffe37a' : '#cfd6e4'; c.fillText(t < 0 ? String(Math.ceil(-t)) : K.tr(mine ? '내 차례! 박자에 맞춰!' : '잘 보고 외워요'), w / 2, 22);
    for (let i = 0; i < n; i++) { const x = x0 + i * step, seen = t >= p.a + i - .06, now = mine ? abs(t - p.b - i) < .5 : seen && t < p.a + i + 1, hide = p.r === 3 && mine && !p.got[i]; c.beginPath(); c.arc(x, y, step * .4, 0, 7); c.fillStyle = p.got[i] === 1 ? '#2f7a5b' : p.got[i] ? '#7c3038' : 'rgba(255,255,255,.12)'; c.fill(); if (now) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); if (mine) { c.beginPath(); c.arc(x, y, step * (.4 + max(0, p.b + i - t) * .8), 0, 7); c.strokeStyle = '#ffe37a'; c.lineWidth = 3; c.stroke(); } } if (seen) { c.font = `800 ${step * .42}px system-ui,sans-serif`; c.fillStyle = hide ? '#8a90a0' : TINT[p.q[i]]; c.fillText(hide ? '?' : SIGN[p.q[i]], x, y + 1); } }
    for (let i = 0; i < 4; i++) { const d = [0, 3, 2, 1][i], x = w / 2 - 96 + i * 64; c.fillStyle = s.move?.d === d ? TINT[d] : 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(x - 28, h - 50, 56, 42, 10); c.fill(); c.font = '800 18px system-ui,sans-serif'; c.fillStyle = '#fff'; c.fillText(SIGN[d], x, h - 28); } if (s.wordT > 0) { c.font = '800 20px system-ui,sans-serif'; c.fillStyle = s.good ? '#c9f3e4' : '#ff9a8c'; c.fillText(s.word, w - 50, 22); }
  }
}
