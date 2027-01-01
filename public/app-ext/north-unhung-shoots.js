// The needles and leaves follow the direction of each branch.
export function* shoots(g,rand,[px,py,w,h],[lx]){
  g.clearRect(px-4,0,512-px+4,h+12);
  const twig=(x,y,a,b,width,col)=>{
    g.strokeStyle=col;g.lineWidth=width;
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
  };
  const green=['#9fbd64','#c4d476','#c4d481','#84ae68','#9fb660'];
  function bush(x,y,u,v,size){
    const n=Math.hypot(u-x,v-y),a=(u-x)/n,b=(v-y)/n;
    twig(x,y,u,v,2.3,'#836d42');
    for(let i=0;i<54;i++){
      const t=i/54,side=(i%2?1:-1)*(.25+.78*rand());
      const s=x+(u-x)*t,q=y+(v-y)*t;
      const r=(.33+rand()*.62)*size;
      twig(s,q,s+(a+side*b)*r,q+(b-side*a)*r,1.47,green[i%5]);
    }
  }
  for(const d of [-1,1]){
    for(let j=0;j<3;j++){
      const x=px+w/2,y=py+93-j*22;
      bush(x,y,x+d*(22-3*j),y-18,10.3);yield;
    }
  }
  bush(px+w/2,py+h,px+w/2,py+23,16);
  const x=lx+w/2;
  twig(x,py+h,x,py+21,2.9,'#af994b');
  for(let j=0;j<9;j++){
    const a=j===8?0:(j%2?1:-1),y=py+101-j*8.1;
    const l=j===8?29:34-j*.46;
    const t=(j%3*.13+.73)*a,u=Math.sin(t)*l,v=-Math.cos(t)*l;
    const p=f=>[x+u*f,y+v*f];
    const q=(f,z)=>[x+u*f+v*z,y+v*f-u*z];
    for(const d of [-1,1]){
      g.fillStyle=green[(j+(d===1?2:1))%5];g.beginPath();g.moveTo(x,y);
      for(let i=1;i<14;i++){
        const r=Math.sin(i*Math.PI/14)*(i%2?.259:.312);
        g.lineTo(...q(i/14,d*r));
      }
      g.lineTo(...p(1));g.fill();
      for(const f of [.2,.4,.6])twig(...p(f),...q(f+.221,d*.217),.69,'#e8e8a5');
    }
    twig(x,y,...p(.89),1,'#c9d889');
    if(j%3===2)yield;
  }
}
