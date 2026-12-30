import {bays,doors,span,floors} from './north-tongchon-walls.js';
import {checks,dots,flecks,masonry} from './north-tongchon-ceramics.js';

const ivory=0xe7e0cc,reveal=0x91897d,steel=0xb3b5af;
function window(k,x,y,w,h,n,high){
  const end=w*.5;
  for(const sign of [-1,1]){
    k.box(x+sign*(end+.033),y+h*.5,.127,.084,h+.124,.202,reveal);
  }
  const top=y+h;
  k.box(x,y-.076,.173,w+.218,.163,.28,0xbeb5a6);
  k.box(x,y-.012,.199,w+.27,.057,.318,ivory);
  k.box(x,top+.063,.141,w+.175,.145,.239,0x8e8171);
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    const thick=!i||i===n||i%n===n/2;
    k.box(u,y+h*.5,.106,thick?.061:.041,h,.046,steel);
  }
  for(const t of [0,high?.735:.437,1]){
    k.box(x,y+h*t,.129,w,.049,.049,steel);
  }
}
function wing(k,b){
  const {i,w,round,end}=b,main=i===doors;
  for(const [j,h]of floors.entries()){
    if(!j&&main)continue;
    const width=span(b);
    window(k,0,h,width,2.018,round?(main?9:3):i<5?4:6,!j);
  }
  for(const [j,y]of [4.21,7.545,10.875].entries()){
    if(main&&!j)continue;
    const h=j===0?.954:j===1?.674:.781;
    const art=round?dots:checks;
    k.front(0,y,.118,w+.053,h,0xffffff,art,.83);
    k.box(0,y-h*.5-.031,.18,w+.063,.085,.171,0x998a79);
    k.box(0,y+h*.5+.021,.154,w+.06,.074,.116,0xe4d8c5);
  }
  const width=round?.332:.499;
  k.box(-w*.5,5.962,.216,width,10.798,.143,0xb2a48f);
  k.front(-w*.5,5.96,.296,width-.06,10.763,0xe2d9cb,masonry,.91);
  k.box(0,11.369,.101,w+.085,.104,.414,0x827d76);
  k.box(0,11.564,.072,w+.054,.115,.439,0xbeb7a7);
  const count=Math.round(w/.295);
  for(let j=0;j<count;j++)k.box(w*((j+.5)/count-.5),11.468,.217,.137,.102,.082,ivory);
  if(end){
    const d=i===0?-1:1;
    const u=d*(w*.5-.164);
    k.box(u,5.887,.109,.794,11.244,.463,0xb1a292);
    for(let j=0;j<6;j++)k.front(u,.974+j*1.829,.35,.77,1.811,0xe8decd,masonry);
  }
  if(i===5||i===10){
    k.box(-w*.5,6.065,.198,1.216,11.557,.629,0xab9a83);
    for(let j=0;j<8;j++)k.front(-w*.5,1.232+j*1.353,.532,.998,1.339,0xffffff,dots);
    for(const d of [-1,1])k.box(-w*.5+d*.601,6.1,.404,.224,11.634,.433,0x897868);
  }
  if(!main){
    k.front(0,.964,.121,w,.621,round?0xffffff:0xc8bfaf,flecks);
    k.box(0,.633,.134,w+.018,.075,.091,0x665f57);
  }
}
export function* joinery(k){
  for(const b of bays){
    const {i,x,z,w,a}=b;
    k.place(x,0,z,a);
    if(i<12)wing(k,b);
    else{
      const n=Math.floor(w/3.54);
      for(let j=0;j<n;j++)for(const h of floors)window(k,w*((j+.5)/n-.5),h,1.41,1.536,2,false);
    }
    yield;
  }
  k.place(0,0,0,0);
}
