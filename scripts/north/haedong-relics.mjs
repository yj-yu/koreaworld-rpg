// Published wall lengths and bay counts determine the structural post
// spacing. Mapped eaves constrain the Riwon roof. The smaller Myonggan
// courts use relative bearings from the temple description and photographs.
import { DEG, PI, TAU, sin, cos, abs, min, max, round, mix, tint, TEX } from './model-kit.mjs';
import { templeCraft as craft } from './temples.mjs';

const signs=[-1,1], ash=0xcabfa9, stone=0xaba090, red=0x733324, oak=0x5c3728;
const lime=0xe5d9c1, pine=0x435b50, tea=0x72816b, nut=0x56392d, umber=0x432c22;
const at=(m,x,z,a,draw)=>m.frame(x,z,a*DEG,draw);
const up=([x,y,z],h)=>[x,y+h,z];
const bays=(w,n)=>Array.from({length:n+1},(_,k)=>w*(k/n-.5));
const crop=(x,y,w,h)=>{
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
};
const calligraphy=[crop(3,3,122,35),crop(131,3,122,35)];
const screens=[3,63,123].map(x=>crop(x,42,56,91));
const apron=crop(189,42,64,31),lotus=crop(189,77,64,56),scroll=crop(3,137,122,23);
const ends=crop(131,137,122,23),lacquer=crop(3,164,122,20),wood=crop(131,164,122,20);
const rubble=crop(3,188,122,65),blocks=crop(131,188,122,65);
function panel(m,x,z,w,y,h,art,c=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,TEX.tower,art);
}

// Walkable retaining walls and landings follow the steps independently
// of the hillside mesh. The narrow nosing is set below each tread.
function bench(m,x,z,w,d,b,t,rough=true){
  m.tread(x,z,w,d,t);
  if(!m.near)return m.box(x,z,w,d,b,t,rough?stone:ash);
  const p=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,c])=>[x+a*w/2,t,z+c*d/2]);
  for(let k=0;k<4;k++){
    const n=max(1,round((k%2?d:w)/(rough?4.2:5.5)));
    const q=p[(k+1)%4];
    for(let j=0;j<n;j++){
      const a=mix(p[k],q,j/n),e=mix(p[k],q,(j+1)/n);
      m.face(up(a,b-t),up(e,b-t),e,a,j%2?0xfffaf4:0xf7f3ed,TEX.tower,rough?rubble:blocks);
    }
  }
  if(!rough)m.wall(p[0],p[1],p[3],p[2],ash,TEX.paving,w/1.4,d/1.2);
  else m.face(...p,0xb6a68b);
  for(const s of signs)m.box(x,z+s*d/2,w+.12,.125,t-.13,t-.018,tint(ash,.96));
}
function flight(m,x,z,w,n,run,b,t,timber=false){
  const l=x-w/2,r=x+w/2,c=timber?0x986745:ash,shade=timber?oak:stone;
  if(!m.near){
    m.face([l,b,z+run*n],[r,b,z+run*n],[r,t,z],[l,t,z],c);
    for(const a of [l,r])m.tri([a,b,z+run*n],[a,t,z],[a,b,z],shade);
    return;
  }
  const rise=(t-b)/n;
  for(let i=0;i<n;i++){
    const a=z+i*run,e=a+run,h=t-i*rise;
    const p=[[l,h,e],[r,h,e],[r,h,a],[l,h,a]];
    m.face(...p,tint(c,1-.025*(i%3)));
    m.face(up(p[0],-rise),up(p[1],-rise),p[1],p[0],shade,TEX.tower,timber?wood:blocks);
    for(const q of [l,r])m.face([q,b-.08,a],[q,b-.08,e],[q,h,e],[q,h,a],shade);
    m.tread(x,(e+a)/2,w,run,h);
    if(timber||i%2===1)m.box(x,e,w+.034,.057,h-.083,h-.035,timber?0xb58159:0xb5ab99);
  }
  if(timber)for(const a of [l,r])m.beam([a,t+.14,z-.05],[a,b+.08,z+run*n+.17],.135,oak);
}

