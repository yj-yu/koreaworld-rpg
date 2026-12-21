// A shared roof over two buildings on the east bank of the Taedong.
// Here +X runs upriver, +Z faces the avenue. Roof stations use the centre
// of w1177913421. The two parts retain separate origins and doorways.
import { PI, sin, cos, hypot, tint } from './model-kit.mjs';
import { white, steel, dark, pair, panel, patch, stairs, rail, door, edge } from './sport-kit.mjs';

const glass=0x283841, silver=0xc8c9c5, limestone=0xe3e1d9, web=0x969e9e;
const deck=.51, span=26.18;
function sheet(m,x,z,w,d,y,c,cell=0){
  const a=x-w/2,b=x+w/2,e=z+d/2,h=z-d/2;
  m.face([a,y,e],[b,y,e],[b,y,h],[a,y,h],c,cell);
}
function solid(m,x,z,w,d,y,t,c,cell=0){
  m.box(x,z,w,d,y,t,c,m.near?cell:0,6,5);
  m.rect(x,z,w,d,t);
}
function stone(m,x,z,w,d,t){
  solid(m,x,z,w,d,-.64,t,m.near?white:limestone,3);
  if(m.near)for(let i=0;i<4;i++)m.box(x,z,w+.08,d+.08,i*.9+.18,i*.9+.46,0xa9a9a5);
}
const profile=[[-105,20.4],[-83,23.6],[-23,15.96],[8,19.34],[57,15.38],[105,21.5]];
function roof(x){
  for(let i=1;i<profile.length;i++){
    const [u,y]=profile[i-1],[v,t]=profile[i];
    if(x<=v)return y+(t-y)*(.5-.5*cos(PI*(x-u)/(v-u)));
  }
  return 21.5;
}
function canopy(m,health){
  // Split at the middle of the covered passage. Shared station coordinates
  // keep the roof continuous even when just one near mesh has arrived.
  const lo=health?-105:5.5,hi=health?5.5:105,n=health?48:44;
  const step=(hi-lo)/n;
  const at=(x,z,d=0)=>[x,roof(x)-d,z];
  const rail=(a,b,w=.109,c=web)=>m.beam(a,b,w,c);
  for(let i=0;i<n;i++){
    const x=lo+i*step,u=lo+(i+1)*step,h=roof(x),t=roof(u);
    const a=at(x,span),b=at(u,span),c=at(u,-span),d=at(x,-span);
    const lit=!health&&x>16&&x<91;
    const top=(z,q,cell,color)=>m.face(at(x,z),at(u,z),at(u,q),at(x,q),color,cell);
    if(m.near&&lit){
      // One strip of daylight above each long side of the ice.
      for(const s of pair){
        top(13*s,span*s,6,white);
        top(9*s,13*s,7,0xc7d7d9);
      }
      top(9,-9,6,white);
    }else m.face(a,b,c,d,m.near?white:0xdbdcd5,m.near?6:0);
    for(const s of pair){
      const z=s*span;
      m.face(at(x,z,.91),at(u,z,.91),at(u,z),at(x,z),silver);
      if(!m.near)continue;
      const q=s*(span-1.27);
      m.face(at(x,z,.91),at(u,z,.91),at(u,q,.73),at(x,q,.73),0x969b9c);
      rail(at(x,z,.057),at(u,z,.057),.14,0xe4e6e2);
      for(const r of [s*25.13,s*22.13]){
        const p=at((x+u)/2,r,2.68);
        rail(at(x,r,.68),p);
        rail(p,at(u,r,.68));
        rail(at(x,r,2.68),at(u,r,2.68),.159);
      }
    }
    if(!m.near)continue;
    // The collision surface follows the wave, while the lower one stays
    // open at the ice, entrance canopy and passage between buildings.
    const k=Math.ceil(Math.abs(h-t)/.17)||1;
    for(let j=0;j<k;j++){
      const u=x+step*(j+.5)/k,y=roof(u);
      m.loft(u,0,step/k+.01,span*2,y,y-1.03);
    }
    if(i%2===0){
      const z=25.13,members=18,u=2*z/members;
      rail(at(x,z,2.68),at(x,-z,2.68),.184);
      rail(at(x,z,.7),at(x,-z,.7),.145,0x6d787f);
      for(let j=0;j<members;j++){
        const p=-z+j*u;
        rail(at(x,p,j%2?.7:2.68),at(x,p+u,j%2?2.68:.7));
      }
    }
  }
  const x=health?lo:hi;
  m.face(at(x,-span,.92),at(x,span,.92),at(x,span),at(x,-span),silver);
  if(!m.near)return;
  const v=health?1:-1;
  for(let j=0;j<=18;j++){
    const z=(j/9-1)*25;
    for(const k of [0,1,2]){
      const a=x+v*k*3.9,u=a+v*3.9;
      rail(at(a,z,.8),at(u,z,2.68));
      rail(at(a,z,2.68),at(u,z,2.68),.136);
      if(j<18)rail(at(a,z,2.68),at(u,z+25/9,.8),.081);
    }
  }
}

