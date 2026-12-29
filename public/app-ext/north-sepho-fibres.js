// Cut hay is close packed under the lean-to. The same stalks are
// much farther apart around the mown track across the hill.
export function* meadow({fill,line,rand,g}){
  function oval(col,x,y,w,h){
    g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);
    g.fillStyle=col;g.fill();
  }
  const grass=['#88a449','#9db855','#7e9840','#bdda75','#749644','#cad87b'];
  const hay=['#e6c67f','#b99248','#846a36','#d5a961','#f5db8b','#978249','#ccb066'];
  const any=a=>a[Math.floor(rand()*a.length)];
  fill('#867243',132,73,117,79);
  fill('#9d854a',370,156,85,67);
  for(let j=0;j<1278;j++){
    const y=76+70*rand(),x=135+93*rand(),n=rand()*16;
    line(any(hay),.35+rand()*1.064,x,y,x+n,y+rand()*8-4);
    const u=373+65*rand(),v=160+52*rand();
    line(any(hay),1.42,u,v,u+8*rand(),v+rand()*9);
    if(j%181===0)yield;
  }
  // Several tufts per patch, tapering down at both edges. Leave sky
  // between stems, including the strip above the sheep's hooves.
  for(let j=0;j<9;j++){
    const a=11+13.24*j+rand()*4,y=149-rand()*2;
    const top=24+21*rand()+11*Math.sin(.391*j);
    for(let d=0;d<13;d++){
      const x=a+(rand()-.5)*10,q=rand()-.499;
      const span=top*(.214+.846*rand()),n=x+q*14;
      line(any(grass),1.92,x,y,n,y-span*.52);
      line(any(grass),1.14,n,y-span*.52,n+q*12,y-span);
      if(d===0||d===7)oval('#e5d699',n+q*12,y-span,1.32,3.59);
    }
    if(j%3===0)yield;
  }
  for(let j=0;j<8;j++){
    const x=141+j*4.64,y=219,t=rand()*17+33,q=(rand()-.5)*9;
    line('#79954d',2,x,y,x+q,y-t);
    for(let i=1;i<=4;i++)oval(any(grass),x+q*i/4,y-t*i/4,3.33,4.77);
    for(let d=-1;d<2;d++)oval(j===1?'#ffd45f':'#e9b9dd',x+q+d*2,y-t-5+(d===0?0:3),1.91,2.83);
  }
  yield;
  fill('#b29975',252,73,124,79);
  fill('#bcb883',0,156,129,67);
  for(const x of [279,340]){
    fill('#897050',x,74,13.5,76);
    fill('#c4af92',x+2,74,8,76);
    for(let j=0;j<15;j++){
      const y=75+j*5;
      line('#6e5746',.87,x+.2,y,x+7,y+1.82);
      line('#79634e',.87,x+12.66,y,x+7,y+1.82);
    }
  }
  for(let j=0;j<690;j++){
    const x=254+121*rand(),y=74+74*rand(),e=Math.min(x-254,375-x);
    if(e<rand()*14)oval(any(grass),x,y,rand()*2,1.6);
    else fill(j%3?'#e0cfa680':'#614b3a6e',x,y,.54+rand()*2,1.25);
    const u=3+119*rand(),v=158+61*rand();
    line(any(grass),1.044,u,v,u+rand()*4-1,v+1.764);
    if(j%144===0)yield;
  }
  for(let j=17;j>0;j--)oval('#3c30262a',483.5,189,1.302*j,1.484*j);
}
