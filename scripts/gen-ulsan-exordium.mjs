// Iaan Taehwagang Exordium. Towers face the river on Gangbuk-ro, Ulsan.
// Four measured corners per tower, then the facade returns fitted from photos.
import {addBox,addQuad,addStrut} from './lib/heritage-park-kit.mjs';
import {edges,roof,shadow,silver} from './lib/residential-shell.mjs';
import {highriseAtlas} from './lib/highrise-atlas.mjs';

const id='ulsan-exordium',x=206876,z=223385,top=201,deck=23.9;
const kit=highriseAtlas(x,{glass:[62,86,98],trim:[228,210,173],occupancy:.17});
const {b,panes,lamp,litQuad}=kit;
const ivory=0xeee9de,cream=0xd8d1c3,bronze=0x625955,ash=0x908a85,teal=0x38555b,metal=0xaaa8a2;
// OpenStreetMap contributors, ODbL. The smaller tower to the west is separate.
const bases=[
  [[-47.6,20.4],[-46.4,-25.4],[-3.4,-24.2],[-4.6,21.6]], // 1409776661
  [[4.1,23.2],[5.3,-22.6],[48.4,-21.4],[47.1,24.4]], // 1409776660
];
const [w,e]=bases;
const plan=[w[0],w[1],w[2],e[1],e[2],e[3],e[0],[4.15,20.1],[-4.55,19.9],w[3]];
const coll=[{pts:plan,h:deck}],far=[['b',0,-7,0,94,deck+7,44,-.028,ash]],walls=[2];
const shaft=[
  [-20,-15.5],[-13,-15.5],[-13,-21.5],[-4,-21.5],[-4,-18],[6.1,-18],[6.1,-20.9],
  [14.3,-20.9],[14.3,-15.8],[20.1,-15.8],[20.1,-5.7],[18.7,-5.7],[18.7,6.2],
  [20.4,6.2],[20.4,14.2],[14.4,14.2],[14.4,18.5],[7.4,18.5],[6.7,20.4],
  [-5.8,20.4],[-5.8,18.7],[-14.1,18.7],[-14.1,14.7],[-20,14.7],[-20,5.4],
  [-18.4,5.4],[-18.4,-5.6],[-20,-5.6],
];
const penthouse=[
  [-16.5,-12],[-9.2,-12],[-9.2,-18.1],[7,-18.1],[7,-14.2],[15.9,-14.2],
  [15.9,-6],[18,-6],[18,7.2],[13.9,13.8],[5.9,17.1],[-5.9,17.1],[-13.9,13.8],[-17.7,7.2],
  [-17.7,-5.8],[-16.5,-5.8],
];
const rise=(191.5-deck)/49,gap=deck+14*rise,ledge=deck+44*rise;
function podium(){
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,-7,deck,0,ash);
    const n=Math.ceil(len/4.02),front=[5,7,9].includes(i);
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      const frame=.19/len;
      if(j%3===2||i===7)lamp(band,l,r,-1.5,4.48,.13,'shop');
      else band(l,r,-1.5,4.48,.13,teal);
      band(l,l+frame,-1.6,4.5,.18,metal);
      if(i!==7)for(let k=0;k<3;k++){
        const y=5.12+k*3.71;
        const left=l+.31/n,right=l+.72/n;
        if((j+3*k)%7===1)lamp(band,left,right,y,y+2.77,.12,'steel');
        else band(left,right,y,y+2.77,.12,shadow);
        band(left-frame,left,y,y+2.77,.14,cream);
      }
    }
    for(let k=0;k<4;k++){
      const y=4.64+3.71*k;
      band(0,1,y,y+.39,.23,cream);
    }
    band(0,1,16.21,deck,.16,cream);
    band(0,1,17.9,20.1,.18,shadow);
    for(let j=0;j<n;j++){
      const l=j/n;
      band(l,l+.24/len,17.81,20.1,.24,silver);
      if((i+j)%3===1)lamp(band,l+.28/len,(j+1)/n,18.05,19.98,.2,'glass');
    }
    band(0,1,22.38,23.67,.21,teal);
    band(0,1,23.67,24.46,.32,bronze);
    if(front)lamp(band,0,1,22.05,22.27,.23,'shop');
    if(len>20){
      for(const t of [.1,.79]){
        const r=t+4/len;
        band(t,r,5,15.8,.37,shadow);
        for(let k=0;k<17;k++)band(t,r,5.16+.62*k,5.36+.62*k,.48,metal);
        for(const u of [t,r])addStrut(b,p(u,.1,.48),p(u,17.93,.48),.18,cream);
      }
      for(let j=0;j<=n;j++){
        const u=j/n;
        band(u,u+.08/len,16.22,deck-.1,.25,ash);
        if(j%2===1)addStrut(b,p(u,22.41,.34),p(u,23.66,.34),.11,metal);
      }
    }
    if(i===7){
      band(0,1,-1.4,15.9,.5,bronze);
      for(let k=0;k<10;k++){
        const u=k/10;
        band(u,u+.014,-1.42,15.91,.56,shadow);
      }
      for(const j of [0,1,2])for(let k=0;k<5;k++){
        const u=.1+k*.2,y=2.1+j*3.24;
        litQuad(p(u-.018,y,.63),p(u,y+.16,.63),p(u+.018,y,.63),p(u,y-.16,.63),'shop');
      }
    }
    if(i!==5&&i!==9)return;
    band(.35,.65,-1.45,9.35,.26,shadow);
    for(let j=0;j<6;j++){
      const l=.35+.05*j,r=l+.05;
      lamp(band,l,r,-1.4,3.91,.31,j===2||j===3?'lobby':'glass');
      band(l,r,4.13,8.9,.32,teal);
      addStrut(b,p(l,-1,.39),p(l,8.92,.39),.103,metal);
      band(l,r,.11,.38,.4,metal);
      band(l,r,1.28,1.4,.41,cream);
      band(l,r,3.86,4.16,.43,bronze);
      addStrut(b,p(l,4.24,.53),p(l,4.24,3.01),.1,metal);
    }
    for(const u of [.492,.508]){
      addStrut(b,p(u,.74,.78),p(u,2.17,.78),.067,bronze);
      for(const y of [.81,2.09])addStrut(b,p(u,y,.32),p(u,y,.78),.044,bronze);
    }
    for(const u of [.353,.647]){
      addStrut(b,p(u,6.73,.41),p(u,4.68,2.81),.074,metal);
      if(u<.5)addStrut(b,p(u,9.29,.78),p(1-u,9.29,.78),.25,cream);
    }
    for(const u of [.35,.65])addStrut(b,p(u,-1,.8),p(u,9.3,.8),.45,cream);
    addQuad(b,p(.32,4.7),p(.68,4.7),p(.68,4.7,3.02),p(.32,4.7,3.02),metal);
    addQuad(b,p(.32,4.36),p(.32,4.36,3.02),p(.68,4.36,3.02),p(.68,4.36),shadow);
    lamp(band,.32,.68,4.36,4.72,3.03);
  });
  roof(b,plan,deck);
}

