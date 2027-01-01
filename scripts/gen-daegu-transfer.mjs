// Dongdaegu transfer centre. +x follows the long south elevation of the
// department store. The annex turns a further eight degrees towards the tracks.
// Plan coordinates in metres. OpenStreetMap contributors (ODbL).
import {edges} from './lib/residential-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';

const axis=Math.atan2(-81.4,269.7),eastAxis=Math.atan2(-100,214);
const ivory=0xe2d7c4,sand=0xceba9f,tin=0xbcc8cd,pearl=0xf3f0e1;
const bronze=0x83543a,rim=0x624739,coal=0x29323f,shadow=0x20242d;
const slate=0x636e73,glass=0x517080,brass=0xb89866,stone=0xb4a78d;
const rect=(l,r,a,d)=>[[l,a],[r,a],[r,d],[l,d]];
const mid=(a,d,w,l)=>rect(a-w/2,a+w/2,d-l/2,d+l/2);
const main=[ // 404517246
  [-129.02,55.96],[-126.14,48.9],[-128.4,48.76],[-112.55,8.31],[-110.57,8.36],
  [-108.65,2.98],[-90.75,3.42],[-90.17,-0.65],[-99.23,-0.76],[-99.07,-1.99],
  [-108.56,-2.34],[-96.28,-33.06],[-92.69,-42.05],[-6.7,-40.47],[-3.58,-34.66],
  [-1.37,-38.26],[1.86,-37.95],[-2.46,-46.42],[14.94,-46.54],[27.77,-46.21],
  [29.88,-42.5],[88.29,-41.4],[94.83,-41.48],[95.65,-37.92],[105.25,-37.54],
  [106.36,-34.99],[108.43,-30.87],[109.93,-27.71],[122.07,-2.18],[116.46,-1.83],
  [128.92,23.93],[135.51,23.65],[152.64,56.04],[95.59,57.37],[48.92,56.31],
  [29.52,55.86],[-40.47,55.07],[-38.33,49.42],[-60.21,49.04],[-62.67,57.18],
];
const link=[ // 803382833
  [94.15,-48.47],[100.33,-48.37],[100.19,-54.58],[104.2,-54.54],[104.1,-57.14],
  [108.27,-56.96],[108.88,-49.09],[178.27,-47.37],[243.61,-62.01],[280.44,-67.77],
  [281.96,-56.81],[240.95,-51.8],[175.88,-37.93],[105.25,-37.54],[95.65,-37.92],
  [94.83,-41.48],
];
const annex=[ // 472262363
  [24.31,20.99],[-123.35,21.69],[-123.34,20.04],[-144.71,20.21],[-144.58,-1.18],
  [-144.51,-12.24],[-122.75,-11.99],[-122.59,-23.47],[-102.14,-26.9],[45.86,-26.68],
  [45.84,-23.5],[103.3,-23.9],[103.38,-33.0],[143.15,-33.23],[142.79,9.64],
  [145.17,9.62],[144.96,31.61],[55.31,31.95],[55.26,27.25],[24.24,27.38],
];

const credit={
  gu:'대구 동구',
  notes:'Original exterior from scripts/gen-daegu-transfer.mjs. OpenStreetMap contributors (ODbL). Estimated heights and lighting. See audit/regional-landmarks/daegu-transfer.md.',
};

// The highest stone planes catch only a narrow wash. The light box on the
// west wall and the strip across the underside use a separate fluted glass.
function materials(x,y){
  if(y<96){
    const row=Math.floor(y/5),u=(x+8*(row%2))%256,col=u>>4;
    const line=u%16===0||y%5===0;
    const variation=(col*7+row*31)%13-6+(line?-9:0)+Math.sin(x*.8+y)*3;
    const t=y/96,lit=37+96*t**3*(.69+.31*Math.cos(x*.19635))+11*(1-t)**7;
    return [[222,207,179].map(k=>k+variation),[lit,.87*lit,.71*lit]];
  }
  if(y>=192&&y<288){
    const row=y-192,t=row/96;
    const slit=x%4===1,seam=row%13===0||x%32===0;
    const shade=14*Math.cos(x*.356)-30*t+(slit?-21:0);
    const v=seam ? .12 : .87-.47*t+(slit?-.27:0);
    return [seam?[118,130,134]:[185,205,211].map(k=>k+shade),[141,188,204].map(k=>k*v)];
  }
  if(y>=288&&y<352){
    const t=y-288,j=x%8,shadow=t%16===0||j===0;
    const light=t%16===4&&j>2&&j<7&&((x>>3)*19+(t>>4)*37)%9<5;
    const gain=.27+.1*Math.cos(x*.21+t*.24);
    const tint=Math.sin(t*.37+x*.05)*12+((x>>3)*7)%19;
    return [shadow?[39,47,57]:[31,49,61].map(q=>q+tint),
      shadow?[4,5,6]:light?[217,180,107]:[108,118,146].map(q=>q*gain)];
  }
  // The remaining strip carries the play sculpture and its paving.
  // Warm light fades from the foot of the inlaid wooden scales.
  if(y>=352&&x<192){
    const v=y-352,k=(x>>6),t=v/32;
    const ripple=7*Math.sin(x*.56+Math.sin(v*.43)) + 4*Math.cos(x*1.7+t*3);
    if(k===0){
      const u=(x+3*(v>>2))%8;
      const seam=u===0||v%4===0;
      const shade=((x-u+16)*7+(v>>2)*13)%23+ripple-(seam?34:0);
      const glow=seam?.66:1.08+.22*Math.sin(.5*x);
      return [[160,112,63].map(q=>q+shade),[95,69,38].map(q=>q*glow*(.58+.53*t))];
    }
    if(k===1){
      const crease=Math.sin(x*1.1+v*.31+Math.sin(v*.66));
      const shade=crease*13+ripple*.6;
      return [[158,141,112].map(q=>q+shade),[76,62,43].map(q=>q*(.67+.45*t+crease*.08))];
    }
    const lamp=(x-160)**2+(v-15)**2;
    const strength=.21+.72*Math.exp(-lamp/221);
    const seam=x%16===0||v%16===0;
    return [seam?[117,109,103]:[174,164,148],[139,105,69].map(q=>q*(seam?.09:strength))];
  }
  return shopCladding(x,y);
}
// Two slopes share the ridge of each folded cover. The back bears
// directly on the cladding, so there is no rear half inside the glass.
function fold({quad},p,u,len,y,h,depth,w,r,hex){
  const a=u-w/len,c=u+w/len;
  quad(p(a,y,depth),p(a,h,depth),p(u,h,depth+r),p(u,y,depth+r),hex);
  quad(p(u,y,depth+r),p(u,h,depth+r),p(c,h,depth),p(c,y,depth),hex);
}
const kitAt=(x,z,axis,paint=materials)=>retailShell({x,z,axis,paint,trim:[252,216,154]});

function front(kit,path,y,h,strip=0,colour=tin){
  kit.block(path,y,h,colour,strip);
  kit.flat(path,y,shadow,false);
  edges(kit.b,path,(i,L,p,band)=>{
    band(0,1,h-.31,h,.089,colour);
    band(0,1,y,y+.18,.06,stone);
    if(L>7)kit.lamp(band,0,1,y+.25,y+.36,.075,strip===2?'steel':'shop');
  });
}

