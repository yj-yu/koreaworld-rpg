// On board a city bus: the rooms of ./bus-interior.js round the player, walking, sitting on any free seat (F or E), the view from outside (C),
// and the other passengers. Loaded on boarding by src/lazy-entry.js and called once a frame by src/traffic/index.js as busTrip.cabin(dt),
// right after the bus has moved. Boarding and leaving belong to the traffic module: this module only writes busTrip.spot.
// How full the bus is, who gets on and where they sit are estimates by hour, not counts of a real line.
import { busInterior, doorLeaf, interiorMaterial, SEATS, DRIVER, DOORS, HALF, FLOOR, SIGNS, walk, floorAt, standBy, doorAt, aimSeat } from './bus-interior.js';
import { boatGeo, litAt } from './boat-geometry.js';
import { nextStops, aheadStop, stopName } from '../journey/bus-ride-core.js';
const { PI, sin, cos, min, max, abs, hypot, floor, round, atan2 } = Math;

export const EYE = 1.6, SEATED_EYE = 1.18, WALK = 1.35, RUN = 2.4, SEAT_TOP = 0.46;
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
/** Share of the seats taken at an hour (estimate: full at both rush hours, quiet late and at dawn). */
export function share(h, weekend = false) {
  const P = [[0, .10], [5, .15], [6.5, .45], [7.5, .90], [8.8, .92], [10, .45], [14, .45], [16, .60], [18, .92], [19.5, .75], [21.5, .45], [24, .10]];
  let k = 0; while (k < P.length - 2 && P[k + 1][0] <= h) k++;
  const [a, b] = [P[k], P[k + 1]], v = a[1] + (b[1] - a[1]) * max(0, min(1, (h - a[0]) / (b[0] - a[0])));
  return weekend ? min(.6, .12 + v * .55) : v;
}
// places to stand: against the padded wall of the wheelchair bay, looking out
export const STANDS = [[0.74, 0.46], [0.74, 0.06], [0.74, -0.34], [0.74, -0.66]];

