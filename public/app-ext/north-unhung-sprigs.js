export const spray=[333,174,85,73],shoot=[430,174,77,74];
export function* sprigs(g,rand){
  g.clearRect(329,169,183,86);
  function stroke(x,y,t,l,w,c){
    const a=l*Math.cos(t),b=l*Math.sin(t);
    g.fillStyle=c;g.beginPath();g.moveTo(x,y);
    g.lineTo(x+a*.521+b*w,y+b*.521-a*w);
    g.lineTo(x+a,y+b);g.lineTo(x+a*.348-b*w,y+b*.348+a*w);g.fill();
  }
  for(const [u,h,d]of [[377,248,12],[468,246,7]]){
    for(let j=0;j<d;j++){
      const t=-2.45+1.67*j/(d-1),r=rand()*18+42;
      stroke(u,h,t,r,.03,'#957d4b');
      for(let i=1;i<=13;i++){
        const l=i*r*.073,b=.3+rand()*.738;
        const a=u+l*Math.cos(t),v=h+l*Math.sin(t);
        stroke(a,v,t+(i%2?b:-b),7+12*rand(),.172,i%3?'#ced880':'#88b465');
      }
      if(j%4===0)yield;
    }
  }
}
