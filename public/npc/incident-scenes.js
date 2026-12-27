// What goes wrong in a street now and then: two people come to blows, a bag is snatched, somebody collapses. The people walk past anyway
// and play it through street-scenes.js. When and how often, the call to 112 and the police are in traffic-ext/incidents.js.
// Every scene leaves an object for that file in s.F.
// How long a quarrel lasts, how often a fist lands and who gives in are estimates.
import { LAND, LENGTH } from '../people/fight-moves.js';
import { peopleScenes } from './incident-people.js';

const { sin, cos, hypot, min, max, PI } = Math;
const GUARD = { name: 'guard', hold: true, two: true, side: 'R', arg: { k: 0 }, fight: true };
export const BRAWL = { part: 4, long: 38, land: .58, harm: [5, 9], enough: 45, mean: .15, women: .25, wait: 75 };  // s with somebody between them, s of blows at most, share that lands, health per blow, health where they give in, share of quarrels where one does not stop even then, share of quarrels with a woman in them, s they stay when the police are on the way
export const LINES = {
  row: [['아니, 왜 치고 지나가요?', '그쪽이 와서 부딪쳤잖아요!'], ['지금 뭐라고 했어요?', '왜요, 틀린 말 했어요?'], ['언제 봤다고 반말이에요?', '먼저 반말한 게 누군데요!']],
  start: ['이 사람이 진짜!', '그래, 한번 해봐!'], stop: ['그만, 그만합시다!', '알았어요, 그만해요!'], after: ['먼저 때린 건 저쪽이에요!', '다들 보셨죠? 저 맞은 거!'], leave: ['됐어요, 갑시다.', '에이, 재수가 없으려니까.'],
  told: ['저 사람이 먼저 밀쳤어요.', '아니에요, 저도 맞았다고요!'], sorry: ['네... 죄송합니다.', '네, 그냥 갈게요.'], down: '어... 이봐요, 괜찮아요?',
  faint: ['어... 왜 이렇게 어지럽지...', '가슴이... 답답해...', '잠깐만... 눈앞이...'],
  thief: '도둑이야! 내 가방!', call: '112죠? 방금 가방을 뺏겼어요!', which: '저쪽으로 뛰어갔어요!', thanks: '네, 꼭 좀 찾아 주세요.',
};

