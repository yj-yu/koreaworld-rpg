// Fictional 4x4 irrigation layouts. Facility records seed the variants,
// never a claim about the site's real canals. Each design is a tree.

import { courses, scramble, unambiguous } from './courses.js';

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

// Every field has exactly one upstream neighbour one step closer to the
// inlet. The opposite corner always receives water in six steps.
function slope(join,pick) {
  for (let i=1; i<16; i++) {
    const west = i<4 || (i%4 !== 0 && pick(2));
    join(i,west ? i-1 : i-4);
  }
}

// Two long mains with one cross gate. The outer banks each have two
// independently supplied pairs, fed from either end.
function banks(join,pick) {
  chain([1,5,9,13],join);
  chain([2,6,10,14],join);
  const gate = 1+4*pick(4);
  join(gate,gate+1);
  for (const bank of [0,3,8,11]) {
    join(bank,bank+4);
    const tap = bank+4*pick(2);
    join(tap,tap+(bank%4 ? -1 : 1));
  }
}

// Four corner branches share an open central channel. Each branch
// passes through its corner and terminates at the other outside tile.
function corners(join,pick) {
  const centre = [5,6,10,9];
  const gap = pick(4);
  chain(centre.slice(gap).concat(centre.slice(0,gap)),join);
  for (const [hub,a,corner,b] of [[5,1,0,4],[6,2,3,7],[10,11,15,14],[9,8,12,13]]) {
    chain([a,corner,b],join);
    join(hub,pick(2) ? a : b);
  }
}

// Divide a parcel into two smaller fields and give them just one
// shared sluice. Each cut joins disjoint trees, so no loops can form.
function parcels(join,pick) {
  function divide(first,width,height) {
    if (width===1 && height===1) return;
    if (height===1 || (width>1 && pick(2))) {
      const left = 1+pick(width-1);
      const gate = first+left+4*pick(height);
      join(gate-1,gate);
      divide(first,left,height);
      divide(first+left,width-left,height);
    } else {
      const top = 1+pick(height-1);
      const gate = first+4*top+pick(width);
      join(gate-4,gate);
      divide(first,width,top);
      divide(first+4*top,width,height-top);
    }
  }
  divide(0,4,4);
}

// Append new designs so every existing facility keeps its first nine boards.
const designs = [terraces,plots,perimeter,furrow,slope,banks,corners,parcels];
export const firstCourse = designs.length+1;
export const stages = firstCourse+courses.length;

export function fieldPuzzle(stage,pick,turn) {
  const index = stage-firstCourse;
  if (index>=0) {
    for (let attempt=0; attempt<16; attempt++) {
      const target = layout(courses[index],pick);
      if (!unambiguous(target,turn)) continue;
      const start = scramble(target,pick,turn,20+index);
      if (start) return {target,start};
    }
    // Each course has a verified first-choice layout. Bound retries for
    // seeds that repeatedly produce ambiguous or low-capacity trees.
    const target = layout(courses[index],()=>0);
    return {target,start:scramble(target,pick,turn,20+index)};
  }
  const target = layout(designs[stage-1],pick);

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

function layout(design,pick) {
  const target = Array(16).fill(0);
  const transpose = pick(2);
  const project = i => transpose ? (i%4)*4+(i>>2) : i;
  design((from,to) => {
    const a = project(from), b = project(to);
    const d = b>a ? (b-a===1 ? 1 : 2) : (a-b===1 ? 3 : 0);
    target[a] |= 1 << d;
    target[b] |= 1 << (d^2);
  },pick);
  return target;
}
