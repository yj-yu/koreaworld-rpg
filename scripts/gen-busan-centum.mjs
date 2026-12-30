// Centum City. Origin at the department store, long axis along Centumnam-daero.
// Plan coordinates in metres, OpenStreetMap contributors (ODbL).
import {edges,silver} from './lib/residential-shell.mjs';
import {retailShell} from './lib/retail-shell.mjs';

const axis=Math.atan2(-56,80);
const stone=0xe3cfb6,rose=0xc3a790,cream=0xeddcc2,tin=0xb3bec0,rim=0x566066;
const charcoal=0x333b45,brass=0xb9a079,glass=0x46636c;
const store=[ // 421026813
  [27.9,-67.5],[28.1,-46.8],[28.9,-41.9],[29.8,-36.5],[35.0,-24.0],[38.9,-21.6],
  [136.8,-21.9],[132.8,47.2],[109.5,47.7],[84.5,50.7],[61.4,47.5],[33.0,47.7],
  [15.5,48.0],[-2.1,51.3],[-20.9,57.6],[-23.0,49.2],[-36.5,50.7],[-52.3,53.7],
  [-75.5,60.8],[-78.2,43.9],[-79.8,26.3],[-80.3,4.3],[-75.9,-12.2],[-67.0,-28.1],
  [-58.1,-36.8],[-45.3,-48.5],[-29.0,-56.9],[-26.0,-58.6],[-18.6,-61.8],[-6.7,-67.2],
  [13.6,-69.7],
];
const mall=[ // 421026814
  [59.1,-183.7],[58.1,-168.6],[55.6,-153.4],[53.9,-150.2],[50.9,-143.3],[42.6,-133.5],
  [32.1,-125.2],[19.8,-118.7],[10.9,-117.8],[-1.3,-120.0],[-10.6,-120.1],[-19.3,-119.4],
  [-24.4,-118.9],[-28.2,-120.5],[-38.1,-124.6],[-51.5,-132.2],[-61.7,-141.1],[-71.2,-157.5],
  [-78.6,-175.3],[-82.0,-186.6],[-71.6,-186.5],[-72.6,-198.9],[-61.8,-198.0],[-63.0,-202.6],
  [-64.1,-209.7],[-56.9,-208.7],[-56.9,-214.5],[-34.8,-213.4],[-35.8,-208.3],[6.2,-201.1],
  [47.2,-191.9],[46.6,-188.7],[51.4,-188.4],[51.1,-184.8],
];
const link=[ // 1047712218
  [-29.0,-56.9],[-28.2,-120.5],[-19.3,-119.4],[-18.6,-61.8],
];

function building(x,z){
  return retailShell({x,z,axis,origin:[189845,266031]});
}
const credit={
  gu:'부산 해운대구',
  notes:'Original geometry from scripts/gen-busan-centum.mjs. OpenStreetMap contributors (ODbL). Fitted facade and garden, estimated lighting. See audit/regional-landmarks/busan-centum.md.',
};