/** The other people on one ride, in bus axes. No drawing and no game state, so tests can run it. */
export function createCompany(seed, fill) {
  const list = [], taken = new Map(); let n = 0, open = false, held = null, elder = null; // held: the player's seat, elder: who is to stand beside it
  const roll = () => rnd(seed * 7.13 + ++n * 1.37);
  function person() {
    const id = `bus/${seed}/${++n}`, r = roll(), age = r < .1 ? 13 + floor(roll() * 6) : r < .72 ? 20 + floor(roll() * 35) : 56 + floor(roll() * 26);
    return { id, uid: id, age, sex: roll() < .52 ? '여자' : '남자', seatHeight: SEAT_TOP, went: 0, path: [], wait: 0, stuck: 0, seat: null };
  }
  const seatFor = age => {
    let best = null, score = -1;
    for (const s of SEATS) if (!taken.has(s.i) && s !== held) { const v = roll() + (s.kind === 'priority' ? (age >= 65 ? .8 : -.9) : 0) + (s.kind === 'high' ? (age >= 65 ? -.8 : -.1) : 0) + (s.y > .5 && age >= 65 ? -.3 : 0); if (!best || v > score) { best = s; score = v; } }
    return best;
  };
  const settle = (q, s) => { Object.assign(q, { lx: s.x, lz: s.z, ly: s.y, turn: 0, mode: 'sit', an: rnd(q.age * 3.7 + s.i) < .45 ? -1 : 0 }); };
  const rise = q => { if (!q.seat) return; const at = standBy(q.seat); taken.delete(q.seat.i); q.seat = null; q.lx = at.x; q.lz = at.z; };
  const stand = (q, p) => { q.spot = p; Object.assign(q, { lx: p[0], lz: p[1], ly: 0, turn: PI / 2, mode: 'stand', an: roll() < .5 ? -1 : 0 }); };
  const freeStand = () => STANDS.find(p => !list.some(q => q.spot === p));
  // At the busiest hours not everyone finds a seat. Two seats always stay free, so the player can sit down.
  for (let i = round(fill * SEATS.length); i > 0 && taken.size < SEATS.length - 2; i--) { const q = person(), s = seatFor(q.age); q.seat = s; taken.set(s.i, q); settle(q, s); list.push(q); }
  if (fill > .8) for (let i = 0; i < 3; i++) { const q = person(); stand(q, STANDS[i]); list.push(q); }
  list.push({ id: `bus/${seed}/driver`, uid: `bus/${seed}/driver`, age: 51, sex: '남자', duty: true, driver: true, seatHeight: SEAT_TOP, went: 0, path: [], lx: DRIVER.x, lz: DRIVER.z, ly: DRIVER.y, turn: 0, mode: 'sit', wait: 0 });

  const rear = (DOORS[1].z0 + DOORS[1].z1) / 2, front = (DOORS[0].z0 + DOORS[0].z1) / 2;
  function getOff(q, wait) { q.wait = wait; q.leaving = true; }
  function getOn(wait, seat, who) {
    const q = Object.assign(person(), who), s = who ? null : seat || (taken.size < SEATS.length - 2 ? seatFor(q.age) : null), b = who && standBy(held), p = who ? [b.x, b.z] : s ? null : freeStand(); if (!s && !p) return;
    q.wait = wait; q.coming = true; if (s) { q.seat = s; taken.set(s.i, q); } else q.spot = p;
    const at = s ? standBy(s) : { x: p[0], z: p[1] };
    Object.assign(q, { lx: -HALF - .25, lz: front, ly: 0, turn: PI / 2, mode: 'walk', hidden: true, path: [[-.7, front], [-.2, front - .12], [0, 3.3], [0, at.z], [at.x, at.z]] }); list.push(q); return q;
  }
  /** Seats an old person would look for before standing beside the player: the low ones for a player in front, all of them behind the steps. */
  const good = s => s.kind === 'priority' || held.z < -1;
  /** The people getting on take the last of those seats, and the old person among them is left standing. False when too many are free. */
  function crowdIn() {
    const free = SEATS.filter(s => s !== held && !taken.has(s.i) && good(s)); if (free.length > 5) return false;
    const at = min(2, free.length); free.forEach((s, i) => getOn(.5 + 1.1 * (i + (i >= at)), s));
    elder.q = getOn(.5 + 1.1 * at, null, { ...elder.who, elder: true }); return true;
  }
  /** doors 0 shut .. 1 open, me: {x, z} of the player or null */
  function step(dt, doors, me) {
    if (doors > .6 && !open) { // the doors have opened: some get off at the back, others get on in front
      open = true; let k = 0; const full = !!held && !!elder && !elder.q && crowdIn(); // then nobody leaves one of those seats at this stop
      for (const q of list) if (!q.driver && !q.leaving && !q.coming && !(q.elder && !q.seat && held) && !(full && q.seat && good(q.seat)) && roll() < .2) getOff(q, .3 + 1.1 * k++);
      if (full) return;
      const room = round(fill * SEATS.length * (.8 + .4 * roll())) - (list.length - 1 - k); for (let i = 0; i < min(5, max(room, roll() < fill ? 1 : 0)); i++) getOn(.6 + 1.2 * i);
    } else if (doors < .3 && open) { open = false; for (let i = list.length; i--;) if (list[i].hidden) { const q = list[i]; if (q.seat) taken.delete(q.seat.i); if (q === elder?.q) elder.q = null; list.splice(i, 1); } }
    for (let i = list.length; i--;) {
      const q = list[i]; q.went = 0;
      if (q.wait > 0) { q.wait -= dt; continue; }
      if (q.leaving && !q.path.length && q.mode !== 'walk') { rise(q); q.spot = null; q.mode = 'walk'; q.an = 0; q.path = [[abs(q.lx) > .4 ? 0 : q.lx, q.lz], [0, rear], [-.62, rear], [-HALF - .3, rear]]; }
      if (!q.path.length) continue;
      const [x, z] = q.path[0];
      if (q.leaving && q.path.length === 1 && doors < .6) { q.mode = 'stand'; q.turn = -PI / 2; if (q.lx > -.65) continue; } else if (q.path.length) q.mode = 'walk';
      q.hidden = false;
      const dx = x - q.lx, dz = z - q.lz, l = hypot(dx, dz), go = 1.15 * dt;
      // wait for whoever is in the way, but not for ever: the aisle is narrow
      const blocked = p => { const a = p.x - q.lx, b = p.z - q.lz, d = hypot(a, b); return d < .5 && d > .01 && a * dx + b * dz > .6 * d * l; };
      if (q.stuck < 2 && l > .05 && (me && blocked(me) || list.some(o => o !== q && !o.hidden && o.mode === 'walk' && blocked({ x: o.lx, z: o.lz }) && list.indexOf(o) < i))) { q.stuck += dt; continue; }
      if (l <= go) { q.lx = x; q.lz = z; q.path.shift(); q.stuck = 0; } else { q.lx += dx / l * go; q.lz += dz / l * go; q.turn = atan2(dx, dz); }
      q.went = min(go, l); q.ly = floorAt(q.lx, q.lz);
      if (q.path.length) continue;
      if (q.leaving) { list.splice(i, 1); continue; }
      q.coming = false; if (q.seat) settle(q, q.seat); else { stand(q, q.spot); if (q.elder && held) { q.turn = held.x > 0 ? PI / 2 : -PI / 2; q.an = -1; } }
    }
  }
  return { list, taken: s => taken.has(s.i), step,
    /** the seat the player sits on, or null: nobody else takes it */
    hold(s) { held = s; },
    /** at the next stop somebody old gets on and stands beside the player, if no better seat is left */
    expect(who) { if (!elder) elder = { who, q: null }; },
    /** that person once they stand there, or null */
    get beside() { const q = elder?.q; return q && !q.path.length && q.mode === 'stand' && !q.leaving && !q.seat ? q : null; },
    /** the one who stood beside the seat sits down on it */
    settle(q, s) { q.spot = null; q.seat = s; taken.set(s.i, q); q.path = [[s.x, s.z]]; },
    /** the player gives this seat to somebody */
    give(s, who) { const q = { ...person(), ...who, seat: s }; taken.set(s.i, q); settle(q, s); list.push(q); },
    inWay: (x, z) => list.some(q => q.mode === 'stand' && !q.hidden && hypot(q.lx - x, q.lz - z) < .34) };
}

