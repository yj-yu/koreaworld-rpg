import {supports,wash} from './north-sunchon-drying.js';
import {crockery} from './north-sunchon-jars.js';
import {objects} from './north-sunchon-courts.js';
import {green} from './north-sunchon-vines.js';
import {lines} from './north-sunchon-wires.js';
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {blank} from './north-sunchon-ink.js';
import {fences} from './north-sunchon-fence.js';

export function* court(T,site,tile,hits){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const read=plotHeight(-90,-208,tile),k=workshop(T,128,blank);
  const land=(u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y;
  function place(u,v,a,h,width,depth,height){
    k.place(u,h,v,a);
    if(width){
      const part={x:x+c*u-s*v,z:z+s*u+c*v,y:y+h,angle:angle+a};
      hits.push(footprint(part,width*.5,-depth*.5,depth*.5,height));
    }
  }
  yield* lines(k,land,place);
  yield* fences(k,land,place);
  yield* objects(k,land,place);
  yield* crockery(k,land,place);
  const ties=yield* supports(k,land,place);
  const start=k.count;
  yield* green(k,land,place);
  const opening=k.count,weights=[];
  yield* wash(k,ties,weights);
  const g=k.finish(),winter=g.index.array.findIndex(j=>j>=start);
  const dry=g.index.array.findIndex(j=>j>=opening);
  const {mesh,first}=yield* parkMesh(T,g,start);
  return {mesh,first,winter,clothes:first+opening-start,dry,weights};
}
