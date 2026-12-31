// Yeongdeungpo Traditional Market (영등포전통시장): four covered streets with their shops, merchants and gates. visit/index.js loads this near the market and
//   drops it when the player leaves. One mesh: what always stands comes first in its buffers, the goods near the player are written behind it as they walk.
import { writer, lettering, paint, uniforms, geometry } from './yeongdeungpo-kit.js';
import { build } from './yeongdeungpo-build.js';
import { leave, stock } from './yeongdeungpo-goods.js';
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { LEFT, LINES, MID, ROOFS, SHEETS, STEPS, bays, people, counter, local, openAt } from './yeongdeungpo-plan.js';
import { WEST_LANES, WEST_BAYS } from './yeongdeungpo-west.js';
import { furnish, meals, guests, corners, ROOM } from './yeongdeungpo-house.js';
import { merchants } from './merchants.js';
import { holdFloor, ownRoof, strip } from './floor.js';
import { nightOf, solids, block } from '../visit/market-table.js';
const OWN = { main: 'yeongdeungpo', x: 'yeongdeungpo-x', xe: 'yeongdeungpo-xe', d: 'yeongdeungpo-d' };
const { hypot, min, max } = Math, HOME = [-6240, 5140], NEAR = 14, FAR = 62, STEP = 7, PLAIN = { meal: 700, sundae: 760, jokbal: 600, meat: 900, chicken: 700, kitchen: 1820, cloth: 860, rice: 1010, toys: 1600, bedding: 850, diner: 220, office: 110, _: 450 }, FINE = { meal: 3250, sundae: 3900, jokbal: 2600, meat: 5600, chicken: 6500, kitchen: 4500, cloth: 2550, rice: 4150, toys: 5460, bedding: 2250, diner: 400, office: 260, _: 2200 };

