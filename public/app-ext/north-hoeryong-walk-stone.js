import { ashlar,grain,letter } from './north-hoeryong-walk-type.js';

const pale=0xece6d9,cream=0xfaf5e9,stone=0xb0a598,shadow=0x6d6965;
const half=Math.PI/2;
const ruby=[0x9c3124,0xd43522,0xc0281e,0x943227,0x852019];

function star(k){
  const ring=(i,r,z)=>{
    const a=half+i*Math.PI/5;
    r*=i%2? .452:1;
    return [Math.cos(a)*r,13.716+Math.sin(a)*r,z];
  };
  for(let i=0;i<10;i++){
    const a=ring(i,.528,1.003),b=ring(i+1,.528,1.003);
    k.face([0,13.716,1.14],a,b,null,ruby[i%5],null,i%2? .84:1);
    k.face(a,ring(i,.559,.959),ring(i+1,.559,.959),b,0xb88f57);
  }
}

// The plinth stays level on each side of the sloping junction.
export function pier(k,u,y,v){
  k.place(u,y,v,0);
  function band(low,high,size,color,art=grain){
    k.box(0,(low+high)/2,0,size,high-low,size,color,art);
  }
  band(-.33,.163,3.946,0x817a70);
  band(.163,.316,3.768,0xc7baab);
  band(.316,.389,3.54,0x746f68);
  band(.389,1.861,3.48,stone);
  band(1.861,1.945,3.502,shadow);
  band(1.945,2.093,3.601,0xd6cab9);
  band(2.093,2.342,2.62,0xbbafa1);
  band(2.342,2.492,2.19,0xd8cfc3);
  for(let j=0;j<8;j++){
    const h=2.492+1.272*j;
    band(h,h+1.272,1.674,0xaaa59c);
    band(h+.014,h+1.258,1.71,j%3?pale:0xe8e4dd,ashlar);
  }
  band(12.668,12.778,1.793,shadow);
  band(12.778,12.947,2.019,cream);
  band(12.947,14.536,1.904,cream,ashlar);
  band(14.536,14.603,1.915,0xafa99c);
  band(14.603,14.729,2.014,pale);
  for(let turn=0;turn<4;turn++){
    k.place(u,y,v,turn*90);
    k.box(0,1.095,1.748,2.961,1.096,.045,0x958a80,grain);
    k.box(0,1.095,1.779,2.814,.971,.043,0xb3a89d,grain);
    for(const sign of [-1,1]){
      k.box(.785*sign,7.58,.873,.065,10.151,.063,cream);
      k.box(.646*sign,7.58,.86,.024,10.151,.02,stone);
      k.box(.391*sign,1.111,1.808,.015,.935,.025,shadow);
    }
    star(k);
    if(turn%2)continue;
    for(let i=0;i<7;i++){
      const top=11.558-i*1.281-(i>=4? .318:0);
      k.front(0,top,.872,1.047,1.147,cream,letter(i),.964);
    }
  }
}
