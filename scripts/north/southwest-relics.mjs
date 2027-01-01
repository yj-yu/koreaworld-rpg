// North Hwanghae. Unjong and Songnim use mapped building and field outlines.
// Wolpa depicts a historical landscape. Its precise location, survival and
// paintwork are unknown. The open hall follows two old views up the river.
import { TEX, PI, TAU, sin, cos, min, max, abs, mix, tint } from './model-kit.mjs';

const sides=[-1,1], ivory=0xebe8d9, lime=0xd9d4c4, gray=0x99978e, shadow=0x565750;
const steel=0x3f5456, blue=0x486f7a, red=0xa64637, stone=0x918a7b;
const paintings = {
  arena:[4,4,126,41], moon:[132,4,252,41], shop:[4,48,122,83], band:[129,48,252,83],
  glass:[4,90,80,167], turf:[87,90,166,167], wall:[173,90,252,167],
  paving:[4,174,83,252], sand:[90,174,171,252], lotus:[178,174,252,252]
};

function art(m,a,b,c,d,name,color=0xffffff) {
  const [x,y,r,t]=paintings[name];
  const uv=(i,j)=>[(i/256-.009)/.982,1-(j/256-.009)/.982];
  m.face(a,b,c,d,color,TEX.arch,[uv(x,t),uv(r,t),uv(r,y),uv(x,y)]);
}

function panel(m,x,z,w,b,t,name,c) {
  art(m,[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],name,c);
}

function paved(m,x,z,w,d,y,key='paving',scale=4,color=0xffffff) {
  const n=m.near?Math.ceil(w/scale):1,k=m.near?Math.ceil(d/scale):1;
  const p=(i,j)=>[x+(i/n-.5)*w,y,z+(j/k-.5)*d];
  for(let i=0;i<n;i++)for(let j=0;j<k;j++) {
    const c=tint(color,.976+.024*cos(7.7*i+2.31*j));
    const a=p(i,j),b=p(i+1,j),u=p(i+1,j+1),v=p(i,j+1);
    if(m.near)art(m,a,b,u,v,key,c);
    else m.face(a,b,u,v,tint(key==='sand'?0xc1a882:key==='turf'?0x878850:0xbebcb4,.96));
  }
}

function terrace(m,x,z,w,d,y,base,key='paving',c=0xffffff,scale=4) {
  paved(m,x,z,w,d,y,key,scale,c);
  const corner=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let i=0;i<4;i++) {
    const [dx,dz]=corner[i],[u,v]=corner[(i+1)%4];
    const n=key==='sand'&&m.near?Math.ceil((i%2?d:w)/2.6):1;
    const p=(j,h)=>[x+w*(dx+(u-dx)*j/n)/2,h,z+d*(dz+(v-dz)*j/n)/2];
    for(let j=0;j<n;j++) {
      const a=p(j,base),b=p(j+1,base),f=p(j+1,y),e=p(j,y);
      if(n>1)art(m,a,b,f,e,'wall',tint(0xfffbf2,.95+.05*sin(j*5)));
      else m.face(a,b,f,e,gray);
    }
  }
  m.tread(x,z,w,d,y);
}

// A stair descends toward +Z. Each physical nosing coincides with a tread.
function stair(m,x,z,w,run,y,h,count,color) {
  const rise=(y-h)/(count+1),d=run/count;
  for(let i=0;i<count;i++) {
    const top=y-rise*(i+1),v=z+d*i;
    if(m.near) {
      const a=[x-w/2,top,v],b=[x+w/2,top,v];
      const c=[x+w/2,top,v+d],e=[x-w/2,top,v+d];
      m.face(a,b,c,e,tint(color,1.13+.06*cos(i*5)));
      m.face(c,e,[e[0],top-rise,v+d],[c[0],top-rise,v+d],tint(color,.68));
      for(const X of [a[0],b[0]])m.face([X,h-.2,v],[X,h-.2,v+d],[X,top,v+d],[X,top,v],stone);
      m.tread(x,v+d/2,w,d,top);
      m.box(x,v+d-.047,w+.016,.076,top-.038,top+.012,tint(color,1.28));
    }
  }
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y-rise,z],[x-w/2,y-rise,z],gray);
  if(!m.near) {
    const a=[x-w/2,y,z],b=[x+w/2,y,z],u=[x+w/2,h,z+run],v=[x-w/2,h,z+run];
    m.face(a,b,u,v,color);
    m.tri(a,v,[v[0],h,z],stone);m.tri(b,u,[u[0],h,z],stone);
  }
}

// Low-cost irregular crowns, hewn rocks and terracotta vessels.
function turned(m,x,z,rows,c,n=7,angle=0) {
  const first=rows[0],last=rows.at(-1);
  function vertex([h,w,d=w,u=0,v=0,t=0],i) {
    const a=i*TAU/n+angle+t;
    return [x+u+w*cos(a),h,z+v+d*sin(a)];
  }
  for(let i=0;i<n;i++) {
    let a=vertex(first,i),b=vertex(first,i+1);
    if(first[1])m.tri([x+(first[3]||0),first[0],z+(first[4]||0)],a,b,tint(c,.68));
    for(let j=1;j<rows.length;j++) {
      const f=vertex(rows[j],i),e=vertex(rows[j],i+1);
      if(!rows[j][1])m.tri(a,f,b,c);
      else if(!rows[j-1][1])m.tri(a,f,e,c);
      else m.face(a,f,e,b,c);
      a=f;b=e;
    }
    if(last[1])m.tri([x+(last[3]||0),last[0],z+(last[4]||0)],b,a,c);
  }
}

function crown(m,x,z,y,w,d,h,color) {
  turned(m,x,z,[[y-h,0],[y-h*.54,w*.87,d*.84],[y+h*.21,w,d,0,0,.13],
    [y+h*.77,w*.69,d*.61],[y+h,0]],color,m.near?7:4,.21);
}

function juniper(m,x,z,y,h,color) {
  const w=h*.162;
  m.disc(x,z,.04+.024*h,y-.43,y+.6*h,0x665041,m.near?7:4);
  m.rect(x,z,.12+h*.056,.12+h*.056,y+h*.74);
  const n=m.near?3:1;
  for(let i=0;i<n;i++) {
    const b=y+h*(.154+.171*i),t=y+h*(1-.089*(n-i-1)),r=w*(1-.19*i);
    turned(m,x,z,[[b,0],[b+.09*h,r,.93*r],[t,0,.01,.23*r]],tint(color,.91+.082*i),m.near?8:5,i+.1);
    if(m.near)for(let j=0;j<5;j++) {
      const a=j*TAU/5+i;
      crown(m,x+.65*r*cos(a),z+.61*r*sin(a),b+.18*h,.45*r,.4*r,.156*h,tint(color,1+.105*sin(a*3)));
    }
  }
}

// The road median lies 1.65 m north of the footprint centre. A single loft
// spans both carriageways. The two flights are inside the opposite piers.
const gallery=8.12, pier=15.9, rose=0xc36579, roseShade=0x994958, darkPane=0x31505b;

