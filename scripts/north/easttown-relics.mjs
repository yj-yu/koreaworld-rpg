// The three mountain halls follow published post spacings. The station
// proportions follow public passenger-building photographs. Heights, unseen
// facades, circulation and the centre of the Pungo building are estimates.
import { DEG, PI, TAU, sin, cos, round, min, max, abs, mix, tint, TEX } from './model-kit.mjs';

const signs=[-1,1], ash=0xc9c0af, grey=0xa2998a, red=0x7b3524, timber=0x603b2b;
const lime=0xe0d5b9, roof=0x67645f, deep=0x4b4742;
const white=0xf4f0e7, chalk=0xdfded9, shadow=0x53636b;
const at=(m,x,z,a,fn)=>m.frame(x,z,a*DEG,fn);
const up=([x,y,z],h)=>[x,y+h,z];
const cut=(x,y,w,h)=>{
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
};
const plaque=cut(3,3,111,31),city=cut(119,3,133,30),village=cut(3,39,60,29);
const fret=cut(4,74,38.4,47),teal=cut(68,39,74,82),lattice=cut(193,192,60,60);
const flower=cut(3,127,124,31),ends=cut(3,164,124,22),grain=cut(3,192,124,20);
const split=cut(133,127,119,60),louver=cut(3,217,124,35);
const windowTall=cut(148,39,46,82),door=cut(200,39,52,82),windowBlue=cut(133,192,54,60);
function panel(m,x,z,w,y,h,art,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,TEX.screen,art);
}

// Flat courts: use a separate walking polygon even on the valley's slope.
// Inset a small overhang above the split stone courses.
function terrace(m,x,z,w,d,b,t,rough=true,color=ash){
  const l=x-w/2,r=x+w/2,a=z-d/2,e=z+d/2;
  m.tread(x,z,w,d,t);
  if(!m.near)return m.box(x,z,w,d,b,t,rough?grey:0xb8b7af,0,1,1,color);
  const p=[[l,t,e],[r,t,e],[r,t,a],[l,t,a]];
  for(let i=0;i<4;i++){
    const n=max(1,round((i%2?d:w)/(rough?4.35:6.3))),q=p[(i+1)%4];
    for(let j=0;j<n;j++){
      const u=mix(p[i],q,j/n),v=mix(p[i],q,(j+1)/n);
      if(rough)m.face(up(u,b-t),up(v,b-t),v,u,j%2?0xf6f4ef:0xffffff,TEX.screen,split);
      else m.face(up(u,b-t),up(v,b-t),v,u,0xb6b0a7,TEX.stone);
    }
  }
  if(!rough)m.wall(p[0],p[1],p[3],p[2],color,TEX.paving,w/1.42,d/.98);
  else m.face(...p,color);
  for(const s of signs)m.box(x,z+s*d/2,w+.08,.105,t-.14,t-.014,tint(color,.94));
}
function flight(m,x,z,w,n,run,b,t,c=ash){
  const l=x-w/2,r=x+w/2;
  if(!m.near){
    m.face([l,b,z+run*n],[r,b,z+run*n],[r,t,z],[l,t,z],c);
    for(const u of [l,r])m.tri([u,b,z+run*n],[u,t,z],[u,b,z],grey);
    return;
  }
  const rise=(t-b)/n;
  for(let i=0;i<n;i++){
    const a=z+run*i,e=a+run,y=t-i*rise;
    const p=[[l,y,e],[r,y,e],[r,y,a],[l,y,a]];
    m.face(...p,tint(c,1-.025*(i%3)));
    m.face(up(p[0],-rise),up(p[1],-rise),p[1],p[0],tint(c,.78),TEX.stone);
    for(const u of [l,r])m.face([u,b-.06,a],[u,b-.06,e],[u,y,e],[u,y,a],grey);
    m.tread(x,(e+a)/2,w,run,y);
  }
}
function crown(m,x,z,y,r,h,c,turn=0){
  const edge=i=>[x+r*cos(i*TAU/6+turn),y+h*(.44+.08*(i%2)),z+r*.85*sin(i*TAU/6+turn)];
  for(let i=0;i<6;i++){
    const a=edge(i),b=edge(i+1);
    m.tri(a,b,[x,y,z],tint(c,.77));
    m.tri(b,a,[x+r*.1,y+h,z],tint(c,.94+.04*(i%4)));
  }
}
function bush(m,x,z,y,r,bloom=false) {
  if(!m.near)return;
  m.rect(x,z,1.5*r,1.3*r,y+r*1.17);
  const root=i=>[x+r*.56*cos(i*PI/4),y-.03,z+r*.52*sin(i*PI/4)];
  const leaves=[0x4d5b3e,0x5a6941,0x475436];
  const edge=i=>[x+r*cos(i*PI/4),y+r*(.56+.08*(i%3)),z+r*.87*sin(i*PI/4)];
  const inner=i=>[x+r*.47*cos(i*PI/4),y+r*(.88+.09*(i%2)),z+r*.46*sin(i*PI/4)];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    m.face(edge(i),edge(j),root(j),root(i),0x38442e);
    m.face(edge(i),inner(i),inner(j),edge(j),leaves[i%3]);
    m.tri(inner(i),[x,y+r*1.06,z],inner(j),0x627349);
    if(bloom&&i%2===0){
      const [u,v,w]=inner(i);
      const c=[0x943952,0xa94063,0xb64e7e,0xcb6b99][i>>1];
      crown(m,u,w,v-r*.11,r*.28,r*.39,c,i);
    }
  }
}
function pine(m,x,z,y,h,a){
  m.rect(x,z,.5,.5,y+h);
  if(!m.near){
    m.box(x,z,.26,.26,y-1,y+h*.74,timber);
    crown(m,x,z,y+h*.4,h*.35,h*.6,0x46583a);
    return;
  }
  const trunk=[x+.065*h*cos(a),y+h*.65,z+.065*h*sin(a)];
  m.beam([x,y-.68,z],trunk,h*.049,0x664936,6);
  for(let i=0;i<8;i++){
    const q=a+2.4*i,r=h*(i===7?.025:.24-i*.019);
    const u=trunk[0]+cos(q)*r,v=trunk[2]+sin(q)*r,t=y+h*(.43+.056*i);
    m.beam(mix([x,y,z],trunk,.56+i*.058),[u,t+.06*h,v],h*(i<3?.029:.022),0x694634);
    crown(m,u,v,t,h*(.22-.009*i),h*.188,i%2?0x4a5c3c:0x3b5236,q);
    crown(m,u+r*.27,v-.044*h,t+.06*h,h*.12,h*.12,0x597044,q+.7);
  }
}

