// Ten gabled homes behind Jeungak Market, w1084120858..67. Work on
// the measured walls. Households, openings and roofs are inferred from
// rural Nampo photographs. Use the ordinary KP profile everywhere else.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {min,max,abs,round,hypot,fround,ceil,PI,cos,sin}=Math;
const rgb=n=>[n>>16,n>>8&255,n&255].map(u=>(u/255)**2.2);
const tint=(c,r)=>c.map(t=>min(t*r,1));
const chalk=rgb(0xefece0),white=rgb(0xf5f3ed),wash=rgb(0xe8e5dc),ivory=rgb(0xeee6d5);
const putty=rgb(0xc8bdab),pearl=rgb(0xc9c7b9),ash=rgb(0x8f8a7d),soot=rgb(0x423f38);
const dust=rgb(0x9c8974),slab=rgb(0x999688),clay=rgb(0xa4553e),brick=rgb(0x823d2e);
const fir=rgb(0x285c43),jade=rgb(0x448575),blue=rgb(0x337986),teal=rgb(0x205057);
const timber=rgb(0x9a7752),oak=rgb(0x604430),iron=rgb(0x555558),zinc=rgb(0xaeb2b2);
const dark=rgb(0x1e2829),glass=rgb(0x405456),linen=rgb(0xb6aa8b);
const sides=[-1,1];
// Centre in the building page, window joinery and limewash.
const rows=[
  [-155885.30,-136243.34,blue,white],
  [-155870.75,-136229.85,fir,chalk],
  [-155889.60,-136225.10,jade,wash],
  [-155875.85,-136212.66,teal,white],
  [-155862.35,-136199.85,fir,ivory],
  [-155854.80,-136215.35,jade,white],
  [-155846.80,-136228.10,oak,wash],
  [-155859.09,-136238.95,blue,chalk],
  [-155831.70,-136260.75,teal,white],
  [-155843.25,-136248.95,fir,chalk]
];

