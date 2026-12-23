// The Classic 500 at Konkuk University Station. North A and south B
// share a five-storey street wall. Coordinates in metres, +z south.
// See contributions/assets/the-classic-500.json for geometry sources.
import { retailMesh } from './myeong-retail.mjs';
import { streetGlazing } from './star-city-frontage.mjs';
import { classicSkin } from './classic-skin.mjs';

const ry=-Math.acos(.926),deck=21.45;
export const classicSite={
  id:'the-classic-500',name:'더클래식500',english:'The Classic 500',gu:'광진구',
  previousName:'더클래식500 노유자시설동',kind:7,flags:40,tile:'16_6',index:57,previous:1812*.1,
  key:'4eb6fcc1143ce17b3966d971b298fa8b95f2a6ab294c80042c6a2a53bef5eec1',
  x:8200.9,z:3120.8,h:181.2,ry,r:60,yOff:0,
  landings:[[4.2,-23,50],[3.47,29.75,40]],
  lobby:57,porch:[8223.7,3125.3,12.8],
};
const ink=0x293846,steel=0x667483,bright=0xb5c3cc,ivory=0xd3cabc;
const cladding=0xc2b08d,dark=0x72644f,white=0xf0f1e9;
const box=(l,r,n,s)=>[[l,n],[r,n],[r,s],[l,s]];
const towers=[{
  // The two recessed spines and opposing glass wings give each
  // tower a notched plan. The longer slot faces the other tower.
  h:classicSite.h,
  plan:[[-4.5,-38.8],[12,-38.8],[12,-30],[21.85,-22.25],[28,-22.25],[28,-4.5],
    [18.3,-4.45],[16,1],[10.3,1.2],[10,-4.85],[1.3,-4.55],[1.6,.7],
    [-5.1,1],[-8.1,-3],[-19.8,-2],[-21.5,-20],[-11.9,-20.9]],
  core:[7,8,10,11,12],slot:[1,3,6,9,15],
  fins:[0,2,4,13,14,16],tips:[1,4,15],
  far:[[-4.5,12,-38.8,-2],[-20.5,28,-22,-4]],
  plant:[-17,-8.5,-18,-7],
},{
  // 148.3 m is a parallax estimate, not a second 50-storey block.
  h:148.3,
  plan:[[10.1,46],[-4.9,46],[-5,39],[-14.9,27.8],[-18,27.9],[-18,14.8],
    [-6.1,14.5],[-6.2,8.2],[-1.8,8.1],[-1.7,13.9],[9.2,13.7],[9,6.6],
    [15.4,6.5],[15.6,13.9],[28.7,13.7],[28,28.8],[21,28.9]],
  core:[6,7,8,10,11,12],slot:[1,3,9,15],
  fins:[0,2,4,5,14,16],tips:[1,4,14],
  far:[[-5,12,14,46],[-18,28,14,28]],
  plant:[16.5,25,16.1,25.5],
}];

