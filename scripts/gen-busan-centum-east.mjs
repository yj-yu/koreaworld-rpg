// The department store at the east end of Centum City, in local metres.
// OpenStreetMap contributors (ODbL), way 421026815. The frontage faces
// Centumnam-daero. Keep the service alley to the west clear at every level.
import {edges} from './lib/residential-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';

const id='busan-centum-east',x=189977,z=265926,axis=Math.atan2(-61.4,93.6);
const plan=[
  [39.9,-60.1],[39.9,51.9],[-2.2,53.7],[-13,50.7],[-12.9,43.1],
  [-24.3,43.8],[-23.7,-39],[-21,-43.2],[9.7,-44.9],[9.6,-59.6],
];
const plinth=0xaea697,pearl=0xefe8d7,steel=0x839aa4,glass=0x426e79,rim=0x263b46;
const tile=0x47515b,bronze=0xb6976c,dark=0x272d38,wood=0xa88562;
function coat(x,y){
  if(y<96){
    const u=x>>4,v=y>>3;
    const seam=x%16===0||y%8===0;
    const q=(u*7+v*47)%11-5+(seam?-16:0);
    const light=18+35*(y/96)**2+14*(1-y/96)**6;
    return [[191+q,201+q,198+q],[light*.94,light,light*1.19]];
  }
  if(y>=352){
    // A deep red gradient below the brass detail on the display. Leave
    // several edge texels in the same colour for the more distant views.
    const u=(x-128)/106,v=(y-368)/12;
    const f=.32*Math.cos(5.1*u+1.88*v)+.58*v;
    const q=[135-40*f,52-12*f,48+8*f];
    return [q,q.map(c=>c*.72)];
  }
  if(y>=288)return shopCladding(x,y);
  if(y<192){
    const [day,night]=shopCladding(x,y),u=x%16,v=y%16;
    const gain=y<112 ? .48 : (x>>4)%5===2 ? .75 : .91;
    const edge=u===2||v===8;
    return [day.map(c=>c+(edge?21:0)),night.map(c=>c*gain*(edge ? .62 : 1))];
  }
  const u=x>>4,v=(y-192)>>3,r=(y-192)/96;
  const line=x%16===0||(y-192)%8===0;
  const shade=Math.sin(x*.044+v*.071)*9+(u*41+v*23)%9-5+(1-r)*29;
  const open=(13*u+41*v+u*v*17)%43<8;
  const tint=[26,76,94].map(c=>c+shade+(x%16<2?-11:0));
  const gain=.22+.048*(u%2)+.17*(1-r)+.46*r**9;
  const light=(open?[126,166,171]:[39,83,133]).map(q=>q*gain);
  return line ? [[28,43,50],[2,8,14]] : [tint,light];
}
const kit=retailShell({x,z,axis,paint:coat,trim:[238,213,175]});
const {b,box,beam,quad,hit,flat,face,panel,block,gate,planter,farBox,write,lamp,litQuad}=kit;
const post=(a,d,y,h,r,hex,n=12)=>addPolyFrustum(b,{cx:a,cz:d,y0:y,y1:h,r0:r,r1:r,sides:n,hex});

function entrance(p,band,L,centre,y,depth){
  gate(p,band,L,centre,y,depth);
  // Plates under the tie rods reach the actual glass behind the frame.
  for(const k of [-1,1]){
    const u=centre+k*.86*Math.min(6.4,L*.415)/L;
    beam(p(u,y+7.4,.03),p(u,y+7.4,depth+.055),.29,steel);
  }
}

