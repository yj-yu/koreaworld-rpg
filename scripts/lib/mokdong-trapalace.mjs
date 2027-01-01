// The projecting bay faces away from the landing circle. The wings
// share a plan but meet different streets and different ground levels.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { shopfront,soffit } from './yeouido-facades.mjs';
import { trapalaceGlass } from './trapalace-glass.mjs';
import { skyPassage } from './trapalace-bridge.mjs';
import { arcadeLink } from './trapalace-arcade.mjs';
import { steppedRoof } from './trapalace-roof.mjs';

const {cos,sin,min,max,round}=Math;
const fixed=x=>+x.toFixed(3);
const cream=0xe2d4b7,trim=0xc2a889,shade=0x614e42,bronze=0x88745d;
const terra=0xab6b53,tile=0xc07c60,steel=0x445959;
const lobby=7.47,arcade=30.54;
const plan=[[-19.12,-8.28],[.16,-8.28],[5.39,-12.48],[14.18,-4.08],
  [10.03,1.14],[10.03,20.79],[-6.73,20.79],[-6.73,21.64],
  [-19.34,21.64],[-19.34,8.54],[-19.12,8.54]];

function entrance(kit,site,coll){
  const {x,z,ry,door,ground}=site;
  const c=cos(ry),s=sin(ry),dem=ground(x,z);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const shop=shopfront(kit,site,lobby);
  const walls=kit.sides(shop.pts),half=5.81;
  // Only the fitted entrance and its canopy select a lift. A probe
  // crossing the wall behind the side door must not select the roof.
  coll.push({...shop,lift:false});
  const front=(index,label,lift)=>{
    const entry=walls[index],middle=entry.length/2;
    assert.ok(middle>half+.23);
    const porch=[...world(entry.p(middle,0,1.82)).map(fixed),6.4];
    const sill=fixed(ground(...porch)-dem);
    assert.ok(sill+5.3<lobby);
    const edge=d=>{
      const [a,,b]=entry.p(middle+d,0,.094);
      return [a,b];
    };
    for(const shape of kit.entry(edge(-half),edge(half),sill,lobby,label))
      coll.push({...shape,lift});
    return porch;
  };
  const porch=front(door,site.sign,0);
  if(site.owner)front(6,'34',1);
  // Broad split piers along the arcade. Leave the pedestrian doors
  // and the three pairs of handles clear, even on the sloped sites.
  for(const [i,w] of walls.entries()){
    const {length:l,p,extrusion:rib,surface}=w;
    if(l<1.31)continue;
    const n=max(1,round(l/3.79));
    for(let j=0;j<=n;j++){
      const centre=l*j/n;
      if((i===door||site.owner&&i===6)&&Math.abs(centre-l/2)<half+.29)continue;
      const y=ground(...world(p(centre,0)))-dem;
      const a=max(0,centre-.31),b=min(l,centre+.31);
      rib(a,b,y-.44,lobby,.052,.34,terra,tile);
      rib(a-.046,b+.046,y-.44,y+.58,.072,.426,shade,bronze);
      surface(a+.055,b-.055,y+.66,lobby-.67,.35,tile);
    }
    rib(0,l,lobby-.46,lobby,-.08,.477,terra,tile,shade);
    surface(0,l,lobby-.54,lobby-.46,.139,bronze);
  }
  return porch;
}

function serviceCore(kit,side,site,levels){
  // Ventilation slots and paired shaft windows on the projecting face.
  // The connector meets this wall on each of the lower towers.
  const {length:l,extrusion:rib,surface}=side;
  const a=.46,b=l-a,m=l/2;
  surface(a,b,arcade,site.roof,.276,0xcbbba0);
  for(const s of [a,b]){
    rib(s-.168,s+.168,arcade,site.roof,-.06,.462,trim,cream);
    surface(s-.11,s+.11,arcade,site.roof,.478,cream);
  }
  for(const [low,high,rows] of levels){
    for(let j=0;j<rows;j++){
      const y=low+j*(high-low)/rows;
      surface(a,b,y,y+.055,.32,bronze);
      for(const s of [m-1.29,m+1.29]){
        surface(s-.51,s+.51,y+.65,y+2.21,.315,bronze);
        surface(s-.39,s+.39,y+.72,y+2.11,.333,kit.uv('reveal',.13,.86));
      }
      surface(m-2.53,m+2.53,y+2.25,y+2.48,.419,shade);
      side.cap(m-2.53,m+2.53,y+2.48,.23,.43,trim);
    }
  }
}