// Three separate quarter barrels rise over the river end, stepping down
// towards the entrance. The last arch follows the curve of the pavement.
function vaults({b,beam,quad,face,flat,hit,litQuad}){
  const back=[4.3,26.3,43.9,60.8],widths=[57.5,56.96,55.35,52.65];
  const base=1.8;
  const span=(n,t)=>{
    const arc=Math.PI*t/2;
    const a=-22.85-widths[n]*Math.cos(arc);
    return [a,back[n]-(n===3?11.6*(1-Math.cos(arc)**1.56):0)];
  };
  const point=(k,t,n,h=0)=>{
    const [a,d]=span(n,t);
    return [a,base+(36.7-k*3.16)*Math.sin(t*Math.PI/2)+h,d];
  };
  for(let k=0;k<3;k++){
    const arc=(t,n,h)=>point(k,t,n,h);
    const [a,,d]=arc(0,k),[u,,v]=arc(0,k+1);
    const side=[[a,d],[u,v],span(k+1,1),span(k,1)];
    hit(side,-7,base);
    quad([a,-7,d],[u,-7,v],[u,base,v],[a,base,d],rim);
    const count=16;
    for(let i=0;i<count;i++){
      const t=i/count,q=(i+1)/count;
      const l=arc(t,k),r=arc(q,k),p=arc(t,k+1),e=arc(q,k+1);
      face([l,r,e,p],0,282-6*i,128,6);
      const seam=(t,n)=>arc(t,n,.54);
      beam(l,r,.32,cream);
      beam(p,e,.23,tin);
      // Inlaid edges on the curved ribs are visible from both approaches.
      const edge=(t,d,r=.34)=>{
        const [a,h,v]=arc(t,k+1);
        return [a-r*Math.cos(t*Math.PI/2),h+r*Math.sin(t*Math.PI/2),v+d];
      };
      litQuad(edge(t,-.31),edge(q,-.31),edge(q,.31),edge(t,.31),'glass');
      const end=t+.032;
      litQuad(edge(t,-.15,.403),edge(end,-.15,.403),edge(end,.15,.403),edge(t,.15,.403),'trim');
      quad(l,seam(t,k),seam(q,k),r,silver);
      if(i%2===0)beam(l,p,.145,tin);
      if(k>0){
        const L=point(k-1,t,k),R=point(k-1,q,k);
        if(i)quad(l,L,R,r,glass);
        else b.pushTri(0,l,R,r,glass);
        if(i>1)litQuad(arc(t,k,.74),arc(t,k,1.05),arc(q,k,1.05),arc(q,k,.74),'glass');
      }
      if(i%4===3){
        const f=t-3/count;
        hit([span(k,f),span(k,q),span(k+1,q),span(k+1,f)],base,+r[1].toFixed(2));
      }
      if(k!==2)continue;
      // Vertical end glazing, with continuous ribs down to the stone sill.
      const foot=([a,,v],y)=>[a,y,v];
      quad(foot(p,-7),foot(e,-7),foot(e,base),foot(p,base),charcoal);
      if(!i)b.pushTri(0,p,e,foot(e,base),glass);
      else{
        const w=Math.max(2,Math.round(Math.abs(e[0]-p[0])*6));
        const height=Math.round(90*Math.sin(q*Math.PI/2));
        face([foot(p,base),p,e,foot(e,base)],128,288-height,w,height);
        beam(foot(p,base),p,.135,rim);
        for(const y of [6,12,18,24])if(y+.4<p[1])beam(foot(p,y),foot(e,y),.083,tin);
      }
    }
    flat(side,base,charcoal);
  }
}

// The bridge centre is 1.57 m higher than the department store origin on the DEM.
// Its base is 13 m over the road there. Both ends overlap the stone by 20 cm.
function gallery({flat,panel,beam,hit,farBox,lamp,quad,litQuad,b}){
  const low=14.57,high=19.57;
  const path=link.map(([a,d],j)=>[a,d+(j===0||j===3 ? .2 : -.2)]);
  hit(path,low,high);
  flat(path,low,rim,false);
  flat(path,high,tin);
  edges(b,path,(i,len,p,band)=>{
    band(0,1,low,low+.83,0,rose);
    band(0,1,high-.73,high,0,stone);
    panel(p,0,1,low+.83,high-.73,0,4,len);
    if(len<15)return;
    for(const y of [low+.81,high-.84,high-.27]){
      lamp(band,0,1,y,y+.13,.03,'trim');
    }
    const n=Math.round(len/2.72);
    for(let j=0;j<=n;j++){
      const t=j/n;
      beam(p(t,low+.9,.11),p(t,high-.72,.11),.12,cream);
      if(j===n)break;
      const u=(j+1)/n,L=(d,f)=>p(f,low-.04,-d);
      quad(L(.5,t),L(4,t),L(4,t+.012),L(.5,t+.012),brass);
      if(j%2===0)beam(p(t,low+.9,.12),p(u,high-.72,.12),.081,brass);
      const v=t+.41/n;
      litQuad(L(.76,v),L(1.26,v),L(1.26,v+.189/n),L(.76,v+.189/n),'lobby');
    }
  });
  farBox(-23.9,-89,low,9.35,5,61,cream,2);
}