function hall(){
  // The shop windows sit behind the bowed curtain wall. The top of the
  // entrance remains overhead on the pavement side of the lower collision.
  const base=plan.map(([a,d],k)=>[a,k===1 ? 46.7 : k===2 ? 47.41 : k===3 ? 46.93 : d]);
  hit(base,-7,46.8);
  flat(base,46.8,tile);
  edges(b,base,(i,L,p,band)=>{
    const y=[1.73,-2.13,-2.31,-2.42,-2.48,-2.31,.68,1.16,2.93,3.61][i];
    const front=i>=1&&i<=4;
    panel(p,0,1,-7,46.8,0,0,L);
    if(i===0||i===5||front){
      panel(p,0,1,y-1,front?12.4:10.35,.064,1,L);
      const n=Math.max(2,Math.round(L/1.91));
      for(let j=0;j<=n;j++){
        const u=j/n,h=front?12.45:10.5;
        beam(p(u,y-1,.16),p(u,h,.16),.11,rim);
        if(j%5===0)band(u-.27/L,u+.27/L,y-1,h,.25,pearl);
      }
      for(let j=0;j<2;j++){
        const h=(front?4.9:5.88)+j*4.21;
        band(0,1,h,h+.28,.21,rim);
      }
      lamp(band,0,1,9.54,9.66,.24,'shop');
    }
    if(front){
      if(i===1){
        entrance(p,band,L,.375,.18,.32);
        entrance(p,band,L,.74,-1.09,.32);
      }
      return;
    }
    if(i===0)entrance(p,band,L,.781,2.11,.32);
    if(i===5)entrance(p,band,L,.384,-1.04,.32);
    const n=Math.max(1,Math.round(L/12.5));
    for(let k=0;k<n;k++){
      const u=k/n,v=(k+1)/n,w=v-u;
      const strip=i===0&&k>=2 ? 2 : i===5&&k<2 ? 2 : 0;
      panel(p,u+.022*w,v-.022*w,10.3,44.74,.18,strip,L*.956*w);
      if(strip===2){
        for(let j=1;j<7;j++){
          const t=u+w*j/7;
          beam(p(t,10.29,.3),p(t,44.71,.3),.124,steel);
        }
        for(let j=0;j<12;j++){
          const h=10.35+2.85*j;
          band(u,v,h,h+.21,.29,rim);
        }
      }else if(L>10){
        for(const h of [16.86,25.14,35.31]){
          panel(p,u+.11*w,v-.11*w,h,h+3.63,.28,3,L*.78*w);
          for(let j=0;j<7;j++)band(u+.1*w,v-.1*w,h+.11+.52*j,h+.22+.52*j,.32,steel);
        }
      }
      const t=u+.034*w;
      band(u,t,10.28,46.36,.93,pearl);
      for(const e of [u,t])quad(p(e,10.28),p(e,46.36),p(e,46.36,.94),p(e,10.28,.94),plinth);
      if(strip===2)lamp(band,u,t,10.33,10.63,.97,'trim');
    }
    if(i===7||i===9){
      const u=i===7 ? .27 : .53;
      band(u-.183,u+.183,y-1,y+5.4,.23,rim);
      for(let k=0;k<15;k++)band(u-.18,u+.18,y+k*.311,y+.16+k*.311,.28,tile);
      lamp(band,u-.184,u+.184,y+5.41,y+5.63,.27,'lobby');
    }
    for(const h of [10.28,44.63,46.41]){
      band(0,1,h,h+.39,.99,pearl);
      quad(p(0,h+.39),p(0,h+.39,1),p(1,h+.39,1),p(1,h+.39),steel);
    }
    lamp(band,0,1,44.55,44.69,1.01,'glass');
  });
  farBox(8,.8,-7,62.8,53.8,89.4,glass,2);
  farBox(24.8,-51.3,-7,29.8,53.8,15.68,plinth);
}