// The straight gable rises from a crosswise hip. All ridges, eaves, rafter
// ends and soffits meet on the same curved boundary at both distances.
function paljak(m,w,d,y,h,principal) {
  const W=w/2,D=d/2,F=.45,H=D*.47;
  const fine=principal&&m.near;
  const nx=fine?14:m.near?8:4,nz=fine?10:m.near?6:4;
  const knots=fine?[0,.2,F,.72,1]:[0,F,1];
  const flank=v=>W-H*min(1,v/F),peak=v=>h*(.218-.122*v),base=v=>y+h*v*(.46+.54*v);
  const long=(q,v)=>[q*flank(v),base(v)+peak(v)*q**4,D*(1-v)];
  const short=(q,v)=>[q*D*(1-v),base(v)+peak(v)*(q**4+(1-q**4)*v/F),flank(v)];
  function slope(point,n,stop) {
    for(let i=0;i<n;i++){
      const l=2*i/n-1,r=l+2/n;
      for(let j=0;j<stop;j++){
        const a=knots[j],b=knots[j+1];
        m.face(point(l,a),point(r,a),point(r,b),point(l,b),roof,TEX.tile,
          [[0,0],[.5,0],[.5,.5],[0,.5]]);
      }
      if(!m.near)continue;
      const a=point(l,0),b=point(r,0),u=up(a,-.23),v=up(b,-.23);
      m.face(u,v,b,a,deep);
      const inner=([x,t,z])=>[x*.64,y-.69+(t-y)*.28,z*.62];
      const p=inner(a),q=inner(b),e=up(u,-.19),f=up(v,-.19);
      m.face(e,f,v,u,fine?0xeee1ca:0xc6b7a6,TEX.screen,ends);
      m.face(p,q,f,e,0x755638);
      if(fine)for(let k=0;k<6;k++){
        const l=(k+.19)/6,r=(k+.8)/6;
        m.face(up(mix(p,q,l),-.044),up(mix(p,q,r),-.044),
          up(mix(e,f,r),-.035),up(mix(e,f,l),-.035),k%2?0x87513b:timber);
      }
    }
  }
  for(const a of [0,180])at(m,0,0,a,()=>{
    slope(long,nx,knots.length-1);
    at(m,0,0,90,()=>slope(short,nz,knots.indexOf(F)));
    if(m.near){
      if(!a)for(let i=0;i<nx;i++){
        const p=long(2*i/nx-1,1),q=long(2*(i+1)/nx-1,1);
        m.beam(up(p,.1),up(q,.1),.31,deep);
        if(fine)m.beam(up(p,.26),up(q,.26),.115,0x8e8577);
      }
      for(const s of signs){
        for(let k=1;k<knots.length;k++){
          const p=long(s,knots[k-1]),q=long(s,knots[k]);
          m.beam(up(p,.05),up(q,.05),.25,deep);
          if(fine)m.beam(up(p,.18),up(q,.18),.088,0x948679);
        }
        const [x,t,z]=long(s,0);
        m.disc(x,z,.128,t-.15,t+.20,deep,6);
        if(fine)m.beam([x,t+.13,z],[x+s*.14,t+.36,z+.15],.15,0x83796c);
      }
    }
    at(m,0,0,90,()=>{
      const z=flank(1),y0=base(F)+peak(F)-.18;
      for(const s of signs)for(let j=knots.indexOf(F)+1;j<knots.length;j++){
        const end=v=>[s*D*(1-v),base(v)+peak(v),z];
        const p=end(knots[j-1]),q=end(knots[j]);
        m.face([p[0],y0,z],[q[0],y0,z],q,p,timber);
        if(m.near)m.beam(up(p,-.08),up(q,-.08),.23,red);
      }
      if(!m.near)return;
      m.box(0,z,2*D*(1-F),.26,y0-.1,y0+.11,timber);
      for(let i=-4;i<=4;i++){
        const x=i*D*(1-F)/5,v=1-abs(x)/D;
        m.box(x,z+.064,i?.095:.18,.12,y0+.08,base(v)+peak(v)-.12,i?0xa25538:red);
      }
      const t=base(1)+peak(1);
      m.box(0,z,.42,.23,t-.08,t+.38,deep);
      m.beam([0,t+.22,z-.26],[0,t+.47,z+.14],.2,0x7c756a);
    });
  });
}