// Open screen around the driving range, with the occupied end to the east.
function range({b,block,beam,box,panel,farBox,hit,lamp,litQuad}){
  const path=[[33,-19],[130,-19],[130,42],[33,42]];
  const end=[[108,-18],[129,-18],[129,41],[108,41]];
  block(path,48.7,62.6,rim,3);
  block(end,62.6,94.4,rim,3);
  farBox(81.5,11.5,48.7,97,48.3,61,silver);
  box(34,108,62.6,62.72,-18,41,0x527241);
  for(let i=0;i<4;i++){
    const y=62.75+5.6*i;
    box(101,108,y,y+.32,-18,41,cream);
    litQuad([100.99,y,-18],[100.99,y+.23,-18],[100.99,y+.23,41],[100.99,y,41]);
    for(let j=0;j<10;j++){
      const d=-17.6+j*5.83;
      box(101,107,y+.3,y+1.12,d,d+.17,tin);
    }
  }
  edges(b,end,(i,len,p,band)=>{
    if(i!==3)return;
    panel(p,0,1,62.74,85,.05,1,len);
    for(let j=0;j<4;j++)lamp(band,0,1,67.5+j*5.6,67.9+j*5.6,.11,'lobby');
  });
  edges(b,path,(i,len,p,band)=>{
    for(let j=0;j<19;j++){
      const y=63.1+j*1.85;
      band(0,1,y,y+.58,0,j%3?tin:silver);
      band(0,1,y-.08,y+.11,.016,rim);
      lamp(band,0,1,y+.13,y+.41,.018,'glass');
    }
    const n=Math.round(len/8.75);
    for(let j=0;j<n;j++){
      const t=j/n,r=(j+1)/n;
      beam(p(t,62.6),p(t,96.85),.214,tin);
      if(j%3!==2)continue;
      beam(p(t,62.6),p(r,96.85),.1,silver);
      beam(p(r,62.6),p(t,96.85),.1,silver);
    }
  });
  for(let j=0;j<=10;j++){
    const u=33+9.7*j;
    beam([u,96.63,-19],[u,96.63,42],.175,silver);
  }
  for(const [a,d] of path)box(a-.16,a+.16,96.71,97,d-.16,d+.16,tin);
  // The ball net spans the entire roof. Keep the end slabs and roof separate.
  hit(path,96.42,97);
}

// Roof lights over the central void. Copper purlins divide the curved panes.
function terraceLight({b,beam,quad,hit,litQuad},a,d,y){
  const point=(t,f,h)=>[a+13.2*f*Math.cos(t*Math.PI/12),h,d+7.9*f*Math.sin(t*Math.PI/12)];
  const ring=[];
  for(let j=0;j<24;j++){
    const P=(i,f,h)=>point(j+i,f,y+h);
    const xyz=P(0,1,0);
    ring.push([xyz[0],xyz[2]]);
    quad(P(0,1,0),P(0,1,.89),P(1,1,.89),P(1,1,0),rose);
    litQuad(P(0,1,.89),P(0,.6,2.3),P(1,.6,2.3),P(1,1,.89),'glass');
    litQuad(P(0,.6,2.3),P(0,.17,2.89),P(1,.17,2.89),P(1,.6,2.3),'shop');
    b.pushTri(0,P(0,.17,2.89),P(0,0,2.93),P(1,.17,2.89),brass);
    beam(P(0,1,.94),P(0,.6,2.34),.091,brass);
    beam(P(0,.6,2.34),P(0,.17,2.91),.091,brass);
    beam(P(0,.6,2.34),P(1,.6,2.34),.076,brass);
  }
  hit(ring,y,y+2.93);
}
function streetLights({box,beam,litQuad},x,d,y,n,gap){
  for(let j=0;j<n;j++){
    const a=x+gap*j;
    box(a-.14,a+.14,y,y+.92,d-.14,d+.14,rim);
    for(const k of [-1,1]){
      const u=d+k*.145;
      litQuad([a-.11,y+.48,u],[a-.11,y+.82,u],[a+.11,y+.82,u],[a+.11,y+.48,u],'lobby');
    }
    beam([a-.16,y+.94,d],[a+.16,y+.94,d],.065,brass);
  }
}

