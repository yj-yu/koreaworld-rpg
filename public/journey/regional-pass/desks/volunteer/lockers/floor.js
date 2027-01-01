// Front-loading shelves. A bag slides straight in from the aisle, without
// lifting another one. A rotation is performed in the aisle before insertion.
export const shapes = {
  pack: { w: 1, h: 1 },
  case: { w: 2, h: 1, turns: true },
  skis: { w: 3, h: 1, turns: true },
  pram: { w: 2, h: 2 },
  crate: { w: 2, h: 1 },
  tube: { w: 1, h: 2 }
};

export const cell = (x,y) => String.fromCharCode(65+y)+(x+1);

export function dimensions(kind,turn=false) {
  if (!Object.hasOwn(shapes,kind)) return null;
  const { w, h, turns } = shapes[kind];
  if (typeof turn !== 'boolean' || turn && !turns) return null;
  return turn ? { w:h, h:w } : { w,h };
}

function rectangle(x,y,w,h) {
  const cells = [];
  for (let row=y; row<y+h; row++) {
    for (let col=x; col<x+w; col++) cells.push(cell(col,row));
  }
  return cells;
}

export function footprint(kind,pose,room) {
  if (!pose) return null;
  const { x, y, turn } = pose;
  const size = dimensions(kind,turn);
  if (!size || !Number.isInteger(x) || !Number.isInteger(y)) return null;
  if (x<0 || y<0 || x+size.w>room.width || y+size.h>room.depth) return null;
  return rectangle(x,y,size.w,size.h);
}

export function board(state,except) {
  const slots = new Map(state.room.closed.map(key => [key,'X']));
  for (const bag of state.bags) {
    if (bag.id === except || !bag.pose) continue;
    const cells = footprint(bag.kind,bag.pose,state.room);
    if (!cells) throw new RangeError('Out of bounds');
    for (const key of cells) {
      if (slots.has(key)) throw new RangeError('Storage collision');
      slots.set(key,bag.id);
    }
  }
  return slots;
}

export function blockers(slots,kind,pose) {
  const { w } = dimensions(kind,pose.turn);
  return [...new Set(rectangle(pose.x,0,w,pose.y).map(key => slots.get(key)).filter(Boolean))];
}

export function canLift(state,bag) {
  return !!bag.pose && !blockers(board(state),bag.kind,bag.pose).length;
}

// Report physical access separately from a warning. Blocking a bag whose
// owner comes later can be the right move in a full room.
export function preview(state,bag,pose) {
  const cells = footprint(bag.kind,pose,state.room);
  if (!cells) return { error:'outside' };
  if (bag.pose) {
    if (!canLift(state,bag)) return { error:'trapped' };
    const old = footprint(bag.kind,bag.pose,state.room);
    if (old.every((key,i) => key === cells[i])) return { error:'same' };
  }
  const slots = board(state,bag.id);
  if (cells.some(key => slots.has(key))) return { error:'taken' };
  if (blockers(slots,bag.kind,pose).length) return { error:'path' };
  for (const key of cells) slots.set(key,bag.id);
  const behind = state.bags.filter(other => other.id !== bag.id && other.pose &&
    blockers(slots,other.kind,other.pose).includes(bag.id));
  return {
    cells,
    blocked: behind.map(other => other.id),
    urgent: behind.filter(other => other.due < bag.collect && !other.late).map(other => other.id)
  };
}

export function options(state,bag,turn=false) {
  const result = [];
  const size = dimensions(bag.kind,turn);
  if (!size) return result;
  for (let y=state.room.depth-size.h; y>=0; y--) {
    for (let x=0; x<=state.room.width-size.w; x++) {
      const pose = { x,y,turn };
      const check = preview(state,bag,pose);
      if (!check.error) result.push({ pose,...check });
    }
  }
  return result;
}

// A compact ledger of occupied cells also works with a screen reader. Use
// coordinates, not spacing or colors, to identify the position of each item.
export function ledger(state) {
  const slots = board(state);
  const rows = [];
  for (let y=0; y<state.room.depth; y++) {
    const row = [];
    for (let x=0; x<state.room.width; x++) {
      const key = cell(x,y);
      row.push({ key, occupant: slots.get(key) });
    }
    rows.push(row);
  }
  return rows;
}
