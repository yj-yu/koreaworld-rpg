// Stonework from three different periods. Dimensions in metres.
// The location notes separate documented dimensions from inferred placement.
import { PI, TAU, DEG, abs, sin, cos, min, max, mix, tint, TEX } from './model-kit.mjs';

const signs=[-1,1],series=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const white=0xffffff,grey=0xb0aea3,quartz=0xd4cebc,flint=0x8c877c,umber=0x594835;
const oak=0x607d42,leaf=0x8e993a,deep=0x385836,moss=0x788452,dry=0xb5a365;
const grain=[4,4,136,96],glass=[148,4,104,88],grass=[4,108,88,64],vine=[100,108,40,64];
const tiles=[145,97,110,78],marker=[4,180,16,72],inscription=[27,180,66,72];
const grit=[100,180,62,31],courses=[99,218,64,34],guide=[169,179,84,34],silk=[168,218,86,34];
const polar=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const front=(x,z,w,h,t)=>[[x-w/2,h,z],[x+w/2,h,z],[x+w/2,t,z],[x-w/2,t,z]];
const flat=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
function rand(x,z){
  const r=39184.116*sin(113.29*x-19.787*z);
  return r-Math.floor(r);
}
function uv([x,y,w,h],u,v){
  return [(x+w*u-2.304)/251.392,1-(y+h*(1-v)-2.304)/251.392];
}
function quad(m,p,patch,c=white,u=0,v=0,a=1,b=1){
  m.face(...p,c,TEX.station,[uv(patch,u,v),uv(patch,a,v),uv(patch,a,b),uv(patch,u,b)]);
}
function tri(m,p,patch,c,coords){
  m.tri(...p,c,TEX.station,coords.map(t=>uv(patch,...t)));
}
function skirt(m,p,q,c){
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length;
    m.face(p[i],p[j],q[j],q[i],c);
  }
}

// Rounded leaf groups with irregular edges. Blossoms sit at the ends of
// bent stems instead of being painted onto the surface underneath them.
function leaves(m,x,y,z,r,h,c,a,n=5){
  const pts=series(n,i=>polar(x,y+h*(.23*rand(i,a)-.128),z,r*(.82+.27*rand(a,i)),a+i*TAU/n));
  for(let i=0;i<n;i++){
    const j=(i+1)%n,col=tint(c,.91+rand(i,a)*.35);
    tri(m,[pts[j],pts[i],[x+.19*r,y+h*.71,z]],vine,tint(col,1.28),[[1,0],[0,0],[.32,1]]);
    tri(m,[pts[i],pts[j],[x,y-h*.65,z-.12*r]],vine,tint(col,.88),[[0,1],[1,1],[.55,0]]);
  }
}
// Rounded, irregular clusters in the deciduous part of the mesh. Winter
// reveals the same branch ends that support the leaves in summer.
function crown(m,x,y,z,r,h,c,a,n) {
  m.foliage(()=>{
    if(!m.near)return leaves(m,x,y,z,r,h,c,a,n);
    const ring=(level,size,shift)=>series(n,i=>{
      const ang=a+TAU*(i+shift)/n;
      return polar(x,y+h*(level+.187*rand(i+a,level)-.084),z,r*size*(.81+.33*rand(ang,x)),ang);
    });
    const bottom=ring(-.34,.76,-.18),rim=ring(.027,1.08,0),top=ring(.427,.67,.21);
    const lo=[x-.08*r,y-.622*h,z-.06*r],hi=[x+.17*r,y+.74*h,z+.083*r];
    for(let i=0;i<n;i++){
      const j=(i+1)%n,col=tint(c,1.07+.226*rand(i,a));
      tri(m,[bottom[i],bottom[j],lo],vine,col,[[0,1],[1,1],[.56,0]]);
      quad(m,[bottom[j],bottom[i],rim[i],rim[j]],vine,tint(col,1.06));
      quad(m,[rim[j],rim[i],top[i],top[j]],vine,tint(col,1.116));
      tri(m,[top[j],top[i],hi],vine,tint(col,1.23),[[1,0],[0,0],[.37,1]]);
    }
  });
}
function scrub(m,x,y,z,h,c=oak){
  const a=x*14.33-z*7.23;
  leaves(m,x,y+h*.417,z,h*(m.near ? .73 : .931),h*.88,c,a);
  if(m.near)for(let i=0;i<4;i++){
    const p=polar(x,y+h*(.286+rand(a,i)*.5),z,.489*h,a+1.61*i);
    leaves(m,...p,h*.444,h*.45,tint(c,.87+.31*rand(i,a)),a+i,4);
  }
}
function broadleaf(m,x,y,z,h,w,c){
  const a=x*2.74-z*.933,r=h*.019;
  const root=[x,y-.39,z],fork=polar(x,y+h*.33,z,r*1.14,a),tip=polar(x,y+h*.761,z,w*.13,a+.68);
  const trunk=tint(umber,.834+.272*rand(x,z));
  m.beam(root,fork,r*1.78,trunk,m.near ? 7 : 4);
  m.beam(fork,tip,r*1.23,tint(trunk,.87),m.near ? 6 : 4);
  m.rect(x,z,r*2.11,r*2.11,y+h*.56);
  if(m.near)for(let i=0;i<4;i++){
    m.beam([x,y+2.15*r,z],polar(x,y-.107,z,3.14*r,a+1.78*i),r*.81,trunk);
  }
  crown(m,...tip,w*(m.near ? .82 : .86),h*.381,c,a,m.near ? 8 : 6);
  for(let i=0;i<6;i++){
    const ang=a+i*2.4,v=rand(a,i),len=w*(.51+.27*v);
    const p=polar(x,y+h*(.515+v*.211),z,len,ang);
    if(m.near){
      const start=mix(fork,tip,.45*rand(i,z)),elbow=polar(x,p[1]-h*.086,z,len*.74,ang+.26);
      m.beam(start,elbow,r*.83,trunk);
      m.beam(elbow,p,r*.57,trunk);
      const spur=polar(p[0],p[1]-.13*w,p[2],.314*w,ang+1.41);
      m.beam(p,spur,r*.342,trunk,3);
      for(const s of signs){
        const q=polar(p[0],p[1]+h*(.094+s*.045),p[2],w*.213,ang+s*.683);
        m.beam(p,q,r*.39,trunk,3);
      }
      crown(m,...spur,.324*w,.15*h,c,ang,5);
    }else m.beam(fork,p,r*.61,trunk,3);
    crown(m,...p,w*((m.near ? .461 : .488)+.083*v),h*(.21+.084*v),tint(c,.825+rand(i,x)*.27),ang,m.near ? 6 : 5);
  }
}
function herbs(m,x,y,z,h,c,bloom=0){
  const a=x*3.795-z*1.755;
  for(let i=0;i<5;i++){
    const t=a+i*2.37,v=h*(.63+.53*rand(i,a));
    const u=polar(x,y-.036,z,h*.12,t),b=polar(x,y+.521*v,z,h*.27,t);
    const e=polar(x,y+v,z,h*.643,t+.18),d=polar(...b,.141*h,t+1.78);
    m.tri(u,b,d,tint(c,.68));
    m.tri(d,b,e,tint(c,.85+.37*rand(a,i)));
    if(bloom&&i%2===0){
      const f=polar(...e,h*.126,t+.81),g=polar(...e,h*.133,t+3.054);
      m.tri(f,g,[e[0],e[1]+.119*h,e[2]],bloom);
      m.tri(g,f,[e[0],e[1]-.119*h,e[2]],tint(bloom,.854));
    }
  }
}
function rubble(m,x,y,z,r,h,c=grey){
  const a=x*.672-z*2.46;
  const p=series(5,i=>polar(x,y-h*.48-.045,z,r*(.789+.329*rand(a,i)),a+i*TAU/5));
  const q=p.map(([u,,v],i)=>[.73*u+.27*x,y+h*(.38+.492*rand(i,a)),.73*v+.27*z]);
  const top=[x+.14*r,y+h,z-.29*r];
  for(let i=0;i<5;i++){
    const j=(i+1)%5;
    m.face(p[i],p[j],q[j],q[i],tint(c,.83+.23*rand(a,j)));
    m.tri(q[j],q[i],top,tint(c,1.03));
  }
}
function rootDirt(m,x,z,r,d,y,c){
  const n=24;
  const ring=(scale,h,t)=>series(n,i=>{
    const a=i*TAU/n,b=scale*(.834+t*rand(i+x,y)+.087*sin(a*3+.7));
    return [x+r*b*cos(a),y+h,z+d*b*sin(a)];
  });
  const p=ring(1.067,0,.134),rim=ring(1.173,-.061,.163);
  const q=ring(.785,.004,.151);
  const center=[x,y,z];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const col=tint(c,.949+.099*rand(y,i));
    if(m.near){
      tri(m,[center,q[j],q[i]],grit,col,[[.5,1],[1,0],[0,0]]);
      quad(m,[q[i],q[j],p[j],p[i]],i%4===0 ? grass : grit,tint(col,.935));
    }else tri(m,[center,p[j],p[i]],grit,c,[[.5,1],[1,0],[0,0]]);
    quad(m,[p[i],p[j],rim[j],rim[i]],grass,tint(col,.86));
  }
}