// The soffit extends the undecorated tile roof in templeCraft. Match the
// same six edges front and back, four on each hip, down to the raised ends.
function roof(m,w,d,y,h,color,full=false,gable=false) {
  craft.roof(m,w,d,y,h,{color,gable});
  if(!m.near){
    // The reduced roof has four spans per edge. Join the raised corners
    // to the tie beams so the skyline cannot show between roof and hall.
    for(const a of [0,90,180,-90])at(m,0,0,a,()=>{
      const side=abs(a)===90,W=(side?d:w)/2,D=(side?w:d)/2;
      const p=q=>[q*W,y+.22*h*q**4,D];
      const q=u=>[u*W*.67,y-.86,D*.67];
      for(let i=-2;i<2;i++)m.face(q(i/2),q((i+1)/2),p((i+1)/2),p(i/2),oak);
    });
    const x=w*.335,z=d*.335,t=y-.86;
    m.face([-x,t,z],[x,t,z],[x,t,-z],[-x,t,-z],umber);
    return;
  }
  const slab=min(.27,h*.1);
  function under(width,depth,n) {
    const point=q=>[q*width/2,y+.22*h*q**4-slab,depth/2];
    const inner=([x,,z])=>[x*.65,y-.85,z*.65];
    for(let i=0;i<n;i++){
      const a=point(2*i/n-1),b=point(2*(i+1)/n-1),c=up(a,-.19),e=up(b,-.19);
      const u=inner(a),v=inner(b);
      m.face(c,e,b,a,0xf6ebd1,TEX.tower,ends);
      m.face(u,v,e,c,0x856043);
      for(let j=0;j<(full?6:3);j++){
        const k=(j+.16)/(full?6:3),l=(j+.71)/(full?6:3);
        m.face(up(mix(u,v,k),-.04),up(mix(u,v,l),-.04),
          up(mix(c,e,l),-.033),up(mix(c,e,k),-.033),j%2?0x67412e:oak);
      }
    }
  }
  for(const a of [0,180])at(m,0,0,a,()=>{
    under(w,d,6);
    if(!gable)at(m,0,0,90,()=>under(d,w,4));
    const x=w/2-(gable?0:min(w*.245,d*.25)),t=y+1.107*h;
    m.box(x,0,.25,.32,t-.09,t+.24,0x4c453e);
    m.beam([x-.19,t+.1,0],[x+.17,t+.36,0],.16,0x777369);
    for(const s of signs){
      const c=y+.22*h;
      m.disc(s*w/2,d/2,.105,c-.11,c+.18,0x544f48,6);
      m.beam([s*w/2,c+.05,d/2],[s*(w/2+.12),c+.25,d/2+.13],.126,0x817d71);
    }
    if(full)at(m,0,0,-90,()=>{
      const start=gable?0:.49;
      const peak=v=>y+h*(v*(.58+.42*v)+.22-.113*v);
      const low=peak(start)-(gable?h*.48:.07);
      for(let i=-4;i<=4;i++){
        const u=i*d*(1-start)/10;
        m.box(u,x+.093,i?.085:.15,.069,low-.02,peak(1-abs(2*u/d))-.073,red);
      }
    });
  });
}

// Draw the projecting ends as separate laminations. Open sides between
// the arms let the white infill at Ssanggye show through underneath.
function cluster(m,x,z,y,n,height,green,front) {
  const step=height/n,reach=n===9?1.23:n===5?1.04:.65;
  const c=green?pine:nut;
  for(let i=0;i<n;i++){
    const h=y+step*i,d=reach*(i+1)/n;
    const width=.34+.56*(i+1)/n;
    const a=[x-.12,h,z+d],b=[x+.12,h,z+d];
    const tone=tint(c,i%2?.76:1.04);
    for(const p of [a,b])m.face([p[0],h,z-.08],p,up(p,step),[p[0],h+step,z-.08],tone);
    m.face(a,b,up(b,step),up(a,step),green?tea:0x8d6446);
    if(i%2===0){
      const r=width/2;
      m.face([x-r,h,z+d-.18],[x+r,h,z+d-.18],[x+r,h,z+d+.035],[x-r,h,z+d+.035],tone);
      if(front)panel(m,x,z+d+.035,width,h,step,green?scroll:wood);
      else m.face([x-r,h,z+d+.035],[x+r,h,z+d+.035],
        [x+r,h+step,z+d+.035],[x-r,h+step,z+d+.035],green?tea:0x76543c);
    }
  }
}
function post(m,x,z,b,t,r,color,corner){
  const thick=r*(corner?1.14:1);
  if(!m.near)return m.box(x,z,thick*1.8,thick*1.8,b,t,color);
  m.ring(x,z,thick+.071,thick+.071,b-.034,thick+.044,thick+.044,b+.173,stone,8,ash);
  // Corner posts thicken slightly towards their stone shoes.
  m.ring(x,z,thick,thick,b+.13,thick*.82,thick*.82,t+(corner?.07:0),color,8);
  m.disc(x,z,thick+.018,t-.158,t+.008,tint(color,.73),8);
}
function board(m,y,z,index) {
  const w=index?2.69:2.14;
  const a=[-w/2,y,z],b=[w/2,y,z],c=[w/2,y+.774,z+.252],d=[-w/2,y+.774,z+.252];
  m.face(a,b,c,d,0xffffff,TEX.tower,calligraphy[index]);
  if(!m.near)return;
  for(const p of [a,b])m.beam([p[0],y-.047,z-.046],[p[0],y+.815,z+.222],.092,umber);
  m.beam([a[0],y-.044,z],[b[0],y-.044,z],.089,oak);
  m.beam([a[0],c[1]+.04,c[2]],[b[0],c[1]+.04,c[2]],.09,oak);
  for(const s of signs)m.beam([s*w*.39,c[1],c[2]-.06],[s*w*.39,c[1]+.49,z-.12],.042,umber);
}

