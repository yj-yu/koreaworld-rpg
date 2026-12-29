export function addSportsCenter(sportsShell, col, b, p, yBase, minY, ground) {
  return sportsShell(col, b, p, yBase, minY, ground, cladding);
}

function cladding(form) {
  const { col, L, B, point, eave, rise, face, silver, rim, reveal, frame, pane,
    half, n, skin, section, inside, recess } = form;
  entrance(form);
  // A continuous skin. The glazing replaces metal panels and the seams share their edges.
  const bands = 18;
  for (let j = 0; j < 2*n; j++) {
    const track = Math.min(j, 2*n-1-j);
    const strip = (a,c,mat) => face(section(a,skin[j]), section(c,skin[j]), section(c,skin[j+1]), section(a,skin[j+1]), mat);
    for (let i = 0; i < bands; i++) {
      const a = i * L / bands, c = (i+1) * L / bands, end = i === bands-1 ? c : c-.065;
      const glass = track > 0 && track < 6 && (j<n ? i>=2 && i<16 : i>=4 && i<14);
      const u = .006 + (i%4)*.123, v = .005 + (j%5)*.071;
      strip(a, end, glass ? [...pane,u,v,u+.116,v+.069] : i%2 ? silver : [.73,.79,.81]);
      if (end < c) strip(end, c, glass ? frame : reveal);
    }
  }

  // The glazing sits behind the folded lip. A clipped fan keeps the window grid
  // vertical all the way into the curved shoulders without a rectangular backing wall.
  // Intersect the outer limb of the profile with a mullion or transom.
  const span = (axis, k) => {
    for (let i = n; i > 0; i--) {
      const a = half[i-1], c = half[i];
      if (k >= Math.min(a[axis],c[axis]) && k <= Math.max(a[axis],c[axis]))
        return a[1-axis] + (c[1-axis]-a[1-axis]) * (k-a[axis]) / (c[axis]-a[axis]);
    }
  };
  for (const left of [true,false]) {
    const x = left ? 0 : L, g = left ? recess : L-recess;
    const side = (a,c,d,e,mat) => left ? face(a,c,d,e,mat) : face(e,d,c,a,mat);
    const ring = skin.concat([skin[0]]);
    const uv = ([z,y]) => [.25 + .242*z, .023 + .32*y];
    for (let j = 0; j < ring.length-1; j++) {
      const a = ring[j], c = ring[j+1];
      const A = section(x,a,inside), C = section(x,c,inside);
      side(section(x,a), section(x,c), C, A, rim);
      side(A, C, section(g,c,inside), section(g,a,inside), reveal);
      const [s,t] = left ? [a,c] : [c,a], center = [0,.44];
      col.tri(...section(g,center,inside), ...section(g,s,inside), ...section(g,t,inside), ...pane, ...uv(center), ...uv(s), ...uv(t));
    }
    // Shallow metal fins rise from the dark lines of the shared curtain-wall atlas.
    // The crossbars sit behind the uprights, so the two front faces never coincide.
    const rail = (z0,z1,y0,y1,depth) => {
      const row = u => [[y0,z0],[y0,z1],[y1,z1],[y1,z0]].map(([h,v])=>point(u,h,v));
      const front = row(g + (left ? -depth : depth)), root = row(g);
      side(...front, frame);
      for (let k = 0; k < 4; k++) {
        const l = (k+1)%4;
        side(front[k],root[k],root[l],front[l],reveal);
      }
    };
    const width = B-inside, h = rise-2*inside, bottom = eave+inside;
    for (let i = -3; i <= 3; i++) {
      const t = i / (16*.242), z = t*width;
      rail(z-.055,z+.055,bottom,bottom+h*span(0,Math.abs(t))-.08,.17);
    }
    for (let i = 1; i <= 4; i++) {
      const t = (i/14-.023)/.32, y = bottom+h*t, r = width*span(1,t)-.12;
      rail(-r,r,y-.06,y+.06,.105);
    }
  }
}

