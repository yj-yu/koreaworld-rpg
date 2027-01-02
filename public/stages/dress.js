// What the performers wear and hold: shapes for the parts of figure.js. Drawn by eye after descriptions: farmers' bands in white with a dark vest and sashes in
//   three colours, a felt hat with a streamer or a paper peak with flowers; the tightrope walker with a fan; hoops of beona spun on a stick
//   (Encyclopedia of Korean Culture E0053663, E0029931, E0027077; Wikipedia, Namsadang, Sangmo).
import { ARM, FOREARM, HEAD, SHIN, SHIN_LONG, THIGH, THIGH_LONG, UPPER } from './figure.js';
import { MASKS, mask } from './masks.js';

const SKIN = 0xc99474, HAIR = 0x17130f, WHITE = 0xf1ede2, INDIGO = 0x20304e, RED = 0xc02a30, BLUE = 0x2458a8, YELLOW = 0xe2b53a, FELT = 0x1c1a1b, WOOD = 0x8a5f36, SKINHEAD = 0xe9dfc4, BRASS = 0xc9992f;
const at = (y, x, z, rx, rz, c) => [x, y, z, rx, rz, c];

/** robe: jacket, hem: how far it hangs below the hips, skirt, vest, legs, bands: sashes in three colours, cuffs: long white sleeves over the hands */
export const LOOKS = {
  soe: { robe: WHITE, vest: INDIGO, bands: 1, hat: 'plume', hold: 'gong' },
  jing: { robe: WHITE, vest: INDIGO, bands: 1, hat: 'peak', hold: 'biggong' },
  janggu: { robe: WHITE, vest: INDIGO, bands: 1, hat: 'peak', hold: 'janggu' },
  buk: { robe: WHITE, vest: INDIGO, bands: 1, hat: 'peak', hold: 'buk' },
  sogo: { robe: WHITE, vest: INDIGO, bands: 1, hat: 'felt', hold: 'sogo' },
  hand: { robe: WHITE, vest: INDIGO, bands: 1, hat: 'plume' },
  child: { robe: 0x3f8a55, skirt: RED, sash: YELLOW, hat: 'peak' },
  walker: { robe: WHITE, vest: 0x2f6f8a, sash: RED, hat: 'plume', hold: 'fan' },
  drummer: { robe: WHITE, hat: 'towel', hold: 'buk' },
  farmer: { robe: WHITE, hat: 'towel' },
  gentleman: { robe: WHITE, hem: .52, sash: 0x3a4a5a, hat: 'gat', hold: 'fan' },
  sangjwa: { robe: WHITE, hem: .5, sash: RED, cuffs: WHITE, hat: 'white' },
  mokjung: { robe: 0x4d5a72, hem: .3, sash: RED, cuffs: WHITE },
  nojang: { robe: 0x77756e, hem: .55, sash: RED, cuffs: 0xd8d2c0, hat: 'cone' },
  somu: { robe: 0xe5c54a, skirt: 0xb8343a, cuffs: WHITE },
  malttugi: { robe: 0x4f8a72, hem: .18, sash: RED, hat: 'paeraengi', hold: 'whip' },
  yangban: { robe: WHITE, hem: .52, sash: 0x3a4a5a, hat: 'gat', hold: 'fan' },
  halmi: { robe: 0xcfc8b4, skirt: 0x8d8672, hat: 'towel' },
  yeonggam: { robe: 0xdcd6c6, hem: .4, sash: 0x4a4a4a, hat: 'gat' },
  lionhead: { mane: 1 }, lionback: { mane: 1 },
};
const FACE = { sangjwa: 'white', mokjung: 'red', nojang: 'black', somu: 'lady', malttugi: 'servant', yangban: 'noble', halmi: 'crone', yeonggam: 'old' };

