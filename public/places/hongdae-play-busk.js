// Busking at the playground: the player plays the tune itself. A key struck in time sounds the next note, a miss leaves a hole in the song.
// The better it goes the more people stop, and what they throw really flies into the open case. Money and numbers of listeners are estimates.
import { SONGS } from './hongdae-play-music.js';
import { grabKeys, board, clamp, lerp } from './hongdae-play-kit.js';
import { holdMusic } from './hongdae-play-music.js';
const { sin, cos, PI, min, max, abs, random, hypot, floor } = Math;
const KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }, NAME = ['D', 'F', 'J', 'K'], COL = ['#ff6b57', '#ffc14a', '#4fd0b0', '#7aa6ff'], LEAD = 1.7;
export const PRICE = 3000;

/** spot: { x, z, yaw, y } of the player. caseAt: [x, y, z] inside the open case. from: places people come from */
export function createBusk(K, { band, crowd, spot, caseAt, from, say }) {
  const g = K.g, st = g.st, THREE = K.THREE; let S = null, rented = false, coins = null, lamps = null, asking = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
  const T = { perfect: K.tr('딱!'), good: K.tr('좋아'), miss: K.tr('앗'), stop: K.tr('그만하기') };
  // places in the ring: nearest and middle ones first
  const seats = []; for (const [r, k, a] of [[3.3, 6, 1.05], [4.3, 8, 1.15], [5.4, 9, 1.2]]) for (let i = 0; i < k; i++) { const b = spot.yaw + (i / (k - 1) - .5) * 2 * a + (random() - .5) * .08, R = r + random() * .35, x = spot.x + sin(b) * R, z = spot.z + cos(b) * R; seats.push({ x, z, yaw: b + PI, o: r + abs(i / (k - 1) - .5) * 1.6 + random() * .5, q: null }); }
  seats.sort((a, b) => a.o - b.o);
  const usable = () => { for (const s of seats) s.ok ??= !K.coll()?.hits?.({ x: s.x, z: s.z }, .3) && K.coll()?.kindAt?.(s.x, s.z, true) !== 1; };
  const come = () => { const s = seats.find(s => !s.q && s.ok); if (!s) return; const p = from[random() * from.length | 0], q = crowd.add({ x: p[0] + random() * 1.6 - .8, z: p[1] + random() * 1.6 - .8 }); if (!q) return; q.busk = s; s.q = q; crowd.go(q, s.x, s.z, s.yaw, q => { q.here = 1; }); };
  const goAway = q => { if (q.busk) q.busk.q = null; q.busk = null; q.here = 0; q.leaving = 1; const p = from[random() * from.length | 0]; crowd.go(q, p[0], p[1], null, crowd.drop); };
  const here = () => { let n = 0; for (const s of seats) if (s.q?.here) n++; return n; };
  const listener = () => { const l = seats.filter(s => s.q?.here); return l.length ? l[random() * l.length | 0].q : null; };

  // ---- coins and notes on their way. One mesh: a flat eight-sided piece, stretched for a banknote
  const MOST = 60, fly = [];
  function toss(q, won) {
    if (!coins) { coins = K.add(new THREE.InstancedMesh(new THREE.CylinderGeometry(.021, .021, .004, 8), new THREE.MeshStandardMaterial({ roughness: .42, metalness: .35 }), MOST)); coins.name = 'hongdae-play-coins'; coins.userData.place = K.site.id; coins.frustumCulled = false; coins.count = 0; coins.receiveShadow = true; for (let i = 0; i < MOST; i++) coins.setColorAt(i, new THREE.Color('#fff')); }
    const bill = won >= 1000, a = random() * 6.28, r = Math.sqrt(random()), o = { x: q.x + sin(q.yaw) * .35, y: q.y + 1.15, z: q.z + cos(q.yaw) * .35, tx: caseAt[0] + sin(a) * r * .15, tz: caseAt[2] + cos(a) * r * .32, ty: caseAt[1] + .004 + fly.length * .0011, t: 0, T: .62 + random() * .2, bill, won, a, done: 0 };
    if (fly.length >= MOST) fly.shift(); fly.push(o); coins.count = fly.length; fly.forEach((f, i) => coins.setColorAt(i, new THREE.Color(f.bill ? f.won > 1000 ? '#c98a5c' : '#7f9fc0' : f.a > 3 ? '#cfd2d6' : '#d2ac55'))); coins.instanceColor.needsUpdate = true; q && crowd.act(q, 'give'); o.x0 = o.x; o.y0 = o.y; o.z0 = o.z; o.moved = 1;
  }
  function stepCoins(dt) {
    if (!coins?.count) return; let ch = 0;
    fly.forEach((o, i) => {
      if (o.done > 1) return; ch = 1; o.t = min(1, o.t + dt / o.T); const t = o.t; const x = lerp(o.x0, o.tx, t), z = lerp(o.z0, o.tz, t), y = lerp(o.y0, o.ty, t) + (o.bill ? .5 : .75) * 4 * t * (1 - t);
      if (t === 1 && !o.done) { o.done = 1; if (S) { S.won += o.won; S.wonT = 1; } if (o.bill) K.cue('note', .22); else band.coin(.3); }
      const w = o.done ? 0 : 1; E.set(w * t * (o.bill ? 5 : 17), o.a + t * 2, w * t * (o.bill ? 3 : 9)); Q.setFromEuler(E); M.compose(V.set(x, y, z), Q, o.bill ? Sc.set(3.5, .28, 1.65) : Sc.set(1, 1, 1)); coins.setMatrixAt(i, M); if (o.done) o.done = 2;
    });
    if (ch) coins.instanceMatrix.needsUpdate = true;
  }
  // after dark people hold up the lamps of their phones when the chorus carries them
  function stepLamps(on, t) {
    if (!on) { if (lamps) lamps.visible = false; return; }
    if (!lamps) { lamps = K.add(new THREE.InstancedMesh(new THREE.SphereGeometry(.028, 8, 6), new THREE.MeshBasicMaterial({ color: '#f4f7ff' }), 24)); lamps.name = 'hongdae-play-phones'; lamps.userData.place = K.site.id; lamps.frustumCulled = false; }
    let n = 0; for (const s of seats) if (s.q?.here && n < 24 && s.o % 1 < .75) { const q = s.q, w = sin(t * 2.4 + s.x) * .11; M.makeTranslation(q.x + cos(q.yaw) * w - cos(q.yaw) * .2, q.y + 1.98 + abs(w) * -.2, q.z - sin(q.yaw) * w + sin(q.yaw) * .2); lamps.setMatrixAt(n++, M); }
    lamps.count = n; lamps.visible = n > 0; lamps.instanceMatrix.needsUpdate = true;
  }

  // ---- one song
  async function start(i) {
    if (S || asking && i == null) return false; const song = SONGS[i]; usable(); holdMusic(true); band.warm(song); const clock = await band.clock();
    if (K.closed) { holdMusic(false); return false; }
    const s = S = { song, i, clock, B: 60 / song.bpm, t0: 0, notes: song.notes.map(n => ({ ...n, s: 0 })), head: 0, beat: -4, combo: 0, best: 0, score: 0, heat: .12, n: 0, won: 0, wonT: 0, word: '', wordT: 0, hit: [9, 9, 9, 9], sayT: 5, giveT: 3, comeT: .5, clapT: 0, over: 0, cam: [st.camDist, st.camPitch], lat: band.live ? band.ctx?.outputLatency || 0 : 0, enc: 0 };
    s.t0 = clock() + 4.6 * s.B + .5; s.at = { x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw };
    s.hold = K.hold(s.at, { doing: song.tone === 'voice' ? 'sing' : 'guitar', onStop: () => { if (S === s && !s.over) finish(true); } });
    s.free = grabKeys((code, down, again) => { if (code === 'Escape') { if (down) s.hold.stop(); return true; } if (!(code in KEYS)) return false; if (down && !again) strike(KEYS[code]); return true; });
    s.ui = board(460, 250, x => strike(clamp(floor((x / s.ui.w - .5) * s.ui.w / (min(84, s.ui.w * .2)) + 2), 0, 3)), T.stop, () => s.hold.stop());
    st.camYaw = spot.yaw + PI + .32; st.camPitch = .2; st.camDist = 5.2; come(); come(); return true;
  }
  const judge = (s, n, k) => { n.s = k; if (k > 1) { s.score += k === 3 ? 2 : 1; s.combo++; s.best = max(s.best, s.combo); s.heat = min(1, s.heat + (k === 3 ? .024 : .013) * (55 / s.notes.length + .45)); } else { s.combo = 0; s.heat = max(0, s.heat - .045); } s.word = k === 3 ? T.perfect : k === 2 ? T.good : T.miss; s.wordK = k; s.wordT = .55; };
  function strike(l) {
    const s = S; if (!s || s.over) return; const t = s.clock() - s.lat - s.t0; s.hit[l] = 0; let b = null, bd = .15, o = null;
    for (let i = s.head; i < s.notes.length; i++) { const n = s.notes[i], d = n.b * s.B - t; if (d > .16) break; if (n.s) continue; if (n.lane === l) { if (abs(d) < bd) { b = n; bd = abs(d); } } else if (abs(d) < .11) o = n; }
    if (b) { judge(s, b, bd < .058 ? 3 : 2); if (s.song.tone === 'voice') band.sing(b.m, b.l * s.B, .2); else { band.pluck(b.m, bd < .058 ? .62 : .48); if (s.combo > 15 && b.l >= 1) band.pluck(b.m - 12, .16); } }
    else if (o) { judge(s, o, 1); band.thunk(); } else { band.thunk(); s.heat = max(0, s.heat - .006); }
  }
  function finish(quit) {
    const s = S; if (!s || s.over) return; s.over = 1; s.free(); s.ui.close(); const acc = s.score / (2 * s.notes.length), n = here(); for (const o of fly) if (!o.done) s.won += o.won;
    holdMusic(false); st.camDist = s.cam[0]; st.camPitch = s.cam[1]; stepLamps(false); st.camYaw = spot.yaw + (quit ? 1.1 : .3); // from the front: a wall stands behind the spot
    if (quit || acc < .2) { S = null; if (!quit) s.hold.stop(); if (s.won) K.reward('coins', 0, { won: s.won }); K.say(s.won ? '연주를 멈췄어요. 모인 돈 {w}원' : '연주를 멈췄어요', { w: s.won.toLocaleString() }); part(); return { acc, n, won: s.won, quit: 1 }; }
    band.applause(.35 + n / 26, 3.2); for (const x of seats) if (x.q?.here) crowd.act(x.q, random() < .6 ? 'clap' : random() < .5 ? 'cheer' : 'big_heart');
    const q = listener(); if (q && acc > .6) say(q, '앵콜! 앵콜!', 4);
    const r = { acc, n, won: s.won }; last = r; K.reward('busk', 60, { won: s.won, fx: 'boost', icon: '🎸' }); if (n >= 16) K.reward('busk-crowd', 40); after(s, r); return r;
  }
  let last = null;
  async function after(s, r) {
    asking = true; const p = Math.round(r.acc * 100), t = K.fill(K.tr('정확도 {p}%, 들은 사람 {n}명, 모인 돈 {w}원'), { p, n: r.n, w: r.won.toLocaleString() });
    const i = await K.ask(s.song.name, t, r.acc > .55 ? ['앵콜 한 곡 더', '박수에 인사하기'] : ['다시 해 보기', '인사하고 내려오기'], '그만하기'); asking = false;
    if (K.closed) return; S = null; const on = s.hold.on; s.hold.stop();
    if (i === 0 && on) { start(r.acc > .55 ? (s.i + 1) % 3 : s.i); return; }
    if (i === 1) { g.hands?.react?.('bow_deep', { seconds: 1.8 }); for (const x of seats) if (x.q?.here) crowd.act(x.q, 'clap'); band.applause(.5, 2); setTimeout(part, 2400); } else part();
  }
  const part = () => { for (const x of seats) if (x.q) { const q = x.q; if (random() < .3 && q.here) crowd.act(q, 'wave'); goAway(q); } };

  // ---- picture of the lanes
  function draw(s, t) {
    const { g: c, w, h } = s.ui; if (!c) return; c.clearRect(0, 0, w, h); const cx = w / 2, y0 = 40, y1 = h - 38, wide = min(84, w * .2), nar = wide * .3, xe = (e, p) => cx + (e - 2) * lerp(nar, wide, p), yp = p => lerp(y0, y1, p);
    c.fillStyle = 'rgba(12,13,20,.66)'; c.beginPath(); c.moveTo(xe(0, 0) - 6, y0 - 4); c.lineTo(xe(4, 0) + 6, y0 - 4); c.lineTo(xe(4, 1.13) + 8, h); c.lineTo(xe(0, 1.13) - 8, h); c.fill();
    for (let l = 0; l < 4; l++) if (s.hit[l] < .22) { c.globalAlpha = (1 - s.hit[l] / .22) * .5; c.fillStyle = COL[l]; c.beginPath(); c.moveTo(xe(l, .2), yp(.2)); c.lineTo(xe(l + 1, .2), yp(.2)); c.lineTo(xe(l + 1, 1), y1); c.lineTo(xe(l, 1), y1); c.fill(); c.globalAlpha = 1; }
    c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.22)'; for (let l = 0; l <= 4; l++) { c.beginPath(); c.moveTo(xe(l, 0), y0); c.lineTo(xe(l, 1.1), yp(1.1)); c.stroke(); }
    for (let b = floor(t / s.B); b < (t + LEAD) / s.B; b++) { const p = 1 - (b * s.B - t) / LEAD; if (p < 0 || p > 1.05) continue; const e = p ** 1.7; c.strokeStyle = b & 3 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.32)'; c.beginPath(); c.moveTo(xe(0, e), yp(e)); c.lineTo(xe(4, e), yp(e)); c.stroke(); }
    for (let l = 0; l < 4; l++) { const x = xe(l + .5, 1), k = s.hit[l] < .12 ? 1.12 : 1; c.beginPath(); c.ellipse(x, y1, wide * .38 * k, 12 * k, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = COL[l]; c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '700 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAME[l], x, y1 + 25); }
    for (let i = s.notes.length - 1; i >= s.head; i--) { const n = s.notes[i], p = 1 - (n.b * s.B - t) / LEAD; if (p < 0 || p > 1.12 || n.s > 1) continue; const e = p ** 1.7, x = xe(n.lane + .5, e), y = yp(e), W = lerp(nar, wide, e) * .42, H = 2.5 + 8.5 * e; c.globalAlpha = n.s === 1 ? .25 : min(1, p * 5); if (n.l >= 1.5 && n.s !== 1) { const e2 = max(0, 1 - ((n.b + n.l * .8) * s.B - t) / LEAD) ** 1.7; c.fillStyle = COL[n.lane] + '55'; c.beginPath(); c.moveTo(x - W * .5, y); c.lineTo(x + W * .5, y); const X = xe(n.lane + .5, e2), w2 = lerp(nar, wide, e2) * .21; c.lineTo(X + w2, yp(e2)); c.lineTo(X - w2, yp(e2)); c.fill(); } c.beginPath(); c.ellipse(x, y, W, H, 0, 0, 7); c.fillStyle = COL[n.lane]; c.fill(); c.beginPath(); c.ellipse(x, y - H * .25, W * .62, H * .42, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); c.globalAlpha = 1; }
    c.textAlign = 'left'; c.font = '700 15px system-ui,sans-serif'; c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillText('👥 ' + s.n, 6, 16); c.font = `800 ${15 + s.wonT * 5}px system-ui,sans-serif`; c.fillStyle = s.wonT > 0 ? '#ffe08a' : '#fff'; c.fillText('💰 ' + s.won.toLocaleString(), 72, 16); c.fillStyle = '#fff'; c.textAlign = 'center';
    if (t < 0) { c.font = '800 30px system-ui,sans-serif'; const k = Math.ceil(-t / s.B); c.fillText(k <= 4 ? String(k) : '🎶', cx, h * .5); }
    if (s.wordT > 0) { c.globalAlpha = min(1, s.wordT * 4); c.font = `800 ${22 + s.wordT * 10}px system-ui,sans-serif`; c.fillStyle = s.wordK === 3 ? '#ffe37a' : s.wordK === 2 ? '#c9f3e4' : '#ff9a8c'; c.fillText(s.word, cx, y1 - 52); c.globalAlpha = 1; } if (s.combo > 4) { c.font = '800 17px system-ui,sans-serif'; c.fillStyle = '#fff'; c.fillText(s.combo, cx, y1 - 80); } c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(6, 28, w * .24, 5); c.fillStyle = s.heat > .75 ? '#ffb13d' : '#4fd0b0'; c.fillRect(6, 28, w * .24 * s.heat, 5);
  }
  const LINES = [['오, 이 노래 뭐지?', '잠깐 듣고 가자', '누구야?'], ['잘한다!', '목소리 좋다', '나 이 노래 좋아'], ['와, 소름!', '찍어, 찍어!', '오늘 홍대 오길 잘했다']];
  return {
    get playing() { return !!S; }, get state() { return S; }, get last() { return last; }, start, strike, finish, here, seats,
    prompt: { x: spot.x, z: spot.z, r: 2.3, icon: '🎸', label: '여기서 버스킹하기', ok: () => !S && !asking && K.onFoot(), async run() {
      asking = true; const i = await K.ask('홍대놀이터 버스킹 자리', rented ? '어떤 곡으로 할까요?' : '기타나 마이크를 3,000원에 빌려요. 떨어지는 음에 맞춰 D, F, J, K를 눌러요.', ['기타: 골목 끝 불빛 (느리게)', '기타: 첫차 타는 날 (신나게)', '노래: 별 대신 간판 (어렵게)']); asking = false;
      if (i < 0 || K.closed || !K.onFoot()) return; if (!rented) { if (!await K.pay(PRICE)) return; rented = true; } if (hypot(st.pos.x - spot.x, st.pos.z - spot.z) < 6) start(i);
    } },
    tick(dt) {
      stepCoins(dt); const s = S; if (!s) return; const now = s.clock(), t = now - s.lat - s.t0; s.n = here();
      if (s.over) { if (!s.hold.on && !asking) S = null; return; }
      // the band plays a little ahead of the ear
      while (band.live && s.t0 + s.beat * s.B < now + .28 && s.beat < s.song.beats) { const at = max(now, s.t0 + s.beat * s.B); if (s.beat < 0) band.hat(at, .16); else band.beat(s.song, s.beat, at, s.n / 22); s.beat++; }
      while (s.head < s.notes.length && s.notes[s.head].s) s.head++;
      for (let i = s.head; i < s.notes.length; i++) { const n = s.notes[i], d = n.b * s.B - t; if (d > 0) break; if (!n.s && d < -.15) judge(s, n, 1); }
      for (let l = 0; l < 4; l++) s.hit[l] += dt; s.wordT -= dt; s.wonT = max(0, s.wonT - dt * 3);
      // people: as many as the song deserves, one after the other
      const full = min(seats.length, crowd.cap - 2), want = 2 + Math.round(s.heat ** 1.15 * (full - 2)); let n = 0; for (const x of seats) if (x.q) n++;
      if ((s.comeT -= dt) < 0) { s.comeT = n < want ? .35 + random() * .5 : .8; if (n < want) come(); else if (n > want + 2) { const q = listener(); if (q) goAway(q); } }
      const chorus = t > s.song.chorus * 4 * s.B; if ((s.clapT -= dt) < 0) { s.clapT = .25 + random() * .5; const q = listener(); if (q && s.heat > .3) crowd.act(q, chorus && s.heat > .55 ? ['clap', 'cheer', 'dance', 'clap'][random() * 4 | 0] : random() < .6 ? 'nod' : 'clap'); }
      if ((s.giveT -= dt) < 0 && t > 4) { s.giveT = 1; if (random() < s.n * .062 * s.heat ** .7) { const q = listener(), u = random(); if (q) toss(q, u < .55 ? 500 : u < .93 ? 1000 : 5000); } }
      if ((s.sayT -= dt) < 0 && s.n) { s.sayT = 7 + random() * 5; const q = listener(), l = LINES[s.heat < .35 ? 0 : s.heat < .7 ? 1 : 2]; if (q) say(q, l[random() * l.length | 0], 3); }
      stepLamps(K.dark() > .5 && chorus && s.heat > .5, now); if (performance.now() - (st.lastMouse || 0) > 2500) st.camYaw += (spot.yaw + PI + .32 * cos(t * .16) - st.camYaw) * min(1, dt * .8);
      draw(s, t); if (t > s.song.beats * s.B + .3) finish(false);
    },
    dispose() { const s = S; S = null; if (s) { s.over = 1; s.free(); s.ui.close(); s.hold.stop(); holdMusic(false); } },
  };
}
