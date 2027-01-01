// Chongsan-ri. The recessed facade faces local +Z. The village photo
// constrains the three roof lines and window rhythms. The auditorium,
// stage and unseen elevations are estimates within the mapped outline.
import { cypress } from './farm-trees.mjs';
import { farmCart } from './farm-cart.mjs';
import { PI, cos, sin, tint } from './model-kit.mjs';

const both=[-1,1], white=0xffffff, plaster=0xd5c6ae, edge=0xe3d9c6;
const shadow=0x837768, plinth=0x837d74, joint=0x9e907f;
const slate=0x353940, dark=0x212329, rafter=0x543224, crest=0xe2ddce;
const court=.60, floor=1.72;
function panel(m,x,z,w,b,t,c,cell=0){
  const a=x-w/2,d=x+w/2;
  m.face([a,b,z],[d,b,z],[d,t,z],[a,t,z],c,cell);
}

// A flared hipped skirt turns into two gables. The last section of
// each eave rises, as does the pale ridge above the dark half tiles.
function roof(m,x,z,angle,w,d,r,y,h,front=false){
  m.frame(x,z,angle,()=>{
    const a=w/2,b=d/2,k=r/2,hip=.46;
    const n=m.near?12:6, rows=m.near?[0,.20,hip,.74,1]:[0,hip,1];
    const lift=(v,t)=>Math.pow(Math.abs(v),4)*(.48+.09*t);
    const height=t=>y+h*t*(.46+.54*t);
    const top=(u,t,s)=>[u*(k+(a-k)*Math.max(0,1-t/hip)),height(t)+lift(u,t),s*b*(1-t)];
    const end=(u,t,s)=>[s*(a-t*(a-k)/hip),height(t)+lift(u,t),u*b*(1-t)];
    const low=([x,y,z],dy)=>[x,y-dy,z];
    for(const s of both){
      for(const band of [top,end]){
        const main=band===top;
        const pt=(u,t)=>band(u,t,s);
        for(let i=0;i<n;i++){
          const u=2*i/n-1,v=2*(i+1)/n-1;
          const p=pt(u,0),q=pt(v,0);
          const drop=m.near?.10:0;
          m.face(low(p,.26),low(q,.26),low(q,drop),low(p,drop),rafter);
          m.tri(low(p,.26),low(q,.26),[0,y-.26,0],0x39271e);
          if(m.near){
            m.face(low(p,.10),low(q,.10),q,p,dark);
            m.face(p,q,low(q,-.042),low(p,-.042),slate);
          }
          for(let j=1;j<rows.length;j++){
            const t=rows[j-1],l=rows[j];
            if(!main&&t>=hip)break;
            const corners=[pt(u,t),pt(v,t),pt(v,l),pt(u,l)];
            if(!m.near){m.face(...corners,tint(slate,1+j*.056));continue;}
            const b0=(i%2)*.5;
            m.face(...corners,white,1,[[b0,t],[b0+.5,t],[b0+.5,l],[b0,l]]);
          }
        }
        // Small projecting rafter ends below the dark drip edge.
        if(m.near&&front){
          const count=Math.round((main?w:d)/.44);
          for(let i=0;i<count;i++){
            const [px,py,pz]=pt((2*i+1)/count-1,0);
            m.box(px,pz,.105,.105,py-.22,py-.135,crest);
          }
        }
      }
      // A short row of tiles returns below each pale gable. Narrow
      // stepped bars and vents sit between its sloping bargeboards.
      const l=top(s,hip,-1),t=top(s,1,1),u=top(s,hip,1);
      const lip=([x,y,z],dy,dx)=>[x+s*dx,y+dy,z];
      for(let i=0;i<n;i++){
        const p=end(2*i/n-1,hip,s),q=end(2*(i+1)/n-1,hip,s);
        m.tri(p,q,t,crest);
        m.face(lip(p,.02,.025),lip(q,.02,.025),lip(q,.50,.08),lip(p,.50,.08),slate);
        if(!m.near)continue;
        const c=lip(p,.062,.73),d=lip(q,.062,.73);
        m.face(c,d,lip(q,.53,.08),lip(p,.53,.08),white,10);
        m.face(c,d,lip(d,-.12,0),lip(c,-.12,0),rafter);
      }
      if(m.near){
        for(let row=0;row<2;row++){
          const count=row?2:4;
          for(let i=-count;i<=count;i++){
            const dz=i*b*.074,h=height(hip)+.69+row*.266;
            const xx=s*(k+.041);
            m.face([xx,h,dz-.073],[xx,h,dz+.073],[xx,h+.174,dz+.073],[xx,h+.174,dz-.073],slate);
          }
        }
        m.beam(low(t,-.19),low(t,-.49),.19,dark,7);
        m.beam(low(t,-.47),low(t,-.64),.072,dark,5);
      }
      for(const side of both){
        for(let i=1;i<rows.length;i++){
          const a=top(s,rows[i-1],side),b=top(s,rows[i],side);
          m.beam(a,b,front?.265:.205,crest);
          if(m.near)m.beam(low(a,-.124),low(b,-.124),.094,slate);
        }
        const p=top(s,0,side);
        m.beam(p,low(p,-.29),.13,dark);
      }
    }
    for(let i=0;i<n;i++){
      const p=top(i*2/n-1,1,1),q=top((i+1)*2/n-1,1,1);
      m.face(p,q,low(q,-.30),low(p,-.30),crest);
      m.beam(low(p,-.30),low(q,-.30),.135,slate);
    }
  });
}

