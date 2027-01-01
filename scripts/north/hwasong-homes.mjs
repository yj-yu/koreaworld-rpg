// Hwasong Street. Two very different pairs stand across the divided
// road. Each pair shares a low shopping podium. Bearings follow its outline.
import { PI, TAU, sin, cos, hypot, tint } from './model-kit.mjs';
import { pair, panel, patch, stairs, white, shrub } from './sport-kit.mjs';

const oxide=0xa44539, vermilion=0xc6604c, clay=0xbc5c44, dark=0x562d30;
const shell=0xf2e9da, stone=0xd4c7b2, sand=0xb2a18d, steel=0x828994;
const brass=0xe2af75, blue=0x356a84, slate=0x334455, iron=0x172f40;
const teal=0x14775f, mint=0x80d5cf, snow=0xf6f6f1;
const redRoof=117.24, paleRoof=94.18;
const tall=[[-35.83,-20.86],[17.70,-6.65]], round=[[-20.71,-18.42],[25.44,-18.41]];
function beam(m,a,b,w,c){
  if(m.near)return m.beam(a,b,w,c);
  // One double-sided strip for a distant rib.
  const k=w*.71/hypot(a[0],a[2]);
  const side=([x,y,z],s)=>[x+s*a[2]*k,y,z-s*a[0]*k];
  m.face(side(a,1),side(a,-1),side(b,-1),side(b,1),c);
}
// Walkable upper surfaces use quadrilateral cells, even on a round roof.
// Split a convex, even-sided rim into pairs of adjacent triangles.
function roof(m,p,top,low){
  if(!m.near)return;
  for(let i=1;i+2<p.length;i+=2){
    (m.lofts??=[]).push(m.obstacles.length);
    m.block([p[0],p[i],p[i+1],p[i+2]],top,low);
  }
}
// The central volume is set back under four free-standing arched ribs.
// The rib ends narrow towards the finial. Each triangular brace has air
// on both sides. A maintenance walk surrounds the foot of the lantern.
function lantern(m){
  const h=redRoof;
  const n=m.near?13:6;
  if(!m.near)m.ring(0,0,13.41,13.41,h-.15,3.3,3.3,132.47,iron,8,slate,PI/8);
  if(m.near){
    for(let i=0;i<8;i++){
      const y=h+i*1.904,r=13.42-i*1.264;
      m.ring(0,0,r,r,y,r-1.24,r-1.24,y+1.904,i%3?0x214564:0x285979,16,null,PI/8);
      m.ring(0,0,r+.076,r+.076,y,r+.029,r+.029,y+.121,steel,16,null,PI/8);
      const rr=r-.53;
      roof(m,Array.from({length:16},(_,i)=>[rr*cos((i+1)*PI/8),rr*sin((i+1)*PI/8)]),y+1.904,y-.21);
    }
    m.disc(0,0,3.42,132.37,132.62,slate,16);
    roof(m,Array.from({length:16},(_,i)=>[3.42*cos(i*PI/8),3.42*sin(i*PI/8)]),132.62,132.37);
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      m.beam([13.48*cos(a),h,13.48*sin(a)],[3.36*cos(a),132.49,3.36*sin(a)],.13,steel);
    }
  }
  for(let i=0;i<4;i++)m.frame(0,0,PI/4+i*PI/2,()=>{
    const curve=(t,d=0)=>[(19.02-d)*(1-Math.pow(t,1.88)),h+(20.54-d*.32)*(1.29*t-.29*t*t),0];
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n;
      beam(m,curve(a),curve(b),1.461-.48*a,vermilion);
      if(!m.near)continue;
      m.beam(curve(a,1.186),curve(b,1.186),.311,oxide);
      if(j<n-1){
        m.beam(curve(a),curve(b,1.184),.164,shell);
        m.beam(curve(a,1.184),curve(b),.158,oxide);
      }
    }
  });
  m.disc(0,0,1.523,136.12,138.92,oxide,8);
  if(m.near){
    m.disc(0,0,1.994,138.1,138.37,brass,12);
    m.disc(0,0,1.12,138.91,140.05,clay,12);
    m.disc(0,0,1.413,139.319,139.58,brass,12);
    m.loft(0,0,2.53,2.53,138.92,136.12);
    roof(m,Array.from({length:12},(_,i)=>[1.126*cos(i*PI/6),1.126*sin(i*PI/6)]),140.05,138.91);
  }
  m.ring(0,0,.672,.672,138.82,.085,.085,146.58,oxide,6);
}

