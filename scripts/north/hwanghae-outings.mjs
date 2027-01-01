// West of Haeju. The temple uses mapped roofs and recorded dimensions
// for the two stone monuments. The cascade and the dunes use the local
// relief. Individual rock faces, plantings and concealed walls are inferred.
import {PI, TAU, DEG, sin, cos, mix, TEX, tint} from './model-kit.mjs';

const ends=[-1,1],clay=0x514c49,ivory=0xe6dfcd,ochre=0xbdab91,granite=0xafa89a;
const bark=0x49372b,red=0x6e3529,wood=0x553525,jade=0x385547,bronze=0xb19760;
const art={
  dark:[4,3,48,64],paper:[54,3,92,64],title:[98,3,206,31],band:[98,37,207,64],
  rafters:[213,4,252,64],guardian:[4,71,37,112],lotus:[43,71,75,112],fleck:[80,71,154,112],
  needles:[161,71,252,112],cliff:[4,120,88,251],water:[95,120,144,200],spray:[95,208,144,251],
  sand:[152,120,252,200],bush:[152,208,252,251]
};
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const shift=([x,y,z],h)=>[x,y+h,z];
const ramp=(a,b,t)=>a+(b-a)*t;
function motif(m,a,b,c,d,key,color=0xffffff) {
  const [l,t,r,v]=art[key];
  m.face(a,b,c,d,color,TEX.clock,[uv(l,v),uv(r,v),uv(r,t),uv(l,t)]);
}
function panel(m,key,x,z,w,y,h,color) {
  const l=x-w/2,r=x+w/2;
  motif(m,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],key,color);
}
function flat(m,x,z,w,d,y,col,texture=0,unit=1.07) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.wall([l,y,b],[r,y,b],[l,y,a],[r,y,a],col,m.near?texture:0,w/unit,d/unit);
}
function high(m,x,z,w,d,y,t,col) {
  m.box(x,z,w,d,y,t,col);
  m.rect(x,z,w,d,t);
}
function tread(m,x,z,w,d,y,b,col=granite) {
  m.box(x,z,w,d,b,y,granite,m.near?TEX.stone:0,1.366,.413,col);
  m.tread(x,z,w,d,y);
}
function steps(m,x,z,w,t,b,n,run=.375) {
  if(!m.near) {
    const l=x-w/2,r=x+w/2,v=z+n*run;
    m.face([l,t,z],[r,t,z],[r,b,v],[l,b,v],granite);
    for(const u of [l,r])m.tri([u,b,z],[u,b,v],[u,t,z],ochre);
    return;
  }
  for(let j=0;j<n;j++){
    const u=z+(j+.5)*run,h=ramp(t,b,j/n);
    tread(m,x,u,w,run,h,b-.244,tint(granite,j%2?1.11:1.04));
    flat(m,x,u+run*.36,w,.047,h+.03,0xd5cbbb);
    for(let s=x-w/2+.7+(j%2)*.528;s<x+w/2-.21;s+=1.391)flat(m,s,u,.028,run*.93,h+.03,0x817467);
  }
}
function sides(m,w,d,fn) {
  for(let i=0;i<4;i++)m.frame(0,0,PI/2*i,()=>fn(i%2?d:w,(i%2?w:d)/2,i));
}
// Split, sloping slabs of stone. Sockets for the walkable ledges are
// assembled separately so the player never slips through exposed joints.
function stone(m,x,z,y,w,d,h,col=granite,stop=true) {
  const n=m.near?7:5;
  const p=(i,s,v)=>{
    const a=i*TAU/n+.29,r=s*(.934+.112*cos(x+i*3.782));
    return [x+w*.5*r*cos(a),y+h*(v+.087*sin(i*9.14+z)),z+d*.5*r*sin(a)];
  };
  const cap=[x-w*.078,y+h,z+d*.109];
  for(let i=0;i<n;i++) {
    const j=(i+1)%n,A=p(i,1,-.251),B=p(j,1,-.251),C=p(j,.794,.652),D=p(i,.794,.652);
    const tone=tint(col,.941+.094*cos(i*6.923+x));
    if(m.near)motif(m,A,B,C,D,'fleck',tone);
    else m.face(A,B,C,D,tone);
    m.tri(D,C,cap,tint(col,1.043+.096*sin(i+z)));
  }
  if(stop)m.rect(x,z,w*.746,d*.746,y+h);
}
function foliage(m,x,z,y,w,d,h,seed,bush=false) {
  const n=m.near?7:5,k=1+.131*cos(1.654*seed);
  const p=(i,top)=>{
    const a=TAU*i/n+seed,r=(top?.614:1)*(.948+.119*sin(i*18.41+seed));
    return [x+w*r*cos(a),y+h*((top?.774:.29)+.106*cos(seed+i*1.92)),z+d*r*sin(a)];
  };
  const A=[x,y-h*.063,z],B=[x+w*.176*cos(seed),y+h,z+d*.13*sin(seed)];
  for(let i=0;i<n;i++) {
    const j=(i+1)%n,l=p(i,false),r=p(j,false);
    const v=k*(.939+.124*cos(seed+4.1*i));
    m.tri(l,r,A,tint(bush?0x405132:0x26392d,v));
    if(m.near) {
      const u=p(i,true),q=p(j,true);
      motif(m,l,r,q,u,bush?'bush':'needles',tint(0xdaddcf,v));
      m.tri(u,q,B,tint(bush?0x627945:0x486c44,v));
    }else m.tri(l,r,B,tint(bush?0x59723f:0x34563d,v));
  }
}
function pine(m,x,z,y,h,w,lean=0,wind=0) {
  const r=.0215*h;
  const trunk=t=>[x+h*(lean*t+.039*sin(5*t)),y+h*t,z+.043*h*sin(4*t)+wind*h*t*t];
  m.rect(x,z,2.3*r,2.3*r,y+h*.841);
  if(!m.near) {
    m.beam(trunk(-.061),trunk(.777),1.56*r,bark);
    const [u,H,v]=trunk(.351);
    foliage(m,u,v,H,w*.59,w*.483,h*.63,x+z);
    return;
  }
  for(let i=0;i<4;i++)m.beam(trunk(i*.212-.063),trunk((i+1)*.212-.023),r*(2.02-i*.347),tint(bark,1.07-i*.073),6);
  for(let i=0;i<8;i++){
    const a=i*2.448+x+z,k=i/8;
    const [u,t,v]=trunk(.236+k*.586),b=w*(.332-.13*k);
    const X=u+cos(a)*b,Z=v+sin(a)*b,H=t+h*(.088+.056*sin(a));
    m.beam([u,t,v],[X,H+.08*h,Z],.12+.058*(1-k),0x4b362b,5);
    foliage(m,X,Z,H,w*(.304-.089*k),w*.239,h*(.203-.042*k),a);
  }
  const [u,t,v]=trunk(.78);
  foliage(m,u,v,t,w*.257,w*.204,h*.222,x-z);
}
function bloom(m,x,z,y,s,k) {
  const n=5;
  const p=(i,r,h)=>{
    const t=TAU*i/n+k;
    return [x+r*s*cos(t),y+h*s+r*s*.783*sin(t),z-r*s*.672*sin(t)];
  };
  const c=[x,y,z],red=k%2?0xb32944:0xdc4055;
  for(let i=0;i<n;i++) {
    const l=p(i,.642,.211),r=p(i+1,.642,.211);
    m.tri(c,l,r,red);m.tri(l,r,p(i+.5,1,.251),tint(red,1.216));
  }
  m.tri(p(0,.27,.193),p(1.67,.27,.193),p(3.333,.27,.193),0xebb354);
}
function roses(m,x,z,y,w,h,d) {
  foliage(m,x,z,y-.109,w*.53,d*.54,h+.148,z-x,true);
  if(h>.5)m.rect(x,z,w*.721,d*.68,y+h);
  if(!m.near)return;
  for(let j=0;j<7;j++) {
    const a=j*TAU/7+x;
    const u=x+.281*w*cos(a),v=z+.286*d*sin(a),t=y+h*(.887+.044*cos(a*2));
    const top=[u,t,v],root=[ramp(x,u,.801),y+h*.547,ramp(z,v,.801)];
    m.tri(root,[u-.031,t,v],[u+.031,t,v],0x415d2f);
    m.tri(root,[u,t,v-.027],[u,t,v+.027],0x628044);
    m.tri(mix(root,top,.657),[u+.139*cos(a),t-.026,v+.133*sin(a)],top,0x537539);
    bloom(m,u,v,t,.087+.026*cos(j+x),j);
  }
}