/** What draws one performer, in small parts: (T) => shapes. role: key of LOOKS */
export function dress(b, role) {
  const k = LOOKS[role], h = b + HEAD;
  if (k.mane) return [T => hide(T, b, role), ...[0, 1, 2].map(i => T => hair(T, b, role, i)), ...role === 'lionhead' ? [T => lionFace(T, h), T => mane(T, h, 0), T => mane(T, h, 1)] : []];
  return [T => torso(T, b, k), T => limbs(T, b, k, 0), T => limbs(T, b, k, 1), FACE[role] ? T => mask(T, h, MASKS[FACE[role]]) : T => face(T, h), ...k.hat ? [T => HATS[k.hat](T, h)] : [], ...k.hold ? [T => HOLD[k.hold](T, b)] : []];
}
/** The same person as a few plain forms: nobody sees them, they throw the shadow */
export function shade(T, b, role) {
  const k = LOOKS[role], w = k.mane ? .33 : .18, low = k.skirt ? -.78 : -(k.hem ?? .06) - .04;
  T.skin(b, [at(low, 0, 0, k.skirt ? .36 : w + (k.hem > .2 ? .06 : 0), k.skirt ? .34 : w, 0), at(.12, 0, 0, w, w * .8), at(.55, 0, 0, w * .8, w * .55)], 5);
  T.skin(b + HEAD, [at(-.04, 0, 0, .06, .06, 0), at(.17, 0, 0, k.mane ? .28 : .09, k.mane ? .28 : .1), at(k.mane ? .4 : .33, 0, 0, .04, .05)], 5);
  if (WIDE[k.hat]) T.skin(b + HEAD, [at(.2, 0, 0, WIDE[k.hat], WIDE[k.hat], 0), at(.22, 0, 0, .09, .09)], 6);
  for (let i = 0; i < 2; i++) {
    if (!k.mane) T.skin(b + ARM[i], [at(.02, 0, 0, .058, .058, 0), at(-UPPER, 0, 0, .055, .055)], 3).skin(b + FOREARM[i], [at(0, 0, 0, .055, .055, 0), at(k.cuffs ? -.7 : -.3, 0, 0, .05, .035)], 3);
    T.skin(b + THIGH[i], [at(.02, 0, 0, .09, .1, 0), at(-THIGH_LONG, 0, 0, .075, .078)], 3).skin(b + SHIN[i], [at(0, 0, 0, .074, .077, 0), at(-SHIN_LONG - .04, 0, .03, .05, .09)], 3);
  }
  if (k.hold === 'janggu' || k.hold === 'buk') T.skin(b, [[-.25, .03, .28, .15, .15, 0], [.25, .03, .28, .15, .15]], 5, false);
}
const WIDE = { felt: .17, plume: .17, gat: .23, paeraengi: .18 };
/** a strip of cloth that is only seen from outside */
const cloth = (T, b, c, x, y, z, w, h, o = {}) => T.geo(b, new T.THREE.PlaneGeometry(w, h), c, x, y, z, { ...o, ry: z < 0 ? Math.PI : 0 });