function roadGallery(m) {
  m.loft(0,0,16.4,pier*2,gallery,6.34);
  m.box(0,0,16.39,2*pier,6.67,gallery,ivory,0,1,1,lime);
  m.box(0,0,12.68,2*pier-.6,6.51,6.69,shadow);
  for(const s of sides) {
    m.box(s*7.15,0,1.17,2*pier,6.36,6.73,lime);
    if(m.near) {
      m.box(s*7.15,0,1.32,2*pier,6.46,6.62,roseShade);
      for(let i=-5;i<=5;i++) {
        if(s>0)m.box(0,i*2.68,12.41,.098,6.39,6.54,gray);
        m.box(3.82*s,i*2.68+.296,1.49,.25,6.387,6.54,ivory);
      }
    }
    m.frame(8.2*s,0,-s*PI/2,()=>{
      // The glazing sits slightly behind the white horizontal frame.
      const n=m.near?11:4,w=30.64/n;
      for(let i=0;i<n;i++) {
        const x=(i-(n-1)/2)*w;
        panel(m,x,-.18,w,9.54,12.47,'glass',tint(0xf0fbff,.955+.045*sin(i*13)));
        if(m.near)m.box(x-w*.5,-.16,.105,.25,9.4,12.63,0xc5cccc);
      }
      for(const t of [9.36,12.6])m.box(0,-.065,31.33,.59,t-.14,t+.14,ivory);
      for(const t of sides)m.box(15.54*t,.018,.315,.423,9.24,12.74,ivory);
      m.rect(0,-.15,30.96,.22,12.74,gallery-.06);
      if(m.near) {
        m.box(0,-.38,30.98,.24,9.49,9.64,lime);
        for(let j=-5;j<=5;j++)m.box(j*2.73,-.249,.12,.17,9.51,12.54,0xa7aea9);
      }
    });
  }
  if(!m.near)return;
  for(let i=-8;i<=8;i++)m.box(0,i*1.78,15.64,.036,gallery,gallery+.016,0xb1ab9c);
  for(const s of sides)for(const x of [4.38,7.44])m.box(x*s,0,.069,30.68,gallery,gallery+.022,0xaf6e5c);
}

function longFascia(m) {
  m.box(0,1.65,16.4,66,12.58,14.78,lime);
  m.box(0,1.65,16.76,66.4,14.76,14.97,ivory);
  m.box(0,1.65,15.8,65.5,14.92,15.06,gray);
  for(const s of sides) {
    m.frame(0,1.65,s===1?0:PI,()=>{
      for(const [b,t]of [[6.91,9.43],[12.54,14.74]]) {
        m.box(8.13,0,.44,66,b,t,ivory);
        m.box(8.324,0,.134,65.7,b+.24,t-.23,rose);
        m.box(0,32.86,16.46,.61,b+.02,t-.02,ivory);
        m.box(0,33.148,16.32,.113,b+.27,t-.27,rose);
        if(m.near) {
          m.box(8.33,0,.238,65.98,b+.095,b+.218,roseShade);
          m.box(8.33,0,.2,65.96,t-.24,t-.11,0xf9f1e2);
          m.box(0,33.14,16.53,.14,b+.099,b+.21,0xbdab99);
          for(let i=-10;i<=10;i++)m.box(8.4,i*3.08,.039,.045,b+.277,t-.273,0xb6596c);
        }
      }
      m.rect(8.12,0,.35,66,9.5,6.89);
      m.rect(0,32.85,16.42,.43,9.53,6.95);
      if(!m.near)return;
      for(let i=-4;i<=4;i++) {
        m.box(4.26,i*7.14,7.56,.25,12.22,12.64,0xbab3a0);
        m.box(3.82,i*7.14+.57,1.9,.48,12.37,12.61,ivory);
      }
      m.box(0,32.84,16.1,.48,9.375,9.53,ivory);
      for(let i=-5;i<=5;i++)m.box(1.4*i,32.85,.045,.04,9.51,9.75,steel);
      m.box(0,32.85,14.08,.073,9.742,9.81,steel);
    });
  }
}

function stairPier(m,end) {
  const a=18.94,b=21.84,center=(a+b)/2;
  const concrete=0xccc3b3;
  for(const [x,z,w,d]of [
    [0,(pier+a)/2,16.4,a-pier],[6.915,center,2.57,b-a],[0,(end+b)/2,16.4,end-b]
  ]) {
    m.box(x,z,w,d,-.33,gallery,concrete,m.near?TEX.stone:0,1.4,.87,lime);
    m.tread(x,z,w,d,gallery);
  }
  m.frame(5.63,center,PI/2,()=>stair(m,0,0,b-a,11.76,gallery,0,42,0xa8a498));
  m.rect(-7.17,center,2.06,b-a,9.49,6.89);
  if(m.near) {
    for(const z of [a+.052,b-.052]) {
      m.beam([-6.19,1.012,z],[5.63,9.062,z],.082,steel,6);
      for(let i=0;i<=6;i++){
        const x=-6.12+i*1.94,h=.138+7.94*i/6;
        m.box(x,z,.085,.085,h-.18,h+.894,steel);
      }
      m.box(-1.18,z,13.62,.104,8.982,9.115,steel);
      m.box(-1.56,z,12.93,.061,8.486,8.56,gray);
      for(let i=0;i<10;i++)m.box(-7.76+i*1.29,z,.096,.107,gallery-.03,9.01,gray);
      m.rect(-1.19,z,13.55,.136,9.17,7.945);
    }
    // Deep rectangular reveals along the shadowed inner wall.
    for(let j=0;j<6;j++) {
      const x=j*2.52-6.31,y=j===5?4.25:2.19;
      m.frame(x,pier-.068,PI,()=>{
        m.box(0,0,1.11,.134,y-.123,4.986,shadow);
        panel(m,0,.073,.935,y,4.813,'glass',0xb4bbbe);
        m.box(0,.24,1.27,.468,y-.13,y-.025,lime);
        m.box(0,.116,.069,.105,y,4.858,gray);
      });
    }
    for(const s of sides) {
      m.box(s*8.223,17.385,.139,2.78,.09,6.98,0xd6c9bb,TEX.stone,2.7,.784);
      m.box(s*8.296,18.71,.244,.367,.076,6.92,ivory);
    }
  }
  const z=end-6.68;
  m.box(.04,z,6.98,5.527,7.93,12.68,0xc8beab);
  m.rect(.04,z,7.02,5.57,12.67,gallery-.1);
  m.box(0,z,7.44,5.824,14.91,16.76,0xbab4a8,m.near?TEX.stone:0,1.08,.74);
  m.box(0,z,7.72,5.976,16.72,16.96,0x99968f);
  for(const s of sides) {
    if(m.near) {
      m.box(s*3.527,z,.11,5.24,9.03,11.842,darkPane);
      for(let i=-3;i<=3;i++)m.box(s*3.607,z+.82*i,.11,.079,8.952,11.98,ivory);
      for(let i=0;i<5;i++)m.box(s*3.746,z,.21,3.496,15.368+.21*i,15.5+.21*i,0x767975);
      m.box(s*6.52,z,.485,.485,gallery,12.7,ivory);
      m.rect(s*6.52,z,.526,.526,12.76,gallery-.084);
    }
    m.box(s*4.75,end-1.436,.363,.396,gallery,12.69,ivory);
    m.rect(s*4.75,end-1.436,.391,.429,12.71,gallery-.126);
  }
}

