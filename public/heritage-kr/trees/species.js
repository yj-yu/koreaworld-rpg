// The twelve forms of old tree, in the order of `forms` in public/data/heritage-kr/index.json, and the few species that look unlike their form.
// Heights and girths are the middle values of the register (Korea Forest Service). Bark, branching and proportions are typical ones after
// well known old trees of each species; no single tree is surveyed.
//   pool, width      crown pool of the streamer, width as a share of its own
//   bark, upper      colour of the bole and of the limbs
//   flare, flute     how far the root collar widens and how deep the flutes are (shares of the trunk radius); lobes: how many; twist: turns them, radians a metre
//   neck             radius under the first fork as a share of the radius at breast height
//   fork             height of the first fork: [share of the height, least, most metres]
//   limbs            [fewest, most] main limbs; end, out: where they pass into the crown, height and distance as shares of the height; tilt: lean of the crowns
//   low              the lowest side crown as a share of the height
//   lean, bend       lean of the bole (metres sideways per metre at the fork) and its double curve (share of the fork height)
//   arms             most low limbs that reach far out
const FORMS = [
  { key: 'pine', name: '소나무', height: 15, girth: 250, pool: 'pine', width: 1.5, bark: [.35, .27, .22], upper: [.57, .36, .24], flare: .35, flute: .04, lobes: 5, twist: .1, neck: .74, fork: [.32, 1.6, 7.5], limbs: [3, 4], end: .42, out: .13, tilt: .12, low: .72, lean: .16, bend: .085, arms: 1 },
  { key: 'blackpine', name: '곰솔', height: 14, girth: 290, pool: 'pine', width: 1.55, bark: [.25, .22, .2], upper: [.35, .3, .26], flare: .4, flute: .05, lobes: 5, twist: .1, neck: .78, fork: [.26, 1.6, 6], limbs: [3, 5], end: .38, out: .15, tilt: .16, low: .7, lean: .12, bend: .045, arms: 2 },
  { key: 'ginkgo', name: '은행나무', height: 20, girth: 460, pool: 'gink', width: 1.1, bark: [.45, .4, .34], upper: [.46, .42, .36], flare: .4, flute: .11, lobes: 7, twist: .05, neck: .86, fork: [.15, 1.7, 3.4], limbs: [5, 7], end: .3, out: .06, tilt: .12, low: .68, lean: .02, bend: .01, arms: 2 },
  { key: 'zelkova', name: '느티나무', height: 17, girth: 436, pool: 'zelk', width: 1, bark: [.43, .385, .335], upper: [.44, .4, .35], flare: .62, flute: .09, lobes: 5, twist: .12, neck: .84, fork: [.19, 1.7, 4], limbs: [4, 5], end: .31, out: .14, tilt: .19, low: .66, lean: .05, bend: .03, arms: 3 },
  { key: 'hackberry', name: '팽나무', height: 15, girth: 350, pool: 'zelk', width: 1.1, bark: [.5, .485, .445], upper: [.5, .49, .45], flare: .7, flute: .1, lobes: 6, twist: .1, neck: .88, fork: [.16, 1.6, 3.2], limbs: [4, 5], end: .29, out: .17, tilt: .24, low: .62, lean: .07, bend: .04, arms: 3 },
  { key: 'willow', name: '왕버들', height: 15, girth: 408, pool: 'zelk', width: 1.05, bark: [.33, .285, .235], upper: [.37, .33, .27], flare: .45, flute: .1, lobes: 5, twist: .25, neck: .82, fork: [.16, 1.6, 3], limbs: [3, 4], end: .34, out: .2, tilt: .26, low: .66, lean: .34, bend: .05, arms: 2 },
  { key: 'pagodatree', name: '회화나무', height: 16, girth: 330, pool: 'zelk', width: .92, bark: [.35, .315, .275], upper: [.39, .36, .3], flare: .4, flute: .08, lobes: 6, twist: .2, neck: .8, fork: [.22, 1.7, 4.4], limbs: [3, 4], end: .4, out: .12, tilt: .16, low: .74, lean: .12, bend: .035, arms: 1 },
  { key: 'juniper', name: '향나무', height: 10, girth: 220, pool: 'pine', width: 1, bark: [.45, .335, .255], upper: [.5, .39, .3], flare: .35, flute: .16, lobes: 4, twist: 1.1, neck: .8, fork: [.2, 1.4, 2.8], limbs: [3, 4], end: .3, out: .09, tilt: .1, low: .62, lean: .24, bend: .08, arms: 1 },
  { key: 'evergreen', name: '후박나무', height: 12, girth: 220, pool: 'pine', width: 1.6, bark: [.47, .43, .37], upper: [.48, .44, .38], flare: .4, flute: .06, lobes: 5, twist: .1, neck: .85, fork: [.13, 1.4, 2.4], limbs: [4, 6], end: .24, out: .14, tilt: .16, low: .6, lean: .05, bend: .03, arms: 2 },
  { key: 'oak', name: '상수리나무', height: 18, girth: 300, pool: 'zelk', width: .85, bark: [.33, .295, .26], upper: [.38, .345, .3], flare: .35, flute: .06, lobes: 6, twist: .05, neck: .8, fork: [.27, 2, 5.5], limbs: [3, 4], end: .42, out: .1, tilt: .13, low: .76, lean: .04, bend: .02, arms: 1 },
  { key: 'elm', name: '느릅나무', height: 16, girth: 270, pool: 'zelk', width: .95, bark: [.38, .34, .29], upper: [.42, .38, .33], flare: .45, flute: .07, lobes: 5, twist: .1, neck: .82, fork: [.23, 1.7, 4.4], limbs: [3, 5], end: .38, out: .12, tilt: .17, low: .72, lean: .07, bend: .03, arms: 1 },
  { key: 'blossom', name: '배롱나무', height: 8, girth: 200, pool: 'zelk', width: 1.05, bark: [.45, .37, .31], upper: [.48, .4, .34], flare: .35, flute: .12, lobes: 4, twist: .35, neck: .9, fork: [.14, 1.4, 2], limbs: [4, 6], end: .32, out: .16, tilt: .2, low: .7, lean: .1, bend: .05, arms: 0 },
];

