import { dial } from '../shadow/mechanism.js';

export const seasons = [['겨울', 'Winter'], ['춘분', 'Spring equinox'], ['여름', 'Summer']];
export const times = Array.from({ length: 9 }, (_, i) => i + 8);
export const clock = hour => String(Math.floor(hour)).padStart(2, '0') + (hour % 1 ? ':30' : ':00');
export const unit = value => Number(value.toFixed(2)) + ' m';
const rad = Math.PI / 180;

// Fictional observatory. Local solar noon is always 12:00. Rotate an
// equatorial sun vector into the local east, south and up basis. Diagram
// coordinates are east to the right and south down, metres throughout.
export function sun(hour, season) {
  if (!Number.isFinite(hour) || hour < 8 || hour > 16 || !seasons[season] || !Number.isInteger(season)) {
    throw new RangeError('Invalid solar observation');
  }
  const lat = 38 * rad;
  const decl = (season - 1) * 21 * rad;
  const h = (hour - 12) * 15 * rad;
  const east = -Math.cos(decl) * Math.sin(h);
  const south = Math.sin(lat) * Math.cos(decl) * Math.cos(h) - Math.cos(lat) * Math.sin(decl);
  const up = Math.cos(lat) * Math.cos(decl) * Math.cos(h) + Math.sin(lat) * Math.sin(decl);
  return { east, south, up, dx: -east / up, dy: -south / up, altitude: Math.asin(up) / rad };
}

export function field(name, min, max, step = 1, kind = 'm') {
  return { name, min, length: 1 + Math.round((max - min) / step), step, kind };
}

export function value(control, position) {
  return control.min + control.step * position;
}

export function format(control, position, t) {
  const v = value(control, position);
  if (control.kind === 'season') return t(seasons[v]);
  if (control.kind === 'hour') return clock(v);
  if (control.kind === 'angle') return v + '°';
  return unit(v);
}

// Fixed parts are just numbers. A pair denotes initial and reference
// readings, both in physical units. The solver accepts every arrangement
// that reproduces the observations, including indistinguishable openings.
export function rig(spec, settings, observe, equal) {
  const controls = [];
  const fixed = {};
  const answer = [];
  for (const [key, setting] of Object.entries(settings)) {
    if (!Array.isArray(setting)) {
      fixed[key] = setting;
      continue;
    }
    const def = spec[key];
    const [start, target] = setting.map(n => (n - def.min) / def.step);
    if (![start, target].every(v => Number.isInteger(v) && v >= 0 && v < def.length)) {
      throw new RangeError('Out of bounds control ' + key);
    }
    controls.push({ ...dial(def.name, def.length, start, key), ...def });
    answer.push(target);
  }
  function measure(state) {
    const inputs = { ...fixed };
    controls.forEach((control, i) => { inputs[control.type] = value(control, state[i]); });
    return { inputs, samples: observe(inputs) };
  }
  const target = measure(answer).samples;
  const solutions = [];
  const probe = [];
  function enumerate(i) {
    if (i === controls.length) {
      if (measure(probe).samples.every((v, j) => equal(v, target[j]))) solutions.push(probe.slice());
      return;
    }
    for (let p = 0; p < controls[i].length; p++) {
      probe[i] = p;
      enumerate(i + 1);
    }
  }
  enumerate(0);
  function read(state) {
    const { inputs, samples } = measure(state);
    const matches = samples.map((sample, i) => equal(sample, target[i]));
    const count = matches.filter(Boolean).length;
    const total = target.length;
    return { inputs, samples, matches, count, total, solved: count === total };
  }
  return { controls, target, solutions, read };
}
