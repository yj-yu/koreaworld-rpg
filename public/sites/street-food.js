// Buying at the street stalls (props-ext/winter-stalls.js and town-stalls.js): food is eaten standing with it in the hand, bite by bite, in the
//   drinking tents one sits down on a stool, and the goods are looked through and bought. What is sold and the prices: props-ext/stall-rules.js.
//   Draws one more thing, the food in the hand, only while it is held.
import { SELLS } from '../props-ext/stall-rules.js';
import { FORMS } from '../props-ext/stall-models.js';
import { Shape } from '../app-ext/prop-shape.js';
const { sin, cos, PI } = Math;

const STICK = [.72, .55, .32], PAPER = [.86, .84, .78], TINT = { tteok: [.75, .1, .03], chicken: [.5, .17, .04], hotteok: [.72, .4, .1], bung: [.68, .38, .1], egg: [.85, .6, .16], potato: [.78, .5, .12], fruit: [.7, .03, .03], tako: [.62, .34, .08], rice: [.8, .78, .7], sundae: [.12, .05, .04] };
const FISHCAKE = [.8, .62, .36], FRIED = [.76, .46, .1], GRAPE = [.36, .5, .1], CHEESE = [.9, .66, .2];
/** the food as numbers for a mesh and where the drawn range ends after each bite: what is left comes first */
export function handful(sell, how, bites, name = '') {
  const s = new Shape(0), c = /어묵/.test(name) ? FISHCAKE : /튀김/.test(name) ? FRIED : /샤인/.test(name) ? GRAPE : /치즈/.test(name) ? CHEESE : TINT[sell] || FRIED, ends = [];
  if (how === 'stick') { s.bar([0, -.09, 0], [0, .15, 0], .006, .006, STICK); ends.push(s.I.length); for (let i = 0; i < bites; i++) { const y = -.02 + i * .17 / bites, h = .16 / bites; s.turn(0, 0, [[.008, y], [.02, y + h * .3], [.021, y + h * .7], [.008, y + h]], 9, i % 3 === 2 && sell === 'chicken' && bites > 3 ? [.42, .52, .16] : c); ends.push(s.I.length); } }
  else if (how === 'cup') { s.turn(0, 0, [[.032, -.05], [.045, .03], [.041, .03], [.034, -.02]], 14, PAPER); s.bar([.02, 0, 0], [.05, .1, .01], .004, .004, STICK); ends.push(s.I.length); for (let i = 0; i < bites; i++) { const a = i * 2.4, q = i ? .022 : 0; s.at(cos(a) * q, .012 + (i % 3) * .006, sin(a) * q, a, () => sell === 'tako' ? s.turn(0, 0, [[.006, -.012], [.017, 0], [.013, .012], [.003, .017]], 8, c) : s.box(0, 0, 0, .036, .015, .015, i % 3 === 1 && sell === 'rice' ? [.45, .16, .06] : c, { bevel: .003 })); ends.push(s.I.length); } }
  else { s.at(0, -.012, 0, 0, () => s.box(0, -.05, -.004, .085, .075, .02, PAPER, { taper: -.006 })); ends.push(s.I.length); for (let i = 0; i < bites; i++) { const a = i / bites * PI * 2, b = (i + 1) / bites * PI * 2, R = .048, n = 4, p = [[0, .02]]; for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n; p.push([cos(t) * R, .02 + sin(t) * R]); } s.prism(p, -.009, .009, c); ends.push(s.I.length); } }
  return { P: s.P, N: s.N, C: s.C, I: s.I, ends };
}
const TENT = [['우동', 7000], ['계란말이', 10000], ['오뎅탕', 15000], ['닭발', 15000]]; // estimates
const SAY = ['어서 오세요, 금방 해 드릴게요!', '맛있게 해 드릴게요!', '추운데 하나 드시고 가세요.', '골라 보세요, 싸게 드려요!'];

