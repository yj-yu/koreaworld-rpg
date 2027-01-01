// Four girder lines over the river, six tracks. References and simplifications
// in hangang-rail.md. These are visual estimates in the existing game
// frame. Leave all six centre lines and both bank approaches intact.
import assert from 'node:assert/strict';

function mould(arch) {
  const vertices = [], faces = [];
  // Station, transverse distance, fractional height from water to bearing.
  // Negative heights are metres below water. Plan orientation here matches
  // the renderer, so a quad needs its four indices and one linear RGB value.
  function point(x,z,y) {
    vertices.push([x,z,y]);
    return vertices.length-1;
  }
  function quad(a,b,c,d,t) {
    faces.push([a,b,c,d,t]);
  }
  const wet = 0x130f0e, rim = 0x4d453c, crown = 0x292426;
  const concrete = arch ? 0x5c4d3c : 0x53514b;
  const shade = arch ? 0x221b15 : 0x1f2123;
  const pier = [concrete,shade,shade,concrete];
  const footing = [0,0x32281d,0x32281d,0];
  const ring = (x,z,y,centre=0) => [[x,.72],[0,1],[-x,.72],[-x,-.72],[0,-1],[x,-.72]]
    .map(([s,v]) => point(s, +(centre+v*z).toFixed(2), y));
  function lid(r,c,top=false) {
    const [a,b,d,e,f,g] = top ? [...r].reverse() : r;
    quad(a,b,d,e,c);
    quad(a,e,f,g,c);
  }
  function band(lo,hi,c) {
    for (let i=0; i<6; i++) {
      const j=(i+1)%6;
      quad(lo[i],hi[i],hi[j],lo[j],c);
    }
  }
  if (!arch) {
    const rings = [ring(2.58,1,-3),ring(2.58,1,.071),ring(2,.85,.071),ring(1.47,.79,1)];
    lid(rings[0],wet);
    band(rings[0],rings[1],footing);
    band(rings[1],rings[2],rim);
    band(rings[2],rings[3],pier);
    lid(rings[3],crown,true);
  } else {
    // The middle bridge stands on pairs of feet with an open soffit.
    // The opening runs down the line, visibly framing successive piers.
    for (const side of [-1,1]) {
      const bottom = ring(2.62,2.14,-3,side*4.63);
      const top = ring(2.62,2.14,.07,side*4.63);
      lid(bottom,wet);
      band(bottom,top,footing);
      lid(top,rim,true);
    }
    const rimLine = [[-6.16,.07],[-3.1,.07],[-2.8,.144],[-1.9,.203],[-.67,.234],
      [.67,.234],[1.9,.203],[2.8,.144],[3.1,.07],[6.16,.07]];
    const bridge = rimLine.map(([z,y]) => {
      const top = +(z*5.24/6.16).toFixed(2);
      return [point(-1.85,z,y),point(1.85,z,y),point(-1.33,top,1),point(1.33,top,1)];
    });
    for (let i=1; i<bridge.length; i++) {
      const [a,b,c,d] = bridge[i-1], [e,f,g,h] = bridge[i];
      quad(a,e,g,c,[concrete,concrete,shade,shade]);
      quad(b,d,h,f,pier);
      if (i>1 && i<bridge.length-1) quad(a,b,f,e,0x302820);
    }
    const [a,b,c,d] = bridge[0], [e,f,g,h] = bridge.at(-1);
    quad(a,c,d,b,pier);
    quad(e,f,h,g,[concrete,concrete,shade,shade]);
    quad(c,g,h,d,crown);
  }
  return [vertices,faces];
}

export function hangangSupports(packed,rail) {
  const [,,x0,z0,ux,uz] = packed[10];
  const paths = rail[10].map(line => line.map(([x,z,y]) =>
    [(x-x0)*ux+(z-z0)*uz, (z-z0)*ux-(x-x0)*uz, y-1.55]));
  const round = n => +n.toFixed(3) || 0, rows = [];
  // Keep the first and last seats at the existing safe distances from the
  // two motorways. Short northern spans follow the approach girders.
  for (let s=145; s<=1025; s += s<625 ? 60 : 20) {
    const stations = paths.map(line => {
      const i = line.findIndex(p => p[0]>=s);
      assert.ok(i>0);
      const [a,l,y] = line[i-1], [b,m,z] = line[i], t = (s-a)/(b-a);
      return [l+(m-l)*t, y+(z-y)*t];
    });
    function place(i,j,width,style=0) {
      const [l,a] = stations[i], [m,b] = stations[j];
      assert.ok(Math.abs(a-b)<.01);
      rows.push([s,round((l+m)/2),round((a+b)/2),width,style]);
    }
    place(0,1,6.2);
    place(2,3,1,1);
    const separation = stations[5][0] - stations[4][0];
    if (separation > 7.6) {
      place(4,4,3.74);
      place(5,5,3.74);
    } else {
      // The two eastern lines converge at the north girder. A shared
      // support keeps the flared bases from clipping into each other.
      place(4,5,round(3.35+separation*.5));
    }
  }
  return { forms: [mould(false),mould(true)], rows };
}
