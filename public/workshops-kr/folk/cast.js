// Who works at the crafts: what they hold and how they move. Bodies, joints and the search for the arms are those of public/countryside/people; a task is a loop of four
// key poses told by the legs, the bow of the back and the places of the palms over the ground the feet stand on, in metres.
// ESTIMATED: all poses, after how the work is described: a sheet takes two dips of the screen (koreancenter.or.kr 1443194), smiths strike in turn
// (news.knn.co.kr 131826), cloth goes into the jar and out into the air (encykorea E0067256).
import { TOOL } from '../../countryside/people/body.js';
import { GEAR, IRON, LOAD, STRAW } from '../../countryside/people/dress.js';
import { TASKS as FARM, solve } from '../../countryside/people/poses.js';

const T = TOOL + .5;
const UPRIGHT = { thigh: 0, knee: 0 };
const BOWED = { thigh: .32, knee: .34 };
const HEELS = FARM.stir.legs;
const FLOOR = FARM.floor.legs;
const STOOL = FARM.mend.legs;
const BENCH = { pRoot: .54, thigh: 1.32, knee: 1.5, pSplay: .16 };

export const SLEDGE = .85; // from the grip to the head

/** Everything is made hanging down from the right palm, or for the screen reaching ahead of it */
const TOOLS = {
  sledge(m) {
    m.box([-.016, -SLEDGE, -.016], [.016, .22, .016], GEAR, T);
    m.box([-.045, -SLEDGE - .05, -.1], [.045, -SLEDGE + .04, .1], IRON, T);
  },
  /** Frame and bamboo mat of the paper screen, held at its near edge with both hands .9 m apart */
  screen(m) {
    m.box([-.35, -.012, .03], [1.25, .008, .93], LOAD, T);
    for (const [a, b] of [[[-.37, -.03, 0], [1.27, .02, .04]], [[-.37, -.03, .92], [1.27, .02, .96]], [[-.38, -.03, .03], [-.34, .02, .94]], [[1.24, -.03, .03], [1.28, .02, .94]]]) m.box(a, b, GEAR, T);
  },
  log(m) { m.box([-.04, -.04, -.12], [.04, .04, .5], STRAW, T); },
  cloth(m) {
    const P = [[-.03, .02, 0], [.32, .02, .02], [.3, -.62, .05], [-.05, -.58, -.02]];
    m.flat(P, T, LOAD, [0, .3, 1]);
  },
  paddle(m) {
    m.box([-.016, -1, -.016], [.016, .3, .016], GEAR, T);
    m.box([-.06, -1.12, -.01], [.06, -.8, .01], GEAR, T);
  },
  stick(m) { m.box([-.025, -.52, -.025], [.025, .05, .025], GEAR, T); },
  strip(m) { m.box([-.6, -.006, -.012], [.5, .004, .012], STRAW, T); },
  shuttle(m) { m.box([-.02, -.03, -.13], [.03, .01, .13], GEAR, T); },
};

