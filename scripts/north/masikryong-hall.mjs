// Double-height timber lobby in the low, gabled wing of the hotel.
// The exterior keeps the mapped outline. The gallery, reception desk,
// stair flights and display of ski gear interpret the entrance photographs.
import { PI, cos, sin, TEX } from './model-kit.mjs';

const sides=[-1,1], timber=0x81482c, lightOak=0xd69b65, cream=0xead7b9;
const brass=0xe0ac52, dark=0x47332f, gold=0xffdc8d, panel=0x9b5c3b;
const floor=.85, balcony=4.99, ceiling=8.65;
const stepCount=23, stepDepth=.415, landing=-.45;
const rise=(balcony-floor)/stepCount;

// Coloured panels use an independent night map. Avoid point lights,
// building-wide illumination and any change to the coastal atlas.
const art={lamp:7,panels:8,ceiling:9,floor:10,stone:11,desk:12,hills:14,transom:15};
function picture(m,x,z,w,y,h,cell,c=0xffffff){
  const l=x-w/2,r=x+w/2;
  m.face([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],c,cell);
}
function patch(m,x,z,w,d,y,cell,c=0xffffff){
  const a=x-w/2,b=x+w/2,l=z-d/2,h=z+d/2;
  m.face([a,y,h],[b,y,h],[b,y,l],[a,y,l],c,cell);
}
function finishLobby(m){
  for(let i=-3;i<3;i++)for(let j=0;j<6;j++){
    patch(m,i*6+3,-10.745+5.474*j,6,5.474,floor,art.floor);
  }
  for(let i=-2;i<=2;i++){
    for(const z of [-11.55,-7.63]){
      patch(m,i*7.21,z,7.21,3.92,4.64,art.ceiling);
    }
    for(let j=0;j<6;j++)
      patch(m,7.15*i,-11.03+j*4.86,7.15,4.86,8.582,art.ceiling);
  }
  for(const s of sides){
    m.frame(s*17.812,.07,s*PI/2,()=>{
      for(let j=-2;j<=2;j++){
        picture(m,j*5.41,0,5.41,.87,3.76,art.panels);
        picture(m,j*5.41,0,5.41,4.74,3.76,art.panels);
      }
    });
    // A view of the ridge hangs above each run of ski gear.
    m.frame(17.38*s,4.72,s*PI/2,()=>{
      m.box(0,0,6.95,.16,4.69,7.99,timber);
      picture(m,0,.13,6.71,4.82,3.04,art.hills);
    });
    for(let j=0;j<4;j++){
      const k=2.19+j*4.39;
      picture(m,s*k,-13.38,4.39,.86,3.72,art.panels);
      picture(m,s*k,-13.093,4.39,5,3.6,art.panels);
    }
    for(const z of [-9.31,-2.36,12.42]){
      patch(m,s*12.23,z,.93,.93,8.27,art.lamp);
      m.box(s*12.23,z,1.17,1.17,8.3,8.55,0xbb783e);
    }
    for(const x of [2.64,7.29,11.88,16.49]){
      picture(m,s*x,15.791,4.61,4.13,4.44,art.panels);
    }
    for(const k of [0,1,2]){
      const x=s*(4.01+k*5.38);
      picture(m,x,-12.685,1.16,6.44,.63,art.panels);
    }
  }
  m.frame(0,15.69,PI,()=>{
    // Return glazing gives the gallery an interior face, with a timber
    // mullion at each of the tall windows over the entrance.
    for(let i=-3;i<=3;i++){
      const x=i*4.51;
      m.box(x,0,4.16,.17,4.76,7.56,timber);
      picture(m,x,.126,3.87,4.88,2.51,art.transom);
      m.box(x,.18,.08,.21,4.83,7.44,brass);
      m.box(x,.19,4.14,.23,4.73,4.86,lightOak);
    }
  });
  m.frame(0,18.37,PI,()=>{
    for(const s of sides){
      for(let j=0;j<3;j++){
        const x=(4.76+5.13*j)*s;
        picture(m,x,.04,4.04,1.25,2.45,art.transom);
        m.box(x,.08,.11,.16,1.21,3.77,lightOak);
      }
    }
  });
  // Three lamps reflected in the dark timber counter front.
  for(const x of [-4,0,4]){
    m.beam([x,4.62,-5.82],[x,3.84,-5.82],.053,brass);
    m.ring(x,-5.82,.42,.42,3.58,.21,.21,3.93,lightOak,8);
    patch(m,x,-5.82,.58,.58,3.556,art.lamp);
  }
  for(let i=-4;i<=4;i++)picture(m,i*1.17,-4.491,.72,1.217,.27,art.desk);
  // Keep the lower lobby visible from the rail. The centre is a shallow
  // barrel vault above the gallery.
  for(let i=-4;i<=4;i++){
    const y=8.43-.035*i*i;
    patch(m,i*1.43,5.55,1.45,15.69,y-.019,art.ceiling);
    if(i%2===0)for(const z of [.38,5.34,10.46])
      patch(m,i*1.43,z,.71,.71,y-.26,art.lamp);
  }
  for(const x of [-8.31,8.31]){
    for(const z of [-10.86,-5.11]){
      patch(m,x,z,.75,.75,4.51,art.lamp);
      m.box(x,z,.86,.86,4.542,4.68,brass);
    }
  }
}

