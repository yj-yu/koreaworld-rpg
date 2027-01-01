// Chongsan-ri. Both halls face local +Z. Mapped outlines are in
// heritage.json. The public photograph supplies the front elevation.
// Heights, the roof behind the cornice and the garden levels are estimates.
import { cypress } from './farm-trees.mjs';
import { PI, cos, sin, tint } from './model-kit.mjs';

const limestone=0xece8df, chalk=0xf9f6f2, stone=0xc1b9ac, grey=0xa8a7a4;
const brass=0xc6a271, teal=0x4f8e8a, greyGreen=0x99aba5, dark=0x4e4e4d;
const both=[-1,1], white=0xffffff;
const doors=1.98, landing=.86;
function panel(m,x,z,w,b,t,c,tex=0){
  const l=x-w/2,r=x+w/2;
  m.face([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,tex);
}
function windowBay(m,x,z,w,y,annex=false){
  const b=y+(annex?.96:1.02), t=y+(annex?2.53:3.08),u=t+(annex?.24:.28);
  panel(m,x,z,w,b,t,white,annex?2:1);
  panel(m,x,z,w,u,u+(annex?.70:.84),white,3);
  if(!m.near)return;
  m.box(x,z+.10,w+.78,.28,b-.23,b,limestone);
  m.box(x,z+.12,w+.28,.35,b-.10,b+.02,chalk);
  m.box(x,z+.10,w+.70,.29,t,u,limestone);
  for(const side of both)m.box(x+side*(w/2+.12),z+.08,.24,.20,b,u+(annex?.70:.84),limestone);
  if(!annex)m.box(x,z+.04,.10,.12,b,t,0xc3ccca);
}
function doorsAt(m,x,z,w,y,centre,annex=false){
  const t=y+(annex?2.53:3.08),u=t+(annex?.24:.28), top=u+(annex?.70:.84);
  panel(m,x,z,w,y,t,white,4);
  if(!m.near||!centre)panel(m,x,z+.02,centre?w+.52:w,u,top,white,centre?(annex?11:5):3);
  if(!m.near)return;
  // Brass-tipped red handles stand clear of the two dark hardwood leaves.
  for(const side of both){
    m.box(x+side*(w/2+.11),z+.11,.22,.29,y,t,limestone);
    m.box(x+side*(w/2-.03),z+.04,.075,.10,y,t,0x572c1a);
    const px=x+side*.082;
    m.disc(px,z+.12,.035,y+.92,y+1.68,brass,6);
    m.disc(px,z+.12,.044,y+1.05,y+1.55,0x85281d,6);
    for(const h of [.94,1.65])m.box(px,z+.06,.06,.14,y+h,y+h+.06,brass);
  }
  m.box(x,z+.13,w+.94,.35,t,u,limestone);
  if(centre)m.box(x,z+.05,w+.62,.20,u-.04,top+.04,0x593422);
  if(centre)panel(m,x,z+.17,w+.5,u,top,white,annex?11:5);
}
function pier(m,x,z,y,h,w,split=true){
  if(!m.near)return panel(m,x,z+.22,w,y,h,chalk);
  const edge=split?(w-.12)/2:w;
  if(split){
    for(const s of both)m.box(x+s*(edge/2+.06),z+.24,edge,.55,y,h-.62,chalk);
    panel(m,x,z+.25,.15,y,h-.65,0xafa494);
  }else m.box(x,z+.23,w,.5,y,h-.62,chalk);
  m.box(x,z+.34,.37,.32,h-.64,h-.12,limestone);
  panel(m,x,z+.52,.34,h-.62,h-.14,white,8);
}
function front(m) {
  const z=26.14,y=doors;
  m.box(0,-.20,42.12,52.6,-.5,8.47,limestone);
  m.rect(0,-.20,42.12,52.6,9.24);
  // Three entrance bays. The central plaque replaces the blue transom.
  for(const k of [-1,0,1]){
    const x=3.42*k;
    doorsAt(m,x,z,2.10,y,!k);
    panel(m,x,z,2.32,6.52,7.46,white,7);
  }
  m.box(0,z+.06,41.9,.28,6.24,6.56,stone);
  for(const sign of both){
    const x=k=>sign*(6.72+k*3.48);
    pier(m,sign*1.71,z,y,7.62,.66,false);
    pier(m,sign*5.13,z,y,7.62,.65,false);
    pier(m,x(0),z,y,7.62,.86);
    // Two full-height reliefs border the three pairs of doors.
    panel(m,sign*5.87,z+.05,.87,y+1.04,6.25,white,6);
    panel(m,sign*5.87,z+.06,.9,6.57,7.45,white,8);
    for(let k=0;k<4;k++){
      const a=x(k+.5);
      pier(m,x(k+1),z,y,7.62,.84);
      windowBay(m,a,z,1.94,y);
      panel(m,a,z,1.85,6.62,7.4,white,9);
    }
    if(m.near){
      m.box(sign*5.87,z+.12,.87,.28,y+.83,y+1.02,limestone);
      m.box(sign*5.87,z+.18,.87,.43,6.24,6.56,chalk);
    }
  }
  // Deep shadow under a stepped limestone cornice. The central cap
  // is set back behind the long blue-green drip edge.
  m.box(0,0,43.08,54.14,7.60,7.84,stone);
  m.box(0,0,44.34,54.98,7.84,8.06,chalk);
  m.box(0,0,44.12,54.88,8.06,8.72,limestone);
  m.box(0,0,44.24,55.02,8.70,8.78,teal);
  m.box(0,0,42.99,53.84,8.76,8.83,greyGreen);
  for(const s of both){
    m.box(s*18.72,26.89,7.12,1.28,8.70,8.91,limestone);
    m.box(s*18.72,26.9,7.22,1.36,8.90,8.98,teal);
  }
  m.box(0,10.34,13.06,26.46,8.78,9.55,0x839a9c);
  m.box(0,10.34,14.18,27.54,9.47,10.05,0xb3c1c9);
  m.box(0,10.34,14.36,27.78,10.04,10.22,teal);
  if(m.near){
    m.box(0,10.34,13.88,27.22,10.20,10.25,0x91a8ad);
    m.box(0,0,41.9,52.56,8.81,8.87,0x9dadad);
    for(const s of both)for(let i=0;i<5;i++){
      const x=s*(8.03+2.65*i);
      m.box(x,0,.085,52.56,8.84,8.94,0x778d91);
    }
  }
}

// Side and rear openings are estimates. Protect the service road which
// passes the north-west corner of the main hall.
function returns(m,x,z,w,d,y,t,small) {
  for(const s of both)m.frame(x+s*(w/2+.02),z,-s*PI/2,()=>{
    const n=small?5:11;
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*d/(n+1);
      if(i%4!==1)panel(m,u,.03,small?1.68:2.14,y+1.24,y+(small?2.96:3.81),white,2);
      if(m.near)m.box(u+d/(2*n+2),.03,.34,.16,y,t,limestone);
    }
    m.box(0,0,d,.34,y-.32,y,stone);
    m.box(0,.02,d,.21,t-.45,t,stone);
  });
  m.frame(x,z-d/2-.02,PI,()=>{
    const n=small?2:4;
    for(let i=-n;i<=n;i++){
      if(!i)panel(m,0,.05,2.24,y,t-1.36,white,4);
      else panel(m,i*4.22,.05,small?1.8:2.32,y+1.09,y+(small?2.9:3.66),white,2);
    }
    m.box(0,0,w,.2,y-.31,y,stone);
    if(m.near){
      m.box(0,.56,4.06,1.34,t-1.34,t-1.23,teal);
      for(let i=0;i<6;i++)m.box(0,.18+i*.33,2.74,.35,-.68,y-i*.17,grey);
    }
  });
}
function annex(m) {
  const x=-38.20,z=7.78,y=1.65;
  m.box(x,z,26.44,26.02,-.5,6.22,limestone);
  m.rect(x,z,26.44,26.02,6.58);
  returns(m,x,z,26.44,26.02,y,5.97,true);
  m.frame(x,20.83,0,()=>{
    for(let k=-3;k<=3;k++){
      const px=k*3.61;
      if(Math.abs(k)<2)doorsAt(m,px,0,2.44,y,!k,true);
      else windowBay(m,px,0,2.45,y,true);
    }
    for(let k=-3.5;k<=3.5;k++)m.box(k*3.61,.13,.43,.44,y,6.11,chalk);
    m.box(0,.13,25.84,.38,5.31,5.45,stone);
    m.box(0,.72,13.2,1.58,.2,y,grey);
    m.tread(0,.72,13.2,1.58,y);
    flight(m,0,1.48,12.22,5,.36,y,.92);
  });
  m.box(x,z,27.36,27.34,5.97,6.11,stone);
  m.box(x,z,28.18,27.98,6.11,6.47,chalk);
  m.box(x,z,28.23,28.02,6.47,6.58,teal);
  if(m.near){
    m.box(x,z,27.54,27.42,6.57,6.64,greyGreen);
    for(let k=-5;k<=5;k++)m.box(x+k*2.54,z,.09,27.36,6.62,6.71,0x728a88);
  }
}
// Use smooth exterior bands for the treads, wider paving slabs in
// the forecourt. The expansion joints are painted into each slab.
function step(m,x,z,w,d,y,c=grey){
  if(!m.near)return m.box(x,z,w,d,-.72,y,c);
  const lo=-.72,a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  const pts=[[a,r],[b,r],[b,l],[a,l]];
  for(let i=0;i<4;i++){
    const [x,z]=pts[i],[u,v]=pts[(i+1)%4];
    m.face([x,lo,z],[u,lo,v],[u,y,v],[x,y,z],d<.6?0x919495:stone);
  }
  const n=Math.max(1,Math.round(w/(d<.6?2.96:3.5))), q=Math.max(1,Math.round(d/3.36));
  for(let i=0;i<n;i++)for(let k=0;k<q;k++){
    const x0=a+w*i/n,x1=a+w*(i+1)/n,z0=l+d*k/q,z1=l+d*(k+1)/q;
    const tone=tint(c,1.047+.021*sin(i*13.18+k*31.1+z));
    m.face([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],tone,d<.6?14:13);
  }
  m.tread(x,z,w,d,y);
}
function flight(m,x,z,w,count,run,top,foot){
  const end=z+count*run;
  if(m.near){
    for(let i=0;i<count;i++){
      const y=top-(top-foot)*(i+1)/(count+1);
      step(m,x,z+(i+.5)*run,w,run+.016,y,tint(grey,1.03-.025*(i%2)));
      m.box(x,z+(i+1)*run,w,.058,y-.036,y+.002,0xbfc0bd);
    }
  }else m.face([x-w/2,foot,end],[x+w/2,foot,end],[x+w/2,top,z],[x-w/2,top,z],grey);
  for(const s of both){
    const px=x+s*(w/2+.35);
    m.beam([px,top-.08,z-.12],[px,foot-.08,end+.08],.68,limestone);
    m.box(px,z+.39,.56,.78,foot,top,stone);
    m.rect(px,(z+end)/2,.68,end-z,top+.23);
  }
}