// Jahye. A broad, plain gable with a slight sweep along the eaves. The
// broken white bays and recessed wood panels follow the temple elevation.
function tiledGable(m,w,d,y,rise,formal) {
  const a=w/2,b=d/2,uplift=formal?.429:.181;
  const N=m.near?12:6,levels=m.near?[0,.21,.518,.758,1]:[0,.56,1];
  const P=(s,u,v)=>[u*a,y+rise*(.516*v+.484*v*v)+uplift*u**4*(1-.477*v),s*b*(1-v)];
  for(const s of ends) {
    for(let j=1;j<=N;j++) {
      const u=(j-1)*2/N-1,v=j*2/N-1;
      for(let i=1;i<levels.length;i++) {
        const e=levels[i-1],f=levels[i];
        m.wall(P(s,u,e),P(s,v,e),P(s,u,f),P(s,v,f),formal?0x8c877e:0x686361,m.near?TEX.tile:0,2,2);
      }
      const A=P(s,u,0),B=P(s,v,0),L=shift(A,-.189),R=shift(B,-.189);
      const C=[v*(a-.822),y-.515,s*(b-.994)],D=[u*(a-.822),y-.515,s*(b-.994)];
      m.face(A,B,R,L,0x5a534e);
      if(m.near) {
        motif(m,L,R,C,D,'rafters');
        m.beam(L,R,.158,wood);
        m.beam(L,D,.132,formal?jade:bark);
        m.beam(A,B,.079,0x877b69);
        if(formal)m.beam(shift(mix(L,R,.5),-.054),mix(C,D,.5),.123,red);
      }else m.face(L,R,C,D,wood);
      if(s===1) {
        m.beam(P(s,u,1),P(s,v,1),.256,0x454445);
        if(m.near)m.beam(shift(P(s,u,1),.148),shift(P(s,v,1),.148),.091,0x776f64);
      }
    }
    if(m.near) {
      const n=Math.ceil(w/(formal?.299:.384));
      for(let j=1;j<n;j++) {
        const u=j*2/n-1;
        const at=t=>shift(P(s,u,t),.037);
        const rib=tint(formal?0x847c70:0x73695d,.937+.078*cos(j*13.77));
        for(let i=1;i<levels.length;i++)m.beam(at(levels[i-1]),at(levels[i]),.112,rib);
        const [x,t,z]=at(0),v=z+s*.051;
        for(let i=0;i<5;i++) {
          const r=i=>[x+.091*cos(i*TAU/5),t+.089*sin(i*TAU/5),v];
          m.tri(r(i),r(i+1),[x,t,v+s*.043],tint(0x968977,.91+.116*cos(i*3.8)));
        }
      }
    }
    const x=s*(a-.792);
    for(const side of ends) {
      const edge=t=>P(side,s,t),cap=t=>[x,edge(t)[1]-.12,edge(t)[2]];
      const low=t=>[x,y-.539,edge(t)[2]];
      for(let i=1;i<levels.length;i++) {
        const t=levels[i-1],v=levels[i],L=edge(t),R=edge(v);
        m.face(low(t),low(v),cap(v),cap(t),0xd1b68c);
        m.face(shift(L,-.164),shift(R,-.164),cap(v),cap(t),0x493a30);
        m.beam(L,R,.181,0x413d39);
        if(!m.near)continue;
        m.beam(shift(L,-.16),shift(R,-.16),.184,0x4c3323);
        if(v<1||side===1)m.beam([x+s*.073,cap(v)[1]-.031,cap(v)[2]],[x+s*.073,y-.5,cap(v)[2]],.126,wood);
      }
      if(m.near) {
        const end=edge(0);
        m.beam([x,y-.523,side*(b-.991)],shift(end,-.188),.19,0x48352a);
        m.beam([x+s*.034,y-.073,side*b],[x+s*.034,y-.073,0],.154,wood);
      }
    }
    if(m.near) {
      const [X,t]=P(1,s,1);
      m.beam([X-s*.056,t-.061,0],[X+s*.114,t+.317,0],.22,0x514c49);
      m.disc(X+s*.085,0,.137,t+.296,t+.375,0x756f64,7);
    }
  }
  m.box(0,0,w-1.54,d-1.894,y-.573,y+.154,wood);
}
function timberHall(m,w,d,y,h,formal) {
  const W=w-(formal?1.978:1.7),D=d-2.049,Y=y+h-.579;
  high(m,0,0,W,D,y-.066,Y,formal?0xd8ceb9:0xd4cab4);
  sides(m,W,D,(width,z,i)=>{
    const n=i%2?2:Math.max(3,Math.round(width/3.07));
    const step=width/n,height=Y-y-.487;
    m.box(0,z,width+.163,.27,Y-.507,Y,wood);
    if(m.near) {
      m.box(0,z,width+.12,.201,y-.016,y+.175,wood);
      m.box(0,z,width+.248,.32,Y-.122,Y+.031,red);
      if(formal)for(let j=0;j<n;j++)
        panel(m,'band',width*((j+.5)/n-.5),z+.173,step-.087,Y-.411,.274,0xcfc3a7);
    }
    for(let j=0;j<n;j++) {
      const x=(j+.5)*step-width/2;
      if(!i||(!(i%2)&&!formal)) {
        const q=step*(formal?.578:.672),X=x+(!i&&formal?.211:0);
        if(m.near)m.box(X,z+.103,q+.196,.15,y+.043,y+height,0x37261f);
        panel(m,formal?'dark':'paper',X,z+.233,q,y+.132,height-.169,formal?0xbcb7a5:0xe2dccc);
        if(m.near) {
          for(const s of ends) {
            m.box(X+s*q*.5,z+.234,.067,.111,y+.115,y+height,wood);
            m.disc(X+s*.081,z+.274,.039,y+.9,y+.998,bronze,6);
          }
          m.box(X,z+.239,q,.078,y+.098,y+.176,red);
        }
      }else if(m.near) {
        m.box(x,z+.034,step,.103,y+1.173,y+1.258,wood);
        if(!formal||i===2) {
          const q=step*.518;
          m.box(x,z+.088,q+.146,.107,y+1.296,y+height-.091,wood);
          panel(m,'paper',x,z+.186,q,y+1.339,height-1.52,0xb9b3a3);
        }
      }
    }
    if(!m.near)return;
    for(let j=0;j<=n;j++) {
      if(i%2&&(!j||j===n))continue;
      const x=j*step-width/2;
      m.disc(x,z+.066,.237,y-.021,y+.13,granite,8);
      m.ring(x,z+.067,.157,.157,y+.123,.121,.121,Y-.269,formal?0x5a3023:0x65402c,9,null);
      m.box(x,z+.069,.389,.38,Y-.299,Y-.119,wood);
      m.box(x,z+.146,.688,.487,Y-.141,Y+.027,formal?jade:bark);
      if(!formal)continue;
      for(const s of ends) {
        m.beam([x+s*.102,Y-.312,z+.219],[x+s*.459,Y-.035,z+.424],.133,jade);
        m.beam([x+s*.096,Y-.198,z+.297],[x+s*.104,Y+.308,z+1.048],.114,red);
      }
      m.box(x,z+.453,.25,.37,Y-.141,Y+.066,0x936134);
      m.box(x,z+.557,.632,.225,Y+.021,Y+.156,jade);
    }
  });
  if(formal) {
    m.box(0,D/2+.284,1.694,.22,Y-.712,Y-.093,bark);
    panel(m,'title',0,D/2+.427,1.571,Y-.66,.498);
  }
  tiledGable(m,w,d,y+h,formal?1.824:1.231,formal);
}
function rearLeanTo(m,x,z,w,d,y) {
  m.frame(x,z,0,()=>{
    high(m,0,0,w-.441,d-.317,y-3.71,y+2.21,0xd6c9ad);
    const edge=(u,v)=>[u*w,y+2.644+v*.613,v*d];
    m.wall(edge(-.5,-.5),edge(.5,-.5),edge(-.5,.5),edge(.5,.5),0x736e6b,m.near?TEX.tile:0,w*.955,2);
    for(const s of ends) {
      m.beam(edge(s*.5,-.5),edge(s*.5,.5),.165,bark);
      const A=edge(s*.5,-.5),B=edge(s*.5,.5);
      m.face(A,B,shift(B,-.91),shift(A,-.203),0xcdbba4);
    }
    m.beam(edge(-.5,-.5),edge(.5,-.5),.148,bark);
    if(!m.near)return;
    for(let i=0;i<4;i++) {
      const u=i/3-.5;
      m.box((w-.38)*u,-d*.5+.147,.119,.128,y-3.12,y+2.33,wood);
    }
  });
}