// The tall entrance bays have bronze mullions in front of a second line
// of glass. Four different patterns of lights remain behind the blades.
function lobby(kit,path,y,h,fronts){
  const {b,panel,gate,beam,lamp}=kit;
  edges(b,path,(i,L,p,band)=>{
    const doors=fronts.get(i)??[];
    panel(p,0,1,y-.93,h,.06,1,L);
    panel(p,0,1,y+4.88,h,.14,3,L);
    const n=Math.max(1,Math.round(L/1.37));
    for(let k=0;k<n;k++){
      const u=k/n,v=(k+1)/n;
      if(k%3===0){
        beam(p(u,y-.61,.28),p(u,h,.28),.119,rim);
        if(!doors.some(c=>Math.abs(u-c)*L<7.21)){
          band(u,v,y+1.27,y+2.16,.18,[tin,slate,bronze,stone][(k+i)%4]);
        }
      }
      band(u,u+.13/L,y+4.93,h,.37,k%4===0?brass:bronze);
      if(k%2===0)kit.quad(p(u,y+4.93,.11),p(u,h,.11),p(u,h,.37),p(u,y+4.93,.37),rim);
      if(k%7===1)lamp(band,u+.14/n,v-.09/n,y+4.45,y+4.59,.41,'lobby');
    }
    for(const z of [y+4.86,h-.36]){
      band(0,1,z-.24,z,.39,rim);
      lamp(band,0,1,z,z+.095,.4,'shop');
    }
    for(const u of doors)gate(p,band,L,u,y,.63);
  });
}

// Original cut paper patterns in the two frames. No brand artwork.
function banner({beam,quad,litQuad},a,d,dx,dz,y,w,h,cool){
  const p=(u,t,r=.14)=>[a+dx*w*u+dz*r,y+t*h,d+dz*w*u-dx*r];
  const base=cool?0x304583:0x862d45;
  quad(p(-.5,0),p(-.5,1),p(.5,1),p(.5,0),base);
  for(const u of [-.5,.5])beam(p(u,0,.18),p(u,1,.18),.16,bronze);
  for(const h of [0,1])beam(p(-.5,h,.18),p(.5,h,.18),.16,rim);
  const at=(i,r,t)=>p(.32*r*Math.cos(i*Math.PI/14),.61+.25*r*Math.sin(i*Math.PI/14),t);
  for(let j=0;j<28;j++){
    const far=j%2===0?1.22:.97;
    const next=j%2===0?.97:1.22;
    const q=[at(j,.53,.22),at(j,far,.22),at(j+1,next,.22),at(j+1,.53,.22)];
    if(j%4<2)litQuad(...q,cool?'steel':'shop');
    else quad(...q,cool?0x7fadb8:0xca715c);
    litQuad(at(j,.43,.24),at(j,.49,.24),at(j+1,.49,.24),at(j+1,.43,.24),'trim');
  }
  for(let j=-5;j<=5;j++){
    const v=.166-.011*Math.abs(j);
    litQuad(p(.066*j,.1,.22),p(.066*j,v+.10,.22),p(.066*j+.028,v+.1,.22),p(.066*j+.028,.1,.22),j%2?'steel':'lobby');
  }
  for(const k of [-.37,0,.37]){
    beam(p(k,.015,.16),p(k,.015,.98),.078,bronze);
    litQuad(p(k-.06,.0,1),p(k-.06,.02,1),p(k+.06,.02,1),p(k+.06,.0,1),'trim');
  }
}

const terminalFloor=12.18;
// Recess the ground floor by two metres behind the upper slab. Both
// platform islands retain a passage beside the edge of the arrival hall.
const shops=main.slice(0,19).concat(main.slice(34))
  .map(([a,d],i)=>[a-(i===18||i===19?2:0),d]);
// The transfer deck spans the entire open bus station on way 468581498.
// Preserve the platform generator's coach clearances, aisle and canopies.
function terminal(kit){
  const {b,flat,hit,box,lamp,beam,litQuad}=kit;
  const hall=[shops[18],...main.slice(18,35),shops[19]],lo=terminalFloor;
  flat(hall,lo,coal,false);
  edges(b,hall,(i,L,p,band)=>{
    if(i===hall.length-1)return;
    band(0,1,lo-.8,lo+.18,.22,slate);
    lamp(band,0,1,lo-.27,lo-.09,.241,'lobby');
    if(L>13)band(0,1,lo-1.37,lo-.78,.15,coal);
  });
  for(const [a,d,w] of [[21,-38,10],[25,-25,11],[31,-6,7],[36,10,9],[39,21,12],
    [47,42,16],[53,53,17],[91,-36,12],[97,-22,7],[104,-8,17],[111,5,19],
    [122,15,6],[60,47,14],[67,54,8]]){
    const path=mid(a,d,1.49,1.49);
    hit(path,-7,lo);
    box(a-.745,a+.745,-7,lo,d-.745,d+.745,tin);
    box(a-.8,a+.8,1.17,1.46,d-.8,d+.8,brass);
    box(a-.87,a+.87,1.46,1.77,d-.87,d+.87,shadow);
    for(const v of [-.76,.76]){
      const z=d+v;
      litQuad([a-.45,4.16,z],[a-.45,4.42,z],[a+.45,4.42,z],[a+.45,4.16,z],'trim');
      litQuad([a-.21,2.46,z],[a-.21,3.88,z],[a+.21,3.88,z],[a+.21,2.46,z],'steel');
    }
    box(a-w/2,a+w/2,lo-1.21,lo,d-.83,d+.83,slate);
    litQuad([a-w/2,lo-1.23,d-.23],[a+w/2,lo-1.23,d-.23],[a+w/2,lo-1.23,d+.23],[a-w/2,lo-1.23,d+.23],'trim');
  }
  for(let j=0;j<7;j++){
    const d=-36+14*j,l=21.44+j*4.64,r=99.75+j*6.71;
    box(l,r,lo-.41,lo,d-.28,d+.28,slate);
    for(let x=l+5;x<r-7;x+=18){
      for(const a of [x,x+4.6])beam([a,lo-1.76,d],[a,lo-.38,d],.062,slate);
      box(x-.45,x+5.05,lo-2.61,lo-1.58,d-.12,d+.12,shadow);
      for(const z of [d-.14,d+.14]){
        litQuad([x,lo-2.46,z],[x,lo-2.07,z],[x+.48,lo-2.07,z],[x+.48,lo-2.46,z],'lobby');
        litQuad([x+.9,lo-2.3,z],[x+.9,lo-2.15,z],[x+4,lo-2.15,z],[x+4,lo-2.3,z],'steel');
      }
    }
    for(let k=0;k<8;k++){
      const a=l+(r-l)/8*k;
      litQuad([a,lo-.43,d-.11],[a+5.78,lo-.43,d-.11],[a+5.78,lo-.43,d+.11],[a,lo-.43,d+.11],'glass');
    }
  }
  // A row of inset transoms along the arrival hall.
  edges(b,shops,(i,L,p,band)=>{
    if(i!==18)return;
    for(let j=0;j<16;j++){
      const u=j/16;
      beam(p(u,.47,.54),p(u,lo,.54),.21,rim);
      lamp(band,u,u+.046,8.01,9.72,.57,j%3===0?'steel':'lobby');
    }
  });
}

