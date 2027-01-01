import {lantern, repairs, twist} from './bands.js';
import {formation, position, ready, straightening} from './lineup.js';
import {streets, depart, finished, shortest, walk} from './streets.js';

// Three linked puzzles use one seal and one fleet. Different RNG streams
// let a player rehearse the road without changing the preceding puzzles.
export function commission(seed, level, month) {
  const design = lantern(seed, level, month);
  const train = formation(seed, level, design.mark);
  const map = streets(seed, level, train.order);
  const startMinute = (month >= 5 && month <= 8 ? 20 : 18) * 60 + 10;
  return {design, train, map, startMinute};
}

function initial(show, act) {
  if (act === 1) return show.design.offset;
  if (act === 2) return show.train.tray.map(() => null);
  return depart(show.map);
}

export function curtain(show, act = 1, hints = 0) {
  return {act, past:[], current:initial(show, act), hints, help:false};
}

export function complete(show, run) {
  if (run.act === 1) return run.current.every(value => value === 0);
  if (run.act === 2) return ready(run.current, show.train);
  return finished(show.map, run.current);
}

export function suggestion(show, run) {
  if (complete(show, run)) return null;
  if (run.act === 1) {
    const {row, turn} = repairs(show.design, run.current)[0];
    return {type:'turn', row, turn};
  }
  if (run.act === 2) {
    const move = straightening(run.current, show.train.order);
    return {type:'move', ...move};
  }
  const path = shortest(show.map, run.current);
  return {type:'step', tile:path[0].tile};
}

export function judgement(show, run) {
  if (run.act !== 3 || !complete(show, run)) return null;
  const delay = Math.max(0, run.current.time - show.map.deadline);
  const stars = Math.max(1, 3 - Number(delay > 0) - Math.min(2, run.hints));
  return {delay, stars};
}

export function apply(show, run, action) {
  const {act, current, past, hints} = run;
  const solved = complete(show, run);
  switch (action.type) {
    case 'rewind':
      if (!past.length) return run;
      return {...run, current:past.at(-1), past:past.slice(0, -1), help:false};
    case 'restart':
      return curtain(show, act, hints);
    case 'next':
      return solved && act < 3 ? curtain(show, act + 1, hints) : run;
    case 'hint':
      return solved || run.help ? run : {...run, hints:hints + 1, help:true};
    case 'take':
      return run.help && !solved ? apply(show, run, suggestion(show, run)) : run;
  }
  if (solved) return run;
  let next;
  if (act === 1 && action.type === 'turn') next = twist(show.design, current, action.row, action.turn);
  if (act === 2 && action.type === 'move') next = position(current, action.id, show.train.tray);
  if (act === 3 && action.type === 'step') next = walk(show.map, current, action.tile);
  if (!next || next === current) return run;
  // Undo does not need to retain every tentative edit. All optimal
  // solutions fit in the limit, even on the largest street grid.
  return {...run, past:[...past.slice(-127), current], current:next, help:false};
}
