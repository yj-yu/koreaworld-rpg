// Single shared sheet. Mortar joints are about 15 mm wide. One course
// laid flat above a soldier course reads even at walking distance.
export const lime=[4,136,244,84],stone=[260,136,244,40],tile=[260,184,148,36];
export const bond=[[3,4,247,120],[259,4,247,120]];

function bricks(c,r,x,blue){
  const reds=['#994f37','#ae5941','#984835','#b16746','#b25b3b','#a45843'];
  const pale=['#ca925f','#c18b59','#b77d4c','#c99259','#c5854e','#ce955f'];
  const ash=['#738384','#738382','#6c7577','#74807f','#657271','#758280'];
  c.fillStyle='#e4ddce';c.fillRect(x,0,254,128);
  function row(y,h,n,palette,offset){
    const w=247/n;
    for(let j=offset?-1:0;j<n;j++){
      const l=x+3+(j+offset)*w+.9,a=Math.max(l,x+1);
      const width=Math.min(x+252,l+w-1.6)-a;
      c.fillStyle=palette[Math.floor(r()*palette.length)];
      c.fillRect(a,y+r()*.45,width,h-1.65);
      c.fillStyle='rgba(76,41,30,.32)';
      c.fillRect(a,y+h-2.1,width,.75);
      c.fillStyle='rgba(250,230,195,.25)';
      c.fillRect(a,y+.45,width,.9);
    }
  }
  for(let i=0;i<3;i++)row(i*10+3,10,10,reds,i%2*.5);
  for(let i=0;i<3;i++)row(i*31+33,31,24,blue?ash:pale,i%2*.5);
}

export function wallPaint(T){
  let seed=827;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=224;
  const c=canvas.getContext('2d');
  c.fillStyle='#fff';c.fillRect(0,0,512,224);
  bricks(c,r,0,false);
  bricks(c,r,256,true);
  c.fillStyle='#f5f3ec';c.fillRect(0,132,254,92);
  c.fillStyle='#ebebe8';c.fillRect(256,132,255,48);
  c.fillStyle='#e4e7e4';c.fillRect(256,180,154,44);
  // Scuffed render, rain runs under the cap and discolouration near earth.
  for(let j=0;j<4500;j++){
    const x=r()*500,y=r()*88;
    c.fillStyle=r()<.38?'rgba(252,244,216,.14)':'rgba(60,52,42,.10)';
    c.fillRect(x,y,r()*2+.45,r()*1.85+.3);
    c.fillRect(r()*501,134+r()*42,2*r()+.2,1.45*r()+.4);
  }
  for(let i=0;i<140;i++){
    const a=r()*246,b=1.3+11*r();
    c.fillStyle='rgba(89,82,60,.036)';
    c.fillRect(a,135,b,3+r()**3*32);
    c.fillRect(a,224,b,-7-r()**2*26);
    c.fillStyle='rgba(63,58,49,.095)';
    c.fillRect(a+256,178,b,-3-r()**2*27);
  }
  for(let i=0;i<190;i++){
    const x=256+r()*149;
    c.fillStyle='rgba(56,65,60,.094)';
    c.fillRect(x,182,1+r(),r()*36);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
