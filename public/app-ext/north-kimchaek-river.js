// A shallow channel in the broad bed north of Kimchaek station.
// Keep the surveyed road, its grade and its full seven metres of traffic.
import {rod} from './north-moorings.js';
import {arm,rings} from './north-arm-poses.js';
import {reach} from './north-pedestrian.js';
import {source,frame,portrait,tableau} from './north-kimchaek-kit.js';

const {PI,abs,sin,cos,hypot,min,max,floor,round}=Math;
const tau=2*PI,degree=PI/180,sides=[-1,1];
const gravel=[3,4,180,120],wet=[191,4,116,120],cast=[315,4,192,55];
const voile=[315,67,94,57],cloth=[417,67,90,57];
const cap=0xd6d2c3,lime=0xfff9eb,granite=0x948880;
const pearl=0xf4eee0,grey=0x908c87,shadow=0x58564e;
const navy=0x262939,indigo=0x344c70,ink=0x18191c;

const eggshell=0xe6dfce,blue=0x257f9f,plum=0x74384e,flax=0xc9ad77;
const dark=0x352832,skin=0xce8c62;
const pink=0xe88691,crimson=0x9f273b,soap=0xfff2d3;


// Small, non-photographic patterns. Leave separate gutters for the
// water glints, concrete run marks and the block prints on the linen.
function* pattern(ink){
  const next=source(2023);
  const chips=Array.from({length:50*34},()=>[.084+.83*next(),.13+.71*next(),next(),next()]);
  yield* ink(gravel,(u,v,z)=>{
    const x=1+48*u,y=1+32*v;
    let d=1,grain=0;
    for(let j=floor(y)-1;j<=floor(y)+1;j++)for(let i=floor(x)-1;i<=floor(x)+1;i++){
      const [a,b,r,t]=chips[j*50+i],du=x-i-a,dv=y-j-b;
      const fx=du+dv*(r-.5),q=(fx*fx+dv*dv*(1+t))/(.025+.232*r);
      if(q<d){d=q;grain=(t-.44)*46-73*dv;}
    }
    const c=207+z*51+grain+6*sin(14*u+30*v)-4*d;
    return [c+5,c+2,c-2];
  });
  yield* ink(wet,(u,v,z)=>{
    const a=sin(62*v+1.39*sin(13*u+31*v)+2.7*sin(12*u+2*v)+.64*sin(31*u));
    const line=sin(85*u+3*sin(39*v+4*u)+sin(28*v-10*u));
    const t=188+z*44+8*line+9*a+(a>.84&&line>.43?49:0);
    return [t-4,t+3,t+6];
  });
  yield* ink(cast,(u,v,z)=>{
    const p=abs(sin(u*14.4+.31*cos(33*u))),trail=max(0,.45-p)*v;
    const c=233+z*26+8*sin(33*u+v*7)-62*trail-9*abs(v*2-1);
    return [c+1,c+1,c-1];
  });
  yield* ink(voile,(u,v,z)=>{
    const fold=14*cos(30*u+9*v+1.2*sin(v*9));
    const t=213+fold+21*z+(cos(v*49)>-.36?18:-77);
    return [t,t+3,t];
  });
  yield* ink(cloth,(u,v,z)=>{
    const a=u*6,b=v*3.6,p=a-round(a),q=b-round(b);
    const t=224+z*32+7*cos(17*u-13*v);
    if(abs(q)+abs(p)<.31&&abs(p*q)<.014)return [t,t-19,t-48];
    return [t-54,t-144,t-117];
  });
  yield;
}

// w226988712. The north worker samples this particular deck every
// 2.94 m. Keep one millimetre precision. The street test compares all
// joints with its actual collision surface after smoothing.
const span=hypot(17,77.625),rise=[
  4401,4575,4748,4917,5080,5237,5384,5521,5646,5757,5853,5933,5995,6038,
  6063,6068,6054,6021,5970,5900,5815,5714,5600,5475,5340,5198,5051,4901
];
function height(v){
  const p=(.5+v/span)*27,i=min(26,max(0,floor(p))),t=p-i;
  return (rise[i]*(1-t)+rise[i+1]*t)*.001-4.2;
}