function carvedColumn(m,x,z){
  m.disc(x,z,.51,floor,1.11,dark,10);
  m.disc(x,z,.45,1.11,4.57,0xb86247,12);
  m.disc(x,z,.56,4.5,4.66,lightOak,10);
  for(const y of [1.15,4.36])m.disc(x,z,.485,y,y+.09,brass,10);
  m.rect(x,z,.94,.94,4.68);
}
function shell(m){
  // Leave the ground level open to the stairs. The room below the eaves
  // remains closed and has a separate landing surface for flight mode.
  for(const s of sides){
    m.box(24.34*s,0,12.68,38.54,-5.6,4.18,timber);
    m.rect(24.34*s,0,12.68,38.54,12.6);
    m.box(23.47*s,0,10.94,34.63,4.49,11.54,panel);
    m.box(24.625*s,0,13.25,39.83,4.09,4.53,0xaf5740);
    m.box(24.052*s,0,12.105,37.17,7.77,8.12,0xaf5740);
    m.box(10.07*s,19.076,15.86,.388,.82,4.18,timber);
    m.rect(10.07*s,19.076,15.86,.39,4.18);
    m.box(17.93*s,1.2,.16,30,.79,ceiling,0xa1603c);
    m.box(17.93*s,17.35,.16,3.15,.79,4.16,0xa1603c);
  }
  // The back ten metres are enclosed. Tie the original cornices back
  // together outside the lobby and above the smaller entrance vestibule.
  m.box(0,-16.38,36,5.78,-5.6,4.18,timber);
  m.rect(0,-16.38,36,5.78,12.6);
  m.box(0,-15.413,36,3.804,4.16,11.54,panel);
  for(const s of sides){
    const end=s===1?15.87:13.49;
    m.box(0,s*(19.915+end)/2,36,19.915-end,4.09,4.53,0xaf5740);
    m.box(0,s*(18.585+end)/2,36,18.585-end,7.77,8.12,0xaf5740);
  }
  m.box(0,15.925,36,.21,4.09,ceiling,panel);
  m.box(0,0,36,34.63,ceiling,11.54,panel);
  m.loft(0,1.15,36,29.5,13.53,ceiling);
  m.loft(0,18.02,36,4.34,13.54,4.09);
  m.box(0,2.975,36,32.91,-5.6,floor-.08,0xa06846);
  m.tread(0,2.975,36,32.91,floor);
}

