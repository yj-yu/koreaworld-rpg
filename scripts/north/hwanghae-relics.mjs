// Three scenes in South Hwanghae. Gazetteer points locate the Paeyop ruins
// and Kwangjo stele. Hyonam uses the ravine marked on map sheet 6328 IV.
// Hidden elevations, sculptural relief, porch plans and paths are inferred.
import { TEX, PI, TAU, sin, cos, min, max, abs, mix, tint } from './model-kit.mjs';

const sides=[-1,1], stone=0xaaa696, ash=0x827f74, chalk=0xcac5b7;
const rust=0x913929, chestnut=0x65372c, dark=0x332e2b;
const jade=0x315c50, pine=0x467a63, celadon=0x89aa8d, gilt=0xd9a659;
const tile=0x555861, lip=0x888580, plaster=0xeee7d8;
const paintings = {
  pavilion:[4,4,124,43], shrine:[132,4,252,43], blossom:[4,50,124,86], band:[132,50,252,86],
  rubble:[4,93,120,176], paper:[127,93,194,176], door:[201,93,252,176],
  tablet:[4,183,103,252], shell:[110,183,175,252], sandy:[183,183,252,252]
};

function art(m,a,b,c,d,name,color=0xffffff,base=0,top=1) {
  const [x,y,r,t]=paintings[name];
  const uv=(i,j)=>[(i/256-.009)/.982,1-(j/256-.009)/.982];
  const lo=t+(y-t)*base,hi=t+(y-t)*top;
  m.face(a,b,c,d,color,TEX.arch,[uv(x,lo),uv(r,lo),uv(r,hi),uv(x,hi)]);
}

function panel(m,x,z,w,b,t,name,c) {
  art(m,[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],name,c);
}

// Successive loops of a carved solid, with optional depth, offset and twist.
function turned(m,x,z,rows,c,n=8,twist=0) {
  const first=rows[0],last=rows.at(-1);
  function pt([y,r,d=r,u=0,v=0,t=0],i) {
    const a=twist+t+TAU*i/n;
    return [x+u+r*cos(a),y,z+v+d*sin(a)];
  }
  for(let i=0;i<n;i++) {
    let a=pt(first,i),b=pt(first,i+1);
    if(first[1])m.tri([x+(first[3]||0),first[0],z+(first[4]||0)],a,b,tint(c,.72));
    for(let j=1;j<rows.length;j++){
      const u=pt(rows[j],i),v=pt(rows[j],i+1);
      if(!rows[j][1])m.tri(a,u,b,c);
      else if(!rows[j-1][1])m.tri(a,u,v,c);
      else m.face(a,u,v,b,c);
      a=u;b=v;
    }
    if(last[1])m.tri([x+(last[3]||0),last[0],z+(last[4]||0)],b,a,c);
  }
}

function oval(m,x,z,y,w,d,h,c,n=6) {
  turned(m,x,z,[[y-h,0],[y-h*.51,.87*w,d*.84],[y+h*.18,w,d],
    [y+h*.78,w*.64,d*.65],[y+h,0]],c,n,.13);
}

function stop(m,x,z,w,d,top) {
  m.block(Array.from({length:8},(_,i)=>[x+w*cos((i+.5)*PI/4),z+d*sin((i+.5)*PI/4)]),top);
}

// Both the lower treads and the upper landing have their own complete edge.
// In the local frame the staircase descends toward +Z.
function stairs(m,x,z,w,run,upper,lower,count,c=stone) {
  const rise=(upper-lower)/(count+1),d=run/count;
  for(let i=0;i<count;i++){
    const t=upper-rise*(i+1),u=z+d*(i+.5);
    m.box(x,u,w,d,lower-.11,t,tint(c,.73),0,1,1,tint(c,1+.054*cos(i*3)));
    m.tread(x,u,w,d,t);
    if(m.near)m.box(x,u+d*.466,w+.026,d*.18,t-.083,t-.015,tint(c,1.095));
  }
}

// Floors and facings are separate so the irregular retaining stone has
// a constant real-world scale on terraces of different widths.
function terrace(m,x,z,w,d,b,t,surface='sandy',wall='rubble') {
  const n=m.near?Math.ceil(w/3.84):1,k=m.near?Math.ceil(d/3.84):1;
  const p=(i,j)=>[x+(i/n-.5)*w,t,z+(j/k-.5)*d];
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=p(i,j),u=p(i+1,j),v=p(i+1,j+1),r=p(i,j+1);
    const c=1+.042*sin(18*i+2*j);
    if(m.near&&surface)art(m,a,u,v,r,surface,tint(0xfffaff,c));
    else m.face(a,u,v,r,tint(surface?0xb8a379:0x9f9b8e,c));
  }
  const sides=[[p(0,0),p(n,0)],[p(n,0),p(n,k)],[p(n,k),p(0,k)],[p(0,k),p(0,0)]];
  for(const [a,v]of sides) {
    const length=Math.hypot(a[0]-v[0],a[2]-v[2]);
    const cols=m.near?Math.ceil(length/(wall?2.82:4)):1;
    const rows=m.near?Math.ceil((t-b)/2.15):1;
    const q=(i,j)=>[a[0]+(v[0]-a[0])*i/cols,b+(t-b)*j/rows,a[2]+(v[2]-a[2])*i/cols];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const h=q(i,j),u=q(i+1,j),r=q(i+1,j+1),e=q(i,j+1);
      if(m.near&&wall)art(m,h,u,r,e,wall,tint(0xf7f5ef,.94+.06*cos(i*14+j)));
      else m.face(h,u,r,e,ash);
    }
  }
  m.tread(x,z,w,d,t);
}

function rock(m,x,z,y,w,d,h,c=ash,theta=0) {
  if(!m.near) {
    turned(m,x,z,[[y-.38*h,w*.46,d*.43],[y+.69*h,w*.431,d*.37],[y+h,0]],c,5,theta);
    return;
  }
  m.frame(x,z,theta,()=>{
    const rows=[[y-h*.38,w*.46,d*.43],[y+h*.25,w*.5,d*.5,-.04*w],
      [y+h*.81,w*.42,d*.37,.05*w,0,.25],[y+h,w*.21,d*.25,-.02*w,-.034*d]];
    turned(m,0,0,rows,c,6,.29);
    if(h<1.34||w<1.5)return;
    // Short veins follow the same diagonal as each cleaved face.
    function point(j,i){
      const [t,r,v,u=0,o=0,b=0]=rows[j],a=i*PI/3+.29+b;
      return [u+r*cos(a),t,o+v*sin(a)];
    }
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const a=point(j,i),b=point(j+1,i),d=point(j,i+1),e=point(j+1,i+1);
      const v=.423+.206*sin(i*1.549+j*4.83+x+z),u=.478+.141*cos(x+2.31*i);
      const lift=p=>[p[0]+.032*cos(i*PI/3+.836),p[1],p[2]+.034*sin(i*PI/3+.836)];
      const edge=lift(mix(d,b,v)),toe=lift(mix(d,b,v+.067));
      m.tri(lift(mix(a,b,u)),edge,toe,tint(c,.74));
      m.tri(edge,toe,lift(mix(d,e,u+.26)),tint(c,.81));
      m.tri(lift(mix(a,b,.87)),lift(mix(a,b,.91)),lift(mix(d,b,.58)),tint(c,1.182));
    }
  });
}

function grass(m,x,z,y,w,c=0x778245) {
  if(!m.near)return;
  for(let j=0;j<9;j++) {
    const a=2.4*j+x, u=cos(a)*w, v=sin(a)*w;
    const l=.36+.44*cos(j*6.45);
    const base=[x+.14*u,y-.046,z+.14*v],tip=[x+l*u,y+w*(.736+.179*sin(j*4.4)),z+l*v];
    const A=[x+.39*u+.14*v,y+w*.4,z+.39*v-.14*u];
    const B=[x+.39*u-.14*v,y+w*.4,z+.39*v+.14*u];
    m.tri(base,A,B,tint(c,.7));m.tri(B,A,tip,tint(c,1+.2*cos(4*j)));
  }
}

