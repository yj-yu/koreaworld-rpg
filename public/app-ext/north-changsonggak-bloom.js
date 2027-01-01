import {source} from './north-kimchaek-kit.js';

// Two small cutouts share the space below the second plaque.
export const leaf=[379,69,54,53],geranium=[443,71,52,50];
const tau=2*Math.PI;
export function* clusters(g){
  const random=source(157);
  for(const [x,y,w,h]of [leaf,geranium])g.clearRect(x-3,y-3,w+6,h+6);
  function dot(x,y,w,h,angle,col){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fill();
  }
  const bark=['#867e6e','#adad99','#c9c9ae','#e0daca','#fffde2'];
  for(let i=0;i<41;i++){
    const a=i*2.4,r=18*Math.sqrt(random());
    const x=406+r*Math.cos(a),y=95+r*Math.sin(a);
    for(let j=0;j<9;j++){
      const v=8*random()-4;
      const n=(j%2)+(random()>.65?1:0)+(y<95?1:0)+(v<0?1:0);
      dot(x+10*random()-5,y+v,1.84+random()*.47,1.67*random()+.682,tau*random(),bark[n]);
    }
    if(i%10===0)yield;
  }
  for(let i=0;i<39;i++){
    const a=2.4*i,r=18*Math.sqrt(random()),x=469+Math.cos(a)*r,y=99+Math.sin(a)*r*.734;
    dot(x,y,5.16,2.708,a,i%3?'#71984d':'#40552b');
  }
  for(const [u,v]of [[451,93],[458,84],[472,82],[482,90],[471,100],[460,98],[489,98]]){
    for(let i=0;i<14;i++){
      const a=i*2.399,r=5.342*random();
      dot(u+Math.cos(a)*r,v+Math.sin(a)*r,2.045,1.695,a,i<5?'#92272c':i%3?'#e4504e':'#ffa390');
    }
    yield;
  }
}