// Split soffits follow the offset in the sixth-floor link. The longest
// span crosses Seongdong overpass. Both piers are outside the carriageway.
const linkFloor=28.45,linkRoof=34.68;
function gallery(kit){
  const {b,beam,box,quad,hit,panel,flat,farBox,lamp,litQuad}=kit;
  const low=linkFloor,h=linkRoof;
  hit(link,low,h);
  flat(link,h,slate);
  flat(link,low,coal,false);
  edges(b,link,(i,L,p,band)=>{
    panel(p,0,1,low,h,0,L>15?1:2,L);
    band(0,1,low,low+1.26,.18,tin);
    band(0,1,h-1.11,h,.21,tin);
    if(L<15)return;
    const n=Math.round(L/2.28);
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n;
      fold(kit,p,u,L,low+1.21,h-1.09,.006,.13,.28,slate);
      if(j%2===0){
        const r=Math.min(1,u+2/n);
        beam(p(u,low+1.28,.08),p(r,h-1.16,.08),.17,slate);
      }
      if(j%5===1)lamp(band,u,v,low+.73,low+.89,.24,'trim');
    }
    lamp(band,0,1,h-.38,h-.22,.29,'steel');
    quad(p(0,low),p(1,low),p(1,low,.19),p(0,low,.19),tin);
  });
  for(const [x,z] of [[117,-43],[172,-42.63],[203,-48],[238,-55.87],[268,-60.54]]){
    const support=mid(x,z,2.62,3.11);
    hit(support,-7,low);
    box(x-1.31,x+1.31,-7,low,z-1.555,z+1.555,stone);
    box(x-1.65,x+1.65,-7,1.65,z-1.93,z+1.93,slate);
    for(const side of [-1,1]){
      beam([x+side,low-6.8,z],[x+6.4*side,low,z],1.11,stone);
      for(const s of [-1,1]){
        const d=z+s*1.57;
        quad([x+side*1.23,1.61,d],[x+side*1.23,low-1.42,d],[x+side*.31,low-1.42,d],[x+side*.31,1.61,d],sand);
      }
    }
    box(x-6.76,x+6.76,low-1.4,low,z-3.77,z+3.77,ivory);
    for(const s of [-1,1]){
      const d=z+s*3.63;
      litQuad([x-5.71,low-1.41,d],[x+5.71,low-1.41,d],[x+5.71,low-1.41,d+.12],[x-5.71,low-1.41,d+.12],'trim');
    }
  }
  farBox(137,-42.7,low,80.24,h-low,10.26,tin,2);
  for(let j=0;j<5;j++)farBox(187.1+j*21,-44.81-j*4.2,low,21.2,h-low,10.73,tin,2);
}

function roofPlant(kit,centres){
  const {b,box,beam,hit}=kit;
  for(const [a,d,y] of centres){
    const path=mid(a,d,17.71,10.91);
    hit(path,y,y+2.97);
    box(a-8.855,a+8.855,y,y+2.97,d-5.455,d+5.455,tin);
    for(const x of [a-4.14,a+4.14]){
      for(const [v,r,hex] of [[0,3.65,slate],[.58,3.17,coal]]){
        addPolyFrustum(b,{cx:x,cz:d,y0:y+2.97+v,y1:y+3.55+v*.38,
          r0:r,r1:r,sides:14,hex});
      }
      for(let i=0;i<5;i++){
        const t=i*Math.PI*.4;
        beam([x,y+3.79,d],[x+2.84*Math.cos(t),y+3.79,d+2.84*Math.sin(t)],.24,slate);
      }
    }
    for(let j=0;j<12;j++){
      const x=a-8.71+j*1.48;
      const vane=(a,v,z)=>[x+a,y+v,d+z];
      kit.quad(vane(0,.23,5.455),vane(0,2.52,5.455),vane(.53,2.52,5.64),vane(.53,.23,5.64),slate);
    }
  }
}

