// Pyongyang Sunan, passenger terminal 2. The public-facing outline and
// bridge runs follow the map. Facade sections, signage, levels and props
// are reconstructed at the scale of the photographs in NORTH_PHOTOS.md.
import { cos, sin, PI, TAU, tint, mix } from './model-kit.mjs';

const silver=0xcdd3d6, alloy=0x9faeb5, steel=0x51636e, shadow=0x2e414b;
const signs=0xc6934a, white=0xf4f2ee, glass=0x4e829b;
const sides=[-1,1];
function sheet(m,x,z,width,b,t,color,tex=0){
  const l=x-width/2,r=x+width/2;
  m.face([l,b,z],[r,b,z],[r,t,z],[l,t,z],color,tex);
}
function along(m,x,z,u,v,draw){
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>draw(Math.hypot(u-x,v-z)));
}

function facade(m,w,front){
  // Four storeys. Reflections in the ribbon windows below the concourse
  // are darker than those in the two-storey upper curtain wall.
  const row=(b,t,color,cell=0,n=1)=>{
    const l=-w/2,r=w/2;
    if(!m.near || !cell)return sheet(m,0,0,w,b,t,color);
    for(let i=0;i<n;i++){
      const a=l+w*i/n,d=l+w*(i+1)/n;
      const horse=cell===1 && w>150 && i===5;
      m.face([a,b,0],[d,b,0],[d,t,0],[a,t,0],tint(0xffffff,.96+.04*cos(i*.9)),horse?13:cell);
    }
  };
  const n=Math.max(1,Math.round(w/12));
  row(-.85,.32,steel);
  if(front){
    row(.32,4.52,shadow,2,n);
  }else{
    row(.32,1.22,silver,3,n);
    row(1.22,2.64,shadow,2,n);
    row(2.64,3.5,silver,3,n);
    row(3.5,5.55,shadow,2,n);
  }
  row(front?4.52:5.55,6.64,silver,3,n);
  row(6.64,16.54,glass,1,n);
  row(16.54,18.43,steel,3,n);
  if(!m.near)return;
  for(const y of [front?4.52:5.55,6.64,15.44]){
    m.box(0,.043,w,.118,y-.09,y+.009,alloy);
  }
  for(let i=1;i<n;i++)m.box(-w/2+i*w/n,.016,.107,.098,6.67,16.51,steel);
}

// Rounded aluminium soffit with an overhanging, fluted central bay.
function brow(m,x,z,width,rise,depth,top,ribs){
  const n=m.near?10:4;
  const profile=i=>{
    const a=PI*.5*i/n;
    return [top-rise*cos(a),z+depth*sin(a)];
  };
  const left=x-width/2,right=x+width/2;
  for(let i=0;i<n;i++) {
    const [b,u]=profile(i),[t,v]=profile(i+1);
    const at=a=>[a,b,u],end=a=>[a,t,v];
    m.face(at(left),at(right),end(right),end(left),tint(silver,.74+.26*i/n));
    for(const a of [left,right])m.tri([a,top,z],at(a),end(a),alloy);
    if(!m.near)continue;
    const count=Math.round(width/(ribs?2.03:3.48));
    for(let j=0;j<=count;j++){
      const a=left+j*width/count,s=ribs?.177:.048;
      const out=i=>{
        const [h,q]=profile(i),u=PI*.5*i/n,d=ribs?.182:.045;
        return [a,h-d*cos(u),q+d*sin(u)];
      };
      const p=out(i),q=out(i+1);
      m.face(p,q,[a+s,q[1],q[2]],[a+s,p[1],p[2]],ribs?0x849198:0x69767c);
      if(ribs)m.face(at(a),end(a),q,p,steel);
    }
  }
  m.face([left,top,z],[right,top,z],[right,top,z+depth],[left,top,z+depth],0xb6c2c5);
  m.box(x,z+depth,width,.39,top-.106,top+.471,silver);
  if(m.near)m.box(x,z+depth+.124,width,.213,top-.189,top-.096,steel);
}

