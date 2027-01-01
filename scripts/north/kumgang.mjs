// The Inner Kumgang hermitage and hillside monastery, and the restored
// outer complex. The Korean Academy articles give the measured stonework
// and the projecting copper support. Roof sections and grades are estimated.
import { PI, TAU, TEX, abs, add, cos, diff, hypot, max, min, mix, round, scale, sin, tint } from './model-kit.mjs';
import { burnish } from './bronze.mjs';
import { templeCraft } from './temples.mjs';

const { at, roof, hall, stair, post, brackets, panel, plinth, gardenPine, quarters, altar } = templeCraft;
const pair=[-1,1], compass=[0,90,180,270];
const red=0x963d2d, lacquer=0x732e27, brown=0x674237, green=0x32574b, jade=0x537566, pine=0x618778;
const slate=0x414955, charcoal=0x373a3d, ivory=0xe5d9ba, granite=0xb5ab96, stone=0xc2b6a1;
const up=(p,h)=>[p[0],p[1]+h,p[2]];
const polygon=(n,r)=>Array.from({length:n},(_,i)=>[r*cos(i*TAU/n),r*sin(i*TAU/n)]);

function patch(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const lotus=patch(121,4,128,32), ends=patch(121,41,128,20);
const lattice=patch(61.5,4,53,129), transom=patch(66,10,44,75);
const plaques={
  podok:patch(171,95,48,18), yaksa:patch(171,115,48,18),
  taeung:patch(219,95,32,38), manse:patch(67,140,58,34)
};
// Reuse just the unlettered portions of the adjacent valley tile.
const tiled=patch(3.5,5,93,93),single=patch(3.5,5,29,93),verge=patch(3.5,5,248,27);
const rafters=patch(87,78,78,44), blossom=patch(87,34,78,19);
const caps=patch(87,56,78,19), carving=patch(185,179,68,19);
function mineral(m,a,b,c,d,color,seed) {
  const u=6+11*(1+sin(seed)),v=136+13*(1+cos(seed*2.36));
  const uv=patch(u,v,63,83);
  m.face(a,b,c,d,tint(color,1.097),TEX.dorm,seed<0?[uv[1],uv[0],uv[3],uv[2]]:uv);
}
function slab(m,w,d,y,t,c,seed) {
  const a=w/2,b=d/2;
  const corners=[[-a,t,b],[a,t,b],[a,t,-b],[-a,t,-b]];
  for(let i=0;i<4;i++){
    const p=corners[i],q=corners[(i+1)%4];
    mineral(m,up(p,y-t),up(q,y-t),q,p,tint(c,.994+.03*sin(seed+i)),seed+i);
  }
  mineral(m,...corners,tint(c,1.044),-seed);
  if(y>0)m.face(...corners.map(p=>up(p,y-t)),tint(c,.74));
}

// Cheaper silhouettes for minor halls outside the approach radius. The
// distant door frames and lintels share the dimensions of the near hall.
function mountainHall(m,w,d,n,options) {
  if(m.near)return hall(m,w,d,n,options);
  const {base=0,width,steps,rise,shaft,cap,principal,gable,color}=options;
  const W=width??w*.75,D=d*(principal?.61:.68),y=base+steps*.18,head=y+shaft;
  m.box(0,0,W+1.8,min(D+2.6,d-.4),base-.56,y,granite);
  m.box(0,0,W,D,y,head,0xd8c8ab);
  m.box(0,0,W*1.116,D*1.11,head,head+cap+.18,green);
  for(const a of [0,180])at(m,0,0,a,()=>{
    const z=D/2+.047;
    const bar=(x,h,b,t,c)=>m.face([x-h,b,z],[x+h,b,z],[x+h,t,z],[x-h,t,z],c);
    for(let i=0;i<=n;i++){
      bar((i/n-.5)*W,principal?.274:.198,y,head,red);
      if(i<n&&!a)bar(((i+.5)/n-.5)*W,(W/n-.77)*.5,y+.226,head-.138,0x45524c);
    }
  });
  roof(m,w,d,head+cap,rise,{gable,color});
}

// The regular roof has the same folds and number of bays in either
// direction. Below it run painted flying rafters and a second eave beam.
function soffit(m,w,d,y,rise,fine,all=true) {
  if(!m.near)return;
  for(const a of all?compass:[0,180])at(m,0,0,a,()=>{
    const side=a%180!==0,dist=(side?w:d)/2,span=(side?d:w)/2;
    const count=fine?(side?8:12):side?4:6;
    const h=min(.27,rise*.1)+(fine?.2:0);
    const rim=s=>[s*span,y+rise*.22*s**4-h-.079,dist];
    const inner=s=>[s*span*.65,y-.736,dist*.65];
    for(let i=0;i<count;i++){
      const s=i*2/count-1,t=(i+1)*2/count-1;
      const p=rim(s),q=rim(t),u=inner(s),v=inner(t);
      m.face(u,v,q,p,ivory,TEX.dorm,rafters);
      const a=up(mix(u,p,.51),-.054),b=up(mix(v,q,.51),-.054);
      m.face(up(a,-.104),up(b,-.104),up(b,.057),up(a,.057),0xf8e3be,TEX.dorm,blossom);
      m.face(up(a,-.104),up(b,-.104),up(mix(v,q,.44),-.136),up(mix(u,p,.44),-.136),brown);
      for(let j=0;j<5;j++){
        const r=.1+j*.2,A=mix(u,v,r),B=mix(p,q,r);
        const w=span/count*.109,l=up(A,-.048),e=up(B,-.041);
        const skew=(pt,s)=>[pt[0]+s*w,pt[1],pt[2]];
        const f=skew(l,-1),g=skew(l,1),h=skew(e,1),k=skew(e,-1);
        m.face(f,g,h,k,0xcabb9e,TEX.dorm,patch(89,78,10,44));
        m.face(f,k,up(k,.078),up(f,.105),jade);
        m.face(g,h,up(h,.078),up(g,.105),green);
        m.face(k,h,up(h,.107),up(k,.107),ivory,TEX.arch,patch(122,42,18,18));
      }
      if(!i)m.beam(up(u,-.142),up(p,-.096),.201,brown,6);
    }
  });
}

function sign(m,id,z,y,w,h) {
  if(!m.near)return;
  m.box(0,z,w+.14,.16,y-.07,y+h+.07,0x803b29);
  const uv=plaques[id];
  if(uv)panel(m,0,z+.11,w,y,y+h,uv);
  else {
    // Use the three characters of the Panya plaque, read right to left.
    for(const [i,x,b] of [[-1,204,233],[0,222,233],[1,222,217]])
      panel(m,i*w/3,z+.11,w/3,y,y+h,patch(x,b,16,16));
  }
  for(const s of pair)m.box(s*(w/2+.031),z+.117,.132,.127,y-.04,y+h+.04,0xb17b42);
}

// A continuous lathed profile. Each pair of rings shares an edge, including
// the lips turned under a bell or the stone lantern's lotus seats.
function lathe(m,n,rows,angle=0) {
  const p=([h,r],i)=>[r*cos(i*TAU/n+angle),h,r*sin(i*TAU/n+angle)];
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const a=rows[j-1],b=rows[j];
    const color=typeof b[2]==='function'?b[2](i):b[2];
    m.face(p(a,i+1),p(a,i),p(b,i),p(b,i+1),color);
    if(j===rows.length-1)m.tri(p(b,i),p(b,i+1),[0,b[0],0],color);
  }
}
function tray(m,w,d,y,t,c) { m.box(0,0,w,d,y,t,c); }
// Broken shallow carving. A faceted boss and a tapering ribbon keep thin
// highlights legible after the 2 cm position quantisation.
function basRelief(m,x,y,z,scale=1) {
  const point=(u,v,h)=>[x+scale*u,y+v,z+h];
  function boss(u,v,w,h,depth,c,lean=0,n=8) {
    const p=i=>point(u+w*cos(i*TAU/n)+lean*sin(i*TAU/n),v+h*sin(i*TAU/n),depth);
    for(let i=0;i<n;i++)m.tri(p(i),p(i+1),point(u,v,depth+.034),i<n/2?c:tint(c,.917));
  }
  function band(path,depth,c) {
    const p=([u,v,w],s)=>point(u,v+w*s,depth+(s?.005:.029));
    for(let i=1;i<path.length;i++)for(const s of pair){
      const a=path[i-1],b=path[i];
      m.face(p(a,s),p(b,s),p(b,0),p(a,0),s>0?c:tint(c,.82));
    }
  }
  return {point,boss,band};
}

// Singye has eight armoured guardians above and faded flying figures below.
// The helmets, folds and individual gestures are interpretations of remnants.
function relief(m,x,y,z,i) {
  const sand=0xd5bd9a,shade=0xb29977,edge=0xe4cfa9,s=i%2?1:-1;
  const {point:p,boss,band}=basRelief(m,x,y,z,s);
  const tilt=.021*sin(i*2.7),pose=i%4;
  boss(0,.392,.194,.334,.026,shade,tilt,10);
  boss(tilt,.409,.128,.154,.068,sand,-tilt);
  for(const q of pair){
    boss(q*.078,.177,.111,.082,.077,sand,-q*.043);
    boss(q*.101,.469,.067,.066,.096,edge,-.022*q);
    m.beam(p(q*.095,.467,.091),p(q*.148,.338,.107),.062,sand,5);
    const h=pose===0?.412:pose===1?.337:.299+q*.052;
    m.beam(p(q*.146,.345,.116),p(q*.028,h,.13),.053,edge);
    boss(q*.027,h,.035,.043,.154,sand);
    const mantle=[p(q*.059,.504,.091),p(q*.123,.535,.083),p(q*.184,.466,.085),
      p(q*.197,.329,.067),p(q*.149,.271,.113)];
    for(let j=1;j<mantle.length;j++)m.tri(mantle[j-1],mantle[j],p(q*.138,.437,.139),j%2?sand:edge);
    for(let j=0;j<3;j++) {
      const u=q*(.034+.047*j);
      m.tri(p(u,.247,.126),p(u+.042,.199,.143),p(u-.024,.147,.128),j%2?edge:sand);
    }
  }
  for(let j=-2;j<=2;j++)boss(j*.069,.083,.041,.044,.093,j%2?sand:edge,.018*j,6);
  band([[-.16,.212,.022],[-.068,.277,.03],[.054,.292,.026],[.164,.23,.024]],.111,sand);
  for(let j=0;j<2;j++)band([[-.1,.418+j*.06,.022],[0,.394+j*.06,.026],[.094,.446+j*.05,.021]],.103,sand);
  boss(tilt,.558,.086,.098,.097,sand,-.01);
  boss(tilt,.644,.106,.057,.108,edge,.016);
  boss(tilt-.029,.708,.043,.052,.094,sand,.034,6);
  band([[tilt-.097,.582,.019],[tilt-.024,.609,.022],[tilt+.046,.602,.018],[tilt+.081,.58,.019]],.131,edge);
  m.tri(p(tilt-.029,.581,.157),p(tilt+.029,.567,.158),p(tilt,.514,.172),edge);
  m.tri(p(tilt-.051,.535,.128),p(tilt+.043,.54,.128),p(tilt,.491,.151),shade);
  if(pose===0||pose===3){
    m.beam(p(.087,.217,.174),p(-.168,.686,.171),.037,edge);
    boss(-.171,.69,.037,.048,.168,sand);
  }
  const low=basRelief(m,x*1.66,y-.442,1.031,-s);
  low.boss(-.135,.172,.046,.052,.016,shade);
  low.boss(-.016,.133,.103,.046,.014,sand,-.06);
  low.band([[-.28,.11,.022],[-.17,.067,.023],[-.067,.098,.033],[.077,.167,.038],[.217,.094,.027],[.302,.174,.019]],.023,sand);
  low.band([[-.208,.151,.024],[-.081,.213,.024],[.036,.196,.025],[.112,.124,.021],[.233,.047,.024]],.014,shade);
}

function stoneEave(m,y,t,w,c,jong) {
  const h=t-y,levels=m.near?4:1;
  for(let i=0;i<levels;i++){
    const d=w*(.62+.191*(i+1)/levels);
    tray(m,d,d,y+h*.445*i/levels,y+h*.445*(i+1)/levels,i%2?c:tint(c,.917));
  }
  const u=y+h*.445,v=y+h*.661,top=w*.59,lift=jong?.077:.036;
  const sides=m.near?6:2;
  const half=w/2,crest=top/2;
  const e=(s,b)=>[s*half,b?u:v+lift*s**4,half];
  const tip=s=>[s*crest,t,crest];
  const edge=jong?0x9b9a84:c;
  for(const dir of compass)at(m,0,0,dir,()=>{
    for(let j=0;j<sides;j++){
      const a=j*2/sides-1,b=(j+1)*2/sides-1;
      const p=e(a),q=e(b),r=tip(b),s=tip(a);
      if(m.near) {
        mineral(m,e(a,true),e(b,true),q,p,tint(c,.94),j+dir);
        mineral(m,p,q,r,s,tint(edge,1.052),j-dir);
        if(jong){
          const f=(a,b,r)=>up(mix(a,b,r),.026);
          const d=.074+.342*sin(dir+j*2.243+t)**2;
          m.tri(f(p,q,.09),f(p,q,.826),f(p,s,d),j%2?0x7a805e:0x858369);
        }
      } else {
        m.face(e(a,true),e(b,true),q,p,c);
        m.face(p,q,r,s,tint(edge,1.032));
      }
    }
    if(!m.near)return;
    m.beam(up(e(1),.023),up(tip(1),.021),.052,jong?0x838663:tint(c,.957));
    if(!jong) {
      // Three small attachment marks, with no surviving wind bells.
      for(const [x,z] of [[.056,.056],[.137,.056],[.056,.137]]){
        const p=i=>[half-x+.026*cos(i*PI/3),u-.017,half-z+.026*sin(i*PI/3)];
        for(let i=0;i<6;i++)m.tri(p(i),p(i+1),[half-x,u-.023,half-z],0x665740);
      }
    }
  });
  flagstone(m,0,0,top,top,t,c);
  flagstone(m,0,0,w,w,u,tint(c,.69));
}