function tree(m,x,z,y,h,angle,leaf=0x425e41,broad=false) {
  const p=(a,b,c)=>[h*a,y+h*b,h*c],bark=0x665242;
  m.frame(x,z,angle,()=>{
    const trunk=[p(0,-.1,0),p(.065,.32,.03),p(.01,.54,.062),p(.091,.77,.022),p(.11,.93,.01)];
    if(!m.near){
      m.beam(trunk[0],trunk[3],h*.043,bark);
      turned(m,0,0,[[y+h*.49,h*.11,h*.13],[y+h*.72,h*.37,h*.34,h*.062],[y+h,h*.11,h*.14,h*.11]],leaf,6);
      return;
    }
    for(let i=1;i<trunk.length;i++)m.beam(trunk[i-1],trunk[i],h*(.062-.009*i),bark,6);
    for(let i=0;i<7;i++) {
      const a=i*2.4,r=.28-.018*i,u=r*cos(a),v=r*sin(a),t=.56+i*.063;
      const start=trunk[1+Math.floor(i/3)],tip=p(.042+u,t,v+.035);
      const joint=p(.045+u*.75,t-.145,v*.71+.014);
      m.beam(start,joint,h*.032,bark,5);m.beam(joint,tip,h*.018,bark,5);
      const col=tint(leaf,.81+.049*i);
      for(let j=0;j<2;j++){
        const X=tip[0]+h*.08*cos(a+3*j),Z=tip[2]+h*.088*sin(a+3*j),Y=tip[1]+h*.041*j;
        const R=(.19-.03*j)*h,H=R*(broad?.83:.43);
        turned(m,X,Z,[[Y-H*.53,0],[Y,R,R*.8],[Y+H*.72,R*.72,R*.63],[Y+H,0]],tint(col,1+.096*j),7,a);
      }
    }
    for(let i=0;i<5;i++)m.beam([0,y+h*.11,0],p(.1*cos(1.26*i),-.012,.096*sin(1.26*i)),h*.034,bark,5);
    stop(m,0,0,h*.059,h*.059,y+h*.42);
  });
}

// A paljak roof has four splayed skirts. At the break, the two long slopes
// carry on up to the ridge while the ends stop against a recessed gable.
function paljak(m,length,depth,y,rise,plain=false) {
  const w=length/2,d=depth/2,hip=.52,g=w-d*hip,thick=.192;
  const grid=m.near?[-1,-.85,-.63,-.39,0,.39,.63,.85,1]:[-1,-.5,0,.5,1];
  const steps=m.near?[0,.24,hip,.77,1]:[0,hip,1];
  const h=(u,t)=>y+rise*(.46*t+.54*t*t+(.167-.105*t)*abs(u)**4);
  const width=t=>w-d*min(t,hip);
  const long=(s,u,t)=>[u*width(t),h(u,t),s*d*(1-t)];
  const end=(s,u,t)=>[s*width(t),h(u,t),u*d*(1-t)];
  const up=([x,b,z],r)=>[x,b+r,z];
  const rim=(fn,s,u,t,dy)=>up(fn(s,u,t),dy);
  const base=plain?chestnut:jade;
  for(const s of sides)for(const fn of [long,end]){
    const rows=fn===long?steps:steps.filter(t=>t<=hip);
    const p=(u,t,dy=0)=>rim(fn,s,u,t,dy);
    for(let i=1;i<grid.length;i++){
      const l=grid[i-1],r=grid[i];
      for(let j=1;j<rows.length;j++){
        const a=rows[j-1],b=rows[j];
        const A=p(l,a),B=p(r,a),C=p(r,b),D=p(l,b);
        if(!m.near){m.face(A,B,C,D,tile);continue;}
        const n=Math.hypot(B[0]-A[0],B[2]-A[2])/.32;
        m.wall(A,B,D,C,tint(tile,.89+.05*j),TEX.tile,n,d*(b-a)/.58);
        m.face(p(l,a,-thick),p(r,a,-thick),p(r,b,-thick),p(l,b,-thick),base);
      }
      m.face(p(l,0),p(r,0),p(r,0,-thick),p(l,0,-thick),lip);
      if(m.near){
        m.beam(p(l,0,-.22),p(r,0,-.22),.106,plain?ash:chestnut);
        m.beam(p(l,0,-.305),p(r,0,-.305),.072,plain?chalk:celadon);
      }
    }
    if(!m.near)continue;
    const span=fn===long?length:depth,rolls=Math.round(span/.318);
    for(let i=0;i<rolls;i++) {
      const u=(2*i+1)/rolls-1;
      const head=p(u,-.018,.028);
      const ridge=t=>p(u,t,.034),roll=tint(lip,.87+.092*sin(i));
      m.beam(head,ridge(.28),.122,roll,6);
      if(i%2===0){
        m.beam(ridge(.28),ridge(hip),.11,roll);
        if(fn===long) {
          m.beam(ridge(hip),ridge(.77),.088,roll);
          m.beam(ridge(.77),ridge(.99),.076,roll);
        }
      }
      // Light ceramic discs on the exposed ends of the round pan tiles.
      const cap=j=>{
        const a=TAU*j/6,q=.061*cos(a),h=.061*sin(a);
        return [head[0]+(fn===long?q:.017*s),head[1]+h,head[2]+(fn===long?.017*s:q)];
      };
      for(let j=1;j<5;j++)m.tri(cap(0),cap(j),cap(j+1),i%5===0?stone:chalk);
      const A=p(u,-.012,-.244),B=p(u,.25,-.235);
      m.beam(A,B,.112,plain?0x705244:pine);
      m.beam(p(u,-.026,-.244),A,.127,plain?chalk:0xe9dcc6);
    }
  }
  for(const s of sides){
    const point=(t,r=0)=>rim(long,t,s,r,0);
    const endHeight=h(0,hip)-thick-.05;
    const middle=[s*g,endHeight,0],peak=point(1,1);
    for(const v of sides){
      const ankle=point(v,hip);
      const lower=[s*g,endHeight,ankle[2]];
      const onFace=(p,extra=.042)=>[p[0]+s*extra,p[1],p[2]];
      const bend=point(v,.77);
      m.face(lower,ankle,bend,middle,plain?rust:chestnut);
      m.tri(middle,bend,peak,plain?rust:chestnut);
      const elbow=point(v,.24);
      m.beam(up(point(v),.068),up(elbow,.063),.19,lip);
      m.beam(up(elbow,.063),up(ankle,.063),.19,lip);
      if(!m.near)continue;
      m.beam(onFace(ankle),onFace(bend),.177,lip);
      m.beam(onFace(bend),onFace(peak),.177,lip);
      m.beam(onFace(up(ankle,-.21)),onFace(up(bend,-.21)),.138,plain?chalk:jade);
      m.beam(onFace(up(bend,-.21)),onFace(up(peak,-.21)),.138,plain?chalk:jade);
      for(let j=0;j<5;j++){
        const t=(j+.36)/5,X=s*g+s*.022,Z=ankle[2]*t;
        const b=endHeight+.036,top=h(1,1-(1-hip)*t)-.32;
        m.box(X,Z,.05,.054,b,top,tint(rust,.86));
      }
      m.beam(up(elbow,.161),up(point(v),.185),.089,ash);
      m.beam(up(point(v),.198),up(point(v,-.018),.356),.12,lip);
    }
    if(m.near){
      const runner=(a)=>[s*g*a,h(a,1)+.058,0];
      m.beam(runner(0),runner(.68),.242,lip);
      m.beam(runner(.68),runner(1),.242,lip);
      m.beam(up(runner(1),-.05),[s*(g+.11),peak[1]+.37,0],.193,ash);
      m.box(s*g,0,.24,.32,endHeight-.05,peak[1]-.12,rust);
    }else m.beam([0,h(0,1),0],peak,.19,lip);
  }
}

