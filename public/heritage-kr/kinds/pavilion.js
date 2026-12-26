// Pavilions and halls of the register whose names end in -jeong, -nu, -dae, -heon, -gak, -jeongsa.
// Read from the name: which of the forms below is built, six or eight sides (육각정, 팔각정), two floors for -nu and gate halls.
// Typical: plans of 3 x 2 bays, a wooden floor with a railing, a heated room in the middle of the pavilions scholars built (much of Jeolla and
// Gyeongsang), hip and gable roofs; small shrines have one or three closed bays under a gable. Sizes are a little under the real ones where
// the open ground is small. Which open or roomed plan a -jeong gets follows the seed: an estimate, as are all ornaments.
// Some names of this kind are no buildings: inscribed rocks, wells, coastal gun forts and towers, see parts/strongpoint.js and parts/rock.js.
import { hash } from '../../nature/kit.js';
import { hall } from '../parts/hall.js';
import { plaque, GREEN, OLD, RED, WOOD } from '../parts/timber.js';
import { shrineGate } from '../parts/shrine.js';
import { fort, lighthouse, watchtower } from '../parts/strongpoint.js';
import { inscribed, raingauge, well } from '../parts/rock.js';
const { min } = Math;

/** The form a name asks for. Order matters: the more special word wins. */
const NAMES = [
  ['none', /문헌|동굴|식물지대|용암지대|촛대|사적 ?지대|석련대/],
  ['light', /등대/], ['watch', /망루$/], ['fort', /돈대|포대$|고루$|좌대/],
  ['gauge', /측우대/], ['well', /석정$|어의정$|나정$|몽고정|명정$/],
  ['rock', /석각|암각|태종대|월영대|봉황대|명월대|명옥대|수승대|문학대|어사대|의상대석|추천대|자천대|영괴대|운구대|수심대|만경대|남경대|홍서대|삼인대/],
  ['honour', /(충|효|열|효정|정충|충신|효열|정렬|부정|삼충|칠충|오정|묘)각$/],
  ['shrine', /(산신|산령|칠성|삼성|천왕|아랑|어서|어필|어사|판|봉령|보덕|충의|유의|조양|추모|처사|삼은)각/],
  ['hall', /동헌|아문|헌$|헌정$|소호헌|별장|분견대|별서|종택|고택|초당|정자각|유회당|금병/],
  ['tower', /(누|루|장대|종루)$|문루|우화각|능파각|탄금대|관덕정|연북정/],
  ['study', /정사|서재/],
  ['six', /육각/], ['eight', /팔각/],
];
const OPEN = [['room', .42], ['open', .62], ['gable', .72], ['square', .84], ['six', .9], ['eight', .95], ['thatch', 1]];

/** Which form a site gets: from its name, for plain pavilions from the seed. */
export function formOf(name = '', seed = 0) {
  const clean = name.trim(), hit = NAMES.find(([, word]) => word.test(clean));
  return hit ? hit[0] : OPEN.find(([, share]) => hash(seed, 21) < share)[0];
}

/** The word on the name board, or '' where the building's own name cannot be told from the place name before it. */
export function boardWord(name = '') {
  const word = name.trim().split(/[ ,.]/).at(-1);
  if (word.length <= 4) return word.length > 1 ? word : '';
  return word.length > 6 ? '' : word.endsWith('정사') ? word.slice(-4) : /[정루헌대각]$/.test(word) ? word.slice(-3) : '';
}

const PLAN = {
  room: [5.1, 3.4], open: [4.9, 3.2], gable: [4.9, 3], square: [3.1, 3.1], six: [3.6, 3.6], eight: [4, 4], thatch: [3.4, 2.8],
  tower: [5.2, 3.5], hall: [5.6, 3.2], study: [5.4, 3], shrine: [3, 2.2], honour: [2.6, 2.2],
  none: [1, 1], light: [3, 3], watch: [3.6, 3.6], fort: [6.4, 3], gauge: [1.4, 1.4], well: [2.6, 2.6], rock: [4.2, 2.8],
};
export const foot = ({ seed, name }) => PLAN[formOf(name, seed)];