/** legs, what all keys share, keys; cycle in seconds */
export const TASKS = {
  stoke: {
    legs: BOWED, cycle: 6, all: { pTool: 0 },
    keys: [{ r: [-.42, .5, .22], l: [.1, .55, .4], pBend: .85, pTwist: -.5 }, { r: [-.16, .92, .36], l: [.06, .9, .42], pBend: .18, pTwist: -.1 }, { r: [-.06, .62, .64], l: [.14, .72, .5], pBend: .8 }, { r: [-.2, .95, .3], l: [.2, 1, .25], pBend: .1, pNod: .2 }],
  },
  lift: {
    legs: UPRIGHT, cycle: 7, all: { pNod: .45 },
    keys: [{ r: [-.45, .86, .36], l: [.45, .86, .36], pBend: .42, pTool: -.3 }, { r: [-.45, 1.08, .34], l: [.45, 1.08, .34], pBend: .14, pTool: .05 }, { r: [-.32, .88, .38], l: [.58, .88, .36], pBend: .36, pTool: -.14, pTwist: .06 }, { r: [-.55, 1.1, .32], l: [.35, 1.12, .34], pBend: .12, pTool: .28, pTwist: -.06 }],
  },
  strike: {
    legs: BOWED, cycle: 1.8, all: { pNod: .3 },
    keys: [{ r: [-.12, 1.32, .2], l: [.1, 1.14, .26], pTool: 2.6, pBend: .05 }, { r: [-.1, 1.42, .16], l: [.12, 1.22, .22], pTool: 2.85, pBend: 0 }, { r: [-.05, .76, .39], l: [.05, .92, .22], pTool: .85, pBend: .6 }, { r: [-.08, 1.0, .34], l: [.06, 1.05, .2], pTool: 1.5, pBend: .3 }],
  },
  hold: {
    legs: HEELS, cycle: 5.4, all: { pBend: .4, pNod: .25, pTool: 1.35 },
    keys: [{ r: [-.08, .34, .56], l: [.08, .38, .5] }, { r: [-.05, .35, .57], l: [.1, .38, .5] }, { r: [-.1, .36, .53], l: [.06, .4, .48] }, { r: [-.06, .34, .56], l: [.1, .38, .5] }],
  },
  weave: {
    legs: BENCH, cycle: 2.6, all: { pBend: .12, pNod: .4, pTool: 1.5 },
    keys: [{ r: [-.3, .74, .36], l: [.14, .74, .4], pTwist: -.05 }, { r: [-.1, .74, .42], l: [.3, .74, .36], pTwist: .08 }, { r: [-.12, .82, .52], l: [.12, .82, .52] }, { r: [-.14, .78, .34], l: [.14, .78, .34], pBend: .02 }],
  },
  dip: {
    legs: BOWED, cycle: 8, all: { pNod: .3 },
    keys: [{ r: [-.12, .62, .6], l: [.16, .66, .58], pBend: .85 }, { r: [-.08, .52, .62], l: [.2, .56, .6], pBend: 1 }, { r: [-.1, 1.05, .46], l: [.18, 1.02, .46], pBend: .3 }, { r: [-.14, 1.12, .42], l: [.2, 1.1, .42], pBend: .22, pTwist: .1 }],
  },
  stir: {
    legs: UPRIGHT, cycle: 3.4, all: { pBend: .3, pNod: .35, pTool: .1 },
    keys: [{ r: [-.16, 1.02, .48], l: [.04, 1.2, .44] }, { r: [-.06, 1, .56], l: [.1, 1.2, .5] }, { r: [.04, 1.02, .48], l: [.18, 1.2, .44] }, { r: [-.06, 1.04, .4], l: [.1, 1.22, .38] }],
  },
  throwing: {
    legs: { ...STOOL, pSplay: .5 }, cycle: 5, all: { pBend: .5, pHunch: .15, pNod: .3 },
    keys: [{ r: [-.1, .56, .6], l: [.1, .56, .6] }, { r: [-.11, .62, .6], l: [.11, .62, .6] }, { r: [-.08, .68, .6], l: [.09, .66, .6] }, { r: [-.12, .6, .58], l: [.12, .6, .58] }],
  },
  split: {
    legs: FLOOR, cycle: 3.2, all: { pBend: .2, pNod: .4 },
    keys: [{ r: [-.04, .3, .44], l: [.16, .28, .42] }, { r: [-.24, .32, .4], l: [.16, .28, .42] }, { r: [-.42, .36, .28], l: [.15, .28, .42] }, { r: [-.18, .36, .4], l: [.17, .3, .42] }],
  },
  beat: {
    legs: HEELS, cycle: 1.3, all: { pBend: .5, pNod: .3 },
    keys: [{ r: [-.14, .72, .42], l: [.18, .34, .5], pTool: 2 }, { r: [-.14, .8, .38], l: [.18, .34, .5], pTool: 2.3 }, { r: [-.1, .42, .5], l: [.18, .34, .5], pTool: 1.35 }, { r: [-.12, .55, .46], l: [.18, .34, .5], pTool: 1.6 }],
  },
  tend: {
    legs: BOWED, cycle: 7.5, all: {},
    keys: [{ r: [-.14, .62, .5], l: [.12, .7, .44], pBend: .7, pNod: .2 }, { r: [-.12, 1.2, .46], l: [.1, 1.14, .44], pBend: .12 }, { r: [-.06, 1.34, .52], l: [.14, 1.3, .48], pBend: .14, pNod: .1 }, { r: [-.2, .95, .34], l: [.2, .95, .3], pBend: .2, pTwist: -.3 }],
  },
  sort: FARM.stir,
  hang: FARM.reach,
  carry: FARM.trays,
  watch: FARM.stand,
};

const MAN = [.99, 1.06];
const WOMAN = [.93, 1];
const person = (task, tool, head, wardrobe, size, more) => ({ task, wardrobe, size, figure: { head, loose: wardrobe.endsWith('Woman'), tool: TOOLS[tool], ...more } });
/** colours, where given: tones of the outfit that are other for this role, sRGB */
export const ROLES = {
  stoker: person('stoke', 'log', 'cap', 'farmMan', MAN),
  watcher: person('watch', null, 'cap', 'elderMan', MAN),
  carrier: person('carry', null, 'cap', 'farmMan', MAN),
  potter: person('throwing', null, 'cap', 'elderMan', MAN),
  lifter: { ...person('lift', 'screen', 'cap', 'farmMan', MAN), colours: { [LOAD]: [.9, .88, .78] } },
  beater: person('beat', 'stick', 'perm', 'farmWoman', WOMAN),
  brusher: person('hang', null, 'perm', 'farmWoman', WOMAN),
  dyer: { ...person('dip', 'cloth', 'perm', 'farmWoman', WOMAN), colours: { [LOAD]: [.13, .2, .45] } },
  stirrer: person('stir', 'paddle', 'perm', 'elderWoman', WOMAN),
  weaver: person('weave', 'shuttle', 'perm', 'elderWoman', WOMAN),
  splitter: person('split', 'strip', 'cap', 'elderMan', MAN),
  smith: person('strike', 'sledge', 'cap', 'farmMan', MAN),
  holder: person('hold', 'stick', 'cap', 'elderMan', MAN),
  tender: person('tend', null, 'perm', 'elderWoman', WOMAN),
  sorter: person('sort', null, 'sunhat', 'farmWoman', WOMAN),
  peeler: person('split', null, 'perm', 'elderWoman', WOMAN),
};
/** Share of the loop at which the tool of a role lands: the third of the four key poses, the fourth where the reed is pulled home */
export const STRUCK = { smith: .5, beater: .5, weaver: .75 };

const solved = new Map();
/** Key poses of a task, worked out once in small steps: a step for every start of the search for an arm */
export function* posesOf(name) {
  if (!solved.has(name)) {
    const { legs, all, keys } = TASKS[name];
    const poses = [];
    for (const k of keys) poses.push(yield* solve(legs, all, k));
    solved.set(name, poses);
  }
  return solved.get(name);
}
