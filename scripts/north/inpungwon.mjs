// Inpungwon at the river in Kanggye (OSM w263842669). Looking into
// the entrance from the promenade, +X goes right. Heights, paving and
// the parts behind the tiled wings are inferred from the 2015 photos.
import { PI, sin, cos, abs, max, min, round, tint } from './model-kit.mjs';

const ice=0xf6f6ed, silver=0xd1d6d2, ash=0xb1bcb9, gray=0x939f9d, wall=0xcad7da,
  roof=0x576f6b, lead=0x344747, bronze=0xa6854f, jade=0x375b52, deep=0x304541,
  stone=0x827d73, sill=0xd9d6c9, snow=0xfffdf6, black=0x394242;
const signs=[-1,1],cx=5.4,deck=1.62,step=.37;
const lift=([x,y,z],d)=>[x,y+d,z];
const front=(m,x,z,w,y,t,col,k=0)=>m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],col,k);
const floor=(m,l,r,b,f,y,c,k=0)=>m.face([l,y,f],[r,y,f],[r,y,b],[l,y,b],c,k);
const run=(m,a,b,rise,c,k=0)=>m.face(a,b,lift(b,rise),lift(a,rise),c,k);
const beam=(m,a,b,w,c)=>m.beam(a,b,w,c,4);

// Bent corners on a hip-and-gable roof. Sample each rafter course
// along a shallow curve, with a raised outer edge on the last two bays.
// The same endpoints join the broad pitch, end slopes and hip trim.
function tiles(m,x,z,w,d,y,h,main=false){
  const near=m.near;
  const a=w*.5,b=d*.5,r=max(.64,a-min(d*.41,w*.281));
  const n=near?(main?10:6):4,rows=near?3:2;
  const edge=near?.268:.294;
  const along=(u,v)=>y+h*(.58*v+.42*v*v)+abs(u)**4*(.34+.7*(1-v)**2);
  const p=(u,v,s)=>[x+u*(a+(r-a)*v),along(u,v),z+s*b*(1-v)];
  for(const s of signs){
    function point(i,j){return p(s*(2*i/n-1),j/rows,s);}
    for(let i=0;i<n;i++){
      for(let j=0;j<rows;j++){
        const v=j/rows,t=(j+1)/rows;
        m.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),snow,4,
          [[0,v],[1,v],[1,t],[0,t]]);
      }
      const u=point(i,0),v=point(i+1,0);
      run(m,lift(u,-edge),lift(v,-edge),edge,snow,5);
      if(near){
        const back=i=>[x+(point(i,0)[0]-x)*.74,y-.49,z+s*(b-2.12)];
        m.face(lift(v,-edge),lift(u,-edge),back(i),back(i+1),ice,12);
      }
    }
  }
  for(const s of signs){
    // The short hip ends below a triangular vent. Each hip ridge
    // carries a pale roll. The two tips at the top sweep up again.
    const tip=p(s,1,1);
    const end=t=>[x+s*a,along(1,0)-.89*(1-t*t),z+b*t];
    const gable=t=>[x+s*(r+.16),y+h*.46,z+.46*b*t];
    const count=near?4:2;
    for(let i=0;i<count;i++){
      const u=s*(1-2*i/count),v=s*(1-2*(i+1)/count);
      m.face(end(u),end(v),gable(v),gable(u),snow,4);
      run(m,lift(end(u),-edge),lift(end(v),-edge),edge,snow,5);
    }
    m.tri(gable(s),gable(-s),tip,silver,10);
    for(const q of signs){
      const a=gable(s*q);
      const e=end(q*s);
      for(let i=0;i<rows;i++){
        const u=p(s,i/rows,q*s),v=p(s,(i+1)/rows,q*s);
        m.tri(u,v,a,i?lead:roof);
        if(near)beam(m,u,v,.18,lead);
      }
      if(near){
        beam(m,a,tip,.206,ice);
        const crest=lift(e,.28);
        beam(m,e,crest,.21,lead);
        beam(m,crest,[e[0]+s*.24,e[1]+.376,e[2]+q*s*.19],.185,ash);
      }
    }
    if(near){
      const a=lift(tip,.095),b=[tip[0]+s*.38,tip[1]+.48,tip[2]];
      beam(m,a,b,.276,lead);
      beam(m,b,[b[0]+s*.48,b[1]+.053,b[2]],.248,ash);
    }
  }
  const line=u=>lift(p(u,1,1),.08);
  const count=near?6:2;
  for(let i=0;i<count;i++)beam(m,line(i*2/count-1),line((i+1)*2/count-1),.252,lead);
}