// Reverse setbacks surround a dark glass plinth. The western corner has
// a deep sand coloured wall below a recessed slot and a pale crown.
function terraces(kit){
  const {b,box,quad,beam,farBox,litQuad}=kit;
  const west=[[-131.9,55.22],[-115.72,6.29],[-94.11,6.29],[-94.11,55.22]];
  front(kit,west,11.4,38.29,0,sand);
  front(kit,rect(-127.95,-61.3,52.52,57.74),16.82,32.55,0,sand);
  front(kit,rect(-64.16,51.91,49.28,56.48),16.81,32.55,0,sand);
  front(kit,rect(-109.76,-92.31,-29.49,5.72),21.86,38.87,2,tin);
  front(kit,rect(-123.64,-61.04,5.18,59.48),35.64,57.89,0,pearl);
  front(kit,rect(-57.97,41.12,-8.5,58.92),35.42,53.9,0,ivory);
  front(kit,rect(43.84,65.11,-8.63,52.51),34.14,46.71,2,pearl);
  front(kit,rect(-46.16,19.97,55.9,60.41),6.66,18.34,2,tin);
  front(kit,rect(21.12,55.82,53.44,58.19),8.41,22.27,0,ivory);
  // Pale articulated joints on the projecting crown.
  edges(b,rect(-123.64,-61.04,5.18,59.48),(i,L,p,band)=>{
    const n=Math.ceil(L/5);
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n;
      const hex=[0xe3e0d6,0xede9e3,0xebe7db,0xe7e4dc][(j+2*i)%4];
      band(u,v,35.83,57.56,.104,hex);
      band(u,u+.12/L,35.76,57.62,.117,tin);
    }
    for(let j=0;j<13;j++){
      const y=36.58+1.64*j;
      band(0,1,y,y+.054,.14,tin);
    }
    kit.lamp(band,0,1,35.78,35.88,.13,'shop');
  });
  // Bronze canopies leave a slot for the recessed entry.
  for(const [l,r,d] of [[-120.71,-65.62,57.13],[-38.15,17.91,56.19]]){
    const n=Math.ceil((r-l)/4.9);
    box(l,r,5.9,6.23,d,d+1.46,rim);
    for(let j=0;j<n;j++){
      const a=l+j*(r-l)/n,q=l+(j+1)*(r-l)/n;
      beam([a,5.86,d+1.46],[a,7.23,d-1.87],.098,brass);
      quad([a,5.91,d-2.93],[a,5.91,d],[q,5.91,d],[q,5.91,d-2.93],glass);
      litQuad([a+.28,5.89,d+1.22],[q-.24,5.89,d+1.22],[q-.24,5.89,d+1.37],[a+.28,5.89,d+1.37],'lobby');
    }
  }
  // Separate the service and public roofs. The coping itself is the
  // high point, so keep the ducts just below the west face.
  for(const d of [8.31,27.6,42.31]){
    const l=-51.19;
    box(l,l+72.63,53.9,54.36,d,d+.81,tin);
    for(let j=0;j<11;j++){
      const a=l+2+j*6.61;
      box(a,a+.21,54.35,54.43,d-.01,d+.82,slate);
    }
  }
  box(-43.6,-8.31,53.9,54.72,13.82,22.52,slate);
  kit.hit(rect(-43.6,-8.31,13.82,22.52),53.9,55.71);
  for(let i=0;i<12;i++){
    const a=-43.5+i*2.929;
    quad([a,54.72,14],[a,55.71,18.16],[a+2.81,55.71,18.16],[a+2.81,54.72,14],glass);
    quad([a,55.71,18.16],[a,54.72,22.33],[a+2.81,54.72,22.33],[a+2.81,55.71,18.16],tin);
  }
  // Narrow strip of glass below the eastern end of the crown.
  const ends=[[-39.92,42.13],[35.15,42.13]];
  for(const [a,y] of ends)beam([a,y,59],[a,y+2.75,59],.16,rim);
  for(let j=0;j<34;j++){
    const l=-39.91+j*2.205,r=l+2.11;
    litQuad([l,42.16,59.08],[l,44.82,59.08],[r,44.82,59.08],[r,42.16,59.08],j%5===0?'steel':j%3?'glass':'shop');
  }
  box(-40,35,41.86,42.12,58.93,59.48,stone);
  box(-40,35,44.82,45.33,58.79,59.48,ivory);
  for(let j=0;j<36;j++){
    const x=-45.42+j*1.83;
    beam([x,6.97,60.63],[x,18.28,60.63],.095,slate);
  }
  // The street corner frame faces down the cross street.
  const len=Math.hypot(16.18,48.93);
  banner(kit,-124.71,33.48,16.18/len,-48.93/len,15.11,14.67,18.83,false);
  banner(kit,-72.11,57.91,-1,0,17.65,8.78,15.42,true);
  for(const [a,r,d] of [[-123.12,-62.71,59.39],[-57.8,40.48,58.81]]){
    for(const h of [35.2,35.46]){
      const z=h===35.2?d-2.28:d-.31;
      litQuad([a,h,z],[r,h,z],[r,h,z+.12],[a,h,z+.12],h===35.2?'lobby':'trim');
    }
  }
  // Recessed wall facing the KTX station. The third floor ends short of
  // the station building so its own elevated concourse remains untouched.
  front(kit,rect(-83.73,-12.36,-43.31,-39),12.45,25.25,2,glass);
  for(let k=0;k<17;k++){
    const x=-83.24+k*4.38;
    beam([x,12.47,-43.55],[x,25.23,-43.55],.14,slate);
  }
  quad([-87,18.1,-43],[-87,18.1,-48],[-8,18.1,-48],[-8,18.1,-43],glass);
  for(let j=0;j<11;j++){
    const x=-86.45+j*7.72;
    beam([x,17.98,-47.82],[x,21.62,-43.35],.095,tin);
    beam([x,17.98,-47.82],[x,17.98,-43.19],.15,slate);
    litQuad([x,17.95,-46.92],[x+5.17,17.95,-46.92],[x+5.17,17.95,-46.69],[x,17.95,-46.69],'lobby');
  }
  farBox(-92.34,32.3,35.64,62.6,22.25,54.3,pearl);
  farBox(-8.43,25.21,35.42,99.09,18.48,67.42,ivory);
  farBox(-101.4,-11.9,21.86,16.8,17.01,35,tin,2);
}

// The ninth floor opens north towards the railway. The timber towers run
// along the parapet. The play court opens beyond the sheltered walkway.
const gardenY=46.71;
function elephant({b,beam,hit,face,litQuad},a,d){
  const wood=0xb88a54,grey=0x988970;
  const at=(x,y,z)=>[a+x,gardenY+y,d+z];
  const oval=(x,y,z,rx,ry,rz,colour,n=10,skin)=>{
    const p=(i,j)=>{
      const u=2*Math.PI*i/n,v=(j/5-.5)*Math.PI;
      return at(x+rx*Math.cos(u)*Math.cos(v),y+ry*Math.sin(v),z+rz*Math.sin(u)*Math.cos(v));
    };
    for(let i=0;i<n;i++){
      b.pushTri(0,at(x,y-ry,z),p(i,1),p(i+1,1),colour);
      for(let j=1;j<4;j++){
        const pts=[p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)];
        if(skin!=null)face(pts,skin+(i%4)*16,353+(3-j)*10,16,10);
        else b.pushQuad(0,...pts,colour);
      }
      if(skin==null)b.pushTri(0,p(i,4),at(x,y+ry,z),p(i+1,4),colour);
      else if(i%2===0)face([at(x,y+ry,z),p(i+2,4),p(i+1,4),p(i,4)],skin+6*i%42,353,19,8);
    }
  };
  // Radial joints pick out the footprint against the pale roof terrace.
  const arc=(i,r,h)=>at(.54+11.83*r*Math.cos(i*Math.PI/16),h,8.23*r*Math.sin(i*Math.PI/16));
  for(let i=0;i<32;i++){
    const ring=(l,r,h)=>[arc(i,l,h),arc(i+1,l,h),arc(i+1,r,h),arc(i,r,h)];
    b.pushTri(0,at(.54,.083,0),arc(i+1,.72,.083),arc(i,.72,.083),0x746f66);
    face(ring(.72,.96,.083),128,352,64,32);
    b.pushQuad(0,...ring(.96,1,.083),i%2?slate:stone);
    if(i%4===2)litQuad(...ring(.71,.73,.118),'shop');
  }
  oval(-2,2.58,0,5.51,3.68,3.51,wood,20,0);
  oval(3.16,3.56,0,2.91,2.74,2.78,grey,24,64);
  for(const k of [-1,1]){
    // A folded fan with a tapered lower lobe. The inner rim projects
    // farther than the root just behind the cheek.
    const ear=[[3.03,5.69,1.78],[2.21,6.14,1.66],[.81,6.27,1.84],[-.71,5.8,2.33],
      [-1.24,5.23,2.95],[-1.05,4.35,3.36],[-.59,3.4,3.66],[.21,2.81,3.77],
      [1.16,2.37,3.43],[1.71,2.88,3.19],[2.51,3.21,2.99],[3.06,4.67,2.43]];
    const hub=at(2.37,4.53,2.93*k);
    const flap=(j,t,q=0)=>{
      const [u,y,v]=ear[j%ear.length];
      return at(2.37+(u-2.37)*t,4.53+(y-4.53)*t,(2.93+(v-2.93)*t+q)*k);
    };
    for(let j=0;j<ear.length;j++){
      const edge=k>0?j:j+1,next=k>0?j+1:j;
      const q=i=>flap(i,.83,.24+(i%2)*.13);
      if(j%2===0){
        const inner=k>0?[hub,q(j),q(j+1),q(j+2)]:[hub,q(j+2),q(j+1),q(j)];
        face(inner,67+j*3,353,16,28);
      }
      face([q(edge),flap(edge,1),flap(next,1),q(next)],64+j*4,355,9,23);
      b.pushQuad(0,flap(edge,1),flap(edge,.82,-.59),flap(next,.82,-.59),flap(next,1),rim);
    }
    // Three concentric inlays follow the cheek instead of spherical eyes.
    const eye=(i,r,h)=>{
      const t=k*i*Math.PI/6,u=Math.cos(t)*r,v=Math.sin(t)*r;
      return at(4.83-.81*u+h*.59,4.16+v,k*(2.079+.59*u+h*.81));
    };
    for(let j=0;j<12;j++){
      for(const [r,R,h,t,hex] of [[.27,.36,.053,.024,0x6b543e],[.153,.27,.086,.053,0xd5af66]]){
        b.pushQuad(0,eye(j,r,h),eye(j,R,t),eye(j+1,R,t),eye(j+1,r,h),hex);
      }
      b.pushTri(0,eye(0,0,.105),eye(j,.153,.086),eye(j+1,.153,.086),0x282524);
    }
    oval(-4.91,1.31,k*2,2.38,1.49,1.45,grey,12,64);
    oval(2.97,.89,k*2.37,2.97,1.16,1.33,grey,12,64);
    for(let j=0;j<3;j++)oval(5.63,.53,k*(1.9+.42*j),.32,.28,.24,stone,6);
    const tusk=i=>at(5.12+i*.61,2.71-.38*i+.055*i*i,k*(1.26+.086*i));
    for(let i=0;i<6;i++)beam(tusk(i),tusk(i+1),.271-.035*i,pearl);
  }
  const trunk=[[5.37,3.91],[5.87,3.46],[6.37,2.87],[6.93,2.39],[7.53,2.18],
    [8.08,2.11],[8.72,2.21],[9.22,2.44],[9.56,2.83],[9.74,3.21]];
  const ring=(i,j)=>{
    const [x,h]=trunk[i],q=j*Math.PI/4,r=.917-i*.07;
    const [l,y]=trunk[Math.max(i-1,0)],[u,v]=trunk[Math.min(i+1,trunk.length-1)];
    const t=Math.atan2(v-y,u-l);
    return at(x+Math.sin(t)*r*Math.cos(q),h-Math.cos(t)*r*Math.cos(q),r*Math.sin(q));
  };
  for(let j=0;j<8;j++){
    for(let i=0;i+1<trunk.length;i++){
      face([ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1)],64+4*j,353+2*i,14,11);
    }
    b.pushTri(0,ring(9,j),ring(9,j+1),at(9.67,3.07,0),coal);
  }
  hit(mid(a-1,d,12.84,7.04),gardenY,gardenY+6.3);
  hit(mid(a+7.23,d,4.98,3.68),gardenY+1.21,gardenY+3.58);
}