// Deep reveals in the stone and the rounded vertical screen over the entry.
function details({b,beam,quad,litQuad,lamp,panel,box}){
  edges(b,store,(i,len,p,band)=>{
    function pilaster(a,r,y,h,dist){
      panel(p,a,r,y,h,dist,0,len*(r-a));
      for(const f of [a,r]){
        quad(p(f,y,.02),p(f,h,.02),p(f,h,dist),p(f,y,dist),rose);
        beam(p(f,y,dist),p(f,h,dist),.118,cream);
      }
      quad(p(a,h),p(r,h),p(r,h,dist),p(a,h,dist),cream);
      for(let t=y+2;t<h-.1;t+=3.6)band(a,r,t,t+.042,dist+.032,rose);
      lamp(band,a,r,h-.43,h-.25,dist+.064,'trim');
    }
    if(i===7||i===10||i===13){
      pilaster(.024,.175,-.6,48.7,1.04);
      pilaster(.83,.973,-.6,48.7,1.04);
      for(const y of [8.05,8.45,33.97,34.38])band(.18,.83,y,y+.116,.124,brass);
    }
    if(i===8||i===9){
      // A pair of recessed bronze panels, no tenant lettering.
      band(.14,.86,13.72,30.18,.22,charcoal);
      band(.16,.84,14,29.83,.26,i===8?0x975437:0x815549);
      for(let j=0;j<17;j++){
        const a=.17+.039*j,h=22+5.57*Math.cos(j*.22+i*3);
        band(a,a+.021,14.28,h,.284,j%2?brass:0xb37845);
        lamp(band,a,a+.021,h,h+.147,.29,'shop');
      }
      for(let j=0;j<4;j++){
        const u=.21+j*.186;
        beam(p(u,9.4),p(u,10.54,1.53),.113,brass);
      }
      quad(p(0,10.67),p(1,10.67),p(1,10.67,1.7),p(0,10.67,1.7),rose);
      litQuad(p(.02,10.61,1.13),p(.98,10.61,1.13),p(.98,10.61,1.47),p(.02,10.61,1.47));
    }
    if(i===11||i===12){
      for(let j=0;j<=8;j++){
        const t=j/8;
        beam(p(t,10.11,.24),p(t,29.16,.24),.071,brass);
      }
      for(const h of [10.2,16.68,23.05,28.94])band(0,1,h,h+.19,.24,brass);
      for(let j=0;j<4;j++){
        const u=j*.25+.124;
        lamp(band,u-.021,u+.021,10.02,10.19,.267,'lobby');
      }
    }
    if(i===6||i===22)for(const u of [.11,.14,.4,.63,.85]){
      beam(p(u,1,.32),p(u,31.6,.32),.066,tin);
    }
  });
  // The slatted enclosure is open to the sky through the roof net.
  for(let i=1;i<6;i++){
    const d=-19+i*10.16;
    beam([33,96.74,d],[130,96.74,d],.09,tin);
  }
  for(const a of [33.2,129.8])for(const d of [-18.8,41.8]){
    box(a-.13,a+.13,96.42,96.85,d-.13,d+.13,brass);
    litQuad([a-.16,96.96,d-.16],[a+.16,96.96,d-.16],[a+.16,96.96,d+.16],[a-.16,96.96,d+.16],'steel');
  }
}

