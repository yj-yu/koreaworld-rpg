// Three walkable outdoor sites. In each model the principal approach is +Z.
// Shapes and rooflines are original meshes based on OSM and exterior views.
import { burnish } from './bronze.mjs';
import { PI, TAU, TEX, abs, sin, cos, min, max, hypot, mix, tint } from './model-kit.mjs';

const sides=[-1,1],white=0xffffff,linen=0xfcf9eb,ivory=0xf6efdc,stone=0xddd9ce;
const ash=0xb7b3aa,granite=0xcac7be,basalt=0x827d72,iron=0x474841,slate=0x353c3a;
const oak=0x543c2c,umber=0x77563b,ebony=0x342923,ochre=0xdfb981,honey=0xeacb9b;
const gold=0xe5ad51,brass=0x97623a,grass=0x81954b,bush=0x526e3a,leaf=0x749441;
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const bays=(w,n)=>seq(n,i=>w*((i+.5)/n-.5));
const norm=q=>(q-2.304)/251.392;
const uv=(x,y)=>[norm(x),1-norm(y)];
function patch(x,y,w,h){
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const straw=patch(3,3,120,57),reed=patch(3,66,55,61),paper=patch(63,65,60,62);
const homeName=patch(3,131,120,25),chisel=patch(3,161,120,42),frieze=patch(129,131,86,40);
const ashlar=patch(219,131,34,40),mosaic=patch(130,176,61,29);
const lamp=patch(198,176,6,28),cool=patch(210,176,5,28),booth=patch(219,175,34,29);
function face(m,x,z,w,y,h,map,c=white){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,map?TEX.tower:0,map??undefined);
}
function line(m,pts,d,c,n=4){
  for(let i=1;i<pts.length;i++)m.beam(pts[i-1],pts[i],d,c,n);
}
function run(m,a,b,fn){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx),()=>fn(hypot(dx,dz)));
}
function paving(m,x,z,w,d,y,c=granite,pitch=1.42){
  m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    c,m.near?TEX.paving:0,w/pitch,d/(pitch*.76));
}
function platform(m,x,z,w,d,y,t,c=stone,tex=0){
  m.box(x,z,w,d,y,t,c,m.near?tex:0,1.81,.68);
  m.tread(x,z,w,d,t);
}
function lathe(m,x,z,profile,c,n=8,k=1){
  const point=([y,r],a)=>[x+r*sin(a),y,z+r*k*cos(a)];
  const last=profile.length-1;
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    for(let j=0;j<last;j++){
      const p=profile[j],q=profile[j+1];
      m.face(point(p,a),point(p,b),point(q,b),point(q,a),q[2]??c);
    }
    for(const j of [0,last]){
      const p=profile[j];
      if(p[3]!==null)m.tri([x,p[0],z],point(p,j?a:b),point(p,j?b:a),p[3]??c);
    }
  }
}
// A light faceted ellipsoid, also used for shaped evergreen foliage.
function oval(m,x,y,z,w,h,d,c,n=7){
  const a=[x,y-h,z],b=[x,y+h,z],r=(i,k)=>[x+w*.85*sin(TAU*i/n),y+k*h*.46,z+d*.85*cos(TAU*i/n)];
  for(let i=0;i<n;i++){
    const p=r(i,-1),q=r(i+1,-1),u=r(i,1),v=r(i+1,1);
    m.tri(a,q,p,tint(c,.8));m.face(p,q,v,u,c);m.tri(b,u,v,tint(c,1.06));
  }
}
function canopy(m,x,z,h,span,tree=0,floor=0){
  const y=floor+.08,t=[x+span*.14,y+h*.78,z+.2],elbow=[x-span*.09,y+h*.46,z+.14];
  line(m,[[x,floor-.26,z],elbow,t],h*.047,oak);
  m.rect(x,z,h*.055,h*.055,floor+h*.51);
  if(m.near)for(let i=0;i<4;i++){
    const a=i*PI/2+x;
    m.beam([x,floor+h*.112,z],[x+.082*h*sin(a),floor-.011,z+.079*h*cos(a)],h*.027,umber);
  }
  const tones=tree?[0x537338,0x416338,0x678c45]:[0x39573e,0x49683c,0x517341];
  const n=6;
  for(let i=0;i<n;i++){
    const a=i*2.33+tree*.86+(x+z)*.451,dx=sin(a)*span*.59,dz=cos(a)*span*.55;
    const base=[x+dx*.9,y+h*(.435+.054*i+.038*sin(i*x+.137*z)),z+dz*.9];
    if(m.near)line(m,[elbow,base,[x+dx,base[1]+h*.1,z+dz]],h*.029,umber);
    oval(m,x+dx,base[1]+h*.13,z+dz,span*.67,h*(tree?.23:.096),span*.69,tones[i%3],m.near?7:6);
  }
  oval(m,t[0],y+h*.88,t[2],span*.74,h*.165,span*.82,tones[2],m.near?8:5);
}
function flowers(m,x,z,w,y,n,h=.24){
  m.box(x,z,w,.58,y-.06,y+h,bush);
  if(!m.near)return;
  const colors=[0xe7768c,0xdcac54,0xfff2e4,0xe585af,0xc6374c];
  for(const [i,a] of bays(w,n).entries()){
    const q=y+h+.092+.074*sin(i*4.18),p=z+sin(i*2.1)*.19,c=colors[i%5];
    const bud=[x+a,q,p],base=[x+a-.046,y+h-.016,p-.037];
    const tip=(k,r)=>[x+a+r*sin(k*TAU/5+i),q+.052-.084*cos(k*TAU/5+i),p+r*cos(k*TAU/5+i)];
    for(let j=0;j<5;j++){
      const u=tip(j,.183),v=tip(j+1,.183);
      m.tri(bud,u,v,j%2?c:tint(c,.92));m.tri(base,v,u,tint(c,.87));
    }
    m.tri([x+a-.046,q+.04,p],[x+a+.045,q+.036,p],[x+a,q-.01,p+.083],0xf3c144);
  }
}
function lantern(m,x,z,y,h=2.26){
  m.box(x,z,.32,.32,y-.13,y+.23,granite);
  m.box(x,z,.097,.097,y+.23,y+h-.42,slate);
  m.rect(x,z,.29,.29,y+h);
  const q=y+h;
  lathe(m,x,z,[[q-.46,.147],[q-.12,.228],[q-.04,.28,slate],[q,.1,stone]],linen,m.near?8:5);
  if(m.near)for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
    m.face([-.092,q-.433,.158],[.092,q-.433,.158],[.14,q-.142,.233],[-.14,q-.142,.233],white,TEX.tower,lamp);
    m.beam([-.1,q-.44,.15],[-.15,q-.1,.22],.036,iron);
  });
}

// Rounded thatch built from successively dressed courses. The corners rise
// slightly above the eaves and the binding ropes follow the actual hip.
function thatch(m,w,d,y,h,stacks=false){
  const ridge=max(.82,w-d*.89),rows=m.near?[
    [0,.94,.92,.015],[.11,.992,.98,.01],[.23,1,1,.075],[.38,.96,.957,.26],
    [.56,.82,.803,.47],[.77,.52,.51,.67],[.935,.23,.19,.86],[1,.083,.067,1]
  ]:[[.025,.976,.96,0],[.28,1,1,.18],[.6,.79,.77,.52],[1,.12,.092,1]];
  const arcs=m.near?3:1;
  function loop([t,u,v],offset=0){
    const a=(ridge+(w-ridge)*u)/2+offset,b=d*v/2+offset,r=min(.84,.65*b,.24*a);
    const out=[];
    for(let i=0;i<4;i++){
      const dx=i===0||i===3?1:-1,dz=i<2?1:-1;
      for(let j=0;j<=arcs;j++){
        const angle=(i+j/arcs)*PI/2;
        const x=dx*(a-r)+r*cos(angle),z=dz*(b-r)+r*sin(angle);
        const q=(.122*(abs(x)/a)**2+.068*(abs(z)/b)**2)*(1-t)+.018*cos(2*x+z);
        out.push([x,y+h*t+q+offset*min(1,t*2),z]);
      }
    }
    return out;
  }
  const rings=rows.map(u=>loop(u)),n=rings[0].length;
  const cuts=seq(n,k=>{
    const a=rings[2][k],b=rings[2][(k+1)%n];
    return m.near?max(1,Math.round(hypot(a[0]-b[0],a[2]-b[2])/2.38)):1;
  });
  for(let k=0;k<n;k++){
    const l=(k+1)%n,base=rings[0],cap=rings[rings.length-1];
    m.tri([0,y,0],base[k],base[l],0x59402c);
    m.tri([0,y+h+.025,0],cap[l],cap[k],stacks?0x927142:0x977453);
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j],p=rows[j-1][3],q=rows[j][3];
      const c=stacks?0xf4dd9f:0xb7b1ac;
      for(let i=0;i<cuts[k];i++){
        const r=i/cuts[k],s=(i+1)/cuts[k];
        const v=t=>3+57*(1-t);
        const map=[uv(3,v(p)),uv(123,v(p)),uv(123,v(q)),uv(3,v(q))];
        m.face(mix(a[k],a[l],r),mix(a[k],a[l],s),mix(b[k],b[l],s),mix(b[k],b[l],r),
          tint(c,j===1?.54:j===2?.78:1),TEX.tower,map);
      }
    }
  }
  if(!m.near)return;
  const rope=stacks?umber:0x65513c;
  for(const j of [2,4,5,6]){
    const row=loop(rows[j],.029);
    line(m,[...row,row[0]],.034,j===2?0x54412e:rope,3);
  }
  for(let k=arcs;k<n;k+=arcs+1){
    const l=(k+1)%n;
    for(let i=0;i<2*cuts[k];i++){
      const chain=rows.slice(1).map(q=>{
        const r=loop(q,.041);
        return mix(r[k],r[l],i/(2*cuts[k]));
      });
      line(m,chain,.031,0x81674a,3);
    }
  }
}
// Each local fieldstone has its own broken front, shoulders and grain.
// The low sill sits on rough stone. The same material lines the well.
function fieldstone(m,w,d,y,t,i,inside=false){
  const a=sin(i*3.676),b=cos(i*4.22),h=t-y;
  const c=[0x928675,0xb7a387,0x887e71,0xb7aa90,0x958878,0x898278][i%6];
  const core=[.065*w*b,y+h*(.5+a*.151),d*.726];
  const edges=[[-.485,.207+a*.083],[-.258+.091*b,.008],[.351+.091*a,.006],
    [.501,.361+.131*b],[.394+.07*a,.82+.07*b],[.199+.159*b,1],[-.362+.079*a,.904+.08*b]];
  const front=edges.map(([x,u],j)=>[w*x,y+u*h,d*(.42+.17*sin(i+j*2.61))]);
  const back=edges.map(([x,u])=>[w*x,y+u*h,-d*.581]);
  for(let j=0;j<edges.length;j++){
    const k=(j+1)%edges.length;
    m.tri(core,front[j],front[k],tint(c,1+.07*sin(j*3.91+i)));
    m.face(front[j],back[j],back[k],front[k],tint(c,j===4||j===5?1.04:.83));
    if(inside)m.tri([0,y+h*.574,-d*.674],back[k],back[j],tint(c,.74));
  }
}
function stoneBase(m,w,d,y){
  m.box(0,0,w,d,-.24,y,basalt,TEX.stone,.71,.41,0xd7bb8f);
  m.box(0,0,w+.08,d+.055,y-.077,y+.02,0xdfc090);
  if(!m.near)return;
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    const span=k%2?d:w,z=(k%2?w:d)/2,n=Math.round(span/.617);
    let p=-span/2;
    for(let i=0;i<n;i++){
      const q=span*((i+1)/n-.5)+(i+1<n?.107*cos(4.32*i+k):0);
      const h=y-.012-.042*abs(sin(i*2.71));
      m.frame((p+q)/2,z+.016,.105*sin(i*1.84),()=>fieldstone(m,q-p+.051,.194,-.062,h,i+8*k));
      p=q;
    }
  });
}
function reedFace(m,x,z,w,y,t,c=white){
  const n=max(1,Math.round(w/1.28));
  for(const p of bays(w,n))face(m,x+p,z,w/n,y,t-y,reed,c);
}
function fence(m,a,b,y=1.23,vines=false){
  run(m,a,b,w=>{
    m.box(0,0,w,.31,-.14,y-.06,0xb08c5f);
    m.box(0,0,w+.07,.49,y-.2,y+.04,0xc5a270);
    m.rect(0,0,w,.36,y);
    if(!m.near)return;
    for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
      reedFace(m,0,.172,w,.018,y-.18,0xe0cbae);
      m.face([-w/2,y-.245,.31],[w/2,y-.245,.31],[w/2,y+.126,.08],[-w/2,y+.126,.08],0xf6e5c4,TEX.tower,reed);
      for(const h of [.39,.8])m.box(0,.195,w,.038,h,h+.032,umber);
    });
    m.box(0,0,w+.095,.202,y+.05,y+.14,0xc39d69);
    for(const x of bays(w,max(1,Math.floor(w/1.7))))m.box(x,0,.09,.41,-.09,y+.02,oak);
    if(vines)for(const [i,x] of bays(w,Math.ceil(w/.39)).entries()){
      const depth=.27+.2*sin(i*3.66),end=.41+.47*cos(i*4.24);
      oval(m,x,y+.1,.21,.42,.24,.39,i%2?bush:leaf,5);
      if(i%3!==1)line(m,[[x,y+.24,.28],[x+.18,y-.21,.44],[x-.08,max(.39,end+.11),.26]],.032,bush);
      for(let j=0;j<3;j++){
        const u=x+.145*sin(i+j*2.13),v=y-.08-j*.19+depth*.25;
        m.face([u-.12,v,.46],[u,v-.15,.51],[u+.14,v+.018,.45],[u+.04,v+.09,.35],
          [0x6d9142,0x93ac52,0x7ca338][(i+j)%3]);
      }
    }
  });
}
function gateLeaf(m,x,z,side){
  const a=side*1.42,w=1.07;
  m.box(x,z,.17,.19,-.12,1.48,ebony);
  m.rect(x,z,.17,.19,1.47);
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    const c=-side*w/2;
    m.box(c,0,w,.116,.055,.61,oak);
    for(const u of bays(w-.12,8)){
      m.box(c+u,0,.067,.101,.59,1.147,ebony);
      m.box(c+u,.067,.033,.026,.065,.6,umber);
    }
    for(const y of [.61,1.12])m.box(c,0,w,.144,y,y+.092,ebony);
    m.box(-side*w,0,.093,.141,.043,1.29,oak);
    m.box(-side*w,.074,.117,.064,.69,.78,iron);
    m.rect(c,0,w,.15,1.22);
  });
}
function crock(m,x,z,y,r,h){
  const a=0x392b23;
  lathe(m,x,z,[[y,r*.67],[y+h*.32,r*.92],[y+h*.64,r,0x65432c],[y+h*.9,r*.68],
    [y+h*.95,r*.72,0x84614b],[y+h,r*.72,a,0x221e1b]],0x4e3322,10);
  m.rect(x,z,r*1.86,r*1.86,y+h);
}
function swingDoor(m,x,z,w,y,h,s){
  const a=-s*1.285,c=-s*w/2;
  m.frame(x,z,a,()=>{
    m.box(c,0,w,.072,y,y+h,oak);
    for(const u of sides)face(m,c,.048*u,w-.072,y+.06,h-.12,paper,u===1?0xfbf3df:ivory);
    m.box(c,.06,.055,.075,y+.063,y+h-.072,umber);
    m.box(c,.067,w-.04,.04,y+h*.48,y+h*.48+.052,oak);
    for(const t of [.219,1.428])m.box(c+s*w*.372,.064,.156,.053,y+t,y+t+.053,iron);
    const u=c-s*w*.347;
    m.box(u,.071,.101,.047,y+.796,y+.902,iron);
    m.beam([u,y+.832,.118],[u,y+.759,.133],.039,brass);
    m.rect(c,0,w,.114,y+h);
  });
}