// The two tabular graves sit on separate grades. The north and south
// orthostats carry the weight. Only the eastern closure of No. 1 stops
// short of the underside. Keep the low slot unoccupied and inaccessible.
const capPlans=[
  [[-3.45,.78],[-3.31,1.49],[-2.85,1.98],[-2.13,2.15],[-1.58,2.58],
    [-.95,2.49],[-.44,2.65],[.47,2.51],[1.09,2.4],[1.61,2.53],
    [2.45,2.23],[2.91,1.92],[3.22,1.27],[3.45,.95],[3.31,.43],[3.38,-.4],
    [3.08,-1.24],[2.81,-1.88],[2.07,-2.4],[.88,-2.56],[.24,-2.47],
    [-.43,-2.65],[-1.22,-2.48],[-2.23,-2.45],[-3.04,-1.78],[-3.23,-.84]],
  [[-3,.02],[-2.93,.89],[-2.65,1.56],[-2.14,1.77],[-.97,2],
    [.26,1.86],[1.56,1.79],[2.34,1.53],[3,1.13],[2.74,.35],[2.78,-.65],
    [2.11,-1.7],[.9,-1.94],[-.31,-2],[-1.24,-1.75],[-2.05,-1.87],[-2.81,-1.06]]
];
function slab(m,y,second){
  const h=second ? .8 : 1,seed=second ? 43 : 6;
  const plan=capPlans[+second],n=plan.length,tone=second ? 0xaaa898 : 0xb7b7af;
  // Keep the underside nearly level at the points of bearing. The chipped
  // outer edge has its own surface, including seams below the lip.
  const ring=(scale,depth,rough,shift=0)=>plan.map(([x,z],i)=>{
    const d=scale+shift*rand(depth,i+seed);
    return [d*x,y+h*(depth+rough*rand(i,seed+depth)),d*z];
  });
  const base=ring(.798,-.034,.058,.072),lip=ring(.918,.044,.161,.057);
  const broad=ring(1,.289,.249),edge=ring(.942,.585,.224,.045),top=ring(.693,.733,.138,.123);
  const center=[second ? -.37 : .49,y+h,second ? -.18 : .37];
  const table=m.near ? [base,lip,broad,edge,top] : [base,broad,edge];
  const coords=([x,,z])=>[.5+x/7,.5+z/5.4];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let k=1;k<table.length;k++){
      const a=table[k-1],b=table[k],c=tint(tone,(m.near ? [0,.65,.847,.984,1.06][k] : k===1 ? .78 : 1)+.132*rand(i,k));
      const u=rand(i,seed)*.374,v=rand(i,k)*.623;
      quad(m,[a[i],a[j],b[j],b[i]],grain,c,u,v,u+.544,v+.34);
      if(!m.near||k!==2||i%3===2)continue;
      // A narrow, split foliation plane catches the light on the broken edge.
      const crack=(t,f,d)=>{
        const p=mix(mix(a[i],b[i],f),mix(a[j],b[j],f),t);
        return [p[0]*(1+d),p[1],p[2]*(1+d)];
      };
      const p=crack(.07,.494,.003),q=crack(.89,.685,.006),r=crack(.33,.6,.028);
      m.tri(p,r,q,tint(tone,.539));
      m.tri(p,crack(.42,.935,.005),r,tint(tone,.946));
    }
    const rim=table.at(-1),pieces=[rim[i],rim[j],center],soffit=[base[j],base[i],[.23,y-.013,.16]];
    tri(m,pieces,grain,tint(tone,1.08+.117*rand(i,seed)),pieces.map(coords));
    tri(m,soffit,grain,tint(tone,.623+.104*rand(seed,j)),soffit.map(coords));
  }
  // Push tests use shin height. No. 2 has only 1.3 m of headroom, so
  // its whole overhang must stop a standing visitor before the lip.
  m.block(plan,y+h,second ? undefined : y-.062);
}

// Find the exposed surface of the stone fan so that the mica bands follow
// the actual facets and break off at the rounded shoulder.
function foliation(m,inset,center,b,h,half,second){
  const touch=([u,v],shift)=>{
    const x=half*u,y=b+h*v+shift;
    const [a,d,f]=center;
    for(let i=0;i<inset.length;i++){
      const [p,q,r]=inset[i],[j,k,l]=inset[(i+1)%inset.length];
      const area=(p-a)*(k-d)-(q-d)*(j-a);
      const s=((x-a)*(k-d)-(j-a)*(y-d))/area;
      const t=((p-a)*(y-d)-(q-d)*(x-a))/area;
      if(s>=0&&t>=0&&s+t<=1.001)return [x,y,f+s*(r-f)+t*(l-f)+.021];
    }
    return null;
  };
  const lines=second ? [
    [[-.53,.742],[-.311,.717],[-.16,.676],[.007,.708],[.219,.625],[.512,.598]],
    [[.26,.616],[.413,.462],[.433,.347],[.581,.271]]
  ] : [
    [[-.697,.18],[-.472,.262],[-.274,.291],[-.122,.357],[.053,.409],[.252,.574],[.416,.675],[.561,.757]],
    [[-.49,.613],[-.32,.573],[-.238,.589],[-.063,.541],[.167,.538]],
    [[-.13,.357],[-.042,.292],[.115,.262],[.311,.238],[.519,.209],[.71,.185]]
  ];
  for(const [k,line] of lines.entries()){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      const p=[touch(a,0),touch(b,0),touch(b,.035),touch(a,.036)];
      if(p.every(Boolean))m.face(...p,k===1 ? 0xbdb3a2 : 0x736a5b);
    }
  }
}
function orthostat(m,b,h,half,inside,thickness,s,rounded,second){
  const seed=b+half*2.7+inside+s*81.5;
  const a=rounded ? 1 : .891;
  const outline=[[-1.02,-.128],[-.161,-.11],[.964,-.102],[1.029,.231],
    [.965,.654],[a*.899,.88],[a*.742,1.008],[.225,1.024],[-.448,1.018],
    [-a*.716,.967],[-a*.901,.779],[-1.01,.415]];
  const points=outline.map(([u,v],i)=>{
    const x=half*(u+.038*(rand(seed,i)-.5));
    const y=b+h*(v+.034*rand(i,seed));
    const z=inside+.182*(1-v);
    return [x,y,z];
  });
  const rim=points.map(([x,y,z],i)=>[x*(.929+.095*rand(i,seed)),y,
    z+thickness*(.717+.158*rand(i+34,seed)-.155*(y-b)/h)]);
  const center=[.237*half*s,b+h*.517,inside+thickness+.126];
  const inset=rim.map(([x,y,z],i)=>[x*.842,b+.47*h+(y-b-.47*h)*.845,z+thickness*(.222+rand(i,seed)*.126)]);
  const c=second ? 0xb6b4a5 : 0xaaa99b;
  if(m.near&&rounded&&s>0)foliation(m,inset,center,b,h,half,second);
  const coords=([x,y])=>[.5+x*.442/half,.099+.83*(y-b)/h];
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    quad(m,[points[i],points[j],rim[j],rim[i]],grain,tint(c,.86+.164*rand(seed,i)));
    if(m.near){
      const bevel=[rim[i],rim[j],inset[j],inset[i]];
      quad(m,bevel,grain,tint(c,.873+.271*rand(i+16,seed)));
    }
    const edge=m.near ? inset : rim;
    const p=[edge[i],edge[j],center];
    tri(m,p,grain,tint(c,.965+.193*rand(i,seed)),p.map(coords));
    m.tri(points[j],points[i],[0,b+h*.4,inside+.087],tint(flint,.565));
  }
}
function dolmen(m,b,second){
  const h=second ? 1.3 : 2.1,u=second ? .75 : 1.05;
  for(const s of signs){
    m.frame(0,0,s===1 ? 0 : PI,()=>orthostat(m,b,h,u+(second ? .644 : .827),.65,second ? .52 : .748,s,true,second));
    const east=!second&&s>0;
    m.frame(0,0,-s*PI/2,()=>orthostat(m,b,east ? h*.831 : h,.807,u,second ? .611 : .739,s,false,second));
  }
  const x=u+(second ? .762 : .868),z=second ? 1.34 : 1.61;
  m.block([[-x,-z*.67],[-x*.84,-z],[x*.81,-z],[x,-z*.651],[x,z*.7],
    [x*.78,z],[-x*.858,z],[-x,z*.719]],b+h+.053);
  slab(m,b+h,second);
  rootDirt(m,0,0,second ? 4.08 : 5.01,second ? 3.183 : 4.275,b+.034,second ? 0xac9f7c : 0xc6b597);
  if(!m.near)return;
  for(let i=0;i<63;i++){
    const a=i*2.39,w=rand(i,h),x=(2.6+1.389*w)*cos(a),z=(1.766+1.52*w)*sin(a);
    const u=polar(x,b+.065,z,.13,a+.291),v=polar(x,b+.062,z,.074,a-1.477);
    m.tri(u,v,[x,b+.106,z],tint(i%2 ? dry : 0x7e713c,.85+.263*rand(w,i)));
  }
  for(let i=0;i<38;i++){
    const a=2.377*i+.865,u=rand(i,h),v=rand(h,i),r=.086+.239*u;
    const x=(1.722+1.144*v)*cos(a),z=(1.428+.834*v)*sin(a);
    rubble(m,x,b+.013,z,r,.042+.087*u,i%3===0 ? flint : quartz);
  }
  for(let i=0;i<58;i++){
    const a=2.415*i+.97,f=.721+.344*rand(a,h),x=(second ? 4.16 : 5.13)*f*cos(a),z=(second ? 3.41 : 4.61)*f*sin(a);
    if(z>1&&abs(x)<2.5||!second&&x>2.2&&z>1.4)continue;
    herbs(m,x,b+.013,z,.237+.104*rand(i,b),i%3===0 ? dry : moss);
  }
}
function fieldMarker(m){
  const crown=series(9,i=>[.114*cos(i*PI/8),1.267+.123*sin(i*PI/8)]);
  const face=[[-.114,-.124],[.114,-.124],...crown];
  const p=face.map(([x,y])=>[x,y,.102]),q=face.map(([x,y])=>[x,y,-.105]);
  skirt(m,p,q,0xe0e3d9);
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length;
    m.tri(p[i],p[j],[0,.712,.102],0xc5d8d7);
    m.tri(q[j],q[i],[0,.712,-.105],0xc7d2d0);
  }
  if(m.near){
    quad(m,front(0,.132,.188,.21,1.057),marker);
    m.face(...front(0,.128,.167,1.084,1.11),0x71584a);
    m.face(...front(.047,.127,.037,1.156,1.253),0x978b76);
  }
  m.rect(0,0,.237,.235,1.389);
}
function trail(m,points){
  let prev;
  for(const [x,z,w,a,b] of points){
    const left=[x+w,a,z-w],right=[x-w,b,z+w];
    if(prev)quad(m,[prev[1],prev[0],left,right],grass,0xc5b680);
    prev=[left,right];
  }
}

