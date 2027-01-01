// Model proportions from a Chollima 321 brochure. The paint and
// fittings are examples. X is the direction of travel, Z the doors.
export const paint=0xf3f4ea,hot=0xc42025,trim=0x77161c,pearl=0xc9d2d2;
export const rim=0xa9b2b1,deep=0x161f26,rubber=0x22232b,ink=0x293440;
export const badge=[5,5,187,52],flag=[202,5,85,52],stop=[296,4,107,54];
export const white=[469,35,0,0];

export function lettering(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=64;
  const p=canvas.getContext('2d');
  p.fillStyle='#ffffff';p.fillRect(0,0,512,64);
  p.textAlign='center';p.textBaseline='middle';
  const tag=([x,y,w,h],bg,color,size,s)=>{
    p.fillStyle=bg;p.fillRect(x-3,y-3,w+6,h+6);
    p.fillStyle=color;p.font='bold '+size+'px sans-serif';
    p.fillText(s,x+w/2,y+h*.54,w-7);
  };
  tag(badge,'#142527','#ffcd7a',39,'석  현');
  tag(flag,'#c92d2d','#ffffff',42,'105');
  tag(stop,'#124858','#ffffff',38,'석현');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
