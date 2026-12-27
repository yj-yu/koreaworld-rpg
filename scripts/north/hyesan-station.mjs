// Hyesan Chongnyon Station. Coordinates follow w425920660 with +Z looking
// into town. The rail platform is on the opposite side. The roof colour
// comes from Sentinel-2. The structure of the public entrance is inferred.
import { PI, TAU, sin, cos, tint } from './model-kit.mjs';
import { pair, panel, patch, stairs, door, sconce, white, dark, steel } from './sport-kit.mjs';
import { island, islandLevel } from '../../public/app-ext/north-hyesan-station.js';

const pearl=0xefece0, mint=0xabcdd1, turquoise=0x74c6c7, shade=0x6f9199;
const concrete=0xbdb6a9, slate=0x697778, oxide=0xcd5038, iron=0x37474d;
const blue=0x3769a6, ochre=0xb88242, timber=0x9c7045;
const axis=7.32;

// Roll-formed roof sheets over a shallow pitch. The strips under the
// cap give the flight and walking code the same ridge on either side.
function pitched(m,x,z,w,d,base,peak,c){
  const a=x-w/2,b=x+w/2,u=[a,peak,z],v=[b,peak,z];
  const front=z+d/2,back=z-d/2;
  const p=[a,base,front],q=[b,base,front],r=[b,base,back],t=[a,base,back];
  m.face(p,q,v,u,c,12);
  m.face(r,t,u,v,tint(c,.89),12);
  m.tri(q,r,v,pearl);m.tri(t,p,u,pearl);
  m.box(x,z,w,d,base-.24,base,pearl);
  m.box(x,z,w+.16,.38,peak-.14,peak+.08,tint(c,.82));
  for(const side of pair){
    const edge=z+side*d/2;
    m.box(x,edge,w,.16,base-.22,base+.074,tint(c,.77));
    if(!m.near)continue;
    const n=Math.ceil((peak-base)/.17);
    for(let i=0;i<n;i++){
      const mid=(i+.5)/n;
      m.loft(x,z+side*d*.5*mid,w,d/(n*2),peak-(peak-base)*mid,base-.24);
    }
    const k=Math.round(w/1.44);
    for(let i=0;i<=k;i++){
      const xx=a+i*w/k;
      m.beam([xx,peak+.04,z],[xx,base+.04,edge],i&&i<k?.05:.146,tint(c,.8));
    }
  }
  m.loft(x,z,w,.38,peak+.08,base-.24);
}
function hall(m,x,z,w,d,eaves,ridge,c){
  m.box(x,z,w,d,-.72,eaves,c,m.near?3:0,4,3.6);
  m.rect(x,z,w,d,eaves);
  m.box(x,z,w+.08,d+.08,-.75,.925,slate,5);
  m.box(x,z,w+.19,d+.19,.92,1.07,concrete);
  m.box(x,z,w+.34,d+.34,eaves-.54,eaves-.34,shade);
  m.box(x,z,w+.64,d+.64,eaves-.34,eaves-.08,pearl);
  pitched(m,x,z,w+.9,d+.95,eaves,ridge,oxide);
}
function sash(m,x,z,y,w,h,blind){
  if(!m.near)return;
  panel(m,x,z+.052,w+.17,y-.08,y+h+.13,0x727d7b);
  panel(m,x,z+.076,w,y,y+h,white,blind?6:4);
  m.box(x,z+.108,w+.33,.25,y-.155,y-.053,pearl);
  for(const s of pair)m.box(x+s*w/2,z+.105,.073,.113,y-.04,y+h+.12,pearl);
  m.box(x,z+.136,.062,.057,y,y+h,pearl);
  m.box(x,z+.142,w,.075,y+h*.715,y+h*.755,pearl);
  m.box(x,z+.12,w+.22,.23,y+h,y+h+.13,pearl);
}
function wing(m,x,z,w,d,n,end){
  const f=z+d/2,back=z-d/2;
  hall(m,x,z,w,d,7.85,9.93,mint);
  for(const side of pair){
    m.frame(x,side>0?f:back,side>0?0:PI,()=>{
      if(!m.near){patch(m,0,.06,w-.3,.53,7.26,mint,1,n,2);return;}
      m.box(0,.055,w,.17,3.86,4.05,0xc3d8d5);
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*w/n;
        sash(m,u,0,4.83,1.51,2.014,(i+end*2)%4!==2);
        if(side<0||end===0||Math.abs(u)>4.6)sash(m,u,0,1.51,1.46,1.43,(i+1)%3!==0);
      }
      for(const s of pair){
        if(s===1&&end===0)continue;
        const u=s*(w/2-.47);
        m.box(u,.04,.283,.12,1,7.31,0xe1e4dc);
        m.beam([u,.25,.21],[u,7.62,.21],.117,slate,6);
        for(const v of [1.36,4.24,6.93])m.box(u,.158,.16,.24,v,v+.067,steel);
      }
      if(side>0&&end!==0)counter(m,end);
    });
  }
}
function counter(m,end){
  m.box(0,.04,7.46,.14,.88,3.72,0x89b2b5);
  m.box(0,.89,8.27,2.02,3.67,3.86,pearl);
  m.rect(0,.89,8.27,2.02,3.86,3.64);
  m.box(0,1.89,8.32,.14,3.68,3.93,blue);
  m.box(0,.13,3.47,.25,2.63,3.5,pearl);
  panel(m,0,.27,3.32,2.68,3.46,white,end===1?11:10);
  for(const s of pair){
    m.beam([s*3.61,2.72,.1],[s*3.61,3.7,1.83],.086,iron);
    sconce(m,s*3.28,.16,1.93);
  }
  if(end===1){
    for(let i=-1;i<=1;i++){
      const x=i*2.06;
      panel(m,x,.14,1.69,1.114,2.363,white,i?6:4);
      for(let k=-3;k<=3;k++)m.box(x+k*.19,.184,.026,.034,1.53,2.35,iron);
      for(const t of [1.53,2.36])m.box(x,.18,1.72,.067,t,t+.046,iron);
      m.box(x,.287,1.89,.49,1.03,1.129,pearl);
      m.rect(x,.287,1.89,.49,1.13);
    }
  }else{
    door(m,-1.63,.19,2.02,.112,2.371);
    m.box(1.33,.22,2.42,.29,.74,2.4,slate);
    for(let k=0;k<12;k++)m.box(1.33,.378,2.29,.079,.81+k*.127,.918+k*.127,0x95a6a6);
    m.box(1.33,.364,2.644,.669,.72,.81,concrete);
    m.rect(1.33,.364,2.644,.669,.81);
  }
}
function portal(m,front){
  const y=stairs(m,0,0,18.48,2.04,front?3:4,.413,.164);
  for(const s of pair){
    m.box(s*8.264,.079,3.71,.203,.896,9.35,pearl);
    m.box(s*8.264,.216,3.332,.121,1.13,9.1,turquoise,3);
    if(m.near)for(const e of pair){
      m.box(s*8.264+e*1.47,.292,.043,.046,1.38,8.84,0x97dad3);
      m.box(s*8.264,.292,2.95,.046,5.1+e*3.73,5.14+e*3.73,0x97dad3);
    }
  }
  m.box(0,.065,12.56,.194,y,9.58,0x57717a);
  for(let i=-2;i<=2;i++){
    const x=i*2.45;
    door(m,x,.215,1.94,y,2.57,pearl);
    if(m.near){
      panel(m,x,.18,2.043,4.39,9.17,white,(i+2)%3?6:4);
      m.box(x,.224,.094,.123,4.36,9.21,pearl);
      m.box(x,.243,2.08,.11,6.43,6.63,pearl);
    }else panel(m,x,.196,2,4.39,9.17,white,6);
  }
  m.box(0,.248,12.35,.32,3.01,4.45,pearl);
  m.box(0,.313,12.53,.478,3.03,3.17,concrete);
  m.box(0,.348,12.42,.436,4.35,4.51,concrete);
  for(let k=-2.5;k<3;k++){
    const x=k*2.45;
    m.box(x,.317,.431,.676,y,9.64,pearl);
    m.rect(x,.317,.431,.676,9.64);
    if(m.near){
      m.box(x,.342,.608,.816,y,y+.44,concrete);
      m.box(x,.324,.58,.808,9.27,9.52,pearl);
    }
  }
  m.box(0,.12,13.3,1.26,9.45,9.778,pearl);
  panel(m,0,.689,11.83,3.209,4.31,white,front?8:9);
  for(const s of pair)if(m.near){
    sconce(m,s*6.129,.678,1.93);
    m.box(s*9,.982,.41,1.96,.48,.73,concrete);
    m.beam([s*9,1.49,.11],[s*9,1.49,1.97],.072,iron,6);
    m.beam([s*9,1.49,1.97],[s*9,1.012,3.39],.072,iron,6);
    for(const [z,h] of [[.24,1.49],[1.95,1.49],[3.28,1.049]])m.box(s*9,z,.072,.072,.046,h,iron);
    m.rect(s*9,1.698,.277,3.39,1.51);
  }
}

