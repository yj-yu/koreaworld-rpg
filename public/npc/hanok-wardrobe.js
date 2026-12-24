// Visitors who rent a hanbok for the afternoon in a hanok quarter. Fetched when the player comes near one of PLACES, not at boot.
// The people are the ordinary walkers of the street (people/walkers.js): the same faces, hair, walks and numbers. A few of the young
// ones get other clothes out of the same wardrobe. How many wear one is an estimate (추정), as are the colours.
export const PLACES = [['jeonju', 35.8146, 127.1526], ['gyeongju', 35.8365, 129.2105]];
const IN = 900, OUT = 1300; // metres. Everybody is cast again at the edge, so it is far beyond the last house

// is the player near one of them? `was`: the last answer
export const near = (x, z, toX, toZ, was = false) => PLACES.some(([, la, lo]) => Math.hypot(toX(lo) - x, toZ(la) - z) < (was ? OUT : IN));

// Which members of the shared cast: about four in ten of the young, one child in three, nobody at work.
export const wears = (id, k) => /^kr-youth/.test(id) ? k % 5 === 1 || k % 5 === 3 : /^kr-child/.test(id) ? k % 3 === 1 : false;

export function dressWalker(look, id, k, season, piece) {
  if (!wears(id, k)) return false;
  const f = look.sex === 'f', cold = season === 'w';
  // a long coat (durumagi) over it for some in winter, and for the young men who take the scholar's outfit
  const coat = f ? cold && k % 10 === 3 : k % 10 === 3 && season !== 's';
  look.wear = [piece(f ? 'chima' : 'baji', '#e4ded0'), piece('jeogori', '#efe9dc')];
  if (coat) look.wear.push(piece('durumagi', '#dfe4ea'));
  // a tie or a rucksack fitted for the other clothes stays at the rental shop
  look.props = (look.props || []).filter(p => !/^(tie|scarf|backpack|cap|beanie)/.test(p.name));
  look.shoes = piece(k % 2 ? 'gomusin' : 'sneakers', '#ece8df');
  return true;
}

const TOPS = [0xf3ecdf, 0xf1d3da, 0xd5e6dd, 0xdcd3ea, 0xf6f3ec, 0xcfe0ee, 0xf3e2b8, 0xe9b9c4], SKIRTS = [0xc65a78, 0x2e4274, 0x8c2f48, 0x9d86c4, 0x6fae9d, 0xe08a76, 0x3f6fae, 0xe3b1c4, 0x6b3f78];
const COATS = [0xbcd0e2, 0x35456b, 0xdfe2e4, 0x7f93a8, 0xc9bfda], TROUSERS = [0xe9e4d8, 0xd3d6da, 0x8d97a6, 0xc7bfae, 0x4a5570];
const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };

// Colours for one walker whose top is `garment`, over what the city's rules gave them (npc.js look).
export function colour(got, id, seed, garment) {
  if (garment !== 'jeogori' && garment !== 'durumagi') return got;
  const r = mix(seed), f = !/-(m|boy)$/.test(id), tops = garment === 'durumagi' ? COATS : TOPS, low = f ? SKIRTS : TROUSERS;
  return { ...got, c: tops[r % tops.length], lk: [got.lk[0], got.lk[1], low[(r >>> 8) % low.length]] };
}
