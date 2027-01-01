import { fruit, planYear } from './years.js';
import { initial, nextVigour, tend } from './work.js';
import { upgrades, lot, gradeShipment } from './packing.js';

export function begin(orchard,digit) {
  if (!fruit.includes(orchard) || !Number.isInteger(digit) || digit < 1 || digit > 5) return null;
  return {
    orchard, digit, rounds:[], equipment:[], plan:planYear(orchard,0,digit),
    state:initial(), batch:null, phase:'work', moves:[],
  };
}

function supply(game,key) {
  if (!Object.hasOwn(upgrades,key) || game.equipment.includes(key)) return null;
  const equipment = game.equipment.concat(key);
  const state = initial(nextVigour(game.state),equipment.includes('crew') ? 8 : 6);
  return {
    ...game, equipment, state, batch:null, phase:'work',
    plan:planYear(game.orchard,game.rounds.length,game.digit),
  };
}

function dispatch(game,amounts) {
  const { plan,batch,state,rounds } = game;
  const result = gradeShipment(plan.order,batch,amounts);
  if (!result) return null;
  const row = { plan,batch,state,result };
  const phase = !result.met ? 'short' : rounds.length === 2 ? 'done' : 'invest';
  return { ...game,phase,rounds:rounds.concat(row) };
}

export function advance(game,move) {
  if (!Array.isArray(move) || move[0] !== game.phase) return null;
  const { orchard,plan,state,equipment } = game;
  let next;
  switch (game.phase) {
    case 'work': {
      if (move.length !== 2 || typeof move[1] !== 'string') return null;
      const updated = tend(plan,state,move[1]);
      if (!updated) return null;
      next = { ...game,state:updated,phase:updated.work.length===4 ? 'pick' : 'work' };
      break;
    }
    case 'pick': {
      if (move.length !== 3) return null;
      const batch = lot(orchard,plan,state,equipment,move[1],move[2]);
      if (!batch) return null;
      next = { ...game,batch,phase:'pack' };
      break;
    }
    case 'pack':
      if (move.length !== 4) return null;
      next = dispatch(game,move.slice(1));
      break;
    case 'invest':
      if (move.length !== 2 || typeof move[1] !== 'string') return null;
      next = supply(game,move[1]);
      break;
    default: return null;
  }
  return next && { ...next,moves:game.moves.concat([[...move]]) };
}

export function restore(orchard,digit,moves) {
  if (!Array.isArray(moves) || moves.length > 20) return null;
  let game = begin(orchard,digit);
  for (const move of moves) {
    if (!game) return null;
    game = advance(game,move);
  }
  return game;
}

export function score(game) {
  return game.rounds.reduce((sum,row)=>sum+row.result.points,0);
}

// A small notebook for each market-day cycle. The register can change;
// never retain a row, translated name, location, or a customer's identity.
// Visiting another market on the same cycle resumes the same practice run.
export function readLedger(value,digit) {
  const records = {};
  const supported = value?.version === 1;
  for (const type of fruit) {
    const record = supported && value.ranks?.[type.id];
    if (Number.isInteger(record) && record > 0 && record <= 150) records[type.id] = record;
  }
  const run = supported && value.runs?.[digit];
  const current = run && restore(fruit.find(f=>f.id===run.id),digit,run.moves);
  return { records,current:current && current.phase !== 'done' ? current : null };
}

export function writeLedger(value,game) {
  const ranks = readLedger(value,game.digit).records;
  const runs = {};
  for (let i=1;i<=5;i++) {
    const old = i === game.digit ? game : readLedger(value,i).current;
    if (old && old.phase !== 'done') runs[i] = { id:old.orchard.id,moves:old.moves };
  }
  if (game.phase === 'done') {
    const id = game.orchard.id;
    ranks[id] = Math.max(ranks[id] || 0, score(game));
  }
  return { version:1,ranks,runs };
}