function pagoda(m,y,jong) {
  // AKS E0070861 and E0050557. The two bases differ in size and carving.
  const w=jong?2.32:2.27,c=jong?0xc0bfb4:0xcdbb9e,light=tint(c,1.071);
  const block=(d,b,t,color)=>m.near?slab(m,d,d,y+b,y+t,color,22*t):tray(m,d,d,y+b,y+t,color);
  block(w,-.139,.13,c);
  block(w-.22,.13,.415,c);
  if(jong&&m.near) {
    const span=w-.067;
    for(const s of pair)at(m,s*(span/4+.008),0,0,()=>{
      slab(m,span/2-.016,span,y+.415,y+.56,s<0?c:light,7*s);
    });
    m.box(0,0,.074,span-.04,y+.441,y+.533,0x71705f);
  } else block(w-.067,.415,.56,light);
  block(1.39,.56,1.414,c);
  block(1.53,1.414,1.496,c);
  block(1.66,1.496,1.61,light);
  if(m.near)for(let k=0;k<4;k++)at(m,0,0,k*90,()=>{
    for(const s of [-1,0,1]){
      m.box(s*(w/2-.22),w/2-.094,.114,.064,y+.148,y+.413,tint(c,.943));
      if(s||!jong)m.box(s*.63,.712,s?.129:.094,.059,y+.57,y+1.409,light);
    }
    if(jong) {
      for(let j=0;j<9;j++){
        const x=j*.149-.606,a=y+.579;
        m.tri([x-.099,a,.719],[x+.121,a,.719],[x,a+.055+.066*cos(2*j+k)**2,.721],j%2?0x868464:0x73795b);
      }
      m.box(0,.704,.032,.047,y+.612,y+1.41,tint(c,.842));
    }else{
      for(const s of pair)relief(m,s*.3,y+.59,.694,k*2+(s+1)/2);
      const x=k%2?.37:-.214;
      m.tri([x-.102,y+.56,w/2-.009],[x+.053,y+.56,w/2-.01],[x,y+.415,w/2-.013],0xa99072);
    }
  });
  const rows=jong?[[.779,1.68,2.318,2.683,1.356],[.635,2.683,2.935,3.248,1.156],
    [.536,3.248,3.432,3.677,.979]]:[[.79,1.61,2.32,2.715,1.337],[.644,2.715,3.013,3.352,1.16],
    [.539,3.352,3.589,3.93,.994]];
  if(jong)block(1.07,1.61,1.68,light);
  for(const [d,u,v,t,e] of rows){
    block(d,u,v,c);
    if(m.near)for(const dir of compass)at(m,0,0,dir,()=>{
      for(const s of pair)m.box(s*(d/2-.05),d/2+.011,.104,.056,y+u,y+v,light);
    });
    stoneEave(m,y+v,y+t,e,c,jong);
  }
  if(jong) {
    block(.457,3.677,3.733,c);
    lathe(m,6,[[y+3.733,.181],[y+3.786,.162,c],[y+3.813,.214,light],[y+3.853,.144,c],
      [y+3.888,.087,light],[y+3.923,.111,c],[y+3.97,.047,light]]);
    if(m.near) {
      // The front door, two ring handles and bar are carved into the body.
      for(const s of pair){
        m.box(s*.134,.398,.222,.046,y+1.75,y+2.254,tint(c,.954));
        const p=i=>[s*.111+.061*cos(i*TAU/10),y+2.041+.073*sin(i*TAU/10),.459];
        for(let i=0;i<10;i++)m.beam(p(i),p(i+1),.037,light);
        m.box(s*.111,.446,.065,.058,y+2.083,y+2.145,c);
      }
      m.box(0,.435,.049,.056,y+1.853,y+2.07,c);
      m.box(0,.47,.163,.068,y+1.878,y+1.946,tint(c,.83));
      m.box(0,.505,.047,.044,y+1.883,y+1.932,tint(c,.656));
    }
  } else {
    block(.463,3.93,4,c);
  }
  m.rect(0,0,w,w,y+(jong?3.97:4));
}

// Cut four genuine openings through the octagonal lamp chamber. Curved
// reveals lead to a continuous jamb at each corner. The lamp is unlit.
function lantern(m,y) {
  const c=0xb6b4a5,moss=0x797d62,base=y+1.648,top=y+2.256;
  if(!m.near){
    lathe(m,6,[[y-.014,.561],[y+.23,.394,c],[y+.425,.196,c],[y+1.341,.188,c],
      [base,.468,c],[base+.01,.399,c],[top,.38,c],[top+.065,.521,moss],[y+2.683,.129,c]]);
    return;
  }
  slab(m,1.293,1.276,y-.144,y+.07,0xb8af9e,2);
  lathe(m,8,[[y+.063,.502],[y+.189,.461,c],[y+.29,.298,stone],[y+.35,.271,c],
    [y+.43,.192,c],[y+.752,.177,c],[y+.807,.239,stone],[y+.927,.232,c],
    [y+1.017,.177,granite],[y+1.276,.169,c],[y+1.335,.192,c],[y+1.417,.346,c],
    [y+1.529,.454,c],[y+1.605,.462,moss],[base,.419,granite]],PI/8);
  for(let k=0;k<8;k++)at(m,0,0,k*45,()=>{
    const dark=tint(c,.681);
    if(k%2) {
      const u=.393*Math.tan(PI/8),v=.232*Math.tan(PI/8);
      mineral(m,[-u,base,.393],[u,base,.393],[u,top,.393],[-u,top,.393],c,k);
      m.face([-v,base,.232],[v,base,.232],[v,top,.232],[-v,top,.232],dark);
    }else for(const s of pair){
      const u=Math.tan(PI/8);
      const points=[[0,.078],[.076,.082],[.104,.124],[.117,.178],[.117,.393],[.103,.464],[.072,.51],[0,.538]];
      const jamb=([x,h],d)=>[s*x*d/.393,base+h,d];
      const edge=(i,d)=>{
        const [x,h]=points[i],side=i===3||i===4;
        return [s*(i>=2&&i<=5?u*d:x*d/.393),side?base+h:i<3?base:top,d];
      };
      for(let i=0;i<points.length-1;i++){
        const a=jamb(points[i],.393),b=jamb(points[i+1],.393);
        const u=jamb(points[i],.232),v=jamb(points[i+1],.232);
        m.face(a,b,v,u,tint(c,.78));
        m.face(a,b,edge(i+1,.393),edge(i,.393),c);
        m.face(u,v,edge(i+1,.232),edge(i,.232),dark);
      }
    }
    // The lower lotus faces down. Its counterpart curls up under the lamp.
    for(const s of pair){
      const p=[0,y+1.356,.235],q=[0,y+1.486,.464],r=[s*.136,y+1.499,.39];
      const u=[s*.093,y+1.619,.423],v=[0,y+1.563,.478];
      m.tri(p,q,r,s>0?stone:c);
      m.tri(q,r,u,tint(c,.926));
      m.tri(q,v,u,tint(c,1.043));
      m.tri(v,u,[0,y+1.577,.424],tint(moss,1.253));
      const a=[0,y+.307,.278],b=[s*.137,y+.211,.39],d=[0,y+.161,.486];
      const mid=[s*.053,y+.223,.455],edge=[s*.164,y+.116,.422];
      m.tri(a,b,mid,tint(c,.878));
      m.tri(a,mid,d,stone);
      m.tri(d,mid,edge,tint(c,.941));
      m.tri(mid,b,edge,tint(moss,1.146));
    }
    m.beam([0,y+2.351,.547],[0,y+2.615,.153],.054,moss);
  });
  lathe(m,8,[[top,.426],[y+2.307,.531,c],[y+2.365,.514,moss],
    [y+2.537,.242,0x96947c],[y+2.621,.166,moss],[y+2.683,.178,c],[y+2.742,.09,c]]);
  for(let j=0;j<8;j++){
    const p=i=>[.426*cos(i*PI/4),top,.426*sin(i*PI/4)];
    m.tri(p(j),p(j+1),[0,top,0],0x797267);
  }
  m.rect(0,0,.878,.878,y+2.742);
}

// The Yaksa hall has a continuous radial frame. Above the six stepped
// lotus brackets the tiled slopes meet beneath a single turned finial.
function yaksaRoof(m,y) {
  const R=6.807,H=2.638,sides=m.near?10:4;
  const cuts=m.near?[0,.207,.485,.739,.946]:[0,.46,.946];
  const h=(s,t)=>y+H*(.53*t+.47*t*t)+.51*s**4*(1-t);
  const p=(s,t)=>[s*.5*R*(1-t),h(s,t),.8660254*R*(1-t)];
  for(let k=0;k<6;k++)at(m,0,0,k*60,()=>{
    for(let i=0;i<sides;i++){
      const a=i*2/sides-1,b=(i+1)*2/sides-1;
      const on=(s,t)=>mix(p(a,t),p(b,t),s);
      for(let j=1;j<cuts.length;j++){
        const s=cuts[j-1],t=cuts[j];
        m.face(p(a,s),p(b,s),p(b,t),p(a,t),i%2?0x60615a:0x5c5e59,TEX.tile,m.near?tiled:undefined);
        if(!m.near||j>3)continue;
        // Rounded tile rows narrow radially towards the crown.
        for(let l=0;l<3;l++){
          const f=(l+.5)/3;
          const A=up(on(f,s),.058),B=up(on(f,t),.045);
          for(const q of pair){
            const u=on(f+q*.078,s),v=on(f+q*.079,t);
            m.face(u,v,B,A,q<0?0x807c70:0x6b6c63);
          }
        }
      }
      if(!m.near)continue;
      const u=p(a,0),v=p(b,0);
      const inner=t=>[1.66*t,y-.78,2.875];
      const U=up(u,-.337),V=up(v,-.337);
      m.face(U,V,v,u,0xeae2cb,TEX.dorm,caps);
      m.face(inner(a),inner(b),V,U,0xb5a98d,TEX.dorm,rafters);
      for(let j=0;j<3;j++){
        const r=(j+.5)/3;
        const start=up(mix(inner(a),inner(b),r),-.021),end=up(mix(U,V,r),-.056);
        m.beam(start,end,.095,0x455243);
        const A=[end[0]-.069,end[1]-.059,end[2]+.019],B=[end[0]+.069,end[1]-.059,end[2]+.019];
        m.face(A,B,up(B,.122),up(A,.122),0xf3dbb0,TEX.arch,patch(122,42,18,18));
      }
      m.beam(up(u,.033),up(v,.033),.075,0x7a796a);
      const e=mix(inner(a),U,.509),f=mix(inner(b),V,.509);
      m.face(up(e,-.191),up(f,-.191),f,e,0xf1cb9d,TEX.dorm,blossom);
      m.beam(up(e,-.196),up(f,-.196),.108,brown);
    }
    if(m.near){
      for(let j=1;j<cuts.length;j++){
        const a=p(1,cuts[j-1]),b=p(1,cuts[j]);
        m.beam(up(a,.074),up(b,.074),.235,charcoal);
        m.beam(up(a,.187),up(b,.187),.072,0x85856e);
      }
      const tip=p(1,0);
      m.beam(up(p(1,.035),.11),up(tip,.4),.087,slate,6);
      m.beam([1.693,y-1.227,2.973],up(tip,-.361),.252,0x543d2b,6);
      m.beam([1.688,y-1.381,2.959],up(p(1,.183),-.822),.174,0x966538,6);
      m.beam([0,y-1.127,2.969],up(p(0,.199),-.616),.153,0x724233);
    }
  });
  const t=y+H;
  lathe(m,m.near?12:6,m.near?[[t-.261,.513],[t-.05,.428,charcoal],[t+.017,.543,slate],[t+.097,.571,0x5a5d53],
    [t+.243,.231,charcoal],[t+.368,.297,slate],[t+.474,.199,0x5f6255],[t+.676,.071,slate]]:
    [[t-.264,.503],[t+.053,.576,slate],[t+.676,.093,charcoal]]);
}