function sign(m){
  const gold=signs,z=56.16,b=20.38;
  function letter(x,first){
    const bar=(cx,y,w,h)=>m.box(x+cx,z,w,.39,b+y,b+y+h,gold,15);
    function ring(cx,y,rx,ry){
      const n=m.near?22:12;
      const at=(i,r,d)=>[x+cx+(rx-r)*cos(TAU*i/n),b+y+(ry-r)*sin(TAU*i/n),z+d];
      for(let i=0;i<n;i++){
        const a=at(i,0,.197),c=at(i+1,0,.197);
        m.face(a,c,at(i+1,.335,.197),at(i,.335,.197),gold,15);
        if(m.near){
          m.face(a,c,at(i+1,0,-.19),at(i,0,-.19),0x856638);
          m.face(at(i,.335,-.19),at(i+1,.335,-.19),at(i+1,.335,.197),at(i,.335,.197),0x97703b);
        }
      }
    }
    if(first){
      for(const t of [1.86,3.21])bar(-.66,t,2.52,.34);
      for(const x of [-1.29,-.15])bar(x,2.2,.39,1.01);
      for(const t of [2.19,2.85])bar(.97,t,.78,.31);
    }else{
      ring(-.8,2.73,.99,.91);
      for(const t of [2.11,2.97])bar(1.42,t,.91,.315);
    }
    bar(first?1.39:.848,1.67,.383,2.06);
    ring(.03,.779,1.22,.717);
    for(const u of [-.85,.85])m.box(x+u,z-.31,.095,.18,b-.66,b+2.89,steel);
    if(m.near)m.box(x,z-.29,3,.18,b+2.53,b+2.621,steel);
  }
  letter(-8.2,true);letter(8.2,false);
  // An original swept wing over the centre line.
  const p=(x,y)=>[x,b+y,z];
  m.face(p(-2.68,1.8),p(-1.22,2.13),p(-.68,3.08),p(2.82,3.57),0xb82a33);
  m.tri(p(-2.67,1.8),p(.21,2.21),p(-.4,1.52),0xa4232e);
  m.tri(p(-1.3,1.53),p(-.415,1.52),p(.38,.035),0x2e5196);
  for(const x of [-.74,.73])m.box(x,z-.234,.114,.126,b-.63,b+2.23,steel);
}

function terminal(m){
  const plan=[
    [-58.37,-48.01],[-59.30,13.02],[-59.94,13.02],[-60.01,24.51],
    [-93.81,24.51],[-93.93,33.82],[-60.11,33.82],[-60.18,41.29],[-17.15,41.34],
    [-17.23,47.98],[47.64,47.98],[47.73,41.77],[92.64,41.77],[93.93,-48.01]
  ];
  m.rect(17.13,-3.23,152.93,89.32,18.47);
  m.rect(15.25,44.53,64.89,6.91,18.47);
  m.rect(-76.5,29.17,34.62,9.3,18.47);
  for(let i=0;i<plan.length;i++){
    const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length];
    along(m,x,z,u,v,w=>facade(m,w,z>=41&&v>=41));
  }
  m.box(17,-3.21,154.6,90.43,18.33,18.68,silver,0,1,1,0xb1bec4);
  m.box(-76.52,29.17,34.86,9.68,18.31,18.68,silver);
  m.box(15.12,44.85,65.1,7.29,18.34,18.71,silver);
  m.box(17,0,64.78,96.66,18.27,19.73,alloy,0,1,1,0xbac5c7);
  for(const s of sides)m.frame(17,0,s>0?0:PI,()=>{
    for(const l of sides)brow(m,55.38*l,s>0?41.28:47.84,46.43,4.22,6.21,18.41,false);
    brow(m,0,47.74,64.83,5.21,8.58,19.8,true);
    sign(m);
  });
}

