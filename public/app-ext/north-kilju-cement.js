// Kilju. Small material samples. The top of each sample is the
// upper edge of a cast or mortared course. No photograph is shipped.
const {floor,min,max,round,sin,cos}=Math;
export const slab=[2,2,124,124],wall=[130,2,124,124],stone=[258,2,124,124];
export const silt=[386,2,85,124],water=[478,32,31,91],paper=[494,12,0,0];
export function* print(T){
  const bytes=new Uint8Array(512*128*4);
  let seed=7381;
  const noise=()=>((seed=Math.imul(48271,seed)>>>0)>>>8)/16777216;
  const stain=Array.from({length:128},()=>noise());
  for(let y=0;y<128;y++){
    for(let x=0;x<128;x++){
      const spot=noise(),grain=noise(),pit=spot>.977?-47:spot<.013?26:0;
      const tint=pit+grain*19+6*cos(x*.171+y*.361)+4*sin(x*.123)+2*cos(y*1.64);
      const wet=max(0,1-y/(10+stain[x]*63));
      function put(panel,r,g,b){
        const i=4*(panel*128+x+(127-y)*512);
        bytes[i]=min(255,max(0,round(r)));
        bytes[i+1]=min(255,max(0,round(g)));
        bytes[i+2]=min(255,max(0,round(b)));bytes[i+3]=255;
      }
      // Fine shutter marks, tie holes, old runoff under the ledge.
      const joint=y%21<1?-28:y%21<2?11:0;
      const tie=(x%32-16)**2+(y%42-10)**2;
      const cast=217+tint+joint+7*stain[x]-wet*(12+28*stain[x])+
        (tie<=2?-71:tie<=5?10:0);
      put(0,cast+6,cast+4,cast);
      const stainY=3*sin(.087*x)+2.65*sin(.362*x);
      const foot=y+stainY+5*grain;
      const streak=200+tint+joint*.43-24*wet-24*stain[x]*wet-
        (foot>107?26:foot>101?37:foot>98?-8:0);
      put(1,streak+8,streak+4,streak);
      // Staggered facing stones on the end walls.
      const v=y%16,u=(x+16*(floor(y/16)%2)+round(cos(y*.62)*.7))%32;
      const d=min(u,31-u,v,15-v);
      const seam=d<.5?-37:d<1.5?(v<2||u<2?24:-18):0;
      const bed=176+tint*1.35+seam+28*stain[2*floor(y/16)+floor((x+16)/32)];
      put(2,bed+7,bed+5,bed);
      const ripple=6*cos(y*1.34+x*.19+sin(x*.37))+6*cos(y*2.07-x*.14);
      const pebble=192+pit*1.017+38*grain+.653*ripple+7*sin(x*.361+y*.103);
      if(x>97&&x<122&&y<24)put(3,255,255,255);
      else if(x<90)put(3,pebble+8,pebble+4,pebble);
      else put(3,201,200,196);
    }
    if(y%12===11)yield;
  }
  const map=new T.DataTexture(bytes,512,128);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// The winter train view shows a mostly dry bed. The same
// strip exposes brown gravel or a thin layer of water.
export function channel(map,dry){
  const bytes=map.image.data;
  for(let y=25;y<128;y++)for(let x=90;x<128;x++){
    const i=4*(384+x+(127-y)*512);
    const wave=6*cos(y*1.34+x*.19+sin(x*.37))+6*cos(y*2.07-x*.14);
    const mottled=11*sin(x*.793+y*.67)+8*cos(x*.277-y*.119);
    const shade=dry?mottled+8*sin(x*y*3.78):wave>9?23:wave*.92;
    bytes[i]=(dry?177:135)+shade;
    bytes[i+1]=(dry?151:163)+shade;
    bytes[i+2]=(dry?115:161)+shade;
  }
  map.needsUpdate=true;
}