function garden(kit){
  const {b,beam,box,quad,flat,hit,litQuad,farBox,planter}=kit;
  const platform=[[-91.6,-41.53],[-6.97,-39.91],[-3.42,-33.93],[-.94,-37.36],
    [2.86,-37.41],[-1.51,-45.98],[27.37,-45.77],[29.42,-41.93],
    [42.61,-41.47],[42.61,-8.53],[-91.6,-8.53]];
  const y=gardenY;
  front(kit,platform,32.46,y,0,stone);
  flat(platform,y+.05,0xb9ad97);
  edges(b,platform,(i,L,p,band)=>{
    if(i===9)return;
    band(0,1,y,y+.35,.09,slate);
    for(const h of [.46,1.31])beam(p(0,y+h),p(1,y+h),.065,bronze);
    const n=Math.ceil(L/3.1);
    for(let k=0;k<n;k++){
      const u=k/n;
      beam(p(u,y+.21),p(u,y+1.36),.081,rim);
      if(k%4===0){
        litQuad(p(u,y+.4,.12),p(u,y+.66,.12),p(u+.69/L,y+.66,.12),p(u+.69/L,y+.4,.12),'shop');
        litQuad(p(u,y+.41,-.11),p(u,y+.64,-.11),p(u+.69/L,y+.64,-.11),p(u+.69/L,y+.41,-.11),'lobby');
      }
    }
  });
  front(kit,rect(-90.94,-56.8,-13.84,6.58),y,53.76,0,ivory);
  front(kit,rect(-37.41,-13.38,-20.67,-7.71),y,54.91,0,ivory);
  front(kit,rect(-8.31,7.73,-11.92,-6.71),y,51.38,1,glass);
  box(-9.01,8.23,51.21,51.64,-14.14,-9.37,stone);
  litQuad([-8,y+4.47,-13.24],[-8,y+4.47,-13.52],[7,y+4.47,-13.52],[7,y+4.47,-13.24],'lobby');
  for(const [a,q,d] of [[-82,-58,-13.92],[-53,-40,-8.61],[10,36,-8.6]]){
    box(a,q,y,y+4.88,d,d+.26,rim);
    const n=Math.ceil((q-a)/1.63);
    for(let j=0;j<n;j++){
      const x=a+(q-a)*j/n,e=a+(q-a)*(j+1)/n;
      litQuad([x,y+.21,d-.05],[x,y+4.51,d-.05],[e-.09,y+4.51,d-.05],[e-.09,y+.21,d-.05],
        j%6===0?'lobby':j%3?'steel':'shop');
    }
  }
  elephant(kit,16.11,-28.76);
  for(const [a,d,r] of [[-58,-33.17,4.77],[-17,-33.17,4.48]]){
    const ring=(j,h,offset=0)=>{
      const t=j*Math.PI/16,R=r*(1-.163*Math.cos(.71*h))-.02*h+offset;
      return [a+R*Math.cos(t),y+h,d+R*Math.sin(t)];
    };
    addPolyFrustum(b,{cx:a,cz:d,y0:y,y1:y+2.93,r0:r*.56,r1:r*.83,sides:14,hex:rim});
    addPolyFrustum(b,{cx:a,cz:d,y0:y+2.91,y1:y+3.17,r0:r*1.08,r1:r*1.08,sides:18,hex:bronze});
    const circle=Array.from({length:16},(_,i)=>[a+r*Math.cos(i*Math.PI/8),d+r*Math.sin(i*Math.PI/8)]);
    hit(circle,y,y+7.52);
    for(let j=0;j<32;j++){
      const h=7.34+.46*Math.sin(j*Math.PI*.25);
      for(const [l,v] of [[.04,3.21],[3.21,h]]){
        if(j>6&&j<10&&l<1)continue;
        beam(ring(j,l),ring(j,v),.137,j%3?0xb47a42:brass);
      }
      for(const h of [3.29,6.62]){
        quad(ring(j,h),ring(j,h+.19),ring(j+1,h+.19),ring(j+1,h),rim);
        if(j%3===0)litQuad(ring(j,h-.13,.21),ring(j,h+.03,.21),ring(j+1,h+.03,.21),ring(j+1,h-.13,.21),h<4?'lobby':'shop');
      }
    }
    planter(a-2.26,d-2.28,y+3.17,4.52,4.56,2);
  }
  const p=(u,v,h)=>[-58+41*u,y+h,-33.17+v];
  for(let i=0;i<21;i++){
    const a=i/21,v=(i+1)/21;
    quad(p(a,-1.37,3.14),p(v,-1.37,3.14),p(v,1.37,3.14),p(a,1.37,3.14),i%2?bronze:brass);
    for(const k of [-1.31,1.31]){
      beam(p(a,k,3.1),p(a,k,4.57),.06,rim);
      if(i%3===1)litQuad(p(a,k*1.06,3.27),p(a,k*1.06,3.4),p(v,k*1.06,3.4),p(v,k*1.06,3.27),'shop');
    }
  }
  for(const k of [-1.32,1.32]){
    beam(p(0,k,4.59),p(1,k,4.59),.12,bronze);
    beam(p(0,k,3.12),p(1,k,3.12),.24,rim);
  }
  const outline=[[0,-1.37],[1,-1.37],[1,1.37],[0,1.37]].map(([u,v])=>{
    const [a,,d]=p(u,v,0);
    return [a,d];
  });
  hit(outline,y+2.87,y+4.57);
  for(const [x,z] of [[-89,-39],[-87,-24],[-49,-39],[-39,-39],[-30,-39],
    [-8,-39],[32,-37],[32,-19],[-55,-15]]){
    planter(x,z,y+.05,7.09,4.29,3);
    hit(mid(x+3.54,z+2.14,7.09,4.29),y,y+.84);
  }
  farBox(-25,-25,32.46,133,14.25,32,ivory);
  farBox(16,-29,y,13.2,6.3,6.7,bronze);
  for(const a of [-58,-17])farBox(a,-33.17,y,9.13,7.67,9.13,brass);
}

