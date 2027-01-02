// One tiny sheet for the openwork, tile courses and recessed doors.
// The circular openings are transparent through both faces of the wall.
export const fret=[8,9,192,72],tiles=[210,7,240,80],planks=[458,8,41,76];
export function* paint(T){
  const data=new Uint8Array(512*96*4);
  data.fill(255);
  const {abs,min,floor,hypot,cos}=Math;
  for(let y=3;y<92;y++){
    for(let x=3;x<503;x++){
      const v=((x*73+y*37+x*y*31)%151)/151-.5;
      const i=4*(x+512*(95-y));
      let r,g,b;
      if(x<204){
        const a=(x+16)%24-11.5,h=(y+15)%24-11.5,d=hypot(a,h);
        const t=(a+h)/(d+1);
        const edge=d<6.15;
        let l=edge?169+40*t:d<7?220+25*t:d<10?234-8*t:d<11.3?205-22*t:160;
        l+=v*15;
        r=l+10;g=l+3;b=l-19;
        if(d<4.65)data[i+3]=0;
      }else if(x>205&&x<454){
        const a=(x+6)%12,h=(y+9)%16,row=floor((y+9)/16),col=floor((x+6)/12);
        const w=h-1.24*cos((a-5.5)*.48);
        const light=24*cos((a-3)*.52)+v*13+((row*73+col*33+col*row*7)%19)-6;
        const rim=w>14.8||w<.35?-35:w>13.5?21:w<2?-22:0;
        r=194+light+rim;g=83+.79*light+rim;b=Math.max(6,65+.64*light+rim);
      }else if(x>=455){
        const a=x-458,j=y-8,h=j>42?j-42:j;
        const opening=a>4&&a<36&&h>4&&h<(j>42?28:37);
        const m=min(abs(a-4),abs(36-a),abs(h-4),abs(h-(j>42?28:37)));
        const l=(m<.9?-39:opening?m<2?21:-11:8)+v*14+cos(a*2+j*.054)*8;
        r=133+l;g=75+.74*l;b=46+.43*l;
      }else continue;
      data[i]=min(r,255);data[i+1]=min(g,255);data[i+2]=min(b,255);
    }
    if(y%6===0)yield;
  }
  const texture=new T.DataTexture(data,512,96);
  texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}
