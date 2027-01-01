import {draw,shuffle} from './pantry.js';

// Return only unopened spare stock. The two sides of a festival cart start
// with different ballast. Every crate travels one more leg than the next.
// These weights and balance tolerances are game conventions.
export function cart(seed,level,menu,receipts) {
  const rand=draw(seed ^ 0x35b7d);
  const sides=[1+rand(3),1+rand(3)];
  const goods=shuffle(receipts,rand).map(({dish,value})=>({
    dish, weight:1+((dish.cost+value+rand(4))%5)
  }));
  const reserve=shuffle(menu,rand).slice(0,level-1);
  for (const dish of reserve) goods.push({dish,weight:2+rand(3)});
  const total=goods.reduce((s,g)=>s+g.weight,sides[0]+sides[1]);
  const capacity=Math.ceil(total/2)+2;
  const trip={sides,goods,capacity};
  const free=plan(trip,Infinity);
  // The easiest level leaves room for extra imbalance. Every level admits
  // at least one full trip, even when a pantry yields many heavy crates.
  trip.limit=free.peak+3-level;
  return trip;
}

export function load(trip,choices) {
  const sides=trip.sides.slice();
  const trace=[];
  let effort=0, peak=0;
  for (const [i,side] of choices.entries()) {
    if (!trip.goods[i] || (side!==0 && side!==1)) throw Error('Invalid cart load');
    sides[side]+=trip.goods[i].weight;
    const gap=Math.abs(sides[0]-sides[1]);
    const jam=gap>trip.limit || sides[side]>trip.capacity;
    trace.push({side,gap,jam});
    peak=Math.max(peak,gap);
    effort+=gap;
  }
  const blocked=trace.some(step=>step.jam);
  const complete=!blocked && choices.length===trip.goods.length;
  return {sides,trace,effort,peak,blocked,complete};
}

// First pass finds the smallest possible peak. In the second pass, minimize
// total wobble over all legs, subject to a cap on each individual crossing.
export function plan(trip,limit=trip.limit) {
  const paths=[], path=[];
  let best=Infinity, peak=Infinity;
  function push(left,right,maxGap,effort) {
    if (left>trip.capacity || right>trip.capacity || maxGap>limit) return;
    const cost=limit===Infinity ? maxGap : effort;
    if (cost>best) return;
    const next=trip.goods[path.length];
    if (!next) {
      if (cost<best) {
        paths.length=0;
        best=cost;
        peak=maxGap;
      }
      paths.push(path.slice());
      return;
    }
    for (let side=0;side<2;side++) {
      const a=left+(side===0 ? next.weight : 0);
      const b=right+(side===1 ? next.weight : 0);
      const gap=Math.abs(a-b);
      path.push(side);
      push(a,b,Math.max(maxGap,gap),effort+gap);
      path.pop();
    }
  }
  push(...trip.sides,0,0);
  return {best,peak,paths};
}