function shopWing(m,end) {
  const width=end-18.15,center=22.14+width/2;
  m.box(0,center,16.74,width,-.246,5.936,0xe0dccc);
  m.rect(0,center,16.82,width,6.068);
  m.box(0,center,17.58,width+.83,5.94,6.38,ivory);
  m.box(0,center,17.88,width+1.08,6.372,6.582,gray);
  for(const s of sides)m.frame(s*8.37,center,-s*PI/2,()=>{
    m.box(0,.236,width+.48,.628,5.248,6.12,rose);
    m.box(0,.201,width+.7,.694,5.166,5.308,ivory);
    m.box(s*(-width/2+.748),.21,1.723,.641,0,5.296,rose);
    const bins=4,w=(width-2.844)/bins;
    for(let i=0;i<bins;i++) {
      const x=s*((i+.5)*w-(width/2-2.253)),bottom=i===0?.16:1.231;
      m.box(x,.061,w-.26,.174,bottom-.07,4.567,darkPane);
      panel(m,x,.185,w-.426,bottom,4.46,'glass');
      if(!m.near)continue;
      m.box(x,.21,w-.214,.358,bottom-.16,bottom-.053,ivory);
      m.box(x,.15,w-.214,.26,4.47,4.63,ivory);
      m.box(x,.211,.085,.092,bottom-.03,4.488,ivory);
      m.box(x,.211,w-.376,.093,3.369,3.461,ivory);
      if(i===0)for(const v of sides)m.box(x+v*.18,.32,.067,.178,1.06,1.65,lime);
    }
    if(m.near) {
      const x=s*(w*.5-width*.5+2.253);
      m.box(x,.185,2.243,.185,4.56,5.266,steel);
      panel(m,x,.305,2.163,4.585,5.198,'shop');
      m.box(s*(-width/2+.249),.573,.195,.19,.098,5.17,ivory);
    }
  });
  m.box(0,center+width/2+.062,16.397,.248,5.213,6.123,rose);
  if(m.near)for(let j=-2;j<=2;j++) {
    const x=j*2.87;
    m.box(x,center+width*.5,2.5,.34,1.31,4.56,ivory);
    panel(m,x,center+width*.5+.215,2.23,1.432,4.42,'glass');
  }
}

function kiosk(m,width,accent) {
  const stripes=m.near?22:10,runs=m.near?7:3,dx=width/stripes;
  const point=(x,j)=>[x,2.283+.736*sin(j*PI/runs),1.42*cos(j*PI/runs)];
  for(let i=0;i<stripes;i++) {
    const a=-width*.5+i*dx,b=a+dx,c=i%2?ivory:accent;
    for(let j=0;j<runs;j++)m.face(point(a,j),point(b,j),point(b,j+1),point(a,j+1),c);
    if(m.near) {
      const v=[a+.52*dx,1.931,1.42],p=point(a,0),q=point(b,0);
      m.tri(p,q,v,c);
      m.tri(p,v,[a+.055*dx,2.043,1.42],c);
      m.tri(q,[b-.055*dx,2.043,1.42],v,c);
      m.face(point(a,runs),point(b,runs),[b,2.097,-1.42],[a,2.097,-1.42],c);
    }
  }
  for(let j=-1;j<=1;j++)for(const z of [-1.26,1.26]) {
    const x=j*(width*.5-.11);
    m.box(x,z,.061,.066,.003,2.527,gray);
    m.rect(x,z,.13,.13,2.58);
    if(m.near) {
      m.box(x,z,.213,.21,-.014,.092,shadow);
      m.beam([x,2.196,z],[x,2.872,0],.041,steel);
    }
  }
  m.box(0,.574,width-.324,.94,0,.901,0xd7c398);
  m.box(0,.586,width-.207,1.085,.889,.976,ivory);
  m.rect(0,.59,width-.171,1.16,1.342);
  m.box(0,-1.018,width-.48,.526,0,.994,0x74503a);
  m.rect(0,-1.02,width-.441,.563,1.361);
  if(!m.near)return;
  m.box(0,.543,width-.282,.994,.596,.737,accent);
  for(let i=-3;i<=3;i++) {
    const x=i*(width-.645)/7;
    const c=[0xc8873b,0xa74438,0x526f47,0xc78740][(i+4)%4];
    if(i!==2&&i!==-1) {
      m.box(x,.576,1.0,.793,.97,1.154,0xa4774b);
      for(let j=-1;j<=1;j++)for(const z of [.353,.632,.829]) {
        const X=x+.264*j+.044*sin(12*z),h=1.148+.035*sin(6.17*z+3*j);
        crown(m,X,z,h,.129,.142,.142,tint(c,1+.125*cos(j+3*z)));
      }
    } else {
      for(let j=-2;j<=2;j++)for(const z of [.362,.79]) {
        const X=x+.195*j;
        const hue=j%2?0x386655:0x9b6642;
        turned(m,X,z,[[.967,.069],[1.263,.081],[1.321,.045],[1.433,.041]],hue,5);
        m.disc(X,z,.08,1.067,1.189,0xd8c697,5);
      }
    }
    for(let j=-1;j<2;j++) {
      const b=1.081+.119*(1+cos(i+3*j));
      const a=x+.26*j;
      m.box(a,-.953,.228,.215,.985,b,c);
      m.box(a,-.815,.139,.078,1.009,1.07,ivory);
    }
    m.box(x,1.135,.414,.064,.779,.939,ivory);
    for(const d of [0,.046])m.box(x,1.177,.264,.034,.816+d,.843+d,shadow);
  }
}

function refreshments(m,x,z) {
  if(!m.near)return;
  m.disc(x,z,.58,.736,.826,0xc7bd99,12);
  m.disc(x,z,.083,.06,.74,steel,7);
  m.disc(x,z,.43,0,.097,shadow,9);
  m.rect(x,z,1.04,1.04,.844);
  for(const s of sides) {
    m.frame(x,z+s*1.09,s===1?0:PI,()=>{
      const c=0x8e4b3d;
      m.box(0,0,.515,.53,.402,.481,c);
      m.box(0,.27,.542,.08,.677,.886,c);
      for(const t of sides) {
        const a=t*.214;
        m.beam([a,0,-.24],[a,.836,.287],.036,steel);
        m.beam([a,0,.26],[a,.404,-.219],.036,steel);
      }
      m.rect(0,.038,.55,.56,.93);
    });
    m.disc(x+.281*s,z-.094,.085,.823,1.016,ivory,7);
    m.disc(x+.281*s,z-.094,.062,1.011,1.053,0x543525,7);
  }
}

function serviceApron(m,end,accent) {
  const d=end-8.38;
  terrace(m,0,pier+.5*d,79.2,d,0,-.328,'paving',0xaba9a5,5.24);
  for(const s of sides) {
    // The two trapezoidal ends of the parking apron feather into the verge.
    m.face([s*39.6,-.026,pier],[s*61,-.094,pier],[s*57,-.09,pier+4.12],[s*39.6,-.026,pier+d],0x878584);
    m.box(s*25.159,13.72,27.85,4.36,-.284,.046,0x9f9984,0,1,1,0x657943);
    m.rect(s*25.159,13.72,27.85,4.36,.048);
    if(m.near) {
      for(let j=0;j<5;j++) {
        const x=s*(14.21+j*4.72);
        crown(m,x,13.61,.73,1.369,1.29,.896,j%2?0x4c6536:0x355436);
        m.rect(x,13.61,2.31,2.236,1.58);
        for(let i=0;i<10;i++) {
          const a=i*PI/5;
          const u=x+1.544*cos(a),v=13.61+1.446*sin(a);
          turned(m,u,v,[[.034,0],[.2,.35,.337],[.366,0]],i%3?0xb0a740:0xa07049,5);
        }
      }
      for(const z of [11.61,15.811])m.box(s*25.14,z,28.07,.174,-.036,.121,0xb4ad9d);
      for(let i=0;i<6;i++) {
        const x=s*(21.86+i*3.149);
        m.box(x,pier+d-3.593,.099,6.62,.001,.024,0xd3c7a5);
      }
    }
    juniper(m,s*33.77,pier+d-1.126,.026,7.65,0x405947);
  }
  m.frame(-12.235,end-4.83,PI/2,()=>kiosk(m,9.22,accent));
  refreshments(m,-16.67,end+.16);
  refreshments(m,-16.94,end-3.53);
  if(m.near) {
    for(let j=-1;j<=1;j++) {
      const x=17.58+4.7*j;
      m.box(x,end+1.67,3.12,.553,.369,.473,0x815448);
      for(const s of sides)m.box(x+s*1.18,end+1.67,.215,.47,-.036,.39,stone);
      m.rect(x,end+1.67,3.151,.613,.56);
    }
  }
}

