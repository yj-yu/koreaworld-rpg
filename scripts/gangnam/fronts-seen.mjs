// The shop fronts behind Gangnam-daero that were looked at in the street, wall by wall: written into data/gangnam/fronts/gangnam-*.json over the draft.
//   node scripts/gangnam/fronts-seen.mjs && node scripts/snu-station/fronts.mjs
// Seen: Kakao Map road view, taken June 2026, looked at 2026-12-28, never stored. Taken from it: material, colour, canopy, window type and what stands outside.
// Estimates: exact shades, sizes, and which bay of the game's wall a part belongs to. A bay `undefined` here keeps its draft.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { print, src } from '../snu-station/fronts.mjs';
import { areaOf } from './areas.mjs';
const NOTE = 'road view of Kakao Map, June 2026, seen 2026-12-28; shades and bay limits estimated', _ = undefined;
const f = (k, c, o = {}) => ({ k, c, ...o }), rep = (n, o) => Array(n).fill(o);
const iceBlue = f('shop', '#8fb4c6', { wall: 'corrugated', top: 'corrugated', tc: '#8fb4c6', hood: 'cloth', hc: '#e6dcc0', deep: 1.2, out: ['deck', 'bench'] });
const pink = f('painted', '#d8578f', { trim: '#8a2f5c', sill: .3, hood: 'flat', hc: '#d8578f', out: ['step'] });
const blackWhite = f('dark', '#222223', { top: 'paint', tc: '#e4e2dc', out: ['step', 'menu'] });
const timberHall = f('izakaya', '#6b5038', { wall: 'planks', top: 'planks', tc: '#5c442f', hc: '#3d3f42', win: 'slats', out: ['crates', 'board'] });
const oldBlock = f('grill', '#b9b2a0', { wall: 'stone', top: null, win: 'sash', hood: 'cloth', hc: '#c8683c', lamp: null, out: ['crates', 'tub'] });
const deckGlass = f('grill', '#4a4038', { wall: 'planks', trim: '#8d8f8e', win: 'big', sill: .3, hood: 'metal', hc: '#3a3b3b', out: ['deck', 'planter'] });
const redBrick = f('brick', '#a95c40', { trim: '#26241f', hood: 'cloth', hc: '#cfc3ab', deep: 1, lamp: 'goose', out: ['pots'] });
const lattice = f('brick', '#e2e0d9', { trim: '#2b2a28', win: 'dark', hood: null, lamp: 'goose', out: ['planter'] });
const yellowHouse = f('painted', '#e0b71e', { trim: '#3a3526', hood: 'flat', hc: '#c9a21a', out: ['board'] });
const longAwning = f('grill', '#2c2d2e', { trim: '#26272a', win: 'fold', sill: .1, top: 'paint', tc: '#232425', hood: 'cloth', hc: '#6f5d4c', deep: 1.4, out: ['tub', 'menu'] });
const brownAwning = f('pub', '#232324', { wall: 'steel', win: 'fold', top: 'steel', hood: 'cloth', hc: '#8b7560', deep: 1.4, out: ['crates', 'board'] });
const blackStone = f('clean', '#34383a', { trim: '#1b1d1e' }), darkGlass = f('clean', '#3a3d3f', { hood: 'flat', hc: '#1f2224', deep: .6, out: ['planter'] });
const ochre = f('bistro', '#b5562c', { wall: 'paint', top: 'paint', tc: '#c9c6bd', trim: '#3a2418', hood: 'flat', hc: '#c9c6bd', out: ['planter'] });
const ribbedYellow = f('pub', '#3a3f40', { wall: 'corrugated', top: 'paint', tc: '#e0b01f', win: 'fold', hood: 'cloth', hc: '#2e5a48', out: ['crates', 'stools', 'pots'] });
const alice = f('painted', '#b3202a', { wall: 'tile', trim: '#e6ddcc', hood: 'cloth', hc: '#c22630', win: 'dark', out: ['banner', 'board'] });
const brickPier = (o = {}) => f('brick', '#7b4934', o);