// The roof above the coach bays has a long rounded light well. Leave the
// public court and the aquarium service terrace on opposite sides of it.
function eastRoof(kit){
  const {b,box,quad,flat,face,hit,farBox}=kit;
  const roof=[[41.61,-40.63],[91.71,-40.63],[105.23,-32.52],[121.67,.29],
    [121.67,18.96],[140.59,50.7],[63.31,50.7],[63.31,-8.47],[41.61,-8.47]];
  const h=46.69;
  front(kit,roof,32.46,h,0,stone);
  edges(b,roof,(i,L,p,band)=>{
    band(0,1,h-.39,h,.23,ivory);
    if(i===7||L<11)return;
    const n=Math.ceil(L/6.1);
    for(let j=0;j<n;j++)band(j/n,j/n+.123/L,33,h,.097,tin);
  });
  const light=[];
  for(let j=0;j<18;j++){
    const v=j*Math.PI/9;
    light.push([83.35+23.73*Math.cos(v),-1.2+9.61*Math.sin(v)]);
  }
  flat(light,h+1.31,tin);
  hit(light,h,h+1.31);
  edges(b,light,(i,L,p,band)=>{
    band(0,1,h,h+.78,.18,rim);
    band(0,1,h+.78,h+1.31,.05,pearl);
    const q=x=>p(x,h+1.32);
    const inner=([a,,d])=>[83.35+.91*(a-83.35),h+2.81,-1.2+.91*(d+1.2)];
    const apex=[83.35,h+4.1,-1.2];
    face([q(1),inner(q(1)),inner(q(0)),q(0)],(i%6)*32,192,32,32);
    b.pushTri(0,inner(q(1)),apex,inner(q(0)),i%2?0x9ac0c7:tin);
  });
  for(const [a,q,d] of [[44,92,-16.12],[67,109,20.78],[73,120,36.44]]){
    box(a,q,h,h+1.36,d,d+2.1,tin);
    for(let x=a+.73;x<q-2;x+=4.93){
      quad([x,h+1.36,d],[x,h+1.36,d+2.1],[x+.13,h+1.58,d+2.1],[x+.13,h+1.58,d],slate);
      quad([x+.13,h+1.58,d],[x+.13,h+1.58,d+2.1],[x+.27,h+1.36,d+2.1],[x+.27,h+1.36,d],tin);
    }
  }
  farBox(82.72,5,32.46,80.92,h-32.46,91.29,ivory);
  farBox(129,39,32.46,18.9,h-32.46,21.1,stone);
}

async function department(){
  const kit=kitAt(145675,187347,axis);
  const {b,flat,hit,panel,farBox,write}=kit;
  hit(main,terminalFloor,32.46);
  hit(shops,-7,terminalFloor);
  flat(main,32.46,stone);
  edges(b,main,(i,L,p,band)=>{
    panel(p,0,1,terminalFloor,32.46,0,0,L);
    band(0,1,32.17,32.46,.08,ivory);
    if(i>=19&&i<=33){
      panel(p,0,1,14.61,29.55,.17,3,L);
      for(const y of [14.41,18.21,22.05,25.99,29.55]){
        band(0,1,y,y+.64,.28,tin);
        kit.lamp(band,0,1,y+.64,y+.81,.28,y<22?'glass':'shop');
      }
    }
  });
  edges(b,shops,(i,L,p,band)=>band(0,1,-7,.28,0,slate));
  lobby(kit,shops,-.31,16.83,new Map([[2,[.66]],[12,[.28]],[18,[.42]],[22,[.43]],[24,[.53]]]));
  terminal(kit);
  front(kit,[[-110.73,48.05],[-87.5,-40.3],[42,-40.41],[91,-35],[122,29.42],[102,51.28]],32.46,45.1,3,slate);
  front(kit,rect(-91.63,-55.64,-11.63,6.58),36.19,46.71,0,ivory);
  eastRoof(kit);
  garden(kit);
  terraces(kit);
  gallery(kit);
  roofPlant(kit,[[56,-29,46.69],[82,-29,46.69],[102,28,46.69]]);
  farBox(-29,6,-7,130,39.46,92,ivory,1);
  farBox(-107,27.32,-7,25,39.46,58,glass,1);
  farBox(77,5,terminalFloor,77,20.28,95,slate,1);
  farBox(124,41,terminalFloor,38,20.28,30,ivory);
  farBox(-73.63,-3.63,32.46,35.49,21.3,18.36,ivory);
  farBox(56.3,21.89,32.46,24.1,14.25,61.01,sand);
  await write({...credit,id:'daegu-transfer-store',name:'대구신세계',title:'Shinsegae Daegu',
    top:57.89,dem:55.22,plan:main,radius:293,treeRadius:49});
}


