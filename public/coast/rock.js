// Index the first part of one local mesh. Keep just offsets into its existing
// index array. No copies of vertices, colliders per face or raycasts per tick.
// Only the worker assembling a rocky island calls this.
const cell = 5;
export function grid(g, end = g.index.count) {
  const p = g.attributes.position.array, ix = g.index.array;
  let left = Infinity, right = -Infinity, near = Infinity, far = -Infinity;
  const col = a => Math.floor(p[a] / cell);
  for (let i = 0; i < end; ++i) {
    const a = ix[i]*3, x = col(a), z = col(a+2);
    left = Math.min(x,left);
    right = Math.max(x,right);
    near = Math.min(z,near);
    far = Math.max(z,far);
  }
  const w = right-left+1, h = far-near+1;
  // Two passes. Count entries, then fill the contiguous ranges backwards.
  const starts = new Uint32Array(w*h+1);
  function visit(out) {
    for (let i=0; i<end; i+=3) {
      const a = ix[i]*3, b = ix[i+1]*3, c = ix[i+2]*3;
      const x0 = Math.min(col(a),col(b),col(c))-left, x1 = Math.max(col(a),col(b),col(c))-left;
      const z0 = Math.min(col(a+2),col(b+2),col(c+2))-near, z1 = Math.max(col(a+2),col(b+2),col(c+2))-near;
      for (let z=z0; z<=z1; z++) for (let x=x0; x<=x1; x++) {
        const j = z*w+x;
        if (out) out[--starts[j]] = i;
        else starts[j]++;
      }
    }
  }
  visit();
  for (let i=1; i<starts.length; i++) starts[i]+=starts[i-1];
  const bins = new Uint32Array(starts.length+starts.at(-1));
  visit(bins.subarray(starts.length));
  bins.set(starts);
  return { left, near, w, h, bins };
}

// Sample precisely the rendered triangles in this column. Return no height
// in the sea, under piers or off the mesh. Decks and stairs use their own
// clearance rules. The same query can serve both height and ground cover.
export function surface(site, { pos:p, indices:ix, y, rock:{left,near,w,h,bins} }) {
  const base = w*h+1;
  let oldX, oldZ, oldHeight;
  return function sample(x,z) {
    if (x===oldX && z===oldZ) return oldHeight;
    const u = x-site.x, v = z-site.z;
    const i = Math.floor(u/cell)-left, j = Math.floor(v/cell)-near;
    if (i<0 || j<0 || i>=w || j>=h) return;
    const slot = j*w+i;
    let top;
    for (let k=bins[slot]; k<bins[slot+1]; k++) {
      const t = bins[base+k];
      const a = ix[t]*3, b = ix[t+1]*3, c = ix[t+2]*3;
      const dx = u-p[a], dz = v-p[a+2];
      const bx = p[b]-p[a], bz = p[b+2]-p[a+2], cx = p[c]-p[a], cz = p[c+2]-p[a+2];
      const det = bx*cz-bz*cx;
      if (Math.abs(det)<1e-8) continue;
      const s = (dx*cz-dz*cx)/det, r = (bx*dz-bz*dx)/det;
      if (s < -1e-7 || r < -1e-7 || s+r>1.0000001) continue;
      const level = y+p[a+1]+(p[b+1]-p[a+1])*s+(p[c+1]-p[a+1])*r;
      if (level>=0 && (top==null || level>top)) top=level;
    }
    oldX=x; oldZ=z;
    return oldHeight=top;
  };
}

// A distant map arrival can start on a temporary hill far above the
// island. Apply the rock height once, only at the requested point. A
// rebuild or a later dive at the same coordinates must not undo a jump.
const settled = new WeakSet();
function settleRock(st, sample) {
  const trip=st?.tpFrom;
  if (!trip || settled.has(trip)) return;
  const y=sample(trip[4],trip[5]);
  if (y==null) return;
  settled.add(trip);
  const p=st.pos;
  if (st.mode!=='walk' || st.seat || st.metro || !st.onGround || st.vy>0 ||
      !p || p.x!==trip[4] || p.z!==trip[5]) return;
  p.y=y;
  st.vy=0;
}

// Adjacent rock groups may arrive in either order. Drop even the dispatch
// function after the last visit. Nothing here runs in the rest of Korea.
export function bindRock(kr, site, data, st) {
  if (!kr) return;
  const sample = surface(site,data);
  if (!kr.rockAt) {
    const samples = [];
    function rockAt(x,z) {
      for (let i=samples.length-1; i>=0; --i) {
        const height=samples[i](x,z);
        if (height!=null) return height;
      }
    }
    rockAt.samples=samples;
    kr.rockAt=rockAt;
  }
  const group=kr.rockAt, list=group.samples;
  settleRock(st, sample);
  list.push(sample);
  return () => {
    const i=list.indexOf(sample);
    if (i>=0) list.splice(i,1);
    if (!list.length && kr.rockAt===group) kr.rockAt=undefined;
  };
}