function post(m,x,z,y,t,r=.17) {
  if(!m.near){m.box(x,z,2*r,2*r,y,t,rust);return;}
  m.ring(x,z,r*1.69,r*1.69,y-.027,r*1.52,r*1.52,y+.18,stone,8);
  turned(m,x,z,[[y+.15,r],[y+(t-y)*.37,r*1.13],[t,r*.91]],rust,10,.25);
  m.disc(x,z,r*1.098,t-.28,t-.19,jade,10);
  m.disc(x,z,r*1.097,t-.178,t-.137,gilt,10);
  m.box(x,z,r*2.74,r*2.74,t-.09,t+.07,chestnut);
}

function eaves(m,x,z,width,count,y,angle,plain=false) {
  m.frame(x,z,angle,()=>{
    m.box(0,0,width+.38,.267,y-.88,y-.59,plain?chestnut:jade);
    m.box(0,.15,width+.61,.36,y-.57,y-.356,pine);
    if(!m.near)return;
    const w=width/count;
    for(let i=0;i<count;i++)panel(m,(i+.5)*w-width/2,.143,w-.013,y-.87,y-.60,plain?'band':'blossom');
    for(let i=0;i<=count;i++){
      const u=i*w-width/2;
      m.box(u,.18,.427,.59,y-1,y-.846,chestnut);
      m.box(u,.28,.565,.78,y-.839,y-.706,jade);
      m.box(u,.36,.93,.24,y-.708,y-.555,pine);
      m.box(u,.47,.294,.78,y-.612,y-.452,jade);
      m.box(u,.53,.418,.35,y-.446,y-.312,celadon);
      m.box(u,.607,.22,.56,y-.31,y-.065,pine);
      m.box(u,.75,.61,.21,y-.158,y+.057,plain?chestnut:rust);
      m.box(u,.866,.4,.08,y-.154,y-.011,gilt);
      m.beam([u,y-.855,.26],[u,y-.314,.82],.13,plain?celadon:gilt);
      for(const s of sides){
        m.beam([u+.13*s,y-.72,.42],[u+.445*s,y-.42,.53],.133,pine);
        m.box(u+.44*s,.515,.21,.32,y-.5,y-.376,rust);
      }
    }
    m.box(0,.69,width+.72,.236,y-.293,y-.165,jade);
    m.box(0,.8,width+.76,.096,y-.253,y-.203,gilt);
  });
}

function trim(m,w,d,n,t,plain=false) {
  m.box(0,0,w+.35,d+.35,t-.67,t+.22,chestnut);
  m.box(0,0,w+.91,d+.82,t-.379,t+.28,plain?0x735143:jade);
  m.box(0,0,w+1.78,d+1.65,t-.162,t+.17,plain?0x6d4a37:jade);
  for(const s of sides){
    eaves(m,0,s*d/2,w,n,t,s===1?0:PI,plain);
    eaves(m,s*w/2,0,d,2,t,-s*PI/2,plain);
  }
}

// The front of the Paeyop enclosure is gone. Only the two subsidiary
// roofs are suggested, separated by a broad break over the stone steps.
function sign(m,name,z,y) {
  m.box(0,z,2.07,.103,y-.392,y+.392,0x5d3728);
  panel(m,0,z+.066,2,y-.35,y+.35,name);
  for(const s of sides)m.box(s*.61,z-.133,.096,.222,y-.074,y+.47,chestnut);
}

function handrail(m,x,z,y,w,n) {
  if(!m.near){
    m.box(x,z,w,.12,y+.16,y+.31,rust);
    m.box(x,z,w,.16,y+.66,y+.83,chestnut);
    return;
  }
  m.box(x,z,w,.111,y+.164,y+.259,rust);
  m.box(x,z,w,.112,y+.672,y+.75,rust);
  m.box(x,z,w+.108,.16,y+.761,y+.825,chestnut);
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*w;
    m.box(u,z,.128,.128,y,y+.735,rust);
    for(const s of sides){
      m.box(u+s*.16,z,.055,.066,y+.247,y+.722,celadon);
      m.beam([u+s*.165,y+.266,z],[u+s*.329,y+.477,z],.056,jade);
      m.beam([u+s*.329,y+.477,z],[u+s*.165,y+.675,z],.056,jade);
    }
  }
  m.rect(x,z,w,.139,y+.84);
}

function chongpung(m) {
  const w=8.64,d=4.32,y=4.14,t=7.57;
  terrace(m,0,0,w+.8,d+.76,3.36,y,null);
  m.frame(w/2+.4,0,-PI/2,()=>stairs(m,0,0,2.41,.85,y,3.6,2));
  for(const s of sides){
    m.box(0,s*(d/2+.38),w+.88,.115,y-.18,y-.012,chestnut);
    for(let i=0;i<=3;i++) {
      const x=w*(i/3-.5);
      post(m,x,s*d/2,y,t-.81,.182);
      stop(m,x,s*d/2,.31,.31,t-.81);
    }
    for(let i=0;i<3;i++)handrail(m,w*(i-1)/3,s*d/2,y,w/3-.19,4);
  }
  post(m,-w/2,0,y,t-.81,.179);
  stop(m,-w/2,0,.308,.308,t-.81);
  m.frame(-w/2,0,PI/2,()=>{
    for(const s of sides)handrail(m,s*d/4,0,y,d/2-.19,3);
  });
  if(m.near){
    // Each plank has a dark joint. Leave the landing and the central
    // passage on the eastern end open to the adjoining step.
    for(let i=0;i<19;i++)m.box(0,(i-9)*.26,w+.56,.238,y-.011,y+.023,tint(0x966845,.95+.092*sin(i*6)));
    for(const s of sides){
      m.box(w/2,s*1.823,.121,.84,y+.69,y+.801,chestnut);
      m.box(w/2,s*1.425,.114,.14,y,y+.913,rust);
      m.rect(w/2,s*1.823,.121,.84,y+.9);
    }
    for(let i=0;i<4;i++)m.box((i-1.5)*w/3,0,.244,d+.67,t-.847,t-.397,pine);
    for(let i=0;i<10;i++)m.box((i-4.5)*.809,0,.099,d+.069,t-.815,t-.619,0x7c593e);
    for(let i=0;i<5;i++)m.box(0,(i-2)*.845,w,.108,t-.821,t-.614,chestnut);
    sign(m,'pavilion',d/2+.99,t-.852);
  }
  trim(m,w,d,3,t);
  paljak(m,w+3.39,d+3.31,t,1.965);
}

function chilsong(m) {
  const w=7.26,d=3.92,y=3.96,t=7.49;
  terrace(m,0,.43,w+1.2,d+1.76,3.37,y,null);
  stairs(m,0,d/2+1.31,2.55,.443,y,3.6,1);
  m.box(0,0,w,d,y-.021,t-.63,plaster);
  m.rect(0,0,w+.26,d+.26,t+1.1);
  for(const s of sides)for(let i=0;i<=3;i++)post(m,w*(i/3-.5),s*d/2,y,t-.78);
  for(const s of sides)post(m,s*w/2,0,y,t-.76);
  if(m.near){
    for(let i=-1;i<=1;i++){
      const u=i*w/3;
      m.box(u,d/2+.04,2.02,.142,y+.15,y+2.35,chestnut);
      for(const s of sides){
        const X=u+s*.464;
        panel(m,X,d/2+.126,.896,y+.256,y+2.261,'door');
        m.box(X,d/2+.153,.056,.069,y+.259,y+2.27,jade);
        m.box(u+s*.102,d/2+.154,.108,.057,y+1.025,y+1.17,gilt);
      }
      m.box(u,-d/2-.036,2.3,.102,y+.648,y+.744,rust);
    }
    for(const s of sides){
      m.frame(s*w/2,0,-s*PI/2,()=>{
        m.box(0,.079,d,.107,y+.695,y+.792,rust);
        m.box(0,.076,d,.175,y+1.951,y+2.074,chestnut);
        for(const side of sides){
          panel(m,side*d/4,.045,1.28,y+.831,y+1.922,'paper');
          for(const i of sides)m.box(side*d/4+i*.657,.065,.091,.1,y+.766,y+2,rust);
        }
      });
      m.box(0,s*(d/2+.07),w,.124,y+.057,y+.203,chestnut);
      m.box(0,s*(d/2+.07),w,.179,y+2.328,y+2.483,jade);
    }
    sign(m,'shrine',d/2+.97,t-.835);
  }
  trim(m,w,d,3,t);
  paljak(m,w+3.17,d+3.31,t,1.946);
}