// A bowed wall faces the station. The clear glass above and the ribbed
// translucent spandrel below have different backlighting after sundown.
function bow(){
  const n=24;
  const at=(t,h,r=0)=>{
    const a=.744*(1-2*t);
    return [10.3+(39.31+r)*Math.sin(a),h,16.78+(39.31+r)*Math.cos(a)];
  };
  const arc=[[36.92,45.1],...Array.from({length:n+1},(_,i)=>{
    const [a,,d]=at(i/n,0);
    return [a,d];
  }),[-16.32,42.8]];
  const low=12.37,head=43.16;
  hit(arc,low,head);
  flat(arc,low,bronze,false);
  flat(arc,head,tile);
  const step=(i,h,r=0)=>at(i/n,h,r);
  for(let i=0;i<n;i++){
    const wall=(y,h,offset=0)=>[step(i,y,offset),step(i,h,offset),step(i+1,h,offset),step(i+1,y,offset)];
    face(wall(low,head),16*(i%16),192,16,96);
    face(wall(low+.31,25.08,.13),16*(i%8),192+24,16,57);
    quad(...wall(low,low+.34,.26),steel);
    for(let k=0;k<4;k++){
      const a=i+k/4;
      beam(step(a,low+.3,.31),step(a,24.98,.31),.081,k===0?steel:rim);
    }
    for(let j=0;j<=7;j++){
      const y=25.04+j*2.54;
      quad(...wall(y,y+.095,.17),rim);
    }
    beam(step(i,25.07,.2),step(i,head,.2),.085,rim);
    for(const y of [low+.19,24.74,42.88]){
      beam(step(i,y,.274),step(i+1,y,.274),.236,steel);
    }
    // A second strip bounces light off the top reveal. Keep the
    // ground floor warmer than the glazing of the upper shop levels.
    litQuad(...wall(42.58,42.71,.36),'glass');
    if(i%4===0){
      for(const y of [27,31.91,36.82]){
        litQuad(step(i,y,.28),step(i,y+.42,.28),step(i+.12,y+.42,.28),step(i+.12,y,.28),'shop');
      }
    }
    if(i>1&&i<=21){
      litQuad(...wall(low+.14,low+.25,.414),'glass');
      if(i%4===2)litQuad(...wall(24.72,24.96,.41),'steel');
    }
  }
  // The gold soffit crosses the glass vestibules, leaving a sheltered
  // pavement between the stone piers and the recessed entrance line.
  for(const a of [-2.1,16.36,33.13]){
    const d=a>30 ? 47.19 : 50.93;
    const path=[[a-1,d-1.34],[a+1,d-1.34],[a+1,d+1.34],[a-1,d+1.34]];
    hit(path,-4,low);
    edges(b,path,(i,L,p)=>panel(p,0,1,-4,low+.03,0,0,L));
    for(const h of [5.82,10.49])box(a-1.06,a+1.06,h,h+.29,d-1.39,d+1.39,steel);
    for(const c of [a-.82,a+.82]){
      litQuad([c-.06,6.12,d+1.4],[c-.06,10.46,d+1.4],[c+.06,10.46,d+1.4],[c+.06,6.12,d+1.4],'lobby');
    }
  }
  for(let i=4;i<n-3;i++){
    for(const d of [-2.47,-1.41]){
      const y=low-.061;
      if(step(i,y,d)[2]<48.44)continue;
      litQuad(step(i,y,d),step(i+.46,y,d),step(i+.46,y,d+.31),step(i,y,d+.31),'lobby');
    }
  }
  // Square reveals frame a curved display panel. No lettering.
  const l=9,r=15,y=18.73,h=27.16;
  for(let i=l;i<r;i++){
    const pane=(a,d)=>[step(i,a,d),step(i,h,d),step(i+1,h,d),step(i+1,a,d)];
    quad(...pane(y,.63),pearl);
    const point=(k,h)=>step(k,h,.71);
    const render=[point(i,y+.49),point(i,h-.48),point(i+1,h-.48),point(i+1,y+.49)];
    face(render,20+36*(i-l),356,36,24);
    beam(point(i,y+.46),point(i,h-.45),.048,rim);
    for(const H of [y,h]){
      quad(step(i,H,.27),step(i+1,H,.27),step(i+1,H,.68),step(i,H,.68),plinth);
      beam(step(i,H,.69),step(i+1,H,.69),.32,pearl);
    }
  }
  for(let i=0;i<n;i++){
    const edge=(h,r)=>step(i,h,r);
    quad(edge(head,0),edge(head,1.01),step(i+1,head,1.01),step(i+1,head,0),steel);
    beam(edge(head,1.01),step(i+1,head,1.01),.16,steel);
    if(i%2===1){
      beam(step(i,head,.79),step(i,head+1.09,.79),.074,rim);
    }
    beam(edge(head+1.09,.79),step(i+1,head+1.09,.79),.081,rim);
  }
  // Continuous brass inlay on the curved sign. Use real edges for the
  // wave and rising sun so the outline is sharp at pedestrian distance.
  const pt=(u,v)=>step(l+(r-l)*u,y+(h-y)*v,.795);
  const wave=(u,a)=>pt(u,.4+.157*Math.cos(6.3*u+.72)+a);
  const disk=(i,r)=>pt(.636+.083*r*Math.cos(i*Math.PI/18),.671+.14*r*Math.sin(i*Math.PI/18));
  for(let j=0;j<36;j++){
    const u=.041+.918*j/36,v=u+.918/36;
    for(const k of [0,.113]){
      litQuad(wave(u,k),wave(u,k+.064),wave(v,k+.064),wave(v,k),'trim');
    }
    litQuad(disk(j,1),disk(j+1,1),disk(j+1,.73),disk(j,.73),'trim');
  }
  for(const i of [l,r])beam(step(i,y,.71),step(i,h,.71),.46,pearl);
  farBox(10.36,50.4,low,49.4,head-low,7.49,glass,2);
}