// Carved corner heads at the main hall in Riwon. A projecting snout,
// two horns and swept brows are legible from the foot of the stairs.
function carving(m,x,z,y,a) {
  at(m,x,z,a,()=>{
    m.beam([0,y-.42,-.55],[0,y,0],.34,oak,6);
    m.box(0,0,.37,.53,y-.14,y+.17,0x79523a);
    m.box(0,.28,.325,.41,y-.13,y+.04,0xa07650);
    m.box(0,.28,.27,.38,y-.234,y-.17,0x865532);
    for(const s of signs){
      m.beam([s*.1,y+.08,.06],[s*.23,y+.32,-.28],.085,0x9b7852);
      m.beam([s*.13,y+.075,.25],[s*.29,y+.13,-.09],.083,0xa57e51);
      m.disc(s*.17,.163,.054,y-.035,y+.048,0x302720,6);
      m.beam([s*.113,y-.1,.39],[s*.092,y-.199,.344],.048,0xc5af82);
      m.beam([s*.12,y-.11,.21],[s*.31,y-.28,.031],.053,0x785235);
    }
  });
}
function doors(m,x,z,w,b,h,kind,n,recess=false) {
  const d=w/n,jamb=kind===0?0x687764:nut;
  // The recessed entrance reads dark from outside even without a backing
  // terrain tile. It is part of the closed collision body of the hall.
  if(!m.near)return panel(m,x,z+.03,w,b,h,screens[kind],recess?0x7d706c:0xede8db);
  if(recess){
    m.box(x,z-.686,w+.18,.14,b-.06,b+h+.13,0x241f1c);
    m.box(x,z-.273,w,.7,b-.08,b+.031,0x503729);
    m.box(x,z-.273,w,.7,b+h-.076,b+h+.063,0x39281f);
    for(const sign of signs){
      const u=x+sign*d*1.5;
      m.box(u,z-.314,d+.009,.688,b,b+h,0x463128);
      // Fold the inner leaves into the reveals. The dark wall and lintel
      // give a shallow sight line without implying a traversable interior.
      at(m,x+sign*(d-.075),z-.299,sign*90,()=>{
        panel(m,0,0,.614,b+.052,h-.113,screens[1],0x84664e);
        m.box(0,.021,.628,.047,b+.119,b+.205,0x67462f);
      });
    }
    for(let j=-2;j<=2;j++)m.box(x+j*.327,z-.604,.047,.055,b+.092,b+h-.097,0x302620);
  }else m.box(x,z-.06,w,.143,b,b+h,jamb);
  for(let j=0;j<n;j++){
    if(recess&&j>0&&j<n-1)continue;
    const q=x+(j+.5)*d-w/2;
    panel(m,q,z+.042,d,b+.046,h-.092,screens[kind],recess?0xfffaf2:0xece5d8);
    if(j){
      m.box(q-d/2,z+.072,.068,.172,b+.033,b+h-.023,jamb);
    }
    if(kind!==2){
      const u=q+.363*d,v=b+h*.37;
      m.beam([u-.043,v,z+.084],[u,v-.081,z+.105],.03,umber);
      m.beam([u+.043,v,z+.084],[u,v-.081,z+.105],.03,umber);
    }
  }
  for(const s of signs)m.box(x+s*w/2,z+.092,.081,.228,b,b+h+.078,jamb);
  m.box(x,z+.079,w+.14,.197,b+h-.03,b+h+.125,jamb);
  m.box(x,z+.079,w+.14,.208,b-.059,b+.04,oak);
}

