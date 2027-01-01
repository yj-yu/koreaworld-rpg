// Jangchon Health Complex. +Z is south. The inner circle is slightly
// west of the centre of the outer ellipse on the map. The two water
// lines below follow OpenStreetMap ways 627604244 and 627604245.
// The entrance cut, storey heights, arcade depth and fittings are estimates.
import { sin, cos, PI, TAU, hypot, tint, mix } from './model-kit.mjs';

const white=0xfaf9ed, pearl=0xeeeadd, stone=0xc1beba, iron=0x626b6c,
  garden=0x699778, bottle=0x426651, sage=0x79a78a, dark=0x263738,
  cream=0xf1d5ba, salmon=0xeebe9f, brick=0xa96846, coral=0xe83335,
  steel=0xc9d5d5, sand=0xe6c7a0, tile=0x21abac, sky=0x91c7e7;
const both=[-1,1], gate=PI/4, step=TAU/48, roof=10.62;
const at=([x,z],y)=>[x,y,z];
const vec=(x,z,r,a)=>[x+r*sin(a),z+r*cos(a)];
const outer=(a,r=0)=>[(24.04+r)*sin(a),(23.46+r)*cos(a)];
const inner=(a,r=0)=>vec(-1.55,.29,12.34+r,a);
const panel=(m,a,b,y,t,c,k=0)=>m.face(at(a,y),at(b,y),at(b,t),at(a,t),c,k);
const shelf=(m,a,b,c,d,y,color,k=0)=>m.face(at(a,y),at(b,y),at(c,y),at(d,y),color,k);
const beam=(m,a,b,d,c)=>m.beam(a,b,d,c,4);

// Recessed ribbon windows and projecting fascia boards. A slab over
// the opening keeps the gallery continuous above the entrance.
function rotunda(m){
  const N=48,near=m.near;
  for(let i=0;i<N;i++){
    const a=i*step,b=(i+1)*step,door=i===5||i===6;
    const O=(r=0)=>outer(a,r),P=(r=0)=>outer(b,r);
    const I=(r=0)=>inner(a,r),J=(r=0)=>inner(b,r);
    const outside=(bottom,top,d,c,k)=>panel(m,O(d),P(d),bottom,top,c,k);
    const inside=(bottom,top,d,c,k)=>panel(m,J(d),I(d),bottom,top,c,k);
    const eave=(d,t,y,c)=>shelf(m,O(d),P(d),P(t),O(t),y,c);
    const gallery=(d,t,y,c)=>shelf(m,I(t),J(t),J(d),I(d),y,c);
    const A=O(-.55),B=P(-.55),C=J(1.17),D=I(1.17);
    m.block([A,B,C,D],roof,door?3.74:undefined);
    shelf(m,O(),P(),J(),I(),roof-.13,stone,15);
    if(!door){
      outside(-.46,1.02,-.53,garden);
      outside(1.02,3.78,-.57,pearl,1);
      inside(-.46,1,1.17,salmon);
      inside(1,3.78,1.17,pearl,6);
    }else{
      shelf(m,O(-.55),P(-.55),C,D,3.74,stone);
      shelf(m,O(.35),P(.35),J(-.3),I(-.3),.04,cream,5);
    }
    outside(3.74,6.21,.14,garden);
    outside(6.21,8.01,-.61,white,1);
    outside(8,roof,.04,sage);
    inside(3.74,6.2,-.06,white,12);
    inside(6.2,8.01,1.17,pearl,6);
    inside(8,roof,-.06,salmon);
    if(i%2===0){
      const pt=inner(a+step,-.18);
      m.frame(...pt,-a-step,()=>panel(m,[1.14,0],[-1.14,0],8.23,10.39,white,11));
    }
    for(const [y,d,t] of [[3.74,.219,.17],[6.04,.219,.17],[7.99,.108,.17],[10.48,.108,.2]])
      outside(y,y+t,d,white);
    if(!near)continue;
    for(const [y,d,t,c] of [[3.74,-.57,.14,stone],[6.18,-.64,.14,white],[8,-.63,.06,stone]])
      eave(d,t,y,c);
    for(const y of [3.74,6.18,8])gallery(-.06,1.17,y,pearl);
    if(!door){
      outside(.94,1.08,-.43,white);
      eave(-.64,-.45,1.08,stone);
    }
    for(const y of [8,8.14,10.32,10.49])inside(y,y+.09,-.114,white);
    eave(.108,-.26,10.66,white);
    gallery(-.09,.23,10.63,pearl);
    outside(10.47,10.65,-.25,stone);
    inside(10.47,10.65,.22,pearl);
    if(i===6)continue;
    const [x,z]=outer(a,-.5);
    m.frame(x,z,-a,()=>{
      m.box(0,0,.24,.38,-.24,3.78,pearl);
      m.box(0,.018,.22,.36,6.12,8,pearl);
    });
    if(i%2===0)continue;
    const p=inner(a,.21);
    for(const y of [.06,6.1]){
      const t=y===.06?3.81:8.09;
      for(let j=0;j<8;j++){
        const v=k=>vec(...p,.204,TAU*k/8);
        panel(m,v(j),v(j+1),y,t,white,10);
      }
    }
    m.block(Array.from({length:8},(_,j)=>vec(...p,.205,TAU*j/8)),3.83);
  }
  // The two reveals are set back from the painted rings. Keep the whole
  // passage clear, also when a fast arrival still has the distant shell.
  for(const s of both){
    const a=gate+s*step;
    const A=outer(a,-.55),B=inner(a,1.17);
    panel(m,A,B,-.2,3.75,pearl);
    if(!m.near)continue;
    panel(m,outer(a+.004*s,-.53),inner(a+.004*s,1.17),.08,.57,bottle);
    const offset=q=>q.map((k,i)=>k+(i?sin(a):-cos(a))*.054*s);
    for(let j=0;j<3;j++){
      const x=offset(mix(A,B,.18+.25*j)),z=offset(mix(A,B,.37+.25*j));
      panel(m,x,z,1.02,2.92,white,6);
    }
  }
  for(const r of [15,18,21]){
    const [x,z]=vec(-.53,0,r,gate);
    m.frame(x,z,-gate,()=>m.box(0,0,1.2,.42,3.61,3.75,white,14));
  }
}