function yaksa(m) {
  const radius=3.45,depth=radius*.8660254,y=.36,head=3.118,eave=4.995;
  m.ring(0,0,5.143,5.143,-.39,5.143,5.143,y-.115,granite,6,null);
  m.ring(0,0,5.227,5.227,y-.115,5.227,5.227,y,0xa39679,6);
  // Approximate the hexagonal apron with narrow rectangles. The broad centre
  // and the short perpendicular runs at each side leave no holes at the joins.
  const apothem=5.227*.8660254;
  m.tread(0,0,5.24,apothem*2,y);
  for(const s of pair)for(let j=0;j<8;j++){
    const x=2.6135+.3267*j;
    m.tread(s*(x+.158),0,.344,(apothem-(x-2.6135+.117)*1.73205)*2,y);
  }
  stair(m,0,apothem+.013,2.337,0,y,2,.42);
  m.ring(0,0,radius,radius,y,radius,radius,eave-.603,0x705341,6,null);
  m.ring(0,0,3.518,3.518,eave-.739,3.729,3.729,eave+.251,green,6);
  m.block(polygon(6,3.61),eave+2.7);
  for(let k=0;k<6;k++)at(m,0,0,k*60,()=>{
    const doors=k===0||k===3;
    if(m.near) {
      for(let i=-2;i<=2;i++){
        const x=i*1.03,z=apothem+.008;
        const a=[x-.493,.052,z],b=[x+.499,.052,z];
        mineral(m,a,b,up(b,.182),up(a,.182),0xc9ad84,i+k*5);
        const u=[x-.507,.241,z+.023],v=[x+.51,.241,z+.023];
        mineral(m,u,v,up(v,.111),up(u,.111),0xd4ba95,i-k);
      }
    }
    post(m,radius/2,depth,.157,y,head+.12,0x6f3a2e,false);
    m.box(0,depth,radius-.13,.16,y,y+.146,0x613627);
    m.box(0,depth,radius-.19,.123,y+.146,head,doors?0x413027:0x918470);
    if(m.near){
      if(doors){
        for(const s of pair){
          const x=s*.701;
          const z=depth+.116;
          m.face([x-.663,y+.217,z],[x+.663,y+.217,z],[x+.663,head-.116,z],[x-.663,head-.116,z],
            0xb9c2b6,TEX.dorm,patch(3.5,4,37,117));
          m.box(s*1.394,z,.091,.132,y+.142,head-.044,0x814b39);
          m.box(s*.082,z+.046,.076,.069,y+1.27,y+1.51,0xa5814e);
        }
      } else {
        for(let i=-5;i<=5;i++){
          const x=i*.266;
          const z=depth+.096,c=tint(0xb2a792,.922+.103*cos(i*9+k));
          const a=[x-.123,y+.196,z],b=[x+.123,y+.196,z];
          mineral(m,a,b,up(b,head-y-.249),up(a,head-y-.249),c,i-k);
          const h=y+.791+.39*sin(i*3+k);
          m.tri([x-.05,h,z+.016],[x+.041,h+.07,z+.018],
            [x+.03,h+.303+.621*(1+sin(i)),z+.016],tint(c,.81));
        }
        m.box(0,depth+.13,3.08,.11,y+.486,y+.579,brown);
        m.box(0,depth+.12,3.08,.112,head-.379,head-.257,brown);
      }
      m.box(0,depth,radius-.264,.208,head-.113,head+.043,0x853c31);
      m.box(0,depth+.036,3.28,.157,head+.281,head+.82,0x473e32);
      panel(m,0,depth+.136,3.133,head+.323,head+.798,lotus,0xa29a82);
      for(let j=-1;j<=1;j++){
        const x=j*1.041;
        const a=[x,head+.326,depth+.236],b=[x,eave-.697,depth+1.33];
        for(const s of pair) {
          const u=[x+s*.39,head+.71,depth+.76],v=[x+s*.21,head+.439,depth+.698];
          m.tri(a,u,b,j%2?0x955638:0x78573c);
          m.tri(a,v,u,green);
          m.beam(v,[x+s*.34,eave-.723,depth+1.114],.082,jade);
          m.beam([x+s*.312,head+.635,depth+.89],[x+s*.109,head+.884,depth+1.158],.104,0x844839);
          m.box(x+s*.087,depth+1.2,.096,.206,head+.858,head+1.01,0x577062);
        }
        const z=depth+1.336,f=[x-.146,head+.967,z],g=[x+.146,head+.967,z];
        m.face(f,g,up(g,.245),up(f,.245),0xe4cdad,TEX.dorm,carving);
        m.beam([x,head+.767,depth+.812],[x,eave-.622,z],.214,green);
      }
    }
    brackets(m,radius-.114,depth,1,head,eave-.569,m.near);
    if(k===0)sign(m,'yaksa',depth+1.136,head+.19,1.496,.594);
  });
  yaksaRoof(m,eave);
}

// Low, irregular granite and vegetation on the margins of the clearings.
function stoneHeap(m,x,z,y,w,d,h,color,seed,rock=false) {
  if(!m.near){
    const p=(i,top)=>{
      const t=i*PI/2+seed,r=top?.849:1.194;
      return [x+w*r*cos(t),y+h*((top?.827:-.196)+.067*sin(3*t)),z+d*r*sin(t)];
    };
    for(let i=0;i<4;i++){
      const a=p(i,1),b=p(i+1,1);
      m.face(p(i,0),p(i+1,0),b,a,tint(color,.938));
      m.tri(a,b,[x+.112*w,y+h,z],color);
    }
    return;
  }
  const n=8,a=seed*1.641;
  function p(j,k) {
    const t=a+j*TAU/n,r=[.84,1,.638][k]*(1+.137*cos(5*t+seed));
    return [x+w*(r*cos(t)+.072*k),y+h*([-.34,.375,.88][k]+.142*sin(t*3-seed)),z+d*r*sin(t)];
  }
  for(let j=0;j<n;j++){
    const a=p(j,1),b=p(j+1,1),c=p(j+1,2),e=p(j,2);
    if(rock){
      mineral(m,p(j,0),p(j+1,0),b,a,tint(color,.776),seed+j);
      mineral(m,a,b,c,e,tint(color,.946+.097*sin(j)),seed-j);
    }else{
      m.face(p(j,0),p(j+1,0),b,a,tint(color,.76));
      m.face(a,b,c,e,tint(color,.91+.103*sin(j)));
    }
    m.tri(e,c,[x+.09*w,y+h,z-.06*d],tint(color,1.08));
  }
}
function hedge(m,x,z,n,spacing,y,seed,angle=0,height=1) {
  at(m,x,z,angle,()=>{
    if(!m.near){
      m.box(0,0,n*spacing,1.324,y-.12,y+.592*height,0x526535);
      return;
    }
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*spacing;
      const h=(.62+.17*cos(i*1.347+seed))*height;
      stoneHeap(m,u,.122*sin(i*4),y,spacing*.911,.763,h,
        tint(0x556734,1+.141*sin(i+seed)),i+seed);
    }
  });
}
function flagstone(m,x,z,w,d,y,c) {
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c);
}

function bankPlants(m,x,z,n,angle,seed,y=0,size=1) {
  if(!m.near)return;
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i++){
      const a=i*2.36+seed,x=(i-(n-1)/2)*.203,z=.621*sin(a);
      const h=(.19+.101*cos(a*1.22))*size;
      for(let j=-2;j<=2;j++){
        const b=a+j*1.264,r=h*(.62+.33*sin(b));
        m.tri([x-.076,y+.018,z-.051],[x+.076,y+.018,z+.051],
          [x+r*sin(b),y+h*(1+.22*sin(j)),z+r*cos(b)],j%2?0x788445:0x59703e);
      }
    }
  });
}

// Keep the spread of the grove when the distant mesh replaces the branches.
// A ring and a gently pitched top hide the large gaps a pointed cone leaves.
function canopy(m,x,z,y,w,d,h,c,seed,needle=false) {
  const n=5;
  const p=(j,high)=>{
    const a=seed+j*TAU/n,r=(high?(needle?.55:.751):1)*(1+.08*sin(3*a+seed));
    return [x+w*r*cos(a),y+h*((high?.779:.084)+.057*cos(3*a)),z+d*r*sin(a)];
  };
  for(let i=0;i<n;i++){
    const a=p(i,0),b=p(i+1,0),u=p(i,1),v=p(i+1,1);
    m.face(a,b,v,u,c);
    m.tri(u,v,[x,y+h,z],tint(c,1.074));
    if(i>0&&i<n-1)m.tri(p(0,0),a,b,tint(c,.802));
  }
}

function pineTree(m,x,z,y,h,angle) {
  if(m.near)return gardenPine(m,x,z,y,h,angle);
  m.beam([x,y-.611,z],[x,y+h*.73,z],.056*h,brown,3);
  canopy(m,x,z,y+h*.503,h*.414,h*.389,h*.537,0x3f5a38,angle,true);
}

// Pines on exposed ledges bend into broad, uneven fans of needles.
function ridgePine(m,x,z,y,h,angle) {
  if(!m.near)return pineTree(m,x,z,y,h,angle);
  const r=h*.028;
  at(m,x,z,angle,()=>{
    const trunk=[[0,y-.591,0],[.066,y+h*.36,.051],[.037*h,y+h*.544,.017*h],
      [-.046*h,y+h*.788,-.014*h],[-.029*h,y+h*.937,.023*h]];
    for(let i=1;i<trunk.length;i++)
      m.beam(trunk[i-1],trunk[i],r*(2.35-.342*i),i%2?0x654331:0x5b3c2f,6);
    m.rect(0,0,r*2,r*2,y+h*.582);
    for(let i=0;i<8;i++){
      const a=angle+i*2.348,radius=h*(.286-.032*i);
      const p=trunk[i<3?2:i===7?4:3];
      const end=[p[0]+radius*cos(a),y+h*(.509+i*.058+.026*cos(a*3)),p[2]+radius*sin(a)];
      const elbow=up(mix(p,end,.634),-.042*h);
      m.beam(p,elbow,r*.763,0x694732);
      m.beam(elbow,end,r*.425,0x54372a);
      const width=h*(.141+.026*sin(i*2.287+angle));
      const color=tint([0x395636,0x45623a,0x4d653a][i%3],1+.09*sin(i+angle));
      const rim=(j,k)=>{
        const t=a+j*TAU/7,l=width*(1+.229*cos(3*t))*(k?.647:1);
        return add(end,[l*cos(t),h*((k?.116:.043)+.017*sin(t*3+i)),l*.807*sin(t)]);
      };
      for(let j=0;j<7;j++){
        const a=rim(j,0),b=rim(j+1,0),c=rim(j+1,1),d=rim(j,1);
        m.tri(a,b,up(end,-.014*h),tint(color,.746));
        m.face(a,b,c,d,tint(color,.943+.111*sin(i+3*j)));
        m.tri(c,d,up(end,.156*h),tint(color,1.119));
      }
    }
  });
}

function clearing(m,x,z,w,d,y,c) {
  const n=m.near?29:12;
  const p=i=>{
    const a=i*TAU/n,r=.973+.051*sin(a*5)+.027*cos(a*11);
    const flat=t=>Math.sign(t)*abs(t)**.54;
    return [x+w*.5*r*flat(cos(a)),y,z+d*.5*r*flat(sin(a))];
  };
  for(let i=0;i<n;i++)m.tri(p(i),p(i+1),[x,y,z],c);
}

function grove(m,x,z,n,seed,y=0,angle=0) {
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i+=m.near?1:2){
      const u=(i-(n-1)/2)*3.063,t=seed+i*5.169,v=1.3*cos(t),h=5.63+2.11*sin(t);
      const c=tint(i%4===1?0x7b7d3b:0x48653a,1+.096*cos(t));
      m.beam([u,y-.708,v],[u+.2,y+h*.761,v],.269,brown,m.near?5:3);
      m.rect(u,v,.329,.323,y+h*.74);
      if(!m.near){
        const paired=i+1<n;
        const peak=paired?max(h,5.63+2.11*sin(t+5.169)):h;
        canopy(m,u+(paired?1.47:0),v,y+peak*.331,paired?4.572:3.23,3.386,peak*.687,c,t);
        continue;
      }
      stoneHeap(m,u+.166,v,y+h*.483,2.423,2.035,h*.554,c,t);
      for(const s of pair){
        const a=t+s*1.478,w=u+1.717*cos(a),d=v+1.617*sin(a);
        m.beam([u+.141,y+h*.331,v],[w,y+h*.617,d],.158,brown);
        stoneHeap(m,w,d,y+h*.453,1.714,1.645,h*.368,tint(c,1+.096*s),a);
      }
    }
  });
}

export function jongyang(m) {
  // The missing Heolseong, Yeongsan and Nahan buildings are deliberately
  // absent. Two extant halls bracket an aisle leading to a pagoda and lamp.
  clearing(m,-.53,14,24.47,43.32,.021,0x878456);
  if(m.near) {
    // Broken grass around the two stone monuments and a worn path.
    for(const [x,z,w,d,h] of [[0,0,18.1,13.43,.053],[-.95,30.04,4.226,9.985,.057],[-.984,19.96,10.031,10.115,.061]]){
      clearing(m,x,z,w,d,h,0xa59872);
    }
    for(const s of pair){
      bankPlants(m,s*5.771-.92,21.33,61,90,s*.83,.04,.56);
      bankPlants(m,s*3.91-.935,29.911,36,80,s*4.46,.04,.56);
      for(let i=0;i<12;i++){
        const x=s*(5.21+1.76*sin(2*i)+.31*i),z=i*2.177+7.414;
        const u=[x-s*.478,.048,z-.657],v=[x+s*.98,.048,z+.721];
        m.tri(u,v,[x+s*1.31,.049,z-1.443],i%2?0x85874e:0x747f4b);
      }
    }
  }
  // The 8.70 m deep hall uses the principal roof proportion.
  const depth=14.265;
  mountainHall(m,19.3,depth,3,{width:11.13,steps:5,shaft:3.031,cap:1.96,rise:2.938,
    bays:3,principal:true,color:0x555752});
  sign(m,'panya',5.554,4.16,2.11,.81);
  soffit(m,19.3,depth,5*.18+3.031+1.96,2.938,true);
  at(m,-.98,19.996,.26,()=>yaksa(m));
  at(m,-.935,30.377,.16,()=>pagoda(m,0,true));
  at(m,-.921,33.27,.064,()=>lantern(m,0));
  if(m.near)for(let j=0;j<9;j++){
    const z=j<3?26.085+j*.598:34.196+(j-3)*.59;
    m.box(-.924+.09*cos(j),z,1.23+.2*sin(j),.521,-.08,.087,j%2?stone:granite);
  }
  for(const s of pair){
    hedge(m,s*11.59,16.67,21,1.508,0,s+7,90);
    hedge(m,s*7.724,35.81,6,1.289,0,4+s,0,.469);
    bankPlants(m,s*10.91,16.87,151,90,s*4);
    bankPlants(m,s*7.96,35.136,37,0,s*24);
    grove(m,s*18.7,12.6,13,s*11,0,90);
    for(let i=0;i<4;i++){
      const x=s*(14.66+1.587*sin(i*2)),z=i*10.76-3.74+1.14*s;
      ridgePine(m,x,z,0,7.21+2.14*sin(i+s*5),i*41+s*74);
      stoneHeap(m,x-.95,z+2.41,0,2.099,1.628,1.378,0x8e8d77,i);
    }
  }
  hedge(m,0,-8.45,13,1.54,0,31);
  grove(m,-1.35,-10.687,11,7);
}