// Nine progressively projected corbel courses at the principal front.
// The side halls have three and two simpler projecting arms.
function brackets(m,x,z,y,count) {
  const inc=count===9?.113:.18;
  for(let i=0;i<count;i++){
    const depth=.21+(i+1)*inc,h=y+i*inc;
    const w=(i%2?.42:.31)+(i/count)*.67;
    const c=[0x613928,0x76422c,0x64523b][i%3];
    const a=[x-.125,h,z+depth],b=[x+.125,h,z+depth],r=inc*1.15;
    for(const p of [a,b])m.face([p[0],h,z],p,up(p,r),[p[0],h+r,z],c);
    m.face(a,b,up(b,r),up(a,r),i%2?0x906142:0x3c5648);
    if(i%2===0){
      panel(m,x,z+depth+.025,w,h+.012,inc,flower);
      for(const s of signs)m.face([x+s*w/2,h,z+depth-.24],[x+s*w/2,h,z+depth+.025],
        [x+s*w/2,h+r,z+depth+.025],[x+s*w/2,h+r,z+depth-.24],0x815038);
      m.face([x-w/2,h,z+depth-.24],[x+w/2,h,z+depth-.24],
        [x+w/2,h,z+depth+.025],[x-w/2,h,z+depth+.025],c);
    }
  }
}
function hall(m,X,Z,a,y,w,d,n,type) {
  const main=type===0,east=type===2,row=main?9:east?2:3;
  const lift=main?1.26:.5,post=main?.216:east?.138:.168,top=y+lift;
  const sill=top+.25,head=top+(main?3:east?2.28:2.52),eave=head+(main?1.94:east?1.11:1.39);
  const W=w/2,D=d/2,pw=w+(main?4.12:2.5),pd=d+(main?3.56:2.9);
  const xs=type===1?[-W,-4.18,-1.43,1.43,4.18,W]:[-W,-W/3,W/3,W];
  at(m,X,Z,a,()=>{
    terrace(m,0,0,pw,pd,y-.1,top);
    flight(m,0,pd/2,main?2.88:2.46,main?7:3,.405,y,top);
    m.box(0,0,w-.25,d-.23,top-.14,eave-.47,0x78402c);
    m.rect(0,0,w+2*post,d+2*post,eave);
    paljak(m,w+(main?4.84:3.36),d+(main?4.52:3.04),eave,main?3.24:east?1.97:2.45,main);
    for(const side of [0,90,180,270])at(m,0,0,side,()=>{
      const ends=side%180?Array.from({length:n+1},(_,i)=>d*i/n-D):xs;
      const z=side%180?W:D,front=side===0,width=side%180?d:w;
      for(let j=0;j<ends.length-1;j++){
        const x=ends[j],gap=ends[j+1]-x,u=x+gap/2,bay=gap-.32;
        const entry=front&&(type!==1||j>0&&j<4);
        if(!m.near){
          panel(m,u,z,bay,sill,head-sill-.12,entry&&main?teal:lattice,
            front?0xd9d1c8:0xb9a997);
          continue;
        }
        m.ring(x,z,post*1.54,post*1.54,top,post*1.39,post*1.39,sill,grey,8);
        m.ring(x,z,post,post,sill-.03,post*.8,post*.8,head+.2,red,8);
        m.box(u,z,bay,.1,sill-.02,head,entry?red:lime);
        const k=entry?0:.52,l=entry?bay-.27:bay*.7;
        if(entry||side!==180){
          m.box(u,z+.072,l+.17,.11,sill+k-.06,head-.115,entry&&main?0x8f9e83:timber);
          panel(m,u,z+.154,l,sill+k,head-sill-k-.18,entry&&main?teal:lattice);
          if(entry&&main)for(const s of signs)
            m.box(u+s*l/6,z+.17,.054,.08,sill,head-.17,0x5d9887);
        }
        if(!entry)m.box(u,z+.04,bay,.15,sill+.31,sill+.42,red);
        if(front||side!==180&&main)brackets(m,x,z,head+.23,row);
        if(front&&(main||east))brackets(m,u,z,head+.23,row);
      }
      if(!m.near)return;
      if(front)brackets(m,width/2,z,head+.23,row);
      m.box(0,z,width+.56,.36,head-.04,head+.25,timber);
      panel(m,0,z+.204,width+.5,head,.195,front?flower:grain);
      m.box(0,z+.036,width+.31,.21,head+.24,eave-.48,0x563e2c);
      if(front&&main)for(let j=-3;j<3;j++){
        const x=1.8*j+.9;
        m.tri([x-.59,head+.26,z+.152],[x+.59,head+.26,z+.152],[x,head+.91,z+.152],0xc5ae8c);
      }
      m.box(0,z+.69,width+1.74,.44,eave-.64,eave-.37,0x674433);
      if(front){
        panel(m,0,z+.944,width+1.68,eave-.58,.17,flower);
        if(main){
          m.box(0,z+1.41,2.73,.17,head+.31,head+1.08,0x503726);
          panel(m,0,z+1.52,2.63,head+.36,.68,plaque);
        }
      }
    });
  });
}

