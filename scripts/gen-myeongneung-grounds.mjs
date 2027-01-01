import {buildGrounds} from './lib/royal-grounds.mjs';

// OSM mound centres and open ends of the curved walls. See the reference
// photographs and placement caveats in audit/regional-landmarks/myeongneung.md.
for(const [site,x,z,angle,name,title,ways] of [
  ['twins',-6816.16,-6474.565,-1.344,'숙종과 인현왕후 쌍릉','Twin Mounds of King Sukjong and Queen Inhyeon','695902874, 695902875 and 480317516'],
  ['inwon',-6771,-6542.89,-1.73,'인원왕후 단릉','Burial Mound of Queen Inwon','695902876 and 480317515']
]){
  await buildGrounds({site,x,z,angle,id:'goyang-myeongneung-'+site,
    name:'고양 서오릉 명릉 '+name,title:'Myeongneung '+title,clear:[19,27,35],
    notes:'Original geometry by scripts/gen-myeongneung-grounds.mjs. OpenStreetMap contributors (ODbL) ways '+ways+'. Wikimedia Commons photographs of Myeongneung as reference. Dimensions, orientation, sculpture and night lighting estimated.'});
}