// The square base has three ornamental panels on each face. Each relief
// course above it has six folded petals per face, twenty-four in all.
function reliefPetal(m,x,z,w,y,h,flip,back=z) {
  const P=(u,v,b)=>{
    const t=flip?1-v:v,q=ramp(z,back,t);
    return [(x+u*w)*q/z,y+h*t,q+b];
  };
  const C=P(0,.51,.094);
  for(const s of ends) {
    const A=P(0,0,0),B=P(.46*s,.352,.016),D=P(.39*s,.827,.021),E=P(0,1,0);
    m.tri(A,B,C,0x948c7d);
    m.tri(B,D,C,s<0?0xbcb39e:0xc2bcab);
    m.tri(D,E,C,0xcac1aa);
  }
}
function lotusBase(m,w,y,h,flip) {
  const a=w/2,b=a-.246;
  flat(m,0,0,2*b,2*b,flip?y:y+h,flip?0x91877a:0xb8af9c);
  sides(m,w,w,()=>{
    const [u,v]=flip?[b,a]:[a,b];
    m.face([-u,y,u],[u,y,u],[v,y+h,v],[-v,y+h,v],granite);
    if(!m.near)return;
    for(let i=0;i<6;i++) {
      const l=i/3-1,r=(i+1)/3-1;
      motif(m,[u*l,y,u+.026],[u*r,y,u+.026],[v*r,y+h,v+.026],[v*l,y+h,v+.026],'lotus',0xd2c9bb);
      reliefPetal(m,u*(r+l)/2,u+.027,u/3,y,h,flip,v+.027);
    }
  });
}
function fiveTiers(m,y) {
  const plinth=(w,l,t,c)=>m.box(0,0,w,w,y+l,y+t,c,m.near?TEX.stone:0,1.357,.56);
  plinth(4.2,-.12,.116,0xa49a88);plinth(3.984,.107,.217,0xb4a999);
  plinth(3.282,.201,.464,0x988d7b);
  lotusBase(m,3.234,y+.46,.236,false);
  plinth(2.512,.661,.76,0x9f9382);plinth(2.286,.754,.847,0xbcb09b);
  plinth(1.883,.841,1.395,granite);
  lotusBase(m,2.558,y+1.394,.226,true);
  plinth(2.611,1.606,1.724,0xb6ae9c);
  if(m.near)sides(m,3.282,3.282,(w,z)=>{
    for(const j of [-1,0,1]) {
      const x=j*.991;
      for(const s of ends) {
        m.beam([x+s*.381,y+.247,z+.033],[x+s*.318,y+.388,z+.036],.049,0x7a7063);
        m.beam([x+s*.318,y+.388,z+.036],[x,y+.425,z+.036],.049,0x7a7063);
      }
      m.beam([x-.382,y+.244,z+.04],[x+.382,y+.244,z+.04],.044,0xaea18b);
    }
    panel(m,'fleck',0,.977,1.741,y+.861,.511,0xb4ad9d);
    for(const s of ends) {
      m.box(s*.866,.967,.15,.119,y+.811,y+1.47,0xb0a997);
      for(const r of ends)m.box(s*.866+r*.044,1.035,.023,.04,y+.856,y+1.391,0x7a7569);
    }
  });
  let top=y+1.722;
  for(let j=0;j<5;j++){
    const e=2.176-.218*j,w=1.128-.119*j;
    const H=[1.025,.735,.655,.566,.506][j],Y=top+H;
    const y0=top+(j?.052:.116),b=Y-.281;
    m.box(0,0,w+.116,w+.116,top-.037,y0,0x9f9381);
    if(!j)m.box(0,0,w+.323,w+.323,top-.013,top+.064,0xb5a994);
    m.box(0,0,w,w,y0-.017,b+.025,0xb7ac9c);
    if(m.near) {
      sides(m,w,w,(width,z,k)=>{
        for(const s of ends) {
          const x=s*(z-.058);
          m.box(x,z+.027,.112,.092,y0-.01,b+.017,0xb4ad9f);
          for(const r of ends)m.box(x+r*.034,z+.088,.023,.036,y0,b+.018,0x8a8072);
          if(!j)panel(m,'guardian',.251*s,z+.042,.315,y0+.021,b-y0-.051,0xe6dfd1);
        }
        if(!j&&k%2===0) {
          m.box(0,z+.071,.04,.048,y0+.04,b-.04,0x81786b);
          m.box(0,z+.101,.109,.076,y0+.257,y0+.35,0x736856);
          m.box(0,z+.15,.076,.031,y0+.218,y0+.292,0xb3a88f);
        }
      });
      for(let i=0;i<4;i++) {
        const a=w+.137+i*.119;
        m.box(0,0,a,a,b+i*.042,b+.052+i*.042,i%2?0x928776:0xb3a58e);
      }
    }else m.box(0,0,w+.246,w+.246,b,b+.154,0x9f9281);
    sides(m,e,e,(width,r)=>{
      const p=(q,s)=>[r*q,b+.134+.104*Math.abs(q)**3.5+s,r];
      const N=m.near?6:2;
      for(let i=1;i<=N;i++) {
        const l=(i-1)*2/N-1,u=i*2/N-1;
        const A=p(l,0),B=p(u,0),C=p(u,.09),D=p(l,.09);
        m.face(A,B,C,D,tint(0xb4ac9c,1+.044*cos(i*3.5)));
        const h=w/2-.058;
        m.face(D,C,[h*u,Y,h],[h*l,Y,h],0xbbb19d);
        m.face(A,B,[h*u,b+.109,h],[h*l,b+.109,h],0x80776b);
      }
      if(m.near)for(const s of ends) {
        const q=r*.921*s;
        m.box(q,r-.009,.053,.046,b+.225,b+.273,0x746952);
      }
    });
    top=Y;
  }
  // Bowl, wheel and bud. The record gives 5.94 m for the whole pagoda.
  const n=m.near?11:6;
  m.box(0,0,.618,.618,top-.028,top+.122,0x9c9485);
  m.ring(0,0,.268,.268,top+.091,.184,.184,top+.281,granite,n);
  m.disc(0,0,.209,top+.254,top+.342,0x958e82,n);
  m.ring(0,0,.135,.135,top+.327,.154,.154,top+.501,0xb9b09e,n,null);
  m.ring(0,0,.154,.154,top+.501,.046,.046,y+5.94,0xbab09b,n);
  m.rect(0,0,4.084,4.084,y+5.94);
}
// Hexagonal lantern with two rectangular windows. On the remaining
// faces each pair of carved half-leaves opens round a single corner.
function lanternHouse(m,y) {
  const radius=.463,a=radius*.5,z=radius*cos(PI/6);
  for(let j=0;j<6;j++)m.frame(0,0,j*PI/3,()=>{
    if(j%3!==0){
      const side=j%3===1?-1:1;
      const leaf=[[0,0],[.113,0],[.164,.065],[.198,.114],[.236,.142],[.272,.105],
        [.319,.063],[.352,.09],[.391,.159],[.431,.192],[.462,.166],
        [.501,.092],[.547,.041],[.581,0],[.654,0]];
      const edge=([h,w],inner,opposite=false)=>{
        const k=inner?.679:1,u=opposite?-a:a-w;
        return [side*u*k,y+h,k*z];
      };
      for(let i=1;i<leaf.length;i++){
        const l=leaf[i-1],r=leaf[i];
        for(const t of [false,true]){
          m.face(edge(l,t,true),edge(l,t),edge(r,t),edge(r,t,true),t?0x716c5f:0xaaa596);
        }
        if(l[1]||r[1])m.face(edge(l,false),edge(r,false),edge(r,true),edge(l,true),0x524d41);
      }
      return;
    }
    const N=4;
    const circle=(i,s,window)=>{
      const t=i*TAU/N+PI/4,u=cos(t),v=sin(t);
      const r=Math.max(Math.abs(u),Math.abs(v));
      const x=(window?.105:a)*u/r;
      const h=(window?.151:.327)*v/r;
      return [x*(s?.679:1),y+.327+h,z*(s?.679:1)];
    };
    for(let i=0;i<N;i++) {
      const k=(i+1)%N;
      const A=circle(i,0,false),B=circle(k,0,false),P=circle(i,0,true),Q=circle(k,0,true);
      const C=circle(i,1,true),D=circle(k,1,true);
      m.face(A,B,Q,P,0xafa695);
      m.face(P,Q,D,C,0x544e40);
      m.face(C,D,circle(k,1,false),circle(i,1,false),0x726d5f);
    }
  });
}
function lantern(m,y) {
  const rim=(r,t,v,w,col)=>m.ring(0,0,r,r,y+t,v,v,y+w,col,6,col);
  rim(.741,-.119,.741,.159,granite);
  rim(.657,.153,.573,.431,0xaa9f8c);
  rim(.457,.39,.343,.532,0xb8b1a4);
  if(m.near){
    for(let i=0;i<6;i++)m.frame(0,0,i*PI/3,()=>{
      const p=(s,r,v)=>[s*r*.5,y+v,r*cos(PI/6)];
      const tone=tint(0xd3d5dc,1+.056*sin(i*3.276));
      motif(m,p(-1,.315,.519),p(1,.315,.519),p(1,.263,1.689),p(-1,.263,1.689),'fleck',tone);
      m.face(p(-1,.279,1.614),p(1,.279,1.614),p(1,.278,1.681),p(-1,.278,1.681),0x857e73);
    });
  }else rim(.315,.519,.263,1.689,0xa89b88);
  rim(.36,1.667,.621,1.883,0xb3a797);
  rim(.616,1.867,.612,2.024,0x9e9586);
  if(m.near){
    for(let j=0;j<6;j++)m.frame(0,0,j*PI/3,()=>{
      for(const s of ends) {
        reliefPetal(m,s*.158,.576,.311,y+.178,.252,false,.512);
        reliefPetal(m,s*.091,.345,.179,y+1.694,.194,true,.552);
      }
    });
    lanternHouse(m,y+2.01);
  }else rim(.465,2,.455,2.681,0x877964);
  rim(.526,2.646,.532,2.754,0xa09988);
  for(let i=0;i<6;i++)m.frame(0,0,i*PI/3,()=>{
    const base=[0,y+2.748,.622];
    for(const s of ends) {
      const tip=[s*.389,y+2.86,.674],A=shift(base,.116),B=shift(tip,.148);
      m.face(base,tip,B,A,0xb5ab9c);
      m.tri(A,B,[0,y+3.088,0],0xb0a593);
      m.tri(base,tip,[0,y+2.694,0],0x756b5e);
      if(m.near&&s===1){
        m.beam(B,[0,y+3.138,0],.062,0xb6ae9f);
        const q=[.351,y+3.139,.607],r=[.299,y+3.103,.518];
        m.beam(B,q,.107,0xa49d90,6);
        m.beam(q,r,.089,0xb2aa99,6);
        m.beam(r,[.327,y+3.042,.565],.068,0x968e82,5);
      }
    }
  });
  m.disc(0,0,.274,y+3.032,y+3.158,0xb9af99,9);
  for(const t of [3.126,3.471]) {
    m.ring(0,0,.142,.142,y+t,.228,.228,y+t+.143,granite,9,null);
    m.ring(0,0,.228,.228,y+t+.143,.084,.084,y+t+.344,0xb1aa9c,9);
    if(m.near)for(let j=0;j<6;j++)m.frame(0,0,j*PI/3,()=>{
      const a=[0,y+t+.023,.145],b=[0,y+t+.315,.109],c=[0,y+t+.151,.277];
      for(const s of ends) {
        const r=[s*.092,y+t+.124,.202],q=[s*.071,y+t+.236,.162];
        m.tri(a,c,r,0x958977);
        m.tri(r,c,q,s>0?0xb5ad99:0xbdb7a3);
        m.tri(c,q,b,0xaba396);
      }
    });
  }
  m.disc(0,0,.076,y+3.781,y+3.88,granite,7);
  m.rect(0,0,1.238,1.238,y+3.88);
}

