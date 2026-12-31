// Additional fictional pipe layouts for the same 4 by 4 rotation puzzle.
// A template divides the square into connected basins. Water moves within
// each basin freely, but there is exactly one sluice between each named
// pair. The order of the sluices forms a tree on the basins.
function basins(rows, sluices) {
  const name = rows.join('');
  const inside = [], gates = sluices.map(() => []);
  function edge(a,b) {
    if (name[a] === name[b]) inside.push([a,b]);
    else {
      const i = sluices.findIndex(pair => pair.includes(name[a]) && pair.includes(name[b]));
      if (i !== -1) gates[i].push([a,b]);
    }
  }
  for (let i=0; i<16; i++) {
    if (i%4 !== 3) edge(i,i+1);
    if (i<12) edge(i,i+4);
  }
  return (join,pick) => {
    for (const group of gates) join(...group[pick(group.length)]);
    fill(inside,[],join,pick);
  };
}

// Random spanning forest. Insert the permanent channels before considering
// the other edges so that a branch can never short-circuit a fixed channel.
function fill(edges, fixed, join, pick) {
  const component = Array.from({length:16},(_,i)=>i);
  function take([a,b]) {
    const x = component[a], y = component[b];
    if (x === y) return;
    join(a,b);
    for (let i=0; i<16; i++) if (component[i] === y) component[i] = x;
  }
  fixed.forEach(take);
  const bag = edges.slice();
  while (bag.length) {
    const i = pick(bag.length);
    take(bag[i]);
    bag[i] = bag[bag.length-1];
    bag.pop();
  }
}

function edges(width) {
  const out = [];
  for (let i=0; i<16; i++) {
    if (i%4 >= width) continue;
    if (i%4+1 < width) out.push([i,i+1]);
    if (i<12) out.push([i,i+4]);
  }
  return out;
}

const half = edges(2), square = edges(4);

// Left and right farms share one gate. On the far bank, follow the
// original tree in parallel, reflected across the gate, or end for end.
function twin(transform) {
  return (join,pick) => {
    fill(half,[],(a,b) => {
      join(a,b);
      join(transform(a),transform(b));
    },pick);
    const gate = 4*pick(4)+1;
    join(gate,gate+1);
  };
}

// Lay a single fixed backbone, then grow side branches without loops.
// An offset reflection changes the position of the backbone relative to
// the inlet. Transposition is handled by the common field generator.
function trunk(path) {
  return (join,pick) => {
    const flip = [0,3,12,15][pick(4)];
    const fixed = [];
    for (let i=1; i<path.length; i++) fixed.push([path[i-1]^flip,path[i]^flip]);
    fill(square,fixed,join,pick);
  };
}

// A central four-way distributor cannot rotate. Choose two distributors
// on the same bank or diagonally opposite each other.
function distributors(diagonal) {
  return (join,pick) => {
    const a = [5,6,9,10][pick(4)];
    const b = a ^ (diagonal ? 5 : 1);
    const fixed = square.filter(edge => edge.includes(a) || edge.includes(b));
    fill(square,fixed,join,pick);
  };
}

// A shortest path from the source to the far corner. None of the six
// links can be bypassed even when the side channels turn back upstream.
function staircase(join,pick) {
  const fixed = [];
  let i = 0;
  while (i !== 15) {
    const right = 3 - i%4, down = 3 - (i>>2);
    const next = i + (pick(right+down) < right ? 1 : 4);
    fixed.push([i,next]);
    i = next;
  }
  fill(square,fixed,join,pick);
}

// Sorted by the clockwise turns needed to restore the design. These
// positions are part of the facility's deterministic replay sequence.
export const courses = [
  // Two, three and four independently irrigated plots.
  basins(['AAAA','AAAB','ABBB','BBBB'],['AB']),
  basins(['AAAB','ACCB','ACCB','ABBB'],['AC','CB']),
  basins(['AABB','ACCB','ACCB','DDDD'],['AB','BC','CD']),
  basins(['AAAB','ACBB','CCDB','CDDD'],['AC','CD','DB']),
  // Identify the matching pipe shapes across a single divide.
  twin(i => i+2),
  twin(i => i^3),
  twin(i => 15-i),
  // Long feeds, staggered branches and a bend around a central pond.
  trunk([0,1,2,3,7,11,15]),
  trunk([0,4,5,6,10,11,15]),
  trunk([4,5,1,2,6,10,9,8]),
  staircase,
  // Locked hubs followed by three districts with closely spaced gates.
  distributors(false),
  distributors(true),
  basins(['AABB','ACBB','ACDD','CCDD'],['AB','AC','CD']),
  basins(['AAAB','ACBB','DCCB','DDDB'],['AC','BC','CD']),
  basins(['ABBB','AABC','DACC','DDDC'],['AB','AD','DC']),
];

// Pick distinct corrections whose sum is the stage's target. Straight
// pipes have a period of two, crosses are fixed. The low and high bounds
// leave a feasible allocation for the cells that follow this one.
export function scramble(target, pick, turn, turns) {
  const start = target.slice(), cells = [];
  let capacity = 0;
  for (let i=1; i<16; i++) {
    if (target[i] === 15) continue;
    const limit = turn(turn(target[i])) === target[i] ? 1 : 3;
    cells.push([i,limit]);
    capacity += limit;
  }
  if (capacity < turns) return null;
  while (cells.length) {
    const [i,limit] = cells.splice(pick(cells.length),1)[0];
    capacity -= limit;
    const low = Math.max(1,turns-capacity);
    const high = Math.min(limit,turns-cells.length);
    const cost = low+pick(high-low+1);
    for (let n=cost; n<4; n++) start[i] = turn(start[i]);
    turns -= cost;
  }
  return start;
}

// Reject even a second leak-free arrangement with a disconnected loop.
// Otherwise a player can match every neighbour and still have dry plots.
// The inlet is fixed. North and west are known at each row-major step.
export function unambiguous(target,turn) {
  const pipes = target.slice();
  function other(cell,changed) {
    if (cell === 16) return changed;
    const incoming = (cell>=4 && pipes[cell-4]&4 ? 1 : 0) |
      (cell%4 && pipes[cell-1]&2 ? 8 : 0);
    let mask = target[cell];
    do {
      if ((mask & 9) === incoming && (cell<12 || !(mask&4)) &&
          (cell%4!==3 || !(mask&2))) {
        pipes[cell] = mask;
        if (other(cell+1,changed || mask!==target[cell])) return true;
      }
      mask = turn(mask);
    } while (mask!==target[cell]);
    return false;
  }
  return !other(1,false);
}