function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad]=args,{pts,k,h,hEst,flags}=b;
  if(!hEst||k!==2||flags!==76||h!==4.5||pts.length!==8)return homes(...args);
  const [a,p,bx,q,cx,r,d,t]=pts;
  const x0=min(a,bx,cx,d),x1=max(a,bx,cx,d),z0=min(p,q,r,t),z1=max(p,q,r,t);
  const x=(x0+x1)/2,z=(z0+z1)/2;
  const seed=rows.findIndex(([u,v])=>abs(u-x)<.15&&abs(v-z)<.15);
  if(seed<0)return homes(...args);
  // The first edge faces SW. Average both long edges for a straight
  // ridge over the slight skew of the two gable ends.
  const dx=bx-a+cx-d,dz=q-p+r-t,len=hypot(dx,dz);
  const half=len*.25,run=hypot(a-d+bx-cx,p-t+q-r)*.25;
  if(half<5.9||half>8.2||run<2.79||run>3.54||dx<0||dz<0)return homes(...args);
  const c=dx/len,s=dz/len,[,,trim,paint]=rows[seed];
  const at=(u,y,v)=>[fround(x+c*u-s*v),fround(y),fround(z+c*v+s*u)];
  const block=(B,u,y,v,w,h,d,color)=>box(B,...at(u,y,v),w,h,d,color,c,s,5000,true);
  function face(B,path,nx,ny,nz,col){
    const len=hypot(nx,ny,nz);
    quad(B,path.map(p=>at(...p)),(c*nx-s*nz)/len,ny/len,(s*nx+c*nz)/len,col,5000);
  }
  const rise=1.62+run*.069;
  const g={W,D,seed,base,top,run,half,rise,y:top-h,e:top-rise,paint,trim,
    height,at,block,face,win:0};
  for(let i=0;i<4;i++){
    const j=(2*i+2)%8,u=pts[2*i],v=pts[2*i+1];
    const a=pts[j]-u,b=pts[j+1]-v,w=hypot(a,b),nx=-b/w,nz=a/w;
    const point=(l,h,r)=>[fround(u+nz*l+nx*r),h,fround(v-nx*l+nz*r)];
    const band=(B,l,r,y,h,d,col)=>quad(B,[point(l,y,d),point(r,y,d),
      point(r,h,d),point(l,h,d)],nx,0,nz,col,5000);
    const step=(l,y,d,w,h,t,col)=>box(D,...point(l,y,d),w,h,t,col,nz,-nx,5000,true);
    const ledge=(l,r,y,d,col)=>quad(D,[point(l,y,0),point(r,y,0),
      point(r,y,d),point(l,y,d)],0,1,0,col,5000);
    const edge=(l,y,h,d,k,col)=>quad(D,[point(l,y,0),point(l,y,d),
      point(l,h,d),point(l,h,0)],nz*k,0,-nx*k,col,5000);
    const f={point,step,ledge,band,edge,nx,nz,w};
    // The lower whitewash darkens over the foundation. Vary the
    // tidemark height between adjoining panels, sharing the ends.
    const n=ceil(w/1.468);
    const vertex=(j,k)=>{
      const f=(j*7+i*2+seed)%11;
      const h=[base,g.y+.316+.031*f,g.y+.821+.024*f,g.e+.068][k];
      const c=[dust,tint(paint,.731+.015*f),paint,tint(paint,.84)][k];
      return W.v(...point(w*j/n,h,0),nx,0,nz,c,5000);
    };
    const stripe=j=>[0,1,2,3].map(k=>vertex(j,k));
    let prev=stripe(0);
    for(let j=1;j<=n;j++){
      const next=stripe(j);
      for(let k=0;k<3;k++)W.q(prev[k],next[k],next[k+1],prev[k+1]);
      prev=next;
    }
    if(D){
      band(D,0,w,base,g.y+.239,.052,seed%3?dust:clay);
      band(D,0,w,g.y+.239,g.y+.284,.061,putty);
      band(D,0,w,g.e-.119,g.e,.076,oak);
      edge(0,base,g.y+.239,.052,-1,ash);
      edge(w,base,g.y+.239,.052,1,ash);
      ledge(0,w,g.y+.284,.061,slab);
    }
    if(i%2){
      quad(W,[point(0,g.e,0),point(w,g.e,0),point(w*.5,top,0)],nx,0,nz,paint,5000);
      gable(g,f);
    }else if(!i)front(g,f);
    else for(const a of [.123,.339,.669,.859])pane(g,f,w*a,1.043,true);
  }
  roof(g);
  if(D){
    const [u,,v]=at(-half,top,0),[l,,m]=at(half,top,0);
    const ridge=[u,v,l,m,rise,run,0,false];
    coll.push({pts,k,x0,z0,x1,z1,top,ridge,gw:false,win:g.win,proceduralFacade:2});
  }
  return true;
}