function windows(shape,y,n,upper=false){
  const high=y+n*rise;
  edges(b,shape,(i,len,p,band)=>{
    const dark=y===deck&&[2,9,13,18,22,25].includes(i);
    const stone=dark?bronze:ivory;
    // Service core facing the old town. It reads as a solid, tall dark rib.
    if(!upper&&i===2){
      band(0,1,y,high,0,bronze);
      band(.06,.15,y,high,.11,ash);
      band(.8,.88,y,high,.11,ash);
      band(.94,1,y,high,.24,cream);
      for(let j=0;j<n;j++){
        const v=y+j*rise;
        band(.28,.62,v+.95,v+2.43,.12,teal);
      }
      return;
    }
    if(len<3.6||(!upper&&[1,5,7,15,21].includes(i))){
      band(0,1,y,high,0,stone);
      return;
    }
    const deep=!upper&&[0,4,9,11,18,25].includes(i);
    const count=panes(band,len,y,high,n,deep?1.4:1.63);
    const frame=Math.min(.19,.98/len);
    band(0,frame,y,high,.23,stone);
    band(1-frame,1,y,high,.23,stone);
    for(let j=1;j<count;j++){
      const d=j===Math.round(count/2)&&len>=7;
      const w=d ? .69 : (j%3===0 ? .22 : .087);
      band(j/count-w/len,j/count+w/len,y,high,d ? .23 : .14,d?stone:metal);
    }
    for(let j=0;j<n;j++){
      const a=y+j*rise;
      band(0,1,a,a+(upper ? .77 : 1.26),.21,stone);
      if(!upper&&len>=7){
        band(frame,1-frame,a+1.21,a+1.38,.29,dark?ash:cream);
        if(i===9||i===18||i===20||i===25)band(frame,1-frame,a+2.86,a+3.04,.23,metal);
      }
      if(deep)band(frame,1-frame,a+1.51,a+1.59,.19,silver);
    }
    band(0,1,high-.28,high,.32,stone);
    if(upper&&[2,7,13].includes(i)){
      const a=high-2.72;
      band(0,1,a-.5,high+1.3,.31,ivory);
      band(.09,.91,a,high+.48,.37,shadow);
      for(let j=0;j<21;j++){
        const u=.1+.038*j;
        band(u,u+.011,a,high+.48,.41,metal);
      }
      for(const u of [0,1])addQuad(b,p(u,a,.31),p(u,a,-.74),p(u,high+1.3,-.74),p(u,high+1.3,.31),cream);
      addQuad(b,p(0,high+1.3,.31),p(1,high+1.3,.31),p(1,high+1.3,-.74),p(0,high+1.3,-.74),silver);
      band(0,1,high,high+1.3,-.74,bronze);
    }
  });
}