export const incidentScenes = t => {
  const { put, stay, face, act, say, there, clear, open, meetAt, others, toward, dist, ageOf, roll, pick, empty, o } = t, rand = t.rand;
  const hands = a => !a.carry && !a.soloCanopy && !a.sharedCanopy && !a.liftGrip && !a.passGrip;          // a bag or a cup is gone while they are in it (npc.js sbg): only for people who come from out of sight
  const within = (a, l, h) => ageOf(a) >= l && ageOf(a) <= h, row = a => within(a, 20, 64) && empty(a);
  // where two of them stand face to face, but not in the middle of a knot of people
  const apart = (a, b) => {
    const p = meetAt([a, b], .5), x = p && (p[0][0] + p[1][0]) / 2, z = p && (p[0][1] + p[1][1]) / 2;
    return p && !o.stairs?.(x, z) && t.all.filter(q => q !== a && q !== b && !q.ab && hypot(q.x - x, q.z - z) < 3).length < 2 ? { cast: [a, b], p } : null;
  };
  // a straight way for the thief, past the owner of the bag
  const away = (a, b) => { if (o.stairs?.(a.x, a.z)) return null; for (const q of [0, .15, -.15, .35, -.35, .7, -.7]) { const u = toward(b, a) + q, x = a.x + sin(u) * 9, z = a.z + cos(u) * 9; if (clear({ x: a.x + sin(u), z: a.z + cos(u), y: a.y }, x, z)) return { cast: [a, b], x, z, u }; } return null; };
  return {
    ...peopleScenes(t),
    // Words, then fists, until somebody holds them apart, one has had enough or lies on the ground, or the police come
    brawl: {
      loud: true,
      cast(a, L) {
        if (!row(a)) return null;
        for (const b of others(a, L, 0, 14, b => row(b) && (o.male?.(a) !== false && o.male?.(b) !== false || rand() < BRAWL.women)).slice(0, 3)) { const c = apart(a, b); if (c) return c; }
        return null;
      },
      far(bring) { const two = bring(a => within(a, 20, 64) && hands(a) && (o.male?.(a) !== false || rand() < BRAWL.women / 2), 1.8); return two && apart(...two); },
      *play(s, two, { p }) {
        const [a, b] = two, mean = rand() < BRAWL.mean ? pick(two) : null, foe = q => q === a ? b : a, i = q => q === a ? 0 : 1;
        // F: the two of them for street-reacts.js, which sends somebody in between: on() still fighting, part(dt) somebody holds them apart
        const F = s.F = { brawl: true, lines: LINES, a, b, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: a.y, phase: 'row', blows: 0, parted: 0, held: -9, hurt: null, by: null, law: '', say: null, led: null, on: () => F.phase === 'fight', part(dt) { F.parted += dt; F.held = t.T; } };
        const end = s.undo; s.undo = () => { end?.(); F.phase = 'over'; };
        const mid = () => { if (!s.cast.includes(a) || !s.cast.includes(b)) return; F.x = (a.x + b.x) / 2; F.z = (a.z + b.z) / 2; };
        two.forEach((q, k) => put(s, q, ...p[k], 1.5, foe(q))); yield there(s); mid();
        const L = pick(LINES.row);
        for (let k = 0; k < 4; k++) {
          const q = two[k & 1], r = foe(q); act(q, k > 1 ? 'point' : 'talk_both'); if (k < 2) say(q, L[k]); if (k === 1) o.street?.post('shock', F.x, F.z, { y: F.y, power: .4, who: 'row' });
          yield roll(.9, 1.4); act(r, pick(['hips', 'shake_head', 'shrug'])); yield roll(.5, .9);
          if (F.law) break;
        }
        if (!F.law) {
          F.phase = 'fight'; let turn = pick(two), t0 = t.T, next = t.T + .5, posted = -9; say(turn, pick(LINES.start)); for (const q of two) q.act = { ...GUARD };
          let hit = null;                                   // { by, at, name, side } a blow on its way
          yield Object.assign(() => {
            const T = t.T; mid(); if (F.law) return true; if (T - posted > .9) { posted = T; o.street?.post('shock', F.x, F.z, { y: F.y, who: F }); }
            if (hypot(t.px - F.x, t.pz - F.z) < .8) F.part(t.D);                                 // the player stands between them
            const apart = T - F.held < .4, reach = apart ? 1.7 : .92, d = dist(a, b) || 1;
            // toe to toe, or held apart; a slow circle round each other
            for (const q of two) { const r = foe(q), u = toward(q, r), k = (d - reach) / 2, w = .08 * t.D * (i(q) ? -1 : 1) * (apart ? 0 : 1), x = q.x + sin(u) * k + cos(u) * w * (i(q) ? -1 : 1), z = q.z + cos(u) * k - sin(u) * w * (i(q) ? -1 : 1); if (t.ok(x, z, q.y)) { q.st.x = x; q.st.z = z; } q.st.yaw = u; q.st.v = 1.6; q.st.peer = r; }
            if (hit && T >= hit.at) {
              const q = hit.by, r = foe(q); hit = null;
              if (!apart && dist(a, b) < 1.25 && rand() < BRAWL.land) {
                const u = toward(q, r), got = o.blow?.(r, roll(...BRAWL.harm), sin(u), cos(u)); F.blows++; F.by = q; o.sound?.(r);
                if (got === 'down') { F.hurt = r; t.drop(s, r); return true; }
                if (got && q !== mean && (o.hp?.(r) ?? 100) < BRAWL.enough) { F.beaten = r; return true; }
              }
            }
            if (!hit && !apart && T > next) {
              const name = pick(['jab', 'cross', 'hook', 'cross']), side = name === 'jab' ? 'L' : 'R'; turn.act = { name, two: true, side, fight: true, end: T + LENGTH[name] }; hit = { by: turn, at: T + LAND[name] }; next = T + LENGTH[name] + roll(.35, 1.3);
              turn = rand() < .62 ? foe(turn) : turn;
            }
            for (const q of two) if (!q.act?.fight || T > q.act.end) q.act = { ...GUARD };          // hands up again between two blows
            return F.parted > BRAWL.part || T - t0 > BRAWL.long;
          }, { long: BRAWL.long + 5 });
        }
        F.phase = 'after'; for (const q of s.cast) { q.act = null; q.st.go = 0; } yield .2;
        if (F.hurt) {                                       // the other one stays, or makes off
          const q = foe(F.hurt); if (rand() < .4) { F.fled = true; t.go(s, q); q._rush = true; const undo = s.undo; s.undo = () => { undo(); q._rush = false; }; yield 10; return; }
          say(q, LINES.down); act(q, 'surprise');
        } else {
          say(F.beaten || a, pick(LINES.stop)); const k = 1.7;          // a few steps apart
          for (const q of two) { const r = foe(q), u = toward(r, q), x = q.x + sin(u) * k * .6, z = q.z + cos(u) * k * .6; if (clear(q, x, z)) put(s, q, x, z, u + PI, 1.3, r); else stay(s, q, r); }
          const arrived = there(s), t1 = t.T; yield () => arrived() || t.T - t1 > 3; for (const q of two) { stay(s, q, foe(q)); }
        }
        // They stay when they know that the police are coming, otherwise each goes their own way
        let spoke = 0, until = t.T + 6;
        yield Object.assign(() => {
          if (F.law) return true; if (F.coming) F.called ??= t.T; if (F.coming && until < t.T + 1 && t.T < F.called + BRAWL.wait) until = t.T + 1;
          if (t.T > spoke) { spoke = t.T + 3.2; const q = pick(s.cast); act(q, pick(['hips', 'talk_both', 'point', 'shake_head'])); if (rand() < .5) say(q, pick(LINES.after)); }
          return t.T > until;
        }, { long: BRAWL.wait + 20 });
        if (F.law) {                                        // officers: incidents.js says who speaks, and how it ends
          for (const q of s.cast) { q.act = null; stay(s, q, F.cop?.[i(q)]); }
          yield Object.assign(() => {
            for (const q of s.cast) {
              const m = F.cop?.[i(q)], at = F.lead && q === F.led && F.lead;
              if (at) { q.st.x = at.x; q.st.z = at.z; q.st.v = 1.25; if (q.act?.name !== 'cuffed_back') q.act = { name: 'cuffed_back', hold: true, two: true }; }
              else if (m) face(q, toward(q, m), m);
            }
            if (F.say) { const [q, line, move] = F.say; F.say = null; if (s.cast.includes(q)) { if (line) say(q, line); if (move) act(q, move); } }
            return F.law === 'end';
          }, { long: 100 });
          for (const q of [...s.cast]) if (q === F.led) { q.act = null; t.drop(s, q); q.ab = 1; }          // in the patrol car
          for (const q of s.cast) act(q, 'bow'); yield 1.6; return;
        }
        if (!F.hurt) say(pick(s.cast), pick(LINES.leave)); yield .8;
      },
    },
    // Dizzy, a hand on the chest, and down. Mostly older people (estimate)
    faint: {
      loud: true,
      cast: (a, L) => ageOf(a) >= 25 && rand() < (ageOf(a) >= 65 ? 1 : ageOf(a) >= 50 ? .5 : .12) && open(a.x, a.z, [a], .5) && !o.stairs?.(a.x, a.z) ? { cast: [a] } : null,
      *play(s, [a]) {
        const F = s.F = { faint: true, a, down: false }; stay(s, a); yield .5; a.act = { name: 'touch', hold: true, arg: { point: [-.02, 1.28, .16] } }; say(a, pick(LINES.faint)); yield 1.7;
        a.act = { name: 'lean_knees', hold: true }; yield roll(1.3, 2.2); a.act = null;
        if (!o.faint?.(a)) return; F.down = true; o.street?.post('hit', a.x, a.z, { y: a.y, power: .8, who: a }); t.drop(s, a);
      },
    },
    // Somebody comes up from behind, tears the bag away and runs; the owner runs a few steps after them and rings the police
    snatch: {
      loud: true,
      cast(a, L) {
        if (ageOf(a) < 20 || !empty(a)) return null;
        const b = others(a, L, 3, 14, b => within(b, 17, 45) && empty(b) && cos(toward(a, b) - a.yaw) < .3)[0]; return b && clear(b, a.x, a.z) ? away(a, b) : null;
      },
      far(bring) { const two = bring(a => within(a, 20, 75) && hands(a), 6, b => within(b, 17, 45) && hands(b), away); return two && away(...two); },
      *play(s, [a, b], { x, z, u }) {
        const F = s.F = { snatch: true, lines: LINES, a, b, x: a.x, z: a.z, y: a.y, law: '', say: null }; const BAG = { name: 'bag', need: 'handbag', hold: true, side: 'R' };
        s.undo = () => { F.over = true; b._rush = false; }; stay(s, a); a.act = { ...BAG }; yield .4;
        put(s, b, a.x - sin(u) * .6 + cos(u) * .35, a.z - cos(u) * .6 - sin(u) * .35, u, 3.6); yield t.near(b, .35);
        act(b, 'reach'); yield .35; a.act = null; act(a, 'surprise'); yield .15; b.act = { ...BAG }; F.gone = true; o.street?.post('shock', a.x, a.z, { y: a.y, who: 'snatch' });
        put(s, b, x, z, u, 4.6); yield .45; say(a, LINES.thief, 3); const k = 5; put(s, a, a.x + sin(u) * k, a.z + cos(u) * k, u, 3.2, b); yield t.near(a, .5);
        act(a, 'point'); yield t.near(b, 1.2); b.act = null; t.drop(s, b); b._rush = true;
        yield .8; stay(s, a); a.act = { name: 'call', hold: true }; say(a, LINES.call, 4); yield 5; F.called = t.T; F.x = a.x; F.z = a.z; a.act = null; let spoke = t.T + 5; b._rush = false;
        yield Object.assign(() => { if (F.law) return true; if (t.T > spoke) { spoke = t.T + 6; act(a, pick(['look', 'hips', 'think', 'phone'])); } return F.coming ? t.T > F.called + BRAWL.wait + 30 : t.T > F.called + 14; }, { long: 125 });
        if (!F.law) return;
        yield Object.assign(() => { const m = F.cop?.[0]; if (m) face(a, toward(a, m), m); if (F.say) { const [q, line, move] = F.say; F.say = null; if (line) say(q, line); if (move) act(q, move); } return F.law === 'end'; }, { long: 90 });
        act(a, 'bow'); yield 1.6;
      },
    },
  };
};