function mainHall(m,b,riwon) {
  const xs=riwon?[-7.475,-4.905,-1.68,1.68,4.905,7.475]:bays(11.25,3);
  const zs=riwon?[-4.25,-1.68,1.68,4.25]:bays(7.48,2);
  const w=-2*xs[0],d=-2*zs[0],c=riwon?0x52362a:red;
  const tie=b+(riwon?3.31:2.87),arms=tie+.405,cap=arms+(riwon?1.35:1.03);
  const eave=cap+.81;
  m.rect(0,0,w+.4,d+.4,eave);
  if(riwon&&m.near){
    m.box(0,-.358,w-.13,d-.846,b-.015,cap+.04,0xd1c5ae);
    for(const s of signs)m.box(s*(w/4+.409),d/2-.542,w/2-1.064,.919,b-.06,tie,0xd1c5ae);
  }else m.box(0,0,w-.13,d-.13,b-.015,cap+.04,riwon?0xd1c5ae:lime);
  m.box(0,0,w+.24,d+.24,tie-.052,tie+.195,c);
  m.box(0,0,w+.53,d+.53,tie+.165,arms,riwon?0x604433:pine);
  m.box(0,0,w+.88,d+.88,cap-.16,cap+.138,riwon?nut:pine);
  for(const a of [0,90,180,-90])at(m,0,0,a,()=>{
    const side=abs(a)===90,front=!a,back=a===180;
    const grid=side?zs:xs,z=(side?w:d)/2;
    const n=grid.length-1;
    // Riwon has 16 post brackets and 26 intercolumn brackets. The
    // documented density diminishes from the entrance to the back.
    const counts=riwon?(side?[1,2,1]:back?[1,1,1,1,1]:[2,3,3,3,2]):null;
    for(let j=0;j<n;j++){
      const l=grid[j],r=grid[j+1],q=(l+r)/2,span=r-l;
      const corner=j===0;
      post(m,l,z,b,tie+.035,riwon?.24:.204,c,corner);
      if(m.near&&front&&riwon){
        for(const u of j===n-1?[l,r]:[l]){
          const depth=abs(u)>7?.293:.25;
          panel(m,u,z+depth,.075,b+.67,tie-b-1.24,wood,0xd2c8bc);
        }
      }
      if(front||!back&&j===Math.floor(n/2)){
        const center=front&&j===Math.floor(n/2);
        const count=!riwon?4:center?4:j===0||j===n-1?2:3;
        doors(m,q,z,span-.495,b+.092,tie-b-.228,riwon?1:0,count,riwon&&center);
      } else if(m.near){
        m.box(q,z,span-.07,.174,b+.147,b+.296,c);
        for(const sign of signs)m.box(q+sign*span*.347,z-.01,.057,.106,b+.28,tie,c);
      }
      if(!m.near){
        panel(m,q,z+.124,span,arms,cap-arms,riwon?wood:scroll,riwon?0x887567:0x8b9d8b);
        continue;
      }
      panel(m,q,z+.297,span,tie+.216,.147,riwon?wood:scroll,0xeadfce);
      panel(m,q,z+.475,span,cap-.12,.17,riwon?wood:scroll);
      const extra=riwon?counts[j]:2;
      for(let i=0;i<=extra;i++){
        const u=l+i*span/(extra+1);
        if(j===0&&i===0)at(m,u,z,45,()=>cluster(m,0,.125,arms-.034,riwon?9:5,cap-arms+.034,!riwon,!back));
        else cluster(m,u,z+.123,arms-.034,riwon?9:5,cap-arms+.034,!riwon,front);
        if(!riwon){
          const y=arms+.173;
          const f=z+.186;
          m.tri([u-.403,y,f],[u+.403,y,f],[u,y+.632,f],pine);
          panel(m,u,f+.034,.312,y+.021,.317,lotus);
        }
      }
      m.box(q,z-.061,span-.211,.285,arms-.024,cap-.035,riwon?0x4e392d:0xcbbfa5);
      panel(m,q,z+.107,span-.14,arms+.028,.147,riwon?wood:scroll);
      panel(m,q,z+.132,span-.064,cap-.421,.213,riwon?wood:scroll,0xc5c3b3);
    }
  });
  board(m,arms+.047,d/2+(riwon?1.54:1.22),riwon?1:0);
  if(m.near){
    if(riwon)for(const s of signs)carving(m,s*(w/2+.63),d/2+.95,cap-.285,-s*37);
    else for(const z of [-3.1,0,3.1]){
      const a=[-w/2-.073,b+2.7,z],q=[-w/2-3.16,b-.49,z-.26];
      m.beam(a,q,.174,0x785033);
      m.block([[a[0],z+.11],[a[0],z-.11],[q[0],q[2]-.11],[q[0],q[2]+.11]],a[1]);
    }
  }
  roof(m,riwon?20.3:15.89,riwon?14.09:11.89,eave,riwon?3.74:3.14,riwon?0x747270:0x67645c,true);
}