// Round swivel bases and two-storey fixed links. The six surveyed
// footway lines are excluded from the generic bridge renderer.
function pier(m,x,z,r,t,b=-.27){
  const n=m.near?14:7;
  m.disc(x,z,r,b,t,silver,n);
  if(m.near){
    m.disc(x,z,r+.15,b,b+.51,steel,n);
    m.disc(x,z,r+.05,t-.42,t-.13,alloy,n);
  }
  m.rect(x,z,1.9*r,1.9*r,t);
}
function tube(m,x,z,u,v,b,t,w,fixed){
  along(m,x,z,u,v,d=>{
    const count=Math.ceil(d/2.13);
    m.box(0,0,d,w,b,b+.21,alloy);
    m.box(0,0,d,w,t-.22,t,silver);
    m.rect(0,0,d,w,t,b);
    for(const s of sides){
      const y=s*w/2;
      sheet(m,0,y,d,b+.21,t-.22,m.near?white:shadow,m.near?4:0);
      if(m.near){
        for(let i=0;i<=count;i++){
          const a=i*d/count-d/2;
          m.box(a,y,.087,.098,b+.2,t-.21,steel);
          if(i<count){
            const at=(i%2===0)?b+.21:t-.22;
            m.beam([a,at,y],[a+d/count,t+b-at,y],.072,shadow);
          }
        }
        m.box(0,y,d,.12,b+.87,b+.94,alloy);
      }
    }
    if(m.near&&fixed)m.box(0,0,d,w+.21,t-.04,t+.067,steel);
  });
}
function boarding(m){
  for(const [x,a,b,u,v,id] of [[64,62.2,-64.1,50.2,-83.53,3],[18.2,16.6,-65.54,.31,-79.97,2],[-28.2,-30.06,-63.22,-49.58,-91.65,1]]){
    tube(m,x,-47.86,a,b,4.87,7.82,3.35,true);
    tube(m,x,-47.91,a,b,7.82,10.67,3.51,true);
    pier(m,a,b,.73,5.13);
    m.disc(a,b,2.347,4.79,10.74,steel,m.near?16:8);
    m.rect(a,b,4.2,4.2,10.73,4.79);
    // Articulated gangway beside the rigid upper bay.
    tube(m,a,b,u,v,4.22,7.26,3.22,false);
    m.disc(u,v,2.18,4.01,7.32,alloy,m.near?18:8);
    m.rect(u,v,4.32,4.32,7.32,4.01);
    for(const s of sides)pier(m,u+.91*s,v,.271,4.37,.51);
    // Only the middle gate is occupied. Its sloping bellows meet
    // the cabin door and follow the curved fuselage at the top.
    m.frame(u,v,id===2?PI/2:PI,()=>{
      const at=(s,k,top)=>{
        const h=top?6.96:4.25;
        const y=id===2?(top?5.962:3.59):h;
        const d=id===2?(top?3.98:3.28):3.19;
        return [s*(1.553-.524*k),h+(y-h)*k,1.21+(d-1.21)*k];
      };
      const n=m.near?16:1;
      const ring=i=>[at(-1,i/n,false),at(1,i/n,false),at(1,i/n,true),at(-1,i/n,true)]
        .map(([x,y,z],j)=>[x*(i%2?1.061:1),y+(i%2?(j<2?-.027:.058):0),z]);
      let a=ring(0);
      for(let i=1;i<=n;i++){
        const b=ring(i);
        for(let j=0;j<4;j++)m.face(a[j],a[(j+1)%4],b[(j+1)%4],b[j],i%2?steel:shadow);
        a=b;
      }
      m.face(...a,0x253137);
      m.rect(0,2.46,2.46,2.31,6.54,id===2?3.6:4.23);
    });
    if(!m.near)continue;
    m.box(u,v,1.55,.16,7.3,8.21,0x8d7437);
    sheet(m,u,v+.102,1.51,7.33,8.19,white,4+id);
    m.frame(u,v,PI,()=>sheet(m,0,.102,1.51,7.33,8.19,white,4+id));
    for(const s of sides){
      const y=v+s*.86;
      m.box(u,y,3.71,.33,.36,.6,steel);
      m.box(u+.91*s,v,.47,2.05,.452,.658,alloy);
      for(const a of [u-1.72,u+1.72])tyre(m,a,y,.384,.426);
    }
  }
}

