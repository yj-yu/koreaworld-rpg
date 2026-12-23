// The outward facing ends are almost square to the river and the road
// respectively. Rotate each floor about its own end of the concave base.
import {riverLobby} from './yeouido-riverside-doors.mjs';
import {glazing} from './yeouido-riverside-glass.mjs';

const {atlas,panes}=glazing('twin');
const stone=0xdcd8c9,bright=0xf3efe1,trim=0x949b9b,dark=0x3d505b;
const deck=27.2,lobby=8.94;

function podium(k){
  const faces=k.tier(k.outline,lobby,deck,0x7c8b86);
  for(const [i,w] of faces.entries()){
    const {length:l,surface,extrusion:rib}=w;
    if(l<2.56){
      surface(0,l,lobby,deck,0,stone);
      continue;
    }
    const n=Math.ceil(l/3.1);
    panes(k,w,lobby,deck,n,i,0,6);
    for(let j=0;j<=n;j++){
      const x=l*j/n;
      const t=j===0||j===n?.364:j%2?.17:.248;
      const a=Math.max(0,x-t),b=Math.min(l,x+t);
      surface(a,b,lobby,deck,.112,stone);
      if(l>5.6)k.detail(()=>w.end(b,lobby,deck,.112,0,trim));
    }
    // Turn the bands around the bowed connecting wing, including its
    // projecting centre bay. The apartments rise above both ends only.
    const arc=(i>=8&&i<=16)||(i>=35&&i<=44);
    if(arc){
      for(const f of [0,3,5]){
        const y=lobby+(deck-lobby)*f/6;
        rib(-.08,l+.08,y,y+.632,-.1,.27,stone,bright,trim);
        if(f>0)surface(.08,l-.08,y-.164,y,.042,dark);
      }
      k.edge(w,0,l,deck,.83);
      surface(.07,l-.07,deck-.41,deck-.23,.138,k.uv('liner'));
    }
    surface(0,l,deck-.89,deck,.13,stone);
    if(!arc)surface(0,l,lobby,lobby+.65,.128,stone);
  }
  // Four low banks of air handling equipment along the middle of the
  // shared roof leave a route through the arch of the two apartments.
  for(const x of [29,36.1,43.2,50.3]){
    const z=-2.7-.026*(x-39.7)**2;
    k.plant(x,z,5.34,3.23,deck,1.12);
    k.volume(k.rect(x-2.67,x+2.67,z-1.615,z+1.615),deck,deck+1.184);
  }
  for(const x of [35.44,41.7])
    k.roof(k.rect(x,x+2.2,.18,11.57),deck+.018,0xa7a7a0);
  k.proxy([20.3,59.1,-6.7,13.81],-7,deck,0x8d9d9f);
}

// The plan is measured from the rounded end on each side. Solid service
// returns and the inner elbow interrupt the long, paired window stacks.
const lower=[
  [-16.01,-32.47],[-8.31,-31.15],[-7.02,-33.95],[2.26,-34.15],
  [8.52,-34.56],[14.42,-33.94],[18.38,-21.32],[10.87,-19.09],
  [10.87,-5.08],[9.36,-5.08],[9.36,-1.63],[5.25,-1.63],[5.25,-.36],
  [-5.4,-.36],[-5.4,-1.68],[-9.52,-1.68],[-9.52,-5.15],[-10.66,-5.25],
  [-10.58,-22.87],[-18.58,-24.86],
];
const upper=[
  [-7.12,-30.14],[7.1,-30.14],[7.1,-19.36],[9.61,-19.36],[9.61,-5.97],
  [7.46,-5.97],[7.46,-1.99],[-7.51,-1.99],[-7.51,-5.97],[-9.58,-5.97],
  [-9.58,-19.36],[-7.12,-19.36],
];

function frame(k,side){
  const angle=37.4*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const point=(u,v)=>{
    const x=-6.5+u*c-v*s;
    return [side<0?x:79.4-x,11.7+u*s+v*c];
  };
  function shape(plan){
    const ring=plan.map(p=>point(...p));
    return side<0?ring:ring.reverse();
  }
  function proxy(left,right,a,b,y,Y,color,tag=-14){
    const [x,z]=point((left+right)/2,(a+b)/2),w=(right-left)/2,d=(b-a)/2;
    k.far.push([x-w,x+w,z-d,z+d,y,Y,color,angle*side]);
    k.walls.push(tag);
  }
  return {point,shape,proxy};
}

