// What a mapped dam is, and its measures: from published figures (figures.mjs), then from the outline and the heights of the ground, then by rule.
//   Rules. Nearly all of the 17,000 reservoirs for irrigation are earth dams, 82 % under 10 m (koreascience.kr JAKO201621650494323), so what the map does not call
//   concrete is one. Slopes: 1 : 2.7 and 1 : 2.2 in the raising of an irrigation reservoir (koreascience.kr JAKO201227140592020), 1 : 2.2 and 1 : 2 of the Gwangju dam.
//   ESTIMATED: the width of the crest by the old rule of thumb for fill dams, 3.6 times the cube root of the height less 3 m, the freeboard, 1 m to 3 m by height (the
//   published ones are 2.9 to 4.3 m for 25 to 46 m), sea dikes 6 m over the middle of the sea.
const SLOPES = { fill: [2.5, 2.1], rock: [2.2, 1.9], faced: [1.4, 1.4], dike: [3, 2.2], wall: [0, .78], weir: [0, 1], sluice: [0, 1] };
const SLUICE = /수문|갑문/;
const HOLE = 80;  // metres under the lake: no valley, but a hole in the elevation data
const SHARE = .3; // of the stations beside a water, for it to count

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const quantile = (list, q) => (list.length ? [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))] : NaN);

/** left: the lake side, right: the valley side, from side.mjs */
export function kindOf({ left, right, wet, name, tags, figures }) {
  if (figures.type) return figures.type;
  if (name && SLUICE.test(name)) return 'sluice';
  if (left.sea > SHARE || right.sea > SHARE) return 'dike';
  const low = +tags.height <= 2;
  const flows = side => side.river > .45 || (side.lake > .6 && side.body.kind === 'pond');
  if (low || wet > .4 || (flows(left) && flows(right))) return 'weir';
  if (left.lake <= SHARE && left.river <= .15) return null; // nothing to hold back
  return tags.material === 'concrete' ? 'wall' : 'fill';
}

/** Level of the water that is held back, in the game */
function levelOf({ left, land, line }) {
  if (left.body) return left.body.level;
  const seen = [];
  for (let i = 0; i <= line.last; i++) {
    for (const d of [8, 16, 26, 40]) if (land.cover(...line.at(i, -d)) === 3) seen.push(land.H(...line.at(i, -d)) + 1.1);
  }
  return quantile(seen, .5);
}

/** The bottom of the valley behind the foot: the low places count, not a single gully or hole */
function floorOf({ land, line, from, level }) {
  const low = [];
  for (let i = 0; i <= line.last; i++) {
    const down = [6, 16, 28, 42, 58].map(d => land.raw(...line.at(i, from + d))).filter(y => y > level - HOLE);
    if (down.length) low.push(Math.min(...down));
  }
  return quantile(low, .3);
}

/** A dam higher than this is no earth dam any more but rockfill. ESTIMATED: the highest earth dams of figures.mjs have 33 m */
export const ROCK = 38;

/** Measures of a dam of a kind whose crest line and outline (half: metres from its middle to its edge) are known. area: of the lake in square metres */
export function measure({ kind, line, half, land, left, figures, tags }) {
  const [inward, outward] = SLOPES[kind];
  const surface = left.body?.area || 0;
  if (kind === 'dike') {
    const ridge = quantile(line.P.map(p => land.raw(...p)).filter(Number.isFinite), .5);
    return { level: 0, freeboard: clamp(ridge + .5, 3, 7), floor: 0, crest: 7, inward, outward, surface, town: 0 };
  }
  if (kind === 'weir' || kind === 'sluice') {
    const level = Math.max(0, levelOf({ left, land, line }) || 0);
    return { level, freeboard: 0, floor: level, crest: kind === 'weir' ? clamp(half * .4, 1, 2) : 3, inward, outward, surface, town: 0 };
  }
  const level = levelOf({ left, land, line });
  const floor = floorOf({ land, line, level, from: Math.max(6, 2 * half - 6) });
  const depth = Math.max(1, level - floor);
  let freeboard = figures.crest && figures.full ? figures.crest - figures.full : clamp(.9 + depth * .1, 1, 3);
  if (figures.crest && figures.flood) freeboard = figures.crest - figures.flood + 1;
  // A dam younger than the survey: the ground still has the valley of before and the lake lies low in it. The body gets its height, as far as the slopes at its ends hold it
  const high = figures.high || +tags.height || 0;
  const ridge = quantile(line.P.map(p => land.raw(...p)), .5);
  if (high > 8 && ridge < level + 1 && level + freeboard - floor < high * .6) {
    const ends = Math.min(...[0, line.last].map(i => land.raw(...line.at(i)))) + 4;
    freeboard = clamp(Math.min(floor + high * .92, ends) - level, freeboard, kind === 'wall' ? 3 : 35); // a wall in a river has water on both sides
  }
  const tall = high || depth + freeboard;
  const crest = figures.top || (kind === 'wall' ? 5 : clamp(3.6 * Math.cbrt(tall) - 3, 3, 10));
  // the outline tells how far out the foot lies
  const foot = 2 * half - freeboard * inward - crest;
  const mapped = half > 6 && kind === 'fill' ? clamp(foot / (depth + freeboard), 1.6, 3) : null;
  return { level, freeboard, floor, crest, inward: figures.inward || inward, outward: figures.outward || mapped || outward, surface, town: figures.town || 0 };
}

/** 0 none, 1 sluice on the slope, 2 tower. ESTIMATED: towers in lakes of 30 ha and more behind a dam of 10 m, and in all that keep drinking water */
export function intakeOf({ kind, surface, town, level, freeboard, floor }) {
  const tall = level + freeboard - floor;
  if (kind === 'dike' || kind === 'weir' || kind === 'sluice' || surface < 6000) return 0;
  if (town || (surface > 300000 && tall > 10)) return 2;
  return kind === 'wall' ? 0 : 1;
}