function lotus(m,x,z,y,w,d,high,invert=false) {
  if(!m.near)return;
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    const pt=(h,r,u=0)=>[x+w*r*cos(a+u),y+high*(invert?1-h:h),z+d*r*sin(a+u)];
    const low=pt(.025,.73),center=pt(.51,1.078),tip=pt(1,.97);
    for(const s of sides){
      const root=pt(.13,.816,s*.159),outer=pt(.56,.973,s*.239),curl=pt(.828,1.012,s*.148);
      m.tri(low,root,center,ash);
      m.tri(root,outer,center,tint(stone,.92+.11*s));
      m.tri(outer,curl,center,stone);
      m.tri(curl,tip,center,tint(chalk,.92+.053*s));
      m.beam(center,pt(.85,1.047,s*.057),.038,stone);
    }
  }
}

function rockRoof(m,x,z,y,w,h,n=8) {
  if(!m.near)n=4;
  const body=.85*w;
  const p=(i,r,t,s)=>[x+r*cos(i*TAU/n+PI/n),y+h*(t+s*(i%2)),z+r*sin(i*TAU/n+PI/n)];
  for(let j=0;j<n;j++){
    const i=j+1,A=p(j,body,0,0),B=p(i,body,0,0);
    const D=p(j,w,.31,.09),C=p(i,w,.31,.09);
    const E=p(j,w*.56,1,0),F=p(i,w*.56,1,0);
    m.face(A,B,C,D,ash);
    m.face(D,C,F,E,stone);
    m.tri([x,y,z],A,B,ash);
    m.tri([x,y+h,z],F,E,stone);
    if(m.near){
      m.beam(D,E,.071,chalk);
      m.beam(p(j,w,.29,.09),p(i,w,.29,.09),.077,0x8f8c86);
    }
  }
}

// Cup-shaped lotus supports, unusually short upper storeys and the
// surviving rounded finial seen in the contemporary detail photograph.
function paeyopPagoda(m) {
  const y=3.6;
  m.box(0,0,2.37,2.32,y-.082,y+.183,ash,TEX.stone,.75,.24,stone);
  m.box(0,0,2.02,2.04,y+.16,y+.281,stone);
  turned(m,0,0,[[y+.25,1.163],[y+.454,1.011],[y+.57,.799],[y+.651,.705]],stone,8,.3927);
  lotus(m,0,0,y+.29,1.14,1.146,.351,true);
  turned(m,0,0,[[y+.639,.676],[y+1.272,.672],[y+1.421,1.078],[y+1.575,1.012]],stone,8,.3927);
  lotus(m,0,0,y+1.25,1.149,1.14,.344);
  let b=y+1.548;
  for(let i=0;i<5;i++){
    const r=.476-.056*i,h=i===0?.535:.284-.018*i;
    turned(m,0,0,[[b,r*1.1],[b+h*.83,r],[b+h,r*1.238],[b+h+.069,r*1.357]],tint(stone,1+.05*cos(i)),8,.3927);
    const w=.813-.09*i,d=.281-.013*i;
    rockRoof(m,0,0,b+h+.046,w,d);
    b+=h+d+.009;
  }
  turned(m,0,0,[[b,.251],[b+.163,.183],[b+.243,.249]],ash,8,.3927);
  oval(m,0,.012,b+.416,.201,.212,.231,stone,9);
  stop(m,0,0,1.36,1.34,b+.58);
}

function relic(m,x,z,y,type,h,a) {
  m.frame(x,z,a,()=>{
    const r=h*.243;
    m.box(0,0,r*2.32,r*2.17,y-.07,y+.15,ash);
    if(!m.near){
      if(type===1)m.box(0,0,1.46*r,.74*r,y+.12,y+h*.82,stone);
      else turned(m,0,0,[[y+.128,r],[y+h*.62,r*1.12],[y+h*(type===0?.81:1),r*.52]],stone,6);
      if(type<=1)rockRoof(m,0,0,y+h*.757,r*1.37,h*.19);
      return;
    }
    if(type===0){
      turned(m,0,0,[[y+.12,r*1.06],[y+h*.21,r*.865],[y+h*.26,r*.994]],ash,8);
      oval(m,0,0,y+.458*h,r,r,.24*h,stone,9);
      rockRoof(m,0,0,y+h*.668,r*1.289,.173*h,8);
      turned(m,0,0,[[y+h*.83,r*.49],[y+h*.91,r*.273],[y+h,r*.111]],stone,7);
    }else if(type===1){
      m.box(0,0,1.47*r,.77*r,y+.14,y+h*.8,stone);
      rockRoof(m,0,0,y+h*.766,r*1.37,h*.165,4);
      oval(m,0,0,y+h*.94,r*.26,r*.29,h*.071,ash);
    }else{
      turned(m,0,0,[[y+.12,r],[y+h*.58,r*1.18],[y+h*.818,r],[y+h*.964,r*.611],[y+h,0]],type===2?stone:ash,10);
    }
    stop(m,0,0,r*1.25,r*1.25,y+h);
  });
}

function terraceStair(m,w,z,y,t,n,length) {
  const run=.44*n;
  stairs(m,4,z,w,run,t,y,n);
  for(const s of sides){
    // Paired stone cheeks are ramped from the upper lip to the lowest riser.
    const x=4+s*(w/2+.18);
    m.beam([x,t,z],[x,y+.24,z+run],.287,stone);
    m.rect(x,z+run/2,.28,run,t+.11);
    for(const [a,b]of [[0,t],[run,y+.18]])m.box(x,z+a,.367,.31,b-.32,b+.174,stone);
    if(!m.near)continue;
    const pieces=Math.floor((length-w)/1.51);
    for(let i=0;i<pieces;i++) {
      const q=(length-w)/2/pieces,u=4+s*(w/2+q*(i+.5));
      const v=sin(.71*i+z)*.061;
      m.box(u,z-.011,q-.036,.21+v,t-.23+v,t+.03+v,tint(stone,.84+.18*sin(i*4.21)));
      if(i%2===1)m.box(u+.142,z-.022,q*.75,.181,t-.705+v,t-.537+v,tint(ash,1.12+.15*sin(i*4.21)));
      if(i%4===3&&u>-10.5&&u<18.5){
        rock(m,u,z-.036,y+.064,q*1.43,.529,.286+v,tint(ash,1.061+.128*cos(i)),.285*sin(i*2));
        grass(m,u+.158,z+.179,y+.208,.286+.071*cos(i*4));
      }
    }
  }
}

// Broken margins of turf, interrupted by the approach, well-trodden
// galleries and narrow strips of compacted soil around the stones.
function turf(m,x,z,w,d,y,s=1) {
  const n=m.near?Math.ceil(w/1.086):3;
  const point=(i,j)=>{
    const a=i/n,v=(1-abs(2*a-1)**4);
    const u=sin(5*i+z)*.071+sin(x-i*3)*.054;
    return [x+(a-.5)*w,y+.024,z+s*d*(j-.5)*(.47+.39*v+u)];
  };
  const p=(i,j)=>point(i,j/2);
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const c=.946+.045*sin(7*i+x+3*j);
    const a=p(i,j),u=p(i+1,j),v=p(i+1,j+1),r=p(i,j+1);
    if(m.near)art(m,a,u,v,r,'sandy',tint(j?0xbacc90:0xadca89,c));
    else m.face(a,u,v,r,tint(0x7c8f4b,c));
  }
}

