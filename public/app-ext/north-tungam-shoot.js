// Paint the rows, the young tips and their autumn flowers into
// separate patches. Back leaves catch less light than fresh ones.
export const tea=[4,4,275,118],tuft=[292,6,164,113];
export const tip=[463,7,43,58],bud=[465,74,39,38];

export function* shoots({g,rand,fill,oval,line}){
  const mature=['#3f6031','#557934','#879542','#678740','#5e8036','#77973b'];
  const young=['#91b542','#b5ce52','#7da735','#92b944'];
  function leaf(x,y,r,a,col,rib){
    g.save();g.translate(x,y);g.rotate(a);
    g.beginPath();
    g.moveTo(-r,0);
    g.quadraticCurveTo(-r*.1,-.87*r,r,0);
    g.quadraticCurveTo(.08*r,.71*r,-r,0);
    g.fillStyle=col;g.fill();
    if(rib)line('#c7ce73',-r*.88,0,r*.75,-.052*r,.075*r);
    g.restore();
  }
  fill('#223c27',2,2,279,122);
  for(let i=0;i<961;i++){
    const x=4+275*rand(),y=5+116*rand(),r=3.4+4*rand();
    leaf(x,y,r,rand()*Math.PI,mature[i%6],i%3===0);
    if(i%97===0)yield;
  }
  for(let i=0;i<91;i++){
    const x=307+133*rand(),h=rand()*55;
    for(let j=0;j<6;j++){
      const y=108-j*(13-h*.167);
      leaf(x+20*rand()-10,y,5+9*rand(),-1.31+2.62*rand(),
        j<5?mature[(j+i)%6]:young[i%4],j>=4);
    }
    if(i%16===0)yield;
  }
  line('#a5ae5d',479,59,487,18,2.2);
  for(let i=0;i<4;i++){
    const s=i%2?1:-1;
    leaf(481+7*s+i*1.4,45-8*i,12.65,-s*.761,young[i],true);
  }
  leaf(488,19,10,-1.45,'#d2dd6c',true);
  const x=484,y=93;
  for(let i=0;i<5;i++){
    const a=1.25664*i;
    oval('#f8f3d5',x+9*Math.cos(a),y+9*Math.sin(a),8,6.2,a);
  }
  oval('#eda828',x,y,7.7,7.7,0);
  for(let i=0;i<17;i++){
    oval('#ffe471',x+6*rand()-3+4*Math.cos(2.4*i),y+6*rand()-3+4*Math.sin(2.4*i),1.26,1.37,0);
  }
}