// Timber casements. Keep one illuminated quad per opening in both
// levels of detail, with the wooden bars and sill in the near mesh.
function pane(g,f,u,w,small=false){
  const {W,D,y,seed,trim}=g,{nx,nz,point,band,ledge,edge}=f;
  const l=u-w/2,r=u+w/2,b=y+(small?1.274:.957),h=y+(small?2.082:2.238);
  const slot=g.win++,phase=(2*seed+1)*512+16;
  const color=small&&seed%2?oak:trim;
  band(W,l-.076,r+.076,b-.081,h+.088,.065,color);
  band(W,l,r,b,h,.119,(seed+slot)%6===3?linen:glass);
  if(!small&&(slot+seed)%3!==0){
    const left=(seed+slot)%2===0,a=left?l:r,s=left?1:-1;
    const color=slot%2?linen:putty;
    const cloth=(x,v)=>W.v(...point(x,v,.14),nx,0,nz,color,5000);
    const top=a+s*w*.34;
    if(left)W.q(cloth(a,b),cloth(a+s*.132,b),cloth(top,h),cloth(a,h));
    else W.q(cloth(a+s*.132,b),cloth(a,b),cloth(a,h),cloth(top,h));
  }
  const emit=(u,v,a,c)=>W.v(...point(u,v,.166),nx,0,nz,ivory,7020,slot+a,phase+c);
  W.q(emit(l,b,.18,.21),emit(r,b,.82,.21),emit(r,h,.82,.85),emit(l,h,.18,.85));
  if(!D)return;
  for(const k of sides){
    const q=k<0?l-.076:r;
    band(D,q,q+.076,b-.081,h+.088,.212,color);
    edge(q+(k>0? .076:0),b-.081,h+.088,.212,k,tint(color,.69));
  }
  band(D,l,r,h,h+.088,.212,color);
  ledge(l-.076,r+.076,h+.088,.214,color);
  band(D,l-.143,r+.143,b-.129,b,.261,pearl);
  ledge(l-.143,r+.143,b,.261,putty);
  // A little runoff from the corners of the stone sill.
  if(!small)for(const k of sides){
    const a=u+k*w*.481;
    const y0=b-.36-.059*((slot+seed+k+2)%4);
    const paint=(x,y,c)=>D.v(...point(x,y,.046),nx,0,nz,c,5000);
    D.t(paint(a-.068,b-.124,putty),paint(a,y0,tint(g.paint,.866)),paint(a+.092,b-.124,pearl));
  }
  const cross=seed%3===2?chalk:color;
  if(small)band(D,u-.034,u+.034,b,h,.211,cross);
  else for(const k of sides){
    const v=u+k*w*.165;
    band(D,v-.029,v+.029,b,h,.211,cross);
  }
  band(D,l,r,h-.384,h-.335,.219,cross);
  if(!small&&(slot+seed)%3===1){
    // One casement open into the yard. The free edge and lower rail
    // are visible in silhouette while walking parallel to the house.
    const a=l-.03,d=l+.274;
    const p=(t,h)=>point(a+(d-a)*t,h,.221+.371*t);
    const stripe=(s,t,v,w,c)=>{
      const col=(r,y)=>D.v(...p(r,y),nx*.641-nz*.768,0,nz*.641+nx*.768,c,5000);
      D.q(col(s,v),col(t,v),col(t,w),col(s,w));
      const back=(r,y)=>D.v(...p(r,y),-nx*.641+nz*.768,0,-nz*.641-nx*.768,c,5000);
      D.q(back(s,v),back(s,w),back(t,w),back(t,v));
    };
    stripe(.114,.891,b+.082,h-.057,glass);
    for(const s of [0,.883])stripe(s,s+.117,b,h,color);
    for(const a of [b,h-.374,h-.062])stripe(.117,.883,a,a+.065,color);
    for(const a of [b+.149,h-.224])f.step(l-.037,a,.239,.08,.114,.079,iron);
  }
}

function gable(g,f){
  const {W,D,e,seed}=g,{w,band,ledge}=f;
  const u=w*.5;
  pane(g,f,w*.287,1.017,true);
  if(!(seed%2))pane(g,f,w*.721,.842,true);
  band(W,u-.289,u+.289,e+.236,e+.643,.089,dark);
  if(D){
    for(let i=0;i<3;i++){
      const a=e+.239+.137*i;
      band(D,u-.306,u+.306,a,a+.064,.166,seed%3?ash:brick);
    }
    ledge(u-.36,u+.36,e+.232,.231,slab);
    // Old and fresh coats of lime meet along the attic floor.
    band(D,0,w,e-.202,e-.131,.068,pearl);
  }
}

function front(g,f){
  const {w}=f;
  // A single centre door on the narrow plans. On the long ones,
  // the two entries flank a shared central partition.
  if(w>14){
    for(const k of sides){
      door(g,f,w*(.5+.129*k));
      for(const offset of [.263,.407])pane(g,f,w*(.5+offset*k),1.438);
    }
  }else{
    const a=g.seed%2? .449:.56;
    door(g,f,w*a);
    for(const t of [.118,.286,.717,.887])pane(g,f,t*w,1.393);
  }
}