function entry(m,x,z,b,upper){
  // Recess the doors at departures to leave room on the raised kerb.
  if(upper)z-=.584;
  const y=b+2.93;
  if(!upper)m.box(x,z+.66,5.77,1.46,-.52,.047,alloy);
  m.box(x,z+.57,5.71,1.14,b,y,shadow);
  m.rect(x,z+.57,5.71,1.14,y,b-.07);
  m.box(x,z+.84,6.12,1.84,y,y+.2,alloy);
  if(!m.near)return;
  for(const s of sides){
    sheet(m,x+s*1.331,z+1.161,2.573,b+.18,y-.092,white,2);
    for(const k of [0,1,2])m.box(x+1.334*k*s,z+1.18,.113,.106,b,y,alloy);
    m.box(x+s*.248,z+1.243,.058,.061,b+.827,b+1.46,silver);
    m.box(x+s*1.397,z+1.241,2.606,.028,b+.89,b+.97,0xdcb650);
    m.box(x+s*2.53,z+1.39,.135,.135,b,b+.81,steel);
    m.box(x+s*2.53,z+1.39,.164,.164,b+.79,b+.94,signs);
  }
  sheet(m,x,z+1.847,4.36,y-.14,y+.655,white,upper?9:8);
}

// Retain both lanes of w588207197. Fit the two pavements to heights
// from the near road worker, preserving the arrivals passage below.
function ramp(x){
  const y=[3.838,4.367,4.849,5.269,5.61,5.861,6.012,6.061,6.008,5.857,5.617,5.297,4.913];
  const u=(x+32)/8,i=Math.min(y.length-2,Math.floor(u));
  return y[i]+(y[i+1]-y[i])*(u-i);
}
function entrance(m){
  const centre=x=>52.95+x*.0037;
  for(const [x,z] of [[-27.66,41.34],[-5.86,48],[36.75,48],[60.17,41.78]]){
    entry(m,x,z,0,false);
    entry(m,x,z,ramp(x)+.13,true);
  }
  const apron=(a,b,s,inner)=>{
    const n=Math.ceil((b-a)/2.61),width=(b-a)/n;
    const edge=x=>centre(x)+s*3.365;
    const outer=x=>s>0?centre(x)+5.16:inner;
    function end(x){
      const z=edge(x),v=outer(x),t=ramp(x)+.12;
      return [[x,t,z],[x,t,v],[x,t-.884,v],[x,t-.884,z]];
    }
    const l=end(a),r=end(b);
    m.face(...l,steel);m.face(...r,steel);
    for(let i=0;i<n;i++){
      const u=a+i*width,v=u+width,x=(u+v)/2;
      const first=end(u),last=end(v),top=ramp(x)+.12;
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        m.face(first[j],last[j],last[k],first[k],j===0?silver:j===2?steel:alloy);
      }
      m.loft(x,(edge(x)+outer(x))/2,width+.009,Math.abs(edge(x)-outer(x)),top,top-.884);
      if(s<0||!m.near)continue;
      const post=(x,h)=>[x,ramp(x)+h,outer(x)-.076];
      m.beam(post(u,.056),post(u,1.293),.103,steel);
      if(i===n-1)m.beam(post(v,.056),post(v,1.293),.103,steel);
      for(const h of [.59,.928,1.277])m.beam(post(u,h),post(v,h),.084,h>1?white:alloy);
      if(i%3===1){
        const z=outer(x)-.57;
        m.box(x,z,1.39,.31,top-1.033,top-.872,steel);
        m.box(x,z,1.22,.239,top-1.071,top-1.022,white);
      }
    }
  };
  apron(-32,-17.15,-1,41.32);
  apron(-17.15,47.67,-1,47.91);
  apron(47.67,64,-1,41.74);
  apron(-32,64,1);
  for(const x of [-29.26,-12.81,1.83,23.57,44.73,59.33]){
    pier(m,x,centre(x)+4.233,.698,ramp(x)-.633);
    pier(m,x,centre(x)-4.193,.564,ramp(x)-.653);
  }
}
// A parked twinjet. Dimensions are rounded visual estimates. Local +Z
// faces the concourse. Set the first port door beside the middle bellows.
const red=0xb63030,navy=0x253750,skin=0xf1f0e9;
function fuselage(m){
  // Nose, windscreen, cylindrical cabin and upswept tail stations.
  const sections=[
    [23.02,3.83,.09,.08],[22.9,3.83,.53,.43],[22.55,3.87,1,.83],
    [21.83,3.94,1.37,1.16],[21.03,4.11,1.66,1.44],
    [20.33,4.3,1.86,1.81],[19.27,4.32,2.02,2.01],
    [17.97,4.32,2.06,2.08],[14.98,4.32,2.06,2.08],[11.3,4.32,2.06,2.08],
    [7.62,4.32,2.06,2.08],[3.94,4.32,2.06,2.08],[.26,4.32,2.06,2.08],
    [-3.42,4.32,2.06,2.08],[-7.1,4.32,2.06,2.08],[-10.78,4.32,2.06,2.08],
    [-14.46,4.36,2.04,2.04],[-16.95,4.64,1.79,1.71],
    [-19.2,4.93,1.28,1.21],[-21.13,5.15,.77,.75],[-23.12,5.38,.23,.21]
  ];
  const ticks=m.near?[-1,-.948,-.81,-.57,-.31,-.11,.017,.466,.69,.871,.964,1]
    :[-1,-.72,-.31,.017,.466,.82,1];
  function pt(i,j,s){
    const [z,h,r,w]=sections[i],t=ticks[j];
    // Narrow the brow and sweep the glazing round the nose. The two
    // halves meet exactly on the centre seam of the radome.
    if(i<5&&t>=.017){
      const a=[0,.728,1.217,1.545,1.713][i],u=[22.66,22.53,22.03,21.26,20.84][i];
      if(t===.017)return [s*a,4.333+i*.005,u];
      const k=(t-.466)/.534;
      return [s*a*.847*Math.sqrt(1-k*k),5.136+k*(.572+.079*i),u-.632+.09*i-k*(.785-.118*i)];
    }
    return [i===0?0:s*r*Math.sqrt(1-t*t),h+w*t,z];
  }
  for(const s of sides)for(let j=1;j<ticks.length;j++){
    for(let i=1;i<sections.length;i++){
      const band=ticks[j]===.466 && i<19;
      const cockpit=band && i<=4;
      const cabin=band && i>=8 && i<=16;
      const color=cockpit?0x294457:band?red:ticks[j]<=-.31?0xb5bdc1:skin;
      const tex=(!cabin||!m.near)?0:i===8||i===16?11:10;
      m.face(pt(i-1,j-1,s),pt(i,j-1,s),pt(i,j,s),pt(i-1,j,s),tex?0xffffff:color,tex);
    }
  }
  {
    const i=sections.length-1;
    const [z,y]=sections[i];
    for(let j=1;j<ticks.length;j++)
      for(const s of sides)m.tri([0,y,z],pt(i,j-1,s),pt(i,j,s),i?steel:skin);
  }
  m.rect(0,.34,4.06,32.62,6.36,2.24);
  m.rect(0,18.79,3.42,4.73,6.06,2.53);
  m.rect(0,-19.33,2.42,5.94,6.13,3.55);
  if(!m.near)return;
  const j=ticks.indexOf(.466);
  for(const s of sides){
    for(let i=s<0?0:1;i<=4;i++){
      if(i!==3)m.beam(pt(i,j-1,s),pt(i,j,s),.084,red);
    }
    for(let i=1;i<=4;i++){
      for(const t of [j-1,j])m.beam(pt(i-1,t,s),pt(i,t,s),.112,red);
    }
  }
  // Doors follow the curvature of the pressurised shell.
  for(const s of sides){
    for(const z of [16.475,-12.62]){
      const frame=(u,t)=>[s*2.097*Math.sqrt(1-t*t),4.32+2.08*t,z+u];
      for(const u of [-.51,.51]){
        let p=frame(u,-.315);
        for(const t of [-.12,.015,.472,.618]){
          const q=frame(u,t);
          m.beam(p,q,.037,steel);
          p=q;
        }
      }
      for(const t of [-.315,.618])m.beam(frame(-.51,t),frame(.51,t),.036,steel);
    }
  }
}