// The end of the lower green band curls back on itself. Draw each white
// lip and the shadow in the rolled end. The pier stays inside the strip
// between the ring path and the windows.
function scroll(m,a,s){
  const pt=outer(a,1.17);
  m.frame(...pt,-a,()=>{
    const n=m.near?24:10;
    const arc=(i,r,t)=>[t,5.12+r*sin(i*TAU/n),r*cos(i*TAU/n)];
    for(let i=0;i<n;i++){
      m.face(arc(i,1.68,-.59),arc(i+1,1.68,-.59),arc(i+1,1.68,.59),arc(i,1.68,.59),garden);
      for(const d of both){
        const v=d*.6;
        m.face(arc(i,1.69,v),arc(i+1,1.69,v),arc(i+1,1.48,v),arc(i,1.48,v),white);
        m.tri([v,5.12,0],arc(i,1.48,v),arc(i+1,1.48,v),bottle);
        if(m.near){
          const f=(i,off)=>arc(i,.28+i*1.14/n+off,d*.634);
          m.face(f(i,0),f(i,.112),f(i+1,.112),f(i+1,0),pearl);
        }
      }
    }
    m.box(0,-.68,1.1,1.97,-.22,3.91,garden);
    m.box(.54*s,.30,.124,.15,-.12,3.91,pearl);
    m.rect(0,-.68,1.12,1.97,3.88);
  });
}
function approach(m){
  for(const s of both)scroll(m,s*PI/3,s);
  // Three pale roundels on the southern parapet.
  for(let j=0;j<3;j++){
    const a=(j-1)*.095;
    m.frame(...outer(a,.105),-a,()=>{
      const p=t=>[.81*cos(t),9.27+.81*sin(t),.042];
      const uv=t=>[.5+.423*cos(t),.5+.423*sin(t)];
      const n=m.near?24:12;
      for(let k=0;k<n;k++){
        const a=k*TAU/n,b=(k+1)*TAU/n;
        m.tri([0,9.27,.042],p(a),p(b),white,j+7,[[.5,.5],uv(a),uv(b)]);
      }
    });
  }
  // A short landing and open doors at the end of the diagonal passage.
  m.frame(...outer(gate),-gate,()=>{
    shelf(m,[-3.44,2.02],[3.44,2.02],[3.44,-1.48],[-3.44,-1.48],.058,pearl,5);
    panel(m,[-3.5,.25],[3.5,.25],3.41,3.81,pearl);
    for(const s of both){
      const x=2.49*s;
      m.box(x,-.14,1.24,.14,-.11,3.46,iron);
      panel(m,[x-.54,-.03],[x+.54,-.03],.24,3.23,white,1);
      m.rect(x,-.14,1.24,.15,3.5);
      if(!m.near)continue;
      m.box(x-s*.566,.01,.1,.18,.03,3.51,steel);
      m.box(1.943*s,.134,.081,.068,.91,1.62,white);
    }
    for(const y of [3.48,3.72])m.box(0,.28,6.9,.09,y,y+.05,bottle);
  });
}

