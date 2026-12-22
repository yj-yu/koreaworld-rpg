// T-shaped plates, diagonal shoulders and setback penthouses.
// +z points south. C and D have a longer south wing, and a much
// shorter roof on top of it than the two towers facing the mall.
import { officeKit } from './teheran-office.mjs';
import { shopfront, soffit } from './yeouido-facades.mjs';
import { columns, levels, starWindows } from './jayang-windows.mjs';
import { starCrown } from './jayang-crown.mjs';

const tint=0xe4e3dc,white=0xf5f3ea,base=0xc4c3bc,grey=0x87949e,iron=0x566675;
const pale=0xb5c0c7,deep=0x687d8b;
const {round,min,max}=Math;

// Retain separate recesses on the two service faces and the short
// shoulder on either side of each projecting central bay.
function massing({wing,north:n}){
  const front=wing==='A'||wing==='B';
  if(front){
    const tail=wing==='A'?25.56:25.36;
    return {
      plan:[[-6.91,n],[6.91,n],[6.91,-15.32],[20.14,-15.32],[20.14,-13.78],
        [23.15,-13.78],[23.15,-12.93],[24.4,-12.93],[24.4,-1.82],[23.15,-1.82],
        [23.15,-.62],[20.14,-.62],[14.63,4.59],[14.63,20.86],[13.05,20.86],
        [13.05,24.23],[12.14,24.23],[12.14,tail],[-12.14,tail],[-12.14,24.23],
        [-13.05,24.23],[-13.05,20.86],[-14.63,20.86],[-14.63,4.59],
        [-20.14,-.62],[-23.15,-.62],[-23.15,-1.82],[-24.4,-1.82],[-24.4,-12.93],
        [-23.15,-12.93],[-23.15,-13.78],[-20.14,-13.78],[-20.14,-15.32],[-6.91,-15.32]],
      top:[[-6.5,-13.5],[6.5,-13.5],[15.39,-4.83],[15.39,2.66],
        [10.49,7.33],[10.49,20.5],[8.32,24],[-8.32,24],[-10.49,20.5],
        [-10.49,7.33],[-15.39,2.66],[-15.39,-4.83]],
      far:[[-24.4,24.4,-15.32,-.62],[-14.63,14.63,-.62,tail]],
      upper:[-10.49,10.49,-13.5,22.42],
    };
  }
  const east=wing==='C',w=east?25.55:21.33,d=east?15.54:14.19;
  const tail=east?27.53:28.35;
  return {
    plan:[[-w+1.13,n],[w-1.13,n],[w-1.13,n+1.28],[w,n+1.28],
      [w,-3.22],[w-2.3,-3.22],[d,2.09],[d,tail-3.28],[d-1.13,tail-3.28],
      [d-1.13,tail],[-d+1.13,tail],[-d+1.13,tail-3.28],[-d,tail-3.28],
      [-d,2.09],[-w+2.3,-3.22],[-w,-3.22],[-w,n+1.28],[-w+1.13,n+1.28]],
    top:east?[[-12.14,-16.55],[12.14,-16.55],[15.48,-11.1],[15.48,-1.28],
      [8.1,8.44],[4.6,11.32],[-4.6,11.32],[-8.1,8.44],[-15.48,-1.28],[-15.48,-11.1]]:
      [[-10.46,-17.11],[10.46,-17.11],[14.78,-10.47],[14.78,8.45],
        [10.23,16.21],[-10.23,16.21],[-14.78,8.45],[-14.78,-10.47]],
    far:[[-w,w,n,-3.22],[-d,d,-3.22,tail]],
    upper:[-12.84,12.84,-16.93,east?9.5:15],
  };
}