// A low white dormitory at the east, a small rear shrine and the gabled
// Myeongbujeon share a frame, but not the roof, facade rhythm or joinery.
function annex(m,w,d,n,b,kind) {
  const gable=kind==='gabled',house=kind==='house';
  const z=d/2,y=b+(gable?.51:.36),grid=bays(w,n);
  const tie=y+(gable?2.84:house?2.49:2.11),eave=tie+(gable?1.47:1.17);
  const side=gable?1.18:1.42;
  bench(m,0,0,w+2.25,d+2.41,b-.23,y,false);
  flight(m,0,z+1.205,2.36,gable?3:2,.39,b,y);
  m.rect(0,0,w+.31,d+.31,eave);
  m.box(0,0,w-.1,d-.1,y-.06,eave-.54,lime);
  m.box(0,0,w+.244,d+.244,tie-.065,tie+.17,house?oak:red);
  m.box(0,0,w+.423,d+.423,eave-.75,eave-.47,house?oak:pine);
  for(const a of [0,180])at(m,0,0,a,()=>{
    for(const u of grid){
      if(house||!m.near)m.box(u,z,.224,.224,y,tie,oak);
      else post(m,u,z,y,tie,.152,red,abs(u)===w/2);
      if(m.near&&!house)cluster(m,u,z+.108,tie+.16,gable&&!a?3:1,eave-tie-.84,true,true);
    }
    for(let i=0;i<n;i++){
      const x=(grid[i]+grid[i+1])/2,p=w/n;
      if(!a){
        const window=house&&i!==2;
        if(!window||i%2)doors(m,x,z,p*(window?.63:.79),y+(window?.81:.098),
          tie-y-(window?1.02:.25),house?2:0,window?2:3);
      }
      if(!m.near)continue;
      if(!house){
        panel(m,x,z+.163,p,tie-.028,.176,scroll);
        if(gable&&!a)for(const s of signs){
          const u=x+s*p/6;
          panel(m,u,z+.123,.59,tie+.17,.504,lotus);
          m.beam([u-.27,tie+.55,z+.14],[u,tie+.18,z+.046],.075,tea);
          m.beam([u+.27,tie+.55,z+.14],[u,tie+.18,z+.046],.075,tea);
        }
      }
      if(a&&gable)for(const s of signs)m.box(x+s*p*.397,z-.016,.053,.137,y+.035,tie,red);
    }
    m.box(w/2,0,.23,.23,y,tie,house?oak:red);
    m.box(w/2,0,.148,d,y+.04,y+.175,oak);
    if(m.near)at(m,0,0,-90,()=>{
      if(!gable)doors(m,0,w/2,1.1,y+.84,1.39,2,2);
      else {
        for(const s of signs)m.box(s*d*.25,w/2,.083,.14,y+.091,tie,red);
        panel(m,0,w/2+.16,d,tie-.034,.162,scroll);
      }
    });
  });
  roof(m,w+side*2,d+3.18,eave,gable?2.72:house?2.15:1.63,0x69645a,gable,gable);
}

function baluster(m,l,r,z,y) {
  const c=(l+r)/2,w=r-l;
  m.rect(c,z,w,.169,y+.94);
  m.box(c,z,w,.13,y+.06,y+.183,oak);
  m.box(c,z+.086,w+.051,.124,y+.786,y+.891,0x65402a);
  if(!m.near)return;
  const n=max(2,round(w/1.03));
  for(let i=0;i<=n;i++){
    const q=l+i*w/n;
    m.box(q,z,.106,.168,y+.085,y+.486,red);
    m.beam([q,y+.45,z-.023],[q,y+.82,z+.11],.103,oak);
    if(i===n)continue;
    const x=q+w/(2*n),d=w/n-.074;
    m.box(x,z,d,.1,y+.132,y+.396,0x6f4733);
    for(const a of [0,180])at(m,x,z,a,()=>panel(m,0,.077,d,.176+y,.21,apron));
  }
}
function pavilion(m) {
  const w=9.48,d=5.82,b=1.26,z=d/2,tie=b+2.43;
  m.tread(0,0,w+.39,d+.39,b);
  m.box(0,0,w+.39,d+.39,b-.266,b,oak,0,1,1,0x95653f);
  if(m.near){
    // Square floor frames filled with shorter planks, visible from inside.
    for(let j=0;j<6;j++)for(let i=0;i<9;i++){
      const x=(i-4)*1.029,q=(j-2.5)*.925;
      m.face([x-.493,b+.025,q+.441],[x+.493,b+.025,q+.441],
        [x+.493,b+.025,q-.441],[x-.493,b+.025,q-.441],j%2?0xe5d4ba:0xfaf3de,TEX.tower,wood);
    }
    // Split logs occupy the low bay beneath the open lookout.
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
      const x=-4.33+i*.354+(j%2)*.125,y=.181+.294*j;
      const v=z-.26+(i*13+j*7)%5*.077;
      m.beam([x,y,v-1.25],[x,y,v],.28,0x5c4531,6);
      const p=k=>[x+.15*cos(k*PI/3),y+.15*sin(k*PI/3),v+.012];
      for(let k=0;k<6;k++)m.tri(p(k),p(k+1),[x,y,v+.036],(i+j)%2?0xbd9769:0xc8a67a);
    }
  }
  for(const a of [0,90,180,-90])at(m,0,0,a,()=>{
    const side=abs(a)===90,n=side?2:3,W=side?d:w,Z=side?w/2:z,grid=bays(W,n);
    for(let i=0;i<n;i++){
      const q=grid[i];
      m.box(q,Z,.265,.265,.004,b-.12,0x69402c);
      m.box(q,Z,.44,.44,-.17,.167,stone);
      m.rect(q,Z,.315,.315,tie);
      post(m,q,Z,b,tie,.141,red,i===0);
      if(m.near)cluster(m,q,Z+.127,tie+.139,1,.25,true,true);
    }
    m.box(0,Z,W+.162,.26,tie-(side?.097:.065),tie+(side?.201:.168),oak);
    if(m.near)for(let i=0;i<n;i++){
      const u=(grid[i]+grid[i+1])/2;
      panel(m,u,Z+.159,W/n,tie-.052,.2,scroll);
      panel(m,u,Z+.25,W/n,b-.236,.163,lacquer);
    }
    if(!a)for(const s of signs)baluster(m,s<0?-W/2+.043:1.32,s<0?-1.32:W/2-.043,Z,b);
    else baluster(m,-W/2+.06,W/2-.06,Z,b);
  });
  flight(m,0,z+.195,2.44,7,.363,0,b,true);
  m.box(0,0,w+.44,d+.44,tie+.363,tie+.631,pine);
  if(m.near){
    for(const q of bays(w,3))m.box(q,0,.174,d+.4,tie+.031,tie+.408,oak);
    for(const q of bays(d,4))m.box(0,q,w+.16,.172,tie+.111,tie+.431,0x725038);
  }
  roof(m,13.52,9.69,tie+1.188,2.451,0x625f57,true);
}