// Both outlines are star shaped around their indicated centre. The same
// polygon drives the collision bank, the water fan and the overflow grating.
const large=[[-0.7,-2.37],[-2.36,-2.42],[-5.94,-2.11],[-6.93,-1.89],[-7.79,-1.32],
  [-8.14,-0.49],[-7.96,2.72],[-7.47,3.67],[-6.39,5.17],[-4.51,5.91],
  [-3.44,6.05],[-2.32,6.05],[-0.16,4.9],[0.29,4.82],[0.96,4.82],
  [1.9,5.04],[4.27,5.35],[5.0,5.3],[6.7,4.9],[7.73,4.52],
  [8.4,3.81],[8.94,2.93],[9.34,1.71],[9.34,0.21],[9.16,-1.14],
  [8.58,-2.67],[7.91,-3.16],[6.88,-3.73],[5.85,-3.95],[4.14,-3.86],
  [2.44,-3.34],[0.65,-2.2]];
const small=[[1.52,-6.89],[4.3,-6.28],[5.0,-6.91],[5.42,-7.57],[5.31,-8.51],
  [4.62,-9.27],[1.36,-10.51],[0.08,-10.82],[-0.83,-10.87],[-4.37,-8.71],
  [-4.65,-7.94],[-4.65,-7.05],[-4.28,-5.97],[-3.73,-5.31],[-2.0,-4.85],
  [-0.76,-5.42],[0.07,-6.32],[0.76,-6.87]];
function basin(m,row,z,k){
  const n=row.length;
  function offset(i,d){
    const p=row[i],f=j=>{
      const q=row[(i+j+n)%n],x=q[0]-p[0],z=q[1]-p[1],l=hypot(x,z);
      return [-z*j/l,x*j/l];
    };
    const [x,y]=f(1),[u,v]=f(-1),r=d/(1+x*u+y*v);
    return [p[0]+(x+u)*r,p[1]+(y+v)*r];
  }
  const uv=([a,b])=>[.5+a/(k===2?19.8:12),.5-(b-z)/(k===2?10.8:7.54)];
  const surface=[0,.105,z],rim=row.map((_,i)=>offset(i,.14));
  m.block(rim,1.06);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=row[i],b=row[j],u=rim[i],v=rim[j];
    m.tri(surface,at(a,.105),at(b,.105),white,k,[[.5,.5],uv(a),uv(b)]);
    panel(m,a,b,.08,.204,sky);
    shelf(m,a,b,v,u,.204,white);
    const r=offset(i,.42),s=offset(j,.42);
    shelf(m,u,v,s,r,.201,pearl,4);
    panel(m,r,s,.038,.201,sand);
    if(m.near)shelf(m,r,s,offset(j,.56),offset(i,.56),.076,tile);
  }
}