export function create(kit) {
  const { THREE, st, g } = kit, home = () => kit.scene.userData.streetStalls, tr = kit.tr, hands = () => g.hands || globalThis.__game?.hands;
  let hold = null, mesh = null, sitting = null; const arg = { p: [-.18, 1.13, .37], how: 'cup', k: 1 };
  const drop = () => { if (!hold) return; hands()?.carry(null); mesh?.removeFromParent(); mesh?.geometry.dispose(); hold = null; };
  function give(sell, [name, , bites, warm, how]) {
    drop(); const h = handful(sell, how, bites, name), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(h.P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(h.N), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(h.C), 3)); geo.setIndex(h.I);
    if (mesh) mesh.geometry = geo; else { mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide })); mesh.name = 'street-food-hand'; mesh.frustumCulled = false; mesh.castShadow = true; }
    hold = { sell, name, warm, how, ends: h.ends, left: bites, bite: -1, t: 0 }; kit.scene.add(mesh); hands()?.carry('hold_at', { arg }); kit.sfx('tap');
    kit.toast(warm ? '{s} 받았어요. 뜨거우니 조심하세요!' : '{s} 받았어요.', { s: tr(name) });
  }
  async function eat(q, item) { if (hold) drop(); if (!await kit.pay(item[1])) return false; give(q.o.sell, item); return true; }
  async function take(q, [name, won]) {
    if (!await kit.pay(won)) return false; const bag = kit.note('goods') || {}; bag[name] = (bag[name] || 0) + 1; kit.note('goods', bag); kit.sfx('tap'); kit.act('gift', SELLS[q.o.sell][1]);
    kit.toast('{s} 샀어요. 지금까지 {n}개째예요.', { s: tr(name), n: bag[name] }); void kit.once('goods-' + q.o.sell, 10); return true;
  }
  async function sit(q, [name, won]) {
    if (sitting || !await kit.pay(won)) return false;
    const c = cos(q.yaw), s = sin(q.yaw), at = (a, b) => [q.x + a * c + b * s, q.z - a * s + b * c], [x, z] = at(-1, -.42), [tx, tz] = at(-.55, -.1), back = [st.pos.x, st.pos.y, st.pos.z], yaw = kit.face(x, z, tx, tz); let done = false;
    sitting = kit.ride({ sit: .44, leave: true, at: t => { if (!done && t > 12) { done = true; kit.act('eat', '🍜'); void kit.once('tent', 20); kit.toast('{s}, 속이 따뜻해졌어요. 움직이면 일어나요.', { s: tr(name) }); } return { x, y: q.y + .02, z, yaw }; }, done: () => { sitting = null; st.pos.set(...back); } });
    kit.toast('{s} 나왔어요. 앉아서 천천히 드세요.', { s: tr(name) }); return true;
  }
  function menu(q) {
    const [name, , items] = SELLS[q.o.sell], tent = q.o.sell === 'tent', food = tent || items[0].length > 2, k = Math.abs(q.o.seed) % 3, rows = tent ? TENT.map(i => [tr(i[0]), i[1], () => sit(q, i)]) : items.map(i => [tr(i[0]), i[1], () => (food ? eat : take)(q, i)]);
    kit.menu(kit.fill('{s} 매대', { s: tr(name) }), [tr(SAY[food ? k : 3])], rows);
  }
  function swallow() {
    if (--hold.left > 0) return void mesh.geometry.setDrawRange(0, hold.ends[hold.left]);
    kit.act('eat', SELLS[hold.sell][1]); void kit.once('ate-' + hold.sell, 15); kit.toast('{s} 잘 먹었어요!', { s: tr(hold.name) }); drop();
  }
  return {
    near(x, z, out) {
      if (hold) { if (hold.bite < 0) kit.point(out, x, z, { x, z, low: -2, icon: SELLS[hold.sell][1], label: '한 입 먹기', run: () => { if (hold && hold.bite < 0) hold.bite = 0; } }); return; }
      if (sitting) return;
      for (const q of home()?.open || []) {
        const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 20) continue; const s = sin(q.yaw), c = cos(q.yaw), sell = SELLS[q.o.sell]; if (!sell || dx * s + dz * c > -.3) continue;
        const d = FORMS[q.o.form][1] / 2 + .45, side = q.o.form === 'tent' ? -1.3 : 0; // the open end of the tent
        kit.point(out, x, z, { x: q.x - s * d + c * side, z: q.z - c * d - s * side, y: q.y, low: -1, icon: sell[1], label: kit.fill(q.o.sell === 'tent' ? '{s}에 앉아 먹기' : sell[2][0].length > 2 ? '{s} 사 먹기' : '{s} 구경하기', { s: tr(sell[0]) }), run: () => menu(q) });
      }
    },
    step(dt) {
      if (!hold) return; if (st.mode !== 'walk' || globalThis.__game?.loose?.held) return drop();
      let up = 0; if (hold.bite >= 0) { const b = hold.bite += dt; up = b < .5 ? b / .5 : b < .95 ? 1 : Math.max(0, 1 - (b - .95) / .5); if (b > 1.45) { hold.bite = -1; up = 0; swallow(); if (!hold) return; } }
      up = up * up * (3 - 2 * up); const long = hold.how === 'stick' ? .15 : .03, P = arg.p; P[0] = -.18 + .13 * up; P[1] = 1.13 + (1.52 - long - 1.13) * up; P[2] = .37 - .09 * up;
      const c = cos(st.yaw), s = sin(st.yaw); mesh.position.set(st.pos.x + P[0] * c + P[2] * s, st.pos.y + P[1] + .05, st.pos.z - P[0] * s + P[2] * c); mesh.rotation.set(long > .1 ? .28 - .62 * up : 0, st.yaw, 0, 'YXZ');
    },
    keep: () => !!(hold || sitting),
    dispose() { sitting?.stop(); drop(); mesh?.material.dispose(); },
  };
}
