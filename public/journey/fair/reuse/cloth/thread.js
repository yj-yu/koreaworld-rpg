// Sew through a crossing without stopping. A change of direction or a gap
// ends the seam. The long outer hems are supplied by the workshop.
export function seams({cells,width,height}) {
  const strips = [];
  function parallel(lines,length,across,along,point) {
    for (let row=1; row<lines; ++row) {
      let start = null;
      for (let i=0; i<=length; ++i) {
        const index = row*across + i*along;
        const edge = i<length && cells[index]!==cells[index-across];
        if (edge && start===null) start = point(row,i);
        if (!edge && start!==null) {
          strips.push([start,point(row,i)]);
          start = null;
        }
      }
    }
  }
  parallel(width,height,1,width,(x,y)=>[x,y]);
  parallel(height,width,width,1,(y,x)=>[x,y]);
  return strips;
}

export const distance = ([x,y],[u,v])=>Math.abs(x-u)+Math.abs(y-v);
export const threaded = start=>({tip:start,used:0,waste:0,stitches:0,path:[]});

export function stitch(strips, state, id, side) {
  if (!Number.isInteger(id) || !strips[id] || state.used & (1<<id) ||
      (side!==0 && side!==1)) return null;
  const from = strips[id][side], to = strips[id][1-side];
  return {
    tip:to, used:state.used | (1<<id),
    waste:state.waste+distance(state.tip,from),
    stitches:state.stitches+distance(from,to),
    path:[...state.path,{id,from,to}]
  };
}

// The sample uses short, grid-aligned floats on the back of the work.
// Find the shortest total from the current tip, with either seam direction.
export function tailor(strips) {
  const memo = new Map();
  function route({tip,used}) {
    if (used === (1<<strips.length)-1) return {cost:0};
    const key = used + '/' + tip.join(',');
    if (memo.has(key)) return memo.get(key);
    let best = {cost:Infinity};
    for (const [id,ends] of strips.entries()) {
      if (used & (1<<id)) continue;
      for (const side of [0,1]) {
        const next = route({tip:ends[1-side],used:used|(1<<id)});
        const cost = distance(tip,ends[side]) + next.cost;
        if (cost < best.cost) best = {id,side,cost};
      }
    }
    memo.set(key,best);
    return best;
  }
  return route;
}
