// Four fictional 4x4 irrigation layouts. Facility records seed the variants,
// never a claim about the site's real canals. Each design is a tree.
export const stages = 5; // original board, then four field designs

function chain(cells, join) {
  for (let i=1; i<cells.length; i++) join(cells[i-1],cells[i]);
}

// A feeder between each neighbouring pair of terraces.
function terraces(join,pick) {
  for (let first=0; first<16; first+=4) {
    chain([first,first+1,first+2,first+3],join);
    if (first) {
      const gate = first+pick(4);
      join(gate-4,gate);
    }
  }
}

// Each small plot has an open corner. Three gates link the four plots.
function plots(join,pick) {
  for (const first of [0,2,10,8]) {
    const loop = [first,first+1,first+5,first+4];
    const gap = pick(4);
    chain(loop.slice(gap).concat(loop.slice(0,gap)),join);
  }
  const boundaries = [
    [[1,2],[5,6]], [[6,10],[7,11]], [[9,10],[13,14]], [[4,8],[5,9]],
  ];
  const gap = pick(4);
  boundaries.forEach((choices,i) => {
    if (i !== gap) join(...choices[pick(2)]);
  });
}

// A perimeter ditch with four inward laterals. Its break changes which
// side of the source feeds each branch.
function perimeter(join,pick) {
  const rim = [0,1,2,3,7,11,15,14,13,12,8,4];
  const gap = 1+pick(11);
  chain(rim.slice(gap).concat(rim.slice(0,gap)),join);
  for (const [field,a,b] of [[5,1,4],[6,2,7],[9,8,13],[10,11,14]])
    join(field,pick(2) ? a : b);
}

// A continuous furrow. Reverse a suffix at a neighbouring bend to
// reroute the tail while keeping one unbranched path through all cells.
function furrow(join,pick) {
  const path = [0,1,2,3,7,6,5,4,8,9,10,11,15,14,13,12];
  for (let step=0; step<12; step++) {
    const end = path[15], bends = [];
    for (let i=0; i<14; i++) {
      const cell = path[i];
      if (Math.abs((cell%4)-(end%4))+Math.abs((cell>>2)-(end>>2)) === 1) bends.push(i);
    }
    const tail = path.splice(bends[pick(bends.length)]+1);
    path.push(...tail.reverse());
  }
  chain(path,join);
}

const designs = [terraces,plots,perimeter,furrow];
export function fieldPuzzle(stage,pick,turn) {
  const target = Array(16).fill(0);
  const transpose = pick(2);
  const project = i => transpose ? (i%4)*4+(i>>2) : i;
  designs[stage-1]((from,to) => {
    const a = project(from), b = project(to);
    const d = b>a ? (b-a===1 ? 1 : 2) : (a-b===1 ? 3 : 0);
    target[a] |= 1 << d;
    target[b] |= 1 << (d^2);
  },pick);

  // Scramble distinct movable tiles. A straight pipe has only two states.
  // Restoring the canonical solution gets progressively more expensive.
  const start = target.slice(), candidates = [];
  for (let i=1; i<16; i++) if (target[i] !== 15) candidates.push(i);
  const count = Math.min(6+2*stage,candidates.length);
  for (let i=0; i<count; i++) {
    const [cell] = candidates.splice(pick(candidates.length),1);
    const straight = turn(turn(target[cell])) === target[cell];
    const cost = straight ? 1 : 1+pick(Math.min(stage,3));
    for (let n=cost; n<4; n++) start[cell] = turn(start[cell]);
  }
  return { target,start };
}
