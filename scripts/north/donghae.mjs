// Hamhung and the Paegun ridge. Both local frames face +Z.
// Plans, photographic comparisons and limits of the reconstruction accompany
// the two sites. No photograph or text from an information board is mapped.
import { PI, DEG, cos, sin, abs, hypot, mix, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], wood=0x63382b, green=0x436858, vermilion=0x993d30;
const panels={
  lotus:[7,4,4,118,118], bud:[7,126,4,185,63], tile:[7,192,4,251,63],
  vine:[7,126,69,252,118], lintel:[7,4,124,252,165], rail:[7,4,171,252,198],
  jewol:[7,4,204,109,250], grain:[7,116,204,252,250],
  board:[8,5,4,170,61], petal:[8,177,4,252,75], leaf:[8,5,68,102,198],
  band:[8,108,81,251,138], plaster:[8,108,143,251,198],
  pulji:[8,4,204,105,251], collar:[8,111,204,251,251],
};
function patch(m,key,a,b,c,d,color=0xffffff){
  const [cell,x,y,u,v]=panels[key];
  m.face(a,b,c,d,color,cell,[[x,v],[u,v],[u,y],[x,y]].map(
    ([p,q])=>[(p-2.304)/251.392,1-(q-2.304)/251.392]));
}
function paint(m,key,x,z,w,b,t,c){
  patch(m,key,[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c);
}
function panel(m,x,z,w,b,t,c){
  const a=x-w/2,d=x+w/2;
  m.face([a,b,z],[d,b,z],[d,t,z],[a,t,z],c);
}
// Projecting timber on a closed wall. The backing wall closes the inner face.
function trim(m,x,z,w,d,y,t,color){
  const a=x-w/2,b=x+w/2,e=z-d;
  panel(m,x,z,w,y,t,color);
  m.face([a,t,z],[b,t,z],[b,t,e],[a,t,e],tint(color,1.11));
  for(const q of [a,b])m.face([q,y,e],[q,y,z],[q,t,z],[q,t,e],tint(color,.85));
}
function walk(m,x,z,w,d,b,t,color,top=color){
  m.box(x,z,w,d,b,t,color,0,1,1,top);
  m.tread(x,z,w,d,t);
}
function overhead(m,x,z,w,d,y,t,step=1.27){
  // The walking camera checks vertical edges. Crossed strips also catch
  // upward turns inside a large covered area, away from its perimeter.
  if(!m.near)return;
  const n=Math.ceil(w/step),k=Math.ceil(d/step);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,t,y);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,t,y);
}
function roundPost(m,x,z,b,y,r,open){
  const c=open?vermilion:0x7a3b30;
  if(!m.near){
    panel(m,x,z,2*r,b,y,c);
    m.face([x,b,z-r],[x,b,z+r],[x,y,z+r],[x,y,z-r],c);
    return;
  }
  const s=r*1.384,k=s*.843,foot=b+(open?.123:.112);
  m.rect(x,z,2.06*s,2.06*s,y+.34,b-.059);
  m.ring(x,z,s,s,b-.016,k,k,foot-.035,0xada897,10,null);
  m.ring(x,z,k,k,foot-.035,k,k,foot,0xccc7b1,10,0xc8baa1);
  m.ring(x,z,r,r,foot,r*.851,r*.851,y,c,10,null);
  m.box(x,z,.315,.306,y-.072,y+.154,0x673429);
}
// A short cut-back corbel, a transverse arm and an upturned nose on every
// tier. The open gallery uses one tier, the hermitage has three.
function corbel(m,x,z,y,tiers){
  for(let i=0;i<tiers;i++){
    const h=y+i*.187,b=.279+.117*i,w=.616+i*.286,d=.412+i*.163;
    const c=i===1?0x794738:green;
    m.box(x,z+b,w,.142,h+.046,h+.151,c);
    m.box(x,z+.5*d,.212,d+.12,h,h+.128,0x355547);
    const x0=x-.082,x1=x+.082,z0=z+d-.086,z1=z+d+.212;
    const a=u=>[u,h+.037,z0],q=u=>[u,h+.079,z1-.046];
    const p=u=>[u,h+.253,z1],r=u=>[u,h+.161,z0];
    for(const u of [x0,x1])m.face(a(u),q(u),p(u),r(u),0x588068);
    m.face(r(x0),p(x0),p(x1),r(x1),0x697e5c);
    m.face(a(x0),a(x1),q(x1),q(x0),0x30483d);
    patch(m,tiers===1?'bud':'petal',q(x0),q(x1),p(x1),p(x0),0xe1d9bd);
    if(tiers===3)paint(m,'collar',x,z+b+.109,w-.033,h+.057,h+.143,0xbab7ab);
  }
}
function lintels(m,xs,z,y,open){
  const w=xs.at(-1)-xs[0],r=open?.594:.894;
  if(!m.near){
    panel(m,0,z+.206,w+.63,y-.086,y+r,open?0x426654:0x4b594b);
    return;
  }
  const top=y+r;
  m.box(0,z,w+.677,.351,y-.066,y+.204,open?0x425749:0x594535);
  m.box(0,z,w+.512,.266,y+.172,top-.117,open?0x668365:0x424a37);
  m.box(0,z,w+.896,.478,top-.153,top+.014,0x385a53);
  m.box(0,z+.37,w+.927,.318,top-.079,top+.066,0x6a4232);
  m.rect(0,z+.146,w+.963,.968,top+.223,y-.17);
  m.rect(0,z,w+.834,.481,top+.153,y-.253);
  for(let i=0;i<xs.length;i++){
    const u=xs[i];
    corbel(m,u,z,y+.031,open?1:3);
    if(!i)continue;
    const span=u-xs[i-1],cx=u-span/2;
    paint(m,open?'lintel':'band',cx,z+.201,span-.174,y-.058,y+.184,open?0xf6f0dc:0xc8c2b4);
    paint(m,open?'vine':'collar',cx,z+.163,span-.192,y+.211,top-.176,open?0xcccdb6:0xb5af93);
    paint(m,open?'lintel':'collar',cx,z+.262,span-.157,top-.142,top+.008,0xd7d1be);
    if(open){
      m.frame(cx,z,PI,()=>{
        paint(m,'lintel',0,.196,span-.228,y-.061,y+.183,0xddd7b9);
        paint(m,'vine',0,.154,span-.239,y+.216,top-.168,0xbec1a2);
        paint(m,'rail',0,.262,span-.225,top-.136,top+.007,0xb6aca1);
      });
    }
    const n=Math.ceil(span/.84);
    for(let j=1;j<n;j++){
      const x=u-j*span/n;
      trim(m,x,z+.314,.187,.218,top-.317,top-.185,0x754838);
      trim(m,x,z+.337,.305,.214,top-.219,top-.094,0x395d51);
      paint(m,open?'bud':'petal',x,z+.362,.148,top-.261,top-.116,0xe4d4b9);
    }
  }
}

