// Together mode sends one 16 character token for the looks of a friend (avatar.js onlineToken). That one has no room for a hair
// style, hats, bags, brows, mouth, height and the like. With the realistic people those are visible, so a second token carries
// them: 'x' and 15 characters, sent for a moment every few seconds in place of the first. Both sides keep the last of each.
// The lists are wire ids: add at the end, never change the order.
const HAIR = [null, 'm-casualhoodie-head', 'm-casual2-head', 'm-suit-head', 'm-beach-head', 'm-adventurer-head', 'f-casual-head', 'f-suit-head', 'f-adventurer-head', 'f-soldier-head', 'f-scifi-head', 'm-crop', 'm-volume', 'm-wolf', 'f-lowpony', 'f-curl', 'f-layer'];
const TRIM = [undefined, 'varsity', 'stripe', 'track', 'argyle', 'pin', 'check', 'work', 'puffer'], HAT = [null, 'beanie', 'cap', 'bucket', 'beret', 'bow'], EAR = [null, 'studs', 'hoops', 'phones'], BACK = [null, 'backpack', 'cross'], MASK = [null, 'mask'];
// [name, how many values, what is added to make it start at 0]
const NUMBERS = [['brow', 6, 0, 0], ['mouth', 10, 0, 1], ['cheek', 5, 0, 1], ['fs', 5, 0, 1], ['ns', 3, 0, 1], ['eyeSize', 5, 2, 0], ['eyeGap', 5, 2, 0], ['eyeTilt', 5, 2, 0], ['irisSize', 5, 2, 0], ['ht', 5, 2, 0], ['hs', 5, 2, 0]];
const LISTS = [HAIR, TRIM, HAT, EAR, BACK, MASK], isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = a => '#' + a.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
// colours in steps: 10 x 10 x 12 like the first token, 0 for none; the bag has 4 x 4 x 4
const pack = c => { if (!isHex(c)) return 0; const [r, g, b] = rgb(c); return 1 + (Math.round(r / 255 * 9) * 10 + Math.round(g / 255 * 9)) * 12 + Math.round(b / 255 * 11); };
const open = n => { if (!n) return null; n--; const b = n % 12, k = Math.floor(n / 12); return hex([Math.floor(k / 10) / 9 * 255, k % 10 / 9 * 255, b / 11 * 255]); };
const small = c => (isHex(c) ? rgb(c).reduce((n, x) => n * 4 + Math.round(x / 85), 0) : 0), wide = n => hex([n >> 4, n >> 2 & 3, n & 3].map(x => x * 85));
export const EXTRA = /^x[0-9a-z]{15}$/;
/** 함께하는 레이스의 토큰 (racing/meet-rules.js pack) */
export const RACE = /^q[gjrfx][0-9a-z][0-4][0-9a-z]{12}$/;

export function packExtra(p) {
  if (!p) return ''; let v = 0n; const put = (n, size) => { v = v * BigInt(size) + BigInt(n >= 0 && n < size ? n : 0); };
  for (const [k, size, add, usual] of NUMBERS) put((Number.isInteger(p[k]) && p[k] + add >= 0 && p[k] + add < size ? p[k] : usual) + add, size);
  const a = p.acc || {}, names = [p.hair ?? null, p.trim || undefined, a.hat?.[0] ?? null, a.ear?.[0] ?? null, a.back?.[0] ?? null, a.mask?.[0] ?? null]; LISTS.forEach((l, i) => put(l.indexOf(names[i]), l.length));
  put(pack(p.colors?.shoes), 1201); put(pack(p.irisColor), 1201); put(pack(a.hat?.[1]), 1201); put(small(a.back?.[1]), 64);
  return 'x' + v.toString(36).padStart(15, '0');
}

// Adds what an extra token says to a look read from the first token. Returns a new profile.
export function withExtra(profile, token) {
  if (!profile || !EXTRA.test(token || '')) return profile; let v = 0n; for (const c of token.slice(1)) v = v * 36n + BigInt(parseInt(c, 36)); const take = size => { const n = Number(v % BigInt(size)); v /= BigInt(size); return n; };
  const p = { ...profile, colors: { ...profile.colors }, acc: { ...profile.acc } }, bag = wide(take(64)), hat = open(take(1201)), iris = open(take(1201)), shoes = open(take(1201)), [mask, back, ear, cap, trim, hair] = [...LISTS].reverse().map(l => l[take(l.length)]);
  for (const [k, size, add] of [...NUMBERS].reverse()) p[k] = take(size) - add; if (v) return profile;
  p.hair = hair; if (trim) p.trim = trim; if (shoes) p.colors.shoes = shoes; if (iris) p.irisColor = iris; if (mask) p.acc.mask = [mask]; if (ear) p.acc.ear = [ear]; if (back) p.acc.back = [back, bag]; if (cap) p.acc.hat = hat ? [cap, hat] : [cap]; return p;
}

// What to send now: the first token most of the time, the second for a moment, so somebody who has just come in gets both.
// An older client shows the first and passes over the second.
export const turnOf = (now, every = 6000, brief = 800) => now % every < brief;
