// Plank grain runs along the boat. Split yellow cord shares the
// narrow atlas with it, leaving clear margins around the plain texel.
export const paint=[464,42,0,0],grain=[3,4,198,54],knot=[218,3,179,57];
export function ropeMap(T){
  const src=document.createElement('canvas');
  src.width=512;src.height=64;
  const g=src.getContext('2d');
  let seed=317;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  g.fillStyle='white';g.fillRect(0,0,512,64);
  for(let j=0;j<700;j++){
    const z=rnd()*60;
    g.fillStyle=rnd()<.67?'rgba(63,46,33,.112)':'rgba(255,244,196,.23)';
    g.fillRect(rnd()*196,z,1+15*rnd(),.37+1.33*rnd());
  }
  g.fillStyle='#71604e';
  g.fillRect(0,56,204,6);
  for(let j=0;j<5;j++)for(const x of [12+42*j,16+42*j]){
    g.fillStyle='rgba(22,22,22,.73)';g.fillRect(x,9+(j%2)*31,1.5,1.5);
  }
  g.clearRect(211,0,193,64);
  for(let i=-7;i<26;i++)for(let j=-3;j<=7;j++){
    const x=213+i*12+6*(j&1),y=j*8;
    if(x<208||x>405)continue;
    g.beginPath();
    g.moveTo(x-6,y-8);g.lineTo(x,y);g.lineTo(x+6,y-8);
    g.strokeStyle=i%3?'#edb639':'#ffcb43';g.lineWidth=1.63;
    g.stroke();
    g.fillStyle='#b16820';g.fillRect(x-1,y-1,2.16,2.32);
  }
  const tex=new T.CanvasTexture(src);
  tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