function dwelling(m){
  const y=.46,e=2.64;
  stoneBase(m,12.86,4.62,y-.02);
  m.tread(0,1.805,12.88,1.018,y);
  m.rect(0,-.53,12.84,3.63,e);
  m.box(0,-.77,12.42,2.89,y,e,honey);
  m.box(0,0,12.434,4.143,e-.032,e+.327,oak);
  for(const x of [-3.41,-1.06,2.55]){
    platform(m,x,2.595,1.04,.58,-.12,.224,0x948879);
    if(m.near)for(const s of sides){
      m.frame(x+s*.44,2.69,s*.14,()=>m.box(0,0,.224,.39,-.04,.182,0xa79b8a));
    }
  }
  for(const x of [-6.19,-2.82,.86,4.17,6.19]){
    m.box(x,2.03,.153,.153,y,e+.16,ebony);
    m.rect(x,2.03,.193,.193,e);
    if(m.near){
      m.box(x,2.03,.283,.272,y,y+.091,basalt);
      m.box(x,.07,.156,4.44,e-.09,e+.07,oak);
      m.box(x,.754,.156,.146,y,e,oak);
    }
  }
  for(const s of sides){
    m.box(0,s*2.11,12.66,.16,e-.03,e+.11,ebony);
    m.box(s*6.136,-.53,.122,3.71,y,e,ochre);
    m.box(s*6.153,1.67,.135,.894,y,e,honey);
    m.frame(s*6.26,-.52,-s*PI/2,()=>{
      m.box(0,0,.949,.085,.85,2.17,oak);
      face(m,0,.067,.83,.924,1.177,paper,0xaf9474);
      if(m.near){
        for(const x of [-1.67,1.84])m.box(x,.012,.113,.12,y,e+.15,ebony);
        for(const x of bays(.842,7))m.box(x,.084,.042,.052,.861,2.19,oak);
        m.box(0,.1,1.13,.167,.812,.874,oak);
      }
    });
  }
  for(const [i,x] of [-1.06,2.55].entries()){
    const w=1.82;
    for(const s of sides){
      m.box(x+s*(w+.87)/2,.978,.865,.63,y,e,honey);
      m.box(x+s*w/2,1.281,.126,.104,y,e,ebony);
      if(m.near)swingDoor(m,x+s*(w/2-.04),1.344,.837,y+.08,1.685,s);
    }
    m.box(x,.89,w,.421,y,2.32,0x301f18);
    m.box(x,1.13,w,.16,2.29,e,ochre);
    m.box(x,1.305,w+.14,.12,2.238,2.35,oak);
    m.box(x,1.246,w+.12,.288,y,y+.081,oak);
    if(m.near){
      m.box(x,1.169,.855,.173,.59,1.19,oak);
      for(const h of [.66,.904,1.153])m.box(x,1.268,.843,.048,h,h+.044,umber);
      for(const r of sides)m.box(x+r*.139,1.3,.08,.053,.768,.808,brass);
      face(m,x+.162,1.123,.75,1.52,.415,paper,i?0xc9b999:0xbca985);
    }else face(m,x,1.331,w, .54,1.696,paper);
  }
  m.box(-4.516,.985,3.32,.637,y,e,ochre);
  m.box(-4.934,1.326,1.315,.067,.562,1.832,ebony);
  m.box(5.171,.975,1.95,.628,y,e,honey);
  face(m,5.17,1.33,.93,.808,1.389,paper,0xcfb491);
  if(m.near){
    for(const s of sides)m.box(-4.95+s*.392,1.409,.676,.121,.64,1.21,umber);
    m.face([-5.71,1.84,1.42],[-4.17,1.84,1.42],[-4.17,1.51,2.13],[-5.71,1.51,2.13],linen,TEX.tower,paper);
    for(const s of sides){
      const x=-4.94+s*.744;
      m.beam([x,1.8,1.356],[x,1.48,2.13],.072,oak);
      m.beam([x,2.56,2.01],[x,1.46,2.116],.032,ebony);
    }
    m.box(-4.94,2.135,1.553,.057,1.45,1.52,oak);
    m.rect(-4.95,1.81,1.58,.679,1.86);
    crock(m,-4.182,1.681,y,.212,.456);
    for(const x of bays(12,6))face(m,x,-2.233,.757,.974,.836,paper,0xd4ba91);
    for(const x of bays(12.24,8))m.box(x,-2.23,.137,.122,y,e+.08,oak);
    for(const x of bays(13.72,29)){
      m.box(x,0,.105,5.486,e+.063,e+.175,0x392619);
      for(const s of sides)m.box(x,s*2.739,.108,.043,e+.073,e+.158,umber);
    }
    for(const x of [-6.19,6.19])for(const z of bays(4.9,9)){
      m.box(x*1.083,z,1.29,.115,e+.074,e+.195,ebony);
    }
  }
  thatch(m,15.09,5.84,2.784,1.878);
}
function strawRoll(m,x,y,z){
  const pt=(u,r,a)=>[x+u,y+r*sin(a),z+r*cos(a)];
  for(let i=0;i<10;i++){
    const a=i*TAU/10,b=(i+1)*TAU/10;
    m.face(pt(-.98,.151,a),pt(.98,.151,a),pt(.98,.151,b),pt(-.98,.151,b),linen,TEX.tower,straw);
  }
  for(const s of sides){
    m.beam([x+s*.72,y,z],[x+s*.759,y,z],.318,umber,8);
    for(let i=0;i<10;i++){
      m.tri([x+s*.98,y,z],pt(s*.98,.151,i*TAU/10),pt(s*.98,.151,(i+1)*TAU/10),0xf1d3a2);
    }
    for(let i=0;i<18;i++){
      const edge=(j,r)=>pt(s*1.004,.032+j*.00571+r,j*TAU/10);
      m.face(edge(i,0),edge(i+1,0),edge(i+1,.026),edge(i,.026),0x947856);
    }
  }
}
function barn(m){
  const y=.18,e=2.48;
  stoneBase(m,11.52,4.25,y-.02);
  m.tread(0,1.449,11.5,1.348,y);
  m.box(0,-.68,11.34,2.718,y,e,ochre);
  m.box(0,0,11.419,4.151,e-.038,e+.304,oak);
  m.rect(0,-.68,11.4,2.83,e);
  for(const s of sides){
    m.box(s*5.587,1.348,.176,1.477,y,e,honey);
    m.rect(s*5.587,1.348,.2,1.52,e);
    m.box(0,s*2,11.49,.18,e-.124,e+.033,ebony);
    m.box(s*5.71,0,.16,4.16,e-.112,e+.043,oak);
  }
  for(const x of [-5.555,-2.54,.81,3.16,5.55]){
    m.box(x,1.98,.169,.169,y,e,ebony);
    m.rect(x,1.98,.18,.18,e);
  }
  m.box(2.733,1.327,5.485,1.29,y,e,0xe4bf87);
  m.rect(2.733,1.327,5.484,1.31,e);
  m.box(-2.756,.744,5.334,.113,y,2.38,0x815b39);
  if(m.near){
    for(const x of bays(12.18,25))m.box(x,0,.112,4.765,e+.012,e+.138,ebony);
    for(const x of [.193,1.711,3.16,4.574,5.234]){
      m.box(x,1.995,.129,.166,y,e,oak);
      if(x===.193||x===1.711)m.rect(x,1.995,.129,.166,e);
    }
    for(const x of [.96,3.91]){
      m.box(x,2.02,1.133,.153,y,2.11,oak);
      face(m,x,2.122,1.031,.27,1.762,paper,0xbd9c78);
      m.box(x,2.125,.055,.043,.277,2.069,ebony);
      m.box(x,2.128,1.045,.06,.87,.931,oak);
    }
    // A low rack of rolled straw mats, forked wooden handles and a plough.
    const rack=-1.592;
    for(const x of [rack-1.047,rack+1.047])for(const z of [1.075,1.659]){
      m.box(x,z,.072,.078,y,.931,ebony);
    }
    m.box(rack,1.34,2.297,.775,.513,.61,oak);
    m.rect(rack,1.34,2.247,.768,1.117);
    for(const [z,h] of [[1.22,.76],[1.55,.76],[1.39,1.044]]){
      strawRoll(m,rack,h,z);
    }
    for(const x of [-4.95,-4.63,-4.27]){
      m.beam([x,.296,1.64],[x+.36,1.987,.951],.076,umber);
      m.box(x,1.66,.243,.094,.216,.442,iron);
    }
    m.rect(-4.562,1.43,1.23,.73,1.674);
    m.box(-3.467,1.61,1.226,.273,.42,.533,ebony);
    m.beam([-3.951,.527,1.604],[-3.274,1.638,1.052],.114,oak);
    m.beam([-3.704,.478,1.602],[-2.81,.957,1.576],.108,umber);
    m.rect(-3.526,1.499,1.136,.5,1.23);
  }
  thatch(m,13.309,5.027,2.598,1.725);
}
function storehouse(m){
  m.box(0,-.69,3.071,1.742,-.168,2.56,0x8b693f);
  m.box(0,0,3.14,3.091,2.474,2.659,oak);
  m.rect(0,-.69,3.071,1.742,2.55);
  for(const s of sides){
    m.box(s*1.189,.85,.744,1.424,-.096,2.53,0xc5a16a);
    m.rect(s*1.189,.85,.744,1.424,2.53);
    reedFace(m,s*1.196,1.574,.765,.03,2.57);
    if(m.near)m.frame(s*1.57,0,-s*PI/2,()=>reedFace(m,0,.02,3.1,.03,2.55));
  }
  m.box(0,1.293,1.718,.547,1.63,2.626,oak);
  m.box(0,.262,1.646,.135,-.096,2.37,0x443326);
  m.rect(0,.247,1.641,.2,2.46);
  m.face([-.91,1.532,2.01],[.91,1.532,2.01],[.91,2.528,1.56],[-.91,2.528,1.56],white,TEX.tower,reed);
  m.rect(0,1.782,1.84,.4,2.37,1.49);
  if(m.near){
    for(const s of sides){
      m.box(s*.852,1.41,.102,.12,-.068,2.635,oak);
      m.beam([s*.871,1.54,2.03],[s*.871,2.54,1.57],.06,umber);
      m.box(s*1.486,.02,.146,3.495,2.36,2.532,ebony);
    }
    reedFace(m,0,-1.605,3.11,.03,2.49);
    for(const y of [.56,1.065,1.59,2.108])for(const s of sides){
      m.box(s*1.196,1.598,.731,.043,y,y+.041,umber);
      m.box(s*1.597,0,.047,3.157,y,y+.041,umber);
    }
    crock(m,-.486,.863,.051,.314,.708);
    crock(m,.276,.806,.052,.248,.521);
  }
  thatch(m,3.984,3.844,2.508,1.175,true);
  if(m.near)for(let i=0;i<9;i++){
    const x=(i-4)*.301,y=3.692-.11*x*x;
    oval(m,x,y,.218+.368*sin(i*2.158),.419,.144,.5,i%2?leaf:bush,6);
    if(i%2)oval(m,x,y+.113,.33,.186,.135,.182,i===3?0xcd9f37:0xa0a951,6);
  }
}

