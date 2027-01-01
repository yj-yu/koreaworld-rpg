import {mix} from './seedlings.js';

// Four bits, clockwise from north. Every gate is a quarter-turn valve.
export const north=1, east=2, south=4, west=8;
const opposite=[south,west,north,east];
export const turn=value=>((value<<1)&15)|(value>>3);

export function rotations(value) {
  const list=[value];
  while (turn(list.at(-1))!==value) list.push(turn(list.at(-1)));
  return list;
}

function neighbours(i,width,height) {
  return [
    i>=width ? i-width : -1,
    i%width<width-1 ? i+1 : -1,
    i+width<width*height ? i+width : -1,
    i%width ? i-1 : -1
  ];
}

export function canal(rand,level,places) {
  const width=level===1 ? 3 : 4;
  const height=level===3 ? 4 : 3;
  const size=width*height;
  const network=Array(size).fill(0);
  const source=rand(width);
  const connected=[source];
  // Build a tree from the spring. No isolated loops are present in the
  // hidden solution. A new board is guaranteed to have a complete route.
  while (connected.length<size) {
    const edges=[];
    for (const from of connected) {
      for (const [d,to] of neighbours(from,width,height).entries()) {
        if (to>=0 && !connected.includes(to)) edges.push({from,to,d});
      }
    }
    const {from,to,d}=edges[rand(edges.length)];
    network[from]|=1<<d;
    network[to]|=opposite[d];
    connected.push(to);
  }
  const initial=network.map(mask=>mix(rotations(mask),rand)[0]);
  if (initial.every((n,i)=>n===network[i])) {
    const i=network.findIndex(mask=>mask!==15);
    initial[i]=turn(initial[i]);
  }
  // The optional extra column and row are feeder ditches for larger sites.
  const outlets=places.map((crop,i)=>({
    plot:i,crop,cell:Math.floor(i/3)*width+i%3
  }));
  const board={initial,width,height,source,outlets};
  const goals=solveWater(board);
  if (goals.some(goal=>goal.every((mask,i)=>mask===initial[i]))) {
    const i=initial.findIndex(mask=>mask!==15);
    initial[i]=turn(initial[i]);
  }
  const best=Math.min(...goals.map(goal=>movesLeft(initial,goal)));
  return {...board,best,goals};
}

export function flow(board,masks) {
  const {width,height,source}=board;
  const distance=masks.map(()=>-1);
  const leaks=new Set();
  const wet=[source];
  distance[source]=0;
  for (let k=0;k<wet.length;k++) {
    const i=wet[k];
    for (const [d,j] of neighbours(i,width,height).entries()) {
      if (!(masks[i] & (1<<d))) continue;
      if (j<0 || !(masks[j]&opposite[d])) {
        leaks.add(i);
      } else if (distance[j]<0) {
        distance[j]=distance[i]+1;
        wet.push(j);
      }
    }
  }
  const fed=board.outlets.filter(o=>distance[o.cell]>=0).length;
  return {wet,distance,leaks,fed,complete:wet.length===masks.length && !leaks.size};
}

// Reject outward-facing gates and enforce the two already placed edges.
// The final traversal also rejects disconnected cycles.
export function solveWater(board) {
  const {width,height,initial}=board;
  const solutions=[];
  const masks=[];
  const possibilities=initial.map(rotations);
  function visit(i) {
    if (i===initial.length) {
      if (flow(board,masks).complete) solutions.push(masks.slice());
      return;
    }
    const above=i>=width && !!(masks[i-width]&south);
    const left=i%width>0 && !!(masks[i-1]&east);
    for (const value of possibilities[i]) {
      if (!!(value&north)!==above || !!(value&west)!==left) continue;
      if (i%width===width-1 && (value&east)) continue;
      if (i>=width*(height-1) && (value&south)) continue;
      masks.push(value);
      visit(i+1);
      masks.pop();
    }
  }
  visit(0);
  return solutions;
}

function movesLeft(masks,goal) {
  return masks.reduce((n,mask,i)=>n+rotations(mask).indexOf(goal[i]),0);
}

export function waterHint(board,masks) {
  let target, best=Infinity;
  for (const goal of board.goals) {
    const steps=movesLeft(masks,goal);
    if (steps<best) {
      best=steps;
      target=goal;
    }
  }
  return masks.findIndex((value,i)=>value!==target[i]);
}
