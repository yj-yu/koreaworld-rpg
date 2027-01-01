// Starfield Library (별마당 도서관), the open library in the middle of the COEX mall, Samseong-dong, entered from the central plaza.
//   Known: open since 2017-05-31, about 2,800 m2 on B1 and level 1, three bookcases 13 m tall, 50,000 books and more, 600 magazines,
//   10:30 to 22:00, nothing is lent (Seoul city magazine mediahub.seoul.go.kr/archives/1143375, design.co.kr/article/161761, junglim.com).
//   Seen in photographs on Wikimedia Commons (Category:Starfield Library): round-cornered towers, name along the rim, beige gallery edge
//   with glass, white pierced roof panels, wooden floor, lamps on the counters, a stage below the gallery.
//   추정 (estimates): all plan measures, 6 m between the floors, number of rows, place of stage, tables and stairs, the hours of piano and talks.
//   추정: the door on the plaza; the real way leads through the mall. Simplified: one may also come in after closing, when few people are left.
//   The winter tree of books, shops, magazines, the waltz and the texts of the talk are invented.
import { shapes, sheet } from './shapes.js';
import { openHall } from './hall.js';
import { visitor } from '../lib/visitor.js';
import { BOOKS, FIELDS, paintSpread } from './starfield-library-books.js';
import { buildHall, LO, TREE, PHOTO, LANES, Z0, Z1 } from './starfield-library-hall.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, random, tan, atan } = Math;
const D = document, wait = ms => new Promise(r => setTimeout(r, ms)), ease = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

const TALK = ['안녕하세요. 책을 끝까지 못 읽는 사람입니다.', '저는 이런 책을 "쉬는 중인 책"이라고 불러요.', '열 쪽만 읽어도 그 열 쪽은 남거든요.', '오늘 여기서 아무 책이나 펴 보세요.', '한 줄이 마음에 들면 그걸로 된 겁니다.', '나머지는 다음에 와서 읽으면 되니까요.'];
const ASKS = [['어떤 책부터 읽으면 좋을까요?', '표지가 마음에 드는 책이요. 진심입니다.'], ['책이 자꾸 졸려요.', '잘 자면 되죠. 책도 기다려 줍니다.'], ['다 읽은 척해도 되나요?', '저도 자주 합니다. 여러분도 비밀 지켜 주세요.']];
const WANTS = [
  { f: 0, t: '내일 친구가 멀리 이사 가요. 짧은데 오래 남는 글이 있을까요?', y: '이 한 줄이면 되겠어요. 카드에 옮겨 적을게요.' },
  { f: 4, t: '동생이 처음 혼자 살아요. 밥은 해 먹어야 할 텐데요.', y: '국 끓이는 법부터 있네요. 딱이에요!' },
  { f: 5, t: '일곱 살 조카가 잠을 안 자요. 자기 전에 읽어 줄 만한 거요.', y: '토끼 목소리는 제가 할게요. 고마워요!' },
  { f: 2, t: '하늘 이야기를 좋아하는 아빠한테 보여 드리려고요.', y: '아빠가 밤새 이야기하시겠는데요. 고맙습니다!' },
  { f: 3, t: '휴가는 하루뿐인데 어디든 가고 싶어요.', y: '하루면 충분하겠네요. 이번 주말에 가 볼게요!' },
];
const WISH = ['다들 건강하게', '하는 일이 잘되게', '그냥 별일 없게'];

// A small waltz made for this room. [chord notes], [melody: note, beats]
const BARS = [[[48, 64, 67], [76, 2, 79, 1]], [[47, 62, 67], [74, 2, 71, 1]], [[45, 60, 64], [72, 1, 76, 1, 81, 1]], [[40, 59, 64], [79, 3]], [[41, 60, 65], [81, 1.5, 79, .5, 77, 1]], [[48, 60, 64], [76, 2, 72, 1]], [[50, 62, 65], [74, 1, 77, 1, 76, 1]], [[43, 59, 65], [74, 3]],
  [[48, 64, 67], [76, 2, 79, 1]], [[44, 62, 68], [80, 2, 83, 1]], [[45, 60, 64], [84, 1, 83, 1, 81, 1]], [[41, 60, 65], [81, 2, 77, 1]], [[43, 60, 64], [79, 1, 76, 1, 72, 1]], [[43, 59, 65], [74, 2, 71, 1]], [[48, 60, 64], [72, 3]], [[48, 64, 67], [67, 1, 72, 1, 76, 1]]], BEAT = .5;