function well(m){
  m.box(0,0,6.72,4.14,-.22,.088,basalt);
  paving(m,0,0,6.72,4.14,.109,0xa59d86,.912);
  for(const s of sides){
    m.box(2.728*s,0,.291,.311,.085,.421,granite);
    m.box(2.728*s,0,.153,.162,.418,2.855,ebony);
    m.rect(s*2.728,0,.265,.271,2.81);
    m.box(2.728*s,0,.175,2.411,2.464,2.581,oak);
    m.beam([2.728*s,2.019,0],[1.98*s,2.651,0],.123,oak);
    m.face([-3.44,2.52,s*1.46],[3.44,2.52,s*1.46],[3.44,3.12,0],[-3.44,3.12,0],0x73685e);
    m.box(0,s*1.46,6.991,.098,2.416,2.533,ebony);
    if(m.near)for(const a of bays(6.734,25)){
      m.beam([a,2.538,s*1.497],[a,3.155,0],.047,0x534b43);
    }
  }
  m.box(0,0,7.066,.151,3.077,3.194,oak);
  m.disc(0,.03,.872,.09,.202,0x516266,16);
  if(m.near){
    for(let j=0;j<3;j++)for(let i=0;i<13;i++){
      const q=(i+j*.46)*TAU/13;
      m.frame(.939*sin(q),.03+.939*cos(q),-q,()=>{
        fieldstone(m,.556,.302,.076+j*.251,.391+j*.251+.056*sin(i*2.87),i+5*j,true);
      });
    }
    m.ring(0,.03,.941,.941,.133,.951,.951,.794,0x655e53,16,null);
    m.beam([0,2.948,0],[0,.51,0],.033,0x887857);
    m.box(0,-1.372,4.514,.463,.778,.899,oak);
    m.rect(0,-1.372,4.515,.468,.94);
    for(const s of sides){
      m.box(s*2.007,-1.373,.243,.336,.109,.811,granite);
      for(const x of bays(1.11,4)){
        const u=1.51*s+x;
        lathe(m,u,-1.331,[[.895,.095],[1.047,.12],[1.083,.132,ochre,0x684523]],0xce9a47);
        m.beam([u-.102,1.085,-1.346],[u+.102,1.085,-1.346],.035,umber);
      }
    }
  }else m.disc(0,.03,1.084,.11,.863,basalt,9);
  m.block(seq(12,i=>[sin(i*TAU/12)*1.097,.03+cos(i*TAU/12)*1.097]),.846);
  m.box(0,-2.414,8.193,.682,-.35,.677,bush);
  m.rect(0,-2.414,8.172,.671,.664);
}
function tablet(m){
  m.box(0,0,2.61,.854,-.19,.256,ash,TEX.stone,.58,.31);
  m.box(0,0,2.353,.498,.23,1.655,granite);
  m.rect(0,0,2.514,.727,1.65);
  face(m,0,.265,2.27,.322,1.263,null,0xece7d9);
  face(m,0,.286,1.43,1.268,.265,homeName);
  if(m.near)for(let i=0;i<7;i++){
    for(const [j,x] of bays(1.98,53).entries()){
      const y=1.161-i*.113;
      if((i*8+j*11)%13!==3)face(m,x,.289,.028,y,.036,null,0x9f7867);
    }
  }
}
export function mangyongHome(m){
  // w268504517 and w268504507 face inward across the surveyed footway.
  m.frame(0,0,PI/2,()=>dwelling(m));
  m.frame(-9.14,.57,-PI/2+.022,()=>barn(m));
  m.frame(-4.392,-10.504,.065,()=>storehouse(m));
  m.box(-4.2,-1.653,22.66,22.42,-.395,.029,0xcab5a1);
  m.box(-5.06,14.633,4.942,10.335,-.197,.042,ash);
  paving(m,-5.06,14.633,4.945,10.337,.064,0xcac8bd,1.19);
  run(m,[-56.4,19.95],[-5.07,19.078],w=>paving(m,0,0,w,3.485,.08,0xc2c0b3,1.31));
  run(m,[-5.024,19.12],[-.5,36.36],w=>paving(m,0,0,w,6.024,.104,granite,1.21));
  m.box(-44.83,12.853,25.64,10.12,-.62,.021,grass);
  for(const [x,z,w,d] of [[-15.37,13.63,15.57,7.867],[4.97,13.814,14.97,8.396],[-18.21,-1.47,5.23,23.611],
    [10.18,-2.19,6.157,22.979],[-3.815,-14.3,28.56,2.786]]){
    m.box(x,z,w,d,-.36,.046,grass);
  }
  gateLeaf(m,-6.42,9.446,-1);gateLeaf(m,-3.327,9.446,1);
  fence(m,[-14.318,9.416],[-6.43,9.416],1.206,true);
  fence(m,[-3.32,9.416],[5.938,9.416],1.16);
  fence(m,[-14.315,-10.7],[-14.315,9.423],1.17);
  fence(m,[5.932,9.415],[5.932,-10.61],1.17);
  fence(m,[-14.315,-10.693],[-6.211,-10.693],1.35);
  fence(m,[-2.566,-10.69],[5.944,-10.69],1.349);
  fence(m,[-10.817,-6.383],[-6.165,-6.383],1.42);
  fence(m,[-2.701,-7.616],[1.342,-7.616],1.43);
  if(m.near){
    for(const [x,z,r] of [[-6.683,-5.983,.289],[-6.16,-5.829,.259],[-7.349,-5.936,.274]]){
      crock(m,x,z,.043,r,r*2.3);
    }
    for(let i=0;i<10;i++)m.box(-7.916+i*.237,-5.316,.05,.05,.034,.318,ebony);
    for(const h of [.116,.257])m.box(-6.836,-5.316,2.211,.043,h,h+.039,oak);
    m.rect(-6.834,-5.318,2.251,.088,.32);
    m.box(-4.041,-7.314,1.482,.627,.09,.28,0xa19b86);
    m.tread(-4.041,-7.314,1.48,.626,.28);
    for(const z of [-.135,1.48,2.88,5.423])for(const x of [-5.748,-3.607]){
      m.frame(x,z,x*z*.157,()=>m.box(0,0,.314,.181,.032,.069,0xaf9778));
    }
  }
  m.frame(1.965,13.354,.926,()=>tablet(m));
  m.frame(-48.522,15.019,-.053,()=>well(m));
  lantern(m,-1.68,14.882,.038,1.571);
  lantern(m,4.025,13.588,.038,1.57);
  flowers(m,-10.58,10.228,5.804,.047,23,.236);
  flowers(m,1.84,15.542,2.546,.045,12,.136);
  if(m.near)for(const x of bays(5.994,28))m.box(-10.58+x,10.595,.069,.061,.041,.322,ebony);
  for(const [x,z,w] of [[-14.877,10.532,1.5],[-13.996,13.633,1.147],[.755,11.158,1.471],
    [2.737,10.93,1.522],[5.616,10.286,1.581],[-20.12,15.525,1.432],[-39.52,15.527,1.47]]){
    oval(m,x,.683,z,w,.952,w,bush,m.near?9:5);
    m.rect(x,z,w*1.39,w*1.39,1.46);
  }
  for(const [x,z,h,r] of [[-17.47,8.31,9.22,4.07],[-18.31,-5.31,11.2,4.73],[-10.362,-13.352,8.25,3.73],
    [-3.227,-15.413,9.58,4.03],[3.74,-12.586,11.32,4.31],[8.174,-4.415,10.408,4.15],[10.227,7.711,8.66,3.317],
    [-53.97,12.967,9.172,3.36],[-43.331,10.326,10.346,4.031],[-32.413,12.209,8.362,3.45]]){
    canopy(m,x,z,h,r,1);
  }
}