export function tongdoksa(m) {
  // The lower court meets the valley path. The main hall and east hall
  // stand on separate broad dry-stone terraces.
  terrace(m,-.48,.92,20.1,19.2,-2.07,0,true,0xbda98a);
  flight(m,0,10.52,3.22,10,.424,-1.8,0);
  terrace(m,42.65,9.11,16.42,15.56,-2.13,-.36,true,0xc0ab8d);
  flight(m,42.65,16.89,2.81,8,.42,-1.8,-.36);
  hall(m,0,0,0,0,10.8,6.84,3,0);
  hall(m,18.1,10.8,16,-1.8,13.36,8.16,3,1);
  hall(m,42.65,10.35,-3,-.36,6.18,4.32,2,2);
  for(const row of [[-9,1.4,0,8.13,2.19],[-6.5,-6.7,0,9.4,4.38],[7,-6.95,0,8.7,1.18],
    [20.91,-2.02,-1.8,8.4,.23],[37,-1.85,-1.8,9.5,2],[15.26,-1.25,-1.8,8.9,.2],
    [28.82,9.4,-1.8,7.9,2.51],[32.2,4.9,-1.8,9.11,1.42],[48.95,4.35,-.36,6.4,3.81]])
    pine(m,...row);
  if(!m.near)return;

  // Square granite planters visible either side of the central stairs.
  for(const s of signs){
    const x=s*2.52;
    m.box(x,6.09,1.42,.98,-.09,.57,grey,TEX.stone);
    m.box(x,6.09,1.52,1.07,.55,.69,ash);
    m.box(x,6.09,1.29,.88,.68,.73,0x604a34);
    m.rect(x,6.09,1.5,1.1,.78);
    bush(m,x,6.09,.71,.85);
    for(let i=0;i<4;i++){
      const v=s*(3.8+1.61*i);
      bush(m,v,11.3+.3*cos(v),-1.8,.94+.12*sin(v),i%2===1);
      if(i!==3)bush(m,42.65+v,17.68+.31*sin(v),-1.8,.96,i>0);
    }
  }
  for(const row of [[-7.9,8.38,0,1.41],[7.7,3.62,0,.91],[29.2,7.53,-1.8,1.59],
    [33.06,11.32,-1.8,1.16],[31.1,11.53,-1.8,1.05],[6.21,16.66,-1.8,1.09]])
    bush(m,...row,true);
  for(let i=0;i<7;i++)bush(m,-8.07+i*.91,18.56+sin(i*2),-1.8,.74+.23*sin(2*i),i!==2);
  for(let i=0;i<10;i++)bush(m,17+i*1.04,23.82+.27*cos(i*3),-1.8,.72+.16*cos(i*2),i%3!==2);
  // Uneven, low flagstones remain close enough to the continuous valley floor.
  for(let i=0;i<8;i++)m.box(0,15.34+i*.83,2.44,.79,-1.86,-1.76,i%3?0xb7a689:0xc1b099,TEX.stone);
  for(let i=0;i<46;i++)m.box(1.78+i*.91,21.58,.89,1.6,-1.9,-1.78,i%3?0xb4a88d:0xbbae97,TEX.stone);
}