function* bridge({box,face},ground,block){
  const half=span*.5-.63;
  for(const s of sides){
    const rail=3.699*s;
    // The foot of each rail projects from the deck. The old lane
    // markings remain visible all the way to the edge.
    for(let i=0;i<27;i++){
      const v=max(-half,span*(i/27-.5)),w=min(half,span*((i+1)/27-.5));
      const y=height(v),h=height(w);
      const A=(x,q)=>[x*s,y+q,v],B=(x,q)=>[x*s,h+q,w];
      function strip(a,b,c,d,color,tint=1,art=cast){
        face(A(a,b),B(a,b),B(c,d),A(c,d),color,art,tint);
      }
      strip(3.336,-.544,3.89,-.394,grey,.72);
      strip(3.89,-.397,3.89,-.023,cap,.83);
      strip(3.894,-.023,3.894,.117,lime,.82);
      strip(3.89,.117,3.506,.117,pearl);
      strip(3.506,-.058,3.506,.117,cap);
      strip(3.561,.882,3.839,.882,grey);
      strip(3.839,.88,3.839,1.034,lime,.82);
      strip(3.839,1.034,3.561,1.034,pearl);
      strip(3.561,.88,3.561,1.034,lime,.82);
      if(i%3===0){
        const end=min(half,span*((i+3)/27-.5));
        const bottom=min(ground(rail,v),ground(rail,end),ground(rail,(v+end)*.5))-.132;
        const top=max(height(v),height(end),height((v+end)*.5))+1.086;
        block(rail,(v+end)*.5,.188,(end-v)*.5,bottom,top);
      }
    }
    yield;
    // Open balusters, broad posts and the slightly proud caps of
    // the expansion bays. Each bay sits on its own pair of bearings.
    for(let j=1;j<72;j++){
      const v=half*(j/36-1),y=height(v),bay=j%12===0;
      const a=bay?.174:.097,b=bay?.219:.115;
      const A=(d,q)=>[rail+d*a,y+.084,v+q*b];
      const B=(d,q)=>[rail+d*a,y+.902,v+q*b];
      for(const d of sides){
        face(A(d,d),A(d,-d),B(d,-d),B(d,d),bay?lime:pearl,cast,.76);
        face(A(-d,d),A(d,d),B(d,d),B(-d,d),cap,cast,.85);
      }
      if(bay){
        box(rail,y+.197,v,.422,.208,.531,cap,cast);
        box(rail,y+1.044,v,.423,.122,.54,pearl,cast);
        box(rail,y-.224,v,.428,.278,.113,granite,cast);
      }
    }
    for(const t of sides){
      const v=t*half,y=height(v);
      box(rail,y+.226,v,.582,1.608,.638,cap,cast);
      box(rail,y+.929,v,.617,.118,.69,grey,cast);
      box(rail,y+1.027,v,.628,.117,.706,pearl,cast);
      block(rail,v,.29,.344,y-.57,y+1.09);
    }
    yield;
  }
  for(let j=-2;j<=2;j++){
    const v=j*half/3,y=height(v);
    for(const s of sides){
      const x=2.917*s,bottom=ground(x,v)-.227;
      const h=y-.668-bottom;
      // Match the flanks of the standard bridge girder. There isn't
      // room here for the tall piers used by the general road worker.
      box(x,bottom+h*.5,v,.783,h,1.296,cap,cast,.62);
      box(x,y-.64,v,1.214,.271,1.601,grey,cast);
      box(x,y-.476,v,.985,.094,1.092,shadow);
    }
  }
}