export function ryongdong(m){
  m.frame(0,0,39.4*DEG,()=>{
    dolmen(m,0,false);
    m.frame(2.615,2.806,-.172,()=>fieldMarker(m));
  });
  m.frame(-26,-23,31.85*DEG,()=>dolmen(m,3.61,true));
  broadleaf(m,-6.71,.019,-1.72,8.774,3.97,deep);
  broadleaf(m,4.11,.137,-7.81,6.632,3.27,oak);
  broadleaf(m,-2.352,.042,-6.622,7.364,3.81,deep);
  broadleaf(m,7.612,-.087,-1.775,5.534,3.021,0x486739);
  broadleaf(m,-31.32,3.61,-24.4,6.431,2.87,oak);
  broadleaf(m,-22.86,3.61,-28.14,6.735,3.04,deep);
  for(const [x,y,z,r] of [[6.2,-.016,-4.3,1.51],[5.2,.067,-6.05,1.16],[2.23,.28,-8.86,1.45],
    [-2.16,.413,-10.03,1.61],[5.93,-.045,-4.4,2.37],[7.262,-.094,-2.51,1.844],
    [-4.794,-.023,-6.58,1.679],[-.513,.207,-7.982,1.757],[-7.98,.06,.39,1.56],[-21.13,3.59,-26.88,1.77],
    [-28.1,3.62,-28.65,1.58],[-32.5,3.58,-20.61,1.19],[-19.86,3.51,-23.5,1.35]]){
    scrub(m,x,y,z,r,rand(x,z)<.44 ? deep : oak);
  }
  trail(m,[[-4.36,-3.17,.51,.04,.04],[-5.93,-3.97,.56,.04,.05],[-7.48,-4.79,.5,.09,.12],
    [-8.99,-5.65,.47,.45,.47],[-10.45,-6.56,.38,.87,.84],[-11.85,-7.53,.31,1.29,1.27],
    [-13.17,-8.58,.43,1.73,1.69],[-14.4,-9.71,.62,2.08,2.03],[-15.56,-10.93,.57,2.443,2.401],
    [-16.63,-12.23,.36,2.781,2.757],[-17.63,-13.61,.32,3.195,3.161],[-18.56,-15.05,.42,3.398,3.368],
    [-19.44,-16.54,.48,3.43,3.43],[-20.29,-18.07,.52,3.51,3.51],[-21.11,-19.62,.56,3.6,3.6]]);
  // Small concentrations of loose slabs on the uphill side.
  for(const [u,y,v] of [[2.18,.161,-7.18],[-2.9,.146,-7.618],[6.48,-.064,-3.224],
    [-22.146,3.61,-26.918],[-28.275,3.62,-28.937]]){
    if(!m.near){
      for(let i=0;i<3;i++)rubble(m,u+(i-1)*1.174,y-.046,v,.916,.527,flint);
      continue;
    }
    for(let i=0;i<13;i++){
      const a=i*2.317+u,w=rand(i,u),x=u+(1.98-w)*cos(a),z=v+(.681+.317*w)*sin(a);
      rubble(m,x,y-.061,z,.39+w*.549,.221+rand(i,v)*.41,i%2 ? flint : grey);
      herbs(m,x,y+.055,z,.57+w*.27,i%2 ? leaf : dry);
    }
  }
}

// Set back the arrises of each block. Slightly eccentric faces break up
// the regular joints while a continuous backing closes the gaps.
function ashlar(m,p,d,seed,c,patch=grain){
  const at=(u,v,k)=>{
    const q=mix(mix(p[0],p[1],u),mix(p[3],p[2],u),v);
    q[2]+=d*k;
    return q;
  };
  const corners=[[0,0],[1,0],[1,1],[0,1]];
  const relief=corners.map(([x,y],i)=>{
    const a=(x ? -1 : 1)*(.043+.089*rand(seed,i));
    const b=(y ? -1 : 1)*(.142+.109*rand(seed,i+13));
    const q=[[x,y+b],[x+a,y]];
    return i%2 ? q.reverse() : q;
  }).flat();
  const edge=relief.map(([u,v],i)=>at(u,v,.74+.35*rand(seed+42,i)));
  const center=at(.48,.527,1.16);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,u=2*i,v=2*j;
    m.tri(p[i],edge[u+1],edge[u],tint(c,.717));
    m.face(p[i],p[j],edge[v],edge[u+1],tint(c,i===2 ? 1.035 : .794));
  }
  const u=rand(seed,37)*.31,v=rand(41,seed)*.49;
  const st=([x,y])=>[u+x*.68,v+y*.5];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    tri(m,[edge[i],edge[j],center],patch,tint(c,.986+.077*rand(i,seed)),
      [st(relief[i]),st(relief[j]),st([.48,.527])]);
  }
}