function wings(m){
  // Sections are span, underside height, leading and trailing edge, depth.
  // Three points wrap around the nose of each aerofoil.
  const foil=(s,root,tip)=>{
    const chord=([x,y,z,t,h])=>[[x*s,y,z],[x*s,y+.9*h,z*.84+t*.16],
      [x*s,y+.84*h,z*.61+t*.39],[x*s,y+h*.17,t],[x*s,y-.11*h,z*.64+t*.36]];
    const l=chord(root),r=chord(tip);
    for(let i=0;i<5;i++){
      const j=(i+1)%5;
      m.face(l[i],l[j],r[j],r[i],i===0?alloy:i===2?0xd8dddb:0xabb5bd);
    }
    for(let j=1;j<4;j++)m.tri(r[0],r[j],r[j+1],silver);
    m.block([[s*root[0],root[2]],[s*tip[0],tip[2]],[s*tip[0],tip[3]],[s*root[0],root[3]]],
      tip[1]+root[4],root[1]-.12);
    if(m.near){
      for(const u of [.34,.72,.87]){
        const p=mix(l[2],l[3],u),q=mix(r[2],r[3],u);
        m.beam([p[0],p[1]+.021,p[2]],[q[0],q[1]+.021,q[2]],.035,0x8c989c);
      }
    }
  };
  for(const s of sides){
    const elbow=[6.93,3.28,2.31,-3.86,.64];
    foil(s,[1.57,3.03,6.3,-3.96,1.04],elbow);
    foil(s,elbow,[20.84,4.78,-4.27,-6.09,.17]);
    foil(s,[.19,5.52,-14.37,-19.53,.48],[7.23,6.11,-18.84,-20.32,.139]);
    m.face([s*20.84,4.81,-4.28],[s*20.84,4.81,-6.11],
      [s*21.05,6.82,-6.54],[s*21.05,6.82,-5.72],skin);
    m.face([s*21.05,6.82,-5.72],[s*21.05,6.82,-6.54],
      [s*21.08,7.02,-6.58],[s*21.08,7.02,-5.84],red);
    const fin=(t,front)=>[s*(.29-.185*t),5.86+7.79*t,(front?-11.3:-20.4)-(front?8.3:2.84)*t];
    m.face(fin(0,false),fin(0,true),fin(1,true),fin(1,false),skin,12);
    if(s>0)for(const edge of [false,true]){
      const l=fin(0,edge),r=fin(1,edge);
      m.face(l,r,[-r[0],r[1],r[2]],[-l[0],l[1],l[2]],silver);
    }
  }
  m.face([-.11,13.65,-19.6],[.11,13.65,-19.6],[.11,13.65,-23.24],[-.11,13.65,-23.24],silver);
}

