import { boardFor, lighting, restoreLights } from './lighting.js';
import { lanterns } from './lanterns.js';
import { cell, location } from './optics.js';

// An invitation has a fixed running order. Each station starts with its
// house lighting plot. Spare rigging time carries into the next act.
export const galas = [
  {
    id: 'roof', home: 'mill', title: ['지붕 위 첫차', 'First train over the roof'],
    note: ['붉은 해가 떠오르면 굴뚝을 지나 냇가로 내려옵니다.',
      'Follow the sun past the chimney and down to the creek.'],
    order: [0, 1, 2], allowance: 6,
  },
  {
    id: 'market', home: 'reed', title: ['비가 그친 장터', 'Market after the shower'],
    note: ['우산을 접는 순간부터 안개가 걷힐 때까지 빛을 지켜 주세요.',
      'Hold the light from the closing of the parasols until the mist clears.'],
    order: [3, 4, 5], allowance: 5,
  },
  {
    id: 'cloth', home: 'loom', title: ['두 겹의 비단', 'Silk in two layers'],
    note: ['색실을 나누고 엮어 마지막 꽃을 피웁니다.',
      'Separate the threads, weave them together and open the last flower.'],
    order: [6, 7, 12], allowance: 4,
  },
  {
    id: 'sea', home: 'pier', title: ['창고를 채운 바다', 'A sea in the warehouse'],
    note: ['문틈으로 들어온 갈대 그림자가 물고기로 변합니다.',
      'Reed shadows through an open door turn into fish.'],
    order: [8, 10, 13, 5], allowance: 3,
  },
  {
    id: 'night', home: 'pass', title: ['고개 너머 마지막 빛', 'Last light beyond the pass'],
    note: ['하얀 광장에서 출발해 어두운 마당을 거쳐 마지막 막을 내립니다.',
      'Cross the white plaza and dark courtyard to lower the final curtain.'],
    order: [9, 11, 7, 14], allowance: 2,
  },
];

const cache = new Map();
export function housePlot(index) {
  if (!Number.isInteger(index) || !lanterns[index]) return null;
  if (!cache.has(index)) cache.set(index, boardFor(lanterns[index].text));
  return cache.get(index);
}

export function festival(id) {
  const call = galas.find(entry => entry.id === id);
  if (!call) return null;
  const plots = call.order.map(housePlot);
  const par = plots.reduce((sum, board) => sum + board.par, 0);
  const limit = par + call.allowance;
  const done = [];
  let game = lighting(plots[0]);
  function stats() {
    const played = done.reduce((n, row) => n + row.moves.length, 0);
    const turns = played + (game?.report.turns || 0);
    const future = plots.slice(done.length + 1).reduce((n, board) => n + board.par, 0);
    const remaining = future + (game?.route().length || 0);
    const slack = limit - turns - remaining;
    const complete = done.length === plots.length;
    return {
      played, turns, remaining, slack, complete,
      stars: complete ? turns === par ? 3 : turns <= par + Math.floor(call.allowance / 2) ? 2 : 1 : 0,
    };
  }
  function take() {
    if (!game?.report.complete || stats().slack < 0) return false;
    done.push({ moves: game.moves.slice(0, game.report.turns), code: game.code, stars: game.report.stars });
    game = done.length === plots.length ? null : lighting(plots[done.length]);
    return true;
  }
  function rewind() {
    const row = done.pop();
    if (!row) return false;
    game = restoreLights(row.code, plots[done.length]);
    return true;
  }
  function restart() {
    if (!game) return false;
    game = lighting(plots[done.length]);
    return true;
  }
  function encode() {
    const rows = done.map(row => row.moves.map(location).join(''));
    const pending = game ? game.moves.slice(0, game.report.turns).map(location).join('') : '-';
    return ['STG1', id, ...rows, pending].join('/');
  }
  return {
    call, par, limit, take, rewind, restart,
    get game() { return game; },
    get code() { return encode(); },
    get stats() { return stats(); },
    get index() { return done.length; },
    get receipts() { return done.map(row => ({ ...row, moves: row.moves.slice() })); },
  };
}

export function restoreGala(code) {
  if (typeof code !== 'string' || code.length > 500) return null;
  const [tag, id, ...rows] = code.split('/');
  if (tag !== 'STG1' || !rows.length) return null;
  const run = festival(id);
  if (!run || rows.length > run.call.order.length + 1) return null;
  function play(row) {
    if (!run.game || row.length % 2 || row.length > 240) return false;
    for (let i = 0; i < row.length; i += 2) {
      if (!run.game.rotate(cell(row.slice(i, i + 2)))) return false;
    }
    return true;
  }
  const pending = rows.pop();
  for (const row of rows) if (!play(row) || !run.take()) return null;
  if (pending !== '-' && !play(pending)) return null;
  return run.code === code ? run : null;
}
