import {source} from './north-kimchaek-kit.js';

// A strip on the same sheet as the school name. Pick out the dusty
// thoroughfare between the landing and the steps, and its grassy edge.
export const dirt=[8,136,496,112];
export function* clay(g){
  const rng=source(6007551);
  const scatter=(x,y,w,h,a,col)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,6.284);
    g.fillStyle=col;g.fill();
  };
  g.fillStyle='#b9946b';g.fillRect(0,128,512,128);
  for(let i=0;i<480;i++){
    const x=rng()*512,y=135+rng()*122;
    const tone= y>238&&Math.abs(x-400)>33||x>464||x<27?
      'rgba(95,108,52,.127)':i%5?'rgba(235,200,158,.057)':'rgba(111,71,38,.075)';
    scatter(x,y,5+rng()*29,1+rng()*4,rng()*.254-.127,tone);
    if(i%64===63)yield;
  }
  for(let j=0;j<215;j++){
    const t=rng(),w=Math.sin(4.37*t)*11;
    const x=235+163*t+w+38*(rng()-.5),y=165+84*t+15*(rng()-.5);
    scatter(x,y,3+rng()*17,2+6*rng(),.518,'rgba(252,216,173,.041)');
    if(j%64===63)yield;
  }
  const flecks=['#ffe9c958','#7955324a','#64513b52','#eee3bb45'];
  for(let i=0;i<2841;i++){
    g.fillStyle=flecks[i%4];
    g.fillRect(rng()*512,130+rng()*125,.6+rng()*1.702,.329+rng()*.768);
    if(i%320===319)yield;
  }
}