function flights(m){
  for(const s of sides){
    const x=12.35*s,w=3.24,u=landing,v=u+stepDepth*stepCount;
    for(let j=0;j<stepCount;j++){
      const z=u+j*stepDepth,h=balcony-j*rise;
      if(!m.near){
        patch(m,x,z+stepDepth/2,w,stepDepth,h,0,j%2?0xcf996a:0xc6905a);
        picture(m,x,z+stepDepth,w,h-rise,rise,0,timber);
        continue;
      }
      m.box(x,z+stepDepth/2,w,stepDepth,floor-.2,h,timber,0,1,1,j%2?0xcf996a:0xc6905a);
      m.tread(x,z+stepDepth/2,w,stepDepth,h);
      m.box(x,z+stepDepth-.049,w+.04,.085,h-.056,h+.019,gold);
    }
    for(const d of sides){
      const a=x+(w/2-.06)*d,y=balcony+1.09,t=floor+1.09;
      if(!m.near){
        m.face([a,floor,u],[a,y,u],[a,t,v],[a,floor,v],timber);
        continue;
      }
      m.beam([a,y,u],[a,t,v],.16,dark);
      m.beam([a,y-.16,u],[a,t-.16,v],.065,brass);
      // Each short section follows the stairs. The upper edge of a
      // single full-height collider would block the landing.
      for(let j=0;j<=stepCount;j++){
        const z=u+stepDepth*j,h=balcony-rise*j;
        m.box(a,z,.081,.081,h-.04,h+1.11,j%3?timber:brass);
        if(j<stepCount)m.rect(a,z+stepDepth/2,.14,stepDepth+.02,h+1.13);
      }
    }
  }
}

function upperHall(m){
  const y=balcony,b=y-.34;
  // The curved cutout matters at both levels. Reuse its outline for the
  // wood mouldings, the balustrade and the underside of the walkable slab.
  const profile=[[-18,landing],[-14,landing],[-10.7,landing],[-8.82,landing]];
  for(let i=1;i<=9;i++){
    const t=i*PI/18;
    profile.push([-4.4-4.42*cos(t),landing-4.42*sin(t)]);
  }
  for(let i=profile.length-1;i>=0;i--)profile.push([-profile[i][0],profile[i][1]]);
  for(let i=1;i<profile.length;i++){
    const [u,a]=profile[i-1],[v,d]=profile[i];
    const end=-13.48;
    const ring=[[u,a],[v,d],[v,end],[u,end]];
    if(m.near)(m.lofts??=[]).push(m.obstacles.length);
    m.block(ring,y,b);
    const edge=h=>ring.map(([x,z])=>[x,h,z]);
    m.face(...edge(y),i%2?0xbb7c50:0xc68658);
    if(m.near)m.face(...edge(b).reverse(),0xe8c297);
    const band=(h,t,c)=>m.face([u,h,a],[v,h,d],[v,t,d],[u,t,a],c);
    band(b,y,timber);
    if(Math.abs((u+v)/2)>10.72&&Math.abs((u+v)/2)<14)continue;
    if(!m.near){
      band(y,y+1.1,dark);
      continue;
    }
    const size=Math.hypot(v-u,d-a),n=Math.ceil(size/.68);
    band(b+.04,y-.12,0xf9d9a0);
    band(y-.1,y+.11,brass);
    band(y+.1,y+.66,0x724939);
    for(let j=0;j<=n;j++){
      const p=j/n;
      m.box(u+(v-u)*p,a+(d-a)*p,.063,.064,y,y+1.03,j%2?dark:brass);
    }
    for(const [offset,width,c]of [[1.05,.14,dark],[.91,.057,gold],[.66,.072,brass]])
      m.beam([u,y+offset,a],[v,y+offset,d],width,c);
    m.frame((u+v)/2,(a+d)/2,Math.atan2(d-a,v-u),()=>m.rect(0,0,size+.05,.16,y+1.14,y-.18));
  }
  if(!m.near)return;
  m.box(0,-13.31,35.72,.38,balcony,ceiling,0x73412f);
  for(const s of sides){
    carvedColumn(m,8.91*s,-1.05);
    carvedColumn(m,15.83*s,-1.05);
    m.disc(8.91*s,-1.05,.34,y,ceiling,cream,10);
    m.disc(8.91*s,-1.05,.43,y,y+.37,lightOak,10);
    m.rect(8.91*s,-1.05,.82,.82,ceiling,y-.02);
    // Deep panel doors along the first landing.
    for(let i=0;i<3;i++){
      const x=s*(4.01+i*5.38);
      m.box(x,-13.01,2.08,.26,y,y+2.76,dark);
      m.box(x,-12.85,1.79,.11,y+.03,y+2.59,timber);
      m.box(x,-12.76,1.37,.1,y+1.33,y+2.16,lightOak);
      m.box(x+.61,-12.7,.21,.1,y+.99,y+1.11,brass);
      m.rect(x,-13.16,2.13,.85,y+2.79,y);
    }
  }
}

