import {stand} from './north-suyang-rims.js';
const charcoal=0x363638,paint=0x617372,steel=0xc1c6c1,hide=0x47342a;
export function cycle(m,x,z,ground){
  const l=ground(x-.546,z),r=ground(x+.546,z);
  const y=(l+r)/2,pitch=(r-l)/1.092;
  const {bar,run}=stand(m,x,y,z,pitch);
  const stem=[-.374,.873,0],pin=[.065,.302,0],back=[.546,.335,0];
  run(.023,paint,stem,[-.405,.735,0],[-.175,.389,0],pin,[.217,.864,0]);
  run(.016,steel,[-.391,.798,0],[-.085,.468,0],[.117,.492,0]);
  for(const side of [-1,1]){
    const t=side*.057;
    run(.017,paint,[-.396,.747,t*.5],[-.503,.384,t],[-.546,.335,t]);
    run(.012,paint,pin,[.546,.335,t],[.193,.774,0]);
    run(.012,steel,[.546,.335,t],[.712,.726,t],[.389,.742,t],[.236,.712,0]);
    run(.014,steel,[-.37,.998,0],[-.38,1.062,t*3],[-.21,1.038,t*4.25]);
    bar([-.286,1.05,t*3.7],[-.197,1.038,t*4.3],.023,charcoal);
    bar([.01,.302,side*.074],[.121,.302+side*.14,side*.103],.017,paint);
    m.block(x+.123,y+.282+side*.14,z+side*.125,.094,.042,.096,charcoal,true);
  }
  run(.009,charcoal,[-.251,1.033,.217],[-.521,.986,.085],[-.412,.724,.045]);
  run(.021,steel,stem,[-.37,.999,0]);
  bar([.045,.286,-.143],[.083,.009,-.17],.012,paint);
  m.block(x+.194,y+.87,z,.241,.058,.188,hide,true);
  m.block(x+.075,y+.885,z,.099,.038,.077,hide,true);
  for(const u of [.418,.521,.622,.696])
    bar([u,.731,-.061],[u,.731,.061],.007,steel);
  bar([-.457,.814,0],[-.561,.816,0],.047,steel,8);
  m.block(x-.556,y+.781,z,.018,.072,.072,0xf7dfad,true);
  m.block(x+.739,y+.686,z,.032,.044,.051,0xad4633,true);
  run(.024,paint,back,[.068,.302,0]);
  m.block(x+.288,y+.298,z+.066,.547,.09,.036,paint,true);
  m.hit(x,z,1.76,.305,y+.756,y-.028);
  m.hit(x+.176,z,.27,.187,y+.924,y+.722);
  m.hit(x-.314,z,.205,.497,y+1.083,y+.699);
}