export async function classic500() {
  const {uv,png}=classicSkin();
  const {face,strip,roof,block,detail,finish}=retailMesh(classicSite.id,0,0,{
    unitsPerMetre:180,meshopt:false,roughness:.28,metallic:.19,receiveShadow:true,
  });
  const coll=[],far=[[-29,27,-42,44,5,deck,cladding]],walls=[5];
  const sides=plan=>plan.map((p,i)=>strip(p,plan[(i+1)%plan.length]));
  function solid(pts,low,h,lift){
    coll.push({pts,low,h,lift});
  }
  function helipad(x,z,y,h,lift){
    const l=x-10.56,r=x+10.56,n=z-10.56,s=z+10.56;
    // Both decks share a continuous edge. The paint is flush with the slab.
    for(const edge of sides(box(l+1,r-1,n+1,s-1)))
      edge.surface(0,edge.length,y,h-.5,0,steel);
    face([[l,h-.5,n],[r,h-.5,n],[r,h-.5,s],[l,h-.5,s]],steel);
    face([[l,h,n],[l,h,s],[r,h,s],[r,h,n]],uv('pad'+lift));
    solid(box(l,r,n,s),y,h,lift);
    for(const wall of sides(box(l,r,n,s)))wall.surface(0,wall.length,h-.5,h,0,uv('edge'));
  }

  function tower({plan,h,core,slot,fins,tips,far:boxes,plant},lift){
    const [x,z,floors]=classicSite.landings[lift];
    const y=h-5.4,top=y-6.5;
    const tip=i=>tips.includes(i%plan.length)?y+3.35:y;
    for(const [i,wall] of sides(plan).entries()){
      const {length:w,surface,p,cap,end}=wall;
      const material=core.includes(i)?'core':slot.includes(i)?'slot':'suite';
      const columns=Math.max(1,Math.round(w/1.44));
      const width=material==='suite'?columns/24:material==='core'?.75:1;
      const a=material==='suite'?((lift*3+i*5)%(25-columns))/24:0;
      surface(0,w,deck-.03,top,0,uv(material,a,a+width,1,1-(floors-5)/45));
      // The dark edge is a real projecting return. Keep the window
      // lines horizontal even where a light blade rises to the corner.
      if(fins.includes(i)){
        // Each fin meets the solid podium. Leave out the buried bottom cap.
        const endY=tip(i)-.42;
        surface(-.05,.32,deck,endY,.31,uv('spine'));
        cap(-.05,.32,endY,-.05,.31,steel);
        end(-.05,deck,endY,-.05,.31,ink);
        end(.32,deck,endY,.31,-.05,ink);
      }
      const aY=tip(i),bY=tip(i+1);
      face([p(0,top),p(0,aY),p(w,bY),p(w,top)],uv('crown'));
      if(aY>y || bY>y) {
        face([p(w,y-.16),p(w,bY),p(0,aY),p(0,y-.16)],steel);
        face([p(0,aY-.23,.04),p(0,aY,.04),p(w,bY,.04),p(w,bY-.23,.04)],uv('tip'));
      }
    }
    // The north wing overhangs the recessed arrival court.
    if(!lift)face([[21,deck-.03,-13],[28,deck-.03,-13],[28,deck-.03,-4.5],[21,deck-.03,-4.5]],steel);
    roof(plan,y,0x808686);
    solid(plan,deck-.03,y,lift);
    const [l,r,n,s]=plant;
    // Stamp the vents onto the plant room to avoid a second layer of
    // almost coplanar, opaque faces on its sides and lid.
    const room=box(l,r,n,s);
    solid(room,y,y+2.78,lift);
    for(const q of sides(room))q.surface(0,q.length,y,y+2.78,0,uv('vent'));
    face([0,3,2,1].map(i=>[room[i][0],y+2.78,room[i][1]]),uv('plant'));
    helipad(x,z,y,h,lift);
    for(const b of boxes){
      far.push([...b,deck-.03,y,0x4c657c]); walls.push(-14);
    }
    far.push([x-10.56,x+10.56,z-10.56,z+10.56,y,h,bright]);walls.push(0);
  }

  // The arcade opens to the motor court between the two east wings.
  // Give each half its own glass, canopy and roof destination.
  function entrance(lift){
    const z=lift?4.45:-4.45,w=8.9,x=21.34,glass=.16;
    const wall=strip([x,z-w/2],[x,z+w/2]);
    const {surface,extrusion:rib,cap}=wall;
    surface(0,w,0,12.4,0,uv('lobby'));
    for(const a of [1.62,4.45]){
      surface(a+.05,a+2.78,.1,3.35,glass,uv('door'));
      surface(a+1.38,a+1.46,.1,3.35,.18,steel);
      for(const b of [1.21,1.62])rib(a+b-.027,a+b+.027,1.03,1.81,glass,.269,ivory);
    }
    rib(0,w,3.35,3.535,.03,.24,bright);
    rib(0,w,4.05,4.36,-.07,2.8,steel,bright,ink);
    cap(.21,w-.21,4.045,2.57,2.42,uv('tip'));
    surface(.79,w-1.79,3.7,4.29,2.83,uv('letters',1,0));
    surface(w-1.45,w-.89,3.65,4.355,2.83,uv(lift?'B':'A',1,0));
    surface(.43,w-.45,3.56,4.36,2.806,ink);
    surface(w-1.64,w-1.6,3.65,4.32,2.835,ivory);
    solid(box(x-.62,x+glass,z-w/2,z+w/2),0,12.4,lift);
    solid(box(x,x+2.8,z-w/2,z+w/2),4.04,4.36,lift);
  }

  function podium(){
    const plan=podiumPlan;
    streetGlazing(classicSite,plan,{strip,face,uv});
    roof(plan,deck,0x968d7d);
    // The 25 m outdoor pool runs across the shared level between the wings.
    // Keep the deck walkable. The water is surface art only.
    const terrace=box(-27,6,-1.6,12.3);
    face([0,3,2,1].map(i=>[terrace[i][0],deck+.01,terrace[i][1]]),uv('planks'));
    const water=box(-23.7,1.3,1.54,7.54);
    face([0,3,2,1].map(i=>[water[i][0],deck+.022,water[i][1]]),uv('pool'));
    // Bent sun loungers on both edges of the timber deck. Each end
    // meets the deck and leaves an open path along the coping.
    for(const z of [-1.34,11.97])for(const x of [-17.4,-13.89,-10.38]){
      const side=z<0?1:-1;
      const p=(u,v,h)=>[x+u*side,deck+h,z+v*side];
      const slat=(a,b,c,d,tint)=>face([p(0,a,b),p(0,c,d),p(.74,c,d),p(.74,a,b)],tint);
      slat(.23,.008,0,.8,steel);
      slat(0,.8,.67,.29,ivory);
      slat(.67,.29,1.89,.35,white);
      slat(1.89,.35,1.86,.009,bright);
    }
    const west=[-29,0],east=[21.14,0];
    solid([...plan.slice(0,8),east,west,...plan.slice(19)],4.8,deck,0);
    solid([east,...plan.slice(8,19),west],4.8,deck,1);
    for(const [i,wall] of sides(plan).entries()){
      const {surface,p,length:w,extrusion:rib}=wall;
      const panes=i===16||i===4||i===10;
      const mat=panes?'glass':i===17||i===18||i===19?'front':'stone';
      const n=mat==='front'?6:Math.max(1,Math.round(w/5.2));
      const spans=Math.ceil(n/6);
      for(let j=0;j<spans;j++){
        surface(j*w/spans,(j+1)*w/spans,4.8,deck,0,uv(mat,0,panes?1:Math.ceil(n/spans)/6));
      }
      if(w<2.6)continue;
      surface(0,w,deck-.52,deck,.024,dark);
      if(i<13||i>16)surface(0,w,4.8,5.12,.024,cladding);
      if(i===16||i===18||i===19){
        // Alternating slanted stone blades and a recessed glass bay on
        // Neungdong-ro, independent of the doors in the ground mesh.
        const k=i===19?-1:1;
        face([p(.08,4.8,.25),p(.08+3.05*k,deck,.25),
          p(1.42+3.05*k,deck,.25),p(1.42,4.8,.25)],i===19?0xe6c45e:cladding);
        face([p(1.42,4.8,.25),p(1.42+3.05*k,deck,.25),
          p(1.78+3.05*k,deck,.01),p(1.78,4.8,.01)],dark);
      }
      if(i===18)surface(4.15,w-3.48,18.67,20.16,.31,uv('letters',1,0));
      if(i===16){
        // Faceted corner of the street atrium, with the wider top light.
        const rib=(a,b,y,Y)=>face([p(a,y,.12),p(b,Y,.12),
          p(b+.14,Y,.12),p(a+.14,y,.12)],bright);
        for(const a of [3.4,6.3,9.2,12.1])rib(a,a-2.45,4.8,deck);
        for(let j=1;j<=3;j++)surface(0,w,4.8+4*j,4.92+4*j,.14,bright);
      }
    }
    entrance(0);
    entrance(1);
  }
  // Real depth in front of the painted elevations. Low quality stops drawing
  // before these indices, so the flat model below stays complete on its own.
  // Belt levels, mullion spacing, plant and planting are estimates.
  function towerRelief({plan,h,core,slot,fins,tips,plant},lift){
    const y=h-5.4,top=y-6.5;
    for(const [i,wall] of sides(plan).entries()){
      const {length:w,surface,cap,end,p}=wall;
      const mullion=(a,b,low,high,d,c)=>{
        surface(a,b,low,high,d,c);
        end(a,low,high,0,d,ink);
        end(b,low,high,d,0,ink);
      };
      if(slot.includes(i)||w<4){
        // Dark recessed spines keep only a pair of slim guide rails.
        if(w>4)for(const t of [.33,.67])mullion(w*t-.06,w*t+.06,deck,y-.2,.14,steel);
      }else if(core.includes(i)){
        const n=Math.max(1,Math.round(w/3.4));
        for(let k=1;k<n;k++)mullion(w*k/n-.17,w*k/n+.17,deck,top,.16,ivory);
      }else{
        // The suite glass is painted on a 1.44 m module. Every second joint
        // is a projecting mullion that runs on into the tall roof screen.
        const n=Math.max(1,Math.round(w/1.44));
        for(let k=2;k<n;k+=2)mullion(w*k/n-.05,w*k/n+.05,deck,y-.3,.2,steel);
      }
      if(w<2.6)continue;
      // Projecting belts every five floors and a deeper one below the crown.
      const a=fins.includes(i)?.33:0;
      const step=(top-deck)/9;
      // The wing above the arrival canopy stays flush: its edge is the plumb
      // line of the lift stop tested in konkuk-complex.
      const flush=!lift&&i===5;
      for(let k=slot.includes(i)?9:1;k<=9&&!flush;k++){
        const last=k===9,b=deck+k*step,t=last?.62:.34,d=last?.42:.27;
        surface(a,w,b-t,b,d,last?bright:0x8e9ca6);
        cap(a,w,b,0,d,bright);
        cap(a,w,b-t,d,0,ink);
      }
      // Give the roof screen its missing thickness and an inner face.
      const aY=(tips.includes(i)?3.35:0)+y,bY=(tips.includes((i+1)%plan.length)?3.35:0)+y;
      if(aY===y&&bY===y){
        const d=flush?.01:.12;
        surface(a,w,y-.3,y+.55,d,bright);
        cap(a,w,y+.55,-.18,d,ivory);
        face([p(w,y,-.18),p(w,y+.55,-.18),p(0,y+.55,-.18),p(0,y,-.18)],steel);
      }
    }
    // Fan cowls on the plant room, louvred boxes, pipes and planting beds
    // stay clear of the landing deck and its approach.
    const [l,r,n,s]=plant,lid=y+2.78;
    for(let k=0;k<3;k++){
      const x=l+(r-l)*(k+.5)/3;
      for(const z of [n+(s-n)*.3,n+(s-n)*.7])block(x-1.05,x+1.05,z-1.05,z+1.05,lid,lid+.5,steel,0x3a444b);
    }
    const pad=classicSite.landings[lift];
    for(const sx of [-1,1])for(const sz of [-1,1])
      block(pad[0]+sx*10-.18,pad[0]+sx*10+.18,pad[1]+sz*10-.18,pad[1]+sz*10+.18,y,h-.5,bright);
    // Safety shelf around the landing deck, just below its painted edge.
    for(const e of sides(box(pad[0]-10.56,pad[0]+10.56,pad[1]-10.56,pad[1]+10.56))){
      e.cap(-1.2,e.length+1.2,h-.62,0,1.2,0x9aa3a6);
      e.cap(-1.2,e.length+1.2,h-.64,1.2,0,ink);
      e.surface(-1.2,e.length+1.2,h-.72,h-.56,1.2,bright);
    }
  }

  function podiumRelief(){
    const green=0x55693f,hedge=0x6d8250,joint=0xa99a7d;
    for(const [i,wall] of sides(podiumPlan).entries()){
      const {surface,cap,end,p,length:w}=wall;
      const stone=!(i===16||i===4||i===10||i===17||i===18||i===19);
      // A real parapet round the walkable terrace, with a stone coping.
      const inner=(y,Y,d,c)=>face([p(w,y,d),p(w,Y,d),p(0,Y,d),p(0,y,d)],c);
      surface(0,w,deck-.52,deck+.95,.2,cladding);
      cap(0,w,deck-.52,.2,0,dark);
      cap(-.2,w+.2,deck+.95,-.3,.2,ivory);
      inner(deck,deck+.95,-.3,joint);
      if(!stone||w<2.6)continue;
      // The painted openings are 5.2 m apart and four storeys high. Place
      // sills below them so the wall has some thickness.
      const m=Math.max(1,Math.round(w/5.2)),spans=Math.ceil(m/6);
      const n=spans*Math.ceil(m/spans),bay=w/n,storey=(deck-4.8)/4;
      for(let k=0;k<=4;k++){
        if(k===4||i===8&&k<2)continue;
        const y=4.8+k*storey;
        surface(0,w,y-(k?.16:.02),y+(k?.16:.42),.2,k?ivory:cladding);
        cap(0,w,y+(k?.16:.42),0,.2,ivory);
        if(k)cap(0,w,y-.16,.2,0,dark);
      }
      for(let k=1;k<n;k++){
        const low=i===8?12.4:4.8;
        surface(k*bay-.24,k*bay+.24,low,deck-.52,.15,cladding);
        end(k*bay-.24,low,deck-.52,0,.15,joint);
        end(k*bay+.24,low,deck-.52,.15,0,joint);
      }
      for(let k=0;k<n;k++)for(let j=0;j<4;j++){
        if(i===8&&j<2)continue; // the arrival hall is glass up to 12.4 m
        // Cell of 24 x 24 texels: opening from 6 to 18 across, 6 to 17 down.
        const l=(k+.24)*bay,r=(k+.75)*bay,b=4.8+(j+.29)*storey;
        surface(l-.12,r+.12,b-.17,b,.3,ivory);
        cap(l-.12,r+.12,b,0,.3,white);
      }
    }
    // Clipped hedges in stone planters by the towers and along the south
    // terrace. They hold back from the pool, loungers and lift landings.
    for(const [l,r,n,s] of [[-26.5,-24.6,14.5,24.5],[-26.5,-23.4,28.5,39],[-10,-6.5,41,43.8],
      [-26.8,-23.6,-39.5,-24],[-20,-7,-40,-37.6],[14.5,27.5,-44.6,-41.4],[24.5,27.2,31,43.5]]){
      block(l,r,n,s,deck,deck+.42,0xb3a78f,green);
      block(l+.4,r-.4,n+.4,s-.4,deck+.42,deck+1.05,green,hedge);
    }
  }

  const podiumPlan=[[-28.7,-41.67],[-3.2,-41.67],[-3.2,-46.24],[29.99,-46.71],
    [29.86,-12.73],[23.09,-12.73],[23.09,-9.12],[21.14,-9.12],[21.14,9.11],
    [22.8,9.11],[22.8,12.81],[29.52,12.81],[29.31,46.42],[-12.66,46.72],
    [-12.66,44.15],[-19.88,44.15],[-29.49,41.8],[-29.1,26.5],[-29.01,6.5],
    [-28.98,-9.25],[-28.9,-22.7]];
  podium();
  towers.forEach(tower);
  detail(()=>{podiumRelief();towers.forEach(towerRelief);});
  const asset=await finish(await png());
  return {asset,coll,far,walls};
}