export function unjong(m) {
  m.frame(0,-1.65,0,()=>{
    roadGallery(m);
    longFascia(m);
    for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
      const end=33+s*1.65;
      stairPier(m,end);
      shopWing(m,end);
      serviceApron(m,end,s===1?0xb53845:0x355885);
    });
  });
}

// Songnim. The facing stands are two separate OSM polygons. The oval,
// concrete steps, simple sheet roof and football equipment are inferred.
const cinder=0x986447, paint=0xeae3c9, trackEnd=43.68, radius=45.88;

function strip(m,x,z,w,d,y,c) {
  m.face([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c);
}

function arc(m,x,z,r,width,y,a,b,n,c) {
  const p=(i,u)=>[x+u*cos(a+(b-a)*i/n),y,z+u*sin(a+(b-a)*i/n)];
  for(let i=0;i<n;i++)m.face(p(i,r),p(i+1,r),p(i+1,r+width),p(i,r+width),c);
}

function runningGround(m) {
  const n=m.near?48:16,h=trackEnd;
  m.tread(0,0,2*h,2*radius,0);
  for(const s of sides) {
    // Inscribed rectangles keep each tread inside the curved apron. The
    // narrow outside edge meets the existing terrain with a single curb.
    const edges=[0,6,12,18,23,28,32,36,39,41,43,44,45,45.62];
    for(let i=1;i<edges.length;i++) {
      const a=edges[i-1],b=edges[i],d=2*Math.sqrt((radius-.24)**2-b*b);
      m.tread(s*(h+.5*(a+b)),0,b-a,d,0);
    }
    m.frame(0,0,s===1?0:PI,()=>{
      const p=(i,r,y=0)=>[h+r*cos(PI*i/n-PI/2),y,r*sin(PI*i/n-PI/2)];
      for(let j=0;j<n;j++) {
        m.tri([h,0,0],p(j,radius),p(j+1,radius),tint(0x9e9067,.968+.022*sin(.5*j)));
        m.face(p(j,radius),p(j+1,radius),p(j+1,radius,-.25),p(j,radius,-.25),stone);
      }
      const inside=36.97;
      arc(m,h,0,inside,6.48,.021,-PI/2,PI/2,n,cinder);
      strip(m,0,40.21,h*2,6.48,.021,cinder);
      for(const j of m.near?[0,1,2,3,4,5,6]:[0,6]) {
        const r=inside+j*1.08,shade=j===0||j===6?0xd8c8a4:0xbc9672;
        arc(m,h,0,r-.048,.096,.044,-PI/2,PI/2,n,shade);
        strip(m,0,r,h*2,.093,.044,shade);
      }
      if(m.near)for(let j=0;j<6;j++) {
        const x=36.93-3.37*j,z=inside+.54+j*1.08;
        strip(m,x,z,.13,.845,.047,0xe3cfac);
        for(let i=-4;i<=4;i++)strip(m,i*7.62,z+.26,.1,.193,.043,0xceb796);
      }
    });
  }
  strip(m,0,0,2*h,2*radius,0,0x9f9262);
  paved(m,0,0,106.7,70.54,.041,'turf',6.77);
  m.tread(0,0,106.7,70.54,.04);
  // A scuffed goalmouth and worn paint on each of the two halves.
  if(m.near)for(const s of sides)for(let j=-4;j<=4;j++) {
    const z=j*1.963+.231*sin(j*3),x=s*(48.54+.585*cos(j*2.52));
    const w=1.89+.816*cos(j*.74);
    function edge(i) {
      const a=i*TAU/12,u=1+.22*sin(5*a+j*4);
      return [x+u*w*cos(a),.062,z+u*.844*sin(a)];
    }
    for(let i=0;i<12;i++)m.tri([x,.062,z],edge(i),edge(i+1),tint(0xa08e60,1+.032*cos(j*4.74)));
  }
  strip(m,0,0,.139,66,.078,paint);
  arc(m,0,0,9.07,.146,.078,0,TAU,m.near?60:27,paint);
  m.disc(0,0,.18,.059,.08,paint,8);
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    strip(m,51,0,.14,66,.078,paint);strip(m,0,33,101.874,.13,.078,paint);
    for(const [w,d]of [[16.5,40.32],[5.5,18.32]]) {
      strip(m,51-w,0,.132,d,.08,paint);
      for(const t of sides)strip(m,51-w/2,t*d*.5,w-.126,.14,.08,paint);
    }
    const a=Math.acos(-5.5/9.15);
    arc(m,40,0,9.084,.136,.077,a,TAU-a,m.near?20:6,paint);
    m.disc(40,0,.158,.058,.08,paint,8);
    if(m.near)for(const t of sides) {
      arc(m,51,t*33,.94,.126,.076,t*PI,t*PI*1.5,9,paint);
      m.disc(51.122,t*33.12,.046,.023,1.563,ivory,6);
      m.rect(51.122,t*33.12,.122,.122,1.579);
      m.tri([51.122,1.566,t*33.12],[51.639,1.394,t*33.164],[51.122,1.207,t*33.12],red);
    }
  });
}

function goal(m) {
  const net=0xbabca8;
  m.beam([51,2.52,-3.72],[51,2.52,3.72],.119,ivory,6);
  for(const s of sides) {
    const z=3.72*s;
    m.disc(51,z,.067,.034,2.58,ivory,7);
    m.rect(51,z,.175,.167,2.58);
    m.beam([51,2.516,z],[51.67,2.517,z],.071,ivory);
    m.beam([51.67,2.516,z],[52.923,.106,z],.06,ivory);
    m.rect(51.97,z,1.952,.117,2.506);
    if(m.near)for(let i=1;i<9;i++) {
      const y=.092+.265*i,x=52.936-1.28*(y-.1)/2.43;
      m.beam([51.065,y,z],[x,y,z],.032,net);
    }
    if(m.near)for(let i=1;i<=6;i++) {
      const x=51.25+.26*i,h=min(2.49,.13+(52.921-x)*1.872);
      m.beam([x,.073,z],[x,h,z],.03,net);
    }
  }
  m.beam([52.934,.093,-3.74],[52.934,.093,3.74],.087,lime);
  m.rect(52.934,0,.136,7.424,1.995);
  if(!m.near)return;
  for(let j=-12;j<=12;j++) {
    const z=.29*j;
    m.beam([52.916,.131,z],[51.689,2.498,z],.03,net);
    m.beam([51.024,2.489,z],[51.697,2.492,z],.03,net);
  }
  for(let i=1;i<=9;i++) {
    const y=.092+.265*i,x=52.936-1.28*(y-.1)/2.43;
    m.beam([x,y,-3.717],[x,y,3.717],.03,net);
  }
}

