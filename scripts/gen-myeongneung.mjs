import {buildShrine} from './lib/royal-shrine.mjs';
import {buildGrounds} from './lib/royal-grounds.mjs';

// The gate is estimated from the aerial view along the perpendicular
// to the back wall. Both models use the same axis for the eastern return.
const x=-6875.17,z=-6460,angle=-1.367,distance=59;
const notes='Original geometry by scripts/gen-myeongneung.mjs. OpenStreetMap contributors (ODbL) way 480318771. Wikimedia Commons Myeongneung aerial and shrine photographs as references. Estimated gate position, dimensions, steps, ornament and night lighting.';
await buildShrine({id:'goyang-myeongneung',name:'고양 서오릉 명릉 정자각',
  title:'Myeongneung T-shaped Shrine, Seooreung, Goyang',myeong:true,x,z,angle,dem:35.75,notes});
await buildGrounds({id:'goyang-myeongneung-hongsalmun',name:'고양 서오릉 명릉 홍살문과 참도',
  title:'Myeongneung Red Arrow Gate and Ceremonial Path',gate:true,landing:9.1+11*.38,
  x:x+distance*Math.sin(angle),z:z+distance*Math.cos(angle),angle,clear:[-8,-16,-24,-32,-40],notes});