function ruinsGarden(m) {
  for(const s of sides) {
    turf(m,4+9.22*s,22.79,11,10,0,s);
    turf(m,4+13.44*s,10.19,20.81,12.03,1.8,s);
    turf(m,4+15.71*s,-8,14.78,9.88,3.6,s);
    turf(m,4+19.32*s,.63,7.29,6.69,3.6,-s);
    turf(m,4+9.22*s,-18.29,12.33,9.2,5.04,s);
    if(!m.near)continue;
    for(let i=0;i<11;i++){
      const X=4+s*(6.12+1.45*i),Z=15+.47*sin(4*i);
      grass(m,X,Z,1.815,.36+.136*sin(i*3.71));
      grass(m,X+s*.28,Z-.25,1.815,.263+.114*cos(i*4.4));
    }
    for(let i=0;i<13;i++){
      const x=4+s*(.811+.24*cos(i*2.43));
      const z=8.93+.61*i;
      m.frame(x,z,.032*sin(i*5),()=>m.box(0,0,1.23+.22*cos(i),.45+.09*sin(i),1.74,1.838,tint(0xb4a88a,.95+.06*sin(i*4.6))));
    }
    for(let i=0;i<16;i++){
      const x=4+s*(5.94+i*.77),y=.19+.08*cos(x);
      rock(m,x,16.746+.04*cos(i),1.806,.72,.49,y,tint(ash,.92+.16*cos(i*2.6)),cos(i*4));
    }
  }
}

function foundations(m) {
  // The archival three-bay hall has no standing replacement here.
  for(const x of [-2.6,1.8,6.2,10.6])for(const z of [-14.67,-18.19,-21.68]){
    m.box(x,z,.936,.884,4.96,5.138,ash);
    if(!m.near)continue;
    m.box(x,z,.746,.708,5.111,5.211,stone);
    m.tread(x,z,.746,.708,5.2);
    m.disc(x,z,.222,5.19,5.235,ash,10);
  }
  for(const s of sides){
    m.box(4+6.6*s,-16.45,.362,2.778,4.95,5.127,stone,TEX.stone,.74,.3);
    m.box(4+4.164*s,-21.68,3.873,.331,4.97,5.127,stone,TEX.stone,.8,.3);
    if(!m.near)continue;
    for(let i=0;i<8;i++){
      const a=4+s*(6.35+.47*cos(i*4)),z=-14.6-.995*i;
      grass(m,a,z,5.08,.36+.125*sin(i),0x8e9048);
    }
    for(let i=0;i<6;i++){
      const x=4+s*(7.91+.36*i),z=-16.96+cos(i+.4);
      m.frame(x,z,1.304*i,()=>m.box(0,0,.199,.297,5.007,5.116,i%2?ash:tile));
    }
  }
}

export function paeyop(m) {
  terrace(m,4,22.9,30,11.8,-.73,0);
  terrace(m,4,10.5,48,13,-.5,1.8);
  terrace(m,4,-4.6,46.4,17.2,.31,3.6);
  terrace(m,4,-18.1,31,9.8,2.75,5.04);
  terraceStair(m,4.8,17,0,1.8,9,48);
  terraceStair(m,4.94,4,1.8,3.6,9,46.4);
  terraceStair(m,4.36,-13.2,3.6,5.04,7,31);
  m.frame(-6.27,.45,0,()=>chongpung(m));
  m.frame(14.35,-.564,0,()=>chilsong(m));
  m.frame(4,-4.14,.085,()=>paeyopPagoda(m));
  foundations(m);
  ruinsGarden(m);
  for(const [x,z,type,h,a]of [
    [-17.44,-10.1,1,2.18,-.06],[-14.96,-11.03,1,2.53,.142],[-12.37,-10.6,1,2.23,-.119],
    [-17.13,-7.17,3,1.25,.084],[-14.94,-7.68,0,1.91,.085],[-13.18,-7.4,2,1.32,.091],[-11.84,-7.15,2,1.531,.061]
  ])relic(m,x,z,3.6,type,h,a);
  if(m.near){
    m.frame(-12.68,-6.06,-.536,()=>{
      m.box(0,0,1.225,.986,3.53,3.751,ash);
      rockRoof(m,0,0,3.728,.651,.286,4);
      rock(m,0,0,4.055,.35,.32,.179,stone);
      m.rect(0,0,1.22,.98,4.29);
    });
    for(let i=0;i<22;i++)grass(m,-17.349+i*.252,-7.896+sin(5.12*i),3.64,.33+.128*sin(i));
  }
  // Trees follow the edge of the clearing, preserving the central sightline.
  for(const [x,z,y,h,a,c]of [
    [-8.3,24.26,0,10.52,1.6,0x475936],[15.39,19.95,0,8.53,-.71,0x4a683e],
    [-12.84,12.76,1.8,9.13,1.47,0x4a6e41],[23.4,8.23,1.8,8.48,-.734,0x496944],
    [-17.25,-1.51,3.6,7.68,-.994,0x58723f],[21.12,-9.52,3.6,8.35,1.27,0x527443],
    [-9.33,-19.51,5.04,8.85,2.13,0x536f3f],[16.76,-20.03,5.04,10.5,-1.27,0x395336]
  ])tree(m,x,z,y,h,a,c,true);
  if(m.near)for(const s of sides)for(let i=0;i<25;i++){
    const x=4+s*(4.185+i*.63),u=.255+.11*cos(i*3.1+s);
    grass(m,x,4.4+.182*sin(i*9),1.8,u);
    grass(m,x*.96,3.478+.17*cos(i*8),3.6,u*.87);
    if(i%3!==2)grass(m,4+s*(3.077+i*.43),17.4+.151*cos(i*4),0,u*1.25);
  }
}

// Hyonam. In the published side views the open door, small paper lattice
// and plaster panel are under a single raised gable. The long face above
// the drop is almost blank. No interior beyond the threshold is depicted.
function hermitage(m) {
  const w=7.48,d=5.04,t=3.31,y=.18;
  terrace(m,0,0,w+1.48,d+.72,-.19,y,null);
  m.box(.39,0,w-.78,d,y,t-.625,plaster);
  m.box(-w/2+.394,.776,.788,d-1.552,y,t-.63,plaster);
  m.box(-w/2+.383,-2.427,.766,.186,y,t-.635,chestnut);
  m.rect(0,0,w+.186,d+.2,t+.68);
  for(const s of sides){
    for(let i=0;i<=4;i++)post(m,w*(i/4-.5),s*d/2,y,t-.78,.118);
    for(const u of [-1,1])post(m,s*w/2,u*d/6,y,t-.815,.112);
    m.box(0,s*(d/2+.04),w,.096,y+.05,y+.197,rust);
    m.box(s*(w/2+.032),0,.093,d,y+.037,y+.175,rust);
  }
  m.frame(-w/2,0,PI/2,()=>{
    m.box(-1.647,-.66,1.534,.19,y+.105,2.472,0x251f1e);
    m.box(-1.641,-.383,1.545,.713,y+.008,y+.112,0x554438);
    m.box(-1.623,-.274,1.451,.588,2.258,2.55,chestnut);
    m.box(0,.036,1.375,.109,y+.637,2.212,0x58392c);
    if(m.near){
      panel(m,0,.104,1.278,y+.696,2.15,'paper');
      for(const s of sides){
        m.box(s*.677,.093,.072,.069,y+.62,2.24,jade);
        m.box(0,.091,1.41,.087,1.56+.651*s,1.636+.651*s,jade);
        m.box(-1.642+s*.658,.025,.093,.174,y+.071,2.42,rust);
      }
      m.frame(-1.003,0,-.924,()=>{
        m.box(-.327,0,.654,.095,y+.122,2.235,0x543932);
        panel(m,-.322,.058,.526,y+.583,2.141,'paper',0x6d716b);
        m.box(-.302,.067,.536,.051,y+.227,y+.482,0x382624);
      });
      // Small information board in the spring view. Only the bevel and
      // rows of faded surface marks are suggested at this scale.
      m.box(.708,.35,.048,.069,y,1.029,ash);
      m.box(.708,.35,.475,.073,.736,1.071,0xc2bdae);
      for(let j=0;j<4;j++)m.box(.708,.394,.342,.032,.786+.062*j,.812+.062*j,stone);
    }
  });
  if(m.near){
    for(const s of sides) {
      m.box(s*(w/2+.054),0,.115,d,2.255,2.36,rust);
      m.box(0,s*(d/2+.066),w,.097,2.214,2.352,chestnut);
    }
    m.frame(w/2,0,-PI/2,()=>panel(m,0,.056,1.332,.92,2.16,'paper'));
    panel(m,2.78,d/2+.042,1.378,1.223,2.163,'paper');
    for(const p of [1.108,2.157])m.box(2.78,d/2+.048,1.536,.113,p,p+.109,rust);
  }
  trim(m,w,d,4,t,true);
  paljak(m,w+3.08,d+3.19,t,2.244,true);
}