// Recessed, narrow vent stacks alternate with larger pairs of windows.
// Draw a full-height run of bays in a single quad, then add the reveals
// and sill returns which affect the silhouette from oblique street views.
function facade(kit,wall,i,y,Y,count,top,seed){
  const {length:l,surface,extrusion}=wall;
  if(l<1.85){surface(0,l,y,Y,0,base);return}
  const n=max(1,round(l/(top?2.86:3.54))),pitch=l/n;
  const mid=Math.floor(n/2);
  const run=(a,b,col,t=0)=>{
    const step=(Y-y)/count;
    const start=(i*3+seed+col)%levels;
    for(let j=0;j<count;){
      // Shift the selected windows as each vertical strip wraps.
      const first=(j+start)%levels,span=min(count-j,levels-first);
      let layer=col;
      if(!top&&j){
        const phase=Math.floor((j+start)/levels);
        if(col<10)layer=(col+phase*3)%(11-b+a);
        else if(col<13)layer=10+(col+phase)%(4-b+a);
        else layer=13+(col+phase)%3;
      }
      const uv=kit.uv('flats',layer/columns,(layer+b-a)/columns,(first+span)/levels,first/levels);
      surface(a*pitch,b*pitch,Y-(j+span)*step,Y-j*step,t,uv);
      j+=span;
    }
  };
  const first=(i*3+seed)%5;
  const casing=(u,w,d,c)=>{
    const x=pitch*u;
    extrusion(x-w*.5,x+w*.5,y,Y,-.08,d,c,tint,grey);
  };
  if(top){
    for(let a=0;a<n;a+=4)run(a,min(n,a+4),16);
    for(let j=0;j<=n;j+=2)casing(j,.33,.16,tint);
    for(let j=1;j<count;j++){
      const a=y+(Y-y)*j/count;
      extrusion(0,l,a-.083,a+.041,-.03,.13,base,white);
    }
  }else if(n>=5||(n===4&&i===0)){
    const left=mid-1,right=n-left;
    // The two relief strips either side of the central glazing are
    // continuous from the stone base to the service floor.
    run(0,1,13+i%3);
    run(n-1,n,13+(i+1)%3);
    if(left>1)run(1,left,first);
    if(right<n-1)run(right,n-1,first+1);
    run(left,right,10);
    for(let j=0;j<count;j++){
      const foot=y+(j+.19)*(Y-y)/count;
      // The two full-height ribs enclose both ends of each sill.
      // Do not draw the end faces buried inside those ribs.
      surface(left*pitch,right*pitch,foot-.084,foot+.022,.178,grey);
      wall.cap(left*pitch,right*pitch,foot+.022,0,.178,pale);
      wall.cap(left*pitch,right*pitch,foot-.084,.178,0,iron);
    }
    for(const j of [left,right])casing(j,.34,.31,grey);
    for(const j of new Set([1,n-1]))casing(j,.18,.18,pale);
  }else{
    if(n>1&&i%2){
      run(0,1,13+i%3);
      run(1,n,first);
    }else run(0,n,n===1?13+i%3:first);
    if(n>=3)casing(1,.21,.168,base);
  }
  casing(0,.26,.157,tint);
  casing(n,.26,.157,tint);
  // Every sixth floor has a narrow belt joint in the cladding.
  if(!top){
    for(let j=6;j<count;j+=6){
      const a=y+(Y-y)*j/count;
      surface(0,l,a-.06,a+.035,.029,pale);
    }
  }
}

function parapet(kit,coll,ring,y){
  for(const w of kit.sides(ring)){
    const {length:l,extrusion,surface,p}=w;
    extrusion(0,l,y-.28,y+.88,-.26,.12,base,white);
    surface(l,0,y,y+.87,-.26,grey);
    if(l>5){
      surface(.43,l-.43,y+.13,y+.53,.135,kit.uv('vent'));
      for(let v=1.17;v<l-.27;v+=1.68)surface(v-.15,v+.15,y+.1,y+.6,.151,tint);
    }
    const corners=[[0,-.26],[l,-.26],[l,.12],[0,.12]];
    const pts=corners.map(([u,d])=>{
      const [x,,z]=p(u,0,d);
      return [+x.toFixed(3),+z.toFixed(3)];
    });
    coll.push({pts,h:+(y+.88).toFixed(3),low:+(y-.28).toFixed(3)});
  }
}