// Two globes and a tilted photovoltaic panel occur in the 2012 view.
function lamp(m,x,z){
  if(!m.near)return;
  m.disc(x,z,.2,-.36,.46,0x737b7e,8);
  m.disc(x,z,.079,.21,4.45,steel,8);
  m.rect(x,z,.33,.33,4.47);
  m.box(x,z,1.46,.097,3.67,3.76,silver);
  for(const s of pair){
    const a=x+s*.641,y=4.18;
    m.disc(a,z,.087,3.67,4.01,steel,7);
    m.ring(a,z,.13,.13,y-.28,.31,.31,y,white,10,null,0,7);
    m.ring(a,z,.31,.31,y,.14,.14,y+.264,white,10,white,0,7);
    m.disc(a,z,.316,y-.021,y+.022,steel,12);
  }
  const p=(u,t)=>[x+u,4.81-t*.7,z+t];
  m.face(p(-.88,.42),p(.88,.42),p(.88,-.42),p(-.88,-.42),0x284b72);
  for(let j=-4;j<=4;j++)m.beam(p(j*.22,.42),p(j*.22,-.42),j%4?.023:.047,silver);
  for(const v of [-.42,0,.42])m.beam(p(-.89,v),p(.89,v),.045,silver);
}
function beds(m,x,z,n){
  if(!m.near)return;
  m.box(x,z,n,8.5,-1,.156,0xaba99e);
  m.tread(x,z,n,8.5,.156);
  m.box(x,z,n-.33,8.18,.155,.182,0x949661);
  const k=Math.floor(n/12);
  for(let j=0;j<k;j++){
    const a=x+n*((j+.5)/k-.5);
    const r=(j%3)*.24+.73,h=1.38+r*.81;
    m.disc(a,z,.102,.16,h+.33,0x625140,6);
    m.disc(a,z,.112,.18,.84,0xe0ded5,6);
    for(const s of pair){
      m.beam([a,h-.63,z],[a+s*.68,h+.48,z+.43*s],.087,0x615140);
      m.ring(a+s*r*.36,z,r*.37,r*.43,h-.13,r*.87,r*.7,h+.88,s>0?0x658249:0x567342,8,null);
      m.ring(a+s*r*.36,z,r*.88,r*.7,h+.88,r*.29,r*.31,h+1.86+s*.29,0x769354,8);
    }
    m.rect(a,z,.29,.29,h+.59);
    lamp(m,a+2.64,z+3.12);
    if(j%3!==2)continue;
    m.box(a+3.44,z,4.16,1.72,.13,.59,0x47613d);
    m.rect(a+3.44,z,4.16,1.72,.59);
    for(let i=0;i<14;i++)
      m.disc(a+1.61+i*.28,z+sin(i*2)*.56,.176,.58,.79,i%2?0xd95a51:0xfcbd9c,5);
  }
}