// Recess a vertical strip of blue glass between red piers. Balcony slots
// flank it. Every fifth floor has a projecting stone belt on all sides.
function redTower(m,x,z){
  m.frame(x,z,0,()=>{
    const plinth=12.48,step=(redRoof-2.03-plinth)/34;
    m.box(0,0,27.11,27.05,-1.42,redRoof,oxide,0,1,1,clay);
    m.rect(0,0,27.11,27.05,redRoof);
    m.loft(0,0,27.11,27.05,redRoof,redRoof-.31);
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
      const h=plinth+34*step;
      panel(m,0,13.64,10.83,plinth,h,white,2);
      for(const s of pair){
        if(m.near){
          m.box(s*12.61,13.608,1.625,.464,plinth,redRoof,clay);
          m.box(s*5.97,13.618,1.153,.493,plinth,h,vermilion);
          patch(m,s*9.11,13.686,5.14,plinth,h,white,1,1,34);
          for(let i=0;i<34;i++){
            const y=plinth+i*step;
            m.box(s*9.09,13.922,5.218,.559,y+.028,y+.5,oxide,0,1,1,clay);
            m.box(s*9.09,14.128,5.218,.158,y+.483,y+.672,vermilion);
          }
        }else panel(m,s*9.11,13.623,4.73,plinth,h,0x643932);
      }
      if(!m.near)return;
      for(const v of [-4.17,-1.36,1.36,4.17]){
        m.box(v,13.702,.091,.182,plinth,h,0x667c89);
      }
      for(let i=1;i<34;i++){
        const y=plinth+i*step;
        panel(m,0,13.743,10.828,y-.123,y+.074,i%5===0?steel:iron);
      }
      for(let i=4;i<34;i+=5){
        const y=plinth+i*step;
        m.box(0,13.926,28.36,.849,y-.416,y+.221,clay,0,1,1,vermilion);
        panel(m,0,14.377,27.9,y-.169,y-.061,shell,7);
      }
      m.box(0,13.686,28.03,.636,h-.014,redRoof-.38,clay);
      m.box(0,13.964,28.55,.65,redRoof-.378,redRoof+.046,vermilion);
      for(let i=0;i<16;i++)panel(m,(i-7.5)*1.707,14.051,.828,h+.325,h+.885,dark);
      panel(m,0,14.336,28.24,redRoof-.284,redRoof-.15,brass,7);
    });
    lantern(m);
  });
}

