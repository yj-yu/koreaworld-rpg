// Grid squares include the seam allowance. The model treats every piece as
// double-sided bunting with no directional print, so a quarter turn is legal.
function dice(seed) {
  let state = seed >>> 0;
  return limit => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * limit);
  };
}

function divide(width, height, count, random) {
  const parts = [{x:0, y:0, w:width, h:height}];
  while (parts.length < count) {
    const options = [];
    for (let i = 0; i < parts.length; ++i) {
      const {x,y,w,h} = parts[i];
      for (let cut = 1; cut < w; ++cut) {
        options.push([i, {x,y,w:cut,h}, {x:x+cut,y,w:w-cut,h}]);
      }
      for (let cut = 1; cut < h; ++cut) {
        options.push([i, {x,y,w,h:cut}, {x,y:y+cut,w,h:h-cut}]);
      }
    }
    // Prefer useful panels over slivers without always picking the middle.
    const smaller = ([,a,b]) => Math.min(a.w*a.h, b.w*b.h);
    options.sort((a,b) => smaller(b)-smaller(a));
    const [i,left,right] = options[random(Math.ceil(options.length / 3))];
    parts.splice(i, 1, left, right);
  }
  return parts;
}

function rectangle(board, {w,h}, x, y) {
  if (x < 0 || y < 0 || x+w > board.width || y+h > board.height) return null;
  const cells = [];
  for (let i = 0; i < h; ++i) {
    for (let j = 0; j < w; ++j) cells.push((y+i)*board.width+x+j);
  }
  return cells;
}

export function turn({w,h}) { return {w:h,h:w}; }

function remnants(pieces, width, random) {
  // Pack a witness solution into a larger sheet. The missing squares are
  // stained or have grommet holes, so they must remain outside every piece.
  const board = {width, height:pieces.length * width};
  const used = new Set();
  let bottom = 0;
  for (const piece of [...pieces].sort((a,b)=>b.w*b.h-a.w*a.h)) {
    const size = random(2) ? piece : turn(piece);
    const positions = [];
    for (let y = 0; y <= bottom + 1; y++) {
      for (let x = 0; x <= width-size.w; x++) {
        const area = rectangle(board, size, x, y);
        if (area && !area.some(cell=>used.has(cell))) positions.push({area,y});
      }
    }
    const {area,y} = positions[random(Math.min(positions.length, width-1))];
    area.forEach(cell=>used.add(cell));
    bottom = Math.max(bottom, y+size.h);
  }
  const cells = Array.from({length:width*bottom}, (_,i)=> used.has(i) ? -1 : -2);
  return {width, height:bottom, cells, pins:{}};
}

export function request(seed, month, level, kind) {
  const random = dice(seed ^ Math.imul(31*month+level*7+kind, 0x9e3779b9));
  const width = level+2;
  const height = level < 3 ? 3 : 4;
  const parts = divide(width,height,level+3,random);
  const pieces = parts.map(({w,h})=>({w,h}));
  const blank = {width,height,cells:Array(width*height).fill(-1),pins:{}};
  // Placement marks record the customer's request. A tote has its mark at
  // the upper edge, a seat cover near the middle, a hanging at the bottom.
  const top = [0, Math.floor(height/2), height-1][kind];
  const anchor = random(width)+top*width;
  const owner = cell=>parts.findIndex(p=>rectangle(blank,p,p.x,p.y).includes(cell));
  blank.pins[anchor] = owner(anchor);
  if (level >= 2) {
    const second = blank.cells.map((_,i)=>i).filter(i=>owner(i)!==owner(anchor));
    const pin = second[random(second.length)];
    blank.pins[pin] = owner(pin);
  }
  return {
    pieces, blank, sheet:remnants(pieces,width+1,random),
    start:[[0,0],[width,height],[width,0]][kind],
  };
}

// A placement is a single atomic move. A failed cut leaves the sheet alone.
export function place(board, pieces, id, rotated, cell) {
  if (!Number.isInteger(id) || !pieces[id] || board.cells.includes(id) ||
      !Number.isInteger(cell) || cell < 0 || cell >= board.cells.length) return null;
  const size = rotated ? turn(pieces[id]) : pieces[id];
  const area = rectangle(board,size,cell%board.width,Math.floor(cell/board.width));
  if (!area || area.some(i=>board.cells[i] !== -1)) return null;
  for (const [key,owner] of Object.entries(board.pins)) {
    if ((owner === id) !== area.includes(+key)) return null;
  }
  const cells = board.cells.slice();
  area.forEach(i=>{ cells[i]=id; });
  return {...board,cells};
}

export function complete(board) { return !board.cells.includes(-1); }

export function plan(board, pieces) {
  const failed = new Set();
  function search(state) {
    const cell = state.cells.indexOf(-1);
    if (cell < 0) return [];
    const key = state.cells.join(',');
    if (failed.has(key)) return null;
    // The first empty square must be the upper left of some rectangle.
    for (let id=0; id<pieces.length; ++id) {
      for (const rotated of [false,true]) {
        if (rotated && pieces[id].w === pieces[id].h) continue;
        const next = place(state,pieces,id,rotated,cell);
        if (!next) continue;
        const suffix = search(next);
        if (suffix) return [{id,rotated,cell},...suffix];
      }
    }
    failed.add(key);
    return null;
  }
  return search(board);
}