// Inset glass between the stone piers. The existing parcel provides
// the exact curve of the pavement and the street-facing shop signs.
function baseWalls(kit,site,ring,y){
  const {north,threshold,ground,x,z,ry,wing}=site;
  const c=Math.cos(ry),s=Math.sin(ry);
  const low=ground(x,z);
  const stone=wing==='B'?0x9f9e98:wing==='C'?0xb2aea2:0xa9a8a2;
  const level=(w,k)=>{
    const [u,,v]=w.p(k,0);
    return ground(x+c*u+s*v,z+c*v-s*u)-low;
  };
  for(const w of kit.sides(ring)){
    const {length:l,surface,extrusion}=w;
    const n=max(1,round(l/3.22));
    // Short corners are stone returns rather than tiny shop windows.
    if(l<1.86){
      surface(0,l,min(level(w,0),level(w,l))-.45,y-.06,.088,stone);
      continue;
    }
    const front=w.dx>.98&&w.p(l/2,0)[2]<north+.32;
    const pitch=l/n;
    const header=front?threshold+4.66:min(y-1.02,max(4.18,level(w,l/2)+3.99));
    const spare=y-header;
    for(let j=0;j<n;j++){
      const a=pitch*j,b=a+pitch;
      const [u]=w.p((a+b)/2,0);
      if(front&&Math.abs(u)<6.39)continue;
      const foot=min(level(w,a),level(w,b));
      const left=j?.18:min(pitch*.24,.51);
      extrusion(a,a+left,foot-.34,y-.14,.04,.177,stone,pale);
      surface(a+left,b,header,y-.39,.104,stone);
      // Pair the clerestories above a continuous street-level reveal.
      const l0=a+left+.34,r0=b-.23;
      if(r0-l0>1.21&&spare>1.83){
        const inner=(r0+l0)/2;
        surface(l0,r0,header+.34,y-.68,.118,kit.uv('lobby',.39,.51,.43,.22));
        surface(inner-.051,inner+.051,header+.34,y-.68,.15,pale);
        extrusion(l0-.05,r0+.05,header+.24,header+.34,.089,.196,grey,pale);
      }
      extrusion(a,b,header-.19,header,.04,.217,iron,pale,deep);
      if(spare>2.33)surface(a+left,b,y-.6,y-.55,.128,grey);
    }
    extrusion(0,l,y-.41,y-.12,.024,.18,base,white);
  }

  // A darker doorway surround is set proud of the two side lights.
  const door=kit.strip([-6.55,north],[6.55,north]);
  for(const u of [.19,12.91]){
    door.extrusion(u-.18,u+.18,threshold-.26,y,.18,.49,stone,pale);
    door.surface(u-.18,u+.18,threshold+.31,threshold+.39,.51,grey);
    for(let j=1;j<6;j++){
      const a=threshold+(y-threshold)*j/6;
      door.surface(u-.18,u+.18,a,a+.033,.51,grey);
    }
  }
  door.extrusion(-.03,13.13,y-.46,y-.1,.12,.58,stone,white);
  door.surface(.61,12.49,y-.47,y-.416,.6,kit.uv('liner'));
}

export async function starTower(site){
  const {wing,h,ry,north,floors,threshold}=site;
  const {plan,top,far,upper}=massing(site);
  const rows=floors-2;
  const kit=officeKit(site,starWindows(wing));
  const {sides,roof,entry,plant}=kit;
  const plinth=8.26,cap=h-7.46;
  const penthouse=wing==='B'?3:4;
  const shoulder=+(cap-(cap-plinth)*penthouse/rows).toFixed(2);
  const coll=[{pts:plan,low:plinth,h:shoulder},{pts:top,low:shoulder,h:cap}];
  const seed=wing.charCodeAt(0);
  for(const [outline,y,Y,count,high] of [
    [plan,plinth,shoulder,rows-penthouse,false],[top,shoulder,cap,penthouse,true],
  ]){
    soffit(kit,outline,y,tint);
    roof(outline,Y,grey);
    for(const [i,w] of sides(outline).entries()){
      facade(kit,w,i,y,Y,count,high,seed);
      w.extrusion(0,w.length,y,y+.28,-.04,.29,base,tint,grey);
    }
    parapet(kit,coll,outline,Y);
  }
  // The original worker retains the separate tenants at A and B.
  const porch=[[-6.55,north],[6.55,north]];
  const street=shopfront(kit,site,plinth);
  baseWalls(kit,site,street.pts,plinth);
  coll.push(street,...entry(...porch,threshold,plinth));

  const gear=(x,z,w,d,y,height)=>{
    plant(x,z,w,d,y,height);
    coll.push([x-w/2,x+w/2,z-d/2,z+d/2,y+height+.064,ry,y]);
  };
  const front=wing==='A'||wing==='B';
  const width=wing==='C'?19.86:wing==='D'?17.43:18.88;
  for(const sign of [-1,1]){
    gear(sign*width,-8.28,wing==='D'?4.42:5.57,front?7.21:8.24,shoulder,1.98);
    if(front)gear(sign*4.19,17.21,7.05,4.21,cap,1.11);
    else gear(sign*6.23,21.67,9.08,5.88,shoulder,1.76);
  }
  starCrown(kit,site,cap,coll);
  const [x,z]=site.landing;
  const distant=far.map(p=>[...p,plinth,shoulder,tint]);
  distant.push([...upper,shoulder,cap,base],
    [x-8.75,x+8.75,z-8.75,z+8.75,cap,h-.64,deep],
    [x-12.75,x+12.75,z-12.75,z+12.75,h-.64,h,iron]);
  return {asset:await kit.finish(),coll,far:distant,walls:[-14,-14,-14,0,0]};
}
