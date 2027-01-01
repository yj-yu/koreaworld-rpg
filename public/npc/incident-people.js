// More of what goes wrong in a street, played like incident-scenes.js and joined to it: somebody drunk asleep by the wall, a child who has lost their
// parent, an old person who no longer knows the way home, a bad fall, and somebody who runs out of a shop without paying.
// When, how often, and what the police do: traffic-ext/incidents.js. Every scene leaves an object in s.F: { a, x, z, y, called, coming, law, say, led, lead }.
// How long people wait, who helps and what they say are estimates.
import { free } from './street-scenes.js';

const { sin, cos, hypot, min, max, PI } = Math;
export const WAIT = { drunk: 100, elder: 100, shop: 90 };          // s they stay when the police are on the way
export const LINES = {
  drunk: ['어우... 세상이 도네...', '딱 한 잔만 더 하자니까...'], woke: '어... 여기가 어디예요?', sorry: '아이고, 죄송합니다. 깜빡 잠들었네요.', shaken: '으음... 5분만...',
  child: ['엄마... 어디 있어?', '아빠... 어디 있어?'], cry: '으앙! 무서워요!', kind: ['괜찮아, 울지 마. 같이 찾아보자.', '엄마 아빠 금방 오실 거야.'], alone: '엄마가 없어졌어요...', childCall: '112죠? 길 잃은 아이가 있어요.', childStay: '경찰관이 금방 와서 찾아 줄 거야.', mom: '엄마랑 왔는데 놓쳤어요.', ok: '네...', found: '한참 찾았잖아! 괜찮아?', thanks: '정말 감사합니다. 큰일 날 뻔했어요.', welcome: '아니에요, 다행이에요.',
  elder: ['여기가 어디지...', '집이 이쪽이었는데...'], ask: '어르신, 어디 찾으세요?', lost: '집에 가야 하는데 길을 모르겠어요.', elderCall: '112죠? 길 잃은 어르신이 계세요.', stay: '경찰관이 금방 온대요. 같이 기다려요.', name: '이름은 아는데 주소가 가물가물해.', ride: '아이고, 고마워요.',
  slip: ['어어!', '악!'],
  clerk: '저기요! 계산 안 하셨잖아요!', shopCall: '112죠? 계산도 안 하고 달아났어요!', took: '돈도 안 내고 그냥 뛰어나갔어요.', shopWay: '저쪽으로 뛰어갔어요.', shopThanks: '네, 영상 바로 드릴게요.',
};