// ---- pictures: stickers and notices, drawn once for a ride, and the display over the windscreen ----
function drawSigns(c, no, stops) {
  const F = (n, w = 700) => { c.font = `${w} ${n}px "Pretendard","Noto Sans KR",sans-serif`; };
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, text = (t, x, y, col, most) => { c.fillStyle = col; c.fillText(t, x, y, most); };
  c.textBaseline = 'middle'; c.textAlign = 'center';
  // card reader
  box(0, 0, 256, 312, '#15181d'); box(18, 18, 220, 150, '#0a3f7d'); F(30); text('카드를', 128, 70, '#fff'); text('대 주세요', 128, 112, '#fff'); c.strokeStyle = '#8fd0ff'; c.lineWidth = 9; for (const r of [22, 42, 62]) { c.beginPath(); c.arc(100, 238, r, -.8, .8); c.stroke(); } c.fillStyle = '#8fd0ff'; c.fillRect(56, 212, 34, 52);
  // bell
  box(256, 0, 128, 170, '#1c1f24'); c.fillStyle = '#d3201f'; c.beginPath(); c.arc(320, 66, 46, 0, 7); c.fill(); F(26, 800); text('STOP', 320, 68, '#fff', 84); F(22); text('하차', 320, 142, '#fff');
  // priority seat
  box(384, 0, 384, 192, '#f08a1c'); box(392, 8, 368, 176, '#fff'); F(44, 800); text('교통약자석', 576, 52, '#c55a00'); F(22, 600); text('어르신, 임산부, 장애인께', 576, 104, '#333'); text('자리를 양보해 주세요', 576, 142, '#333');
  // route strip. The names are the stops ahead when the ride began
  box(0, 320, 1024, 200, '#f7f8f8'); box(0, 320, 1024, 46, '#1f5fae'); F(30, 800); text(no ? `${no} 노선 안내` : '노선 안내', 512, 344, '#fff'); box(40, 404, 944, 8, '#1f5fae');
  const names = stops.length ? stops : ['정류장 안내는', '앞쪽 화면을', '확인하세요'], k = names.length; F(k > 6 ? 21 : 26, 600);
  names.forEach((t, i) => { const x = 512 + (i - (k - 1) / 2) * min(300, 900 / k); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 408, 12, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = i ? '#1f5fae' : '#d3201f'; c.stroke(); text(t, x, 456, '#222', 900 / k - 14); });
  // notices
  box(0, 528, 500, 170, '#e9f3ec'); F(36, 800); text('안전 손잡이를 꼭 잡으세요', 250, 586, '#17603a', 460); F(24, 600); text('버스가 멈춘 뒤 일어나 주세요', 250, 642, '#333', 460);
  box(512, 528, 500, 170, '#eaf0f8'); F(36, 800); text('음식물 반입 금지', 762, 586, '#1b4a86', 460); F(24, 600); text('뜨거운 음료는 들고 탈 수 없습니다', 762, 642, '#333', 460);
  for (const [x, t] of [[0, '타는 문'], [512, '내리는 문']]) { box(x, 704, 500, 76, '#143f73'); F(48, 800); text(t, x + 250, 743, '#fff'); }
  // board behind the driver
  box(0, 790, 500, 230, '#fff'); box(0, 790, 500, 50, '#33506e'); F(30, 800); text('승객 안내', 250, 816, '#fff'); F(24, 600); ['운전 중 기사에게 말을 걸지 마세요', '교통카드는 내릴 때도 대 주세요', '비상시 망치로 창을 깨고 탈출하세요'].forEach((t, i) => text(t, 250, 874 + i * 50, '#333', 470));
  box(512, 790, 500, 92, '#c4d63a'); F(38, 800); text('휠체어, 유모차 자리', 762, 838, '#20320a', 470);
}
function drawLed(c, w, h, no, head, name, bell) {
  c.fillStyle = '#050607'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'left';
  const F = n => { c.font = `700 ${n}px "Pretendard","Noto Sans KR",sans-serif`; };
  F(24); c.fillStyle = '#58c4ff'; c.fillText(no, 9, h / 2, 80); const x = no ? 16 + min(80, c.measureText(no).width) : 11;
  F(18); c.fillStyle = '#9be36a'; c.fillText(head, x, h / 2); const y = x + c.measureText(head).width + 9;
  F(25); c.fillStyle = '#ffb02e'; c.fillText(name, y, h / 2, w - y - (bell ? 66 : 8)); if (bell) { F(21); c.fillStyle = '#ff4a3c'; c.fillText('정차', w - 54, h / 2); }
}

