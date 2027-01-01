import {half,radius,rose,shade,coping,stone,steel,glass,sides} from './north-hyoksin-hall.js';

// Open only the street vestibule. The two recessed doors on the
// far side are closed. There is no link to an underground platform.
export function entrance(m,bottom){
  const {block,pane,hit}=m;
  const back=14.532;
  block(0,bottom,back-.173,10.117,4.623-bottom,.346,shade);
  for(const s of sides){
    const w=half-4.943,x=s*(half-w*.5),b=s*4.982;
    block(x,bottom,radius-.511,w,4.646-bottom,1.022,rose);
    block(x,bottom,radius-.494,w,.391-bottom,1.072,stone);
    block(b,bottom,17.818,.316,4.737-bottom,6.473,rose);
    block(b,.124,17.818,.361,.378,6.521,stone);
    block(s*5.209,.241,radius+.201,.672,4.266,.741,coping);
    pane(s*7.76,.923,radius+.091,1.315,2.189,glass);
    hit(x,radius-.381,w+.049,1.071,4.619);
    hit(b,17.818,.351,6.521,4.647);
    hit(s*5.209,radius+.201,.672,.741,4.577);
    const u=2.227*s;
    block(u,.06,back+.037,2.747,3.108,.144,steel);
    for(const t of sides){
      const c=u+.639*t;
      block(c,.21,back+.153,1.238,2.624,.094,0x886049);
      pane(c,1.167,back+.217,.89,1.428,glass);
      block(c-.437*t,.978,back+.289,.059,.638,.084,coping,true);
    }
    block(u,2.943,back+.222,2.71,.218,.348,coping);
    block(s*2.332,3.86,21.91,5.246,.487,3.319,coping);
  }
  block(0,3.712,18.1,10.404,1.114,6.611,rose);
  block(0,4.326,21.019,11.115,.265,.427,shade);
  hit(0,back-.046,10.112,.78,4.692);
  hit(0,19.114,9.873,9.019,5.448,3.598);
}