// The protection frame is shown as photographed. No museum object or
// transcribed inscription has been placed behind the glass.
const bend=x=>.084-.089*max(0,x-4.02)**2;
function oldWall(m){
  const rows=[-.112,.335,.637,.902,1.122];
  for(let k=0;k<4;k++){
    const y=rows[k],h=rows[k+1];
    const boundary=(x,upper)=>[x,upper ? h : y,bend(x)-.038*(k+upper)];
    for(let x=-8;x<7.99;){
      const seed=x*71+k*25;
      let b=x+(m.near ? .56+.551*rand(x,k)-k*.053 : x<3 ? 2.2 : 1.01);
      if(b>7.59)b=8;
      const p=[boundary(x,0),boundary(b,0),boundary(b,1),boundary(x,1)];
      if(m.near){
        m.face(...p,0x56514b);
        const c=tint(k===0 ? 0xb2b7bb : 0xc2c8cf,.833+.25*rand(k,x));
        const stones=p.map(([u,t,v],i)=>[u+(i===0||i===3 ? .013 : -.013),t+(i<2 ? .012 : -.012),v]);
        ashlar(m,stones,.083+.062*rand(seed,8),seed,c);
      }else{
        quad(m,p,courses,tint(0xc0c4cc,.92+.174*rand(k,x)),0,.25*k,min(1,(b-x)/2.68),.25*(k+1));
      }
      if(k===3){
        const t=p[3],u=p[2];
        quad(m,[t,u,[b,1.101,-2.38],[x,1.101,-2.38]],grass,0x9aaa59);
      }
      x=b;
    }
  }
  for(const s of signs){
    const x=8*s,z=bend(x);
    m.face([x,-.04,z],[x,-.04,-2.38],[x,1.1,-2.38],[x,1.122,z-.152],flint);
    if(m.near)m.frame(x,0,-s*PI/2,()=>{
      for(let k=0;k<4;k++){
        const d=2.38+z-.038*(k+1),n=Math.ceil(d/.71);
        for(let j=0;j<n;j++){
          const p=front(-s*(-2.38+d*(j+.5)/n),.018,d/n-.024,rows[k]+.013,rows[k+1]-.015);
          ashlar(m,p,.098,j+k*21,grey);
        }
      }
    });
  }
  // The raised lawn meets the park path behind the masonry. The earth
  // is a continuous slope over a set of shallow collision bands.
  const limits=[[-8,4.35,.066],[4.35,5.49,-.11],[5.49,6.4,-.346],[6.4,7.04,-.666],
    [7.04,7.56,-.977],[7.56,8,-1.328]];
  for(const [a,b,z] of limits)m.tread((a+b)/2,(z-2.38)/2,b-a,2.38+z,1.11);
  m.block([[-8.109,.228],[4.16,.228],[5.36,.088],[6.33,-.207],
    [7.12,-.595],[8.111,-1.187],[8.111,-2.38],[-8.109,-2.38]],1.091);
  const edge=(x,i)=>[x,1.10-.132*i,-2.38-.571*i];
  for(let i=0;i<5;i++){
    m.tread(0,-2.38-.571*(i+.5),16,.571,1.10-.132*(i+.5));
    const width=m.near ? 2 : 8;
    for(let j=-8;j<8;j+=width)
      quad(m,[edge(j,i),edge(j+width,i),edge(j+width,i+1),edge(j,i+1)],grass,tint(0x90a651,.98+.061*rand(i,j)));
    for(const x of [-8,8]){
      const p=edge(x,i),q=edge(x,i+1);
      m.face(p,q,[x,.07,q[2]],[x,.07,p[2]],moss);
    }
  }
  m.face(...front(0,-5.235,16,.178,.44),moss);
}
function display(m){
  m.box(0,.39,1.512,.861,-.169,.052,0xb4b8aa);
  m.box(0,.225,1.08,.371,.047,1.137,0x918f82);
  const profile=(w,h,z,cut)=>{
    const x=w/2,a=.604-h/2,b=.604+h/2;
    return [[-x+cut,a],[x-cut,a],[x,a+cut],[x,b-cut],[x-cut,b],[-x+cut,b],[-x,b-cut],[-x,a+cut]]
      .map(([u,v])=>[u,v,z]);
  };
  const back=profile(1.12,1.096,.138,.043),outer=profile(1.12,1.096,.527,.043);
  const face=profile(1.067,1.048,.553,.034),opening=profile(.651,.704,.553,.031);
  const edge=profile(.602,.656,.521,.027),lip=profile(.565,.618,.519,.024);
  skirt(m,back,outer,0xc7cabc);
  skirt(m,outer,face,0xe2e5da);
  for(let i=0;i<8;i++){
    const j=(i+1)%8,p=[face[i],face[j],opening[j],opening[i]];
    m.face(...p,i%2 ? 0xcfd3cd : 0xd5d9d4);
  }
  skirt(m,opening,edge,0x999680);
  skirt(m,edge,lip,0xa88f57);
  m.face(...front(0,.459,.619,.27,.951),0x25291f);
  quad(m,front(0,.486,.592,.278,.936),glass);
  if(m.near){
    for(const s of signs){
      m.box(.293*s,.538,.026,.033,.284,.925,0x937f4a);
      m.box(0,.535,.554,.027,.592+s*.308,.616+s*.308,0xd2ae70);
    }
  }
  m.rect(0,.283,1.138,.592,1.156);
}
function grassCurb(m,x,z,w,d,center=z){
  const y=-.076*center;
  for(let i=0;i<(m.near ? Math.ceil(w/1.2) : 1);i++){
    const count=m.near ? Math.ceil(w/1.2) : 1,a=x-w/2+i*w/count,b=a+w/count;
    const t=y+.162;
    m.face([a,y-.13,z+d/2],[b,y-.13,z+d/2],[b,t-.038,z+d/2],[a,t-.038,z+d/2],flint);
    m.face([a,t-.038,z+d/2],[b,t-.038,z+d/2],[b,t,z+d/2-.04],[a,t,z+d/2-.04],grey);
    m.face([a,y-.13,z-d/2],[b,y-.13,z-d/2],[b,t,z-d/2],[a,t,z-d/2],flint);
    quad(m,flat((a+b)/2,z-.02,b-a,d-.04,t),grit,tint(0xc1c3bb,.94+.132*rand(i,z)));
  }
  for(const q of [x+w/2,x-w/2])m.face([q,y-.13,z-d/2],[q,y-.13,z+d/2],
    [q,y+.127,z+d/2],[q,y+.163,z-d/2],0x838176);
  m.tread(x,z,w,d,y+.162);
}

export function pysong(m){
  oldWall(m);
  display(m);
  grassCurb(m,-1.307,1.836,13.71,.277);
  m.frame(6.822,1.34,-.374,()=>grassCurb(m,0,0,2.76,.277,1.34));
  for(const [x,y,z,h,w,c] of [[-6.07,1.1,-1.366,7.683,2.985,deep],[-2.766,.766,-3.85,8.786,3.146,oak],
    [2.292,.778,-3.746,7.731,2.534,0x537542],[6.319,.776,-3.78,6.721,2.617,0x739345],
    [-9.797,.118,-1.56,7.812,2.865,deep],[10.746,.271,-2.92,7.113,2.175,oak]]){
    broadleaf(m,x,y,z,h,w,c);
  }
  // Sparse patches of clover veil the top course. Leave a path to the frame.
  for(let i=0;i<32;i++){
    const x=-7.91+i*.49,u=x+.49;
    if(x>-.98&&x<.81)continue;
    const z=1.588+.094*rand(i,23);
    const y=(a,b)=>-.076*b+.041+.011*rand(i,a);
    quad(m,[[x,y(x,z),z],[u,y(u,z),z],[u,y(u,0),0],[x,y(x,0),0]],grass,tint(0xa1b561,.831+.224*rand(i,713)));
    if(!m.near)continue;
    for(let j=0;j<2;j++){
      const p=x+rand(j,i)*.422,v=.29+.963*rand(i,j);
      herbs(m,p,-.076*v,v,.177+.112*rand(i,j+47),j ? leaf : moss);
    }
  }
  if(!m.near)return;
  for(let i=0;i<28;i++){
    const x=-7.42+i*.539,u=rand(i,29),z=bend(x)-.68-.387*u;
    const y=1.092+.22*min(0,z+2.38);
    for(let j=0;j<4;j++){
      const a=x+.343*rand(j,i)-.199+j*.028,b=z+.542*rand(i,j)-.184;
      herbs(m,a,y,b,.193+.083*rand(a,b),j===1 ? leaf : 0x788842,j%2===0 ? 0xc18cc6 : 0xe0d5bf);
    }
    if(abs(x)>.939)herbs(m,x,-.05-.076*bend(x),bend(x)+.263,.282+.18*u,i%3 ? leaf : oak);
  }
  for(const x of [-7.3,-5.1,-3.4,3.2,4.6,6.64,7.451]){
    for(let i=0;i<5;i++){
      const z=.822+.617*rand(x,i);
      herbs(m,x+.086*i,-.057-.076*z,z,.248+.162*rand(i,x),moss);
    }
  }
}