function door(g,f,u){
  const {W,D,y,height,trim,seed}=g,{band,step,point,edge}=f;
  const b=y+.278,t=y+2.344,l=u-.527,r=u+.527;
  band(W,l-.13,r+.13,b,t+.147,.06,oak);
  band(W,l,r,b,t,.128,seed%2?trim:timber);
  if(!D)return;
  const color=seed%3===2?brick:trim;
  band(D,l,r,t-.349,t-.026,.19,dark);
  for(let j=-1;j<2;j++){
    const a=u+j*.264;
    band(D,a-.024,a+.024,t-.349,t-.026,.236,zinc);
  }
  for(let i=0;i<6;i++){
    const a=l+.176*i;
    band(D,a,a+.168,b+.061,t-.386,.198,tint(color,.911+.056*((i+seed)%3)));
  }
  for(const v of [b+.113,t-1.199,t-.479])band(D,l,r,v,v+.094,.245,tint(color,1.36));
  for(const k of sides){
    const a=k<0?l-.13:r;
    band(D,a,a+.13,b,t+.147,.25,color);
    edge(u+k*.657,b,t+.147,.25,k,oak);
  }
  step(u,t+.041,.125,1.441,.11,.364,timber);
  step(r-.123,b+.799,.259,.071,.183,.103,iron);
  step(r-.197,b+.917,.312,.166,.046,.074,zinc);
  for(const h of [b+.219,t-.577])band(D,l-.063,l+.193,h,h+.068,.27,iron);
  if(seed%2){
    // Small outside service box with a recessed face and folded cap.
    const a=u-.908;
    step(a,b+1.047,.111,.313,.384,.209,seed%3?blue:ash);
    step(a,b+1.422,.12,.366,.052,.266,zinc);
    band(D,a-.1,a+.1,b+1.248,b+1.354,.253,soot);
    band(D,a-.091,a+.091,b+1.104,b+1.175,.252,pearl);
  }
  let n=0,rise;
  do{
    const [x,,z]=point(u,b,.718+n*.352);
    n++;rise=(b-height(x,z))/n;
  }while(rise>.168&&n<8);
  for(let i=0;i<n;i++){
    const d=i? .549+i*.352:.365;
    const [x,,z]=point(u,b,d),top=b-rise*i;
    const low=min(height(x,z)-.177,top-.124);
    step(u,low,d,1.535,top-low,i? .372:.735,i?slab:pearl);
  }
}