function court(m){
  if(!m.near){
    shelf(m,[-14,14],[14,14],[14,-14],[-14,-14],.04,sand,5);
  }else{
    for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
      const x=i*3.5,z=j*3.5;
      shelf(m,[x,z+3.5],[x+3.5,z+3.5],[x+3.5,z],[x,z],.04,white,5);
    }
    // The turquoise strip separates the two basins.
    const strip=[[-9,-3.9],[-4,-3.9],[0,-3.69],[3.4,-4.78],[8.3,-4.91]];
    for(let i=1;i<strip.length;i++){
      const [x,z]=strip[i],[u,v]=strip[i-1];
      shelf(m,[u,v+.44],[x,z+.44],[x,z-.44],[u,v-.44],.078,tile);
    }
  }
  basin(m,large,1,2);
  basin(m,small,-8,3);
}


// Broad training wall flanked by rough stone. The hold pattern and the
// two belay lines are modelled, without reproducing the photographed users.
function climbing(m){
  m.frame(-.95,11.57,0,()=>{
    panel(m,[3.24,0],[-3.24,0],0,10.85,white,13);
    panel(m,[-3.24,.04],[3.24,.04],0,10.85,stone);
    m.rect(0,.46,6.52,1.14,10.85);
    for(const d of both){
      const n=m.near?15:3;
      const p=i=>[d*(3.18-.04*cos(i*2.4)),i*10.85/n,-.08];
      const q=i=>[d*(4.36-.77*i/n+.17*sin(i*12.7+d)),i*10.85/n,.16];
      const t=i=>[d*(3.57+.138*sin(i*2.5+d)),i*10.85/n,-.38-.18*cos(i+d*3)];
      for(let j=0;j<n;j++){
        const c=tint(iron,.9+.24*sin(j+3*d));
        m.face(p(j),p(j+1),t(j+1),t(j),c);
        m.face(t(j),t(j+1),q(j+1),q(j),tint(c,.81));
        const back=i=>[q(i)[0],q(i)[1],1.82];
        m.face(q(j),q(j+1),back(j+1),back(j),c);
      }
      m.rect(d*3.74,.18,1.08,1.44,10.85);
    }
    if(!m.near)return;
    const colours=[0x8bc43e,0xf2cf36,0xd73924,0x254c78,0x795e9a];
    for(let i=0;i<13;i++)for(let j=0;j<6;j++){
      const seed=i*23+j*71;
      const x=(j-2.55)*.871+.21*sin(seed),y=.43+i*.793+.216*sin(seed*.54);
      const peak=[x+.07*cos(i+j),y+.083,-.161],c=colours[seed%5];
      const edge=a=>[x+.143*cos(a*PI/2),y+.095*sin(a*PI/2),-.021];
      for(let k=0;k<4;k++)m.tri(edge(k),edge(k+1),peak,c);
    }
    for(const d of both){
      const x=d*1.16;
      beam(m,[x,10.67,-.235],[x-.065,.31,-.44],.034,d<0?dark:brick);
      beam(m,[x,10.67,0],[x,10.67,-.28],.114,steel);
    }
  });
}

