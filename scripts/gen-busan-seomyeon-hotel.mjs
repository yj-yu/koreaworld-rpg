// Lotte Hotel Busan and the Seomyeon department store. Local metres.
// OpenStreetMap contributors (ODbL), way 244148032 and its building parts.
import {edges,shadow} from './lib/residential-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';

const id='busan-seomyeon-hotel',x=183359,z=267373,top=172.8;
const outline=[ // 244148032
  [-1.2,-73.8],[18.5,-74.0],[57.3,-74.4],[82.8,-74.6],[83.4,3.1],[89.1,3.1],
  [89.3,17.9],[83.5,17.8],[83.6,31.0],[97.4,30.9],[97.8,44.2],[98.7,71.8],
  [96.5,74.2],[94.9,75.6],[73.5,76.1],[73.5,73.5],[-3.9,75.4],[-81.8,76.2],
  [-94.6,74.1],[-99.8,63.1],[-99.9,54.4],[-98.9,35.5],[-87.0,35.8],[-87.6,0.6],
  [-87.6,-5.0],[-88.3,-43.4],[-70.2,-43.7],[-52.3,-44.0],[-52.4,-58.4],[-45.3,-58.5],
  [-38.2,-58.6],[-38.3,-44.2],[-35.8,-44.3],[-26.8,-44.4],[-10.3,-44.7],[-10.4,-73.8],
  [-7.8,-73.8],
];
const passage=[ // 1548088176
  [-1.2,-73.8],[-7.8,-73.8],[-10.4,-73.8],[-10.3,-44.7],[-1.1,-44.9],
];
const lift=[ // 1548088178
  [83.4,3.1],[89.1,3.1],[89.3,17.9],[83.5,17.8],
];
const arcade=[ // 1548088179
  [73.5,73.5],[73.5,76.1],[94.9,75.6],[96.5,74.2],[98.7,71.8],[97.8,44.2],
  [97.4,30.9],[83.6,31.0],[84.0,73.2],
];
const west=[ // 1548088180
  [-87.6,-5.0],[-69.7,-5.1],[-69.7,-14.0],[-70.2,-43.7],[-88.3,-43.4],
];
const canopy=[ // 1548088181
  [-38.3,-44.2],[-52.3,-44.0],[-52.4,-58.4],[-45.3,-58.5],[-38.2,-58.6],
];
const podium=[ // 1548088182
  [-88.3,-43.4],[-70.2,-43.7],[-52.3,-44.0],[-38.3,-44.2],[-35.8,-44.3],[-26.8,-44.4],
  [-10.3,-44.7],[-1.1,-44.9],[7.2,-45.0],[7.6,-16.8],[8.5,38.7],[-4.8,39.0],
  [-4.9,34.3],[-87.0,35.8],[-87.6,0.6],[-87.6,-5.0],
];
const garage=[ // 1548088183
  [-87.0,35.8],[-4.9,34.3],[-4.8,39.0],[-3.9,75.4],[-81.8,76.2],[-94.6,74.1],
  [-99.8,63.1],[-99.9,54.4],[-98.9,35.5],
];
const store=[ // 1548088184
  [18.5,-74.0],[57.3,-74.4],[82.8,-74.6],[83.4,3.1],[83.5,17.8],[83.6,31.0],
  [84.0,73.2],[73.5,73.5],[-3.9,75.4],[-4.8,39.0],[8.5,38.7],[7.6,-16.8],
  [7.2,-45.0],[-1.1,-44.9],[-1.2,-73.8],
];
const hotel=[ // 1548088185
  [7.2,-45.0],[7.6,-16.8],[-26.8,-16.1],[-27.0,-23.1],[-36.0,-23.0],[-35.8,-14.6],
  [-69.7,-14.0],[-70.2,-43.7],[-35.8,-44.3],[-35.7,-38.0],[-26.7,-38.2],[-26.8,-44.4],
];

