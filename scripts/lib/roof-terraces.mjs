// Keep a terrace and its collision surfaces together. Coordinates
// are in metres in the landmark's own horizontal and vertical frame.
import { soffit } from './yeouido-facades.mjs';

const steel=0x637278,stone=0xd2c9b8,bright=0xe3e3d7;
const fix=v=>+v.toFixed(3);

export function roofTerraces(kit,coll,far,walls){
  const {rect,block,roof,sides,uv}=kit;
  const volume=(pts,low,h,lift=false)=>coll.push({pts:pts.map(p=>p.map(fix)),low:fix(low),h:fix(h),lift});
  const proxy=(box,y,h,color,wall=-14)=>{far.push([...box,y,h,color]);walls.push(wall);};
  // Every inset keeps its own collision top. The underside matters
  // when a balcony or the upper floor extends beyond a shop corner.
  function tier(plan,y,h,tint){
    volume(plan,y,h);
    soffit(kit,plan,y,stone);
    roof(plan,h,tint);
    return sides(plan);
  }
  function box(bounds,y,h,wall=stone,top=bright){
    const plan=rect(...bounds);
    block(...bounds,y,h,wall,top);
    soffit(kit,plan,y,wall);
    volume(plan,y,h);
    return sides(plan);
  }
  function edge(w,left,right,y,h=.73){
    if(right-left<.23)return;
    const {extrusion:rib,p,surface}=w;
    rib(left,right,y-.068,y+h,-.24,.035,steel,bright);
    surface(right,left,y,y+h,-.24,stone);
    const pts=[[left,-.24],[right,-.24],[right,.035],[left,.035]].map(([t,d])=>{
      const [x,,z]=p(t,0,d);
      return [x,z];
    });
    volume(pts,y-.068,y+h);
  }
  function shed(bounds,y,h){
    for(const w of box(bounds,y,h)){
      const {length:l,extrusion:rib}=w;
      if(l>2.1)w.surface(l*.18,l*.82,y+.54,h-.52,.033,uv('vent'));
      rib(-.09,l+.09,h-.24,h,-.05,.19,steel,bright);
    }
  }
  function garden(bounds,y){
    const [l,r,a,b]=bounds;
    box(bounds,y,y+.38,0x877565,0x41523c);
    const count=Math.max(1,Math.round((r-l)/1.46));
    for(let i=0;i<count;i++){
      const x=l+(r-l)*(i+.5)/count,z=(a+b)/2;
      const radius=Math.min((r-l)/count*.61,(b-a)*.56);
      const bush=kit.circle(x,z,radius,7);
      const color=i%2?0x557344:0x6c804c;
      const ht=y+1.02+(i%3)*.18;
      for(const [j,p] of bush.entries()){
        const q=bush[(j+1)%7];
        kit.face([[p[0],y+.37,p[1]],[x,ht,z],[q[0],y+.37,q[1]]],color);
      }
    }
  }
  return {volume,proxy,tier,box,shed,edge,garden};
}