// The coarse bed has local changes of a few centimetres. Sample both
// banks, then work back upstream so the water never runs uphill.
function reaches(h){
  const bends=[[-62,-3.7],[-53,-.7],[-46,2.7],[-39,3.515],[-34,3.1],
    [-28,3.47],[-24,3.6],[-17,2.33],[-12,.66],[-7,-1.802],
    [-3,-.72],[2,3.27],[10,6.26],[16,5.39],[26,1.62],[34,-3.317],
    [46,-1.584],[58,-4.911],[63,-2.89],[72,.777]];
  const next=source(2943),rows=[];
  for(let x=-62,j=1;x<=72;x++){
    while(x>bends[j][0])j++;
    const [a,b]=bends[j-1],[c,d]=bends[j];
    const z=b+(d-b)*(x-a)/(c-a)+.126*sin(.78*x);
    const end=min(1,(x+62)*.14+.033,(72-x)*.143+.036);
    const half=(1.213+.297*cos(.217*x)+.158*sin(.426*x))*end;
    const side=sides.map(s=>z+s*(half+(.33*next()-.193)*end));
    const level=max(...side.map(v=>h(x,v)),h(x,z))+.014;
    rows.push({x,z,side,level});
  }
  for(let i=rows.length-2;i>=0;i--){
    rows[i].level=max(rows[i].level,rows[i+1].level+.0003);
  }
  return rows;
}
function* channel({face},h,rows){
  const next=source(4858);
  // Pick a patch at the same texel density on the narrow rim and
  // the long dry shoals. A point is shared between adjacent patches.
  function patch(length){
    const scale=min(76,112/max(.28,length))*(.81+next()*.172),d=min(113,length*scale);
    return [5+next()*(175-scale),6+next()*(115-d),scale,d];
  }
  let prev;
  for(let i=0;i<rows.length;i++){
    const {x,z,level,side}=rows[i];
    const go=min(1,(x+62)*.064+.048,(72-x)*.075+.068);
    const half=go*(14.69+3.42*sin(.166*x)+1.21*cos(.56*x));
    const bank=(v,j)=>{
      const s=sides[j],t=next()*.55;
      const pt=(w,q)=>[x,h(x,w)+q,w];
      const rim=v+(.616+t)*s*go,bar=v+s*(go*(3.03+t*2+.91*cos(x*.419+s)));
      const b=v+s*(half*.78+go*t);
      return [[x,level,v],
        [x,level+.021,v+s*.124*go],
        pt(rim,.046+next()*.019),pt(bar,.049+next()*.018),pt(b,.043),
        pt(v+s*half,-.062)];
    };
    const row=side.map(bank);
    if(i){
      for(const s of [0,1]){
        const a=prev[s],b=row[s];
        for(let j=0;j<5;j++){
          const depth=(abs(a[j][2]-a[j+1][2])+abs(b[j][2]-b[j+1][2]))*.5;
          face(a[j],b[j],b[j+1],a[j+1],pearl,patch(depth));
        }
      }
    }
    prev=row;
    if((i&7)===7)yield;
  }
}
function stream({face},rows){
  const random=source(731);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    const point=(r,j)=>{
      const k=j&1,l=r.side[k],w=j<2?1:.63+.18*cos(.573*r.x+.927*k);
      return [r.x,r.level,r.z+(l-r.z)*w];
    };
    const x=193+random()*52,y=7+random()*12,w=43+random()*11;
    const panel=(p,q,v,d,hue)=>{
      face(point(a,p),point(b,p),point(b,q),point(a,q),hue,[x,y+v,w,d],.97);
    };
    panel(1,3,81,17,0x89978d);
    panel(3,2,17,64,0x819695);
    panel(2,0,0,17,0x89978d);
  }
}

// The cobble bed has the same vertex order on either bank. Use the
// distance to the thread of water to wet the sand, with patches of
// olive moss and cooler granite at the outside of the bends.
function stain(geometry,start,end,rows){
  const {position:p,color}=geometry.attributes;
  const c=color.array;
  const tones=[[.254,.243,.179],[.325,.282,.204],[.483,.404,.286],
    [.637,.542,.381],[.537,.454,.347],[.415,.37,.266]];
  for(let i=start;i<end;i++){
    const m=i-start,x=p.getX(i),z=p.getZ(i);
    const j=floor(m%20/4)+(i%4>=2?1:0);
    const a=sin(.483*x+.44*z),b=sin(x*1.36-.917*z);
    const n=1+.094*a+.054*b+.096*cos(x*.307-z*.712);
    const rib=z-rows[x+62].z;
    const wet=abs(rib-7.5+1.48*sin(x*.255)+.56*cos(.48*x));
    const moss=max(0,1-wet*.17)*max(0,.41-.45*cos(.28*x+.47*z));
    const [r,g,b0]=tones[j];
    c[3*i]=round(65535*n*r*(1-.48*moss));
    c[3*i+1]=round(65535*n*g*(1-.211*moss));
    c[3*i+2]=round(65535*n*b0*(1-.652*moss));
  }
}