const CSS = `#bus-walk{position:fixed;left:50%;bottom:max(32px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:34;display:flex;align-items:center;gap:8px;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;padding:6px 8px 6px 16px;border:1px solid #b2def64d;border-radius:14px;font:600 14px/1.4 system-ui,sans-serif;color:#f5fbff;background:#0b1d30ed;box-shadow:0 4px 16px #0003}
#bus-walk[hidden]{display:none}
#bus-walk button{flex:none;min-height:42px;padding:0 12px;border:0;color:#fff;background:#324963;border-radius:9px;font:inherit;cursor:pointer}
#bus-walk button.go{background:#1b715d}#bus-walk button:active{filter:brightness(1.3)}#bus-walk button:disabled{opacity:.56}
#bus-walk kbd{font:700 11px system-ui;padding:2px 5px;margin-right:6px;border-radius:4px;background:#fff3}
body.mb-touch #bus-walk kbd{display:none}
.bus-inside :is(#npc-prompt,#cj-prompt,.ci-prompt,#explore-use,#mb-btn-car,#mb-btn-fly,#mb-btn-subway,#mb-btn-jump,#mb-btn-auto){display:none!important}
body.mb-touch #bus-walk{bottom:auto;top:max(76px,calc(env(safe-area-inset-top) + 52px));font-size:12px}
body.mb-port #bus-walk{top:max(132px,calc(env(safe-area-inset-top) + 118px))}
body.ui-modal #bus-walk{display:none}`;

let kept = null; // the material stays, so the second ride needs no new shader
let ride = null, lastMeet = -1e12; // when somebody last stood beside the player's seat
/** Called on boarding. G: the game (window.__game). */
export function start(G, toast) {
  const traffic = G.traffic, trip = traffic?.busTrip; if (!trip || ride?.trip === trip) return ride;
  ride?.end(); return (ride = createRide(G, toast, traffic, trip));
}

