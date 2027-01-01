import {flow} from './channels.js';

// The handcart visits plots along the paths between beds. A trip starts
// and ends one step below B3. Water arrival and seed selection determine
// the basket loads. All movement is in grid steps, not real distances.
export const gate=10;
export function walk(a,b) {
  return Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3));
}

export function produce(level,places,board,masks) {
  const {distance,complete}=flow(board,masks);
  if (!complete) throw Error('Dry plot');
  const plots=board.outlets.map(({plot,cell})=>({
    plot,crop:places[plot],weight:1+(distance[cell]+2*places[plot]+plot)%3
  }));
  const capacity=8-level;
  const best=routeSolver(plots,capacity);
  return {plots,capacity,best,limit:best.steps+2*(4-level)};
}

export function travel(game,route) {
  const picked=new Set();
  let at=gate, weight=0, steps=0, trips=0;
  for (const i of route) {
    if (i===gate) {
      if (at===gate) throw Error('Empty cart');
      trips++;
      weight=0;
    } else {
      if (!game.plots[i] || picked.has(i)) throw Error('Invalid stop');
      picked.add(i);
      weight+=game.plots[i].weight;
      if (weight>game.capacity) throw Error('Too heavy');
    }
    steps+=walk(at,i);
    at=i;
  }
  const complete=picked.size===game.plots.length && at===gate;
  return {steps,weight,picked,trips,at,complete,ready:complete && steps<=game.limit};
}

// A state's future depends only on unpicked plots, current position and
// available space. Re-entering the gate cannot form a cycle because at
// least one plot is picked between consecutive returns.
export function routeSolver(plots,capacity,start={at:gate,picked:new Set(),weight:0}) {
  const known=new Map();
  const all=(1<<plots.length)-1;
  function visit(mask,at,weight) {
    if (mask===all) return {steps:walk(at,gate),route:at===gate ? [] : [gate]};
    const key=(mask*11+at)*(capacity+1)+weight;
    if (known.has(key)) return known.get(key);
    let best={steps:Infinity,route:[]};
    function take(next,rest) {
      const steps=walk(at,next)+rest.steps;
      if (steps<best.steps) best={steps,route:[next,...rest.route]};
    }
    for (const {plot,weight:load} of plots) {
      if ((mask&(1<<plot)) || weight+load>capacity) continue;
      take(plot,visit(mask|(1<<plot),plot,weight+load));
    }
    if (at!==gate) take(gate,visit(mask,gate,0));
    known.set(key,best);
    return best;
  }
  let mask=0;
  for (const plot of start.picked) mask|=1<<plot;
  return visit(mask,start.at,start.weight);
}

export function pickHint(game,route) {
  const state=travel(game,route);
  const remaining=routeSolver(game.plots,game.capacity,state);
  if (state.steps+remaining.steps>game.best.steps) return 'undo';
  return remaining.route[0];
}
