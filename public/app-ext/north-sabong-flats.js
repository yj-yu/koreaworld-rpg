// The deeper stair block on the back follows the eight-corner
// footprint. Balcony widths and the row of shop windows are inferred.
import {shell,haze,jade,sand,coal,signs,entry,windowAt,rear,strip} from './north-sabong-windows.js';

const cream=0xdfc2a7,dark=0x557c70,pitch=3.321;
function inset(m,u){
  for(const d of signs){
    const x=u+3.982*d;
    m.block(x,3.376,7.491,.284,17.996,1.918,shell);
    for(let j=0;j<5;j++){
      const h=3.661+j*pitch;
      windowAt(m,u+2.035*d,h+.753,6.617,1.944,1.667,d+j);
      strip(m,u+.647*d,h+.094,6.767,.577,2.32,coal);
    }
  }
  for(let j=0;j<5;j++){
    const h=3.661+j*pitch;
    m.block(u,h-.153,7.443,7.937,.216,1.737,shell);
    m.block(u,h+.035,8.245,7.74,.926,.209,jade);
    m.rail(u,h+.972,8.256,7.759,.097,.292,0x8cb896);
    for(const d of signs){
      m.face([[u+3.812*d,h+.176,8.372],[u+3.722*d,h+.176,8.372],
        [u+.106*d,h+.798,8.372],[u+.234*d,h+.798,8.372]],0x96b9a0,true);
    }
    m.block(u,h+.159,8.154,.118,3.078,.152,shell,true);
  }
  m.block(u,20.09,7.532,7.914,1.16,1.524,jade);
  m.block(u,21.154,7.625,7.947,.135,1.638,dark);
}

export function flats(m){
  m.block(0,-.623,.965,41.416,21.578,11.273,cream);
  m.block(-.927,-.63,-6.514,22.235,21.576,3.596,sand);
  m.block(0,-.63,7.38,41.423,4.121,1.642,0xb89e8c);
  m.block(0,2.923,7.431,41.647,.553,2.55,dark);
  m.block(0,3.426,7.52,41.667,.202,2.68,shell);
  for(const d of signs){
    inset(m,8.26*d);
    const u=16.513*d;
    m.block(u,3.423,7.45,8.424,17.429,1.655,cream);
    m.block(20.636*d,3.506,7.498,.327,17.8,1.874,shell);
    for(let j=0;j<6;j++)for(const t of signs){
      m.pane(20.82*d,.767+j*pitch,.946+t*3.211,1.739,1.76,haze,0,-d);
    }
  }
  m.block(0,3.454,7.428,8.481,17.424,1.67,cream);
  for(let i=-1;i<=1;i++){
    const u=i*16.513;
    for(const d of signs)for(let j=0;j<5;j++)
      windowAt(m,u+1.94*d,4.456+j*pitch,8.29,2.189,1.719,j+d+i);
    entry(m,u,.13,8.231,dark);
    for(const d of signs)for(const t of [2.523,4.813,7.124]){
      const x=u+t*d;
      if(Math.abs(x)>20)continue;
      m.pane(x,.582,8.284,2.176,2.081,haze);
      strip(m,x,2.12,8.32,2.2,.082,shell);
      m.rail(x,.441,8.347,2.308,.143,.324,shell);
    }
  }
  for(let i=-6;i<=6;i++){
    const x=i*3.084;
    rear(m,6,.39,pitch,x,1.82,i>=-3&&i<=3?-8.331:-4.741);
  }
  m.block(0,20.713,1.92,41.839,.313,13.103,shell);
  m.block(-.924,20.727,-6.514,22.727,.284,3.985,0x91958a);
  m.block(-1.114,20.866,-3.546,7.716,1.639,4.249,0xd5bea1);
  m.block(-1.114,22.434,-3.546,8.127,.217,4.695,0x889594);
  m.hit(0,1.861,41.554,13.062,21.064);
  m.hit(-.924,-6.52,22.291,3.539,21.036);
}