// Species inside a form that a walker tells apart at once.
const VARIANTS = [
  [/반송/, { fork: [.1, 1.35, 1.8], limbs: [6, 7], end: .3, out: .16, tilt: .22, low: .8, lean: 0, bend: 0, neck: 1, arms: 0 }],
  [/처진/, { width: 1.8, out: .2, tilt: .3, low: .6, arms: 2 }],
  [/(전나무|잣나무|금송)/, { bark: [.4, .35, .3], upper: [.4, .34, .29], width: .95, fork: [.42, 2, 14], limbs: [1, 1], end: .5, lean: 0, bend: 0, arms: 0, neck: .7, twist: 0, flute: .04 }],
  [/배롱/, { bark: [.7, .56, .44], upper: [.72, .6, .48] }],
  [/모과/, { bark: [.5, .47, .36], upper: [.54, .47, .35], flute: .2 }],
  [/동백/, { bark: [.58, .55, .49], upper: [.6, .57, .51] }],
  [/굴참/, { bark: [.43, .39, .34], flute: .11 }],
  [/수양/, { tilt: .34, width: .95 }],
];

/** Everything that shapes a tree of this form number and species. */
export function speciesOf(form, species = '') {
  const base = FORMS[form] || FORMS[3], variant = VARIANTS.find(([word]) => word.test(species));
  return variant ? { ...base, ...variant[1] } : base;
}

export const FORM_COUNT = FORMS.length;

const TREE_WORD = /(개비자|비자|측백|노간주|눈향|향|처진소|소|섬잣|잣|은행|느티|검팽|산팽|팽|푸조|왕버들|버드|회화|주엽|아까시|동백|후박|녹|상수리|굴참|갈참|졸참|떡갈|서어|느릅|이팝|음|물푸레|말채|비술|시무|배롱|산돌배|돌배|모과|감|매실|전)나무|곰솔|반송|금송|왕버들/;

/** Plain species name for the notice: the register sometimes holds the name of the monument there ("화순야사리느티나무"). */
export function plainSpecies(species, label, F) {
  const plain = !species || species === label || /[리동면]의?.{2,}(나무|곰솔)$/.test(species) || /^(청송|하송)$/.test(species);
  return plain ? (`${species} ${label}`.match(TREE_WORD)?.[0] || F.name) : species;
}