const pearl=0xe5ddd2,plinth=0xb9afa0,copper=0x9e7e56,bronze=0x695442;
const teal=0x20616a,rim=0x263941,metal=0x879da2,slate=0x465461,dust=0xc3b9a7;
const cool=[173,203,227],warm=[244,188,121];
function paint(x,y){
  if(y>=192&&y<288){
    // A double room, two panes, one curtain. Service and restaurant floors
    // are separate from this part of the texture.
    const j=x>>4,i=(y-192)/6|0;
    const t=x%16,v=y%6,corner=t===0||t===8||v===0;
    const n=(i*67+j*47+i*j*113+31)%127;
    const active=n%13<5,closed=(i*23+j*17)%7===0;
    const dark=v===5,curtain=closed||t<2+n%5||t>13;
    const tone=[38,97,113];
    const bias=(n%26)-12+(curtain?(closed?32:12):0)+(4-v)*4;
    const wall=corner?[33,54,61]:dark?[36,65,68]:tone.map(q=>q+bias);
    const light=n%5===0?cool:warm;
    const scale=active ? (curtain ? .35 : 1)*(v===1 ? .64 : .9) : .033;
    return [wall,corner||dark?[2,4,6]:light.map(q=>q*scale)];
  }
  if(y>=352){
    // A cool white outline, three blue to green shades on the lantern,
    // a dark lift shaft and two tapering beams of reflected light.
    const v=Math.min(1,(y-352)/25);
    if(x<16)return [[207,220,232],[168,196,255]];
    if(x<64)return [[136,169,188],[[112,174,255],[90,119,238],[92,202,209]][(x>>4)-1]];
    if(x<128){
      const mullion=x%8<1||y%4===0;
      return mullion ? [[28,60,68],[3,6,16]] : [[57,103,118],[9,18,38]];
    }
    const beam=Math.exp(-(((x-192)/Math.max(1,44-33*v))**2))*v*v;
    const tint=x%32<2||y%5===0 ? -9 : 0;
    return [[212+tint,207+tint,199+tint],[26+155*beam,22+128*beam,29+90*beam]];
  }
  const [day,glow]=shopCladding(x,y);
  if(y<96)return [day.map((q,i)=>q+[4,16,30][i]),glow.map(q=>q*.54)];
  return [day,glow];
}
const kit=retailShell({x,z,paint,trim:[241,220,172]});
const {b,box,beam,quad,hit,flat,face,panel,block,gate,farBox,write,lamp,litQuad}=kit;
const rod=(a,d,y,h,r,hex,n=12)=>addPolyFrustum(b,{cx:a,cz:d,y0:y,y1:h,r0:r,r1:r,sides:n,hex});
const lobby=2.87,deck=18.6,rooms=36.38,crown=159.42,carRoof=20.72;
function shaft(){
  hit(hotel,deck,crown);
  flat(hotel,crown,slate);
  edges(b,hotel,(i,len,p,band)=>{
    const broad=[1,5,7,11].includes(i);
    const end=i===0||i===6;
    panel(p,0,1,deck,crown,0,0,len);
    if(end){
      // Short elevations have few windows, with a deep service slit.
      for(const a of [.045,.861]){
        panel(p,a,a+.094,deck,crown,.076,3,len*.094);
        for(let k=0;k<32;k++){
          const y=rooms+3.845*k;
          band(a,a+.094,y,y+.25,.09,metal);
          if((k+i)%6===0)lamp(band,a+.007,a+.081,y+.5,y+2.67,.12,'glass');
        }
      }
      for(let k=0;k<6;k++)band(.17+.13*k,.176+.13*k,deck,crown,.084,plinth);
    }
    if(!broad&&!end){
      if(i===3||i===9){
        // The continuous stone spine is jointed rather than a blank strip.
        for(let j=0;j<48;j++){
          const y=deck+j*2.93;
          band(0,1,y,y+.058,.035,plinth);
        }
      }
      if(i===3||i===9)for(let k=1;k<5;k++){
        const u=k/5;
        band(u-.005,u+.005,deck,crown,.055,plinth);
      }
      return;
    }
    if(broad){
      panel(p,0,1,deck,25.21,.038,1,len);
      panel(p,0,1,25.21,rooms,.038,3,len);
      for(let k=0;k<4;k++)band(0,1,25.21+2.65*k,25.34+2.65*k,.115,copper);
      for(let j=0;j<8;j++){
        const a=j/8,r=(j+1)/8;
        for(let h=0;h<2;h++){
          const y=rooms+(crown-rooms)*h/2,high=y+(crown-rooms)/2;
          const pane=(j+5*i+7*h)%16;
          face([p(a,y,.051),p(a,high,.051),p(r,high,.051),p(r,y,.051)],16*pane,192,16,96);
        }
      }
      for(let k=0;k<=8;k++){
        const u=k/8,r=.46/len,left=Math.max(0,u-r),right=Math.min(1,u+r);
        const depth=k===0||k===8 ? .51 : .69;
        band(left,right,deck,crown,depth,pearl);
        for(const t of [left,right]){
          quad(p(t,deck),p(t,crown),p(t,crown,depth),p(t,deck,depth),plinth);
          beam(p(t,deck,depth),p(t,crown,depth),.06,pearl);
        }
        if(k>0&&k<8){
          band(u-.0019,u+.0019,deck,crown,depth+.031,copper);
          lamp(band,u-.0021,u+.0021,crown-6.2,crown-.48,depth+.052,'shop');
        }
      }
      for(let j=0;j<8;j++){
        const u=(j+.5)/8;
        beam(p(u,deck,.099),p(u,crown,.099),.048,rim);
      }
      for(let j=0;j<=32;j++){
        const y=rooms+(crown-rooms)*j/32;
        band(0,1,y,y+.104,.148,rim);
      }
    }
    band(0,1,crown-.08,crown+.17,.81,pearl);
    lamp(band,0,1,crown-.29,crown-.08,.83,'trim');
    quad(p(0,crown),p(0,crown,.86),p(1,crown,.86),p(1,crown),dust);
    quad(p(0,crown-.3),p(1,crown-.3),p(1,crown-.3,.85),p(0,crown-.3,.85),bronze);
  });
  // Two banquet floors behind a recessed crown with paired mullions.
  for(const [a,d] of [[-53.06,-29.12],[-9.72,-30.67]]){
    const path=[[a-13.6,d-13.42],[a+13.6,d-13.42],[a+15.04,d-10.8],[a+15.04,d+9.9],
      [a+12.91,d+12.83],[a-12.91,d+12.83],[a-15.04,d+9.9],[a-15.04,d-10.8]];
    block(path,crown,169.74,rim,3);
    edges(b,path,(i,len,p,band)=>{
      if(len>7){
        const n=len>22?4:3;
        for(let j=0;j<n;j++){
          panel(p,(j+.092)/n,(j+.908)/n,160.38,168.61,.138,1,.816*len/n);
          for(const u of [j/n,(j+1)/n]){
            band(u-.007,u+.007,159.55,169.5,.25,dust);
          }
          for(const u of [(j+.087)/n,(j+.913)/n]){
            beam(p(u,159.55,.29),p(u,169.17,.29),.205,pearl);
            lamp(band,u-.002,u+.002,159.72,169.03,.52,'lobby');
          }
        }
        band(0,1,164.23,164.54,.173,rim);
      }else band(0,1,crown,169.74,.065,plinth);
      band(0,1,169.11,169.87,.16,pearl);
      lamp(band,0,1,169.46,169.68,.189,'trim');
    });
    const pent=[[a-9.3,d-8.5],[a+9.3,d-8.5],[a+9.3,d+8.5],[a-9.3,d+8.5]];
    block(pent,169.74,172.2,metal,3);
    for(const v of [a-6,a,a+6])for(const q of [d-5,d+4]){
      rod(v,q,172.19,172.63,2.17,metal);
      rod(v,q,172.62,172.69,1.8,rim);
      rod(v,q,172.69,172.73,.38,metal);
      for(let j=0;j<6;j++){
        const angle=j*Math.PI/3;
        beam([v,172.7,q],[v+1.66*Math.cos(angle),172.7,q+1.66*Math.sin(angle)],.087,plinth);
      }
    }
    for(const u of [a-8.24,a+8.24]){
      box(u-.125,u+.125,172.1,172.8,d-.1,d+.1,bronze);
      litQuad([u-.125,172.44,d-.12],[u-.125,172.8,d-.12],[u+.125,172.8,d-.12],[u+.125,172.44,d-.12],'red');
    }
    farBox(a,d,deck,34.32,crown-deck,28.97,teal,2);
    farBox(a,d,crown,28.6,top-crown,23.25,rim);
  }
  block([[-36,-38.1],[-26.68,-38.1],[-26.68,-23.1],[-36,-23.1]],crown,167.58,plinth);
  farBox(-31.3,-30.7,deck,9.12,167.58-deck,15,pearl);
}