// Window sills are set into a continuous plaster band. Give the shallow
// jambs, rail ends and the outside columns depth on the promenade side.
function windows(m,x,z,w,n,bottom,top,side=0){
  const d=w/n;
  for(let i=0;i<n;i++){
    const u=x-w/2+d*(i+.5),width=min(2.67,d*.65);
    const k=(i+side)%3===1?2:1;
    front(m,u,z+.034,width,bottom,top,snow,k);
    if(m.near){
      floor(m,u-width*.5-.12,u+width*.5+.12,z,z+.256,bottom+.044,ice);
      front(m,u,z+.256,width+.24,bottom-.101,bottom+.044,silver);
      for(const q of signs)front(m,u+q*(width*.5+.067),z+.058,.17,bottom,top+.093,silver);
      front(m,u,z+.051,width+.19,top,top+.102,ice);
    }
  }
}

function wing(m,left,right,back,face,n,upper,bays){
  const w=right-left,d=face-back,t=upper?13.5:9.9;
  const centre=(left+right)/2,half=w/2;
  m.box(centre,(face+back)/2,w,d,-1.11,deck,stone,6,9,2);
  m.box(centre,(face+back)/2,w,d,deck,t,wall);
  m.rect(centre,(face+back)/2,w,d,t);
  for(const f of [deck,5.55,t-.49]){
    front(m,centre,face+.048,w,f,f+.23,sill);
    if(m.near)floor(m,left,right,face+.012,face+.284,f+.23,ice);
  }
  // Both end elevations have different numbers of lights according
  // to their depth. Keep the service walls on the river's far side.
  for(const q of signs){
    m.frame(centre,q>0?face:back,q>0?0:PI,()=>{
      const floors=upper?3:2;
      for(let j=0;j<floors;j++){
        const y=2.52+3.92*j;
        if(q<0){
          const width=half*2;
          m.wall([-half,y,.054],[half,y,.054],[-half,y+2.06,.054],[half,y+2.06,.054],snow,13,n,1,4);
        }else for(const [cx,width,count] of bays)
          windows(m,cx-centre,0,width,count,y,y+2.08,j);
      }
    });
    const edge=centre+q*half;
    if(edge>44||edge<-46){
      m.frame(edge,(face+back)/2,q>0?-PI*.5:PI*.5,()=>{
        for(const y of [2.48,6.43])windows(m,0,0,d,round(d/3.89),y,y+2.04);
        front(m,0,.07,d,5.55,5.8,sill);
      });
    }
  }
}

// Three lower pavilions face the river. Each has a projecting triangular
// bargeboard, a second floor gallery and a row of narrow framed windows.
function bay(m,x,z,w,n){
  const y=deck,v=5.56,a=w*.5;
  m.frame(x,z,0,()=>{
    m.box(0,-2.99,w,5.98,-.76,y,stone);
    m.box(0,-2.99,w,5.98,y,9.84,wall);
    m.rect(0,-2.99,w,5.98,9.84);
    for(const b of [2.45,6.49])windows(m,0,0,w,n,b,b+2.16);
    m.box(0,.74,w+.24,1.48,v,v+.263,sill);
    balustrade(m,-a,a,1.42,v+.26,n);
    for(let i=0;i<=n;i++){
      const u=-a+i*w/n;
      m.box(u,.96,.307,.34,v+.256,9.91,ice);
      if(m.near){
        m.box(u,.98,.55,.738,9.41,9.66,silver);
        m.box(u,.98,.671,.946,9.68,9.93,ice);
      }
    }
    m.box(0,.14,w+.45,1.93,9.71,10.05,silver);
    const top=12.77;
    m.tri([-a,10,1.04],[a,10,1.04],[0,top,1.04],silver,10,[[0,0],[1,0],[.5,1]]);
    for(const q of signs){
      const peak=[0,top,2.43],e=[q*(a+1.46),10.13,2.43],dip=[q*(a*.63),10.4,2.43];
      for(const [A,B] of [[e,dip],[dip,peak]]){
        const back=([x,y])=>[x,y,-4.87];
        m.face(A,B,back(B),back(A),ice,4,[[0,0],[0,1],[1,1],[1,0]]);
        run(m,lift(A,-.302),lift(B,-.302),.302,ice,5);
        if(m.near)beam(m,lift(A,-.24),lift(B,-.24),.138,snow);
      }
      beam(m,e,[e[0]+q*.21,10.43,2.63],.21,lead);
    }
    beam(m,[0,top+.07,2.68],[0,top+.07,-4.87],.26,lead);
    if(m.near)beam(m,[0,top+.07,2.58],[0,top+.48,2.82],.24,ash);
  });
}

