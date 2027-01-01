// The kinds of enclosure. ESTIMATED: heights and distances between posts, from what such animals are usually kept behind.
//   rails  steel tubes: hoofed animals    stock  heavy posts and beams: elephants, bison    mesh  welded wire up to over a man's head: cats,
//   wolves, monkeys    wall  a wall with a rail on top, looked over from outside: bears    net  posts of an aviary, the net itself is net.js
export const STYLES = {
  rails: { step: 3.6, high: 1.5, solid: 1.5 },
  tall: { step: 3.6, high: 2.2, solid: 2.2 },
  stock: { step: 3.2, high: 1.7, solid: 1.7 },
  mesh: { step: 3.2, high: 3.6, solid: 3.6 },
  wall: { step: 3.6, high: 1.35, solid: 1.35 },
  net: { step: 2.8, high: 4.2, solid: 4.2 },
};
const HEAVY = ['elephant', 'bison'];
const LEAPERS = ['deer', 'buck', 'ostrich', 'giraffe'];

export function styleOf({ kind, breeds }) {
  if (kind !== 'rails') return kind;
  if (breeds.some(b => HEAVY.includes(b))) return 'stock';
  return breeds.some(b => LEAPERS.includes(b)) ? 'tall' : 'rails';
}
