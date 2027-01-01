// Hanbok rental, the rules: what hangs on the rail, what it costs, who is wearing what until when. Pure: no page, no THREE.
// Read by the shops (hanbok.js), the player's body (people/player.js) and the people of the street (people/street.js).
//   Kept in the god save as visit.hanbok = { on: end time in ms (0: nothing rented), set, sex, body, hours, n: times rented }.
//   Palace gates only need `on`: in full hanbok the entrance is free (Royal Palaces and Tombs guideline).
// Prices: Seoul shops ask about 15,000 to 25,000 won for two to four hours, 35,000 and more for the day, 25,000 to 40,000 for the
//   finer sets (haniseoul.com, hanbok rental guide, 2026). The figures below are one middle price list, not one shop's.
// Colours are those that are worn together: pale over deep, or two of a kind; yellow green over scarlet is the bride's pair.

export const SETS = [
  { id: 'rose', sex: 'f', name: '연분홍 저고리와 쪽빛 치마', wear: ['chima #2f406b', 'jeogori #ecc3c4'], shoes: 'gomusin #f1ecea', rail: [0xecc3c4, 0x2f406b] },
  { id: 'jade', sex: 'f', name: '옥색 저고리와 살구빛 치마', wear: ['chima #e2a394', 'jeogori #b5d6cb'], shoes: 'gomusin #f1ecea', rail: [0xb5d6cb, 0xe2a394] },
  { id: 'plum', sex: 'f', name: '미색 저고리와 자줏빛 치마', wear: ['chima #742a48', 'jeogori #f3ead6'], shoes: 'gomusin #f1ecea', rail: [0xf3ead6, 0x742a48] },
  { id: 'bride', sex: 'f', name: '연두 저고리와 다홍 치마', wear: ['chima #b32e30', 'jeogori #b3bf5c'], shoes: 'gomusin #f1ecea', rail: [0xb3bf5c, 0xb32e30] },
  { id: 'warm-f', sex: 'f', warm: true, name: '자줏빛 두루마기 겨울 한복', wear: ['baji #efe8da', 'sweater #f1ede4', 'durumagi #6b2f45'], shoes: 'gomusin #3a3334', rail: [0x6b2f45, 0xefe8da] },
  { id: 'scholar', sex: 'm', name: '흰 저고리와 옥빛 바지', wear: ['baji #8fb0aa', 'jeogori #f1eee4'], shoes: 'gomusin #f1ecea', rail: [0xf1eee4, 0x8fb0aa] },
  { id: 'indigo', sex: 'm', name: '쪽빛 저고리와 미색 바지', wear: ['baji #e6decb', 'jeogori #31456f'], shoes: 'gomusin #2a2a2e', rail: [0x31456f, 0xe6decb] },
  { id: 'warm-m', sex: 'm', warm: true, name: '남색 두루마기 겨울 한복', wear: ['baji #cfd2cf', 'sweater #f1ede4', 'durumagi #2c3a57'], shoes: 'gomusin #2a2a2e', rail: [0x2c3a57, 0xcfd2cf] },
];
export const setOf = id => SETS.find(s => s.id === id) || null;
export const fits = sex => SETS.filter(s => s.sex === sex);

export const HOURS = [2, 4, 0];          // 0: till the shop shuts
export const OPEN = [9, 20];             // most open at nine and close between seven and nine in the evening (estimate)
const PRICE = { 2: 15000, 4: 20000, 0: 35000 }, WARM = 5000;          // a lined coat costs extra (estimate)
export const price = (hours, set) => PRICE[hours] + (set?.warm ? WARM : 0);
export const isOpen = h => h >= OPEN[0] && h < OPEN[1];
/** the last clothes go out an hour before closing time */
export const lastCall = h => h >= OPEN[1] - 1;
/** real hours a rental lasts. For the day: until closing time, at least four hours */
export const lasts = (hours, h) => hours || Math.max(4, OPEN[1] - h);

export function rent(kept, { set, hours, h, sex, body, now }) {
  Object.assign(kept, { on: now + Math.round(lasts(hours, h) * 36e5), set, sex, body, hours, n: (kept.n || 0) + 1 }); return kept;
}
export function giveBack(kept) { const was = kept.on > 0; kept.on = 0; delete kept.set; return was; }
/** What this body wears now: a set or null */
export const worn = (kept, body, now = Date.now()) => (kept?.on > now && kept.body === body ? setOf(kept.set) : null);
/** Takes a rental off that has run out or belongs to another body. True when something changed */
export const settle = (kept, body, now = Date.now()) => (kept?.on > 0 && !worn(kept, body, now) ? giveBack(kept) : false);

/** A saved avatar under a hanbok: the same face, hair, glasses and body, without the bag, scarf, hat or costume. The saved one is not touched. */
const HATS = /^m-(worker|farmer|king|spacesuit|swat)-head$|^f-(worker|medieval|witch)-head$/;
export function under(profile) {
  const p = { ...profile, acc: { ...profile?.acc }, trim: null }; for (const k of ['hat', 'back', 'scarf']) delete p.acc[k];
  for (const k of ['top', 'legs', 'feet', 'outfit', 'preset']) delete p[k]; if (HATS.test(p.head || '')) p.hair ||= p.head; return p;
}
export const outfitOf = set => ({ wear: [...set.wear], shoes: set.shoes });

// ---- Visitors round the palaces. Shares are estimates by eye from photographs of the palace yards, nobody has counted them; far
// fewer go out in hanbok after dark. [west, east, north, south in map metres, share of the young women]
const AREAS = [[-405, 185, -1890, -1035, .62], [185, 620, -2010, -1130, .22], [-460, 700, -1035, -930, .12]];          // Gyeongbokgung, Samcheong-dong and Bukchon, the street before Gwanghwamun
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); return ((h ^ h >>> 13) >>> 0); };
export const areaShare = (x, z) => { for (const [a, b, c, d, s] of AREAS) if (x >= a && x < b && z >= c && z < d) return s; return 0; };
export function passer(id, sex, age, x, z, h = 12) {
  let s = areaShare(x, z); if (!s || !(h >= 9.5 && h < 21)) return null; if (h >= 18) s *= .4;
  s *= (age < 6 ? .15 : age < 13 ? .5 : age < 36 ? 1 : age < 55 ? .35 : .1) * (sex === 'm' ? .5 : 1);
  const q = hash('hanbok:' + id); if ((q % 1000) / 1000 >= s) return null; const list = fits(sex); return outfitOf(list[(q >>> 12) % list.length]);
}