// West gate, Pyeongsan. The later arch and single storey timber pavilion
// occupy only the stretch of rampart around the entrance.
const radius=1.54,spring=1.792,outer=2.058,depth=2.264,crest=4.16,deck=4.32;
const lime=0xe0d7c4,stone=0xb09c7f,basalt=0x716859;
const iron=0x443931,cedar=0x764432,red=0x994936,jade=0x335f52;
const wallDepth=x=>1.75+.514*max(0,min(1,(8.94-abs(x))/4.42));
const stairZ=[4.59,4.04,3.47,2.91,2.34];

function lowerPath(m){
  // The stair faces are deliberately uneven. The upper surface of each
  // tread remains continuous across the joints.
  for(let i=0;i<4;i++){
    const near=stairZ[i],far=stairZ[i+1],h=-.174*(3-i),w=3.89-i*.156;
    m.tread(0,(near+far)/2,w,near-far,h);
    m.face(...front(0,near-.085,w,h-.356,h-.043),basalt);
    for(const s of signs){
      const x=s*w/2;
      m.face([x,h-.69,near],[x,h-.69,far],[x,h,far],[x,h,near],basalt);
    }
    if(!m.near){
      m.face(...front(0,near,w,h-.19,h),stone);
      m.face(...flat(0,(near+far)/2,w,near-far,h),0xaa9c80);
      continue;
    }
    const edge=j=>w*(j/6-.5)+(j===0||j===6 ? 0 : .121*sin(i*2.418+j*1.47));
    for(let j=0;j<6;j++){
      const x=edge(j),u=edge(j+1),c=tint(j%3 ? quartz : 0xb6a793,.802+.213*rand(i,j));
      const n=near-.02+.057*rand(j,i),a=[x,h-.047,n],b=[u,h-.047,n+.027*sin(i+j)];
      quad(m,[a,b,[u,h,n-.064],[x,h,n-.049]],grain,c);
      quad(m,[[x,h,n-.049],[u,h,n-.064],[u,h,far],[x,h,far]],grain,c);
      quad(m,[[x+.046,h-.211,n],[u-.034,h-.211,n],b,a],grit,tint(c,.691));
    }
  }
  const a=-5.76,b=2.34;
  m.tread(0,(a+b)/2,3.08,b-a,0);
  for(const s of signs){
    const x=s*radius;
    m.face([x,-.712,a],[x,-.712,b],[x,0,b],[x,0,a],basalt);
  }
  const n=m.near ? 10 : 2;
  for(let i=0;i<n;i++){
    const start=a+(b-a)*i/n,end=a+(b-a)*(i+1)/n,z=(start+end)*.5;
    quad(m,[[-radius,0,end],[radius,0,end],[radius,0,start],[-radius,0,start]],grit,tint(0xab9777,.76+.216*min(1,abs(z*.381))));
  }
  m.face(...front(0,a,radius*2,-.32,0),flint);
  const path=[[4.58,-1.831,-.652,1.928,-.652],[5.91,-1.44,-.736,1.15,-.739],
    [7.19,-1.398,-.814,.814,-.807],[8.63,-1.056,-.898,.911,-.881],
    [10.69,-.888,-1.015,1.16,-1.012],[12.039,-.629,-1.102,1.432,-1.093],
    [14.437,-.767,-1.232,1.623,-1.233],[16.423,-1.212,-1.355,1.202,-1.379],
    [17.83,-1.287,-1.452,.964,-1.482],[19.1,-.815,-1.613,1.11,-1.645],
    [20.46,-.648,-1.848,.872,-1.881]];
  for(let i=1;i<path.length;i++){
    const [z,x,y,u,v]=path[i],[b,a,h,k,t]=path[i-1];
    quad(m,[[x,y,z],[u,v,z],[k,t,b],[a,h,b]],grit,tint(0xb29368,.89+rand(i,b)*.14));
  }
  if(!m.near)return;
  for(let i=0;i<23;i++){
    const v=rand(i,18),z=5.41+9.716*rand(61,i),x=(i%2 ? -1 : 1)*(.66+.713*v);
    rubble(m,x,-.407-.06*z,z,.091+.171*v,.051+.087*v,i%3===0 ? flint : stone);
  }
}
function arch(r,t,z){
  return [r*cos(t*PI),spring+r*sin(t*PI),z];
}
function vault(m){
  const n=18,bays=m.near ? 6 : 1;
  for(let j=0;j<bays;j++){
    const a=depth*(2*j/bays-1),b=a+2*depth/bays;
    for(let i=0;i<n;i++){
      const f=i/n,g=(i+1)/n,c=tint(0xac9e89,.587+abs(a+b)*.062+.132*rand(i,j));
      const p=[arch(radius,f,a),arch(radius,f,b),arch(radius,g,b),arch(radius,g,a)];
      quad(m,p,grit,c);
      if(!m.near||i%2)continue;
      const u=arch(radius-.014,f,a),v=arch(radius-.014,f,b);
      m.face(u,v,arch(radius-.014,f+.0068,b),arch(radius-.014,f+.0068,a),0x554b3f);
    }
  }
  for(const s of signs){
    // The centre spans only the headroom of the lower route. Treads on
    // the flanks hand a walker to this raised deck from either wall.
    m.rect(s*1.614,0,.186,2*depth+.28,deck);
    m.tread(s*3.058,0,2.924,4.522,deck);
    const x=s*radius;
    m.face([x,0,-depth],[x,0,depth],[x,spring,depth],[x,spring,-depth],0x443d32);
    if(!m.near)continue;
    m.frame(x,0,s*PI/2,()=>{
      const cut=[-.034,.601,1.232,spring];
      for(let k=0;k<3;k++){
        const n=k===1 ? 5 : 6;
        for(let j=0;j<n;j++){
          const w=2*depth/n,x=w*(j+.5)-depth;
          const p=front(x,.022,w-.024,cut[k]+.013,cut[k+1]-.011);
          if(s>0&&k===1&&j===4){
            // The opening dating formula only, on an estimated jamb.
            quad(m,front(x,.054,w-.055,cut[k]+.042,cut[k+1]-.052),inscription,0xe4decd);
            skirt(m,p,front(x,.054,w-.055,cut[k]+.042,cut[k+1]-.052),basalt);
          }else{
            const c=tint(0xb6ab93,.665+.213*abs(x)/depth+.079*rand(j,k));
            ashlar(m,p,.037,j+19*k,c,grit);
          }
        }
      }
    });
  }
  m.loft(0,0,3.2,4.522,deck,spring+radius+.053);
}
function archFace(m){
  const n=9,z=depth;
  // A continuous backing stops light leaks through the wedge joints.
  for(let i=0;i<2*n;i++){
    const p=arch(radius,i/(2*n),z),q=arch(radius,(i+1)/(2*n),z);
    m.face(p,q,[q[0],crest,z],[p[0],crest,z],basalt);
  }
  for(const s of signs){
    const x=s*(radius+outer)*.5,w=outer-radius;
    m.face(...front(x,z,w,-.58,crest),basalt);
    const levels=[-.59,-.036,.579,1.214,spring];
    for(let i=0;i<4;i++){
      const h=levels[i],t=levels[i+1];
      if(m.near)ashlar(m,front(x,z+.011,w-.024,h+.008,t-.009),.072,s*5+i,tint(lime,.823+rand(i,s)*.172));
      else m.face(...front(x,z+.07,w,h,t),quartz);
    }
  }
  for(let i=0;i<n;i++){
    const shade=tint(i===4 ? lime : 0xd9c9af,.888+.163*rand(i,21));
    const inset=.018,k=.084+rand(i,32)*.038;
    for(let j=0;j<2;j++){
      const a=(i+j/2)/n,b=a+.5/n;
      const left=a+(j===0 ? .0037 : 0),right=b-(j===1 ? .0037 : 0);
      const wedge=(r,R,u,v,d)=>[arch(r,u,d),arch(r,v,d),arch(R,v,d),arch(R,u,d)];
      const p=wedge(radius,outer,a,b,z),q=wedge(radius+inset,outer-inset,left,right,z+k);
      quad(m,q,grain,shade,.5*j,.031,.5+.5*j,.979);
      m.face(p[0],p[1],q[1],q[0],tint(shade,.674));
      m.face(p[3],p[2],q[2],q[3],tint(shade,.83));
      const u=j===0 ? 0 : 1,v=3-u;
      m.face(p[u],q[u],q[v],p[v],tint(shade,.698));
    }
  }
  if(!m.near)return;
  // The narrow space above the crown is packed with horizontal stones
  // cut to the curvature, including the long, slightly arched cap.
  for(const s of signs){
    for(let i=0;i<4;i++){
      const r=i/9,t=(i+1)/9;
      const a=arch(outer,r,z+.027),b=arch(outer,t,z+.027);
      a[0]*=s;b[0]*=s;
      const v=[b[0],crest-.013,b[2]],u=[a[0],crest-.013,a[2]];
      const steps=4-i;
      for(let j=0;j<steps;j++){
        const lo=j/steps,hi=(j+1)/steps;
        const q=[mix(b,v,lo),mix(a,u,lo),mix(a,u,hi),mix(b,v,hi)];
        const c=tint(stone,.942+.236*rand(i,j));
        quad(m,q,grain,c);
      }
    }
  }
  for(const s of signs){
    const a=arch(outer,4/9,z+.083),b=arch(outer,.5,z+.083);
    a[0]*=s;
    quad(m,[a,b,[0,crest,z+.083],[a[0],crest-.008,z+.083]],grain,0xc5b7a0);
  }
}
// The wall is wider at the gate than on the ridge. Retain the stepped
// lower courses, then lay up the nearly vertical face in mixed stone sizes.
function rampartPanel(m,a,b,h,side,base){
  const width=abs(a-b),n=Math.ceil((h-base)/.368),u=abs(a);
  const at=(f,y,d=0)=>{
    const x=a+(b-a)*f;
    return [x,y,side*(wallDepth(x)+d+.196*max(0,1-(y-base)/1.42))];
  };
  if(!m.near){
    const rows=Math.ceil((h-base)/1.884);
    for(let i=0;i<rows;i++){
      const bottom=base+i*(h-base)/rows,top=base+(i+1)*(h-base)/rows;
      quad(m,[at(0,bottom),at(1,bottom),at(1,top),at(0,top)],courses,
        tint(0xb6ae98,.888+rand(a+i,side)*.17),0,0,min(1,width/2.67),1);
    }
    return;
  }
  // On the outer stretches keep the profile but batch short runs of
  // coloured courses. Reserve individual cut corners for the doorway.
  const close=u<6.31;
  if(!close||side<0&&u>=4.52){
    const pieces=Math.ceil(width/2.93),coursesN=Math.ceil((h-base)/1.467);
    for(let j=0;j<coursesN;j++){
      const y=base+(h-base)*j/coursesN,t=base+(h-base)*(j+1)/coursesN;
      for(let i=0;i<pieces;i++){
        const f=i/pieces,g=(i+1)/pieces,k=(i+j+(a<0 ? 1 : 0))%2;
        const seed=rand(a+j*73,i+side),scale=min(1,width/pieces/2.31);
        const c=tint(0xb4aa95,.86+.188*seed);
        quad(m,[at(f,y),at(g,y),at(g,t),at(f,t)],courses,c,k*(1-scale),0,k*(1-scale)+scale,1);
        if(seed<.662||width<1.04)continue;
        const l=f+.146/pieces,r=f+.463/pieces,v=y+.518*(t-y),w=y+.753*(t-y);
        const p=[at(l,v),at(r,v),at(r,w),at(l,w)];
        const q=[at(l+.014,v+.032,.061),at(r-.013,v+.017,.046),at(r-.011,w-.037,.084),at(l+.012,w-.028,.073)];
        if((r-l)*width<.24)continue;
        skirt(m,p,q,basalt);
        quad(m,q,grain,tint(c,1.093));
      }
    }
    return;
  }
  const count=Math.ceil(width/.916);
  for(let j=0;j<n;j++){
    const y=h-(h-base)*(j+1)/n,t=h-(h-base)*j/n;
    const blocks=count+(j%2===0&&width>1.1 ? 1 : 0);
    const edge=i=>i===0 ? 0 : i===blocks ? 1 : (i-.158+.321*rand(i+.467*a,j))/blocks;
    for(let i=0;i<blocks;i++){
      const f=edge(i),g=edge(i+1),seed=a+j*47+7*i+side*13;
      const p=[at(f,y),at(g,y),at(g,t),at(f,t)];
      const c=tint([0xa89880,0xa6a086,0xc3b59b,0xb6a183,0xa7a08e][(i+2*j)%5],.853+.252*rand(seed,j));
      const relief=rand(seed,91);
      if((side>0&&relief>.377)||relief>.823){
        m.face(...p,0x594f3e);
        const q=[at(f+.013/width,y+.011),at(g-.013/width,y+.011),at(g-.013/width,t-.011),at(f+.013/width,t-.011)];
        ashlar(m,q,side*(.052+.058*rand(i,seed)),seed,c);
        continue;
      }
      const bevel=.06;
      const left=f+bevel/width,right=g-bevel/width;
      const q=[at(left,y+.035,.054),at(right,y+.035,.067),at(right,t-.043,.058),at(left,t-.056,.041)];
      quad(m,q,grit,c);
      for(let k=0;k<4;k++){
        const l=(k+1)%4;
        m.face(p[k],p[l],q[l],q[k],tint(c,k===2 ? .92 : .691));
      }
    }
  }
}
function rampart(m,s){
  const xs=[outer,4.52,6.31,8.94,12.44];
  if(s<0)xs.push(17.216,21.873,25.366,29.401);
  else for(let i=1;i<=15;i++)xs.push(12.44+i);
  for(let j=0;j<xs.length-1;j++){
    const a=xs[j]*s,b=xs[j+1]*s,x=.5*(a+b),w=abs(b-a);
    const h=crest-(s>0 ? max(0,j-3)*2.6/15 : 0);
    const base=x<0 ? min(3.36,-.712+.181*max(0,abs(a)-10)) : -.786+.079*max(0,a-11);
    for(const side of signs)rampartPanel(m,a,b,h,side,base);
    const za=wallDepth(a),zb=wallDepth(b);
    // The lower courses project beyond the narrow walking surface.
    m.block([[a,za+.18],[b,zb+.18],[b,-zb-.18],[a,-za-.18]],h-.17);
    if(j===0)continue;
    m.tread(x,0,w,2*zb,h);
    if(j>=4&&s>0)m.face([a,h,-za],[a,h,za],[a,h+2.6/15,za],[a,h+2.6/15,-za],flint);
    const steps=m.near ? Math.ceil(w/.891) : 1;
    for(let i=0;i<steps;i++){
      const l=a+(b-a)*i/steps,r=a+(b-a)*(i+1)/steps;
      const d=wallDepth(l),e=wallDepth(r);
      const c=tint(abs(x)>13 ? 0x91885e : 0x99876b,.841+rand(l,r)*.197);
      quad(m,[[l,h,d],[r,h,e],[r,h,-e],[l,h,-d]],abs(x)>14 ? grass : grit,c);
      if(!m.near)continue;
      for(const k of signs){
        const lift=h+.035+.054*rand(i,k);
        const p=[[l,lift,k*(d+.054)],[r,lift,k*(e+.054)],[r,lift,k*(e-.397)],[l,lift,k*(d-.397)]];
        quad(m,p,grain,tint(grey,.822+rand(l,k)*.247));
        skirt(m,p,p.map(([x,,z])=>[x,h-.155,z]),flint);
      }
    }
    if(j===xs.length-2)m.face([b,base,-zb],[b,base,zb],[b,h,zb],[b,h,-zb],flint);
  }
}