// Flat slabs, small cobbles and the ripples against their upstream edges.
// All are lower than one step. Leave the two washing spots clear.
function* stones({face},h,rows){
  const next=source(1067);
  const colors=[0x988975,0xc2b39d,0x988f8b,0xbfb5a4,0xddcfb9,0x797571,0x8c7861];
  function boulder(x,y,z,w,d,t,n,top){
    const yaw=next()*2.4,c=cos(yaw),s=sin(yaw);
    const ring=Array.from({length:n},(_,i)=>{
      const q=(i+next()*.24)*tau/n;
      const u=cos(q)*w*(.81+.22*next()),v=sin(q)*d*(.86+.27*next());
      const a=u*c-v*s,b=u*s+v*c;
      const k=.511+next()*.231;
      return [[x+a,y-.094,z+b],[x+a*k,y+t*(.81+.2*next()),z+b*k]];
    });
    for(let i=0;i<n;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%n];
      face(a,b,d,c,top,cast,.65);
      if(i>0&&i<n-1)face(ring[0][1],d,b,null,top);
    }
  }
  function curl(x,y,z,r,u){
    const tip=(q,t)=>[x-(r+t)*cos(q)+r*sin(q)**2,y+.008+t*.061,z+(r+t)*sin(q)];
    for(let i=-3;i<3;i++){
      const a=i*.499,b=a+.499;
      face(tip(a,0),tip(a,u),tip(b,u),tip(b,0),i<1?0xbfccc1:0xa3bcc3);
    }
  }
  function ripple(r,x,z,w,depth){
    const y=r.level;
    boulder(x,y,z,w,w*.861,depth,6,colors[floor(next()*3)]);
    curl(x,y,z,w*1.05,w*.12);
    curl(x,y,z,w*1.61,w*.062);
  }
  for(let j=0;j<7;j++){
    const z=1.522+j*.44;
    ripple(rows[31],-30.96+.184*cos(j),z,.295+next()*.051,.083+next()*.045);
  }
  for(let i=0;i<31;i++){
    const x=-47+next()*86;
    if(x>-33&&x< -16||abs(x)<5)continue;
    const row=rows[round(x)+62];
    ripple(row,x,row.z+next()-.5,.124+next()*.155,.063+next()*.063);
    if((i&7)===0)yield;
  }
  for(let i=0;i<43;i++){
    const t=i<20?-42+next()*34:-54+next()*101;
    if(abs(t)<5.21||t< -18&&t> -28)continue;
    const row=rows[round(t)+62],s=next()<.5?1:-1;
    const z=row.side[+(s===1)]+s*(.55+next()**3*9);
    for(let j=0;j<7;j++){
      const a=t+next()*1.61,b=z+s*next()*.62;
      const k=j===0?.146+next()*.138:.071+next()*.095;
      boulder(a,h(a,b)+.056,b,k,k*(.58+.32*next()),k*.674,j===0?6:4,colors[floor(next()*7)]);
    }
    if((i%5)===0)yield;
  }
}

function* green({face},h,rows){
  const next=source(226);
  for(let i=0;i<83;i++){
    const x=-49+next()*95,s=next()<.37?-1:1;
    if(abs(x)<4.56||x< -18&&x> -27&&s===-1)continue;
    const z=rows[round(x)+62].z+s*(4.71+sin(.42*x)+next()**2*4.5);
    for(let j=0;j<6;j++){
      const c=x+next()*.56,d=z+.22*next(),y=h(c,d)+.05;
      const a=next()*PI,u=.047*cos(a),v=.041*sin(a),t=.082+.126*next();
      face([c-u,y-.067,d-v],[c+u,y-.067,d+v],[c+v*3,y+t,d-u*3],null,j%2?0xa7a263:0xa6b270,null,.46);
    }
    if((i&15)===0)yield;
  }
}