// A curved curtain wall recessed behind the stone stair towers at either
// end of the complex. The northern doors open onto the rink concourse.
function drum(m,north){
  const r=22.4,a=.73,y=deck+3.22,cap=north?17.6:19.94;
  const n=m.near?20:10,v=north?9:10;
  const z=x=>v+Math.sqrt(r*r-x*x)-r;
  const p=(u,h,d=0)=>[(r+d)*sin(u),h,v+(r+d)*cos(u)-r];
  for(let i=0;i<n;i++){
    const u=a*(i*2/n-1),b=a*((i+1)*2/n-1),q=(u+b)*.5;
    const cut=Math.abs(q)<a*.301;
    const face=(lo,hi,off,c,cell=0)=>{
      const l=p(u,lo,off),h=p(b,lo,off),s=p(b,hi,off),t=p(u,hi,off);
      m.face(l,h,s,t,c,cell);
    };
    if(!cut){
      face(deck-.2,y,0,m.near?white:glass,m.near?4:0);
      const [x,,w]=p(q,0);
      m.frame(x,w,-q,()=>m.rect(0,0,2*r*a/n+.06,.18,y));
    }
    face(y,cap,0,m.near?white:glass,m.near?1:0);
    if(!north){
      const [x,,w]=p(q,0);
      m.rect(x,(w-2.56)/2,2*r*a/n+.09,w+2.36,cap);
    }
    const bands=north?[[y-.13,5.1],[7.83,9.71],[12.39,14.08]]:
      [[y-.13,4.54],[6.1,6.91],[8.57,9.34],[11.09,11.88],[13.66,14.44],[16.18,16.97]];
    for(const [lo,hi]of bands){
      face(lo,hi,.16,limestone);
      if(m.near)for(const h of [lo,hi])m.face(p(u,h),p(b,h),p(b,h,.16),p(u,h,.16),steel);
    }
    if(!m.near)continue;
    m.beam(p(u,y),p(u,cap),.072,0x3e494d);
    m.tri(p(u,cap),p(b,cap),[0,cap,0],glass);
  }
  // A single, flat sign panel above each set of doors.
  panel(m,0,v+.215,north?10.8:5.6,north?5.46:4.67,north?7.47:6,white,north?10:9);
  if(!m.near)return;
  const g=r*sin(.3*a),w=north?g-2.92:g;
  const threshold=z(g);
  if(!north){
    panel(m,0,threshold-.05,2*g,deck,y,white,4);
    m.rect(0,threshold-.18,2*g,.41,y);
    for(let j=-1;j<=1;j++)door(m,j*2.88,threshold+.06,2.77,deck,2.97,0xa99b77);
  }else{
    for(const s of pair){
      door(m,s*(g-w/2),threshold+.05,w,deck,2.97);
      m.rect(s*(g-w/2),threshold,w,.16,y);
    }
  }
  for(const s of pair){
    m.box(s*g,threshold,.27,.41,deck,y,0x8c876f);
    m.rect(s*g,threshold,.27,.41,y);
  }
  m.box(0,threshold+.05,2*g,.77,y-.1,y+.22,steel);
  m.box(0,threshold+.04,2*g-.1,.59,y-.138,y-.1,white,7);
}
function branchingPier(m,x,z){
  const t=roof(x)-2.69;
  m.disc(x,z,.54,deck,t-3.3,0xc9c8bf,m.near?12:6);
  m.rect(x,z,1.1,1.1,t);
  if(!m.near)return;
  m.disc(x,z,.65,deck,deck+.51,0x928f84,12);
  m.ring(x,z,.54,.54,t-4.37,.83,.83,t-3.42,silver,12);
  for(const s of pair)for(const v of pair)
    m.beam([x,t-3.85,z],[x+3*s,roof(x+3*s)-2.64,z+2.7*v],.31,silver,6);
}
function flowerPot(m,x,z,y,r){
  const c=0x9d6251;
  m.ring(x,z,r*.7,r*.7,y,r,r,y+.85*r,c,10);
  m.disc(x,z,r*1.07,y+.78*r,y+r,0xcaada1,10);
  m.ring(x,z,r*.96,r*.96,y+r,r*.68,r*.68,y+1.71*r,0x4b683d,8);
  for(let i=0;i<9;i++){
    const a=i*PI*2/9,k=r*.61,w=x+k*cos(a),u=z+k*sin(a);
    m.disc(w,u,.25*r,y+1.52*r,y+(i%2?1.86:2.08)*r,i%3?0xcb3639:0xf67372,6);
  }
  m.rect(x,z,r*1.97,r*1.97,y+1.48*r);
}
function approach(m){
  // A line of potted plants and two branching columns frame the entrance.
  m.frame(-88,0,PI/2,()=>{
    stairs(m,0,0,35,16.8,3,.59,.17);
    if(m.near)for(const s of pair)for(const j of [0,1,2,3])
      flowerPot(m,s*(6.8+j*1.38),16.1,deck,.52);
    drum(m,false);
  });
  for(const s of pair){
    branchingPier(m,-101.5,s*13.73);
    stone(m,-87.48,s*18.6,11.81,8.16,roof(-87.5)-2.56);
  }
}
function gallery(m){
  // Six white ribbons run through the dark facade. The top of the glass
  // is cut to the roof profile at each structural bay.
  const wall=21.22,lo=-86.2,hi=-4.11,n=21;
  solid(m,(hi+lo)/2,0,hi-lo,wall*2,-.58,12.04,glass);
  m.box(-87.5,0,3.14,30,-.54,17.88,glass);
  for(const s of pair){
    const z=s*(wall+.05);
    for(let i=0;i<n;i++){
      const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n;
      const u=roof(a)-2.63,v=roof(b)-2.63;
      const slice=(y,t,l,h,d,c,cell=0)=>{
        const r=z+s*d;
        m.face([a,y,r],[b,t,r],[b,h,r],[a,l,r],c,cell);
      };
      slice(deck,deck,u,v,0,m.near?white:glass,m.near?1:0);
      slice(-.46,-.46,.67,.67,.05,silver);
      for(const [low,t] of [[3.55,4.47],[6.1,6.91],[8.55,9.34],[11.09,11.88],
                              [13.66,14.44],[16.18,16.97]]){
        if(Math.max(u,v)<low)continue;
        slice(Math.min(low,u),Math.min(low,v),Math.min(t,u),Math.min(t,v),.13,limestone);
      }
      slice(u-.61,v-.61,u,v,.15,silver);
      if(!m.near)continue;
      m.beam([a,.68,z+s*.023],[a,u,z+s*.023],.089,0x3e4c54);
    }
    if(m.near)for(let i=0;i<5;i++){
      const x=-68.3+13.73*i;
      m.box(x,z+s*.091,.199,.43,-.34,roof(x)-2.4,silver);
    }
  }
  m.frame(-4.1,0,-PI/2,()=>{
    patch(m,0,0,42.44,deck,15.1,m.near?white:glass,m.near?1:0,11,4);
    for(let i=0;i<4;i++)m.box(0,.07,42.45,.25,3.55+i*3.42,4.4+i*3.42,limestone);
    if(m.near)for(let i=-1;i<=1;i++)door(m,i*2.77,.11,2.64,deck,2.91);
  });
}
export function ryugyongHealth(m){
  m.frame(54.42,.11,0,()=>{
    canopy(m,true);
    gallery(m);
    approach(m);
    beds(m,-54.51,32.15,101);
    if(m.near)for(const s of pair)for(const x of [-128,-114])lamp(m,x,s*18.5);
    for(const s of pair)stone(m,-5.37,17.84*s,5.56,9.44,14.91);
    passage(m,-4.5,5.5);
  });
}
function passage(m,x,u){
  const w=u-x,c=(x+u)/2;
  for(const s of pair)m.frame(c,s*21.2,s<0?PI:0,()=>stairs(m,0,0,w,6,3,.59,.17));
  m.box(c,0,w,42.4,-.67,deck,m.near?white:steel,5,7,6);
  m.tread(c,0,w,42.4,deck);
}