const cols=[-4.2,-1.47,1.47,4.2];
function plankFloor(m){
  m.box(0,0,9.003,4.536,crest,deck-.028,0x5a4230);
  if(!m.near)return;
  // Three spans of long planks separated by the heavier transverse beams.
  for(let k=0;k<3;k++){
    const x=cols[k]+(k===0 ? -.32 : 0),b=cols[k+1]+(k===2 ? .32 : 0);
    for(let i=0;i<18;i++){
      const z=-2.244+.249*(i+.5),c=tint(0x8c6447,.934+.154*rand(i,k));
      quad(m,flat((x+b)/2,z,b-x-.028,.224,deck),grit,c,.07,.27,.95,.36);
    }
  }
  for(const s of signs){
    m.box(0,s*2.238,9.085,.098,crest+.032,deck+.016,cedar);
    m.box(s*4.481,0,.133,4.328,crest+.031,deck+.031,0x754e32);
  }
}
function balustrade(m,x,w,s){
  const z=1.804*s,t=deck+.708,n=Math.round(w/.474);
  m.rect(x,z,w,.157,t,deck-.016);
  if(!m.near){
    m.box(x,z,w,.121,deck+.045,t-.064,cedar);
    return;
  }
  m.box(x,z,w,.148,deck+.116,deck+.241,red);
  m.box(x,z,w,.133,t-.079,t,0x86533a);
  m.box(x,z,w,.133,t-.213,t-.158,jade);
  for(let i=1;i<n;i++){
    const u=x-w/2+i*w/n;
    m.box(u,z,.073,.079,deck+.209,t-.065,0x894134);
    m.box(u,z,.131,.121,t-.333,t-.247,0xb17e4a);
  }
  for(let i=0;i<n;i++){
    const a=x-w/2+w*i/n,b=a+w/n;
    m.beam([a,z<0 ? deck+.323 : deck+.279,z],[.5*(a+b),deck+.421,z],.044,cedar);
    m.beam([.5*(a+b),deck+.421,z],[b,deck+.279,z],.044,cedar);
  }
}
function bracket(m,x,z,s){
  // Two projecting arms, each with a rising end and a small carved tail.
  for(let i=0;i<2;i++){
    const h=6.365+.244*i,w=.486+.279*i;
    const profile=[[-.29,.133],[-.215,-.024],[.118,-.086],[w-.146,.034],
      [w+.067,.121],[w+.018,.216],[w-.088,.163],[-.175,.167]];
    const side=u=>profile.map(([v,t])=>[x+u,h+t,z+s*v]);
    const thick=i ? .09 : .064,a=side(-thick),b=side(thick);
    skirt(m,a,b,i ? 0x477d63 : 0x386455);
    for(const p of [a,b]){
      for(const [u,v,w] of [[0,1,2],[0,2,7],[2,3,7],[7,3,6],[6,3,4],[4,5,6]])
        m.tri(p[u],p[v],p[w],i ? 0x3d6b5c : 0x98513a);
    }
    const p=[x,h+.019,z+s*(w-.135)],q=[x,h+.136,z+s*(w+.066)];
    m.beam(p,q,.073,0xcd9f69);
  }
}
function post(m,x,z){
  m.rect(x,z,.346,.346,6.867,deck-.022);
  m.ring(x,z,.163,.163,deck+.105,.123,.123,6.492,red,m.near ? 10 : 5,null);
  if(!m.near)return;
  m.ring(x,z,.244,.244,deck-.024,.222,.222,deck+.128,flint,8,0xc0b29a,PI/8);
  m.disc(x,z,.175,deck+.124,deck+.173,iron,8);
  m.ring(x,z,.147,.147,6.131,.147,.147,6.192,0xb99961,8,null);
  m.ring(x,z,.149,.149,6.224,.149,.149,6.285,jade,8,null);
  m.box(x,z,.394,.367,6.318,6.567,cedar);
  if(abs(z)>1)bracket(m,x,z,Math.sign(z));
  if(abs(x)>4)m.frame(x,z,-Math.sign(x)*PI/2,()=>bracket(m,0,0,1));
}
function pavilion(m){
  plankFloor(m);
  for(const s of signs){
    for(const x of cols)post(m,x,s*1.8);
    post(m,4.2*s,0);
    for(let i=0;i<3;i++)balustrade(m,(cols[i]+cols[i+1])/2,cols[i+1]-cols[i],s);
    m.box(0,s*1.81,8.953,.287,6.381,6.638,cedar);
    m.box(s*4.164,0,.247,4.146,6.428,6.671,cedar);
    if(!m.near)continue;
    for(let i=0;i<3;i++){
      const x=(cols[i]+cols[i+1])/2,w=cols[i+1]-cols[i]-.449;
      m.frame(x,2.009*s,s>0 ? 0 : PI,()=>quad(m,front(0,0,w,6.397,6.627),silk));
    }
    for(const z of [-.89,.89])m.frame(4.344*s,z,-s*PI/2,()=>quad(m,front(0,0,1.413,6.457,6.647),silk));
    m.box(0,s*2.348,9.32,.192,6.699,6.913,jade);
    m.box(s*4.818,0,.17,5.719,6.695,6.912,jade);
  }
  m.box(0,0,8.671,3.916,6.806,6.901,0x484238);
  if(!m.near)return;
  for(const x of cols){
    m.box(x,0,.23,4.756,6.474,6.756,0x613d31);
    m.box(x,0,.197,4.651,6.434,6.512,jade);
  }
  for(let i=0;i<6;i++)m.box(0,-1.477+.59*i,8.317,.075,6.713,6.821,0x7c5b47);
}