// The sliding doors face the drive. Fit the stone apron and the
// approach along the facade to the same terrain the player walks on.
// The transverse joints, threshold and drain share edges with the paving.
function entrance({ point, face, grade, gate, curb, head, ground, B, frame, reveal, rim }) {
  const stone = [[.48,.48,.45],[.52,.51,.48],[.46,.46,.43],[.5,.5,.48]];
  const trim = [.29,.3,.29], grate = [.14,.16,.16];
  const pad = (x,z,h) => point(x,grade(x,B+z)+h,B+z);
  // Choose the diagonal that follows the local fold at each stone.
  const tile = (a,b,c,d,mat) => {
    const y = ground((a[0]+c[0])*.5,(a[2]+c[2])*.5)+.023;
    if (Math.abs((a[1]+c[1])*.5-y) <= Math.abs((b[1]+d[1])*.5-y)) face(a,b,c,d,mat);
    else face(b,c,d,a,mat);
  };
  const lower = ([x,y,z]) => [x,y-.085,z];
  const skirt = (a,b) => face(a,lower(a),lower(b),b,trim);

  const side = [4.04,5,5.96];
  const levels = [curb-B,.53,1.32,1.41,2.32,3.18,...side,6.79,6.9,7.18];
  const edge = (i,z) => pad(gate-4+i,z,.021);
  let row = Array.from({length:9}, (_,i) => edge(i,levels[0]));
  for (let j = 1; j < levels.length; j++) {
    const next = row.map((_,i) => edge(i,levels[j]));
    for (let i = 0; i < 8; i++) {
      const threshold = j <= 2 && i >= 2 && i < 6;
      const border = (i === 0 || i === 7) && j !== 7 && j !== 8;
      tile(row[i],next[i],next[i+1],row[i+1],
        threshold || j === 10 ? grate : j === 3 || border ? trim : stone[(i*3+j*j+i*j)%4]);
    }
    if (j !== 7 && j !== 8) {
      skirt(row[0],next[0]);
      skirt(next[8],row[8]);
    }
    if (j === levels.length-1) for (let i = 0; i < 8; i++) skirt(next[i],next[i+1]);
    row = next;
  }

  // The west end meets the drive on a diagonal. The small height offset
  // rises away from the apron to clear the folds of the 10 m terrain mesh.
  for (const [sign,n] of [[-1,32],[1,11]]) {
    const from = gate + sign*4;
    let prev = side.map(z => pad(from,z,.021));
    for (let i = 1; i <= n; i++) {
      const next = side.map(z => {
        const end = sign < 0 ? 5.5 + (z-side[0])*2.65 : 72;
        return pad(from+(end-from)*i/n,z,.024);
      });
      const [left,right] = sign < 0 ? [next,prev] : [prev,next];
      for (let j = 0; j < 2; j++)
        tile(left[j],left[j+1],right[j+1],right[j],stone[(i+j)%4]);
      skirt(right[0],left[0]);
      skirt(left[2],right[2]);
      prev = next;
    }
    if (sign > 0) { skirt(prev[2],prev[1]); skirt(prev[1],prev[0]); }
    else { skirt(prev[0],prev[1]); skirt(prev[1],prev[2]); }
  }

  // A brushed aluminium track with a dark underside, two meeting stiles
  // and short visibility markings in the glass. Leave the walk unobstructed.
  const rail = (x, u, y, h, d, mat) => {
    const at = (s, t, r) => point(gate+s, head+t, curb+r);
    const a = at(x,y,d), b = at(u,y,d), c = at(u,h,d), e = at(x,h,d);
    face(a,b,c,e,mat);
    face(a,at(x,y,0),at(u,y,0),b,reveal);
    face(e,c,at(u,h,0),at(x,h,0),rim);
    face(e,at(x,h,0),at(x,y,0),a,frame);
    face(c,b,at(u,y,0),at(u,h,0),frame);
  };
  rail(-1.62,1.62,-.43,-.18,.165,frame);
  rail(-.17,.17,-.38,-.24,.205,reveal);
  for (const sign of [-1,1]) {
    const x = sign*1.34;
    rail(x-.045,x+.045,grade(gate+x,curb)-head,-.43,.105,frame);
    rail(sign*.105-.026,sign*.105+.026,-2.66,-.43,.075,frame);
  }
  for (let i = -3; i < 3; i++) {
    const glass = (u,y) => point(gate + i*4/3 + u, head+y, curb+.022);
    for (const [a,b] of [[.16,.49],[.55,1.19]])
      face(glass(a,-1.44),glass(b,-1.44),glass(b,-1.375),glass(a,-1.375),rim);
  }
}
