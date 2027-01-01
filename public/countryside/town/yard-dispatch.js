// A paper exercise using dated register counts. "Distance" is deliberately
// the sum of the displayed one-way distances from this sign. It is neither
// a road route nor a rental. Never turn a blank or split entry into a zero.
export const jobs = [
  // First read a single column, then combine two categories, then two yards.
  ['near',1,1], ['spare',1,1], ['recent',1,1], ['reserve',1,1],
  ['near',2,1], ['spare',2,1], ['recent',2,1], ['reserve',2,1],
  ['near',2,2], ['spare',2,2], ['recent',2,2], ['reserve',2,2]
];

function shuffle(items, random) {
  for (let i=items.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1));
    [items[i],items[j]] = [items[j],items[i]];
  }
  return items;
}

function nearby(rows, place) {
  const list = [];
  for (const [x,z,area,date,stock] of rows) {
    if (x === place.x && z === place.z) continue;
    const metres = Math.round(Math.hypot(x-place.x,z-place.z));
    list.push({x,z,area,date,stock,metres});
  }
  return list.sort((a,b) => a.metres-b.metres || a.x-b.x || a.z-b.z);
}

function bundles(size) {
  const ids = [];
  for (let i=0; i<4; i++) {
    if (size===1) ids.push([i]);
    else for (let j=i+1; j<4; j++) ids.push([i,j]);
  }
  return ids;
}

function stats(cards, columns, indices) {
  const selected = indices.map(i => cards[i]);
  return {
    counts:columns.map(col => selected.reduce((n,c) => n+c.stock[col],0)),
    distance:selected.reduce((n,c) => n+c.metres,0),
    oldest:selected.map(c=>c.date).sort()[0],
  };
}

function evaluate(order, indices) {
  const {cards, columns, minimum, task} = order;
  const result = stats(cards,columns,indices);
  result.delta = result.counts.map((v,i) => v-minimum[i]);
  result.complete = result.delta.every(n=>n>=0);
  result.spare = result.delta.reduce((n,m)=>n+m,0);
  result.reserve = Math.min(...result.delta);
  // All penalties use ascending order. A later date or larger bottleneck
  // reserve wins. Equal scores are all valid, regardless of card order.
  switch (task) {
    case 'near': result.rank = result.distance; break;
    case 'recent': result.rank = -Number(result.oldest.replaceAll('-','')); break;
    case 'spare': result.rank = result.spare; break;
    case 'reserve': result.rank = -result.reserve; break;
  }
  return result;
}

export function checkDispatch(order, indices) {
  if (!Array.isArray(indices) || indices.length !== order.size ||
      new Set(indices).size !== indices.length ||
      indices.some(i=>!Number.isInteger(i) || i<0 || i>=order.cards.length)) return null;
  const result = evaluate(order,indices);
  const best = evaluate(order,order.answers[0]);
  return {...result, best, correct:result.complete && result.rank===best.rank};
}

// Use totals that actually occur on the cards. The order must have at
// least two feasible allocations with different scores. Prefer one real
// shortage too, so optimizing a distance alone does not solve the puzzle.
function allocate(cards, columns, size, task, random) {
  const sets = bundles(size);
  const totals = sets.map(ids => stats(cards,columns,ids).counts);
  const levels = columns.map((_,i) =>
    shuffle([...new Set(totals.map(line=>line[i]).filter(n=>n>0))],random));
  let fallback;
  for (const first of levels[0]) for (const second of levels[1] || [null]) {
    const minimum = second===null ? [first] : [first,second];
    const order = {cards,columns,size,task,minimum};
    const plans = sets.map(ids=>({...evaluate(order,ids),ids})).filter(p=>p.complete);
    if (new Set(plans.map(p=>p.rank)).size<2) continue;
    const optimum = Math.min(...plans.map(p=>p.rank));
    order.answers = plans.filter(p=>p.rank===optimum).map(p=>p.ids);
    if (plans.length<sets.length) return order;
    fallback ||= order;
  }
  return fallback;
}

// Rotate categories on every run. Try nearby alternatives in bounded
// windows to avoid inventing composite counts when comparing yards.
function draw(list, job, offset, random) {
  const [task,width,size] = job;
  for (let shift=0;shift<8;shift++) {
    const first = (offset+shift)%8;
    for (let delta=1;delta<=(width===1 ? 1 : 7);delta++) {
      const columns = width===1 ? [first] : [first,(first+delta)%8];
      const candidates = list.filter(row =>
        columns.every(i=>Number.isInteger(row.stock[i])) &&
        columns.some(i=>row.stock[i]>0));
      if (candidates.length<4) continue;
      const pool = shuffle(candidates.slice(0,12),random);
      for (let start=0; start<=pool.length-4; start++) {
        const order = allocate(pool.slice(start,start+4),columns,size,task,random);
        if (order) return order;
      }
    }
  }
  return null;
}

export function dispatchDeck(rows, place, random=Math.random) {
  const list = nearby(rows,place);
  const categories = shuffle([0,1,2,3,4,5,6,7],random);
  return jobs.map((job,i) => draw(list,job,categories[i%8],random)).filter(Boolean);
}
