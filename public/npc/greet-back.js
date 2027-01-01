// The player waves, bows or gives a thumbs up (life/greet.js) and the people it is meant for answer: they wave or bow back, a stranger
// may only look puzzled or walk on, a child waves with the whole arm, a friend is glad. Somebody the player has hurt goes away (dread.js).
// Koreans rarely greet strangers in the street, so about half of the adults answer with more than a look. All numbers are estimates.
// No THREE and no DOM: tests/greet-back.mjs.
const { sin, cos, hypot, atan2, abs, min, max, imul } = Math;
export const REACH = 9, MOST = 3;          // m, people who answer one wave
export const LINES = {
  friend: ['어, 안녕하세요! 여기서 또 뵙네요.', '반가워요! 잘 지내셨죠?', '어머, 안녕하세요!'],
  warm: ['안녕하세요!', '네, 안녕하세요. 좋은 하루 보내세요!', '아, 안녕하세요.'],
  shy: ['저요?', '어... 저 아세요?', '네? 아, 네...', '사람 잘못 보신 것 같은데요.'],
  kid: ['안녕하세요!', '안녕!', '우와, 저한테 인사했어요!'],
  old: ['아이고, 인사성도 밝네.', '그래요, 반가워요.', '어디 사는 누구더라? 반가워요.'],
  again: ['하하, 네네. 안녕하세요.', '아까도 인사하셨잖아요.'],
  praise: ['하하, 고마워요!', '갑자기요? 감사합니다.', '기분 좋네요, 고맙습니다.'],
};
const roll = (seed, k) => { let h = imul(seed ^ imul(k, 2654435761), 1597334677); h = imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const wrap = r => atan2(sin(r), cos(r));

/** Is it meant for somebody at x, z who faces yaw, and do they see it? The smaller the number the more; 99 not at all. w: { x, y, z, yaw } the player */
export function meant(w, x, y, z, yaw) {
  const dx = x - w.x, dz = z - w.z, d = hypot(dx, dz); if (d > REACH || d < .2 || abs((y ?? w.y) - w.y) > 1.5) return 99;
  const off = abs(wrap(atan2(dx, dz) - w.yaw)); if (off > .75 && d > 1.4) return 99;
  return d > 2.5 && -(dx * sin(yaw || 0) + dz * cos(yaw || 0)) / d < -.35 ? 99 : d + off * 4;          // whoever looks the other way does not see it
}

/** How somebody takes it. what: 'wave' | 'bow' | 'praise'. -> { act: 'wave' | 'bow' | 'nod' | 'look' | 'pass', line: a key of LINES or '' } */
export function answer(what, seed, n, { age = 35, b5 = null, known = false, times = 0 } = {}) {
  const [, , E = 0, A = 0, N = 0] = b5 || [], q = roll(seed, 60 + n), talks = roll(seed, 80 + n);
  if (times > 1) return q < .5 ? { act: 'look', line: talks < .5 ? 'again' : '' } : { act: 'pass', line: '' };
  if (age < 13) return q < .9 ? { act: what === 'bow' ? 'bow' : 'wave', line: talks < .6 ? 'kid' : '' } : { act: 'look', line: '' };
  if (known) return { act: what === 'bow' ? 'bow' : 'wave', line: what === 'praise' ? 'praise' : 'friend' };
  const back = (what === 'bow' ? .72 : what === 'praise' ? .5 : .48) + .16 * E + .16 * A - .12 * N + (age >= 65 ? .15 : 0);
  if (q < back) return { act: what === 'bow' || age >= 50 ? 'bow' : what === 'praise' || E < -.2 ? 'nod' : 'wave', line: talks < .7 ? what === 'praise' ? 'praise' : age >= 65 ? 'old' : 'warm' : '' };
  return q < back + .3 ? { act: 'look', line: talks < .7 ? 'shy' : '' } : { act: 'pass', line: '' };
}

/** known(a) a friend or acquaintance. free(a) nothing else holds them. stop(a, s) stand for a moment. frighten(a, d) dread.js. liked(a) once a citizen has answered */
export function createGreetBack({ known = () => false, free = () => true, stop = () => {}, frighten = () => false, liked = () => {} }) {
  let serial = 0; const due = [];
  // w: { what, x, y, z, yaw } the player and the way they face
  function waved(list, w, now) {
    const near = [];
    for (const a of list) {
      if (!a.npc || a.ab || a.kdT > 0) continue; const q = meant(w, a.x, a.y, a.z, a.yaw); if (q < 90) near.push([q, hypot(a.x - w.x, a.z - w.z), a]);
    }
    near.sort((p, q) => p[0] - q[0]); let n = 0; serial++;
    for (const [, d, a] of near) {
      if (n >= MOST) break; if (frighten(a, d)) { n++; continue; } if (!free(a)) continue;
      a.gbC = now - (a.gbN ?? -99) < 60 ? (a.gbC || 0) + 1 : 0; a.gbN = now; n++;
      const r = answer(w.what, a.hs0, serial, { age: +a.npc.age || 35, b5: a.b5, known: known(a), times: a.gbC });
      // whoever is further off feels less addressed
      if (n > 1 && r.act === 'look' && d > 4) continue; due.push({ a, r, at: now + .35 + .5 * roll(a.hs0, serial) + d * .03, d });
    }
    return n;
  }
  function frame(now) {
    for (let i = due.length; i--;) {
      const { a, r, at, d } = due[i]; if (now < at) continue; due.splice(i, 1); if (!free(a)) continue;
      a.ntL = max(a.ntL || 0, now + (r.act === 'pass' ? .7 : 2.6)); if (r.act === 'pass') continue;
      a.gw = now + 90;          // no second hello of their own right after it
      if (r.act !== 'look' || r.line) stop(a, r.act === 'look' ? 1.8 : 2.6);
      if (r.act === 'wave') a.wv = 1.9; else if (r.act === 'bow') { a.ntG = 'bow'; a.ntT = now + 1.9; } else if (r.act === 'nod') { a.nodAt = now; a.lauAt = now + .3; }
      const L = LINES[r.line]; if (L && d < 8) { a.gm = now + 3; a.gl = L[(a.hs0 >>> 5) % L.length]; }
      if (r.act !== 'look') liked(a);
    }
  }
  return { waved, frame, get busy() { return due.length > 0; } };
}