function elevation(kit,side,site,i){
  const {length:l,extrusion:rib,surface}=side;
  const {floors,occupied,roof}=site;
  const pent=fixed(occupied-5*3.18);
  if(l<1){
    surface(0,l,lobby,arcade,0,terra);
    surface(0,l,arcade,roof,0,trim);
    return;
  }
  const n=max(1,round(l/6.28)),pitch=l/n;
  const levels=[[arcade,site.deck,25],[site.deck,site.deck+3.65,1],[site.deck+3.65,pent,floors-40]];
  // Align level 34 across the two sites. Separate the penthouses.
  // The lower floors have short openings between deep red lintels.
  for(let j=0;j<n;j++){
    const a=j*pitch,b=a+pitch;
    const panels=round(pitch/1.93);
    const k=(i*3+j*4)%11;
    surface(a,b,lobby,arcade,0,kit.uv('shop',k/15,(k+panels)/15));
    for(const [low,high,count] of levels){
      for(let r=0;r<count;r+=12){
        const m=min(12,count-r),u=(i+j*3+r/3)%14;
        const y=row=>high-(high-low)*row/count;
        surface(a,b,y(r+m),y(r),0,kit.uv('home',u/18,(u+panels)/18,m/12,0));
      }
    }
    const u=(i+j)%4;
    surface(a,b,pent,roof,0,kit.uv('loft',u/8,(u+panels)/8));
    if(!j)continue;
    rib(a-.31,a+.31,lobby,arcade,-.08,.247,terra,tile);
    surface(a-.046,a+.046,lobby,arcade,.256,shade);
    const width=(i===0||i===4||i===5||i===10)&&j===1?.46:.215;
    rib(a-width,a+width,arcade,roof,-.1,.243,trim,cream);
    surface(a-width+.045,a+width-.045,arcade,roof,.256,cream);
    // Paired mullions in the taller top windows.
    for(const d of [-1,1]){
      const t=a+d*(width+.225);
      surface(t-.056,t+.056,pent,roof,.12,trim);
    }
  }
  if(i===2)serviceCore(kit,side,site,[...levels,[pent,roof,6]]);
  for(const a of [0,l]){
    rib(a-.4,a+.4,lobby,arcade,-.34,.417,terra,tile);
    rib(a-.39,a+.39,arcade,roof,-.31,.449,trim,cream);
    surface(a-.22,a+.22,arcade,roof,.467,cream);
    surface(a-.14,a+.14,pent+.54,roof-.56,.486,bronze);
  }
  // Deep vents of the parking levels and the open upper lintel.
  for(let j=0;j<n;j++){
    const a=j*pitch+.475,b=(j+1)*pitch-.475;
    for(const step of [1,3,5]){
      const t=lobby+(arcade-lobby)*step/6;
      surface(a,b,t-.49,t+.297,.057,kit.uv('vent'));
    }
    surface(a,b,arcade-2.26,arcade-1.1,.143,steel);
    surface(a,b,arcade-2.49,arcade-2.24,.248,tile);
  }
  for(const level of [2,5]){
    const y=lobby+level*(arcade-lobby)/6;
    rib(-.09,l+.09,y-.155,y+.088,-.02,.36,terra,tile,shade);
  }
  rib(-.33,l+.33,arcade-1.1,arcade-.48,-.24,.61,terra,tile,shade);
  surface(0,l,arcade-.48,arcade-.19,.197,shade);
  rib(-.38,l+.38,arcade-.2,arcade+.24,-.24,.66,trim,cream,shade);
  for(const y of [pent,roof-.31]){
    rib(-.39,l+.39,y-.23,y+.31,-.23,.61,cream,cream,trim);
    surface(.39,l-.39,y-.51,y-.23,.29,bronze);
  }
}

export async function trapalace(site){
  const {roof,h}=site;
  const kit=officeKit(site,trapalaceGlass(site.tower));
  const coll=[],porch=entrance(kit,site,coll);
  soffit(kit,plan,lobby,bronze);
  kit.roof(plan,roof,steel);
  coll.push({pts:plan,low:lobby,h:roof,lift:false});
  for(const [i,w] of kit.sides(plan).entries())elevation(kit,w,site,i);
  // Continuous silhouette at a distance, including the oblique bay.
  const far=[],walls=[];
  for(const [a,b,tint,wall] of [[lobby,arcade,terra,-9],[arcade,roof,0x9da69b,-14]]){
    far.push([-19.21,10.06,-8.28,21.22,a,b,tint],[.28,12.5,-10.51,-.57,a,b,tint,-Math.PI/4]);
    walls.push(wall,wall);
  }
  if(site.owner){
    arcadeLink(kit,coll,far,walls);
    skyPassage(kit,site,coll,far,walls);
  }
  steppedRoof(kit,site,coll,far,walls);
  assert.equal(max(...coll.map(v=>v.h)),h);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