function nacelle(m,x){
  const n=m.near?18:9,h=1.67;
  const point=(i,z,r)=>[x+r*cos(i*TAU/n),h+r*sin(i*TAU/n),z];
  function band(z,r,v,s,c){
    for(let i=0;i<n;i++)m.face(point(i,z,r),point(i+1,z,r),point(i+1,v,s),point(i,v,s),c);
  }
  band(4.26,0,4.26,.97,0x192329);
  band(4.26,.97,4.933,1.011,steel);
  band(4.933,1.011,4.86,1.14,alloy);
  band(4.86,1.14,4.57,1.25,silver);
  band(4.57,1.25,2.87,1.274,skin);
  band(2.87,1.274,1.37,1.143,0xdaddd8);
  band(1.37,1.143,.32,.912,alloy);
  band(.32,.912,-.93,.632,steel);
  band(-.93,.632,-.93,0,0x252d30);
  m.rect(x,2.1,2.45,5.94,h+1.26,h-1.26);
  m.box(x,1.47,.43,3.47,2.53,3.73,alloy);
  if(!m.near)return;
  for(let i=0;i<n;i++)
    m.face(point(i,4.456,.189),point(i+1,4.456,.189),
      point(i+2.51,4.271,.959),point(i+2,4.271,.959),0x56626a);
  band(4.456,.19,4.63,.07,silver);
  band(4.63,.07,4.63,0,steel);
}