// The restored Taeungbo has a pair of red dragon heads under the plaque.
// Their projecting jaws and pale forked whiskers can be seen from below.
function dragon(m,head) {
  const jaw=0x913c26,lip=0xb56637,shadow=0x461f16,fang=0xeee1bc;
  const h=head+.387;
  // Tilt the carving towards someone approaching from the lower stair.
  const tilt=([x,y,z])=>[x,h+.926*(y-h)-.377*z,.377*(y-h)+.926*z];
  const beam=(a,b,w,c,n)=>m.beam(tilt(a),tilt(b),w,c,n);
  const rows=[[0,.181,.204,.174],[.153,.216,.163,.251],[.28,.197,.127,.184],
    [.372,.228,.058,.115],[.467,.189,.011,.102],[.516,.123,-.016,.086]];
  const p=([z,w,y,r],i)=>[w*cos(i*PI/5),h+y+r*sin(i*PI/5),z];
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    for(let i=0;i<10;i++){
      m.face(tilt(p(a,i)),tilt(p(a,i+1)),tilt(p(b,i+1)),tilt(p(b,i)),tint(j%2?jaw:lip,.862+.086*cos(i)));
      if(j===rows.length-1)m.tri(tilt(p(b,i+1)),tilt(p(b,i)),tilt([0,h-.036,.523]),0x8d3020);
    }
  }
  const chin=(u,t)=>tilt([u*.228,h-.237+.062*u**2,.172+t*(.367-.059*u**2)]);
  const tongue=(i,r,h0)=>tilt([r*cos(i*PI/5),h+h0,.431+r*sin(i*PI/5)]);
  for(let i=0;i<10;i++){
    const a=chin(i/5-1,0),b=chin((i+1)/5-1,0),c=chin((i+1)/5-1,1),d=chin(i/5-1,1);
    m.face(a,b,c,d,0xb57142);
    m.face(up(d,-.072),up(c,-.072),c,d,0xe3ba76);
    m.face(up(a,-.072),up(b,-.072),up(c,-.072),up(d,-.072),0x923d2d);
    m.face(tongue(i,.077,-.257),tongue(i+1,.077,-.257),tongue(i+1,.093,-.149),tongue(i,.093,-.149),0xa83e27);
    m.tri(tongue(i,.093,-.149),tongue(i+1,.093,-.149),tilt([0,h-.081,.449]),0xd25838);
  }
  beam([0,h-.192,.049],[0,h-.173,.251],.193,shadow);
  beam([0,h-.29,.043],[0,h-.271,.345],.172,jaw);
  for(const s of pair) {
    const horn=[[s*.12,h+.216,.176],[s*.281,h+.382,.021],[s*.334,h+.611,-.023],[s*.412,h+.721,.071]];
    for(let i=1;i<horn.length;i++)beam(horn[i-1],horn[i],.091-i*.014,0xc39a58,5);
    const line=[[s*.171,h+.013,.39],[s*.314,h+.32,.468],[s*.483,h+.66,.493],
      [s*.519,h+.469,.518],[s*.641,h+.533,.566]];
    for(let i=1;i<line.length;i++)beam(line[i-1],line[i],.037,fang);
    const eye=[s*.152,h+.137,.29],front=[s*.192,h+.129,.398];
    beam(eye,front,.131,0xd6ac6d,7);
    beam(front,add(front,[s*.02,0,.047]),.057,0x382522,6);
    beam([s*.074,h+.016,.504],[s*.078,h+.048,.537],.052,shadow,6);
    beam([s*.184,h-.224,.442],[s*.145,h-.119,.432],.048,fang);
    beam([s*.13,h-.039,.435],[s*.136,h-.146,.424],.053,fang);
    for(let j=0;j<4;j++){
      const a=[s*.152,h+.054+j*.09,.136-j*.074];
      const b=add(a,[s*.257,.095,-.16]),c=add(a,[0,.103,0]);
      m.tri(tilt(a),tilt(b),tilt(c),j%2?0x478270:0x4a5a41);
      beam(a,b,.049,j%2?0xaf8855:0xd5995b);
    }
  }
}

// The altar already has two small candle stems. Six tiny flames share
// a warm fleck in the pass tile and do not cast a separate point light.
const wick=patch(247.5,116.5,4.5,5.5);
function candle(m,x,z,y) {
  const p=i=>[x+.028*cos(i*PI/2),y,z+.028*sin(i*PI/2)];
  for(let i=0;i<4;i++)m.tri(p(i),p(i+1),[x+.012,y+.092,z],0xfee5a6,TEX.dorm,wick);
}

// Singye. The reconstructed hall has white paper doors with a jade
// kickboard. Only a shallow altar is needed behind the open pairs of leaves.
function taeung(m,y) {
  const w=13.63,d=8.17,z=d/2,floor=y+.9,head=floor+3.04,eave=head+2.206;
  const bay=w/3,rise=3.144;
  plinth(m,w+1.86,d+2.263,y,floor,5,4.04);
  tray(m,w+.518,d+.474,floor,floor+.143,brown);
  m.box(0,-1.105,w-.12,d-2.3,floor+.144,head+.187,ivory);
  m.box(0,0,w+.116,d+.078,head-.054,eave-.436,green);
  m.rect(0,0,w+.351,d+.423,eave+rise);
  for(const a of [0,180])at(m,0,0,a,()=>{
    for(let i=0;i<4;i++){
      const x=bay*(i-1.5);
      post(m,x,z,.267,floor+.131,head+.11,red,false);
      if(m.near)m.box(x,z,.376,.449,head-.172,head+.2,brown);
    }
    brackets(m,w,z,3,head,eave-.586,true);
    if(a===0)return;
    if(m.near)for(const t of [floor+.676,head-.658,head-.13])m.box(0,z,w,.18,t,t+.108,red);
  });
  for(const s of pair)at(m,0,0,s*90,()=>{
    m.box(0,w/2-.068,d,.173,floor+.124,head,ivory);
    for(const k of pair)post(m,k*d/6,w/2,.231,floor+.155,head+.123,red,false);
    for(const t of [floor+.578,head-.647,head-.171])m.box(0,w/2+.054,d,.113,t,t+.089,red);
    brackets(m,d,w/2,3,head,eave-.604,false);
  });
  for(const k of [-1,0,1]){
    const u=k*bay,aperture=bay-.565;
    m.box(u,z-.869,bay,2.038,head-.211,head+.117,lacquer);
    m.box(u,z,bay-.18,.399,floor+.139,floor+.217,red);
    const low=floor+.194,high=head-.224;
    if(!m.near){
      m.box(u,z-.075,aperture,.153,low,high,k?ivory:0x30211d);
      continue;
    }
    altar(m,u,z-.304,floor+.148,aperture+.23);
    for(const s of pair)candle(m,u+s*.87,z-1.264,floor+1.678);
    for(const s of pair){
      m.box(u+s*(aperture/2+.027),z-1.063,.206,2.151,floor+.155,head-.147,brown);
      const leaf=aperture*.254;
      for(const j of [0,1]){
        // Two folded leaves on each jamb, with the red stile facing out.
        const x=u+s*(aperture/2-leaf*.51+j*.063);
        const v=z+.189+j*.173;
        m.box(x,v,leaf,.117,low,high,red);
        m.box(x,v+.066,leaf-.093,.046,low+.047,high-.046,0xefe6cc);
        m.box(x,v+.102,leaf-.137,.058,low+.062,low+.502,0x468673);
        m.box(x,v+.099,leaf-.074,.061,low+.502,low+.56,jade);
        if(j===1){
          m.box(x-s*(leaf*.386),v+.124,.043,.05,low+1.026,low+1.241,0x936434);
          m.box(x,v+.112,leaf-.058,.051,high-.36,high-.31,0xcdb692);
        }
      }
    }
    panel(m,u,z+.235,bay-.143,head+.33,eave-.594,lotus,0xae9376);
    m.box(u,z+.144,bay-.376,.162,head-.26,head-.099,red);
  }
  m.box(0,0,w+1.67,d+1.47,eave-.672,eave+.215,green);
  sign(m,'taeung',z+1.277,head+.179,1.62,1.551);
  if(m.near)for(const s of pair){
    m.box(s*.531,z+1.038,.123,.454,head+1.533,head+1.717,brown);
    const x=s*2.191,face=z+.913;
    m.box(x,face,.341,.442,head-.166,head+.721,0x6b372a);
    m.box(x,face+.068,.257,.571,head-.281,head+.169,0x813c2f);
    at(m,x,face+.128,0,()=>dragon(m,head));
    m.beam([x,head-.431,face+.201],[x,head-.153,face+.201],.043,0x382e24);
    m.ring(x,face+.201,.092,.092,head-.509,.051,.059,head-.364,0xba8b52,7);
    for(let i=1;i<=3;i++){
      const u=x+s*i*1.124,v=face+.212;
      const a=[u-.258,head+.167,v],b=[u+.258,head+.167,v];
      m.face(a,b,up(b,.526),up(a,.526),0xdcb48e,TEX.arch,patch(122,65,41,64));
      m.beam([u-.213,head+.328,v-.065],[u,head+.72,v-.037],.076,0xcc8554,5);
      m.beam([u+.218,head+.327,v-.067],[u,head+.72,v-.037],.076,0xcc8554,5);
    }
  }

  roof(m,19.39,12.875,eave,rise,{fine:true,color:0x3b4655});
  soffit(m,19.39,12.875,eave,rise,true);
}

// The bronze bell, shoulder bosses, flared skirt, crown and striking log
// sit under an open timber canopy east of the main stair.
function bellhouse(m,y) {
  const Y=y+.36,head=Y+2.884;
  plinth(m,4.37,4.28,y,Y,2,1.96);
  for(const s of pair)for(const q of pair)post(m,s*1.782,q*1.664,.173,Y,head+.062,red,true);
  for(const k of compass)at(m,0,0,k,()=>brackets(m,k%180?3.318:3.55,k%180?1.782:1.664,1,head,head+.673,false));
  tray(m,4.114,3.983,head+.593,head+.99,green);
  m.box(0,0,3.527,.247,head-.119,head+.54,brown);
  smallRoof(m,5.73,5.5,head+.98,1.693,slate);
  const base=Y+.384,bronze=0x6b644a,patina=0x455b4e,lip=0x95815d;
  if(!m.near){
    lathe(m,8,[[base,.791],[base+.206,.75,lip],[base+1.663,.58,bronze],
      [base+1.84,.231,bronze],[head,.122,patina]]);
    return;
  }
  for(const s of pair){
    m.box(0,s*.954,3.712,.212,head+.247,head+.605,green);
    m.box(s*1.078,0,.209,3.574,head+.067,head+.307,0x794130);
    const z=s*1.016;
    const u=[-1.745,head+.236,z],v=[1.745,head+.236,z];
    m.face(u,v,up(v,.233),up(u,.233),0xf3d2a2,TEX.dorm,blossom);
  }
  // Return the skirt inwards, leaving the dark chamber visible underneath.
  lathe(m,24,[[base+1.519,.34],[base+1.211,.476,0x383728],[base+.286,.637,0x3d3d2d],
    [base+.056,.689,patina],[base,.783,bronze],[base+.086,.809,lip],[base+.203,.751,bronze],
    [base+.267,.757,bronze],[base+.294,.743,lip],[base+.329,.721,patina],
    [base+.876,.699,bronze],[base+1.19,.668,bronze],[base+1.609,.581,bronze],
    [base+1.637,.6,lip],[base+1.718,.58,bronze],[base+1.772,.492,patina],
    [base+1.816,.332,bronze],[base+1.853,.27,lip]]);
  m.rect(0,0,1.587,1.581,base+1.93);
  const arc=i=>[.217*cos(i*PI/8),base+1.815+.387*sin(i*PI/8),0];
  for(let i=0;i<8;i++)m.beam(arc(i),arc(i+1),.095,bronze,6);
  m.beam([0,base+2.167,0],[0,head+.025,0],.129,bronze,7);
  m.ring(-.224,.172,.069,.069,base+1.812,.069,.069,base+2.021,patina,8,null);
  m.disc(-.224,.172,.084,base+2.021,base+2.061,lip,8);
  for(const k of compass)at(m,0,0,k,()=>{
    // Rows of nine cast bosses with two borders above the lower ornament.
    for(const a of pair){
      m.beam([a*.193,base+1.117,.648],[a*.193,base+1.575,.546],.046,lip);
      m.beam([-.218,base+1.347+a*.216,.602-a*.042],[.218,base+1.347+a*.216,.602-a*.042],.056,lip);
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const a=[i*.124,base+1.346+j*.139,.628-j*.026];
      const b=add(a,[i*.009,.024,.069]);
      m.beam(a,b,.071,lip,6);
      m.beam(b,add(b,[0,.013,.039]),.046,bronze,5);
    }
    const medallion=basRelief(m,0,base+.691,.711);
    for(let i=0;i<10;i++){
      const a=i*PI/5;
      const edge=(r,b,depth)=>[r*cos(b),base+.691+r*sin(b),depth];
      const p=edge(.118,a+.286,.749),q=edge(.118,a-.286,.749);
      m.tri(p,q,edge(.173,a,.736),lip);
      m.tri(p,q,edge(.048,a,.756),0x978059);
    }
    medallion.boss(0,0,.087,.088,.057,0xab9462);
    for(const s of pair){
      const x=s*.342;
      m.beam([x,base+.23,.68],[x*.952,base+.37,.652],.079,patina,5);
      const r=[x,base+.237,.687],t=[x*1.261,base+.184,.645];
      m.tri(r,t,add(r,[s*.034,.131,-.016]),0x9e8255);
    }
  });
  const h=base+.691;
  m.beam([.824,h,0],[1.866,h,0],.164,0x67432e,10);
  for(const x of [.942,1.724]){
    m.beam([x-.039,h,0],[x+.039,h,0],.207,0x594d3b,8);
    for(const s of pair)m.beam([x,h-.01,s*.093],[x-.086,head+.112,0],.042,0x625339);
  }
  m.rect(1.341,0,1.082,.211,head);
}