function gardenWall(m,left,right,z0,z,h,lo) {
  const w=right-left,d=z-z0;
  tread(m,(left+right)/2,(z0+z)/2,w,d,h,-1.384,0xc4a780);
  if(!m.near)return;
  const n=Math.max(1,Math.round((h-lo)/.289));
  for(let j=0;j<n;j++) {
    const b=ramp(lo,h,j/n),t=ramp(lo,h,(j+1)/n);
    let a=left;
    while(a<right-.034) {
      let c=a+1.057+.336*cos(a*4.78+j*1.28);
      if(c>right-.372)c=right;
      panel(m,'fleck',(a+c)/2,z+.045,c-a-.036,b+.014,t-b-.027,tint(0xa59a84,.962+.102*cos(a*5.32)));
      if(j===n-1)flat(m,(a+c)/2,z-.123,c-a-.029,.381,h+.028,tint(granite,1+.073*sin(a)));
      a=c;
    }
  }
  for(let j=0;j<53;j++) {
    const x=left+w*(.5+.464*cos(j*9.82+z)),u=z0+d*(.5+.417*sin(j*4.382));
    m.tri([x-.126,h+.032,u+.063],[x+.178,h+.032,u+.01],[x,h+.032,u-.089],tint(0xc4a780,1+.073*cos(j)));
  }
}
function gallery(m,x,z,w,d,y) {
  tread(m,x,z,w,d,y,-1.173,0xb4a998);
  if(!m.near)return;
  const n=Math.round(w/1.261);
  for(let i=0;i<n;i++) {
    const v=x+w*((i+.5)/n-.5);
    motif(m,[v-w*.49/n,y+.031,z+d*.492],[v+w*.49/n,y+.031,z+d*.492],
      [v+w*.49/n,y+.031,z-d*.492],[v-w*.49/n,y+.031,z-d*.492],
      'fleck',tint(0xf4f1e7,.94+.072*cos(i*2.557)));
    panel(m,'fleck',v,z+d*.5+.031,w/n-.017,y-.184,.186,0xc3bcae);
  }
}
function pickets(m,l,r,z,y) {
  const n=Math.round((r-l)/.283);
  if(!m.near)return;
  for(let j=0;j<=n;j++) {
    const x=ramp(l,r,j/n);
    const top=y+.414+.021*sin(3.891*j);
    m.box(x,z,.066,.063,y-.037,top,ivory);
    m.tri([x-.041,top,z+.036],[x+.041,top,z+.036],[x,top+.079,z+.036],ivory);
  }
  for(const h of [.091,.293])m.box((l+r)/2,z-.059,r-l,.044,y+h,y+h+.054,0xe6e0cb);
}
// The temple account also records a stone trough for drinking water.
// Its size, the recess and the position beside the service yard are
// inferred. The thick chamfered lip is cut from one piece of granite.
function trough(m,y) {
  for(const x of [-.892,.892])m.box(x,0,.478,1.138,y-.08,y+.154,0x8c857b);
  const loop=(a,b,t,wear=false)=>{
    const v=.127;
    return [[v-a,-b],[a-v,-b],[a,v-b],[a,b-v],[a-v,b],[v-a,b],[-a,b-v],[-a,v-b]]
      .map(([x,z],j)=>[x,y+t+(wear?.027*sin(2.94*j):0),z]);
  };
  const base=loop(1.281,.563,.149),rim=loop(1.339,.587,.796,true);
  const inner=loop(1.152,.396,.784,true),water=loop(1.143,.384,.617);
  const toe=loop(1.213,.523,.094);
  for(let j=0;j<8;j++){
    const k=(j+1)%8;
    m.face(toe[j],toe[k],base[k],base[j],0x7c7461);
    if(m.near)motif(m,base[j],base[k],rim[k],rim[j],'fleck',tint(0xc0bfb3,.92+.16*sin(j)));
    else m.face(base[j],base[k],rim[k],rim[j],0x969389);
    m.face(rim[j],rim[k],inner[k],inner[j],tint(0xb6b19e,1+.068*sin(j)));
    m.face(inner[j],inner[k],water[k],water[j],0x6a6555);
    m.tri(water[j],water[k],[0,y+.617,0],tint(0x69817b,.97+.054*cos(j*2.44)));
    m.tri(toe[j],toe[k],[0,y+.094,0],0x655f50);
  }
  m.rect(0,0,2.602,1.183,y+.814);
  if(!m.near)return;
  for(let j=0;j<4;j++){
    const t=(j-1.5)*.119,b=.629*cos(j*2.167);
    m.tri([b-.291,y+.644,t],[b+.219,y+.644,t],[b-.09,y+.644,t+.034],0x9db7ae);
  }
  m.tri([.543,y+.768,.617],[.682,y+.804,.617],[.481,y+.453,.617],0x686c4b);
  m.tri([.512,y+.636,.618],[.591,y+.633,.618],[.733,y+.384,.618],0x84805f);
}
export function jahye(m) {
  const a=.198,b=1.278,c=1.988,t=2.68;
  gardenWall(m,-13.64,12.62,-8.66,8.26,a,-.094);
  gardenWall(m,-12.84,5.35,-21.22,-8.66,b,a);
  gardenWall(m,-10.41,8.387,-24.56,-21.22,c,b);
  gardenWall(m,-10.918,10.172,-37.6,-24.56,t,c);
  steps(m,-.526,-8.66,3.36,b,a,6,.396);
  steps(m,-.526,-21.22,2.844,c,b,4,.437);
  m.frame(-12.84,-12.625,PI/2,()=>steps(m,0,0,1.576,b,.436,5,.363));
  steps(m,-.526,-24.56,3.02,t,c,4,.371);
  m.frame(-.512,-30.979,0,()=>{
    tread(m,0,0,11.17,7.77,t+.173,t-.077,0xb7ac97);
    timberHall(m,11.764,7.882,t+.173,3.782,true);
  });
  // Two mapped service buildings. The returns and rear sheds follow the
  // broken footprints. Their enclosed domestic elevations are estimates.
  m.frame(11.944,-12.65,91.962*DEG,()=>{
    high(m,0,1.34,11.376,8.16,-1.918,1.396,granite);
    m.frame(0,1.34,0,()=>timberHall(m,12.086,9.149,1.371,3.137,false));
    gallery(m,-.618,6.174,8.904,1.512,1.396);
    rearLeanTo(m,-4.247,-4.26,3.638,3.613,1.256);
    rearLeanTo(m,3.406,-4.198,5.128,3.49,1.256);
  });
  m.frame(-23.409,-4.093,-14.56*DEG,()=>{
    high(m,0,0,13.139,6.431,-1.021,1.352,granite);
    timberHall(m,14.448,7.813,1.337,3.268,false);
    gallery(m,0,3.828,13.141,1.227,1.352);
    steps(m,0,4.4415,1.938,1.352,.292,6,.392);
    rearLeanTo(m,-.382,-4.208,8.381,2.432,1.246);
  });
  fiveTiers(m,a);
  m.frame(3.851,.457,0,()=>lantern(m,a));
  m.frame(-10.571,-12.934,-.477*PI,()=>trough(m,b));
  for(const [x,z,h,w] of [
    [-11.533,4.11,6.91,4.715],[10.72,4.524,6.671,4.176],[-10.026,-4.88,7.524,4.402]
  ])pine(m,x,z,a,h,w,.079*sin(x));
  for(const [x,z,h,w] of [
    [-10.41,-15.328,8.66,4.719],[4.583,-18.373,5.309,3.248]
  ])pine(m,x,z,b,h,w,-.047);
  for(const [x,z,h,w] of [
    [-9.162,-32.176,8.87,4.58],[7.53,-30.467,9.47,4.77],[-7.189,-36.115,10.16,4.848],
    [-2.926,-36.71,9.051,5.28],[2.869,-36.58,10.58,5.43],[7.739,-36.03,9.89,5.242]
  ])pine(m,x,z,t,h,w,.029*cos(z));
  for(let i=0;i<9;i++)foliage(m,-9.51+2.198*i,-36.79,t-.14,1.953,.817,2.55+.464*cos(i),i-.38);
  for(const [j,[x,z,y]]of [
    [-14.44,-42.373,2.77],[-10.199,-42.13,2.321],[-5.12,-42.28,2.11],[-1.296,-41.91,2.062],
    [3.614,-42.18,2.39],[8.611,-42.46,2.847],[13.112,-42.117,3.268]
  ].entries()){
    pine(m,x,z,y,10.731+1.617*sin(j*1.97),6.12+.52*cos(j),.114*cos(j*2.18));
    foliage(m,x,z+1.672,y-.384,2.96,1.827,4.758+1.624*cos(j),j*2.79,true);
  }
  for(const [l,r] of [[-8.246,-2.174],[1.139,7.98]]) {
    pickets(m,l,r,-21.057,b);
    for(let j=0;j<5;j++)roses(m,ramp(l+.486,r-.471,j/4),-21.807,c,1.286,.517+.123*cos(j*2.72),.867);
  }
  for(const [x,z] of [[-8.549,-25.386],[6.768,-25.788],[-9.584,-28.35],[8.782,-27.532]])
    roses(m,x,z,t,1.501,1.014,1.146);
  for(const [x,z] of [[-11.427,-.822],[9.29,-4.631],[10.82,-2.53],[-12.289,6.391]])
    roses(m,x,z,a,1.282,.716,.953);
  for(const [x,z,y,h,w] of [
    [-30.27,2.84,.66,7.601,4.764],[-16.13,1.81,.131,6.377,4.427],[-13.887,-15.57,.608,7.592,4.73],
    [-25.872,-14.786,.719,6.31,4.833],[-10.182,-23.044,c,6.382,3.989]
  ])pine(m,x,z,y,h,w,-.096);
  for(const [x,z,y,w] of [
    [-9.073,-20.17,b,1.772],[-11.56,-18.66,b,1.41],[-11.26,-10.06,b,1.844],[4.016,-10.326,b,1.112],
    [4.224,-15.173,b,1.44],[-18.287,1.71,.174,2.379],[-27.418,3.583,.456,1.274]
  ])roses(m,x,z,y,w,.689+.13*sin(x),1.183);
  if(!m.near)return;
  for(const x of [-10.1,-8.327,-6.259,-5.163,-3.48,2.68,4.11])
    stone(m,x,-8.463,a,1.21,.479,.266,0x9f988a,false);
  for(const [x,z,h] of [[-9.84,3.96,.594],[-11.513,2.96,.224],[11.477,3.223,.458],[8.694,-2.894,.491]])
    stone(m,x,z,a,.91,.761,h,0x938e83,h>.329);
}