const slate=0x81858a, quartz=0xb4b4af, basalt=0x5c6066;
function rimHeight(x) {
  return max(-3.6,min(0,(x+9.6)*3.6/8.74));
}

// An irregular strip of broken rock. Columns drift across successive beds
// but share endpoints. This leaves no open seams on the cut vertical face.
function crag(m,rear) {
  const cols=m.near?32:16;
  const beds=rear?[-6.6,-2.37,.75,1.28,4.31,6.98,7.58,10.96,14.52,15.81,19.39,24.86,31.5,36]:
    [-26.75,-11.43,-8.19,-7.15,-4.39,-2.76,-2.35,-1.21,-.37,-.018];
  const rows=m.near?beds:beds.filter((_,j)=>j%2===0||j===beds.length-1);
  function point(i,j) {
    const u=i/cols,x=-34.1+49.45*u,b=rows[j];
    const phase=2.34*i+1.27*j;
    const height=rear?b:rimHeight(x)+b,ring=j===rows.length-1;
    const a=sin(u*18.3),r=cos(phase);
    const v=x+.235*r-.053*height+.22*cos(i*5.2);
    if(rear){
      const side=min(1,max(0,(-9.2-x)/6.53));
      const g=-6.29+5.19*side+.69*a+.37*cos(1.34*j+i*.198);
      return [v,height+.17*r+.19*cos(u*18+j),g-max(0,b-3)*(.387+.05*a)+(ring?-14.25:0)];
    }
    const edge=x< -11?5.34:6.13;
    const depth=min(12,max(0,-b-.44));
    return [v,height+(ring?0:.115*r),edge+.88+.43*a+.25*cos(phase)+depth*(.62+.032*r)];
  }
  if(rear)for(const i of [0,cols]) {
    const heel=p=>[p[0]+(i===0?-2:2),p[1]-.7,-32-p[1]*.15];
    for(let j=1;j<rows.length;j++) {
      const a=point(i,j-1),b=point(i,j);
      m.face(a,b,heel(b),heel(a),slate);
    }
  }
  for(let i=0;i<cols;i++)for(let j=1;j<rows.length;j++){
    const A=point(i,j-1),B=point(i+1,j-1),C=point(i+1,j),D=point(i,j);
    const n=cos(3.23*i-.117*j),v=sin(.68*i+j*.91);
    const c=rows[j]-rows[j-1]<1.16?basalt:v>.36?quartz:slate;
    m.face(A,B,C,D,tint(c,.92+.112*n+.108*v));
    if(j===rows.length-1&&!rear){
      const bridge=([x,y])=>[x,y-.07,4.58];
      m.face(D,C,bridge(C),bridge(D),slate);
    }
    if(!m.near||j===rows.length-1)continue;
    if((i+2*j)%3===0){
      const left=mix(A,D,.69),right=mix(A,D,.758),angle=(i+j)%2;
      const out=([x,y,z])=>[x,y,z+.034];
      m.tri(out(left),out(right),out(mix(B,C,.51+.26*angle)),tint(c,angle?1.22:.596));
    }
    if((i+j)%4===1){
      const a=mix(D,A,.075),b=mix(D,C,.106),e=mix(A,D,.128);
      m.tri([a[0],a[1],a[2]+.036],[b[0],b[1],b[2]+.044],[e[0],e[1],e[2]+.032],tint(c,.59));
    }
  }
}

// The natural ledge is broadest at the eaves and tightens to a stair to
// the northeast. The upper and lower landings are joined by 19 cut steps.
function shelf(m,x,z,w,d,y) {
  const n=m.near?Math.ceil(w/1.884):1,k=m.near?Math.ceil(d/1.648):1;
  const p=(i,j)=>{
    const u=i>0&&i<n?.214*cos(i*2.77+j):0,v=j>0&&j<k?.183*sin(j*1.14+i):0;
    return [x+w*(i/n-.5)+u,y,z+d*(j/k-.5)+v];
  };
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),e=p(i,j+1);
    m.face(a,b,c,e,tint(quartz,.968+.047*cos(7.7*i+j*4.1)));
    if(m.near&&(i+2*j)%3===0){
      const t=u=>[u[0],y+.023,u[2]];
      m.tri(t(a),t(mix(a,b,.091)),t(e),tint(slate,1.13));
    }
  }
  for(const [a,b]of [[p(0,0),p(n,0)],[p(n,0),p(n,k)],[p(n,k),p(0,k)],[p(0,k),p(0,0)]])
    m.face(a,b,[b[0],y-12,b[2]],[a[0],y-12,a[2]],slate);
  m.tread(x,z,w,d,y);
}

