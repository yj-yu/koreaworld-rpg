// Only a line of 51 heights can touch a neighbouring patch. Copy that
// line before a worker post, never the neighbour's whole survey map.
export function rimLines(rims) {
  if (!rims || !rims.some(r => r.from.fine || r.to.fine)) return rims;
  return rims.map(({x, z, vertical, from, to}) => {
    function edge({grid, fine}, first) {
      if (!fine) return {grid};
      const lines = [];
      for (let i = 0; i < 20; i++) {
        const key = (x*20 + (vertical ? 0 : i))*2048 + z*20 + (vertical ? i : 0);
        const h = fine.get(vertical ? key - (first ? 2048 : 0) : key - (first ? 0 : 1));
        if (!h) continue;
        const line = lines[i] = new Int16Array(51);
        const start = vertical ? (first ? 50 : 0) : (first ? 0 : 2550);
        for (let j = 0; j <= 50; j++) line[j] = h[start + j*(vertical ? 51 : 1)];
      }
      return {grid, lines};
    }
    return {x, z, vertical, from:edge(from, true), to:edge(to, false)};
  });
}

// A cut through an embankment can change height by several metres
// where the survey ends. Join just the exposed area, without lowering
// the high side, lifting the path, or changing the collision surface.
// Append these faces to the existing draw, after the addressable grids.
export function surveyEdges(base, fine, ox, oz, size, rims) {
  const points = [], faces = [], align = new Map(), row = size + 1;
  const left = new Float32Array(51), right = new Float32Array(51);
  function strip(x, z, tx, tz, step) {
    let last = -1;
    // Clockwise round the patch. Each column runs from the fine
    // height to its neighbour. The visible face looks down the step.
    function point(t, y, sign) {
      points.push(x + t*tx, y, z + t*tz, sign*tz, -sign*tx);
      return points.length/5 - 1;
    }
    function span(u, a, b, v, c, d) {
      const sign = (a-b || c-d) > 0 ? 1 : -1;
      const f = last >= 0 ? last : point(u, a, sign);
      const g = a === b ? f : last >= 0 ? f+1 : point(u, b, sign);
      const p = point(v, c, sign), q = c === d ? p : point(v, d, sign);
      if (f !== g) faces.push(f,p,g);
      if (p !== q) faces.push(g,p,q);
      last = p !== q ? p : -1;
    }
    let a = left[0], b = right[0];
    for (let k = step; k <= 50; k += step) {
      const c = left[k], d = right[k];
      if (a !== b || c !== d) {
        if ((a-b)*(c-d) < 0) {
          // The high side changes within this interval. Two triangles
          // meet at the crossing instead of overlapping like a bow tie.
          const r = (a-b)/(a-b+d-c), y = a + r*(c-a);
          span(k-step,a,b,k-step+r*step,y,y);
          span(k-step+r*step,y,y,k,c,d);
        } else span(k-step,a,b,k,c,d);
      }
      a = c; b = d;
    }
  }

  // Interior patch edges. Both profiles are in this mesh. A shared
  // survey edge is normally identical, so compare it just once.
  function edge(h, next, i, j, tx, tz, start, step, opposite) {
    if (tz ? i === 0 || i === size : j === 0 || j === size) return;
    const other = fine.get(next);
    if (other) {
      if (tz < 0 || tx > 0) return;
      let k = 0;
      while (k <= 50 && h[start+k*step] === other[opposite+k*step]) k++;
      if (k > 50) return;
    }
    const di = (tx + tz*row)*3;
    let changed = false;
    for (let k = 0; k <= 50; k++) {
      const q = start + k*step;
      left[k] = h[q]/100;
      if (other) right[k] = other[opposite + k*step]/100;
      else {
        const t = Math.min(4, Math.floor(k/10)), r = k/10 - t;
        const m = (i + j*row)*3 + 1 + t*di;
        right[k] = (1-r)*base.pos[m] + r*base.pos[m+di];
        // The survey stores whole centimetres. Correct just the
        // rounding between posts, in the rendered copy alone.
        if (k % 10 && left[k] !== right[k] && Math.abs(left[k]-right[k]) <= .00501) {
          let list = align.get(h);
          if (!list) align.set(h, list = []);
          list.push(q, right[k]);
          left[k] = right[k];
        }
      }
      if (left[k] !== right[k]) changed = true;
    }
    if (changed) strip(ox+i*10, oz+j*10, tx, tz, 1);
  }
  if (fine) for (const [key,h] of fine) {
    const x = Math.floor((key - oz/50)/2048), z = key - x*2048;
    const i = x*5 - ox/10, j = z*5 - oz/10;
    edge(h,key-1,i,j,1,0,0,1,2550);
    edge(h,key+2048,i+5,j,0,1,50,51,0);
    edge(h,key+1,i+5,j+5,-1,0,2600,-1,50);
    edge(h,key-2048,i,j+5,0,-1,2550,-51,2600);
  }

  // At a 1 km tile edge the two 10 m profiles can also disagree,
  // e.g. a lake shore next to a stream. Use the actual posts on each
  // side, and keep all samples if either side has a finer survey.
  if (rims) for (const {x,z,vertical,from,to} of rimLines(rims)) {
    const tx = vertical ? 0 : 1, tz = vertical ? 1 : 0;
    for (let k = 0; k < 100; k += 5) {
      const X = x*1000 + tx*k*10, Z = z*1000 + tz*k*10;
      const a = from.lines?.[k/5], b = to.lines?.[k/5];
      const step = a || b ? 1 : 10;
      let changed = false;
      for (let p = 0; p <= 50; p += step) {
        const j = k + Math.min(4, Math.floor(p/10)), r = p/10 - (j-k);
        left[p] = a ? a[p]/100 : ((1-r)*from.grid[j] + r*from.grid[j+1])/10;
        right[p] = b ? b[p]/100 : ((1-r)*to.grid[j] + r*to.grid[j+1])/10;
        if (left[p] !== right[p]) changed = true;
      }
      if (changed) strip(X, Z, tx, tz, step);
    }
  }
  return { vertices: points.length/5, indices: faces.length,
    lineUp(pos, h, start, used) {
      const list = align.get(h);
      if (!list) return;
      for (let k = 0; k < list.length; k += 2) {
        const point = list[k];
        pos[(start + (used ? used[point] : point))*3 + 1] = list[k+1];
      }
    },
    write(pos, norm, col, idx, p, n) {
      const first = p/3;
      for (let i = 0; i < points.length; i += 5) {
        pos[p] = points[i]; pos[p+1] = points[i+1]; pos[p+2] = points[i+2];
        norm[p] = points[i+3]; norm[p+2] = points[i+4];
        col[p] = .245; col[p+1] = .236; col[p+2] = .216;
        p += 3;
      }
      for (let i = 0; i < faces.length; i++) idx[n++] = first + faces[i];
    }
  };
}