// Suyang. The two convex falls are joined by a tilted granite shelf.
// Stations along the gully give downstream distance, height, lateral
// displacement and half-width. The crest and the pool differ by 128 m.
const course=[
  [-116,122.5,2.63,1.05],[-108,127.15,3.76,1.31],[-104,128,4.53,1.45],
  [-92,126.34,5.941,1.309],[-83,123.073,7.66,1.64],[-74,117.86,9.08,1.47],
  [-66,112.24,10.76,1.49],[-57,103.71,12.36,1.64],[-46,92.41,13.344,1.454],
  [-36,81.817,14.718,1.361],[-28,73.16,15.224,1.516],[-22,66.62,15.647,1.804],
  [-19,64.296,15.892,2.137],[-15.43,63.728,15.148,2.158],[-11.67,63.216,13.531,1.931],
  [-6.84,62.718,11.523,1.837],[-1.74,61.849,10.74,1.679],
  [4.12,59.513,10.857,1.526],[12.06,54.638,11.377,1.338],[20.761,48.262,12.574,1.492],
  [29.66,41.183,14.556,1.346],[38.256,33.059,15.44,1.328],[45.12,26.037,15.32,1.475],
  [50.456,20.541,14.926,1.568],[54.557,16.629,14.121,1.82],[56.771,15.36,14.674,1.948],
  [59.369,14.633,15.514,1.623],[64.902,11.523,16.92,1.477],[69.458,8.787,17.941,1.474],
  [74.284,5.614,18.504,1.692],[79.113,2.136,18.779,1.871],[82.144,.72,18.432,2.328],
  [84.916,0,18.082,2.521],[87.773,-2.15,17.029,2.82]
];
const rib=[0,1,1.56,2.26,3.92,5.407,7.886,10.121,13.667,16.57,21.11,24.232,28.213,33.239,39.57,46.11,55.36];
function spine(k,u) {
  const [z,y,x,r]=course[k],q=Math.abs(u),s=Math.sign(u);
  if(q<=1)return [x+r*u,y-.167,z];
  const l=q-1,amp=Math.min(1,l/9),fade=Math.min(1,(y+3)/9);
  const run=l*(1+.077*cos(z*.041)+.047*sin(q*1.33));
  const w=r+run+.927*amp*sin(.627*q+.093*z);
  const bend=amp*(2.2*cos(.32*q+z*.037)+1.887*sin(.93*q+z*.075));
  const forward=fade*(.096*s*l+bend*.562);
  const crease=amp*(1.138*sin(.87*q)+.774*sin(1.835*q+z*.019));
  const lip=(s>0?3.87:2.16)*(1-Math.exp(-.208*l));
  const tail=Math.max(0,l-27);
  const side=(s>0?lip+.267*bend:lip+bend*1.587)+crease+.527*cos(z*.111+q*.247)*amp;
  return [x+s*w,y+fade*(side+.415)-.067*tail*tail,z+forward];
}
// Points on the same diagonal as Model.face, so a painted mineral seam
// does not cut through convex slabs or hover above a recessed face.
function onFacet([a,b,c,d],s,t,lift=0) {
  const p=s+t<=1?a.map((v,i)=>v+(b[i]-v)*s+(d[i]-v)*t):
    c.map((v,i)=>v+(d[i]-v)*(1-s)+(b[i]-v)*(1-t));
  return shift(p,lift);
}
function seam(m,f,s,t,S,T,col,w) {
  const it=(a,b,k)=>onFacet(f,ramp(s,S,k)+a,ramp(t,T,k)+b,.048);
  const a=s+t,b=S+T,across=(1-a)/(b-a);
  const cuts=across>.076&&across<.924?[0,across,1]:[0,1];
  const du=w*(t-T),dv=Math.max(w,.038)*(S-s);
  for(let j=1;j<cuts.length;j++){
    const l=cuts[j-1],r=cuts[j];
    m.face(it(0,0,l),it(0,0,r),it(du,dv,r),it(du,dv,l),col);
  }
}
// The left face breaks along inclined joints. Each flake is keyed
// into the slab at three edges with a narrow exposed dark underside.
function spall(m,f,key,p,t) {
  const a=.074+.043*cos(key),b=.571+.237*sin(key*.812);
  const A=onFacet(f,a,.171+.125*p,-.116);
  const B=onFacet(f,b,.347+.141*p,.472+.343*t);
  const C=onFacet(f,.963,.521+.166*t,-.11);
  const D=onFacet(f,.41+.258*t,.838+.116*p,-.132);
  const E=onFacet(f,.231+.062*t,.26+.116*p,.181+.102*p);
  const ridge=tint(0x908a82,1+.147*sin(key));
  m.tri(A,B,C,tint(0x484440,.974+.111*t));
  m.tri(A,E,B,tint(ridge,.738));
  m.tri(A,D,E,tint(ridge,.888));
  m.tri(D,E,B,ridge);
  m.tri(D,C,B,tint(ridge,1.156));
}
function crag(m,f,k,u,v) {
  const t=sin(5.473*u+1.21*k),p=cos(1.372*u+.286*k);
  const dark=Math.min(Math.abs(u),Math.abs(v))<2.26;
  const tone=(dark?.473:u>0?.913:.851)+.098*p+.059*t;
  if(!m.near) {
    m.face(...f,tint(0xb5aea1,tone));
    return;
  }
  const l=17+11*t,r=76+11*p,b=234+16*p,h=131+9*t;
  const color=tint(u>0?0xf3f3f1:0xd5dfee,tone);
  m.face(...f,color,TEX.clock,[uv(l,b),uv(r,b),uv(r,h),uv(l,h)]);
  if(Math.abs(u)<3||k<2||k>30)return;
  const key=k*2.139-u*5.157;
  if(u<0||p>.908){
    const a=.303+.212*sin(key*2.71),b=.531+.28*cos(key*3.63),c=Math.min(.957,b+.113);
    const col=tint(0x6f685f,1.008+.173*sin(key));
    seam(m,f,.017,a,.39,b,col,.058);
    seam(m,f,.391,b,.951,c,col,.027);
    if(t>.214)seam(m,f,.094,a+.158,.347,b+.051,0xcac1ae,.061);
    if(t<-.338)seam(m,f,.39,b,.242,b*.43,0x746c60,.035);
  }
  if(u<0&&u>=-24.232&&sin(key*2.143)<.784)spall(m,f,key,p,t);
  if(u>0&&u<28.213){
    const line=i=>.391+.193*cos(i*.713+u)+.104*sin(i*.427-u);
    const a=line(k+1),b=line(k);
    seam(m,f,a,.006,b,.996,p>-.1?0xb2a692:0x77736c,.047);
    if(t<.613)seam(m,f,a+.071,.03,b+.067,.971,0xbcb199,.039);
  }
}
function torrent(m) {
  if(m.near)m.jet=[TEX.clock,92,117,55,86];
  const count=course.length-2;
  const top=(k,s)=>{
    const [z,y,x,r]=course[k];
    return [x+s*r,y+(k===2||k===count?0:(1-Math.abs(s))*.16*sin(k*.654)),z];
  };
  for(let k=2;k<count;k++) {
    const cuts=m.near?[-1,-.31,.348,1]:[-1,1];
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],b=cuts[j];
      // +V in the cell runs uphill. Foam and plunge pool are outside
      // the animated rectangle and remain static in reduced motion mode.
      const f=[top(k+1,a),top(k+1,b),top(k,b),top(k,a)];
      if(!m.near){m.face(...f,k%2?0xe3f6fa:0xd4ecf0);continue;}
      motif(m,...f,'water',j===2?0xffffff:0xe3f4ff);
      for(let i=0;i<3;i++){
        const u=.216+.289*i+.076*sin(k*3.2345+j*3.61+i);
        const t=.119+.101*sin(i*2.18+k),v=.768+.196*cos(i+k);
        const c=tint(0xe6f8fa,1+.109*sin(k+j+i));
        m.tri(onFacet(f,u-.056,t,.083),onFacet(f,u+.056,t,.083),onFacet(f,u+.033,v,.151),c);
      }
    }
  }
}
// White water breaks into short fans on transverse ridges, then falls
// in beads. The crest of a fan bends back toward the wetted rock.
function burst(m,x,z,y,w,h,n) {
  if(!m.near)return;
  for(let i=0;i<n;i++) {
    const a=i*2.4347+z,q=.633+.324*sin(i*5.319);
    const u=x+w*.774*sin(a)*q,v=z+.34*w*cos(a)*q;
    const p=[u,y-.246,v],tip=[u+w*.152*sin(a),y+h*q,v+w*.164];
    const v1=mix(p,tip,.51),v2=mix(p,tip,.57);
    v1[2]+=.275*q;v2[2]+=.114*q;
    const l=[u-.311*q,p[1],v],r=[u+.291*q,p[1],v];
    motif(m,l,r,[v2[0]+.121,v2[1],v2[2]],v1,'spray',0xecffff);
    m.tri(v1,[v2[0]+.121,v2[1],v2[2]],tip,0xf5ffff);
    for(let j=0;j<3;j++){
      const t=1.241+.267*j+.134*sin(a*1.12);
      const [b,c,d]=mix(p,tip,t);
      const s=.043+.027*sin(a+j*1.87);
      if(s<.023)continue;
      const l=[b-s,c,d],r=[b+s,c-.031,d-.023],t1=[b,c+1.652*s,d-.044];
      m.tri(l,r,t1,0xe5f7f5);
      m.tri(r,l,[b,c-1.891*s,d+.036],0xc8ecf5);
    }
  }
}