// Friendship Tower. The lower and upper courts sit on different levels.
// Keep the break at the service road between the two mapped flights.
const court=6.78,plinth=8.18;
const limestone=0xe8e7e1,marble=0xf9f7f1;
function rake(m,x,w,z,q,y,t,low,c){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,q],[a,t,q],c);
  m.face([a,low,z],[b,low,z],[b,y,z],[a,y,z],tint(c,.89));
  m.face([a,low,q],[b,low,q],[b,t,q],[a,t,q],tint(c,.89));
  for(const v of [a,b])m.face([v,low,z],[v,low,q],[v,t,q],[v,y,z],tint(c,.82));
}
function floodlight(m,x,z,y,h=1.9){
  m.box(x,z,.44,.43,y,y+.27,ash);
  m.box(x,z,.109,.106,y+.19,y+h,iron);
  m.rect(x,z,.36,.36,y+h+.2);
  m.frame(x,z,Math.atan2(x,-z),()=>{
    m.box(0,0,.57,.26,y+h-.25,y+h+.22,slate);
    face(m,0,.157,.45,y+h-.193,.35,lamp);
    if(m.near){
      for(const s of sides)m.box(s*.303,0,.062,.094,y+h-.343,y+h+.036,iron);
      m.box(0,0,.715,.108,y+h-.391,y+h-.307,iron);
      m.box(0,.062,.698,.364,y+h+.215,y+h+.264,iron);
    }
  });
}
// Raised copper years on the retaining wall. Use strokes in the near
// mesh so that the digits are still legible from the first landing.
function datePanel(m,x,side){
  if(!m.near){
    for(const u of bays(2.217,4))face(m,x+u,66.152,.241,.456,.711,null,0xbd8955);
    return;
  }
  function stroke(...p){
    for(let i=2;i<p.length;i+=2){
      const a=p[i-2],b=p[i-1],u=p[i],v=p[i+1];
      const r=.057/hypot(u-a,v-b),dx=(v-b)*r,dy=(a-u)*r;
      const q=(x,y,z)=>[x*.857,.817+y*.771,z];
      m.beam(q(a,b,66.169),q(u,v,66.169),.098,brass);
      m.face(q(a-dx,b-dy,66.236),q(u-dx,v-dy,66.236),q(u+dx,v+dy,66.236),q(a+dx,b+dy,66.236),gold);
    }
  }
  function roundel(cx,cy,rx,ry){
    const points=seq(13,i=>[cx+rx*sin(i*PI/6),cy+ry*cos(i*PI/6)]);
    stroke(...points.flat());
  }
  m.frame(x,0,0,()=>{
    stroke(-1.167,.263,-.971,.434,-.971,-.43);
    stroke(-1.117,-.443,-.829,-.443);
    roundel(-.341,.194,.199,.231);
    stroke(-.15,.169,-.15,-.134,-.254,-.35,-.397,-.429,-.507,-.44);
    stroke(.515,.422,.168,.422,.156,.02,.353,.067,.489,.018,.55,-.134,.519,-.328,.373,-.444,.19,-.363,.142,-.295);
    if(side>0){
      roundel(.966,.214,.182,.217);
      roundel(.966,-.215,.211,.228);
    }else roundel(.964,0,.203,.444);
  });
}
function approachSteps(m){
  const x=.544,w=12.38,start=38.46,end=65.84,top=6;
  const cuts=[start,43.015,48.35,54.068,60.71,end];
  const n=8;
  for(let j=0;j<5;j++){
    const z=cuts[j],q=cuts[j+1],d=q-z,y=top-j*1.2;
    const landing=j===0?.67:j===3?1.82:1.22,step=(d-landing)/n;
    if(m.near){
      let a=z;
      for(let i=0;i<n;i++){
        const b=i===n-1?q:a+step+(i?0:landing),h=y-i*.15;
        const t=Math.round(h*50)/50;
        platform(m,x,(a+b)/2,w,b-a,min(-.16,t-.41),t,limestone,TEX.paving);
        // Only the riser and edge receive an accent, keeping the walking
        // plane exactly at the height of every collision rectangle.
        face(m,x,b+.018,w-.024,t-.144,.034,null,ash);
        if(!i)paving(m,x,(a+b)/2,w,b-a,t+.016,marble,1.241);
        else for(const u of bays(w,7))face(m,x+u,b+.021,.028,t-.136,.131,null,0xc6c3bc);
        a=b;
      }
    }else rake(m,x,w,z,q,y,y-1.177,-.31,limestone);
    for(const s of sides){
      const u=x+s*(w/2+.146),v=x+s*(w/2+1.858);
      const hedge=j===4?1.09:.88;
      rake(m,u,.296,z,q,y+.168,y-1.025,-.37,marble);
      rake(m,v,3.137,z,q,y+hedge,y-1.173+hedge,-.18,j%2?0x446531:0x4b6b36);
      if(m.near){
        for(let k=0;k<4;k++){
          const lo=z+d*k/4,hi=lo+d/4,t=y+hedge-k*.3;
          m.rect(v,(lo+hi)/2,3.16,d/4,t);
          m.rect(u,(lo+hi)/2,.289,d/4,t-hedge+.21);
          if(j===4)continue;
          for(let l=0;l<3;l++){
            const dx=.064*sin(k+2*j+4*l);
            oval(m,v-1.021+l*1.026,t-.171+dx,(lo+hi)/2,.67,.213,d/6,l%2?0x537239:0x4d6c35,5);
          }
        }
      }
    }
  }
  for(const s of sides){
    const a=x+s*8.426,urn=a+s*.897;
    m.box(a,64.987,4.412,1.934,-.247,1.806,limestone);
    if(m.near)for(let j=0;j<6;j++){
      const y=.275+j*.254;
      face(m,a,65.982,4.388,y,.027,null,ash);
      m.frame(a,65.033,-s*PI/2,()=>face(m,0,2.228,1.831,y,.027,null,ash));
    }
    m.box(a,65.071,4.645,2.16,1.793,1.981,marble);
    m.rect(a,65.08,4.567,2.108,2.071);
    m.box(a,65.987,3.163,.196,.109,1.551,granite);
    m.box(a,66.063,3.034,.127,.176,1.498,ivory);
    datePanel(m,a,s);
    m.box(urn,65.151,1.139,.841,1.98,2.181,stone);
    m.box(urn,65.151,1.497,1.128,2.15,2.479,marble);
    m.box(urn,65.151,1.605,1.207,2.46,2.569,limestone);
    flowers(m,urn,65.16,1.493,2.546,9,.169);
    const q=x+s*15.24;
    m.box(q,65.501,9.338,.69,-.34,1.455,granite,m.near?TEX.stone:0,1.06,.414);
    m.box(q,65.467,9.431,.88,1.444,1.54,limestone);
    m.rect(q,65.46,9.342,.742,1.567);
    rake(m,q,9.271,39.38,65.199,5.919,1.449,-.43,0x768547);
    rake(m,x+s*10.134,1.129,39.38,65.199,5.961,1.491,-.361,0x728844);
    if(m.near){
      rake(m,x+s*9.723,.197,39.408,65.186,6.033,1.562,-.237,granite);
      for(let j=0;j<2;j++){
        const u=a-s*(1.883-.108*j),z=64.269-j*1.014,y=2.198+j*.231;
        m.box(u,z,.482,.948,1.07,y,stone);
        m.box(u,z,.603,1.016,y-.013,y+.126,marble);
      }
    }
    m.rect(q-s*.511,52.17,10.177,26.148,6.125);
    if(!m.near){
      for(const z of [41.527,45.393,49.445,53.517,57.536,61.451]){
        oval(m,x+s*11.988,6.738-(z-39.38)*.1734,z,1.812,1.244,2.551,0x3a6036,5);
      }
    }else{
      for(const [i,z] of [40.56,43.08,45.49,47.915,50.291,52.487,54.648,56.672,58.483,60.661,62.487].entries()){
        const y=6.839-(z-39.38)*.1734;
        const dx=11.811+sin(i*3.3)*.478,r=1.047+.207*cos(i*4.033);
        oval(m,x+s*dx,y,z,r+.45,r,r+.44,i%2?0x345433:0x486338,8);
        oval(m,x+s*(dx+1.194),y-.279,z+.395,r,r*.849,r+.22,0x426638,6);
      }
      for(const u of bays(9.22,5))oval(m,q+u,1.99,64.53,.665,.737,.784,bush,8);
      for(const u of bays(1.864,5)){
        m.box(urn+u,64.887,.147,.177,2.501,2.724,bush);
        oval(m,urn+u,2.819+.091*cos(u*4),64.995,.297,.185,.375,0xba3549,6);
      }
    }
  }
  m.box(x,71.672,19.185,11.493,-.38,.053,0x71716d);
  if(m.near)paving(m,x,71.672,19.173,11.489,.076,0x6a6a67,2.61);
}
function gardenSteps(m){
  // The two axial entrances thread between the mapped quarter lawns.
  platform(m,0,.856,35.22,36.796,6.325,court,granite);
  paving(m,0,.857,35.204,36.768,court+.023,limestone,1.246);
  m.box(0,25.518,11.026,12.574,6.068,6.731,granite);
  paving(m,0,25.516,10.971,12.563,6.756,limestone,1.565);
  for(const s of sides){
    m.frame(0,0,s===1?0:PI,()=>{
      const x=s>0?-.16:.5,w=s>0?4.426:4.571;
      const z=s>0?16.312:14.465,run=z-9.21;
      if(m.near)for(let i=0;i<9;i++){
        const a=z-run*i/9,b=z-run*(i+1)/9,t=court+Math.round(70*(i+1)/9)/50;
        platform(m,x,(a+b)/2,w,a-b,court-.041,t,limestone,TEX.paving);
        face(m,x,a+.016,w-.02,t-.142,.038,null,0xb3afa5);
      }else rake(m,x,w,9.201,z,plinth,court+.098,court-.08,limestone);
      for(const q of sides){
        const stop=x+q*w/2;
        rake(m,stop+q*.1,.182,9.233,z+.09,plinth+.143,court+.201,court-.09,stone);
        m.rect(stop+q*.1,(9.22+z)/2,.178,run,plinth+.151);
        const a=stop+q*.181,b=11.62*q;
        rake(m,(a+b)/2,abs(a-b),9.228,11.63,plinth-.024,court+.466,court-.041,grass);
        m.box((a+b)/2,11.598,abs(b-a),.245,court-.04,court+.467,limestone,m.near?TEX.stone:0,.661,.43);
        m.rect((a+b)/2,10.45,abs(a-b),2.475,plinth);
      }
      m.frame(0,0,PI/2,()=>{
        rake(m,0,18.429,9.228,11.63,plinth-.024,court+.466,court-.041,grass);
        m.box(0,11.599,18.412,.245,court-.04,court+.469,limestone,m.near?TEX.stone:0,.663,.438);
        m.rect(0,10.449,18.41,2.476,plinth);
      });
    });
    for(const [x,z] of [[13.576,10.344],[10.113,14.203],[14.482,-9.79], [10.85,-14.41]]){
      floodlight(m,s*x,z,court,x>14?2.72:2.174);
    }
    m.box(s*14.3,25.712,14.32,11.706,6.153,6.737,grass);
    for(const z of [20.723,26.22,30.625]){
      oval(m,s*8.15,7.539,z,1.174,.93,1.013,bush,m.near?8:5);
      m.rect(s*8.15,z,1.823,1.703,8.516);
    }
    lantern(m,s*6.977,26.606,6.717,3.515);
    for(const z of [-12.327,-4.162,8.611,23.88]){
      m.box(s*22.755,z,5.59,6.711,6.111,6.78,grass);
      m.box(s*22.693,z,4.11,5.832,6.746,7.169,bush);
      m.rect(s*22.713,z,4.19,5.811,7.21);
    }
  }
  platform(m,0,0,18.42,18.42,court-.061,plinth,stone,TEX.stone);
  paving(m,0,0,18.394,18.387,plinth+.018,limestone,1.032);
}

function cornice(m,y,w,h){
  m.box(0,0,w-.72,w-.72,y,y+h*.41,granite);
  m.box(0,0,w-.4,w-.4,y+h*.36,y+h*.612,stone);
  m.box(0,0,w,w,y+h*.568,y+h,limestone);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    // Short flared corners cast a shadow on each of the three courses.
    const a=w/2,t=y+h,r=h*.434;
    for(const s of sides){
      const p=[s*(a-.832*h),t,a],q=[s*(a-.252*h),t+.226*r,a],u=[s*a,t+r,a];
      m.tri(p,q,[s*a,t,a],marble);
      m.tri(q,u,[s*a,t,a],marble);
      m.tri(p,q,[s*(a-.351*h),t,a-.351*h],stone);
      m.tri(q,u,[s*(a-.351*h),t,a-.351*h],stone);
    }
  });
}
function medallion(m,x,y,z,w){
  const r=w*.384;
  m.box(x,z,w,.137,y-w*.774,y+w*.755,0xc9c8be);
  m.box(x,z+.058,w-.159,.115,y-w*.717,y+w*.706,0xb4b5ab);
  const petal=(cx,cy,rx,ry,a,c)=>{
    const p=(u,v,d)=>[cx+u*cos(a)+v*sin(a),cy-u*sin(a)+v*cos(a),z+d];
    const mid=p(0,0,.235),tip=p(0,ry,.18),stem=p(0,-ry,.174);
    for(const s of sides){
      const q=p(s*rx,-.214*ry,.15);
      m.tri(mid,q,tip,c);m.tri(mid,q,stem,tint(c,.895));
    }
  };
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    petal(x+r*.541*sin(a),y+r*(.49+.541*cos(a)),.277*r,.475*r,a,i%2?stone:limestone);
  }
  oval(m,x,y+.48*r,z+.215,r*.343,r*.349,.084,ivory);
  m.beam([x,y-.322*r,z+.187],[x,y-1.749*r,z+.165],.064,limestone);
  for(const s of sides){
    for(let j=0;j<3;j++){
      const u=x+s*r*(.428+j*.11),v=y-r*(.373+j*.45);
      petal(u,v,.24*r,.479*r,s*(.784-.08*j),limestone);
    }
    m.beam([x,y-r*1.613,z+.159],[x+s*r*.687,y-r*.919,z+.147],.08,marble);
  }
}
function stonework(m){
  const y=plinth;
  const block=(w,a,b,c,tex)=>m.box(0,0,w,w,y+a,y+b,c,m.near?tex:0,1.86,.602);
  block(12.307,.011,.46,granite,TEX.stone);
  block(11.965,.412,.877,stone,TEX.panel);
  block(11.57,.831,4.698,limestone,TEX.stone);
  m.rect(0,0,12.288,12.288,y+5.615);
  block(11.88,4.391,4.76,limestone);
  cornice(m,y+4.752,12.733,1.186);
  block(7.548,5.824,6.347,granite);
  block(7.342,6.26,8.875,stone,TEX.stone);
  cornice(m,y+8.757,8.501,1.064);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const front=i%2===0;
    m.box(0,5.844,6.743,.182,y+1.081,y+4.094,granite);
    m.box(0,5.933,6.569,.143,y+1.193,y+3.971,front?marble:stone);
    face(m,0,6.036,6.311,y+1.336,2.46,front?chisel:frieze);
    if(!m.near)return;
    if(i===0)for(const [x,z] of [[-1.239,6.085],[.48,6.12],[1.891,6.126]]){
      for(let j=-1;j<=1;j++){
        m.beam([x+.36,y+.497,z],[x-.153,y+.502,z+.084*j],.038,bush);
        oval(m,x-.164+.051*j,y+.518,z+.097*j,.123,.095,.105,j===1?ivory:0xd95a78,5);
      }
    }
    for(const s of sides){
      medallion(m,s*4.082,y+2.557,5.841,1.364);
      m.box(s*5.382,5.828,.803,.242,y+.847,y+4.495,limestone);
      m.box(s*5.382,5.926,.895,.302,y+3.947,y+4.471,marble);
      m.beam([s*4.961,y+4.005,6.051],[s*5.803,y+4.005,6.051],.215,stone,6);
      m.box(s*5.382,5.915,.836,.344,y+.817,y+1.133,stone);
    }
    // Separate relief on the long panels of both side walls.
    if(!front)for(const [j,x] of bays(5.921,10).entries()){
      const v=y+3.143+.252*sin(j*2.77);
      oval(m,x,v,6.087,.19,.235,.168,limestone,6);
      m.box(x,6.071,.339,.148,v-.785,v-.181,stone);
      for(const s of sides){
        m.beam([x+s*.14,v-.252,6.114],[x+s*.318,v-.568,6.207],.12,marble);
        m.beam([x+s*.087,v-.711,6.15],[x+s*.195,y+1.474,6.13],.149,granite);
      }
    }
    for(const x of bays(6.884,5)){
      m.box(x,3.705,.481,.163,y+6.338,y+8.57,limestone);
      m.box(x,3.807,.651,.248,y+8.254,y+8.697,marble);
      m.beam([x-.331,y+8.274,3.911],[x+.331,y+8.274,3.911],.193,granite,6);
      m.box(x,3.808,.655,.213,y+6.282,y+6.616,stone);
    }
    for(const x of bays(5.505,4))medallion(m,x,y+7.399,3.675,.805);
  });
  const foot=2.225,cap=1.74;
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const p=(s,k)=>mix([s*foot,y+9.661,foot],[s*cap,y+26.757,cap],k/4);
    for(let j=0;j<4;j++)m.face(p(-1,j),p(1,j),p(1,j+1),p(-1,j+1),0xf7f6ee,TEX.tower,ashlar);
  });
  block(3.589,26.684,26.857,granite);
  for(let i=0;i<6;i++){
    const h=26.831+i*.227;
    block(i%2?3.826:3.616,h,h+.227,i%2?limestone:ash);
  }
  m.box(0,0,.532,.496,y+28.176,y+28.43,granite);
  m.disc(0,0,.127,y+28.402,y+28.913,iron,8);
}
function inscription(m,cy,index){
  const z=y=>1.74+(plinth+26.757-y)*.02837;
  const v=(x,y,h)=>[x,cy+y,z(cy+y)+h];
  function stroke(x,y,u,t,w=.151){
    if(m.near)m.beam(v(x,y,.105),v(u,t,.105),w+.059,brass);
    const a=Math.atan2(t-y,u-x),dx=w*cos(a+PI/2)/2,dy=w*sin(a+PI/2)/2;
    m.face(v(x-dx,y-dy,.251),v(u-dx,t-dy,.251),v(u+dx,t+dy,.251),v(x+dx,y+dy,.251),0xffdc8c,TEX.tower,lamp);
  }
  function circle(x,y,rx,ry){
    const n=m.near?14:8,q=i=>[x+rx*cos(i*TAU/n),y+ry*sin(i*TAU/n)];
    for(let i=0;i<n;i++)stroke(...q(i),...q(i+1),.124);
  }
  if(index===0){
    circle(0,.316,.361,.238);
    stroke(-.592,-.115,.591,-.115);stroke(0,-.093,0,-.662);
  }else if(index===1){
    circle(-.155,.217,.304,.262);
    stroke(-.643,-.286,.217,-.231);stroke(.419,.592,.419,-.629);
  }else{
    for(const h of [.526,.269,.028])stroke(-.526,h,.057,h,.119);
    stroke(-.49,.558,-.49,.003,.122);
    stroke(.307,.612,.307,-.042,.139);
    stroke(.295,.262,.622,.262,.126);
    for(const x of [-.303,.352])stroke(x,-.13,x,-.63,.12);
    stroke(-.299,-.369,.357,-.369,.119);stroke(-.299,-.601,.357,-.601,.127);
  }
}
function crown(m){
  const y=plinth+29.826,h=1.104;
  const n=m.near?36:16;
  const point=(a,r,z)=>[r*sin(a),y+r*cos(a),z];
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n,c=i%2?0xa97a39:0x966631;
    m.beam(point(a,h+.034,0),point(b,h+.034,0),.112,c);
    if(m.near)for(const s of sides){
      const p=point((a+b)/2,h+.047,s*.068);
      m.tri(point(a,h-.021,s*.068),point(b,h+.104,s*.068),[p[0],p[1],s*.147],0xf0c271);
      m.tri(point(a,h+.115,s*.068),point(b,h-.028,s*.068),[p[0],p[1],s*.147],0xd5a558);
    }
  }
  for(let i=0;i<10;i++){
    const p=j=>point(j*TAU/10,j%2?.436:h,0);
    for(const s of sides)m.tri([0,y,s*.384],p(i),p(i+1),i%2?0xf6cb65:0xffed97);
  }
}
export function friendshipTower(m){
  approachSteps(m);
  gardenSteps(m);
  for(const s of sides){
    for(const [x,z,floor,h,r] of [[22.89,24.187,6.61,6.44,3.236],[21.95,8.48,6.63,7.268,3.88],
      [23.175,-4.325,6.64,7.414,3.319],[14.67,42.97,5.035,5.164,3.245],[16.79,49.411,3.883,5.577,3.065]]){
      canopy(m,s*x,z,h,r,0,floor);
    }
    if(m.near){
      floodlight(m,s*8.268,39.122,6.351,2.349);
      floodlight(m,s*10.922,40.683,5.631,2.821);
      floodlight(m,s*17.328,40.322,5.761,2.452);
    }
  }
  stonework(m);
  for(let i=0;i<3;i++)inscription(m,plinth+23.37-i*2.561,i);
  const shine=m.data.length;
  crown(m);
  burnish(m,shine);
}