// Separate half hips stop below each gable. The tile rolls and the two
// courses of exposed rafters follow the same eave curve as the fascia.
function doubleEaves(m,open) {
  const [a,b,y,h,lift,gable]=open?[6.948,4.511,5.442,2.316,.556,4.786]:
    [7.664,5.814,4.955,3.197,.449,4.818];
  const cut=open?.403:.379,tile=open?0x77756d:0x58534b;
  const mortar=open?0xccc5a9:0x766f5e,shade=open?0x365d50:0x3b483e;
  function pitch(u,v,s){
    const t=u*2-1,r=a-(a-gable)*Math.min(1,v/cut);
    return [t*r,y+h*(.36*v+.64*v*v)+lift*t**6*(1-.44*v),s*b*(1-v)];
  }
  function end(u,v,s){
    const [x,q,z]=pitch(1,v,1),t=u*2-1;
    return [s*x,q-lift*(1-t**4)*(1-v/cut),t*z];
  }
  function skin(s,side){
    const P=side?end:pitch;
    const n=m.near?(side?8:12):(side?4:6);
    const rows=m.near?[0,cut*.522,cut,.693,1]:[0,cut,1];
    if(side)rows.splice(m.near?3:2);
    const width=side?b*2:a*2,dots=Math.round(width/n/.293);
    const down=([x,t,z],gap)=>[x,t-gap,z];
    const inner=([x,t,z])=>[x*.717,y+.036+(t-y)*.25,z*.702];

    for(let i=0;i<n;i++){
      const p=j=>P(i/n,rows[j],s),q=j=>P((i+1)/n,rows[j],s);
      const r=p(0),u=q(0);
      for(let j=1;j<rows.length;j++){
        const x=p(j-1),v=q(j-1),t=p(j),w=q(j);
        const c=tint(tile,.946+.027*j+.035*(i%2));
        if(m.near)m.wall(x,v,t,w,c,TEX.tile,dots,hypot(x[0]-t[0],x[2]-t[2])/.514);
        else m.face(x,v,w,t,tint(c,.882));
      }
      m.face(r,u,down(u,.216),down(r,.216),0x3c3936);
      m.face(down(r,.216),down(u,.216),inner(u),inner(r),shade);
      if(!m.near)continue;
      m.face(down(r,.222),down(u,.222),down(u,.283),down(r,.283),open?0x743a2a:0x5b3930);
      for(let j=0;j<dots;j++){
        const t=(j+.5)/dots,[x,h0,z]=mix(r,u,t);
        const point=(v,w,k)=>[x+(side?s*k:v),h0+w,z+(side?v:s*k)];
        // A half-round end tile projects from the first roll. The
        // shoulders bend back into the roof instead of floating in front.
        const rim=(u,v)=>point(u,v,.046);
        const a=rim(-.086,-.054),b=rim(.086,-.054);
        const A=rim(-.09,.023),B=rim(.09,.023),C=rim(-.04,.083),D=rim(.04,.083);
        if(open)patch(m,'tile',a,b,B,A);
        else m.face(a,b,B,A,0x433f39);
        m.face(A,B,D,C,tint(tile,.881));
        const peak=point(0,.083,-.074);
        m.tri(C,D,peak,tint(tile,1.126));
        m.face(point(-.079,.002,-.035),A,C,peak,tint(tile,1.14));
        m.face(B,point(.079,.002,-.035),peak,D,tint(tile,.813));
        m.tri(a,A,point(-.079,-.024,-.019),0x3e3934);
        m.tri(b,B,point(.079,-.024,-.019),0x413a35);
        // Two narrow planes form each projecting ridge so the highlight
        // remains visible from a grazing angle across the eaves.
        for(let k=1;k<rows.length;k++){
          const l=k-1;
          const at=(i,v,w)=>{
            const f=mix(p(i),q(i),t);
            return [f[0]+(side?0:v),f[1]+w,f[2]+(side?v:0)];
          };
          const weather=.965+.083*cos(i*5+j*7.318+k*1.73);
          m.face(at(l,-.074,.014),at(l,0,.093),at(k,0,.093),at(k,-.074,.014),tint(tile,1.29*weather));
          m.face(at(l,0,.093),at(l,.074,.014),at(k,.074,.014),at(k,0,.093),tint(tile,.652*weather));
        }
        if(j%2)continue;
        const tip=point(0,-.249,-.093);
        const core=inner([x,h0,z]);
        const low=down(core,.218);
        m.beam(tip,core,.135,open?0x6b8f70:0x5e6854);
        const stop=down(mix(tip,core,.214),.165);
        m.beam(stop,low,.169,shade);
        const square=(u,p,w)=>{
          const [a,b,c]=u;
          return [a+(side?s*.036:p),b+w,c+(side?p:s*.036)];
        };
        for(const a of [tip,stop]){
          const corners=[square(a,-.086,-.084),square(a,.086,-.084),square(a,.086,.086),square(a,-.086,.086)];
          patch(m,open?'bud':'petal',...corners,a===tip?0xe7dabc:0xf5ead1);
        }
      }
    }
  }
  for(const s of sides){
    skin(s,false);skin(s,true);
    const base=pitch((1+s)/2,cut,1),peak=pitch((1+s)/2,1,1);
    const back=[base[0],base[1],-base[2]];
    m.tri(base,back,peak,0x776550);
    if(m.near){
      m.frame(base[0]+s*.024,0,-s*PI/2,()=>{
        const dz=base[2]/8;
        for(let i=-7;i<=7;i++){
          const t=peak[1]-(peak[1]-base[1])*abs(i)/8;
          panel(m,i*dz,0,dz*.584,base[1]+.032,t-.044,0x4e4438);
        }
        m.box(0,.106,.153,.161,base[1],peak[1],green);
        paint(m,open?'bud':'petal',0,.221,.409,base[1]+.052,base[1]+.465);
        m.box(0,.019,base[2]*2+.032,.127,base[1]-.039,base[1]+.093,tile);
      });
    }
    const arc=m.near?[0,.2,cut,.693,1]:[0,cut,1];
    for(const t of sides){
      const f=v=>pitch((1+s)/2,v,t);
      for(let i=1;i<arc.length;i++){
        const a=f(arc[i-1]),b=f(arc[i]);
        m.beam(a,b,m.near?.263:.24,mortar);
        if(m.near&&i>2)m.beam([a[0],a[1]-.111,a[2]],[b[0],b[1]-.111,b[2]],.33,0x4e514c);
      }
      if(!m.near)continue;
      const [x,q,z]=f(0);
      m.beam([x*.972,q-.03,z*.956],[x,q+.294,z],.225,mortar);
      m.box(x,z,.192,.22,q+.193,q+.347,open?0xd2ccb3:0x656256);
    }
  }
  const ridge=x=>pitch((x+1)/2,1,1);
  if(m.near){
    for(let j=-6;j<6;j++){
      const p=ridge(j/6),q=ridge((j+1)/6);
      m.beam(p,q,.426,open?0xb6ad96:0x585248);
      const top=([x,t,z])=>[x,t+.17,z];
      m.beam(top(p),top(q),.212,mortar);
    }
    for(const s of sides){
      const [x,t]=ridge(s);
      m.box(x,0,.203,.474,t-.144,t+.33,mortar);
      m.beam([x-s*.237,t+.211,0],[x+s*.038,t+.409,0],.147,mortar);
    }
  }else {
    const p=ridge(0);
    for(const s of sides){
      const [x,t]=ridge(s);
      const a=[0,p[1]+.071,0],b=[.68*x,p[1]+.102,0];
      m.beam(a,b,.372,mortar);
      m.beam(b,[x,t+.231,0],.372,mortar);
      panel(m,x,0,.307,t-.017,t+.453,mortar);
    }
  }
  overhead(m,0,0,a*2+.222,b*2+.225,y-.729,y+h+.841);
  if(!open)overhead(m,0,0,14.47,10.822,3.523,4.693,.894);
}