function balustrade(m,l,r,z,y,n){
  front(m,(l+r)/2,z,r-l,y,y+.615,ice,11);
  const v=y+.992;
  m.box((l+r)/2,z,r-l+.14,.219,v-.125,v,snow);
  if(m.near)m.box((l+r)/2,z,r-l,.17,y+.494,y+.62,snow);
  for(let i=0;i<=n;i++){
    const u=l+(r-l)*i/n;
    if(m.near)m.box(u,z,.166,.196,y,v+.04,snow);
    else front(m,u,z+.025,.26,y+.613,v,ice);
  }
}

function mass(m){
  // Left pool hall, recessed hyphen, entrance and right gallery.
  wing(m,-54.76,-19.94,-15.12,8.4,9,false,[[-35.25,3.98,1]]);
  wing(m,-19.94,26.2,-15.12,11.76,12,true,[[-12.66,13.22,3],[21.56,8.88,2]]);
  wing(m,26.2,50.91,-15.12,12.96,6,false,[[27.46,2.31,1],[46.88,8.03,2]]);
  tiles(m,-36.91,-3.45,40.64,26.9,10.23,3.44);
  tiles(m,38.91,-1.45,29.26,32.12,10.23,3.19);
  tiles(m,cx,-1.56,52.13,30.82,13.77,3.46);
  bay(m,-45.25,10.67,15.31,4);
  bay(m,-26.72,14.58,12.46,3);
  bay(m,35.68,17.95,13.9,4);
  m.box(53.23,-3.48,4.66,12,0,8.83,wall);
  m.rect(53.23,-3.48,4.66,12,8.83);
  tiles(m,53.27,-3.48,8.3,15.22,9.12,1.49);
}

// Six stone-coloured drums across each floor, grouped brackets just
// below the fascia, and a glazed bronze entrance under the balconies.
function entrance(m){
  m.frame(cx,0,0,()=>{
    const w=23.02,a=w/2,b=15.28,f=19.23;
    m.box(0,(b+9.86)/2,w,b-9.86,-.5,13.76,wall);
    m.rect(0,(b+9.86)/2,w,b-9.86,13.76);
    for(const q of signs){
      m.frame(q*a,13.52,-q*PI/2,()=>{
        for(const y of [2.52,6.44,10.49])windows(m,0,0,3.6,1,y,y+2.11);
      });
    }
    const r=21.09;
    m.box(0,(r+b)/2,w+.71,r-b,-.76,deck,gray);
    m.tread(0,(r+b)/2,w+.71,r-b,deck);
    for(let k=0;k<10;k++){
      const h=deck*(k+1)/10,z=r+step*(9-k);
      const v=z+step,y0=h-deck/10;
      front(m,0,v,21.52,y0-.015,h,stone,6);
      floor(m,-10.76,10.76,z,v,h,k%2?ash:gray);
      m.tread(0,z+step/2,21.52,step,h);
    }
    for(const q of signs){
      const l=10.76*q,b=11.855*q;
      const line=(u,y,z)=>[u,y,z],topA=deck+.095,topB=.421,s=r+step*10;
      for(const t of [l,b])m.face(line(t,-.2,r),line(t,-.2,s),line(t,topB,s),line(t,topA,r),stone);
      m.face(line(l,topA,r),line(l,topB,s),line(b,topB,s),line(b,topA,r),silver);
      front(m,(l+b)/2,s,abs(l-b),-.09,topB,gray,6);
      m.rect((l+b)/2,(r+s)/2,abs(l-b),s-r,topA);
    }

    for(let j=0;j<3;j++){
      const t=deck+4.032*(j+1),y=t-4.032;
      if(j){
        m.box(0,17.72,w+.994,4.97,y-.224,y+.17,sill);
        balustrade(m,-12.01,12.01,20.15,y+.164,10);
        for(const s of signs)m.frame(s*12.01,17.711,-s*PI/2,()=>balustrade(m,-2.452,2.452,0,y+.164,2));
      }
      for(let i=0;i<6;i++){
        const u=(i-2.5)*4.245,rad=.405-.038*j;
        m.ring(u,f,rad,rad,y,rad*.847,rad*.847,t,snow,m.near?10:6,null,0,14);
        if(j===0)m.rect(u,f,rad*1.85,rad*1.85,t);
        if(m.near){
          m.ring(u,f,rad+.085,rad+.085,y,rad+.058,rad+.058,y+.232,silver,8,null);
          m.box(u,f,.884,.91,t-.4,t-.18,ash);
          if(j===2){
            m.box(u,f,1.29,1.27,t-.243,t-.144,silver);
            m.box(u,f,1.64,1.49,t-.133,t+.134,snow);
            for(const s of signs)beam(m,[u+s*.189,t-.38,f+.396],[u+s*.667,t+.09,f+.84],.189,silver);
          }
        }
      }
      for(let i=-2;i<=2;i++){
        const u=i*4.245;
        if(j||abs(i)>1)windows(m,u,b,4,1,y+.927,t-.833,i+j);
        else{
          front(m,u,b+.12,3.42,y+.002,y+3.13,snow,3);
          if(m.near){
            m.box(u,b+.168,3.672,.39,y+3.114,y+3.243,silver);
            for(const sign of signs){
              m.box(u+sign*1.689,b+.179,.096,.32,y+.018,y+3.114,bronze);
              m.box(u+sign*.134,b+.209,.045,.085,y+.895,y+1.395,bronze);
            }
          }
        }
      }
      front(m,0,19.87,w+1.2,t-.247,t+.043,snow,11);
    }
    m.box(0,16.21,w+1.94,8.48,13.78,14.19,silver);
    m.box(0,17.06,w+2.13,7.48,14.19,14.41,ice);
    m.box(0,19.97,4.085,.437,12.127,13.822,bronze);
    front(m,0,20.205,3.98,12.164,13.785,snow,7);
    tiles(m,0,13.45,29.85,17.82,14.734,2.89,true);
    if(!m.near)return;
    // The public notice hangs just to the right of the entrance.
    m.box(8.5,19.79,3.46,.16,2.152,4.9,bronze);
    front(m,8.5,19.889,3.28,2.251,4.795,snow,9);
    m.rect(8.5,19.79,3.46,.16,4.9);
    for(const s of signs){
      m.box(8.5+s*1.435,19.79,.129,.134,deck,2.17,bronze);
      m.disc(10.72*s,20.57,.445,deck,deck+.48,sill,9);
      m.ring(10.72*s,20.57,.289,.286,deck+.48,.453,.413,deck+1.165,jade,9,null);
      m.ring(10.72*s,20.57,.453,.413,deck+1.165,.063,.063,deck+1.907,0x417956,9);
      m.rect(10.72*s,20.57,.813,.813,deck+1.907);
    }
  });
}