// Korea Central Zoo, w1191266724. A pair of deep open arches in the
// projecting ends of the building lead into the daylit through court.
const teal=0x398381,jade=0x9bc1ac,foam=0xcfe3d8,glass=0x64899a,lake=0x385862;
const black=0x211f23,rust=0xae5736,pelt=0xd3844e,fur=0xfff7e6;
const headRows=[
  // y, outer cheek, mouth half-width and fore-aft depth
  [-.13,6.84,3.589,8.62],[1.48,7.31,3.589,8.79],[3.12,7.67,3.557,8.942],
  [4.011,7.59,3.512,9.06],[4.616,7.45,3.415,9.099],[5.101,7.343,3.208,9.079],
  [5.547,7.23,2.794,8.999],[5.84,7.106,1.962,8.953],[6.02,7.028,.935,8.906],
  [6.059,6.968,0,8.847],[6.696,6.896,0,8.676],[7.42,6.841,0,8.427],
  [8.218,6.677,0,8.055],[8.81,6.467,0,7.526],[9.418,6.24,0,7.146],
  [10.05,5.951,0,6.638],[10.661,5.351,0,5.949],[11.299,4.878,0,4.955],
  [11.87,3.861,0,4.007],[12.226,2.72,0,3.13],[12.469,1.497,0,2.42],[12.61,.636,0,1.292]
];
function headSkin(m,s){
  const n=m.near?19:4;
  const band=headRows.filter((_,i)=>m.near||[0,3,5,7,9,11,13,15,17,19,21].includes(i));
  const contour=([y,w,g,d],k)=>{
    const x=g+(w-g)*k/n,r=x/w;
    const sculpt=(a,b)=>.53*Math.exp(-a*a-b*b);
    const z=d*Math.sqrt(1-.929*r*r)+sculpt((x-4.9)/1.955,(y-6.6)/2.63)
      -sculpt((x-3.06)/1.43,(y-9.71)/.841);
    return [s*x,y,z];
  };
  const map=([x,y])=>uv(129+abs(x)*14.42,126-min(y,12.57)*9.76);
  for(let j=1;j<band.length;j++){
    const a=band[j-1],b=band[j];
    for(let k=0;k<n;k++){
      const q=[contour(a,k),contour(a,k+1),contour(b,k+1),contour(b,k)];
      m.face(...q,white,TEX.tower,q.map(map));
    }
    const p=contour(a,n),q=contour(b,n);
    const join=([x,y])=>[x*.944,y,-.246];
    m.face(p,q,join(q),join(p),a[0]>7.52?rust:0xd8c9b9);
    if(a[2]===0)continue;
    const lip=([x,y,z],t)=>{
      const [sx,sy,d,c]=t;
      return [[sx*x,y*sy,z*d],c];
    };
    const layers=m.near?[[1,1,1],[.968,.972,.978,black],[.926,.94,.902,0x4a3939],
      [.877,.902,.853,0x944e46],[.854,.857,.763,0xb9756b],[.827,.816,.7,0x955550],
      [.827,.816,.188,0xa56357],[.82,.821,-.04,0x774943]]:[[1,1,1],[.94,.935,.93,black],[.82,.821,-.04,0x87473f]];
    const u=contour(a,0),v=contour(b,0);
    for(let k=1;k<layers.length;k++){
      const [p0]=lip(u,layers[k-1]),[p1]=lip(v,layers[k-1]);
      const [q0,c]=lip(u,layers[k]),[q1]=lip(v,layers[k]);
      m.face(p0,p1,q1,q0,c);
    }
  }
  const cap=band.at(-1);
  for(let i=0;i<n;i++){
    const a=contour(cap,i),b=contour(cap,i+1);
    m.face(a,b,[b[0]*.944,b[1],-.246],[a[0]*.944,a[1],-.246],rust);
  }
  m.block([[2.941,-.058],[2.962,6.225],[3.57,7.739],[5.265,6.42],[6.946,2.353],[6.53,-.165]]
    .map(([x,z])=>[s*x,z]),7.53);
}
// A series of rings over an irregular front profile. The relief is
// sculpted in depth so the brow and nose hold their silhouette in profile.
function relief(m,s,x,y,z,rim,profile,cap){
  const p=([a,b,c=0],[k,d])=>[s*(x+k*a),y+k*b,z+d+k*c];
  if(!m.near){
    rim=rim.filter((_,i)=>i%2===0);
    profile=[profile[0],profile.at(-1)];
  }
  const n=rim.length;
  for(let j=1;j<profile.length;j++){
    const a=profile[j-1],b=profile[j];
    for(let i=0;i<n;i++){
      const u=rim[i],v=rim[(i+1)%n];
      m.face(p(u,a),p(v,a),p(v,b),p(u,b),b[2]);
    }
  }
  const q=profile.at(-1),t=[s*x,y,z+q[1]+.048];
  for(let i=0;i<n;i++)m.tri(t,p(rim[i],q),p(rim[(i+1)%n],q),cap);
}
function ear(m,s){
  const rim=[[-1.18,.32,-.28],[-.32,.37,.26],[.51,.69,.084],[1.211,1.144,-.311],
    [1.417,.989,-.423],[1.433,.196,-.54],[1.288,-.63,-.53],[.642,-1.83,-.62],[-.38,-1.31,.12],[-1.035,-.66,.15]];
  relief(m,s,5.748,9.768,3.212,rim,[[1.063,-2.438],[1,.051,rust],[.916,.215,black],
    [.827,.418,pelt],[.742,.391,0xe3af7e],[.593,.245,0x522e27]],0x442b25);
  if(m.near){
    for(let i=0;i<6;i++){
      const x=5.421+.224*i,y=9.654+.044*i;
      m.tri([s*x,y,3.775],[s*(x+.17),y-.108,3.881],[s*(x+.259),y+.49,3.736],i%2?pelt:ochre);
    }
    m.tri([s*6.462,10.395,3.456],[s*6.28,10.565,3.5],[s*6.586,10.541,3.295],ivory);
    m.tri([s*5.881,10.162,3.647],[s*7.021,10.912,3.092],[s*6.83,10.269,3.261],0x332820);
    m.tri([s*6.323,10.481,3.572],[s*6.711,10.673,3.283],[s*6.443,10.274,3.614],0xf7e8cc);
  }
}
function eye(m,s){
  const x=2.841,y=9.438,z=6.282;
  const rim=[[-1.129,-.074,.42],[-.872,.341,.213],[-.428,.621,.021],[.321,.659,-.14],
    [.996,.453,-.44],[1.183,.339,-.611],[1.014,.029,-.48],[.776,-.457,-.341],
    [.217,-.622,-.085],[-.475,-.583,.193],[-.962,-.336,.252]];
  relief(m,s,x,y,z,rim,[[1.246,-.476],[1.072,.034,0x54362a],[.921,.154,black],
    [.811,.216,0x736253],[.759,.284,0xd8ceb6]],0xd4cdbb);
  const n=m.near?21:9;
  const round=seq(n,i=>[.598*sin(i*TAU/n),.539*cos(i*TAU/n),-.095*sin(i*TAU/n)]);
  relief(m,s,x-.097,y,z+.305,round,[[1,.018],[.923,.087,0x2f3422],[.834,.129,0x68774b],
    [.615,.197,0xb1c482],[.471,.205,0xd0d982]],0xe4dd88);
  oval(m,s*(x-.084),y+.039,z+.529,.183,.207,.124,0x152326,m.near?10:5);
  if(!m.near)return;
  oval(m,s*(x-.264),y+.193,z+.567,.113,.087,.082,white,6);
  oval(m,s*(x+.094),y+.092,z+.605,.061,.071,.047,ivory,6);
  for(let i=0;i<n;i++){
    const a=i*TAU/n,u=sin(a),v=cos(a),dx=x-.097;
    m.tri([s*(dx+.433*u),y+.422*v,z+.47-.071*u],
      [s*(dx+.47*u+.041),y+.475*v+.041,z+.447-.078*u],
      [s*(dx+.242*u),y+.239*v,z+.517-.033*u],i%2?0xb9a762:0xdbd692);
  }
  const lid=[[1.615,9.302,6.796],[1.886,9.808,6.708],[2.457,10.031,6.536],[3.186,10.105,6.299],
    [3.795,9.936,6.082],[4.208,9.796,5.712],[4.489,9.925,5.31]];
  line(m,lid.map(([u,v,w])=>[s*u,v,w]),.156,0x292326);
  const brow=[[-1.307,-.639,.871],[-.948,-.395,.804],[-.184,-.288,.713],[.794,-.426,.345],
    [1.437,-.671,-.265],[1.397,-.012,-.634],[1.147,.773,-1.41],[.435,1.238,-1.471],
    [-.396,1.395,-1.45],[-1.041,1.241,-1.352],[-1.309,.142,.147]];
  relief(m,s,3.004,10.518,5.687,brow,[[1.037,-.563],[1,-.087,0x49342a],
    [.956,.143,0x8c7f73],[.777,.319,0xe0dbcc]],0xe2dfd6);
  // Dark brow stripes follow the white ridges of the sculpted plaster.
  for(const [x,y,z,u,v,d] of [[1.822,11.771,4.815,2.557,10.434,6.441],
      [2.449,11.622,4.713,2.124,11.11,5.632],[3.941,11.245,4.764,3.261,10.705,5.982],
      [4.174,10.998,4.578,3.937,10.293,6.047]]){
    m.tri([s*x,y,z],[s*(x+.218),y-.18,z+.291],[s*u,v,d],0x342e29);
  }
  const ridges=[[[1.832,11.756,4.914],[2.115,11.443,5.804],[2.414,10.896,6.309],[2.843,10.397,6.591]],
      [[2.195,11.241,5.948],[2.638,10.951,6.152],[2.94,10.894,6.192]],
      [[3.839,11.219,5.178],[3.504,10.94,6.082],[3.116,10.623,6.268]]];
  for(const ridge of ridges)for(let i=1;i<ridge.length;i++){
    const edge=(j,k)=>{
      const [u,v,w]=ridge[j],t=j/(ridge.length-1);
      return [s*(u+k*(.053+.106*sin(PI*t))),v,w-.049*k];
    };
    m.face(edge(i-1,-1),edge(i-1,1),edge(i,1),edge(i,-1),0x433431);
  }
}
function whisker(m,pts){
  // One tapered, three-sided strand. Its dark lower facet keeps it
  // visible against the white muzzle.
  const point=(i,j)=>{
    const [x,y,z]=pts[i],w=.044-.003*i;
    return [x,y+w*sin(TAU*j/3),z+w*cos(TAU*j/3)];
  };
  for(let i=1;i<pts.length;i++)for(let j=0;j<3;j++){
    m.face(point(i-1,j),point(i-1,j+1),point(i,j+1),point(i,j),j===1?0x493a35:fur);
  }
}
function muzzle(m,s){
  const outline=[[-1.868,.381,.613],[-1.339,.819,.476],[-.481,1.171,.229],[.392,1.034,-.033],
    [1.29,.754,-.31],[1.984,.11,-.673],[1.77,-.594,-.443],[.91,-.911,-.148],
    [.204,-1.085,.157],[-.946,-.977,.413],[-1.687,-.594,.683],[-1.861,-.19,.748]];
  relief(m,s,1.904,6.961,8.206,outline,[[1.069,-.782],[1,.302,0x675951],[.935,.531,0xcfc3ac],
    [.761,.772,0xe2d9ce],[.429,1.001,0xf2ede3]],linen);
  if(!m.near)return;
  const depth=(x,y)=>9.532-.056*(x-.58)-.104*(x-.68)**2-.293*(y-6.9)**2;
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    const x=.538+.414*j+.172*i,y=6.377+.318*i-.035*sin(j);
    const p=a=>[s*(x+.112*cos(a)),y+.071*sin(a),depth(x+.112*cos(a),y+.071*sin(a))+.058];
    for(let k=0;k<6;k++)m.tri([s*x,y,depth(x,y)+.079],p(k*PI/3),p((k+1)*PI/3),0x433631);
  }
  for(let i=0;i<6;i++){
    const y=6.297+i*.252,u=.958+.324*i,z=depth(u,y)-.09;
    const q=seq(6,j=>{
      const t=j/5,x=u+t*(5.477-.259*i);
      return [s*x,y+sin(t*3.97)*(.391+.067*i)+t*(i*.122-.341),z+.494*(1-Math.exp(-8*t))-.646*t-.67*t*t];
    });
    whisker(m,q);
  }
  // Black lip moulding connects both whisker pads to the canines.
  const rim=[[0,6.341,9.144],[.77,6.051,9.179],[1.731,5.858,8.627],[2.78,5.902,8.274],[3.412,5.604,7.973]];
  for(let i=1;i<rim.length;i++){
    const p=(j,a)=>[s*rim[j][0],rim[j][1]+a,rim[j][2]+a*.54];
    m.face(p(i-1,-.052),p(i,-.052),p(i,.113),p(i-1,.113),0x291f21);
  }
}
function nose(m){
  const shape=[[0,1.121],[.747,1.046],[1.414,.877,-.165],[1.817,.558,-.354],[1.822,.26,-.314],
    [1.562,-.112,-.142],[.92,-.456,.091],[.49,-.913,.156],[.181,-1.34,.047],[0,-1.398],
    [-.181,-1.34,.047],[-.49,-.913,.156],[-.92,-.456,.091],[-1.562,-.112,-.142],
    [-1.822,.26,-.314],[-1.817,.558,-.354],[-1.414,.877,-.165],[-.747,1.046]];
  relief(m,1,0,8.316,8.646,shape.map(([a,b,c])=>[a*.941,b*(b>0?.832:.94),c]),[[1.161,-1.388],[1.057,.196,0x513328],
    [1,.417,0x734036],[.92,.641,0xd2937f],[.793,.719,0xab6d5e],[.587,.853,0x915a4e]],0x80443a);
  for(const s of sides){
    const nostril=[[-.394,-.18],[-.341,.289],[.078,.464],[.522,.326],[.596,.143],
      [.189,-.057],[-.269,-.431],[-.553,-.819]];
    relief(m,s,.826,8.243,9.342,nostril,[[1.137,-.208],[1,.068,0x53231e],[.796,.124,0x29191a]],0x160f13);
  }
  line(m,[[0,8.796,9.447],[0,8.487,9.583],[0,7.984,9.592],[0,7.317,9.403]],.053,0x561e19);
  m.beam([0,7.41,9.309],[0,6.592,9.142],.056,0x352222);
}
function fangs(m,s){
  const n=m.near?12:5;
  const levels=[[4.274,1.609,.043,8.632],[4.756,1.69,.192,8.613],
    [5.482,1.794,.397,8.397],[5.851,1.835,.449,8.218],[6.053,1.855,.306,8.144]];
  const p=([y,x,r,z],i)=>[s*(x+r*cos(TAU*i/n)),y,z+r*sin(TAU*i/n)];
  for(let i=0;i<n;i++){
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j];
      m.face(p(a,i),p(a,i+1),p(b,i+1),p(b,i),[null,linen,0xf8e4b2,0xeacf8c,0xb69553][j]);
    }
    m.tri([s*1.605,4.185,8.63],p(levels[0],i),p(levels[0],i+1),linen);
  }
  for(const j of [0,1]){
    const x=.184+j*.391;
    lathe(m,s*x,8.659-j*.076,[[5.708+j*.041,.133],[5.764+j*.043,.21],[6.101,.191,0xe1c486]],0xffebbd,m.near?8:5,1.247);
  }
  lathe(m,s*.969,8.525,[[5.458,.062],[5.84,.211],[6.127,.169,0xe4c990]],0xf4deaf,7);
}
function tiger(m){
  for(const s of sides){
    headSkin(m,s);
    ear(m,s);
    eye(m,s);
    muzzle(m,s);
    fangs(m,s);
    if(!m.near)continue;
    // A continuous folded mane beneath the projecting locks.
    const lock=(j,k)=>{
      const y=j*.449-.087,x=7.974-.052*(y-3.38)**2;
      const r=k===1?.089*cos(j*2.881):0;
      return [s*(x+[-1.184,.048,-.849][k]+r),y, [3.97,2.192,.098][k]+r*.64];
    };
    for(let i=1;i<17;i++)for(let k=0;k<2;k++){
      const tone=i<8?0xeee6d4:i<12?0xedd2a8:0xd19568;
      m.face(lock(i-1,k),lock(i-1,k+1),lock(i,k+1),lock(i,k),tint(tone,k?.85:1));
    }
    // Thin leaves of hair break up the hard outline of the cheeks.
    for(let i=0;i<14;i++){
      const y=.533+i*.476,x=7.892-.061*(y-3.38)**2,z=2.015+.155*sin(4.05*i);
      const p=(a,b,d)=>[s*(x+a),y+b,z+d];
      m.tri(p(-.91,.884,.201),p(.169,.132,.078),p(.258,-.543,.461),i<7?0xe6ddc9:0xd49666);
      m.tri(p(-.91,.884,.201),p(.258,-.543,.461),p(-1.1,-.145,1.646),i<7?fur:0xf6deac);
      m.tri(p(-.91,.884,.201),p(.169,.132,.078),p(-.831,.104,-1.485),0xa76e50);
      m.tri(p(-.61,.421,.768),p(.198,-.327,.553),p(-.826,.098,1.366),i%4===2?umber:0xf1d3a4);
    }
  }
  nose(m);
}