function crown(shift){
  // Fan of radial brackets under the swept metal eave, seen from Ulsan Bridge.
  const point=(t,y,a,d)=>shift(a*Math.cos(t),d*Math.sin(t)+.8,y);
  const at=(j,y,a,d)=>point(j*Math.PI/20,y,a,d);
  const edge=j=>200.56+.44*Math.sin(j*Math.PI/20);
  const base=191.5,ring=[];
  for(let j=0;j<40;j++){
    const a=at(j,base,13.6,11),v=at(j+1,base,13.6,11);
    const h=edge(j),n=edge(j+1);
    const r=at(j,h-1.96,13.6,11),q=at(j+1,n-1.96,13.6,11);
    ring.push([+a[0].toFixed(2),+a[2].toFixed(2)]);
    addQuad(b,a,r,q,v,teal);
    const vertical=(l,m)=>addQuad(b,at(l,base,13.7,11.1),at(l,h-1.88,13.7,11.1),at(m,h-1.88,13.7,11.1),at(m,base,13.7,11.1),metal);
    vertical(j,j+.114);
    for(const y of [193.08,195.46,197.72]){
      addQuad(b,at(j,y,13.68,11.09),at(j,y+.12,13.68,11.09),at(j+1,y+.12,13.68,11.09),at(j+1,y,13.68,11.09),silver);
    }
    if(j%3===0){
      litQuad(at(j,base+3,13.65,11.05),at(j,h-2.11,13.65,11.05),at(j+1,n-2.11,13.65,11.05),at(j+1,base+3,13.65,11.05),'steel');
    }
    const L=at(j,h,17.8,14.7),R=at(j+1,n,17.8,14.7);
    addQuad(b,L,R,at(j+1,n-.55,17.8,14.7),at(j,h-.55,17.8,14.7),bronze);
    b.pushTri(0,shift(0,.8,200.41),R,L,0x65737b);
    addQuad(b,r,at(j,h-.55,17.8,14.7),at(j+1,n-.55,17.8,14.7),q,bronze);
    const seam=(t,r)=>at(t,200.44+(edge(t)-200.41)*r,17.8*r,14.7*r);
    addQuad(b,seam(j,.22),seam(j,.93),seam(j+.037,.93),seam(j+.037,.22),metal);
    addQuad(b,at(j,200.63,3.92,3.23),at(j+1,200.63,3.92,3.23),seam(j+1,.22),seam(j,.22),bronze);
    b.pushTri(0,shift(0,.8,200.74),at(j+1,200.63,3.92,3.23),at(j,200.63,3.92,3.23),ash);
    addStrut(b,at(j,h-2.45,13.56,11),at(j,h-.78,17.62,14.59),.21,bronze);
    litQuad(at(j+.2,h-1.76,14.87,12.2),at(j+.2,h-1.01,16.78,13.9),
      at(j+.8,n-1.01,16.78,13.9),at(j+.8,n-1.76,14.87,12.2),j%4===0?'glass':'shop');
    if(j===0||j===20)litQuad(at(j,h-.48,17.87,14.77),at(j,h-.1,17.87,14.77),
      at(j+.21,h-.1,17.87,14.77),at(j+.21,h-.48,17.87,14.77),'red');
  }
  coll.push({pts:ring,h:200.41,low:base});
}
function tower(plan){
  const [a,d]=[0,1].map(k=>plan.reduce((v,p)=>v+p[k],0)/plan.length);
  const [u,v]=[0,1].map(k=>plan[2][k]-plan[1][k]);
  const c=u/Math.hypot(u,v),s=v/Math.hypot(u,v);
  const shift=(x,z,y)=>[a+c*x-s*z,y,d+s*x+c*z];
  const local=(x,z)=>{
    const [l,,r]=shift(x,z,0);
    return [+l.toFixed(2),+r.toFixed(2)];
  };
  const stem=shaft.map(t=>local(...t)),head=penthouse.map(t=>local(...t));
  windows(stem,deck,14);
  edges(b,stem,(i,len,p,band)=>{
    // Recess the dark transfer floor at the change of cladding.
    band(0,1,gap,gap+rise,-1.36,shadow);
    band(0,1,gap,gap+.34,.22,ivory);
    band(0,1,gap+rise-.41,gap+rise,.22,ivory);
    const n=Math.ceil(len/4.7);
    for(let j=0;j<n;j++){
      const u=(j+.5)/n;
      addStrut(b,p(u,gap+.35,-.82),p(u,gap+rise-.25,-.82),.13,ash);
    }
    for(let k=0;k<n;k++){
      const t=k/n;
      band(t,t+.56/len,gap,gap+rise,.18,ivory);
      addQuad(b,p(t,gap,.21),p(t,gap+rise,.21),p(t,gap+rise,-1.39),p(t,gap,-1.39),cream);
    }
  });
  roof(b,stem,gap);
  roof(b,stem,gap+rise);
  windows(stem,gap+rise,29);
  roof(b,stem,ledge);
  edges(b,stem,(i,len,p,band)=>{
    band(0,1,ledge,ledge+.5,0,bronze);
    band(0,1,ledge+.42,ledge+.61,.04,cream);
    if(len>=7)for(let j=0;j<3;j++){
      addStrut(b,p(j/3,ledge+.56),p(j/3,ledge+1.07),.06,metal);
      addStrut(b,p(j/3,ledge+1.07),p((j+1)/3,ledge+1.07),.06,metal);
    }
  });
  windows(head,ledge,5,true);
  roof(b,head,191.5);
  for(const j of [-1,1]){
    const [l,v]=local(10*j,-10.9);
    addBox(b,l-1.7,l+1.7,191.5,193.1,v-1.82,v+1.82,ash);
    addBox(b,l-1.86,l+1.86,193.08,193.25,v-2,v+2,metal);
  }
  crown(shift);
  coll.push({pts:stem,h:ledge,low:deck},{pts:head,h:191.5,low:ledge});
  const ang=-Math.atan2(s,c);
  far.push(['b',a,deck,d,39,ledge-deck,38,ang,0xc5c4bb],
    ['b',a,ledge,d,33,191.5-ledge,31,ang,cream],
    ['f',a,191.5,d,13.6,11,17.8,14.7,9.5,16,0,teal]);
  walls.push(2,2,10);
}

podium();
for(const base of bases)tower(base);
await kit.write({id,x,z,top,coll,plan,far,walls,radius:61,treeRadius:21,dem:13.65,
  name:'울산 이안 태화강 엑소디움',title:'Iaan Taehwagang Exordium, Ulsan',gu:'울산 중구',
  notes:'Original geometry from scripts/gen-ulsan-exordium.mjs. OpenStreetMap contributors (ODbL). Estimated facade returns and night lighting. See audit/regional-landmarks/ulsan-exordium.md.'});
