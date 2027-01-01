// Garosu-gil (가로수길), Sinsa-dong: the ginkgo street of shop fronts between Apgujeong-ro and Dosan-daero.
//   Facts: about 160 ginkgo trees on both sides of a two lane street, design shops first and flagship stores later (ko.wikipedia.org 신사동
//   가로수길). Four shops in ten and more have stood empty since 2024 (heraldcorp.com article 10512034, June 2025): hence the fronts to let.
//   Walls, yard and street line: the building outlines and roads of the game (OpenStreetMap contributors, Overture Maps, ODbL).
//   Estimates: which house has which front, all shop names, goods, prices, the sellers and their hours. The plot west of the street at
//   37.5209 is open in the game's data; in reality a glass store stands back from the street there. Here it is a market yard.
//   What one can do: light up three shop windows and strike the pose of the dummy, have a passer-by take a picture at the flower arch,
//   try and buy a ring, drink something warm on the terrace, sit for a pencil portrait.
//   Drawing: one still mesh and one of glass and lamps, with the easel and the three windows. People are
//   street guests of npc.js (collider.outdoorVisitors), so they cost no draw of their own.
import { stillSheets, glassSheets, room, drawing, together } from './garosu-gil-art.js';
import { build, YARD, D, local } from './garosu-gil-build.js';
import { speak, bubble } from '../street/encounters.js';
const { hypot, sin, cos, PI, min, max } = Math, ID = 'garosu-gil';
const css = '.gsg-pic{position:fixed;left:50%;top:45%;z-index:6;transform:translate(-50%,-50%) rotate(-2.5deg);max-width:min(300px,62vw);max-height:54vh;border:10px solid #fbfaf6;border-bottom-width:34px;border-radius:3px;box-shadow:0 10px 32px rgba(0,0,0,.5);pointer-events:none;animation:gsgIn .45s ease-out}.gsg-paper{border:6px solid #cbb68f;border-bottom-width:6px;transform:translate(-50%,-50%);background:#ece5d6}.gsg-fl{position:fixed;inset:0;z-index:7;background:#fff;pointer-events:none;animation:gsgFl .35s forwards}@keyframes gsgIn{from{opacity:0;margin-top:30px}}@keyframes gsgFl{to{opacity:0}}@media(prefers-reduced-motion:reduce){.gsg-pic,.gsg-fl{animation-duration:.01s}}';