// Passenger halls. The end blocks, projecting entrance piers and small
// flights are solid. The flagstone landings between them remain traversable.
function wing(m,x,z,w,d,h,c) {
  m.box(x,z,w,d,-.26,h,c);
  m.rect(x,z,w+.12,d+.12,h);
  m.box(x,z,w+.22,d+.18,h-.18,h+.11,chalk,0,1,1,0x9b9d97);
  if(!m.near)return;
  m.box(x,z,w+.1,d+.09,-.17,.31+.02*h,0xa6a096,TEX.stone);
  for(const s of signs){
    m.box(x,z+s*(d/2-.012),w+.14,.28,h+.063,h+.36,white);
    m.box(x+s*(w/2-.04),z,.22,d-.02,h+.063,h+.36,0xcecdc7);
  }
}
function opening(m,x,z,w,y,h,tex,c=0xffffff) {
  if(m.near){
    m.box(x,z+.04,w+.12,.18,y-.067,y+h+.09,shadow);
    m.box(x,z+.14,w+.28,.33,y-.12,y-.022,chalk);
    panel(m,x,z+.157,w,y,h,tex,c);
  }else panel(m,x,z+.09,w,y,h,tex,c);
}
function notice(m,x,z,w,y,h,tex) {
  m.box(x,z-.091,w+.13,.343,y-.07,y+h+.07,0xb4ac9b);
  panel(m,x,z+.11,w,y,h,tex);
}
function forecourt(m,w,z,d,c) {
  if(!m.near)return;
  const a=w/2;
  m.wall([-a,.023,z+d],[a,.023,z+d],[-a,.023,z],[a,.023,z],c,TEX.paving,w/1.58,d/1.2);
}
function seat(m,x,z,a){
  at(m,x,z,a,()=>{
    m.rect(0,0,2.22,.64,1);
    for(const s of signs){
      const p=s*.87,c=0x37474d;
      m.beam([p,.016,-.21],[p,.48,-.16],.07,c);
      m.beam([p,.016,.23],[p,.48,.19],.07,c);
      m.beam([p,.45,-.22],[p,.43,.28],.085,c);
      m.beam([p,.38,-.21],[p,1.04,-.34],.06,c);
      m.beam([p,.45,.16],[p,.73,.21],.051,c);
      m.beam([p,.73,.21],[p,.74,-.26],.061,c);
    }
    for(let i=0;i<3;i++){
      m.box(0,.185-i*.178,2.24,.149,.46,.53,0x865336);
      m.box(0,-.20-i*.033,2.23,.057,.628+i*.141,.74+i*.141,i?0x83533b:0x966446);
    }
  });
}
function standard(m,x,z){
  m.rect(x,z,.47,.47,4.3);
  m.ring(x,z,.23,.23,.013,.15,.15,.67,shadow,8);
  m.ring(x,z,.1,.1,.63,.065,.065,3.78,0x6b7b80,8);
  for(const s of signs){
    const p=x+s*.59;
    m.beam([x,3.51,z],[p,3.84,z],.087,0x586971);
    m.disc(p,z,.177,3.8,3.91,shadow,6);
    m.ring(p,z,.16,.16,3.89,.23,.23,4.28,0xffedc8,8);
    m.ring(p,z,.28,.28,4.26,.06,.06,4.41,shadow,8);
  }
}
function parapet(m,x,z,w,h,c) {
  const n=max(2,round(w/2));
  m.box(x,z,w,.16,h,h+.15,c);
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z,.138,.18,h-.62,h+.07,c);
  m.rect(x,z,w+.08,.16,h+.12);
}
function bed(m,x,z,w) {
  m.rect(x,z,w,1.56,.41);
  m.box(x,z,w,1.55,.009,.26,ash,TEX.stone,1,.3,0x71614a);
  for(const s of signs)m.box(x,z+s*.744,w+.06,.13,.24,.37,white);
  const n=round(w/1.16);
  for(let i=0;i<n;i++)bush(m,x+w*((i+.5)/n-.5),z,.25,.61+.095*sin(11*i),false);
}