async function department(){
  const kit=building(189845,266031);
  const {b,box,beam,quad,hit,flat,block,panel,gate,lamp,planter,farBox,write}=kit;
  const floor=[...store.slice(0,16),[-22.85,4.3],...store.slice(21)];
  const deck=48.7;
  hit(floor,-7,deck);
  flat(floor,deck,0xb3a493);
  edges(b,floor,(k,len,p,band)=>{
    const i=k<17?k:k+4;
    const base=i<6?1.75:i<8?0:i<21?-.55:i<28?-.23:1.51;
    const river=i>=21&&i<27;
    const door=[8,11,25,29].includes(i);
    const entrance=i===11||i===12;
    const skylight=i===8||i===9;
    const dark=i===23||i===24;
    band(0,1,-7,base,0,rim);
    panel(p,0,1,base,deck,0,0,len);
    if(i===15||i===16)return;
    if(i<=6||i>=28){
      panel(p,.04,.96,base,base+5.8,.064,3,len*.92);
      for(const y of [16.3,36.5])band(0,1,y,y+.27,.056,rose);
    }
    if(i===6||i===21||i===22||i===7){
      panel(p,0,1,base,31.65,.08,3,len);
      for(let j=0;j<3;j++){
        const u=j*.13+.42;
        band(u,u+.072,base,43,.13,j===1?stone:rose);
      }
    }
    if(entrance||skylight||door){
      const high=entrance?29.2:skylight?10.87:7.69;
      panel(p,0,1,base,high,.09,1,len);
      if(entrance)panel(p,0,1,10.2,high,.14,3,len);
      for(let i=0;i<4;i++){
        const a=i/4;
        beam(p(a,base,.22),p(a,high,.22),.2,brass);
      }
      lamp(band,0,1,high-.24,high,.26,'trim');
    }
    if(skylight){
      panel(p,0,1,38.4,deck,.095,3,len);
      for(let i=0;i<10;i++)band(i/10,i/10+.007,38.4,deck,.16,brass);
    }
    if(dark||river&&i>23){
      const h=dark?29.18:22.6;
      panel(p,0,1,base,h,.08,3,len);
      if(i!==23)for(const y of [6.65,17.9]){
        panel(p,0,1,y,y+4.1,.14,4,len);
        lamp(band,0,1,y+3.86,y+4.1,.22,'lobby');
      }
    }
    if(door)gate(p,band,len,.5,base,.18);
    if(river||i>=7&&i<15){
      lamp(band,0,1,deck-.49,deck-.28,.118,'trim');
      band(0,1,deck-.27,deck,.14,cream);
    }
  });
  // Stone blades around the bowed central advertising wall and the atrium.
  for(const [a,v,w,h] of [[-22.95,49,9.6,60.35],[28,47.95,7.5,66.1],[109,47.7,18.9,65.25]]){
    const path=[[a,v-24],[a+w,v-24],[a+w,v+.77],[a,v+.77]];
    block(path,deck,h,stone);
    for(const u of [a,a+w]){
      beam([u,-.32,v+.8],[u,h,v+.8],.28,cream);
      kit.litQuad([u-.084,-.17,v+1.08],[u-.084,h,v+1.08],[u+.084,h,v+1.08],[u+.084,-.17,v+1.08]);
    }
  }
  block([[-22.84,4.3],[10,4.3],[10,47.81],[-22.84,49]],deck,58.45,rose);
  block([[-29,-55],[14,-55],[14,-40],[-29,-40]],deck,57.83,stone);
  block([[-66,-21],[-55,-21],[-55,4.3],[-66,4.3]],deck,54.37,rose);
  // Perimeter stone and two fins around the black river-facing wall.
  edges(b,store,(i,len,p,band)=>{
    if(i!==22)return;
    for(const a of [.13,.58]){
      band(a,a+.14,-.52,43.6,.55,stone);
      for(const t of [a,a+.14])quad(p(t,-.52),p(t,43.6),p(t,43.6,.55),p(t,-.52,.55),rose);
    }
  });
  planter(-53,-28,deck,7,28,8);
  planter(-44,-40,deck,13,9,6);
  planter(-12,-39,deck,28,9,9);
  planter(18,-21,deck,10,53,14);
  terraceLight(kit,-6,-10,deck);
  box(-37.5,13,deck,deck+.07,-26,-19,0xbda98b);
  for(const a of [-37,-29,-21,-13,-5,3]){
    box(a,a+3.1,deck+.08,deck+.63,-24,-23.29,brass);
    box(a,a+3.1,deck+.59,deck+1,-23.44,-23.27,rose);
  }
  streetLights(kit,-37,-25,deck+.07,7,7.1);
  streetLights(kit,-36,-11,deck,4,2.9);
  for(const d of [-16,1]){
    for(const a of [-37,-26]){
      box(a,a+.26,deck,deck+3.68,d,d+.29,cream);
      box(a,a+.26,deck,deck+3.68,d-3,d-2.71,cream);
    }
    box(-37,-25.74,deck+3.4,deck+3.7,d-.08,d+.35,rose);
    box(-37,-25.74,deck+3.4,deck+3.7,d-3.15,d-2.68,rose);
    for(let j=0;j<16;j++){
      const a=-37.21+.75*j;
      box(a,a+.3,deck+3.68,deck+3.88,d-3.4,d+.65,cream);
      if(j%3===0)kit.litQuad([a,deck+3.66,d],[a+.3,deck+3.66,d],[a+.3,deck+3.66,d-2.5],[a,deck+3.66,d-2.5],'lobby');
    }
  }
  farBox(82,13,-7,104,55.7,69,stone,2);
  farBox(4,-5,-7,53,65.45,108,stone);
  farBox(-47,-22,-7,51,55.7,49,stone);
  farBox(-48,28,-7,54,39.6,47,glass,2);
  edges(b,floor,(i,len,p,band)=>{
    if(i<17)return;
    band(0,1,deck,deck+1.05,0,stone);
    beam(p(0,deck+1.09),p(1,deck+1.09),.124,brass);
    const n=Math.ceil(len/5);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      lamp(band,t-.39/len,t+.39/len,deck+.17,deck+.51,.024,'lobby');
    }
  });
  vaults(kit);
  gallery(kit);
  range(kit);
  details(kit);
  await write({...credit,id:'busan-centum-department',name:'신세계 센텀시티 본관',title:'Shinsegae Centum City Department Store',
    dem:4.59,top:97,plan:store,radius:149,treeRadius:44});
}