function plungePool(m) {
  const x=17.862,z=88.598,rx=7.493,rz=5.937,n=m.near?34:15;
  const p=(i,r,y=0)=>{
    const a=TAU*i/n;
    return [x+rx*r*cos(a),y,z+rz*r*sin(a)];
  };
  const center=[x,0,z];
  for(let i=0;i<n;i++) {
    const s=.391+.108*sin(i*16.138),t=.391+.108*sin((i+1)*16.138);
    const a=p(i,1),b=p(i+1,1),c=p(i+1,t),d=p(i,s);
    const w=tint(0x629594,1+.036*cos(i*.981));
    m.face(a,b,c,d,w);
    m.tri(d,c,center,tint(0x92c8c3,1+.054*sin(i*14.18)));
    m.face(a,b,shift(b,-1.71),shift(a,-1.71),0x45665e);
    if(!m.near)continue;
    // A broken wake. Open arcs leave the dark wet margin visible.
    for(let j=0;j<4;j++){
      const r=.231+j*.161+.047*sin(i*4.75);
      if(cos(i*3.137+j*2.04)<-.29)continue;
      m.face(p(i,r,.041),p(i+1.478,r,.041),p(i+1.26,r+.014,.041),p(i+.242,r+.022,.041),j<2?0xcdecea:0x9ec2be);
    }
    const a1=p(i,1.021),w1=2.361+.726*cos(i*4.191);
    if(a1[2]>84.26){
      stone(m,a1[0],a1[2],-.352,w1,w1*.754,.776+.308*sin(i*4.33),i%3?0x7f796a:0x655f54,true);
    }
  }
  const rim=Array.from({length:n},(_,i)=>p(i,1.04));
  m.block(rim.map(([x,,z])=>[x,z]),.67);
  if(!m.near)return;
  const C=[18.116,.117,85.697],span=27;
  const wet=(i,r)=>{
    const a=i*TAU/span,s=1+.185*sin(a*7)+.08*cos(a*13);
    return [C[0]+3.312*r*s*cos(a),.084+.076*cos(a*11)*r,C[2]+2.846*r*s*sin(a)];
  };
  for(let i=0;i<span;i++) {
    const a=wet(i,1),b=wet(i+1,1),c=wet(i+1,.5),d=wet(i,.5);
    motif(m,a,b,c,d,'spray',i%2?0xccecf2:0xe3ebf2);
    m.tri(c,d,C,0xe4f9fc);
  }
  burst(m,18.153,85.943,.087,4.416,1.184,24);
}
// Weathered flat-topped slabs, with shoulders recessed a little from
// the walking plane. Only the central rectangular tops carry weight.
function ledge(m,x,z,w,d,y,b,i) {
  const p=(x1,z1)=>[x+w*x1,y,z+d*z1];
  const q=[p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5)];
  const c=tint(0xb0a798,.911+.106*cos(i*5.94));
  if(m.near)motif(m,...q,'fleck',tint(0xf6f6f1,.943+.076*sin(i*2.918)));
  else m.face(...q,c);
  const r=q.map(([u,,v],j)=>[u+Math.sign(u-x)*(.118+.101*sin(i+j)),y-.103,v]);
  const g=r.map(([u,,v])=>[u,b,v]);
  for(let j=0;j<4;j++) {
    const k=(j+1)%4;
    m.face(q[j],q[k],r[k],r[j],c);
    const col=tint(c,.771+.111*sin(i*3.815+j));
    if(m.near)motif(m,g[j],g[k],r[k],r[j],'fleck',tint(col,1.123));
    else m.face(g[j],g[k],r[k],r[j],col);
  }
  m.tread(x,z,w,d,y);
  if(!m.near)return;
  const tone=tint(c,.663),s=.314*sin(i*5.192);
  m.tri(p(-.469,s),shift(p(-.482,s+.081),.038),shift(p(.103,-s),.037),tone);
  m.tri(shift(p(.207,s-.076),.036),shift(p(.231,s+.026),.036),shift(p(.441,s-.156),.036),tone);
}
function stoneSteps(m,x,z,w,d,top,base,n,run) {
  ledge(m,x,z,w,d,top,base-1.521,n+.662);
  for(let j=0;j<n;j++){
    const v=z+d*.5+(j+.5)*run,h=ramp(top,base,j/n);
    const u=x+.192*cos(j*4.218);
    ledge(m,u,v,w*(.624+.126*sin(j*1.372)),run,h,base-.347,j+.537);
  }
}

function fallGrove(m) {
  // Stunted pines and low shrubs in cracks between the granite flanks.
  for(const [k,u,h,w]of [
    [3,-16.57,7.642,4.087],[5,-21.11,8.492,5.38],[6,24.232,5.521,3.613],
    [12,-16.57,6.951,4.594],[14,-24.232,6.072,4.252],[14,21.11,5.64,3.663],
    [20,-21.11,7.691,4.597],[24,-24.232,8.434,4.674],[26,21.11,6.614,4.262],
    [28,-21.11,6.841,4.311],[29,-24.232,7.267,5.194],[31,16.57,7.831,4.719],
    [32,21.11,6.417,4.733],[31,24.232,8.624,4.476]
  ]){
    const [x,y,z]=spine(k,u);
    pine(m,x,z,y-.221,h,w,-.143*sin(u+k));
    for(let j=0;j<3;j++)foliage(m,x+1.431*cos(j+k),z+1.238*sin(j+k),y-.62,1.78,1.791,2.863+.607*sin(j),k+j,true);
  }
  if(m.near)for(let k=3;k<32;k++)for(const q of [-24.232,-13.667,21.11]){
    if(sin(q+1.173*k)<.25)continue;
    const [x,y,z]=spine(k,q);
    const w=1.313+.772*cos(k*3.212+q);
    foliage(m,x,z,y-.396,1.363*w,w,1.174*w,k*.826+q,true);
    if(w>1.29)foliage(m,x+1.462,z-.353,y-.484,.977,.943,1.211,-k*.731,true);
  }
  for(const [x,z,y,h,w]of [
    [-10.84,87.15,-.235,8.187,4.527],[-3.68,88.82,-.241,6.75,4.968],[-12.58,102.76,-.061,8.117,4.812],
    [-4.932,111.63,-.169,5.366,3.177],[1.39,110.021,-.145,7.173,4.213],[5.742,105.5,-.146,8.298,5.491],
    [32.646,90.319,-.239,7.684,4.587],[37.639,87.83,-.248,9.12,4.846],[40.833,91.66,-.252,8.619,5.874],
    [39.87,97.699,-.246,6.234,4.284],[35.436,108.485,-.152,7.847,4.716],[18.399,103.31,-.16,5.366,3.942]
  ])pine(m,x,z,y,h,w,.162*sin(z));
  for(const [x,z,y]of [
    [-10.1,89.543,-.23],[-4.808,89.54,-.253],[-2.756,87.78,-.222],[.749,88.771,-.23],
    [-12.17,104.9,-.127],[-3.984,103.84,-.17],[-2.317,105.593,-.145],[4.752,106.218,-.18],
    [28.063,94.177,-.256],[29.849,92.416,-.24],[37.453,90.655,-.26],[38.917,92.474,-.24],
    [38.647,97.34,-.251],[39.658,99.432,-.255],[19.521,103.122,-.145],[15.736,102.742,-.154]
  ])roses(m,x,z,y,2.478+.494*sin(x),.921+.336*cos(z),1.897);
}
export function suyang(m) {
  const section=m.near?rib:[0,1,2.26,5.407,10.121,16.57,24.232,33.239,39.57,55.36];
  const offsets=section.slice(1).reverse().map(n=>-n).concat(section);
  for(let i=1;i<offsets.length;i++){
    const u=offsets[i-1],v=offsets[i];
    for(let k=0;k<course.length-1;k++)
      crag(m,[spine(k+1,u),spine(k+1,v),spine(k,v),spine(k,u)],k,u,v);
  }
  // The projected edge changes where each slab enters the natural
  // grade. Keep the shoulders passable without exposing the empty
  // space between the steep face and the much coarser hill below.
  const outline=[
    [-114.6,-17.8,-6.4],[-112.8,-24.8,27.7],[-111.6,-29.8,29.92],
    [-104.3,-29.9,45.91],[-100.3,-29.9,46.16],[-90.3,-28.21,46.13],
    [-81,-26.971,46.82],[-70.8,-26.59,50.93],[-63.3,-26.27,50.68],
    [-59,-28.34,51.35],[-51.52,-26.18,53.286],[-47.82,-25.534,53.973],
    [-43.2,-21.785,53.12],[-39.32,-20.95,52.964],[-34.7,-18.38,53.827],
    [-28.81,-16.95,55.43],[-25.02,-16.31,55.82],[-20.67,-16.938,52.933],
    [-14.77,-23.354,54.886],[-9.39,-24.28,57.464],[-4.67,-24.991,56.813],
    [2.93,-26.467,56.215],[7.77,-29.46,56.783],[13.56,-30.856,57.216],
    [22.77,-30.268,57.928],[31.49,-26.827,59.119],[36.65,-24.611,58.958],
    [40.34,-23.537,57.799],[47.38,-22.205,55.578],[57.91,-19.567,53.825],
    [65.39,-16.728,54.662],[68.97,-16.612,54.474],[73.12,-15.488,54.667],[76.01,-14.646,54.116],
    [83.31,-13.191,48.619],[86.97,-11.999,47.471]
  ];
  for(let i=1;i<outline.length;i++){
    const [a,l,r]=outline[i-1],[b,L,R]=outline[i];
    const top=course.reduce((t,[z,y])=>Math.abs(z-a)<13?Math.max(t,y+7.8):t,-1);
    m.block([[l,a],[r,a],[R,b],[L,b]],top);
  }
  torrent(m);
  burst(m,15.813,-18.972,64.387,3.181,1.706,18);
  burst(m,14.481,56.748,15.342,2.823,1.29,17);
  plungePool(m);
  // The high shoulder, two low ledges and the dry apron are independent
  // of the blocked pool. Every viewpoint has a continuous way back.
  stoneSteps(m,-8.19,109.39,3.657,3.073,1.68,-.143,10,.428);
  stoneSteps(m,6.73,95.74,3.182,2.799,1.133,-.187,7,.412);
  stoneSteps(m,34.28,99.71,3.46,2.979,1.143,-.157,7,.442);
  for(const [x,z,w,d,h]of [
    [-10.687,108.492,2.912,3.464,1.988],[-9.547,106.88,3.729,2.447,1.419],
    [-6.397,107.48,2.843,2.778,1.396],[-5.73,108.799,2.53,3.382,1.103],
    [5.583,93.612,2.817,2.628,1.081],[7.625,93.546,2.472,2.294,.832],[8.863,95.662,2.071,2.473,.778],
    [4.237,95.735,2.135,2.544,.894],[32.376,98.456,2.669,2.834,1.033],
    [34.421,97.246,3.647,2.69,1.147],[36.846,99.579,2.767,3.624,1.461],
    [3.541,89.835,3.327,3.416,1.182],[8.31,87.174,3.634,3.562,1.922],
    [27.806,87.33,3.873,3.17,1.938],[29.264,88.626,3.817,2.266,1.078]
  ])stone(m,x,z,-.253,w,d,h,cos(z)>.071?0x877f73:0x9f9a8e);
  fallGrove(m);
  if(!m.near)return;
  for(let j=0;j<43;j++){
    const x=-10.525+1.218*j,z=86.57+.322*cos(2.585*j),t=cos(j*5.921);
    if(x>9.11&&x<26.447)continue;
    stone(m,x,z,-.253,2.034+.742*t,1.478+.667*sin(j),1.317+.718*cos(5.81*j),t>=.214?0x958c7d:0x6f7165);
  }
}