// Three flattened wash stones are visible even after the basins are
// carried home. The boards rest on the stones, partly in the water.
const pair=[[-25.54,2.671,21],[-25.225,4.361,151]];
function slab(k,x,y,z,yaw,w,d,h){
  const b=frame(k,[x,y,z],yaw);
  const path=[[-.91,-1],[.63,-.94],[1,-.54],[.968,.744],[.72,.959],
    [-.737,1],[-1,.463],[-.895,-.14],[-.91,-1]];
  const pt=([u,v],high)=>[w*u*(high?.944:1),high?h:-.127,d*v*(high?.946:1)];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],p=path[i];
    b.face(pt(a,false),pt(a,true),pt(p,true),pt(p,false),granite,gravel,.59);
    b.face([0,h,0],pt(p,true),pt(a,true),null,0xa39988,gravel);
  }
}
function landing(kit,level){
  for(const [x,z,yaw] of pair){
    slab(kit,x,level,z,yaw,.398,.411,.035);
    const u=x-.548*sin(yaw*degree),v=z+.548*cos(yaw*degree);
    slab(kit,u,level,v,yaw,.246,.247,.044);
  }
  for(let i=0;i<7;i++){
    const x=-26.94-i*.48,delta=.061*cos(i*4.67);
    slab(kit,x,level,3.373+delta,-15+14*cos(9*i),.22+delta,.159,.051+.021*cos(i*3));
  }
}
function bucket(k,x,y,z,col,r){
  const p=(s,t)=>[x+r*s*sin(t),z+r*s*cos(t)];
  const pt=(s,t,h)=>{
    const [a,b]=p(s,t);return [a,y+h*r,b];
  };
  const profile=[[.7,.023,col],[.79,.085,col],[.933,.528,col],[1,.577,col],
    [.998,.642,pearl],[.922,.639,col],[.89,.523,col],[.833,.249,col]];
  for(let i=0;i<16;i++){
    const a=tau*i/16,b=tau*(i+1)/16;
    for(let j=1;j<profile.length;j++){
      const [u,v]=profile[j-1],[s,h,color]=profile[j];
      k.face(pt(u,a,v),pt(u,b,v),pt(s,b,h),pt(s,a,h),color,null,j>5?.52:.86);
    }
    k.face([x,y+.251*r,z],pt(.84,a,.25),pt(.84,b,.25),null,0x8c9fa5,wet);
  }
}
function sheetFolds(k,rise,colour,tex,hang=0){
  // The lower folds stay inside the inner wall. Bend the last three
  // columns of the top sheet over the lip and let the hem fall free.
  const [u,v,s,t]=tex;
  function p(i,j){
    const b=j/6-.5,w=.297+.039*cos(4*b),edge=hang&&(i>5);
    const a=i/6-.5,q=.017*cos(16*a+5*b)+.008*sin(24*a-16*b);
    if(edge){
      const [x,y]=[[.245,.238],[.329,.23],[.364,.17],[.393,.078]][i-6];
      return [x*hang+.024*sin(9*b),y+q+.023*cos(4*b),w*b+.013*cos(i*3+4*b)];
    }
    return [a*.35*(hang||1),rise+q-w*b*b*.123,w*b+.012*sin(9*a)];
  }
  const n=hang?9:6;
  for(let i=0;i<n;i++){
    for(let j=0;j<6;j++){
      k.face(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),colour,[u+s*i/n,v+t*j/6,s/n,t/6]);
    }
  }
  for(const side of sides){
    const a=side===1?6:0;
    const tuck=([x,y,z])=>[x*.95,y-.044,z-side*.019];
    for(let i=0;i<n;i++){
      const b=p(i,a),d=p(i+1,a);
      k.face(tuck(b),tuck(d),d,b,colour,[u,v,s/8,t/9],.67);
    }
    const m=side===1?n:0;
    for(let j=0;j<6;j++){
      const b=p(m,j),d=p(m,j+1);
      k.face(tuck(b),tuck(d),d,b,colour,[u,v,s/8,t/9],.67);
    }
  }
}
function piles(kit,level){
  const b=frame(kit,[-26.044,level+.019,2.046],-12);
  bucket(b,0,0,0,blue,.314);
  sheetFolds(b,.155,0x8abdc6,voile);
  sheetFolds(b,.218,indigo,voile,-1);
  const r=frame(kit,[-25.57,level+.038,4.854],34);
  bucket(r,0,0,0,0xefe9d8,.298);
  sheetFolds(r,.152,pearl,cloth);
  sheetFolds(r,.216,pink,voile,1);
  sheetFolds(frame(r,[-.04,0,.034],-19),.269,pearl,voile);
  for(const [x,z,yaw] of pair){
    const k=frame(kit,[x,level+.035,z],yaw);
    const board=frame(k,[0,.063,.566],0,-.173);
    board.box(0,-.016,0,.288,.032,.394,flax,cast);
    for(let j=-6;j<=6;j++)board.box(0,.003,j*.023,.274,.008,.013,0xd9bc8f);
    board.box(.105,.035,.174,.07,.048,.037,soap);
  }
}

