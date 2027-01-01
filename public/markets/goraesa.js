import { windowShop } from './shop-window.js';

// Gunam-ro corner. The shop photograph and map agree on the five bays.
// Dimensions, skewer angles, opening hours and prices are estimates.
export const site = {
  id: 'market-goraesa', x: 192491, z: 266722, yaw: 125*Math.PI/180,
  sheets: ['shop','gunam'], hours: [9,22],
  build(p, open) {
    const { box, sign, face } = p;
    const black = 0x161e23, brass = 0xe9ab48, silver = 0x9ca8ad;
    for(let i=0;i<5;i++){
      const x = (i-2)*4.16;
      box(x,0,.28,4.16,8.2,.44,black,{cell:'fish-glass',lit:open?.38:.04});
      for (let j=-1;j<=1;j++) box(x+j*2.08,0,.53,.065,8.2,.1,black);
      box(x,6.62,.54,3.94,.085,.08,0xffdc89,{lit:open?.85:.04});
    }
    for(const y of [3.6,4.45,7.32]) box(0,y,.55,20.8,.084,.13,silver);
    box(0,8.16,.54,20.94,.14,.18,brass);
    box(-10.37,0,.54,.12,8.2,.14,brass);
    box(-6.2,.04,.67,3.4,4.63,.29,black);
    box(-6.2,.04,.84,2.45,2.95,.08,black,{cell:open?'door2':'shutter'});
    for(const x of [-7.46,-4.94]) box(x,0,.89,.061,3.03,.08,brass,{lit:.77});
    box(-6.2,3,.89,2.56,.066,.08,brass,{lit:.77});
    sign('고래사',-6.2,3.88,.87,2.54,.81,'','#fffdf0',{kind:'letters',face:3});
    sign('고래사어묵',-6.35,7.05,.69,5.9,.93,'#942423','#fffbf6',{kind:'letters',face:3});
    box(-2.25,0,.62,4.98,1.29,.12,black,{cell:'sea-band'});
    box(5.23,0,.62,10.29,1.29,.12,black,{cell:'fish-board'});
    sign('부산 1등 선물세트',3.8,.7,.74,3.19,.93,'#2c1818','#ffca74');
    p.solid(0,.49,20.6,.29,3.6);
    // Lathed rings tilted along the skewer, including the exposed bamboo.
    function skewer(x, f, lean, h, pieces) {
      const ring = (y,r,i) => [x+lean*y+r*Math.cos(i*Math.PI/7),y,f+r*Math.sin(i*Math.PI/7)];
      function section(lo,hi,a,b,color) {
        for(let j=0;j<14;j++)face(ring(lo,a,j),ring(hi,b,j),ring(hi,b,j+1),ring(lo,a,j+1),color,.12);
      }
      const base = Math.min(-.08, p.next(x,f).y-p.y-.06);
      box(x,base,f,.29,.09-base,.29,black);
      section(0,h,.05,.05,0xf0d49e);
      for(const [lo,hi,r,color] of pieces){
        section(lo,lo+.12,.055,r,color);
        section(lo+.12,hi-.12,r,r,color);
        section(hi-.12,hi,r,.055,color);
      }
      p.solid(x,f,.22,.22,2);
    }
    skewer(8.65,1.38,-.37,8.14,[[4.8,5.79,.44,0xd78629],[5.82,6.8,.44,0xe3a43c],[6.84,7.83,.44,0xe69431]]);
    skewer(7.29,1.16,.007,8.59,[[5,8.21,.31,0xe6ad57]]);
    skewer(9.89,1.54,-.16,8.59,[[4.67,5.4,.64,0xe8a639],[5.43,5.94,.51,0x74381a],[5.98,6.73,.59,0xd48629],[6.75,7.18,.43,0xb42c1c],[7.2,7.73,.53,0x70371b],[7.75,8.23,.46,0x487032]]);
    for(let i=0;i<7;i++){
      const x = -3.85+i*2.34;
      box(x,0,1.9,.069,1.13,.07,black);
      box(x,1.13,1.9,.12,.09,.12,0xffd096,{lit:.75});
    }
    for(const y of [.22,.6,.98]) box(3.17,y,1.9,14.04,.025,.025,black);
    p.solid(3.17,1.9,14.1,.09,1.18);
    p.next(-6.2,.86).shop('gift','고래사어묵','goraesa','food',{bag:['어묵 선물세트',15000]},2.5);
  },
};
export const create = K => windowShop(K,site,21,8.3);