// The mall has a curved shopping terrace towards the river on one side of
// the gallery and a taller rounded stone wing on the city side.
async function annex(){
  const kit=building(189741,265903);
  const {b,box,beam,quad,hit,flat,block,panel,gate,lamp,litQuad,planter,farBox,write}=kit;
  const step=(path,amount)=>path.map(([a,d],j)=>{
    const bias=[0,0,.42,.87,1,1,.1][j-12]||0;
    return [a-bias*amount*(a+13),d-bias*amount*(d+173)];
  });
  const terrace=step(mall,.117),upper=step(mall,.21);
  const roof=35.68;
  hit(mall,-7,13.26);
  hit(terrace,13.26,19.85);
  hit(upper,19.85,roof);
  flat(mall,13.26,brass);
  flat(terrace,19.85,stone);
  flat(upper,roof,cream);
  function shop(i,len,p,band){
    const y=i<4?2.69:i<6?.08:i<10?-1.43:i<18?-2.57:i<24?-.37:2.01;
    const front=i<19;
    const entry=i===5||i===10||i===16;
    const porch=i>=13&&i<=17;
    band(0,1,-7,y+.1,0,rim);
    panel(p,0,1,y,13.26,0,0,len);
    if(front){
      panel(p,0,1,y,porch?12.91:4.65,.075,1,len);
      if(porch){
        for(const h of [4.2,8.17,12.53]){
          band(0,1,h,h+.39,.12,charcoal);
          lamp(band,0,1,h+.38,h+.51,.128,'shop');
        }
      }
      const n=Math.max(1,Math.round(len/3.4));
      for(let k=0;k<n;k++){
        const u=k/n;
        beam(p(u,y,.1),p(u,porch?13:4.7,.1),.112,brass);
      }
      lamp(band,0,1,4.62,4.82,.19,'trim');
    }else if(i===28||i===29){
      for(let j=0;j<4;j++){
        const u=.04+j*.236;
        panel(p,u,u+.196,3.3,8.6,.05,3,len*.196);
        lamp(band,u,u+.196,8.58,8.77,.08,'steel');
      }
    }
    if(entry)gate(p,band,len,.5,y,.19);
    if(!porch)return;
    band(0,1,12.82,13.65,.28,stone);
    quad(p(0,13.65),p(1,13.65),p(1,13.65,.32),p(0,13.65,.32),brass);
    lamp(band,0,1,13.33,13.61,.3,'trim');
    band(0,1,13.65,14.16,.12,glass);
    beam(p(0,14.19,.12),p(1,14.19,.12),.063,cream);
  }
  edges(b,mall,shop);
  edges(b,terrace,(i,len,p,band)=>{
    const windows=i>8&&i<18;
    panel(p,0,1,13.26,19.85,0,windows?1:0,len);
    if(i<13||i>17)return;
    band(0,1,19.24,19.93,.11,rose);
    lamp(band,0,1,19.5,19.74,.15,'trim');
    for(let j=0;j<5;j++){
      const a=(j+.3)/5;
      beam(p(a,13.28,.19),p(a,19.48,.19),.12,brass);
      const [x,,v]=p(a,13.27,1.3);
      box(x-.34,x+.34,13.27,14.09,v-.34,v+.34,rose);
    }
  });
  edges(b,upper,(i,len,p,band)=>{
    panel(p,0,1,19.85,roof,0,0,len);
    if(i<19){
      for(const y of [21.2,28.26,34.96])band(0,1,y,y+.149,.088,rose);
      lamp(band,0,1,roof-.38,roof-.15,.097,'trim');
      if(i>=13&&i<=18){
        panel(p,0,1,19.86,23.79,.067,3,len);
        lamp(band,0,1,23.82,24.03,.135,'shop');
        band(0,1,24.02,24.3,.154,brass);
      }
    }else{
      if(i===19||i===28||i===29){
        panel(p,.13,.87,24.7,32.73,.042,3,len*.74);
        for(let j=0;j<7;j++)band(.13,.87,24.9+j*1.05,25.06+j*1.05,.069,silver);
      }
      band(0,1,34.28,34.53,.05,rose);
    }
    if(i===18||i===19){
      panel(p,.1,.88,2.89,31.02,.142,3,len*.78);
      for(const y of [5.32,12.45,20.38,28.7])lamp(band,.11,.88,y,y+.18,.151,'steel');
    }
  });
  // Where the lower shops turn, the terrace rail follows the outer wall.
  edges(b,upper,(i,len,p,band)=>{
    if(i>18)return;
    const n=Math.ceil(len/3.39);
    for(let j=0;j<n;j++){
      const a=j/n;
      beam(p(a,roof),p(a,roof+1.24),.064,brass);
    }
    for(const h of [roof+.48,roof+1.18])beam(p(0,h),p(1,h),.063,brass);
    if(i===13||i===17){
      band(.08,.64,24.5,34,.153,rim);
      for(let j=0;j<10;j++){
        const a=.09+j*.054;
        band(a,a+.046,24.8,33.65,.178,brass);
      }
    }
  });
  edges(b,terrace,(i,len,p,band)=>{
    if(i<13||i>17)return;
    const n=Math.ceil(len/2.84);
    for(let j=0;j<n;j++){
      const t=j/n;
      beam(p(t,19.8),p(t,20.87),.068,tin);
      band(t+.03/n,t+.95/n,19.97,20.71,.09,glass);
    }
    beam(p(0,20.85),p(1,20.85),.081,brass);
  });
  // Restaurant terrace and S Garden on the seventh floor.
  const room=[[-53,-205],[-35,-205],[1,-198],[35,-190],[42,-180],[35,-168],[-21,-170],[-48,-180]];
  block(room,roof,42.83,tin,1);
  edges(b,room,(i,len,p,band)=>{
    band(0,1,41.82,43,.28,stone);
    lamp(band,0,1,41.69,41.86,.19,'lobby');
    beam(p(0,42.91,.21),p(1,42.91,.21),.083,brass);
  });
  for(const [a,d,w,v,n] of [[-63,-180,10,14,5],[-50,-170,11,16,7],[-36,-162,32,12,12],[-17,-143,20,12,8],[6,-159,33,11,10]]){
    planter(a,d,roof,w,v,n);
  }
  for(let j=0;j<7;j++){
    const a=-38+j*9.9,d=-166+(j%2)*19;
    box(a,a+4.7,roof,roof+.66,d,d+.55,brass);
    box(a,a+.18,roof,roof+2.67,d+1,d+1.16,charcoal);
    box(a-.27,a+.42,roof+2.64,roof+2.75,d+.78,d+1.4,brass);
    litQuad([a-.15,roof+2.29,d+1],[a-.15,roof+2.64,d+1],[a+.3,roof+2.64,d+1],[a+.3,roof+2.29,d+1],'trim');
  }
  // Shade along the south-facing dining room.
  for(let j=0;j<=12;j++){
    const a=-23+4.45*j;
    if(j%3===0)box(a,a+.21,roof,roof+3.4,-164.1,-163.83,brass);
    box(a,a+.23,roof+3.44,roof+3.71,-170.14,-163.39,cream);
  }
  box(-23,30.63,roof+3.25,roof+3.44,-164.16,-163.79,rose);
  streetLights(kit,-48,-171,roof,10,4.8);
  streetLights(kit,-28,-148,roof,11,5.4);
  farBox(-13,-172,-7,121,42.68,49,stone,2);
  farBox(-6,-143,-7,82,42.68,32,stone,2);
  farBox(-6,-184,roof,83,43-roof,24,rose,0);
  // Inset the exclusion behind the bridge landing so the store alone
  // replaces the map's single bridge building.
  const plan=mall.map(([a,d],i)=>[a,d-(i>=10&&i<=14?1.5:0)]);
  await write({...credit,id:'busan-centum-mall',name:'신세계 센텀시티몰',title:'Shinsegae Centum City Mall',
    dem:9.52,top:43,plan,radius:88,treeRadius:31});
}

await department();
await annex();
