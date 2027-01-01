import { canLift, preview } from './floor.js';
import { schedule } from './shifts.js';

const marks = ['21','31','22','32','23'];
export function open(stage,desk) {
  const { offset,shift } = schedule(desk,stage);
  const bags = stage.guests.map((guest,i) => {
    // Pairs have similar digits. Tickets and locker letters are independent.
    const seal = [...marks[i]].map(char => (Number(char)+shift)%10).join('');
    return { ...guest, id:String.fromCharCode(75+i), seal, pose:null };
  });
  return {
    room:{ width:stage.width, depth:stage.depth, closed:stage.closed || [] },
    bags, offset,
    now:0,
    log:[],
    done:false
  };
}

export const waiting = (bag,now) => bag.stored == null && !bag.refused && bag.arrival <= now;
export const requesting = (bag,now) => !!bag.pose && !bag.late && bag.collect <= now;

export function queue(state) {
  const tasks = [];
  for (const bag of state.bags) {
    if (waiting(bag,state.now)) tasks.push({ bag, type:'store', deadline:bag.last });
    if (requesting(bag,state.now)) tasks.push({ bag, type:'claim', deadline:bag.due });
  }
  return tasks.sort((a,b) =>
    a.deadline-b.deadline || Number(b.bag.express)-Number(a.bag.express));
}

export function check(state,command) {
  if (state.done || !command) return 'closed';
  if (command.type === 'wait') return;
  const bag = state.bags.find(item => item.id === command.id);
  if (!bag) return 'unknown';
  switch (command.type) {
    case 'store':
      if (!waiting(bag,state.now)) return 'inactive';
      return preview(state,bag,command.pose).error;
    case 'move':
      if (!bag.pose) return 'inactive';
      return preview(state,bag,command.pose).error;
    case 'claim':
      if (!requesting(bag,state.now)) return 'inactive';
      if (!canLift(state,bag)) return 'trapped';
      if (!state.bags.some(other => other.pose && other.seal === command.seal)) return 'unknown';
      return;
    default:
      return 'unknown';
  }
}

export function advance(state,command) {
  if (check(state,command)) return state;
  const bags = state.bags.map(item => ({ ...item }));
  const bag = bags.find(item => item.id === command.id);
  const now = state.now;
  const events = [];
  const record = (type,id) => events.push({ type,id });
  switch (command.type) {
    case 'store':
    case 'move': {
      if (command.type === 'store') bag.stored = now;
      const { x,y,turn=false } = command.pose;
      bag.pose = { x,y,turn };
      record(command.type,bag.id);
      break;
    }
    case 'claim':
      if (command.seal !== bag.seal) {
        // A mismatch costs a turn at the desk, but nothing changes hands.
        record('mismatch',bag.id);
      } else {
        bag.handed = now;
        bag.pose = null;
        record('claim',bag.id);
      }
      break;
    case 'wait':
      record('wait');
      break;
  }
  for (const item of bags) {
    if (waiting(item,now) && item.last === now) {
      item.refused = true;
      record('refused',item.id);
    }
    if (requesting(item,now) && item.due === now) {
      // Keep overdue baggage in the room. It still occupies physical space.
      item.late = true;
      record('late',item.id);
    }
  }
  const done = bags.every(item => item.refused || item.late || item.handed != null);
  return { ...state, now:now+1, bags, log:[...state.log,{ now,events }], done };
}

// Correct handoff is worth three times intake. Missing either appointment
// matters more for an express departure. Compute ratios only at the end so
// rounding within a small room never hides a lost ticket.
export function result(state) {
  let points = 0, max = 0, stored = 0, handed = 0;
  for (const bag of state.bags) {
    const weight = bag.express ? 2 : 1;
    max += weight*4;
    if (bag.stored != null) {
      stored++;
      points += weight;
    }
    if (bag.handed != null) {
      handed++;
      points += weight*3;
    }
  }
  const events = state.log.flatMap(entry => entry.events);
  const mistakes = events.filter(e => e.type === 'mismatch').length;
  const moves = events.filter(e => e.type === 'move').length;
  return { points:Math.max(0,points-mistakes), max, stored, handed, mistakes, moves };
}

export function score(results) {
  const total = results.reduce((sum,r) => sum+r.points,0);
  const max = results.reduce((sum,r) => sum+r.max,0);
  return max ? Math.round(100*total/max) : 0;
}
