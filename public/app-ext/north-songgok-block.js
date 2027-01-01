// w1254687474. Preserve this long rectangle across the secondary
// road. Only the outline is known. The pitched roof, lime render,
// teal shutters and changing sill heights on the slope are estimates.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';

const plaster=0xe1d3a9,base=0x9a8d76,gate=0x447775;
const trim=0xebe3ce,dark=0x3a534b,iron=0x72786d,ridge=0xb0b7b2;
const sides=[-1,1];
export default Object.assign(building,homes);

function shutter(m,x,y){
  const z=7.144;
  m.block(x,y-.369,z+.183,4.487,.368,.697,base);
  m.block(x,y,z,4.214,3.058,.105,dark);
  for(const d of sides){
    m.block(x+d*1.017,y+.027,z+.091,1.971,2.982,.082,gate);
    m.block(x+d*2.15,y,z+.146,.185,3.383,.172,trim);
    m.block(x+d*.093,y+1.419,z+.192,.052,.382,.078,iron);
    for(const h of [.308,2.481])m.rail(x+d*1.046,y+h,z+.155,1.983,.097,.051,dark);
  }
  m.block(x,y+3.109,z+.231,4.495,.198,.601,trim);
  m.block(x,y+3.307,z+.341,4.732,.087,.983,iron);
}

function building(...args){
  const {pts:p,h,k,hEst,flags}=args[0];
  if(!hEst||k!==0||h!==10||flags!==28||p.length!==8||
     Math.abs(p[0]+177134.3)>.04||Math.abs(p[1]+94310.2)>.04)return homes(...args);
  const m=mason({x:-177096.6,z:-94315.93,y:36.267,angle:-177.86},args);
  m.block(0,-.351,0,74.846,6.293,14.143,plaster);
  m.block(0,-.314,0,74.903,2.26,14.202,base);
  m.block(0,5.762,0,75.144,.327,14.888,trim);
  for(const d of sides){
    const x=d*37.426;
    m.face([[x,5.925,-7.102*d],[x,7.932,-.518*d],
      [x,7.932,.518*d],[x,5.925,7.102*d]],plaster);
    m.block(x,6.44,0,.159,.488,1.997,dark);
    m.block(37.634*d,5.743,0,.211,.221,14.831,iron);
    m.block(0,5.862,7.675*d,76.444,.208,.177,iron);
    for(let j=0;j<31;j++){
      const a=-38.13+j*2.46,b=a+2.46;
      m.face([[a*d,5.973,d*7.746],[b*d,5.973,d*7.746],
        [b*d,8.084,0],[a*d,8.084,0]],j%4?ridge:0x9ea9ac);
    }
  }
  m.block(0,8.034,0,76.564,.156,.47,iron);
  // The door facing the east end of the lane has a lower
  // threshold. Follow the six samples at the ends of the sills.
  const sills=[.648,.613,.832,1.076,1.307,1.472];
  for(let j=0;j<6;j++){
    const u=(j-2.5)*12.472;
    shutter(m,u,sills[j]);
    for(const d of sides){
      const x=u+4.119*d;
      m.rail(x,2.631,7.221,2.518,.147,.39,trim);
      m.pane(x,2.776,7.132,2.377,1.572,0x3b5554);
      for(const i of [-1,0,1])m.rail(x+.598*i,2.769,7.176,.063,1.586,.056,trim);
      m.rail(x,3.922,7.169,2.419,.068,.066,trim);
      m.rail(x,4.326,7.171,2.57,.134,.293,trim);
      m.pane(x,3.351,-7.148,2.38,1.091,0x415b5c,-1,0);
    }
    m.block(u-6.164,.213,7.097,.391,5.608,.248,trim);
    m.block(u-6.071,.497,7.416,.107,5.412,.114,iron);
  }
  m.block(0,4.932,7.174,74.874,.149,.155,0xc8b587);
  m.hit(0,0,74.85,14.323,8.18);
  return true;
}
