// Packing games use invented silhouettes. Each cut sheet describes both
// the fixed padding and three pieces known to fill its remaining space.
const sheets = [
  [
    ['11##','1222','1123','#333'],
    ['111#','1#22','332#','#322'],
    ['#11#','1122','3#22','3332'],
    ['1111','#22#','3322','33##'],
    ['11#3','12#3','1223','#233'],
    ['1#33','1113','221#','#222'],
  ],
  [
    ['111##','12223','11233','##233'],
    ['#111#','11222','#22#3','33333'],
    ['11#22','1#223','11123','###33'],
    ['11#33','#1223','11233','#222#'],
    ['111#3','1#223','12233','#22#3'],
    ['#11##','11223','1#233','#2233'],
  ],
  [
    ['11#33','11#3#','11233','11223','##22#'],
    ['111##','1#122','1122#','#2233','3333#'],
    ['11##3','#1#33','112#3','22233','#22##'],
    ['11#33','1#23#','11233','1#223','##22#'],
    ['111#1','1#111','22222','33#23','#3333'],
    ['111##','1#112','22222','332#2','33333'],
  ],
];

// Shift a rotated shape so its topmost row starts at the anchor. Lower
// rows may extend to the left of the anchor. No reflection is allowed.
function normalize(points) {
  const sorted = points.slice().sort(([x,y],[a,b]) => y-b || x-a);
  const [x0,y0] = sorted[0];
  return sorted.map(([x,y]) => [x-x0,y-y0]);
}

export function rotate(points) {
  return normalize(points.map(([x,y]) => [-y,x]));
}

export function crate(seed, level, ids) {
  if (![1,2,3].includes(level)) throw Error('Invalid crate level');
  let n = seed >>> 0;
  for (const ch of ids.join('/')) n = (Math.imul(n,31) + ch.charCodeAt(0)) >>> 0;
  const options = sheets[level-1];
  const index = n % options.length;
  const plan = options[index];
  const width = plan[0].length, height = plan.length;
  const cells = [...plan.join('')];
  const blocks = ['1','2','3'].map((key,i) => {
    let shape = normalize(cells.flatMap((v,p) => v === key ? [[p%width,Math.floor(p/width)]] : []));
    for (let turn = (n >>> (5+i*2)) % 4; turn; turn--) shape = rotate(shape);
    const angles = [shape];
    while (angles.length < 4) angles.push(rotate(angles.at(-1)));
    return angles;
  });
  return {width,height,blocks,level,index,padding:cells.map(v => v === '#')};
}

export function footprint(box, piece, turn, anchor) {
  const {width,height,blocks} = box;
  if (!Number.isInteger(anchor) || anchor < 0 || anchor >= width*height ||
      !Number.isInteger(piece) || !Number.isInteger(turn) || !blocks[piece]?.[turn]) return null;
  const result = [];
  for (const [dx,dy] of blocks[piece][turn]) {
    const x = anchor%width+dx, y = Math.floor(anchor/width)+dy;
    if (x < 0 || y < 0 || x >= width || y >= height) return null;
    result.push(y*width+x);
  }
  return result;
}

function touching(box, a, b) {
  if (box.level === 1) return false;
  const {width} = box;
  const x = Math.abs(a%width - b%width);
  const y = Math.abs(Math.floor(a/width) - Math.floor(b/width));
  return box.level === 2 ? x+y === 1 : Math.max(x,y) === 1;
}

// Rebuild every footprint from its anchor and angle. Callers cannot
// declare a piece packed by supplying a matching count of spare cells.
export function check(box, placed) {
  const board = box.padding.map(p => p ? -2 : -1);
  if (!Array.isArray(placed) || placed.length !== 3) return {error:'edge'};
  for (let i=0; i<3; i++) {
    const move = placed[i];
    if (move === null) continue;
    const cells = footprint(box,i,move?.turn,move?.anchor);
    if (!cells) return {error:'edge'};
    for (const p of cells) {
      if (board[p] === -2) return {error:'padding'};
      if (board[p] !== -1) return {error:'overlap'};
      board[p] = i;
    }
  }
  for (const [p,i] of board.entries()) {
    if (i === 0 && board.some((j,q) => j === 2 && touching(box,p,q))) return {error:'contact'};
  }
  return {board, solved:!board.includes(-1)};
}

// Find the closest complete packing, keeping as many placed pieces as
// possible. Count symmetric rotations as the same arrangement.
export function suggest(box, placed) {
  const start = check(box,placed);
  if (start.error || start.solved) return null;
  const choices = box.blocks.map((angles,i) => {
    const list = [], seen = new Set();
    for (let turn=0; turn<4; turn++) {
      const key = JSON.stringify(angles[turn]);
      if (seen.has(key)) continue;
      seen.add(key);
      for (let anchor=0; anchor<box.padding.length; anchor++) {
        const cells = footprint(box,i,turn,anchor);
        if (cells && cells.every(p => !box.padding[p])) list.push({turn,anchor,cells});
      }
    }
    return list;
  });
  const trial = [null,null,null];
  let best = null;
  function search(i, kept) {
    if (best && kept + 3-i <= best.kept) return;
    if (i === 3) {
      best = {kept, solution:trial.slice()};
      return;
    }
    for (const move of choices[i]) {
      trial[i] = move;
      if (!check(box,trial).error) search(i+1, kept + Number(move.cells.every(p => start.board[p] === i)));
    }
    trial[i] = null;
  }
  search(0,0);
  if (!best) return null;
  for (const [piece,move] of best.solution.entries()) {
    if (placed[piece] && move.cells.some(p => start.board[p] !== piece)) return {piece,remove:true};
  }
  const piece = placed.indexOf(null);
  const {anchor,turn} = best.solution[piece];
  return {piece,anchor,turn};
}
