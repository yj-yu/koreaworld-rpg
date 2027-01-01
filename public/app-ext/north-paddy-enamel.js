// A single small sheet tints the faded enamel, glazing and wet cleats.
export const paint=[3,3,123,58],glass=[132,3,119,58],mud=[262,3,123,58];
export function patina(T){
  if(!globalThis.document?.createElement)return null;
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=64;
  const p=sheet.getContext('2d');
  if(!p)return null;
  let seed=187;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)*2**-32);
  p.fillStyle='#fff';p.fillRect(0,0,512,64);
  for(let i=0;i<530;i++){
    const x=rnd()*128,y=rnd()*64;
    p.fillStyle=i%2?'#644f40':'#c6c0af';
    p.globalAlpha=.08+rnd()*.29;
    p.fillRect(x,y,.6+rnd()*2,.3+rnd()*1.5);
    if(i%9===0)p.fillRect(x,y,.8,1+rnd()*8);
  }
  for(let i=0;i<780;i++){
    const y=(1-rnd()**2)*64;
    p.fillStyle=i%3?'#75634d':'#443425';
    p.globalAlpha=.21+rnd()*.6;p.fillRect(258+rnd()*128,y,1+4*rnd(),.4+3*rnd());
  }
  p.globalAlpha=1;
  const sky=p.createLinearGradient(0,0,0,64);
  sky.addColorStop(0,'#728b96');sky.addColorStop(.49,'#c0cfd5');
  sky.addColorStop(.61,'#606764');sky.addColorStop(1,'#303c41');
  p.fillStyle=sky;p.fillRect(128,0,128,64);
  p.fillStyle='rgba(38,50,54,.47)';p.beginPath();p.moveTo(128,64);
  for(let i=0;i<=16;i++)p.lineTo(128+8*i,28+Math.sin(i*.54)*6+rnd()*4);
  p.lineTo(256,64);p.fill();
  p.fillStyle='rgba(239,251,255,.14)';
  for(const u of [0,9,38,83]){
    p.beginPath();
    p.moveTo(130+u,61);p.lineTo(130+u+27,0);
    p.lineTo(130+u+32,0);p.lineTo(135+u,61);
    p.fill();
  }
  // Dither the contact between churned earth and the field. One
  // cell fades across the rut, another along the end of the tyre mark.
  for(let j=0;j<2;j++){
    for(let y=0;y<28;y++)for(let x=0;x<54;x++){
      const r=j?y/27:x/53,t=j?x:y;
      const d=r+.084*Math.sin(.76*t)+.101*Math.sin(.35*t);
      const u=390+x,v=y+2+32*j;
      if(d*.96+.18<rnd())p.clearRect(u,v,1,1);
      else{
        p.fillStyle='rgba(91,71,53,'+(.074+rnd()*.37)+')';
        p.fillRect(u,v,1,1);
      }
    }
  }
  const tex=new T.CanvasTexture(sheet);
  tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
