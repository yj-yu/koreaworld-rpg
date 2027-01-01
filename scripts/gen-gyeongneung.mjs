import {buildShrine} from './lib/royal-shrine.mjs';
import {buildGrounds} from './lib/royal-grounds.mjs';

// The gate is estimated from the aerial view along the perpendicular
// to the back wall. Both models use the same axis for the eastern return.
const x=-7440.8,z=-6974.55,angle=-.409,extraSlabs=45,distance=59+extraSlabs*.717;
const notes='Original geometry by scripts/gen-gyeongneung.mjs. OpenStreetMap contributors (ODbL) way 480318768 and the approach boundary 480317956. Wikimedia Commons Gyeongneung aerial and shrine photographs as references. Estimated gate position, dimensions, steps, ornament and night lighting.';
await buildShrine({id:'goyang-gyeongneung',name:'고양 서오릉 경릉 정자각',
  title:'Gyeongneung T-shaped Shrine, Seooreung, Goyang',gyeong:true,x,z,angle,dem:27.74,notes});
await buildGrounds({id:'goyang-gyeongneung-hongsalmun',name:'고양 서오릉 경릉 홍살문과 참도',
  title:'Gyeongneung Red Arrow Gate and Ceremonial Path',gate:true,gyeong:true,extraSlabs,landing:7.5+16*.38,
  x:x+distance*Math.sin(angle),z:z+distance*Math.cos(angle),angle,clear:[-8,-16,-24,-32,-40,-48,-56,-64,-72],notes});