function torso(T, b, { robe, vest = robe, hem = .06, skirt, sash, bands }) {
  if (skirt) T.skin(b, [at(-.78, 0, 0, .36, .34, skirt), at(-.3, 0, 0, .29, .26), at(.12, 0, 0, .18, .14), at(.27, 0, 0, .17, .125, robe), at(.48, 0, -.01, .175, .105), at(.555, 0, -.01, .07, .065)], 9);
  else T.skin(b, [at(-hem - .04, 0, 0, hem > .2 ? .25 : .19, hem > .2 ? .21 : .15, robe), at(.02, 0, .01, .18, .145), at(.12, 0, .01, .168, .13), at(.32, 0, 0, .185, .125, vest), at(.48, 0, -.01, .178, .105), at(.555, 0, -.01, .068, .065, robe)], 9);
  cloth(T, b, WHITE, 0, .5, .1, .05, .1, { rx: -.2 });
  if (sash) T.skin(b, [at(.1, 0, .01, .182, .143, sash), at(.155, 0, .01, .18, .141)], 9); if (sash) cloth(T, b, sash, .07, -.1, .167, .045, .42, { rx: -.06 });
  if (!bands) return;
  // two sashes over the shoulders cross on chest and back, the third goes round the waist
  T.skin(b, [at(.07, 0, .01, .183, .144, YELLOW), at(.13, 0, .01, .18, .141)], 9);
  for (const [c, s] of [[RED, 1], [BLUE, -1]]) for (const z of [.132, -.13]) cloth(T, b, c, 0, .31, z * 1.05, .055, .44, { rz: z < 0 ? -s * .62 : s * .62 });
  for (const [c, x] of [[RED, -.09], [BLUE, 0], [YELLOW, .09]]) cloth(T, b, c, x, -.14, -.177, .05, .4, { rx: -.08 });
}
function limbs(T, b, { robe, legs = 0xe9e4d8, cuffs, vest }, i) {
    const arm = vest ? WHITE : robe;
    T.skin(b + ARM[i], [at(.02, 0, 0, .058, .06, arm), at(-UPPER - .02, 0, 0, .055, .055)], 5);
    T.skin(b + FOREARM[i], [at(.03, 0, 0, .055, .055, arm), at(-.19, 0, 0, .058, .056), at(-.2, 0, 0, .034, .03, SKIN), at(-.31, 0, .006, .03, .022)], 5);
    if (cuffs) T.skin(b + FOREARM[i], [at(-.17, 0, 0, .06, .05, cuffs), at(-.4, 0, .02, .085, .03), at(-.72, 0, .05, .1, .014)], 5);
    T.skin(b + THIGH[i], [at(.06, 0, 0, .09, .1, legs), at(-THIGH_LONG - .02, 0, 0, .072, .075)], 6);
    T.skin(b + SHIN[i], [at(.03, 0, 0, .074, .077, legs), at(-.27, 0, -.003, .055, .06), at(-.38, 0, 0, .042, .046, WHITE)], 6);
    T.skin(b + SHIN[i], [at(-SHIN_LONG - .045, 0, .045, .042, .125, 0xe8e2d2), at(-SHIN_LONG + .015, 0, .015, .035, .07)], 6);
}
function face(T, h) {
  T.skin(h, [at(-.04, 0, 0, .05, .052, SKIN), at(.045, 0, .012, .058, .066), at(.13, 0, .014, .074, .086), at(.2, 0, .006, .072, .084), at(.265, 0, 0, .03, .035, HAIR)], 7);
  T.skin(h, [at(.06, 0, -.035, .068, .062, HAIR), at(.16, 0, -.026, .081, .084), at(.25, 0, -.015, .066, .073), at(.285, 0, -.01, .012, .012)], 6);
  T.box(h, SKIN, 0, .105, .1, .024, .045, .026, { rx: -.2 });
  for (const s of [-1, 1]) { cloth(T, h, HAIR, s * .031, .135, .1, .026, .009, { rx: -.1 }); cloth(T, h, HAIR, s * .032, .158, .099, .032, .008); }
  cloth(T, h, 0x9c5a4a, 0, .066, .088, .036, .009);
}

