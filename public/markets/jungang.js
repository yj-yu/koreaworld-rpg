// Seoul Jungang market in Sindang: what this market has of its own over the shared roof and floor (../props-ext/market-lanes.js).
//   jungang-plan.js where and when, jungang-build.js shapes, jungang-eat.js food, jungang-arcade.js the arcade below the street.
//   Draw calls: one mesh for what always stands, one for the stalls within NEAR metres (made again as the player walks), one for their glass; steel in the shared box pool.
import { block, crowd, solids } from '../visit/market-table.js';
import { boxPool } from '../props-ext/box-pool.js';
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { holdFloor } from './floor.js';
import { merchants, WORK } from './merchants.js';
import { bars, frame, nightTables, SEATS, stall, steel, tools } from './jungang-build.js';
import { BENCHES, CARTS, chance, CORN, FRONTS, HALF, isNight, isOpen, LINE, LONG, midX, POSTS, STAIRS, STALLS, TABLES, TRADE } from './jungang-plan.js';
import { eating, FOOD, TAKE } from './jungang-eat.js';
import { won } from '../visit/market-table.js';
const { sin, cos, PI, hypot, max, min, abs } = Math, SHEETS = ['jungang', 'jungang-signs', 'raw', 'shop', 'jungang-front1', 'jungang-front2', 'jungang-front3', 'jungang-inside'], NEAR = 62, FINE = 26, AGAIN = 14, KEY = 'market-jungang';
const LATE = ['gop', 'noodle', 'jok', 'off'], MINE = 1;                 // who cooks until 23 h; the stool kept for the player
const spotOf = (s, r, f) => [s.x + cos(s.yaw) * r + sin(s.yaw) * f, s.z - sin(s.yaw) * r + cos(s.yaw) * f];