// Keep the eight flats and the inset lantern above them. The cornice
// projects past the glazed drum and supports a shallow, blue metal cap.
function eight(m,r,y,h,c,top=c,n=8){
  const a=PI/n,d=r/cos(a);
  m.ring(0,0,d,d,y,d,d,h,c,n,top,a);
  if(!m.near)return;
  const p=Array.from({length:n},(_,i)=>[d*cos((i*2+1)*a),d*sin((i*2+1)*a)]);
  if(y<0)m.block(p,h);
  roof(m,p,h,y<0?h-.31:y);
}
function saucer(m){
  const n=m.near?24:12;
  eight(m,4.81,paleRoof-.09,96.817,shell,stone,12);
  m.ring(0,0,4.732,4.732,96.817,8.42,8.42,99.754,shell,n,stone);
  eight(m,8.532,99.646,101.364,slate,steel,16);
  eight(m,10.452,101.284,102.363,stone,shell,n);
  m.ring(0,0,9.164,9.164,102.345,5.08,5.08,104.413,blue,n,null);
  m.ring(0,0,5.08,5.08,104.413,1.722,1.722,105.27,0x5896ab,n,steel);
  m.disc(0,0,.265,105.219,111.27,steel,6);
  if(!m.near)return;
  for(let i=0;i<n;i++)m.frame(0,0,i*TAU/n,()=>{
    m.beam([0,96.871,4.822],[0,99.761,8.466],.212,snow);
    m.box(0,8.568,.174,.18,99.736,101.311,shell);
    panel(m,0,10.61,2.788,101.65,101.919,white,7);
    m.beam([0,102.375,9.184],[0,104.442,5.097],.071,steel);
  });
  // Successively smaller landing rings under the curved sheet metal.
  for(const [r,y,h] of [[6.812,102.25,103.516],[4.894,103.41,104.437],[2.73,104.31,105.242]]){
    roof(m,Array.from({length:16},(_,j)=>[r*cos(j*PI/8),r*sin(j*PI/8)]),h,y);
  }
}

function octagon(m,x,z){
  m.frame(x,z,0,()=>{
    const lobby=8.76,top=paleRoof-1.39,step=(top-lobby)/28;
    eight(m,11.317,-1.31,paleRoof,stone,shell);
    for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
      const balcony=i%2===0;
      if(!m.near){
        patch(m,0,11.384,8,lobby,top,white,balcony?8:9,1,28);
        return;
      }
      patch(m,0,11.398,8.476,lobby,top,white,balcony?8:9,1,28);
      for(const s of pair){
        m.box(s*4.412,11.451,.394,.415,lobby,paleRoof-.19,shell);
        if(!balcony){
          m.box(s*2.698,11.427,.181,.275,lobby,top,steel);
          m.box(s*2.698,11.574,.063,.098,lobby,top,snow);
        }
      }
      for(let j=0;j<28;j++){
        const y=lobby+j*step;
        if(balcony){
          m.box(0,11.705,8.469,.859,y,y+.343,shell);
          m.box(0,12.011,8.488,.218,y+.345,y+.781,0xd5bbaa);
          panel(m,0,12.173,8.49,y+.774,y+.866,snow);
          m.box(0,11.913,.182,.427,y+.305,y+step,stone);
        }else{
          m.box(0,11.476,8.479,.132,y-.069,y+.092,steel);
        }
      }
      m.box(0,11.582,9.722,.642,top,paleRoof-.521,stone);
      m.box(0,11.733,9.871,.887,paleRoof-.496,paleRoof+.022,snow);
      panel(m,0,12.209,9.736,paleRoof-.425,paleRoof-.255,white,7);
      if(i===0)panel(m,0,12.253,8.265,top-3.074,top,white,10);
    });
    saucer(m);
  });
}