function windowBay(m,x,z,b,t,w=1.66){
  panel(m,x,z,w,b,t,white,2);
  if(!m.near)return;
  m.box(x,z+.08,w+.22,.21,b-.12,b,edge);
  for(const s of both)m.box(x+s*(w*.5+.042),z+.02,.084,.12,b,t+.065,joint);
  m.box(x,z+.04,w+.15,.16,t,t+.09,plaster);
}

function poster(m,s,x,z){
  const b=floor+.73,t=b+2.42;
  if(m.near){
    m.box(x,z+.046,4.17,.16,b-.14,t+.14,edge);
    m.box(x,z+.19,.31,.38,t+.31,t+.47,joint);
    m.box(x,z+.23,.23,.28,t+.22,t+.32,0xfff4cd);
  }
  panel(m,x,z+.14,3.94,b,t,white,s<0?5:6);
}

function entry(m){
  // Five bays under the middle ridge. The mapped recess runs back 1.3 m.
  const face=24.36,bay=3.24;
  m.box(0,17.32,16.48,14.04,-1.23,12.06,plaster);
  m.rect(0,17.32,16.48,14.07,12.24);
  m.box(0,face-.02,16.34,.12,10.35,10.71,edge);
  m.box(0,face,16.84,.48,11.57,11.97,edge);
  for(let k=-2;k<=2;k++){
    const a=k*bay;
    windowBay(m,a,face,7.01,9.61);
    if(Math.abs(k)===2){
      windowBay(m,a,face,floor+.91,floor+3.19);
    }else{
      panel(m,a,face,1.89,floor,floor+3.24,white,3);
      if(m.near){
        for(const s of both){
          m.box(a+s*1.02,face+.05,.15,.18,floor,floor+3.35,edge);
          const x=a+s*.117;
          m.disc(x,face+.112,.033,floor+.91,floor+1.54,0xc5a15c,5);
          for(const h of [.92,1.49])m.box(x,face+.065,.044,.123,floor+h,floor+h+.046,0xd3b471);
        }
        m.box(a,face+.09,2.21,.26,floor+3.25,floor+3.42,edge);
        m.box(a,face+.08,2.02,.26,floor-.035,floor+.018,plinth);
      }
    }
    if(m.near){
      for(const s of both)panel(m,a+s*.94,face,.036,6.24,10.39,joint);
      panel(m,a,face,3.24,10.34,10.39,joint);
      panel(m,a,face,3.24,9.66,9.69,joint);
    }
  }
  for(let i=-2.5;i<=2.5;i++){
    const x=i*bay;
    m.box(x,25.28,.48,.56,floor,5.56,plaster);
    m.rect(x,25.28,.48,.56,5.56);
    m.box(x,face+.08,.34,.29,5.84,10.51,plaster);
    if(!m.near)continue;
    m.box(x,25.28,.61,.67,floor,floor+.24,edge);
    m.box(x,25.28,.58,.65,5.04,5.26,edge);
    m.box(x,25.28,.74,.78,5.26,5.51,edge);
    for(const s of both)m.box(x+s*.112,face+.17,.19,.35,10.32,10.84,edge);
  }
  m.box(0,25.65,20.83,3.17,5.51,6.04,edge);
  m.box(0,25.68,21.03,3.22,5.94,6.10,plaster);
  m.rect(0,25.74,20.85,3.12,6.09,5.51);
  m.box(0,26.45,14.16,.32,6.08,7.45,crest);
  panel(m,0,26.64,14.08,6.14,7.42,white,4);
  if(m.near){
    for(const s of both){
      m.box(s*7.4,26.45,.68,.30,6.08,6.98,edge);
      m.box(s*7.95,26.45,.48,.29,6.08,6.56,edge);
    }
    for(let i=-4;i<=4;i++)m.beam([i*1.61,6.17,25.60],[i*1.61,7.24,26.35],.11,plinth);
  }
  roof(m,0,17.33,0,21.82,17.19,14.03,12.23,4.47,true);
}