function ledge(m) {
  shelf(m,.6,1.28,20.4,10.1,0);
  shelf(m,-23.57,3.23,10.46,5.18,-3.6);
  m.frame(-9.6,3.21,PI/2,()=>stairs(m,0,0,4.46,8.74,0,-3.6,19,quartz));
  crag(m,true);
  crag(m,false);
  if(m.near)for(let j=0;j<19;j++){
    const x=-9.6-(j+.5)*.46,h=-(j+1)*.18;
    const s=j%2?1:-1,z=3.21+s*(1.72-.214*cos(j*7.537));
    m.tri([x+.225,h+.021,z-.118],[x+.209,h+.021,z+.122],[x-.211,h+.021,z+.249*s],tint(ash,.85));
    m.tri([x-.249,h,z-.12],[x-.249,h,z+.24],[x-.249,h-.138,z+.44],slate);
  }
  // Sheared blocks exposed at the foot of the back wall.
  for(let i=0;i<16;i++){
    const x=-30.2+i*2.94,z=x< -10?-.743:-5.12;
    const h=5.38+2.32*sin(i*2.42),y=rimHeight(x);
    rock(m,x,z,y,4.94,3.15,h,tint(slate,.96+.23*sin(i*2.497)),.155*cos(i*7.23));
    if(m.near){
      rock(m,x+.88,z-.68,y+h*.68,3.74,2.89,h*.99,tint(quartz,.83+.1*cos(i*1.12)),.238);
      rock(m,x-.56,z-.42,y+h*1.24,3.35,2.52,h*1.09,tint(basalt,1.24+.18*cos(i)),.32);
      for(let j=0;j<3;j++){
        const v=sin(3.24*i-j);
        rock(m,x+j*.49,z+1.134,y+.121,.724,.748,.478+.32*v,v<0?slate:quartz,.37*v);
      }
    }
  }
  // Rock curbs along the exposed rim also keep sightseers on the path.
  for(let i=0;i<=34;i++){
    if(i%2&&!m.near)continue;
    const x=-28.1+i*1.13,z=x< -10?5.734:6.338,y=rimHeight(x);
    const w=1.84+.52*sin(i*5.451),h=.377+.153*cos(i*4.93);
    rock(m,x,z+.05,y-.13,w,1.69,h,tint(slate,1.014+.24*cos(i*2.63)),.32*cos(i));
    if(m.near){
      rock(m,x+.33,z+.43,y-.74,2.27,2.23,1.04,tint(basalt,1.24+.19*sin(i)),.15);
      if(i%3===0)grass(m,x-.4,z-.47,y+.06,.51,0x72834d);
    }
  }
  for(let i=0;i<5;i++){
    rock(m,10.42,-2.63+i*2,0,2.26,2.88,1.22+.79*cos(i),tint(slate,1.07+.13*sin(i)),.36);
    const h=7.82-i*1.74;
    rock(m,10.95+.23*sin(i*4),-2.56+i*1.864,.64,2.98,3.1,h,slate,.16+.15*cos(i));
    if(m.near)rock(m,12.65,-2.63+i*1.96,-2.05,4.85,4.55,h+1.83,basalt,.38);
  }
  m.rect(-19.68,-2.33,19.98,5.96,8);
  m.rect(.46,-5.46,20.88,4.37,11);
  m.rect(-19.32,5.74,19.71,.46,1.31);
  m.rect(.51,6.31,20.51,.44,1.35);
  m.rect(10.51,1.22,1.85,10.16,7.8);
  if(!m.near)return;
  for(const [x,z,y,h]of [[-24.3,-.361,.82,4.18],[-16.07,-.57,4.04,4.43],[-7.57,-4.763,5.51,3.43],[8.79,-4.01,6.69,4.75]]){
    rock(m,x,z-.35,y-1.52,2.73,2.16,1.77,slate);
    tree(m,x,z,y,h,.12*x,0x5d7046);
  }
  for(let i=0;i<14;i++) {
    const x=-26.36+2.53*i,z=x< -10?.681:-3.351;
    grass(m,x,z,rimHeight(x)+.12,.58+.19*cos(i*4),0x788354);
  }
}

export function hyonam(m) {
  ledge(m);
  m.frame(.08,.173,0,()=>hermitage(m));
}

// Kwangjo. The stele is carried by a dragon-headed tortoise. The Korean
// description gives the slab as 7.5 by 3.8 cheok. Here one cheok is .303 m.
const grey=0x898a81, lichen=0x6c7268, relief=0xaba99d, recess=0x4d544d;

function spiral(m,x,z,y,w,h,c,dir=1) {
  const at=t=>{
    const a=(.33+t*1.43)*TAU,r=1-.79*t;
    return [x+dir*w*cos(a)*r,y+h*sin(a)*r,z+t*.041];
  };
  for(let i=0;i<12;i++)m.beam(at(i/12),at((i+1)/12),.063,c,5);
}

function dragon(m) {
  // The broad throat emerges in front of the notched shell. A shallow
  // undercut keeps the lip and the rounded snout distinct in profile.
  turned(m,0,1.083,[[.167,.306,.244],[.432,.332,.266],[.733,.231,.245,.003,.062],
    [.926,.164,.181,.022,.123],[1.067,.181,.17,.017,.134]],grey,12);
  oval(m,.016,1.26,1.099,.227,.244,.217,relief,9);
  oval(m,.014,1.452,1.039,.196,.199,.087,grey,9);
  oval(m,.011,1.45,1.139,.2,.236,.078,relief,8);
  if(!m.near)return;
  oval(m,.012,1.454,1.081,.199,.207,.041,recess,10);
  for(const s of sides) {
    // Tendons and jaw, swept whiskers, ears, crest and recessed eyes.
    m.beam([s*.251,.343,1.25],[s*.16,.87,1.274],.084,lichen,6);
    m.beam([s*.193,.997,1.282],[s*.15,.979,1.508],.059,relief,6);
    m.beam([s*.15,.979,1.508],[s*.041,1.053,1.635],.061,relief,6);
    oval(m,.013+s*.103,1.563,1.173,.096,.093,.056,relief,7);
    oval(m,.008+s*.114,1.624,1.191,.046,.034,.032,recess,6);
    m.beam([s*.172,1.146,1.525],[s*.294,1.047,1.414],.064,grey,5);
    m.beam([s*.294,1.047,1.414],[s*.267,1.087,1.276],.061,grey,5);
    m.beam([s*.184,1.206,1.208],[s*.283,1.287,1.087],.116,grey,6);
    turned(m,s*.097,1.204,[[1.207,.071],[1.314,.065,.079,s*.028,-.057],[1.392,0,0,s*.08,-.119]],stone,7);
    oval(m,.012+s*.171,1.393,1.189,.076,.071,.06,lichen,7);
    oval(m,.013+s*.177,1.431,1.194,.051,.062,.051,stone,8);
    m.beam([.013+s*.077,1.218,1.422],[.011+s*.19,1.274,1.366],.085,relief,6);
    m.beam([.011+s*.19,1.274,1.366],[.013+s*.212,1.247,1.245],.075,grey,6);
    for(let j=0;j<3;j++){
      const z=1.078+.074*j;
      oval(m,s*.198,z,1.13-.043*j,.062,.074,.089,tint(grey,1+.068*j),7);
    }
  }
  for(let i=0;i<3;i++){
    const y=.397+.145*i;
    m.beam([-.177,y+.068,1.306],[0,y,1.354],.053,relief);
    m.beam([0,y,1.354],[.177,y+.068,1.306],.053,relief);
  }
  for(let j=-2;j<=2;j++)m.box(j*.054,1.644-abs(j)*.018,.043,.046,1.066,1.098,stone);
  oval(m,.006,1.551,1.004,.151,.136,.074,stone,8);
  for(const s of sides) {
    oval(m,s*.23,1.03,.51,.167,.217,.266,grey,8);
    oval(m,s*.202,1.008,.737,.114,.184,.22,lichen,7);
    m.beam([s*.213,1.018,1.296],[s*.271,1.118,1.225],.061,stone,6);
    m.beam([s*.271,1.118,1.225],[s*.195,1.151,1.13],.066,stone,6);
    m.beam([s*.092,1.252,1.32],[s*.148,1.329,1.117],.079,grey,6);
    m.beam([s*.128,1.267,1.237],[s*.147,1.349,1.219],.066,relief,6);
  }
}