export function create(K) {
  const { THREE, L } = K, G = K.G, mat = goodsMaterial(K, SHEETS), men = merchants(K, { prefix: 'jungang', most: 9, calls: null }), folk = crowd(), eat = eating(K, (who, t) => who && men.say(who, t));
  const glass = new THREE.MeshStandardMaterial({ color: 0xeef4f6, transparent: true, opacity: .16, roughness: .08, metalness: 0, side: THREE.DoubleSide, depthWrite: false, name: 'jungang-glass' });
  let dead = false, still = null, stalls = null, panes = null, unblock = null, unhold = null, untable = null, pool = null, at = null, job = null, slow = 0, shift = '', busy = false, ground = null;
  const y = new Map(), high = (x, z) => ground(x, z), shutNow = (s, h) => s.kind === 'shut' || !(isOpen(h) || isNight(h) && LATE.includes(s.kind));
  const stateOf = h => (isOpen(h) ? 'day' : 'dark') + (isNight(h) ? ' night' : '');
  const box4 = (x, z, yaw, w, d, top) => block([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + cos(yaw) * a + sin(yaw) * b, z - sin(yaw) * a + cos(yaw) * b]), top);

  async function stand() {
    busy = true; await mat.ready; if (dead) return; const S = G().streamer;
    if (![...LINE, [3677, -60]].every(([x, z]) => S.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500)))) { busy = false; return; }
    ground = (x, z) => { const k = Math.round(x * 2) + '/' + Math.round(z * 2); let v = y.get(k); if (v === undefined) { v = K.ground(x, z); if (!Number.isFinite(v)) v = G().heightAt(x, z); y.set(k, v); } return v; };
    const B = bars(); steel(B, high); pool = boxPool(THREE, K.scene); pool.set(KEY, ...B.arrays()); await new Promise(r => setTimeout(r, 0)); if (dead) return;
    const O = { x: midX(-60), y: high(midX(-60), -60), z: -60 }, m = maker(O, SHEETS); frame(m, high); still = m.mesh(THREE, mat); K.scene.add(still); still.name = 'jungang-still';
    // folding signs, crates and motorbikes of the map keep off the two rows of stalls; the shop fronts of the houses behind stay
    unhold = holdFloor(K.scene, (x, z, h = 0) => { const o = abs(x - midX(z)), side = x > midX(z) ? 1 : -1; if (h < 6.2 && FRONTS[side].some(([a, b, off]) => z > a - .6 && z < b + .6 && o > off - 1.8 && o < off + .6)) return true; if (h > 3 || z < -194 || z > 76) return false; return o > 3.6 && o < 6.9 && STALLS.some(s => s.side === side && abs(s.z - z) < 2.1); });
    unblock = solids([
      ...STALLS.map(s => { const q = s.kind === 'gop' || s.kind === 'noodle' ? [0, -.12, 1.0] : [0, 0, 1.0], [x, z] = spotOf(s, 0, q[1]); return box4(x, z, s.yaw, LONG, q[2], high(s.x, s.z) + 1.2); }),
      ...POSTS.flatMap(z => [-1, 1].map(k => { const x = midX(z) + k * HALF; return box4(x, z, 0, .32, .32, high(x, z) + 6); })), ...CARTS.map(c => box4(midX(c.z) + c.o, c.z, 0, 1.1, 2.6, high(midX(c.z), c.z) + 1.1)), ...BENCHES.map(b => box4(b.x + .05, b.z, 0, 1.3, 3.2, high(b.x, b.z) + .45)), box4(CORN.x, CORN.z, 0, 3.4, 1.9, high(CORN.x, CORN.z) + .9),
      ...STAIRS.flatMap(s => { const x = midX(s.z) + s.side * (HALF + .15), t = high(x, s.z) + 1.2; return [box4(x - .85, s.z, 0, .2, 4.5, t), box4(x + .85, s.z, 0, .2, 4.5, t), box4(x, s.z - 2.2, 0, 1.8, .2, t)]; }),
    ]);
    // the merchants, one behind each stall, and the corn seller on a stool
    men.set([...STALLS.filter(s => s.kind !== 'shut').map(s => { const [x, z] = spotOf(s, (chance(s.n + 1) - .5) * 1.4, -.92), t = TRADE[s.kind]; return { id: s.id, x, y: high(x, z), z, yaw: s.yaw, trade: t, work: WORK[t].filter(w => w !== 'sit') }; }), { id: 'corn', x: CORN.x + .1, y: high(CORN.x, CORN.z), z: CORN.z - 1.25, yaw: 0, trade: 'food', age: 67, seat: .4, work: ['prep', 'prep', null] }]);
    // guests on the stools of the counters and at the night tables
    const guests = []; const add = (id, x, z, yaw, seat, late) => { const h = chance(id.length * 7 + x * 3.1 + z); guests.push({ id: 'jungang-g' + id, x: seat ? x - sin(yaw) * .2 : x, y: high(x, z), z: seat ? z - cos(yaw) * .2 : z, yaw, seat, eat: 1, age: 22 + Math.floor(h * 48), sex: chance(x + z * 1.7) < .5 ? '남자' : '여자', p: h, late }); };
    for (const s of STALLS) if (s.kind === 'gop' || s.kind === 'noodle') SEATS.forEach((r, i) => { if (i !== MINE && chance(s.n * 4 + i) < .55) { const [x, z] = spotOf(s, r, .82); add(s.id + i, x, z, s.yaw + PI, .43, 0); } });
    for (const t of TABLES) t.seats.forEach(([a, b], i) => { if (i !== MINE && chance(t.s.n * 9 + i) < .78) add(t.id + i, t.x + a, t.z + b, Math.atan2(-a, -b), .43, 1); });
    // shoppers who stand before the goods and look, by day
    for (const s of STALLS) if (['hen', 'jok', 'off', 'dry', 'rice', 'veg'].includes(s.kind)) for (const k of [0, 1]) if (chance(s.n * 3 + k * 17) < .42) { const [x, z] = spotOf(s, -.8 + k * 1.5 + chance(s.n + k) * .4, .92 + chance(s.n * 2 + k) * .25); add('b' + s.id + k, x, z, s.yaw + PI + (chance(s.n + k * 5) - .5) * .7, 0, 0); guests.at(-1).eat = 0; }
    folk.set(guests); folk.list.forEach((q, i) => { q.late = guests[i].late; }); busy = false; at = null;
  }
  // the stalls near the player, a few at a time so that no frame stops
  async function stock(p, h) {
    busy = true; at = [p.x, p.z]; const now = stateOf(h), O = { x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z) }, m = maker(O, SHEETS), T = tools(m), P = [], pane = q => { for (const i of [0, 1, 2, 0, 2, 3]) P.push(q[i][0] - O.x, q[i][1] - O.y, q[i][2] - O.z); };
    let n = 0; for (const s of STALLS) { const d = hypot(s.x - p.x, s.z - p.z); if (d > NEAR) continue; stall(T, shutNow(s, h) ? { ...s, kind: 'shut' } : s, high(s.x, s.z), pane, { far: d > FINE }); if (++n % 3 === 0) { await new Promise(r => setTimeout(r, 4)); if (dead) return; } }
    if (isNight(h)) nightTables(T, high);
    const drop = o => { if (o) { o.removeFromParent(); o.geometry.dispose(); } }; drop(stalls); drop(panes); stalls = panes = null;
    if (m.triangles) { stalls = m.mesh(THREE, mat); stalls.name = 'jungang-stalls'; bulbs(stalls, .42, .45); K.scene.add(stalls); }
    if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); g.computeBoundingSphere(); panes = new THREE.Mesh(g, glass); panes.name = 'jungang-glass'; panes.position.set(O.x, O.y, O.z); panes.renderOrder = 3; K.scene.add(panes); }
    untable?.(); untable = isNight(h) ? solids(TABLES.map(t => box4(t.x, t.z, 0, .7, .7, high(t.x, t.z) + .75))) : null; shift = now; busy = false;
  }
  // the light of the bulbs on the paving and on people, in the list that street-glow.js reads (the lamps of the roof are in it already)
  let glow = null, rows = null;
  function shine(on, late) {
    const l = G()?.streetlights, want = on ? late ? 'late' : 'day' : null; if (!l || want === glow) return; glow = want; if (!on) { l.areaFronts?.delete(KEY); return; }
    rows = STALLS.filter(s => s.kind !== 'shut' && (!late || LATE.includes(s.kind))).map(s => [s.x - s.side * .9, s.z, high(s.x, s.z) + 2.7, '', 0, 0, 0, 1, 2.1, .8, 1]); if (late || isNight(K.hour())) for (const t of TABLES) rows.push([t.x, t.z, high(t.x, t.z) + 3, '', 0, 0, 0, 1, 1.8, .7, 1]);
    (l.areaFronts ||= new Map()).set(KEY, rows);
  }
  // what stands under the bulbs of a stall takes their light after dark: most at counter height and on what looks up, little at the foot
  function bulbs(mesh, most, foot) {
    const { position: p, normal: n, aLit: l } = mesh.geometry.attributes, to = q => Math.round(q * 255); for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + mesh.position.y - high(p.getX(i) + mesh.position.x, p.getZ(i) + mesh.position.z), up = n.array[i * 4 + 1] / 127, k = foot + (1 - foot) * min(1, max(0, y - .1) / .8), e = to(most * k * (.72 + .28 * max(0, up)));
      if (l.array[i * 4] < e) l.array[i * 4] = e; }
  }
  const dayName = { hen: '닭집', jok: '족발집', off: '순대집', gop: '곱창집', dry: '건생선 가게', rice: '떡집', veg: '채소 가게', noodle: '칼국숫집' };
  return {
    get on() { return !!stalls; },
    men, get ready() { return !!stalls; }, meshes: () => ({ still, stalls, panes }),
    near(x, z, out) {
      if (!stalls || dead) return; const h = K.hour(), push = (s, o) => out.push({ kind: 'visit', s, x, z, d: 0, r: 1, low: -1, ...o });
      if (eat.seat) { const q = eat.seat, m = eat.meal; if (!q.c.on || eat.busy) return; if (!m || m.stage === 'done' && m.t > 1.2) for (const f of q.foods) push(q.at.key ||= {}, { icon: '👉', label: L('{name} {unit} 주문 ({n}원)', { name: L(FOOD[f].name), unit: L(FOOD[f].unit), n: won(FOOD[f].won) }), run: () => eat.order(f) }); else if (m.stage === 'eat' && m.left) push(q.at.key ||= {}, { icon: '🥢', label: L('한 입 먹기'), run: () => eat.bite() }); return; }
      if (!K.onFoot()) return;
      for (const s of STAIRS) { const sx = midX(s.z) + s.side * (HALF + .15), d = hypot(x - sx, z - s.z - 2.7); if (d < 1.9) push(s, { d, r: 1.9, icon: '🪜', label: L('지하 창작아케이드로 내려가기'), run: () => import('./jungang-arcade.js').then(m => m.enter(K)) }); }
      if (isNight(h)) for (const t of TABLES) { const [a, b] = t.seats[MINE], X = t.x + a, Z = t.z + b, d = hypot(x - X, z - Z); if (d < 1.5) push(t, { d: d * .6, r: 1.5, icon: '🥢', label: L('야장 자리에 앉기'), run: () => { const g = high(X, Z); eat.sit({ x: X, y: g, z: Z, yaw: Math.atan2(-a, -b), h: .43, table: .72, plate: [X - a * .62, g + .725, Z - b * .62] }, [t.s.kind], () => men.by(t.s.id)); } }); }
      if (isOpen(h) && hypot(x - CORN.x, z - CORN.z) < 2.6) push(CORN, { d: hypot(x - CORN.x, z - CORN.z) * .7, r: 2.6, icon: '🌽', label: L('{name} 사기 ({n}원)', { name: L(TAKE.corn.name), n: won(TAKE.corn.won) }), run: () => eat.take('corn', men.by('corn')) });
      for (const s of STALLS) {
        if (abs(z - s.z) > 2.4 || abs(x - s.x) > 2.4 || s.kind === 'shut') continue; const c = cos(s.yaw), n = sin(s.yaw), r = c * (x - s.x) - n * (z - s.z), f = n * (x - s.x) + c * (z - s.z); if (abs(r) > LONG / 2 + .2 || f < .3 || f > 2.1) continue;
        if (shutNow(s, h)) { push(s, { d: f * .8, r: 2, low: 0, icon: '🌙', label: L('문 닫은 {name}', { name: L(dayName[s.kind]) }), run: () => K.say('시장은 8시부터 21시까지, 먹거리 골목은 23시까지 열어요') }); continue; }
        const who = () => men.by(s.id);
        if (s.kind === 'gop' || s.kind === 'noodle') { const [X, Z] = spotOf(s, SEATS[MINE], .82), [px, pz] = spotOf(s, SEATS[MINE], .36), g = high(X, Z); push(s, { d: hypot(x - X, z - Z) * .6, r: 1.9, icon: '🥢', label: L('앉아서 먹기: {name} {n}원', { name: L(FOOD[s.kind].name), n: won(FOOD[s.kind].won) }), run: () => eat.sit({ x: X, y: g, z: Z, yaw: s.yaw + PI, h: .43, table: .73, plate: [px, g + (s.kind === 'gop' ? .725 : .75), pz] }, [s.kind], who) }); } else if (TAKE[s.kind]) push(s, { d: f * .8, r: 2, icon: '🛍', label: L('{name} 사기 ({n}원)', { name: L(TAKE[s.kind].name), n: won(TAKE[s.kind].won) }), run: () => eat.take(s.kind, who()) });
      }
    },
    step(dt) {
      if (dead) return; const g = G(), P = g.st?.pos; if (!P) return; const h = K.hour();
      if ((slow -= dt) < 0) {
        slow = .5; const near = hypot(P.x - midX(max(-197, min(79, P.z))), P.z - max(-197, min(79, P.z)));
        if (!busy) { if (!still) stand().catch(e => { busy = false; console.warn('jungang', e); }); else if (near < NEAR + 40 && (!stalls || !at || shift !== stateOf(h) || hypot(P.x - at[0], P.z - at[1]) > AGAIN)) stock(P, h).catch(e => { busy = false; console.warn('jungang', e); }); }
        // lamps and boxes lit from inside: soft by day, full after dark, only the gates' and signs' own glow when the market is shut
        const dark = g.streamer?.relief?.night?.value ?? 0; mat.userData.shop.value = isOpen(h) || isNight(h) ? .4 + dark * 1.5 : .12;
        const lit = isOpen(h), late = isNight(h); for (const q of men.list) { const s = STALLS.find(a => a.id === q.key); q.away = !(lit || late && s && LATE.includes(s.kind)); } for (const q of folk.list) q.away = q.late ? !late : !(lit && h >= 10.5);
        shine(!!stalls && dark > .2 && (lit || late), !lit); folk.step(!!stalls && near < 45 && (lit || late));
      }
      men.step(dt, !!stalls && (isOpen(h) || isNight(h))); eat.step(dt);
    },
    dispose() {
      dead = true; shine(false); job = null; eat.clear(); men.clear(); folk.clear(); unblock?.(); unhold?.(); untable?.(); for (const o of [stalls, panes]) if (o) { o.removeFromParent(); o.geometry.dispose(); } if (still) { still.removeFromParent(); still.geometry.dispose(); }
      pool?.clear(KEY); pool?.release?.(); glass.dispose(); mat.release(); void job;
    },
  };
}