// A low decorated parapet runs outside the columns. The inner balustrade
// at the stair opening is higher and has open vertical slats.
function parapet(m,x,z,w,y,n,stair=false){
  const top=y+(stair?.826:.327),color=stair?wood:0x553027;
  if(!m.near)return panel(m,x,z,w,y,top,color);
  m.rect(x,z,w+.021,.167,y+.939,y-.029);
  m.box(x,z,w,.146,top-.073,top,color);
  m.box(x,z,w-.018,.122,y+.013,y+.091,color);
  const pitch=w/n;
  for(let j=0;j<n;j++){
    const a=x+(j-n/2)*pitch;
    if(stair){
      m.box(a,z,.081,.092,y+.041,top-.056,0x7b4736);
      continue;
    }
    paint(m,'rail',a+pitch/2,z,pitch,y+.065,top-.068);
    m.box(a,z,.059,.097,y+.048,top-.041,0x46362d);
  }
}
function jewolStair(m){
  const y=2.5,base=.114,left=-3.176,right=1.036,a=-2.284,b=-.568;
  const w=right-left,d=b-a,x=(left+right)/2,z=(a+b)/2;
  // Four independent walking planes leave a real opening for the stair.
  // Apart from the cut-out, the paved ground floor remains accessible.
  function gallery(x0,x1,z0,z1){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
    m.loft(x,z,w,d,y,y-.341);
    m.box(x,z,w,d,y-.217,y-.018,0x733c2e,0,1,1,0x704532);
    if(!m.near)return;
    overhead(m,x,z,w,d,y-.648,y-.011,.636);
    const n=Math.ceil(d/.322);
    for(let i=0;i<n;i++){
      const u=z0+d*i/n,v=z0+d*(i+1)/n-.024;
      patch(m,'grain',[x0,y,u],[x1,y,u],[x1,y,v],[x0,y,v],tint(0xefdfc8,.944+.058*sin(i*3.689+x)));
    }
    const k=Math.ceil(w/.873);
    for(let j=0;j<k;j++)m.box(x0+w*(j+.5)/k,z,.127,d-.029,y-.351,y-.204,0x643a2e);
  }
  gallery(-5.59,5.59,b,3.24);
  gallery(-5.59,5.59,-3.24,a);
  gallery(-5.59,left,a,b);
  gallery(right,5.59,a,b);
  const n=m.near?13:4;
  for(let i=0;i<n;i++){
    const h=base+(y-base)*(i+1)/n,x0=left+(i+.5)*w/n;
    walk(m,x0,z,w/n,d,h-(m.near?.098:.517),h,wood,0x986244);
    if(!m.near)continue;
    const q=x0-w/(2*n);
    m.box(q+.064,z,.083,d-.042,h-.063,h+.022,0xb17a51);
  }
  if(m.near){
    // The dark panel under the final landing is visible from outside.
    m.rect(right+.077,z,.167,d+.109,y-.104,base);
    m.box(right+.053,z,.121,d+.056,base,y-.212,0x54372b);
    for(let j=0;j<8;j++){
      const v=a+d*(j+.5)/8;
      m.box(right+.126,v,.081,.167,base+.066,y-.245,tint(0x744834,1+.071*sin(j*4.5)));
    }
    for(const v of [a-.038,b+.038]){
      const rise=x=>base+(x-left)*(y-base)/w;
      m.rect(x,v,w+.185,.184,y+.888,.067);
      m.beam([left,base+.018,v],[right,y+.031,v],.169,wood);
      m.beam([left,base+.857,v],[right,y+.822,v],.091,0x563124);
      for(let i=0;i<=4;i++){
        const u=left+w*i/4;
        m.box(u,v,.103,.118,rise(u)-.021,rise(u)+.881,0x6c3528);
      }
    }
    for(const s of sides){
      const q=z+s*.608;
      m.beam([left+.071,base+.032,q],[right,y-.12,q],.168,0x60372a);
      m.beam([right-.094,base+.069,q],[right-1.189,y-.731,q],.132,0x724034);
    }
    m.frame(left-.086,z,PI/2,()=>parapet(m,0,0,d+.117,y,5,true));
    for(const v of [a-.092,b+.099])parapet(m,x,v,w+.071,y,11,true);
  }
}
function jewolCeiling(m){
  // Lotus coffers cover the high central part only. Exposed rafters,
  // cross beams and purlins surround the inset on the four sides.
  const y=5.771,x0=-4.202,z0=-1.46;
  const width=-2*x0,depth=-2*z0;
  if(!m.near)return m.box(0,0,10.887,6.44,5.03,5.512,0x435849);
  m.box(0,0,10.657,6.179,y+.107,y+.166,0x385143);
  const n=11,k=4,dx=width/n,dz=depth/k;
  m.box(0,0,width+.117,depth+.119,y+.069,y+.131,wood);
  for(let i=0;i<n;i++){
    for(let j=0;j<k;j++){
      const a=x0+dx*i+.038,b=a+dx-.076,c=z0+dz*j+.04,d=c+dz-.078;
      patch(m,'lotus',[a,y,c],[b,y,c],[b,y,d],[a,y,d],(i+j)%2?0xdacdb2:0xf9ebda);
    }
  }
  for(let i=0;i<=n;i++)m.box(x0+i*dx,0,.064,depth+.065,y-.1,y+.036,0x814534);
  for(let j=0;j<=k;j++)m.box(0,z0+j*dz,width+.088,.062,y-.063,y+.032,0x3f7663);
  for(const s of sides){
    m.box(0,s*1.593,10.53,.229,y-.263,y+.043,green);
    m.frame(0,0,s===1?0:PI,()=>{
      paint(m,'lintel',0,1.732,10.467,y-.246,y-.014);
      paint(m,'lintel',0,1.448,10.467,y-.253,y-.013,0xc3bba6);
      m.box(0,2.226,10.717,.242,5.191,5.352,0x6a3f35);
      for(let j=-13;j<=13;j++){
        const x=j*.389;
        m.beam([x,5.32,2.912],[x,y-.07,1.61],.123,j%2?0x54806b:0x48705c);
      }
    });
    m.box(s*4.317,0,.198,5.934,y-.321,y+.056,green);
    for(let j=-4;j<=4;j++)m.beam([s*5.231,5.27,j*.361],[s*4.306,y-.119,j*.361],.146,0x54806b);
    for(const t of sides)m.beam([s*5.32,5.022,t*2.938],[s*4.289,y-.212,t*1.522],.207,green);
  }
  for(const x of [-5.15,-5.15/3,5.15/3,5.15]){
    m.box(x,0,.231,6.334,4.981,5.272,0x34584d);
    for(const s of sides){
      m.box(x,s*1.569,.246,.213,5.259,y-.122,0x9a503a);
      m.box(x,s*1.569,.393,.285,5.383,5.514,green);
      paint(m,'bud',x,s*1.569+.173,.184,5.331,5.509,0xd2ccb2);
    }
  }
}
function graniteFloor(m){
  walk(m,0,0,11.751,6.926,-.201,.114,0x9b917c,0x7a776c);
  if(!m.near)return;
  for(let j=0;j<10;j++)for(let i=0;i<11;i++){
    const x=-5.85+i*11.7/11,z=-3.459+j*.691;
    const c=tint(0xbdb5a1,.974+.071*sin(3.855*i+7.342*j));
    m.face([x,.138,z],[x+1.032,.138,z],[x+1.032,.138,z+.662],[x,.138,z+.662],c);
  }
}
// The published span is 10.3 by 5.6 m at the column lines, three bays on
// each side. The upper timber deck is 2.5 m above the yard.
export function hamhungJewol(m){
  graniteFloor(m);
  jewolStair(m);
  for(const angle of [0,PI,-PI/2,PI/2]){
    const short=abs(angle)===PI/2,w=short?5.6:10.3,z=short?5.15:2.8;
    const xs=[-w/2,-w/6,w/6,w/2];
    m.frame(0,0,angle,()=>{
      for(let j=0;j<3;j++)roundPost(m,xs[j],z,.126,4.613,.218,true);
      lintels(m,xs,z,4.574,true);
      parapet(m,0,z+.351,short?6.286:11.079,2.5,short?6:10);
      if(!m.near)return;
      m.box(0,z+.047,w+.763,.177,2.089,2.325,wood);
      m.box(0,z+.397,w+.883,.189,2.231,2.462,0x803c2c);
      m.rect(0,z+.441,w+1.146,.343,2.506,1.954);
      for(let j=0;j<3;j++)m.box(xs[j],z+.364,.42,.32,2.199,2.514,0x673325);
    });
  }
  jewolCeiling(m);
  doubleEaves(m,true);
  jewolGreen(m);
}

