// Upstairs: a seat at a table with the fish from below, chopsticks, soup. And the electronic board of the auction, which is drawn with the
// same small second mesh (../../visit/market-table.js hand), there only while something in it moves.
import * as M from './plan.js';
import { hand, takeSeat, chopsticks, cue, won, smooth } from '../../visit/market-table.js';
import { visitor } from '../../lib/visitor.js';
const { sin, cos, PI, hypot, abs, floor } = Math, TOP = .745, SEAT = .46;
const TASTE = { flat: '살이 단단하고 담백해요. 지느러미살은 고소해요', rock: '쫄깃해서 오래 씹을수록 달아요', bream: '껍질째 살짝 데친 살이 달고 쫀득해요', yellow: '겨울 방어라 기름이 올라 입에서 녹아요', sea: '여름 농어는 깔끔하고 향이 좋아요', crab: '다리살이 꽉 차서 짭짤하고 달아요', mix: '광어와 우럭을 조금씩, 골고루 맛있어요' };

function material(K, tex) {
  const m = new K.THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: 0, envMapIntensity: .5, map: tex, side: K.THREE.DoubleSide });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=-.5){vec3 tx=texture2D(map,vMapUv).rgb;diffuseColor.rgb*=tx*tx*(tx*.31+.69);}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.42;'); };
  m.customProgramCacheKey = () => 'market-noryangjin-hand'; return m;
}

