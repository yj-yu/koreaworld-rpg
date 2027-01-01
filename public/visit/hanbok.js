// Hanbok rental shops by Gyeongbokgung, in Sagan-dong, on Bukchon-ro and at Insadong. A set is taken off the rail with the hand, carried to
// the counter, paid for by the hour with a touch on one of three cards, and really worn (people/player.js reads the save) until it
// is given back at any of the shops, the time is up or the player goes on in another body. Rules and prices: hanbok-core.js.
//   Where: beside real rental shops of the shop data, on the pavement against a real wall. Exact spots, fittings and shop
//   fronts are estimates, and no shop's own name or design is shown. Each shop is one mesh (one draw), hidden beyond 230 m, and its
//   goods are taken in at closing time. One assistant stands there while the player is within 24 m.
import { defer, pause } from './pause.js';
import * as R from './hanbok-core.js';
import { current } from '../god/body.js';
import { samePlayer, visitor } from '../lib/visitor.js';

// x, z on the wall line in map metres and the way the shop faces (0: south, turning to the east)
export const SHOPS = [
  { x: -354.95, z: -1074.09, yaw: -1.509 },          // west of Gwanghwamun, a side street of Sajik-ro
  { x: 153.49, z: -1196.7, yaw: -1.6 },              // Sagan-dong, across from the east wall of Gyeongbokgung
  { x: 578.87, z: -1411.44, yaw: 1.31 },             // Bukchon-ro
  { x: 591.16, z: -814.6, yaw: .778 },               // by Insadong-gil
];
const FAR = 230, WIDE = 5, RAIL = 1.62, PITCH = .37, FIRST = -1.93, OUT = .62;          // metres; rail height at the shoulders of the clothes
const COUNTER = 1.52, CARDS = [-.27, 0, .27];
const PLUM = 0x4a2338, CREAM = 0xe9dfcb, WOOD = 0x8a6545, STEEL = 0xa9adb1, WHITE = 0xf3efe6;
const { sin, cos, hypot, PI, max, min, abs, atan2 } = Math;
const solid = (c, top) => { const X = c.map(p => p[0]), Z = c.map(p => p[1]); return { pts: new Float32Array(c.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top }; };

export function create(K) {
  const { THREE, L } = K, G = K.G, shops = SHOPS.map((s, i) => ({ ...s, i, mesh: null, keys: R.SETS.map(() => ({})), counter: {}, cards: R.HOURS.map(() => ({})), sign: {} }));
  let dead = false, held = null, tick = 1, busy = false, was = null, told = false, staff = null, talk = null, tex = null;
  const glow = { value: 0 }, wearing = () => R.worn(K.kept, current());
  import('../street/encounters.js').then(m => { talk = m; }).catch(() => {});
  const me = () => G().getPerson?.()?.children.find(o => o.userData.look)?.userData.look, sex = () => me()?.sex || G().avatar?.profile?.body || 'm';
  const cue = (n, g = .4) => !dead && globalThis.__koopSfx?.cue?.(n, g), won = n => n.toLocaleString('ko-KR');
  // from the shop's own metres (x to the right hand of somebody who looks at it, z out of the wall) to the map
  const W = (s, x, z) => [s.x + cos(s.yaw) * x + sin(s.yaw) * z, s.z - sin(s.yaw) * x + cos(s.yaw) * z];
  const own = (s, x, z) => { const a = x - s.x, b = z - s.z; return [cos(s.yaw) * a - sin(s.yaw) * b, sin(s.yaw) * a + cos(s.yaw) * b]; };
  // Only guide to the first hanger or card from afar. At the shop the app
  // must follow the same choice as a visitor walking along the rail.
  const here = s => { const p = G().st.pos; return own(s, p.x, p.z); };
  function hangerAt(a, b, mine) {
    if (b < -.3 || b > 2.4 || abs(a) > 3) return -1;
    let best = -1, bd = .9;
    R.SETS.forEach((q, i) => { const d = abs(FIRST + PITCH * i - a); if (q.sex === mine && d < bd) { bd = d; best = i; } });
    return hypot(bd, b - OUT) <= 1.6 ? best : -1;
  }
  function cardAt(a, b) {
    const n = min(2, max(0, Math.round((a - COUNTER) / .27 + 1)));
    const dx = abs(a - COUNTER - CARDS[n]);
    return b >= -.3 && dx < 1 && hypot(dx, b - .66) <= 1.5 ? n : -1;
  }
  const priceLabel = (n, set) => {
    const h = R.HOURS[n];
    return L(h ? '{h}시간 빌리기, {n}원' : '문 닫을 때까지 빌리기, {n}원', { h, n: won(R.price(h, set)) });
  };

  // ---- the writing: sign, price board, three cards
  const CW = 1024, CH = 512, uv = (x, y, w, h) => [x / CW, 1 - (y + h) / CH, (x + w) / CW, 1 - y / CH];
  function writing() {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const x = c.getContext('2d'), F = 'px "Nanum Myeongjo","Noto Serif KR","AppleMyungjo","Noto Sans KR",serif', S = 'px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    x.textBaseline = 'middle'; x.textAlign = 'center'; const t = (s, px, X, Y, ink, f = S, w = 'bold ', most = 9e3) => { x.font = w + px + f; x.fillStyle = ink; x.fillText(s, X, Y, most); };
    x.fillStyle = '#4a2338'; x.fillRect(0, 0, CW, 132); t('한복대여', 92, 330, 70, '#f6ecd8', F); t('HANBOK RENTAL', 40, 730, 48, '#e6c98f', S, '600 '); t('여성  남성  아동  머리 손질', 28, 730, 96, '#f6ecd8', S, '500 ');
    x.fillStyle = '#f6f1e6'; x.fillRect(0, 140, 400, 372); x.fillStyle = '#7b2a45'; x.fillRect(0, 140, 400, 66); t('대여 요금', 40, 200, 175, '#fff'); R.HOURS.forEach((h, i) => { t(h ? h + '시간' : '종일', 36, 110, 246 + i * 54, '#2b2226'); t(won(R.price(h)) + '원', 38, 280, 246 + i * 54, '#7b2a45'); });
    t('두루마기 한 벌 +5,000원', 25, 200, 402, '#5a4a48', S, '500 '); x.fillStyle = '#2f406b'; x.fillRect(0, 430, 400, 82); t('한복 입으면 고궁 무료입장', 31, 200, 458, '#fff'); t('영업 09:00 - 20:00', 25, 200, 492, '#d8deea', S, '500 ');
    R.HOURS.forEach((h, i) => { const X = 410 + i * 204; x.fillStyle = ['#e9b9bd', '#b5d6cb', '#ead9a8'][i]; x.fillRect(X, 140, 196, 240); t(h ? h + '시간' : '종일', 62, X + 98, 220, '#33262b'); t(won(R.price(h)), 42, X + 98, 310, '#33262b'); });
    const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 4; return q;
  }

  // ---- clothes on a hanger or a figure, as shapes. Their origin is the middle between the shoulders.
  const V = [], tri = (a, b, c) => V.push(...a, ...b, ...c), done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.splice(0), 3)); g.computeVertexNormals(); return g; };
  /** a tube of cloth through rings [y, half width, half depth, x, fold], folds stand in and out */
  function tube(rings, n = 14) { const P = rings.map(([y, a, b, x = 0, f = 0]) => Array.from({ length: n + 1 }, (_, i) => { const w = i / n * 2 * PI, k = 1 + (i % 2 && i < n ? -f : f); return [x + cos(w) * a * k, y, sin(w) * b * k]; })); for (let r = 0; r < P.length - 1; r++) for (let i = 0; i < n; i++) { const a = P[r][i], b = P[r][i + 1], c = P[r + 1][i], d = P[r + 1][i + 1]; tri(a, b, c); tri(b, d, c); } return done(); }
  const strip = (a, b, w, z) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy), x = -dy / l * w / 2, y = dx / l * w / 2; tri([a[0] + x, a[1] + y, z], [b[0] + x, b[1] + y, z], [a[0] - x, a[1] - y, z]); tri([b[0] + x, b[1] + y, z], [b[0] - x, b[1] - y, z], [a[0] - x, a[1] - y, z]); return done(); };
  function clothes(S, set, { figure = false } = {}) {
    const [up, low] = set.rail, coat = !!set.warm, f = set.sex === 'f', d = figure ? .135 : .055, hem = coat ? -1.02 : f ? -.27 : -.52, wide = coat ? .30 : f ? .185 : .235, ribbon = { rose: 0x8c2f4e, jade: 0xc05a5a, plum: 0x742a48, bride: 0xb32e30 }[set.id] || up;
    if (f && !coat) S.add(tube([[-.19, .15, figure ? .12 : .05, 0, .03], [-.55, figure ? .30 : .21, figure ? .27 : .085, 0, .07], [-1.0, figure ? .44 : .27, figure ? .41 : .11, 0, .09], [-1.33, figure ? .52 : .30, figure ? .49 : .125, 0, .10]], figure ? 30 : 18), low);
    else if (!coat || figure) for (const s of [-1, 1]) S.add(tube([[-.45, .115, d * .9, s * .085], [-.95, .125, d * .95, s * .11], [-1.24, .075, d * .8, s * .10], [-1.29, .055, d * .7, s * .10]], 8), low);
    S.add(tube([[.015, .085, d * .7], [-.03, .20, d * .85], [-.13, wide * .93, d], [hem, wide * (coat ? 1.28 : 1.05), d * (coat ? 1.35 : 1.1)]], 10), up);
    for (const s of [-1, 1]) S.add(tube([[-.015, .055, d * .7, s * .185], [-.20, .080, d * .75, s * (figure ? .30 : .245)], [-.40, .085, d * .7, s * (figure ? .37 : .275)], [-.56, .055, d * .55, s * (figure ? .39 : .275)]], 6), up);
    const z = d * (coat ? 1.3 : 1.16) + .004; S.add(strip([.07, .01], [-.03, -.17], .036, z), WHITE); S.add(strip([-.07, .01], [.03, -.17], .036, z - .003), WHITE); S.add(strip([-.03, -.16], [-.055, f && !coat ? -.62 : -.55], .042, z + .02), ribbon); S.add(strip([0, -.16], [.03, f && !coat ? -.56 : -.48], .042, z + .022), ribbon); S.add(strip([-.01, -.165], [.13, -.185], .05, z + .018), ribbon);
    if (!figure) S.add(new THREE.CylinderGeometry(.004, .004, .13, 4), STEEL, 0, .075, 0);
  }

  async function build(s) {
    s.wait = true; const S = K.shapes(), at = (x, z, turn = 0) => { const [X, Z] = W(s, x, z); return S.at(X, K.ground(X, Z), Z, s.yaw + turn); };
    s.y = K.ground(...W(s, 0, OUT)); if (!Number.isFinite(s.y)) { s.wait = false; return; }
    const base = () => S.at(s.x, s.y, s.z, s.yaw);
    // what stays: panel, sign with lamps, price board, mirror
    base(); S.box(CREAM, 0, -.35, .045, WIDE, 2.95, .05); for (const x of [-WIDE / 2, WIDE / 2]) S.box(WOOD, x, -.35, .07, .11, 3.05, .12); S.box(WOOD, 0, 2.52, .07, WIDE + .1, .07, .12); S.box(WOOD, 0, -.35, .08, WIDE, .5, .05);
    S.box(PLUM, 0, 2.60, .17, WIDE + .12, .66, .30).add(new THREE.PlaneGeometry(WIDE, .645), 0xffffff, 0, 2.93, .324, { uv: uv(0, 0, CW, 132) }); for (const x of [-1.7, 0, 1.7]) S.box(0x2a2426, x, 3.27, .34, .30, .05, .14);
    S.box(WOOD, 2.02, .92, .08, .66, 1.52, .03).add(new THREE.PlaneGeometry(.60, .56), 0xffffff, 2.02, 2.08, .1, { uv: uv(0, 140, 400, 372) }).add(new THREE.PlaneGeometry(.60, .82), 0xaebbc2, 2.02, 1.36, .1);
    S.box(WOOD, 1.0, .14, .09, .60, 2.02, .04).box(0xb9c7cd, 1.0, .19, .105, .52, 1.92, .02);
    s.fixed = S.triangles * 3; if (!await pause(K.signal, 8)) return;
    // what is carried in at night: the rail with the sets, shoes below it, two figures, the counter
    const mid = FIRST + PITCH * 3.5, long = PITCH * 7 + .5; at(mid, OUT); for (const x of [-long / 2, long / 2]) { S.box(STEEL, x, 0, 0, .035, RAIL + .14, .035); S.box(STEEL, x, 0, 0, .05, .04, .56); } S.add(new THREE.CylinderGeometry(.016, .016, long, 8), STEEL, 0, RAIL + .14, 0, { rz: PI / 2 }); S.box(WOOD, 0, .10, 0, long - .1, .03, .34);
    for (let i = 0; i < 9; i++) for (const q of [-.045, .045]) S.add(new THREE.SphereGeometry(.5, 7, 4), [0xf1ecea, 0xf1ecea, 0x2a2a2e, 0xe7b7c0][i % 4], -long / 2 + .24 + i * .30 + q, .158, 0, { sx: .075, sy: .065, sz: .23 });
    s.range = []; for (let i = 0; i < R.SETS.length; i++) { const [X, Z] = W(s, FIRST + PITCH * i, OUT); S.at(X, K.ground(...W(s, mid, OUT)) + RAIL, Z, s.yaw + .72); const a = S.triangles * 3; clothes(S, R.SETS[i]); s.range.push([a, S.triangles * 3]); if (i % 3 === 2 && !await pause(K.signal, 8)) return; }
    for (const [x, z, set, turn] of [[-2.85, .72, s.i % 2 ? 1 : 3, .25], [2.72, .72, s.i % 2 ? 6 : 5, -.25]]) {          // figures beside the front
      at(x, z, turn); S.post(0x35302f, 0, 0, 0, .16, .15, .025, 12).post(STEEL, 0, .02, 0, .014, .014, 1.0, 6); const [X, Z] = W(s, x, z); S.at(X, K.ground(X, Z) + 1.40, Z, s.yaw + turn); clothes(S, R.SETS[set], { figure: true }); S.add(new THREE.CylinderGeometry(.045, .055, .10, 10), 0xe4d6c2, 0, .055, 0).add(new THREE.SphereGeometry(.05, 8, 6), WOOD, 0, .12, 0);
    }
    if (!await pause(K.signal, 8)) return;
    at(COUNTER, .66); S.box(WOOD, 0, 0, 0, .98, .90, .40).box(0xd9c3a0, 0, .90, 0, 1.04, .035, .46); s.cy = K.ground(...W(s, COUNTER, .66)) + 1.04;
    CARDS.forEach((x, i) => S.box(WHITE, x, .935, .02, .205, .25, .012, { rx: -.2 }).add(new THREE.PlaneGeometry(.196, .24), 0xffffff, x, 1.06, .0275, { rx: -.2, uv: uv(410 + i * 204, 140, 196, 240) })); S.box(0x2b2d33, .43, .935, .06, .085, .035, .16);
    if (dead) return; tex ||= writing(); const m = S.mesh('visit-hanbok', { map: tex, side: THREE.DoubleSide, roughness: .8 }), first = m.material.onBeforeCompile;
    // the lamps over the sign light it, and a little of the front below
    m.material.onBeforeCompile = q => { first(q); q.uniforms.uGlow = glow; q.fragmentShader = 'uniform float uGlow;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.9,.74)*uGlow*(vMapUv.x>=-.5?1.5:.5);'); }; m.material.customProgramCacheKey = () => 'visit-hanbok';
    s.pos = m.geometry.attributes.position.array.slice(); s.count = m.geometry.attributes.position.count; s.mesh = K.show(m);
    const block = (x, z, w, d, h) => solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => W(s, x + a * w / 2, z + b * d / 2)), s.y + h);
    s.walls = [block(mid, OUT, long, .24, 1.5), block(COUNTER, .66, 1, .4, 1), block(-2.85, .72, .5, .5, 1.6), block(2.72, .72, .4, .3, 1.6)]; s.open = null; s.wait = false;
  }
  function tidy(s, open) {          // goods out or in
    if (s.open === open) return; s.open = open; s.mesh.geometry.setDrawRange(0, open ? s.count : s.fixed); const c = G().streamer?.collider; if (open) c?.addExtra(s.walls); else c?.removeExtra(s.walls);
  }
  function hang(s, i, on) { const a = s.mesh?.geometry.attributes.position; if (!a) return; const [p, q] = s.range[i]; if (on) a.array.set(s.pos.subarray(p * 3, q * 3), p * 3); else a.array.fill(0, p * 3, q * 3); a.needsUpdate = true; }

  // ---- the set in the arms, folded
  function bundle(set) {
    const S = K.shapes(), [up, low] = set.rail; S.box(low, 0, 0, 0, .34, .07, .25).box(low, .01, .07, 0, .32, .035, .235).box(up, 0, .105, .005, .29, .05, .21).box(WHITE, 0, .155, .05, .10, .006, .06, { rx: .1 }).box(set.id === 'rose' ? 0x8c2f4e : low, .04, .156, -.03, .035, .006, .19);
    const m = S.mesh('visit-hanbok-folded'); K.show(m); return m;
  }
  function carryStep() { const { st } = G(), p = st.pos, y = st.yaw, m = held.mesh; m.position.set(p.x + sin(y) * .36, p.y + held.high, p.z + cos(y) * .36); m.rotation.y = y; }
  function putBack(say) { if (!held) return; hang(held.shop, held.i, true); K.drop(held.mesh); G().hands?.carry(null); held = null; if (say) K.say(say); }

  const reach = (s, x, y, z, more) => { const [X, Z] = W(s, x, z), [a, b] = W(s, x, z + .62), h = G().hands; return h ? h.do('use_at', { x: X, y, z: Z }, { stand: { x: a, z: b }, facing: { x: X, z: Z }, hand: 'pinch', palm: [-.6, -.3, .2], hold: .35, ...more }) : Promise.resolve(true); };
  // A prompt can survive the end of a hand motion. Spend all copies
  // together, including the return slip, before the next prompt arrives.
  let revision = 0;
  const one = f => {
    const came = visitor(K), stamp = revision;
    const present = () => !dead && came() && K.onFoot();
    return async () => {
      if (busy || stamp !== revision || !present()) return;
      busy = true;
      revision++;
      try { await f(present); } catch (e) { console.warn('[hanbok]', e); }
      finally { busy = false; }
    };
  };

  const take = (s, i) => one(async present => {
    const available = () => present() && !held && s.open && R.isOpen(K.hour()) && hangerAt(...here(s), sex()) === i;
    if (!available()) return;
    const set = R.SETS[i], owner = samePlayer(K);
    let got = false;
    const ok = await reach(s, FIRST + PITCH * i, s.y + RAIL - .12, OUT + .06, { touch: () => { if (dead) return; got = true; hang(s, i, false); cue('switch', .12); } }); if ((!ok && !got) || !available()) { if (got && !dead) hang(s, i, true); return; }
    const size = me()?.height || 1.68; held = { shop: s, i, set, owner, mesh: bundle(set), high: size * .60 }; carryStep(); G().hands?.carry('carry_thing', { arg: { two: true, wide: .165 } });
    K.say('{name}. 옆 계산대에서 시간을 고르세요', { name: L(set.name) }); greet('색이 참 고와요. 시간은 여기서 고르시면 돼요.', 'nod');
  });
  const hangUp = s => one(async present => {
    if (!held || held.shop !== s || !held.owner()) return;
    const { i } = held, [x, z] = here(s);
    if (hypot(x - FIRST - PITCH * i, z - OUT) > 1.3) return;
    await reach(s, FIRST + PITCH * i, s.y + RAIL - .12, OUT + .06, {});
    if (present()) putBack();
  });
  const rent = (s, n, item) => one(async present => {
    const offered = () => present() && s.open && R.isOpen(K.hour()) &&
      held === item && item.shop === s && item.owner() && item.set.sex === sex() && cardAt(...here(s)) === n;
    if (!offered()) return;
    const hours = R.HOURS[n], { set } = item, cost = R.price(hours, set); let got = false;
    const ok = await reach(s, COUNTER + CARDS[n], s.cy, .69, { hand: 'point', hold: .3, touch: () => { got = true; } });
    if (!ok && !got || !offered()) return;
    if (!await K.pay(cost, offered)) { if (!offered()) return; cue('switch', .2); K.say('돈이 모자라요. {n}원이 필요해요', { n: won(cost) }); return; }
    cue('card_pay', .5); const i = held.i; held.mesh.visible = false; G().hands?.carry(null); K.drop(held.mesh); hang(held.shop, i, false); const shop = held.shop; held = null; defer(K.signal, 60000, active => active && hang(shop, i, true));          // the next one is hung up after a while
    R.rent(K.kept, { set: set.id, hours, h: K.hour(), sex: sex(), body: current(), now: Date.now() }); K.save(); was = set.id; told = false; K.say('{n}원을 냈어요. 옷을 갈아입는 중이에요', { n: won(cost) });
    changed(set);          // not waited for: the counter answers again at once
  });
  async function changed(set) {
    const end0 = K.kept.on, owner = samePlayer(K);
    const active = () => !dead && owner() && K.kept.on === end0 && wearing() === set;
    for (let t = 0; t < 400 && active() && !dressed(); t++) await pause(K.signal, 100);
    if (!active() || !dressed()) return;
    K.fun();
    cue('shop_chime', .35); const end = new Date(K.kept.on + 9 * 36e5).toISOString().slice(11, 16); K.say('{name}, 다 입었어요. {t}까지 돌려주세요. 고궁은 무료입장이에요', { name: L(set.name), t: end });
    greet(set.sex === 'f' ? '어머, 정말 잘 어울리세요! 궁에서 사진 많이 찍으세요.' : '맵시가 좋으시네요! 궁에서 사진 많이 찍으세요.', 'clap'); K.reward(20); G().hands?.react('sleeve', { seconds: 2.4 });
  }
  const dressed = () => /jeogori|durumagi/.test((me()?.wear || []).map(w => w.name).join(' '));
  const giveBack = s => one(async present => {
    const set = wearing();
    const valid = () => {
      const [x, z] = here(s);
      return present() && set && wearing() === set && hypot(x - COUNTER, z - (s.open ? .66 : .3)) <= (s.open ? 1.6 : 1.7);
    };
    if (!valid()) return;
    let got = false; const ok = await reach(s, COUNTER, s.cy - .1, .60, { hand: 'flat', palm: [0, -1, 0], touch: () => { got = true; cue('switch', .2); } });
    if ((!ok && !got) || !valid() || !R.giveBack(K.kept)) return;
    K.save(); was = null; K.say('한복을 돌려주고 내 옷으로 갈아입었어요'); greet('고맙습니다. 또 오세요!', 'greet_bow'); K.reward(5);
  });

  // ---- the assistant
  const greet = (line, act) => { const A = staff?.A; if (!A) return; talk?.speak(A, L(line), 4.5); A.d.acts?.start(act, { side: 'R' }); };
  function attend(s, d) {
    if (staff && (staff.shop !== s && d < 24 || d > 32 || !s.open)) { const { A } = staff; staff.gone = true; if (A) { A.el?.remove(); A.leave(); } staff = null; }
    if (staff || !s.open || d > 24) return; const [x, z] = W(s, .92, .80), me = staff = { shop: s, A: null, hi: false };
    K.person({ id: 'hanbok-shop-' + s.i, age: 27 + s.i * 6, body: 'f', outfit: R.outfitOf(R.SETS[(s.i + 1) % 4]), x, z, yaw: s.yaw }).then(A => { if (me.gone || dead) A?.leave(); else me.A = A; }).catch(() => {});
  }

  let close = shops[0], away = 1e9;
  return {
    destination() {
      const s = held?.shop || close;
      if (dead || busy || !s.mesh || s.open == null) return null;
      const at = (a, b, label) => {
        const [x, z] = W(s, a, b);
        return { x, z, r: .75, label };
      };
      if (wearing()) return at(COUNTER, 1.28, L(s.open ? '한복 돌려주기' : '반납함에 한복 돌려주기'));
      if (!s.open) return at(0, .85, L('한복대여: 아침 9시에 문을 열어요'));
      const [a, b] = here(s);
      if (held) {
        const n = max(0, cardAt(a, b));
        return at(COUNTER + CARDS[n], 1.31, priceLabel(n, held.set));
      }
      const mine = sex(), nearby = hangerAt(a, b, mine), i = nearby < 0 ? R.SETS.findIndex(q => q.sex === mine) : nearby;
      return i < 0 ? null : at(FIRST + PITCH * i, OUT + .68, L('{name} 꺼내기', { name: L(R.SETS[i].name) }));
    },
    get wearing() { return wearing(); }, get held() { return held?.set.id || null; }, shops,
    near(x, z, out) {
      const s = close; if (away > 9 || !s.mesh || busy || !K.onFoot()) return; const [a, b] = own(s, x, z); if (b < -.3 || b > 2.4 || abs(a) > 3) return;
      const push = (key, X, Z, r, icon, label, run) => { const [px, pz] = W(s, X, Z); out.push({ kind: 'visit', s: key, x: px, z: pz, d: hypot(px - x, pz - z), r, low: -1, icon, label, run }); }, on = wearing();
      if (!s.open) { if (on) push(s.counter, COUNTER, .3, 1.7, '🧺', L('반납함에 한복 돌려주기'), giveBack(s)); else push(s.sign, 0, .1, 2, '🌙', L('한복대여: 아침 9시에 문을 열어요'), () => K.say('영업 시간은 9시부터 20시까지예요')); return; }
      if (held) {
        const n = cardAt(a, b); if (n >= 0) push(s.cards[n], COUNTER + CARDS[n], .66, 1.5, '💳', priceLabel(n, held.set), rent(s, n, held));
        else if (held.shop === s) push(s.keys[held.i], FIRST + PITCH * held.i, OUT, 1.3, '↩️', L('도로 걸어 두기'), hangUp(s)); return;
      }
      if (on && abs(a - COUNTER) < 1) return push(s.counter, COUNTER, .66, 1.6, '🧺', L('한복 돌려주기'), giveBack(s));
      const best = hangerAt(a, b, sex());
      if (best >= 0) push(s.keys[best], FIRST + PITCH * best, OUT, 1.6, best > 4 ? '🎩' : '👗', L('{name} 꺼내기').replace('{name}', L(R.SETS[best].name)), take(s, best));
    },
    step(dt) {
      const g = G(), P = g.st?.pos; if (!P) return;
      if (held) { carryStep(); if (away > 14 && !busy) putBack('한복을 가게에 도로 걸어 두었어요'); }
      const A = staff?.A; if (A) { const dx = P.x - A.x, dz = P.z - A.z, d = hypot(dx, dz), to = d < 6 ? atan2(dx, dz) : staff.shop.yaw, w = atan2(sin(to - A.yaw), cos(to - A.yaw)); A.yaw += max(-2 * dt, min(2 * dt, w)); A.step(dt); if (A.el) talk?.bubble(A, dt); if (!staff.hi && d < 3.6 && !wearing()) { staff.hi = true; greet('어서 오세요! 마음에 드는 한복을 꺼내 보세요.', 'greet_bow'); } }
      if ((tick += dt) < .5) return; tick = 0; const h = K.hour(), open = R.isOpen(h); glow.value = h > 17.2 || h < 7.4 ? open ? 1 : .35 : 0;
      away = 1e9; for (const s of shops) { const d = hypot(s.x - P.x, s.z - P.z); if (d < away) { away = d; close = s; } if (s.mesh) { s.mesh.visible = d < FAR; tidy(s, open); } else if (d < FAR && !s.wait && !shops.some(q => q.wait) && g.streamer?.collider?.roadReady?.(s.x, s.z, 12) !== false) build(s).catch(e => { console.warn('[hanbok]', e); }); }
      if (close.mesh) attend(close, away);
      if (held && (!close.open || !held.owner() || held.set.sex !== sex())) putBack();
      const on = wearing(); if (!on && was) { R.settle(K.kept, current()); K.say('빌린 시간이 끝나 한복을 돌려주었어요'); } was = on?.id || null;
      if (on && !told && K.kept.on - Date.now() < 6e5) { told = true; K.say('한복을 돌려줄 시간이 10분 남았어요'); }
    },
    dispose() {
      dead = true; if (held) { G().hands?.carry(null); held = null; } if (staff) { staff.gone = true; staff.A?.el?.remove(); staff = null; }
      for (const s of shops) if (s.open) G().streamer?.collider?.removeExtra(s.walls); K.clear(); tex?.dispose();
    },
  };
}