function createRide(G, toast, traffic, trip) {
  const { THREE, st, scene, camera, keys } = G, D = document, bus = trip.bus, M = new THREE.Matrix4(), V = new THREE.Vector3(), U = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), L = new THREE.Matrix4();
  const seoul = new Date(Date.now() + 324e5), no = traffic.riding?.showNo || '', hour = () => G.hour ?? G.clockH?.() ?? seoul.getUTCHours(), day = seoul.getUTCDay();
  const crew = createCompany(trip.spawn * 31 + bus.slot * 7 + (bus.kind === 'greenBus' ? 3 : 0), share(hour(), day === 0 || day === 6)), me = { x: -.2, z: 4.2, ...(trip.start || (trip.x != null ? { x: trip.x, z: trip.z } : null)) };
  let seated = null, outside = false, over = false, yaw = NaN, doors = 0, swing = 0, aim = null, signT = 0, shown = '', bar = '', given = null, guests = null, talk = null, satT = 0, asked = false;

  // ---- drawing ----
  const group = new THREE.Group(); group.name = 'bus-cabin'; group.matrixAutoUpdate = false;
  // Two draws: everything solid, and one sheet for the glass, signs, display and seat mark. The doors are part of both, and only their corners are written again while they move.
  const I = busInterior(), W = .46, leaf = doorLeaf(W), body0 = I.G.p.length, solid = { p: [...I.G.p], n: [...I.G.n], c: [...I.G.c], s: [...I.G.s], i: [...I.G.i] };
  for (let k = 0; k < 4; k++) { const at = solid.p.length / 3; for (const q of ['p', 'n', 'c', 's']) solid[q].push(...leaf.G[q]); for (const i of leaf.G.i) solid.i.push(at + i); }
  const geo = boatGeo(THREE, solid), rd = traffic.riding, ahead = rd?.seq ? nextStops(rd, 8).map(s => s.name) : [];
  // a byte for each part of a normal, colour and surface: 0.5 MB instead of 0.9
  for (const [name, T, top] of [['normal', Int8Array, 127], ['color', Uint8Array, 255]]) { const a = geo.attributes[name].array, m = a.length / 3, o = new T(m * 4).fill(top); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) o[4 * i + k] = round(max(-1, min(1, a[3 * i + k])) * top); geo.setAttribute(name, new THREE.BufferAttribute(o, 4, true)); }
  { const a = geo.attributes.surf.array, m = a.length / 2, o = new Uint8Array(m * 4); for (let i = 0; i < m; i++) { o[4 * i] = round(a[2 * i] * 255); o[4 * i + 1] = a[2 * i + 1]; } geo.setAttribute('surf', new THREE.BufferAttribute(o, 4)); }
  // the picture sheet: signs above, a white spot for plain colours, the display in the lowest rows
  const SHEET = 496, LED = 64, TALL = SHEET + 8 + LED, canvas = D.createElement('canvas'); canvas.width = SHEET; canvas.height = TALL;
  const pen = canvas.getContext('2d'); pen.save(); pen.scale(SHEET / SIGNS, SHEET / SIGNS); drawSigns(pen, no, ahead); pen.restore(); pen.fillStyle = '#fff'; pen.fillRect(SHEET - 8, SHEET - 8, 8, 8);
  const sheetT = new THREE.CanvasTexture(canvas); sheetT.colorSpace = THREE.SRGBColorSpace; sheetT.anisotropy = 4;
  const P = [], UV = [], C = [], white = [1 - 4 / SHEET, 1 - (SHEET - 4) / TALL], put = (p, uv, col) => { const at = P.length / 3; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); UV.push(...(uv ? [uv[i / 3 * 2], uv[i / 3 * 2 + 1]] : white)); C.push(...col); } return at; };
  const tint = new THREE.Color(0x24383c), green = new THREE.Color(0x7dffc4), GLASS = [tint.r, tint.g, tint.b, .09];
  put(I.glass, null, GLASS); const panes = [0, 1, 2, 3].map(() => put(leaf.glass, null, GLASS)), glassEnd = P.length / 3;
  put(I.signs.p, I.signs.uv.map((v, i) => i % 2 ? 1 - (1 - v) * SHEET / TALL : v), [1, 1, 1, 1]);
  const signEnd = P.length / 3; { const x = .62, y0 = 2.075, y1 = 2.23, z = 4.945, v = LED / TALL; put([x, y0, z, -x, y0, z, -x, y1, z, x, y0, z, -x, y1, z, x, y1, z], [0, 0, 1, 0, 1, v, 0, 0, 1, v, 0, v], [1, 1, 1, 1]); }
  const markAt = put(new Array(18).fill(0), null, [green.r, green.g, green.b, .5]);
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sheet.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); sheet.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  const sheetMat = new THREE.MeshBasicMaterial({ map: sheetT, vertexColors: true, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }), trash = [geo, sheet, sheetT, sheetMat];
  const body = kept ||= interiorMaterial(THREE);
  for (const [g, m, order] of [[geo, body, 0], [sheet, sheetMat, 4]]) { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; x.renderOrder = order; group.add(x); }
  const N0 = new THREE.Vector3(), pos = geo.attributes.position, nor = geo.attributes.normal, spos = sheet.attributes.position, n = leaf.G.p.length / 3;
  function hang(t) {
    DOORS.forEach((d, i) => [[d.z0, 0, 1], [d.z1, PI, -1]].forEach(([z, base, s], k) => {
      M.compose(V.set(-HALF - .028, .01, z), Q.setFromAxisAngle(Y, base + s * t * PI / 2 * .97), U.set(1, 1, (d.z1 - d.z0) / 2 / W)); const at = body0 / 3 + (i * 2 + k) * n, G = leaf.G;
      for (let j = 0; j < n; j++) { V.set(G.p[3 * j], G.p[3 * j + 1], G.p[3 * j + 2]).applyMatrix4(M); pos.setXYZ(at + j, V.x, V.y, V.z); N0.set(G.n[3 * j], G.n[3 * j + 1], G.n[3 * j + 2]).applyQuaternion(Q); nor.setXYZ(at + j, N0.x, N0.y, N0.z); }
      for (let j = 0; j < leaf.glass.length / 3; j++) { V.fromArray(leaf.glass, 3 * j).applyMatrix4(M); spos.setXYZ(panes[i * 2 + k] + j, V.x, V.y, V.z); }
    }));
    for (const a of [pos, nor]) { a.clearUpdateRanges(); a.addUpdateRange(body0 / 3 * a.itemSize, 4 * n * a.itemSize); a.needsUpdate = true; } spos.needsUpdate = true;
  }
  const display = (head, name, bell) => { pen.save(); pen.translate(0, SHEET + 8); drawLed(pen, SHEET, LED, no, head, name, bell); pen.restore(); sheetT.needsUpdate = true; }; display('', '', false);
  let lamp = -1; const glow = lit => { if (lit === lamp) return; lamp = lit; const a = sheet.attributes.color; for (let i = 0; i < glassEnd; i++) a.setW(i, .09 + .08 * lit); for (let i = glassEnd, v = .86 - .14 * lit; i < signEnd; i++) a.setXYZ(i, v, v, v); a.needsUpdate = true; };
  let marked = null;
  function point(s) { // the green patch on the seat the player looks at
    if (s === marked) return; marked = s;
    [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]].forEach(([x, z], j) => s ? spos.setXYZ(markAt + j, s.x + x * .18, s.y + SEAT_TOP + .006, s.z + z * .17) : spos.setXYZ(markAt + j, 0, 0, 0)); spos.needsUpdate = true;
  }
  hang(0); place(); scene.add(group);
  function place() {
    const a = bus.im.instanceMatrix.array, o = bus.slot * 16; for (let i = 0; i < 16; i++) M.elements[i] = a[o + i];
    group.matrix.copy(M).multiply(L.makeTranslation(0, FLOOR, 0)); group.matrixWorld.copy(group.matrix); group.matrixWorldNeedsUpdate = true;
    const y = atan2(a[o + 8], a[o + 10]); if (Number.isFinite(yaw)) st.camYaw += atan2(sin(y - yaw), cos(y - yaw)); yaw = y;
  }

  // ---- buttons ----
  if (!D.getElementById('bus-walk-css')) { const s = D.createElement('style'); s.id = 'bus-walk-css'; s.textContent = CSS; D.head.append(s); }
  const panel = D.createElement('div'); panel.id = 'bus-walk'; panel.setAttribute('role', 'group');
  const label = D.createElement('span'), button = (cls, fn) => { const b = D.createElement('button'); b.type = 'button'; b.className = cls; b.onclick = () => { b.blur(); fn(); }; return b; }, sitB = button('go', action), viewB = button('', turnView); panel.append(label, sitB, viewB); D.body.append(panel);
  const say = (b, key, text) => { b.innerHTML = `<kbd>${key}</kbd><span>${text}</span>`; };
  function buttons() {
    if (outside || seated) aim = null; const left = SEATS.reduce((n, s) => n + !crew.taken(s), 0) - !!seated, key = `${!!seated}|${outside}|${left}|${!!aim}`; if (key === bar) return; bar = key;
    label.innerHTML = `<span>빈자리</span> ${left}`; say(sitB, 'F', seated ? '일어서기' : '앉기'); say(viewB, 'C', outside ? '안에서 보기' : '밖에서 보기'); sitB.hidden = outside; sitB.disabled = !seated && !aim;
  }

  // ---- what the player does ----
  function action() {
    if (outside) return; if (seated) return rise();
    if (!aim) return void toast?.('빈 좌석 가까이에서 앉을 수 있어요');
    seated = aim; aim = null; crew.hold(seated); satT = 0; me.x = seated.x; me.z = seated.z; st.camYaw = yaw + PI; st.camPitch = .06;
  }
  function rise() {
    if (!seated) return; const s = seated, q = crew.beside; Object.assign(me, standBy(s)); seated = null; crew.hold(null);
    if (q) { walk(me, 0, s.z > 2.5 ? .5 : -.55); crew.settle(q, s); talk?.yielded(!!trip.bell); } // whoever stood there sits down
  }
  /** Somebody old gets on a full bus and stands beside the player's seat: ../street/seat.js has the words and the answer. */
  function meet(dt, N, inside) {
    if (seated && !asked && (satT += dt) > 12 && doors < .1 && !N?.busSeat?.offer && Date.now() - lastMeet > 6e5) {
      asked = true; const old = (N?.citizens || []).filter(c => +c.age >= 70 && !String(c.uuid).includes(':')), npc = old[floor(Math.random() * old.length)]; if (npc) crew.expect({ npc, age: +npc.age, sex: npc.sex });
    }
    const q = crew.beside; if (q && seated && inside && !talk) { lastMeet = Date.now(); talk = { step() {}, yielded() {}, end() {} }; import('../street/seat.js').then(m => { if (!over && seated && crew.beside === q) talk = m.seatMoment(q, rise); }).catch(() => {}); }
    talk?.step(dt);
  }
  function turnView() { outside = !outside; view.inside = trip.cabinInside = !outside && group.visible; buttons(); }
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '') || D.activeElement?.isContentEditable || D.body.classList.contains('ui-modal');
  const plain = e => !(e.shiftKey || e.ctrlKey || e.metaKey || e.altKey), mine = e => !over && (e.code === 'KeyF' || e.code === 'KeyE') && plain(e) && !typing();
  const press = e => { if (e.repeat || !mine(e)) return; e.preventDefault(); action(); };
  (globalThis.__keyClaims ||= new Set()).add(mine); addEventListener('keydown', press);

  const shell = [...group.children];
  const down = (...k) => k.some(c => keys.has(c)), look = { x: 0, y: 0, z: 1 }, eye = { x: 0, y: 0, z: 0 };
  // The first person view hook of the aircraft cabins (src/main.js updateCamera): C calls next(), the camera is set in apply().
  const view = { model: null, inside: false, roof: true, act: () => false, step() {}, next: turnView, dispose: () => end(), apply(cam, tgt) {
    if (over || traffic.busTrip !== trip) return end();
    if (outside || !group.visible) return;
    V.set(eye.x, eye.y, eye.z).applyMatrix4(group.matrix); cam.position.copy(V); U.set(look.x, look.y, look.z).transformDirection(group.matrix); tgt.copy(V).addScaledVector(U, 10); cam.up.set(0, 1, 0).transformDirection(group.matrix);
  } };
  st.airView = view; st.camYaw = atan2(bus.im.instanceMatrix.array[bus.slot * 16 + 8], bus.im.instanceMatrix.array[bus.slot * 16 + 10]) + .12; st.camPitch = .1;

  function step(dt) {
    if (over) return; if (st.airView !== view) { if (st.airView) return end(); st.airView = view; }
    place(); const inside = !outside && group.visible; view.inside = trip.cabinInside = inside; D.body.classList.toggle('bus-inside', inside);
    if (shell[0].visible === outside) for (const c of shell) c.visible = !outside;
    const person = G.getPerson?.(); if (person) person.visible = false;
    const m = bus.motion, want = traffic.busDoor ? traffic.busDoor(bus) : m[2] > .6 && abs(m[1]) < .3 ? 1 : 0; swing = traffic.busDoor ? want : swing + max(-dt * 1.4, min(dt * 1.4, want - swing));
    if (abs(swing - doors) > .001 || swing !== doors && (swing === 0 || swing === 1)) { doors = swing; hang(doors * doors * (3 - 2 * doors)); }

    const a = st.camYaw - yaw, busy = typing(), fwd = busy ? 0 : +down('KeyW', 'ArrowUp') - +down('KeyS', 'ArrowDown'), side = busy ? 0 : +down('KeyD', 'ArrowRight') - +down('KeyA', 'ArrowLeft'), go = !outside && (fwd || side);
    let out = false;
    if (go) {
      if (seated) rise();
      const l = hypot(fwd, side), v = down('ShiftLeft', 'ShiftRight') ? RUN : WALK, dx = (-sin(a) * fwd + cos(a) * side) / l * v * dt, dz = (-cos(a) * fwd - sin(a) * side) / l * v * dt, was = { ...me };
      walk(me, dx, dz); if (crew.inWay(me.x, me.z) && !crew.inWay(was.x, was.z)) Object.assign(me, was);
      out = !!doorAt(me.x, me.z) && me.x < -.85 && dx < -.3 * v * dt; st.walkPhase = (st.walkPhase || 0) + v * dt * 4;
    }
    const foot = seated ? seated.y : floorAt(me.x, me.z), tall = seated ? SEATED_EYE : EYE; eye.x = me.x; eye.z = me.z + (seated ? .08 : 0);
    const level = foot + tall + (go && !seated ? sin(st.walkPhase) * .018 : 0); eye.y = eye.y ? eye.y + (level - eye.y) * min(1, dt * 9) : level;
    const cp = cos(st.camPitch); look.x = -sin(a) * cp; look.y = -sin(st.camPitch); look.z = -cos(a) * cp;
    V.set(me.x, foot, me.z).applyMatrix4(group.matrix); st.pos.set(V.x, V.y, V.z); st.yaw = seated ? yaw : st.camYaw + PI;
    trip.spot = { x: me.x, z: me.z, seated: !!seated, door: seated ? null : doorAt(me.x, me.z)?.id || null, out };

    const n0 = G.npc, N = typeof n0 === 'function' ? n0() : n0, g = N?.busSeat;
    // "자리 양보하기" on the ride card: the passenger takes the seat the player was on
    if (g?.guided && g !== given) { given = g; const s = seated; if (s) { rise(); if (!crew.taken(s)) crew.give(s, { id: g.id, uid: g.id, age: 74 }); if (!talk) import('../god/moments.js').then(m => m.record('seat', 0)).catch(() => {}); } }
    crew.step(dt, doors, inside && !seated ? me : null); people(N, inside); meet(dt, N, inside);
    aim = inside && !seated ? aimSeat(eye, look, crew.taken) : null; point(aim);
    if ((signT -= dt) < 0) { signT = .5; led(); buttons(); const lit = litAt(G.env?.tod); body.userData.lit.value = lit; glow(lit); }
    if (seated || aim) buttons(); else if (bar.endsWith('true')) buttons();
  }
  function people(N, inside) {
    if (!N) return; if (N.guests?.length && N.guests !== guests) return; // somebody else's visitors are on stage
    if (!inside) { if (guests) N.guests = []; guests = null; return; }
    for (const q of crew.list) { V.set(q.lx, q.ly, q.lz).applyMatrix4(group.matrix); q.x = V.x; q.z = V.z; q.y = q.hidden ? -1e4 : V.y; q.yaw = yaw + q.turn; }
    guests = crew.list; if (N.guests !== guests) N.guests = guests;
  }
  function led() {
    const r = traffic.riding; if (!r) return;
    const at = bus.motion[2] > 0 && r.e?.stopS >= 0 && abs(r.s - r.e.stopS) < 3, raw = at ? r.e.sn : null, name = at && raw ? (r.seq ? stopName(raw) : raw) : (r.seq ? nextStops(r, 1)[0] : aheadStop(r, traffic))?.name || '';
    const head = !name ? '' : at ? '이번 정류장' : '다음 정류장', key = [head, name, !!trip.bell].join('|'); if (key === shown) return; shown = key;
    display(head, name || '안전 운행합니다', !!trip.bell);
  }
  function end() {
    if (over) return; over = true; talk?.end(); if (ride?.trip === trip) ride = null;
    trip.cabin = null; trip.cabinInside = false; globalThis.__keyClaims?.delete(mine); removeEventListener('keydown', press); panel.remove(); D.body.classList.remove('bus-inside');
    if (st.airView === view) st.airView = null; const n0 = G.npc, N = typeof n0 === 'function' ? n0() : n0; if (N && guests && N.guests === guests) N.guests = [];
    scene.remove(group); for (const t of trash) t.dispose?.();
    if (traffic.busTrip !== trip) { const p = G.getPerson?.(); if (p) p.visible = st.mode !== 'drive'; st.camPitch = max(-.6, min(.5, st.camPitch)); }
  }
  trip.cabin = step; buttons();
  return { trip, end, me, crew, sit: action, get seated() { return seated; }, get aim() { return aim; }, group, view };
}
