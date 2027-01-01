import {buildShrine} from './lib/royal-shrine.mjs';
import {buildGrounds} from './lib/royal-grounds.mjs';

// The gate is estimated from the aerial view along the perpendicular
// to the back wall. Both models use the same axis for the eastern return.
const x=-7473.5,z=-7375.87,angle=-2.066,extraSlabs=11,distance=59+extraSlabs*.717;
const notes='Original geometry by scripts/gen-hongneung.mjs. OpenStreetMap contributors (ODbL) way 480318767 and the approach boundary 480317954. Wikimedia Commons Hongneung aerial and shrine photographs as references. Estimated gate position, dimensions, steps, ornament and night lighting.';
await buildShrine({id:'goyang-hongneung',name:'고양 서오릉 홍릉 정자각',
  title:'Hongneung T-shaped Shrine, Seooreung, Goyang',hong:true,x,z,angle,dem:48.51,notes});
await buildGrounds({id:'goyang-hongneung-hongsalmun',name:'고양 서오릉 홍릉 홍살문과 참도',
  title:'Hongneung Red Arrow Gate and Ceremonial Path',gate:true,site:'hongneung',extraSlabs,landing:7.5+10*.38,
  x:x+distance*Math.sin(angle),z:z+distance*Math.cos(angle),angle,clear:[-8,-16,-24,-32,-40,-48,-56],notes});
