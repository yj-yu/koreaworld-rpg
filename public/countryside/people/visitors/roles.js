// Who visits and works in the grounds outside Seoul, rows for ROLES of ../tasks.js: [task, figure, wardrobe, size against 1.62 m].
// Sizes: children of some 5 to 10 years are 1.07 to 1.39 m tall, toddlers on spring riders .92 to 1.04 m. ESTIMATED: who does what.
import { SWING } from './poses.js';

const KID = [.66, .86];
const SMALL = [.57, .64];
const WOMAN = [.94, 1.01];
const MAN = [.99, 1.06];
const OLD = [.92, .97];

export const VISITOR_ROLES = {
  // playgrounds
  swinger: ['swing', 'swinger', 'kid', [SWING.size, SWING.size]],
  pushing: ['push', 'lady', 'woman', WOMAN],
  seesawer: ['ride', 'kid', 'kid', [.66, .76]],
  toddler: ['ride', 'kid', 'kid', SMALL],
  hanger: ['hang', 'kid', 'kid', [.74, .86]],
  runner: ['run', 'kid', 'kid', KID],
  digger: ['pick', 'kid', 'kid', [.6, .74]],
  slider: ['crouch', 'kid', 'kid', KID],
  topkid: ['bench', 'kid', 'kid', KID],
  playkid: ['talk', 'kid', 'kid', KID],
  mother: ['pram', 'pusher', 'woman', WOMAN],
  // on benches and beside things
  seatedWoman: ['bench', 'lady', 'woman', WOMAN],
  seatedMan: ['bench', 'gent', 'man', MAN],
  seatedGranny: ['bench', 'granny', 'elderWoman', OLD],
  seatedGrandpa: ['bench', 'farmer', 'elderMan', [.96, 1.02]],
  woman: ['talk', 'lady', 'woman', WOMAN],
  man: ['talk', 'gent', 'man', MAN],
  snapper: ['aim', 'holder', 'man', MAN],
  leaningWoman: ['lean', 'lady', 'woman', WOMAN],
  leaningMan: ['lean', 'gent', 'man', MAN],
  reader: ['stand', 'gent', 'man', MAN],
  hiker: ['talk', 'hiker', 'hiker', [.95, 1.05]],
  hikerReads: ['stand', 'hiker', 'hiker', [.95, 1.05]],
  filler: ['fill', 'holder', 'man', MAN],
  drinker: ['eat', 'holder', 'man', MAN],
  binner: ['sort', 'bagger', 'woman', WOMAN],
  owner: ['talk', 'owner', 'man', MAN],
  // gardens
  waterer: ['water', 'waterer', 'farmWoman', WOMAN],
  binder: ['tie', 'worker', 'farmWoman', WOMAN],
  hoer: ['rake', 'raker', 'farmMan', MAN],
  // the shore
  caster: ['cast', 'caster', 'angler', MAN],
  nightCaster: ['cast', 'caster', 'nightAngler', MAN],
  // building sites, quarries, landfills
  guide: ['signal', 'guide', 'builder', MAN],
  rigger: ['hoist', 'guide', 'builder', MAN],
  steelman: ['plant', 'builder', 'builder', MAN],
  bearer: ['bear', 'bearer', 'builder', MAN],
  welder: ['weld', 'welder', 'welder', MAN],
  surveyor: ['sight', 'surveyor', 'builder', MAN],
  builder: ['talk', 'builder', 'builder', MAN],
  foreman: ['stand', 'builder', 'builder', MAN],
  resting: ['floor', 'builder', 'builder', MAN],
  // water parks
  bather: ['wade', 'farmer', 'bather', [.92, 1.05]],
  batherKid: ['wade', 'kid', 'bather', KID],
  rimsitter: ['bench', 'farmer', 'bather', [.92, 1.05]],
  lounger: ['crouch', 'farmer', 'bather', [.92, 1.05]],
  rimkid: ['bench', 'kid', 'bather', KID],
};
