// Carve four 20 by 20 blocks. Coordinates are cell centres, with the
// paper's upper left at (0, 0). A raised cell lays opaque ink.
export const size = 20;
const circle = (x, y, r) => x * x + y * y <= r * r;
const wave = (x, y) => y === Math.round(Math.sin(x * .85));
const peak = (x, y, slope) => y >= Math.abs(x) * slope;

export const editions = [
  {
    name: ['나루의 달', 'Moon at the ferry'],
    tones: ['#de864c', '#68978a', '#26546c', '#392f46'],
    blocks: [
      ['지는 달', 'Setting moon'], ['건너편 능선', 'Far ridge'],
      ['잔물결', 'Ripples'], ['나룻배', 'Ferry boat'],
    ],
    cuts: [
      (x, y, n) => circle(x - 12 - n, y - 6, 4),
      (x, y, n) => y < 14 && (peak(x - 6 + n, y - 4, 1) || peak(x - 16, y - 8, .75)),
      (x, y, n) => y >= 12 && (y === 12 || wave(x + n, y - 14) ||
        wave(x - n, y - 18) || (y === 16 && x > 12)),
      (x, y, n) => (y === 15 && x >= 3 && x <= 14) || (y === 16 && x >= 5 && x <= 12) ||
        (x === 8 + n && y >= 7 && y < 15) || (x > 8 + n && x <= y && y >= 9 && y < 14),
    ],
  },
  {
    name: ['비 갠 기와집', 'Roof after the rain'],
    tones: ['#6e9c99', '#c5653f', '#d5a449', '#273752'],
    blocks: [
      ['구름띠', 'Cloud bank'], ['담장과 기둥', 'Walls and pillars'],
      ['마당의 등', 'Courtyard lanterns'], ['처마와 창살', 'Eaves and lattice'],
    ],
    cuts: [
      (x, y, n) => y < 8 && (circle(x - 5 - n, y - 6, 4) ||
        circle(x - 10, y - 6, 3) || (y === 5 && x >= 7 && x <= 17)),
      (x, y) => (y >= 9 && y <= 17 && [3, 4, 9, 10, 15, 16].includes(x)) || y >= 17,
      (x, y, n) => (circle(x - 5 - n, y - 11, 2) || circle(x - 13 + n, y - 11, 2)) ||
        (y === 14 && (x === 5 + n || x === 13 - n)),
      (x, y) => (y <= 9 && y >= 4 + Math.floor(Math.abs(x - 9.5) * .5)) ||
        (y === 7 && (x < 2 || x >= 18)) || (y === 16 && x >= 2 && x < 18) ||
        (y > 9 && y < 16 && (x === 8 || x === 11 || (y === 12 && x >= 8 && x <= 11))),
    ],
  },
  {
    name: ['대숲의 첫눈', 'First snow in the bamboo'],
    tones: ['#aababb', '#326957', '#203b4b', '#bd4b3c'],
    blocks: [
      ['겨울 안개', 'Winter mist'], ['대나무 줄기', 'Bamboo stalks'],
      ['대나무 잎', 'Bamboo leaves'], ['동백 꽃송이', 'Camellias'],
    ],
    cuts: [
      (x, y, n) => y > 6 + Math.round(2 * Math.sin((x + n) / 3)) &&
        y < 17 - Math.round(2 * Math.cos((x - n) / 4)),
      (x, y, n) => (y + n) % 6 !== 0 &&
        (x === 2 + Math.floor(y / 5) || x === 10 - Math.floor(y / 9) || x === 16 - n),
      (x, y, n) => [4, 10, 16 - n].some((stem, i) => {
        const h = [5, 13, 8][i] - n;
        return Math.abs(x - stem) <= 4 && (y === h + Math.floor(Math.abs(x - stem) * .5) ||
          (x > stem && y === h - 1 - (x - stem)));
      }),
      (x, y, n) => circle(x - 4 - n, y - 14, 2) || circle(x - 13 + n, y - 6, 2) ||
        circle(x - 16, y - 12, 1),
    ],
  },
];

const cell = (x, y) => 1n << BigInt(y * size + x);

export function carve(edition, variant, mirror) {
  return edition.cuts.flatMap(test => {
    const masks = [0n, 0n, 0n, 0n];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (!test(mirror ? size - 1 - x : x, y, variant)) continue;
      const u = size - 1 - x, v = size - 1 - y;
      masks[0] |= cell(x, y);
      masks[1] |= cell(v, x);
      masks[2] |= cell(u, v);
      masks[3] |= cell(y, u);
    }
    return masks;
  });
}

export function print(masks, moves) {
  const layers = [0n, 0n, 0n, 0n];
  for (const id of moves) {
    const fresh = masks[id];
    for (let i = 0; i < 4; i++) layers[i] &= ~fresh;
    layers[id >> 2] = fresh;
  }
  return layers;
}

// Work backwards from the visible ink. Any difference in a lower block
// must be entirely hidden by the blocks that are already on top of it.
export function solutions(masks, goal) {
  const routes = [];
  function strip(remaining, covered, path) {
    if (!remaining) {
      routes.push(path);
      return;
    }
    for (let id = 0; id < masks.length; id++) {
      const layer = id >> 2;
      if (!(remaining & (1 << layer)) || (masks[id] & ~covered) !== goal[layer]) continue;
      strip(remaining ^ (1 << layer), covered | masks[id], [id, ...path]);
    }
  }
  strip(15, 0n, []);
  return routes;
}
