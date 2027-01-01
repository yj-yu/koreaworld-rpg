// Leave pale gutters between plaster, grass, bare soil and wood.
export const stone=[6,6,308,118],worn=[6,136,308,114];
export const wood=[326,6,180,42],turf=[326,60,180,90],sand=[326,162,132,88];
export const blank=[492,216,0,0];

export function parkSheet(T){
  let state=1240279;
  const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d');
  function fill(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  fill(0,0,512,256,'#fff');
  function tile([x,y,w,h],color,paint){
    c.save();c.translate(x,y);
    c.beginPath();c.rect(-4,-4,w+8,h+8);c.clip();
    fill(-4,-4,w+8,h+8,color);
    paint(w,h);
    c.restore();
  }
  function grain(w,h,n,a,b){
    for(let i=0;i<n;i++){
      const x=r()*w,y=r()*h;
      fill(x,y,.28+r()*1.6,.32+r()*1.45,i%3?a:b);
    }
  }
  for(const card of [stone,worn])tile(card,card===stone?'#f7f4ef':'#eae5d9',(w,h)=>{
    for(let i=0;i<210;i++){
      const x=r()*w,y=r()*h;
      for(let j=0;j<7;j++){
        const size=1+6*r();
        fill(x-5+r()*10,y-6+r()*12,size,size,i%3?'#5a533409':'#ffffff20');
      }
      if(i%3===1)fill(x,y,r()*1.5,1+24*r()**3,'#655c4b18');
    }
    grain(w,h,3600,'#6e625833','#fffde799');
    for(let i=0;i<35;i++)fill(w*r(),h*r(),.6+r()*1.6,.4+r()*2,'#544f449e');
  });
  tile(wood,'#d4975b',(w,h)=>{
    for(let j=0;j<94;j++)fill(w*r()-21,h*r(),12+68*r(),.35+r()**3,j%2?'#662e1d2f':'#fce1a839');
    grain(w,h,420,'#42291c28','#fff5c747');
  });
  tile(turf,'#abb776',(w,h)=>{
    grain(w,h,5500,'#5966355e','#fff8a068');
    for(let i=0;i<640;i++)fill(w*r(),h*r(),.7,1.9+r()*3.5,i%3?'#5460254a':'#efe79064');
  });
  tile(sand,'#d1bd98',(w,h)=>{
    grain(w,h,3000,'#876d4751','#f8f2d77f');
    for(let i=0;i<22;i++)fill(w*r(),h*r(),1.5+r()*3,1.1,'#715c4378');
  });
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