export const peopleScenes = t => {
  const { put, stay, face, act, say, there, clear, open, others, toward, dist, ageOf, roll, pick, o } = t, rand = t.rand;
  const within = (a, l, h) => ageOf(a) >= l && ageOf(a) <= h, hands = a => !a.carry && !a.soloCanopy && !a.sharedCanopy && !a.liftGrip && !a.passGrip;
  // in front of somebody, a step away
  const before = (a, b, d = .95) => { const u = toward(a, b); return [a.x + sin(u) * d, a.z + cos(u) * d, u + PI]; };
  // Officers are here: they say who speaks (F.say) and may lead somebody to the car (F.led, F.lead). Until F.law is 'end'
  const law = (s, F, who = F.a) => Object.assign(() => {
    const m = F.cop?.[0], at = F.lead, st = who.st;
    if (F.led === who && at && st) { st.x = at.x; st.z = at.z; st.v = 1.1; }
    else if (m && !F.asleep) face(who, toward(who, m), m);
    if (F.say) { const [q, line, move] = F.say; F.say = null; if (s.cast.includes(q)) { if (line) say(q, line); if (move && !F.asleep) act(q, move); } }
    return F.law === 'end';
  }, { long: 120 });
  const taken = (s, F, who = F.a) => {
    if (F.led !== who || !F.rides) return;
    // Remember the direction of departure. The original walker can
    // disappear from the PC view as soon as they enter the patrol car.
    if (F.h?.st?.peer === who) face(F.h, toward(F.h, who));
    who.act = null; t.drop(s, who); who.ab = 1;
  };
  // Until the police are here, or nobody has rung them, or it takes too long
  const police = (F, wait, idle, each) => { let next = t.T + 3; return Object.assign(() => { if (F.law) return true; if (each && t.T > next) { next = t.T + roll(4, 7); each(); } if (F.coming) F.called ??= t.T; return t.T > (F.coming ? F.called + wait : F.from + idle); }, { long: wait + idle + 30 }); };

  // no bicycle rack, planter or bench in the way (the pavement check knows only the edges)
  const bare = (...L) => { const C = globalThis.__game?.streamer?.collider; return !C?.hits || L.every(p => !C.hits({ x: p.x, z: p.z }, .55)); };
  const parent = (a, all) => a.npc.guardianUuid ? all.find(b => b.npc?.uuid === a.npc.guardianUuid) : null;
  const bothFree = a => t.empty(a) && !a.hH && !a.trl && !a.smk && !a._dog;
  const canHelp = b => !b.act?.hold && !b.hH && t.hand(b);
  const helper = (all, a, g) => all.filter(b => b !== g && b !== a && within(b, 22, 70) && canHelp(b) && dist(a, b) > 1.5 && dist(a, b) < 22 && free(b, t.T)).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 5).find(b => clear(b, a.x, a.z));
  // A helper can still be on their own route when the call comes.
  // Do not turn back a walker who has started crossing or changed jobs.
  function watch(s, F) {
    // An officer can take one person away before the helper's farewell.
    // Keep the remaining roles by actor, independent of their array index.
    const first = new Map();
    for (const a of s.cast) first.set(a, { npc: a.npc, act: a.act });
    s.poses = new Map();
    s.valid = () => {
      for (const a of s.cast) {
        const start = first.get(a);
        if (a.npc !== start.npc) return false;
        if (!F.law && (a.xg || a._crossWalk || a.sit || a.kdT > 0 || !a.st && a.act && a.act !== start.act)) return false;
      }
      return !F.g || F.a.npc.guardianUuid === F.g.npc.uuid;
    };
  }
  // If the parent is between helper and child, stop at the parent's
  // side and point out the child. Leave a clear lane for the return.
  function* beside(s, a, h, g) {
    const u = toward(a, h), d = s.kind === 'elder' ? 1.05 : .95;
    const v = g ? toward(a, g) : u, side = sin(u - v) < 0 ? -1 : 1;
    const alert = g && cos(u - v) * dist(a, h) > dist(a, g) && Math.abs(sin(u - v)) * dist(a, g) < 1.1;
    if (alert) {
      const x = g.x + cos(v) * 1.1 * side, z = g.z - sin(v) * 1.1 * side;
      if (!open(x, z, s.cast, .55) || !clear(h, x, z)) return yield () => null;
      put(s, h, x, z, toward({ x, z }, a), 1.9);
      yield t.near(h, .055);
      face(g, toward(g, h), h); yield .64;
      act(h, 'point', { side: t.hand(h) }); yield 1.3;
      face(g, toward(g, a), a); yield .8; h.act = null;
    }
    for (const offset of [0, .85, -.85]) {
      let w = u + offset;
      if (g && cos(w - v) > .4) w = v + (sin(w - v) < 0 ? -1.2 : 1.2);
      if (alert && sin(w - v) * side <= 0) continue;
      const x = a.x + d * sin(w), z = a.z + d * cos(w);
      if (open(x, z, s.cast, .55) && clear(h, x, z)) {
        put(s, h, x, z, w + PI, s.kind === 'elder' ? 1.5 : 1.9, a);
        if (!alert) yield t.near(h, .055);
        return alert;
      }
    }
    yield () => null;
  }
  // The nearest wall beside a way: where somebody can lie along it, out of the way of the others
  function wallside(a, cast) {
    if (o.stairs?.(a.x, a.z)) return null;
    for (const q of [1, -1]) for (let r = .8; r <= 6; r += .4) {
      const u = a.yaw + q * PI / 2, x = a.x + sin(u) * r, z = a.z + cos(u) * r; if (!o.wall(x, z)) continue;
      for (const off of [.95, 1.4, 2, 2.8]) {          // the pavement often ends a little before the wall
        const k = max(0, r - off), X = a.x + sin(u) * k, Z = a.z + cos(u) * k, yaw = a.yaw, hx = X - sin(yaw) * 1.7, hz = Z - cos(yaw) * 1.7;
        if (clear(a, X, Z) && clear({ x: X, z: Z, y: a.y }, hx, hz) && !o.wall(hx, hz) && open(X, Z, cast) && open(hx, hz, cast) && bare({ x: X, z: Z }, { x: (X + hx) / 2, z: (Z + hz) / 2 }, { x: hx, z: hz })) return { X, Z, yaw }; if (!k) break;
      }
      break;
    }
    return null;
  }

  return {
    // Too much to drink: down by a wall, asleep. Somebody rings 112, the officers wake them and take them home
    drunk: {
      loud: true,
      cast(a) { const at = within(a, 23, 66) && wallside(a, [a]); return at ? { cast: [a], ...at } : null; },
      far(bring, all, one) { const q = one(a => within(a, 23, 66), p => wallside(p, [])); return q && { cast: [q.who], ...q.at }; },
      *play(s, [a], { X, Z, yaw }) {
        const F = s.F = { drunk: true, lines: LINES, a, x: X, z: Z, y: a.y, law: '', say: null }, arg = { k: 0 }; s.undo = () => { F.over = true; a.drunk = 0; };
        put(s, a, X, Z, yaw, .8); a.drunk = 1; say(a, pick(LINES.drunk)); yield there(s); a.drunk = 0; a.act = { name: 'lean_knees', hold: true }; yield roll(2, 3.5);
        a.act = { name: 'knocked_down', hold: true, two: true, arg }; let k = 0; const lie = (to, v) => () => { k += Math.sign(to - k) * min(Math.abs(to - k), v * t.D); arg.k = k * k * (3 - 2 * k); return k === to; };
        yield lie(1, .5); F.asleep = true; F.from = t.T; F.down = true;
        yield police(F, WAIT.drunk, 45);
        if (F.law) yield Object.assign(() => { if (F.say) { const [q, line] = F.say; F.say = null; if (line) say(q, line); } return F.wake || F.law === 'end'; }, { long: 60 });
        F.asleep = false; yield lie(0, .4); a.act = null; stay(s, a); yield .4; act(a, 'neck');
        if (!F.law) { yield 1.6; a.drunk = 1; t.go(s, a); yield roll(6, 9); return; }          // nobody came: up again, and on their unsteady way
        F.up = true; yield law(s, F); taken(s, F);
      },
    },
    // A child looks at something, and the parent has walked on. Somebody stops and stays with them until the parent comes running back, or the police
    child: {
      loud: true, kids: 2,
      // With the parent about, the parent has only walked on. A child alone in the crowd has nobody near: then it is the police who find them
      cast(a, L, all) {
        if (!within(a, 4, 9) || a.act?.hold || o.stairs?.(a.x, a.z)) return null; const g = parent(a, all);
        if (g && (g.ab || g.st || g.sit || g.act?.hold || g.xg || g._crossWalk || g.wt > 0 || g.talkT > 0 || g.strl || g.kdT > 0 || dist(a, g) > 4)) return null;
        const h = helper(all, a, g); return h ? { cast: g ? [a, h, g] : [a, h] } : null;
      },
      far(bring, all) { const two = bring(a => within(a, 4, 9) && !parent(a, all), 6, b => within(b, 22, 70) && hands(b), bare, a => ageOf(a) > 9 ? t.idle(a) : !(a.st || a.ab || a.xg || a._crossWalk || a.kdT > 0 || a.wt > 99)); return two && !o.stairs?.(two[0].x, two[0].z) ? { cast: two } : null; },
      *play(s, [a, h, g]) {
        const F = s.F = { child: true, lines: LINES, a, h, g, x: a.x, z: a.z, y: a.y, law: '', say: null };
        const guardian = g?.npc;
        s.undo = () => { F.over = true; if (g && (g.npc === guardian || g.st && s.held.get(g) === g.st)) g._rush = false; };
        watch(s, F); stay(s, a); act(a, 'point'); s.held.set(h, null);
        if (g) {
          s.held.set(g, null);
          // An escort slows down to wait for a lagging child at six metres.
          yield Object.assign(() => dist(a, g) > 8.5 || g._kidLag > 5 && dist(a, g) > 5, { long: 16 });
          F.alone = dist(a, g); stay(s, g); act(g, 'look');
        } else yield 2;
        act(a, 'look'); say(a, LINES.child[g && o.male?.(g) ? 1 : 0]); yield 1.8; face(a, a.yaw + PI * .8); act(a, 'tears'); yield 1.4; say(a, LINES.cry);
        const alert = yield* beside(s, a, h, g);
        if (!alert) {
          face(a, toward(a, h), h); yield .66;
          if (bothFree(h)) h.act = { name: 'lean_knees', hold: true, two: true };
          else act(h, 'nod');
          say(h, LINES.kind[0]); act(a, 'tears'); yield 3;
        }
        if (!g) {
          act(a, 'shake_head'); say(a, LINES.alone); yield 2.8; h.act = { name: 'call', hold: true, side: t.hand(h) }; say(h, LINES.childCall, 4); yield 5; h.act = null; F.called = F.from = t.T; act(h, 'talk_hand'); say(h, LINES.childStay);
          s.poses = null; yield police(F, WAIT.elder, 16, () => { act(a, pick(['tears', 'look'])); act(h, pick(['look', 'nod'])); }); if (F.law) { yield law(s, F); taken(s, F); } act(h, 'wave_small'); yield 1.6; return;
        }
        if (!alert) { act(a, 'tears'); say(h, LINES.kind[1]); yield 2.6; h.act = null; act(h, 'look'); }
        face(g, toward(g, a), a); act(g, 'surprise'); yield .9;
        const [x, z, yaw] = before(a, g, .8);
        if (!open(x, z, s.cast, .55) || !clear(g, x, z) || dist(h, { x, z }) < .68) return;
        g._rush = true; put(s, g, x, z, yaw, 3.4, a);
        yield () => dist(a, g) < 1.8;
        face(a, toward(a, g), g); a.act = null;
        yield t.near(g, .055); g._rush = false; yield .5;
        say(g, LINES.found);
        if (bothFree(g)) g.act = { name: 'reassure', hold: true, two: true };
        else act(g, 'nod');
        yield 1.1; act(a, 'nod'); yield 1.9; g.act = null; F.found = true; yield .45;
        if (alert) yield t.near(h, .055);
        face(g, toward(g, h), h); face(h, toward(h, g), g); yield .65;
        act(g, 'bow'); say(g, LINES.thanks); yield 1.7;
        act(h, 'wave_small'); say(h, LINES.welcome); yield 2;
      },
    },
    // Somebody very old who does not know the way home any more. A passer-by asks, rings 112 and stays; the officers drive them home
    elder: {
      loud: true,
      cast(a, L) { if (ageOf(a) < 72 || a.act?.hold || o.stairs?.(a.x, a.z)) return null; const h = others(a, L, 1, 14, b => within(b, 19, 66) && canHelp(b)).find(b => clear(b, a.x, a.z)); return h ? { cast: [a, h] } : null; },
      far(bring) { const two = bring(a => ageOf(a) >= 72, 5, b => within(b, 19, 66) && hands(b), bare); return two && !o.stairs?.(two[0].x, two[0].z) ? { cast: two } : null; },
      *play(s, [a, h]) {
        const F = s.F = { elder: true, lines: LINES, a, h, x: a.x, z: a.z, y: a.y, law: '', say: null }; s.undo = () => { F.over = true; }; watch(s, F); s.held.set(h, null);
        stay(s, a); act(a, 'look'); say(a, LINES.elder[0]); yield 2.6; face(a, a.yaw + 2); act(a, 'think'); yield 2.4; say(a, LINES.elder[1]); face(a, a.yaw + 1.8); act(a, 'look'); yield 1.6;
        yield* beside(s, a, h); face(a, toward(a, h), h); yield .66; act(h, 'bow'); say(h, LINES.ask); yield 2.6; act(a, 'shake_head'); say(a, LINES.lost); yield 3;
        h.act = { name: 'call', hold: true, side: t.hand(h) }; say(h, LINES.elderCall, 4); yield 5; h.act = null; F.called = F.from = t.T; act(h, 'talk_hand'); say(h, LINES.stay);
        s.poses = null; yield police(F, WAIT.elder, 16, () => { act(pick([a, h]), pick(['nod', 'look', 'talk_hand'])); });
        if (F.law) { yield law(s, F); taken(s, F); }
        act(h, 'bow'); yield 1.6;
      },
    },
    // A foot slips, on ice or a wet slab most of all, and an old hip does not take it
    slip: {
      loud: true,
      cast: a => ageOf(a) >= 58 && rand() < (ageOf(a) - 48) / 25 && open(a.x, a.z, [a], .5) && !o.stairs?.(a.x, a.z) ? { cast: [a] } : null,
      far(bring, all, one) { const q = one(a => ageOf(a) >= 62, p => !o.stairs?.(p.x, p.z) && bare(p)); return q && { cast: [q.who] }; },
      *play(s, [a]) {
        const F = s.F = { slip: true, a, down: false, x: a.x, z: a.z, y: a.y }; s.held.set(a, null); yield roll(.4, 1); act(a, 'surprise'); say(a, pick(LINES.slip), 1.5); yield .18;
        a.act = null; if (!o.faint?.(a, 'slip')) return; F.down = true; o.street?.post('hit', a.x, a.z, { y: a.y, power: .8, who: a }); t.drop(s, a);
      },
    },
    // Out of a shop at a run, and whoever works there after them
    theft: {
      loud: true,
      cast: () => null,
      far() { const d = t.shop?.find(); if (!d) return null; const two = t.shop.inside(d, a => within(a, 15, 50) && hands(a), b => within(b, 19, 62) && hands(b)); return two && { cast: two, d }; },
      *play(s, [b, a], { d }) {
        const F = s.F = { theft: true, lines: LINES, a, b, x: d.way.x, z: d.way.z, y: d.y, law: '', say: null }; s.undo = () => { t.shop.let(); F.over = true; b._rush = false; if (a.ab === 1 && !F.back) a.ab = 0; };
        b._rush = true; s.held.set(a, null); yield* t.shop.out(s, b, d, 2.6); b.act = { name: 'bag', need: 'handbag', hold: true, side: 'R' }; F.gone = true;
        const u = F.u = b._u ?? b.yaw; let way = null; for (const q of [0, .4, -.4, .8, -.8, PI, PI - .4, PI + .4]) { const x = b.x + sin(u + q) * 10, z = b.z + cos(u + q) * 10; if (clear(b, x, z)) { way = [x, z, u + q]; break; } }
        if (way) put(s, b, ...way, 4.5); a.ab = 0; yield* t.shop.out(s, a, d, 2.2); t.shop.let(); say(a, LINES.clerk, 3); o.street?.post('shock', a.x, a.z, { y: a.y, power: .7, who: 'theft' });
        face(a, toward(a, b), b); act(a, 'point'); if (way) { const r = min(4, dist(a, b) * .5), v = toward(a, b), x = a.x + sin(v) * r, z = a.z + cos(v) * r; if (clear(a, x, z)) { put(s, a, x, z, v, 3, b); yield Object.assign(t.near(a, .4), { long: 5 }); } yield Object.assign(t.near(b, 1.5), { long: 6 }); }
        b.act = null; t.drop(s, b); yield .8; F.x = a.x; F.z = a.z; stay(s, a); a.act = { name: 'call', hold: true }; say(a, LINES.shopCall, 4); yield 5; a.act = null; b._rush = false; F.called = F.from = t.T;
        yield police(F, WAIT.shop, 10, () => act(a, pick(['hips', 'look', 'shake_head']))); if (F.law) { yield law(s, F); act(a, 'bow'); yield 1.5; }
        if (!t.shop.free || !d.front || !clear(a, d.front.x, d.front.z)) return; F.back = true; yield* t.shop.back(s, a, d);          // behind the counter again
      },
    },
  };
};