const outfits=[
  [0x21304a,0x374566,0x151c31,0x332932,0x25222c,skin],
  [crimson,0xbf4455,0x861e32,0x1c2132,0x101824,0xd99b76],
  [0x6d738f,0x8388a7,0x3d4266,0x373741,navy,0xc8865f],
  [0x7f5b52,0xb38169,0x653332,0x2a313d,indigo,0xc38263]
];
function squat(k,id){
  const [coat,seam,shadow,pants,cuff,flesh]=outfits[id];
  for(const s of sides){
    const foot=s*.162,o=s*.269;
    const d=id===1?.031*s:0;
    const shoe=frame(k,[foot,.001,d],-s*13);
    rings(shoe,[
      [0,0,.185,.059,.119],[0,.021,.181,.066,.139,shadow],
      [0,.043,.172,.067,.14,ink],[0,.071,.152,.064,.116,navy],
      [0,.106,.103,.06,.08,cuff],[0,.151,.095,.059,.072,cuff]
    ]);
    rings(k,[
      [foot,.117,.104+d,.071,.067],[foot,.155,.115+d,.073,.082,cuff],
      [s*.178,.178,.138+d,.082,.085,pants],
      [s*.204,.277,.172+d,.079,.095,pants],
      [o,.429,.245+d,.084,.083,pants],
      [o,.461,.223+d,.091,.082,cuff],[o,.507,.211+d,.075,.081,pants]
    ]);
    const thigh=frame(k,[s*.093,.288,-.066],-s*30,-1.087);
    rings(thigh,[
      [0,-.031,0,.114,.111],[0,.109,0,.111,.117,pants],
      [0,.265,0,.096,.089,pants],[0,.305,.009,.099,.095,cuff],
      [0,.366,0,.093,.089,pants],[0,.391,-.009,.056,.055,pants]
    ]);
  }
  // The hips are below the knees. Carry the back forward far enough
  // to reach the board, with folds across the waist and under the collar.
  rings(k,[
    [0,.197,-.069,.129,.106],[0,.253,-.079,.189,.13,pants],
    [0,.302,-.067,.196,.154,shadow],[0,.334,-.044,.201,.153,seam],
    [0,.409,.007,.17,.158,coat],[0,.437,.052,.177,.151,shadow],
    [0,.491,.094,.181,.165,coat],[0,.547,.161,.183,.177,coat],
    [0,.611,.207,.214,.144,coat],[0,.665,.196,.202,.117,coat],
    [0,.691,.217,.15,.099,seam]
  ],10);
  const collar=frame(k,[0,.683,.245],0,-.747);
  rings(collar,[
    [0,-.045,0,.116,.11],[0,.019,0,.115,.093,shadow],
    [0,.043,0,.124,.098,seam],[0,.059,0,.087,.082,coat],
    [0,.127,0,.057,.058,flesh]
  ],9);
  for(const s of sides){
    k.face([s*.098,.655,.276],[s*.116,.603,.321],[s*.036,.559,.347],
      [s*.062,.613,.344],seam);
    k.face([s*.059,.499,.258],[s*.034,.548,.33],
      [s*.14,.464,.189],null,shadow);
  }
  for(const a of [[.572,.346],[.522,.294],[.481,.249]]){
    k.box(0,a[0],a[1],.013,.012,.015,0xbaad9c);
  }
}