// Two-wheeled freight barrows. The handles are parallel rails and a
// folded prop keeps the axle level when the barrow is parked.
function wheel(m,x,y,z){
  const ring=(a,r,u)=>[x+u,y+r*sin(a),z+r*cos(a)];
  for(let i=0;i<18;i++){
    const a=TAU*i/18,b=a+TAU/18;
    m.face(ring(a,.341,-.044),ring(b,.341,-.044),ring(b,.341,.044),ring(a,.341,.044),0x252a28);
    for(const s of pair){
      const p=s>0?a:b,q=s>0?b:a;
      m.face(ring(p,.341,s*.044),ring(q,.341,s*.044),ring(q,.277,s*.049),ring(p,.277,s*.049),dark);
      m.face(ring(p,.277,s*.049),ring(q,.277,s*.049),ring(q,.257,s*.049),ring(p,.257,s*.049),steel);
    }
    if(!(i%2))m.beam([x,y,z],ring(a,.277,0),.024,slate,3);
  }
  m.beam([x-.086,y,z],[x+.086,y,z],.118,steel,8);
}
function bundle(m,x,z,h,r,c){
  m.ring(x,z,r*.84,r*.83,.491,r,r,.573,c,10,null);
  m.ring(x,z,r,r,.573,r*.96,r*.936,h-.073,c,10,null);
  m.ring(x,z,r*.96,r*.936,h-.073,r*.694,r*.657,h,tint(c,1.061),10);
  m.ring(x,z,r*.694,r*.657,h,r*.213,r*.27,h+.059,c,8);
  m.beam([x-.049,h+.063,z],[x+.054,h+.063,z],.036,pearl,5);
  for(const s of pair)m.beam([x+s*r*.47,h+.04,z-.02],[x+s*r*.19,h+.088,z+.037],.028,pearl);
}
function cart(m,x,z,turn,load){
  if(!m.near)return;
  m.frame(x,z,turn,()=>{
    m.rect(0,0,1.292,1.6,load?1.54:.84);
    m.rect(0,1.33,1.077,1.28,.94);
    m.beam([-.655,.34,0],[.655,.34,0],.108,slate,8);
    for(const s of pair){
      wheel(m,s*.575,.351,0);
      m.box(s*.375,0,.081,1.558,.348,.44,iron);
      m.box(s*.49,0,.033,1.533,.479,.683,timber);
      m.beam([s*.464,.445,.477],[s*.421,.822,1.69],.064,steel,6);
      m.beam([s*.421,.822,1.69],[s*.417,.829,1.977],.079,dark,6);
      m.beam([s*.325,.401,.667],[s*.335,0,.753],.044,iron);
      for(const v of [-.724,.727]){
        m.box(s*.495,v,.041,.053,.411,.822,iron);
        m.box(s*.444,v,.052,.066,.418,.735,steel);
      }
    }
    for(let k=-3;k<=3;k++)m.box(k*.136,0,.126,1.577,.43,.489,k%2?0x936340:0xbf9062);
    m.box(0,-.754,.973,.06,.492,.695,timber);
    if(!load)return;
    for(const s of pair)for(let i=-1;i<=1;i++){
      const col=i<0?0xe7b63b:s<0?0xad3f34:i?0xc66a4b:0xcd5140;
      bundle(m,s*.229,i*.457,i<0?1.51:s<0?1.378:1.408,.231,col);
    }
    for(const h of [.799,1.19]){
      for(const s of pair){
        m.box(s*.466,0,.038,1.398,h,h+.034,timber);
        m.box(0,s*.68,.948,.038,h,h+.034,timber);
      }
    }
  });
}
function rest(m,x,z,turn){
  if(!m.near)return;
  m.frame(x,z,turn,()=>{
    for(const s of pair){
      m.box(s*1.07,0,.184,.61,-.33,.397,concrete);
      m.beam([s*1.07,.31,-.185],[s*1.07,.949,-.332],.057,iron);
    }
    for(let i=0;i<4;i++)m.box(0,.217-i*.142,2.69,.128,.387,.455,i%2?0x936342:0xb07949);
    for(let i=0;i<3;i++)m.box(0,-.211-i*.033,2.69,.047,.55+i*.132,.663+i*.132,timber);
    m.rect(0,-.034,2.69,.648,.957);
  });
}

