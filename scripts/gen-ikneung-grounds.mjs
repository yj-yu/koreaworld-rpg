import {buildGrounds} from './lib/royal-grounds.mjs';

for(const gate of [true,false]){
  const angle=gate?-.507:-.48,distance=gate?59:-64;
  await buildGrounds({
    gate,angle,x:-6872.5+distance*Math.sin(angle),z:-6972.8+distance*Math.cos(angle),
    id:'goyang-ikneung-'+(gate?'hongsalmun':'neungchim'),
    name:'고양 서오릉 익릉 '+(gate?'홍살문':'능침과 석물'),
    title:gate?'Ikneung Red Arrow Gate':'Ikneung Burial Mound and Stone Guardians',
    clear:gate?[-8,-16,-24,-32,-40]:[19,27,35,43],
    notes:'Original geometry by scripts/gen-ikneung-grounds.mjs. OpenStreetMap contributors (ODbL) ways 461481317 and 480318770. Wikimedia Commons aerial and ground photographs of Ikneung as reference. Placement, dimensions, lighting and carving details estimated.'});
}
