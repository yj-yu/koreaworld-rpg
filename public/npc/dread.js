// People whom the player has hurt keep away from them: when they see that person again they back off, hurry away or run, and say so.
// Not everybody: some are angry instead and tell the player off (npc.js, ui.rc.d in templates.json).
// deeds of npc.js: 'x' run over, 'f' hit with the fists. The deed fades after a week. No THREE and no DOM. All numbers are estimates.
const { sin, cos, hypot, imul, min, max } = Math;
export const WEEK = 6048e5, SEES = 11, AGAIN = 24;          // ms a hurt is feared, m at which they notice the player, s until they may be frightened again
export const LINES = ['그때 그 사람이잖아... 가까이 오지 마세요!', '저리 가세요, 제발요!', '또 저 사람이야. 얼른 가야지.', '왜 또 오세요... 저 갈게요.'];
const roll = (seed, k) => { let h = imul(seed ^ imul(k, 2654435761), 1597334677); h = imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

/** 0 not afraid (angry, or over it), 1 walks off, 2 runs. b5: [openness, conscientiousness, extraversion, agreeableness, neuroticism] */
export function fear(deed, seed, age = 35, b5 = null, now = Date.now()) {
  if (!deed || deed[0] !== 'x' && deed[0] !== 'f' || now - deed[2] > WEEK) return 0;
  const [, , E = 0, , N = 0] = b5 || [], p = age < 13 ? 1 : (age >= 70 ? .8 : .58) + .22 * N - .14 * E; if (roll(seed, 51) > p) return 0;
  return age < 70 && roll(seed, 52) < .4 + .2 * N ? 2 : 1;
}

/** The same for the walkers of the far crowd (ambient-crowd.js), who have no name: remembered by their seed for as long as they are about.
 *  S: createAmbientSim(), say(i, line, s, wait), busy(i): something else holds them */
export function createWalkerDread(S, { foe, say = () => {}, busy = () => false }) {
  const marks = new Map(); let now = 0, look = 0; // seed -> { deed, next }
  function frighten(i, waved = false) {
    const m = marks.get(S.seed[i]); if (!m || m.next > now || !foe.on() || S.st[i] !== S.STATES.WALK || S.react.act[i] || S.fade[i] < 1 || busy(i)) return false;
    const dx = foe.x - S.x[i], dz = foe.z - S.z[i], d = hypot(dx, dz); if (d > SEES || !waved && d > 2.5 && dx * sin(S.yaw[i]) + dz * cos(S.yaw[i]) < .15 * d) return false;
    const k = fear(m.deed, S.seed[i], S.ageOf(i)); m.next = now + AGAIN; if (!k) return false;
    S.react.scare(i, { id: 0, kind: 'dread', get x() { return foe.x; }, get z() { return foe.z; }, y: S.y[i], vx: 0, vz: 0, K: { life: 30, run: 0, r: 30, fear: .4 } }, 5 + 3 * roll(S.seed[i], 53), k > 1 ? 3.5 : S.ageOf(i) >= 70 ? 1.5 : 1.9);
    if (d < 8) say(i, LINES[(S.seed[i] >>> 4) % LINES.length], 2.6, .3); return true;
  }
  return {
    marks, frighten,
    /** kind: 'x' run over, 'f' hit with the fists. For now they are running already */
    mark(i, kind) { if (marks.size > 120) marks.delete(marks.keys().next().value); marks.set(S.seed[i], { deed: [kind, 0, Date.now()], next: now + AGAIN }); },
    frame(dt) { now += dt; if (!marks.size || (look -= dt) > 0) return; look = .25; for (let i = 0; i < S.N; i++) if (S.ch[i] && marks.has(S.seed[i])) frighten(i); },
  };
}

/** deed(uuid), avoid(a, foe, { run, line }) of street-reacts.js, foe { x, z, on() } the player on foot, free(a) nothing else holds them */
export function createDread({ deed, avoid, foe, free = () => true }) {
  // d: metres to the player. true: they have just been frightened. waved: the player greets them, which is enough at any angle
  function step(a, d, now, waved = false) {
    if (d > SEES || a.frN > now || !a.npc?.uuid || !foe.on()) return false;
    const k = fear(deed(a.npc.uuid), a.hs0, +a.npc.age || 35, a.b5); if (!k) return false;
    // behind their back they notice nothing until the player is very close
    const ahead = (foe.x - a.x) * sin(a.yaw || 0) + (foe.z - a.z) * cos(a.yaw || 0); if (!waved && d > 2.5 && ahead < .15 * d || !free(a)) return false;
    if (!avoid(a, foe, { run: k > 1, line: d < 8 && roll(a.hs0, now | 0) < .6 ? LINES[(a.hs0 >>> 4) % LINES.length] : '' })) return false;
    a.frN = now + AGAIN; return true;
  }
  return { step };
}