// The two tracks approach one another at the west end. Use the sides
// of the mapped island here instead of extruding the shelter's roof.
function platform(m){
  if(!m.near)return;
  const end=([x,y,a,b])=>m.face([x,y-.42,a],[x,y-.42,b],[x,y,b],[x,y,a],0x918e85);
  end(island[0]);end(island.at(-1));
  const vary=[0xd5d0bf,0xd1cdbf,0xcccabe,0xccc8ba,0xd4cfc4,0xd3cfc3,0xd0cbbd];
  let slab=0;
  for(let i=1;i<island.length;i++){
    const [x,h,a,b]=island[i-1],[u,y,c,d]=island[i];
    m.incline([[x,a],[x,b],[u,d],[u,c]],h,y);
    const n=Math.ceil((u-x)/2.52);
    const row=j=>{
      const t=j/n;
      const left=a+(c-a)*t,right=b+(d-b)*t;
      const centre=(left+right)*.5,span=right-left-1.26;
      const at=(v,dy=0)=>[x+(u-x)*t,h+(y-h)*t+dy,v];
      return {
        top:k=>at(centre+span*(k/4-.5)),
        rim:(s,w,dy)=>at((s>0?right:left)-s*w,dy)
      };
    };
    for(let j=0;j<n;j++,slab++){
      const p=row(j),q=row(j+1);
      for(let k=0;k<4;k++){
        const f=slab*37+k*17+slab*k*31;
        const col=vary[f%vary.length],tile=f%5===3?14:13;
        const uv=(f>>1)%2?[[1,1],[1,0],[0,0],[0,1]]:[[0,0],[0,1],[1,1],[1,0]];
        if(k===3&&slab%4===0&&slab>=16&&slab<=56){
          grate(m,p.top(k),p.top(k+1),q.top(k+1),q.top(k),col,13,uv);
        }else{
          if(tile===14)for(const v of uv)v[1]=.276+.724*v[1];
          m.face(p.top(k),p.top(k+1),q.top(k+1),q.top(k),col,tile,uv);
        }
      }
      for(const s of pair){
        const e=(w,dy)=>p.rim(s,w,dy),f=(w,dy)=>q.rim(s,w,dy);
        const lip=(w,h,d,y,col,tile=0)=>{
          const a=e(w,h),b=e(d,y),c=f(d,y),v=f(w,h);
          // Carry the same white edge stripe along both faces.
          const uv=[[0,0],[0,1],[1,1],[1,0]];
          if(s<0)m.face(a,b,c,v,col,tile,uv);
          else m.face(v,c,b,a,col,tile,uv);
        };
        lip(0,-.43,0,-.11,slab%3?0x89867c:0x777669);
        lip(0,-.11,.06,-.086,0x625e56);
        lip(.06,-.086,0,-.06,0xc2c0b3);
        lip(0,-.06,.064,0,0xede7d2);
        lip(.064,0,.588,0,0xe6e3d8,15);
        lip(.588,0,.63,0,slab%7?0x716f61:0x797768);
      }
    }
  }
}

