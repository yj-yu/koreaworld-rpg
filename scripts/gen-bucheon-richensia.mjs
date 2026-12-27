// Bucheon Kumho Richensia. Work along the two towers' common axis so the
// opening in the pedestrian bridge and the direction of the balconies agree.
import {addBlob,addBox,addQuad,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {edges,roof,shadow,silver} from './lib/residential-shell.mjs';
import {highriseAtlas} from './lib/highrise-atlas.mjs';

const id='bucheon-richensia',x=-17507,z=7929,top=240.7,deck=14.4,shoulder=224.8;
const len=Math.hypot(49,70),c=49/len,s=70/len;
const world=([u,d])=>[c*u-s*d,s*u+c*d].map(v=>+v.toFixed(3));
// OpenStreetMap contributors, ODbL. Ways 489796171 and 489796170.
// The map outlines are reprojected into metres, with +d facing the plaza.
const towers=[
  [[-66.46,-17.71],[-51.65,-12.35],[-45.6,-13.85],[-40.98,-30.39],[-28.77,-27.95],[-30.1,-13.5],[-18.97,-4.12],[-25.36,7.27],[-29.09,9.3],[-25.47,18.42],[-36.52,24.97],[-43.28,14.75],[-47.34,18.62],[-58.98,18.52],[-57.33,1.86],[-73.2,-4.24]],
  [[18.48,-17.33],[33.2,-12.03],[39.26,-13.53],[43.88,-30.07],[56.08,-27.63],[54.84,-13.12],[65.89,-3.8],[59.5,7.59],[55.77,9.62],[59.47,18.8],[48.33,25.29],[41.58,15.07],[37.46,19.02],[25.87,18.84],[27.53,2.18],[11.74,-3.87]],
];
const [A,B]=towers;
const plan=[A[15],A[0],A[3],A[4],A[5],[-1,-12],B[0],B[1],B[2],B[3],B[4],B[6],
  B[9],B[10],[10,34],[-10,34],A[10],A[13]];
const kit=highriseAtlas(x,{glass:[52,83,113],trim:[219,224,255],occupancy:.117});
const {b,panes,lamp,litQuad}=kit;
const coll=[],far=[],walls=[];
const ivory=0xdfe3e6,stone=0xbbb5a8,blue=0x315476,scotia=0x39495d,metal=0x9eafbe,deep=0x152432;
const rect=(l,r,a,d)=>[[l,a],[r,a],[r,d],[l,d]];
const solid=(pts,h,low)=>coll.push({pts:pts.map(world),h,low});
const block=(u,d,y,w,t,h,col,wall=2)=>{
  const [a,v]=world([u,d]);
  far.push(['b',a,y,v,w,h,t,-Math.atan2(s,c),col]);
  walls.push(wall);
};

// Three staggered rows of glazed projecting garden bays on the plaza blade.
function bay(u,d,y){
  const R=1.93,h=y+5.2;
  const p=(t,height,r=R)=>[u+Math.sin(t)*r,height,d+Math.cos(t)*r];
  for(let j=0;j<10;j++){
    const a=Math.PI*(j/10-.5),q=a+Math.PI/10;
    const facet=(bottom,up,r,col)=>addQuad(b,p(a,bottom,r),p(a,up,r),p(q,up,r),p(q,bottom,r),col);
    facet(y,h,R,j%3===0?0x476982:blue);
    facet(h,h+1,R-.07,0x7393a6);
    facet(h-.14,h+.06,R+.04,ivory);
    facet(h+.91,h+1.03,R+.01,metal);
    facet(y,y+.19,R+.06,scotia);
    addQuad(b,p(a,y,R+.05),p(a,h+1,R+.05),p(a+.033,h+1,R+.05),p(a+.033,y,R+.05),silver);
    b.pushTri(0,[u,h,d],p(a,h),p(q,h),scotia);
    b.pushTri(0,[u,y,d],p(q,y),p(a,y),deep);
  }
}

function line(p,u0,u1,y,h,width,offset,lit){
  const a=p(u0-width,y,offset),v=p(u0+width,y,offset);
  const w=p(u1+width,h,offset),q=p(u1-width,h,offset);
  if(lit)litQuad(a,q,w,v,lit);
  else addQuad(b,a,q,w,v,ivory);
}
function elevation(shape){
  const n=63,rise=(shoulder-deck)/n;
  edges(b,shape,(i,len,p,band)=>{
    band(0,1,-7,deck,0,shadow);
    const bays=Math.ceil(len/2.1);
    for(let k=0;k<bays;k++){
      const u=k/bays,v=(k+1)/bays;
      if(i===12||k%4===1)lamp(band,u,v,-1.7,5.1,.13,'glass');
      else band(u,v,-1.7,5.1,.14,blue);
      band(u,v,5.2,deck,.14,blue);
      band(u,u+.11/len,-1.7,deck,.19,metal);
    }
    for(const y of [4.87,9.53,14])band(0,1,y,y+.39,.22,stone);
    const front=i===12;
    if(front)band(0,1,deck,shoulder,0,0x386590);
    else panes(band,len,deck,shoulder,n,1.64);
    for(let j=0;j<n;j++){
      const y=deck+j*rise;
      if(front){
        band(0,1,y,y+.25,.12,metal);
        if(j%5===3)lamp(band,0,1,y,y+.145,.15,'steel');
        if(j===29||j===31||j===59)lamp(band,.11,.91,y+.35,y+1.05,.14,'shop');
      }else{
        const belt=j===28||j===59;
        band(0,1,y,y+(belt?1.94:.77),.12,belt?ivory:0xc3ccd4);
        if(j===59&&i!==9&&i!==14)lamp(band,.06,.94,y+1.96,y+3.18,.135,'shop');
      }
    }
    const count=front?11:Math.ceil(len/3);
    for(let k=0;k<count;k++){
      const l=k/count;
      band(l,l+(front ? .097 : .16)/len,deck,shoulder,.16,front?metal:silver);
      if(front&&k%3===0)lamp(band,l,l+.118/len,deck,shoulder,.21,'steel');
    }
    if(i===9||i===14){
      // Inward curves at the foot and outward flares just below the crowns.
      const U=k=>i===9?k:1-k;
      lamp(band,.02,.98,shoulder-.35,shoulder,.26,'trim');
      const runs=[[.04,deck],[.26,36],[.41,58],[.41,190],[.28,207],[.08,shoulder]];
      for(let j=1;j<runs.length;j++){
        const [l,y]=runs[j-1],[r,h]=runs[j];
        line(p,U(l),U(r),y,h,.99/len,.23,false);
        line(p,U(l),U(r),y,h,.65/len,.26,'steel');
        line(p,U(l),U(r),y,h,.324/len,.31,'trim');
      }
    }else if(!front){
      band(0,Math.min(.24,.78/len),deck,shoulder,.21,ivory);
      if(len>12)band(.41,.46,deck,shoulder,.22,metal);
    }
    if(front){
      for(let j=0;j<3;j++)for(let k=0;k<3;k++){
        const [u,,d]=p((k+.5)/3,0,.21);
        bay(u,d,deck+1.65+14.4*j+[2.4,4.5,0][k]);
      }
    }
  });
  roof(b,shape,shoulder);
  edges(b,shape,(i,len,p,band)=>{
    if(i>=11&&i<=13)return;
    band(0,1,shoulder,shoulder+.86,0,metal);
    band(0,1,shoulder+.58,shoulder+.93,.06,ivory);
    for(let j=0;j<Math.floor(len/3);j++){
      const u=j*3/len;
      addStrut(b,p(u,shoulder),p(u,shoulder+1.2),.055,silver);
    }
    addStrut(b,p(0,shoulder+1.2),p(1,shoulder+1.2),.06,silver);
  });
  solid(shape,shoulder);
}

function crown(shape,u){
  const body=[1,2,5,8,11,12,13,14].map(i=>shape[i]);
  const pad=239.7;
  const heights=[235,235,231,230,233,top,top,232];
  edges(b,body,(i,len,p,band)=>{
    const a=heights[i],d=heights[(i+1)%body.length];
    const h=t=>a+t*(d-a);
    addQuad(b,p(0,shoulder),p(0,a),p(1,d),p(1,shoulder),blue);
    const n=Math.ceil(len/1.4);
    for(let k=0;k<n;k++){
      const l=k/n,r=(k+.075)/n;
      addQuad(b,p(l,shoulder,.1),p(l,h(l),.1),p(r,h(r),.1),p(r,shoulder,.1),silver);
    }
    addQuad(b,p(0,a-.29,.12),p(0,a,.12),p(1,d,.12),p(1,d-.29,.12),silver);
    if(i===5){
      for(let k=0;k<n;k++)lamp(band,(k+.06)/n,(k+.88)/n,237.2,238.47,.14,k%4===1?'lobby':'trim');
      for(const y of [227.7,231.1,234.5,237,238.6])band(0,1,y,y+.21,.16,metal);
      for(const t of [0,.97])lamp(band,t,t+.03,top-.31,top,.17,'red');
    }
  });
  roof(b,body,230);
  for(let i=0;i<4;i++){
    const y=232.7+1.83*i;
    for(let j=0;j<32;j++){
      const pos=(j,h)=>[u+10.73*Math.cos(j*Math.PI/16),h,10.73*Math.sin(j*Math.PI/16)];
      addQuad(b,pos(j,y),pos(j,y+.25),pos(j+1,y+.25),pos(j+1,y),metal);
    }
  }
  const point=(j,R,y)=>[u+R*Math.cos(j*Math.PI/16),y,R*Math.sin(j*Math.PI/16)];
  const circle=[];
  for(let j=0;j<32;j++){
    const [a,,q]=point(j,10.67,0);
    circle.push([a,q]);
    addQuad(b,point(j,10.67,230),point(j,10.67,pad),point(j+1,10.67,pad),point(j+1,10.67,230),scotia);
    addQuad(b,point(j,10.68,pad-.31),point(j,10.68,pad),point(j+1,10.68,pad),point(j+1,10.68,pad-.31),silver);
    b.pushTri(0,[u,pad,0],point(j+1,10.67,pad),point(j,10.67,pad),0x536e73);
    addQuad(b,point(j,8,pad+.04),point(j+1,8,pad+.04),point(j+1,7.6,pad+.04),point(j,7.6,pad+.04),ivory);
  }
  for(const [l,r,a,d] of [[-3,-2.1,-4,4],[2.1,3,-4,4],[-2.1,2.1,-.47,.47]]){
    addQuad(b,[u+l,pad+.04,a],[u+l,pad+.04,d],[u+r,pad+.04,d],[u+r,pad+.04,a],ivory);
  }
  solid(body,230,shoulder);
  solid(circle,pad,230);
  const [a,d]=world([u,0]);
  far.push(['f',a,-7,d,23.9,24,23.9,24,shoulder+7,10,.17,0x667f94]);
  walls.push(2);
  block(u,0,shoulder,23,24,pad-shoulder,blue);
  block(u-10,12,shoulder,11.4,14,top-shoulder,metal,10);
}

// Low projecting arcades and balcony rails face the forecourt. Keep
// planters on the side ledges, outside the through path.
function terrace(l,r,d){
  const w=r-l;
  const p=(j,y,v=0)=>{
    const t=j/12;
    return [l+w*t,y,d+v+2.9*Math.sin(t*Math.PI)];
  };
  for(let j=0;j<12;j++){
    for(const [a,h,col] of [[5.3,6.3,stone],[6.3,8.95,blue],[8.95,9.8,metal],[9.8,14,blue],[14,14.6,ivory]]){
      addQuad(b,p(j,a),p(j+1,a),p(j+1,h),p(j,h),col);
    }
    addQuad(b,p(j,14.6),p(j+1,14.6),[l+w*(j+1)/12,14.6,d-7],[l+w*j/12,14.6,d-7],scotia);
    addQuad(b,p(j,5.3),p(j+1,5.3),[l+w*(j+1)/12,5.3,d-7],[l+w*j/12,5.3,d-7],shadow);
    addStrut(b,p(j,6.2,.08),p(j,14.3,.08),.085,metal);
    addStrut(b,p(j,15.68),p(j+1,15.68),.075,silver);
    addStrut(b,p(j,14.6),p(j,15.68),.045,metal);
    litQuad(p(j,5.49,.05),p(j+1,5.49,.05),p(j+1,5.63,.05),p(j,5.63,.05),'shop');
    if(j%2===0){
      const [u,,v]=p(j+.5,0,-2.3);
      addBox(b,u-1.1,u+1.1,14.6,15.29,v-.87,v+.87,stone);
      addBox(b,u-.94,u+.94,15.29,15.56,v-.77,v+.77,0x48644c);
      for(let k=0;k<3;k++){
        addBlob(b,{x:u+(k-1)*.54,y:15.68+.13*k,z:v,rx:.64,ry:.5,rz:.76,sub:0,
          hex:[0x344e39,0x426648,0x58744c][k],seed:163+j+k});
      }
    }
  }
  for(const u of [l,r]){
    addQuad(b,[u,5.3,d-7],[u,5.3,d],[u,14.6,d],[u,14.6,d-7],blue);
    for(let k=1;k<5;k++)addStrut(b,[u,5.35,d-k*1.4],[u,14.6,d-k*1.4],.094,metal);
  }
  addQuad(b,[l,5.3,d-7],[r,5.3,d-7],[r,14.6,d-7],[l,14.6,d-7],scotia);
  // Keep the walkway under the canopy open, with slim stone piers at its edge.
  for(const j of [1,6,11]){
    const [u,,v]=p(j,0,-.88);
    addBox(b,u-.42,u+.42,-7,5.31,v-.42,v+.42,scotia);
    solid(rect(u-.42,u+.42,v-.42,v+.42),5.31);
  }
  const path=[];
  for(let j=0;j<=12;j+=2){
    const [u,,v]=p(j,0);
    path.push([u,v]);
  }
  solid([...path,[r,d-7],[l,d-7]],14.6,5.3);
}

function entrance(){
  const random=mulberry32(5280);
  const shop=rect(-26,26,5,19);
  // The bridge has a clear opening both in the visible mesh and the collision.
  const lintel=rect(-9,9,5,19);
  solid(lintel,deck,8.9);
  block(0,12,8.9,52,14,deck-8.9,stone);
  addBox(b,-26,26,8.9,deck,5,19,stone,0,{bottom:true});
  edges(b,shop,(i,len,p,band)=>{
    if(i%2)return;
    lamp(band,0,1,9.24,12.93,.12,'glass');
    for(let j=0;j<26;j++)band(j/26,(j+.085)/26,9.08,13,.17,metal);
    for(let j=0;j<52;j++)band(j/52,(j+.036)/52,13,deck,.12,scotia);
    band(0,1,deck-.17,deck,.18,ivory);
  });
  for(const side of [-1,1]){
    const [l,r]=side===1?[9,25]:[-25,-9];
    const podium=rect(l,r,4,23);
    solid(podium,deck);
    block((l+r)/2,13.5,-7,16,19,deck+7,stone);
    addBox(b,l,r,-7,deck,4,23,stone);
    edges(b,podium,(i,len,p,band)=>{
      const n=Math.ceil(len/2);
      for(const y of [0,4.7,9.2]){
        const low=y||-1.7,high=y+3.92;
        for(let k=0;k<n;k++){
          const u=k/n,v=(k+1)/n;
          lamp(band,u,v,low,high,.1,(i+2*k)%3?'glass':'steel');
          band(u,u+.15/len,low,high,.16,deep);
        }
        band(0,1,high-1.07,high-.95,.16,scotia);
        band(0,1,high-.13,high+.17,.17,metal);
      }
    });
    for(let k=0;k<2;k++){
      const a=(l+r)/2-1.9+k*1.9;
      litQuad([a,-1.7,23.23],[a,3.52,23.23],[a+1.9,3.52,23.23],[a+1.9,-1.7,23.23],'shop');
      addBox(b,a-.07,a+.07,-1.7,3.6,23.19,23.33,silver);
      const pull=k?a+.21:a+1.69;
      addBox(b,pull-.04,pull+.04,.54,2,23.27,23.41,ivory);
    }
    addBox(b,l,r,3.58,3.89,22.83,24.7,metal,0,{bottom:true});
    // Return slabs on each side of the passage.
    for(const j of [19,31.8]){
      const a=side*8.6;
      addBox(b,a-.83,a+.83,-7,10.2,j,j+2.2,deep);
      solid(rect(a-.83,a+.83,j,j+2.2),10.2);
      for(let k=0;k<8;k++){
        const t=a+random()*1.45-.72,y=1+random()*8.2,w=.11;
        litQuad([t-.21,y-.014,j+2.26],[t-.21,y+.014,j+2.26],[t+.21,y+.014,j+2.26],[t+.21,y-.014,j+2.26]);
        litQuad([t-.014,y-.22,j+2.26],[t-.014,y+.22,j+2.26],[t+.014,y+.22,j+2.26],[t+.014,y-.22,j+2.26]);
        litQuad([t-w,y,j+2.23],[t,y+w,j+2.23],[t+w,y,j+2.23],[t,y-w,j+2.23]);
      }
    }
  }
  for(const q of [19.7,30.8]){
    for(const u of [-6.8,6.8]){
      addBox(b,u-.18,u+.18,-7,9.71,q-.19,q+.19,metal);
      solid(rect(u-.18,u+.18,q-.19,q+.19),9.71);
      litQuad([u-.1,.4,q+.2],[u-.1,7.8,q+.2],[u+.1,7.8,q+.2],[u+.1,.4,q+.2],'shop');
    }
  }
  for(let j=0;j<24;j++){
    const x=-8.9+17.8*random(),y=9.81+.67*random();
    const w=.04+.063*random();
    litQuad([x-w,y,34.04],[x,y+w,34.04],[x+w,y,34.04],[x,y-w,34.04]);
  }
  addBox(b,-9.43,9.43,9.7,10.6,19,34,deep,0,{bottom:true});
  solid(rect(-9.43,9.43,19,34),10.6,9.7);
  for(let k=0;k<138;k++){
    const u=random()*18-9,z=19.1+random()*14.8,r=.067+random()*.055;
    litQuad([u-r,9.67,z],[u,9.67,z-r],[u+r,9.67,z],[u,9.67,z+r],k%8?'trim':'lobby');
  }
  for(let i=-4;i<=4;i++){
    const u=i*2;
    addStrut(b,[u,deck+.25,6],[u,deck+.25,18],.12,metal);
  }
}
for(const [i,t] of towers.entries()){
  elevation(t);
  crown(t,i===0?-42.5:42.5);
}
entrance();
terrace(-55,-25.5,24);
terrace(25.5,46,20);
for(const bucket of b.buckets){
  for(const data of [bucket.pos,bucket.norm])for(let j=0;j<data.length;j+=3){
    const a=data[j],d=data[j+2];
    data[j]=c*a-s*d;
    data[j+2]=s*a+c*d;
  }
}
await kit.write({id,x,z,top,plan:plan.map(world),coll,far,walls,radius:86,dem:15.33,treeRadius:34,
  name:'부천 중동 리첸시아 A동과 B동',title:'Bucheon Richensia Towers A and B',gu:'경기 부천시 원미구',
  notes:'Original geometry from scripts/gen-bucheon-richensia.mjs. OpenStreetMap contributors (ODbL). Facade and bridge estimates from CVU references. See audit/regional-landmarks/bucheon-richensia.md.'});