function lobbyRoof(){
  // The driveway follows Gaya-daero beneath a barrel canopy. Only the four
  // stone piers reach the ground outside the lobby, two on each side.
  const low=lobby+5.31,high=low+3.02;
  hit(canopy,low,high);
  for(const a of [-51.66,-38.93]){
    for(const d of [-56.6,-47.4]){
      rod(a,d,-2,low+.3,.49,pearl);
      rod(a,d,2.21,lobby+.33,.68,bronze);
      rod(a,d,low-.89,low,.62,copper);
      hit([[a-.49,d-.49],[a+.49,d-.49],[a+.49,d+.49],[a-.49,d+.49]],-2,low);
    }
    box(a-.38,a+.38,low-.04,low+.45,-58.5,-43.8,copper);
  }
  const point=(t,d,dy=0)=>[-45.31-7.08*Math.cos(Math.PI*t),low+.42+2.6*Math.sin(Math.PI*t)+dy,d];
  for(let j=0;j<18;j++){
    const l=j/18,r=(j+1)/18;
    const at=point;
    quad(at(l,-58.53),at(l,-43.74),at(r,-43.74),at(r,-58.53),j%2?metal:dust);
    quad(at(l,-58.53,-.36),at(r,-58.53,-.36),at(r,-43.74,-.36),at(l,-43.74,-.36),bronze);
    for(let i=0;i<5;i++){
      const d=-58.54+i*3.6;
      beam(at(l,d,.02),at(r,d,.02),.126,copper);
      if(j%3===0)litQuad(at(l,d+.62,-.383),at(l,d+1.23,-.383),at(l+.017,d+1.23,-.383),at(l+.017,d+.62,-.383));
    }
    quad(at(l,-58.58),at(r,-58.58),at(r,-58.58,-.38),at(l,-58.58,-.38),pearl);
    litQuad(at(l,-58.6,-.14),at(r,-58.6,-.14),at(r,-58.6,-.27),at(l,-58.6,-.27));
  }
  for(const a of [-65,-25]){
    const soil=a<-30?4.22:2.62;
    box(a-4,a+4,-2,soil,-47.11,-44.56,plinth);
    hit([[a-4,-47.11],[a+4,-47.11],[a+4,-44.56],[a-4,-44.56]],-2,soil+.46);
    box(a-3.84,a+3.84,soil-.02,soil+.46,-46.97,-44.68,0x526747);
    for(const d of [a-2,a+2]){
      rod(d,-46,soil,soil+2.65,.17,bronze,7);
      addPolyFrustum(b,{cx:d,cz:-46,y0:soil+1.6,y1:soil+3.1,r0:1.4,r1:1.81,sides:8,hex:0x537047});
      addPolyFrustum(b,{cx:d,cz:-46,y0:soil+3.1,y1:soil+4.1,r0:1.81,r1:.82,sides:8,hex:0x647e52});
    }
  }
}
function hotelBase(){
  flat(podium,deck,dust);
  hit(podium,-7,deck);
  edges(b,podium,(i,len,p,band)=>{
    if(i===6)panel(p,0,1,12.16,deck,0,0,len);
    if(i>=6&&i<=12)return;
    const y=i<6?3.88-.49*i:3.79;
    band(0,1,-7,y+.23,0,slate);
    panel(p,0,1,y,deck,0,0,len);
    if(i===2){
      panel(p,0,1,y+.1,y+4.89,.064,1,len);
      for(let j=0;j<8;j++){
        const u=j/8,v=u+.125;
        if(j>1&&j<6)lamp(band,u,v,lobby,lobby+3.57,.13,j===3||j===4?'lobby':'shop');
        beam(p(u,lobby,.19),p(u,lobby+4.91,.19),.12,copper);
      }
      beam(p(0,lobby+3.61,.18),p(1,lobby+3.61,.18),.119,rim);
      for(const u of [.24,.76]){
        beam(p(u,lobby,.237),p(u,lobby+4.88,.237),.168,bronze);
      }
      for(const u of [.486,.514])beam(p(u,lobby+1,.31),p(u,lobby+1.74,.31),.041,bronze);
    }else if(len>7){
      panel(p,.056,.944,y,8.31,.054,1,len*.888);
      if(i===13)gate(p,band,len,.55,y,.123);
    }
    for(let j=0;j<Math.round(len/4);j++){
      const n=Math.round(len/4),u=(j+.5)/n;
      for(const h of [10.5,14.71]){
        band(u-.26/n,u+.26/n,h,h+1.96,.129,bronze);
        lamp(band,u-.224/n,u+.224/n,h+.17,h+1.76,.16,j%3?'steel':'shop');
      }
    }
    band(0,1,8.17,8.75,.21,plinth);
    band(0,1,17.82,deck,.17,pearl);
    lamp(band,0,1,17.93,18.11,.205,'trim');
  });
  block(west,deck,24.45,metal,0);
  // Glass side roof. Fit within the width of the western annex.
  for(let j=0;j<12;j++){
    const at=(k,v)=>[-78.7+8.05*Math.cos(k*Math.PI/12),24.45+3.78*Math.sin(k*Math.PI/12),v];
    quad(at(j,-42.79),at(j+1,-42.79),at(j+1,-17.7),at(j,-17.7),teal);
    for(const v of [-42.81,-37.8,-32.8,-27.8,-22.8,-17.7]){
      beam(at(j,v),at(j+1,v),.143,metal);
    }
    for(const v of [-42.79,-17.7])b.pushTri(0,[-78.7,24.45,v],at(j,v),at(j+1,v),0x4b8284);
  }
  lobbyRoof();
  farBox(-39,-4,-7,95,deck+7,79,dust);
}
function parking(){
  const h=carRoof;
  hit(garage,-7,h);
  flat(garage,h,slate);
  edges(b,garage,(i,len,p,band)=>{
    // The upper fascia projects above the adjoining hotel base. The
    // short return at the northwest corner is open to the street.
    if(i<2){
      band(0,1,deck,h,0,plinth);
      band(0,1,h-.24,h,.08,pearl);
      return;
    }
    if(i===2)return;
    const n=Math.max(1,Math.round(len/6.6)),ramp=i===3;
    band(0,1,-7,h,0,shadow);
    for(let j=0;j<5;j++){
      const y=h-(j+1)*3.91;
      band(0,1,y+2.42,y+3.91,.08,plinth);
      band(0,1,y+.54,y+.76,.085,metal);
      for(let k=0;k<n;k++){
        const l=k/n;
        band(l,l+.104/n,y,y+3.21,.14,dust);
        if((j+k)%3){
          lamp(band,l+.26/n,l+.78/n,y+1.87,y+2.04,.06,'glass');
          lamp(band,l+.29/n,l+.75/n,y+2.04,y+2.13,.06,'trim');
        }
      }
    }
    if(ramp){
      band(.09,.31,-2.7,4.12,.18,rim);
      lamp(band,.09,.31,4.12,4.36,.19,'lobby');
      band(.195,.206,-2.7,4.12,.24,plinth);
    }
    band(0,1,h-.31,h+.04,.134,pearl);
    beam(p(0,h+.57),p(1,h+.57),.092,metal);
    for(let j=0;j<n;j++)beam(p(j/n,h),p(j/n,h+.59),.078,metal);
  });
  for(const a of [-87,-43,-9]){
    for(const d of [43,68]){
      rod(a,d,h,h+3.44,.094,metal,6);
      box(a-.53,a+.52,h+3.44,h+3.58,d-.48,d+.47,dust);
      litQuad([a-.46,h+3.42,d-.42],[a+.46,h+3.42,d-.42],[a+.46,h+3.42,d+.42],[a-.46,h+3.42,d+.42]);
    }
  }
  for(let j=0;j<22;j++){
    const a=-86.3+j*3.41;
    for(const d of [40,53,66]){
      box(a,a+.124,h,h+.041,d,d+5.2,pearl);
      box(a,a+3.4,h,h+.04,d+5.22,d+5.33,pearl);
    }
  }
  block([[-97,41],[-89,41],[-89,58],[-97,58]],h,h+4.69,dust,3);
  farBox(-51,55,-7,91,h+7,39,plinth,2);
}