// The central stairs meet the approach between the mapped grass plots.
// Split the lower paving to follow the shallow descent to the footpath.
function yard(m){
  step(m,0,28.41,46.23,4.26,doors,stone);
  flight(m,0,30.54,15.34,7,.365,doors,landing);
  for(const s of both){
    const u=15.81*s;
    m.box(u,30.54,14.6,.28,.05,1.71,stone);
    m.box(u,30.48,14.64,.53,1.59,1.99,limestone);
    m.box(u,30.37,14.6,.39,2.41,2.66,limestone);
    m.rect(u,30.38,14.6,.54,2.66);
    if(m.near)for(let j=0;j<=8;j++)m.box(s*(8.78+j*1.76),30.37,.48,.37,1.97,2.43,stone);
    m.box(s*22.92,28.74,.41,3.55,2.4,2.66,limestone);
    m.rect(s*22.92,28.74,.41,3.55,2.66);
    if(m.near){
      for(let j=0;j<3;j++)m.box(s*22.92,27.08+j*1.57,.41,.5,1.97,2.41,stone);
      for(let j=0;j<=13;j++)panel(m,s*(8.9+j*1.04),30.84,.03,.86,1.95,0x978d7e);
    }
  }
  // The upper flight covers the central part of the plinth.
  step(m,0,34.49,47.8,7.92,landing,0xbdb8ae);
  flight(m,0,38.45,18.14,4,.43,landing,.16);
  for(let i=0;i<5;i++){
    const y=.16-i*.04;
    step(m,0,41.83+3.34*i,18.26,3.36,y,0xbeb9af);
  }
  // The flags continue over the unpaved gap in the path tile. Stay
  // below the grass kerbs and taper into the western crown of the road.
  for(const [x,w,y] of [[-21,6,.48],[-15,6,.32],[-9,6,.16],[-3,6,.01],
    [3,6,-.06],[9,6,-.08],[15,6,-.09],[21,6,-.10]]){
    step(m,x,61.96,w,10.24,y,0xbcb6ab);
  }
  // A separate flight serves the smaller building to the west.
  // The paving climbs towards the west edge of the grass plot.
  for(const [z,d,left,right] of [[27.25,6.36,-51.75,-24.61],[34.49,8.11,-49.03,-23.85]]){
    for(const [x,u,y] of [[left,-45.2,1.19],[-45.2,-40.57,1.05],[-40.57,right,.92]]){
      step(m,(x+u)/2,z,u-x,d,y,0xbeb8af);
    }
  }
  step(m,-24.37,27.45,2.45,6.2,.90,0xbeb8af);
}
// A small folded flag on the mast in the photograph. Keep one static
// silhouette and shade it with the building's existing material.
function pennant(m,x,z){
  const n=m.near?9:4;
  const at=(t,k)=>[x-2.36*t,13.14-1.18*k-.48*t*t+.04*sin(8*t),z+.16*sin(t*9+k*.52)];
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    m.face(at(a,1),at(b,1),at(b,0),at(a,0),white,12,[[a,0],[b,0],[b,1],[a,1]]);
  }
}
function verge(m,edge,y){
  const next=(i)=>edge[(i+1)%edge.length];
  const centre=edge.reduce(([u,v],[x,z])=>[u+x/edge.length,v+z/edge.length],[0,0]);
  const up=([x,z],h)=>[x,y+h,z];
  m.turf(()=>{
    for(let i=0;i<edge.length;i++){
      const a=edge[i],b=next(i),c=up(centre,.045);
      const uv=([x,z])=>[.5+(x-centre[0])/22,.5+(z-centre[1])/24];
      m.tri(up(a,0),up(b,0),c,0x91a957,15,[uv(a),uv(b),[.5,.5]]);
      m.face(up(a,-.64),up(b,-.64),up(b,0),up(a,0),0x617441);
    }
  });
  if(m.near)for(let i=0;i<edge.length;i++)m.beam(up(edge[i],-.025),up(next(i),-.025),.16,limestone);
}
function shrub(m,x,z,y,r,seed){
  const n=m.near?10:5;
  const point=(i,w,h)=>{
    const a=i*2*PI/n;
    const l=w*r*(1+.17*sin(28*i+seed*8.6));
    return [x+l*cos(a),y+h+.10*sin(i*9+seed),z+l*sin(a)];
  };
  if(m.near)m.disc(x,z,.12,.74,y+.76,0x65503b,5);
  const count=m.near?3:1;
  for(let k=0;k<count;k++){
    const width=1-.15*k;
    const b=.29+k*.40;
    const c=[0x293e2b,0x365036,0x476141][k];
    for(let j=0;j<n;j++){
      const t=point(j,width,b),u=point((j+1)%n,width,b);
      m.face(t,u,point((j+1)%n,.4*width,b+.76),point(j,.4*width,b+.76),tint(c,1+.14*cos(seed+j)));
      m.tri(point(j,.4*width,b+.76),point((j+1)%n,.4*width,b+.76),
        [x,y+b+1,z],tint(c,1.12));
    }
  }
}
// The neighbouring trees behind the low wing are evergreen in the
// reference. Only the visible crown line constrains their placement.
function garden(m){
  cypress(m,-23.01,14.75,10.84,.18);
  cypress(m,-22.92,10.38,11.76,1.18);
  cypress(m,-30.96,-7.86,13.07,.6);
  cypress(m,-34.85,-8.06,12.32,1.33);
  const x=-44.38,z=29.1;
  m.box(x,z,1.12,1.16,.9,1.15,stone);
  m.disc(x,z,.082,1.14,13.36,0x5c706f,7);
  m.rect(x,z,1.1,1.1,1.24);
  pennant(m,x,z);
  if(m.near){
    m.disc(x,z,.12,13.32,13.5,brass,7);
    m.disc(x,z,.19,1.14,1.46,0x466462,7);
    m.beam([x-.08,1.47,z+.06],[x-.10,13.1,z+.08],.028,stone);
  }
  for(const [u,v,r] of [[-31.92,26.83,1.25],[-30,26.52,1.56],[-27.89,26.46,1.38]]){
    shrub(m,u,v,.9,r,u);
    if(m.near)shrub(m,u-.52,v+1.02,.86,.91,v);
  }
  m.rect(-30,27.02,6.38,2.57,2.81);
  verge(m,[[-20.78,55.32],[-9.32,55.32],[-9.29,39.41],[-16.13,39.41],
    [-17.78,39.84],[-19.25,40.70],[-20.23,42.06],[-20.78,43.54]],.40);
  verge(m,[[10.75,54.29],[19.86,54.29],[19.8,42.26],[19.17,40.99],
    [17.34,39.94],[10.79,39.94]],.19);
  // Trim the long beds to the top of the terrace, between railing posts.
  verge(m,[[7.64,29.97],[21.91,29.97],[21.91,27.46],[7.64,27.46]],2.09);
  verge(m,[[-21.91,29.97],[-7.64,29.97],[-7.64,27.46],[-21.91,27.46]],2.09);
}
export function chongsan(m){
  front(m);
  returns(m,0,-.20,42.12,52.60,doors,7.61,false);
  annex(m);
  yard(m);
  garden(m);
}
