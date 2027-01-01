// What to cut from which recording. Ordinary gait comes from CMU takes at real street speeds. A 100STYLE
// style is added on top as its difference from that actor's own neutral walk, at the same moment of the step.
// The styles are acted strongly, so most people get a share of one (the shares are choices, not measurements).
// `pocket` and `hold` put the hands there by hand, `grip` says which hand is closed round a phone.
// `arms` takes the arms from the style as they are, for walks where they hold something ('head': with the head bent to it).
const W = { even: '035/35_01', easy: '007/07_01', long: '038/38_01', quick: '039/39_01', fast: '008/08_03', slow: '012/12_01', amble: '049/49_01', light: '016/16_31' };
const walk = (name, base, add = {}, meta) => ({ name, base: W[base], add, move: 'FW', ...meta });
export const WALKS = [
  walk('plain', 'even'), walk('plain2', 'easy'), walk('plain3', 'long'), walk('plain4', 'light'),
  walk('reserved', 'even', { ArmsBySide: .5 }), walk('lively', 'easy', { Elated: .35 }), walk('brisk', 'quick'), walk('power', 'fast', { March: .2 }),
  walk('pocket', 'even', {}, { pocket: true }), walk('shuffle', 'amble', { Old: .3 }), walk('swagger', 'long', { SwingShoulders: .4 }), walk('kid', 'light', { Elated: .5 }),
  walk('call', 'even', { OnPhoneLeft: 1 }, { arms: 'head', grip: 'L' }), walk('callR', 'light', { OnPhoneRight: 1 }, { arms: 'head', grip: 'R' }), walk('screen', 'slow', {}, { hold: 'screen', grip: 'L' }),
  walk('stroll', 'slow', { LeanBack: .15 }), walk('low', 'slow', { Depressed: .5 }), walk('heavy', 'even', { Heavyset: .5 }), walk('tired', 'slow', { Depressed: .25, BentForward: .2 }),
  walk('behind', 'slow', { ArmsBehindBack: 1 }, { arms: 1 }), walk('narrow', 'light', { CrossOver: .25 }), walk('proud', 'long', { Proud: .5 }),
  walk('old', 'amble', { Old: .28 }), walk('stooped', 'amble', { Old: .7 }), walk('caneR', 'amble', { WalkingStickRight: .8 }, { arms: 1 }), walk('caneL', 'amble', { WalkingStickLeft: .8 }, { arms: 1 }),
  walk('tipsy', 'slow', { Drunk: .5 }), walk('folded', 'even', { ArmsFolded: 1 }, { arms: 1 }), walk('angry', 'quick', { Angry: .5 }),
];
const run = (name, base, add = {}, rightSteps) => ({ name, base, add, move: 'FR', rightSteps });
export const RUNS = [run('jog', '002/02_03'), run('run', '035/35_17'), run('sprint', '016/16_46', {}, [6, 46]), run('runKid', '002/02_03', { Elated: .5 })];

const st = (name, style, meta) => ({ name, style, meta }), cm = (name, file, from, to, meta) => ({ name, cmu: file, from, to, meta });
const TALK = { legs: .8, back: .4, arms: .82, elbows: .45 };
export const STILLS = [
  st('stand', 'Neutral'), st('standPocket', 'HandsInPockets', { pocket: true }), st('standBehind', 'ArmsBehindBack'), st('standFolded', 'ArmsFolded'), st('standHips', 'Akimbo'),
  st('standCall', 'OnPhoneLeft', { grip: 'L', ease: { legs: 1, back: .8, neck: 0 } }), st('standCallR', 'OnPhoneRight', { grip: 'R', ease: { legs: 1, back: .8, neck: 0 } }), st('standOld', 'Old'), st('standLow', 'Depressed'), st('standProud', 'Proud'),
  st('standScreen', 'Neutral', { hold: 'screen', grip: 'L' }), st('standCaneR', 'WalkingStickRight'),
  // glancing down the road for the bus, by a wider turn of the head on a quiet stand
  st('wait', 'ArmsBySide', { look: .4 }), st('look', 'Neutral', { look: .75 }),
  // leans far out to see whether the bus is coming: now and then, not a resting pose
  cm('peek', '040/40_10', 0, 18, { min: 4, max: 9, steps: 1 }),
  // the recorded gestures are stage-sized, so the upper arms stay near the ribs and the forearms do most of the talking
  cm('talk', '019/19_08', 0, 9, { ease: TALK, turns: true }), cm('talk2', '019/19_08', 8, 17.4, { ease: TALK, turns: true }), cm('listen', '018/18_08', 0, 10, { ease: { ...TALK, back: .3 } }),
  cm('sit', '014/14_30', 2.6, 5.4, { min: 1.8 }), cm('sitBack', '114/114_05', 0, 4.2, { min: 2.5 }),
  cm('sitChin', '014/14_30', 18, 20.8, { min: 1.8 }), cm('sitTalk', '019/19_08', 0, 9, { min: 4, ease: { legs: 1, back: .6, arms: .8, elbows: .4 } }), cm('sitScreen', '014/14_30', 2.6, 5.4, { min: 1.8, hold: 'screen', grip: 'L' }),
];
// Played once, cut at frames of the 60 fps take.
export const ONCE = [
  { name: 'turnL', cmu: '069/69_17', cut: [40, 140] }, { name: 'turnR', cmu: '069/69_18', cut: [58, 156] },
  { name: 'sitDown', cmu: '143/143_18', cut: [45, 120] }, { name: 'standUp', cmu: '143/143_18', cut: [130, 185] },
];
// Long quiet takes from the Microsoft Rocketbox library (more.mjs): the first letter of a take says who moved, a woman or a man.
// `far`: the short clip that people further away show instead, so the table of the far crowd (crowd.js) stays as small as it was.
export const MORE = [
  { name: 'stand2', take: 'f_idle_neutral_04', kind: 'stand', meta: { far: 'stand' } }, { name: 'stand3', take: 'm_idle_neutral_04', kind: 'stand', meta: { far: 'stand' } },
  { name: 'wait2', take: 'f_idle_waiting_01', kind: 'stand', meta: { far: 'wait' } }, { name: 'wait3', take: 'm_idle_waiting_01', kind: 'stand', meta: { far: 'wait' } },
  { name: 'talk3', take: 'f_gestic_talk_neutral_01', kind: 'stand', meta: { far: 'talk' } }, { name: 'talk4', take: 'm_gestic_talk_relaxed_01', kind: 'stand', meta: { far: 'talk2' } }, { name: 'talk5', take: 'm_gestic_talk_neutral_01', kind: 'stand', meta: { far: 'talk' } },
  { name: 'laugh', take: 'f_gestic_laugh_low', kind: 'stand', min: 6, max: 11, meta: { far: 'listen' } }, { name: 'laugh2', take: 'm_gestic_laugh_low', kind: 'stand', min: 6, max: 11, meta: { far: 'listen' } },
  { name: 'sit2', take: 'f_sit_chair_idle_neutral_01', kind: 'sit', meta: { far: 'sit' } }, { name: 'sit3', take: 'm_sit_chair_idle_neutral_01', kind: 'sit', meta: { far: 'sit' } },
  { name: 'sitWait', take: 'f_sit_chair_idle_waiting_01', kind: 'sit', meta: { far: 'sit' } }, { name: 'sitWait2', take: 'm_sit_chair_idle_waiting_01', kind: 'sit', meta: { far: 'sit' } },
];
