// East facade towards w1415628657 at Sinanju Chongnyon, Anju.
// Work around the measured door line in metres. Match all seven
// corners of the simplified building before replacing its geometry.
import homes from './north-homes.js';
export default Object.assign(draw,homes);
const {PI,abs,sin,cos,hypot,max,min,fround}=Math;
const angle=-106.341554345*PI/180,c=cos(angle),s=sin(angle);
const x=-121237.235,z=-225806.52,y=10.2;
const sides=[-1,1],plain=5000;
const rgb=n=>[n>>16,n>>8&255,n&255].map(u=>(u/255)**2.2);
const china=rgb(0xf4f1df),milk=rgb(0xe6e2cc),chalk=rgb(0xd4d2be);
const concrete=rgb(0xb9b8ab),grit=rgb(0x979783),course=rgb(0x767b77);
const blue=rgb(0x729aa8),roof=rgb(0x93b7c3),steel=rgb(0x52646a);
const glass=rgb(0x769092),shadow=rgb(0x364646),dark=rgb(0x293734);
const lining=[0xbfc8bb,0xe6d3ac,0x859694,0x738383,0xd4ccad].map(rgb);
const landing=1.02,soffit=5.67,cornice=12.82,crown=18.46;
const ring=[[87.64,-14.91],[-33.27,-22.34],[-88.24,-17.67],[-88.54,-6.83],
  [32.67,.01],[32.76,-4.33],[87.44,-4.26]];
function draw(...args){
  const [b,W,D,coll,base,,,box,quad]=args;
  const {pts,h,k,hEst}=b;
  if(k!==3||h!==10||!hEst||pts.length!==14)return homes(...args);
  for(const [j,[u,v]] of ring.entries()){
    if(abs(pts[j*2]-x-u*c+v*s)>.14||abs(pts[j*2+1]-z-u*s-v*c)>.14)return homes(...args);
  }
  const at=(u,t,v)=>[fround(x+u*c-v*s),fround(y+t),fround(z+u*s+v*c)];
  const face=(B,p,i,j,l,col)=>quad(B,p.map(q=>at(...q)),i*c-l*s,j,l*c+i*s,col,plain);
  const solid=(B,u,t,v,w,H,d,col)=>box(B,...at(u,t,v),w,H,d,col,c,s,plain,true);
  const g={W,D,at,face,solid,win:0};
  const low=min(base-y-.25,-.42);
  mainHall(g,low);
  wings(g,low);
  shelter(g);
  if(D)contacts(g,coll);
  return true;
}

// Both main elevations have the same rhythm. Offset in metres from
// each wall, even on the two short return walls facing the passage.
function facade(g,x,z,ca=1,sa=0){
  const {W,D,at,face}=g;
  const point=(u,t,d)=>[x+ca*u-sa*d,t,z+ca*d+sa*u];
  function strip(B,u,t,d,w,h,col){
    const i=u-w/2,j=u+w/2;
    face(B,[point(i,t,d),point(j,t,d),point(j,t+h,d),point(i,t+h,d)],-sa,0,ca,col);
  }
  function sill(B,u,t,d,w,depth,col){
    const i=u-w/2,j=u+w/2;
    face(B,[point(i,t,d+depth),point(j,t,d+depth),point(j,t,d),point(i,t,d)],0,1,0,col);
  }
  function pane(u,t,d,w,h,id,mode=0){
    const index=g.win++,L=u-w/2;
    const emit=(a,b)=>W.v(...at(...point(L+w*a,t+h*b,d+.052)),
      -sa*c-ca*s,0,ca*c-sa*s,glass,7020,index+.146+a*.693,7853.162+b*.677);
    strip(W,u,t-.082,d+.017,w+.179,h+.161,shadow);
    W.q(emit(0,0),emit(1,0),emit(1,1),emit(0,1));
    if(!D)return;
    const frame=mode===1?chalk:milk;
    if(id%4)strip(D,u+(id%2?1:-1)*w*.324,t+.04,d+.076,
      w*.309,h*(mode===1?.89:.694),lining[id%5]);
    for(const side of sides)strip(D,u+side*w*.5,t-.12,d+.097,.085,h+.233,frame);
    strip(D,u,t+h*.744,d+.106,w,.079,frame);
    if(mode!==2)strip(D,u,t,d+.11,.068,h*.744,frame);
    sill(D,u,t-.105,d,w+.356,.296,chalk);
    strip(D,u,t-.194,d+.297,w+.356,.096,concrete);
  }
  return {pane,strip,sill,point};
}