const HATS = {
  /** felt hat; the streamer of ribbon.js starts at the bead on top */
  felt(T, h) { T.skin(h, [at(.19, 0, 0, .165, .175, FELT), at(.2, 0, 0, .095, .105), at(.29, 0, 0, .085, .092), at(.325, 0, 0, .02, .02)], 9).box(h, RED, 0, .212, 0, .2, .02, .215).box(h, BRASS, 0, .35, 0, .022, .05, .022); for (const s of [-1, 1]) T.box(h, RED, s * .085, .07, .02, .012, .2, .012); },
  plume(T, h) { HATS.felt(T, h); T.skin(h, [at(.36, 0, 0, .012, .012, WHITE), at(.43, 0, .02, .085, .085), at(.5, 0, .03, .07, .07), at(.54, 0, .03, .01, .01)], 8); },
  /** peak of folded paper with paper flowers */
  peak(T, h) {
    T.skin(h, [at(.165, 0, 0, .1, .12, WHITE), at(.29, 0, 0, .05, .1), at(.38, 0, 0, .012, .03)], 7);
    // five heads of ruffled paper, a wide lighter one round a small dark one
    [[0, .41, -.01, RED], [.085, .3, .055, YELLOW], [-.085, .3, .055, 0xe58aa8], [.085, .3, -.075, 0xe58aa8], [-.085, .3, -.075, YELLOW], [0, .3, .12, WHITE]].forEach(([x, y, z, c]) => T.skin(h, [at(y - .05, x, z, .035, .035, c), at(y, x, z, .08, .08), at(y + .045, x, z, .02, .02)], 5));
  },
  gat(T, h) { T.skin(h, [at(.215, 0, 0, .23, .23, FELT), at(.228, 0, 0, .085, .09), at(.36, 0, 0, .072, .075), at(.365, 0, 0, .01, .01)], 12); },
  paeraengi(T, h) { T.skin(h, [at(.2, 0, 0, .18, .18, 0xb99a5c), at(.215, 0, 0, .09, .095), at(.3, 0, 0, .07, .075), at(.32, 0, 0, .01, .01)], 10); for (const s of [-1, 1]) T.skin(h, [at(.25, s * .08, .02, .01, .01, WHITE), at(.29, s * .1, .02, .045, .045), at(.33, s * .1, .02, .01, .01)], 6); },
  cone(T, h) { T.skin(h, [at(.16, 0, -.01, .12, .13, 0x8f8b80), at(.3, 0, -.02, .08, .085), at(.45, 0, -.03, .01, .01)], 8); },
  white(T, h) { T.skin(h, [at(.12, 0, -.02, .115, .12, WHITE), at(.28, 0, -.01, .075, .1), at(.42, 0, 0, .01, .02)], 8); },
  towel(T, h) { T.skin(h, [at(.165, 0, 0, .088, .1, WHITE), at(.215, 0, 0, .086, .098)], 9).box(h, WHITE, .04, .19, -.11, .05, .05, .04); },
};
const stick = (T, b, z = .1, long = .3) => T.skin(b, [[0, -.27, -.03, .009, .009, WOOD], [0, -.27, z + long - .1, .009]], 5, false);
/** the stick and the leather hoop that is spun on it */
export const hoopStick = (T, b) => T.skin(b, [[0, -.25, 0, .011, .011, WOOD], [0, .8, 0, .007]], 5, false);
export const hoop = (T, b) => { T.skin(b, [[0, 0, 0, .2, .2, SKINHEAD], [0, .012, 0, .2, .2]], 14).skin(b, [[0, -.02, 0, .2, .2, RED], [0, .03, 0, .215, .215], [0, .032, 0, .2, .2]], 14); for (const [c, a] of [[BLUE, 0], [YELLOW, 1.05], [RED, 2.1]]) T.box(b, c, 0, .016, 0, .36, .006, .05, { ry: a }); };
const HOLD = {
  gong(T, b) { T.skin(b + FOREARM[0], [[-.03, -.33, .02, .1, .1, BRASS], [.01, -.33, .02, .105, .105]], 11, false); stick(T, b + FOREARM[1], .1, .2); T.box(b + FOREARM[1], WOOD, 0, -.27, .2, .035, .035, .03); },
  biggong(T, b) { T.skin(b + FOREARM[0], [[-.05, -.52, .02, .19, .19, 0xb98a2a], [.03, -.52, .02, .2, .2]], 13, false).box(b + FOREARM[0], RED, 0, -.31, .02, .012, .1, .012); stick(T, b + FOREARM[1], .1, .24); T.skin(b + FOREARM[1], [[0, -.27, .2, .02, .02, RED], [0, -.27, .25, .04, .04], [0, -.27, .3, .02]], 6, false); },
  /** the hourglass drum hangs in front of the hips, the deep side to the left */
  janggu(T, b) {
    T.skin(b, [[-.3, .03, .27, .135, .135, SKINHEAD], [-.29, .03, .27, .14, .14, RED], [-.17, .03, .27, .115, .115], [-.05, .03, .27, .045, .045], [.05, .03, .27, .045], [.17, .03, .27, .12, .12], [.29, .03, .27, .14, .14], [.3, .03, .27, .135, .135, SKINHEAD]], 9, false);
    for (const x of [-.305, .305]) T.skin(b, [[x, .03, .27, .16, .16, SKINHEAD], [x * 1.03, .03, .27, .16, .16]], 11, false);
    for (let i = 0; i < 6; i++) { const a = i / 3 * Math.PI; T.skin(b, [[-.3, .03 + Math.cos(a) * .15, .27 + Math.sin(a) * .15, .005, .005, WHITE], [.3, .03 + Math.cos(a) * .15, .27 + Math.sin(a) * .15, .005]], 3, false); }
    T.box(b, WHITE, .02, .27, .15, .05, .5, .012, { rz: -.55, rx: -.25 }); stick(T, b + FOREARM[1], .06, .3); stick(T, b + FOREARM[0], .04, .24); T.box(b + FOREARM[0], WOOD, 0, -.27, .19, .045, .045, .045);
  },
  buk(T, b) { T.skin(b, [[-.17, .02, .3, .19, .19, SKINHEAD], [-.16, .02, .3, .2, .2, 0x9a4a26], [0, .02, .3, .215, .215], [.16, .02, .3, .2, .2], [.17, .02, .3, .19, .19, SKINHEAD], [.172, .02, .3, .01, .01]], 9, false).skin(b, [[-.17, .02, .3, .19, .19, SKINHEAD], [-.172, .02, .3, .01, .01]], 9, false); T.box(b, WHITE, .02, .28, .15, .05, .5, .012, { rz: -.5, rx: -.25 }); stick(T, b + FOREARM[1], .08, .34); },
  sogo(T, b) { T.skin(b + FOREARM[0], [[-.025, -.42, .02, .1, .1, SKINHEAD], [-.022, -.42, .02, .108, .108, RED], [.022, -.42, .02, .108], [.025, -.42, .02, .1, .1, SKINHEAD]], 11, false).box(b + FOREARM[0], WOOD, 0, -.28, .02, .022, .1, .022); stick(T, b + FOREARM[1], .06, .24); },
  fan(T, b) { for (let i = 0; i < 7; i++) T.box(b + FOREARM[1], i % 2 ? WHITE : 0xe9d9b0, (i - 3) * .045, -.42 + Math.abs(i - 3) * .018, .012, .05, .26, .005, { rz: (i - 3) * .24 }); },
  whip(T, b) { T.skin(b + FOREARM[1], [[0, -.27, -.05, .012, .012, WOOD], [0, -.27, .5, .008, .008, WOOD], [0, -.4, .8, .005, .005, RED]], 5, false); },
};
/** Two people under one hide of white hair: the first carries the head, the second is the back (E0042860, scene 1) */
function hide(T, b, role) {
  const HIDE = 0xece6d8, head = role === 'lionhead';
  T.skin(b, [at(-.26, 0, -.02, .33, .3, HIDE), at(.05, 0, -.04, .36, .33), at(.4, 0, -.02, .35, .31), ...(head ? [at(.62, 0, .02, .2, .2)] : [at(.75, 0, 0, .34, .3), at(1.02, 0, .02, .28, .25), at(1.1, 0, .02, .1, .1)])], 9);
  for (let i = 0; i < 2; i++) { T.skin(b + THIGH[i], [at(.06, 0, 0, .12, .13, HIDE), at(-THIGH_LONG, 0, 0, .1, .1)], 7); T.skin(b + SHIN[i], [at(.03, 0, 0, .1, .1, HIDE), at(-.32, 0, 0, .09, .1), at(-.44, 0, .05, .07, .15, 0xcbbf9f)], 7); }
  if (!head) { T.skin(b, [at(-.2, 0, -.34, .05, .05, HIDE), at(-.05, 0, -.55, .04, .04), at(.2, 0, -.6, .09, .09), at(.3, 0, -.6, .01, .01)], 6); return; }
}
function hair(T, b, role, part) {
  const head = role === 'lionhead';
  for (let i = part; i < (head ? 22 : 34); i += 3) { const a = i * 2.4, y = -.2 + (i % 9) * (head ? .09 : .13); T.box(b, i % 3 ? 0xf6f2e8 : 0xd9cfba, Math.sin(a) * .35, y, Math.cos(a) * .32, .05, .3, .03, { ry: a, rx: -.18 }); }
}
function lionFace(T, h) {
  T.skin(h, [at(-.12, 0, .12, .24, .22, RED), at(.06, 0, .14, .3, .27), at(.26, 0, .1, .28, .25), at(.4, 0, .04, .12, .12)], 11);
  T.box(h, 0x7a1f1c, 0, -.05, .36, .3, .06, .16).box(h, 0x7a1f1c, 0, -.17, .32, .26, .05, .16, { rx: .2 }); for (let i = 0; i < 6; i++) T.box(h, WHITE, (i - 2.5) * .045, -.1, .42, .03, .04, .02);
  T.box(h, YELLOW, 0, .07, .42, .1, .08, .08);
  for (const s of [-1, 1]) { T.skin(h, [[s * .12, .17, .33, .065, .065, WHITE], [s * .12, .17, .39, .055, .055], [s * .12, .17, .4, .025, .025, FELT], [s * .12, .17, .405, .005, .005]], 8, false); T.box(h, FELT, s * .12, .26, .35, .13, .03, .04, { rz: s * .25 }).box(h, RED, s * .29, .3, .05, .05, .14, .1, { rz: -s * .5 }); }
}
function mane(T, h, part) {
  for (let i = part; i < 22; i += 2) { const a = i / 22 * 2 * Math.PI; T.box(h, i % 2 ? 0xf6f2e8 : 0xd9cfba, Math.sin(a) * .3, .13 + Math.cos(a) * .3, .02, .07, .22, .05, { rz: -a }); }
}