// Monggumpo. The ridges follow the second visible belt of sand. Both
// sides of a crest, including the troughs, use the game's 10 m terrain
// triangles. There is no invisible staircase on top of a smooth dune.
function dunes(site) {
  const angle=site.angle*DEG,c=cos(angle),s=sin(angle);
  // Offset of the nearest game grid node from the georeferenced centre.
  const dx=-.00816552714,dz=2.7397;
  const [[cx,cz,w,d,y],...pads]=site.pads;
  // Outside the grading area the beach ends irregularly. These dry
  // foreshore samples are in decimetres from the game elevation tiles.
  // No water cell is raised or covered by the sand mesh.
  const dry=new Map(),vertex=new Map(),wet=new Map(),id=(i,j)=>i+64*j;
  // At the shoreline the game chooses a diagonal according to the
  // wet corners. Sample those elevations too, then trim above sea level.
  for(const [i,j,h] of [
    [-10,3,-1],[-6,-3,-6],[-6,-2,-6],[-5,-5,-6],[-5,-4,-6],[-5,-3,-6],
    [-2,-9,-1],[-2,-8,-1],[-1,-9,-1]
  ])wet.set(id(i,j),h*.1);
  for(const [i,j,h] of [
    [0,-15,10],[1,-15,10],[0,-14,10],[1,-14,10],[2,-14,11],[0,-13,10],[1,-13,11],
    [2,-13,12],[3,-13,6],[0,-12,11],[1,-12,13],[2,-12,6],[0,-11,13],[1,-11,7],
    [0,-10,9],[1,-10,6],[0,-9,6],[-1,-8,6],[-4,-7,11],[-3,-7,14],[-2,-7,7],
    [-4,-6,13],[-3,-6,9],[-4,-5,12],[-3,-5,6],[-4,-4,6],[-6,-1,6],[-7,0,6],
    [-8,1,6],[-9,3,6],[-10,4,6],[-12,5,13],[-11,5,6],[-12,6,8]
  ])dry.set(id(i,j),h*.1);
  for(let j=-17;j<=17;j++)for(let i=-17;i<=17;i++){
    const u=10*i+dx,v=10*j+dz,x=c*u+s*v,z=c*v-s*u,key=id(i,j);
    if(dry.has(key)){vertex.set(key,[x,dry.get(key)-y,z]);continue;}
    if(Math.abs(x-cx)>w/2)continue;
    if(z<cz-d/2&&z>=-102){vertex.set(key,[x,(wet.get(key)??0)-y,z]);continue;}
    if(Math.abs(z-cz)>d/2)continue;
    let h=y;
    for(const [X,Z,W,D,t,feather,yaw=0] of pads) {
      const C=cos(yaw*DEG),S=sin(yaw*DEG),l=x-X,q=z-Z;
      const r=Math.hypot(Math.max(0,Math.abs(C*l+S*q)-W/2),Math.max(0,Math.abs(C*q-S*l)-D/2));
      if(r>=feather)continue;
      const a=r/feather;
      h=Math.fround(t+(h-t)*a*a*(3-2*a));
    }
    vertex.set(key,[x,Math.round(h*10)/10-y,z]);
  }
  function ground(x,z) {
    const u=(c*x-s*z-dx)/10,v=(s*x+c*z-dz)/10;
    const i=Math.floor(u),j=Math.floor(v),k=id(i,j),a=u-i,b=v-j;
    const [p,q,r,t]=[k,k+1,k+64,k+65].map(i=>vertex.get(i)?.[1]);
    const h=a+b<1?p+(q-p)*a+(r-p)*b:t+(r-t)*(1-a)+(q-t)*(1-b);
    if(!Number.isFinite(h))throw Error('No dry sand under '+[x,z]);
    return h;
  }
  return {vertex,ground,base:y};
}
function windRipples(m,tri,h) {
  // Intersect a narrow wind line with one terrain triangle at a time.
  // Endpoints therefore stay on the same side of a slope break.
  const zs=tri.map(v=>v[2]),l=Math.min(...zs),r=Math.max(...zs),step=1.192;
  for(let i=Math.ceil(l/step);i<r/step;i++) {
    const z=i*step;
    if(z>19||z< -39)continue;
    const line=[];
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3];
      if((a[2]<z)!==(b[2]<z))line.push(mix(a,b,(z-a[2])/(b[2]-a[2])));
    }
    if(line.length!==2)continue;
    const [a,b]=line.sort((v,w)=>v[0]-w[0]);
    if(b[0]-a[0]<2.113)continue;
    const w=cos(a[0]*3.91+i),q=sin(b[0]*.517-i);
    const p=shift(mix(a,b,.274+.149*w),.071),t=shift(mix(a,b,.75+.159*q),.071);
    const x=ramp(p[0],t[0],.523+.19*q);
    const u=z+.074+.028*w;
    m.tri(p,t,[x,h(x,u)+.078,u],tint(q>.217?0xf3e6c6:0xd9c598,z< -29?.859:1.04));
  }
}
function sand(m,{vertex,ground,base}) {
  const margin=([x,y,z])=>Math.min(
    9*(y+base-.109),
    x+106.918+5.318*sin(z*.123),108.484-x+6.384*sin(z*.182),42.137-z+3.343*cos(x*.146)
  );
  function patch(a,b,c) {
    if(!a||!b||!c)return;
    const tri=[a,b,c],poly=[];
    for(let j=0;j<3;j++) {
      const u=tri[j],v=tri[(j+1)%3],f=margin(u),g=margin(v);
      if(f>=0)poly.push(u);
      if((f<0)!==(g<0))poly.push(mix(u,v,f/(f-g)));
    }
    if(poly.length<3)return;
    const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
    const wet=Math.min(1,Math.max(0,(-z-23)/29));
    const rim=Math.min(1,Math.max(0,1-margin([x,0,z])/17));
    const tone=1.017-.219*wet-.228*rim+.022*sin(x+z);
    const color=tint(m.near?0xf9fafa:0xe7d5b5,tone);
    const U=202+3.127*sin(z),V=160+1.828*cos(x);
    const emit=(a,b,c)=>{
      if(!m.near){m.tri(a,b,c,color);return;}
      const q=(a[0]+b[0]+c[0])/3,t=(a[2]+b[2]+c[2])/3;
      const tex=([l,,r])=>uv(U+(l-q)*13.41,V+(r-t)*10.62);
      m.tri(a,b,c,color,TEX.clock,[a,b,c].map(tex));
    };
    for(let i=2;i<poly.length;i++) {
      const p=[poly[0],poly[i-1],poly[i]];
      const [[u,,v],[s,,t],[l,,r]]=p;
      if(Math.abs((s-u)*(r-v)-(l-u)*(t-v))<.67)continue;
      // Nine equal patches per dry facet keep the grain fine at eye
      // level. All subdivisions are in the original terrain plane.
      const n=m.near?3:1;
      const pt=(a,b)=>shift(p[0].map((v,j)=>v+((p[1][j]-v)*a+(p[2][j]-v)*b)/n),.044);
      for(let q=0;q<n;q++)for(let j=0;j<n-q;j++){
        const L=pt(q+1,j),R=pt(q,j+1);
        emit(pt(q,j),L,R);
        if(j+q<n-1)emit(R,L,pt(q+1,j+1));
      }
    }
    if(m.near&&tri.every(v=>margin(v)>.14))windRipples(m,tri,ground);
  }
  for(const [id,a]of vertex) {
    const b=vertex.get(id+1),c=vertex.get(id+64),d=vertex.get(id+65);
    if(b&&c&&d) {
      const wet=t=>t[1]+base<=.001;
      if([a,b,c,d].some(wet)) {
        const r=Math.abs(a[1]-d[1])-Math.abs(b[1]-c[1]);
        if(r<-.01||(r<=.01&&wet(a)===wet(d)&&wet(b)!==wet(c))){
          patch(a,b,d);patch(a,d,c);continue;
        }
      }
    }
    patch(a,b,c);patch(c,b,d);
  }
}

