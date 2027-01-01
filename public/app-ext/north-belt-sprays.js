// Hand-drawn trunk grain, forked twigs and sprays. One atlas for the
// whole stand, including leafless winter. Positions do not change in wind.
function source(seed){
  let n=seed;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>8)/16777216;
}
function rind(c){
  const random=source(818644);
  c.fillStyle='#746456';
  c.fillRect(0,0,60,256);
  for(let i=0;i<430;i++){
    const x=random()*56,y=random()*274-23;
    c.strokeStyle=['#584a42','#a59782','#413d36','#736353','#9c9180'][i%5];
    c.lineWidth=.32+random()*1.36;
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(x+1,y+8);
    c.lineTo(x-2+3*random(),y+26*random()+10);
    c.stroke();
  }
  // A brush stops below the first limbs. Leave flakes of older bark
  // showing where whitewash meets the roots of a roadside tree.
  for(let x=0;x<60;x++){
    const top=181+Math.sin(x*.32)*1.92+random()*3.6;
    c.fillStyle=x%3?'#cecbb7':'#dedaca';
    c.fillRect(x,top,1,256-top);
  }
  for(let i=0;i<184;i++){
    const x=random()*59,y=185+random()*70;
    c.fillStyle=i%3?'#aba896':'#6e6756';
    c.fillRect(x,y,.24+.65*random(),1+4*random());
  }
}
const colours={
  spring:['#b5c35e','#9eae46','#798c37','#bed069','#697d2e','#ced66c'],
  summer:['#899b4c','#607833','#799344','#8caa45','#536929','#557334'],
  autumn:['#dca43f','#ce7d2e','#9f8c3a','#ce9c36','#c2a740','#c9ae51']
};
function spray(c,left,seed,key){
  const rolls=source(417+seed*462),paint=source(593*seed+8);
  const leaves=colours[key];
  c.save();
  c.beginPath();c.rect(left+3,5,143,246);c.clip();
  c.lineCap='round';
  function twig(x,y,a,length,width,order){
    const dx=Math.sin(a)*length,dy=-Math.cos(a)*length;
    const end=x+dx,top=y+dy;
    c.strokeStyle=order===0?'#77634a':'#5c503f';
    c.lineWidth=width;
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.67+1.5,y+dy*.41,end,top);c.stroke();
    if(order){
      for(let j=0;j<3;j++){
        const t=.42+j*.268,side=j===2?.095:j===0?-.66:.66;
        twig(x+dx*t,y+dy*t,a+side+rolls()*.36-.18,length*(.49+.14*rolls()),width*.69,order-1);
      }
    }else if(leaves){
      const n=key==='spring'?5:9;
      for(let j=0;j<n;j++){
        const t=.15+.89*paint(),w=1.15+paint()*2.49;
        const lx=x+t*dx+paint()*16-8,ly=y+t*dy+paint()*14-7;
        const d=a+(j%2?-1:1)*(.4+paint()*.94);
        const rx=Math.sin(d)*w,ry=-Math.cos(d)*w;
        c.fillStyle=leaves[Math.floor(paint()*leaves.length)];
        c.beginPath();c.moveTo(lx,ly);
        c.quadraticCurveTo(lx+rx-ry,ly+ry+rx,lx+rx*2.2,ly+ry*2.2);
        c.quadraticCurveTo(lx+rx+ry,ly+ry-rx,lx,ly);c.fill();
      }
    }
  }
  for(let i=0;i<3;i++){
    const a=(i-1)*.24+(rolls()-.5)*.13;
    twig(left+75,249,a,76+(1-Math.abs(i-1))*16,3.55,4);
  }
  c.restore();
}
// The lower strip supplies leaf litter and two small tufts at the root.
// Keep the same stalks when the leaves turn. The cut grass dries in winter.
function foot(c,key){
  const roll=source(206603);
  c.fillStyle=key==='bare'?'#796b59':'#836c4a';
  c.fillRect(0,256,130,64);
  for(let i=0;i<530;i++){
    const x=roll()*135-3,y=roll()*68+254;
    c.fillStyle=['#65523c','#9f815a','#6c6248','#564d3b','#998257'][i%5];
    c.fillRect(x,Math.max(256,y),.7+roll()*6,.9+roll()*2);
  }
  for(let i=0;i<116;i++){
    const x=6+roll()*113,y=262+roll()*50;
    c.fillStyle=key==='autumn'&&i%3?'#c78d32':i%2?'#ab9064':'#716249';
    c.beginPath();
    c.moveTo(x,y-1);c.lineTo(x+5,y-3);c.lineTo(x+2,y+1);c.fill();
  }
  const grass=key==='bare'?['#8d764c','#ae925b','#c5a16b']:key==='autumn'?
    ['#928047','#bda153','#b7954b']:['#6c7638','#97a348','#889439'];
  for(let j=0;j<2;j++){
    const base=135+j*188;
    c.save();c.beginPath();c.rect(base,258,182,59);c.clip();
    for(let i=0;i<176;i++){
      const x=base+24+roll()*132,l=roll(),h=9+44*l*l;
      const y=316-h*(key==='bare'?.59:1);
      const run=(roll()-.54)*24+(x-base-84)*.12;
      c.fillStyle=grass[i%3];
      c.beginPath();
      c.moveTo(x,319);
      c.quadraticCurveTo(x+run*.18,y+2,x+run,y);
      c.quadraticCurveTo(x+run*.28,y+9,x+3.2-1.5*l,319);
      c.fill();
      if(i%8===j&&l>.48){
        c.fillStyle=key==='bare'?'#997a44':'#cab476';
        c.fillRect(x+run-1,y-5,1.92,6);
      }
    }
    c.restore();
  }
}
export function branchPaint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=320;
  const c=canvas.getContext('2d');
  rind(c);
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=2;
  let last;
  function tint(key){
    if(key===last)return;
    last=key;
    c.clearRect(60,0,452,256);
    for(let i=0;i<3;i++)spray(c,62+150*i,i,key);
    c.clearRect(0,256,512,64);
    foot(c,key);
    map.needsUpdate=true;
  }
  return {map,tint};
}