function reception(m){
  const z=-5.37;
  m.box(0,z,10.84,1.51,floor,1.91,0x794328);
  m.box(0,z,11.13,1.63,1.89,2.03,0x58413c);
  m.box(0,z+.764,10.88,.04,1.76,1.86,brass);
  for(let i=-4;i<=4;i++){
    const x=i*1.17;
    m.box(x,z+.78,.97,.07,1.02,1.68,lightOak);
    m.box(x,z+.83,.82,.052,1.18,1.53,panel);
  }
  m.rect(0,z,11.15,1.69,2.05);
  for(const s of sides){
    const x=s*3.21;
    m.box(x,z,.52,.4,2,2.13,0x272421);
    m.box(x,z,.12,.12,2.09,2.44,brass);
    m.box(x,z,1.02,.099,2.33,2.99,0x373433);
    m.box(x,z+.069,.18,.04,2.56,2.69,0xc6b497);
    m.box(x+s*1.12,z+.37,.43,.31,2.03,2.15,cream);
    m.disc(x-s*1.13,z+.54,.136,2.02,2.1,dark,8);
    m.ring(x-s*1.13,z+.54,.12,.12,2.09,.044,.044,2.21,brass,8);
  }
  // Cubbyholes for keys and a pair of analog clocks.
  for(const s of sides){
    const x=s*6.21;
    m.box(x,-13,5.2,.77,floor,3.82,timber);
    m.box(x,-12.58,4.82,.16,1.94,3.67,0x57301e);
    m.rect(x,-13.02,5.23,1.02,3.82);
    for(let j=0;j<=4;j++)m.box(x,-12.44,4.82,.17,1.93+j*.43,1.98+j*.43,lightOak);
    for(let i=-4;i<=4;i++)m.box(x+i*.6,-12.44,.06,.17,1.93,3.7,lightOak);
    for(let i=-4;i<4;i++)for(let j=0;j<4;j++)if((i+11*j)%3)
      m.box(x+(i+.5)*.6,-12.38,.14,.08,2+j*.43,2.18+j*.43,brass);
  }
  m.box(0,-13.37,6.22,.23,1.21,4.19,0x543021);
  for(let i=0;i<3;i++){
    const x=(i-1)*1.85;
    for(let k=0;k<16;k++){
      const p=a=>[x+.64*cos(a*PI/8),2.79+.64*sin(a*PI/8),-13.16];
      m.tri([x,2.79,-13.16],p(k),p(k+1),cream);
      m.beam(p(k),p(k+1),.044,brass);
    }
    const origin=[x,2.79,-13.08];
    m.beam(origin,[x+.45,2.87,-13.08],.05,timber);
    m.beam(origin,[x+.3*cos(i*2),2.79+.3*sin(i*2),-13.08],.052,timber);
  }
}

