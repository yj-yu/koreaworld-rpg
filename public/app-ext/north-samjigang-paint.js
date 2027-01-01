// Paint the rice plants from individual stems. Only the seed heads
// appear on the later cut. The web between the orange floats is open.
export const green=[4,4,158,99],ripe=[175,4,140,99],water=[330,4,175,88];
export const earth=[4,116,121,75],stalk=[136,116,96,75],rut=[246,115,257,77];
export const seine=[4,204,112,47],foil=[128,202,73,49],leaves=[213,202,106,49];
export const swirl=[330,202,69,48],crate=[411,202,75,48],cut=[328,99,170,11],white=[502,233,0,0];
export function series(seed){
  return ()=>((seed=1664525*seed+1013904223>>>0)>>>8)/16777216;
}
export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=256;
  const g=page.getContext('2d'),rand=series(1443356203);
  const {PI}=Math;
  function fill(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  function line(x,y,u,v,width,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=width;g.strokeStyle=c;g.stroke();
  }
  function dot(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill();
  }
  fill(495,222,15,20,'#fff');
  const hues=['#51682b','#8d9e39','#afba49','#84903c','#627435'];
  for(let i=0;i<12;i++){
    const x=13+i*12.7;
    const h=rand()*13;
    for(let n=0;n<6;n++){
      const tilt=(n-2.52)*(3+rand()*1.7);
      const px=x+tilt*.94,y=10+rand()*22+h;
      const a=x+tilt*.17;
      const tint=hues[(i+n)%5];
      line(a,105,a,y+38,2.1,'#516225');
      line(a,y+38,px,y,1.48,tint);
      for(let j=0;j<3;j++){
        const w=(j%2?-1:1)*(3+rand()*6),u=a+w,v=y+12+j*15;
        line(a,v+24,u,v,1.97,tint);
        line(u,v,u+w*.6,v-9,1.42,tint);
      }
    }
  }
  yield;
  for(let i=0;i<54;i++){
    const u=331+rand()*163;
    line(u,111,u+rand()*2-1,100+rand()*6,1.55,i%2?'#d2bd80':'#9b864c');
  }
  for(let i=0;i<19;i++){
    const x=186+i*6.55,z=10+rand()*38,t=(i%2?1:-1)*(1.8+rand()*5.2);
    line(x,94,x+t*.37,z+10,1.24,'#b5ab52');
    line(x+t*.37,z+10,x+t,z,1.24,'#cfba55');
    const tint=['#ffd578','#e4c869','#cba942','#ffec98'][i%4],hang=9+rand()*11;
    for(let j=0;j<9;j++){
      const a=x+t*(.68+j*.091),b=z+hang*(j/8)**2;
      line(a,b,a+(j%2?.71:-.65),b+2+rand()*1.61,1.16,tint);
    }
  }
  for(let j=0;j<40;j++){
    const x=225+rand()*82,y=209+rand()*31;
    line(264,251,x,y,1.67,'#54682b');
    g.fillStyle=j%3?'#778f31':'#435e22';
    g.beginPath();g.ellipse(x,y,6+rand()*6,3+rand()*3,rand()*PI,0,PI*2);g.fill();
    line(x-4,y,x+5,y+.68,.88,'#a7ad59');
  }
  yield;
  const [x,y,w,h]=water;
  fill(x-3,y-3,w+6,h+6,'#728583');
  for(let i=0;i<460;i++){
    const a=x+rand()*(w-5),b=y+rand()*h;
    line(a,b,a+rand()*6,b+.46,rand()*1.32,i%3?'#dae6df5d':'#324b4c70');
  }
  for(let i=0;i<11;i++){
    const r=5+rand()*25;
    g.strokeStyle=i%2?'#9cafa9a6':'#e4edd8ab';
    g.lineWidth=.76;g.beginPath();g.ellipse(365,226,r,r*.54,0,rand()*3,3+rand()*3.28);g.stroke();
  }
  for(const row of [earth,stalk,rut]){
    const [x,y,w,h]=row;
    fill(x-3,y-3,w+6,h+6,row===earth?'#917650':row===rut?'#b0966a':'#917c5b');
    for(let j=0;j<864;j++){
      const a=x+rand()*w,b=y+rand()*h;
      line(a,b,a+.72+rand()*2.61,b+rand()*1.89,1.46,j%2?'#e4cd8a5e':'#45332939');
    }
    if(row===rut)for(const v of [y+17,y+h-17]){
      line(x-3,v,x+w+3,v,14,'#68523856');
      for(let i=0;i<32;i++){
        const u=x+i*8;
        for(const k of [-1,1])line(u,v,u+3.82,v+6*k,1.913,'#4a3b2761');
      }
    }
    if(row===stalk)for(let j=0;j<180;j++){
      const a=x+rand()*w,b=y+rand()*h;
      line(a,b,a+1.8,b-2.2,1.38,'#dbbb68');
    }
    yield;
  }
  for(let i=0;i<34;i++){
    const u=5+i*3.34;
    for(const k of [-1,1]){
      const l=k>0?u:117-u;
      line(l,202,Math.max(2,Math.min(119,l+k*11)),252,.82,'#dddac6');
    }
  }
  fill(125,199,79,55,'#3775a5');
  for(let i=0;i<24;i++){
    const u=127+i*3.12;
    line(u,201,u+rand()*2,252,1.48,i%2?'#15517cb9':'#89badf9e');
  }
  fill(408,199,81,54,'#c15d2d');
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    fill(413+i*9,206+j*10,7,6,'#683c2b');
    fill(413+i*9,212+j*10,7,1,'#ffc27b');
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return map;
}