// Cut a single cast-iron grille into the slab. Its bars share the
// slope and height of the footway, with the slots recessed below it.
function grate(m,a,b,c,d,col,tile,uv){
  const x=(a[0]+c[0])/2,z=(a[2]+b[2]+c[2]+d[2])/4;
  const at=(u,v,h=0)=>[x+u,islandLevel(x+u)+h,z+v];
  const pts=[a,b,c,d],corners=[at(-.44,-.22),at(-.44,.22),at(.44,.22),at(.44,-.22)];
  const inner=corners.map(([x,,z])=>{
    const i=(x-a[0])/(c[0]-a[0]);
    const e=a[2]+i*(d[2]-a[2]),f=b[2]+i*(c[2]-b[2]);
    const j=(z-e)/(f-e);
    return uv[0][0]?[1-i,1-j]:[i,j];
  });
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(pts[i],pts[j],corners[j],corners[i],col,tile,[uv[i],uv[j],inner[j],inner[i]]);
  }
  const bar=(l,r,w,g,colour,h=0)=>{
    m.face(at(l,w,h),at(l,g,h),at(r,g,h),at(r,w,h),colour);
  };
  const side=(p,q,u,v)=>{
    m.face(at(p,q),at(p,q,-.06),at(u,v,-.06),at(u,v),0x534f45);
  };
  bar(-.38,.38,-.16,.16,0x353b38,-.06);
  bar(-.44,-.38,-.22,.22,0x746f61);
  bar(.38,.44,-.22,.22,0x787062);
  bar(-.38,.38,-.22,-.16,0x868274);
  bar(-.38,.38,.16,.22,0x787465);
  for(const s of pair){
    side(s*.38,-.16,s*.38,.16);
    side(-.38,s*.16,.38,s*.16);
  }
  for(let j=-4;j<=4;j++){
    const u=j*.08,l=u-.02,r=u+.02;
    bar(l,r,-.16,.16,j%3?0x817e73:0x756e61);
    side(l,.16,l,-.16);side(r,-.16,r,.16);
  }
}