// Split the centre at the two jambs. There is an open route from
// the square to the platform under the clerestory and the tower.
function mainHall(g,low){
  const {W,D,solid,face}=g;
  const mid=-11.09;
  for(const k of sides){
    solid(W,k*18.153,low,mid,29.16,cornice-low,22.18,milk);
    solid(W,k*6.21,cornice,mid,5.29,2.266,22.14,china);
  }
  solid(W,0,soffit,mid,7.18,crown-.46-soffit,22.17,chalk);
  solid(W,0,crown-.46,mid,8.15,.46,23.19,concrete);
  solid(W,0,low,mid,7.18,landing-.083-low,22.18,grit);
  face(W,[[-3.58,soffit,-22.18],[3.58,soffit,-22.18],
    [3.58,soffit,0],[-3.58,soffit,0]],0,-1,0,concrete);
  for(const k of sides){
    const v=k===1?0:-22.18,wall=facade(g,0,v,k);
    // Fronton with deep vertical fins and a recessed frame.
    solid(W,0,soffit,v+k*.198,8.31,10.187,1.03,china);
    solid(W,0,14.677,v+k*.276,7.18,3.329,.828,milk);
    solid(W,0,17.982,v+k*.545,8.487,.478,1.54,chalk);
    solid(W,0,5.299,v+k*1.214,8.87,.421,2.821,chalk);
    face(W,[[-4.43,5.299,v-1.41+k*1.214],[4.43,5.299,v-1.41+k*1.214],
      [4.43,5.299,v+1.41+k*1.214],[-4.43,5.299,v+1.41+k*1.214]],0,-1,0,course);
    for(const j of sides){
      // Two staggered piers flank the entrance. The taller one
      // merges into the panel above the wider fanlight.
      solid(W,j*5.268,landing,v+k*.009,2.554,14.715,1.15,milk);
      solid(W,j*7.422,landing,v-k*.092,2.137,13.86,1.151,chalk);
      solid(W,j*3.782,landing,v+k*.718,.644,4.285,1.472,concrete);
      solid(W,j*2.785,10.917,v+k*.697,.274,4.851,.347,china);
    }
    if(k===1){
      for(let i=0;i<4;i++)wall.pane((i-1.5)*1.413,7.003,.781,1.321,2.637,i,2);
    }else{
      wall.strip(W,0,6.53,.768,7.226,2.848,milk);
    }
    wall.strip(W,0,12.54,.777,2.984,3.925,chalk);
    wall.strip(W,0,12.72,.827,2.648,3.574,concrete);
    if(D)for(const i of sides){
      wall.strip(D,i*1.359,12.671,.891,.123,3.597,china);
      wall.strip(D,0,14.484+i*1.813,.917,2.88,.111,china);
    }
    for(const j of sides){
      // Six pairs of tall lights between shallow raised courses.
      wall.strip(W,j*20.479,landing,.049,24.482,.754,chalk);
      for(const t of [4.979,10.979]){
        wall.strip(W,j*20.479,t,.077,24.465,.214,concrete);
        wall.strip(W,j*20.479,t+.174,.136,24.425,.436,china);
        if(D)wall.sill(D,j*20.479,t+.605,.016,24.42,.17,milk);
      }
      solid(W,j*20.54,cornice-.2,v-k*.27,24.695,.307,.97,chalk);
      for(let i=0;i<6;i++){
        const u=j*(10.456+i*3.715);
        for(const floor of [0,1]){
          wall.pane(u,2.015+5.443*floor,.014,2.171,2.405+floor*.334,i+7*floor+(j+1)*4);
        }
      }
      for(let i=0;i<3;i++){
        const u=j*(12.313+i*7.43);
        solid(W,u,1.139,v+k*.061,.327,10.577,.518,china);
        if(D)wall.strip(D,u,1.199,.338,.126,10.539,milk);
        for(const t of [5.71,10.705]){
          wall.strip(W,u,t,.077,6.988,.269,milk);
          wall.strip(W,u,t-.024,.092,6.76,.088,concrete);
        }
      }
      solid(W,j*31.844,.41,v-k*.063,1.543,12.74,.822,chalk);
      if(D){
        for(const u of [29.49,31.092]){
          solid(D,j*u,1.204,v+k*.202,.134,10.66,.14,grit);
          for(const t of [1.91,5.99,10.337])wall.strip(D,j*u,t,.318,.218,.085,concrete);
        }
      }
    }
    // Two rows of service windows and a low durable skirting inside.
    const inner=facade(g,k*3.572,mid,0,k);
    inner.strip(W,0,landing,.02,22.188,.6,course);
    inner.strip(W,0,1.62,.03,22.188,.097,concrete);
    inner.strip(W,0,4.685,.019,22.188,.533,grit);
    for(let i=0;i<5;i++){
      inner.pane((i-2)*4.254,2.117,.072,2.836,2.203,i,1);
    }
  }
}