function banking(m,w,d,covered) {
  const n=covered?13:14,bays=covered?6:7,stride=(w-2.72)/bays;
  const depth=.922,first=1.17,back=first+n*depth,top=.36*n;
  const end=covered?d-3.44:d;
  const apron=covered?1.32:1.18;
  terrace(m,0,(apron-first)*.5,w,apron+first,0,-.248,'paving',0xf8f4ed,4.5);
  const side=w/2;
  if(m.near) {
    for(let i=0;i<n;i++) {
      const t=(i+1)*.36,v=-first-i*depth;
      // Two half risers at each aisle, one broad terrace under each row.
      for(let j=0;j<2;j++) {
        const b=t-.18*(1-j),z=v-j*.5*depth;
        m.face([-side,b-.18,z],[side,b-.18,z],[side,b,z],[-side,b,z],tint(stone,.84+.14*j));
        strip(m,0,z-.25*depth,w,.5*depth,b,tint(0xb6b2a6,1+.058*sin(i*2.7)));
        m.tread(0,z-.25*depth,w,.5*depth,b);
        for(const s of sides)m.face([s*side,-.21,z],[s*side,-.21,z-depth*.5],
          [s*side,b,z-depth*.5],[s*side,b,z],gray);
      }
      for(let j=0;j<bays;j++) {
        const x=(j-(bays-1)/2)*stride,a=x-(stride-2.54)/2,b=x+(stride-2.54)/2;
        m.face([a,t-.18,v],[b,t-.18,v],[b,t,v],[a,t,v],0x958e80);
        strip(m,x,v-depth*.25,b-a,depth*.5,t,0xc8c2b6);
        for(const u of [a,b])m.face([u,t-.18,v],[u,t,v],[u,t,v-depth*.5],[u,t-.18,v-depth*.5],stone);
        m.tread(x,v-depth*.25,b-a,depth*.5,t);
        // Worn painted boards retain a narrow strip of bare concrete.
        const c=covered?(j%2?0x577678:0x476873):(j%2?0x99826c:0x906f62);
        for(let q=-1;q<=1;q++) {
          const span=(b-a-.44)/3;
          m.box(x+q*span,v-.303,span-.058,.451,t-.028,t+.025,tint(c,1+.085*sin(i*5+j+q*2.2)));
        }
      }
      for(let j=0;j<=bays;j++) {
        const x=(j-bays/2)*stride;
        for(const h of [0,1])strip(m,x,v-.073-h*.5*depth,2.17,.082,t-(1-h)*.18+.018,0xd6c599);
      }
    }
  } else {
    const a=[-side,0,-first],b=[side,0,-first],c=[side,top,-back],u=[-side,top,-back];
    m.face(a,b,c,u,covered?0x79888a:0xa2907d);
    m.tri(b,c,[side,0,-back],gray);m.tri(a,u,[-side,0,-back],gray);
    for(let j=0;j<=bays;j++) {
      const x=(j-bays/2)*stride;
      m.beam([x,.003,-first],[x,top+.018,-back],.412,0xc4beac);
    }
  }
  terrace(m,0,-(back+end)/2,w,end-back,top,-.25,'paving',0xf2efe6,5.15);
  // Guard the exposed end of each bank without closing its lower approach.
  for(const s of sides) {
    const x=(side-.124)*s;
    m.beam([x,.936,-first],[x,top+.937,-back],.097,steel);
    m.beam([x,top+.937,-back],[x,top+.937,-end],.095,steel);
    m.rect(x,-(first+end)*.5,.169,end-first,top+1.019);
    if(m.near) {
      m.beam([x,.526,-first],[x,top+.526,-back],.055,steel);
      for(let i=0;i<=n;i+=2) {
        const z=-first-i*depth,y=i*.36;
        m.box(x,z,.096,.107,y-.06,y+.96,steel);
      }
      for(const z of [-back,-end+.164])m.box(x,z,.105,.104,top-.01,top+.948,steel);
    }
  }
  if(covered)grandstand(m,w,d,stride,bays,top);
  else {
    m.box(0,-end+.113,w,.326,top-.169,top+.824,0xb4aa98);
    m.box(0,-end+.123,w+.218,.513,top+.812,top+.97,ivory);
    m.rect(0,-end+.123,w,.393,top+.97);
    if(m.near)for(let i=-9;i<=9;i++) {
      const x=i*w/19;
      m.box(x,-d-.131,.38,.491,-.137,top+.892,0xbcb4a7);
      m.rect(x,-d-.131,.41,.528,top+.914);
      m.box(x,-d-.045,4.68,.176,.54,3.84,0x9e9482,TEX.stone,1.09,.53);
      m.box(x,-d-.183,4.76,.176,3.78,3.965,0xc7c0b1);
    }
  }
}

