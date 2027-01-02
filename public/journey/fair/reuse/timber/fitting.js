// Paper scale model of a levelling jig. Spacers sit under neighboring
// stations of the same rail, and slide by one station per turn.
export function heights(jig,pads) {
  return jig.base.map((h,i)=>h+pads[i]);
}

export function slide(pads,from,to) {
  if (!Number.isInteger(from)||!Number.isInteger(to)||
      Math.abs(from-to)!==1||to<0||to>=pads.length||!(pads[from]>0)) return pads;
  const next=pads.slice();
  next[from]--;
  next[to]++;
  return next;
}

// Each boundary must transport its net surplus to the right (or its
// deficit left). A move crosses exactly one boundary, so this sum is both
// a lower bound and attainable by picking a nonempty source in that flow.
export function adjustment(jig,pads) {
  const current=heights(jig,pads);
  let balance=0,steps=0,move=null;
  for (let i=0;i<current.length-1;i++) {
    balance+=current[i]-jig.target;
    steps+=Math.abs(balance);
    if (move) continue;
    if (balance>0&&pads[i]) move={from:i,to:i+1};
    if (balance<0&&pads[i+1]) move={from:i+1,to:i};
  }
  return {steps,move};
}

export function makeJig(level,draw) {
  const count=level+2;
  const target=5;
  const base=Array.from({length:count},()=>1+draw(4));
  const initial=base.map(x=>target-x);
  const start=draw(2)===0?0:count-1;
  initial[start]--;
  initial[count-1-start]++;
  if (level>=2) {
    const index=start?count-2:1;
    initial[index]--;
    initial[count-1-start]++;
  }
  return {base,target,initial};
}