const hip=.526;
const span=v=>4.313+.071*(1-v)+1.595*max(0,(v-hip)/(1-hip));
function roofPoint(end,s,u,v){
  const x=span(v)*(end ? s : u),z=3.416*v*(end ? u : s);
  const a=abs(end ? 1 : u),b=abs(end ? u : 1);
  const wing=(.211+.193*v)*a**3.97+.14*(v*a*b)**3.71;
  return [x,6.971+2.024*(1-v)**1.473+wing,z];
}
const offset=([x,y,z],h)=>[x,y+h,z];
function eave(m,end,s,u,i){
  const p=roofPoint(end,s,u,1),e=[end ? s : 0,0,end ? 0 : s],across=[end ? 0 : 1,0,end ? 1 : 0];
  const q=(a,y,b)=>[p[0]+a*across[0]+b*e[0],p[1]+y,p[2]+a*across[2]+b*e[2]];
  // Tiled lip and two red, green and cream rafter ends in staggered rows.
  const circle=j=>q(.084*cos(PI*j/4),.078*sin(PI*j/4),.089);
  for(let j=0;j<4;j++){
    const a=circle(j),b=circle(j+1);
    m.tri(a,b,q(0,-.011,.089),i%3 ? 0x8f8b80 : 0xaaa79c);
    const back=([x,y,z])=>[x-.152*e[0],y+.019,z-.152*e[2]];
    m.face(a,b,back(b),back(a),0x5b6160);
  }
  if(end&&abs(u)>.939)return;
  for(let j=0;j<2;j++){
    const x=j===0 ? 0 : .096,z=j===0 ? -.096 : -.294,h=-.141-.117*j;
    m.beam(q(x,h,z),q(x*.81,h+.064,z-.713),j ? .096 : .084,j ? red : 0x46705a);
    const r=j ? .055 : .048;
    m.face(q(x-r,h-r,z+.013),q(x+r,h-r,z+.013),q(x+r,h+r,z+.013),q(x-r,h+r,z+.013),
      j ? 0xc19364 : 0x82a88b);
  }
}
function roofSheet(m,end,s){
  const n=m.near ? (end ? 16 : 24) : (end ? 4 : 8);
  const ys=m.near ? (end ? [hip,.747,.882,1] : [0,.192,.372,hip,.747,.882,1]) : (end ? [hip,1] : [0,hip,1]);
  const pt=(i,t)=>roofPoint(end,s,2*i/n-1,t);
  for(let j=1;j<ys.length;j++)for(let i=0;i<n;i++){
    const a=ys[j-1],b=ys[j],p=[pt(i,b),pt(i+1,b),pt(i+1,a),pt(i,a)];
    if(m.near){
      const scale=end ? 4 : 3,t=(i%scale)/scale;
      quad(m,p,tiles,tint(white,.916+.077*rand(end ? 17 : 19,i)),t,1-b,t+1/scale,1-a);
      m.face(...p.map(p=>offset(p,-.128)),0x483a30);
    }else{
      quad(m,p,tiles,0xe8e9e2,0,1-b,1,1-a);
    }
    if(b===1){
      const x=offset(p[0],-.164),y=offset(p[1],-.164);
      m.face(p[0],p[1],y,x,0x4c4a44);
      if(m.near){
        m.beam(offset(x,.048),offset(y,.048),.065,jade);
        m.beam(offset(x,-.029),offset(y,-.029),.052,red);
      }
    }
  }
  if(!m.near)return;
  const nTiles=end ? 22 : 42;
  for(let i=0;i<nTiles;i++){
    const u=2*(i+.5)/nTiles-1;
    eave(m,end,s,u,i);
    if(i%2)continue;
    const rib=v=>offset(roofPoint(end,s,u,v),.043);
    for(let j=1;j<ys.length;j++){
      const a=ys[j-1],b=ys[j],d=end ? .017 : .007;
      m.face(roofPoint(end,s,u-d,a),roofPoint(end,s,u-d,b),rib(b),rib(a),0x777a74);
      m.face(roofPoint(end,s,u+d,b),roofPoint(end,s,u+d,a),rib(a),rib(b),0x515652);
    }
  }
}
function ridge(m,pts,r){
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    m.beam(offset(a,r*.316),offset(b,r*.316),r,0x65635f);
    if(m.near){
      m.beam(offset(a,r*.758),offset(b,r*.758),r*.578,0x87877d);
      m.beam(offset(a,r*1.078),offset(b,r*1.078),r*.331,0x4f5555);
    }
  }
}
function gable(m,s){
  const apex=roofPoint(false,1,s,0),a=roofPoint(false,1,s,hip),b=roofPoint(false,-1,s,hip);
  const base=offset(roofPoint(true,s,0,hip),-.063);
  const point=(k,v)=>roofPoint(false,k,s,v);
  for(const k of signs){
    const outer=[apex,point(k,.192),point(k,.372),point(k,hip)];
    for(let i=0;i<3;i++){
      const p=outer[i],q=outer[i+1];
      m.tri(base,p,q,i===2 ? 0x774639 : 0x755443);
      if(m.near)m.beam(offset(p,-.103),offset(q,-.103),.117,0x78402f);
    }
    const corner=point(k,1);
    const tip=[corner[0]+s*.177,corner[1]+.248,corner[2]+k*.166];
    ridge(m,[...outer,point(k,.747),point(k,.882),corner,tip],.157);
  }
  m.beam(offset(a,-.129),offset(b,-.129),.171,red);
  if(!m.near)return;
  const center=[s*4.389,base[1]-.086,0];
  m.beam(center,[center[0],apex[1]-.086,0],.168,0x93523a);
  for(const k of signs){
    const p=point(k,.36);
    m.beam(offset(center,.064),[p[0],p[1]+.021,p[2]],.094,0x3c6e5a);
    const u=offset(a,-.273),v=offset(b,-.273);
    if(k===1)m.beam(u,v,.095,jade);
  }
  m.frame(s*4.503,0,-s*PI/2,()=>{
    const h=base[1]+.318;
    m.face([-.43,h,0],[0,h+.309,0],[.43,h,0],[0,h-.331,0],jade);
    m.face([-.23,h,.029],[0,h+.183,.029],[.23,h,.029],[0,h-.184,.029],0xb07948);
  });
}
function roof(m){
  for(const s of signs){
    roofSheet(m,false,s);
    roofSheet(m,true,s);
    gable(m,s);
  }
  const points=series(13,i=>roofPoint(false,1,i/6-1,0));
  ridge(m,points,.23);
  for(const s of signs){
    const p=points[s>0 ? 12 : 0];
    ridge(m,[p,[p[0]+s*.278,p[1]+.143,0],[p[0]+s*.329,p[1]+.364,0]],.192);
  }
}