// The two grips and the folds between them ride together down the
// sloping board. Separate arm joints solve back to the shoulders.
function scrubbing(k,id,group){
  const [coat,seam,shadow,,,flesh]=outfits[id];
  for(const s of sides){
    const key=id*2+(s+1)*.5,shoulder=[s*.19,.612,.217];
    group('upper'+key,k.point(shoulder));
    const arm=frame(k,shoulder);
    rings(arm,[
      [0,-.346,0,.054,.056],[0,-.308,0,.076,.079,shadow],
      [0,-.248,0,.072,.076,coat],[0,-.213,.003,.084,.082,seam],
      [0,-.169,0,.075,.079,coat],[0,-.011,0,.084,.089,coat],
      [0,.049,0,.067,.061,coat],[0,.071,0,.028,.027,seam]
    ],7);
    group('lower'+key,k.point(armOrigin(shoulder)));
    const elbow=frame(arm,[0,-.323,0]);
    rings(elbow,[
      [0,-.313,0,.034,.032],[0,-.267,0,.036,.036,flesh],
      [0,-.141,0,.058,.058,flesh],[0,-.136,0,.079,.066,seam],
      [0,-.092,0,.071,.072,seam],[0,-.046,0,.068,.062,coat],
      [0,.032,0,.062,.066,shadow]
    ],7);
  }
  function armOrigin([x,y,z]){return [x,y-.323,z];}
  const mid=[0,.108,.505];
  group('cloth'+id,k.point(mid));
  const grip=frame(k,mid,0,-.173);
  for(const s of sides){
    const x=s*.066;
    rings(grip,[
      [x,-.018,.019,.029,.05],[x,.008,.014,.048,.066,flesh],
      [x,.035,-.009,.042,.054,flesh],[x,.047,-.023,.032,.034,flesh]
    ],7);
    for(let i=0;i<4;i++){
      const q=frame(grip,[x+s*(.027-.017*i),.005,.06-.003*abs(i-2)],-s*5,-.313);
      q.box(0,0,0,.015,.022,.055,flesh);
    }
    grip.box(x-s*.041,.011,.012,.021,.026,.048,flesh);
  }
  const dye=id?0xf5ecdb:0x8c9cbe;
  const crease=(i,j)=>[i*.058,.004*sin(i*4+j*6)-.022+.026*(j===3),j*.062-.052];
  for(let i=-2;i<2;i++)for(let j=0;j<3;j++){
    grip.face(crease(i,j+1),crease(i+1,j+1),crease(i+1,j),crease(i,j),dye,voile);
  }
  const a=pair[id][2]*degree,c=cos(a),s=sin(a);
  return {id,c,s,base:k.point(mid)};
}
function washer(kit,level,id,group){
  const [x,z,yaw]=pair[id],k=frame(kit,[x,level+.035,z],yaw);
  group('body'+id,k.point([0,0,0]));
  squat(k,id);
  group('head'+id,k.point([0,.706,.314]));
  portrait(frame(k,[0,.798,.364],id===0?13:-19,id===0?-.397:-.53),outfits[id][5],id);
  return scrubbing(k,id,group);
}

// Two more people behind the washing stones. Match all four grips on
// a single length of linen, even where the ground rises towards the road.
function* folding(kit,h,group,block,people){
  const x=-13.666,z=5.17;
  const line=[];
  group('bank',[x,0,z]);
  for(let j=0;j<2;j++){
    const side=1-2*j,b=z-side*.966,y=h(x,b)+.053;
    const base=frame(kit,[x,y,b],j*180);
    block(x,b,.355,.416,y,y+1.082,0,people);
    const id=j+2;
    squat(base,id);
    portrait(frame(base,[0,.799,.35],j?17:0,j?-.28:-.176),outfits[id][5],j);
    const ends=[];
    for(const s of sides){
      const end=[.236*s,.487-.073*s,.696];
      arm(base,[.191*s,.612,.217],end,s,outfits[id][0],outfits[id][5]);
      ends.push(base.point(end));
    }
    line.push(j?ends.reverse():ends);
    yield;
  }
  const pt=(i,j)=>{
    const a=i/7,b=j/7;
    const mix=([p,q])=>p.map((v,k)=>v*(1-a)+q[k]*a);
    const [l,r]=line.map(mix),f=sin(PI*b);
    const u=l.map((v,k)=>v*(1-b)+r[k]*b);
    u[0]+=f*.023*sin(9*b);
    u[1]+=f*(-.204+.022*cos(28*a+7*b));
    return u;
  };
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    const tex=[voile[0]+13*i,voile[1]+8*j,13,8];
    kit.face(pt(i,j+1),pt(i+1,j+1),pt(i+1,j),pt(i,j),pearl,tex);
  }
}