function longSide(m,s){
  // Steel uprights, deep open top above the wind screens, two runs of
  // windows. The end walls below the gallery are open at the centre.
  const z=21.71*s;
  for(let i=0;i<9;i++){
    const a=15.2+i*8.03,b=a+8.03,u=roof(a)-2.78,v=roof(b)-2.78;
    const pane=(p,q,l,h,c,cell=0,d=0)=>{
      const t=z+d*s;
      m.face([a,p,t],[b,q,t],[b,h,t],[a,l,t],c,cell);
    };
    pane(-.64,-.64,1.17,1.17,limestone);
    pane(1.17,1.17,5.22,5.22,m.near?white:glass,m.near?2:0);
    pane(5.22,5.22,5.68,5.68,limestone);
    pane(5.68,5.68,u-1.07,v-1.07,m.near?white:limestone,m.near?12:0);
    m.box(a,z,.64,1.06,-.62,u+.13,0xd8d5cd);
    m.rect((a+b)/2,z,8.14,.53,Math.min(u,v)-1.09);
    if(!m.near)continue;
    pane(5.68,5.68,u-1.07,v-1.07,0xa7a8a4,0,-.12);
    for(const t of [1.08,3.44,5.25])
      m.box((a+b)/2,z,8.12,.41,t-.04,t+.11,0xc9c9c3);
    for(let j=1;j<6;j++)
      m.box(a+8.03*j/6,z,.072,.27,1.18,5.22,0xc6ced1);
    m.box(a,z-.27*s,.35,.91,5.26,u+.15,silver);
    m.box(a,z-.57*s,.42,.42,u-1.33,u-.65,0x495456);
    m.box(a,z-.57*s,.34,.43,u-1.29,u-.87,white,7);
  }
}
function publicEnd(m){
  // North end with a two-storey bowed lobby.
  m.frame(87,0,-PI/2,()=>{
    stairs(m,0,0,34.82,18,3,.59,.17);
    drum(m,true);
    panel(m,0,0,29,14.11,17.56,glass);
    if(m.near)for(const s of pair){
      rail(m,s*13.08,14.22,4.44,deck);
      for(const j of [0,1,2])flowerPot(m,s*(10.23+j*1.47),12.88,deck,.57);
    }
  });
  for(const s of pair){
    stone(m,89.13,s*18.6,8.02,9.36,16.84);
    solid(m,90.38,s*11.03,2.39,6.29,deck,8.37,glass);
  }
  if(m.near)for(let i=-4;i<=4;i++){
    m.box(87,i*2.91,.65,.57,14.81,15.36,dark);
    m.box(87.35,i*2.91,.1,.47,14.84,15.3,white,7);
  }
}
function serviceEnd(m){
  m.frame(15.05,0,PI/2,()=>{
    for(const s of pair){
      const x=s*12.35;
      stone(m,x,0,16.95,.64,14.19);
      if(!m.near)continue;
      patch(m,x,.38,16.82,.91,3.29,white,2,4,1);
      patch(m,x,.38,16.82,6.4,8.99,white,1,4,1);
      door(m,s*5.63,.42,2.64,deck,3.08);
    }
    m.box(0,0,42.4,.9,3.79,5.64,limestone);
    m.loft(0,0,42.4,.9,5.64,3.79);
    panel(m,0,.54,10.8,3.93,5.4,white,10);
    patch(m,0,.14,8,5.65,14.89,white,2,2,3);
  });
  for(const s of pair)stone(m,16.19,s*18.6,5.91,9.37,15.69);
}
export function outdoorRink(m){
  m.frame(-60,-.12,0,()=>{
    canopy(m,false);
    passage(m,5.5,15.2);
    for(const s of pair)longSide(m,s);
    publicEnd(m);
    beds(m,68.14,32.15,97.6);
    serviceEnd(m);
    m.box(51.1,0,72.2,43.52,-.61,deck,m.near?white:0xb6bcbc,5,7.1,4);
    m.tread(51.1,0,72.2,43.52,deck);
    floor(m);
  });
}