// Low open fence between the path and the embankment. Leave breaks
// by the path from the west and opposite the main flight of steps.
function railing(m,l,r){
  const z=27.356,n=round((r-l)/2.33);
  const mid=(l+r)/2;
  m.box(mid,z,r-l,.216,-.045,.18,gray);
  m.rect(mid,z,r-l,.216,1.163);
  if(!m.near){
    front(m,mid,z,r-l,.833,.919,ice);
    for(let i=0;i<=n;i++)front(m,l+(r-l)*i/n,z,.16,.179,1.049,silver);
    return;
  }
  for(let i=0;i<=n;i++){
    const x=l+(r-l)*i/n;
    m.box(x,z,.156,.18,.17,1.021,ice);
    for(let j=0;j<4;j++){
      const p=i=>[x+(i%4<2?-.118:.118),1.018,z+(i===1||i===2?.113:-.113)];
      m.tri(p(j),p(j+1),[x,1.135,z],bronze);
    }
    if(!i)continue;
    const a=l+(r-l)*(i-1)/n,w=x-a;
    for(let k=0;k<7;k++){
      const u=a+w*(k+.5)/7;
      front(m,u,z,.1,.174,.934,snow);
      front(m,u,z,.216,.477,.625,0x406860);
    }
  }
  m.box(mid,z,r-l,.093,.828,.916,silver);
  m.box(mid,z,r-l,.086,.302,.368,ash);
}

function forecourt(m){
  floor(m,-57.46,57.44,6.8,27.66,.033,0xe1d9cf,8);
  railing(m,-54.35,-43.52);
  railing(m,-35.1,-11.71);
  railing(m,21.51,51.86);
  for(const [l,r] of [[-54.1,-9.48],[20.33,55.44]]){
    const mid=(l+r)/2;
    m.box(mid,22.28,r-l,1.864,-.08,.36,sill);
    m.rect(mid,22.28,r-l,1.864,.562);
    floor(m,l+.176,r-.176,21.52,23.04,.382,0x737d51);
    if(m.near){
      for(let u=l+1.1;u<=r-.9;u+=2.83){
        const z=22.327+.204*cos(u),h=.783+.176*sin(u*5.1);
        m.ring(u,z,.65,.56,.372,.527,.413,h,0x5c774a,6,0x718851);
      }
      for(let i=0;i<3;i++){
        const u=l+(r-l)*(.063+.435*i);
        m.disc(u,22.28,.085,.37,3.17,lead,7);
        m.disc(u,22.28,.172,.37,.89,gray,7);
        m.ring(u,22.28,.15,.15,3.12,.323,.323,3.36,snow,8,null,0,15);
        m.ring(u,22.28,.323,.323,3.36,.066,.066,3.771,snow,8,null,0,15);
      }
    }
  }
}

export function inpungwon(m){
  mass(m);
  entrance(m);
  forecourt(m);
}
