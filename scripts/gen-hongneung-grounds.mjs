import {buildGrounds} from './lib/royal-grounds.mjs';

// The six bends of the wall give the court axis, not the mound centre.
// See audit/regional-landmarks/hongneung.md for photographs and estimates.
await buildGrounds({
  site:'hongneung',x:-7429.8,z:-7348.6,angle:-2.065,id:'goyang-hongneung-neungchim',
  name:'고양 서오릉 홍릉 정성왕후 능침',title:'Hongneung Burial Mound of Queen Jeongseong',
  clear:[19,27,35],
  notes:'Original geometry by scripts/gen-hongneung-grounds.mjs. OpenStreetMap contributors (ODbL) way 461481327. Wikimedia Commons photographs of Seooreung Hongneung as reference. Dimensions, orientation, stonework and night appearance estimated.'
});
