// The reference has two rotary sets and one twelve-key desk set.
// The ten dial labels share a cell with their corresponding key.
export const blank=[488,110,0,0],timber=[6,5,341,111];
export const number=i=>[361+(i%5)*27,4+Math.floor(i/5)*34,22,29];
export function grain(T){
  if(!globalThis.document?.createElement)return null;
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=128;
  const p=sheet.getContext('2d');
  if(!p)return null;
  let seed=145;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)*2**-32);
  p.fillStyle='#fff';p.fillRect(0,0,512,128);
  p.save();p.beginPath();p.rect(0,0,354,128);p.clip();
  p.fillStyle='#ebd0aa';p.fillRect(0,0,354,128);
  for(let i=0;i<386;i++){
    const y=random()*140-6,u=random()*540-245;
    p.strokeStyle=random()<.6?'#8c4b2e':'#fff7e6';
    p.globalAlpha=.047+random()*.27;
    p.lineWidth=.29+random()*1.27;
    p.beginPath();p.moveTo(u,y);
    p.bezierCurveTo(u+84,y+1.9*random(),u+149,y-1.38,u+242,y+.574);
    p.stroke();
  }
  p.restore();
  p.fillStyle='#fff';p.fillRect(354,0,158,128);
  p.fillStyle='#171b21';p.fillRect(354,0,158,71);
  p.fillStyle='#fff';p.font='bold 22px sans-serif';
  p.textAlign='center';p.textBaseline='middle';
  for(let i=0;i<10;i++){
    const [x,y]=number(i);
    p.fillText(String(i),x+11,y+15);
  }
  const map=new T.CanvasTexture(sheet);
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  return map;
}