function grandstand(m,w,d,stride,bays,top) {
  const lo=9.586,hi=11.36,side=w*.5;
  m.box(0,-d+1.72,w,3.44,-.235,lo,lime);
  m.rect(0,-d+1.72,w,3.456,lo);
  m.box(0,-d+.034,w,.253,-.186,.836,0x897267);
  const rear=-d-.186,front=.092;
  terrace(m,0,-d-1.986,w,3.996,0,-.284,'paving',0xe8e7e2,3.57);
  m.face([-side,lo,rear],[side,lo,rear],[side,hi,front],[-side,hi,front],0xdad4c1);
  m.face([-side,lo-.28,rear],[side,lo-.28,rear],[side,hi-.28,front],[-side,hi-.28,front],0x988f80);
  m.box(0,front,w+.16,.455,hi-.585,hi+.126,0xe7dfca);
  m.box(0,front+.236,w+.29,.177,hi-.582,hi-.418,0x507e82);
  m.box(0,rear,w+.24,.393,lo-.674,lo+.194,0xddd2ba);
  for(const s of sides) {
    const x=side*s;
    m.beam([x,lo-.12,rear],[x,hi-.12,front],.425,0xd2c8b4);
    if(m.near) {
      m.box(x,-d+1.8,.336,3.551,top-.47,lo+.043,0xa9a496);
      m.box(x,-d+1.4,.38,1.56,.132,2.635,steel);
      m.rect(x,-d+1.8,.394,3.711,lo);
    }
  }
  // Restrained nameboards on the field and street sides.
  m.box(0,.347,8.413,.421,9.86,12.24,0x746157);
  panel(m,0,.587,8.255,9.943,12.138,'arena');
  m.box(0,-d-.564,8.93,.46,4.172,6.78,0x897563);
  m.frame(0,-d-.822,PI,()=>panel(m,0,0,8.693,4.316,6.63,'arena'));
  for(let i=0;i<bays;i++) {
    const center=(i-(bays-1)*.5)*stride;
    // Short knee braces leave the upper transverse aisle open.
    m.box(center,-12.56,.56,.588,top-.61,9.346,ivory);
    m.rect(center,-12.56,.648,.681,9.445);
    m.beam([center,8.923,-d],[center,10.681,front-.136],.423,ivory);
    m.beam([center,7.423,-12.56],[center,10.154,-3.89],.337,ivory);
    if(!m.near)continue;
    m.beam([center,7.589,-12.56],[center,8.978,-15.684],.276,ivory);
    for(let j=0;j<3;j++) {
      const z=-11.72+2.75*j,y=7.764+.837*j;
      m.beam([center,y,z],[center,9.616+.267*j,z],.147,0xa39a84);
      m.beam([center,9.524+.276*j,z],[center,8.494+.828*j,z+2.714],.124,0xa39c8d);
    }
    for(let j=-1;j<=1;j++) {
      const x=center+stride*j*.317;
      m.box(x,-d-.143,4.13,.32,.738,4.07,0x9a8c7a);
      m.frame(x,-d-.337,PI,()=>panel(m,0,0,3.82,.934,3.817,'glass',0xe7efec));
      m.box(x,-d-.221,4.184,.63,3.976,4.169,ivory);
      if(abs(x)>4.62) {
        m.box(x,-d-.152,4.128,.36,5.479,7.613,ivory);
        m.frame(x,-d-.371,PI,()=>panel(m,0,0,3.912,5.68,7.437,'glass',0xcecec5));
        m.box(x,-d-.218,4.176,.654,5.423,5.672,0xb39d83);
      }
      m.box(x,-d+3.48,4.128,.188,top+.64,top+3.37,gray);
      panel(m,x,-d+3.604,3.93,top+.801,top+3.225,'glass',0xd4dddc);
    }
  }
  if(!m.near)return;
  m.box(0,-d-.236,w,.535,7.877,8.082,0xac967b);
  m.box(0,-d-.294,w,.738,8.062,8.236,0xe8dfc6);
  for(let i=-15;i<=15;i++) {
    const x=w*i/31;
    m.beam([x,lo+.046,rear],[x,hi+.046,front],.142,0xada897);
    m.beam([x,lo-.297,rear],[x,hi-.294,front],.163,0xc1bba8);
  }
  for(let i=0;i<=bays;i++) {
    const x=(i-bays/2)*stride;
    m.box(x,-d-.264,.558,.71,-.194,lo-.319,0xd7d1bf);
    m.box(x,-d-.283,.827,.855,-.221,.992,0x967c68);
    m.rect(x,-d-.283,.874,.894,lo);
    m.box(x,-d+3.559,1.687,.197,top,top+2.724,steel);
    m.box(x,-d+3.68,.081,.061,top,top+2.67,ivory);
    m.box(x,-d+3.646,2.44,.78,top+2.661,top+2.837,lime);
  }
  for(const s of sides)m.frame(s*4.77,-d-.32,PI,()=>{
    m.box(0,0,4.05,.255,-.136,3.882,ivory);
    m.box(0,.154,3.77,.245,.044,3.618,steel);
    panel(m,0,.292,3.547,.34,3.466,'glass');
    m.box(0,.286,.103,.12,.02,3.644,lime);
    m.box(0,.52,4.898,1.899,3.722,3.925,0xb7af94);
    m.rect(0,.14,4.201,.69,3.92);
  });
}

export function songstad(m) {
  runningGround(m);
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>goal(m));
  m.frame(1.9,-47.18,0,()=>banking(m,93.56,19.11,true));
  m.frame(0,47.04,PI,()=>banking(m,107.62,17.63,false));
  if(!m.near)return;
  for(const s of sides) {
    for(let i=-1;i<=1;i++) {
      const x=s*19.52+i*2.66;
      for(const z of [-44.29,-44.46,-44.63])m.box(x,z,2.56,.147,.417,.49,0x88583b);
      m.box(x,-44.73,2.566,.137,.619,.971,0x926247);
      for(const u of sides) {
        m.box(x+u*.948,-44.46,.127,.53,-.12,.446,0x93918a);
        m.box(x+u*.948,-44.723,.093,.11,.412,.866,steel);
      }
      m.rect(x,-44.51,2.584,.647,1.018);
    }
  }
}

// Wolpa, a historical interpretation. The camera looks up the bank from
// the west as in the old views. The river is to local +X. Only the open
// pavilion, a short path and the projecting stone and earth spur are shown.
const cinnabar=0x934330, wood=0x713c31, rail=0x6d372a, jade=0x355f50;
const green=0x477b63, mint=0x83aa87, ochre=0xd4a358, charcoal=0x494c50;
const posts=[-6.58,-4.02,-1.43,1.43,4.02,6.58], floorY=.9;

function tuft(m,x,z,y,size,shade,seed) {
  if(!m.near)return;
  for(let i=0;i<7;i++) {
    const a=seed+2.46*i,v=size*(.62+.29*sin(2.59*i+seed)),t=sin(a),u=cos(a);
    const p=[x-.12*size*t,y-.05,z+.12*size*u],q=[x+.12*size*t,y-.05,z-.12*size*u];
    const tip=[x+.67*v*u,y+v,z+.67*v*t];
    m.tri(p,q,tip,tint(shade,.95+.22*sin(2.46*i)));
    if(i===1||i===4) {
      const a=[tip[0]-.043,tip[1]-.13,tip[2]],b=[tip[0]+.089,tip[1]+.067,tip[2]-.04];
      m.tri(a,b,[a[0]+.17,a[1]+.057,a[2]-.05],0xceb479);
    }
  }
}

function outcrop(m,x,z,y,w,d,h,c,a) {
  const r=[[y-.18*h,.92*w,.91*d],[y+.36*h,w,d,.07*w,0,.16],
    [y+.89*h,.81*w,.73*d,.04*w,.09*d],[y+h,.46*w,.39*d,-.03*w,.08*d,-.24]];
  if(!m.near) {
    turned(m,x,z,[r[0],r[2],r[3]],c,5,a);
    return;
  }
  turned(m,x,z,r,c,7,a);
  const p=(i,k)=>{
    const [b,u,v,q=0,s=0,t=0]=r[i],angle=k*TAU/7+a+t;
    return [x+u*cos(angle)+q,b,z+v*sin(angle)+s];
  };
  for(let j=0;j<7;j++) {
    const A=p(1,j),B=p(2,j),C=p(2,j+1),D=p(1,j+1),t=.264+.13*sin(a+.73*j);
    const grow=([u,v,w])=>[x+(u-x)*1.044,v,z+(w-z)*1.045];
    const u=grow(mix(A,C,.77)),v=grow(mix(A,C,.84));
    m.tri(grow(mix(A,B,t)),u,v,tint(c,.755));
    m.tri(u,v,grow(mix(D,C,.47)),tint(c,.812));
    m.tri(grow(mix(A,B,.89)),grow(mix(A,B,.98)),grow(mix(A,C,.94)),tint(c,1.155));
  }
}

