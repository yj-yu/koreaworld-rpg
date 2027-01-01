import { curtainOf } from './cloth-book.js';
import { stencilOf } from './stencils.js';
import { ornamentOf } from './fly-loft.js';
import { controls, inBetween, limits, neutral, validPose } from './rig.js';
import { players } from './players.js';

export const settings = [
  ['river', ['물가', 'Riverside']],
  ['forest', ['숲속', 'Woodland']],
  ['moon', ['달밤', 'Moonlight']],
  ['winter', ['눈밭', 'Snowfield']],
  ['wharf', ['해 질 녘 부두', 'Wharf at sunset']],
  ['loom', ['직조 골목', 'Weaving lane']],
];
export const curves = [
  ['ease', ['부드럽게', 'Ease']],
  ['glide', ['일정하게', 'Glide']],
  ['cut', ['순간 전환', 'Cut']],
  ['wait', ['기다린 후 이동', 'Delay']],
  ['rush', ['빠르게 도착', 'Quick arrival']],
];
export const props = [
  ['none', ['빈 무대', 'Empty stage']],
  ['boat', ['종이배', 'Paper boat']],
  ['kite', ['가오리연', 'Diamond kite']],
  ['flower', ['매화', 'Plum blossom']],
  ['bell', ['풍경', 'Wind bell']],
];
export const maxCues = 48;
export const maxBeats = 16;
export const beatMs = 250;

export function opening() {
  return {
    cast: ['heron', 'hare'],
    cues: [{
      set: 'river', prop: 'boat', beats: 4, curve: 'ease',
      left: { ...neutral, x: -4 }, right: { ...neutral, x: 4 },
      visible: 3, anchor: 0,
    }],
  };
}

function blend(start, end, curve, u) {
  if (curve === 'cut') return u < 1 ? start : end;
  if (curve === 'wait') return inBetween(start, end, Math.max(0, 2 * u - 1));
  if (curve === 'rush') return inBetween(start, end, Math.min(1, 2 * u));
  if (curve === 'glide') {
    return Object.fromEntries(controls.map(key => [key, start[key] * (1 - u) + end[key] * u]));
  }
  return inBetween(start, end, u);
}

export function track(score) {
  const curtain = score.curtain ? curtainOf(score.curtain) : null;
  const stencil = score.screen ? stencilOf(score.screen) : null;
  const hanging = score.hanging ? ornamentOf(score.hanging) : null;
  let length = 0;
  const marks = score.cues.map(cue => {
    const start = length;
    length += cue.beats * beatMs;
    return { start, end: length };
  });
  function sample(time, loop = false) {
    const tick = Math.max(0, Math.min(length, time));
    const index = tick === length ? marks.length - 1 : marks.findIndex(mark => mark.end > tick);
    const { start, end } = marks[index];
    const cue = score.cues[index];
    const next = score.cues[index + 1] || (loop ? score.cues[0] : cue);
    const u = (tick - start) / (end - start);
    const here = u === 1 ? next : cue;
    return {
      ...here, index, u, hanging, stencil, curtain, tick,
      left: blend(cue.left, next.left, cue.curve, u),
      right: blend(cue.right, next.right, cue.curve, u),
      anchor: blend({ ...neutral, x: cue.anchor }, { ...neutral, x: next.anchor }, cue.curve, u).x,
    };
  }
  return { marks, length, sample };
}

const digit = number => number.toString(36);
const indexOf = (items, id) => items.findIndex(([key]) => key === id);
function encodePose(pose) {
  return controls.map(key => digit(pose[key] - limits[key][0])).join('');
}
function decodePose(text) {
  return Object.fromEntries(controls.map((key, i) => [key, parseInt(text[i], 36) + limits[key][0]]));
}

export function encode(score) {
  const rows = score.cues.map(cue => [
    indexOf(settings, cue.set), indexOf(props, cue.prop), cue.beats, indexOf(curves, cue.curve),
    cue.visible, cue.anchor + 6,
  ].map(digit).join('') + encodePose(cue.left) + encodePose(cue.right));
  const head = score.curtain ? ['STD4', score.curtain, score.screen || '-', score.hanging || '-'] :
    score.screen ? ['STD3', score.screen, score.hanging || '-'] : score.hanging ? ['STD2', score.hanging] : ['STD1'];
  return [...head, ...score.cast, ...rows].join('/');
}

export function validCue(cue) {
  return cue && validPose(cue.left) && validPose(cue.right) &&
    indexOf(settings, cue.set) >= 0 && indexOf(props, cue.prop) >= 0 && indexOf(curves, cue.curve) >= 0 &&
    Number.isInteger(cue.visible) && cue.visible >= 0 && cue.visible <= 3 &&
    Number.isInteger(cue.anchor) && Math.abs(cue.anchor) <= 6 &&
    Number.isInteger(cue.beats) && cue.beats > 0 && cue.beats <= maxBeats;
}

export function decode(text) {
  if (typeof text !== 'string' || text.length > 1550) return null;
  const fields = text.split('/');
  const tag = fields.shift();
  const curtain = tag === 'STD4' ? fields.shift() : null;
  if (tag === 'STD4' && !curtainOf(curtain)) return null;
  const panel = tag === 'STD3' || tag === 'STD4' ? fields.shift() : '-';
  const screen = panel === '-' ? null : panel;
  if (panel !== '-' && !stencilOf(screen)) return null;
  const rig = tag === 'STD1' ? '-' : fields.shift();
  const hanging = rig === '-' ? null : rig;
  if (rig !== '-' && !ornamentOf(rig)) return null;
  const [first, second, ...rows] = fields;
  const cast = [first, second];
  if (!['STD1', 'STD2', 'STD3', 'STD4'].includes(tag) || !cast.every(id => players.some(player => player.id === id)) ||
      !rows.length || rows.length > maxCues) return null;
  const cues = [];
  for (const row of rows) {
    if (!/^[a-z0-9]{26}$/.test(row)) return null;
    const [set, prop, beats, curve, visible, anchor] = [...row.slice(0, 6)].map(ch => parseInt(ch, 36));
    const cue = {
      set: settings[set]?.[0], prop: props[prop]?.[0], beats, curve: curves[curve]?.[0], visible,
      anchor: anchor - 6, left: decodePose(row.slice(6, 16)), right: decodePose(row.slice(16)),
    };
    if (!validCue(cue)) return null;
    cues.push(cue);
  }
  const score = hanging ? { cast, cues, hanging } : { cast, cues };
  if (curtain) score.curtain = curtain;
  if (screen) score.screen = screen;
  return encode(score) === text ? score : null;
}