// The paired living-room stacks face the end of each wing. At the
// setback the centre opens into three horizontal strips. The stone
// lintels turn back to narrow floor-height windows in the side bays.
function endCrown(k,w,y,Y,seed){
  const {length:l,surface,extrusion:rib}=w;
  const a=l*.227,b=l-a,m=l/2;
  panes(k,w,y,Y,4,seed,29,3);
  for(const x of [0,a,b,l]){
    const t=x===a||x===b?.48:.79;
    rib(Math.max(-.05,x-t),Math.min(l+.05,x+t),y,Y,-.03,.353,stone,bright,trim);
  }
  for(const x of [m-1.36,m,m+1.36]){
    surface(x-.076,x+.076,y,Y,.093,trim);
    k.detail(()=>surface(x-.031,x+.031,y,Y,.114,bright));
  }
  const level=(Y-y)/3;
  for(const j of [1,2]){
    const h=y+level*j;
    rib(a-.46,b+.46,h-1.09,h+.154,-.036,.476,stone,bright,dark);
    surface(a-.38,b+.38,h-1.061,h-.881,.492,trim);
    k.detail(()=>{
      w.cap(a+.32,b-.32,h+.169,.036,.56,bright);
      surface(a+.18,b-.18,h-1.26,h-1.104,.034,dark);
    });
  }
  for(const [p,q] of [[0,a],[b,l]])surface(p,q,y+level-.61,y+level+.15,.183,stone);
  surface(0,l,y,y+.54,.216,stone);
  rib(-.07,l+.07,Y-.95,Y,-.035,.432,stone,bright,trim);
  surface(a,b,Y-.354,Y-.208,.45,k.uv('liner'));
}

function apartments(k,w,y,Y,seed,index,crown){
  const {length:l,extrusion:rib,surface}=w;
  if(l<2.7){
    surface(0,l,y,Y,0,stone);
    return;
  }
  if(crown&&index===6)return endCrown(k,w,y,Y,seed);
  const pair=!crown&&index===12;
  const flank=!crown&&(index===7||index===17);
  const n=pair?2:Math.max(1,Math.round(l/3.54));
  const rows=crown?3:29;
  panes(k,w,y,Y,n,seed,crown?29:0,rows);
  for(let j=0;j<=n;j++){
    const x=l*j/n,edge=j===0||j===n;
    const heavy=pair||flank&&j===Math.floor(n/2);
    const a=edge?(pair?.918:.54):heavy?.486:crown?.401:.326;
    const left=j===0?-.045:x-a,right=j===n?l+.045:x+a;
    const d=edge?.4:heavy?.36:.3;
    rib(left,right,y,Y,-.04,d,stone,bright,trim);
    if(!edge)k.detail(()=>surface(left+.067,left+.136,y,Y,d+.018,bright));
    if(heavy)surface(right-.125,right-.057,y+.29,Y-.39,d+.023,0xb5b5ac);
  }
  // The main horizontal courses span three apartments. Keep the shadow
  // at their lower edge behind the deep vertical returns at the corners.
  if(!crown)for(let j=3;j<rows;j+=3){
    const line=y+(Y-y)*j/rows;
    surface(0,l,line-.714,line+.167,.21,stone);
    if(l>6)k.detail(()=>{
      w.cap(0,l,line-.714,.21,0,trim);
      surface(0,l,line-.846,line-.714,.034,dark);
    });
  }
  surface(0,l,y,y+.719,.17,stone);
  surface(0,l,Y-.847,Y,.204,bright);
  if(crown&&l>6.4){
    rib(0,l,Y-.82,Y-.4,-.06,.52,stone,bright,dark);
    surface(.34,l-.34,Y-.73,Y-.62,.535,k.uv('liner'));
  }
}

