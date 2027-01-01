import {buildGrounds} from './lib/royal-grounds.mjs';

// The two hills face different directions. The footprint of each wall
// supplies the local frame. See audit/regional-landmarks/gyeongneung.md.
for(const [burial,x,z,angle,name,title,way] of [
  ['deokjong',-7336.4,-7019.75,-.785,'덕종','King Deokjong',461481319],
  ['sohye',-7490.41,-7055.33,-.17,'소혜왕후','Queen Sohye',461481321]
]){
  await buildGrounds({burial,x,z,angle,id:'goyang-gyeongneung-'+burial,
    name:'고양 서오릉 경릉 '+name+' 능침',title:'Gyeongneung Burial Mound of '+title,
    clear:[19,27],notes:'Original geometry by scripts/gen-gyeongneung-grounds.mjs. OpenStreetMap contributors (ODbL) way '+way+'. Wikimedia Commons Gyeongneung photographs as reference. Estimated mound position, measurements, sculpture and night lighting.'});
}