function bankWalk(m) {
  terrace(m,0,-1.6,20.92,17.52,0,-3.67,'sand',0xfff9e9,3.59);
  terrace(m,-.15,17.38,14.98,9.96,-2.28,-4.04,'sand',0xe1d9ba,3.25);
  stair(m,-3.26,7.16,3.1,5.24,0,-2.28,12,stone);
  for(const s of sides) {
    for(let j=0;j<6;j++) {
      const x=-3.26+s*1.792,z=7.16+(j+.5)*5.24/6,y=.122-j*.352;
      m.box(x,z,.458,.878,-2.925,y,0x8f8775);
      if(m.near)m.box(x,z,.524,.923,y-.086,y+.031,0xbcb09b);
      m.rect(x,z,.53,.886,y+.11);
    }
    const x=s<0?-7.84:4.47,w=s<0?4.63:11.22;
    m.rect(x,9.797,w,5.357,.16);
    const n=s<0?4:8;
    for(let i=0;i<n;i++) {
      const X=x+((i+.5)/n-.5)*w;
      const seed=2.487*i+s;
      for(let j=0;j<3;j++){
        const z=7.24+1.61*j+.47*cos(4.38*i),y=-3.2;
        const c=tint([0x8a8474,0x867865,0x786f61][j],1+.104*sin(seed));
        outcrop(m,X,z,y,1.247+.24*sin(seed),1.53,3.185-j*.85+.176*sin(seed*2.7+j),c,seed+j);
      }
      tuft(m,X,6.79,.067,.54+.13*sin(i),0x888043,seed);
      if(m.near)tuft(m,X,10.453,-1.746,.753,0x8c8645,seed+1.51);
    }
    for(let j=0;j<6;j++) {
      const X=s*(9.93+.184*cos(j*2.33)),z=-7.78+2.347*j,seed=s*1.06+j;
      const h=.27+.21*sin(seed);
      outcrop(m,X,z,-3.268,1.3,1.6,3.268+h,tint(0x80715c,1+.105*sin(3*j)),seed);
      m.rect(X,z,1.938,2.312,.753);
      tuft(m,X-.948*s,z,.058,.671,0x787739,seed);
      if(m.near) {
        const a=.54+.546*(1+sin(5*j+s));
        crown(m,X-.04,z-.316,.211,a,.993,.569+.217*sin(j),s>0?0x817639:0x737738);
        tuft(m,s*(6.873+.27*sin(j))-.17,14.61+j*1.22,-2.249,.61,0x827939,seed+.495);
      }
    }
  }
  if(!m.near)return;
  for(let j=0;j<28;j++) {
    const x=-6.56+.482*j,z=13.24+.405*sin(j*1.674);
    if(abs(x+3.26)<2.416)continue;
    const w=.566+.218*cos(j*1.75);
    crown(m,x,z,-2.131,w,.52,.357+.12*sin(j),tint(0x7b763e,1+.152*sin(4.21*j)));
    tuft(m,x,z+.415,-2.24,.55+.13*sin(j),0xc2a462,j+1.4);
  }
  m.rect(2.99,13.14,7.296,1.951,-1.379);
  m.rect(-6.59,13.14,1.76,1.951,-1.392);
}

function platform(m) {
  const w=14.16,d=7.32;
  m.box(0,0,w,d,-.28,.413,0xaaa394,TEX.stone,1.06,.45);
  m.box(0,0,w+.098,d+.056,.409,.567,0xc2b9a6);
  m.box(0,0,w-.12,d-.15,.55,.815,wood);
  m.box(0,0,w,d,.787,floorY,0x995e43);
  m.tread(0,0,w,d,floorY);
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    stair(m,0,d/2,2.327,1.694,floorY,0,4,stone);
    if(!m.near)return;
    for(const t of sides)for(let j=0;j<2;j++) {
      const x=t*1.318,z=d*.5+.43+.85*j;
      m.box(x,z,.285,.862,-.057,.82-.36*j,0xaba490);
      m.rect(x,z,.294,.864,.848-.36*j);
    }
    m.box(0,d*.5+.05,.98,.05,.784,.878,ochre);
    for(let j=0;j<5;j++){
      const x=(posts[j]+posts[j+1])*.5,w=posts[j+1]-posts[j];
      m.box(x,3.577,w-.09,.142,.588,.794,rail);
      m.box(x,3.641,w-.26,.066,.651,.715,0xc5875e);
    }
  });
  if(!m.near)return;
  for(let i=0;i<22;i++) {
    const z=(i-10.5)*.331;
    for(let j=0;j<5;j++) {
      const u=j?posts[j]:-7.063,v=j===4?7.063:posts[j+1];
      strip(m,(u+v)/2,z,v-u-.031,.313,.922,tint(0xac7654,1+.074*sin(7.76*i+6.4*j)));
    }
  }
  for(const x of posts)m.box(x,0,.162,7.298,.871,.935,wood);
}

function balustrade(m,x,z,w) {
  const c=0x85503c;
  m.box(x,z,w,.114,1.722,1.828,c);
  m.box(x,z,w,.094,1.077,1.176,wood);
  m.rect(x,z+.211,w+.154,.662,1.863);
  if(!m.near)return;
  m.box(x,z,w,.126,1.417,1.479,rail);
  m.box(x,z,w,.147,1.787,1.814,0xad7854);
  const n=Math.round(w/.315);
  for(let j=1;j<n;j++) {
    const a=x+(j/n-.5)*w;
    m.box(a,z,.062,.072,1.154,1.752,c);
    if(j%3===0)m.box(a,z,.106,.098,1.373,1.538,ochre);
  }
  for(const t of sides)m.box(x+t*(w*.5-.276),z,.089,.088,.918,1.794,rail);
}

function capital(m) {
  m.box(0,0,.496,.474,3.356,3.544,wood);
  m.box(0,0,.768,.662,3.514,3.777,jade);
  m.box(0,0,.96,.234,3.753,3.958,green);
  if(!m.near)return;
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    m.beam([0,3.4,.052],[0,3.979,.926],.169,green);
    m.beam([0,3.618,.132],[0,3.984,.73],.157,cinnabar);
    m.box(0,.714,.186,.335,3.822,4.015,jade);
    m.box(0,.892,.219,.096,3.919,4.023,ochre);
    m.box(0,.445,.582,.225,3.764,3.887,cinnabar);
    for(const u of sides) {
      m.beam([u*.13,3.451,.154],[u*.791,3.949,.189],.14,green);
      m.box(.245*u,.423,.163,.25,3.853,4.018,mint);
    }
    panel(m,0,.357,.596,3.537,3.766,'lotus');
  });
}

function postsAndRails(m) {
  for(const x of posts)for(const z of [-3.07,0,3.07]) {
    if(!z&&abs(x)<6)continue;
    if(m.near) {
      turned(m,x,z,[[.902,.324],[1.076,.314],[1.164,.22]],0xbfb7a0,10);
      turned(m,x,z,[[1.14,.202],[1.846,.22],[2.706,.194],[3.436,.164]],cinnabar,10);
      m.disc(x,z,.203,3.133,3.244,0x613833,10);
      m.disc(x,z,.209,3.213,3.306,ochre,10);
    } else m.disc(x,z,.209,.87,3.663,cinnabar,6);
    m.rect(x,z,.482,.482,3.645);
    if(z&&abs(x)>6) {
      // The railing returns over the corner stone, closing the narrow
      // ledge between the column foot and the outer face of the plinth.
      const u=x*1.028,v=z*1.075;
      m.rect(u,v,.674,.771,1.83);
      if(m.near)m.box(u,v,.574,.621,.889,1.064,0xaaa594);
    }
    m.frame(x,z,!z?PI/2:0,()=>capital(m));
  }
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    for(let i=0;i<5;i++) {
      const a=posts[i],b=posts[i+1];
      if(i!==2)balustrade(m,(a+b)*.5,3.07,b-a-.26);
      if(m.near) {
        panel(m,(a+b)*.5,3.293,b-a-.64,3.842,4.095,'band');
        m.frame(0,3.07,PI,()=>panel(m,-(a+b)*.5,.245,b-a-.64,3.842,4.092,'band'));
      }
    }
    m.box(0,3.07,14.11,.382,3.783,4.141,green);
    m.box(0,3.07,14.27,.429,3.749,3.828,cinnabar);
    m.box(0,3.07,14.17,.447,4.08,4.203,wood);
    m.frame(6.58,0,-PI/2,()=>{
      for(const t of sides)balustrade(m,t*1.535,0,2.81);
      m.box(0,0,6.53,.341,3.782,4.148,green);
      if(m.near)for(const t of sides)panel(m,t*1.535,.193,2.479,3.877,4.063,'band');
    });
  });
  m.box(0,3.464,2.08,.115,3.159,3.963,rail);
  panel(m,0,3.552,1.959,3.222,3.891,'moon');
  if(m.near)for(const x of posts) {
    m.box(x,0,.236,6.3,4.026,4.371,wood);
    m.box(x,0,.271,6.392,4.014,4.092,mint);
    m.box(x,0,.19,.192,4.253,6.764,cinnabar);
    for(const s of sides) {
      m.beam([x,4.206,s*3.116],[x,6.643,0],.19,wood);
      m.beam([x,4.218,s*1.762],[x,5.182,s*1.741],.156,green);
      m.box(x,s*1.733,.416,.505,5.104,5.308,jade);
    }
  }
}

