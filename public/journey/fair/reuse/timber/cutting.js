export const kerf=3;
export const reuseLength=300;
const sum=lengths=>lengths.reduce((a,b)=>a+b,0);

// A matching end can be used without cutting. A shorter offcut must have
// enough room for the blade. Keep this convention for both player and solver.
export function offcut(stock,length) {
  if (stock===length) return 0;
  return stock>=length+kerf?stock-length-kerf:-1;
}

export function recover(lengths) {
  return sum(lengths.filter(x=>x>=reuseLength));
}

// Stock IDs are irrelevant to the search, not to the player. Memoize sorted
// lengths and reconstruct a move using the original board IDs afterwards.
// On a used board the exact-end case consumes n-1 kerfs, otherwise n.
// Both totals are independent of order. Fix the longest part first so we
// need only branch over distinct boards, never permutations of parts.
export function cuttingPlan(stock,required) {
  const memo=new Map();
  const desc=(a,b)=>b-a;
  function solve(left,needs) {
    if (!needs.length) return {saved:recover(left)};
    if (sum(left)<sum(needs)||left[0]<needs[0]) return null;
    const key=left.join(',')+'|'+needs.join(',');
    if (memo.has(key)) return memo.get(key);
    let best=null;
    const [length,...rest]=needs;
    for (let b=0;b<left.length;b++) {
      if (left[b]===left[b-1]) continue;
      const end=offcut(left[b],length);
      if (end<0) continue;
      const next=left.slice();
      next[b]=end;
      const tail=solve(next.sort(desc),rest);
      if (tail&&(!best||tail.saved>best.saved)) {
        best={saved:tail.saved,board:left[b],length};
      }
    }
    memo.set(key,best);
    return best;
  }
  return solve(stock.slice().sort(desc),required.slice().sort(desc));
}

export function prepareStock(parts,draw) {
  const boards=[];
  for (let i=0;i<parts.length;i+=2) {
    const pair=parts.slice(i,i+2);
    const allowance=draw(4)===0?0:kerf+draw(6)*25;
    boards.push(sum(pair)+kerf*(pair.length-1)+allowance);
  }
  boards.push(Math.max(...parts)+kerf+draw(3)*100);
  return boards;
}

export function inventory(job,cuts) {
  const stock=job.stock.slice();
  const missing=job.joints.map(j=>j.index);
  let dust=0;
  for (const {piece,board} of cuts) {
    if (!missing.includes(piece)||!Number.isInteger(board)||board<0||board>=stock.length) return null;
    const length=job.joints[piece].length;
    const tail=offcut(stock[board],length);
    if (tail<0) return null;
    dust+=stock[board]-length-tail;
    stock[board]=tail;
    missing.splice(missing.indexOf(piece),1);
  }
  const saved=recover(stock);
  return {stock,missing,dust,saved,scrap:sum(stock)-saved};
}

export function nextCut(job,{stock,missing}) {
  if (!missing.length) return null;
  const plan=cuttingPlan(stock,missing.map(i=>job.joints[i].length));
  if (!plan) return null;
  const piece=missing.find(i=>job.joints[i].length===plan.length);
  return {piece,board:stock.indexOf(plan.board),saved:plan.saved};
}