const jackets=[0xaa3027,0xe29f25,0x2c5d76,0x576a43,0x9a3e39,0x26645f];
function outfits(m){
  // One suit hangs at each peg. Narrow ski tips curve above the rack.
  m.frame(-16.95,4.7,-PI/2,()=>{
    m.box(0,0,7.47,1.53,floor,1.08,timber);
    m.rect(0,0,7.5,1.61,3.56);
    m.box(0,-.56,7.41,.16,1,3.42,panel);
    m.box(0,0,7.49,1.44,3.38,3.53,lightOak);
    for(const x of [-3.59,0,3.59])m.box(x,0,.18,1.36,1,3.47,timber);
    m.beam([-3.57,3.21,.14],[3.57,3.21,.14],.07,brass);
    for(let k=0;k<8;k++){
      const x=.86*(k-3.5),c=jackets[k%jackets.length];
      m.beam([x,2.96,.14],[x,3.19,.14],.04,brass);
      m.box(x,.14,.54,.4,1.97,2.91,c);
      m.box(x,.15,.34,.32,2.9,3.02,dark);
      m.box(x,.357,.035,.04,1.97,2.89,cream);
      for(const s of sides){
        m.box(x+.294*s,.13,.14,.37,2,2.84,c);
        m.box(x+.294*s,.14,.17,.392,2.59,2.73,cream);
        m.box(x+.14*s,.14,.22,.29,1.25,1.99,0x353642);
        m.box(x+.14*s,.25,.226,.43,1.09,1.27,dark);
      }
    }
  });
  m.frame(16.96,4.69,PI/2,()=>{
    m.box(0,0,7.46,1.42,floor,1.01,timber);
    m.rect(0,0,7.46,1.49,3.44);
    for(const x of [-3.51,3.51])m.box(x,-.51,.16,.18,1,2.68,brass);
    for(const y of [1.27,2.21])m.box(0,-.38,7.16,.14,y,y+.14,lightOak);
    for(let i=-4;i<=4;i++)for(const s of sides){
      const x=i*.74+.127*s,c=jackets[(i+6)%jackets.length],y=2.69+(i+6)%3*.149;
      m.box(x,-.26,.21,.081,1,y,c);
      m.face([x-.105,y,-.3],[x+.105,y,-.3],[x+.092,y+.18,-.14],[x-.092,y+.18,-.14],c);
      m.box(x,-.206,.206,.043,2.27,2.36,cream);
      for(const v of [1.71,2.05])m.box(x,-.14,.146,.163,v,v+.11,dark);
      m.box(x,.4,.202,.448,1.01,1.22,dark);
      m.box(x,.29,.214,.25,1.19,1.46,c);
      m.box(x,.295,.227,.27,1.29,1.36,cream);
    }
  });
}
function benches(m){
  for(const s of sides){
    const x=s*12.81;
    for(const z of [12.61,15.98]){
      m.box(x,z,5.61,1.1,.83,1.17,0x6b402d);
      m.box(x,z,5.72,1.18,1.16,1.34,0x475c60);
      for(let j=-2;j<=2;j++)m.box(x+1.093*j,z,1.04,1.04,1.31,1.43,0x566f73);
      m.rect(x,z,5.71,1.16,1.42);
    }
    m.box(x,14.31,1.15,.74,.86,1.29,timber);
    m.box(x,14.31,1.39,.94,1.28,1.41,lightOak);
    m.rect(x,14.31,1.39,.94,1.41);
    for(let i=-1;i<=1;i++)m.box(x+i*.36,14.36,.31,.46,1.4,1.46,i%2?cream:0x964337);
    for(let i=0;i<3;i++){
      const a=x+(i-1)*.79,z=-9.09;
      m.box(a,z,.74,.62,balcony+.08,balcony+.94,jackets[(i+4)%jackets.length]);
      m.box(a,z+.04,.32,.078,balcony+.92,balcony+1.11,dark);
      m.box(a,z+.37,.46,.15,balcony+.24,balcony+.63,dark);
      for(const d of sides)m.disc(a+.22*d,z,.075,balcony,balcony+.1,dark,6);
    }
    m.rect(x,-9.09,2.42,.96,balcony+1.11,balcony);
  }
}