function undercarriage(m){
  for(const [x,z,r] of [[0,16.61,.431],[-3.99,-1.78,.598],[3.99,-1.78,.598]]){
    m.box(x,z,.31,.36,r,x?3.26:2.57,steel);
    m.rect(x,z,x?1.77:.98,x?2.61:.98,x?3.26:2.57);
    for(const d of x?[-.72,.72]:[0]){
      for(const s of sides){
        const u=x+s*(x?.492:.297),a=z+d,n=m.near?12:8;
        const pt=(i,dx,k=1)=>[u+dx*s,r-.016+r*k*sin(i*TAU/n),a+r*k*cos(i*TAU/n)];
        for(let i=0;i<n;i++){
          m.face(pt(i,-.18),pt(i+1,-.18),pt(i+1,.18),pt(i,.18),0x252a2f);
          for(const j of sides){
            if(j===1&&m.near){
              m.face(pt(i,.18,.531),pt(i+1,.18,.531),pt(i+1,.18),pt(i,.18),0x2e333a);
              m.tri(pt(i,.18,.531),pt(i+1,.18,.531),pt(0,.224,0),alloy);
            }else m.tri(pt(i,j*.18),pt(i+1,j*.18),pt(0,j*.18,0),0x2b3033);
          }
        }
      }
    }
    if(m.near){
      m.beam([x,r+.19,z],[x,x?2.97:2.57,z+1.07],.119,alloy);
      m.box(x,z,.398,.574,1.03,1.42,silver);
      contact(m,x,z,x?.993:.603,x?1.342:.467);
    }
  }
}

function airliner(m){
  m.frame(-4.63,-96.45,0,()=>{
    fuselage(m);
    wings(m);
    undercarriage(m);
    for(const x of [-6.87,6.87])nacelle(m,x);
  });
}

// A flat stand under the passenger bridges. The apron lip is low enough
// for the player to step on from the fitted pavement at the perimeter.
function contact(m,x,z,w,d){
  const n=10;
  const p=(i,r)=>[x+w*r*cos(i*TAU/n),.016,z+d*r*sin(i*TAU/n)];
  for(let i=0;i<n;i++){
    m.face(p(i,.64),p(i,1),p(i+1,1),p(i+1,.64),0x787675);
    m.tri(p(i,.64),p(i+1,.64),p(0,0),0x585955);
  }
}

function apron(m){
  m.box(16,-87,153,78,-.49,0,0xa8a9a3,0,1,1,0xb7b6af);
  m.tread(16,-87,153,78,0);
  if(!m.near)return;
  function stripe(x,z,w,d,c=0xe5e3d5,h=.021){
    const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
    m.face([l,h,a],[l,h,b],[r,h,b],[r,h,a],c);
  }
  for(let i=1;i<26;i++)stripe(-60.5+153*i/26,-87,.037,78,0x989991,.009);
  for(let j=1;j<13;j++)stripe(16,-48-j*6,153,.036,0x9c9c96,.011);
  for(const x of [-54.49,-4.63,45.43]){
    stripe(x,-103.14,.243,45.52,0xd6a649);
    for(const s of sides)stripe(x+s*.203,-103.14,.045,45.52,steel);
    stripe(x,-79.81,3.17,.235);
    for(const z of [-83.11,-85.92,-88.74])stripe(x,z,2.58,.14,white,.027);
  }
  for(const z of [-57.67,-62.83])stripe(16,z,152,.138);
  for(let i=0;i<28;i++)stripe(-58+i*5.51,-60.19,2.37,.123);
  for(const x of [-34.96,10.2,58.24]){
    stripe(x,-72.88,7.7,.183);
    stripe(x,-85.77,7.7,.169);
    for(const s of sides)stripe(x+s*3.76,-79.32,.17,12.76);
    for(let i=0;i<9;i++)m.frame(x+2.96,-73.55-i*1.43,-.55,
      ()=>stripe(0,0,1.52,.21,0xa74b39));
  }
}