// Cool edge lighting and two barrel canopies on the Gaya-daero side.
// The holiday display in the reference photograph is temporary.
function awnings(){
  for(const a of [19.5,56.32]){
    const y=a<30 ? .32 : -1.26;
    const point=(k,t,w=0)=>[a+k,y+5.8+1.97*Math.sin(t*Math.PI)+w,-73.45-.0106*(a+k)-5.79*t];
    const tint=(points,u)=>face(points,u,352,8,12);
    const length=9.2;
    const corners=[[-length,0],[length,0],[length,1],[-length,1]];
    hit(corners.map(([k,t])=>[a+k,point(k,t)[2]]),y+5.53,y+7.97);
    for(let i=0;i<10;i++){
      const l=i/10,r=l+.1;
      quad(point(-length,l),point(-length,r),point(length,r),point(length,l),0x537889);
      quad(point(-length,l,-.19),point(length,l,-.19),point(length,r,-.19),point(-length,r,-.19),rim);
      for(let j=-4;j<=4;j++){
        const d=length*j/4;
        beam(point(d,l,.027),point(d,r,.027),.091,metal);
        if(j%2===0)tint([point(d-.082,l,-.221),point(d-.082,r,-.221),
          point(d+.082,r,-.221),point(d+.082,l,-.221)],18);
      }
      for(const d of [-length,length]){
        tint([point(d,l,-.23),point(d,r,-.23),point(d,r,.088),point(d,l,.088)],32);
      }
    }
    for(const sign of [-1,1]){
      const k=sign*7;
      beam(point(k,.95,-.08),point(k,0,3.61),.138,metal);
      const [x,,z]=point(k,1);
      box(x-.123,x+.123,-3,y+5.82,z-.093,z+.14,metal);
      hit([[x-.14,z-.12],[x+.14,z-.12],[x+.14,z+.14],[x-.14,z+.14]],-3,y+5.82);
    }
    tint([point(-length,1,-.21),point(-length,1,.11),point(length,1,.11),point(length,1,-.21)],18);
    beam(point(-length,1,.15),point(length,1,.15),.133,pearl);
    for(const t of [.34,.68])beam(point(-length,t),point(length,t),.078,metal);
  }
}