// Coordinates run clockwise as seen from above with the shop fronts to +Z.
function side(m,a,b,draw){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx),()=>draw(hypot(dx,dz)));
}
function volume(m,outline,y,t,clad,rim){
  const caps=h=>outline.map(([x,z])=>[x,h,z]);
  const a=caps(y),b=caps(t);
  for(let i=0;i<b.length;i++){
    const j=(i+1)%b.length;
    m.face(a[i],a[j],b[j],b[i],clad);
    if(i>0&&j){
      m.tri(b[0],b[i],b[j],rim);
      if(y>0)m.tri(a[0],a[j],a[i],tint(clad,.74));
    }
  }
  if(!m.near)return;
  const p=[...outline].reverse();
  if(y<0)m.block(p,t);
  roof(m,p,t,y<0?t-.41:y);
}
function shopSpan(m,w,levels,doors){
  const n=Math.max(1,Math.round(w/5.176));
  const u=w/n;
  const deep=levels===3;
  const high=deep?12.48:8.76;
  m.box(0,.057,w+.06,.366,high-.395,high+.041,deep?oxide:shell);
  if(!m.near){
    panel(m,0,.106,w-.371,1.026,high-.713,iron);
    if(deep)m.box(0,.084,w,.254,7.643,8.169,oxide);
    return;
  }
  m.box(0,.065,w,.183,-1.35,.869,sand);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*u;
    const door=doors.indexOf(i);
    const b=u-.638;
    const cell=door>=0?11:(i%3===1?4:6);
    panel(m,x,.116,b,.815,4.067,white,cell);
    for(const s of pair)m.box(x+s*b/2,.167,.11,.16,.81,4.07,steel);
    m.box(x,.201,b,.196,3.42,3.523,sand);
    m.box(x,.218,.092,.133,.823,4.018,steel);
    if(door>=0){
      for(const s of pair)m.box(x+s*.154,.353,.079,.139,1.449,2.238,brass);
      m.box(x,1.125,u+.33,2.385,3.572,3.868,oxide);
      m.loft(x,1.125,u+.33,2.385,3.868,3.572);
      m.box(x,2.287,u+.331,.164,3.592,4.549,oxide);
      panel(m,x,2.402,u+.143,3.671,4.472,white,(deep?12:14)+door%2);
      m.face([x-1.926,3.52,.57],[x+1.926,3.52,.57],[x+1.926,3.52,.858],[x-1.926,3.52,.858],white,7);
    }
    for(let j=1;j<levels;j++){
      const y=4.689+(j-1)*3.836;
      panel(m,x,.155,b,y,y+2.931,white,5);
      for(const s of pair)m.box(x+s*b/6,.209,.079,.154,y,y+2.91,steel);
      m.box(x,.218,b,.177,y+.836,y+.913,steel);
    }
    if(i+1<n)m.box(x+u/2,.216,deep?.642:.54,.541,.68,high-.334,deep?(i%4?oxide:clay):0x572f30);
  }
  for(const s of pair)m.box(s*(w/2-.218),.149,.453,.361,.764,high-.275,oxide);
  for(let j=1;j<=levels;j++){
    const y=j===levels?high-.568:4.16+(j-1)*3.832;
    m.box(0,.285,w+.213,.636,y-.176,y+.355,deep?clay:sand,0,1,1,deep?vermilion:shell);
    panel(m,0,.661,w-.16,y-.134,y+.021,j===levels?shell:stone,7);
  }
  if(!deep){
    // Glazing turns the corners of the sunshade. Slender uprights sit
    // behind a continuous green glass band at the first floor.
    m.box(0,.613,w,.267,4.596,5.547,teal);
    panel(m,0,.798,w-.092,4.745,5.338,0x35695d);
    const cnt=Math.max(2,Math.round(w/1.834));
    for(let i=0;i<=cnt;i++)m.box((i/cnt-.5)*w,.727,.07,.226,4.563,5.586,steel);
    m.box(0,.526,w,.62,5.523,5.66,shell);
  }
}