function rounded(w,d,r,n){
  return seq(4,i=>seq(n+1,j=>{
    const a=(i+j/n)*PI/2,sx=i===0||i===3?1:-1,sz=i<2?1:-1;
    return [sx*(w/2-r)+r*cos(a),sz*(d/2-r)+r*sin(a)];
  })).flat();
}
const point=([x,z],h,k=1)=>[x*k,h,z*k];
function course(m,ring,y,t,c,u=1,v=1,tex,spacing=1.56){
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],d=hypot(a[0]-b[0],a[1]-b[1]);
    m.wall(point(a,y,u),point(b,y,u),point(a,t,v),point(b,t,v),c,m.near?tex:0,d/spacing,1);
  }
}
function slab(m,ring,y,t,c,u=1,v=1){
  course(m,ring,y,t,c,u,v);
  const q=tint(c,.817);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    m.tri([0,t,0],point(a,t,v),point(b,t,v),c);
    m.tri([0,y,0],point(b,y,u),point(a,y,u),q);
  }
}
function creeper(m,x,y,z,w,h,n=5){
  if(!m.near)return;
  m.box(x,z,w,.31,y-.066,y+.18,bush);
  for(const [i,u] of bays(w,n).entries()){
    const d=h*(.63+.35*sin(i*2.153+.9*x)),a=x+u,b=a+.131*cos(i*2.43+x);
    m.face([a-.036,y+.152,z+.134],[a+.036,y+.152,z+.134],[b+.028,y-d,z+.421],[b-.028,y-d,z+.421],bush);
    for(let k=0;k<4;k++){
      const t=k*.254,p=a*(1-t)+b*t,v=y+.087-d*t,q=z+.183+.24*t;
      const s=(i+k)%2===0?1:-1;
      m.tri([p-.062*s,v+.056,q],[p+.137*s,v-.207,q+.092],[p+.192*s,v+.036,q-.053],
        s===1?0x618f4a:0x88ad4a);
    }
  }
}
function treeFret(m){
  for(const s of sides){
    const xy=(x,y)=>[s*x,y,15.745];
    function twig(w,...a){
      const p=seq(a.length/2,i=>xy(a[2*i],a[2*i+1]));
      line(m,p,w,marble);
    }
    twig(.393,7.344,6.796,7.843,8.143,8.842,9.843,11.162,12.647,12.64,14.126);
    twig(.322,6.487,6.883,7.301,9.524,8.037,11.183,9.759,13.886);
    twig(.276,6.083,7.1,6.185,9.899,6.838,11.651,6.768,13.94);
    twig(.32,7.696,7.95,9.33,8.813,11.11,10.138,14.026,12.887);
    if(!m.near)continue;
    twig(.246,9.141,10.218,9.332,11.731,9.349,13.916);
    twig(.193,10.772,9.837,13.577,11.16,14.288,11.461);
    twig(.282,5.343,7.122,5.362,10.661,5.089,13.775);
    twig(.173,5.349,11.4,5.739,12.339,5.975,13.792);
    twig(.213,4.29,9.166,4.156,11.805,3.467,13.793);
    twig(.169,4.124,11.704,4.159,12.795,4.505,13.703);
    twig(.218,3.64,9.765,3.078,11.597,2.915,13.853);
    twig(.147,2.975,12.415,2.039,13.793);
  }
}
function zooFascia(m,inscribed){
  const z=15.391;
  const n=m.near?12:1;
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,u=14.175+a*.791,v=14.175+b*.791;
    const p=6.899+6.974*a,q=6.899+6.974*b;
    const pieces=m.near?8:1;
    const left=([r,t,x])=>[2*r*(x/pieces-.5),t,z];
    for(let j=0;j<pieces;j++){
      m.face(left([u,p,j]),left([u,p,j+1]),left([v,q,j+1]),left([v,q,j]),
        m.near?0xeafdf5:teal,m.near?TEX.tower:0,mosaic);
    }
  }
  m.box(0,14.817,28.775,.91,6.864,13.885,teal);
  m.box(0,15.254,30.155,.886,5.417,7.153,jade);
  m.box(0,15.187,30.487,1.103,5.417,5.673,marble);
  m.box(0,15.226,30.462,.994,7.131,7.251,marble);
  treeFret(m);
  if(inscribed){
    const w=9.151,z=16.441;
    m.box(0,z-.415,17.794,.814,14.041,14.981,marble);
    m.box(0,z-.415,14.854,.814,14.913,16.995,marble);
    m.box(0,z-.453,14.872,.879,16.924,17.067,marble);
    for(const s of sides){
      const a=[s*w,14.974,z-.228],b=[s*7.41,16.999,z-.228];
      m.beam(a,b,.189,marble);
      m.tri([s*w,14.934,z-.814],[s*7.405,16.985,z-.814],[s*7.399,14.915,z-.814],marble);
      m.face([s*w,14.933,z-.815],[s*w,14.933,z],[s*7.411,16.939,z],[s*7.411,16.939,z-.813],stone);
    }
    // Clip the painted panel to the chamfered shoulders, preserving the
    // proportions of the cranes and the letters across both strips.
    const panel=(h,r,t,u)=>{
      const p=(x,y)=>[x,y,z+.048];
      const q=(x,y)=>uv(128+125*x/8.895,252-41*(y-14.092)/2.753);
      m.face(p(-r,h),p(r,h),p(u,t),p(-u,t),white,TEX.tower,[q(-r,h),q(r,h),q(u,t),q(-u,t)]);
    };
    panel(14.092,8.877,14.959,8.877);
    panel(14.959,8.877,16.844,7.368);
  }
}
function tunnel(m,ox,front){
  // Exact return from the inner ring of the projecting mouth to the wall
  // of the open central hall. All three entrances are traversable.
  for(const s of sides){
    for(let i=1;i<=9;i++){
      const a=headRows[i-1],b=headRows[i];
      const p=([h,,g],z)=>[ox+s*.82*g,h*.821,z];
      const v=([h],z)=>[ox+s*7.656,h*.821,z];
      m.face(p(a,15.284),p(b,15.284),v(b,15.284),v(a,15.284),0x8a664f);
      m.face(p(a,15.454),p(b,15.454),p(b,11.855),p(a,11.855),limestone);
      m.face(p(a,11.855),p(b,11.855),v(b,11.855),v(a,11.855),0x938977,m.near?TEX.stone:0,
        [[0,0],[0,.08],[.548,.08],[.548,0]]);
    }
    const x=ox+s*5.284;
    m.rect(x,13.58,4.714,3.475,5.488);
    m.box(ox+s*7.654,13.492,.488,3.352,-.156,5.48,marble);
    m.rect(ox+s*7.654,13.486,.497,3.354,7.315);
    m.box(ox+s*12.421,13.995,.598,2.873,-.188,5.566,marble);
    m.rect(ox+s*12.421,14,.606,2.914,5.671);
    if(m.near){
      m.box(ox+s*12.419,14.117,.831,2.759,.052,.427,ash);
      m.box(ox+s*12.425,14.116,.81,2.618,5.087,5.448,stone);
      if(front)for(const u of [8.549,11.473,13.274]){
        const a=ox+s*u;
        m.box(a,15.997,.067,3.279,.973,1.042,iron);
        m.box(a,15.997,.063,3.281,.309,.37,ash);
        for(let j=0;j<7;j++)m.box(a,14.357+.541*j,.057,.063,.108,1,ash);
        m.rect(a,15.993,.1,3.37,1.062);
      }
    }
  }
  m.box(ox,13.591,15.321,3.479,4.965,5.515,stone);
  m.box(0,13.295,31.246,4.206,5.374,5.636,marble);
  m.box(0,13.072,30.113,3.343,5.629,14.111,teal);
  m.box(0,11.296,22.595,.634,5.64,13.581,0x968978,m.near?TEX.stone:0,1.263,.563);
  if(!m.near)return;
  for(const s of sides){
    for(const a of [10.018,14.648]){
      const x=ox+s*a;
      m.face([x-.336,5.346,12.321],[x+.338,5.346,12.321],[x+.338,5.346,14.811],[x-.336,5.346,14.811],white,TEX.tower,lamp);
    }
  }
  for(const h of [4.941,5.026]){
    const z=h===4.941?12.391:14.408;
    m.face([ox-.92,4.908,z-.148],[ox+.92,4.908,z-.148],[ox+.92,4.908,z+.148],[ox-.92,4.908,z+.148],white,TEX.tower,lamp);
  }
}
function rotunda(m){
  const n=m.near?32:12,edges=rounded(33.35,32.483,1.829,m.near?4:1);
  const shape=edges.flatMap((a,i)=>{
    const b=edges[(i+1)%edges.length],n=m.near?Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/5.3):1;
    return seq(n,j=>mix(a,b,j/n));
  });
  // A genuine hole through the parapet and the ceiling, closed by a
  // shallow latticed skylight like the one visible from the forecourt.
  const r0=10.713;
  const dome=(a,r,h)=>[r*sin(a),h,r*cos(a)];
  const courses=m.near?[[11.143,15.064],[10.638,16.012],[9.106,17.207],[6.529,18.14],[3.353,18.696],[.619,18.86]]
    :[[11.143,15.064],[8.164,17.666],[.619,18.86]];
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    const p=(k,q)=>dome(k,...courses[q]);
    for(let j=1;j<courses.length;j++){
      const color=[0x7798ab,0x9fbccc,0xb3d1df,0xbbd7e9,0xcce3ef][j-1];
      m.face(p(a,j-1),p(b,j-1),p(b,j),p(a,j),color);
      if(!m.near)continue;
      m.beam(p(a,j-1),p(a,j),.128,marble,3);
      m.beam(p(a,j),p(b,j),.119,stone,3);
      if(j<4)m.beam(p(a,j-1),p(b,j),.061,limestone,3);
    }
    m.tri(p(a,courses.length-1),p(b,courses.length-1),[0,18.903,0],granite);
  }
  if(m.near){
    for(const r of [10.558,10.907])m.ring(0,0,r,r,14.955,r,r,15.423,marble,32,null);
    for(let i=0;i<14;i++){
      const a=i*TAU/14;
      m.frame(10.643*sin(a),10.643*cos(a),PI-a,()=>creeper(m,0,13.787,0,1.583,1.274,4));
    }
  }
  function band(y,t,k,c){
    course(m,shape,y,t,c,k,k);
    const p=(v,h)=>point(v,h,k),q=([x,z],h)=>dome(Math.atan2(x,z),r0,h);
    for(let i=0;i<shape.length;i++){
      const a=shape[i],b=shape[(i+1)%shape.length];
      m.face(p(a,t),p(b,t),q(b,t),q(a,t),c);
      m.face(p(a,y),p(b,y),q(b,y),q(a,y),granite);
      m.face(q(a,y),q(a,t),q(b,t),q(b,y),limestone);
    }
  }
  band(13.721,14.997,1,marble);
  band(14.981,15.484,.929,stone);
  if(m.near)band(15.399,15.606,.916,marble);
}
// A small original relief of forest ridges and waterbirds in the position
// of the hall's display. It contains no video or borrowed photograph.
function panorama(m){
  const p=(u,v,d)=>[u,v,10.026-d];
  for(let i=0;i<2;i++){
    const z=.036+i*.028,c=i?0x3a6b55:0x81a7ad;
    const q=[0,.11,.66,.3,.13,.71,.21,.44,.23,.14,.09];
    const top=j=>7.97-i*.56+q[(j+4*i)%q.length];
    for(let j=0;j<10;j++){
      const a=-3.146+.63*j,b=a+.63;
      m.face(p(a,7.02,z),p(b,7.02,z),p(b,top(j+1),z),p(a,top(j),z),c);
    }
  }
  const sun=i=>p(-1.934+.302*sin(i*PI/7),9.163+.302*cos(i*PI/7),.083);
  for(let i=0;i<14;i++)m.tri(p(-1.934,9.163,.083),sun(i),sun(i+1),0xf6c574);
  for(const [x,y,w] of [[1.463,9.215,1.018],[.464,8.923,.647],[-.672,9.498,.556]]){
    for(const s of sides){
      m.tri(p(x,y,.092),p(x+w*s*.423,y+w*.239,.092),p(x+w*s*.504,y+w*.116,.092),marble);
      m.tri(p(x+w*s*.423,y+w*.239,.092),p(x+w*s*.791,y+w*.165,.092),p(x+w*s*.485,y+w*.088,.092),ivory);
    }
  }
  for(const x of bays(6.077,18)){
    if(x>-.911&&x<1.047)continue;
    const h=.491+.228*sin(x*7.553);
    for(let j=0;j<3;j++){
      const a=7.174+h*j*.36,b=a+h*.64,d=(4-j)*.083;
      m.tri(p(x-d,a,.104),p(x+d,a,.104),p(x,b,.104),j%2?0x416d51:0x2e543f);
    }
  }
  for(let j=0;j<3;j++){
    const y=7.133+j*.178;
    m.box(0,9.892,1.64-.41*j,.034,y,y+.053,0xc3d8db);
  }
}
function gallery(m){
  for(const s of sides){
    m.box(s*15.628,0,1.275,22.321,-.23,5.614,0x497a73,m.near?TEX.office:0,3.4,4.1);
    m.rect(s*15.638,0,1.331,22.321,5.585);
    m.box(s*13.581,0,5.619,22.945,5.342,14.33,teal);
    m.box(s*12.714,0,5.611,23.551,5.325,6.589,marble);
    if(!m.near)continue;
    for(const z of [-8.145,-4.156,4.156,8.145]){
      m.disc(s*13.736,z,.332,.054,5.676,stone,10);
      m.rect(s*13.737,z,.636,.636,5.59);
    }
    m.frame(0,0,s===1?PI:0,()=>{
      // The two interior ends frame views through the zoo. A relief panel
      // carries branching trees above hanging foliage, without a screen.
      m.box(0,10.84,14.719,.357,5.77,10.938,0x468676);
      m.box(0,10.478,13.086,.463,6.061,10.599,0x96b9ac);
      m.box(0,10.181,11.983,.201,6.645,10.151,0x497b7c);
      m.box(0,10.084,20.192,.792,5.634,6.032,ivory);
      for(const k of sides){
        line(m,[[k*4.759,6.889,10.01],[k*4.91,7.954,10.01],[k*4.491,9.899,10.01]],.214,foam);
        m.beam([k*4.739,8.496,10.016],[k*3.318,9.919,10.016],.171,foam);
        m.beam([k*4.718,8.952,10.024],[k*5.597,9.881,10.024],.172,foam);
      }
      for(const x of bays(15.328,5))m.frame(x,9.693,PI,()=>creeper(m,0,6.007,0,2.42,1.017,6));
      for(const x of bays(17.151,6))m.frame(x,10.536,PI,()=>creeper(m,0,13.426,0,2,1.559,6));
      const pane=[[-3.207,6.977,10.026],[3.209,6.977,10.026],[3.209,9.91,10.026],[-3.207,9.91,10.026]];
      m.face(...pane,0x89a7bc,TEX.tower,cool);
      panorama(m);
    });
    m.frame(0,0,s*PI/2,()=>{
      for(const x of bays(16.614,4))m.frame(x,9.83,PI,()=>creeper(m,0,6.568,0,2.819,1.5,6));
      for(const x of bays(17.055,5))m.frame(x,10.71,PI,()=>creeper(m,0,13.691,0,2.707,1.445,5));
      m.box(0,10.797,21.485,.545,9.561,11.761,0x93adb9,TEX.glass,1.524,2.311);
      m.box(0,10.612,21.566,.711,9.257,9.612,limestone);
    });
  }
  if(m.near){
    // The gallery curls around the eastern drum above the pedestrian hall.
    const x=11.807,z=-.523;
    m.disc(x,z,.582,.049,6.001,stone,16);
    m.rect(x,z,1.267,1.267,6.23);
    // The visible lower return curls up from the back of the eastern
    // colonnade. The screened stair is scenery outside the through route.
    const turn=(j,r,h)=>[x+r*cos((j-16)*PI/32),h,z+r*sin((j-16)*PI/32)];
    for(let i=0;i<16;i++){
      const y=.081+i*.181,t=y+.181;
      m.face(turn(i,1.646,y),turn(i,3.308,y),turn(i,3.308,t),turn(i,1.646,t),stone);
      m.face(turn(i,1.646,t),turn(i,3.308,t),turn(i+1,3.308,t),turn(i+1,1.646,t),granite);
      for(const r of [1.646,3.308]){
        m.face(turn(i,r,y-.151),turn(i,r,t),turn(i+1,r,t),turn(i+1,r,t-.151),jade);
        m.beam(turn(i,r,t),turn(i,r,t+.913),.064,foam);
        m.beam(turn(i,r,t+.891),turn(i+1,r,t+1.072),.105,0x518578);
      }
    }
    for(const h of [.397,1.189])m.beam(turn(0,1.649,h),turn(0,3.311,h),.087,0x518578);
    for(const r of bays(1.541,5))m.beam(turn(0,r+2.477,.394),turn(0,r+2.477,1.189),.058,foam);
    m.block(seq(9,i=>{const [a,,b]=turn(i*2,3.383,0);return [a,b];})
      .concat(seq(9,i=>{const [a,,b]=turn(16-i*2,1.572,0);return [a,b];})),4.148);
    for(let i=0;i<32;i++){
      const a=i*TAU/32,b=(i+1)*TAU/32,h=2.982+2.687*i/32;
      const p=(a,r,h)=>[x+r*cos(a),h,z+r*sin(a)];
      m.face(p(a,.482,h+.413),p(a,3.322,h+.413),p(b,3.322,h+.502),p(b,.482,h+.502),stone);
      m.face(p(a,3.322,h),p(a,3.322,h+.413),p(b,3.322,h+.503),p(b,3.322,h+.089),marble);
      m.face(p(a,.471,h),p(a,3.322,h),p(b,3.322,h+.089),p(b,.471,h+.089),granite);
      for(const t of [.816,1.269])m.beam(p(a,3.32,h+t),p(b,3.32,h+t+.089),.082,iron);
      m.beam(p(a,3.323,h+.414),p(a,3.323,h+1.277),.069,ash);
    }
  }
}