function chute(m){
  m.frame(-6.86,8.04,.68,()=>{
    m.rect(0,.01,1.74,1.66,4.35);
    m.rect(-.35,-2.11,1.27,2.84,1.27);
    m.box(0,0,1.69,1.63,1.89,2.09,brick);
    for(const s of both)for(const d of both)m.box(.735*s,.719*d,.116,.116,.03,3.63,coral);
    const n=m.near?16:9;
    m.ring(0,0,1.26,1.26,3.6,.9,.9,4.08,coral,n,null);
    m.ring(0,0,.9,.9,4.08,.03,.03,4.46,0xf84340,n,coral);
    m.ring(0,0,1.26,1.26,3.47,1.26,1.26,3.6,0xc52520,n);
    // A shallow S profile with a twin flume and rolled edges.
    const p=(i,j)=>{
      const f=i/n,x=[-.575,-.491,-.318,-.139,0,.13,.309,.491,.575][j];
      const lip=[.24,.077,0,.064,.18,.064,0,.077,.24][j];
      const h=2.02-1.87*f*f*(3-2*f)+.074*sin(f*PI*3);
      return [x-.34*f,h+lip,-.71-3.64*f];
    };
    for(let i=0;i<n;i++){
      for(let j=0;j<8;j++)m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),j===0||j===7?coral:0xf93a39);
    }
    if(!m.near)return;
    for(const d of both){
      for(let i=1;i<6;i++)m.box(.74*d,i*.24-.72,.054,.052,2.09,2.95,brick);
      m.box(.74*d,0,.08,1.45,2.95,3.05,coral);
      beam(m,[d*.56,2.25,-.7],[d*.56,2.88,-.68],.09,coral);
      beam(m,[d*.68,.17,1.58],[d*.68,2.38,.75],.104,brick);
    }
    for(let i=0;i<7;i++)m.box(0,1.64-i*.131,1.32,.18,.21+i*.263,.29+i*.263,brick);
    m.box(0,.73,1.46,.09,2.96,3.06,coral);
  });
}

// A shaded pair of white pool chairs. Point the folded backs away from the water.
function seats(m,x,z,a,c){
  m.frame(x,z,a,()=>{
    m.rect(0,.21,3.44,2.17,1.17);
    if(!m.near)return;
    beam(m,[0,.03,.39],[0,2.75,.39],.069,steel);
    m.disc(0,.39,.25,.03,.164,pearl,8);
    const r=(i,d,h)=>[d*cos(i*PI/6),h,.39+d*sin(i*PI/6)];
    for(let i=0;i<12;i++){
      const col=i%4<2?white:c;
      m.tri([0,2.81,.39],r(i,1.41,2.33),r(i+1,1.41,2.33),col);
      m.face(r(i,1.41,2.33),r(i+1,1.41,2.33),r(i+1,1.37,2.19),r(i,1.37,2.19),col);
    }
    for(const s of both){
      const x=s*.87;
      for(const d of both){
        const u=x+.352*d;
        beam(m,[u,.08,-.53],[u,.46,-.53],.064,pearl);
        beam(m,[u,.08,.36],[u,.46,.36],.064,pearl);
        beam(m,[u,.42,.36],[u,1.13,.81],.065,pearl);
      }
      m.box(x,-.17,.8,1.27,.37,.48,white);
      for(let j=0;j<5;j++){
        const u=x+.151*j-.308;
        beam(m,[u,.44,.39],[u,1.11,.76],.092,white);
      }
      m.box(x,.817,.79,.089,1.07,1.18,white);
    }
  });
}

function hardware(m){
  if(!m.near)return;
  // Compressors below the middle rail.
  for(const i of [-16,-9,4,16,21]){
    const a=i*step;
    m.frame(...inner(a,-.38),-a,()=>{
      m.box(0,0,1.08,.55,4.43,5.17,pearl);
      panel(m,[.467,-.3],[-.467,-.3],4.51,5.12,iron,15);
      const p=i=>[.25*cos(i*PI/7),4.81+.25*sin(i*PI/7),-.325];
      for(let j=0;j<14;j++)m.tri([0,4.81,-.328],p(j),p(j+1),dark);
    });
  }
  for(const [x,z,a] of [[-2.56,-2.51,0],[4.21,5.39,PI]]){
    m.frame(x,z,a,()=>{
      for(const d of both){
        const t=.355*d;
        const pts=[[t,.08,-.562],[t,.85,-.54],[t,.99,-.42],[t,.98,.12],[t,.83,.24],[t,.12,.24]];
        for(let j=1;j<pts.length;j++)beam(m,pts[j-1],pts[j],.06,steel);
      }
    });
  }
}

export function jangchonwon(m){
  rotunda(m);
  approach(m);
  court(m);
  climbing(m);
  chute(m);
  seats(m,2.95,9.25,-.32,coral);
  seats(m,-10.65,1.14,1.4,0x485a92);
  hardware(m);
}