export function hoeryongStation(m) {
  // The taller, offset upper hall rises behind the single-storey wings.
  forecourt(m,48,4.72,20.34,0xd3cdc2);
  wing(m,0,-.27,40.36,10.71,5.19,0xeae7da);
  wing(m,6.81,-.37,16.7,7.29,10.21,0xbac5c5);
  wing(m,0,0,6.79,11.88,12.36,0xc4cfd0);
  terrace(m,0,7.09,14.1,4.88,-.18,.54,false,0xd4cebf);
  flight(m,0,9.53,8.22,3,.465,0,.54,0xc5c3bd);
  for(const a of [0,180])at(m,0,0,a,()=>{
    const front=!a;
    m.rect(0,6.04,5.82,.44,5.74);
    m.box(0,5.979,5.69,.26,.52,5.74,shadow);
    for(const x of [-2,0,2]){
      const y=front?.568:.096;
      panel(m,x,6.163,1.44,y,3.34,door,0xc1cccf);
      panel(m,x,6.162,1.44,y+3.43,1.7,windowBlue);
    }
    for(const s of signs){
      const x=3.14*s;
      m.box(x,5.84,.61,.95,0,13.28,white);
      m.box(s*2.57,6.09,.29,.46,.31,12.83,chalk);
      m.box(s*1.02,6.125,.21,.28,.46,5.79,white);
      m.rect(x,6.03,1.03,.62,13.25);
      for(let i=0;i<5;i++){
        const q=s*(5.31+3.14*i);
        const gate=i===2&&!front;
        opening(m,q,front?5.09:5.64,gate?1.88:1.67,gate?.14:.89,gate?2.99:2.26,gate?door:windowBlue,
          i%2?0xc9d7d9:0xa4b4bb);
      }
      const z=front?5.19:5.74;
      m.box(11.86*s,z,16.06,.38,3.86,4.02,0xccd4ce);
      if(!m.near)continue;
      m.box(11.85*s,z,15.89,.17,4,4.92,0xeae8dd);
      for(let i=0;i<5;i++)panel(m,s*(5.72+3.06*i),z+.128,2.83,4.12,.62,louver,0xe0e4df);
      m.box(19.89*s,z,.36,.42,.12,5.74,chalk);
      for(let i=0;i<4;i++)m.box(s*(6.87+3.14*i),z-.07,.25,.21,.5,3.81,white);
    }
    m.box(0,6.08,5.38,.62,5.69,6.03,chalk);
    m.box(0,6.03,4.59,.23,6.1,12.18,0x91a6ac);
    for(let j=-1;j<=1;j++){
      panel(m,j*1.25,6.193,1.03,8.13,3.28,windowTall,0xbccfd3);
      if(m.near)m.box(j*1.25,6.19,1.12,.3,8,8.14,white);
    }
    notice(m,0,6.35,4.66,6.49,1.12,city);
    if(!front||!m.near)return;
    m.box(0,6.73,6.51,2.31,5.4,5.66,white);
    m.box(0,7.797,6.54,.21,5.31,5.51,0x637c86);
    for(const s of signs)m.beam([s*3.04,4.09,6.23],[s*3.04,5.38,7.69],.156,0x728c92);
  });
  for(const s of signs)at(m,20.18*s,-.25,-90*s,()=>{
    for(const x of [-3.33,0,3.33])opening(m,x,0,1.48,1.05,2.29,windowBlue);
  });
  if(!m.near)return;
  for(const s of signs){
    for(let i=0;i<4;i++){
      const z=-3.77+i*2.51,x=3.42*s;
      m.box(x,z,.31,.39,5.22,12.77,0xe3e4dd);
      if(s<0)panelSide(m,x,z,1.9,7.12,4.24,windowTall,90);
    }
    at(m,8.9,s*3.64-.37,s>0?0:180,()=>{
      for(let i=-2;i<=2;i++)opening(m,i*2.33,0,1.72,6.58,2.67,windowBlue,0xc7cfcd);
    });
    if(s===1)for(let i=0;i<2;i++)panelSide(m,15.26,-2.1+i*3.3,2.4,6.47,2.7,windowBlue,-90);
    parapet(m,5.67*s,9.45,2.72,1.24,0x748386);
    bed(m,s*13.44,8.57,8.66);
    bed(m,s*18.51,18.74,6.34);
    seat(m,s*12.03,17.14,180);
    standard(m,s*7.61,16.63);
  }
}
function panelSide(m,x,z,w,y,h,tex,a) {
  at(m,x,z,a,()=>opening(m,0,0,w,y,h,tex,0xdce0de));
}