// The annex has an open car park at the third level. The west side of
// the sixth floor carries a long moving walk to the shopping halls.
const carRoof=11.56,annexFloor=27.66;
function carPark(kit){
  const {b,flat,hit,farBox,beam,quad,box,lamp,panel,litQuad}=kit;
  const top=carRoof;
  hit(annex,-7,top);
  flat(annex,top,slate);
  edges(b,annex,(i,L,p,band)=>{
    const n=Math.max(1,Math.round(L/6.1));
    const drive=i===2||i===8||i===16;
    band(0,1,-7,top,0,shadow);
    panel(p,0,1,-.77,top,.047,3,L);
    for(let j=0;j<3;j++){
      const y=top-(3-j)*3.95;
      band(0,1,y+2.83,y+3.95,.22,stone);
      band(0,1,y+.81,y+1.01,.29,tin);
      for(let k=0;k<n;k++){
        const u=k/n,v=(k+1)/n;
        band(u,v,y+2.66,y+2.83,.16,coal);
        band(u,u+.52/L,y,y+3.95,.35,slate);
        lamp(band,u+.12/n,v-.17/n,y+2.31,y+2.43,.381,(j+k)%5===0?'lobby':'glass');
        if(j>0||i!==0)for(const d of [0,.44]){
          const r=u+d/n,q=r+.24/n;
          quad(p(r,y+.87,.28),p(q,y+2.85,.35),p(q+.22/L,y+2.85,.35),p(r+.22/L,y+.87,.28),tin);
        }
      }
    }
    if(drive){
      const c=i===2?.42:.53;
      const u=d=>c+d/L;
      band(u(-6.11),u(6.11),-2,3.43,.41,coal);
      band(u(-.41),u(.41),-1.83,3.44,.44,ivory);
      band(u(-6.21),u(6.21),3.44,4.03,.46,slate);
      for(const k of [-1,1])lamp(band,u(2.88*k-.84),u(2.88*k+.84),3.59,3.92,.49,k>0?'red':'glass');
    }
    beam(p(0,top+1),p(1,top+1),.083,tin);
    for(let j=0;j<n;j++)beam(p(j/n,top),p(j/n,top+1),.11,tin);
  });
  // Two banks of 25 charge spaces on the open third-floor deck.
  // Slot locations and the marker colours are estimates.
  const stripe=(x,z,w,l,c=pearl)=>quad([x,top+.031,z],[x,top+.031,z+l],
    [x+w,top+.031,z+l],[x+w,top+.031,z],c);
  for(const [start,d,n,charge] of [[33,-18.78,25,true],[33,-2.8,25,true],[33,13.79,33,false],
    [110.36,-25.7,8,false],[110.36,-1.56,8,false]]){
    for(let i=0;i<n;i++){
      const a=start+i*3.03;
      stripe(a,d,.095,5.58);
      if(i===n-1)stripe(a+3.03,d,.095,5.58);
      stripe(a,d+5.58,3.12,.12);
      stripe(a+.12,d+4.59,2.87,.096);
      for(const x of [a+.39,a+1.99]){
        const p=(l,z,h)=>[x+l,top+h,d+z];
        quad(p(0,4.31,0),p(0,4.43,.16),p(.69,4.43,.16),p(.69,4.31,0),coal);
        quad(p(0,4.43,.16),p(0,4.55,0),p(.69,4.55,0),p(.69,4.43,.16),slate);
        for(const q of [0,.69])b.pushTri(0,p(q,4.31,0),p(q,4.43,.16),p(q,4.55,0),brass);
      }
      if(!charge)continue;
      const tile=(u,v)=>[a+u,top+.053,d+v];
      kit.face([tile(.21,.12),tile(.21,4.2),tile(2.92,4.2),tile(2.92,.12)],32,352,32,32);
      const u=a+1.53;
      box(u-.24,u+.24,top,top+1.26,d+5.11,d+5.46,ivory);
      litQuad([u-.16,top+.8,d+5.09],[u-.16,top+1.17,d+5.09],
        [u+.16,top+1.17,d+5.09],[u+.16,top+.8,d+5.09],'steel');
    }
  }
  for(const x of [30.06,52.63,75.42,134.77]){
    for(const z of [-10.61,7.83]){
      const pool=(a,d)=>[x+5.67*a,top+.017,z+4.27*d];
      kit.face([pool(-1,-1),pool(-1,1),pool(1,1),pool(1,-1)],0,352,32,32);
      beam([x,top,z],[x,top+4.61,z],.083,slate);
      box(x-.91,x+.91,top+4.5,top+4.88,z-.34,z+.34,tin);
      for(const d of [z-.35,z+.35]){
        litQuad([x-.82,top+4.51,d],[x-.82,top+4.72,d],
          [x+.82,top+4.72,d],[x+.82,top+4.51,d],'lobby');
      }
      litQuad([x-.89,top+4.47,z-.29],[x+.89,top+4.47,z-.29],
        [x+.89,top+4.47,z+.29],[x-.89,top+4.47,z+.29],'trim');
    }
  }
  // A low dark screen shelters the eastern row of cars.
  hit(rect(87.6,124.01,-7.4,5.89),top+3.55,top+3.84);
  for(const x of [89.7,105.4,120.6]){
    for(const d of [-6.14,4.32]){
      box(x-.12,x+.12,top,top+3.68,d-.13,d+.13,slate);
      beam([x,top+3.39,d-.74],[x,top+3.67,d+1.53],.13,tin);
    }
  }
  for(let i=0;i<15;i++){
    const l=87.6+i*2.43,r=l+2.38;
    quad([l,top+3.55,-7.4],[l,top+3.84,5.89],[r,top+3.84,5.89],[r,top+3.55,-7.4],i%3?coal:0x353e48);
    if(i%3===0)litQuad([l,top+3.52,-6],[r,top+3.52,-6],[r,top+3.52,-5.81],[l,top+3.52,-5.81],'shop');
  }
  for(const [a,d] of [[47,-21],[115,-28.41]]){
    const path=mid(a,d,18.3,5.12);
    front(kit,path,top,top+4.97,3,slate);
    for(let j=0;j<7;j++)box(a-7.82+2.31*j,a-6.14+2.31*j,top+4.97,top+5.25,d-1.71,d+1.71,tin);
  }
  farBox(0,-2,-7,286,top+7,41,slate,3);
}

function travelator(kit){
  const {b,flat,panel,box,hit,farBox,beam,lamp,litQuad}=kit;
  const lo=annexFloor,h=linkRoof-.79;
  const path=[[-144.59,-12.24],[-129.03,-12.24],[-126.85,-11.88],[-119.7,-11.88],
    [-119.7,-1.08],[-126.85,-1.08],[-129.03,-1.18],[-144.59,-1.18]];
  flat(path,lo,slate,false);
  flat(path,h,tin);
  hit(path,lo,h);
  edges(b,path,(i,L,p,band)=>{
    if(i===7||i===3)return;
    panel(p,0,1,lo,h,0,1,L);
    const n=Math.max(1,Math.round(L/2.61));
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      beam(p(l,lo,.08),p(l,h,.08),.11,tin);
      beam(p(l,lo+1.14,.08),p(r,h-.61,.08),.12,tin);
      if(j%4===1)lamp(band,l,r,lo+1.07,lo+1.24,.21,'trim');
    }
    band(0,1,lo,lo+1.07,.19,stone);
    band(0,1,h-.58,h,.16,pearl);
  });
  {
    const x=-132,z=-6.95;
    hit(mid(x,z,2.05,3.22),carRoof,lo);
    box(x-1.025,x+1.025,carRoof,lo,z-1.61,z+1.61,stone);
    box(x-2.71,x+2.71,lo-1.11,lo,z-4.74,z+4.74,ivory);
    for(const d of [z-4,z+4]){
      litQuad([x-2.37,lo-1.12,d],[x+2.37,lo-1.12,d],[x+2.37,lo-1.12,d+.18],[x-2.37,lo-1.12,d+.18],'shop');
    }
  }
  farBox(-132.1,-6.74,lo,24.96,h-lo,11,tin,2);
}