function sound() {
  if (!window.__koopSfx) return null; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; let c; try { c = new C(); c.resume?.(); } catch { return null; }
  const out = c.createGain(), low = c.createBiquadFilter(); out.gain.value = 0; low.type = 'lowpass'; low.frequency.value = 3200; low.connect(out); out.connect(c.destination); const fx = c.createGain(); fx.gain.value = .5; fx.connect(c.destination);
  const noise = c.createBuffer(1, c.sampleRate * .4 | 0, c.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  const note = (m, t, len, v) => { const f = 440 * 2 ** ((m - 69) / 12); for (const [k, a, dec] of [[1, 1, 1], [2.001, .36, .6], [3.003, .13, .38]]) { const o = c.createOscillator(), g = c.createGain(), end = t + len * dec + .5; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0004, end); o.connect(g); g.connect(low); o.start(t); o.stop(end + .02); o.onended = () => { o.disconnect(); g.disconnect(); }; } };
  const burst = (t, len, f, v, to = fx) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .2); g.gain.linearRampToValueAtTime(0, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, random() * .1, len + .02); s.onended = () => { s.disconnect(); b.disconnect(); g.disconnect(); }; };
  let bar = -1, next = 0;
  return {
    get bar() { return bar; },
    play() { bar = 0; next = c.currentTime + .15; }, stop() { bar = -1; },
    /** near: 0 to 1. Returns true when the piece has ended */
    tick(near) { out.gain.value += (near * .17 - out.gain.value) * .1; if (bar < 0 || next - c.currentTime > .4) return false; if (next < c.currentTime) next = c.currentTime + .05; if (bar >= 32) { bar = -1; return true; } const [ch, me] = BARS[bar % 16], again = bar > 15, swing = () => random() * .012; note(ch[0] - (again ? 12 : 0), next, 1.6, .5); for (const b of [1, 2]) for (const n of ch.slice(1)) note(n, next + b * BEAT + swing(), .8, .22); let t = next; for (let i = 0; i < me.length; i += 2) { note(me[i], t + swing(), me[i + 1] * BEAT + .5, .62); if (again && me[i + 1] >= 1) note(me[i] - 12, t + .02, .7, .24); t += me[i + 1] * BEAT; } next += 3 * BEAT; bar++; return false; },
    paper() { burst(c.currentTime, .22, 2600, .28); burst(c.currentTime + .16, .2, 1700, .2); },
    clap(n = 60, sec = 3.2) { for (let i = 0; i < n; i++) burst(c.currentTime + random() * sec, .035, 1100 + random() * 900, .12 + random() * .12); },
    close() { bar = -1; c.close().catch(() => {}); },
  };
}

/** An opened book one can read and turn. Local: x to the right, y up from the page, -z the head of the page */
function openBook(THREE, dark) {
  const W = .19, H = .262, N = 12, G = new THREE.Group(), cv = [0, 1].map(() => { const c = D.createElement('canvas'); c.width = 1536; c.height = 1060; return c; }), tx = cv.map(c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }), mt = tx.map(map => new THREE.MeshBasicMaterial({ map, color: dark ? '#e9d8bc' : '#f7f1e6' }));
  const page = (right, back) => { const g = new THREE.BufferGeometry(), p = [], u = [], ix = []; for (let i = 0; i <= N; i++) for (const s of [1, -1]) { const d = i / N; p.push((right ? d : -d) * W, .012 * sin(d * PI * .85) + .004, s * H / 2); u.push(right ? .5 + d / 2 : .5 - d / 2, s > 0 ? 0 : 1); } for (let i = 0; i < N; i++) { const a = i * 2; (right !== !!back) ? ix.push(a, a + 2, a + 3, a, a + 3, a + 1) : ix.push(a, a + 3, a + 2, a, a + 1, a + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; };
  const left = new THREE.Mesh(page(false), mt[0]), right = new THREE.Mesh(page(true), mt[0]), front = new THREE.Mesh(page(true), mt[0]), back = new THREE.Mesh(page(true, 1), mt[1]); { const u = back.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); }
  const S = shapes(THREE); S.box(0, -.008, 0, W * 2 + .016, .007, H + .014, '#ffffff'); for (const s of [-1, 1]) S.box(s * W / 2, -.001, 0, W - .004, .006, H - .004, '#d9ceb4'); const cover = S.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })); cover.castShadow = cover.receiveShadow = false; G.add(cover, left, right, front, back); front.frustumCulled = back.frustumCulled = false;
  let book = null, at = 0, k = 1, tr = s => s; const paint = i => { const c = i % 2, p = book.p; paintSpread(cv[c], p[i * 2]?.map(l => l && tr(l)), p[i * 2 + 1]?.map(l => l && tr(l)), i, tr(book.t)); tx[c].needsUpdate = true; };
  const bend = f => { const P = front.geometry.attributes.position, Q = back.geometry.attributes.position; let x = 0, y = .006; for (let i = 0; i <= N; i++) { if (i) { const a = PI * f + sin(PI * f) * (.55 - i / N) * 1.5; x += cos(a) * W / N; y += sin(a) * W / N; } for (const j of [0, 1]) { P.setXY(i * 2 + j, x, max(.006, y) + .004); Q.setXY(i * 2 + j, x, max(.006, y) + .004); } } P.needsUpdate = Q.needsUpdate = true; };
  return {
    group: G, get last() { return at >= Math.ceil(book.p.length / 2) - 1; }, get busy() { return k < 1; }, get at() { return at; },
    open(b, t) { book = b; tr = t; at = 0; k = 1; paint(0); left.material = right.material = mt[0]; front.visible = back.visible = false; },
    turn() { if (k < 1 || this.last) return false; paint(at + 1); const a = mt[at % 2], b = mt[(at + 1) % 2]; left.material = a; front.material = a; back.material = b; right.material = b; k = 0; bend(0); front.visible = back.visible = true; return true; },
    tick(dt) { if (k >= 1) return; k = min(1, k + dt / .85); bend(ease(k)); if (k >= 1) { at++; left.material = right.material = mt[at % 2]; front.visible = back.visible = false; } },
    dispose() { G.removeFromParent(); for (const t of tx) t.dispose(); for (const m of mt) m.dispose(); G.traverse(m => m.geometry?.dispose()); cover.material.dispose(); },
  };
}

