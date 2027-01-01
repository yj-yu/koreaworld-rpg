import { islands, halls, oval, wallPoint, spans, sebitSite } from '../sebit-site.js';

// Photo reference: https://data.si.re.kr/photo/06o03103ba62000 (June 2020).
// The facade profiles, glazing bays, roof gardens and lighting are estimates.
export function buildSebit(A) {
  const { sin, cos, PI, hypot, max } = Math, turn = 2 * PI;
  const silver = 0xe1e7e9, steel = 0x829599, shadow = 0x35434b, wood = 0xa4755a;
  const led = [0x18baff, 0xb7c9f8, 0xff9637];
  const lift = ([x, z], y) => [x, y, z];
  const up = ([x, y, z], h) => [x, y+h, z];
  const curve = (o, h, r = 1) => t => lift(oval(o, t, r), h);
  // Four continuous faces with shared radial normals, including the reflected sky on the top rail.
  function line(a, b, w = .06, color = silver, mat = 'metal') {
    const [x,y,z] = a.map((v,i)=>b[i]-v);
    const l = hypot(x,y,z), d = hypot(x,z);
    if (l < .001) return;
    const u = d ? [-z/d,0,x/d] : [1,0,0];
    const v = [y*u[2],z*u[0]-x*u[2],-y*u[0]].map(q=>q/l);
    const normals = [u,v,u.map(q=>-q),v.map(q=>-q)];
    const ring = p => normals.map(n=>n.map((q,i)=>p[i]+q*w));
    const r = ring(a), s = ring(b), rgb = A.rgb(color);
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      A.b[mat].pushQuadSmooth([r[i],r[j],s[j],s[i]], [normals[i],normals[j],normals[j],normals[i]], [rgb,rgb,rgb,rgb]);
    }
  }
  const quad = (a, b, c, d, hex, mat = 'accent') => A.b[mat].pushQuad(...a, ...b, ...c, ...d, ...A.rgb(hex));
  const fine = [];

  // Follow the perimeter without restarting the four-pane window atlas at each bay.
  function strip(lo, hi, n, color, mat = 'accent', start = 0, arc = turn, rows = 1) {
    const bucket = A.b[mat];
    let a = lo(start), b = hi(start);
    for (let i = 1; i <= n; i++) {
      const t = start + arc * i / n, c = hi(t), d = lo(t);
      const rgb = A.rgb(typeof color === 'function' ? color(t) : color);
      const u = (i-1)/64, v = 1-a[1]/28, top = v - rows/8;
      bucket.pushTri(...a, ...b, ...c, ...rgb, u,v, u,top, u+1/64,top);
      bucket.pushTri(...a, ...c, ...d, ...rgb, u,v, u+1/64,top, u+1/64,v);
      a = d; b = c;
    }
  }
  function trim(fn, n, h, color, mat = 'metal', start = 0, arc = turn) {
    strip(fn, t => up(fn(t), h), n, color, mat, start, arc);
  }
  function slab(o, y, h, top, edge = steel, n = 48) {
    const below = curve(o, y), rim = curve(o, y+h);
    strip(below, rim, n, edge);
    for (let i = 0; i < n; i++)
      A.b.accent.pushTri(...lift(o, y+h), ...rim((i+1)*turn/n), ...rim(i*turn/n), ...A.rgb(top));
  }
  function rail(a, b, spacing = 2.5) {
    const count = Math.ceil(hypot(b[0]-a[0], b[2]-a[2])/spacing);
    for (const h of [.42, .78, 1.12]) line(up(a,h), up(b,h), h > 1 ? .059 : .023);
    for (let i = 0; i < count; i++) {
      const p = a.map((v,j) => v + (b[j]-v)*i/count);
      line(p, up(p,1.12), .048, steel);
    }
  }

  // Dark fender, timber apron, brushed metal edge. Leave the bridge mouths open.
  islands.forEach((o, k) => {
    slab(o, -2.6, 2.6, wood, 0x5e5552, 80);
    trim(curve(o,-.42,1.002), 80, .38, steel);
    trim(curve(o,-.57,1.003), 80, .13, led[k], 'glow');
    fine.push(() => {
      const pts = sebitSite.plat[k].pts;
      for (let j = 0; j < pts.length; j++) {
        const p = pts[j], q = pts[(j+1)%pts.length];
        // A skew bridge crosses the perimeter several metres beyond its
        // endpoint. Clip against its actual edges to meet both handrails.
        let a = 0, b = 1;
        for (const {at,w,len} of spans) {
          const [x,z] = at(0,0), [X,Z] = at(len,0);
          const u = (X-x)/len, v = (Z-z)/len;
          const along = (p[0]-x)*u+(p[1]-z)*v;
          if (along < -4 || along > len+4) continue;
          const side = r => (r[1]-z)*u-(r[0]-x)*v;
          const l = side(p), r = side(q), edge = w/2+.06;
          if (Math.min(l,r) >= edge || Math.max(l,r) <= -edge) continue;
          if (Math.abs(l) > edge) b = (Math.sign(l)*edge-l)/(r-l);
          else if (Math.abs(r) > edge) a = (Math.sign(r)*edge-l)/(r-l);
          else b = 0;
        }
        const point = t => [p[0]+(q[0]-p[0])*t,0,p[1]+(q[1]-p[1])*t];
        if (b-a > .01) rail(point(a),point(b));
      }
      for (let j = 0; j < 4; j++) trim(curve(o,-1.9+j*.31,1.002),80,.045,shadow);
    });
  });

  for (const {len,w,at,h} of spans) {
    const p = (s, side, y = 0) => lift(at(s,side), h(s)+y);
    const l = w/2;
    quad(p(0,-l,.02),p(0,l,.02),p(len,l,.02),p(len,-l,.02),0xb48566);
    quad(p(0,-l,-.58),p(len,-l,-.58),p(len,l,-.58),p(0,l,-.58),shadow);
    for (const sign of [-1,1]) {
      const edge = sign*l, a = sign > 0 ? 0 : len, b = len-a;
      quad(p(a,edge),p(a,edge,-.58),p(b,edge,-.58),p(b,edge),steel);
      line(p(1,edge,-.12),p(len-1,edge,-.12),.09,0xffbc71,'glow');
      const station = len * (len > 60 ? .4 : .27), top = p(station-1,edge,5.3);
      line(p(station,edge),top,.23);
      line(top,p(station+2.8,edge),.15,steel);
      for (const f of [.13,.24,.36,.49]) line(top,p(station+len*f,edge,.35),.046);
      fine.push(() => {
        rail(p(2,edge),p(len-2,edge),2);
        for (let i = 3; i < len-1; i+=6) {
          line(p(i,edge),p(i,edge,1.32),.115,shadow);
          line(p(i,edge,1.31),p(i,edge,1.57),.11,0xffdd91,'glow');
        }
        for (const offset of [.15,.38]) line(p(0,edge*offset,.02),p(len,edge*offset,.02),.024,0x81533e);
      });
    }
  }

  // Gavit. Tapered petals peel away from the recessed glass at alternate
  // levels, exposing the intermediate terraces and a fourth-storey roof court.
  const g = halls[0], n = 88;
  function petal(y, floor, offset = 0) {
    return t => {
      const bay = max(0, cos(3*t + floor*1.35)) ** 4;
      const scale = 1 + .004*y + offset - (floor ? .21*bay : 0);
      const [x,z] = wallPoint(0,t);
      return [g[0]+(x-g[0])*scale, y, g[1]+(z-g[1])*scale];
    };
  }
  for (let i = 0; i < 3; i++) {
    const y = [0,5.2,12.2][i], end = [5.2,12.2,18.2][i];
    const lo = petal(y,i), hi = petal(end,i), rim = petal(end,0,.018);
    strip(lo,hi,n,[0x629898,0x7da2a0,0x8db1a6][i],'glass',0,turn,i ? 2 : 1);
    strip(petal(end-.57,0,.018),rim,n,0x719da1,'metal');
    strip(rim,curve(g,end,.01),n,i===2 ? 0xb1a697 : 0xb9b0a4);
    trim(petal(end-.23,0,.022),n,.13,led[0],'glow');
    strip(hi,petal(end-.57,0,.018),n,shadow);
    fine.push(() => {
      for (let j = 0; j < n; j++) {
        const t = turn*j/n;
        line(lo(t),hi(t),j%8 ? .055 : .17,j%8 ? steel : silver);
        if (i<2) rail(rim(t),rim(t+turn/n));
      }
    });
  }
  // Lifted glass windscreens around the projecting corners.
  for (let j = 0; j < 5; j++) {
    const t = j*turn/5+.12, arc = 1.17;
    const lip = a => up(petal(18.2,0,.018)(a),.8+1.7*(a-t)/arc);
    strip(petal(18.2,0,.018),lip,16,0x86bcc2,'glass',t,arc);
    trim(lip,16,.23,silver,'metal',t,arc);
    line(petal(0,0,.016)(t+arc),lip(t+arc),.38,0x8ab6b9);
  }
  const crown = [-34,43,18.7,13.3,g[4]];
  const crest = t => up(curve(crown,25,1.06)(t),1.8*cos(t+.8));
  strip(curve(crown,18.2,.89),crest,56,0x95d0d3,'glass');
  strip(crest,curve(crown,22,.96),56,steel);
  trim(crest,56,.2,silver);
  slab(crown,21.7,.38,wood);
  slab([-34,43,10,5.3,g[4]],22.08,.09,0x668344);
  for (const sign of [-1,1]) {
    const [x,z] = oval(g,sign*1.2,.78);
    A.box('accent',x,18.2,z,4,3.9,3.5,.96,0x90989b);
  }
  for (let j = 0; j < 6; j++) {
    const [x,z] = oval(g,2.65+j*.085,.74);
    A.box('metal',x,21.3,z,1.5,.2,5,.96,0x4c6471,0,0,true);
    line([x,18.2,z],[x,21.3,z],.12);
  }

  // Chavit. Rolled silver roof, recessed oculus and two opposing steel
  // diagrids that continue over the crown, tapering towards the skylight.
  const c = halls[1];
  const profile = [[0,.91],[5,1],[11,1.016],[14,.984],[16,.93],[17.6,.84],[18.4,.72],[18.6,.58],[18.2,.46],[17.5,.38]];
  const course = (j, off=0) => curve(c,profile[j][0],profile[j][1]+off);
  for (let j = 0; j < profile.length-1; j++) {
    const glaze = j < 3;
    strip(course(j),course(j+1),72,glaze ? 0xc7c8bd : 0xd5d9db,glaze ? 'glass' : 'metal');
    if (j) trim(course(j,.003),72,.1,j===2 ? led[1] : steel,j===2 ? 'glow' : 'metal');
  }
  slab([c[0],c[1],9.7,7.7,c[4]],16,1.7,shadow,shadow);
  slab([c[0],c[1],7.7,5.9,c[4]],17.7,.77,0x87b1c9,steel);
  for (const side of [0,PI]) {
    function grid(row, col) {
      const t = side + (col/6-.5)*(1.19+.31*sin(row*.32));
      const pt = course(row,.064)(t);
      return up(pt, max(0,row-3)*.42 + .25*sin(col*PI/6));
    }
    for (let j = 0; j < 9; j++) {
      for (let k = 0; k <= 6; k++) {
        line(grid(j,k),grid(j+1,k),k%6 ? .14 : .27,silver);
        if (k<6) {
          const d = (j+k)%2;
          line(grid(j,k+d),grid(j+1,k+1-d),.20, j%3 ? silver : led[1],j%3 ? 'metal' : 'glow');
        }
      }
    }
    for (const row of [0,9]) for (let j=0;j<6;j++) line(grid(row,j),grid(row,j+1),.17);
  }
  fine.push(() => {
    for (let i = 0; i < 72; i++) {
      const a = i*turn/72;
      for (let j = 3; j < 9; j++) line(course(j,.004)(a),course(j+1,.004)(a),.047,0x97a5ae);
    }
  });
  const screen = curve(c,0,.967), rim = t => up(curve(c,0,1.07)(t),16-1.9*cos(t));
  strip(screen,rim,24,0x8eb6bb,'glass',.62,1.88,3);
  trim(rim,24,.27,silver,'metal',.62,1.88);
  strip(rim,course(3),24,steel,'metal',.62,1.88);
  for (const t of [.62,2.5]) {
    line(screen(t),rim(t),.24);
    line(rim(t),course(3)(t),.24);
  }

  // Solvit. Ribbed bronze drum with an open roof and a separate glass crescent.
  const s = halls[2];
  strip(curve(s,0),curve(s,11.6,.9),48,0xae8055,'metal');
  strip(curve(s,11.6,.9),curve(s,11,.67),48,0xc9b6a1);
  strip(curve(s,11,.67),curve(s,8,.67),48,shadow);
  slab([s[0],s[1],11.5,8,s[4]],7.6,.45,wood);
  slab([-38,-49,2,2,0],8,3.6,steel);
  const wrap = y => t => up(curve(s,y,1.08+y*.007)(t), y ? .74*sin(t) : 0);
  for (const y of [0,6]) {
    strip(wrap(y),wrap(y+6),36,0x89a7a8,'glass',1.7,3.85);
    trim(wrap(y+6),36,.26,silver,'metal',1.7,3.85);
    trim(t => up(wrap(y+6)(t),-.18),36,.15,led[2],'glow',1.7,3.85);
  }
  fine.push(() => {
    for (let i=0; i<64; i++) {
      const t = turn*i/64;
      line(curve(s,0)(t),curve(s,11.6,.9)(t),.09,0xe1bc84);
      rail(curve(s,11.6,.9)(t),curve(s,11.6,.9)(t+turn/64));
    }
  });

  // The two narrow ends of the Chavit pontoon carry planting beds.
  // Work in the local major/minor axes so the beds stay clear of both bridges.
  const local = ([x,z,,,a], u, v) => [x+u*cos(a)-v*sin(a), z+u*sin(a)+v*cos(a)];
  function bed(o,u,v,rx,rz,y=0) {
    const [x,z] = local(o,u,v);
    slab([x,z,rx,rz,o[4]],y,.26,0x79954f,0xccbeaa,24);
    for (let i=0; i<7; i++) {
      const [px,pz] = local(o,u+rx*.56*sin(4*i),v+rz*(i-3)*.24);
      const size = .68+.36*cos(2*i);
      const rgb = A.rgb([0x628445,0x91a343,0xb46870][i%3]);
      const leaf = (j,k) => {
        const t = j*turn/9, a = k*(PI/2+.31)/4-.31, h = sin(a);
        const n = [cos(a)*cos(t),h,cos(a)*sin(t)];
        const r = size*(1+.08*sin(3*t+k+i));
        return [[px+n[0]*r,y+.26+size*.33+r*h,pz+n[2]*r],n,rgb.map(q=>q*(.7+.48*h))];
      };
      for (let j=0; j<9; j++) for (let k=0; k<4; k++) {
        const pts = [leaf(j,k),leaf(j,k+1),leaf(j+1,k+1),leaf(j+1,k)];
        A.b.accent.pushQuadSmooth(...[0,1,2].map(l=>pts.map(p=>p[l])));
      }
    }
  }
  bed(c,31,0,6.6,10);
  bed(c,-35,0,7.3,13);
  bed(g,-34,1,5.6,7.5,18.2);
  bed(g,26,-5,5,6.5,18.2);
  bed(s,-22,-1,3,6);
  for (let i=0;i<10;i++) {
    const [x,z] = oval(crown,turn*i/10,.83);
    slab([x,z,1.4,.75,i],22.08,.56,0x638538,0xbcb6a3,10);
  }
  // Roof parapets and the ring of frames around Solvit's light well.
  for (let j=0; j<32; j++) {
    const t = j*turn/32, base = curve(s,11,.67);
    line(base(t), up(base(t),1),.064);
    line(up(base(t),1),up(base(t+turn/32),1),.083);
    if (j%2===0) line(up(base(t),1),curve(s,11.6,.91)(t),.076,0xcdac82);
  }
  for (let j=0; j<16; j++) {
    const t=j*turn/16;
    line(curve(crown,18.2,.89)(t),crest(t),.11);
  }

  // Estimated glazed vestibules facing the public approach. Project the
  // canopy out of the curved wall and recess the paired doors under it.
  function lobby(o, t, r) {
    const [x,z] = oval(o,t,r);
    const a = o[4]+Math.atan2(sin(t)/o[3],cos(t)/o[2]);
    const box = (side,y,forward,w,h,d,col,mat='metal') =>
      A.box(mat,x+forward*cos(a)-side*sin(a),y,z+forward*sin(a)+side*cos(a),
        w,h,d,-PI/2-a,col,0,0,true);
    box(0,3.58,1.2,10,.3,3.7,0xb3c1c0);
    box(0,3.48,2.96,9.95,.1,.12,0xffdb95,'glow');
    box(0,0,.34,7.8,3.58,.9,shadow);
    for (const side of [-1,1]) {
      box(side*4.3,0,2.38,.22,3.62,.22,silver);
      for (const offset of [.83,2.49]) {
        box(side*offset,.12,.81,1.56,2.85,.09,0x54868c,'accent');
        box(side*offset,2.46,.86,1.59,.064,.06,silver);
      }
      box(side*.18,.84,.93,.07,1.1,.095,silver);
      box(side*3.62,0,.82,.35,3.55,.35,steel);
    }
  }
  lobby(g,1.36,1.05);
  lobby(c,1.21,.975);
  lobby(s,.13,1.01);

  // Marina on the river-facing side of Gavit. Floating fingers sit below
  // the main apron. The berths and the number of craft are illustrative.
  const marina = islands[0];
  const pier = (u,v,y,w,h,d,color) => {
    const [x,z] = local(marina,u,v);
    A.box('accent',x,y,z,w,h,d,-marina[4],color,0,0,true);
  };
  pier(-11,-32,-2.12,36,1.02,3.2,0x658396);
  pier(-11,-32,-1.1,36,.18,3.3,0xd6c6ac);
  for (const u of [-26,-16,-6,4]) {
    pier(u,-39,-2.1,1.25,1.04,12,steel);
    pier(u,-39,-1.06,1.36,.12,12,0xe0d0ba);
  }
  for (const u of [-21,-1]) {
    const [x,z] = local(marina,u,-40);
    const hull = [x,z,2.25,6.35,marina[4]];
    slab(hull,-2.3,1.28,silver,0xe1e3e1,24);
    trim(curve(hull,-1.43,1.01),24,.24,0x234469);
    pier(u,-39,-1.02,3.6,.64,6.8,0xf8f4ee);
    pier(u,-39,-.38,3.22,.86,4.7,0x244352);
    pier(u,-39,.48,3.6,.22,5.1,silver);
    line([x,.63,z],[x,2.4,z],.08);
  }

  // The first part of each shared buffer retains the complete silhouette.
  const counts = Object.values(A.b).filter(b => b.pos.length).map(b => b.pos.length/3);
  for (const f of fine) f();
  return counts;
}
