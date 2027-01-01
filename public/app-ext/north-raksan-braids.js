// The strings are painted top to bottom around a thin central cord.
// Draw each pepper with its own shoulder, bent tip and green stem.
import {source} from './north-kimchaek-kit.js';

export const peppers=[480,3,29,99],corn=[417,69,30,56];
export function* strings(g){
  g.clearRect(478,1,34,104);g.clearRect(415,67,35,61);
  const r=source(7273),reds=['#a92316','#ce301d','#7c1a12','#e74224','#b81d16'];
  g.fillStyle='#866739';g.fillRect(494,3,1.13,86);g.fillRect(431,69,1.17,48);
  for(let j=0;j<23;j++){
    for(const side of [-1,1]){
      const x=494+(r()-.5)*4,y=81-j*3.37+2*r();
      const X=x+(3.64+r()*7.34)*side,Y=y+9.21+r()*8.04;
      const bend=x+(X-x)*.77;
      g.fillStyle=reds[Math.floor(5*r())];g.beginPath();
      g.moveTo(x,y);
      g.quadraticCurveTo(bend+side*4.84,y+1.24,X,Y);
      g.quadraticCurveTo(bend-side*1.43,y+9.06,x,y+3.9);g.fill();
      g.fillStyle='#ff8653';g.beginPath();
      g.ellipse(x+side*3.35,y+3.51,.653,2.03,-side*.897,0,6.284);g.fill();
      g.fillStyle='#62612a';g.fillRect(x-1,y-.53,2.37,2.09);
    }
    if(j%9===0)yield;
  }
  for(let j=0;j<6;j++){
    for(const d of [-1,1]){
      g.save();g.translate(432+d*2,74+(5-j)*6.5+r());g.rotate(-d*(.196+r()*.243));
      g.fillStyle='#b37227';g.beginPath();g.ellipse(0,7,3.561,8.016,0,0,6.284);g.fill();
      for(let t=0;t<6;t++){
        g.fillStyle='#f9b332';g.fillRect(-2.8,1+t*1.993,5.646,1.663);
        g.fillStyle='#ffe187';g.fillRect(-2.233,1+t*1.993,1.583,1.519);
      }
      g.restore();
    }
  }
}