// The timber slats have rounded front arrises. Use the long direction
// of the painted grain for each section of the seat and the back.
function plank(m,z,y,d,h,lean,colour,index){
  const edge=.02;
  const cut=[[0,0],[0,h-edge],[-edge,h],[-d,h],[-d,0]];
  const points=x=>cut.map(([u,v])=>[x,y+v,z+d/2+u-v*lean]);
  const a=points(-1.34),b=points(1.34);
  for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;
    const v=.012+.031*((index*3+j)%6);
    const uv=[[.01,v],[.99,v],[.99,v+.045],[.01,v+.045]];
    if(index%2)for(const p of uv)p[0]=1-p[0];
    m.face(a[j],b[j],b[k],a[k],colour,14,uv);
  }
  for(let j=2;j<a.length;j++){
    m.tri(a[0],a[j-1],a[j],0x845a39);
    m.tri(b[0],b[j],b[j-1],0x845a39);
  }
}

function islandSeat(m,x,z,turn){
  if(!m.near)return;
  const y=islandLevel(19.2+x);
  m.frame(x,z,turn,()=>{
    for(const s of pair){
      const u=s*1.07;
      m.box(u,0,.23,.662,y-.075,y+.067,0x858376);
      m.box(u,0,.184,.61,y+.052,y+.359,concrete);
      m.box(u,0,.247,.628,y+.333,y+.392,iron);
      m.beam([u,y+.31,-.174],[u,y+.919,-.31],.072,iron);
      m.beam([u,y+.35,.033],[u,y+.645,-.244],.046,steel);
    }
    for(let i=0;i<4;i++){
      const w=.217-i*.142;
      plank(m,w,y+.39,.12,.064,0,i%2?0xa97856:0xc99364,i);
      for(const s of pair){
        m.box(1.083*s,w,.039,.039,y+.442,y+.474,steel);
        m.box(1.276*s,w,.039,.10,y+.44,y+.469,0x895235);
      }
    }
    for(let i=0;i<3;i++){
      const h=y+.55+i*.132,a=-.211-i*.033;
      plank(m,a,h,.064,.104,.2,i%2?0xaa724d:0xbe8457,i+4);
      for(const s of pair){
        m.box(s*1.061,a+.029,.048,.055,h+.029,h+.073,steel);
        m.box(s*1.304,a+.031,.043,.039,h+.04,h+.08,0xb3835b);
      }
    }
    m.rect(0,-.034,2.69,.648,y+.957);
  });
}