function lightCeiling(m){
  // The amber coffers are modelled under the flat roof. The ends of the
  // ceiling lantern sit inside the trim, clear of the upper gallery.
  for(let j=0;j<9;j++){
    const z=-11.62+j*3.19;
    m.box(0,z,35.87,.26,8.38,ceiling,timber);
    for(let i=-5;i<=5;i++){
      const x=i*3.14;
      if(Math.abs(i)<=2&&j>2&&j<8)continue;
      m.disc(x,z+1.18,.27,8.56,ceiling,j%2?gold:cream,8);
    }
  }
  for(let i=-5;i<=5;i++)m.box(i*3.14,1.1,.19,28.98,8.28,8.61,timber);
  for(let i=-4;i<=4;i++){
    const y=8.43-.035*i*i;
    m.box(i*1.43,5.55,1.49,15.73,y,y+.24,0xd79d5d);
    m.box(i*1.43-.62,5.55,.088,15.77,y-.11,y+.12,timber);
    for(const z of [-1.94,3.03,8.02,12.97])m.box(i*1.43, z,1.46,.3,y-.191,y+.01,0x793f2e);
    if(i%2!==0)continue;
    for(const z of [.38,5.34,10.46]){
      m.box(i*1.43,z,.93,.93,y-.18,y+.06,brass);
      m.box(i*1.43,z,.71,.71,y-.24,y-.17,gold);
    }
  }
  for(const x of [-6.43,6.43]){
    m.box(x,5.53,.26,15.93,7.55,8.5,0x8b4c32);
    m.box(x,5.56,.28,15.92,7.56,7.75,brass);
  }
  for(const z of [-2.37,13.43])m.box(0,z,13.04,.21,7.73,8.54,timber);
}
// The collision data loads with the first mesh. Leave the doorway clear
// and keep the same two floors, stair runs and furniture footprints.
function simpleLobby(m){
  patch(m,0,2.975,36,32.91,floor,art.floor);
  patch(m,0,1.19,36,29.34,ceiling,0,cream);
  patch(m,0,17.55,36,3.5,4.09,0,timber);
  picture(m,0,-13.49,36,floor,ceiling-floor,art.panels);
  picture(m,0,15.82,36,4.09,ceiling-4.09,0,panel);
  picture(m,0,-19.27,61.36,-5.6,9.78,0,timber);
  m.box(0,-5.37,11.13,1.63,floor,2.03,timber,0,1,1,dark);
  for(let i=-4;i<=4;i++)picture(m,i*1.17,-4.53,.72,1.217,.27,art.desk);
  for(const s of sides){
    // Keep the eaves outside the gallery and its stairwell.
    for(const [w,d,h] of [[62.5,39.83,4.15],[60.21,37.17,7.86]]){
      const edge=s>0?15.87:13.49;
      patch(m,0,s*(d/2+edge)/2,w,d/2-edge,h,0,0xaf5740);
      patch(m,s*(w+36)/4,1.19,(w-36)/2,29.36,h,0,0xaf5740);
    }
    picture(m,s*16.41,19.27,28.54,-5.6,9.78,0,timber);
    picture(m,0,s*17.315,57.88,4.15,7.39,0,panel);
    for(const [x,a,b,y,t] of [[18,-13.49,19.27,floor,ceiling],[30.68,-19.27,19.27,-5.6,4.18],
      [28.94,-17.315,17.315,4.15,11.54]])
      m.face([s*x,y,a],[s*x,y,b],[s*x,t,b],[s*x,t,a],timber);
    for(const [x,t] of [[8.91,ceiling],[15.83,4.68]])
      m.beam([s*x,floor,-1.05],[s*x,t,-1.05],.94,lightOak);
    m.box(s*6.21,-13.02,5.23,1.02,floor,3.82,timber);
    m.box(s*16.95,4.7,1.5,7.46,floor,3.46,dark);
    const x=s*12.81;
    for(const z of [12.61,15.98])m.box(x,z,5.71,1.16,floor,1.42,0x475c60);
    m.box(x,14.31,1.39,.94,floor,1.41,lightOak);
    m.box(x,-9.09,2.42,.96,balcony,balcony+1.11,dark);
    for(let i=0;i<3;i++)picture(m,s*(4.01+i*5.38),-12.85,2.08,balcony,2.76,0,timber);
  }
  upperHall(m);
  flights(m);
}
export function lobby(m){
  if(!m.near)return simpleLobby(m);
  shell(m);
  // Walnut runners and a contrasting strip guide the turn into each stair.
  for(const s of sides){
    m.box(6.89*s,8.43,.38,21.47,.81,.874,dark);
    m.box(6.54*s,8.43,.09,21.47,.81,.881,brass);
    m.box(11.92*s,10.92,9.91,.21,.81,.874,dark);
    for(let j=0;j<8;j++){
      const x=17.81*s,z=-11.8+3.61*j;
      m.box(x,z,.36,.29,floor,ceiling,lightOak);
      m.box(x-.21*s,z,.23,.49,2.94,3.76,gold);
    }
    m.box(13.74*s,18.67,8.29,.41,.86,3.94,timber);
    m.rect(13.74*s,18.67,8.29,.41,3.94);
    m.box(17.71*s,1.24,.2,27.92,4.47,4.83,brass);
  }
  for(let i=0;i<5;i++){
    const z=1.25+3.25*i;
    m.frame(0,z,PI/4,()=>{
      m.box(0,0,1.61,1.61,.84,.889,timber);
      m.box(0,0,1.24,1.24,.84,.911,lightOak);
      m.box(0,0,.65,.65,.84,.932,0x97532c);
    });
  }
  upperHall(m);
  flights(m);
  reception(m);
  lightCeiling(m);
  outfits(m);
  benches(m);
  finishLobby(m);
}