async function visit(K) {
  const h0 = K.hour(), open = h0 >= 10.5 && h0 < 22, show = !open ? 'free' : floor(h0) % 2 ? 'talk' : 'piano', E = await import('../street/encounters.js').catch(() => null), T = K.tr, g = K.g;
  let H, plan, au, held = null, tale = null, rd = null, want = null, asked = 0, helped = false, wave = -1, clock = 0, rest = 2, cheer = 0, lane = null, shotT = null, fov0 = 0, listen = null, line = -1, lineT = 1.5, gave = 0;
  const say = {}, alive = () => H?.current();
  // ---- who is there ----
  const taken = new Set(), seat = (id, n) => { const s = plan.seats.filter(q => q.id === id)[n]; taken.add(s); return s; };
  const sit = (s, o) => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, mode: 'sit', seatHeight: s.h, tableYaw: s.table ? s.yaw : undefined, seatOf: s, ...o });
  const ROUTES = [
    [[-5.85, 15.6], [-5.85, Z1 + .3], [-5.85, Z0 - .3], [-4.2, .4], [3.4, .9], [4.9, 2.7], [-3.4, 4.6], [-4.4, 1.2], [-7.45, .9], [-7.45, Z0 - .3], [-7.45, Z1 + .3], [-9.4, 15.8]],
    [[0, 18.7], [-19, 18.4], [-22, 14], [-22, -12], [-17, -17.4], [16, -17.4], [22, -12], [22, 14], [18, 18.4]],
    [...Array(14)].map((_, i) => [TREE.x + sin(-i * PI / 7) * 4.25, TREE.z + cos(-i * PI / 7) * 4.25]),
  ];
  const walker = (r, i) => ({ route: r, i, x: ROUTES[r][i][0], z: ROUTES[r][i][1], y: r === 2 || r === 0 && i > 1 && i < 10 ? LO : 0, yaw: 0, mode: 'walk', age: [16, 60] });
  function cast() {
    const stage = show === 'piano' ? { x: 2.28, z: -14.9, y: LO + .33, yaw: PI / 2, mode: 'sit', seatHeight: .49, age: [22, 45], role: 'piano', type: .77 } : show === 'talk' ? { x: -.7, z: -13.9, y: LO + .33, yaw: .1, mode: 'stand', age: [32, 60], role: 'talk' } : null;
    const list = [stage, { x: 8.3, z: -6.3, y: LO, yaw: -1.4, mode: 'stand', age: [22, 40], role: 'asker' }, walker(0, 0), sit(seat('table', 1), { read: 1 }), sit(seat('table', 4), { read: 1 }), walker(1, 3), sit(seat('counter', 1), { type: .76 }), sit(seat('stage', 2), { age: [25, 70] }), sit(seat('stage', 9), { age: [10, 70] }), { x: -9.55, z: -3.2, y: LO, yaw: -PI / 2, mode: 'stand', read: 1 }, walker(2, 4), sit(seat('table', 8), { read: 1 }), sit(seat('step', 1), { phone: 1, xl: 1 }), sit(seat('counter', 7), { type: .76 }),
      sit(seat('table', 11), { phone: 1 }), sit(seat('stage', 5), {}), { x: 5.3, z: -1.5, y: LO, yaw: -2.2, mode: 'stand', an: -1, age: [18, 40] }, { x: 4.75, z: -.8, y: LO, yaw: -2.5, mode: 'stand', age: [18, 40] }, sit(seat('step', 3), { phone: 1 }), sit(seat('arm', 0), { read: 1, xl: 2 }), sit(seat('counter', 12), { read: 1 }), walker(1, 7), sit(seat('counter', 4), { read: 1 })];
    const ok = list.filter(Boolean); return open ? ok.slice(0, K.low ? 14 : 23) : [ok[1], ok[2], ok[3], ok[9], ok[6]].filter(Boolean);
  }
  let people = [], guests = [];
  const of = role => people.find(p => p.role === role), gest = (p, name) => { p.act = name; };
  function step(dt, P) {
    people.forEach((p, i) => {
      const a = guests[i]?.lk; if (a && !p.set) { p.set = 1; p.born = clock; Object.defineProperty(a, 'gesture', { configurable: true, get: () => p.mode === 'walk' ? 'none' : p.act || (p.read ? 'book' : p.idle || 'none'), set: v => { p.idle = v; } }); if (p.xl) a.xl = p.xl; if (p.phone) a.sph = 1; if (p.type) a.taskY = p.type; if (p.read && p.mode === 'sit') { p.mode = 'stand'; p.later = 1; } if (p.type) guests[i].task = 'till'; }
      if (p.later && a?._av && clock - p.born > .7) { p.later = 0; p.mode = 'sit'; } // the book is taken up standing, then one sits down with it
      if (p.act && (p.actT = (p.actT || 2.6) - dt) < 0) { p.act = null; p.actT = 0; }
      if (p.route == null) return; const R = ROUTES[p.route], q = R[(p.i + 1) % R.length], dx = q[0] - p.x, dz = q[1] - p.z, d = hypot(dx, dz), l = plan.onLane(p.x, p.z, p.y), px = P.x - p.x, pz = P.z - p.z, block = abs(P.y - p.y) < 1 && hypot(px, pz) < 1 && px * dx + pz * dz > 0;
      if (d < .08) { p.i = (p.i + 1) % R.length; return; } const v = l ? .5 : block ? 0 : .95; p.mode = l || !v ? 'stand' : 'walk'; const s = min(d, v * dt); p.x += dx / d * s; p.z += dz / d * s; p.yaw += atan2(sin(atan2(dx, dz) - p.yaw), cos(atan2(dx, dz) - p.yaw)) * min(1, dt * 6); p.y = l ? plan.laneY(p.z) : p.y > -3 ? 0 : LO;
    });
  }
  // ---- words over heads ----
  const speak = (role, text, s = 5) => { const p = of(role); if (!p || !E) return; const A = say[role] ||= { height: 1.72 }; E.speak(A, text, s); };
  const talkers = dt => { for (const r in say) { const p = of(r), A = say[r]; if (!p) continue; A.x = H.origin.x + p.x; A.y = H.origin.y + p.y; A.z = H.origin.z + p.z; E.bubble(A, dt); } };
  const hush = () => { for (const r in say) { say[r].el?.remove(); say[r].el = null; } };
  // ---- camera of a scene: glides from where it is ----
  function look(to, hide) { const c = g.camera, o = H.origin; if (!shotT) fov0 = c.fov; const f = new K.THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion); shotT = { a: [[c.position.x - o.x, c.position.y - o.y, c.position.z - o.z], [c.position.x - o.x + f.x * 2, c.position.y - o.y + f.y * 2, c.position.z - o.z + f.z * 2], c.fov], b: to, k: 0, hide }; }
  function unlook() { if (!shotT) return; shotT = null; H.shot = null; H.hidePlayer = false; const c = g.camera; c.fov = fov0; c.updateProjectionMatrix(); }
  function glide(dt) { const s = shotT; if (!s) return; s.k = min(1, s.k + dt / 1.1); const k = ease(s.k), m = (p, q) => p.map((v, i) => mix(v, q[i], k)); H.shot = [m(s.a[0], s.b[0]), m(s.a[1], s.b[1]), mix(s.a[2], s.b[2], k)]; H.hidePlayer = s.hide && s.k > .72; }
  const at = (p, yaw, y) => ({ x: p.x, z: p.z, y: y ?? p.y, yaw });

  // ---- take a book ----
  const inHand = new K.THREE.Mesh(new K.THREE.BoxGeometry(.035, .22, .16), new K.THREE.MeshStandardMaterial({ roughness: .75 })); inHand.visible = false;
  let busy = false;
  const flow = fn => async (...a) => { if (busy) return; busy = true; try { await fn(...a); } catch (e) { console.warn('[places] starfield', e); } finally { busy = false; } };
  let bookmark;
  const take = flow(async p => {
    const owns = visitor({ G: () => window.__game, signal: K.signal });
    const current = () => alive() && owns();
    const list = BOOKS.filter(b => b.f === p.f), pose = H.pose(at(p, p.yaw), { doing: 'reach', lock: true }); K.cue('note', .15); await wait(900);
    if (!current() || H.posed !== pose) return;
    const titles = list.map(b => b.t);
    const mystery = p.f === 1 && titles.length < 3 ? titles.push('사건을 푸는 책') - 1 : -1;
    const i = await K.ask(K.fill(T('{f} 서가'), { f: T(FIELDS[p.f]) }), '어떤 책을 꺼낼까요?', titles);
    if (!alive() || H.posed !== pose) return;
    H.stand();
    if (i < 0 || !current()) return;
    if (i === mystery) {
      const reader = await import('./library-mystery.js').catch(() => null);
      if (!current()) return;
      if (!reader) { K.toast('책이 잘 펴지지 않아요. 잠시 후 다시 꺼내 보세요.'); return; }
      if (!bookmark?.owns()) bookmark = { owns };
      await reader.readMystery(K, bookmark, current);
      return;
    }
    held = list[i]; inHand.material.color.set(held.c); K.say('{t}, {a}. 앉을 자리를 찾아보세요', { t: T(held.t), a: T(held.a) }); K.reward('book', 20, { icon: '📕' });
  });
  // ---- read it ----
  function read(s) {
    if (!held || rd) return; const b = tale ||= openBook(K.THREE, plan.night), yaw = s.yaw, fx = sin(yaw), fz = cos(yaw), lap = !s.table, d = lap ? .4 : .5, y = s.y + (lap ? .83 : s.table + .03), tilt = lap ? .5 : .24; b.open(held, T); b.group.position.set(s.x + fx * d, y, s.z + fz * d); b.group.rotation.set(0, yaw + PI, 0, 'YXZ'); b.group.rotation.x = tilt; b.group.traverse(m => m.layers.enable(5)); if (!b.group.parent) plan.group.add(b.group); b.group.visible = false;
    rd = { s, t: 0, done: false }; K.cue('note', .15); au?.paper();
    H.pose(at(s, yaw), { seat: s.h, doing: 'book', stop: '책 덮기', onEnd: () => { if (rd) { rd = null; b.group.visible = false; unlook(); } } });
    // straight above the page: as near as the width of the screen allows
    const c = g.camera, far = .5, half = max(.155 / far, .215 / far / c.aspect), n = [-fx * sin(tilt), cos(tilt), -fz * sin(tilt)]; rd.cam = [[s.x + fx * d + n[0] * far - fx * .1, y + n[1] * far, s.z + fz * d + n[2] * far - fz * .1], [s.x + fx * d, y, s.z + fz * d], min(100, 2 * atan(half) * 180 / PI)];
  }
  const turn = () => { if (!tale.turn()) return; au?.paper(); };
  function reading(dt) { if (!rd) return; rd.t += dt; tale.tick(dt); if (rd.t > 1.5 && !shotT) look(rd.cam, true); if (shotT) tale.group.visible = shotT.k > .72; if (tale.last && !tale.busy && !rd.done) { rd.done = true; K.reward('read', 50, { fx: 'read', icon: '📖' }); K.say('마지막 쪽이에요. {t}', { t: T(held.t) }); } }
  // ---- stage ----
  function listenAt(s) { listen = { t: 0, from: au?.bar ?? -1 }; H.pose(at(s, s.yaw), { seat: s.h, doing: 'hands_lap', stop: '일어나기', onEnd: () => { listen = null; unlook(); } }); look([[s.x * .5 + .2, LO + 2.05, s.z + 2.6], [1.3, LO + 1.75, -15], 52]); if (show === 'talk') { line = -1; lineT = 1.4; hush(); } }
  const applaud = () => { cheer = 3.4; au?.clap(); for (const p of people) if (p.mode === 'stand' && p.role !== 'talk' && p.y < -3) gest(p, 'clap'); };
  const question = flow(async () => {
    const me = listen, i = await K.ask('이야기 자리', '질문 있으신 분?', ASKS.map(a => a[0]), '듣기만 할래요'); if (!alive() || !me || listen !== me) return; if (i >= 0) { speak('talk', T(ASKS[i][1]), 6); gest(of('talk'), 'talk_both'); await wait(3500); if (!alive() || listen !== me) return; }
    applaud(); K.reward('stage', 40, { fx: 'fun', icon: '👏' }); K.toast('짧은 이야기를 끝까지 들었어요');
  });
  function perform(dt, P) {
    const d = hypot(P.x - 3, P.z + 14.6) + abs(P.y - LO) * .6; let end = false;
    if (au) end = au.tick((show === 'talk' ? 0 : 1) * (listen || solo ? 1 : max(.1, 1 - d / 34)));
    if (listen) listen.t += dt;
    if (show === 'piano') { if (au ? au.bar < 0 : clock % 54 > 48) { rest -= dt; if (rest < 0) { rest = 7; au?.play(); } } if (end || !au && listen?.t > 24 && !listen.ok) { applaud(); if (listen && listen.t > 12 && !listen.ok) { listen.ok = 1; K.reward('stage', 40, { fx: 'fun', icon: '🎹' }); K.toast('작은 왈츠를 끝까지 들었어요'); } } }
    if (show === 'talk' && (listen || d < 11)) { lineT -= dt; if (lineT < 0 && line < TALK.length) { line++; if (line < TALK.length) { speak('talk', T(TALK[line]), 4.6); gest(of('talk'), ['talk_hand', 'talk_both', 'point', 'think'][line % 4]); lineT = 5; } else if (listen) { lineT = 1e9; question(); } else { line = -1; lineT = 25; } } }
    if (solo && (end || !au && (solo.t += dt) > 20)) { applaud(); K.reward('stage', 40, { fx: 'fun', icon: '🎹' }); K.toast('늦은 서가에 왈츠가 남았어요'); H.stand(); }
  }
  let solo = null; const playSelf = () => { solo = { t: 0 }; H.pose({ x: 2.28, z: -14.9, y: LO + .33, yaw: PI / 2 }, { seat: .49, doing: 'type', arg: { height: .77 }, stop: '그만 치기', onEnd: () => { solo = null; au?.stop(); unlook(); } }); look([[.4, LO + 2.1, -10.2], [3.1, LO + 1.2, -14.9], 48]); au?.play(); };
  // ---- a stranger wants a book ----
  const hear = flow(async () => {
    want = WANTS[(asked + floor(random() * WANTS.length)) % WANTS.length]; asked = 1; const p = of('asker'); gest(p, 'talk_hand'); const i = await K.ask('책 골라 주기', want.t, ['찾아볼게요'], '다음에요'); if (!alive()) return;
    if (i < 0) { want = null; return; } speak('asker', T('고맙습니다! 여기 있을게요.'), 4); gest(p, 'bow'); K.toast('서가 위 검은 이름표를 보고 책을 골라 오세요');
  });
  const give = flow(async () => {
    const p = of('asker'), b = held, w = want, a = atan2(H.at.x - p.x, H.at.z - p.z); p.yaw = a; const pose = H.pose({ x: p.x + sin(a) * .95, z: p.z + cos(a) * .95, y: LO, yaw: a + PI }, { doing: 'give', lock: true }); gest(p, 'take'); await wait(1300); if (!alive() || H.posed !== pose) return; H.stand(); held = null; helped = true; want = null; const good = b.f === w.f;
    p.read = 1; p.act = null; speak('asker', T(good ? w.y : '생각한 거랑 다른데, 그래서 더 궁금하네요.'), 7); K.cue('note', .3); K.reward('stranger', good ? 50 : 30, { fx: 'jeong', icon: '🤝' }); await wait(1500); if (alive()) K.say(good ? '{t}, 딱 맞는 책이었어요' : '{t}, 뜻밖의 추천이 됐어요', { t: T(b.t) });
  });
  // ---- picture ----
  const photo = flow(async () => {
    const list = ['v_sign', 'big_heart', 'book'], i = await K.ask('높은 책장 아래', '어떤 자세로 찍을까요?', ['손가락 브이', '큰 하트', '책 읽는 척']); if (!alive() || i < 0) return;
    const pose = H.pose(at(PHOTO, PHOTO.yaw, LO), { doing: list[i], stop: '그만 찍기',
      onEnd() { film?.(false); unlook(); } });
    const shooting = () => alive() && H.posed === pose;
    look(PHOTO.cam);
    for (const n of ['3', '2', '1']) {
      await wait(900);
      if (!shooting()) return;
      g.toast?.(n);
    }
    await wait(500);
    if (!shooting()) return;
    K.cue('shutter', .6);
    const drawn = await snap();
    if (!shooting()) return;
    if (!drawn) { H.stand(); return; }
    K.reward('photo', 30, { fx: 'fun', icon: '📸' });
    K.toast('13미터 책장이 다 들어왔어요');
    await wait(700);
    if (shooting()) H.stand();
  });
  // An interrupted shot must not copy the next frame or credit its visitor.
  let film = null;
  const snap = () => new Promise(resolve => {
    function finish(drawn) {
      if (film !== finish) return;
      film = null;
      clearTimeout(timer);
      resolve(drawn);
    }
    const timer = setTimeout(() => finish(false), 1500);
    film = finish;
  });
  function develop() { // right after the picture was drawn, before the browser clears it
    const ok = film; const src = g.renderer.domElement, c = D.createElement('canvas'), w = min(src.width, src.height * 1.25), h = w / 1.25, k = 420 / w; c.width = 440; c.height = h * k + 62; const x = c.getContext('2d'); x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 10, 10, 420, h * k); x.fillStyle = '#4a4038'; x.font = '600 19px "Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.fillText(T('별마당 도서관'), 220, h * k + 42);
    c.setAttribute('aria-hidden', 'true'); c.id = 'sl-pic'; c.style.cssText = 'position:fixed;left:50%;top:46%;width:min(300px,64vw);transform:translate(-50%,-50%) rotate(-2.5deg);box-shadow:0 10px 34px rgba(0,0,0,.5);z-index:30;pointer-events:none;transition:opacity .5s'; D.body.append(c); setTimeout(() => { c.style.opacity = 0; setTimeout(() => c.remove(), 550); }, 3600); ok(true);
  }
  // ---- a star for the tree ----
  const stars = []; let wishes = 0;
  const wish = flow(async a => {
    const i = await K.ask('겨울 책나무', '종이별에 뭐라고 적을까요?', WISH); if (!alive() || i < 0) return; const p = H.at, yaw = atan2(TREE.x - p.x, TREE.z - p.z), pose = H.pose({ ...p, yaw }, { doing: 'reach', lock: true }); await wait(900); if (!alive() || H.posed !== pose) return;
    const S = shapes(K.THREE), v = (k, r) => [sin(k) * r, cos(k) * r, 0]; for (let j = 0; j < 10; j++) { const u = j * PI / 5, A = v(u, j % 2 ? .045 : .11), B = v(u + PI / 5, j % 2 ? .11 : .045); S.quad([0, 0, .03], B, A, A, '#ffe08a').quad([0, 0, -.03], A, B, B, '#ffe08a'); } const m = S.mesh(new K.THREE.MeshBasicMaterial({ vertexColors: true })), q = yaw + PI + (random() - .5) * .3, r = 2.45; m.castShadow = m.receiveShadow = false; m.position.set(TREE.x + sin(q) * r, LO + 1.35 + random() * .4, TREE.z + cos(q) * r); m.rotation.y = q; m.layers.enable(5); if (stars.length > 7) { const o = stars.shift(); o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } stars.push(m); plan.group.add(m);
    H.stand(); wave = 0; wishes++; K.cue('reward', .3); K.say('"{w}" 별을 달았어요', { w: T(WISH[i]) }); K.reward('wish', 20, { fx: 'fun', icon: '⭐' }); for (const w of people) if (w.mode === 'stand' && !w.role && hypot(w.x - TREE.x, w.z - TREE.z) < 7) gest(w, 'cheer');
  });
  // ---- escalators: walked onto, or with one press ----
  const ride = flow(async l => {
    const up = l.dir > 0, from = up ? Z0 - .5 : Z1 + .5, to = up ? Z1 + .7 : Z0 - .9, p = H.at, a = { x: p.x, z: p.z, y: p.y, yaw: up ? 0 : PI }, me = H.pose(a, { stop: '걸어서 가기' }); let t = performance.now(); const move = async (x, z, v) => { for (;;) { await new Promise(requestAnimationFrame); if (!alive() || H.posed !== me) return false; const n = performance.now(), dt = min(.1, (n - t) / 1e3), dx = x - a.x, dz = z - a.z, d = hypot(dx, dz), s = v * dt; t = n; if (d <= s) { a.x = x; a.z = z; return true; } a.x += dx / d * s; a.z += dz / d * s; a.y = plan.onLane(a.x, a.z, a.y) ? plan.laneY(a.z) : a.y > -3 ? 0 : LO; } };
    if (!await move(l.x, from, 1.3)) return; a.yaw = up ? 0 : PI; g.st.camYaw = a.yaw + PI; if (!await move(l.x, to, .75)) return; if (H.posed === me) H.stand();
  });
  function rides(P) { const l = plan.onLane(P.x, P.z, P.y); if (l && l.dir) { if (!lane) lane = { l, y: P.y }; } else if (lane) { if (abs(P.y - lane.y) > 4.5) K.reward('ride', 20, { icon: '↕️' }); lane = null; } }

  // ---- prompts ----
  const q = (o, run) => Object.assign(o, { run }), Q = { shelf: plan0 => plan0.picks.map(p => ({ x: p.x, z: p.z, y: p.y, r: 1.35, icon: '📚', label: '책 꺼내 보기', run: () => take(p) })) };
  let shelfQ = [], seatQ = []; const turnQ = { kind: 'home', d: 0, r: 1, icon: '📖' }, askQ = { x: 8.3, z: -6.3, y: LO, r: 2, icon: '💬' }, giveQ = { x: 8.3, z: -6.3, y: LO, r: 2, icon: '🤝', label: '책 건네기', run: give };
  const photoQ = { x: PHOTO.x, z: PHOTO.z, y: LO, r: 1.3, icon: '📸', label: '책장 아래에서 사진 찍기', run: photo }, wishQ = { x: TREE.x, z: TREE.z, y: LO, r: 4.1, icon: '⭐', label: '종이별 달기', run: wish }, downQ = { x: LANES[0].x, z: Z1 + 1, y: 0, r: 1.5, icon: '⬇️', label: '에스컬레이터 타고 내려가기', run: () => ride(LANES[0]) }, upQ = { x: LANES[1].x, z: Z0 - 1.2, y: LO, r: 1.5, icon: '⬆️', label: '에스컬레이터 타고 올라가기', run: () => ride(LANES[1]) }, pianoQ = { x: 2.2, z: -12.6, y: LO, r: 1.7, icon: '🎹', label: '피아노 치기', run: playSelf };
  function near(P, out) {
    if (busy || !H) return; for (const s of shelfQ) H.offer(out, s); for (const s of seatQ) { const stage = s.seat.id === 'stage' && show !== 'free'; s.label = stage ? '앉아서 듣기' : held ? '앉아서 책 읽기' : '잠깐 앉기'; s.icon = stage ? '🎧' : held ? '📖' : '🪑'; H.offer(out, s); }
    H.offer(out, photoQ); H.offer(out, wishQ); H.offer(out, downQ); H.offer(out, upQ); if (show === 'free') H.offer(out, pianoQ);
    if (!helped) { if (want && held) H.offer(out, giveQ); else if (!want) H.offer(out, q(Object.assign(askQ, { label: '부탁 들어 보기' }), hear)); }
  }
  const use = s => { if (s.id === 'stage' && show !== 'free') listenAt(s); else if (held) read(s); else H.pose(at(s, s.yaw), { seat: s.h, doing: s.id === 'arm' ? 'cross_leg' : 'hands_lap', stop: '일어나기' }); };

  function tick(dt, P) {
    clock += dt; plan.step(dt, P); if (!H) return; step(dt, P); if (E) talkers(dt); reading(dt); glide(dt); perform(dt, P); rides(P);
    if (wave >= 0) { wave += dt; plan.wave(wave); if (wave > 4) { plan.wave(99); wave = -1; } }
    inHand.visible = !!held && !rd; if (inHand.visible) { const y = g.st.yaw; inHand.position.set(P.x - cos(y) * .27 + sin(y) * .05, P.y + .78, P.z + sin(y) * .27 + cos(y) * .05); inHand.rotation.set(.25, y, 0, 'YXZ'); }
    if (!helped && !want && !busy && P.y < -3 && hypot(P.x - 8.3, P.z + 6.3) < 6.5 && clock > gave) { gave = clock + 16; speak('asker', T('저기요, 책 한 권만 골라 주실래요?'), 5); const p = of('asker'); if (p) { p.yaw = atan2(P.x - p.x, P.z - p.z); gest(p, 'wave_small'); } }
  }
  H = await openHall(K, { guards: true,
    name: '별마당 도서관',
    build(THREE, o) { plan = buildHall(THREE, { ...o, show }); people = cast(); Object.assign(plan, { people, tick, near, exits: [{ x: 0, z: 19.7, y: 0, r: 1.7, label: '광장으로 나가기' }] }); shelfQ = Q.shelf(plan); seatQ = plan.seats.filter(s => !taken.has(s)).map(s => ({ seat: s, x: s.x - (s.table ? sin(s.yaw) * .3 : -sin(s.yaw) * .35), z: s.z - (s.table ? cos(s.yaw) * .3 : -cos(s.yaw) * .35), y: s.y, r: .95, run: () => use(s) })); plan.group.add(inHand); const end = plan.dispose; plan.dispose = () => { end(); tale?.dispose(); hush(); D.getElementById('sl-pic')?.remove(); au?.close(); au = null; }; return plan; },
    onEnter(h) { h.near0 = h.near; h.near = out => {
      if (!h.current()) return;
      if (!rd) return h.near0(out);
      if (tale.busy || !(shotT?.k >= 1)) return;
      const book = rd, last = tale.last;
      out.push({ ...turnQ, s: turnQ, label: T(last ? '책 덮기' : '책장 넘기기'),
        run() {
          if (!h.current() || rd !== book || tale.busy || tale.last !== last) return;
          if (last) h.stand(); else turn();
        } });
    }; guests = (typeof g.npc === 'function' ? g.npc() : g.npc)?.guests || []; au = sound(); K.reward('enter', 20, { icon: '📚' }); if (!open) K.toast('문 닫은 뒤의 서가예요. 조용히 둘러보세요'); },
    onExit() { if (shotT) { shotT = null; g.camera.fov = fov0; g.camera.updateProjectionMatrix(); } if (held) K.toast('책은 서가에 두고 나왔어요'); },
  });
  if (!H) { au?.close(); return null; }
  // the picture is copied in the same turn in which the hall has been drawn
  const R = g.renderer, draw = R.render; if (draw.__hall) { const f = function (s, c) { const r = draw.call(R, s, c); if (film && alive() && s === g.scene) develop(); return r; }; f.__ci = 1; f.__hall = 1; R.render = f; }
  return H;
}