function actions(T,{joints,root},actors,origin){
  const low=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const solve=reach(T),point=new T.Vector3();
  const yaw=origin.angle*degree;
  const x=origin.x-25.4*cos(yaw)-3.5*sin(yaw),z=origin.z+3.5*cos(yaw)-25.4*sin(yaw);
  const live=actors.map(({id,c,s,base})=>({
    id,c,s,base,face:joints['head'+id],mid:joints['cloth'+id],
    arms:sides.map((t,i)=>[t,joints['upper'+(2*id+i)],joints['lower'+(2*id+i)]])
  }));
  let quiet=false;
  return (pos,now)=>{
    const stop=!pos||low?.matches||(pos.x-x)**2+(pos.z-z)**2>36**2;
    if(stop&&quiet)return;
    quiet=stop;
    const t=stop?0:now*.001;
    for(const {id,c,s,base,arms,face,mid} of live){
      const rhythm=id?6.93:6.08;
      const pause=max(0,cos(t*.988+1.86*id))**4;
      const v=.06*sin(t*rhythm+id*1.1)*(1-pause);
      const lift=.113*pause-.045*cos(t*rhythm+id*1.1);
      face.rotation.set(c*lift,(id?-.18:.13)*pause,s*lift,'YXZ');
      const p=mid.position.set(base[0]-v*s,base[1]-.175*v,base[2]+v*c);
      for(const [side,top,fore] of arms){
        point.set(p.x+c*side*.066+s*.024,p.y+.033,p.z+s*side*.066-c*.024);
        solve(top,fore,point,.323,.306,c*side+s*.52,-.11,s*side-c*.52);
      }
    }
    root.updateMatrixWorld(true);
  };
}

// Sample the same local season as the trees, once per Korean date.
// Keep the centre dark and lighten the shallow rims on bare winter days.
function seasons(g,water,grass){
  const color=g.attributes.color;
  const summer=color.array.slice(3*water);
  const dry=g.index.array.indexOf(grass);
  let last,day,wasBare=false;
  return (read,time=Date.now())=>{
    if(!read)return wasBare;
    const stamp=floor((time+32400000)/86400000);
    if(last===read&&day===stamp)return wasBare;
    day=stamp;last=read;
    const bare=read(time,40.67,4).k==='bare';
    if(bare===wasBare)return bare;
    wasBare=bare;
    g.setDrawRange(0,bare?dry:g.index.count);
    if(bare){
      for(let i=water;i<grass;i++){
        const x=g.attributes.position.getX(i);
        const j=(i-water)%12;
        const a=(j<2||j>9?.733:.331)+.156*cos(.322*x)+.094*sin(1.41*x);
        color.setXYZ(i,a*.778,a*.947,a);
      }
    }else color.array.set(summer,water*3);
    color.needsUpdate=true;
    return bare;
  };
}
function* shore({T,origin,h,kit,block,actors:linen,group,people}){
  yield* bridge(kit,h,block);
  const rows=reaches(h);
  const start=kit.count;
  yield* channel(kit,h,rows);
  const end=kit.count;
  yield* stones(kit,h,rows);
  const level=rows[37].level;
  landing(kit,level);
  const water=kit.count;
  stream(kit,rows);
  const grass=kit.count;
  yield* green(kit,h,rows);
  group('basins',[0,level,0]);
  piles(linen,level);
  block(-26.044,2.046,.312,.312,level,level+.39,0,people);
  block(-25.57,4.854,.299,.299,level,level+.41,0,people);
  yield;
  const actors=[];
  for(const i of [0,1]){
    const [a,b,t]=pair[i];
    block(a,b,.337,.383,level,level+1.046,t,people);
    block(a-sin(t*degree)*.56,b+cos(t*degree)*.56,.144,.198,level,level+.17,t,people);
    actors.push(washer(linen,level,i,group));
    yield;
  }
  yield* folding(linen,h,group,block,people);
  block(-13.666,5.17,.256,.581,h(-13.666,5.17),1.081,0,people);
  return {
    name:'KP Kimchaek riverbed',label:'KP Kimchaek wash',
    focus:[-20,level+.556,4.073],radius:7.391,
    dye:g=>stain(g,start,end,rows),
    prepare:g=>seasons(g,water,grass),
    play:rig=>actions(T,rig,actors,origin)
  };
}
export function createScenery(options){
  return tableau(options,shore,pattern);
}