// The public approach faces Gaya-daero. The stone shop front has a metal
// cornice and a glazed vertical bay capped by a round steel cage.
function shopping(){
  const h=54.69;
  hit(store,-7,h);
  flat(store,h,metal);
  edges(b,store,(i,len,p,band)=>{
    const back=i>=8&&i<13;
    const y=[-.45,-1.81,-3.26,-4.2,-4.2,-4.79,-4.9,-2.75,1,0,1.3,1.3,.75,1,1][i];
    const ground=Math.max(-7,y-1.3);
    band(0,1,-7,y+.19,-.07,slate);
    // Leave the shared faces of the garage, hotel, lift and arcade to
    // their lower volumes. The hotel's east wall continues above 3F.
    if(i===3||i===11)return;
    const bottom=i===8 ? carRoof : back ? deck : i===13 ? 12.16 : i===5||i===6 ? 7.18 : ground;
    panel(p,0,1,bottom,h,0,0,len);
    if(!back){
      const front=i===0||i===1||i===14||i===2;
      if(bottom<y+7.88)panel(p,0,1,bottom,y+7.88,.052,1,len);
      if(i===7||i===2)gate(p,band,len,i===2 ? .71 : .5,y,.09);
      if(i===0)for(const [c,y] of [[.037,.26],[.952,-1.23]]){
        const t=j=>c+j/len;
        const door=(j,y1)=>p(t(j),y+y1,.26);
        for(let j=-3;j<3;j++){
          lamp(band,t(1.49*j),t(1.49*(j+1)),y-.15,y+4.71,.2,j===-1||j===0 ? 'lobby' : 'glass');
          beam(door(j*1.49,0),door(j*1.49,4.75),.1,bronze);
        }
        for(const h of [3.42,4.72])beam(door(-4.47,h),door(4.47,h),.14,metal);
        for(const k of [-1,1]){
          beam(door(k*4.47,0),door(k*4.47,4.74),.19,copper);
          beam(p(t(k*.14),y+.96,.36),p(t(k*.14),y+1.67,.36),.061,rim);
        }
      }
      for(const z of [8.64,41.85,43.2]){
        band(0,1,z,z+.37,.115,copper);
        lamp(band,0,1,z+.28,z+.397,.148,front?'lobby':'shop');
      }
      band(0,1,43.53,h-.44,.065,dust);
      for(const H of [43.67,h-.48]){
        face([p(0,H,.18),p(0,H+.23,.18),p(1,H+.23,.18),p(1,H,.18)],2,352,11,13);
      }
      if(front){
        const n=Math.max(1,Math.round(len/12));
        for(let j=0;j<n;j++){
          const l=j/n,r=l+1.42/len;
          panel(p,l,r,8.87,41.89,.79,0,1.42);
          for(const u of [l,r]){
            quad(p(u,8.87),p(u,41.89),p(u,41.89,.78),p(u,8.87,.78),plinth);
            lamp(band,u,u+.091/len,9,41.65,.816,'shop');
          }
          const a=l+2.1/len,v=(j+1)/n-.79/len;
          const G=(u,h)=>p(u,h,.124);
          face([G(a,13),G(a,37.74),G(v,37.74),G(v,13)],133,353,118,24);
          for(const h of [9.82,37.74]){
            panel(p,a,v,h,h+2.26,.134,3,(v-a)*len);
            for(let m=1;m<5;m++){
              const t=a+(v-a)*m/5;
              band(t,t+.28/len,h,h+2.31,.169,pearl);
            }
          }
        }
      }else if(i<8){
        for(const k of [18.8,31.2])panel(p,.11,.89,k,k+3.61,.089,3,len*.78);
      }
    }else{
      for(let j=0;j<3;j++){
        const y=24+j*9;
        panel(p,.05,.95,y,y+6.84,.08,3,len*.9);
        for(let k=0;k<6;k++)band(.05,.95,y+k+1,y+k+1.2,.119,metal);
      }
    }
  });
  edges(b,store,(i,len,p,band)=>{
    if(i!==0)return;
    const t=a=>.5+a/len;
    const glass=(u,h)=>p(t(u),h,1.07);
    face([glass(-8.6,6.22),glass(-8.6,45.07),glass(8.6,45.07),glass(8.6,6.22)],64,352,64,32);
    for(let j=-4;j<=4;j++){
      const u=t(j*2.05);
      beam(p(u,6.26,1.21),p(u,45.8,1.21),.221,metal);
    }
    // Two glass lifts seen between the stanchions, at different levels.
    for(const [a,y] of [[-3.13,27.15],[3.13,12.64]]){
      const u=t(a-1.56),v=t(a+1.56);
      for(const k of [u,v]){
        beam(p(k,6.2,1.35),p(k,41.1,1.35),.143,rim);
        quad(p(k,y,1.35),p(k,y+5.74,1.35),p(k,y+5.74,1.88),p(k,y,1.88),metal);
      }
      band(u,v,y,y+5.74,1.9,rim);
      lamp(band,u+.008,v-.008,y+.58,y+5.07,1.93,'steel');
      for(const h of [y+.4,y+5.23]){
        face([p(u,h,1.95),p(u,h+.19,1.95),p(v,h+.19,1.95),p(v,h,1.95)],3,352,9,13);
      }
      beam(p(t(a),y+.39,1.97),p(t(a),y+5.13,1.97),.088,metal);
    }
    for(const a of [-8.74,8.74]){
      const u=t(a);
      quad(p(u,6.21),p(u,45.1),p(u,45.1,1.12),p(u,6.21,1.12),bronze);
    }
    const P=(j,y,r=6.04)=>p(t(r*Math.cos(j*Math.PI/14)),y,.51+r*.67*Math.sin(j*Math.PI/14));
    for(let j=0;j<14;j++){
      for(const y of [41.26,43.34,56.29,58.72])beam(P(j,y),P(j+1,y),.243,metal);
      beam(P(j,41.26),P(j,58.7),.137,rim);
      for(let k=0;k<3;k++){
        const a=42.2+k*4.68,h=a+4.65;
        face([P(j,a,6.25),P(j,h,6.25),P(j+.14,h,6.25),P(j+.14,a,6.25)],18+16*((j+k)%3),352,9,14);
      }
      quad(P(j,41.32,5.87),P(j,56.05,5.87),P(j+1,56.05,5.87),P(j+1,41.32,5.87),metal);
    }
  });
  block(lift,-7,h,metal,1);
  edges(b,lift,(i,len,p,band)=>{
    if(i===3)return;
    for(let j=0;j<11;j++)band(0,1,5*j,5*j+.39,.16,rim);
    const n=Math.round(len/1.77);
    for(let k=0;k<n;k++)beam(p(k/n,-4,.18),p(k/n,54.66,.18),.132,metal);
  });
  block(passage,-7,12.16,plinth,0);
  block(arcade,-7,7.18,plinth,1);
  edges(b,arcade,(i,len,p,band)=>{
    if(i>0&&i<5){
      for(let j=0;j<=Math.floor(len/2.5);j++)beam(p(j*2.5/len,-5,.21),p(j*2.5/len,7.25,.21),.12,metal);
      for(let j=0;j<2;j++)band(0,1,5*j-.83,5*j-.29,.19,rim);
      if(i===2)gate(p,band,len,.49,-5.21,.24);
      lamp(band,0,1,6.44,6.71,.21,'trim');
    }
  });
  // Service courts sit behind the street parapet.
  block([[18,-60],[68,-60],[68,-23],[18,-23]],h,58.83,slate,3);
  for(let j=0;j<5;j++){
    const a=15+j*12;
    box(a,a+8,h,h+2.51,-12,41,dust);
    for(let k=0;k<6;k++){
      const v=-7+k*8.45;
      rod(a+4,v,h+2.48,h+2.82,3,metal,10);
      rod(a+4,v,h+2.8,h+2.98,2.38,rim,10);
      if(k%2===0)beam([a+2,h+2.99,v],[a+6,h+2.99,v],.18,slate);
    }
  }
  farBox(43,0,-7,82,61.69,147,pearl);
  farBox(42,-41,h,50,58.83-h,37,metal);
  farBox(89.4,52,-7,12,14.18,42,teal,2);
}
// Outdoor pool on the lower wing. The hotel lists a pool on 7F. Deck
// dimensions, lane markings, cabanas and equipment are estimates.
function recreation(){
  const y=32.29;
  const floor=[[-78,-3],[-17,-3],[-17,31],[-78,31]];
  block(floor,deck,y,0x947962,1);
  edges(b,floor,(i,len,p,band)=>{
    band(0,1,y-.8,y+.25,.19,pearl);
    const n=Math.round(len/2.65);
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      band(l,r,y+.25,y+1.49,.13,0x73949a);
      beam(p(l,deck,.11),p(l,y+1.53,.11),.122,bronze);
    }
    beam(p(0,y+1.53,.15),p(1,y+1.53,.15),.073,metal);
    lamp(band,0,1,y-.48,y-.26,.21,'shop');
  });
  const rimY=y+.27;
  box(-63,-34,y,rimY,6,20,pearl);
  // Shallow depth cues and glints on top of the opaque water surface.
  box(-62.36,-34.64,rimY,rimY+.06,6.6,19.4,0x218da7);
  for(let i=0;i<5;i++){
    const d=7.79+2.59*i;
    box(-61,-36,rimY+.06,rimY+.088,d,d+.165,teal);
    for(const a of [-61,-36]){
      box(a-.08,a+.08,rimY+.07,rimY+.09,d-.5,d+.5,teal);
      litQuad([a-.41,rimY+.12,d+.38],[a-.41,rimY+.12,d-.36],
        [a+.38,rimY+.12,d-.36],[a+.38,rimY+.12,d+.38],'glass');
    }
    for(let k=0;k<4;k++){
      const a=-58+k*6.14+Math.sin(i*37+k*23)*2.87;
      const v=d+.69*Math.sin(i*78+k*33),h=rimY+.102;
      litQuad([a,h,v],[a+.88,h,v+.06],[a+.99,h,v-.035],[a+.41,h,v-.11],'steel');
    }
  }
  for(const a of [-73,-65,-56,-42,-32]){
    for(const z of [1.49,24.1]){
      for(const x of [a,a+2]){
        box(x,x+1.36,y+.18,y+.49,z,z+2.98,pearl);
        box(x+.14,x+1.27,y+.49,y+.78,z+.04,z+.85,plinth);
      }
    }
    if(a===-32||a===-73)continue;
    const u=a+3.67,d=24.1;
    rod(u,d,y,y+3.12,.076,metal,6);
    addPolyFrustum(b,{cx:u,cz:d,y0:y+2.64,y1:y+3.17,r0:2.04,r1:.21,sides:10,hex:0xe8dfbe});
  }
  for(const d of [2,10,18]){
    for(const a of [-28,-21])for(const v of [d,d+6.4])box(a,a+.14,y,y+3.3,v,v+.14,bronze);
    box(-28.42,-20.35,y+3.22,y+3.41,d-.18,d+6.65,dust);
    for(const a of [-27,-22])litQuad([a,y+3.2,d],[a,y+3.2,d+6.41],[a+.18,y+3.2,d+6.41],[a+.18,y+3.2,d]);
  }
  farBox(-47.5,14,deck,61,y-deck,34,bronze,2);
}

shaft();
hotelBase();
recreation();
parking();
shopping();
awnings();
await write({id,top,gu:'부산 부산진구',plan:outline,dem:51.99,radius:135,treeRadius:48,
  name:'롯데호텔 부산과 롯데백화점 부산본점',title:'Lotte Hotel Busan and Lotte Department Store Busan Main Branch',
  notes:'Original geometry from scripts/gen-busan-seomyeon-hotel.mjs. OpenStreetMap contributors (ODbL). Lower floors, facade and night lights are estimates. See audit/regional-landmarks/busan-seomyeon-hotel.md.'});
