import {mason} from './north-rajin-masonry.js';
import {hall,wing} from './north-mart-form.js';

// The long walls lean east by different amounts. Follow the packed
// corners instead of squaring up the block over the service lane.
export function returns({block,face,hit},args,base){
  const corners=[[-wing,0],[-52.78,-61.19],[58.25,-60.42],[wing,0]];
  const cream=0xf0d096,slate=0x465c70,tile=0x887364;
  block(1.49,base,-41.76,107.64,10.08-base,35.19,cream);
  hit(1.49,-41.76,107.64,35.19,10.36);
  const yaw=hall.angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  // Corrugated sheet on a shallow pitch, with a darker overlap at the ridge.
  for(let i=0;i<2;i++){
    const a=corners[0],b=corners[1],d=corners[2],e=corners[3];
    const at=(l,r,k)=>[l[0]+(r[0]-l[0])*k,10.4+(k===.5?.37:0),l[1]+(r[1]-l[1])*k];
    const k=i*.5;
    face([at(a,b,k),at(e,d,k),at(e,d,k+.5),at(a,b,k+.5)],i?0x394f63:slate);
  }
  for(let i=0;i<3;i++){
    const [l,f]=corners[i],[r,b]=corners[i+1];
    const w=Math.hypot(r-l,b-f),x=(r+l)/2,z=(b+f)/2;
    const side=mason({x:hall.x+x*c-z*s,z:hall.z+x*s+z*c,y:hall.y,
      angle:hall.angle+Math.atan2(f-b,l-r)*180/Math.PI},args);
    side.block(0,base,-.24,w+.17,10.34-base,.57,cream);
    side.block(0,base,.08,w,.68-base,.14,tile);
    side.block(0,5.16,.086,w,.19,.216,0xffefca);
    side.block(0,10.19,0,w+.31,.27,.47,0xf0e2bf);
    side.hit(0,-.303,w,.699,10.46);
    const n=i===1?19:10;
    for(let j=0;j<n;j++){
      const u=((j+.5)/n-.5)*w;
      const exit=i===1&&(j===3||j===9||j===15);
      side.block(u,7.295,.07,3.56,2.02,.116,0x66594c,true);
      side.pane(u,7.426,.163,3.39,1.77,0x50626a);
      side.block(u,7.35,.196,.113,1.946,.096,0xe5d2ae,true);
      if(exit){
        side.block(u,base,.62,4.21,1.037-base,1.26,0x998879);
        side.block(u,1.037,.63,4.364,.148,1.41,0xe1d4bf);
        side.hit(u,.654,4.279,1.326,1.185);
        side.block(u,1.16,.24,3.42,2.87,.23,0x77604b);
        side.block(u,1.182,.361,.073,2.83,.077,0xb9aaa0,true);
        side.block(u,4.05,.51,4.16,.155,1.31,slate);
      }else side.pane(u,2.44,.156,3.36,1.81,0x536371);
    }
  }
  block(1.29,10.755,-30.4,110.98,.094,.77,slate);
}