function tortoise(m) {
  m.box(0,.093,2.46,3.177,-.113,.104,ash,TEX.stone,.921,.395,grey);
  turned(m,0,-.05,[[.078,.68,.83],[.236,1.026,1.125],[.452,1.08,1.139],[.571,.78,1.08]],lichen,12,.07);
  for(const s of sides)for(const e of sides) {
    const z=e>0?.843:-.899;
    m.frame(s*.804,z,-s*e*.388,()=>{
      oval(m,0,0,.323,.241,.31,.241,grey,7);
      if(!m.near)return;
      oval(m,0,e*.093,.233,.247,.203,.153,lichen,7);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.105,u=.266-.032*abs(i-1.5);
        turned(m,x,e*u,[[.107,.069,.087],[.156,.066,.089,0,e*.055],[.229,.069,.086,0,e*.022],
          [.257,.057,.076,0,-e*.036],[.31,0,0,0,-e*.069]],i%2?relief:stone,6);
      }
    });
  }
  // The shell projects beyond the belly in a continuous scalloped rim.
  const n=m.near?28:14;
  function p(i,r,h) {
    const a=i*TAU/n;
    const notch=max(0,sin(a))**17;
    return [r*(1.153+.029*cos(7*a))*cos(a),h+.104*notch-.036*cos(2*a),
      -.053+r*(1.324-.214*notch+.034*cos(6*a))*sin(a)];
  }
  for(let i=0;i<n;i++) {
    const j=i+1,A=p(i,1,.444),B=p(j,1,.444),C=p(j,.978,.526),D=p(i,.978,.526);
    const E=p(i,.632,.724),F=p(j,.632,.724),G=p(i,.343,.841),H=p(j,.343,.841);
    m.face(p(i,.811,.332),p(j,.811,.332),B,A,lichen);
    m.face(A,B,C,D,relief);
    if(m.near){
      art(m,D,C,F,E,'shell');
      art(m,E,F,H,G,'shell',0xebe6db);
      m.beam(A,B,.069,grey,5);
    }else m.face(D,C,H,G,grey);
    m.tri(G,H,[0,.842,0],grey);
  }
  dragon(m);
  m.box(0,0,1.363,.577,.641,.827,lichen);
  m.box(0,0,1.327,.517,.814,.915,relief);
  if(m.near){
    for(const s of sides){
      for(let i=0;i<13;i++){
        const x=(i-6)*.098;
        m.beam([x-.052,.854,s*.269],[x,.886,s*.269],.046,grey);
        m.beam([x,.886,s*.269],[x+.052,.854,s*.269],.046,grey);
      }
    }
    turned(m,0,-1.158,[[.109,.153,.227],[.204,.148,.279],[.34,.129,.203],[.464,.06,.126]],grey,7);
  }
}

function incisedSlab(m) {
  const w=3.8*.303*.5,h=7.5*.303,y=.904,d=.159;
  const rows=m.near?[[0,0],[.338,0],[.395,.034],[.521,.05],[.614,.043],[.686,.034],[.718,.075],[.776,.018],[.816,0],[1,0]]:[[0,0],[1,0]];
  m.face([w,y,-d],[-w,y,-d],[-w,y+h,-d],[w,y+h,-d],grey);
  m.face([-w,y,-d],[-w,y,d],[-w,y+h,d],[-w,y+h,-d],lichen);
  for(let i=1;i<rows.length;i++){
    const [a,u]=rows[i-1],[b,v]=rows[i];
    const A=[-w,y+h*a,d],B=[w-u,y+h*a,d],C=[w-v,y+h*b,d],D=[-w,y+h*b,d];
    const E=[w,B[1],d-u],F=[w,C[1],d-v];
    if(m.near)art(m,A,B,C,D,'tablet',0xffffff,a,b);
    else m.face(A,B,C,D,grey);
    if(u&&v)m.face(B,E,F,C,i%2?lichen:recess);
    else if(v)m.tri(B,F,C,lichen);
    else if(u)m.tri(B,E,C,lichen);
    m.face(E,[w,E[1],-d],[w,F[1],-d],F,grey);
  }
}

function crown(m) {
  const y=3.15;
  m.box(0,0,1.395,.56,y,y+.095,lichen);
  m.box(0,0,1.581,.693,y+.088,y+.183,relief);
  m.box(0,0,1.45,.51,y+.154,y+.425,grey);
  if(!m.near){
    turned(m,0,0,[[y+.299,.864,.395],[y+.518,.805,.36],[y+.754,.361,.201]],grey,10);
    return;
  }
  // Paired worn dragons and cloud scrolls around the unlettered centre.
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    m.box(0,.244,.266,.116,y+.232,y+.701,lichen);
    m.box(0,.309,.192,.081,y+.282,y+.682,grey);
    m.box(0,.314,.205,.096,y+.57,y+.613,stone);
    m.box(0,.314,.185,.098,y+.388,y+.427,lichen);
    for(let i=0;i<15;i++) {
      const x=(i-7)*.101;
      m.box(x,.326,.072,.084,y+.151,y+.215,i%2?grey:stone);
    }
    for(const a of sides) {
      oval(m,a*.526,.125,y+.399,.326,.248,.247,grey,9);
      oval(m,a*.291,.118,y+.568,.266,.193,.206,tint(grey,1.089),9);
      for(let j=0;j<6;j++) {
        const x=a*(.167+.071*j),v=y+.713+.043*sin(.5*j)-.026*j;
        oval(m,x,.134,v,.075,.126,.082,tint(grey,1.09+.14*sin(j)),6);
      }
      m.beam([a*.133,y+.516,.243],[a*.344,y+.727,.141],.148,relief,7);
      spiral(m,a*.604,.357,y+.386,.162,.144,stone,a);
      spiral(m,a*.372,.275,y+.568,.143,.157,grey,-a);
      oval(m,a*.23,.267,y+.498,.12,.101,.123,relief,8);
      oval(m,a*.189,.315,y+.447,.093,.073,.071,grey,7);
      m.beam([a*.214,y+.494,.296],[a*.271,y+.654,.272],.063,stone,6);
      m.beam([a*.176,y+.385,.299],[a*.291,y+.463,.332],.054,lichen,5);
      for(let j=0;j<3;j++){
        const x=a*(.227+.091*j);
        m.beam([x-.037,y+.225,.285],[x,y+.295,.362],.057,stone);
        m.beam([x,y+.295,.362],[x+.046,y+.241,.264],.053,stone);
      }
    }
  });
  oval(m,0,0,y+.655,.212,.198,.131,grey,9);
  for(const s of sides) {
    m.frame(s*.738,0,-s*PI/2,()=>spiral(m,0,.101,y+.388,.187,.154,relief,s));
  }
}

function steleGarden(m) {
  terrace(m,0,7.34,9.88,5.28,-1.22,-.8);
  terrace(m,0,-.25,13.52,9.9,-1.21,0);
  stairs(m,0,4.7,2.816,1.944,0,-.8,4);
  for(const s of sides) {
    turf(m,s*4.03,-.283,5.288,9.561,0,s);
    turf(m,s*3.435,7.253,2.796,5.011,-.8,-s);
    for(let i=0;i<6;i++){
      const x=s*(1.74+.69*i),z=4.475+.037*sin(i);
      rock(m,x,z,0,.941,.554,.22+.04*cos(i),i%2?ash:stone,.041*i);
    }
    if(!m.near)continue;
    for(let i=0;i<16;i++){
      const v=sin(i*8.113),x=s*(1.159+.084*v),z=-1.44+.195*i;
      grass(m,x,z,.057,.316+.119*v,i%2?0x698140:0x829145);
      grass(m,s*(1.712+.32*v),z*1.157,.034,.258+.079*cos(i*4),0x5d743d);
      grass(m,s*(2.08+i*.25),4.52-.35*cos(i),.047,.41+.161*v,0x79894b);
    }
    for(let i=0;i<8;i++){
      const x=s*(5.46+.214*cos(5*i)),z=-3.69+i*.99;
      oval(m,x,z,.317,.508,.724,.604+.187*cos(i*6.972),tint(0x495f38,1+.12*cos(2*i)),7);
      if(i%2)grass(m,x-s*.489,z,.061,.531);
    }
    m.rect(s*5.475,0,1.15,8.508,.946);
  }
  tree(m,2.796,-3.766,0,8.64,2.244,0x34543e);
  tree(m,-4.623,-3.402,0,6.51,-1.24,0x435d3d,true);
  tree(m,5.042,2.731,0,5.39,.566,0x49633e);
  if(m.near)for(let j=0;j<18;j++){
    const x=-4.515+.504*j,z=-4.579+.126*sin(j*4);
    oval(m,x,z,.366,.54,.436,.62+.294*sin(j*4),tint(0x3f633c,1+.25*cos(j)),6);
  }
  m.rect(0,-4.58,10.386,.9,1.18);
}

export function kwangjo(m) {
  steleGarden(m);
  tortoise(m);
  incisedSlab(m);
  crown(m);
  m.rect(0,.097,2.482,3.196,3.94);
}
