import { suspects, observations } from './tracking.js';
import { words } from './words.js';

export const HIDE = 10;
export const readings = ['bell', 'fur', 'prints', 'shadow'];
export const periods = ['wholeCase', 'firstHalf', 'lastHalf'];
export const clueLimit = 5;
export const caseFlags = ['hideHere', ...periods.flatMap(() => readings)];
export const isClue = n => Number.isInteger(n) && n > HIDE && n < HIDE + caseFlags.length;
export const periodOf = n => Math.floor((n - HIDE - 1) / readings.length);
export const setPeriod = (n, p) => HIDE + 1 + (n - HIDE - 1) % readings.length + p * readings.length;
export const caseMark = flag => [0, 1, 9, HIDE].includes(flag) || isClue(flag);

export function caseProblem(counts) {
  if (counts[1] !== 1 || counts[HIDE] !== 1) return 'caseEndpoints';
  const n = counts.slice(HIDE + 1).reduce((a, b) => a + b, 0);
  if (n < 2 || n > clueLimit) return 'caseStationCount';
  if (counts[0] < 2) return 'caseNeedDecoys';
  return null;
}

export function investigation(plan, pads, turns) {
  const stations = [], places = [];
  let hidden;
  for (const pad of pads) {
    const flag = plan.cells[pad.cell][1];
    if (!flag || flag === HIDE) places.push(pad.id);
    if (flag === HIDE) hidden = pad.id;
    if (!isClue(flag)) continue;
    const kind = readings[(flag - HIDE - 1) % readings.length];
    const period = periodOf(flag);
    const window = [undefined, [0, turns / 2 - 1], [turns / 2, turns - 1]][period];
    stations.push({ at: pad.id, kind, window, note: words[kind + 'Observation'] });
  }
  return { hidden, places, stations };
}

// Ignore the clock for this pass. A row corresponds to a set of clues,
// not an order. If a strict subset identifies the same place we do not
// present the longer set as another way to solve the mystery.
export function evidence(block) {
  const { stations, places, hidden } = block.search;
  const all = (1 << stations.length) - 1;
  const indistinguishable = suspects(block, all).filter(id => id !== hidden);
  const alternatives = [];
  for (let mask = 1; mask <= all; mask++) {
    if (alternatives.some(a => (mask & a) === a)) continue;
    if (suspects(block, mask).length === 1) alternatives.push(mask);
  }
  const readings = observations(block, all);
  return {
    total: places.length,
    indistinguishable,
    alternatives: alternatives.map(mask => stations.filter((_, i) => mask & (1 << i)).map(s => s.at)),
    readings: readings.map((reading, i) => ({
      ...reading, remaining: suspects(block, 1 << i).length,
      needed: suspects(block, all ^ (1 << i)).length > 1 && !indistinguishable.length,
    })),
  };
}

export function validateEvidence(block) {
  const data = evidence(block);
  const cells = ids => ids.map(id => block.byId.get(id).cell);
  if (data.indistinguishable.length) {
    return { error: 'caseAmbiguous', cells: cells(data.indistinguishable), evidence: data };
  }
  const spoilers = data.alternatives.filter(a => a.length === 1).flat();
  if (spoilers.length) return { error: 'caseSpoiler', cells: cells(spoilers), evidence: data };
  return { evidence: data };
}

// Only the kind of a clue changes, so the geometry and observations from
// the other stations stay valid. Reuse the compiled street for these
// counterfactuals. Travel is checked on the edited plan before export.
export function suggestChanges(block) {
  const { stations } = block.search;
  const choices = [];
  for (const [index, station] of stations.entries()) {
    const cell = block.byId.get(station.at).cell;
    for (const kind of readings) {
      if (kind === station.kind) continue;
      const copy = stations.slice();
      copy[index] = { ...station, kind, note: words[kind + 'Observation'] };
      const trial = { ...block, search: { ...block.search, stations: copy } };
      const { error, evidence } = validateEvidence(trial);
      if (error) continue;
      choices.push({
        cell, kind,
        alternatives: evidence.alternatives.length,
        minimum: Math.min(...evidence.alternatives.map(a => a.length)),
      });
    }
  }
  return choices.sort((a, b) => b.alternatives - a.alternatives || b.minimum - a.minimum || a.cell - b.cell);
}