function heliDeck(k,f,h,lift,base){
  const z=-7.85,size=6.13;
  const core=f.shape(k.rect(-4.71,4.71,-12.96,-3.22));
  for(const w of k.tier(core,base,h-.55,dark)){
    w.surface(0,w.length,base,h-.55,0,k.uv('vent'));
    for(const x of [.48,w.length-.48])w.extrusion(x-.16,x+.16,base,h-.55,0,.24,trim);
    // Shadow lines beneath the projecting landing square.
    k.detail(()=>{
      for(let j=1;j<=3;j++){
        const y=base+j*.93;
        w.cap(.43,w.length-.43,y,0,.25,trim);
        w.surface(.43,w.length-.43,y-.12,y,.25,dark);
      }
    });
  }
  const ring=f.shape(k.rect(-size,size,z-size,z+size));
  // The underside of the landing flares out from the screened core.
  // Its lowest edge is over four metres above the surrounding terrace.
  const a=size-.72;
  const inset=f.shape(k.rect(-a,a,z-a,z+a));
  k.face(inset.map(([x,z])=>[x,h-1.16,z]),dark);
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    const p=([x,z],y)=>[x,y,z];
    k.face([p(inset[i],h-1.16),p(ring[i],h-.55),
      p(ring[j],h-.55),p(inset[j],h-1.16)],trim);
  }
  for(const w of k.tier(ring,h-.55,h-.034,0x517363)){
    w.surface(0,w.length,h-.55,h-.034,0,stone);
    w.surface(.24,w.length-.24,h-.3,h-.16,.038,k.uv('liner'));
    w.cap(.22,w.length-.22,h,-.39,-.24,bright);
  }
  k.volume(ring,h-.034,h,lift);
  const [x,v]=f.point(0,z);
  const outer=k.circle(x,v,4.42,32),inner=k.circle(x,v,4.12,32);
  for(let i=0;i<32;i++){
    const j=(i+1)%32;
    k.face([outer[i],inner[i],inner[j],outer[j]].map(([a,b])=>[a,h,b]),bright);
  }
  const mark=(a,b,c,d)=>k.roof(f.shape(k.rect(a,b,z+c,z+d)),h,bright);
  for(const s of [-1,1])mark(-2.07,2.07,s*1.38-.23,s*1.38+.23);
  mark(-.24,.24,-1.15,1.15);
  f.proxy(-size,size,z-size,z+size,base,h,trim,0);
  return [x,v];
}

function tower(k,wing,lift){
  const {side,h}=wing,f=frame(k,side);
  const ledge=h-15.43,roof=h-5.41;
  // Mirroring the plan reverses the winding, including the closing edge.
  const wall=(plan,i)=>side<0?i:(2*plan.length-i-2)%plan.length;
  for(const [i,w] of k.tier(f.shape(lower),deck,ledge,0x7e8989).entries()){
    apartments(k,w,deck,ledge,i+lift*5,wall(lower,i),false);
    if(w.length>2.12)k.edge(w,0,w.length,ledge,.84);
  }
  for(const [i,w] of k.tier(f.shape(upper),ledge,roof,0x638579).entries()){
    apartments(k,w,ledge,roof,i+lift*3,wall(upper,i),true);
    k.edge(w,0,w.length,roof,.75);
  }
  f.proxy(-10.91,10.91,-32.65,-1.44,-7,ledge,0x9eacb2);
  f.proxy(-17.3,16.1,-32.55,-22.21,-7,ledge,0xb4b6ae);
  f.proxy(-9.61,9.61,-29.71,-2.07,ledge,roof,0x9da8ab);
  const service=f.shape(k.rect(-5.71,1.36,-26.91,-19.52));
  for(const w of k.tier(service,roof,h-.86,0x778479)){
    w.surface(0,w.length,roof,h-.86,0,stone);
    w.surface(.57,w.length-.57,roof+.42,h-1.37,.015,k.uv('vent'));
  }
  f.proxy(-5.71,1.36,-26.91,-19.52,roof,h-.86,stone,0);
  // The thin antennae are above the walkable deck, on the service side.
  const [x,z]=f.point(-3.76,-24.06);
  for(const [r,y,Y] of [[.67,h-.86,h-.17],[.13,h-.17,h+3.5],[.065,h+3.5,h+7.1]])
    k.block(x-r,x+r,z-r,z+r,y,Y,trim,bright);
  const [u,v]=f.point(-.27,-21.77);
  k.block(u-.118,u+.118,v-.118,v+.118,h-.86,h+3.09,dark,trim);
  k.detail(()=>{
    for(const y of [h+.62,h+2.1,h+3.49])
      k.block(x-.56,x+.56,z-.126,z+.126,y,y+.106,trim,bright);
    for(const w of k.sides(service)){
      w.surface(.22,w.length-.22,h-1.13,h-.98,.045,k.uv('liner'));
    }
  });
  return heliDeck(k,f,h,lift,roof);
}

export async function richensia(site){
  const k=riverLobby(site,lobby,atlas);
  for(const w of site.wings)k.entrance(w.door,'213',w.label);
  podium(k);
  return k.finish(site.wings.map((wing,i)=>tower(k,wing,i)));
}