// Short returns at the east stair and unequal offices along the
// platform. Keep the jog in the north wing near the service doors.
const annex=[
  [-51.88,-32.63,-19.28,-1.88,9.12,4],
  [-88.34,-51.79,-17.52,-6.69,8.78,8],
  [32.63,60.35,-15.932,-4.31,9.4,6],
  [60.26,76.04,-18.21,-6.72,8.7,3],
  [75.92,87.55,-14.94,-4.25,8.31,2]
];
function wings(g,low){
  const {W,D,solid}=g;
  for(const [a,b,back,front,H,n] of annex){
    const u=(a+b)/2,v=(back+front)/2,w=b-a,depth=front-back;
    solid(W,u,low,v,w,H-low,depth,chalk);
    solid(W,u,H-.04,v,w+.418,.167,depth+.413,concrete);
    for(const k of sides){
      const z=k===1?front:back,wall=facade(g,u,z,k);
      wall.strip(W,0,landing,.041,w-.05,.657,concrete);
      wall.strip(W,0,H-1.072,.046,w,.372,milk);
      for(let i=0;i<n;i++){
        const q=(i+.5-n/2)*w/n;
        if(w>18&&w<30&&k===-1&&(u<0?i<2:i>=n-2))continue;
        for(const f of [0,1])wall.pane(q,1.99+f*3.467,.034,1.292,1.754,i*2+f);
      }
      if(D){
        for(const j of sides)wall.strip(D,j*(w/2-.33),.145,.199,.158,H-.161,china);
        if(w>17)solid(D,u,H+.09,v+k*depth*.249,1.17,.682,.841,concrete);
      }
    }
    if(w>18&&w<30){
      const arch=facade(g,u<0?b-4.375:a+4.375,back,-1);
      arcade(g,arch,back);
    }
  }
  for(const j of sides){
    const wall=facade(g,j===1?87.55:-88.34,j===1?-9.59:-12.1,0,-j);
    for(const t of [1.99,5.46])for(let i=-1;i<=1;i++)wall.pane(i*2.469,t,.162,1.211,1.714,2*i+3);
  }
}