// The rafter ends on a small roof need wider spacing than those of a hall.
function smallRoof(m,w,d,y,h,color,weathered=false) {
  roof(m,w,d,y,h,{color});
  if(!m.near)return;
  for(const a of compass)at(m,0,0,a,()=>{
    const n=a%180?4:6;
    const u=a%180?d:w,v=(a%180?w:d)/2;
    const pt=t=>[t*u/2,y+h*.22*t**4,v+.032];
    const inner=t=>[t*u*.318,y-.706,v*.639];
    for(let j=0;j<n;j++){
      const q=2*j/n-1,r=q+2/n,p=pt(q),b=pt(r);
      m.face(up(p,-.213),up(b,-.213),b,p,ivory,weathered?TEX.dorm:TEX.arch,weathered?caps:ends);
      if(!weathered)for(let k=0;k<5;k++){
        const f=(k+.5)/5;
        m.beam(mix(inner(q),inner(r),f),up(mix(p,b,f),-.196),.071,green);
      }
      if(!j)m.disc(p[0],v,.104,p[1]-.107,p[1]+.206,0x555553,8);
    }
  });
}

// The gate passage follows the square stone piers of the restored Manse.
// The painted boards are recessed between the existing exposed beams.
function passage(m,y) {
  const a=y-.412;
  for(let i=-3;i<3;i++){
    const z=i*1.24+.619;
    for(const s of pair){
      const x=s*.759;
      const p=(u,v,h=0)=>[x+u,a+h,z+v];
      m.face(p(-.709,.549),p(.709,.549),p(.709,-.549),p(-.709,-.549),0x82604d);
      m.face(p(-.574,.436,-.027),p(.574,.436,-.027),p(.574,-.436,-.027),p(-.574,-.436,-.027),0xe6cca0,TEX.arch,patch(169,5,34,30));
      for(const q of pair){
        m.box(x+.583*q,z,.056,.918,a-.101,a-.014,green);
        m.box(x,z+.451*q,1.207,.066,a-.142,a-.049,pine);
      }
    }
  }
  for(const s of pair){
    const x=1.513*s;
    m.face([x-.108,y-.646,4.501],[x+.108,y-.646,4.501],
      [x+.108,y-.646,3.228],[x-.108,y-.646,3.228],0xeac694,TEX.dorm,patch(89,78,10,44));
    for(let i=-2;i<2;i++){
      const z=1.647*(i+.5);
      const r=1.972*s;
      m.face([r,.374,z-.697],[r,.374,z+.697],[r,2.307,z+.697],[r,2.307,z-.697],
        0xb29878,TEX.dorm,patch(45,4,37,118));
      m.box(r,z,.101,1.481,2.315,2.523,brown);
      m.box(r,z,.083,1.49,.265,.377,red);
    }
  }
}

// Split fieldstone facing across the raised yard. Leave all four stair
// mouths and their side slabs clear of the projecting stone fronts.
function terrace(m,y) {
  if(!m.near)return;
  const ranges=[[-42.9,-21.62],[-16.945,-3.117],[3.117,15.715],[18.96,31.537],[35.682,47.363]];
  for(const [x,t] of ranges)for(let j=0;j<4;j++){
    const n=round((t-x)/(.881+.131*sin(j+x)));
    for(let i=0;i<n;i++){
      const mark=k=>x+(t-x)*k/n+(k===0||k===n?0:.097*sin(k*3.92+j+x));
      const a=mark(i)+.014,b=mark(i+1)-.014,h=.057+j*.291,c=tint(0xb3a18a,.965+.127*cos(i*4.19+x+j));
      const d=18.823+.059*sin(i*.57+j*2);
      const p=[a+.106,h+.022,d],q=[b-.119,h+.045,d-.003];
      const u=[a+.031,h+.236,d-.004],v=[b-.057,h+.227,d+.01];
      mineral(m,p,q,v,u,c,i-j);
      const k=[a,h-.057,18.691],l=[b,h-.057,18.691];
      m.face(k,l,q,p,tint(c,.717));
      m.face(up(k,.352),up(l,.352),v,u,tint(c,1.096));
      m.face(k,p,u,up(k,.352),tint(c,.875));
      m.face(l,q,v,up(l,.352),tint(c,.796));
    }
  }
  for(let j=0;j<7;j++){
    const top=y-j*.18,z=18.806+(j+1)*.46;
    for(let i=-3;i<=3;i++){
      const x=i*.751;
      const a=[x-.357,top-.165,z],b=[x+.359,top-.165,z];
      mineral(m,a,b,up(b,.137),up(a,.137),0xb5aa99,3*j+i);
    }
  }
}

function promenade(m,x,z,n,step,slope) {
  for(let i=0;i<n;i++) {
    const u=x+i*slope,v=z+step*i;
    flagstone(m,u,v,2.318,step+.021,.048,0x716d5d);
    for(let j=-2;j<=2;j++){
      const a=[u+j*.447-.211,.065,v+step*.476],b=add(a,[.419,0,0]);
      mineral(m,a,b,add(b,[0,0,-step*.95]),add(a,[0,0,-step*.95]),
        tint(0x9c998d,.988+.061*cos(i*4.932+j)),i+j);
    }
  }
}

function manse(m) {
  const w=15.81,d=8.31,y=3.21,head=y+2.619,eave=head+1.488;
  // Stone supports leave a real path under the upper storey. Only the
  // underpass is a floor so that the player cannot snap through the ceiling.
  for(const side of pair) {
    for(let i=0;i<=5;i++){
      const x=(i/5-.5)*w,z=d*.5*side;
      m.box(x,z,.676,.669,-.36,.326,granite);
      if(m.near)at(m,x,z,0,()=>{
        slab(m,.497,.51,.326,y-.266,stone,i+side);
        slab(m,.579,.614,.352,.469,granite,i);
        slab(m,.576,.576,y-.598,y-.471,granite,side*i);
        m.box(0,0,.694,.713,y-.466,y-.318,0x654039);
      });
      else m.box(x,z,.497,.51,.326,y-.266,stone);
      m.rect(x,z,.584,.587,y-.21);
      post(m,x,z,.223,y,head+.064,red,false);
    }
    const x=side*5.061;
    m.box(x,0,5.829,d-.068,-.213,y-.181,0xc8b9a2);
    m.rect(x,0,5.833,d-.055,y-.17);
    m.box(side*2.161,0,.257,d,.111,2.662,brown);
    if(m.near)for(let i=-2;i<=2;i++){
      const x=side*2.047,z=1.647*i;
      m.box(x,z,.18,.21,.02,2.735,red);
    }
    for(const a of [0,180]){
      at(m,0,0,a,()=>{
        if(m.near)for(let j=1;j<=2;j++){
          const u=side*j*w/5;
          m.box(u,d/2,2.572,.162,.235,y-.498,brown);
          for(const s of pair){
            const x=u+s*.567,z=d/2+.102;
            m.face([x-.545,.417,z],[x+.545,.417,z],[x+.545,y-.614,z],[x-.545,y-.614,z],
              0xccedd7,TEX.dorm,patch(45,4,37,118));
          }
        }
      });
    }
    at(m,0,0,side*90,()=>{
      for(const q of pair)post(m,q*d/6,w/2,.197,y,head+.156,red,false);
      brackets(m,d,w/2,3,head,eave-.54,false);
    });
  }
  tray(m,w+1,d+1.046,y-.397,y,red);
  m.rect(0,0,w+1,d+1.046,eave+2.536,y-.397);
  m.box(0,0,w-.109,d-.1,y,head+.216,0xd7c9a3);
  for(const a of [0,180])at(m,0,0,a,()=>{
    if(m.near){
      for(let i=-2;i<=2;i++){
        const x=i*w/5;
        m.box(x,d/2,2.616,.167,y+.318,head-.162,brown);
        for(let j=-1;j<=1;j++){
          const t=x+j*.791;
          panel(m,t,d/2+.096,.729,y+.461,head-.239,lattice,0xd6ebdc);
          m.box(t,d/2+.108,.692,.042,y+.482,y+.873,0x539484);
        }
      }
      m.box(0,d/2+.164,w,.184,y+.297,y+.422,red);
      m.box(0,d/2,w,.181,head-.17,head,red);
    }
    brackets(m,w,d/2,5,head,eave-.517,false);
    if(!a)sign(m,'manse',d/2+1.159,head+.162,2.2,.747);
  });
  if(m.near){
    for(let j=-3;j<=3;j++)m.box(0,j*1.24,4.319,.231,y-.526,y-.352,green);
    for(let i=-1;i<=1;i++)m.box(1.507*i,0,.213,d+.931,y-.62,y-.495,brown);
    passage(m,y);
    promenade(m,0,-4.773,14,.73,.002);

  }
  tray(m,w+.811,d+.839,head+.247,eave+.23,green);
  roof(m,20.8,12.08,eave,2.861,{fine:true,color:0x464a55});
  soffit(m,20.8,12.08,eave,2.861,true,false);
}

// Cloister to the west. The OSM relation includes an open inner courtyard.
function cloister(m) {
  const w=20.12,d=20.061,gate=3.241;
  quarters(m,0,-7.211,w,5.717,0);
  for(const s of pair){
    quarters(m,s*6.577,.092,11.671,6.412,s*90);
    const width=(w-gate)/2,x=s*(gate+width)/2;
    m.box(x,7.11,width-.347,4.409,-.431,.279,granite);
    m.box(x,7.11,width-.696,4.102,.279,3.465,ivory);
    m.rect(x,7.11,width-.401,4.325,4.321);
    for(const q of pair)post(m,s*gate/2,7.102+q*2.054,.171,0,3.42,red,true);
    if(m.near)for(const q of pair) {
      const u=x+q*1.751;
      m.box(u,9.192,2.783,.217,.238,2.785,brown);
      for(const b of pair)panel(m,u+b*.622,9.315,1.147,.41,2.618,lattice);
      post(m,x+q*3.515,9.188,.154,.272,3.49,red,false);
    }
  }
  m.box(0,7.11,w-.86,5.074,3.164,3.744,green);
  m.rect(0,7.11,w-.86,5.074,4.388,3.161);
  at(m,0,7.11,0,()=>roof(m,w,d-14.117,3.673,1.691,{gable:true}));
  flagstone(m,0,1.109,7.533,9.651,.037,0xa59174);
}