export function createMeal(K, F, V, folk) {
  const { L } = K, mat = material(K, V.pictures()), H = hand(K, mat, 5000), chop = chopsticks(H), C = V.cells, T3 = K.THREE; let seat = null, S = null, dead = false;
  const uv = k => ({ uv: C[k] }), CUT = [.26, .84], cut = i => [CUT[0] + (CUT[1] - CUT[0]) * i / M.BITES, CUT[0] + (CUT[1] - CUT[0]) * (i + 1) / M.BITES];
  const lay = (T, k, w, d, a = 0, b = 1) => { const u = C[k]; T.add(new T3.PlaneGeometry(w * (b - a), d), 0xffffff, ((a + b) / 2 - .5) * w, .004, 0, { rx: -PI / 2, uv: [u[0] + (u[2] - u[0]) * a, u[1], u[0] + (u[2] - u[0]) * b, u[3]] }); }, flat = (...q) => H.shape(T => lay(T, ...q));
  const shapes = () => S ||= {
    // the plate is a picture in strips: where a strip is eaten, the one of the bare plate shows
    ...Object.fromEntries(['sashimi', 'bare'].map(k => [k, Array.from({ length: M.BITES }, (_, i) => flat(k, .56, .28, ...cut(i)))])), ends: H.shape(T => { for (const [a, b] of [[0, CUT[0]], [CUT[1], 1]]) lay(T, 'sashimi', .56, .28, a, b); }), sides: flat('sides', .42, .21), steamed: flat('steamed', .44, .33),
    slice: H.shape(T => T.add(new T3.BoxGeometry(.05, .008, .026), 0xffffff, 0, .006, 0, uv('slice'))), leg: H.shape(T => T.add(new T3.CylinderGeometry(.012, .016, .15, 6), 0xd2522c, 0, .015, 0, { rz: PI / 2 }).box(0xf4e6dc, .07, .006, 0, .03, .016, .016)),
    dip: H.shape(T => T.ring(0x2b2b2d, 0, 0, 0, .034, .045, .02, 10).disc(0xb3200f, 0, .014, 0, .041, 10)), side: H.shape(T => T.ring(0xe9e9e4, 0, 0, 0, .04, .06, .02, 10)), squirt: H.shape(T => T.disc(0xffffff, 0, .018, 0, .05, 8, uv('squirt'))),
    pot: H.shape(T => T.ring(0x9aa0a4, 0, 0, 0, .12, .135, .075, 18).disc(0xffffff, 0, .068, 0, .133, 18, uv('soup'))), stove: H.shape(T => T.box(0x3b3f43, 0, 0, 0, .26, .055, .24)), bottle: H.shape(T => T.ring(0x3f8a52, 0, 0, 0, .028, .028, .14, 8).ring(0x3f8a52, 0, .14, 0, .028, .012, .05, 8)), cup: H.shape(T => T.ring(0xdfeef2, 0, 0, 0, .017, .023, .045, 8)),
  };
  // ---- which table is meant: a free seat close to the player
  const roomAt = p => M.ROOMS.find(r => p.x > r.x0 - .5 && p.x < r.x1 + .5 && p.z > r.z0 - .9 && p.z < r.z1 + .9 && p.y > M.F2 - .5);
  // Diners are only drawn near the upstairs visitor. Their tables
  // remain occupied before the first refresh and while choosing a menu.
  function free(p, r) {
    let best = null, d = 4;
    for (const t of M.TABLES) {
      if (t.room !== r.i || M.PARTIES.includes(t)) continue;
      for (const [a, b] of M.SEATS) {
        const e = hypot(t.x + a - p.x, t.z + b - p.z);
        if (e < d) { d = e; best = { t, a, b }; }
      }
    }
    return best;
  }
  const dishes = bag => bag ? M.FISH[bag.k].steam ? [['쪄서 상차림', M.TABLE_FEE + M.STEAM_FEE, 0]] : [['회와 상차림', M.TABLE_FEE, 0], ['회와 상차림, 매운탕까지', M.TABLE_FEE + M.SOUP_FEE, 1]] : [];
  function order(p) {
    const r = roomAt(p), q = r && free(p, r); if (!q) return K.say('빈자리가 없어요. 옆 식당을 보세요'); const bag = K.kept.bag, old = bag && Date.now() - bag.at > M.KEEP_HOURS * 36e5; if (old) { delete K.kept.bag; K.save(); }
    const B = old ? null : bag, sub = B ? [L('{name} {kg} kg을 가져왔어요.', { name: L(M.FISH[B.k].name), kg: B.kg }), L('상차림은 한 사람에 {n}원, 쌈 채소와 양념, 밑반찬이 나와요.', { n: won(M.TABLE_FEE) })] : [L('1층에서 활어를 골라 오면 상을 차려 줘요. 그냥 앉아서 모둠회를 시켜도 돼요.')];
    const current = visitor(K);
    const menu = B ? dishes(B) : [['모둠회 한 접시', 40000, 0]];
    K.G().interact?.show?.(L(r.name), sub, menu.map(([name, price, soup]) => [L(name), price, () => {
      if (!current() || (K.kept.bag || null) !== (B || null)) return;
      sit(q, r, price, { k: B?.k ?? 'mix', gift: B?.gift, soup });
    }]));
  }
  function sit(q, r, price, m) {
    if (dead || seat || !K.onFoot() || !M.isOpen('eat', K.hour())) return;
    const p = F.here(), bag = K.kept.bag, current = visitor(K);
    if (roomAt(p) !== r || hypot(q.t.x + q.a - p.x, q.t.z + q.b - p.z) >= 4 ||
        q.t.room !== r.i || M.PARTIES.includes(q.t)) return;
    const w = F.world(q.t.x + q.a, q.t.y, q.t.z + q.b), yaw = (q.a < 0 ? PI / 2 : -PI / 2) + F.RY;
    const c = takeSeat({ x: w[0], y: w[1], z: w[2], yaw, h: SEAT, table: TOP }, {
      back: .5,
      up() {
        chop.reset();
        if (seat?.came && seat.left + seat.soup > 0 && current()) K.say('남은 음식은 두고 일어났어요');
        seat = null;
      },
    });
    if (!c) return;
    const s = seat = { c, q, r, m, price, bag, current, t: 0, came: false, left: M.BITES,
      soup: m.soup ? M.SPOONS : 0, yaw, in: q.a * q.b > 0 ? 1 : -1 };
    s.cook = folk.men.by('cook-' + r.i);
    folk.busy(s.cook, 'serve');
    folk.say(s.cook, '금방 차려 드릴게요!');
  }
  // Walking up to the chair and waiting in the kitchen are cancellable.
  // Charge only at service, with the original order still on this table.
  async function serve(s) {
    s.serving = true;
    const valid = () => !dead && seat === s && s.current() && s.c.on &&
      K.G().st.seat === s.c && K.kept.bag === s.bag;
    if (!await K.pay(s.price, valid)) {
      if (valid()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(s.price) });
      s.c.end();
      return;
    }
    if (s.bag) { delete K.kept.bag; K.save(); }
    s.came = true;
    cue('card_pay', .45);
    K.say('젓가락으로 한 점씩 드세요. 움직이면 일어나요');
  }
  /** a place on the table: a to the right of the eater, b away from them */
  const on = (s, a, b, y = 0) => { const n = sin(s.yaw), k = cos(s.yaw), P = s.spot ||= F.world(s.q.t.x + s.q.a, s.q.t.y, s.q.t.z + s.q.b); return [P[0] - k * a + n * b, P[1] + TOP + y, P[2] + n * a + k * b]; };
  const PLATE = .58, slot = (i, crab) => crab ? [i % 2 ? .13 : -.13, PLATE - .07 + (i >> 1) * .045] : [((cut(i)[0] + cut(i)[1]) / 2 - .5) * .56, PLATE - .03 + .03 * (i % 3)];
  function bite() {
    const s = seat; if (!s?.came || chop.busy || !s.c.on) return; const S2 = shapes();
    if (s.left > 0) { const i = s.left - 1, [a, b] = slot(i, s.m.k === 'crab'); if (chop.bite(on(s, a, b, .02), on(s, .2, .42, .02), s.m.k === 'crab' ? S2.leg : S2.slice, eaten, s.m.k === 'crab' ? .6 : 1)) s.left--; }
    else if (s.soup > 0 && chop.bite(on(s, s.in * .36, .78, .1), null, null, eaten)) s.soup--;
  }
  function eaten() { const s = seat; cue('puddle', .1, undefined, undefined, { rate: 1.9 }); if (!s || s.left + s.soup > 0 || s.done) return; s.done = true; const k = K.kept, first = !(k.ate ||= {})[s.m.k]; k.ate[s.m.k] = (k.ate[s.m.k] || 0) + 1; K.save(); K.reward(first ? 40 : 12); K.say(TASTE[s.m.k]); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'eat', icon: '🍣' } })); folk.say(s.cook, '맛있게 드셨어요? 또 오세요!'); }
  // ---- drawing
  function meals(s, dt) {
    if (!s.current() || K.G().st.seat !== s.c) return s.c.end();
    if (!s.c.on) return;
    const S2 = shapes(), P = s.c.job;
    if (s.came || s.t < 2.2) s.t += dt;
    if (!s.serving && s.t >= 2.2) void serve(s);
    const y = s.yaw, put = (p, a, b, h = 0, o = 0, k = 1) => { const w = on(s, a, b, h); H.put(p, w[0], w[1], w[2], y + o, 0, 0, k); }; const e = s.in; put(S2.dip, .2, .385); put(S2.sides, e * .5, .56); put(S2.bottle, -e * .29, .84); put(S2.cup, -e * .2, .8);
    if (s.came) { const u = smooth((s.t - 2.2) / .5), lift = .12 * (1 - u); if (s.m.k === 'crab') { put(S2.steamed, 0, PLATE, lift); for (let i = 0; i < s.left; i++) { const [a, b] = slot(i, true); put(S2.leg, a, b, lift, i % 2 ? .3 : PI - .3, .8); } } else { put(S2.ends, 0, PLATE, lift); for (let i = 0; i < M.BITES; i++) put((i < s.left ? S2.sashimi : S2.bare)[i], 0, PLATE, lift); } if (s.m.gift) { put(S2.side, -e * .36, .62); put(S2.squirt, -e * .36, .62); } if (s.m.soup) { put(S2.stove, e * .42, .84); put(S2.pot, e * .42, .84, .055); } }
    if (s.came && !s.done || chop.busy) { const r = on(s, .02, .46, .12); chop.step(dt, P, r); chop.draw(P); } else { P.do = 'table'; P.at = null; }
  }
  const digit = {}; const led = (c, k) => digit[c + k] ||= H.shape(T => T.add(new T3.PlaneGeometry(.3, .46), k, 0, 0, 0, uv('d' + c))); let pics = {};
  const PICS = { 고등어: 'mackerel', 갈치: 'hairtail', 오징어: 'squid', 참조기: 'croaker', 소라: 'conch', 바지락: 'clam', 전복: 'abalone', 가리비: 'scallop', 민어: 'croaker', 삼치: 'mackerel', 병어: 'bream', 대게: 'kingcrab', 광어: 'flattop', 참돔: 'bream', 방어: 'sidebig', 우럭: 'rocktop' };
  function board(sale, l) {
    const x = M.siteOf(sale), y = 4.85, z = 16.07, yaw = PI + F.RY, put = (p, a, h) => { const w = F.world(x - a, y + h, z); H.put(p, w[0], w[1], w[2], yaw); };
    const n = PICS[l.name], pic = pics[n] ||= H.shape(T => T.add(new T3.PlaneGeometry(1.2, .8), 0xffffff, 0, 0, 0, uv(n))); put(pic, -1.8, .25);
    const say = (s, a, h, k) => [...String(s)].forEach((c, i) => put(led(c, k), a + i * .3, h)); say(String(l.sold ? l.won : Math.round(l.won * (.72 + .28 * l.k / M.CALL) / 100) * 100).padStart(6, ' ').replace(/ /g, ''), -.6, .3, l.sold ? 0xff4a30 : 0xffc23a); if (l.sold) say(l.cap, -.6, -.32, 0x5aff7a); say(l.n % 1000, 1.4, -.32, 0xcfd8dc);
  }
  return {
    get seat() { return seat; }, order, bite, hand: H, sit,
    /** true: nothing else is offered now */
    near(out, x, z, p) {
      const add = (icon, label, run) => out.push({ kind: 'visit', s: 'noryangjin-table', x, z, d: 0, r: 1, low: -1, icon, label: L(label), run });
      if (seat) { if (seat.c.on && seat.came && !chop.busy && !seat.done) add(seat.left ? '🥢' : '🥄', seat.left ? '초장에 찍어 한 점' : '매운탕 한 술', bite); return true; }
      if (p.y < M.F2 - .6 || !K.onFoot()) return false; const r = roomAt(p); if (!r) return false; if (!M.isOpen('eat', K.hour())) add('🌙', '식당은 9시부터 23시까지', () => K.say('지금은 불을 껐어요. 아침 9시에 다시 열어요')); else add('🍽️', K.kept.bag ? '상 차려 먹기' : '자리에 앉기', () => order(here())); return true;
      function here() { return F.here(); }
    },
    step(dt, p, sale, l) {
      if (mat.map !== V.pictures()) mat.map = V.pictures(); // the pictures come a little later
      const show = sale && l && p.y < M.C1 && p.x < 34 && abs(p.x - (M.siteOf(sale))) < 60; if (!seat && !show) { if (H.triangles) { H.begin(0, 0, 0); H.end(); } return; }
      const P = K.G().st.pos; H.begin(P.x, P.y, P.z); if (seat) meals(seat, dt); if (show) board(sale, l); H.end();
    },
    dispose() { dead = true; seat?.c.end(); seat = null; pics = {}; mat.dispose(); },
  };
}
