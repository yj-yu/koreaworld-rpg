// On board a boat of the Han river, here the sightseeing boat; the river bus gives its own `kind` (./bus-aboard.js): the nearest one is drawn with its rooms (../traffic-ext/river-cruiser-cabin.js), its walls, stairs
// and seats become solid, the gates in the rail open at the pier, seats can be used (E), and a few other passengers and the crew are there.
// Out of the bundle, called by ./han-water.js. Draw calls: the boat itself moves from the shared mesh to its own, the window glass is one more.
// How many passengers there are, and where they sit, is an estimate by hour; it is not a count of a real sailing.
import { cruiserAboard } from '../traffic-ext/river-cruiser-cabin.js';
import { SEATS, BARS, Y1, Y2, Y3, DOORS, STAGE } from '../traffic-ext/river-cruiser-plan.js';
import { boatGeo } from '../traffic-ext/boat-geometry.js';
const { hypot, sin, cos, atan2, max, min, floor } = Math;

const NIGHT = 2.7, DECKS = 0.06; // after dark: gain of the cabin lamps, and what the string lights throw on the open decks (by eye)
export const IN = 75, OUT = 95, SHUT = 8; // metres to show and to drop the rooms; seconds before departure at which the gates close
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
/** share of the seats taken at an hour (estimate: quiet mornings, full at sunset and on night sailings) */
export const share = h => (h < 8 || h >= 23 ? 0 : h < 11 ? .08 : h < 16 ? .13 : h < 18 ? .17 : .22);

/** Passengers and crew of one sailing: [{ id, at: [x, y, z], yaw, mode }], yaw 0 = towards the bow */
export function company(boat, sailing, hour) {
  const o = [], n = share(hour), key = boat * 977 + sailing * 31;
  if (!n) return o;
  // every other deck by turns, so that a small company is spread over the boat
  SEATS.forEach((s, i) => { if (o.length < 34 && rnd(i + key) < n) o.push({ id: `${key}/${i}`, at: s.at, yaw: s.yaw, mode: 'sit', seat: i }); });
  BARS.forEach((b, i) => o.push({ id: `${boat}/bar${i}`, at: [b.x + .92, b.y, (b.z0 + b.z1) / 2 + .3], yaw: Math.PI / 2, mode: 'stand', duty: true }));
  [[4.6, Y1, -11.2, 2.6], [-6.0, Y2, 4, -1.5], [6.0, Y2, -6, 1.6], [6.0, Y2, -7.1, 1.4], [-1.6, Y3, 3.9, .2], [.9, Y1, 29, .1], [0, Y1 + STAGE.h, 19.4, .3]].forEach(([x, y, z, yaw], i) => { if (rnd(i + key + 500) < n * 3.2) o.push({ id: `${key}/s${i}`, at: [x, y, z], yaw, mode: 'stand' }); });
  return o;
}

/** What differs between the boats: build(outside, coarse) = { G, glass, solids, ... }, parts(built, state) = { key, draw: [start, count], pane: [start, count], solid },
 *  seats and how far they are offered, the company of a sailing, soft light on open decks (deck(y)), and what is told to who is on board */
const CRUISER = {
  id: 'cruise', name: '유람선', mesh: 'hangang-cruiser-aboard', pane: 'hangang-cruiser-glass', seats: SEATS, r: .95, IN, OUT, company, deck: y => y > Y1 - .05 && y < Y3 + .6,
  build: (outside, coarse) => { const A = cruiserAboard(outside, coarse[0]); return { ...A, shut: [...A.solids, ...A.gates] }; },
  parts: (A, s) => { const o = s.pier >= 0 && s.left > SHUT; return { key: o ? 1 : 0, draw: [0, o ? A.G.gate : A.all], solid: o ? A.solids : A.shut }; },
  tell(on, s, was, say) {
    const k = !on ? '' : s.pier >= 0 ? 'pier' : 'river'; if (k === was) return k;
    if (k === 'pier') say(was === 'river' ? '유람선이 선착장에 도착했습니다' : `유람선에 탔습니다. ${max(1, Math.round(s.left / 60))}분 뒤 떠납니다`); else if (k === 'river' && was === 'pier') say('유람선이 떠납니다. 선착장에 돌아올 때까지 배 안과 갑판을 둘러보세요'); return k;
  },
};