// Two old broadleaved trees survived beside Singye's pagoda. Keep their
// branching silhouettes in winter when the leaf range is hidden.
function templeTree(m,x,z,y,h,seed) {
  at(m,x,z,seed,()=>{
    const dark=0x604535;
    m.rect(0,0,.684,.661,y+h*.391);
    m.ring(0,0,.376,.349,y-.187,.227,.209,y+h*.317,dark,m.near?8:5,null);
    if(!m.near){
      m.beam([0,y+h*.294,0],[.224,y+h*.854,0],.284,dark);
      m.foliage(()=>stoneHeap(m,0,0,y+h*.611,3.785,3.254,h*.429,0x51693b,seed));
      return;
    }
    for(let i=0;i<6;i++){
      const a=i*2.467+seed,r=1.773+.73*sin(a*2);
      const p=[0,y+h*(.281+.081*sin(a)),0];
      const elbow=[r*.574*sin(a),p[1]+1.177+.391*cos(a),r*.519*cos(a)];
      const q=[r*sin(a),y+h*(.594+.104*sin(a*.76)),r*cos(a)];
      const tip=add(q,[.811*sin(a+.339),1.116,.834*cos(a+.378)]);
      m.beam([0,y+.531,0],[.777*cos(a),y-.077,.644*sin(a)],.246,0x594031,5);
      m.beam(p,elbow,.243,dark,6);
      m.beam(elbow,q,.187,0x503e31,5);
      m.beam(q,tip,.121,0x593e2c);
      for(const s of pair){
        const f=a+.925*s;
        const twig=add(q,[.964*sin(f),.926+.391*s,.915*cos(f)]);
        m.beam(mix(elbow,q,.699),twig,.102,dark);
        m.beam(twig,add(twig,[.49*sin(f),.664,.471*cos(f)]),.062,0x654934);
      }
      m.foliage(()=>{
        stoneHeap(m,q[0],q[2],q[1]-.237,1.915,1.598,2.574,tint(0x597739,.951+.107*cos(a)),a);
        stoneHeap(m,tip[0],tip[2],tip[1]-.352,1.673,1.416,1.632,tint(0x718446,.943+.104*sin(a)),a+2);
      });
    }
    m.foliage(()=>stoneHeap(m,.071,-.13,y+h*.731,2.135,1.874,h*.336,0x638044,seed+7));
  });
}

function singyeCourt(m,y) {
  // Seven risers from the level of the two gates to the upper shrines.
  const z=18.713;
  m.box(3,2.162,97.517,33.102,-.66,y-.157,0xaa9882,TEX.stone,1.524,.402);
  m.box(3,2.162,97.672,33.184,y-.157,y,stone,0,1,1,0xb4a289);
  m.tread(3,2.162,97.672,33.184,y);
  for(const [x,w] of [[0,5.295],[-19.27,3.656],[17.32,2.239],[33.616,3.123]]){
    stair(m,x,z+.041,w,0,y,7,.46);
    for(const s of pair){
      const u=x+s*(w/2+.213);
      m.box(u,z+1.698,.383,3.46,-.176,.276,granite);
      m.beam([u,y+.035,z+.173],[u,.254,z+3.298],.367,stone);
      m.rect(u,z+1.743,.41,3.463,y+.205);
    }
  }
  at(m,.079,11.776,0,()=>pagoda(m,y,false));
  for(const s of pair){
    hedge(m,s*8.673,17.293,6,1.046,y,s+3,0,.422);
    bankPlants(m,s*8.721,17.051,31,0,s+4,y);
    templeTree(m,s*10.635,11.738,y,8.695+s*.427,s*7);
  }
  for(const [x,z,h] of [[-40.525,6.873,7.334],[-25.456,13.556,8.064],[25.29,14.132,7.113],[37.922,11.674,8.776]])
    pineTree(m,x,z,y,h,17*z);
  if(m.near){
    for(const s of pair)for(let j=0;j<6;j++) {
      const x=3.076*s,z=8.411+j*1.591;
      flagstone(m,x,z,2.22,1.523,y+.032,j%2?0xbfae93:0xc1b49d);
    }
    terrace(m,y);
    promenade(m,.138,22.339,27,.727,.037);
    promenade(m,.584,52.144,24,.729,-.019);
  }
}

export function singye(m) {
  const y=1.26;
  flagstone(m,1.246,37.841,79.113,64.721,.024,0xad9d81);
  singyeCourt(m,y);
  taeung(m,y);
  at(m,17.415,15.726,-4.31,()=>bellhouse(m,y));
  at(m,.836,46.722,2.63,()=>manse(m));
  at(m,-24.801,36.168,5.89,()=>cloister(m));
  for(const [x,z,w,d,a] of [[-18.739,-.341,11.771,6.431,.568],[-34.4,-.341,11.438,8.092,2.028],
    [13.998,.516,7.569,6.534,1.687],[27.068,5.27,12.086,7.015,-2.479],[43.11,5.128,11.993,8.604,-1.721]]){
    at(m,x,z,a,()=>mountainHall(m,w,d,3,{base:y,steps:3,rise:w>9?2.128:1.706,shaft:w>9?2.908:2.403,
      cap:1.26,gable:x!==43.11,color:0x52545c}));
  }
  at(m,21.841,37.55,92.419,()=>mountainHall(m,19.527,12.128,5,{steps:4,rise:2.414,shaft:2.977,
    cap:1.538,bays:3,gable:true,color:0x444955}));
  quarters(m,20.726,-8.612,5.151,4.114,7.271,y);
  quarters(m,-33.594,10.625,7.557,4.914,-.988,y);
  quarters(m,26.565,67.073,12.159,6.99,13.348);
  for(const s of pair){
    hedge(m,11.789*s,57.87,8,1.32,0,s+4);
    pineTree(m,9.974*s,58.978,0,9.24+s*.77,s*131);
    pineTree(m,12.01*s,32.92,0,8.749+s*.553,s*94);
    hedge(m,11.733*s,33.226,7,1.051,0,s+7,90);
    grove(m,s<0?-43.073:40.43,39.84,11,s*123,0,90);
  }
  grove(m,-4.911,-9.431,11,47,y);
}

// Podok Hermitage. The shrine stands halfway up a jointed rock wall. The
// granite slabs slope upward to the viewer's right, leaving air
// under the projecting front corner where the single copper post stands.
const upper=18.5, porch=14.1;
function bluff(m) {
  // x, toe, depth at the shoulder, lip of the upper shelf, shelf height.
  const stations=[
    [-24,2.57,.41,-6.84,15.17],[-20.37,3.38,1.63,-4.55,17.74],[-16.28,5.26,3.09,.74,17.44],
    [-13.55,5.44,4.51,1.33,17.17],[-11.84,4.51,3.97,.76,18.31],[-8.37,4.78,3.56,.86,20.77],
    [-6.23,4.14,2.44,1.67,18.98],[-4.98,4.28,2.56,1.23,16.26],[-3.42,4.48,2.9,1.76,15.66],
    [-2.23,4.91,3.579,1.98,15.84],[-1.48,5.19,3.077,1.69,13.58],
    [-.733,5.286,2.903,1.32,13.178],[1.24,5.12,3.124,1.4,13.82],
    [2.711,5.462,4.028,3.11,13.789],[3.274,5.609,4.589,4.012,13.98],
    [5.976,6.839,4.954,4.094,13.92],[6.672,7.5,5.421,3.046,17.65],
    [8.63,8.481,5.877,2.44,18.438],[12.354,8.88,6.984,1.64,17.819],
    [15.22,10.39,6.74,1.207,16.48],[16.942,10.14,5.74,-1.219,15.92]
  ];
  const beds=m.near?[-1,-.748,-.622,-.591,-.423,-.351,-.138,0,.036,.142,.32,.425,.618,.651,.861,1]:[-1,0,.571,1];
  function node(i,j){
    const [x,toe,shelf,edge,h]=stations[i],a=beds[j];
    const b=max(h*.27,min(h*.716,6.791+.436*x+.147*sin(x*.742)));
    const delta=a===0||abs(a)===1?0:1;
    const y=a<0?b+a*(b+1.72):b+(h-b)*a;
    const z=a<0?shelf+a*(shelf-toe):shelf+(edge-shelf)*a;
    const joint=j===3||j===8||j===12;
    return [x+delta*.156*sin(x+4*a),y+delta*.059*sin(x*1.388+a*5),
      z+delta*(.137*sin(j*2.6+i*.622)+.084*sin(i*4+j)+(joint?.093:0))];
  }
  for(let i=0;i<stations.length-1;i++){
    for(let j=1;j<beds.length;j++){
      const a=node(i,j-1),b=node(i+1,j-1),p=node(i,j),q=node(i+1,j);
      const c=tint(i<8?0xb4ae9e:i<15?0xcfbaa2:0xb4ab94,.975+.066*sin(i*2.116+j*.652));
      if(!m.near){
        m.face(a,b,q,p,c);
        continue;
      }
      mineral(m,a,b,q,p,c,i*2.103+j*.341);
      if(j===1)continue;
      // A thin joint follows a shared edge. Occasional thicker lips and
      // splinters tilt outward from that same edge rather than floating.
      const main=j===4||j===7||j===9||j===13;
      const lip=(v,dy,dz)=>[v[0],v[1]+dy,v[2]+dz];
      if(main||cos(i*.743+j)>.38){
        const u=lip(a,0,.037),v=lip(b,0,.037);
        const top=lip(a,.033+.042*sin(i+j)**2,.079),end=lip(b,.065,.067);
        m.face(u,v,end,top,main?0x655649:0x9b8b76);
        if(main){
          const high=lip(a,.137,.023),far=lip(b,.134,.023);
          m.face(top,end,far,high,0xd7c4a6);
          if(i===0)m.tri(u,top,high,0x958065);
          if(i===stations.length-2)m.tri(v,end,far,0x897660);
        }
      }
      if(sin(i*2.11-j*.93)>.39){
        const u=lip(mix(a,p,.283),0,.046),v=lip(mix(a,p,.719),0,.035);
        const w=lip(mix(b,p,.733),0,.086);
        m.tri(u,v,w,tint(c,.866));
        m.tri(u,lip(mix(a,p,.187),0,.02),w,tint(c,.715));
      }
    }

    const a=stations[i],b=stations[i+1],j=beds.length-1;
    const p=node(i,j),q=node(i+1,j);
    const back=u=>[u[0],min(u[1],upper-.16),-5.358];
    m.face(back(p),back(q),q,p,0x847d67);
    m.block([[a[0],-3.661],[b[0],-3.661],[b[0],b[1]],[a[0],a[1]]],
      min(a[4],b[4])-.056);
  }
  // Layered covering stones at the two edges of the raised trail.
  for(const [x,z,y,w,d,h,seed] of [[-15.1,1.46,6.117,5.46,3.341,10.574,2],
    [-7.971,1.271,6.586,3.22,2.104,11.711,5],[-4.08,1.041,8.77,2.526,1.546,5.584,11],
    [-2.639,1.371,13.242,1.357,1.271,2.433,26],[6.677,3.113,4.512,3.27,1.711,8.251,7],
    [11.54,3.817,6.166,5.47,3.559,10.229,18],[14.648,4.19,7.113,3.132,4.812,9.543,12]])
    stoneHeap(m,x,z,y,w,d,h,0xb8ad95,seed,true);
}

// A diagonal shelf below the recess is exposed through the gaps in the
// hanging vegetation. The toe and joints away from the post are inferred.
function crag(m) {
  if(!m.near){
    stoneHeap(m,-5.37,-1.311,14.168,2.871,3.359,6.422,0xb5a994,13);
    stoneHeap(m,6.954,-.917,14.728,.87,3.066,5.626,0xbdb096,11);
    return;
  }
  const runs=[
    [[-6.41,2.133,4.29],[-4.214,3.235,4.301],[-2.383,4.432,4.319],[-.809,5.434,4.138],[.741,6.26,3.418]],
    [[-4.44,5.183,3.69],[-3.485,5.617,3.56],[-1.546,5.927,3.226],[-.438,6.272,3.095],[1.314,7.307,3.178]],
    [[-.243,8.249,2.963],[.925,8.831,3.235],[2.445,9.728,3.923],[3.388,10.434,4.731],[6.14,11.826,4.861]],
    [[-.968,10.211,2.622],[.139,10.736,2.468],[1.648,11.772,2.771],[3.043,12.711,4.134],[4.973,13.424,4.434]],
    [[-8.63,11.719,3.183],[-5.253,13.039,2.806],[-3.962,13.809,2.532],[-2.444,14.882,2.423],[-1.598,15.762,2.218]]
  ];
  for(const [k,path] of runs.entries())for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],p=add(a,[0,.172,.04]),q=add(b,[0,.127,.05]);
    const sink=(v,h)=>add(v,[0,h,-.738]);
    mineral(m,sink(a,-.814),sink(b,-.781),b,a,0xb7a48b,i-k);
    m.face(a,b,q,p,0x7e6b52);
    mineral(m,p,q,sink(b,.894),sink(a,.832),0xd0bba0,k+i*2.92);
  }
  // Low pockets of shade and trailing plants cling to the wet joints.
  for(const [x,y,z,n] of [[-4.824,3.13,4.314,6],[-2.913,5.789,3.545,5],[2.548,9.853,4.061,8],
    [3.691,10.694,4.773,7],[-4.197,13.923,2.632,6],[5.657,12.3,4.841,7]]){
    for(let i=0;i<n;i++){
      const t=x+4.23*i,u=x+i*.161,v=y+.092*i,w=z+.09*sin(t);
      const end=[u+.221*sin(t),v-.35-.639*cos(t*3.64)**2,w+.285];
      m.beam([u,v,w-.31],end,.049,0x5a6140);
      for(let k=0;k<5;k++){
        const a=mix([u,v,w],end,k*.192),s=k%2?1:-1;
        const p=add(a,[s*.227,-.178,.156]),q=add(a,[s*.041,-.216,.245]);
        m.tri(a,p,q,tint(k%2?0x6b813d:0x416039,.924+.17*sin(k+t)));
        m.tri(p,q,add(a,[.047,-.39,.235]),0x4b6637);
      }
    }
  }
  // Rocky shoulders interrupt the retaining face of the higher path.
  for(const [x,z,y,w,d,h,i] of [[-5.37,-1.311,14.168,2.871,3.359,6.422,13],
    [-2.789,-.814,13.071,1.573,3.504,4.826,2],
    [7.274,-.433,14.715,1.158,3.755,4.361,37],
    [-.119,1.585,10.173,1.171,.709,2.883,9]])
    stoneHeap(m,x,z,y,w,d,h,0xb5a994,i,true);
  const wall=[
    [2.248,12.984,3.562],[2.881,13.597,4.111],[3.382,14.008,4.416],
    [4.315,14.041,4.547],[4.692,14.011,4.357],[5.846,14.023,4.843]
  ];
  for(let i=1;i<wall.length;i++){
    const a=wall[i-1],b=wall[i];
    const p=v=>add(v,[.119,-1.729,-.53]),q=v=>add(v,[.07,-.141,-1.491]);
    mineral(m,p(a),p(b),b,a,0xbeb19c,i*5);
    mineral(m,a,b,q(b),q(a),0xd8c7aa,-i);
  }
  for(const [x,z,y,w,d,h,i] of [
    [2.937,1.08,13.134,.551,1.327,4.467,1],[2.712,-.276,15.423,.761,1.523,3.187,3],
    [6.954,-.917,14.728,.87,3.066,5.626,11],[6.943,2.552,13.126,.928,2.111,4.622,37],
    [6.948,3.94,14.748,.882,1.672,3.574,14],[7.344,.492,17.672,1.034,1.457,2.337,2]]){
    stoneHeap(m,x,z,y,w,d,h,i>30?0x5c703b:0xbdb096,i,i<=30);
  }
  for(let i=0;i<7;i++) {
    const s=sin(1.487*i),x=4.992+.241*i,t=13.58+.241*s,z=4.791+.224*cos(i);
    m.beam([x,t-.583,z-.738],[x+.331,t+.094,z+.164],.083,brown);
    stoneHeap(m,x,z,t,.644,.51,.578,tint(0x566936,1+s*.117),i*1.35);
  }
}