// A hip-and-gable roof built from four separate slopes. All four corners
// share a curved hip. Above the hip the end plane becomes a timber gable.
function roof(m) {
  const A=8.609,B=4.912,J=6.76,k=.439;
  const width=u=>A-(A-J)*min(1,u/k),depth=u=>B*(1-u);
  const rise=u=>4.264+2.725*(.296*u+.704*u*u),lift=u=>.756*(1-.732*u);
  const main=(p,u)=>[width(u)*p,rise(u)+lift(u)*p**4,depth(u)];
  const hip=(p,u)=>[width(u),rise(u)+lift(u)*(p**4+(1-p**4)*(u/k)**1.64),depth(u)*p];
  const shift=(p,h)=>[p[0],p[1]+h,p[2]];
  const rows=m.near?[0,.127,.283,k,.575,.724,.868,1]:[0,k,.722,1];
  const cap=m.near?[0,.127,.283,k]:[0,k];
  function slope(pt,steps,n,side) {
    const at=(i,j)=>pt(2*i/n-1,steps[j]);
    for(let i=0;i<n;i++) {
      const p=at(i,0),q=at(i+1,0);
      for(let j=0;j<steps.length-1;j++) {
        const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
        m.wall(a,b,d,c,tint(charcoal,1+.056*sin(7.34*i+5.176*j)),m.near?TEX.tile:0,2,2);
        m.face(shift(a,-.236),shift(b,-.236),shift(c,-.236),shift(d,-.236),tint(wood,.87+.09*cos(i)));
        if(m.near&&i>0) {
          m.beam(shift(a,.037),shift(d,.037),.096,0x656668,6);
          if(j<3)m.beam(shift(a,-.28),shift(d,-.28),.153,i%2?green:jade,6);
        }
      }
      m.face(p,q,shift(q,-.236),shift(p,-.236),0x716f6b);
      m.beam(shift(p,-.257),shift(q,-.257),m.near?.126:.161,cinnabar);
      if(!m.near)continue;
      m.beam(shift(p,-.131),shift(q,-.131),.08,0x999187);
      const u=mix(p,q,.5),v=mix(at(i,2),at(i+1,2),.5);
      m.beam(shift(u,-.297),shift(v,-.319),.107,mint);
      const face=(t,h)=>side?[p[0]+.107,p[1]+h,p[2]+t]:[p[0]+t,p[1]+h,p[2]+.107];
      for(let j=0;j<8;j++) {
        const a=j*PI/4,b=a+PI/4,r=.082;
        m.tri(face(0,-.258),face(r*cos(a),r*sin(a)-.258),face(r*cos(b),r*sin(b)-.258),j%2?ochre:ivory);
      }
    }
  }
  for(const s of sides)m.frame(0,0,s===1?0:PI,()=>{
    slope(main,rows,m.near?38:10,false);
    slope(hip,cap,m.near?21:6,true);
    const v=main(1,k),spring=v[1];
    const plate=(z,y,x=J)=>[x,y,z];
    m.box(J,0,.264,2*depth(k)+.215,spring-.373,spring+.074,cinnabar);
    if(m.near)m.box(J+.082,0,.249,2*depth(k)+.182,spring-.18,spring-.084,ochre);
    for(const t of sides) {
      for(let j=0;j<cap.length-1;j++) {
        const p=main(t,cap[j]),q=main(t,cap[j+1]);
        m.beam(shift(p,.08),shift(q,.08),.252,0x686762,6);
        if(m.near) {
          m.beam(shift(p,.223),shift(q,.223),.123,0xa49786,6);
          m.beam(shift(p,-.288),shift(q,-.288),.239,green);
        }
      }
      const a=main(t,0);
      m.beam(shift(a,.129),[a[0]+t*.153,a[1]+.368,a[2]+.179],.171,charcoal,6);
      for(let j=rows.indexOf(k);j<rows.length-1;j++) {
        const p=main(1,rows[j]),q=main(1,rows[j+1]);
        const f=plate(t*p[2],p[1]),e=plate(t*q[2],q[1]);
        m.tri(plate(0,spring),f,e,0xd2c3a4);
        m.beam(shift(f,.048),shift(e,.048),.208,0x636565,6);
        if(m.near) {
          m.beam([J+.062,f[1]-.124,f[2]],[J+.062,e[1]-.124,e[2]],.132,rail);
          m.beam([J+.072,f[1]-.216,f[2]],[J+.072,e[1]-.216,e[2]],.089,green);
        }
      }
      if(m.near)for(let j=1;j<=5;j++) {
        const z=t*j*.403,y=main(1,1-j*.403/B)[1];
        m.box(J+.037,z,.134,.094,spring,y-.162,wood);
      }
    }
    m.box(J+.033,0,.19,.187,spring-.203,7.046,cinnabar);
    if(m.near) {
      m.frame(J+.172,0,-PI/2,()=>panel(m,0,.025,.561,spring+.47,spring+1.032,'lotus'));
      for(const z of [.92,1.87,2.792]) {
        const y=rise(1-z/B)-.307;
        m.box(0,z,13.59,.165,y-.198,y,green);
        m.box(0,z,13.59,.169,y-.054,y+.039,wood);
      }
    }
  });
  const n=m.near?14:6;
  const ridge=(i,h)=>{
    const x=(2*i/n-1)*J;
    return [x,main(x/J,1)[1]+h,0];
  };
  for(let i=0;i<n;i++) {
    m.beam(ridge(i,.091),ridge(i+1,.091),.322,0x6c6864,6);
    m.beam(ridge(i,.257),ridge(i+1,.257),.211,0x8f8371,6);
    if(m.near) {
      m.beam(ridge(i,-.231),ridge(i+1,-.231),.241,wood);
      m.beam(ridge(i,.362),ridge(i+1,.362),.103,0x5e5a57,6);
    }
  }
  for(const s of sides) {
    turned(m,J*s,0,[[7.126,.171,.232],[7.559,.249,.222,.04*s],[7.68,.121,.151,.114*s]],0x565756,7);
  }
}

export function wolpa(m) {
  bankWalk(m);
  platform(m);
  postsAndRails(m);
  roof(m);
}