// The mast lamps leave small warm pools on the asphalt. The last rows of
// this atlas are free here because the garden belongs to the other mesh.
function parkingPaint(x,y){
  if(y<352)return materials(x,y);
  const u=(x%32-15.5)/16,v=(y-367.5)/16;
  const spot=Math.max(0,1-u*u-v*v)**2;
  if(x<32)return [[99,110,115],[166,146,111].map(q=>q*spot*.75)];
  if(x<64)return [[83,139,142],[57,92,86].map(q=>q*(.24+.32*spot))];
  return shopCladding(x,y);
}
async function famille(){
  const kit=kitAt(146060,187151,eastAxis,parkingPaint);
  const {b,hit,panel,flat,gate,box,lamp,litQuad,beam,farBox,write}=kit;
  carPark(kit);
  travelator(kit);
  const top=40.44;
  const base=[[-122.3,-22.69],[-102.1,-26.41],[-55.72,-26.41],[-55.72,-25.97],
    [-13.49,-25.97],[-13.49,-26.39],[23.81,-26.39],[23.81,20.51],[-122.3,21.12]];
  front(kit,base,carRoof,27.71,3,slate);
  edges(b,base,(i,L,p,band)=>{
    const n=Math.max(1,Math.round(L/2.94));
    for(const h of [carRoof,15.53,19.47,23.33]){
      band(0,1,h,h+.73,.27,ivory);
      lamp(band,0,1,h+2.84,h+2.94,.23,'steel');
    }
    for(let j=0;j<n;j++){
      const u=j/n;
      fold(kit,p,u,L,carRoof,27.71,.007,.18,.46,tin);
      if(i%2===0&&L>3)fold(kit,p,u,L,carRoof,27.71,.13,.076,.51,stone);
    }
  });
  front(kit,base,27.71,34.36,0,ivory);
  // The seventh floor steps down in three bays towards the east deck.
  const bays=[[-120.98,-69.13,-21.93,20.47,top],[-68.76,-21.73,-23.61,19.93,39.83],
    [-21.21,23.22,-24,18.1,38.68]];
  for(const [a,q,d,r,h] of bays){
    const shape=rect(a,q,d,r);
    front(kit,shape,34.36,h-.16,0,stone);
    edges(b,shape,(i,L,p,band)=>{
      band(0,1,h-.16,h,0,ivory);
      kit.quad(p(0,h),p(0,h,-.72),p(1,h,-.72),p(1,h),ivory);
      band(0,1,h-.16,h,-.72,slate);
    });
    hit(shape,h-.16,h);
    for(let j=1;j<5;j++){
      const x=a+(q-a)*j/5;
      kit.quad([x,h-.12,d+.76],[x,h-.12,r-.76],[x+.16,h-.12,r-.76],[x+.16,h-.12,d+.76],slate);
    }
    farBox((a+q)/2,(d+r)/2,34.36,q-a,h-34.36,r-d,ivory);
  }
  // Display windows alternate with panels of vertical opal glass.
  for(const [a,q,d] of [[-122.1,-86.81,22.07],[-85.04,-43.2,21.94],[-41.3,-14.8,21.75],[-13.21,23.46,21.6]]){
    const path=rect(a,q,d-2.3,d);
    front(kit,path,26.51,34.91,2,tin);
    const n=Math.ceil((q-a)/2.71);
    for(let j=0;j<=n;j++){
      const x=a+(q-a)*j/n;
      beam([x,26.52,d+.16],[x,34.91,d+.16],.122,tin);
      if(j<n&&j%2){
        const far=x+(q-a)/n-.11;
        litQuad([x+.12,29,d+.13],[x+.12,32.69,d+.13],[far,32.69,d+.13],[far,29,d+.13],j%3?'shop':'glass');
      }
    }
  }
  // Drainage valleys and the low service rails run across the flat roofs.
  for(const [x,z,h] of [[-109.81,4.17,top],[-41.1,-18.4,39.83],[3.54,-17,38.68]]){
    box(x-6.27,x+6.27,h-.16,h-.04,z-2.48,z+2.48,slate);
    for(let i=0;i<16;i++){
      const a=x-6.19+i*.78;
      box(a,a+.56,h-.04,h-.01,z-2.35,z+2.35,i%2?coal:slate);
    }
    for(const d of [z-2.26,z+2.26]){
      kit.quad([x-6.29,h-.03,d],[x-6.29,h,d+.11],[x+6.29,h,d+.11],[x+6.29,h-.03,d],tin);
    }
  }
  const doors=[[-102.48,15.91,22.83],[-54.72,14.83,22.69],[-9.2,14.07,22.64]];
  for(const [x,d,r] of doors){
    const hall=rect(x-8.27,x+8.27,d,r),h=x< -100 ? 18.33 : 24.59;
    hit(hall,-7,h);
    flat(hall,h,tin);
    edges(b,hall,(i,L,p,band)=>{
      if(i===0)return;
      panel(p,0,1,-7,1.62,0,3,L);
      panel(p,0,1,-1.31,h,.05,1,L);
      if(i===2)gate(p,band,L,.5,-.31,.24);
      for(let j=0;j<7;j++)beam(p(j/7,-.51,.19),p(j/7,h,.19),.13,tin);
      band(0,1,h-1,h,.21,ivory);
    });
    box(x-7.51,x+7.51,7.22,8,r-.48,r+2.21,stone);
    kit.quad([x-7.51,7.22,r],[x+7.51,7.22,r],[x+7.51,7.22,r+2.21],[x-7.51,7.22,r+2.21],stone);
    for(const k of [-6.21,6.21]){
      beam([x+k,8,r+2.05],[x+k,10.39,r],.094,rim);
      litQuad([x+k-.72,7.19,r+1.9],[x+k+.72,7.19,r+1.9],
        [x+k+.72,7.19,r+2.04],[x+k-.72,7.19,r+2.04],'lobby');
    }
    farBox(x,(d+r)/2,-7,16.54,h+7,r-d,tin,1);
  }
  // The bridge landing and stair rise above the western parking wing.
  const stair=rect(-144.1,-122.01,1.39,19.51);
  front(kit,stair,carRoof,27.37,2,tin);
  for(let i=0;i<4;i++){
    const h=carRoof+3.76*i;
    box(-144.46,-122,h+3.29,h+3.68,19.39,19.79,ivory);
    beam([-143.11,h+.22,19.63],[-124.1,h+3.4,19.63],.133,rim);
  }
  farBox(-49.25,-2.4,carRoof,146.11,22.8,46.1,slate,3);
  farBox(-133.05,10.45,carRoof,22.09,15.81,18.12,tin,2);
  // The main building already replaces the complete map bridge. Keep the
  // annex exclusion inside that landing, without changing the collision.
  const plan=annex.map(([a,d],i)=>[a+(i>=3&&i<=5?1.21:0),d]);
  await write({...credit,id:'daegu-transfer-famille',name:'대구신세계 파미에타운',title:'Famille Town, Shinsegae Daegu',
    top,dem:56.01,plan,radius:157,treeRadius:21});
}

await department();
await famille();