function sideTower(){
  const p=[[-23.15,41.1],[-13.27,42.56],[-12.86,45.69],[-14.96,49.42],[-20.93,48.71],[-23.85,46.33]];
  block(p,-7,53.92,tile,2);
  edges(b,p,(i,L,p,band)=>{
    if(i===0||i===1)return;
    for(let h=8;h<54;h+=2.53)band(0,1,h,h+.15,.095,rim);
    const n=Math.ceil(L/1.23);
    for(let j=0;j<n;j++)beam(p(j/n,-3,.14),p(j/n,53.95,.14),.124,steel);
    band(0,1,52.88,53.9,.22,glass);
    lamp(band,0,1,53.48,53.7,.25,'glass');
  });
  const cap=[[-20.98,43.14],[-14.72,43.39],[-15.71,47.91],[-21.78,47.03]];
  block(cap,53.92,54.61,steel,3);
  farBox(-18.7,45.14,-7,10.52,61.61,6.81,glass,2);
}
function terrace(){
  // An upper row faces the street across a narrow strip of planting.
  const room=[[-16,-27],[36.11,-27],[36.11,41.27],[27.27,41.27],
    [27.27,35.35],[-13.14,35.35],[-13.14,27],[-16,27]];
  block(room,46.8,53.71,tile,2);
  edges(b,room,(i,L,p,band)=>{
    band(0,1,52.95,53.76,.34,pearl);
    if(i===4){
      panel(p,.094,.9,47.09,51.96,.19,1,L*.806);
      lamp(band,0,1,52.78,52.92,.31,'trim');
    }
    const n=Math.max(1,Math.round(L/2.87));
    for(let j=0;j<n;j++)band(j/n,j/n+.24/L,46.8,52.97,.27,steel);
  });
  const storey=[[6.49,-21.5],[32.92,-21.5],[32.92,25.9],[6.49,25.9]];
  block(storey,53.71,58.74,tile,0);
  edges(b,storey,(i,L,p,band)=>{
    for(let j=0;j<8;j++)band(.12,.88,54.11+.44*j,54.3+.44*j,.19,rim);
  });
  for(const a of [12.59,25.71])for(const d of [-14.28,-3.84,6.59,17.11]){
    post(a,d,58.74,59.69,3.81,steel,16);
    post(a,d,59.69,59.8,3.27,tile,16);
    post(a,d,59.8,60,.65,steel,8);
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4;
      const u=a+2.92*Math.cos(t),v=d+2.92*Math.sin(t);
      beam([a,59.86,d],[u,59.86,v],.116,steel);
    }
  }
  for(const a of [-11.91,-5.28,1.56]){
    box(a,a+3.97,53.71,54.8,-23.91,23.78,steel);
    for(let j=0;j<8;j++){
      const d=j*5.73-23.16;
      box(a+.34,a+3.63,54.79,55.14,d,d+4.82,rim);
      for(let k=0;k<6;k++){
        const v=d+k*.8;
        box(a+.54,a+3.43,55.13,55.26,v,v+.093,steel);
      }
    }
  }
  const patio=[[-12.7,35.55],[26.45,35.55],[26.45,45.96],[-12.7,45.96]];
  flat(patio,46.83,wood);
  for(const a of [-12,1.9,15.8]){
    planter(a,42.14,46.84,10.1,2.78,3);
    box(a+.31,a+9.79,46.84,47.32,41.41,42.14,wood);
    litQuad([a+.3,47.15,41.39],[a+.3,47.26,41.39],[a+9.81,47.26,41.39],[a+9.81,47.15,41.39],'shop');
  }
  for(let j=0;j<25;j++){
    const a=-12.7+1.58*j;
    beam([a,46.83,45.98],[a,48.13,45.98],.086,rim);
  }
  for(const h of [47.38,48.12])beam([-12.7,h,45.98],[26.42,h,45.98],.099,rim);
  farBox(10.06,7.1,46.8,51.8,6.91,67.8,glass,2);
  farBox(19.7,2.2,53.71,26.4,6.29,47.4,steel);
}