// The sheltered island is centred on the usable width of w425968859.
// Leave the two running rails and the path along the platform edge clear.
function canopy(m){
  const z=-35.31;
  m.frame(19.2,z,0,()=>{
    m.box(0,0,94.94,6.42,3.882,4.12,concrete);
    m.rect(0,0,94.94,6.42,4.13,3.882);
    pitched(m,0,0,95.3,6.56,4.25,4.655,0x9ab3c4);
    for(const s of pair){
      m.box(0,s*3.296,95.46,.146,3.78,4.277,blue);
      m.box(0,s*3.321,95.55,.136,4.266,4.31,pearl);
    }
    for(let k=-5;k<=5;k++){
      const x=k*8.84;
      m.box(x,0,.508,.601,-.76,3.87,mint);
      m.rect(x,0,.508,.601,3.87);
      if(!m.near)continue;
      m.box(x,0,.627,.717,-.72,.84,shade);
      m.box(x,0,.447,6.435,3.69,3.936,pearl);
      for(const s of pair){
        m.beam([x,3.135,s*.13],[x,3.807,s*1.72],.159,pearl);
        m.box(x+3.51,s*1.888,1.886,.21,3.739,3.887,steel);
        m.box(x+3.51,s*1.888,1.816,.14,3.701,3.74,white,7);
      }
      if(k===-3||k===0||k===3){
        m.frame(x-4.42,0,0,()=>{
          for(const s of pair){
            m.beam([s*1.575,3.39,0],[s*1.575,3.95,0],.07,iron);
            if(s===-1)m.box(0,0,3.76,.184,2.431,3.466,pearl);
            m.frame(0,0,s<0?PI:0,()=>panel(m,0,.105,3.63,2.498,3.40,white,9));
          }
          m.rect(0,0,3.76,.184,3.466,2.431);
        });
      }
    }
    for(const k of [-4,-2,1,4]){
      islandSeat(m,8.84*k+4.18,0,k%2?PI:0);
    }
  });
}