// Pungo has an asymmetric, much taller end block and two patterned piers
// flanking a recessed entrance. The long wings behind them are not mirrored
// extensions of the tower.
function pungoTower(m){
  const x=-24.35,z=-.1,w=10.76,d=13.4;
  wing(m,x,z,w,d,13.8,0xd3d2ce);
  for(const a of [0,180])at(m,x,z,a,()=>{
    const end=d/2;
    for(const s of signs){
      for(const u of [1.97,2.31,4.8]){
        const q=s*u;
        m.box(q,end,.27,.49,.02,u<2.14?15.11:14.89,white);
      }
      if(m.near)m.box(s*3.3,end,.19,.38,12.42,14.93,white);
    }
    for(let j=0;j<3;j++){
      const y=1.47+j*3.69;
      m.box(0,end,3.52,.21,y-.05,y+2.31,shadow);
      for(let i=-1;i<=1;i++)panel(m,1.13*i,end+.134,1.09,y,2.2,windowBlue,0xdfdedc);
      if(m.near)for(const s of signs)m.box(s*.64,end+.122,.1,.16,y-.08,y+2.28,chalk);
    }
    m.box(0,end,3.68,.23,12.67,14.49,chalk);
    if(m.near){
      for(let i=-2;i<=2;i++)m.box(i*.56,end+.13,.223,.24,13.31,15.45,white);
      for(const y of [11.89,12.83])m.box(0,end+.14,3.67,.21,y,y+.13,white);
    }
  });
  for(const side of signs)at(m,x+side*w/2,z,-90*side,()=>{
    for(let i=0;i<5;i++){
      const p=(i-2)*2.58;
      m.box(p,0,.19,.34,12.7,14.89,white);
      if(!m.near)continue;
      m.box(p,0,.26,.25,side<0?.51:8.2,12.46,white);
      if(i)for(let j=side<0?0:2;j<3;j++)opening(m,p-1.29,0,1.34,1.42+j*3.66,2.22,windowTall);
    }
    if(m.near)m.box(0,.09,d-.08,.32,12.37,12.65,chalk);
  });
}
function pungoEntrance(m){
  wing(m,0,-.45,11.46,11.1,9.6,0xcecec9);
  for(const s of signs){
    const x=s*4.52;
    m.box(x,5.63,1.88,2.7,-.12,10.65,chalk);
    m.rect(x,5.64,2.08,3.03,10.8);
    for(const q of signs)m.box(x+q*.767,6.93,.35,.54,1,11.34,white);
    m.box(x,6.99,1.19,.22,1.13,10.26,0x909590);
    if(m.near){
      for(let i=0;i<6;i++)panel(m,x,7.144,1.08,1.17+i*1.5,1.5,fret,0xfafaf6);
      for(const q of signs)m.box(x+q*.565,7.12,.066,.1,1.18,10.2,white);
      m.box(s*2.83,5.08,.39,.37,8.76,10.64,white);
    }
  }
  for(let i=-1;i<=1;i++){
    const u=i*2.13;
    opening(m,u,5.11,1.85,1.15,3.05,door);
    opening(m,u,5.11,1.8,5.02,2.82,windowTall);
  }
  for(const x of [-3.21,-1.066,1.066,3.21]){
    m.box(x,5.61,.32,1.29,1,8.36,white);
    m.rect(x,5.61,.32,1.29,8.4);
  }
  m.box(0,5.97,7.33,2.29,4.24,4.66,white);
  m.box(0,5.59,7.31,1.73,8.18,8.56,white);
  m.box(0,6.82,7.21,.54,4.1,4.33,0x909495);
  notice(m,0,6.43,2.16,4.78,1.01,village);
  for(const s of signs)m.box(.82*s,6.38,.104,.1,4.59,4.84,shadow);
  // A narrow louvred crest stands between the raised coping strips.
  m.box(0,5.09,3.79,.58,9.17,12.12,0xa9b0af);
  m.box(0,5.08,4.51,1.04,12.09,12.35,white);
  for(const s of signs)m.box(s*1.77,5.36,.2,.29,9.61,12.17,white);
  if(!m.near)return;
  panel(m,0,5.432,3.13,9.86,1.8,louver);
  for(const y of [4.22,8.11])m.box(0,5.68,7.32,1.47,y-.16,y+.12,0xa6aaa9);
  at(m,0,-6,180,()=>{
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)opening(m,i*3.41,0,1.92,1.03+j*3.86,2.64,windowTall);
  });
}
function pungoWing(m,s){
  const x=s*12.22;
  wing(m,x,-.19,13.58,10.13,7.96,0xd9d8d3);
  m.box(x,5.52,13.49,1.69,4.86,5.19,white);
  m.box(x,4.93,13.38,.29,6.92,7.14,white);
  for(let j=0;j<5;j++){
    const p=x+(j-2)*2.62,gate=s>0?j===2:j===0;
    opening(m,p,4.89,1.48,gate?1.15:1.62,gate?2.74:2.11,gate?door:windowTall);
    panel(m,p,5.07,2.3,5.38,1.39,louver);
    if(!m.near)continue;
    panel(m,p,4.99,1.39,3.95,.64,windowBlue,0xb5ada1);
    at(m,p,-5.27,180,()=>{
      opening(m,0,0,1.51,1.01,2.31,windowTall);
      panel(m,0,.096,1.55,5.15,1.25,louver,0xd5d6d4);
    });
  }
  for(let j=0;j<6;j++){
    const p=x+(j-2.5)*2.62;
    m.box(p,5.48,.34,1.38,1.01,4.94,white);
    m.rect(p,5.48,.34,1.38,5);
    if(m.near)m.box(p,5.01,.27,.36,4.89,7.08,chalk);
  }
  if(m.near){
    for(const y of [4.67,6.86])m.box(x,5.19,13.41,.27,y,y+.15,0xa6aaa9);
    for(const q of signs)m.box(x+5.73*q,4.91,.22,.32,7.4,8.79,white);
  }
}
function annex(m) {
  wing(m,22.31,-1.77,6.93,8.73,4.37,0xcdcdc9);
  wing(m,27.74,-.55,5.2,10.39,7.09,0xdedcd7);
  m.box(22.08,3.69,7.24,2.53,3.54,3.92,white);
  for(const x of [20.06,24.33]){
    m.box(x,4.52,.37,.5,0,3.63,white);
    m.rect(x,4.52,.37,.5,3.61);
  }
  opening(m,22.3,2.601,2.63,.14,2.99,door);
  for(const s of signs){
    m.box(27.74+s*2.4,4.65,.3,.42,0,8.17,white);
    for(let j=0;j<2;j++)opening(m,27.74+s*1.09,4.66,1.12,1+j*3.18,2.09,windowTall);
  }
  m.box(27.74,4.68,5.42,.62,6.48,6.79,white);
  if(!m.near)return;
  at(m,30.34,0,-90,()=>{
    for(const x of [-3.51,-.51,2.49])for(let i=0;i<2;i++)opening(m,x,0,1.48,.94+i*3.26,2.18,windowTall);
  });
  at(m,27.74,-5.75,180,()=>{
    for(const x of [-1.16,1.16])for(let i=0;i<2;i++)opening(m,x,0,1.19,.91+i*3.13,1.95,windowTall);
  });
}

