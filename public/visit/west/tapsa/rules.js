// Ice that grows upward (역고드름) in the bowls of clear water at Tapsa, and a small tower of one's own. Rules and numbers. Pure.
//   Seen at Tapsa on 1 January 2022 after a night of -10 degrees: one of some dozens of bowls had grown a spike; up to 35 cm are known there, and one or two
//   show on days when it turns cold suddenly (imaeil.com 2022010302511476507). Water freezes at the rim first; the ice pushes what is left up through the last
//   hole, a tube grows until it freezes shut. In the laboratory most spikes come near -7 degrees, hardly any above -5 (Libbrecht and Lui, Journal of
//   Glaciology 50, 2004). Open 8:00 to 18:30, 3,000 won (wikitree.co.kr 1138734, read in December 2026).
//   About 80 towers stand of the 108 that Yi Gap-ryong is said to have built in thirty years (encykorea E0017428).
//   Estimates: the number of bowls, the chance for one bowl, how the night cools, how the spike melts.
export const OPEN = [8, 18.5], TALLEST = .35, BOWLS = 30;
export const isOpen = h => h >= OPEN[0] && h < OPEN[1];

const DAY = 5;          // half the way from the coldest to the warmest hour of a clear winter day in the hills, degrees
/** the coldest hour of last night, from the temperature t at hour h */
export const nightLow = (t, h) => t - DAY * (1 + Math.cos((h - 15) / 12 * Math.PI));
/** chance that one bowl grows a spike in a night with this low */
export function chance(low) { return low > -4.5 ? 0 : .05 * Math.exp(-(((low + 7.5) / (low > -7.5 ? 1.6 : 4)) ** 2)); }
/** metres, from a lot 0..1: most are a few centimetres */
export const height = lot => .04 + (TALLEST - .04) * lot ** 3;
/** what is left of last night's ice at this hour: 1 all, 0 none */
export function left(t, h) { return h < 7 ? 1 : Math.max(0, Math.min(1, (4.5 - t) / 4.5)); }

/** the spikes of this morning: [{ bowl, size }]. lot(text) 0..1 */
export function spikes(iso, low, lot) { const out = []; for (let i = 0; i < BOWLS; i++) if (lot(`${iso} bowl ${i}`) < chance(low)) out.push({ bowl: i, size: height(lot(`${iso} size ${i}`)) }); return out.slice(0, 3); }
/** a bowl filled by the player on day `iso`: what became of it by another day */
export function ownBowl(iso, low, lot) { return low > -1 ? { state: 'water' } : lot(`${iso} own`) < Math.min(.5, chance(low) * 8) ? { state: 'spike', size: height(lot(`${iso} own size`)) } : { state: 'ice' }; }

// ---- the small tower. Every stone swings to and fro over the last one; put down off the middle it leans, and what leans too far falls
export const STONES = 7, REACH = .075;
export const stoneSize = i => .13 - i * .012;
export const swing = (t, i) => REACH * Math.sin(t * (2.1 + i * .28));
export function createTower() {
  const set = [];
  return {
    set, get height() { return set.reduce((h, _, i) => h + stoneSize(i) * .72, 0); },
    /** off: metres from the middle. 'stands', 'done' or 'falls': the weight above every joint has to stay over the stone below */
    put(off) {
      const i = set.length; set.push((set.at(-1) ?? 0) + off * (i ? 1 : 0));
      for (let j = 0; j < i; j++) { let m = 0, w = 0; for (let k = j + 1; k <= i; k++) { const kg = stoneSize(k) ** 3; m += set[k] * kg; w += kg; } if (Math.abs(m / w - set[j]) > stoneSize(j) * .42) return 'falls'; }
      return set.length === STONES ? 'done' : 'stands';
    },
    clear() { set.length = 0; },
  };
}
