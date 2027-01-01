import { fingerprint } from './city-chain.js';
import { shiftCode, readShift } from './platform-log.js';
import { alertBook, interruption, reschedule } from './platform-alert.js';

export function rescue(board,moves,index) {
  const scene = interruption(board,moves,index);
  if (!scene) return null;
  const book = alertBook(scene);
  const original = reschedule(scene,scene.queues);
  const target = book.view().budget;
  const needsChange = original.hold > target;
  let vote = null;
  return {
    scene,original,
    accepts:queues => reschedule(scene,queues)?.hold === target,
    decide(change) {
      if (vote !== null || typeof change !== 'boolean') return false;
      vote = change;
      return true;
    },
    status() {
      if (vote == null) return { phase:'vote' };
      const view = book.view();
      return { ...view,phase:view.done ? 'done' : 'work',vote,correct:vote === needsChange,needsChange };
    },
    move:(...args) => vote !== null && book.move(...args),
    seek:(...args) => vote !== null && book.seek(...args),
    hint:token => vote === null ? null : book.hint(token),
    confirm:token => vote !== null && book.confirm(token),
  };
}

// A completed recovery includes the original timetable, so the
// recipient can try to repair the same disruption without a saved game.
// Only the two rearranged suffixes travel. Restore the locked prefix,
// calculate the minimum hold again and verify every passenger.
export function rescueCode(game) {
  const view = game.status();
  if (view.phase !== 'done') return null;
  const { original,moves,alertIndex } = game.scene;
  const base = shiftCode(original,moves);
  const body = ['HOLD1',base,alertIndex,...view.queues.map(q => q.join(''))].join(':');
  return body+':'+fingerprint(body).toString(36);
}

export function readRescue(graph,hubs,text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const code = text.trim();
  const parts = code.split(':');
  if (parts.length !== 6 || parts[0] !== 'HOLD1' ||
      parts[5] !== fingerprint(parts.slice(0,5).join(':')).toString(36)) return null;
  const base = readShift(graph,hubs,parts[1]);
  const index = Number(parts[2]);
  if (!base || base.code !== parts[1] || String(index) !== parts[2] ||
      !parts.slice(3,5).every(s => /^[0-7]{0,6}$/.test(s))) return null;
  const game = rescue(base.board,base.moves,index);
  if (!game) return null;
  const queues = parts.slice(3,5).map(q => [...q].map(Number));
  if (!game.accepts(queues)) return null;
  return { ...base,index,queues };
}

// Same alert, two independent investigations. An imported solution
// stays hidden until the local player has finished.
export function compareRecoveries(scene,a,b) {
  const left = reschedule(scene,a), right = reschedule(scene,b);
  if (!left || !right) return null;
  function assignments(state) {
    const table = new Map();
    for (const [guide,queue] of state.guides.entries()) {
      for (const [position,leg] of queue.legs.entries()) {
        table.set(leg.id,{ guide,position,time:leg.time,hold:Math.max(0,-leg.slack) });
      }
    }
    return table;
  }
  const local = assignments(left), guest = assignments(right);
  return scene.open.map(id => {
    const mine = local.get(id), peer = guest.get(id);
    return { id,mine,peer,delta:mine.hold-peer.hold,swapped:mine.guide !== peer.guide };
  });
}