// Paired half-round arches at the luggage doors. The lining turns
// back into each opening so it can also be seen along the platform.
function arcade(g,wall,z){
  const {W,D,face,solid}=g;
  const {point,strip}=wall;
  const [u]=point(0,0,0),spring=3.391,r=1.401;
  solid(W,u,5.142,z-.875,7.61,.217,2.107,milk);
  for(const j of [-1,0,1])solid(W,u+j*3.237,landing,z-1.511,.467,4.131,.692,china);
  for(const k of sides){
    const mid=k*1.618;
    strip(W,mid,1.019,.101,2.814,2.422,shadow);
    for(let i=0;i<8;i++){
      const a=i*PI/8,b=a+PI/8;
      const arc=(t,l,d)=>point(mid+l*cos(t),spring+l*sin(t),d);
      // The fanlight is set back at the door.
      face(W,[arc(a,.079,.102),arc(a,r,.102),arc(b,r,.102),arc(b,.079,.102)],0,0,-1,glass);
      face(W,[arc(a,r,1.866),arc(a,r+.287,1.866),arc(b,r+.287,1.866),
        arc(b,r,1.866)],0,0,-1,china);
      if(D){
        face(D,[arc(a,r,.997),arc(a,r,1.866),arc(b,r,1.866),arc(b,r,.997)],
          cos((a+b)/2),-sin((a+b)/2),0,concrete);
      }
    }
    if(!D)continue;
    strip(D,mid,1.012,.157,.083,2.409,grit);
    for(const side of sides){
      strip(D,mid+side*.7,1.87,.15,1.231,1.396,glass);
      strip(D,mid+side*.176,1.979,.181,.061,.434,concrete);
    }
  }
}

// Canopy w1573653047 follows the railway, 1.71 degrees off the hall.
// The pale ridge is visible on Sentinel-2. Roof pitch, Y frames and
// steelwork are estimates. The cantilever clears both contact wires.
const canopy=(u,v)=>[u-.02991*v,-49.416+.02991*u+v];
const postLine=6.241;
const piers=Array.from({length:20},(_,i)=>-202.5+13.77*i);
function shelter(g){
  const {W,D,face,solid}=g;
  const point=(u,h,v)=>{
    const [x,z]=canopy(u,v);
    return [x,h,z];
  };
  const a=-206.53,b=63.91;
  const ridge=9.487,eave=8.546;
  for(const k of sides){
    const l=k<0?-12:0,r=l+12;
    const h=k<0?eave:ridge,t=k<0?ridge:eave;
    const m=(h-t)/12,d=hypot(1,m);
    face(W,[point(a,t,r),point(b,t,r),point(b,h,l),point(a,h,l)],-.03*m/d,1/d,m/d,roof);
    face(W,[point(a,h-.097,l),point(b,h-.097,l),point(b,t-.097,r),point(a,t-.097,r)],
      .03*m/d,-1/d,-m/d,concrete);
    const i=k<0?b:a,j=k<0?a:b;
    face(W,[point(i,eave-.391,k*12),point(j,eave-.391,k*12),
      point(j,eave+.024,k*12),point(i,eave+.024,k*12)],-.0299*k,0,k,blue);
    for(const end of [a,b]){
      const sign=end===a?-1:1,left=sign<0?l:r,right=sign<0?r:l;
      const p=sign<0?h:t,q=sign<0?t:h;
      face(W,[point(end,p-.397,left),point(end,q-.397,right),
        point(end,q,right),point(end,p,left)],sign,0,.03*sign,steel);
    }
    if(!D)continue;
    for(let i=1;i<5;i++){
      const d=i/5,v=l+(r-l)*d,H=h+(t-h)*d-.092;
      face(D,[point(a,H,v-.09),point(b,H,v-.09),point(b,H,v+.09),point(a,H,v+.09)],0,-1,0,steel);
      face(D,[point(a,H-.15,v),point(b,H-.15,v),point(b,H,v),point(a,H,v)],-.03,0,1,steel);
    }
    for(let i=0;i<91;i++){
      const u=a+i*2.968;
      face(D,[point(u,t+.021,r),point(u+.117,t+.021,r),point(u+.117,h+.021,l),
        point(u,h+.021,l)],-.03*m/d,1/d,m/d,blue);
    }
  }
  for(const u of piers){
    const [x,z]=canopy(u,postLine);
    solid(W,x,.279,z,.511,7.942,.483,chalk);
    solid(W,x,.016,z,.793,1.625,.748,concrete);
    // Tapered girder, flush with the underside of both roof planes.
    for(const k of sides){
      for(const n of sides){
        const a=n>0?11.94:0,b=11.94-a,t=u+n*.18;
        const l=k===1?a:-b,r=k===1?b:-a;
        face(W,[point(t,7.812,l),point(t,7.812,r),
          point(t,9.398-abs(r)*.0784,r),point(t,9.398-abs(l)*.0784,l)],n,0,.0299*n,steel);
      }
      const a=u-k*.18,b=u+k*.18,v=k*11.94;
      face(W,[point(a,7.812,v),point(b,7.812,v),
        point(b,8.463,v),point(a,8.463,v)],-.03*k,0,k,steel);
    }
    face(W,[point(u-.18,7.812,-11.94),point(u+.18,7.812,-11.94),
      point(u+.18,7.812,11.94),point(u-.18,7.812,11.94)],0,-1,0,steel);
    if(!D)continue;
    for(const k of sides){
      const L=postLine+.18*k,R=postLine+3.912*k;
      const l=Math.min(L,R),r=Math.max(L,R);
      for(const sign of sides){
        const t=sign<0?l:r,v=sign<0?r:l;
        const y=t===L?5.466:7.416,h=v===L?5.466:7.416;
        face(D,[[x+sign*.18,y,-postLine+z+t],[x+sign*.18,h,-postLine+z+v],
          [x+sign*.18,h+.468,-postLine+z+v],[x+sign*.18,y+.468,-postLine+z+t]],sign,0,0,steel);
      }
      const from=postLine+k*.256,to=postLine+k*3.89;
      const z1=z-postLine+(k>0?from:to),z2=z-postLine+(k>0?to:from);
      const y1=k>0?5.456:7.421,y2=k>0?7.421:5.456;
      face(D,[[x-.18,y1,z1],[x+.18,y1,z1],[x+.18,y2,z2],[x-.18,y2,z2]],
        0,-.88,k*.474,steel);
    }
    solid(D,x,4.431,z,.562,.284,.5,blue);
    solid(D,x,7.601,z+.78,1.951,.134,.42,china);
  }
}