function terraces(m){
  // A narrow court and two bridges separate the hexagonal pavilion from
  // the three glazed sides of the podium.
  const h=8.76;
  const rear=[[-50.17,.82],[51.4,.6],[59.65,-13.8],[47.63,-29.84],[-45.4,-29.84],[-57.76,-13.5]];
  const a=[-45.4,.803],b=[-24.14,34.16],c=[25.46,34.18],d=[46.8,.621];
  const e=[-31.5,.78],f=[-18.5,25.1],g=[21.4,25.1],j=[34.2,.63];
  for(const area of [rear,[a,b,f,e],[b,c,g,f],[c,d,j,g]])volume(m,area,-1.13,h,oxide,sand);
  const pavilion=[[17.81,.05],[11.06,-13.29],[-6.27,-13.42],[-15.19,-.21],[-6.88,15.2],[9.14,15.53]];
  volume(m,pavilion,-1.03,12.163,clay,teal);
  for(let i=0;i<6;i++){
    const a=pavilion[i],b=pavilion[(i+1)%6];
    m.tri([a[0],12.163,a[1]],[b[0],12.163,b[1]],[1.02,14.211,1.39],i%2?0x126854:0x16856a);
    if(m.near)side(m,a,b,w=>{
      panel(m,0,.105,w-1.101,9.04,11.52,white,5);
      m.box(0,.162,w+.086,.486,11.733,12.121,teal);
    });
  }
  if(m.near){
    // A flyer can alight on either the eaves or the peak. Nest small
    // hexagons under the roof instead of extending its apex to the edge.
    for(let j=1;j<=12;j++){
      const inset=1-(j-.5)/12;
      roof(m,pavilion.map(([x,z])=>[1.02+(x-1.02)*inset,1.39+(z-1.39)*inset]),
        12.163+j*2.048/12,12.121+(j-1)*2.048/12);
    }
    for(const area of [
      [[-24.5,14.45],[-21.5,19.94],[-7.62,13.14],[-10.36,7.85]],
      [[10.09,13.76],[24.11,20.54],[26.82,15.24],[12.82,8.51]]
    ]){
      volume(m,area,4.203,h,clay,sand);
      for(const i of [1,3])side(m,area[i],area[(i+1)%4],w=>panel(m,0,.073,w-.683,4.74,7.99,white,5));
    }
    // Maintenance court, tile walls and frames face inwards.
    for(const [u,v] of [[g,f],[f,e],[j,g]])side(m,u,v,w=>{
      for(const y of [1.45,5.32]){
        const n=Math.round(w/4.89);
        for(let i=0;i<n;i++)panel(m,(i-(n-1)/2)*w/n,.082,w/n-.35,y,y+2.261,white,5);
      }
    });
  }
  for(const [p,q] of [[a,b],[c,d],[d,rear[1]],[rear[1],rear[2]],[rear[2],rear[3]],[rear[3],rear[4]],
    [rear[4],rear[5]],[rear[5],rear[0]],[rear[0],a]])side(m,p,q,w=>shopSpan(m,w,2,[]));
  side(m,b,c,w=>{
    shopSpan(m,w,2,[2,7]);
    if(!m.near)return;
    // A central dark wall and the standing seams of its red surround.
    m.box(0,.728,14.289,1.48,4.033,9.468,oxide);
    m.loft(0,.728,14.289,1.48,9.468,4.033);
    m.box(0,1.58,11.212,.266,4.742,8.423,slate);
    panel(m,0,1.783,10.612,4.95,8.213,0x243742);
    for(let j=-12;j<=12;j++)m.box(j*.413,1.882,.064,.16,4.95,8.201,steel);
    for(const s of pair){
      const x=s*w/4;
      stairs(m,x,.11,8.13,2.852,5,.407,.153,.059);
      for(const dx of pair){
        const a=x+dx*3.12;
        m.box(a,1.263,1.157,2.706,.016,9.14,clay);
        m.rect(a,1.263,1.157,2.706,9.14);
        for(let j=0;j<5;j++){
          panel(m,a,2.682,.931,1.026+j*1.397,1.097+j*1.397,oxide);
        }
      }
      // A deep perforated frame wraps the recessed upper window.
      m.box(x,1.194,7.386,2.813,8.051,9.14,clay);
      m.loft(x,1.194,7.386,2.813,9.14,8.051);
      m.box(x,1.031,5.101,1.991,4.673,8.074,iron);
      m.loft(x,1.031,5.101,1.991,8.074,4.673);
      panel(m,x,2.083,4.826,4.961,7.872,white,5);
      for(let j=-2;j<=2;j++)m.box(x+j*.949,2.178,.112,.287,4.901,7.917,brass);
      m.box(x,1.144,7.638,3.184,9.133,9.354,shell);
      m.loft(x,1.144,7.638,3.184,9.354,9.133);
    }
  });
}
function redBase(m){
  const a=[-62.12,6.5],b=[-11.6,5.28],c=[-11.61,20.56],d=[38.47,19.35],
    e=[38.47,18.09],f=[58.11,17.61],g=[58.12,-13.79],h=[-10.14,-12.15],
    j=[-10.13,-27.72],k=[-62.11,-26.46];
  const l=[-11.605,-12.114],q=[-62.115,-10.89],r=[38.474,-13.318];
  for(const area of [[a,b,l,q],[q,h,j,k],[c,d,r,l],[e,f,g,r]]){
    volume(m,area,-1.16,12.48,oxide,sand);
  }
  side(m,a,b,w=>{
    shopSpan(m,w,3,[2,7]);
    if(m.near){
      stairs(m,-w/4,.052,7.81,3.121,3,.413,.141,.41);
      stairs(m,w/4,.052,7.81,3.121,3,.413,.176,.291);
    }
  });
  side(m,c,d,w=>{
    shopSpan(m,w,3,[2,7]);
    if(m.near)for(const s of pair)stairs(m,s*w/4,.052,7.883,2.703,5,.428,.154,.056);
  });
  for(const [p,q] of [[b,c],[e,f],[f,g],[g,h],[h,j],[j,k],[k,a]])side(m,p,q,w=>shopSpan(m,w,3,[]));
}