// The photo shows a board with yellow kick plate, a centre circle and
// hockey markings. Use a 60 by 30 sheet with rounded eight-metre corners.
const ice=.59,mark=ice+.043,red=0x9e3d45,blue=0x3a6682;
function ringLine(m,x,z,r,w,c,a=0,b=2*PI){
  const n=Math.ceil((b-a)*r*2.1);
  const pt=(i,d)=>[x+d*cos(a+i*(b-a)/n),mark,z+d*sin(a+i*(b-a)/n)];
  for(let i=0;i<n;i++)m.face(pt(i,r),pt(i+1,r),pt(i+1,r-w),pt(i,r-w),c);
}
function markings(m){
  m.frame(55,0,0,()=>{
    sheet(m,0,0,.29,30,mark,red);
    ringLine(m,0,0,4.5,.103,blue);
    m.disc(0,0,.33,ice,mark+.022,blue,20);
    for(const s of pair){
      sheet(m,7.3*s,0,.3,30,mark,blue);
      sheet(m,26*s,0,.094,27.24,mark,red);
      const a=s<0?-PI/2:PI/2;
      ringLine(m,26*s,0,1.83,.092,red,a,a+PI);
      for(const v of pair){
        const x=s*20,z=v*7;
        ringLine(m,x,z,4.5,.08,red);
        for(const q of [x,5.74*s])m.disc(q,z,.29,ice,mark+.018,red,20);
        for(const q of pair)for(const k of pair){
          sheet(m,x+q*1.17,z+k*.5,1.12,.074,mark,red);
          sheet(m,x+q*.64,z+k*.81,.074,.69,mark,red);
        }
      }
    }
  });
}
function boards(m){
  function unit(w){
    solid(m,0,0,w,.176,deck,1.63,0xe4e3d8);
    if(!m.near)return;
    m.box(0,0,w,.202,ice,.774,0xf0bc38);
    m.box(0,0,w,.23,1.568,1.659,0x375878);
    const n=Math.ceil(w/2.75);
    for(let i=1;i<n;i++)m.box(w*(i/n-.5),0,.046,.203,.78,1.57,0xaaa9a4);
  }
  for(const s of pair){
    // A gated opening at both short ends and on both long sides.
    for(const v of pair){
      m.frame(55+11.86*v,15*s,0,()=>unit(20.27));
      m.frame(55+30*v,4.44*s,PI/2,()=>unit(5.12));
      const n=m.near?12:4;
      const at=(i,r)=>[55+v*(22+r*cos(PI/2*i/n)),s*(7+r*sin(PI/2*i/n))];
      const pt=(i,h)=>{const [x,z]=at(i,8);return [x,h,z];};
      for(let j=0;j<n;j++){
        const a=at(j,8),b=at(j+1,8);
        edge(m,a,b,w=>unit(w+.028));
        m.tri([55+v*22,ice,s*7],pt(j,ice),pt(j+1,ice),0xccdadd);
      }
    }
  }
}
function viewingDeck(m){
  // A raised gallery across the short end, with a stair at both ends
  // along the boards. The central entrance passes underneath it.
  const t=deck+24*.159;
  m.box(18.62,0,6.94,41.9,t-.43,t,0xc8cbc7);
  m.loft(18.62,0,6.94,41.9,t,t-.43);
  m.frame(22.02,0,-PI/2,()=>{
    if(!m.near)return;
    rail(m,0,0,32.6,t);
    for(const s of pair)rail(m,s*20.59,0,.77,t);
    m.box(0,.04,32.8,.31,t+.1,t+.5,0xb4d7e1);
    for(let k=-6;k<=6;k++){
      m.box(k*2.51,.07,.136,.19,t-1.17,t-.37,silver);
      m.box(k*2.51,.13,.098,.24,t-1.21,t-1.05,white,7);
    }
  });
  for(const s of pair){
    solid(m,20.37,s*6.84,.36,.53,deck,t,0xacc2c8);
    m.frame(22.06,s*18.22,-PI/2,()=>{
      stairs(m,0,0,3.68,.88,24,.496,.159,deck);
      if(!m.near)return;
      for(const q of pair){
        const a=q*1.82,z=.82,run=24*.496;
        m.beam([a,t+.96,z],[a,deck+.96,z+run],.091,steel);
        m.beam([a,t+.42,z],[a,deck+.42,z+run],.061,silver);
        for(let j=0;j<=8;j++){
          const h=t+(deck-t)*j/8,b=z+run*j/8;
          m.box(a,b,.068,.069,h-.06,h+.93,steel);
          m.rect(a,b,.11,1.43,h+.97);
        }
      }
    });
    if(!m.near)continue;
    m.frame(16.12,8.93*s,-PI/2,()=>{
      for(let i=0;i<13;i++){
        const x=(i-6)*.72;
        m.box(x,0,.51,.5,t+.33,t+.46,0x497596);
        m.box(x,-.22,.55,.108,t+.4,t+.88,i%4?0x5083a6:0x6c97b1);
        if(i%3===0)m.box(x,0,.17,.28,t,t+.4,steel);
      }
      m.box(0,0,9.26,.14,t+.22,t+.35,steel);
      m.rect(0,0,9.26,.56,t+.87,t-.13);
    });
    m.frame(16.21,8.81*s,-PI/2,()=>{
      solid(m,0,0,9.49,1.57,deck,2.23,0x93bdcb);
      patch(m,0,.8,9.48,2.22,3.44,white,2,4,1);
      m.box(0,.26,9.58,1.41,2.19,2.31,silver);
    });
  }
}
function bench(m,x,z,s,y=deck){
  m.frame(x,z,s>0?PI:0,()=>{
    for(const a of pair)m.box(2.16*a,0,.172,.38,y,y+.46,steel);
    for(let j=-1;j<=1;j++)m.box(0,j*.158,5.9,.135,y+.42,y+.49,0xb2784f);
    m.box(0,-.24,5.9,.074,y+.56,y+.88,0xb88660);
    m.rect(0,0,5.88,.54,y+.89);
    for(let j=-2;j<=2;j++)m.box(1.17*j,-.21,.066,.068,y+.31,y+.81,dark);
  });
}
function floor(m){
  m.tread(55,0,59.91,29.91,ice);
  if(m.near)for(const [a,b,l,h] of [[33,77,-15,15],[25,33,-7,7],[77,85,-7,7]]){
    m.wall([a,ice,h],[b,ice,h],[a,ice,l],[b,ice,l],white,8,(b-a)*.82,(h-l)*.82);
  }else{
    sheet(m,55,0,44,30,ice,0xcbdade);
    sheet(m,55,0,60,14,ice-.03,0xcbdade);
  }
  boards(m);
  viewingDeck(m);
  if(!m.near)return;
  markings(m);
  for(const s of pair){
    for(const x of [41.97,49.81,65.56,73.95,80.45])bench(m,x,s*20.61,s);
    for(let j=0;j<7;j++){
      const x=29.06+j*8.62,h=roof(x)-3.92,z=s*12;
      m.beam([x,h,z],[x,h+1.33,z],.053,web);
      m.ring(x,z,.46,.46,h,.194,.194,h+.23,0x677783,10);
      m.box(x,z,.66,.66,h-.09,h,white,7);
    }
  }
}