export async function create(K) {
  const { THREE } = K, wx = K.x + 43.9, wz = K.z - 2, yaw = atan2(-.927, .375), nx = sin(yaw), nz = cos(yaw), X = wx + nx * .1, Z = wz + nz * .1, y = K.ground(X + nx * 1.6, Z + nz * 1.6), right = [cos(yaw), -sin(yaw)];
  const gy = s => K.ground(X + nx * 1 + right[0] * s, Z + nz * 1 + right[1] * s), yl = gy(-3.2), yr = gy(3.2), base = min(yl, yr, y) - .15;
  // a glazed porch against the lobby: two posts, a canopy with the name, doors with the lit shelves behind
  const pic = sheet(THREE, 1024, 512, (g, w, h) => {
    g.fillStyle = '#20170f'; g.fillRect(0, 0, w, h); for (let r = 0; r < 9; r++) { const y0 = 128 + r * 42; const l = g.createLinearGradient(0, y0, 0, y0 + 42); l.addColorStop(0, '#e2a25a'); l.addColorStop(.3, '#8a5a2e'); l.addColorStop(1, '#3a2415'); g.fillStyle = l; g.fillRect(0, y0, w, 42); let x = 4; while (x < w) { if (random() < .06) { x += 14; continue; } const b = 4 + random() * 7, t = 22 + random() * 11; g.fillStyle = ['#efe6d2', '#d9cdb4', '#7d9aa0', '#33506b', '#a24a3c', '#5d7a62', '#c79a45', '#51392b', '#e8e0d0'][random() * 9 | 0]; g.fillRect(x, y0 + 40 - t, b, t); x += b + 1; } g.fillStyle = '#b5773f'; g.fillRect(0, y0 + 39, w, 4); } for (let x = 0; x < w; x += 73) { g.fillStyle = '#9a6434'; g.fillRect(x, 128, 4, 384); }
    g.fillStyle = '#2b2018'; g.fillRect(0, 0, w, 124); g.fillStyle = '#ffe7b6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 78px "Noto Sans KR",sans-serif'; g.fillText('별마당 도서관', 400, 64); g.font = '600 34px "Noto Sans KR",sans-serif'; g.fillText('Starfield Library', 850, 66);
  });
  const S = shapes(THREE), L = S; S.move(X, base, Z, yaw); const f = y - base, WD = '#6b4526', ST = '#5f6466';
  S.box(0, 0, .55, 6.7, f, 1.5, '#8b8278').box(-3.2, 0, .5, .32, f + 3.5, 1, WD).box(3.2, 0, .5, .32, f + 3.5, 1, WD).box(0, f + 3, .75, 7.2, .95, 1.5, '#2b2018').box(0, f + 2.94, .75, 7.3, .07, 1.62, WD).box(0, f + 3.94, .75, 7.3, .06, 1.62, WD); for (const x of [-3, -1.55, 0, 1.55, 3]) S.box(x, f, .36, .07, 2.95, .08, ST); S.box(0, f + 2.5, .36, 6, .06, .08, ST); for (const x of [-.16, .16, -1.71, -1.39, 1.39, 1.71]) S.bar([x, f + .8, .46], [x, f + 1.45, .46], .016, '#c9cdce'); S.box(0, f, 1.05, 3, .012, .8, '#3a3733');
  for (let i = 0; i < 18; i++) S.box(-2.95 + i * .347, f + 3.02, 1.52, .025, .9, .03, WD);
  L.face(0, f + .02, .3, 6, 2.9, 0, [.02, .004, .72, .74], '#ffffff'); L.face(.1, f + 3.1, 1.545, 6.2, .74, 0, [.005, .765, .995, .995], '#ffffff'); for (const x of [-2.2, -.7, .7, 2.2]) L.box(x, f + 2.925, .8, .16, .012, .16, '#ffe2ac');
  // one draw: the white texel of the timber parts gives colour and no light of its own
  const own = pic.image, cv = D.createElement('canvas'); cv.width = own.width; cv.height = own.height; { const q = cv.getContext('2d'); if (q) { q.drawImage(own, 0, 0); q.fillStyle = '#000'; q.fillRect(0, own.height - 6, 6, 6); } }
  const shine = new THREE.CanvasTexture(cv); shine.colorSpace = THREE.SRGBColorSpace;
  const lm = new THREE.MeshStandardMaterial({ map: pic, emissiveMap: shine, emissive: '#ffffff', emissiveIntensity: .5, vertexColors: true, roughness: .6 }), a = S.mesh(lm, 'place-starfield-library-levels'); a.userData.place = 'starfield-library'; K.add(a);
  { const c = (s, d, r) => ({ x0: X + right[0] * s + nx * d - r, x1: X + right[0] * s + nx * d + r, z0: Z + right[1] * s + nz * d - r, z1: Z + right[1] * s + nz * d + r, top: y + 3.4, bottom: base }); K.solid([c(-3.2, .5, .3), c(3.2, .5, .3)]); }
  let going = false; const door = { x: X + nx * 1.7, z: Z + nz * 1.7, r: 3, icon: '📚', label: '별마당 도서관 들어가기', ok: () => !going && K.onFoot(), run: async () => { if (going) return; going = true; try { await visit(K); } finally { going = false; } } };
  let dim = -1; const far = { x: X, z: Z };
  return {
    near(x, z, out) { K.prompt(out, door); },
    tick() { a.visible = K.away(far) < 90; const k = K.dark(); if (abs(k - dim) > .02) { dim = k; lm.emissiveIntensity = .5 + .55 * k; } },
    dispose() { pic.dispose(); shine.dispose(); },
  };
}