// Long ticket pavilions, with curved corners and mint bands floating
// between three narrow continuous strips of glazing.
function wing(m,outer){
  const loop=rounded(40.402,27.644,4.353,m.near?5:1);
  const pillar=rounded(38.258,25.481,3.674,m.near?5:2);
  course(m,pillar,-.286,.413,stone);
  m.block(pillar,12.622);
  if(m.near){
    for(let i=0;i<pillar.length;i++){
      const a=pillar[i],b=pillar[(i+1)%pillar.length];
      const w=hypot(a[0]-b[0],a[1]-b[1]);
      const n=max(1,Math.round(w/4.83));
      for(let k=0;k<n;k++)for(let j=0;j<8;j++){
        const p=mix(a,b,k/n),q=mix(a,b,(k+1)/n),y=.382+j*.65;
        m.face(point(p,y),point(q,y),point(q,y+.65),point(p,y+.65),0xe1f1e7,TEX.tower,mosaic);
      }
    }
  }else course(m,pillar,.41,5.668,teal);
  course(m,loop,5.253,11.839,m.near?0x7b9da5:0x386673,.965,.965,TEX.glass,2.136);
  for(const [i,h] of [5.316,7.625,9.828].entries()){
    const color=i%2?0x9ec5b3:0x94bbaa;
    course(m,loop,h,h+1.554,color);
    if(!m.near)continue;
    course(m,loop,h-.094,h+.075,marble,1.006,1.006);
    course(m,loop,h+1.501,h+1.641,foam,1.006,1.006);
    for(let j=0;j<loop.length;j++){
      const a=loop[j],b=loop[(j+1)%loop.length];
      m.face(point(a,h),point(b,h),point(b,h,.955),point(a,h,.955),ash);
      m.face(point(a,h+1.534),point(b,h+1.534),point(b,h+1.534,.956),point(a,h+1.534,.956),stone);
    }
  }
  slab(m,loop,11.88,12.817,limestone,1.014,1.023);
  if(!m.near)return;
  course(m,loop,12.747,12.947,white,1.026,1.026);
  for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
    for(const [i,x] of bays(30.792,6).entries()){
      for(const u of sides){
        const p=[x+u*.935,.328,12.876],q=[x+u*2.436,5.553,13.364];
        m.beam(p,q,.354,jade);
        m.rect(x+u*.935,12.875,.354,.355,2.38);
        m.box(x+u*.934,12.858,.494,.533,-.138,.476,stone);
      }
      if(i%2===1){
        m.box(x,12.787,1.521,.219,1.055,3.16,foam);
        face(m,x,12.928,1.31,1.176,1.857,booth);
        m.box(x,13.064,1.789,.512,1.016,1.156,limestone);
        m.box(x,12.988,1.633,.357,3.126,3.297,marble);
        m.rect(x,12.995,1.84,.518,3.24);
      }
    }
    for(const x of bays(30.577,11)){
      m.box(x,13.41,.109,.14,6.813,11.964,foam);
    }
    for(const [x,y,d] of [[-3.281,6.766,4.184],[6.477,9.125,4.986]]){
      const a=x-d/2,b=x+d/2;
      m.face([a,y,13.872],[b,y,13.872],[b-.327,y+.963,13.872],[a+.323,y+.963,13.872],0x9ec5b3);
      for(const s of sides)m.beam([x+s*d/2,y,13.889],[x+s*(d/2-.327),y+.961,13.889],.083,foam);
    }
    for(const sign of sides){
      m.beam([sign*11.186,5.34,13.951],[sign*12.611,11.857,13.933],.272,jade);
      m.beam([sign*3.387,5.337,13.954],[sign*2.539,9.733,13.94],.242,jade);
      m.beam([sign*8.266,7.31,13.957],[sign*9.147,11.839,13.935],.209,jade);
    }
    for(const [x,y,w] of [[-11.151,6.702,5.92],[3.246,9.151,6.02],[-2.26,11.387,4.38],[11.34,11.38,4.92]]){
      creeper(m,x,y,13.919,w,.913,9);
    }
    m.frame(0,0,PI/2,()=>{
      for(const x of bays(16.577,4))for(const a of sides){
        m.beam([x+a*.667,.262,19.29],[x+a*1.899,5.581,19.832],.375,jade);
        m.rect(x+a*.661,19.286,.37,.39,2.81);
      }
    });
  });
  for(const z of [-10.45,8.594]){
    m.box(outer*6.525,z,6.57,2.552,12.814,13.396,stone);
    for(const x of bays(6.265,6))m.box(outer*6.525+x,z,.751,2.266,13.376,13.476,ash);
  }
  if(outer===1)for(const x of bays(12,8))for(const z of [-6.3,-4.395,-2.5]){
    const u=x-4.229;
    m.face([u-.707,13.036,z+.735],[u+.706,13.036,z+.735],[u+.706,13.729,z-.735],[u-.707,13.729,z-.735],lake);
    m.beam([u-.707,12.853,z-.731],[u-.707,13.717,z-.735],.079,ash);
  }
}
function hall(m){
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    const x=s===1?.801:.416;
    m.frame(x,15.736,0,()=>tiger(m));
    tunnel(m,x,s===1);
    zooFascia(m,s===1);
  });
  gallery(m);
  rotunda(m);
  platform(m,0,0,31.506,31.297,-.268,.082,limestone);
  paving(m,0,0,31.472,31.281,.107,stone,1.73);
  platform(m,.134,0,5.077,47.261,-.201,.14,basalt);
  paving(m,.134,0,5.058,47.24,.166,0x9e9989,1.23);
}
// The attached Natural History Museum. Its western drum and grooved
// connector are part of the zoo outline. The high curving wing to the north
// and the connector spanning the street are two distinct mapped ways.
function concourse(m){
  const x=-40.726;
  m.box(x,0,31.594,14.886,-.207,6.746,0x477576,m.near?TEX.glass:0,1.622,3.03);
  m.rect(x,0,31.577,14.868,8.986);
  m.box(x,0,32.013,15.172,6.511,7.971,jade);
  m.box(x,0,32.441,15.348,7.903,8.181,foam);
  if(!m.near)return;
  m.frame(x,0,0,()=>{
    for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
      const z=7.557;
      for(const h of [.645,3.916,6.497])m.box(0,z,30.856,.282,h,h+.128,stone);
      for(const u of bays(30.291,21)){
        for(const k of sides)m.beam([u+k*.684,4.017,z],[u,6.563,z],.132,foam);
        m.box(u,z,.091,.139,.669,4.038,foam);
      }
      for(let j=0;j<5;j++)m.box(0,z,30.358,.074,4.193+j*.419,4.279+j*.419,0x9db8ab);
      for(const u of bays(29.807,5))creeper(m,u,7.981,z+.124,3.226,1.057,8);
    });
  });
}
function glassDrum(m){
  const n=m.near?48:16,ring=seq(n,i=>[18.015*sin(i*TAU/n),17.989*cos(i*TAU/n)]);
  const profile=m.near?[
    [-.34,.937],[.61,.978,stone],[4.523,.981,0x72a3b2],[6.818,1,0xa6bbcc],
    [9.658,.975,0x92aaba],[12.516,.918,0xb4cada],[15.162,.807,0xc1d1d8],[16.217,.795,foam]
  ]:[[-.314,.944],[7.527,1,0x528696],[15.684,.805,0x84a9bb]];
  for(let i=1;i<profile.length;i++){
    const [y,u]=profile[i-1],[t,v,c]=profile[i];
    course(m,ring,y,t,c,u,v,i>1?TEX.glass:0,1.37);
  }
  m.block(ring.map(([x,z])=>[x*.955,z*.955]),15.785);
  slab(m,ring,15.696,16.326,foam,.794,.792);
  slab(m,ring,16.279,16.729,stone,.577,.556);
  if(!m.near)return;
  for(let i=0;i<n;i+=2){
    const a=ring[i],p=profile.map(([h,r])=>point(a,h,r+.009));
    line(m,p,.31,0x9fb780);
    m.beam(p.at(-1),point(a,16.994,.812),.288,0xb4c791);
  }
  for(const h of [4.521,6.826])course(m,ring,h,h+.094,lake,1.003,1.003);
  m.box(0,14.42,14.876,5.918,.072,4.531,0x537780,TEX.glass,1.541,1.954);
  for(const x of bays(13.842,6)){
    m.box(x,17.489,2.028,.293,.161,3.697,foam);
    face(m,x,17.646,1.908,.261,3.207,booth);
    m.box(x,17.699,.09,.071,.163,3.508,foam);
    m.rect(x,17.486,2.15,.36,4.678);
  }
  m.box(0,17.321,16.243,4.243,4.071,4.631,jade);
  m.box(0,17.236,16.641,4.733,4.582,4.769,marble);
  for(const s of sides){
    m.box(s*7.626,18.984,.416,.483,.076,4.314,marble);
    m.rect(s*7.619,18.984,.484,.505,4.57);
  }
  for(const x of bays(11.192,5))m.face([x-.641,4.041,18.66],[x+.641,4.041,18.66],
    [x+.641,4.041,18.904],[x-.641,4.041,18.904],white,TEX.tower,cool);
}
function naturalHistory(m){
  // OSM w265623270. Sample the rounded footprint at changes in curvature,
  // including the small waists near the front and rear exhibition halls.
  const points=[[-104.05,-131.44],[-105.67,-121.22],[-104.16,-113.9],[-105.61,-105.69],
    [-110,-93],[-110.6,-85.21],[-109.83,-77.43],[-104.9,-64.1],[-103.16,-54.43],
    [-104.27,-48.29],[-103.98,-43.09],[-100.37,-33.27],[-94.19,-29.05],[-89.18,-27.23],
    [-83.93,-26.41],[-62.27,-26.37],[-57.03,-27.09],[-52.05,-28.81],[-45.94,-32.92],
    [-43.71,-37.62],[-42.25,-47.87],[-43.5,-54.17],[-42.34,-62.72],[-42.93,-65.48],
    [-39.04,-77.15],[-38.43,-84.93],[-39.21,-92.72],[-43.06,-103.84],[-44.98,-113.41],
    [-43.65,-119.83],[-45.09,-130.14],[-47.31,-134.91],[-53.42,-139.24],[-63.64,-142.02],
    [-85.31,-142.4],[-95.56,-140.12],[-101.76,-136.1]];
  const ring=points.filter((_,i)=>m.near||[0,1,2,4,5,6,8,10,11,12,14,15,17,18,20,21,24,25,26,28,29,31,32,33,34,35,36].includes(i))
    .map(([x,z])=>[x+74.513,z+84.384]);
  m.block(ring.map(([x,z])=>[.966*x,.973*z]),22.684);
  // At distance one flush skin replaces the deep recesses and their soffits.
  const recess=m.near?.969:1;
  course(m,ring,-.505,.609,ash,.965,recess);
  const levels=[.609,4.719,8.878,13.131,17.355,22.356];
  for(let i=1;i<levels.length;i++){
    const y=levels[i-1],t=levels[i],w=i===5?4.962:2.038;
    course(m,ring,y,y+w,m.near?0x9dbac4:0x538295,recess,recess,TEX.glass,1.939);
    if(i===5)continue;
    course(m,ring,y+w,t,jade);
    if(!m.near)continue;
    course(m,ring,y+w-.099,y+w+.097,marble,1.005,1.005);
    course(m,ring,t-.092,t+.052,foam,1.005,1.005);
    for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length];
      m.face(point(a,y+w),point(b,y+w),point(b,y+w,.96),point(a,y+w,.96),stone);
      m.face(point(a,t),point(b,t),point(b,t,.96),point(a,t,.96),stone);
    }
  }
  slab(m,ring,22.285,23.768,marble,1.016,1.024);
  if(m.near)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const n=Math.round(hypot(a[0]-b[0],a[1]-b[1])/6)+1;
    for(let j=0;j<n;j++){
      const u=mix(a,b,j/n),v=mix(a,b,(j+.29)/n);
      m.beam(point(u,.545,.984),point(v,22.295,1.018),.267,0xadccaf);
      if(j%2===0)m.beam(point(mix(u,v,.795),18.822,1.006),point(mix(a,b,(j+.663)/n),22.351,1.012),.25,foam);
    }
  }
  m.box(0,1.57,27.933,73.391,23.726,25.337,0x719698);
  m.box(0,1.62,28.865,74.11,25.23,25.659,limestone);
  if(m.near){
    for(const s of sides)for(const z of bays(72.448,5)){
      m.box(s*17.592,z,3.74,8.516,23.758,24.374,stone);
      for(const u of bays(7.837,5))m.box(s*17.595,z+u,3.215,1.081,24.367,24.447,ash);
    }
    for(const x of bays(19.48,6)){
      face(m,x+.592,56.284,2.89,.112,3.89,booth);
      m.box(x+.592,56.468,.168,.22,.16,4.08,foam);
    }
  }
}
function museum(m){
  concourse(m);
  m.frame(-73.126,-.733,0,()=>glassDrum(m));
  m.frame(-74.513,-84.384,0,()=>naturalHistory(m));
  // w1182956301 is mapped above the road, not at ground level.
  m.box(-73.041,-21.336,18.988,12.235,5.315,11.767,glass,m.near?TEX.glass:0,1.841,2.375);
  m.rect(-73.041,-21.336,18.98,12.23,12.71,5.315);
  for(const h of [5.273,8.521,11.522]){
    m.box(-73.043,-21.336,19.317,12.26,h,h+.462,jade);
    if(m.near)m.box(-73.041,-21.336,19.453,12.311,h+.442,h+.612,marble);
  }
  m.box(-73.037,-21.337,19.532,12.349,12.078,12.683,stone);
}
function zooCourt(m){
  // The approach reaches the edge of the public parking lane. The two
  // gardens taper beside it, leaving space between the trees and doors.
  m.box(32.349,23.811,114.053,19.997,-.263,.029,ash);
  paving(m,32.344,23.802,114.023,19.965,.055,0xe6dfcb,2.322);
  m.box(33.139,27.267,7.023,12.981,-.226,.078,0x8c8e87);
  if(m.near)paving(m,33.139,27.267,7.026,12.984,.098,0x969289,1.594);
  m.box(-73.16,25.211,27.357,18.794,-.291,.071,ash);
  paving(m,-73.161,25.213,27.335,18.776,.102,limestone,1.873);
  m.box(-42.48,21.069,36.422,25.218,-.371,.012,grass);
  m.box(-40.548,11.31,38.415,4.545,-.273,.071,ash);
  paving(m,-40.541,11.311,38.389,4.53,.096,stone,1.721);
  for(const s of sides){
    const x=33.31+s*37.719,z=24.554;
    m.frame(x,z,0,()=>{
      const loop=rounded(32.39,13.662,1.842,m.near?4:1);
      slab(m,loop,-.139,.148,stone);
      slab(m,loop,.142,.217,grass,.982,.971);
      const a=-s*14.964;
      m.frame(a,0,-PI/2,()=>flowers(m,0,0,10.146,.211,m.near?29:0,.188));
      m.rect(a,0,.721,10.381,.616);
      canopy(m,-s*8.691,-.487,4.62,2.216,0,.133);
      if(m.near)for(const [i,u] of bays(18.761,6).entries()){
        oval(m,3.538*s+u,.723,3.741+.91*sin(i*4.651),.978,.732,1.121,i%2?leaf:bush,8);
        m.rect(3.538*s+u,3.741+.91*sin(i*4.651),1.279,1.384,1.461);
      }
    });
    lantern(m,33.31+s*18.864,30.841,.047,3.582);
    lantern(m,-73.16+s*10.773,29.687,.056,3.641);
  }
  for(const [x,z] of [[-50.922,21.744],[-35.77,23.909],[-95.231,10.051]]){
    canopy(m,x,z,6.736,2.842,1);
    if(m.near){
      m.disc(x,z,1.987,.025,.197,grass,12);
      oval(m,x+1.317,.45,z+.174,.787,.563,.714,bush,6);
      oval(m,x-.884,.489,z-.623,.775,.594,.831,leaf,6);
    }
  }
}
export function zooGate(m){
  museum(m);
  zooCourt(m);
  m.frame(32.735,-.769,0,()=>hall(m));
  m.frame(-4.72,-.247,0,()=>wing(m,-1));
  m.frame(68.89,-.247,0,()=>wing(m,1));
}
