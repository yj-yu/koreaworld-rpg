// One plant has a stalk, radiating leaves and a small crown of
// red fruit. Use the same silhouette at hand level and below the
// straw, with separate paint for spring foliage and summer berries.
export const plant=[6,170,218,132],stem=[232,168,73,132];
export const leaf=[317,224,103,61],fruit=[437,233,56,56];

export function* growing({g,oval,line,r}){
  function spear(x,y,w,tone,a){
    g.save();
    g.translate(x,y);g.rotate(a);
    g.beginPath();g.moveTo(0,0);
    for(let i=1;i<=7;i++){
      const u=i/8,h=Math.sin(u*3.142)*w*.273;
      g.lineTo(w*u,h);g.lineTo(w*(u-.029),h*.791);
    }
    g.lineTo(w,0);
    for(let i=7;i>=1;i--){
      const u=i/8,h=Math.sin(u*3.142)*w*.273;
      g.lineTo(w*u,-h);g.lineTo(w*(u-.032),-h*.776);
    }
    g.fillStyle=tone;g.fill();
    line('#fffbdb',.02*w,0,.849*w,0,.023*w);
    g.restore();
  }
  function fan(x,y,w,a){
    for(let j=-2;j<=2;j++){
      const d=w*(1-.151*Math.abs(j));
      spear(x,y,d,['#d1d390','#f5f2ae','#bcc17b','#e7e19e','#d3d593'][j+2],a+j*.65);
    }
  }
  for(let j=0;j<10;j++){
    const x=19+j*20.53,h=199+r()*33;
    line('#70903f',x,298,x-2,h,2);
    fan(x,258+r()*16,16+5*r(),r()-2.181);
    fan(x,h+19,17+6*r(),r()-2.181);
    if(j>0&&j<9)fan(x,h,24+5*r(),r()-2.181);
    yield;
  }
  line('#6c8c3c',265,298,268,203,2.5);
  fan(265,241,29,-1.53);fan(268,205,31,-1.42);
  spear(319,254,98,'#e7eaaf',0);
  for(let j=0;j<23;j++){
    const d=Math.sqrt(j)*4.136;
    const x=465+d*Math.sin(2.4*j),y=261+d*Math.cos(2.4*j);
    oval('#ac1710',x,y+1,6.3);
    oval('#eb2b1e',x-.5,y-1,5.8);
    oval('#ffbc69',x-2,y-3,1.594);
  }
}