const PAINTED = [.46, .23, .17];
const rail = () => 'rail';
const painted = seed => hash(seed, 22) < .3;

/** Plans of the timber forms: what hall() needs, with w and d filled in from PLAN. */
const TIMBER = {
  room: (w, d) => ({ nx: 3, nz: 2, floor: .75, room: [-w / 6, w / 6, -d / 2 + .05, d * .16], fill: (side, bay) => side === 0 && bay === 1 ? 'open' : side === 2 && bay === 1 ? 'open' : 'rail', roof: { form: 'half' } }),
  open: () => ({ nx: 3, nz: 2, floor: .7, fill: (side, bay) => side === 0 && bay === 1 ? 'open' : 'rail', roof: { form: 'half' } }),
  gable: () => ({ nx: 3, nz: 1, floor: .6, fill: (side, bay) => side === 2 ? 'wall' : side === 0 && bay === 1 ? 'open' : 'rail', roof: { form: 'gable', over: .75 } }),
  square: w => ({ floor: .6, r: w / Math.SQRT2, sides: 4, fill: side => side ? 'rail' : 'open', roof: { form: 'tent' } }),
  six: w => ({ floor: .5, r: w / 2, sides: 6, fill: side => side ? 'rail' : 'open', roof: { form: 'tent' } }),
  eight: w => ({ floor: .5, r: w / 2, sides: 8, fill: side => side ? 'rail' : 'open', roof: { form: 'tent' } }),
  thatch: () => ({ nx: 1, nz: 1, floor: .5, high: 2, fill: side => side ? 'rail' : 'open', roof: { form: 'thatch' } }),
  tower: () => ({ nx: 3, nz: 2, floor: 2.1, high: 2.2, thick: .27, fill: rail, roof: { form: 'half', over: 1, lift: .38 } }),
  hall: (w, d) => ({ nx: 3, nz: 1, terrace: .3, floor: .4, room: [-w / 2 + .05, -w / 6, -d / 2 + .1, d / 2 - .1], fill: (side, bay) => side === 0 ? (bay === 2 ? 'door' : 'open') : side === 2 ? 'wall' : 'wall', roof: { form: 'half', over: .85 } }),
  study: w => ({ nx: 3, nz: 1, terrace: .2, floor: .4, closed: true, high: 2.1, fill: (side, bay) => side === 0 ? 'door' : 'wall', roof: { form: w > 5 ? 'gable' : 'half', over: .75 } }),
  shrine: () => ({ nx: 1, nz: 1, terrace: .25, closed: true, high: 2.1, fill: side => side ? 'wall' : 'door', roof: { form: 'gable', over: .65 } }),
};

function* timber(P, form, { seed, name }) {
  const [w, d] = PLAN[form], bright = form === 'shrine' || form === 'tower' || painted(seed);
  const spec = { w, d, seed, wood: form === 'shrine' ? RED : bright ? PAINTED : hash(seed, 23) < .5 ? WOOD : OLD, trim: bright ? PAINTED : WOOD, wings: bright && GREEN, ...TIMBER[form](w, d) };
  spec.high = (spec.high || 2.2) + .2 * hash(seed, 24);
  const B = yield* hall(P, spec), word = boardWord(name);
  if (word) plaque(P.near, P.out, P.at, 0, B.beam - .3, (spec.sides ? spec.r * Math.cos(Math.PI / spec.sides) : B.front) + .14, word, { high: .34 });
}

const OTHER = { light: lighthouse, watch: watchtower, fort, gauge: raingauge, well, rock: inscribed, honour: shrineGate };

export function* make({ far, near, out, at, seed, name }) {
  const form = formOf(name, seed), P = { far, near, out, at };
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  if (form === 'none') return;
  if (OTHER[form]) yield* OTHER[form](P, { seed, name, word: boardWord(name), size: PLAN[form] });
  else yield* timber(P, form, { seed, name });
}