// A small marker is visible at each site. Only the place name is readable
// in this model. The light strokes below it do not reproduce a notice.
function marker(m,x,z,angle,pulji=false) {
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    const w=pulji?.927:1.173,h=pulji?.939:1.041;
    const c=pulji?0xd7d4c5:0xaca895;
    m.rect(0,0,w+.203,.468,h+.094);
    m.box(0,0,w+.139,.426,-.124,.212,0x948879);
    for(const s of sides)m.box(w*s*.349,0,.133,.197,.186,.469,0x8d897f);
    m.box(0,0,w,.123,.39,h,c);
    paint(m,pulji?'pulji':'jewol',0,.086,w-.061,.419,h-.027);
    if(!pulji)return;
    m.rect(-1.153,0,.719,.449,.981);
    m.box(-1.129,0,.249,.23,-.088,.943,0x726559);
    m.box(-1.166,.071,.561,.106,.162,.583,0xd4cfc0);
    for(let j=0;j<4;j++)panel(m,-1.166,.153,.407-j%2*.083,.242+j*.071,.266+j*.071,0x8b8678);
  });
}
function spray(m,x,z,y,w,d,h,c,n) {
  const p=[];
  for(let i=0;i<n;i++){
    const t=2*PI*i/n,r=1+.163*sin(i*4.917+2.32*x);
    p.push([x+r*w*cos(t),y+h*(.452+.112*cos(i+z)),z+r*d*sin(t)]);
  }
  for(let i=0;i<n;i++){
    const u=p[i],v=p[(i+1)%n];
    m.tri([x+.096*w,y+h,z-.125*d],u,v,tint(c,1+.097*cos(i*5.618+x)));
    m.tri(v,u,[x,y,z],tint(c,.736+.063*cos(i*3.693+z)));
  }
}
// A tapered limb follows one or two bends. Its narrow end converges to
// one vertex, so omitting the seasonal leaf range still leaves a fine tip.
function bough(m,nodes,radii,bark,sides=3){
  const [x,y,z]=nodes[0],[u,v,w]=nodes.at(-1);
  const a=Math.atan2(w-z,u-x),b=Math.atan2(v-y,hypot(u-x,w-z));
  const p=(j,i)=>{
    const [x,y,z]=nodes[j],r=radii[j],t=i*2*PI/sides+.48;
    const s=r*sin(t),c=r*cos(t);
    return [x-c*sin(a)-s*cos(a)*sin(b),y+s*cos(b),z+c*cos(a)-s*sin(a)*sin(b)];
  };
  for(let i=0;i<sides;i++){
    const c=tint(bark,.927+.118*cos(2*PI*i/sides+.714));
    for(let j=1;j<nodes.length;j++){
      const a=p(j-1,i),b=p(j-1,i+1);
      if(!radii[j])m.tri(a,b,nodes[j],c);
      else m.face(a,b,p(j,i+1),p(j,i),c);
    }
  }
}
// Two intersecting tapered faces keep fine twigs visible from either side.
// Their bases are wide enough to survive the 2 cm mesh grid.
function twig(m,p,q,bark,r=.029){
  const [x,y,z]=p,a=Math.atan2(q[2]-z,q[0]-x);
  const b=Math.atan2(q[1]-y,hypot(q[0]-x,q[2]-z));
  const u=r*sin(a),v=r*cos(a),h=r*cos(b);
  m.tri([x+u,y,z-v],[x-u,y,z+v],q,bark);
  m.tri([x-v*sin(b),y+h,z-u*sin(b)],[x+v*sin(b),y-h,z+u*sin(b)],q,bark);
}
// Separate the winding spur and its flattened fans. A broken fringe of
// twigs keeps the silhouette open even in front of the winter sky.
function pineSprig(m,from,to,q,h,a,c,bark) {
  const [x,y,z]=to;
  const joint=mix(from,to,.566);
  joint[1]-=.037*h;
  joint[0]+=.135*q*sin(a);
  bough(m,[from,joint,to],[.081,.051,0],bark);
  for(const side of [-1,0,1]){
    const theta=a+side*(.805+.37*cos(a+z)),l=side?.687:.926;
    const reach=q*l*(.94+.163*cos(11.18*a+z+side));
    const center=[x+q*(.49*cos(theta)-.27*cos(a)),y+.026*h*(1+sin(x+side*1.967)),z+q*(.52*sin(theta)-.31*sin(a))];
    const branch=side?joint:mix(joint,to,.681);
    twig(m,branch,center,bark,.036);
    const top=[center[0]+.129*reach*cos(theta),center[1]+.071*h,center[2]+.158*reach*sin(theta)];
    const low=[center[0],center[1]-.027*h,center[2]];
    const edge=j=>{
      const i=j%10,t=theta+2*PI*i/10;
      const r=reach*((i%2?.597:.976)+.127*sin(i*41+z+side));
      return [center[0]+r*cos(t),center[1]+h*(.007-.025*(i%2)+.011*sin(3*t+x)),center[2]+r*.851*sin(t)];
    };
    for(let j=0;j<10;j++){
      const u=edge(j),v=edge(j+1);
      const bright=.96+.194*cos(j*2+theta)+.055*side;
      m.tri(u,top,v,tint(c,bright));
      m.tri(v,low,u,tint(c,.638+.096*sin(j+x)));
      if(j%2===0){
        const w=mix(top,u,.774);
        m.tri(v,w,[u[0]+.146*cos(theta+j),u[1]-.078,u[2]+.143*sin(theta+j)],tint(c,bright*.894));
      }
    }
  }
}
function tree(m,x,z,b,h,sway,pine=false){
  const bark=pine?0x574234:0x635548;
  const root=[x,b-.451,z],knee=[x+sway*.39,b+h*.374,z+.194],tip=[x+sway,b+h*.892,z-.258];
  const r=h*(pine?.178:.187);
  if(!m.near){
    if(pine)m.beam(root,tip,.299,bark);
    else {
      bough(m,[root,knee,tip],[.21,.149,0],bark);
      for(let j=0;j<3;j++){
        const a=x+j*2.0944;
        twig(m,knee,[x+sway+.174*h*cos(a),b+h*(.725+.079*sin(a)),z+.172*h*sin(a)],bark,.094);
      }
    }
    if(pine)spray(m,tip[0],z,b+h*.301,r*1.533,r*1.421,h*.713,0x3c5939,6);
    else m.foliage(()=>spray(m,tip[0],z,b+h*.456,r*1.57,r*1.52,h*.55,0x658147,6));
    return;
  }
  m.rect(x+.245*sway,z,.858+abs(sway)*.493,.949,b+h*.61);
  overhead(m,x+sway,z,h*.797,h*.778,b+h*.261,b+h*1.119,1.822);
  const lead=mix(knee,tip,.438);
  lead[0]+=.187*sin(x);lead[2]+=.231*cos(z);
  if(pine){
    bough(m,[root,knee,lead,tip],[.203,.149,.104,.041],bark,6);
  }else {
    const crown=[tip[0]+.387*sin(z),tip[1]+.045*h,tip[2]+.326*cos(x)];
    bough(m,[root,knee,lead,tip,crown],[.228,.184,.132,.057,0],bark,6);
    for(const s of sides)twig(m,mix(lead,tip,.651),
      [tip[0]+.078*h*s,tip[1]+.072*h,tip[2]+.083*h*cos(x)*s],bark,.043);
  }
  const n=pine?9:7;
  for(let i=0;i<n;i++){
    const a=i*2.4+x*.358,k=.84+.155*cos(i*.815+z);
    const t=.22+.71*i/n,y=b+h*(pine?.403+.506*i/n:.531+.369*i/n);
    const q=r*k*(pine?1.341-.781*t:1.115);
    const u=x+sway+q*cos(a),v=z+q*sin(a),fork=[u,y,v];
    if(pine){
      const green=tint(0x4f744d,.941+.152*cos(i*4.26+z));
      pineSprig(m,mix(knee,tip,t-.217),fork,q,h,a,green,bark);
    }else {
      const p=[u+.596*r*cos(a+.84),y+.096*h,v+.619*r*sin(a+.84)];
      const d=[u+.357*r*cos(a-1.18),y+.132*h,v+.413*r*sin(a-1.18)];
      const f=.146+.694*i/n;
      const origin=f<.438?mix(knee,lead,f/.438):mix(lead,tip,(f-.438)/.562);
      const elbow=mix(origin,fork,.518);
      elbow[0]+=.194*cos(a);elbow[1]+=.168*sin(4*a);elbow[2]-=.196*sin(a);
      const end=[u+.917*r*cos(a+.614),y+.134*h,v+.847*r*sin(a+.614)];
      bough(m,[origin,elbow,fork,p,end],[.087,.063,.049,.031,0],bark);
      bough(m,[fork,mix(fork,d,.514),d],[.046,.033,0],bark);
      const at=(origin,a,k,y)=>[origin[0]+k*r*cos(a),origin[1]+y*h,origin[2]+k*r*sin(a)];
      twig(m,elbow,at(elbow,a-1.172,.667,.088),bark,.045);
      twig(m,elbow,at(elbow,a+.751,.373,.129),bark);
      twig(m,p,at(p,a+1.649,.34,.041),bark);
      twig(m,mix(fork,p,.571),at(p,a-.19,.368,.015),bark);
      twig(m,mix(fork,d,.641),at(d,a-1.896,.427,.007),bark);
      twig(m,mix(fork,d,.329),at(d,a-.683,.293,-.011),bark);
      m.foliage(()=>{
        const c=tint(0x678543,.926+.141*sin(4.372*i+z));
        spray(m,u,v,y-.129*h,q*1.127,q*1.08,.263*h,c,7);
        spray(m,p[0],p[2],y-.036*h,q*.743,q*.857,.204*h,tint(c,1.096),6);
        spray(m,d[0],d[2],y+.002*h,q*.693,q*.714,.169*h,tint(c,1.044),5);
      });
    }
  }
}
function sapling(m,x,z,h) {
  if(!m.near)return;
  const lean=.18*cos(x+z),bark=0x725a3e;
  m.rect(x,z,1.031,1.034,h+.257);
  bough(m,[[x,-.112,z],[x+lean*.627,h*.607,z],[x+lean,h*1.023,z-.032]],[.068,.044,0],bark);
  for(let i=0;i<5;i++){
    const t=i*2.4,v=h*(.491+.114*i);
    const a=x+lean*v/h,u=a+.248*cos(t),b=z+.234*sin(t);
    twig(m,[a,v-.287,z],[u,v+.105,b],bark);
    twig(m,[(a+u)/2,v-.086,(z+b)/2],[u+.098*sin(t),v+.042,b+.094*cos(t)],bark);
    m.foliage(()=>spray(m,u,b,v-.118,.226,.19,.364,0x839552,5));
  }
}
function jewolGreen(m) {
  tree(m,-8.93,-11.88,0,12.75,-1.116);
  tree(m,2.781,-11.9,.038,15.4,.761);
  tree(m,13.62,-5.22,.068,9.85,-.391);
  tree(m,-12.82,1.71,0,11.65,-1.329);
  tree(m,-12.74,14.295,-.117,10.52,.875);
  tree(m,11.78,16.74,-.096,9.481,.792);
  marker(m,3.983,6.663,-.72);
  for(let i=0;i<5;i++)sapling(m,-5.19+i*.125,5.024+i*1.239,1.85+.529*cos(i*4.816));
  for(let i=0;i<4;i++)sapling(m,10.331+i*.123,-1.2+i*1.684,2.524+.293*sin(i));
  if(!m.near)return;
  // Slender evergreen shrubs stand in front of the leaf-bearing saplings.
  for(let i=0;i<7;i++){
    const x=-4.427+i*1.514,z=-9.016-.054*i,h=1.07+.302*cos(i*3.93);
    m.rect(x,z,.69,.711,h+.061);
    m.beam([x,-.065,z],[x,.273,z],.087,0x715741);
    m.ring(x,z,.291,.26,.127,.391,.351,h*.385,0x475f33,6,null);
    m.ring(x,z,.391,.351,h*.385,.085,.074,h,0x566d37,6,0x6b803d);
  }
  // Warm pale ground beneath the pavilion. Keep the perimeter footway free.
  const q=[[-6.171,-4.527],[-1.43,-4.773],[5.322,-4.348],[6.142,-3.627],
    [6.088,4.178],[4.419,5.211],[3.36,7.868],[1.721,10.749],[-.139,10.874],
    [-1.512,7.337],[-5.936,4.373]];
  for(let i=0;i<q.length;i++){
    const [a,b]=q[i],[c,d]=q[(i+1)%q.length];
    m.tri([0,.038,0],[a,.036,b],[c,.036,d],tint(0xbba882,.979+.018*sin(i*2)));
  }
}