export function gabledPorch(m){
  // Local origin is the centre of the steps, +Z facing the ski field.
  // The two plastered roof verges run down to stone shoes on the ground.
  const front=51.68,back=45.57;
  for(const s of sides){
    const x=8.88*s;
    m.box(x,50.97,1.13,1.69,-.28,.74,0xb7b3aa,TEX.stone);
    m.rect(x,50.97,1.13,1.69,1.5);
    const a=[x,.67,front],b=[2.12*s,8.26,front],c=[2.12*s,8.26,back],d=[x,.67,back];
    m.face(a,b,c,d,0xb5573c);
    if(!m.near){
      m.beam([s*5.37,.83,48.07],[s*5.37,3.87,48.07],.86,0x8b7e70);
      continue;
    }
    m.beam(a,b,.73,cream);
    m.beam(b,c,.49,cream);
    m.beam([x,.52,front-.39],[2.17*s,8.14,front-.39],.48,timber);
    m.box(1.77*s,(front+back)/2,.57,front-back,7.68,9.4,cream);
    m.box(1.77*s,(front+back)/2,.71,front-back+.16,9.33,9.54,lightOak);
    // The end of the gable narrows as the side reaches head height.
    for(let i=0;i<6;i++){
      const height=.7+i*.75;
      m.rect((8.53-.673*i)*s,50.52,.95,2.43,height+.82,height-.12);
    }
    m.box(s*5.37,48.07,.78,.96,.83,3.87,0x8b7e70,TEX.stone);
    m.rect(s*5.37,48.07,.78,.96,4.38);
  }
  m.box(0,(front+back)/2,4.21,front-back,7.87,8.33,0xb4573c);
  m.box(0,48.16,12.21,6.82,3.87,4.37,panel);
  m.loft(0,48.16,12.21,6.82,4.37,3.87);
  if(!m.near){
    for(const z of [front,back]){
      picture(m,0,z,4.24,4.37,3.89,art.stone);
      for(const s of sides)m.tri([2.12*s,8.26,z],[5.62*s,4.37,z],[2.12*s,4.37,z],timber);
    }
    return;
  }
  m.box(0,48.43,8.03,6.11,4.37,5.52,0x5c3930);
  m.box(0,48.43,4.42,6.11,5.52,8.29,timber);
  for(const s of sides)m.tri([2.24*s,8.17,51.49],[5.21*s,4.44,51.49],[2.24*s,4.44,51.49],timber);
  m.box(0,51.52,7.73,.11,4.38,5.54,0x42322e);
  for(let i=-4;i<=4;i++)m.box(.843*i,51.62,.743,.13,4.49,5.41,i===1?0x5b6c74:0x344553);
  // Recessed stone strips and the two tall piers at the peak are visible
  // from the forecourt, above the diagonal cheeks of the portico.
  for(const s of sides){
    picture(m,1.77*s,51.764,.615,7.81,1.53,art.stone);
    picture(m,5.37*s,48.59,.86,.87,2.91,art.stone);
    m.box(1.76*s,51.52,.75,.52,8.83,9.72,cream);
    m.box(1.76*s,51.52,.79,.58,9.64,9.79,0xf8e8d2);
    picture(m,1.76*s,51.821,.71,8.85,.78,art.stone);
    m.loft(1.77*s,48.59,.75,6.27,9.72,8.18);
    for(let i=0;i<13;i++){
      const px=(8.62-.52*i)*s,y=1.037+i*.584;
      m.loft(px,48.66,.551,6.23,y+.29,y-.14);
    }
    m.box(s*5.36,48.08,.94,1.12,3.52,3.89,0xb39778);
  }
  m.box(0,51.67,3.28,.21,8.04,8.86,0xb68966);
  picture(m,0,51.812,3.05,8.16,.65,art.stone);
  picture(m,0,51.69,7.92,5.72,1.09,art.stone);
  picture(m,0,51.691,5.98,6.71,.82,art.stone);
  picture(m,0,51.698,4.61,7.49,.43,art.stone);
  for(const y of [4.21,5.53])m.box(0,51.53,8.15,.49,y,y+.17,lightOak);
  for(const x of [-3.8,0,3.8])patch(m,x,49.28,.397,.397,3.79,art.lamp);
  m.loft(0,48.61,3.24,6.1,8.33,5.39);
  for(const x of [-3.8,0,3.8])m.disc(x,49.28,.249,3.81,3.89,gold,8);
}