export function createAboard({ THREE, scene, solids, coarse, material, kind = CRUISER }) {
  const { IN, OUT, seats: SEATS } = kind;
  const G = () => globalThis.__game, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  let built = null, busy = false, mesh = null, glass = null, dead = false, cur = null, open = null, seat = null, crew = null, crewKey = '', free = [], told = '', light = null, evening = false, riding = -1;
  const pause = () => new Promise(r => setTimeout(r));
  // in steps, so that no single frame waits for the whole boat
  async function build(outside) {
    busy = true;
    try {
      await pause(); const A = kind.build(outside, coarse); await pause(); if (dead) return;
      const g = boatGeo(THREE, A.G, true), w = new THREE.BufferGeometry(), p = new Float32Array(A.glass.length); for (let i = 0; i < p.length; i += 3) { p[i] = A.glass[i + 2]; p[i + 1] = A.glass[i + 1]; p[i + 2] = -A.glass[i]; }
      w.setAttribute('position', new THREE.BufferAttribute(p, 3)); await pause(); if (dead) return;
      // surface values for the evening (boat-geometry.js boatMaterial): rooms brighter, the decks under the string lights not black
      const day = g.attributes.surf.array.slice(), dark = day.slice(), q = g.attributes.position.array, nr = g.attributes.normal.array;
      for (let i = 0; i < dark.length / 2; i++) { const y = q[3 * i + 1], v = dark[2 * i + 1]; if (v < 0) dark[2 * i + 1] = v * NIGHT; else if (v === 0 && nr[3 * i + 1] > .5 && kind.deck(y)) dark[2 * i + 1] = DECKS; }
      // packed: normals and colours in a byte each, 16 bit indices. The boat takes 2 MB instead of 3.2
      const small = (name, T, top) => { const a = g.attributes[name].array, n = a.length / 3, o = new T(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[4 * i + k] = Math.round(a[3 * i + k] * top); g.setAttribute(name, new THREE.BufferAttribute(o, 4, true)); };
      small('normal', Int8Array, 127); const tint = g.attributes.color.array, rgb = new Uint8Array(tint.length); for (let i = 0; i < rgb.length; i++) rgb[i] = Math.round(max(0, min(1, tint[i])) * 255); g.setAttribute('color', new THREE.BufferAttribute(rgb, 3, true));
      if (day.length / 2 < 65536) g.setIndex(new THREE.BufferAttribute(new Uint16Array(A.G.i), 1)); await pause(); if (dead) return;
      light = on => { if (on === evening) return; evening = on; g.attributes.surf.array.set(on ? dark : day); g.attributes.surf.needsUpdate = true; if (glass) glass.material.opacity = on ? .07 : .2; };
      mesh = new THREE.InstancedMesh(g, material, 1); mesh.name = kind.mesh; glass = new THREE.Mesh(w, new THREE.MeshBasicMaterial({ color: 0x35505a, transparent: true, opacity: .2, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })); glass.name = kind.pane; glass.renderOrder = 3;
      for (const m of [mesh, glass]) { m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); }
      built = { ...A, all: A.G.i.length, panes: A.glass.length / 3, G: { gate: A.G.gate }, glass: null };
    } catch (e) { console.warn('[' + kind.id + ']', e); } finally { busy = false; }
  }
  const yawOf = (b, y) => atan2(cos(y) * b.fx + sin(y) * b.fz, cos(y) * b.fz - sin(y) * b.fx);
  // sitting: walking.js calls st.seat every frame and leaves the walker alone while it answers true
  function sit(b, s) {
    const g = G(), st = g.st, p = {}; if (st.seat || st.mode !== 'walk') return;
    const X = st.pos.x - b.x, Z = st.pos.z - b.z, from = [X * b.fz - Z * b.fx, s.at[1], X * b.fx + Z * b.fz]; // getting up puts the walker back where they stood
    const ctl = () => {
      if (seat !== ctl || st.mode !== 'walk' || !b.on || MOVE.some(k => g.keys.has(k)) || hypot(st.pos.x - solids.place(b, s.at, p).x, st.pos.z - p.z) > 6) { if (seat === ctl) seat = null; if (st.seat === ctl) { st.seat = null; if (st.mode === 'walk' && b.on && hypot(st.pos.x - p.x, st.pos.z - p.z) < 1) { solids.place(b, from, p); st.pos.set(p.x, p.y, p.z); } } return false; }
      g.velVec?.set(0, 0, 0); st.pos.set(p.x, p.y, p.z); st.yaw = yawOf(b, s.yaw); st.vy = 0; st.onGround = true;
      const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(st.pos); who.rotation.set(0, st.yaw, 0); } av?.sit?.(.46); return true;
    };
    ctl.focusY = 1.15; ctl.doing = { sit: .46 }; seat = ctl; st.seat = ctl; ctl.yaw = s.yaw; st.camYaw = yawOf(b, s.yaw) + Math.PI;
  }
  const spots = (b, taken) => SEATS.filter((_, i) => !taken.has(i)).map(s => ({ at: s.at, r: kind.r, icon: '🪑', name: kind.name, label: '앉기', run: () => sit(b, s) }));
  function people(b, i, sailing, near) {
    const g = G(), N = typeof g?.npc === 'function' ? g.npc() : g?.npc; if (!N) return;
    if (!near || g.home?.room || N.guestOnly) { if (crew && N.guests === crew) N.guests = []; crew = null; crewKey = ''; return; }
    if (N.guests?.length && N.guests !== crew) return; // someone else's visitors are on stage
    const h = N.simH ?? g.hour ?? g.clockH?.() ?? 14, key = i + '/' + sailing; // the same company until the next sailing
    if (key !== crewKey) { crewKey = key; const list = kind.company(i, sailing, h); free = spots(b, new Set(list.map(q => q.seat))); crew = list.map(q => ({ id: kind.id + '/' + q.id, seatHeight: .46, mode: q.mode, duty: q.duty, place: q.at, turn: q.yaw, y: -1e4 })); }
    const P = g.st.pos, p = {};
    for (const q of crew) { solids.place(b, q.place, p); q.x = p.x; q.z = p.z; q.yaw = yawOf(b, q.turn); q.y = hypot(p.x - P.x, p.z - P.z) < 45 && !(seat && hypot(p.x - P.x, p.z - P.z) < .5) ? p.y : -1e4; }
    N.guests = crew;
  }
  const tell = (on, s) => { told = kind.tell(on, s, told, m => G()?.toast?.(m)); };
  return {
    get shown() { return cur?.i ?? -1; }, get mesh() { return mesh; }, /** index of the boat the player walks on, or -1 */ get on() { return riding; },
    /** boats: [{ i, body, s: state }]; outside(): builder of the detailed exterior or undefined. Returns the index of the boat drawn here, or -1 */
    update(boats, P, outside) {
      if (!P || !boats.length) return -1; let b = boats[0], d = 1e9;
      for (const q of boats) { const e = hypot(q.body.x - P.x, q.body.z - P.z); if (e < d) { d = e; b = q; } }
      if (d < IN * 2 && !built && !busy) build(outside);
      const on = built && d < (cur?.i === b.i ? OUT : IN);
      if (cur && (!on || cur.i !== b.i)) { cur.body.parts = coarse; cur.body.spots = null; cur = null; open = null; mesh.visible = glass.visible = false; }
      if (on && !cur) { cur = b; free = spots(b.body, new Set()); mesh.visible = glass.visible = true; crewKey = ''; }
      if (!cur) { riding = -1; people(null, 0, 0, false); tell(false); return -1; }
      light(material.userData.lit.value > .5); const o = kind.parts(built, b.s); if (o.key !== open) { open = o.key; mesh.geometry.setDrawRange(...o.draw); if (o.pane) glass.geometry.setDrawRange(...o.pane); b.body.parts = o.solid; }
      const y = b.body; Q.setFromAxisAngle(Y, atan2(-y.fz, y.fx)); V.set(y.x, y.y, y.z); M.compose(V, Q, one); mesh.setMatrixAt(0, M); mesh.instanceMatrix.needsUpdate = true; glass.matrix.copy(M); glass.matrixWorldNeedsUpdate = true;
      const aboard = G()?.st?.mode === 'walk' && solids.under(P, 2.5) === y; riding = aboard ? b.i : -1; people(y, b.i, b.sailing, true); y.spots = aboard && !seat ? free : null; tell(aboard, b.s); return b.i;
    },
    dispose() { dead = true; if (cur) { cur.body.parts = coarse; cur.body.spots = null; } people(null, 0, 0, false); for (const m of [mesh, glass]) if (m) { scene.remove(m); m.geometry.dispose(); } glass?.material.dispose(); },
  };
}
export { DOORS };