// The long, narrow building shares a wall with the station. Its use is
// unknown. The rhythm and the paint split come from a Hyesan street view.
function bicycle(m,x,z,heading,col){
  if(!m.near)return;
  m.frame(x,z,heading,()=>{
    for(const t of [-.552,.552])wheel(m,0,.347,t);
    const crank=[0,.32,-.091],seat=[0,.876,-.233],fork=[0,.867,.362];
    const bar=(a,b,d=.052,c=col)=>m.beam(a,b,d,c,5);
    bar(crank,seat);bar(fork,crank);bar(fork,[0,.723,-.19]);
    for(const s of pair){
      const hub=[s*.057,.346,-.555];
      bar(hub,seat,.033);bar(hub,crank,.034);
      bar(fork,[s*.067,.35,.552],.036);
      bar([s*.244,1.019,.416],[s*.244,1.04,.183],.044,dark);
      const foot=[s*.105,.32+s*.118,-.091+s*.089];
      bar(crank,foot,.033,steel);
      m.box(foot[0],foot[2],.125,.068,foot[1]-.02,foot[1]+.02,dark);
    }
    m.box(0,-.246,.156,.243,.872,.927,dark);
    m.box(0,-.573,.217,.417,.717,.743,iron);
    bar([0,.827,.365],[0,1.02,.416],.053,steel);
    bar([-.256,1.02,.416],[.256,1.02,.416],.039,steel);
    bar([0,.32,-.327],[.181,-.031,-.384],.028,slate);
    m.rect(0,0,.547,1.786,1.043);
  });
}
function neighbour(m){
  const w=37.79,d=9.631,peach=0xe0b398,base=0xa47460;
  m.frame(63.175,.647,0,()=>{
    m.box(0,0,w,d,-.59,16.38,peach,m.near?3:0,4,3.6);
    m.rect(0,0,w,d,16.39);
    m.box(0,0,w+.082,d+.11,-.57,2.04,base,m.near?3:0);
    m.box(0,0,w+.213,d+.232,2.01,2.122,0xebceaf);
    m.box(0,0,w+.26,d+.286,15.771,16.03,0xc99c80);
    m.box(0,0,w+.53,d+.53,16.03,16.34,pearl);
    pitched(m,0,0,w+.748,d+.703,16.38,18.40,0x677985);
    for(const s of pair){
      m.frame(0,s*d/2,s>0?0:PI,()=>{
        if(!m.near){
          patch(m,0,.157,w-.22,.41,15.66,peach,2,14,5);
          return;
        }
        for(let k=0;k<14;k++){
          const x=(k-6.5)*2.59;
          for(let i=0;i<5;i++){
            const stair=k===6||k===7;
            if(stair&&!i&&s>0)continue;
            const a=1.11+i*3.076-(stair&&i&&s>0?.57:0);
            const h=i?1.725:1.454;
            panel(m,x,.078,1.704,a-.073,a+h+.072,0x926f5c);
            panel(m,x,.096,1.57,a,a+h,white,(3*i+5*k+(s+1))%7<2?4:6);
            m.box(x,.109,1.855,.264,a-.134,a-.018,0xe9d5b5);
            if(i===4||i===0)m.box(x,.148,.066,.054,a,a+h,pearl);
          }
        }
        for(const a of [-18.092,-5.131,5.131,18.092]){
          m.beam([a,.49,.242],[a,16.3,.242],.137,slate,6);
          for(const y of [2.27,7.02,13.14])m.box(a,.151,.176,.354,y,y+.076,concrete);
        }
      });
    }
    m.frame(0,d/2,0,()=>{
      stairs(m,0,0,3.53,1.145,2,.373,.151);
      m.box(0,.074,3.07,.262,.297,3.04,slate);
      door(m,0,.237,2.226,.302,2.488,0x604944);
      m.box(0,1.023,4.04,2.26,2.962,3.19,concrete);
      m.rect(0,1.023,4.04,2.26,3.19,2.962);
      for(const s of pair){
        m.beam([s*1.758,2.171,.148],[s*1.758,2.97,1.847],.069,slate);
        if(m.near)sconce(m,s*1.383,.196,1.728);
      }
    });
    if(m.near){
      // Recesses on the street end leave the party wall unglazed.
      m.frame(w/2,0,-PI/2,()=>{
        for(const x of [-2,2])for(let i=0;i<5;i++)sash(m,x,0,1.112+i*3.061,1.31,1.596,i!==3);
      });
      for(const u of [-13.18,6.74,12.83]){
        m.box(u,-1.035,.81,.665,17.51,18.601,0xb18c7b,5);
        m.box(u,-1.035,1,.843,18.513,18.72,concrete);
        for(const s of pair)m.disc(u+s*.195,-1,.125,18.72,19.19,slate,8);
        m.rect(u,-1.035,1,.84,19.19,17.5);
      }
      for(const u of [-9.45,10.46]){
        for(const s of pair)m.box(u+s*.735,5.35,.074,.078,-.174,.719,slate);
        m.box(u,5.35,1.542,.078,.664,.738,slate);
        m.rect(u,5.35,1.58,.134,.73);
      }
      bicycle(m,-9.546,5.972,1.365,0x4d6869);
      bicycle(m,10.23,5.866,-1.464,0x7b3830);
    }
  });
}

export function hyesanStation(m){
  neighbour(m);
  // The final western bay is shallower on the track side.
  wing(m,-37.86,1.748,19.957,10.47,6,0);
  wing(m,-15.63,.046,24.65,12.05,7,1);
  wing(m,31.07,-.452,25.75,11.857,8,2);
  hall(m,axis,-.655,22.12,18.9,10.398,13.46,mint);
  m.frame(axis,8.795,0,()=>portal(m,true));
  m.frame(axis,-10.105,PI,()=>portal(m,false));
  m.frame(-47.85,1.748,PI/2,()=>{
    for(const x of [-2.553,0,2.553]){
      sash(m,x,0,1.44,1.344,1.624,true);
      sash(m,x,0,4.83,1.344,2.014,x!==0);
    }
  });
  canopy(m);
  rest(m,-40.83,7.71,0);
  rest(m,-37.61,7.71,0);
  rest(m,-29.65,-7.25,PI);
  rest(m,28.48,-8.019,PI);
  cart(m,29.12,11.16,-1.19,true);
  cart(m,34.77,10.09,-.36,false);
  cart(m,-26.47,12.73,.9,true);
  platform(m);
}