// Slender young trees, in contrast with the deep evergreen canopies.
// Retain the fine branch silhouettes when the deciduous leaf range is hidden.
function sapling(m,x,z,h,a){
  const t=[x+.17*cos(a),h*.67,z+.14*sin(a)];
  m.beam([x,0,z],t,.097,0x624637);
  if(!m.near){
    m.foliage(()=>crown(m,t[0],t[2],h*.43,h*.28,h*.57,0x637443,a));
    return;
  }
  for(let i=0;i<7;i++){
    const q=i*2.413+a,r=h*(.245-i*.026),y=h*(.63+.04*i);
    const p=[t[0]+r*cos(q),y,t[2]+r*sin(q)];
    m.beam(mix([x,0,z],t,.46+i*.078),p,.058,0x725343);
    const u=p[0]+cos(q+.31)*.21,v=p[2]+sin(q+.31)*.21;
    m.beam(p,[u,y+.39,v],.04,0x805c40);
    m.foliage(()=>crown(m,u,v,y+.16,.54+.07*cos(q),.83,i%2?0x72804a:0x657c41,q));
  }
}

export function pungoStation(m){
  forecourt(m,69,4.51,22.71,0xc2b7a8);
  terrace(m,0,7.14,38,4.96,-.21,1.08,false,0xc6bfb1);
  flight(m,0,9.62,6.47,6,.43,0,1.08);
  flight(m,12.22,9.62,3.21,6,.43,0,1.08);
  pungoTower(m);
  pungoEntrance(m);
  for(const s of signs)pungoWing(m,s);
  annex(m);
  sapling(m,-10.32,17.66,3.41,2.12);
  sapling(m,6.73,17.84,3.28,3.31);
  if(!m.near)return;
  for(const s of signs){
    bush(m,7.02*s,6.72,1.08,.69);
    bush(m,15.59*s,6.8,1.08,.75);
    const x=12.22+s*1.59;
    m.beam([x,1.74,9.64],[x,.68,12.2],.155,white);
    for(let j=0;j<3;j++)m.box(x,9.64+1.28*j,.16,.15,1-j*.54,1.7-j*.53,chalk);
    m.rect(x,10.91,.15,2.59,1.74);
    bed(m,s*9.22,17.69,10.3);
    bed(m,s*22.73,17.69,8.87);
  }
  parapet(m,-11.44,9.51,14.76,1.73,white);
  parapet(m,7.13,9.51,6.71,1.73,white);
  parapet(m,16.57,9.51,4.5,1.73,white);
  pine(m,-31.84,4.53,0,9.24,2.97);
  pine(m,32.92,1.99,0,8.27,3.68);
}
