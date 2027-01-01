// A beam samples the cat's landing at the end of a turn. Movement in
// between is free. Crossing beams count as a single encounter.
export const postActions = ['takeMail', 'postMail', 'duckLow'];

// Clip the segment from the lamp to the cat's eyes to a solid box.
// A ray below an awning is clear even when its plan view crosses the roof.
export function castsShadow(lamp, target, box) {
  let enter = 0, leave = 1;
  for (const [axis, lo, hi] of [
    ['x', box.x - box.w / 2, box.x + box.w / 2],
    ['z', box.z - box.d / 2, box.z + box.d / 2],
    ['y', box.base ?? 0, box.y],
  ]) {
    const delta = target[axis] - lamp[axis];
    if (!delta) {
      if (lamp[axis] < lo || lamp[axis] > hi) return false;
      continue;
    }
    const a = (lo - lamp[axis]) / delta;
    const b = (hi - lamp[axis]) / delta;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (enter >= leave) return false;
  }
  return true;
}

export function facing(lamp, turn) {
  const angle = lamp.angles[turn % lamp.angles.length] * Math.PI / 180;
  return { x: Math.cos(angle), z: Math.sin(angle) };
}

export function beam(lamp, turn, pad, solids) {
  const dx = pad.x - lamp.x, dz = pad.z - lamp.z;
  const distance = Math.hypot(dx, dz);
  if (distance > lamp.range) return 'outside';
  const aim = facing(lamp, turn);
  if (dx * aim.x + dz * aim.z < distance * Math.cos(lamp.half * Math.PI / 180) - 1e-9) return 'outside';
  const target = { x: pad.x, y: pad.y + .32, z: pad.z };
  return solids.some(s => s !== pad && castsShadow(lamp, target, s)) ? 'shadow' : 'lit';
}

const tables = new WeakMap();
export function lightAt(block, id, turn) {
  if (!tables.has(block)) {
    const solids = [...block.pads, ...block.barriers];
    const rows = new Map();
    for (const pad of block.pads) {
      rows.set(pad.id, Array.from({ length: block.turns + 1 }, (_, i) => {
        const hits = block.post.lamps.map(l => beam(l, i, pad, solids));
        return hits.includes('lit') ? 'lit' : hits.includes('shadow') ? 'shadow' : 'outside';
      }));
    }
    tables.set(block, rows);
  }
  return tables.get(block).get(id)?.[turn];
}

export function mailIndex(block, id) {
  return block.post.letters.findIndex(item => item.at === id);
}

export function postHere(block, state) {
  if (state.at === block.guest.at) return 'postMail';
  const i = mailIndex(block, state.at);
  if (i >= 0 && !(state.found & (1 << i))) return 'takeMail';
  return null;
}

export function mailAction(block, state, action, next) {
  if (action === 'duckLow') {
    if (!state.energy) return { error: 'tired' };
    next.energy--;
    return { event: 'hidLow' };
  }
  if (action === 'takeMail') {
    const i = mailIndex(block, state.at);
    if (i < 0) return { error: 'noLetter' };
    const bit = 1 << i;
    if (state.found & bit) return { error: 'mailTaken' };
    next.found |= bit;
    return { event: 'packedMail', scent: block.post.letters[i].text };
  }
  if (action !== 'postMail') return { error: 'missing' };
  if (state.at !== block.guest.at) return { error: 'noSlot' };
  if (state.found !== (1 << block.post.letters.length) - 1) return { error: 'mailMissing' };
  next.result = 'home';
  return { event: 'delivered' };
}

export function sweep(block, action, update, next) {
  if (action === 'duckLow' || lightAt(block, next.at, next.turn) !== 'lit') return update;
  next.exposure++;
  if (next.exposure >= block.post.limit) {
    next.result = 'night';
    return { path: update.path, event: 'seenTwice' };
  }
  return { ...update, spotted: true };
}