const court=.14,green=0x22815e,yellow=0xf3c54b;
function fence(m,x,z,w,y,angle=0){
  m.frame(x,z,angle,()=>{
    const k=0x9ab8b7,t=y+1.1;
    m.box(0,0,w,.082,t-.07,t,k);
    m.rect(0,0,w,.11,t,y-.1);
    if(!m.near)return;
    m.box(0,0,w,.053,y+.12,y+.18,silver);
    const n=Math.ceil(w/.249);
    for(let i=0;i<=n;i++){
      const u=w*(i/n-.5);
      m.box(u,0,i%7?.043:.081,.052,y+.06,t-.06,k);
    }
  });
}
function incline(m,w,lo,hi,h,t,steps,curve){
  const y=q=>h+(t-h)*(curve?q*q:q);
  for(let i=0;i<steps;i++){
    const a=lo+(hi-lo)*i/steps,b=lo+(hi-lo)*(i+1)/steps;
    const u=y(i/steps),v=y((i+1)/steps),r=w/2;
    m.face([-r,u,a],[r,u,a],[r,v,b],[-r,v,b],0xaeaaa0);
    if(!m.near)continue;
    m.incline([[-r,a],[r,a],[r,b],[-r,b]],u,v);
    for(const s of pair){
      const x=r*s;
      const side=(k,f,c)=>m.face([x,k(u),a],[x,k(v),b],[x,f(v),b],[x,f(u),a],c);
      const band=j=>Math.max(court-.05,j-.42);
      side(()=>court-.05,band,green);
      side(band,k=>k-.12,yellow);
      side(k=>k-.12,k=>k,limestone);
    }
  }
}
function quarter(m){
  // Long green and yellow wave motif on the retaining wall. A curved
  // approach, a stair and a straight bank share the same landing.
  const y=court+16*.16;
  m.box(0,0,21.6,4.84,0,y,green,0,1,1,0xb2afa4);
  m.tread(0,0,21.6,4.84,y);
  for(const s of pair){
    m.frame(10.82*s,0,-PI/2*s,()=>panel(m,0,0,4.81,court,y,white,13));
    m.frame(0,-2.44*s,s===1?PI:0,()=>panel(m,0,0,21.64,court,y,white,13));
  }
  m.frame(-5.39,2.41,0,()=>incline(m,10.82,10.02,0,court,y,30,true));
  m.frame(7.55,2.41,0,()=>incline(m,6.49,10.02,0,court,y,16,false));
  if(!m.near)return;
  stairs(m,2.12,2.4,4.26,.34,16,.542,.16,court);
  fence(m,0,-2.33,21.5,y);
  for(const s of pair){
    fence(m,10.71*s,0,4.68,y,PI/2);
    const x=2.14+2.08*s;
    for(const v of [.35,.95])m.beam([x,y+v,2.72],[x,court+v,11.39],.084,silver);
    for(let i=0;i<=8;i++){
      const z=2.74+1.084*i,h=y-.32*i;
      m.box(x,z,.09,.091,h-.034,h+.95,steel);
      m.rect(x,z,.112,1.06,h+.98);
    }
  }
  // Launch edge and a green two-opening bin on the rest platform.
  m.box(-5.39,2.4,10.82,.136,y-.07,y+.042,silver);
  m.box(7.55,2.4,6.49,.136,y-.07,y+.042,silver);
  solid(m,4.83,-1.62,.58,.54,y,y+.85,green);
  for(const x of [4.68,4.98])panel(m,x,-1.338,.21,y+.57,y+.72,dark);
}
function flood(m,x,z){
  m.disc(x,z,.156,court,11.7,steel,8);
  m.rect(x,z,.51,.51,11.8);
  m.box(x,z,2.86,.67,11.51,11.8,dark);
  if(!m.near)return;
  m.disc(x,z,.34,court,1.3,0x858781,8);
  for(let j=-1;j<=1;j++){
    const a=x+j*.97;
    for(const s of pair){
      m.box(a,z+s*.48,.86,.71,11.66,12.38,0x636d6c);
      m.face([a-.365,12.18,z+1.01*s],[a+.365,12.18,z+1.01*s],
        [a+.365,11.54,z+.46*s],[a-.365,11.54,z+.46*s],white,7);
    }
  }
}