function tyre(m,x,z,r,w){
  const at=(i,s,k=1)=>[x+s*w/2,r*(1+k*sin(i*TAU/8))-.013,z+r*k*cos(i*TAU/8)];
  for(let i=0;i<8;i++){
    m.face(at(i,-1),at(i,1),at(i+1,1),at(i+1,-1),0x282d33);
    for(const s of sides){
      m.face(at(i,s),at(i+1,s),at(i+1,s,.53),at(i,s,.53),0x333b42);
      m.tri(at(i,s,.53),at(i+1,s,.53),at(0,s*1.07,0),alloy);
    }
  }
}
// The loading crew has left two linked carts beside the aircraft.
// The tractor faces +Z and its narrow drawbars line up with both carts.
function cases(m,z,i){
  const frame=0x7c8c92;
  m.box(0,z,1.84,2.84,.309,.537,alloy);
  m.rect(0,z,1.88,2.88,1.7);
  if(!m.near){
    m.box(0,z,1.63,2.54,.537,1.55,steel);
    return;
  }
  contact(m,0,z,.916,1.559);
  for(const s of sides){
    for(const t of sides){
      tyre(m,s*.788,z+t*.966,.231,.164);
      m.box(s*.865,z+t*1.355,.078,.083,.513,1.86,frame);
    }
    for(const h of [.958,1.293,1.754])
      m.box(0,z+s*1.355,1.8,.068,h,h+.067,frame);
    m.box(s*.891,z,.067,2.726,.567,.678,steel);
    m.beam([s*.53,.382,z+1.37],[0,.327,z+2.399],.083,frame);
  }
  const bags=[0x595443,0xa38b66,0x59483a,0x535c6f,0x894a37,0x3e5050];
  for(let j=0;j<3;j++)for(const s of sides){
    const x=.388*s,a=z+(j-1)*.815;
    const h=1.157+(.077*(2+j+i*s))%.42;
    m.box(x,a,.729,.748,.533,h,bags[(j*2+i+(s===1?1:0))%bags.length]);
    m.box(x,a,.163,.756,h-.166,h-.101,0xcdc6ac);
    for(const u of sides)m.box(x+u*.208,a,.053,.76,h-.119,h+.015,0x363c40);
    m.box(x,a,.26,.081,h,h+.081,shadow);
  }
  m.box(0,z,1.77,2.77,1.861,1.924,silver);
}

function tractor(m){
  const body=0xd4a338;
  m.rect(0,0,1.92,3.393,1.813);
  m.box(0,0,1.84,3.18,.321,.864,body);
  m.box(0,.908,1.771,1.26,.846,1.021,white);
  m.box(0,-.228,1.688,1.269,.836,1.873,shadow);
  m.box(0,-.228,1.863,1.481,1.859,1.968,white);
  if(!m.near)return;
  contact(m,0,0,1.091,1.888);
  for(const s of sides){
    const x=.848*s;
    for(const t of sides){
      tyre(m,x,t*1.082,.352,.246);
      m.box(x,-.228+t*.591,.085,.081,.804,1.877,white);
    }
    m.box(x,-.234,.073,.061,.863,1.87,silver);
    m.box(x*.799,1.618,.29,.081,.613,.78,white);
    m.box(x*.892,-1.614,.224,.061,.617,.77,red);
    m.box(0,s*1.619,1.715,.175,.336,.51,steel);
  }
  for(let i=0;i<5;i++)m.box(0,1.605,.804,.075,.564+i*.052,.591+i*.052,steel);
  m.disc(-.66,-.582,.106,1.967,2.137,0xe68732,9);
}

function luggage(m){
  m.frame(-14.33,-76.33,-.674,()=>{
    tractor(m);
    cases(m,-4.018,0);
    cases(m,-7.795,1);
  });
}
function standSigns(m){
  if(!m.near)return;
  // Viewed from the stand, the back wall runs from right to left.
  m.frame(17.78,-48.01,PI,()=>{
    for(const s of sides){
      sheet(m,s*55.33,6.48,14.03,15.84,18.01,white,14);
      m.box(s*55.33,6.22,14.18,.41,15.81,18.06,steel);
    }
    for(const [x,k] of [[-46.2,3],[0,2],[46.4,1]]){
      m.box(x,2.24,6.81,4.5,5.67,6.28,alloy);
      sheet(m,x,4.53,1.56,5.48,6.52,white,4+k);
    }
  });
}

export function sunan(m){
  terminal(m);
  boarding(m);
  entrance(m);
  airliner(m);
  apron(m);
  luggage(m);
  standSigns(m);
}