function wing(m,s){
  const x=11.85*s,z=25.69;
  m.box(x,17.98,7.35,15.28,-1.18,10.13,plaster);
  m.rect(x,17.98,7.35,15.28,10.34);
  m.box(x,25.71,7.42,.42,1.51,floor,plinth);
  m.box(x,25.77,7.49,.47,5.60,5.81,edge);
  m.box(x,25.73,7.54,.51,9.66,10.03,edge);
  for(const a of both)windowBay(m,x+a*1.67,z,6.43,8.30,1.56);
  poster(m,s,x,z);
  if(m.near){
    for(const a of [-3.29,0,3.29])m.box(x+a,z+.06,.42,.31,5.77,9.56,plaster);
    for(const h of [2.34,4.95,6.35,8.38,9.16])panel(m,x,z,7.36,h,h+.039,joint);
    for(const a of both)for(const b of both)panel(m,x+a*1.67+b*.89,z,.046,5.82,9.17,joint);
    for(const a of both)panel(m,x+a*2.13,z,.042,1.71,5.61,joint);
  }
  roof(m,x,17.99,PI/2,17.73,10.28,14.11,10.34,2.41,true);
}

function side(m,x,z,w,n,low,high,doors=false){
  const bay=w/n;
  m.frame(x,z,0,()=>{
    m.box(0,0,w,.34,high+.08,high+.33,edge);
    m.box(0,0,w,.22,1.34,1.61,plinth);
    for(let i=0;i<n;i++){
      const u=bay*(i+.5)-w/2;
      if(doors&&i===Math.floor(n/2)){
        panel(m,u,.15,1.75,.55,3.36,white,3);
        if(m.near)m.box(u,.24,2.33,.74,3.46,3.62,edge);
      }else if(low)windowBay(m,u,.15,2.39,4.34,1.45);
      windowBay(m,u,.15,high-2.49,high-.89,1.48);
      if(m.near)m.box(u-bay/2,.12,.29,.32,1.46,high+.1,plaster);
    }
  });
}

function back(m){
  // Narrow middle block and wider stage follow the next two steps of
  // the plan. Window heights and rear services cannot be seen head on.
  m.box(.056,1.38,19.91,17.95,-1.22,9.18,plaster);
  m.rect(.056,1.38,19.91,17.95,9.46);
  m.box(.18,-16.59,26.03,18.21,-1.22,8.51,plaster);
  m.rect(.18,-16.59,26.03,18.21,8.71);
  for(const s of both){
    m.frame(s*15.56,17.98,-s*PI/2,()=>side(m,0,0,15.23,5,true,9.55));
    m.frame(.056+s*10.01,1.37,-s*PI/2,()=>side(m,0,0,17.86,6,false,8.62));
    m.frame(.18+s*13.05,-16.60,-s*PI/2,()=>side(m,0,0,18.12,5,true,8.02));
  }
  m.frame(.18,-25.73,PI,()=>side(m,0,0,26.01,8,true,8.02,true));
  roof(m,.06,1.46,PI/2,19.64,21.81,14.52,9.39,3.44);
  roof(m,.18,-16.59,0,27.69,19.44,18.18,8.70,3.35);
}