// "x,z,face": its bays from left to right as seen from the street
export const SEEN = {
  // Teheran-ro 1-gil, east side, north to south
  '4309.2,7198.2,248': [iceBlue, iceBlue, f('dark', '#1f1f20', { hood: 'flat', hc: '#b3262a', out: ['menu', 'banner'] })],
  '4325.8,7240.8,250': [f('dark', '#2b2a29', { hood: 'none', out: ['menu', 'banner'] }), f('brick', '#7b4434', { win: 'big', sill: .3, out: ['board', 'menu'] }), f('brick', '#7b4434', { hood: 'cloth', hc: '#2b2b2b', out: ['board'] })],
  '4332,7258.6,250': [f('izakaya', '#5a3d29', { hc: '#4a3527', out: ['pots', 'tub'] }), f('clean', '#3f4143'), f('clean', '#3f4143')],
  '4339.1,7281.1,248': [blackWhite, blackWhite, f('izakaya', '#241d1a', { hood: 'flat', hc: '#e4e2dc', out: ['menu', 'board'] }), f('painted', '#b9333a', { out: ['banner'] })],
  '4346.8,7299.3,251': [pink, pink],
  '4355.9,7301.6,155': [pink, _, _],
  '4355.9,7319.8,250': [f('brick', '#8a5a3c', { win: 'dark', out: ['banner'] }), f('pub', '#241f1c', { hood: 'flat', out: ['menu', 'banner'] }), f('clean', '#dedcd6')],
  '4358.2,7309.4,339': [f('brick', '#a98455', { out: ['board'] }), f('dark', '#2a2623', { out: ['banner'] })],
  '4385.6,7371.9,251': [f('pub', '#22372f', { tc: '#22372f', trim: '#8b7a4a', out: ['board', 'menu'] })],
  '4378.9,7381.9,249': [f('painted', '#a9bfd3', { trim: '#7d8f9c', sill: .3, hood: 'flat', hc: '#a9bfd3', out: ['banner'] }), f('izakaya', '#8a6a48', { wall: 'planks', out: ['menu', 'board'] })],
  '4398,7389.8,248': [timberHall, timberHall], '4401.9,7392.4,158': [timberHall],
  '4382.7,7394.6,251': [f('clean', '#b9b9b6', { hood: 'flat', hc: '#3a3b3d' }), f('dark', '#3a3b3d', { trim: '#b3303a' })],
  '4392.4,7398.3,161': [f('dark', '#3a3b3d', { trim: '#b3303a', out: ['board'] }), f('dark', '#2b2c2e', { hood: 'none' })],
  '4401.6,7442.3,250': [f('cafe', '#2f3335', { wall: 'steel', top: 'steel', tc: '#2f3335', trim: '#1d1f21', hood: 'flat', hc: '#1d1f21' }), f('snack', '#b9805a', { trim: '#b3201f', win: 'grid', sill: .6, hood: 'flat', hc: '#c2201f', out: ['step', 'board'] }), f('bistro', '#1f2d5c', { wall: 'tile', top: 'tile', tc: '#1f2d5c', trim: '#20263f', win: 'big', sill: .2, hood: 'none', out: ['step'] })],
  '4409.8,7448.5,160': [f('bistro', '#1f2d5c', { wall: 'tile', top: 'tile', tc: '#1f2d5c', trim: '#20263f', win: 'big', sill: .2, hood: 'none', out: ['step'] }), _],
  // the same street, west side
  '4371.8,7394.6,71': [f('shop', '#dcdad4', { hood: 'flat', hc: '#a83a30', out: ['step', 'menu'] }), f('clean', '#8f8d86', { hood: 'flat', hc: '#6b4632' })],
  '4372.5,7402.3,70': [f('clean', '#8f8d86', { hood: 'flat', hc: '#6b4632' })],
  '4386.9,7438.1,70': [f('noodle', '#8a8078', { wall: 'stone', trim: '#3a2a20', top: 'paint', tc: '#efece4', hood: 'metal', hc: '#4a4038', out: ['deck', 'board', 'banner'] }), f('brick', '#7d7068', { win: 'dark', hood: 'metal', hc: '#4a4038', out: ['menu'] })],
  // Gangnam-daero 98-gil and 96-gil
  '4395.2,7302.7,250': [f('izakaya', '#7a3a28', { win: 'slats', top: 'planks', hood: 'none', out: ['planter'] }), f('dark', '#2a2624', { out: ['tub'] })],
  '4398.4,7294.9,340': [f('izakaya', '#7a3a28', { win: 'slats', top: 'planks', hood: 'none', out: ['planter', 'tub'] }), f('izakaya', '#7a3a28', { hood: 'none', out: ['board'] })],
  '4388.8,7288.2,159': [f('dark', '#3a342f', { wall: 'planks', out: ['crates'] }), f('pub', '#e9e7e1', { wall: 'paint', top: 'paint', tc: '#e9e7e1', trim: '#2c4a86', win: 'fold', hood: 'cloth', hc: '#2c4a86', out: ['stools', 'banner'] }), f('grill', '#7b7d7c', { out: ['tub', 'crates'] })],
  '4452,7385.4,339': [f('dark', '#8b8b87', { wall: 'stone', win: 'big', sill: .9, out: ['menu'] }), f('dark', '#8b8b87', { wall: 'stone', win: 'big', sill: .9, out: ['board'] }), f('izakaya', '#2a2624', { trim: '#7c2a22', hc: '#232425', out: ['banner', 'menu'] })],
  '4436.8,7390.5,341': [f('clean', '#a3b1a5'), f('brick', '#8a5c43', { out: ['board', 'planter'] }), f('painted', '#8fa396', { out: ['banner'] })],
  '4435.8,7375.3,160': [f('pub', '#2b2522', { out: ['board'] }), f('grill', '#e4e1d8', { wall: 'paint', top: 'paint', tc: '#ece9e2', hood: 'stripes', hc: '#c23a2e', out: ['stools', 'tub'] }), f('dark', '#241f1c', { hood: 'none', out: ['banner'] })],
  '4425.1,7385.7,159': [f('grill', '#8c8f8e', { wall: 'planks', out: ['stools', 'menu'] }), f('grill', '#8c8f8e', { wall: 'planks', hood: 'none', out: ['banner'] })],
  '4452.4,7430,160': rep(2, f('clean', '#e8e6df', { hood: 'cloth', hc: '#2a2b2c' })),
  '4463.3,7424.8,161': [f('shop', '#e4e2db', { hood: 'flat', hc: '#b3262a' })],
  // Gangnam-daero 102-gil, 100-gil and Bongeunsa-ro 4-gil
  '4349.4,7101.8,166': [redBrick], '4348.4,7103.7,68': [redBrick], '4348.3,7095.8,74': [redBrick, redBrick], '4342.2,7105.8,248': [redBrick], '4339.8,7098.8,252': [redBrick, _],
  '4357.8,7093.1,123': rep(2, f('cafe', '#ddd2bd', { wall: 'planks', trim: '#b55a2a', hood: 'flat', hc: '#c06a35', out: ['pots', 'planter'] })),
  '4359.4,7084.8,70': [f('cafe', '#ddd2bd', { wall: 'planks', trim: '#b55a2a', hood: 'none', out: ['planter'] }), _],
  '4306.2,7161,69': [f('dark', '#202022', { out: ['banner'] }), f('shop', '#d9d5cc', { hood: 'flat', hc: '#c8702a', out: ['step', 'menu'] })],
  '4305.8,7169.1,124': [f('shop', '#d9d5cc', { hood: 'flat', hc: '#c8702a', out: ['step'] }), f('dark', '#202022', { hc: '#a82c26', out: ['banner'] })],
  '4311.7,7062.1,253': [lattice, lattice], '4315.7,7056.1,339': [lattice, lattice],
  '4317.9,7077.8,250': [yellowHouse, yellowHouse], '4318.7,7071.8,341': [yellowHouse], '4321.1,7081.4,159': [yellowHouse], '4324.4,7069.8,342': [yellowHouse],
  '4305.8,7068.2,67': [f('izakaya', '#55534d', { wall: 'steel', top: 'steel', tc: '#2a2b2b', win: 'big', hood: 'none', out: ['pots', 'planter', 'board'] })],
  '4353.8,7176.2,305': rep(3, deckGlass),
  '4346.4,7174.8,123': [f('old', '#b9b2a0', { wall: 'stone', out: ['tub', 'gas'] }), oldBlock, oldBlock],
  // Seocho-daero 77-gil
  '4152.4,7163.2,250': [f('dark', '#1d2a3a', { trim: '#2b6f9a', hc: '#2b6f9a', out: ['banner'] }), alice, alice], '4159.9,7167.8,159': [alice, alice],
  '4142.6,7200.1,69': [f('pub', '#2a2422', { hood: 'flat', hc: '#a12a26', out: ['banner', 'menu'] }), f('dark', '#2a2422', { hc: '#a12a26', out: ['banner'] }), ...rep(2, f('grill', '#2c5592', { wall: 'paint', top: 'paint', tc: '#2456a0', win: 'dark', hc: '#2456a0', out: ['banner', 'board', 'tub'] }))],
  '4128.6,7194.9,339': rep(5, f('dark', '#1f1e1d', { hc: '#d8a92c', out: ['banner'] })),
  '4149.7,7217.3,68': [f('dark', '#3a2a24', { hc: '#c9822c', out: ['menu', 'banner'] }), f('pub', '#3a2a24', { hood: 'flat', hc: '#c9822c', out: ['board'] })],
  '4161.6,7234.4,70': [f('dark', '#2b2c2e', { out: ['banner'] }), ...rep(2, f('izakaya', '#8a6848', { wall: 'planks', win: 'solid', hc: '#6c7476', lamp: null, out: ['tub'] })), f('painted', '#a8222a', { wall: 'planks', trim: '#5a1216', win: 'dark', sill: .1, hood: 'cloth', hc: '#b3262c', lamp: null, out: ['menu'] })],
  '4164.6,7257.7,69': [f('snack', '#b39f86', { wall: 'stone', hood: 'flat', hc: '#d8a27c', out: ['menu', 'crates'] }), f('snack', '#b39f86', { wall: 'stone', hood: 'flat', hc: '#d8a27c', out: ['banner'] })],
  '4168.6,7268.6,70': [f('pub', '#4b3a2e', { hood: 'flat', out: ['banner', 'menu'] }), f('snack', '#e7dfca', { hood: 'flat', hc: '#c9a02c', out: ['board'] })],
  '4179.1,7282.5,69': [f('dark', '#4a4743', { wall: 'brick', out: ['board'] }), f('cafe', '#3a3632', { trim: '#3a3632', win: 'counter', sill: .95, hood: 'cloth', hc: '#e3b21c', out: ['board'] }), f('dark', '#4a4743', { wall: 'brick', out: ['menu'] }), ...rep(2, f('clean', '#55514c', { wall: 'brick', sill: .5 }))],
  '4187.7,7305.1,68': [f('shop', '#ece9e2', { trim: '#8d8b86', win: 'dark', sill: .1, hood: 'none', out: ['banner', 'menu'] }), f('shop', '#ece9e2', { trim: '#8d8b86', win: 'dark', sill: .1, hood: 'none', out: ['banner'] }), f('painted', '#e7e2da', { trim: '#8a2a26', hood: 'flat', hc: '#c5322c', out: ['banner', 'board'] })],
  '4188.9,7313.2,114': [f('cafe', '#e2dfd6', { wall: 'paint', hc: '#2c2c2c', out: ['board'] })],
  '4194.7,7338.7,69': [f('dark', '#26272a', { out: ['menu'] }), brickPier({ top: 'paint', tc: '#1f4f93', hood: 'cloth', hc: '#24589c', deep: 1.2, win: 'fold', sill: .25, out: ['crates', 'stools', 'tub'] }), brickPier({ top: 'paint', tc: '#232323', hood: 'cloth', hc: '#a9a59b', win: 'counter', sill: .95, out: ['stools', 'crates'] }), f('dark', '#26272a', { out: ['board'] }), brickPier({ out: ['menu'] }), brickPier({ win: 'dark', out: ['banner'] })],
  '4185.4,7328.4,339': [brickPier({ c: '#5f4236', out: ['banner', 'menu'] }), brickPier({ c: '#5f4236', win: 'dark', out: ['board'] })],
  '4204.9,7362.6,69': rep(4, darkGlass),
  '4276.6,7546.8,70': rep(2, f('painted', '#24417a', { trim: '#1b2f57', sill: .1, lamp: null, out: ['step'] })),
  // Seocho-daero 75-gil
  '4129.6,7227.3,249': [f('clean', '#a8a49b'), f('old', '#9c5a42', { wall: 'tile', win: 'solid', hood: 'none', out: ['step'] }), f('old', '#9c5a42', { wall: 'tile', win: 'solid', hood: 'none', out: ['tub'] })],
  '4119.2,7234.3,69': [_, _, _, f('clean', '#d6d2c8'), f('izakaya', '#6b4a35', { hood: 'cloth', hc: '#c33a44', out: ['deck', 'bench', 'pots'] }), ...rep(2, f('pub', '#5c4230', { wall: 'wood', hood: 'cloth', hc: '#8a6a4c', out: ['deck', 'board'] }))],
  '4151.8,7294.5,248': [f('dark', '#2b2c2e', { out: ['board'] }), ...rep(3, brownAwning)],
  '4159.6,7314.6,249': rep(3, longAwning),
  '4174.2,7339.7,339': rep(4, f('brick', '#4f3f37', { win: 'dark', top: 'paint', tc: '#e9e6de', out: ['banner', 'menu'] })),
  // Teheran-ro 2-gil and 4-gil, Gangnam-daero 84-gil
  '4513.7,7754.6,159': rep(7, ochre), '4523.1,7737,69': rep(6, f('noodle', '#6f4a32', { wall: 'wood', trim: '#9b2f2f', hood: 'cloth', hc: '#2d2d2d', out: ['deck'] })),
  '4533.1,7736.5,249': rep(4, f('clean', '#cfcfca')), '4552.2,7770.9,249': rep(8, blackStone),
  '4636.3,7787.8,250': rep(2, f('snack', '#e0a81a', { wall: 'paint', trim: '#2b2422', tc: '#e0a81a', win: 'big', sill: .5, hood: 'flat', hc: '#b5241f', out: ['menu', 'banner'] })),
  '4642.6,7808.1,248': [f('clean', '#8f9698'), f('snack', '#ece9e2', { hood: 'flat', hc: '#c2322a', out: ['menu'] }), f('painted', '#b8302c', { trim: '#2b2422', out: ['board', 'banner'] })],
  '4622.8,7724.9,338': rep(3, ribbedYellow), '4614.7,7733.3,253': [ribbedYellow],
  '4621,7744.5,252': rep(2, f('noodle', '#c0b29c', { wall: 'tile', top: 'paint', tc: '#a8322c', hood: 'none', out: ['banner', 'board'] })),
  '4586.3,7739.2,339': rep(5, blackStone),
};
/** Puts the fronts of SEEN over the ones in the three area files (each: { walls }). Returns how many walls and bays were set. */
export function lay(files) {
  let walls = 0, bays = 0;
  for (const [key, list] of Object.entries(SEEN)) {
    const [x, z, face] = key.split(',').map(Number), j = files[areaOf(x, z)], old = j.walls.find(w => w.at[0] === x && w.at[1] === z && w.face === face), was = old?.bays || [];
    if (old && was.length !== list.length) throw new Error(`${key}: ${was.length} bays in the file, ${list.length} here`);
    const w = { at: [x, z], face, bays: list.map((o, i) => o ? { ...o } : was[i] ?? null), note: NOTE };
    if (old) Object.assign(old, w); else j.walls.push(w);
    walls++; bays += list.filter(Boolean).length;
  }
  return { walls, bays };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const files = Object.fromEntries(['east', 'west', 'south'].map(a => [a, JSON.parse(fs.readFileSync(src('gangnam-' + a)))])), n = lay(files);
  for (const [a, j] of Object.entries(files)) fs.writeFileSync(src('gangnam-' + a), print(j));
  console.log(n.walls, 'walls with', n.bays, 'fronts seen in the street');
}