export async function create(K) {
  const { THREE, g } = K, st = g.st, coll = () => K.coll(), doc = document;
  // the ground of the street has to be there first
  const need = [[7, 9], [7, 10], [8, 10]], warm = [[3957, 5082], [3950, 5030], [3945, 5064], [3985, 5174], [3942, 4967], [3996, 5268]];
  for (; !K.closed;) { const c = coll(); if (c && need.every(([a, b]) => c.hasRoad?.(a, b)) && warm.every(([x, z]) => c.warmAt?.(x, z, 2) !== false)) break; await new Promise(r => setTimeout(r, 250)); }
  if (K.closed) return {};
  const month = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, B = build(THREE, K, month), a = stillSheets(THREE), gl = glassSheets(THREE);
  const matS = new THREE.MeshStandardMaterial({ map: a.map, vertexColors: true, roughness: .84, alphaTest: .5, emissive: '#ffffff', emissiveMap: a.glow, emissiveIntensity: .2 });
  const matG = new THREE.MeshStandardMaterial({ map: gl.map, vertexColors: true, transparent: true, depthWrite: false, roughness: .14, emissive: '#ffffff', emissiveMap: gl.glow, emissiveIntensity: 0 });
  const cv = doc.createElement('canvas'); cv.width = cv.height = 512; const pen = cv.getContext('2d'), tex = { set needsUpdate(_) { gl.live(cv); } }; // the easel and the windows lie in the right half of the glass sheets
  const lit = [0, 0, 0], ROOM = [0, 0, 1], PX = 4, PY = 3, PW = 192, PH = 246;
  const window_ = (i, on) => { room(pen, i * 171 + 1, 261, 169, 249, ROOM[i], on ? 1 : 0); if (on > 0 && on < 1) { pen.fillStyle = `rgba(18,20,26,${.6 * (1 - on)})`; pen.fillRect(i * 171, 260, 171, 252); } tex.needsUpdate = true; };
  const blank = () => { pen.fillStyle = '#ece5d6'; pen.fillRect(0, 0, 202, 256); tex.needsUpdate = true; };
  if (pen) { pen.fillStyle = '#ece5d6'; pen.fillRect(0, 0, 512, 512); for (let i = 0; i < 3; i++) window_(i, 0); }
  const still = K.add(B.S.mesh(matS, `place-${ID}-levels`)), glass = K.add(new THREE.Mesh(together(THREE, B.L, B.G), matG));
  glass.name = `place-${ID}-glass`; glass.castShadow = glass.receiveShadow = false; glass.renderOrder = 2;
  for (const m of [still, glass]) { m.userData.place = ID; m.matrixAutoUpdate = false; m.updateMatrix(); }
  const tube = new THREE.TorusGeometry(.0098, .0021, 6, 16), ring = K.add(new THREE.Mesh(tube, new THREE.MeshStandardMaterial({ color: '#d5d7d8', roughness: .25, metalness: .9 }))); ring.name = `place-${ID}-ring`; ring.visible = false; ring.userData.place = ID;
  K.solid(B.solids); const deckTop = YARD.deck; K.solid([Object.assign(rectOf(deckTop), { walkableRoof: true })]);
  function rectOf(o) { const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => local(o, u * o.w / 2, v * o.d / 2)), xs = p.filter((_, i) => !(i % 2)), zs = p.filter((_, i) => i % 2); return { pts: new Float32Array(p), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: o.y }; }
  if (!doc.getElementById('gsg-css')) { const c = doc.createElement('style'); c.id = 'gsg-css'; c.textContent = css; doc.head.append(c); }

  // ---- people who stay here
  const Y = YARD, who = (id, age, sex, x, y, z, yaw, o = {}) => ({ id: ID + '-' + id, uid: ID + '-' + id, age, sex, x, y, z, yaw, mode: 'stand', p: (id.length * .137) % 1, height: 1.68, ...o });
  const spotOn = (o, x, z, y) => { const [a, b] = local(o, x, z); return [a, y ?? K.ground(a, b), b]; };
  const P = {
    maker: who('maker', 34, '여자', ...spotOn(Y.rings, -.1, -.74), Y.rings.yaw), potter: who('potter', 46, '남자', ...spotOn(Y.crafts, .2, -.74), Y.crafts.yaw, { an: -1 }),
    florist: who('florist', 52, '여자', ...spotOn(Y.flowers, 1.35, -.5), Y.flowers.yaw + .3), barista: who('barista', 27, '남자', ...spotOn(Y.bar, .1, -.62), Y.bar.yaw, { duty: true, task: 'prep', taskY: 1.05 }),
    artist: who('artist', 61, '남자', Y.artist[0], Y.artY, Y.artist[1], PI - .25, { mode: 'sit', seatHeight: .47, height: 1.3 }), passer: who('passer', 25, '여자', Y.wait[0], K.ground(...Y.wait), Y.wait[1], .6, { an: -1 }),
    friendA: who('friend-a', 29, '여자', Y.deck.chairs[0].x, Y.deck.y, Y.deck.chairs[0].z, Y.deck.chairs[0].yaw, { mode: 'sit', seatHeight: .47, height: 1.3 }), friendB: who('friend-b', 31, '여자', Y.deck.chairs[1].x, Y.deck.y, Y.deck.chairs[1].z, Y.deck.chairs[1].yaw, { mode: 'sit', seatHeight: .47, height: 1.3 }),
    browser: who('browser', 38, '남자', ...spotOn(Y.cards, .1, .78), Y.cards.yaw + PI),
  };
  const clerks = B.stars.map((s, i) => who('clerk-' + i, [26, 33, 29][i], i === 1 ? '남자' : '여자', ...spotOn(s.o, s.o.doorX + (s.x < s.o.doorX ? -.4 : .4), D + .66), s.o.yaw, { duty: true }));
  const people = [...Object.values(P), ...clerks], open = () => { const h = K.hour(); return h >= 11 && h < 21.5; };
  // A guest makes a gesture of people/gestures.js once when its name changes. npc.js writes 'none' every frame, so the name is kept beside it
  const act = (q, name, s = 3) => { const k = q.lk; if (k && !Object.getOwnPropertyDescriptor(k, 'gesture')?.get) Object.defineProperty(k, 'gesture', { configurable: true, get: () => q.ges || (q.an === -1 ? 'phone' : 'none'), set() {} }); q.ges = name; q.gesT = s; if (k && name === 'wave') k.wv = s; };
  const talk = (q, text, s = 4.5) => speak(q, K.tr(text), s);
  let shown = false;
  const staff = () => { const c = coll(); if (!c) return; const want = open() && hypot(st.pos.x - 3950, st.pos.z - 5058) < 95; if (want && !c.outdoorVisitors) { c.outdoorVisitors = people; shown = true; } else if (!want && c.outdoorVisitors === people) { delete c.outdoorVisitors; shown = false; } else shown = c.outdoorVisitors === people; };

  // ---- one thing at a time. A step of it waits with wait(); walking off or leaving ends it and tidies up
  let job = null; const timers = [];
  // the card at the side, put away again when the player leaves
  const choose = async (J, ...a) => { const shut = () => doc.querySelector('#god-vg .s')?.click(); J.undo.push(shut); const i = await Promise.race([K.ask(...a), wait(J, 1e5)]); J.undo.splice(J.undo.indexOf(shut), 1); if (J.over) throw J; return i ?? -1; };
  const wait = (J, s) => new Promise((ok, no) => J.over ? no(J) : timers.push({ J, s, ok, no }));
  const stop = J => { if (!J || J.over) return; J.over = true; for (let i = timers.length - 1; i >= 0; i--) if (timers[i].J === J) timers.splice(i, 1)[0].no(J); };
  async function start(run) {
    if (job || !K.onFoot()) return; const J = job = { over: false, undo: [], x: st.pos.x, z: st.pos.z }, cam = [st.camDist, st.camPitch];
    try { await run(J); } catch (e) { if (e !== J) console.warn('[places]', ID, e); }
    J.over = true; for (let i = timers.length - 1; i >= 0; i--) if (timers[i].J === J) timers.splice(i, 1); J.pose?.stop(); for (const f of J.undo) f(); if (J.view) { st.camDist = cam[0]; st.camPitch = cam[1]; } if (job === J) job = null;
  }
  const pose = (J, at, o) => { J.pose = K.hold(at, { ...o, onStop: () => stop(J) }); if (o.doing) J.pose.doing = o.doing; };
  const doing = (d, arg, side) => { if (st.seat) st.seat.doing = d ? { do: d, arg, side, fresh: true } : null; };
  const view = (J, yaw, pitch, dist) => { J.view = 1; st.camYaw = yaw; st.camPitch = pitch; st.camDist = dist; };
  const card = (el, cls, s) => { el.className = 'gsg-pic ' + cls; el.setAttribute('aria-hidden', 'true'); doc.body.append(el); setTimeout(() => el.remove(), s * 1e3); return el; };

  // shop windows
  const POSES = ['hips', 'visor', 'v_sign'], LINES = ['어서 오세요, 들어와서 보셔도 돼요!', '불 켜니까 다르죠? 편하게 보세요.', '오늘 새로 진열했어요. 들어오세요!'], PRAISE = ['마네킹보다 잘 어울리시는데요!', '와, 진열장에 서셔야겠어요!', '똑같아요! 사진 찍어 둘걸.'];
  const done = [0, 0, 0];
  const seeWindow = i => start(async J => {
    const s = B.stars[i], q = clerks[i], [x, , z] = spotOn(s.o, s.x, D + 1.0), at = { x, y: K.ground(x, z), z, yaw: s.o.yaw + PI }; pose(J, at, {}); view(J, s.o.yaw + (s.x < s.o.doorX ? -.55 : .55), .1, 3.1);
    await wait(J, .5); if (!lit[i]) { for (const v of [.5, .01, .8, .2, 1]) { window_(i, v); if (v > .4) K.cue('switch', .3, x, z); await wait(J, .11); } lit[i] = 1; window_(i, 1); }
    J.undo.push(() => { if (lit[i]) window_(i, 1); });
    await wait(J, .5); if (shown) { act(q, 'wave', 2.4); talk(q, LINES[i], 5); } await wait(J, 1.6);
    J.next = { icon: '🧍', label: '마네킹 포즈 따라 하기', go: 0 }; while (!J.next.go) await wait(J, .1); J.next = null;
    at.yaw = s.o.yaw; doing(POSES[i], undefined, 'R'); view(J, s.o.yaw + (s.x < s.o.doorX ? -.25 : .25), .05, 2.9); await wait(J, 2.1); if (shown) { act(q, i === 1 ? 'thumb_up' : 'laugh', 2.4); talk(q, PRAISE[i], 4.5); } K.cue('note', .3); await wait(J, 1.6);
    done[i] = 1; const n = done[0] + done[1] + done[2]; if (n < 3) K.say('쇼윈도 {n}곳째! 서쪽 길가에 불 꺼진 진열창이 더 있어요', { n }); else { const r = await K.reward('windows', 40, { fx: 'leisure' }); K.say(r.xp ? '쇼윈도 세 곳을 다 밝혔어요. 경험치 +{x}' : '쇼윈도 세 곳을 다 밝혔어요', { x: r.xp }); done.fill(0); }
  });

  // the flower arch: a passer-by takes the picture
  const snap = () => new Promise(ok => setTimeout(() => requestAnimationFrame(() => { let out = null; try {
    const src = g.renderer.domElement, h = src.height * .78, w = min(src.width * .96, h * .8), k = 380 / h, c = doc.createElement('canvas'); c.width = w * k | 0; c.height = 380; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, (src.width - w) / 2, src.height * .14, w, h, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data; let top = 0; for (let i = 0; i < d.length; i += 4004) top = max(top, d[i]); if (top > 8) out = c; } catch {} ok(out); })));
  const SHOTS = ['v_sign', 'big_heart', 'cheer'];
  const photo = () => start(async J => {
    const o = Y.photo, q = P.passer, [x, y, z] = spotOn(o, 0, 1.0), [sx, , sz] = spotOn(o, 1.45, 3.7); pose(J, { x, y, z, yaw: o.yaw }, {}); view(J, o.yaw + .1, .04, 3.9);
    if (shown) { act(q, 'nod', 1.5); talk(q, '제가 찍어 드릴게요!', 3.5); q.an = 0; J.undo.push(() => { q.go = Y.wait; q.after = () => { q.an = -1; q.yaw = .6; }; }); q.go = [sx, sz]; for (let i = 0; q.go && i < 90; i++) await wait(J, .1); q.yaw = Math.atan2(x - q.x, z - q.z); }
    let last = null;
    for (let k = 0; k < 3; k++) {
      doing(SHOTS[k], undefined, 'R'); if (shown) { act(q, 'none', .1); await wait(J, .15); act(q, 'photo', 4.4); talk(q, k === 0 ? '하나, 둘, 셋!' : k === 1 ? '한 장 더! 이번엔 하트요.' : '마지막! 신나게요!', 2.4); } await wait(J, 1.7);
      K.cue('shutter', .6); const f = doc.createElement('div'); f.className = 'gsg-fl'; doc.body.append(f); setTimeout(() => f.remove(), 400); const c = await snap(); if (J.over) throw J; if (c) { last?.remove(); last = card(c, '', 4.2); } await wait(J, 1.5);
    }
    if (shown) { act(q, 'thumb_up', 2); talk(q, '잘 나왔어요! 좋은 하루 보내세요.', 4); } doing('bow'); await wait(J, 1.5);
    const r = await K.reward('photo', 30, { fx: 'flash' }); K.say(r.xp ? '꽃 아치 앞에서 석 장을 남겼어요. 경험치 +{x}' : '꽃 아치 앞에서 석 장을 남겼어요', { x: r.xp });
  });

  // rings
  const RINGS = [['가는 은반지 12,000원', 12000, '#d5d7d8', .0017], ['매듭 은반지 18,000원', 18000, '#c7c9cb', .0032], ['황동 반지 9,000원', 9000, '#b78f45', .0024]];
  let finger = null, wearing = false, bone = null; const hand = new THREE.Vector3(), tip = new THREE.Vector3(), q0 = new THREE.Quaternion(), Zed = new THREE.Vector3(0, 0, 1);
  // the body has more than one skeleton, some of them at rest: the one whose left hand is held up is the one that is seen
  const findFinger = () => { finger = bone = null; let top = -1e9; const seen = new Set(), see = list => { const a = list.find(b => /^Ring1\.?_?L$/i.test(b.name)); if (!a || seen.has(a)) return; seen.add(a); a.getWorldPosition(hand); if (hand.y > top + .02) { top = hand.y; finger = a; bone = list.find(b => /^Ring2\.?_?L$/i.test(b.name)) || null; } }; g.getPerson()?.traverseVisible(o => { if (o.skeleton) see(o.skeleton.bones); }); };
  const putRing = () => { if (!finger?.parent) { ring.visible = false; return; } finger.getWorldPosition(hand); (bone || finger).getWorldPosition(tip); if (!bone) finger.parent.getWorldPosition(tip); tip.sub(hand); if (!bone) tip.negate(); const L = tip.length() || 1; hand.addScaledVector(tip, bone ? .55 : .25); ring.quaternion.copy(q0.setFromUnitVectors(Zed, tip.multiplyScalar(1 / L))); ring.position.copy(hand); ring.visible = st.camDist < 3.2 || !!g.cj?.fp; };
  const rings = () => start(async J => {
    const o = Y.rings, q = P.maker, tray = spotOn(o, -.2, .1, o.y + .84), [x, , z] = spotOn(o, -.15, .82), at = { x, y: K.ground(x, z), z, yaw: o.yaw + PI };
    if (shown) { act(q, 'nod', 1.4); talk(q, '다 제가 만든 거예요. 껴 보세요.', 5); }
    await g.hands?.do('use_at', { x: tray[0], y: tray[1], z: tray[2] }, { stand: { x, z }, hand: 'pinch', via: 'index', palm: [-.2, -.95, 0], hold: .5, sound: 'switch', gain: .15 }); if (J.over || !K.onFoot()) throw J;
    pose(J, at, { doing: 'watch' }); view(J, o.yaw + PI - .75, .28, 1.55); J.undo.push(() => { if (!J.bought) { wearing = false; ring.visible = false; } });
    for (let k = 0; ; k = (k + 1) % 3) {
      const [name, won, col, r] = RINGS[k]; ring.material.color.set(col); ring.scale.setScalar(1); ring.geometry.dispose(); ring.geometry = new THREE.TorusGeometry(.0096, r, 6, 18); doing('watch', undefined, 'L'); if (!wearing) { finger = null; await wait(J, 1); findFinger(); wearing = true; } K.cue('note', .22);
      if (shown) talk(q, ['어머, 손이 고우시네요.', '매듭은 하나하나 손으로 꼬았어요.', '황동은 낄수록 색이 깊어져요.'][k], 4);
      const i = await choose(J, '은반지 탁자', name, ['이걸로 할게요', '다른 것도 껴 볼래요'], '구경 잘했어요');
      if (i === 1) continue; if (i !== 0) { if (shown) talk(q, '또 오세요!', 3); return; }
      if (!await K.pay(won)) return; J.bought = 1; if (shown) { act(q, 'bow', 2); talk(q, '예쁘게 끼세요, 고맙습니다!', 4); } doing('watch', undefined, 'L'); await wait(J, 1.6);
      const w = await K.reward('ring', 30, { fx: 'leisure' }); K.say(w.xp ? '손가락에 반지가 반짝여요. 경험치 +{x}' : '손가락에 반지가 반짝여요', { x: w.xp }); return;
    }
  });

  // something warm on the terrace
  let cup = 0;
  const DRINKS = [['따뜻한 라떼 5,500원', 5500], ['유자차 6,000원', 6000], ['핫초코 6,000원', 6000]];
  const order = () => start(async J => {
    const o = Y.bar, q = P.barista; if (shown) talk(q, '어서 오세요, 뭐 드릴까요?', 6); st.yaw = o.yaw + PI;
    const i = await choose(J, '온도 커피', '테라스 자리도 있어요', DRINKS.map(d => d[0])); if (i < 0) return; if (!await K.pay(DRINKS[i][1])) return;
    if (shown) talk(q, '금방 해 드릴게요.', 2.5); K.cue('puddle', .14, o.x, o.z); await wait(J, 2.6); if (shown) { q.task = 'serve'; J.undo.push(() => { q.task = 'prep'; }); talk(q, '뜨거우니까 조심하세요!', 4); }
    const [x, y, z] = spotOn(o, .75, .1, o.y + 1.12); const ok = await g.hands?.do('take', { x, y, z }, { away: .7, hold: .5 }); if (ok === false && J.over) throw J; cup = 1; g.hands?.carry('cup'); K.cue('note', .25); K.toast('컵이 따뜻해요. 테라스 의자에 앉아 보세요');
  });
  const WATCH = [['friendA', '저 코트 봤어? 완전 내 스타일.'], ['friendB', '여기 앉아 있으면 시간 가는 줄 몰라.'], ['friendA', '저기 화가 아저씨, 매주 오신대.'], ['friendB', '나무에 불 들어오면 진짜 예뻐.']];
  const sit = c => start(async J => {
    const o = Y.deck; g.hands?.carry(null); pose(J, { x: c.x, y: o.y, z: c.z, yaw: c.yaw }, { seat: .47, doing: cup ? 'cup' : 'hands_lap', focusY: 1.15 }); view(J, o.yaw + PI + .35, .12, 2.9); J.undo.push(() => { if (cup) g.hands?.carry('cup'); });
    for (let k = 0, t = 0; ; k++) {
      await wait(J, 2.2); if (cup) { doing('sip'); await wait(J, 2.6); doing('cup'); } else await wait(J, 2.6); t += 4.8;
      if (shown) { const [id, line] = WATCH[k % 4]; talk(P[id], line, 4.2); if (P[id].lk) P[id].lk.lauW = k % 2; }
      if (cup && t > 14) { cup = 0; doing('hands_lap'); const r = await K.reward('terrace', 30, { fx: 'eat' }); K.say(r.xp ? '사람 구경하며 한 잔 다 마셨어요. 경험치 +{x}' : '사람 구경하며 한 잔 다 마셨어요', { x: r.xp }); }
    }
  });
  const bench = s => start(async J => { pose(J, s, { seat: .465, doing: cup ? 'cup' : 'hands_lap' }); g.hands?.carry(null); J.undo.push(() => { if (cup) g.hands?.carry('cup'); }); for (;;) await wait(J, 5); });

  // the pencil portrait
  const SAY = ['고개 살짝만 들어 주세요.', '눈이 참 맑으시네요.', '움직이지 마시고, 좋아요.', '머리 모양이 그리기 좋네요.', '거의 다 됐어요.'];
  const portrait = () => start(async J => {
    if (!await K.pay(10000)) return; const [x, z] = Y.sit, q = P.artist; pose(J, { x, y: Y.artY, z, yaw: .06 }, { seat: .47, doing: 'hands_lap', focusY: 1.15 }); view(J, .62, .2, 3.3); blank();
    if (shown) { talk(q, '편하게 앉으세요. 금방 그려 드릴게요.', 4); q.task = 'prep'; q.taskY = .95; } J.undo.push(() => { q.task = undefined; if (!J.kept) blank(); });
    let p = {}; try { p = g.avatar?.profile || {}; } catch {}
    const big = doc.createElement('canvas'); big.width = 400; big.height = 520; const b = big.getContext('2d'); b.fillStyle = '#ece5d6'; b.fillRect(0, 0, 400, 520); b.scale(2, 2);
    const steps = drawing(p, 3 + (Date.now() % 97)); await wait(J, 2);
    for (const [i, f] of steps.entries()) { f(b); pen.drawImage(big, PX, PY, PW, PH); tex.needsUpdate = true; if (shown && i % 3 === 1) talk(q, SAY[(i / 3 | 0) % 5], 3.6); if (i % 4 === 2) doing('smile_hair'); else if (i % 4 === 3) doing('hands_lap'); await wait(J, 1.35); }
    J.kept = 1; if (shown) { q.task = undefined; talk(q, '자, 다 됐습니다. 마음에 드세요?', 5); if (q.lk) q.lk.nodAt = performance.now(); } card(big, 'gsg-paper', 7); doing('clap'); await wait(J, 3);
    const r = await K.reward('portrait', 40, { fx: 'talk' }); K.say(r.xp ? '연필 초상화를 받았어요. 경험치 +{x}' : '연필 초상화를 받았어요', { x: r.xp });
  });

  // K.dark() follows the sun; a sky that somebody has chosen counts as well
  const dusk = () => max(K.dark(), { night: 1, sunset: .4 }[g.env?.tod] || 0);
  // ---- prompts
  const S0 = (at, r, icon, label, run, ok) => ({ x: at[0], z: at[at.length - 1], r, icon, label, run, ok });
  const list = [
    ...B.stars.map((s, i) => S0(spotOn(s.o, s.x, D + 1.0), 1.7, '🪟', '쇼윈도 들여다보기', () => seeWindow(i), () => !done[i])),
    S0(spotOn(Y.photo, 0, 1.4), 2.4, '📷', '꽃 아치에서 사진 부탁하기', photo), S0(spotOn(Y.rings, 0, .9), 1.7, '💍', '반지 껴 보기', rings, () => shown),
    S0(spotOn(Y.bar, 0, .9), 1.7, '☕', '따뜻한 음료 주문하기', order, () => shown && !cup), S0([Y.art.x + .5, Y.art.z - .7], 2.1, '🖼️', '초상화 부탁하기 (10,000원)', portrait, () => shown),
    ...Y.deck.chairs.slice(2).map(c => S0([c.x, c.z], 1.25, '🪑', '테라스에 앉기', () => sit(c))),
    ...[0, 1, 2].map(i => { const a = i * 2.1 + .5, x = Y.tree[0] + sin(a) * 1.02, z = Y.tree[1] + cos(a) * 1.02; return S0([x, z], 1.2, '🪑', '나무 벤치에 앉기', () => bench({ x, y: Y.treeY, z, yaw: a })); }),
  ];
  const more = { x: 0, z: 0, r: 9, icon: '', label: '', run: () => { if (job?.next) job.next.go = 1; } };
  let slow = 0, hail = 3, hailed = 0;
  return {
    near(x, z, out) {
      if (hypot(x - 3952, z - 5055) > 62) return;
      if (job) { if (job.next) { more.x = x; more.z = z; more.icon = job.next.icon; more.label = job.next.label; K.prompt(out, more); } return; }
      if (K.onFoot()) for (const q of list) K.prompt(out, q);
    },
    tick(dt) {
      if ((slow -= dt) < 0) {
        slow = .4; const d = dusk(), away = hypot(st.pos.x - 3952, st.pos.z - 5055); matS.emissiveIntensity = .16 + d * 2; matG.emissiveIntensity = d * 9; staff();
        if (away < 14 && !job && shown && (hail -= .4) < 0) { hail = 22; const q = [P.artist, P.maker, P.florist][hailed++ % 3]; if (K.away(q) < 11) { talk(q, ['초상화 한 장 그려 드릴까요?', '은반지 구경하고 가세요!', '오늘 들어온 꽃이에요, 향 좋죠?'][(hailed - 1) % 3], 4); act(q, 'beckon', 2); } else hail = 3; }
      }
      if (job && !job.over && K.away(job) > 7) stop(job);
      for (let i = 0; i < timers.length; i++) { const t = timers[i]; if ((t.s -= dt) <= 0) { timers.splice(i--, 1); t.ok(); } }
      if (wearing) putRing();
      if (!shown) return;
      for (const q of people) {
        bubble(q, dt); if (q.ges && (q.gesT -= dt) <= 0) q.ges = null; if (q.lk?.wv > 0) q.lk.wv -= dt;
        if (q.go) { const dx = q.go[0] - q.x, dz = q.go[1] - q.z, L = hypot(dx, dz), v = min(L, 1.25 * dt); if (L < .06) { q.go = null; q.mode = 'stand'; q.after?.(); q.after = null; } else { q.mode = 'walk'; q.yaw = Math.atan2(dx, dz); q.x += dx / L * v; q.z += dz / L * v; q.y = K.ground(q.x, q.z, q.y); } }
      }
    },
    dispose() { stop(job); cup = 0; wearing = false; g.hands?.carry(null); const c = coll(); if (c?.outdoorVisitors === people) delete c.outdoorVisitors; for (const q of people) { q.el?.remove(); q.el = null; } doc.querySelectorAll('.gsg-pic,.gsg-fl').forEach(e => e.remove()); },
    B, P, people, // for tests
  };
}