// Stone reliquary. The rounded middle base and three tapering canopies
// follow the surviving front photograph. Absolute scale is approximate.
function reliquary(m) {
  const granite=0xd0c7b9,grey=0xbab5af,shadow=0x918c82;
  const n=m.near?12:8;
  m.rect(0,0,1.54,1.54,4.89);
  m.box(0,0,1.55,1.55,-.14,.143,stone);
  function lathe(lines,side=n) {
    for(let k=1;k<lines.length;k++){
      const [y,r]=lines[k-1],[t,u,c=granite]=lines[k];
      m.ring(0,0,r,r,y,u,u,t,c,side,null,PI/side);
    }
  }
  lathe([[.143,.68],[.241,.65,grey],[.303,.49],[.59,.48,grey],
    [.64,.696,shadow],[.79,.712,granite],[.841,.47,grey],
    [.911,.423,shadow],[1.016,.514,grey],[1.179,.554,granite],
    [1.31,.494],[1.395,.361,grey],[1.462,.52,shadow],[1.526,.617,grey],
    [1.683,.615],[1.765,.425,granite],[2.124,.422,grey]]);
  const tiers=[[2.124,.884,2.918],[2.918,.746,3.574],[3.574,.602,4.062]];
  for(const [b,r,t]of tiers){
    const next=r*.363;
    const edge=(i,v)=>{
      const a=PI*i/8,s=(i%2)*.055;
      const d=r*(1-v)*(1-s);
      const h=b+r*(.208+.35*v+.62*v*v-s*(1-v));
      return [d*cos(a),h,d*sin(a)];
    };
    const q=m.near?1:2;
    for(let i=0;i<16;i+=q){
      const a=edge(i,0),e=edge(i+q,0);
      const u=up(a,-r*.183),v=up(e,-r*.183);
      m.face(u,v,e,a,grey);
      m.tri(u,v,[0,b-.04,0],shadow);
      const l=edge(i,.63),o=edge(i+q,.63);
      if(m.near){
        const c=edge(i,.363),d=edge(i+q,.363);
        m.face(a,e,d,c,granite);
        m.face(c,d,o,l,0xc6bdae);
        if(!(i%2)){
          m.beam(a,c,.05,0xe0d6c6);
          m.beam(c,l,.05,0xd6cdbb);
        }
      }else m.face(a,e,o,l,granite);
    }
    m.ring(0,0,next+.03,next+.03,b+r*.607,next,next,t+.018,grey,8,granite,PI/8);
  }
  lathe([[4.03,.249],[4.122,.245,granite],[4.368,.176,grey],[4.409,.211],[4.491,.197],
    [4.531,.127,shadow],[4.572,.169,grey],[4.682,.155],[4.735,.087,grey],[4.774,.108],[4.917,.019]],8);
  if(m.near)for(let i=0;i<12;i++)at(m,0,0,i*30,()=>{
    const a=[0,1.17,.565],t=[0,1.347,.467],b=[0,.994,.513];
    for(const s of signs){
      const u=[s*.093,1.157,.541];
      m.tri(a,t,u,0xe1dace);
      m.tri(a,b,u,0xbfb9b0);
    }
  });
}