function suspension(m,a,b,drop,width,color) {
  const p=s=>up(mix(a,b,s),-drop*s*(1-s)*4);
  const n=m.near?12:3;
  for(let j=0;j<n;j++)m.beam(p(j/n),p((j+1)/n),width,color,5);
}

// A projecting weather canopy above the bottom beam and a paljak above
// the door form the lower part of the silhouette. The intermediate gable
// faces forward and a complete hipped roof covers the rock at the back.
function hood(m,w,z,y) {
  const n=m.near?18:6;
  const point=u=>[u*w/2,y+.202*u**4,z];
  for(let i=0;i<n;i++){
    const a=i*2/n-1,b=a+2/n,p=point(a),q=point(b);
    const u=add(p,[0,.294,-.709]),v=add(q,[0,.294,-.709]);
    m.face(p,q,v,u,0x797664,TEX.tile,m.near?single:undefined);
    m.face(up(p,-.137),up(q,-.137),q,p,brown);
    if(!m.near)continue;
    m.face(up(p,-.228),up(q,-.228),up(q,-.137),up(p,-.137),0x7d463a);
    m.face(up(p,-.226),up(q,-.226),up(v,-.141),up(u,-.141),0x684939);
    m.beam(up(p,.031),up(u,.035),.099,0xaba698,6);
    const r=add(p,[0,.016,.043]);
    const t=add(q,[0,.016,.043]);
    m.face(up(r,-.144),up(t,-.144),up(t,.057),up(r,.057),0xe4dcbd,TEX.dorm,patch(87,56,15,18));
    if(!i)m.face(up(p,-.228),up(u,-.141),u,p,brown);
    if(i===n-1)m.face(up(q,-.228),up(v,-.141),v,q,brown);
  }
}

function pitched(m,w,d,y,h) {
  const n=m.near?10:4;
  for(const s of pair){
    const p=(i,z)=>[s*w*i/2,y+h*(1-i*(1.198-.198*i)),z];
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n,r=p(a,d/2),t=p(b,d/2);
      // The tile channels descend the slope, perpendicular to the gable.
      if(m.near)for(const v of [0,d/2])
        m.face(p(b,v),p(b,v-d/2),p(a,v-d/2),p(a,v),0x706d68,TEX.tile,verge);
      else m.face(t,p(b,-d/2),p(a,-d/2),r,0x706d68,TEX.tile);
      const v=q=>[q[0],y-.487,q[2]-.103];
      m.face(v(r),v(t),t,r,tint(0x773f36,j%2?1:.924));
      if(m.near){
        m.beam(up(r,.043),up(t,.043),.122,0x827e70);
        m.beam(up(r,-.116),up(t,-.116),.103,0xd2cbb6);
        m.beam(v(t),up(t,-.098),.033,0x50352d);
      }
    }
    if(m.near) {
      for(let i=0;i<n;i++){
        const a=p(i/n,d/2+.029),b=p((i+1)/n,d/2+.029);
        m.face(up(a,-.141),up(b,-.141),up(b,.054),up(a,.054),0xcbc8b7,TEX.dorm,patch(87,56,15,18));
        const u=up(a,-.418),v=up(b,-.418);
        m.face(u,v,up(b,-.238),up(a,-.238),0xab8e70,TEX.dorm,carving);
      }
      for(let i=0;i<13;i++){
        const z=d/2-(i+.55)*d/13;
        m.beam(p(1,z),p(.753,z),.079,0xa9a08e,6);
      }
      const a=p(1,d/2),b=p(1,-d/2);
      const u=p(.77,d/2),v=p(.77,-d/2);
      m.face(up(a,-.187),up(b,-.187),b,a,ivory,TEX.dorm,caps);
      m.face(up(a,-.187),up(b,-.187),up(v,-.241),up(u,-.241),0xb2947b,TEX.dorm,rafters);
      m.beam(up(a,-.198),up(b,-.198),.135,0x683d2d);
    }
  }
  m.beam([0,y+h+.039,d/2],[0,y+h+.039,-d/2],.168,0x6d6559,6);
}
function hip(m,w,d,y,h) {
  const n=m.near?8:4,D=d/2,W=w/2;
  const p=(u,t)=>[u*(W-t*D),y+h*(.69*t+.31*t*t)+(.42-.192*t)*u**4,D*(1-t)];
  const end=(u,t)=>[u*D*(1-t),y+h*(.69*t+.31*t*t)+(.42-.192*t)*(u**4*(1-t)+t),W-t*D];
  function face(f,pointed){
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1;
      for(const j of [0,1,2]){
        const u=f(a,j/3),v=f(b,j/3),p=f(a,(j+1)/3),q=f(b,(j+1)/3);
        if(j===2&&pointed)m.tri(u,v,p,0x615f58,TEX.tile,m.near?tiled:undefined);
        else m.face(u,v,q,p,0x6a6864,TEX.tile,m.near?tiled:undefined);
        if(i===0&&m.near&&!pointed){
          for(const s of pair)m.beam(up(f(s,j/3),.069),up(f(s,(j+1)/3),.069),.16,charcoal);
        }
      }
      const u=f(a,0),v=f(b,0);
      if(m.near){
        m.face(up(u,-.183),up(v,-.183),v,u,ivory,TEX.dorm,caps);
        const r=t=>[t[0]*.518,y-.719,t[2]*.518];
        m.face(r(u),r(v),up(v,-.183),up(u,-.183),0x977c59,TEX.dorm,rafters);
        m.beam(up(u,.026),up(f(a,.199),.018),.082,0xb5ac96,6);
      }
    }
  }
  for(const k of [0,180])at(m,0,0,k,()=>{
    face(p,false);
    at(m,0,0,90,()=>face(end,true));
    if(!k&&m.near)for(let i=0;i<n;i++)m.beam(up(p(2*i/n-1,1),.108),up(p(2*(i+1)/n-1,1),.108),.221,charcoal);
  });
}

// A short necklace of alternating forged links tied to the two timber
// jambs. The sag and the locations of the iron straps are estimated.
function tie(m,a,b,sag) {
  const at=t=>up(mix(a,b,t),-sag*t*(1-t)*4);
  const n=round(hypot(...diff(a,b))/.137);
  const unit=v=>scale(v,1/hypot(...v));
  for(let i=0;i<n;i++){
    const center=at((i+.5)/n);
    const d=unit(diff(at((i+1)/n),at(i/n)));
    const u=unit([-d[2],0,d[0]]);
    const v=unit([-d[0]*d[1],1-d[1]*d[1],-d[2]*d[1]]);
    const across=add(scale(u,i%2?.838:-.431),scale(v,i%2?.546:.902));
    const point=(j,inner)=>{
      const angle=j*TAU/6;
      return add(center,add(scale(d,cos(angle)*(inner?.066:.104)),scale(across,sin(angle)*(inner?.032:.066))));
    };
    for(let j=0;j<6;j++)m.face(point(j),point(j+1),point(j+1,true),point(j,true),j<3?0x766b54:0x514c40);
  }
}

// The height from the granite socket to the bearing is 7.30 m. The
// casing is darkened above the foot, with narrow battens at the joins.
const postX=-1.744,postZ=3.467,postFoot=6.44,bearing=postFoot+7.3;
function copper(m) {
  const x=postX,z=postZ;
  if(!m.near)return m.ring(x,z,.138,.138,postFoot,.123,.123,bearing,0x75817b,7);
  at(m,x,z,0,()=>{
    const rings=[[postFoot,.159],[postFoot+.086,.161,0x76664f],[postFoot+.113,.135,0x998568]];
    for(let i=1;i<=7;i++){
      const a=postFoot+i*.978,r=.138-.003*i;
      const patina=k=>tint(i%2?0x77877e:0x818d86,.968+.082*sin(i*1.33+k*.71));
      rings.push([a-.037,r,patina],[a-.014,r+.021,0xa19276],
        [a+.036,r+.019,0x81755d],[a+.061,r,0x5c7467]);
    }
    rings.push([bearing-.223,.119,0x789383],[bearing-.184,.161,0x977857],[bearing,.159,0x827961]);
    lathe(m,14,rings);
  });
}

function socket(m) {
  const x=postX,z=postZ;
  const nodes=[[-2.868,4.415,4.292],[-2.279,5.114,4.303],[-1.705,5.839,4.127],
    [-.965,6.241,3.856],[-.427,6.306,3.737],[-.071,6.469,3.298]].map(([u,v,w])=>[u-.858,v,w]);
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i],p=add(a,[0,-.157,-.885]),q=add(b,[0,-.157,-.885]);
    const u=add(a,[0,-1.25,.026]),v=add(b,[0,-1.25,.026]);
    const c=add(u,[0,-1.066,-.68]),d=add(v,[0,-1.066,-.68]);
    if(m.near){
      mineral(m,u,v,b,a,0xb9ab92,i);
      mineral(m,a,b,q,p,0xcdbd9f,-i);
      mineral(m,c,d,v,u,0xac9b82,i*4);
    }else m.face(u,v,b,a,0xc9b899);
  }
  m.box(x,z,.484,.551,5.981,6.349,0xac9f80);
  m.box(x,z,.571,.611,6.349,postFoot,0xcfbea4);
  m.rect(x,z,.327,.326,bearing);
}

