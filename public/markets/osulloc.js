import { windowShop } from './shop-window.js';

// Gunam-ro tea house. Five panes and the exposed ceiling truss follow the
// shop photograph. Measurements, hours and takeaway price are estimates.
export const site = {
  id: 'market-osulloc', x: 192605.4, z: 266903.3, yaw: -67*Math.PI/180,
  sheets: ['shop','gunam'], hours: [10,22],
  build(p, open) {
    const { box, sign, face } = p;
    const frame = 0xada69e, black = 0x212127, silver = 0xbfc0b9;
    box(0,0,.24,6.83,7.85,.38,black,{cell:'tea-glass',lit:open?.32:.06});
    for(const x of [-3.31,3.31]) box(x,0,.45,.34,7.95,.6,frame);
    box(0,7.52,.45,6.96,.51,.6,frame);
    for(let i=0;i<=5;i++){
      const x = -3.135+1.254*i;
      box(x,0,.47,.036,7.52,.066,black);
      box(x+.012,0,.504,.012,7.52,.012,silver);
    }
    for(const y of [2.87,3.26,6.61,7.44]){
      box(0,y,.48,6.28,.064,.06,black);
      box(0,y+.037,.516,6.28,.015,.009,silver);
    }
    for(const y of [2.92,6.68]) for(let i=0;i<30;i++){
      const x = -3.12+i*.208, a = y+(i%2)*.28, b = y+.28-(i%2)*.28;
      face([x,a,.447],[x+.208,b,.447],[x+.208,b+.035,.447],[x,a+.035,.447],0xc3c7ca);
    }
    sign('OSULLOC',0,7.09,.61,3.06,.65,'','#fffdf9',{kind:'letters',face:9});
    for(const x of [-.11,.11]) box(x,.61,.57,.021,.55,.052,silver);
    box(0,0,.54,6.29,.075,.36,frame);
    p.solid(0,.45,6.86,.52,7.9);
    for(const side of [-1,1]){
      for(const [a,w,f] of [[1.61,1.18,1.26],[2.96,1.48,1.67]]){
        const q = p.next(a*side,f);
        q.box(0,-.09,0,w,.53,.54,0x514d49);
        for(let i=0;i<10;i++) q.box(0,.019+i*.044,.287,w,.013,.02,silver);
        for(let i=0;i<=32;i++) q.box(w*(i/32-.5),0,.286,.014,.46,.025,silver);
        // Overlapping leaf sprays. The outer branches spread over the basket.
        for(let j=0;j<460;j++){
          const x=w*.53*Math.sin(j*5.47), z=.31*Math.sin(j*3.61);
          const h=.21+.14*Math.cos(7*x+side)+.14*Math.cos(4*x)+.22*(1-2*Math.abs(z));
          const y=.42+(.5+.5*Math.sin(j*1.263))*h;
          const d=.04*Math.cos(j*1.9), r=.047+.026*Math.sin(j*.41);
          const green=[0x325333,0x65844c,0x396335,0x749753,0x4a773a][j%5];
          q.face([x-r,y-d,z],[x,y-.07,z+.021],[x+r,y+d,z],[x,y+.09,z-.03],green,.16);
        }
        q.solid(0,0,w,.59,.89);
      }
    }
    for(const x of [-1.56,1.56]){
      for(const a of [-.21,.21]) box(x+a,0,.84,.033,.46,.42,silver);
      box(x,.46,.84,.5,.064,.45,0xe7e6dc);
      box(x,.51,.66,.5,.31,.06,0xe7e6dc);
    }
    if(!open) box(0,.07,.49,6.25,2.79,.04,black,{cell:'shutter'});
    p.next(0,.54).shop('tea','오설록 해운대점','osulloc','goods',{bag:['녹차 한 상자',12000]},1.5);
  },
};
export const create = K => windowShop(K,site,7.05,8.2);