// Pulji. The published view from the left distinguishes the small high
// window from the three recessed door openings and the plain outer bay.
function monkBay(m,x,z,w,door,window) {
  const b=1.568,t=3.462,c=0x73392c;
  const opening=door?(w>2?.717:.665):.322;
  const span=w*opening;
  if(!m.near){
    if(door||window)panel(m,x,z+.067,span,door?1.68:2.48,door?3.317:3.106,0x37463b);
    return;
  }
  paint(m,'plaster',x,z-.023,w-.05,b,t);
  trim(m,x,z+.059,w-.08,.146,b-.067,b+.091,0x6e4834);
  trim(m,x,z+.084,w-.05,.198,t-.136,t+.015,c);
  if(!(door||window)){
    trim(m,x,z+.031,.079,.081,b+.052,t-.11,c);
    return;
  }
  const y=door?1.711:2.472,h=door?3.329:3.061;
  const u=span/2;
  panel(m,x,z+.018,span+.089,y-.039,h+.038,0x241f1b);
  for(const s of sides){
    const q=x+s*(u+.059),p=x+s*(u-.028);
    trim(m,q,z+.151,.109,.195,b,t,c);
    panel(m,p,z+.064,.064,y,h,0x493026);
    trim(m,x+s*(u+.142),z+.119,.047,.168,y-.14,h+.123,0x8b503a);
  }
  trim(m,x,z+.159,span+.18,.211,y-.092,y+.024,c);
  trim(m,x,z+.18,span+.29,.225,h-.038,h+.103,c);
  const n=door?(w>2?4:2):3;
  for(let i=0;i<n;i++){
    const step=(span-.113)/n,center=x+step*(i+.5-n/2),l=center-step/2;
    // Dark backing remains opaque behind the painted lattice.
    if(door){
      trim(m,center,z+.073,step-.034,.061,y+.041,y+.236,0x71402e);
      paint(m,'leaf',center,z+.056,step-.044,y+.238,h-.05,0xb8bda8);
      for(const k of [y+.221,y+.898])panel(m,center,z+.091,step-.027,k,k+.032,0x815039);
      if(i===n/2){
        const px=l+.081;
        panel(m,px,z+.099,.063,y+.686,y+.806,0x262f28);
        panel(m,px,z+.126,.039,y+.732,y+.786,0xc69b58);
      }
    }else paint(m,'leaf',center,z+.046,step-.034,y+.045,h-.041,0xe0d1b8);
    if(i)trim(m,l,z+.085,.048,.062,y+.015,h-.013,0x664435);
  }
}
function puljiHall(m) {
  const w=11.88,d=7.794,cap=3.528;
  const xs=[-5.94,-3.142,-1.316,1.316,3.142,5.94],zs=[-3.897,-1.299,1.299,3.897];
  m.box(0,0,w-.112,d-.112,1.477,cap+.113,0xcaa881);
  m.box(0,0,w+.233,d+.174,cap+.093,4.571,0x4e4735);
  m.box(0,0,w+.865,d+.902,4.563,5.216,0x40554a);
  m.rect(0,0,w+.436,d+.432,5.141);
  for(const a of [0,PI,PI/2,-PI/2]){
    const short=abs(a)===PI/2,front=a===0,z=short?w/2:d/2,pts=short?zs:xs;
    m.frame(0,0,a,()=>{
      const n=pts.length-1;
      for(let j=0;j<n;j++){
        const u=pts[j],v=pts[j+1],span=v-u,cx=(v+u)/2;
        roundPost(m,u,z,1.5,cap+.053,.206,false);
        const door=front&&j>0&&j<n-1;
        const window=front?j===0:(short?j===1:j===0||j===3);
        monkBay(m,cx,z,span,door,window);
      }
      lintels(m,pts,z,cap,false);
      if(!m.near)return;
      m.box(0,z+.371,pts.at(-1)*2+.948,.216,4.509,4.728,0x4b4534);
      for(let j=0;j<n;j++){
        const k=pts[j+1]-pts[j],x=(pts[j+1]+pts[j])/2;
        paint(m,'band',x,z+.506,k-.033,4.533,4.704,0xaea99b);
        for(const s of sides){
          const u=x+.163*k*s;
          m.box(u,z+.554,.163,.856,4.292,4.548,0x445848);
          paint(m,'petal',u,z+1.002,.161,4.324,4.489,0xd2c1a1);
        }
      }
      if(front){
        // The three characters on the dark horizontal board read from right to left.
        m.box(0,z+.511,1.824,.145,3.456,4.135,0x50372b);
        paint(m,'board',0,z+.614,1.754,3.491,4.096);
        m.rect(0,z+.516,1.984,.321,4.331,3.213);
      }
    });
  }
}
// Irregular stones on a shallow batter. Staggered joints, the projecting
// front edge and narrow coping follow the visible natural-stone platform.
function footingWall(m,z,len,seed) {
  const q=1.41;
  const face=(u,v)=>[u*(1+(q-v)*.316/len),v,z+(q-v)*.158];
  m.face(face(-len/2,-.183),face(len/2,-.183),face(len/2,q),face(-len/2,q),0x857969);
  if(!m.near)return;
  const n=Math.ceil(len/.614);
  const step=len/n;
  for(let i=0;i<n;i++){
    const a=-len/2+i*step,b=a+step-.03;
    const v=z+.087+.016*sin(i*3.179+seed);
    const c=tint(0xaea492,.976+.119*cos(i*2.431+seed));
    m.face([a,1.362,v],[b,1.362,v],[b,1.549,v],[a,1.549,v],c);
    const left=(1-.346/len)*a,right=(1-.346/len)*b;
    m.face([a,1.549,v],[b,1.549,v],[right,1.549,z-.166],[left,1.549,z-.166],tint(c,1.07));
  }
  for(let j=0;j<5;j++){
    const start=-len/2,dy=.299;
    const joint=i=>{
      if(i===0)return start;
      if(i===n)return -start;
      return start+(i+.167*cos(i*4.5167+j*2.674+seed)+(j%2-.5)*.419)*step;
    };
    const line=(x,k)=>q-k*dy+(k===0?0:.077*sin(k*2.198+x*2.517+seed));
    for(let i=0;i<n;i++){
      const l=joint(i)+.008,r=joint(i+1)-.008,w=r-l;
      const a=i*3.786+j*8.546+seed;
      const c=tint([0xa49482,0xada18c,0xa1947e,0x9f9a8f,0xb09c88][(j*3+i)%5],1.005+.093*sin(a)+.082*cos(a*2.069));
      const stone=(u,v,k)=>{
        const x=l+u*w;
        const t=line(x,j)-.008,b=line(x,j+1)+.008;
        const p=face(x,t+v*(b-t));
        p[2]+=.031+k*(.047+.023*sin(a+v+2*u));
        return p;
      };
      const d=.163+.106*cos(a*5.19);
      const pts=[stone(d,0,.19),stone(.94-.151*d,.021,.328),stone(1,.394+.208*cos(a),.593),
        stone(.781+d*.696,.983,.183),stone(.143-.078*sin(a),.971,.243),stone(0,.533+.275*sin(a),.481)];
      const center=stone(.489+.122*sin(a),.459+.116*cos(a),1.041);
      for(let k=0;k<6;k++){
        const A=pts[k],B=pts[(k+1)%6];
        m.tri(A,B,center,tint(c,.988+.068*cos(k*PI/3-.516+a*.185)));
      }
    }
  }
}
function puljiTerrace(m){
  const w=14.844,d=11.412,y=1.50,t=2.235;
  const stepW=2.263,stepD=2.517;
  walk(m,0,0,w,d,-.264,y,0x73675a,0xa89379);
  // A low lip along the stone edge keeps the player on the level walk.
  // The only break in this collider is at the head of the central stair.
  m.rect(0,-d/2,w+.315,.205,t);
  for(const s of sides){
    m.rect(s*w/2,0,.176,d+.46,t);
    m.rect(s*(w+stepW)*.25,d/2,(w-stepW)*.5,.212,t);
  }
  for(const a of [0,PI,-PI/2,PI/2]){
    const short=abs(a)===PI/2,z=short?w/2:d/2,len=short?d:w;
    m.frame(0,0,a,()=>{
      footingWall(m,z,len,a+2.416);
      m.box(0,z-.075,len+.055,.218,1.36,1.468,0x8c8071);
      if(!m.near)return;
      const n=Math.ceil(len/.911);
      for(let i=0;i<n;i++){
        const x=i/n-.5,u=(i+1)/n-.5-.03/len;
        const inner=len-2.487,outer=len-.441;
        const c=tint(0xbda689,1+.058*cos(i*4+a));
        m.face([inner*x,1.526,z-1.222],[inner*u,1.526,z-1.222],
          [outer*u,1.526,z-.204],[outer*x,1.526,z-.204],c);
      }
    });
  }
  const n=m.near?9:4;
  for(let i=0;i<n;i++){
    const p=d/2+i*stepD/n,q=p+stepD/n,h=y*(1-i/n);
    const c=tint(0x958369,.981+.119*sin(i*3.88));
    const R=stepW*.5;
    m.tread(0,(p+q)*.5,stepW,q-p,h);
    m.face([-R,h,p],[R,h,p],[R,h,q],[-R,h,q],0xaca08b);
    panel(m,0,q,stepW,i===n-1?-.17:h-y/n,h,c);
    for(const u of [-R,R])m.face([u,-.121,p],[u,-.121,q],[u,h,q],[u,h,p],tint(c,.812));
    if(!m.near)continue;
    for(const s of sides){
      const x=s*(stepW/2+.107+.017*cos(i*5.78+s));
      const lift=.072+.031*sin(i*6.103+s);
      m.box(x,(p+q)*.5,.238,q-p-.014,-.066,h+lift,tint(c,.906));
      m.face([s*.021,h+.023,p],[s*(stepW*.5-.058),h+.023,p],
        [s*(stepW*.5-.058),h+.023,q-.029],[s*.018,h+.023,q-.029],tint(c,1.099+.049*s));
    }
  }
  for(const s of sides)m.rect(s*(stepW/2+.069),(d+stepD)/2,.224,stepD+.061,2.157);
  marker(m,-2.132,6.884,.281,true);
}