export async function create(K) {
  const { THREE } = K, U = uniforms(), file = f => new URL('./yeongdeungpo/' + f, import.meta.url).href; let dead = false, mesh = null, undo = null, made = null, job = null, at = null, slow = 0, tail = [0, 0], fed = false, clear = null;
  const [sheet, picture] = await Promise.all([fetch(file('letters.json')).then(r => r.json()), new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = file('letters.webp'); })]); if (K.signal.aborted) return {};
  { const c = document.createElement('canvas'); c.width = sheet.w; c.height = sheet.h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(picture, 0, 0); const d = x.getImageData(0, 0, sheet.w, sheet.h).data, a = new Uint8Array(sheet.w * sheet.h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; const t = new THREE.DataTexture(a, sheet.w, sheet.h, THREE.RedFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; U.yL.value = t; }
  // rows of the sheet run downwards here: DataTexture is not turned over, letters() counts from above
  const food = goodsMaterial(K, SHEETS); await food.ready; if (K.signal.aborted) { food.release(); return {}; } let heaps = null;
  const S = writer(), T = lettering(sheet), shops = [...bays(), ...WEST_BAYS], all = [...shops, ...MID], men = merchants(K, { prefix: 'ydp' }), O = [HOME[0], 0, HOME[1]], H = () => made.y.d(19.05), eat = meals(K, S, O, H, h => openAt('d', h));
  const { material, depth } = paint(THREE, U);
  const inside = { at: S.at, push: S.push }; S.at = (x, y, z, yaw) => inside.at(x - O[0], y - O[1], z - O[2], yaw);
  const ready = () => { const s = K.G().streamer; return [[-6146, 5061], [-6243, 5157], [-6176, 5214], [-6345, 5122]].every(([x, z]) => s.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500))); };
  function* first() {
    O[1] = Math.round(K.ground(...HOME)); const r = yield* build(S, T, (x, z) => K.ground(x, z), (x, z) => { const h = K.ground(x, z); return K.G().surfaceAt?.(x, z, h + 1) ?? h; }); made = { ...r, v: S.verts, i: S.index };
    men.set([...people(), ...people(WEST_BAYS), ...people(MID), ...guests()].map(p => ({ ...p, y: K.ground(p.x, p.z) })));
    undo = solids(all.filter(b => b.trade || b.k === 'w').map(b => { const [cx, cz, hl, hd] = counter(b), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => local(b, cx + a * hl, cz + c * hd)); return block(q, K.ground(b.x, b.z) + .9); }).concat(corners().map(q => block(q, H() + .74)), LEFT.map(([, x, z, yaw]) => { const c = Math.cos(yaw), n = Math.sin(yaw); return block([[-.28, -.7], [.28, -.7], [.28, .7], [-.28, .7]].map(([a, d]) => [x + c * a + n * d, z - n * a + c * d]), K.ground(x, z) + .9); })));
    yield* goods(); const g = geometry(THREE, S); g.setDrawRange(0, S.index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 150); mesh = new THREE.Mesh(g, material); mesh.name = 'market-yeongdeungpo'; mesh.position.set(...O); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = depth; K.show(mesh);
    const mine = Object.keys(OWN).map(k => strip(ROOFS[k].line, ROOFS[k].half + 1.2, ROOFS[k].eave)).concat(WEST_LANES.map(l => strip(l.line, l.half + .6, 4.4))), off = [ownRoof(K.scene, Object.values(OWN)), holdFloor(K.scene, (x, z, h) => mine.some(t => t(x, z, h)))]; clear = () => off.forEach(f => f());
  }
  function* goods() {
    const P = K.G().st.pos; at = [P.x, P.z]; const off = {}; for (const k in LINES) { let m = 1e9; for (let s = 0; s <= LINES[k].length; s += 2) { const [x, z] = LINES[k].at(s); m = min(m, hypot(x - P.x, z - P.z)); } off[k] = m < 7 ? 1 : 2; } off.w = P.x < -6225 ? 1 : 2; /* houses hide the other streets */
    const list = all.map(b => [hypot(b.x - P.x, b.z - P.z) * off[b.k], b]).filter(q => q[0] < FAR && q[1].trade).sort((a, b) => a[0] - b[0]); S.reset(made.v, made.i).near(0, [P.x - O[0], P.y - O[1], P.z - O[2]]); let n = 0; const room = S.P.length / 4 - 1300; /* kept for a meal */ const M = maker({ x: O[0], y: O[1], z: O[2] }, SHEETS);
    const inn = hypot(ROOM.x - P.x, ROOM.z - P.z) * off.d < 26; if (inn) { S.near(hypot(ROOM.x - P.x, ROOM.z - P.z) < 14); furnish(S, T, H()); S.near(0); }
    for (const q of LEFT) { const d = hypot(q[1] - P.x, q[2] - P.z); if (d > 45) continue; S.near(d < NEAR); leave(S, q, K.ground(q[1], q[2]) + .02, d < NEAR); } S.near(0);
    // who gets how much: first a plain one for every shop up to 30 m, then the full one from the nearest on, as long as there is room
    const area = b => STEPS.includes(b.trade) ? counter(b)[3] / .78 : 1, plain = b => (b.k === 'w' && b.trade === 'cloth' ? 1520 : PLAIN[b.trade] || PLAIN._) * area(b), full = b => (b.k === 'w' && b.trade === 'cloth' ? 3850 : FINE[b.trade] || FINE._) * area(b);
    let left = room - S.verts; const level = list.map(([d, b]) => { const k = d < 30 && left > plain(b) ? 1 : 0; left -= k ? plain(b) : 130; return k; }); list.forEach(([d, b], i) => { const more = full(b) - plain(b); if (d < NEAR && level[i] && more < left) { level[i] = 2; left -= more; } });
    for (const [i, [, b]] of list.entries()) { S.near(level[i] > 1); stock(S, T, b, made.y[b.k]?.((b.s0 + b.s1) / 2) ?? K.ground(b.x + Math.sin(b.yaw) * .5, b.z + Math.cos(b.yaw) * .5), level[i], M.tray); if (!(++n % 3)) yield; }
    S.near(1); tail = [S.verts, S.index]; { const h = M.triangles ? M.mesh(THREE, food) : null; heaps?.geometry.dispose(); heaps?.removeFromParent(); heaps = h; if (h) { h.visible = U.yO.value > .5; K.scene.add(h); } }
    U.yA.value = S.near(1).anchor; if (mesh) send(made.v, made.i);
  }
  /** gives the graphics chip what was written from corner v and index i on */
  function send(v, i) {
    const g = mesh.geometry, put = (q, from, to) => { const old = q.updateRanges[0]; if (old) from = min(from, old.start); /* not drawn yet: that part still has to go too */ q.clearUpdateRanges(); q.addUpdateRange(from, to - from); q.needsUpdate = true; };
    for (const [k, s] of [['position', 4], ['normal', 4], ['color', 4], ['aQ', 2]]) put(g.attributes[k], v * s, S.verts * s); put(g.index, i, S.index); g.setDrawRange(0, S.index);
  }
  // light of the shops on the street at night: one row for each open bay (app-ext/street-glow.js): x, z, y, name, trade, facing x, facing z, lit, strength
  let lit = null; const KEY = 'market-yeongdeungpo';
  function lamps(on) { const l = K.G()?.streetlights; if (!l || lit === (on || null)) return; lit = on || null; if (!on) { l.areaFronts?.delete(KEY); return; } (l.areaFronts ||= new Map()).set(KEY, shops.filter(b => b.trade && (on === 'all' || b.k === 'd')).map(b => [b.x + Math.sin(b.yaw) * .6, b.z + Math.cos(b.yaw) * .6, K.ground(b.x, b.z) + 2.6, '', 0, Math.sin(b.yaw), Math.cos(b.yaw), 1, 1.1])); }
  const cook = () => men.list.filter(q => /-dL/.test(q.id)).sort((a, b) => hypot(a.x - ROOM.x, a.z - ROOM.z) - hypot(b.x - ROOM.x, b.z - ROOM.z))[0];
  return {
    get on() { return !!mesh; },
    near(x, z, out) { if (mesh && !dead) eat.near(x, z, out, K.hour(), t => { const q = cook(); if (q) men.say(q, t, 5); }); },
    test: { get mesh() { return mesh; }, get heaps() { return heaps; }, S, U, men, all, eat, get made() { return made; } },
    step(dt) {
      if (dead) return; U.yT.value = (U.yT.value + dt) % 1000; if (!job && !mesh && (slow -= dt) < 0) { slow = 1; if (ready()) job = first(); }
      if (job) { const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 1); if (r.done) job = null; } else if (mesh && eat.chair) { S.reset(...tail); fed = true; eat.step(dt); send(...tail); } else if (fed) { fed = false; S.reset(...tail); mesh.geometry.setDrawRange(0, S.index); } else if (mesh) { const P = K.G().st.pos; if (hypot(P.x - at[0], P.z - at[1]) > STEP) job = goods(); }
      const h = K.hour(), open = openAt('main', h), n = nightOf(K.G()); U.yO.value = open || openAt('d', h) ? 1 : 0; U.yN.value += (n - U.yN.value) * min(1, dt * 2); U.yD.value = max(0, 1 - U.yN.value); if (heaps) heaps.visible = open; food.userData.shop.value = .1 + .55 * U.yN.value; if (!made) return; men.step(dt, U.yO.value > .5); lamps(U.yN.value > .3 && U.yO.value ? open ? 'all' : 'alley' : null);
    },
    dispose() { dead = true; job = null; clear?.(); eat.dispose(); lamps(null); undo?.(); men.clear(); U.yL.value?.dispose(); depth.dispose(); heaps?.geometry.dispose(); heaps?.removeFromParent(); food.release(); mesh = heaps = null; },
  };
}