function contacts({at,win},coll){
  function add(p,h,under,windows=0){
    const pts=new Float32Array(p.length*2),xs=[],zs=[];
    for(const [i,[u,v]] of p.entries()){
      const [x,,z]=at(u,0,v);
      pts[i*2]=x;pts[i*2+1]=z;xs.push(x);zs.push(z);
    }
    const hit={pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),
      top:y+h,k:3,gw:false,win:windows,proceduralFacade:0};
    if(under!=null)Object.assign(hit,{bx:hit.x0,bz:hit.z0,rt:y+under});
    coll.push(hit);
  }
  const rect=(l,r,b,f,h,under,w)=>add([[l,b],[l,f],[r,f],[r,b]],h,under,w);
  // The lower edge of the lintel must also clear a person on the landing.
  for(const k of sides){
    const u=k*20.793;
    rect(u-11.946,u+11.946,-22.3,.152,cornice+.107,null,k===1?win:0);
    rect(k*6.186-2.671,k*6.186+2.671,-22.639,.461,15.086);
    for(const v of [-22.18,0]){
      rect(k*3.778-.334,k*3.778+.334,v-(v?1.461:.01),v+(v?.01:1.461),5.31);
    }
  }
  rect(-3.554,3.554,-23.488,1.333,crown,soffit);
  rect(-4.411,4.411,.125,2.625,5.72,5.3);
  rect(-4.411,4.411,-24.805,-22.305,5.72,5.3);
  for(const [l,r,b,f,height] of annex){
    rect(l,r,b-.08,f+.08,height+.127);
    if(r-l>18&&r-l<30){
      const u=l<0?r-4.375:l+4.375;
      rect(u-3.73,u+3.73,b-1.943,b+.03,5.359,5.142);
      for(const d of [-3.237,0,3.237])rect(u+d-.241,u+d+.241,b-1.862,b-1.162,5.151);
    }
  }
  for(let i=-6;i<6;i++){
    const l=i*2,r=l+2;
    add([canopy(-206.53,l),canopy(-206.53,r),canopy(63.91,r),canopy(63.91,l)],
      9.487-.0784*abs(l+1),7.808);
  }
  for(const u of piers){
    const [x,z]=canopy(u,postLine);
    rect(x-.379,x+.379,z-.379,z+.379,7.852);
  }
}
