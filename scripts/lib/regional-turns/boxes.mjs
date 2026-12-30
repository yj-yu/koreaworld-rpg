// One degree boxes [south, west, north, east] that hold South Korean land, for scripts/fetch-osm-turns.mjs and the parser.
// Boxes of open sea are left out so that no request is spent on them.
const LAND = {
  33: [126],
  34: [125, 126, 127, 128],
  35: [126, 127, 128, 129],
  36: [126, 127, 128, 129],
  37: [124, 126, 127, 128, 129, 130],
  38: [126, 127, 128],
};
export const BOXES = Object.entries(LAND).flatMap(([s, cols]) => cols.map(w => [+s, w, +s + 1, w + 1]));
export const boxFile = ([s, w]) => `${s}_${w}.json`;