// AKS E0070871. The exposed strip of floor is 3.35 by 0.85 m.
function shrine(m) {
  const x=postX,z=postZ,foot=postFoot;
  socket(m);

  m.box(0,2.101,4.624,2.977,bearing,porch-.155,0x563726);
  m.box(0,2.048,4.768,3.247,porch-.155,porch,0x96614b);
  m.box(0,3.051,3.35,.85,porch,porch+.064,0xaa7554);
  if(m.near) {
    for(let i=-4;i<=4;i++){
      const x=i*.509;
      m.box(x,1.984,.438,2.743,bearing-.078,bearing+.032,i%2?0x74503d:0x674838);
      m.box(x,3.399,.369,.286,bearing-.028,bearing+.078,0x78523c);
    }
    for(let i=-5;i<=5;i++)m.box(i*.298,3.047,.276,.833,porch+.037,porch+.081,i%2?0xad8058:0x9c704f);
    m.box(x,z,.468,.382,bearing-.026,bearing+.082,0x674b3a);
    m.box(0,z,4.561,.286,bearing-.042,bearing+.145,brown);
    m.beam([x,foot+6.549,z],[x+.71,bearing-.046,z],.093,0x614838);
    for(const s of pair)m.beam([s*2.249,bearing-.049,1.076],[s*2.151,bearing-.037,3.419],.137,0x4f4031);
  }
  const front=2.54,head=porch+1.552;
  m.box(0,.049,3.356,4.944,porch+.041,head+.513,0x886555);
  m.box(-.687,-1.979,4.48,3.097,head+.407,18.348,0xb5a68e);
  m.rect(0,0,3.778,5.411,18.325);
  for(const s of pair)post(m,s*1.675,front,.112,porch,head+.219,red,false);
  m.box(0,front,3.121,.141,porch+.142,head-.187,0xb1b2a7);
  m.box(0,front+.051,3.392,.155,porch+.053,porch+.169,0x943f32);
  m.box(-.439,front+.11,.813,.123,porch+.17,head-.154,0x683d32);
  if(m.near) {
    panel(m,-.439,front+.213,.57,porch+.239,head-.281,transom,0xbfc4b7);
    for(let j=-4;j<=4;j++){
      const u=j*.307;
      if(abs(u+.42)<.433)continue;
      m.box(u,front+.081,.036,.038,porch+.182,head-.201,0x909082);
    }
    for(const s of pair){
      const a=[s*1.681,porch+.946,2.681],b=[s*.284,porch+.379,3.523];
      const c=[s*1.641,porch+.521,2.731],d=[s*.284,porch+.239,3.523];
      m.beam([s*1.661,porch+.444,front],[s*1.67,porch+.993,front],.256,0x854335);
      m.beam([s*.284,porch-.198,3.512],[s*.284,porch+.451,3.524],.054,0x524638);
      m.beam([s*.284,bearing-.147,3.613],[s*.284,porch+.157,3.613],.057,0x493b33);
      tie(m,a,b,.128);
      tie(m,c,d,.08);
      m.beam([s*1.678,head-.17,2.61],[s*2.329,head+.411,3.347],.206,brown);
      m.beam([s*1.662,head+.102,2.489],[s*2.211,head+.346,3.477],.181,jade);
      m.box(s*1.676,front,.329,.537,head-.162,head+.065,0x614332);
      panel(m,s*1.676,front+.299,.327,head-.162,head+.065,patch(122,105,43,24),0xc4aa88);
    }
    m.beam([-.321,porch+.374,3.523],[.321,porch+.374,3.523],.048,0x4f4131);
    m.beam([-.329,porch+.227,3.523],[.329,porch+.227,3.523],.049,0x6a523e);
    for(const s of pair){
      m.box(s*1.708,.173,.12,4.351,head-.172,head-.094,brown);
      m.box(s*1.709,.17,.131,4.372,porch+.098,porch+.196,brown);
    }
    m.box(1.7,1.301,.119,1.491,porch+.13,head-.166,lacquer);
    m.box(0,front+.207,3.139,.037,head-.171,head-.078,brown);
    m.box(0,front+.223,3.176,.051,porch+.155,porch+.207,red);
    for(const s of pair) {
      m.box(1.714,1.301+s*.781,.143,.168,porch+.151,head-.112,lacquer);
      const p=[s*1.319,head-.226,front+.271],q=add(p,[.194,0,0]);
      m.face(p,q,up(q,.148),up(p,.148),0xc4ad8e,TEX.dorm,carving);
    }
    at(m,1.784,1.319,-90,()=>panel(m,0,0,1.36,porch+.181,head-.214,transom));
  }
  m.box(0,.727,3.466,4.042,head-.223,head+.393,green);
  brackets(m,3.39,front,1,head-.217,head+.457,false);
  at(m,-.439,0,0,()=>sign(m,'podok',front+.698,head-.341,.922,.366));
  hood(m,4.803,3.819,porch+.136);
  at(m,0,2.061,0,()=>{
    smallRoof(m,6.071,4.586,16.496,.939,0x565557,true);
    soffit(m,6.071,4.586,16.496,.939,false);
  });
  m.box(0,-.111,4.191,4.731,16.363,17.737,0x724535);
  at(m,0,1.434,0,()=>pitched(m,4.264,3.463,16.943,1.004));
  at(m,0,.589,0,()=>pitched(m,5.335,3.728,17.579,1.251));
  at(m,-.638,-1.851,0,()=>hip(m,6.421,4.321,18.17,1.338));
}

function rockRail(m,x,z,w,y,angle) {
  at(m,x,z,angle,()=>{
    const n=m.near?max(1,round(w/1.572)):1;
    for(let i=0;i<=n;i++){
      const u=(i/n-.5)*w;
      m.disc(u,0,.054,y-.117,y+.923,0x5a5c53,6);
      if(m.near)m.disc(u,0,.083,y+.87,y+.96,0x948164,6);
      if(i===n)continue;
      m.beam([u,y+.857,0],[u+w/n,y+.857,0],.09,0x60523f,6);
      if(m.near)suspension(m,[u,y+.516,0],[u+w/n,y+.516,0],.114,.039,0x615746);
    }
    m.rect(0,0,w,.13,y+.929);
  });
}

// A narrow contour route links the lower viewpoint with the higher trail.
// The visible descent to the cave is separate from this interpretive path.
function flight(m,x,z,w,y,t,n,d) {
  const riser=(t-y)/n,run=d/n;
  if(m.near) {
    for(let i=0;i<n;i++){
      const h=t-i*riser,v=z+(i+.5)*run;
      const p=(s,f)=>[x+s*w/2,h,v+f*run/2];
      const a=p(-1,1),b=p(1,1),c=p(1,-1),q=p(-1,-1);
      const low=u=>up(u,-riser-.059);
      m.face(a,b,c,q,tint(stone,.939+.043*cos(i*1.356)));
      m.face(a,b,up(b,-.064),up(a,-.064),0xc6b79a);
      m.face(up(a,-.064),up(b,-.064),low(b),low(a),0x978a75);
      m.face(a,q,up(q,-.059),low(a),0x9b8f7a);
      m.face(b,c,up(c,-.059),low(b),0x9b8f7a);
      m.tread(x,v,w,run,h);
    }
  } else {
    m.face([x-w/2,y,z+d],[x+w/2,y,z+d],[x+w/2,t,z],[x-w/2,t,z],stone);
  }
  for(const s of pair){
    const u=x+s*w/2;
    m.face([u,-.32,z],[u,-.32,z+d],[u,y-.059,z+d],[u,t-.059,z],0x988d73,TEX.stone);
    const k=m.near?max(2,round(n/5)):1;
    for(let i=0;i<=k;i++){
      const a=z+d*i/k,h=t-(t-y)*i/k;
      if(m.near)m.disc(u,a,.046,h-.162,h+.92,0x5e604f,6);
      if(i===k)continue;
      for(const off of m.near?[.877,.397]:[.877])
        m.beam([u,h+off,a],[u,h+off-(t-y)/k,a+d/k],.074,0x605340,6);
    }
    m.rect(u,z+d/2,.129,d,t+.89);
  }
}

function ascent(m) {
  const x=18.71,top=-4.421,w=2.17;
  // The upper ledge terminates at the surviving trail, 14 cm above grade.
  m.box(1.681,-10.74,37.501,12.638,12.273,upper-.093,0x9c927b,TEX.stone,2.314,.56);
  m.box(1.681,-10.74,37.553,12.639,upper-.093,upper,0xa79d83);
  m.tread(1.681,-10.74,37.553,12.639,upper);
  rockRail(m,-6.439,-4.584,20.412,upper,0);
  rockRail(m,11.469,-4.556,11.577,upper,0);
  rockRail(m,20.26,-10.687,12.115,upper,90);
  const n=103,run=.336,landing=1.589;
  let y=upper,z=top;
  for(const count of [34,34,35]){
    const h=y-count*upper/n;
    flight(m,x,z,w,h,y,count,count*run);
    y=h;z+=count*run;
    if(count===35)break;
    m.box(x,z+landing/2,w+.098,landing,-.3,y,granite,TEX.stone);
    m.tread(x,z+landing/2,w+.098,landing,y);
    for(const s of pair){
      m.beam([x+s*w/2,y+.877,z],[x+s*w/2,y+.877,z+landing],.088,brown);
      m.rect(x+s*w/2,z+landing/2,.147,landing,y+.901);
    }
    z+=landing;
  }
  // A notch on the shrine's right side takes the last, descending flight.
  flight(m,4.691,top,1.806,porch,upper,25,7.018);
  m.box(4.052,3.268,3.328,1.342,12.978,porch,0x8d8170);
  m.tread(4.052,3.268,3.328,1.342,porch);
  rockRail(m,4.198,3.857,2.81,porch,0);
  rockRail(m,5.62,3.185,1.144,porch,90);
  // Stop at the stone reveal, before the low canopy across the entrance.
  rockRail(m,3.473,3.218,1.274,porch,90);
  for(const s of pair){
    for(let i=0;i<8;i++){
      const h=17.089-i*2.121,x0=x+s*2.93,z=1.072+i*4.006;
      stoneHeap(m,x0,z,0,2.098,3.637,h,0xa8a183,i+s*10,true);
      m.rect(x0,z,3.526,4.411,h);
      if(m.near&&i<7)stoneHeap(m,x0+s*.931,z+.197,h*.628,1.703,2.716,h*.262,0x576339,i+6);
    }
  }
  if(m.near)for(let i=0;i<9;i++){
    const u=-12.338+i*3.38;
    m.box(u,-7.233,3.244,2.483,upper-.075,upper+.032,i%2?0xb2a58e:0xb6a891);
  }
}

function cliffGarden(m) {
  // Slabs and compact wind-swept trees on ledges to either side of the slot.
  for(const [x,z,y,w,d,h,i] of [[-20.09,-16.37,17.69,5.473,5.651,14.817,9],
    [-23.37,-10.56,16.643,6.072,4.584,11.714,17],[-18.033,-13.87,17.2,3.14,3.536,10.121,35]]){
    stoneHeap(m,x,z,y,w,d,h,0xb6ae98,i,true);
    m.rect(x,z,w*1.433,d*1.487,y+h);
  }
  for(const [x,z,y,s] of [[-14.674,2.973,13.123,2.571],[-10.213,3.457,14.69,2.066],
    [-9.097,3.438,10.57,2.743],[-6.123,3.515,8.725,1.751],[-4.674,2.222,13.542,1.667],
    [8.083,3.995,13.927,1.774],[9.48,5.245,10.288,2.173],[12.501,7.053,12.384,2.426],
    [12.729,7.621,7.847,2.459],[-16.656,-13.768,22.196,2.274],[-19.3,-7.373,20.244,2.719]]){
    if(!m.near){
      canopy(m,x,z,y-.27*s,s*1.939,s*1.204,s*1.643,0x405637,x);
      continue;
    }
    stoneHeap(m,x,z,y,s*1.4,s,s*1.232,0x405637,x);
    for(let i=-2;i<=2;i++){
      const u=x+i*(x<0?.645:.435)*s,v=z+.44*s*sin(i+x),h=y+.397*s*cos(i*1.31);
      stoneHeap(m,u,v,h,s*.68,s*.779,s*.944,tint(i===2?0x657538:0x49663a,.9+.127*i),i+x);
      m.beam([x,y-.24,z-.84],[u,h+.35,v],.161,0x5a4430);
    }
    for(let i=0;i<4;i++){
      const a=[x+s*.47,y+.59*s,z+s*.43],b=[x+s*(.04+.27*i),y-.327*s,z+s*.741];
      m.beam(a,b,.082,0x526035);
      stoneHeap(m,b[0],b[2],b[1],s*.315,s*.225,s*.496,0x485c31,i);
    }
  }
  if(!m.near){
    m.face([-6.3,.053,23.85],[21.2,.053,26.93],[20.95,.053,37.14],[-6.38,.053,33.84],0xa49b84);
    return;
  }
  // Weathered sheet rock on the approach, with a clear low-level path.
  for(let i=0;i<3;i++)for(let j=0;j<9;j++){
    const point=(u,v)=>[-6.34+u*3.06+.546*cos(v*1.8+u),.053+.018*sin(u*1.09+v*1.12),
      23.856+v*3.327+3.104*sin(u*.199)+.24*cos(v*9+u)];
    const a=point(j,i),b=point(j+1,i),c=point(j+1,i+1),d=point(j,i+1);
    m.face(a,b,c,d,tint(0xb5ac96,.919+.053*sin(j*5+i)));
    m.tri(up(a,.024),up(d,.024),up(mix(d,c,.026),.024),0x7d7059);
  }
  bankPlants(m,4.318,24.491,69,5.7,3.2);
  bankPlants(m,8.175,36.011,94,2.3,12.3);
  for(const [x,z,y,w,d,h,i] of [[-5.832,17.754,0,1.668,2.377,.739,19],
    [-8.257,21.46,0,2.149,2.218,.867,25],[6.82,22.419,0,2.71,2.264,.654,31],
    [10.751,37.73,0,3.68,2.693,.851,47]]){
    stoneHeap(m,x,z,y,w,d,h,0xa29f89,i,true);
    m.rect(x,z,w*1.5,d*1.348,y+h);
  }
}

export function podok(m) {
  bluff(m);
  crag(m);
  cliffGarden(m);
  at(m,.858,0,0,()=>shrine(m));
  ascent(m);
  // Pines on the top shelf, granite at the toe and pockets of vegetation
  // keep the opening from the lookout to the post completely unobstructed.
  for(const [x,z,y,h] of [[-11.561,-3.797,17.342,6.568],[-8.26,-1.124,20.511,6.194],
    [8.18,-.835,18.117,6.838],[12.565,-2.751,17.14,7.411],[-16.87,7.54,0,9.58],
    [-11.785,12.475,0,11.736],[9.264,11.113,0,8.667],[12.014,22.011,0,7.655],
    [-13.618,26.716,0,7.173]])ridgePine(m,x,z,y,h,14*x);
  for(const s of pair){
    for(let i=0;i<6;i++){
      const x=s*(5.847+i*1.911),z=s<0?5.072:7.972;
      const h=2.057+1.313*sin(i+1);
      stoneHeap(m,x,z,0,1.677,1.861,h,0xa9a48f,3*i,true);
      if(m.near)stoneHeap(m,x+.462,z+.242,h*.664,1.734,1.404,1.139,0x516337,11-i);
      m.rect(x,z,2.519,2.556,h);
    }
    grove(m,s<0?-17.493:24.613,16.716,9,s*8,0,90);
    bankPlants(m,s*9.274,15.147,73,90,s+4);
  }
  grove(m,1.115,-21.067,3,27,18.36);
  for(let i=0;i<7;i++){
    const x=-9.367+i*.417,z=18.716+i*1.826;
    stoneHeap(m,x,z,0,.908,.849,.787,0x91917c,i);
  }
  const start=m.data.length;
  at(m,.858,0,0,()=>copper(m));
  burnish(m,start);
}