function climbingVine(m,x,h,d,k){
  const z=wallDepth(x)+.106;
  let p=[x,h,z],a=x*.834;
  for(let i=1;i<=k;i++){
    const t=i/k;
    const q=[x+.23*sin(a+7*t),h-d*t,z+.063*t];
    m.beam(p,q,.037,0x645632);
    const u=q[0]+(i%2 ? -.084 : .084),r=.24+.176*rand(i,x);
    leaves(m,u,q[1],q[2]+.068,r,r*1.04,tint(leaf,.653+.26*rand(x,i)),a+i,5);
    leaves(m,u+.248*sin(a+i),q[1]+.12,q[2]+.115,r*.714,r*.816,tint(oak,.977),a-i,4);
    p=q;
  }
}
function westApproach(m){
  // A low pale notice stands left of the gate in the view from the fields.
  const x=-5.817,z=3.875;
  for(const s of signs)m.box(x+s*.412,z-.078,.086,.111,-.69,.41,0x65543e);
  m.box(x,z,1.297,.088,.037,1.007,0xa7997a);
  m.rect(x,z,1.313,.149,1.013);
  if(m.near)quad(m,front(x,z+.072,1.24,.076,.971),guide);
  const bushes=[[-2.736,-.63,3.142,1.426],[-3.51,-.606,3.195,1.837],[-4.39,-.521,3.313,1.15],
    [2.696,-.61,3.312,1.517],[3.968,-.648,3.114,1.839],[5.092,-.595,3.021,1.417],
    [6.453,-.61,3.521,1.956],[8.113,-.492,3.153,2.027],[10.038,-.24,4.063,1.633],
    [-7.413,-.072,3.382,1.84],[-9.48,.257,3.351,1.717],[-12,.684,3.025,1.976],
    [-15.073,1.273,4.17,2.086],[-19.381,2.426,4.54,1.633],[13.413,.281,3.672,1.624],
    [16.927,.771,3.631,1.487],[19.568,1.091,3.397,1.699],[23.221,1.302,3.864,1.843],
    [-8.983,.129,-4.457,1.214],[7.451,.233,-4.522,1.426]];
  for(const [u,v,w,r] of bushes)scrub(m,u,v,w,r,u<0 ? oak : 0x517335);
  for(const [x,y,z,h,w,c] of [[-12.735,.356,6.021,8.972,3.122,deep],[-17.62,1.842,6.46,8.216,3.81,oak],
    [-22.118,3.061,4.371,6.504,3.147,deep],[11.18,-.37,6.013,8.462,3.47,oak],
    [17.134,.742,5.171,7.927,3.136,deep],[22.687,1.166,8.17,7.961,3.674,oak],
    [-8.237,-.061,-6.179,8.331,3.777,0x527344],[9.917,.163,-7.693,9.431,4.04,deep],
    [-4.052,1.027,-15.93,7.926,3.785,oak],[4.891,.412,-13.256,8.56,4.485,deep]]){
    broadleaf(m,x,y,z,h,w,c);
  }
  if(!m.near)return;
  for(const [x,h,d] of [[-2.827,3.115,2.371],[-3.668,4.196,2.503],[-4.12,3.932,2.447],
    [2.711,2.19,1.674],[3.38,2.941,1.925],[6.114,4.207,2.616],[6.721,4.121,1.873],
    [-7.054,4.173,1.76],[-8.911,4.218,2.26],[-12.832,4.198,1.495],[10.634,4.166,2.119]]){
    climbingVine(m,x,h,d,Math.ceil(d/.317));
  }
  for(const [x,y,z,r] of bushes)for(let i=0;i<6;i++){
    if(x< -3.8&&x> -8&&i===3)continue;
    const a=4.213*i,f=.253+rand(i,x)*.376,u=x+cos(a)*r*.63,w=z+sin(a)*r*.401+.333;
    if(abs(u+5.817)<1.397&&w>3.18)continue;
    herbs(m,u,y-.024,w,r*f,i%2 ? leaf : moss);
    if(i%2)rubble(m,u,y-.081,w,.204+.339*f,.273+.172*f,i%3 ? grey : stone);
  }
  for(const s of signs)for(let i=0;i<16;i++){
    if(i<7&&s<0)continue;
    const w=4.71+.527*i,u=s*(2.017+.747*rand(i,s));
    const y=-.42-.06*w+(s<0 ? .053 : 0);
    herbs(m,u,y-.056,w,.286+.375*rand(s,i),i%3 ? leaf : dry);
  }
}

export function taebaekGate(m){
  lowerPath(m);
  vault(m);
  for(const s of signs){
    m.frame(0,0,s>0 ? 0 : PI,()=>archFace(m));
    rampart(m,s);
  }
  pavilion(m);
  roof(m);
  westApproach(m);
}