function grove(m,x,z,b,h,angle) {
  m.rect(x,z,.48,.48,b+h*.67);
  const a=angle*DEG;
  const p=[x,b-.36,z],q=[x+.044*h*cos(a),b+.68*h,z+.044*h*sin(a)];
  m.beam(p,q,h*.045,0x674b39,m.near?6:4);
  for(let j=0;j<(m.near?5:1);j++){
    const u=a+2.38*j,d=j?.195*h:0;
    const x0=q[0]+d*cos(u),z0=q[2]+d*sin(u),y0=b+(j?.38+.038*j:.56)*h;
    const height=(j?.381:.455)*h,r=(m.near?.217:.326)*h;
    if(j)m.beam(mix(p,q,.4+.087*j),[x0,y0+height*.46,z0],.146,0x604234);
    m.foliage(()=>{
      const edge=i=>[x0+r*cos(i*PI/3+u),y0+height*(.36+.092*(i%2)),z0+r*sin(i*PI/3+u)];
      const c=[0x577441,0x617940,0x526c43][j%3];
      for(let i=0;i<6;i++){
        const l=edge(i),e=edge(i+1);
        m.tri(l,e,[x0,y0,z0],tint(c,.78));
        m.tri(e,l,[x0+r*.19,y0+height,z0],tint(c,1+.042*(i%3)));
      }
    });
  }
}
function groveEdge(m,x,z,b,count,angle) {
  if(!m.near)return;
  at(m,x,z,angle,()=>{
    const length=count*1.15;
    m.rect(0,0,length,1.29,b+.638);
    for(let i=0;i<count;i++){
      const u=1.15*i-(length-1.15)/2,q=.187*cos(i*4.14),r=.627+.14*sin(i*5.127);
      const c=[0x948679,0x928577,0x827363,0x756858][i%4];
      m.ring(u,q,r+.16,r,b-.12,r*.712,r*.524,b+r*(.645+.19*cos(i*2.27)),c,6,tint(c,1.16),i);
      const x=u+.16,z=q-.419;
      m.ring(x,z,r*.598,r*.516,b-.073,r*.314,r*.239,b+r*.496,0xa89c86,6,0xc8b8a4,i+1);
    }
  });
}
function path(m,x,z,w,d,y=0) {
  if(!m.near)return;
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.face([l,y+.036,b],[r,y+.036,b],[r,y+.036,a],[l,y+.036,a],0xb4a48a);
  const n=round(d/.918);
  for(let i=0;i<n;i++) {
    const u=a+(i+.5)*d/n;
    const p=l+(.122+.067*cos(i)),q=r-(.08+.093*sin(i)),e=.408;
    m.face([p,y+.053,u+e],[q,y+.053,u+e-.058],
      [q-.074,y+.053,u-e],[p+.11,y+.053,u-e+.048],i%2?0xc5b8a1:0xbfb198);
  }
}

// Small, irregular islands of grass soften the transition to the wooded
// slopes. Only the deciduous shrub crowns go into the seasonal range.
function bank(m,x,z,b,w,d,a) {
  if(!m.near)return;
  at(m,x,z,a,()=>{
    const n=13,seed=.43*x+.71*z;
    const edge=i=>{
      const q=TAU*(i%n)/n,f=.456+.068*cos(i%n*3.6+seed);
      return [w*f*cos(q),b+.031,d*f*sin(q)];
    };
    for(let i=0;i<n;i++){
      const p=edge(i),q=edge(i+1);
      const inner=([u,,v])=>[u*.72,b+.052,v*.72];
      m.face(p,q,inner(q),inner(p),0x9a925f);
      m.tri(inner(p),inner(q),[0,b+.072,0],i%2?0x797e4b:0x7f8451);
      const [u,,v]=inner(p);
      for(let j=0;j<3;j++){
        const t=seed+j*2.4+i;
        m.tri([u-.07,b+.037,v],[u+.07,b+.037,v+.063],
          [u+.212*cos(t),b+.254+j*.046,v+.125*sin(t)],j===1?0xb0a666:0x788444);
      }
    }
    if(d<3.5)return;
    for(let j=0;j<3;j++){
      const u=w*.27*cos(seed+j*2.29),v=d*.285*sin(seed+j*2.29),r=.66+.14*cos(seed+j);
      m.beam([u,b+.016,v],[u+.075,b+r*.6,v+.039],.073,0x694731);
      m.foliage(()=>{
        const point=i=>[u+r*cos(i*PI/3),b+r*(.42+(i%2)*.091),v+r*.82*sin(i*PI/3)];
        for(let i=0;i<6;i++){
          const p=point(i),q=point(i+1);
          m.tri(p,q,[u,b+.033,v],0x485939);
          m.tri(q,p,[u+.068,b+r*.955,v-.061],i%2?0x60713c:0x586d38);
        }
      });
    }
  });
}

