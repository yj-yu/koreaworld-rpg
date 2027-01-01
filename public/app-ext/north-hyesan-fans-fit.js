import {bindActors} from './north-rigid-skin.js';
import {ribs,angle} from './north-hyesan-fans-fold.js';
import {knots,gap} from './north-hyesan-fans-silk.js';

// Do the rigid weld before connecting neighbouring fan and scarf
// panels. Their shared vertices then have just one transform.
// The skirt blends from the waist joint to a trailing hem.
export function* dress(T,mesh,groups,people){
  yield* bindActors(T,mesh,0);
  const g=mesh.geometry;
  const {position:p,skinIndex:ids,skinWeight:w,color}=g.attributes;
  const offsets=new Map(groups.map(([name],i)=>[name,i]));
  for(let j=0,i=0;j<people.length;j++){
    const id=s=>offsets.get(j+s),begin=i;
    const end=j+1===people.length?groups.length:people[j+1].start;
    const fan=id('rib0'),scarf=id('bow0'),gown=id('gown'),hem=id('hem');
    while(i<p.count&&ids.getX(i)<end){
      const part=ids.getX(i);
      if(part===fan+ribs-1){
        ids.setX(i,fan+p.getX(i));
        const a=angle(p.getX(i)),r=p.getY(i);
        p.setXY(i,-r*Math.sin(a),r*Math.cos(a));
      }else if(part===scarf+knots-1){
        ids.setX(i,scarf+p.getY(i));
        p.setY(i,-gap*p.getY(i));
      }else if(part===hem){
        const low=Math.min(1,Math.max(0,(-p.getY(i)+.059)/.738));
        const a=Math.round(255*low);
        ids.setY(i,gown);
        w.array[4*i]=a;w.array[4*i+1]=255-a;
      }
      if(++i%1536===0)yield;
    }
    let old=65535;
    const stop=i;
    people[j].fade=f=>{
      const v=Math.round(65535*f);
      if(v===old)return;
      old=v;
      for(let u=begin;u<stop;u++)color.array[u*4+3]=v;
      if(!color.updateRanges.some(r=>r.start===begin*4)){
        color.addUpdateRange(begin*4,4*(stop-begin));
      }
      color.needsUpdate=true;
    };
  }
  g.computeBoundingBox();g.computeBoundingSphere();
}