function slab(m,x,z,w,d,y,c=0xbfb7aa){
  m.box(x,z,w,d,-1.59,y-.028,plinth);
  m.tread(x,z,w,d,y);
  const a=x-w/2,b=z-d/2;
  if(!m.near)return;
  const n=Math.ceil(w/3.8),k=Math.ceil(d/3.4);
  for(let j=0;j<n;j++)for(let i=0;i<k;i++){
    const u=a+j*w/n,v=b+i*d/k;
    m.face([u,y,v+d/k],[u+w/n,y,v+d/k],[u+w/n,y,v],[u,y,v],
      tint(c,1+.023*cos(x*7+i*2+j*17)),d<.5?8:7);
  }
}
function stairs(m,z,w,top,low,n,d){
  const end=z+n*d;
  if(m.near){
    for(let i=1;i<=n;i++){
      const y=top+(low-top)*i/(n+1);
      slab(m,0,z+d*(i-.5),w,d+.016,y);
      m.box(0,z+d*i,w,.064,y-.071,y+.014,edge);
    }
  }else{
    m.face([-w/2,low,end],[w/2,low,end],[w/2,top,z],[-w/2,top,z],0xb4aca1);
  }
  for(const s of both){
    const a=s*(w/2+.19);
    m.rect(a,(z+end)/2,.38,end-z,top+.12);
    m.beam([a,top-.076,z-.045],[a,low-.06,end+.02],.36,plaster);
    for(const dir of both){
      const x=a+dir*.18;
      m.face([x,-1.02,end],[x,-1.02,z],[x,top-.057,z],[x,low-.03,end],plinth);
    }
  }
}
function bed(m,x,z,w,d,h){
  m.box(x,z,w,d,-1.48,h-.04,0x736d64);
  m.turf(()=>{
    const a=x-w/2,b=x+w/2,t=z-d/2,u=z+d/2;
    m.face([a,h,u],[b,h,u],[b,h,t],[a,h,t],0x9caa58,9);
  });
  if(m.near)for(const s of both){
    m.box(x,z+s*d/2,w,.12,h-.20,h+.02,0xbcb0a3);
    m.box(x+s*w/2,z,.12,d,h-.20,h+.02,0xbcb0a3);
  }
}
function smallFlag(m,x,z,h){
  m.disc(x,z,.047,h-.07,h+2.04,0x886348,5);
  const point=(t,k)=>[x-.61*t+.06*k,h+2-.59*k-.23*t+.06*sin(5*t),z+.09*sin(7*t-.51*k)];
  const parts=m.near?5:2;
  for(let i=0;i<parts;i++){
    const a=i/parts,b=(i+1)/parts;
    m.face(point(a,1),point(b,1),point(b,0),point(a,0),tint(0xc92022,1+.19*cos(i*3)));
  }
}
function square(m){
  slab(m,0,24.85,16.42,1.17,floor);
  stairs(m,25.42,16.41,floor,court,6,.316);
  // Keep the flat crossing below the three doors. Both ends step
  // back down to the existing east and west approaches.
  slab(m,-.12,29.81,31.36,5.04,court);
  for(const s of both){
    slab(m,s*11.97,26.44,7.41,1.79,court);
    m.box(s*11.97,25.69,7.4,.26,.49,1.56,plinth);
    bed(m,s*9.92,33.54,11.56,2.42,.48);
    m.box(s*9.93,32.30,11.81,.16,-.61,.63,edge);
    for(const u of [5.21,9.82,14.27])smallFlag(m,s*u,32.68,.46);
  }
  const west=15.56,east=-15.80;
  for(let i=0;i<8;i++){
    slab(m,east-i*.71-.355,28.96,.73,4.03,court-.16*(i+1));
  }
  for(let i=0;i<3;i++)slab(m,west+i*.56+.28,28.78,.58,3.83,court-.14*(i+1));
  stairs(m,32.32,7.47,court,-.38,10,.303);
  slab(m,.04,35.53,7.58,.44,-.38);
  slab(m,-1.86,35.965,3.82,.47,-.53);
  slab(m,1.94,35.965,3.81,.47,-.45);
}
// The flanking tree line and low compound wall follow the view from
// the village. Keep the passage between the steps and the wall open.
function gardenTree(m,x,z,h,phase){
  const bark=0x615041;
  m.rect(x,z,.48,.48,h*.48);
  m.ring(x,z,.26,.23,-.15,.094,.094,h*.89,bark,m.near?7:4);
  if(!m.near){
    m.foliage(()=>{
      m.ring(x,z,1.66,1.87,.37*h,3.19,3.21,.68*h,0x45623c,7,null);
      m.ring(x,z,3.19,3.21,.68*h,.92,.84,h,0x5e803e,7);
    });
    return;
  }
  for(let j=0;j<12;j++){
    const a=phase+j*2.4,r=2.48-.149*j;
    const middle=[x+.51*r*cos(a),h*(.28+.042*j),z+.51*r*sin(a)];
    const u=x+r*cos(a+.26),v=z+r*sin(a+.26),y=h*(.421+j*.044);
    m.beam([x,middle[1]-1.16,z],middle,.19-j*.009,bark);
    m.beam(middle,[u,y,v],.117,bark);
    const w=u+1.18*cos(a-.28),d=v+1.18*sin(a-.28);
    m.beam([u,y,v],[w,y+.88,d],.071,bark);
    m.foliage(()=>{
      const green=tint(0x48672f,.81+j*.026+.15*sin(j*83+phase));
      const point=(i,f,t)=>{
        const b=a+i*PI/3.5,k=f*(1+.17*sin(3*b+phase));
        return [u+k*cos(b),y+t+.24*sin(2*b),v+k*sin(b)];
      };
      for(let i=0;i<7;i++){
        const b=point(i,1.63,.05),c=point(i+1,1.63,.05);
        const e=point(i,1.19,1.23),g=point(i+1,1.19,1.23);
        m.tri(b,c,[u,y-.91,v],tint(green,.83));
        m.face(b,c,g,e,tint(green,1.01+.16*sin(i*21)));
        m.tri(e,g,[u,y+1.84,v],tint(green,1.28));
        if(i%2===0)m.tri(b,[e[0]+.53*cos(a+i),e[1]-.52,e[2]+.53*sin(a+i)],c,green);
      }
    });
  }
}
function garden(m){
  for(let j=0;j<4;j++){
    const x=-27.58+1.04*sin(7*j),z=2.84+j*4.31,h=11.44+2.13*cos(j*8);
    cypress(m,x,z,h,j*.81+.1,-.94);
    if(!m.near)m.disc(x,z,.18,-.94,1.31,0x604937,4);
  }
  gardenTree(m,23.29,8.32,14.72,.5);
  gardenTree(m,28.52,13.15,9.72,3.75);
  const z=17.58,n=5;
  m.rect(25.5,z,13.43,.51,2.48);
  for(let i=0;i<=n;i++){
    const x=19+2.6*i,h=2.07+i*.056;
    m.box(x,z,.43,.44,-.04,h,plaster);
    m.box(x,z,.54,.55,h,h+.14,slate);
    if(i===n)break;
    m.box(x+1.30,z,2.21,.27,-.04,h-.28,edge);
    m.box(x+1.30,z,2.22,.42,h-.28,h-.17,dark);
    if(!m.near)continue;
    m.box(x+1.30,z,2.24,.34,.04,h-1.24,plinth);
    m.box(x+1.30,z,2.23,.48,h-.17,h-.08,slate);
    for(let k=0;k<12;k++)m.beam([x+.29+.18*k,h-.11,z-.24],[x+.29+.18*k,h-.11,z+.24],.097,0x565853);
  }
}
export function chongsanHall(m){
  entry(m);
  for(const s of both)wing(m,s);
  back(m);
  square(m);
  garden(m);
  farmCart(m);
}