// The eave shows alternating concave pans and raised covers. Repeat
// the clay courses across the slope and stagger the two repair strips.
function roof(g){
  const {W,D,seed,top,run,rise,half,face,block}=g;
  const L=half+.297,V=run+.456,m=rise/run;
  const col=tint(ash,[.985,1.125,.762,1.038,.863][seed%5]);
  const under=tint(col,.53),cap=tint(col,1.227),edge=tint(col,.731);
  const h=v=>top-m*v;
  for(const sign of sides){
    const p=(u,v,r=0)=>[u,h(v)+r,v*sign];
    face(W,[p(-L,0),p(L,0),p(L,V),p(-L,V)],0,1,m*sign,col);
    face(W,[p(-L,V),p(L,V),p(L,V,-.107),p(-L,V,-.107)],0,0,sign,edge);
    face(W,[p(-L,V,-.107),p(L,V,-.107),p(L,0,-.107),p(-L,0,-.107)],0,-1,-m*sign,under);
    for(const s of sides){
      const u=L*s;
      face(W,[p(u,0),p(u,V),p(u,V,-.107),p(u,0,-.107)],s,0,0,cap);
    }
    if(!D)continue;
    const n=round(2*L/.398),span=(2*L-.217)/n;
    for(let i=0;i<=n;i++){
      const u=span*(i-n*.5),l=u-.106,r=u+.106;
      const patch=seed%3===1&&i===round(.327*n)||seed%4===0&&i===n-4;
      const tone=patch?clay:(i+seed)%6===3?col:cap;
      const end=V+.074+.012*((i+seed)%3);
      const left=u-.041,right=u+.041;
      for(const k of sides){
        const a=k<0?l:r,b=k<0?left:right;
        face(D,[p(a,.035,-.008),p(a,end,-.008),p(b,end,.082),p(b,.035,.082)],
          k*1.385,1,m*sign,tone);
      }
      face(D,[p(left,.035,.082),p(right,.035,.082),p(right,end,.082),p(left,end,.082)],
        0,1,m*sign,patch?clay:tint(tone,1.128));
      face(D,[p(l,end,-.008),p(r,end,-.008),p(right,end,.082),p(left,end,.082)],
        0,0,sign,patch?brick:edge);
      if(sign>0&&i%3===1){
        // Rafter tails under the row of covers.
        const a=V-.038;
        face(D,[p(u-.073,a,-.107),p(u+.073,a,-.107),
          p(u+.073,a,-.203),p(u-.073,a,-.203)],0,0,sign,oak);
        for(const k of sides){
          const b=u+k*.073;
          face(D,[p(b,a,-.107),p(b,a,-.203),p(b,run,-.203),p(b,run,-.107)],k,0,0,oak);
        }
        face(D,[p(u-.073,a,-.203),p(u+.073,a,-.203),
          p(u+.073,run,-.203),p(u-.073,run,-.203)],0,-1,-m*sign,soot);
      }
    }
    for(let j=1;j<10;j++){
      const v=V*j/10;
      face(D,[p(-L,v,.019),p(L,v,.019),p(L,v+.029,.019),p(-L,v+.029,.019)],0,1,m*sign,edge);
    }
    // Boards along the gable, below the last line of fired clay.
    for(const k of sides){
      const a=L*k;
      face(D,[p(a,0,-.113),p(a,V,-.113),p(a,V,-.228),p(a,0,-.228)],k,0,0,pearl);
    }
  }
  block(W,0,top-.012,0,L*2+.062,.193,.328,cap);
  if(!D)return;
  for(const s of sides)block(D,s*(L-.066),top-.061,0,.261,.28,.39,pearl);
  for(let j=0;j<8;j++){
    const u=L*((j+.5)*.25-1);
    const color=(j+seed)%7?ash:clay;
    face(D,[[u-.035,top+.21,.188],[u+.035,top+.21,.188],
      [u+.035,top+.21,-.188],[u-.035,top+.21,-.188]],0,1,0,color);
    for(const k of sides)face(D,[[u-.035,top,k*.188],[u+.035,top,k*.188],
      [u+.035,top+.21,k*.188],[u-.035,top+.21,k*.188]],0,0,k,color);
  }
  // A smoke pipe above a brick neck. Vary its side along the lane.
  const x=(seed%2?-.589:.622)*half,z=(seed%3===0?-.821:1.073);
  const base=h(abs(z))+.437;
  block(D,x,base-.884,z,.42,.816,.404,seed%2?brick:ash);
  block(D,x,base-.094,z,.483,.103,.464,pearl);
  const mouth=top+.48+.237*(seed%4);
  const pipe=(a,r,y)=>[x+r*cos(a*PI/4),y,z+r*sin(a*PI/4)];
  for(let j=0;j<8;j++){
    const a=(j+.5)*PI/4;
    const A=pipe(j,.087,mouth),B=pipe(j+1,.087,mouth);
    face(D,[pipe(j,.087,base),pipe(j+1,.087,base),B,A],cos(a),0,sin(a),seed%3?iron:zinc);
    face(D,[A,B,pipe(j+1,.051,mouth),pipe(j,.051,mouth)],0,1,0,zinc);
    face(D,[pipe(j,.071,mouth-.009),pipe(j+1,.071,mouth-.009),[x,mouth-.009,z]],0,1,0,soot);
  }
}