export function myongganSsanggye(m) {
  bench(m,0,-6.2,23.9,30.8,-.36,2.16);
  flight(m,0,9.2,2.54,12,.41,0,2.16);
  bench(m,0,0,15.15,11.24,2.135,2.7,false);
  flight(m,0,5.62,2.49,3,.36,2.16,2.7);
  mainHall(m,2.7,false);
  if(m.near){
    // A shallow timber perimeter walk skirts all four main-hall walls.
    for(const a of [0,90,180,-90])at(m,0,0,a,()=>{
      const side=abs(a)===90,w=side?7.48:13.24,z=(side?11.25:7.48)/2;
      const y=2.765;
      const grid=bays(w,side?12:19);
      for(let i=1;i<grid.length;i++){
        const l=grid[i-1]+.009,r=grid[i]-.009;
        m.face([l,y,z+1],[r,y,z+1],[r,y,z-.011],[l,y,z-.011],
          i%2?0xc1aa98:0xd9c1aa,TEX.tower,wood);
      }
      m.box(0,z+.968,w,.091,y-.092,y-.019,oak);
    });
  }
  at(m,4.64,-14.05,-3,()=>annex(m,5.54,3.47,1,2.16,'shrine'));
  at(m,17.52,11.14,90,()=>annex(m,13.66,5.7,5,0,'house'));
  at(m,0,22.7,0,()=>pavilion(m));
  path(m,0,31.56,2.33,6.4);
  path(m,0,16.59,2.6,4.86);
  path(m,0,7.97,2.44,2.48,2.16);
  for(const x of [-6.7,6.7])groveEdge(m,x,x>0?9.38:9.81,0,x>0?6:8,0);
  groveEdge(m,-14.68,10.4,0,6,-36);
  groveEdge(m,13.87,22.27,0,7,11);
  for(const [x,z,h,a]of [[-17.4,5.1,10.1,18],[-18.54,19.58,7.46,36],
    [17.62,-5.65,9.1,75],[13.9,26.3,6.1,95],[7.99,31.7,5.8,54]]){
    craft.gardenPine(m,x,z,0,h,a);
  }
  bank(m,-17.42,3.68,0,9,10.8,-5);
  bank(m,-18.1,18.5,0,7,5.1,28);
  bank(m,13.91,27.04,0,7.15,6.14,8);
  bank(m,17.3,-7.14,0,8.47,9.34,21);
  bank(m,-5.8,-14.31,2.16,7.9,7.3,18);
  for(const x of [-6.85,6.85])bank(m,x,9.81,0,6.54,1.7,2);
  grove(m,-15.74,-9.22,0,9.7,72);
  grove(m,-5.85,-14.31,2.16,7.36,13);
  grove(m,13.44,-14.38,0,7.7,114);
  grove(m,18.67,22.05,0,7.1,77);
}

export function riwonJonggwang(m) {
  bench(m,0,0,22.77,18.3,-.28,1.1);
  flight(m,0,9.15,2.04,6,.41,0,1.1);
  bench(m,0,0,18.39,11.66,1.06,2.2,false);
  flight(m,0,5.83,2.04,6,.41,1.1,2.2);
  mainHall(m,2.2,true);
  // The second measured outline runs across the valley rather than
  // parallel with the main hall. Its own level follows the higher slope.
  at(m,-46.54,8.65,-77.9,()=>annex(m,11.1,6.95,3,3.06,'gabled'));
  at(m,9.2,15.8,12,()=>reliquary(m));
  path(m,0,17.86,2.21,12.42);
  at(m,5.15,15.8,-90,()=>path(m,0,0,1.72,5.84));
  for(const x of [-7,7])groveEdge(m,x,9.69,0,7,0);
  groveEdge(m,13.82,16.29,0,6,79);
  groveEdge(m,-39.23,2.43,3.06,4,10);
  for(const [x,z,b,h,a]of [[14.61,6.1,0,10.17,126],[16.99,18.16,0,7.21,18],
    [6.35,-14.53,0,10.85,72],[-12.02,-11.09,0,9.17,21],
    [-13.3,22.35,0,6.27,163],[-48.17,-3.76,3.06,9.21,135],
    [-38.64,17.21,3.06,6.9,83]])craft.gardenPine(m,x,z,b,h,a);
  bank(m,14.69,5.31,0,7.5,8.6,7);
  bank(m,16.41,16.21,0,7.76,9.24,7);
  bank(m,-13.34,3.6,0,6.1,10.42,15);
  bank(m,-11.21,20.23,0,6.24,4.43,18);
  bank(m,-38.33,17.27,3.06,7,5.81,21);
  bank(m,-47,-3.11,3.06,7.34,6.3,12);
  for(const x of [-6.9,6.9])bank(m,x,9.83,0,6.9,2.14,1);
  grove(m,13.9,-8.49,0,10.28,32);
  grove(m,-4.48,-14.22,0,10.34,73);
  grove(m,-14.19,4.71,0,6.51,39);
  grove(m,-54.73,12.64,3.06,9.13,85);
  grove(m,-46.3,20.6,3.06,7.17,98);
}