function hire(m){
  // OSM w1220624293 includes a shallow porch in the centre of the long
  // wall. The pale ridge, shutters and skate counter are estimates.
  const w=42.96;
  solid(m,0,0,w,10.38,-.78,5.11,0xf0e5cc);
  for(const s of pair){
    const r=5.61*s;
    m.face([-21.84,5.19,r],[21.84,5.19,r],[21.84,7.42,0],[-21.84,7.42,0],0xb78f51);
    m.tri([21.44*s,5.1,-5.35],[21.44*s,5.1,5.35],[21.44*s,7.42,0],limestone);
    m.box(0,r,43.79,.28,4.93,5.22,0x9e8350);
    for(let i=0;i<16;i++)
      m.loft(0,r*(i+.5)/16,43.68,5.62/16,7.42-2.23*(i+.5)/16,4.91);
  }
  m.box(0,6.34,7.18,2.49,3.28,5.37,0xd4c4a6);
  m.loft(0,6.34,7.18,2.49,5.37,3.28);
  panel(m,0,7.64,6.96,3.52,5.04,white,11);
  if(!m.near)return;
  m.loft(0,0,43.66,.49,7.42,5.6);
  for(let j=0;j<46;j++){
    const x=(j-22.5)*.94;
    for(const s of pair)m.beam([x,5.23,5.57*s],[x,7.46,0],.064,0xdcbe85);
  }
  for(const s of pair){
    door(m,s*1.47,5.24,2.79,court,3.03);
    solid(m,s*3.33,7.29,.34,.39,court,3.4,limestone);
    for(let j=0;j<5;j++){
      const x=s*(5.86+3.24*j);
      panel(m,x,5.24,2.91,1.19,3.8,white,2);
      m.box(x,5.43,3.28,.58,1.03,1.27,0x8a8b83);
    }
  }
  m.frame(9.79,6.35,0,()=>{
    solid(m,0,0,6.18,1.06,court,1.14,0x508175);
    m.box(0,0,6.44,1.19,1.11,1.22,limestone);
    for(let i=-3;i<4;i++)for(const s of pair)boot(m,i*.79+s*.124,0,1.22,i%2?0x304953:0x634046);
  });
}
function boot(m,x,z,y,c){
  m.frame(x,z,PI/2,()=>{
    for(let j=-1.5;j<=1.5;j++)
      m.beam([-.038,y+.049,.081*j],[.043,y+.049,.081*j],.087,0x3c4240,7);
    for(const s of pair)m.box(.03*s,.01,.023,.36,y+.048,y+.104,0x829396);
    m.box(0,.01,.149,.32,y+.106,y+.229,c);
    m.box(0,-.061,.152,.17,y+.201,y+.374,c);
    m.box(0,-.061,.161,.177,y+.293,y+.331,0xf2ce77);
    for(let j=0;j<3;j++)m.box(0,.062+j*.04,.094,.018,y+.223,y+.25,0xe2dcca);
  });
}
function track(m){
  const h=court+.048;
  for(const s of pair){
    for(const r of [19.51,25.94]){
      sheet(m,2,.86+s*r,104,.141,h,0xe6ddc8);
      const a=s<0?PI/2:-PI/2;
      for(let j=0;j<42;j++){
        const p=(i,k)=>[2+52*s+k*cos(a+PI*i/42),h,.86+k*sin(a+PI*i/42)];
        m.face(p(j,r-.074),p(j+1,r-.074),p(j+1,r+.074),p(j,r+.074),0xe6ddc8);
      }
    }
    for(let j=-4;j<=4;j++){
      const x=j*12+2,z=.86+s*22.72;
      sheet(m,x,z,4,.093,h,silver);
    }
  }
}
export function skatePark(m){
  m.box(2.1,1.45,166.6,65.88,-.6,court,0x778388);
  m.tread(2.1,1.45,166.6,65.88,court);
  m.frame(-59.7,-36,0,()=>hire(m));
  m.frame(58,3.5,PI/2,()=>quarter(m));
  for(const x of [-78,-24,25,80])for(const s of pair)flood(m,x,1.4+30.64*s);
  if(!m.near)return;
  track(m);
  for(const s of pair){
    for(const [x,w] of [[-70,14],[31,95]]){
      if(s===-1&&x<0)continue;
      m.frame(x,1.43+32.44*s,0,()=>rail(m,0,0,w,court));
    }
    for(const z of [-18.9,19.5])m.frame(2+82.03*s,z,PI/2,()=>rail(m,0,0,25.7,court));
    for(const x of [-41,-12,19,41]){
      bench(m,x,s>0?31.46:-28.28,s,court);
    }
    solid(m,-7.28,7.23*s+.96,19.3,1.35,court,.56,0xacb2ab);
    m.box(-7.28,7.23*s+.96,19.6,1.38,.56,.609,0xd1c6ae);
  }
  for(const x of [-28.39,17.2]){
    m.box(x,1.09,.085,11.4,.71,.8,steel);
    m.rect(x,1.09,.118,11.4,.8);
    for(let k=-2;k<=2;k++)m.box(x,1.09+2.73*k,.06,.09,court,.78,dark);
  }
}