// The side facing BEXCO has a metal casing which stands clear of the
// shop glass. Fold the returns back to the wall under the projecting rim.
function eastFace(){
  edges(b,plan,(i,L,p,band)=>{
    if(i!==0)return;
    const left=23.41/L,right=105.35/L;
    for(const u of [left,right]){
      const l=u-.82/L,r=u+.82/L;
      band(l,r,10.31,46.38,2.24,pearl);
      for(const t of [l,r]){
        quad(p(t,10.31),p(t,46.38),p(t,46.38,2.24),p(t,10.31,2.24),steel);
      }
    }
    for(const y of [10.21,44.49]){
      const h=y+1.37;
      band(left,right,y,h,2.35,pearl);
      quad(p(left,y),p(right,y),p(right,y,2.35),p(left,y,2.35),plinth);
      quad(p(left,h),p(left,h,2.35),p(right,h,2.35),p(right,h),tile);
      lamp(band,left,right,y+.15,y+.24,2.39,'glass');
    }
    for(let j=1;j<7;j++){
      const u=left+j*(right-left)/7;
      beam(p(u,11.51,1.83),p(u,44.53,1.83),.43,rim);
      for(let k=0;k<5;k++){
        const y=12.8+7.74*k;
        beam(p(u,y),p(u,y,1.89),.164,steel);
        lamp(band,u-.001,u+.001,y+.21,y+2.21,2.06,'steel');
      }
    }
    for(let j=0;j<19;j++){
      const u=left+(j+.5)*(right-left)/19;
      litQuad(p(u-.006,10.17,1.41),p(u+.006,10.17,1.41),p(u+.006,10.17,1.78),p(u-.006,10.17,1.78),'lobby');
    }
  });
}

// A few narrow beds beside the windows. Each plinth extends down into
// the terrain separately, keeping the path outside the doors open.
function street(){
  for(const [a,d,y,w] of [[-11,57.9,-2.27,9],[16.51,59.61,.04,6.9],[36.42,56.76,1.74,8.42]]){
    const l=a-w/2,r=a+w/2;
    const pad=[[l,d-1.1],[r,d-1.1],[r,d+1.1],[l,d+1.1]];
    hit(pad,-5,y+.57);
    box(l,r,-5,y,d-1.1,d+1.1,plinth);
    planter(l,d-1.1,y,w,2.2,3);
    for(const q of [l+.82,r-.82])litQuad([q-.29,y+.25,d+1.119],[q-.29,y+.48,d+1.119],
      [q+.29,y+.48,d+1.119],[q+.29,y+.25,d+1.119],'lobby');
  }
  for(const d of [-12,4,42]){
    const y=d<10?2.68:2.46;
    const pad=[[43.71,d-4],[45.9,d-4],[45.9,d+4],[43.71,d+4]];
    hit(pad,-3,y+.63);
    box(43.71,45.9,-3,y,d-4,d+4,plinth);
    planter(43.71,d-4,y,2.19,8,3);
    box(45.91,46.44,y+.07,y+.47,d-3,d+3,wood);
    for(const v of [d-2.77,d+.22,d+2.77])box(45.89,46.39,-3,y+.21,v-.12,v+.12,steel);
  }
  for(let j=0;j<11;j++){
    const a=-15+j*5.12,d=62.76;
    const y=[-3.04,-2.83,-2.41,-1.96,-1.51,-1.07,-.62,-.14,.29,.74,1.16][j];
    hit([[a-.14,d-.14],[a+.14,d-.14],[a+.14,d+.14],[a-.14,d+.14]],y-.29,y+.82);
    post(a,d,y-.29,y+.77,.129,rim,8);
    post(a,d,y+.69,y+.82,.136,steel,8);
    for(let k=0;k<6;k++){
      const at=(t,h)=>[a+.144*Math.cos(t*Math.PI/3),y+h,d+.144*Math.sin(t*Math.PI/3)];
      litQuad(at(k,.52),at(k,.65),at(k+1,.65),at(k+1,.52),'shop');
    }
  }
}

hall();
bow();
eastFace();
street();
sideTower();
terrace();
await write({id,gu:'부산 해운대구',top:60,plan,dem:7.8,radius:85,treeRadius:26,
  name:'롯데백화점 센텀시티점 건물',title:'Lotte Department Store Centum City building',
  notes:'Original geometry from scripts/gen-busan-centum-east.mjs. OpenStreetMap contributors (ODbL). Fitted curtain wall, estimated rear, mechanical equipment and lights. See audit/regional-landmarks/busan-centum-east.md.'});