export function paegunPulji(m){
  puljiTerrace(m);
  puljiHall(m);
  doubleEaves(m,false);
  puljiPath(m);
}

// The access road ends on the hillside. The short path across the last
// two 10 m terrain cells is inferred. Match the terrain diagonals so the
// painted soil sits directly on the walker's sampled slope.
function puljiPath(m){
  const trees=[
    [13.14,-7.71,0,14.67,-.862,true],[12.65,3.41,0,9.72,.939,true],
    [13.85,-2.95,0,12.43,.637,false],[-11.58,-6.43,0,12.77,-.891,true],
    [-12.45,.04,0,12.41,-.614,false],[-11.79,4.08,0,8.74,-.753,true],
    [5.71,-11.45,0,15.78,-.823,true],[.65,-12.31,.207,14.821,1.25,true],
    [-6.53,-12.06,.038,14.65,-.906,false],[4.67,15.39,-1.326,6.791,-.367,true],
    [7.22,19.81,-2.983,8.45,-.812,false],[14.16,11.84,-.771,9.183,.622,true],
    [15.35,16.62,-1.802,7.48,.744,true],[17.12,20.68,-4.091,6.72,.439,false],
  ];
  for(const spec of trees)tree(m,...spec);
  if(!m.near)return;
  // The edge of the clearing is darker under the tree canopy. Keep the
  // smaller woody stems when the leaf range disappears in winter.
  const brush=[
    [13.65,1.14,0],[13.92,5.14,0],[11.91,-4.41,0],[7.88,-10.21,0],
    [3.51,-11.78,.103],[-2.43,-10.89,.012],[-9.43,-11.13,.169],
    [-12.44,-2.32,0],[-12.51,2.22,0],[-11.83,7.41,-.02],
    [6.31,16.34,-1.618],[14.52,14.29,-1.275],[10.42,22.33,-3.917],
  ];
  for(const [x,z,y] of brush){
    const h=1.416+.325*cos(z*1.216),bark=0x69563c;
    m.rect(x,z,1.768,1.686,y+h+.304);
    for(let j=0;j<3;j++){
      const a=x*2.617+j*2.094;
      const u=x+.446*cos(a),v=z+.375*sin(a),q=h*(.915+.181*sin(j+z));
      const p=[x,y-.182,z],tip=[u,y+.887*q,v];
      bough(m,[p,mix(p,tip,.46),tip],[.062,.043,0],bark);
      twig(m,mix(p,tip,.42),[u-.241*sin(a),y+.622*q,v+.204*cos(a)],bark);
      m.foliage(()=>spray(m,u,v,y+.034,.626,.698,q,tint(0x557137,.954+.111*sin(a)),6));
    }
  }
  const yaw=-15.74*DEG,ox=7.3524,oz=8.4255;
  function level(u,v){
    if(v<0)return Math.min(0,.01*(u+10-v));
    if(u<0)return -.21*v+.16*Math.min(0,u+10-v);
    if(v<=10)return v<u?-.15*v:.06*u-.21*v;
    return -2.1+((v-10)<u?.06*u-.53*(v-10):-.07*u-.4*(v-10));
  }
  m.frame(ox,oz,yaw,()=>{
    const point=(j,i)=>{
      const v=18.76*j/40;
      const u=1.396+.153*v+.551*i+.059*sin(1.15*j+2.4*i);
      return [u,level(u,v)+.049,v];
    };
    for(let j=0;j<40;j++)for(let i=-2;i<2;i++){
      const c=tint(abs(i+.5)>1?0xa08969:0xb39d7d,.982+.036*cos(i*2.412+j*4.108));
      const a=point(j,i),b=point(j,i+1),p=point(j+1,i),q=point(j+1,i+1);
      m.face(a,b,q,p,c);
      const u=mix(a,q,.275+.073*sin(j));
      const v=mix(b,p,.316);
      const r=mix(a,p,.751);
      for(const t of [u,v,r])t[1]+=.021;
      m.tri(u,v,r,tint(c,.937+.089*sin(j*3.114+i)));
    }
  });
  function soil(i,j){
    const x=-8.347+16.977*i/24+.184*sin(j+2.1*i);
    const z=5.223+(.749+.046*sin(i*1.298))*j;
    const u=(x-ox)*cos(yaw)+(z-oz)*sin(yaw),v=(z-oz)*cos(yaw)-(x-ox)*sin(yaw);
    return [x,level(u,v)+.049,z];
  }
  for(let j=0;j<7;j++)for(let i=0;i<24;i++){
    const c=tint(0xae9772,.965+.033*sin(5.421*i+j));
    m.face(soil(i,j),soil(i+1,j),soil(i+1,j+1),soil(i,j+1),c);
  }
  // Long green leaves and broken stones edge the left side in the photograph.
  for(let i=0;i<6;i++){
    const x=-8.034+.199*sin(1.072*i),z=5.867+.427*i;
    const h=.44+.117*cos(4.33*i);
    m.rect(x,z,.644,.551,h+.101);
    spray(m,x,z,-.155,.381,.304,.408,0x908877,6);
    m.foliage(()=>{
      for(let j=0;j<11;j++){
        const t=2.4*j+.971*i,s=.414+.16*sin(j*3.094+i);
        const u=x+s*cos(t),v=z+s*sin(t),b=h*(.913+.271*cos(j*5.316));
        const dx=.104*sin(t),dz=.104*cos(t);
        const bud=[u,b,v],base=[x,.048,z];
        const p=[x+.492*(u-x)+dx,b+.049,z+.493*(v-z)-dz];
        const q=[x+.492*(u-x)-dx,b+.096,z+.493*(v-z)+dz];
        m.tri(base,p,bud,0x6d8c3c);m.tri(base,bud,q,0x859a45);
      }
    });
  }
}