// Slab joints run all the way into the landings. Several levels meet
// along the red frontage where the street rises towards the west.
function apron(m,x,z,w,d,y){
  const a=x-w/2,b=x+w/2,c=z+d/2,e=z-d/2;
  m.box(x,z,w,d,-.65,y-.057,sand);
  m.face([a,y,c],[b,y,c],[b,y,e],[a,y,e],white,3);
  m.tread(x,z,w,d,y);
  for(const s of pair)m.box(x,z+s*(d/2-.274),w,.227,y-.066,y+.025,slate);
}
function seat(m,x,z,y,angle){
  m.frame(x,z,angle,()=>{
    for(const s of pair){
      m.box(s*.879,0,.202,.604,y,y+.415,stone);
      m.beam([s*.879,.262+y,-.2],[s*.879,.912+y,-.323],.063,iron);
    }
    for(let i=0;i<5;i++)m.box(0,i*.115-.227,2.358,.101,y+.402,y+.464,0x915136);
    for(let i=0;i<3;i++)m.box(0,-.277-.022*i,2.358,.082,y+.571+.114*i,y+.671+.114*i,0xab6546);
    m.rect(0,-.018,2.379,.653,y+.9);
  });
}
function light(m,x,z,y){
  m.disc(x,z,.226,y-.33,y+.483,slate,8);
  m.disc(x,z,.089,y+.402,y+4.284,iron,8);
  m.rect(x,z,.35,.35,y+4.5);
  for(const s of pair){
    m.beam([x,y+3.591,z],[x+s*.649,y+4.36,z],.094,slate);
    m.disc(x+s*.656,z,.231,y+4.354,y+4.457,slate,8);
    for(let j=0;j<4;j++)m.frame(x+s*.656,z,j*PI/2,()=>panel(m,0,.158,.316,y+4.442,y+4.853,white,7));
    m.ring(x+s*.656,z,.321,.311,y+4.841,.067,.067,y+5.015,slate,8);
  }
}
function bed(m,x,z,y,w){
  m.box(x,z,w,2.018,y-.351,y+.443,stone,0,1,1,shell);
  m.box(x,z,w-.351,1.657,y+.432,y+.484,0x556438);
  m.rect(x,z,w,2.018,y+.46);
  for(const s of pair)shrub(m,x+s*(w/2-1.36),z,y+.476,.974,x+s);
  for(let k=-1;k<=1;k++){
    m.disc(x+k*.799,z,.534,y+.422,y+.791,0x667c3a,7);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      m.disc(x+k*.799+.284*cos(a),z+.284*sin(a),.144,y+.72,y+.866,i%2?0xffdb74:0xc64550,6);
    }
  }
}
function medallion(m){
  // The roundel on the footway slopes with the square. Decorate the
  // walkable plane in bands without putting a collision cylinder on top.
  m.frame(-2.38,66.42,0,()=>{
    const height=z=>.449+z*.012;
    const pt=(a,r,d=0)=>[r*cos(a),height(r*sin(a))+d,r*sin(a)];
    const corner=[[-6,-6],[6,-6],[6,6],[-6,6]];
    m.incline(corner,height(-6),height(6));
    m.face(...corner.map(([x,z])=>[x,height(z),z]).reverse(),stone,3);
    for(let i=0;i<32;i++){
      const a=TAU*i/32,b=TAU*(i+1)/32;
      for(const [r,u,c] of [[5.934,5.47,slate],[5.47,5.311,shell],[5.311,4.86,blue],[4.86,1.16,mint],[1.16,.43,snow]]){
        m.face(pt(a,r,.029),pt(a,u,.029),pt(b,u,.029),pt(b,r,.029),c);
      }
      m.tri(pt(a,4.846,.056),pt(b,4.846,.056),pt((a+b)/2,i%2?3.618:1.771,.056),i%2?teal:blue);
      m.tri(pt(b,1.176,.055),pt(a,1.176,.055),pt((a+b)/2,i%2?1.34:2.598,.055),shell);
      m.tri(pt(a,.438,.034),pt(0,0,.034),pt(b,.438,.034),brass);
    }
  });
}
export function hwasongRed(m){
  redBase(m);
  for(const [x,z] of tall)redTower(m,x,z);
  if(!m.near)return;
  apron(m,-51.5,12.06,27,14,.563);
  apron(m,-28.57,12.06,18.86,14,.451);
  apron(m,-15.23,12.06,7.82,14,.357);
  apron(m,-6.013,23.38,12.026,8.2,.196);
  apron(m,20,23.38,40,8.2,.127);
  apron(m,50,22.6,20,9.76,.108);
  for(const [x,y] of [[-59,.563],[-41,.563],[-31,.451],[-14.28,.357]]){
    light(m,x,14.49,y);
    seat(m,x+(x<-16?-1.796:1.796),14.33,y,0);
  }
  for(const [x,y] of [[-70,.461],[-56,.477],[-39,.422],[-29,.302]]){
    bed(m,x,24.5,y,7.169);
    seat(m,x,22.33,y,PI);
  }
  apron(m,-76.531,18.278,22.987,3.873,.531);
  apron(m,-17.401,23.656,3.493,9.192,.211);
  for(const x of [12.19,38.34,49.83]){
    light(m,x,22.76,.126);
    seat(m,x-1.711,22.691,.126,0);
  }
}
export function hwasongRound(m){
  terraces(m);
  for(const [x,z] of round)octagon(m,x,z);
  if(!m.near)return;
  apron(m,-13.017,37.985,26.034,9.797,.153);
  apron(m,9.476,37.985,18.952,9.797,.203);
  apron(m,23.187,37.985,8.47,9.797,.321);
  for(const s of pair){
    light(m,.65+s*19.327,39.5,.183);
    seat(m,.65+s*5.224,37,.19,0);
    bed(m,-2.38+s*14.011,55.632,s<0?.137:.228,9.93);
    seat(m,-2.38+s*14.011,57.483,s<0?.172:.252,0);
    light(m,-2.38+s*8.314,63.68,s<0?.244:.292);
    bed(m,-2.38+s*12.08,64,s<0?.197:.291,6.144);
    bed(m,-2.38+s*8.688,75.51,s<0?.342:.45,6.386);
    seat(m,-2.38+s*5.208,77.833,s<0?.39:.437,0);
  }
  medallion(m);
  // Join the flower pavement to the outer path. Keep both the local
  // street and the cycleway open, including the turns on either side.
  apron(m,-2.38,81.124,5.49,17.408,.58);
  for(const s of pair){
    light(m,-2.38+s*4.8,84.407,.478);
    bed(m,-2.38+s*9.146,81.706,s<0?.409:.491,7.683);
  }
}