// Broken shore rocks. A sloping pale seam crosses the weathered sides
// above their darker wet bases. The outcrops here are illustrative.
function shoreRock(m,x,z,y,w,d,h,k) {
  m.frame(x,z,.487*cos(k),()=>{
    const n=m.near?8:6,rim=[];
    const p=(j,f,u)=>{
      const a=j*TAU/n+.074*k,b=.932+.105*sin(k*1.723+j*11.42);
      const l=.5*w*b*f*cos(a),r=.5*d*b*f*sin(a);
      return [l+w*.158*u*cos(k),y+h*(u+.159*sin(a+3*k)+.051*cos(j*9.16)),r+.114*d*u];
    };
    const tip=j=>p(j,.673+.174*sin(j*3.873+k),.769);
    const cap=[w*.204*cos(k),y+h,d*.193],stone=tint(0x857868,1+.181*sin(k+.613));
    for(let i=0;i<n;i++) {
      const j=(i+1)%n,l=p(i,1,-.671),r=p(j,1,-.671),L=tip(i),R=tip(j);
      const b=tint(stone,.837+.175*sin(i*4.13+k));
      const [u,,v]=p(i,.917,.216);
      rim.push([u,v]);
      if(m.near) {
        const A=mix(l,L,.579),B=mix(r,R,.579),C=mix(r,R,.703),D=mix(l,L,.703);
        const a=shift(A,.037+.011*cos(k+i)),d1=shift(D,.071);
        const b1=shift(B,.037+.011*cos(k+j)),c1=shift(C,.071);
        motif(m,l,r,B,A,'fleck',tint(b,.824));
        m.face(A,B,b1,a,tint(0xb9a487,.939+.102*sin(k+i)));
        motif(m,a,b1,C,D,'fleck',tint(b,1.114));
        m.face(D,C,c1,d1,tint(0x4f493e,1+.13*cos(i)));
        motif(m,d1,c1,R,L,'fleck',tint(b,1.378));
      }else m.face(l,r,R,L,b);
      m.tri(L,R,cap,tint(stone,1.136+.134*sin(i*2.147)));
    }
    if(h>.39)m.block(rim,y+h);
  });
}
function duneGrass(m,x,z,y,w,s) {
  const n=11;
  for(let i=0;i<n;i++){
    const a=s+i*2.417,k=.58+.345*cos(s+i*1.314),h=w*(.372+.673*k);
    const u=x+.194*w*cos(a),v=z+.172*w*sin(a);
    const b=[u,y-.081,v],top=[u+.183*w*cos(a),y+h,v+.431*w+.204*w*sin(a)];
    const L=[u+.05*w*cos(a),y+h*.58,v+.17*w+.121*w*sin(a)];
    const R=[L[0]+.081*cos(a),L[1]-.021,L[2]+.087*sin(a)];
    const c=tint(i%4?0x8c914b:0xb1964f,.804+.317*k);
    m.tri(b,L,R,c);m.tri(L,R,top,tint(c,1.187));
    if(i%4===0){
      const [q,h1,r]=top;
      m.tri([q-.063,h1,r],[q+.043,h1,r],[q+.114,h1+.152,r+.174],0xd4b970);
    }
  }
}
function shell(m,x,z,y,r,k) {
  const n=7,v=[x,y,z],col=k%3===0?0xbda490:0xebd9bf;
  const lip=i=>{
    const a=i*.33-1.14+k;
    return [x+r*cos(a),y+.063+.021*(i%2),z+r*sin(a)];
  };
  for(let i=0;i<n;i++)m.tri(v,lip(i),lip(i+1),tint(col,(i%2)?.943:1.122));
}
function driftwood(m,x,z,g,theta,l) {
  const p=(s,t,h)=>{
    const u=x+l*(s*cos(theta)-t*sin(theta)),v=z+l*(s*sin(theta)+t*cos(theta));
    return [u,g(u,v)+h,v];
  };
  const w=0xa48a69,c=0xc9ae89;
  const a=p(-.51,-.03,.096),b=p(-.242,.017,.144),d=p(.231,.01,.23),e=p(.527,.052,.17);
  m.beam(a,b,.181,w,7);m.beam(b,d,.147,c,7);m.beam(d,e,.102,w,6);
  m.beam(d,p(.369,-.078,.297),.057,c,5);
  m.beam(b,p(-.23,.073,.213),.106,w,5);
  m.beam(p(-.23,.073,.213),p(-.062,.117,.183),.061,c,4);
  m.beam(p(-.019,.014,.277),p(.219,.036,.267),.028,0x83654a,4);
}
function strand(m,g) {
  // A naturally stepped walk along three exposed flat tops.
  ledge(m,55.57,-39.16,2.19,1.834,-1.245,-2.37,4.185);
  ledge(m,57.875,-39.16,2.42,1.911,-1.051,-2.49,2.685);
  ledge(m,60.285,-39.16,2.4,2.038,-.866,-2.44,7.844);
  for(const [i,[x,z,w,d,h]] of [
    [56.46,-41.53,2.631,2.186,.813],[58.934,-41.815,3.265,2.613,1.016],
    [61.629,-42.077,2.885,3.313,1.245],[62.324,-39.452,1.981,2.451,1.273],
    [65.368,-41.772,5.263,4.798,2.67],[69.184,-41.149,3.806,3.927,1.561],
    [67.921,-44.757,3.73,2.479,1.188],[71.21,-43.77,2.916,2.883,.873],
    [62.274,-36.991,2.372,2.817,1.068],[59.252,-37.278,3.284,1.652,.731],
    [52.309,-41.666,3.752,2.289,.941],[50.385,-42.897,2.516,1.593,.703],
    [46.193,-42.113,2.145,1.493,.621],[43.063,-44.618,1.649,1.342,.472],
    [-53.607,-24.483,3.664,3.411,1.372],[-50.783,-26.111,2.664,2.018,.687],
    [-57.027,-24.058,2.476,2.166,.914],[-47.572,-27.11,2.298,1.739,.588],
    [-75.443,-43.682,2.584,2.234,.732],[-77.848,-42.492,1.787,1.542,.681],
    [-82.638,-41.764,3.722,2.842,1.141],[-80.224,-44.171,2.585,2.246,.951]
  ].entries())shoreRock(m,x,z,g(x,z),w,d,h,i*2.197);
  if(!m.near)return;
  for(let j=0;j<44;j++) {
    const x=47.181+j*.591,z=-43.881+2.76*sin(j*2.418),w=.427+.167*sin(j*1.819);
    stone(m,x,z,g(x,z),w,.762*w,w*.416,cos(j)<-.026?0x91846e:0xafa08b,false);
  }
  for(const [x,z,t,l]of [[-6.631,-30.78,-.277,3.4],[39.281,-35.717,.141,4.281],[-39.926,-27.394,.244,3.597],[49.533,-37.198,-.38,2.461]])
    driftwood(m,x,z,g,t,l);
  for(let j=0;j<102;j++) {
    const x=54.321*cos(j*1.968),z=-34.044+6.832*sin(j*.7349);
    shell(m,x,z,g(x,z)+.066,.116+.058*sin(j*2.437),j);
  }
}

function shelterbelt(m,g) {
  const tree=(x,z,h,r)=>pine(m,x,z,g(x,z)-.054,h,r,.127*sin(x),.178+.107*cos(x+z));
  for(let j=0;j<23;j++){
    const x=-99.207+9.043*j+1.75*sin(2.547*j);
    const z=36.54+5.33*cos(1.937*j);
    tree(x,z,7.707+1.644*cos(j*2.184),5.32+.867*sin(j));
    foliage(m,x,z-1.086,g(x,z)-.258,2.487,2.132,2.55+.49*cos(j),j*3.11,true);
  }
  for(const [x,z,h,r]of [
    [-95.391,14.275,6.678,4.529],[-87.742,17.24,8.113,5.24],[-77.396,23.44,7.25,5.07],
    [-64.171,11.643,6.557,4.126],[-60.91,20.782,8.284,5.118],[-48.472,18.594,7.772,5.61],
    [-34.746,24.971,7.322,4.751],[-25.598,20.769,6.898,4.911],[-18.334,14.713,8.418,5.711],
    [-14.513,21.324,7.83,5.337],[-9.898,5.742,5.776,4.289],[-1.169,20.373,6.13,5.154],
    [2.544,12.799,7.81,4.632],[12.623,18.245,8.651,5.646],[21.432,22.623,7.192,5.033],
    [25.433,10.499,5.731,4.281],[39.771,23.594,8.224,5.411],[41.133,12.141,6.953,4.936],
    [53.124,14.341,6.32,4.792],[58.741,16.846,7.937,5.238],[64.311,25.276,8.574,5.537],
    [78.216,8.463,6.123,4.173],[82.246,17.183,7.724,5.414],[94.276,11.972,5.416,4.241],
    [-96.293,-10.452,5.13,3.86],[76.584,-13.375,5.91,3.919]
  ])tree(x,z,h,r);
  // Beach roses cluster on the protected slope just inland of the lip.
  for(const [i,[x,z]]of [
    [-97.498,11.044],[-84.835,5.661],[-72.72,4.838],[-62.717,10.129],[-49.39,17.348],
    [-41.628,-2.159],[-28.995,8.606],[-13.486,13.722],[-11.64,4.799],[-6.832,4.707],
    [.843,10.039],[2.686,8.948],[7.843,14.892],[12.971,16.275],[19.811,8.644],
    [24.388,7.489],[26.066,8.426],[30.41,8.176],[40.313,8.584],[43.351,10.784],
    [51.872,11.887],[54.273,13.122],[69.071,9.218],[77.413,5.318],[91.127,9.815],
    [76.878,-11.8],[63.785,-12.593],[49.011,-15.711],[41.724,-13.498],[28.461,-11.623],
    [13.138,-16.649],[7.657,-11.791],[-32.69,-13.289],[-52.557,-14.987],[-68.655,-12.272],
    [-68.529,-14.181],[-77.38,-13.862],[-89.662,-12.811]
  ].entries()){
    const w=2.171+.832*sin(i*2.93);
    const h=g(x,z);
    roses(m,x,z,h,w,.821+.243*cos(i*.926),1.543);
    if(i%3===1)foliage(m,x+.937,z+.917,h-.328,1.418,1.104,1.549,2*i,true);
    if(!m.near)continue;
    for(let j=0;j<3;j++) {
      const u=x+w*(.736*cos(j*2.1+i)),v=z-1.243+.739*sin(j*3.792);
      duneGrass(m,u,v,g(u,v),.643+.21*cos(i+j),3*i+j);
    }
  }
  // Short wind-pruned groups meet the sand at the foot of taller
  // flowers. Keep the clear strip between the crescents continuous.
  for(const [i,[x,z]]of [
    [-8.411,7.934],[-12.723,3.946],[1.363,9.668],[8.431,-10.813],[15.279,-17.413],
    [19.269,8.155],[27.258,9.537],[39.516,8.527],[44.454,10.238],[53.872,10.741],
    [-67.219,-13.596],[-69.161,-12.258],[-49.444,-16.132],[-32.409,-14.371]
  ].entries())foliage(m,x,z,g(x,z)-.147,.829+.269*sin(i),.758,.573+.067*cos(i),i*4.131,true);
  roses(m,-2.234,5.719,g(-2.234,5.719),1.678,.453,1.184);
  roses(m,43.159,7.369,g(43.159,7.369),1.713,.467,1.268);
  if(!m.near)return;
  for(let j=0;j<63;j++) {
    const x=-83.761+2.707*j+.796*sin(j),z=-17.94+3.61*sin(j*.349);
    duneGrass(m,x,z,g(x,z),.437+.187*cos(j*3.976),j);
  }
}
export function monggum(m) {
  const d=dunes(m.site);
  sand(m,d);
  strand(m,d.ground);
  shelterbelt(m,d.ground);
}
