// A small shared strip for split pine, clinker, rubbed paint and sacking.
// All artwork is local. No textures are fetched to make a second batch.
export const white=[509.5,31.5,0,0],wood=[2,2,123,59],rough=[130,2,57,59];
export const flecks=[194,3,56,57],paint=[259,2,57,59],weave=[323,2,57,59];
export const rib=[387,3,57,57],brick=[450,2,52,59];
export function* fibres(T){
  const a=new Uint8ClampedArray(512*64*4);
  let seed=872;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {sin,hypot}=Math;
  for(let y=0;y<64;y++){
    for(let x=0;x<512;x++){
      const j=((63-y)*512+x)*4;
      const v=rnd(),n=rnd(),band=x>>6;
      let r,g,b;
      if(x<128){
        const d=hypot((x-46)*.47,y-37);
        const t=y+.9*sin(.094*x+.09*y)+.29*sin(.51*x)+5/(d+.7);
        const split=(t%12<1.03&&x<75)||(t%19<1&&x>52);
        r=211+17*sin(t*2.6)+10*sin(.64*t)-37*n-(d<4?58:0)-(split?42:0);
        g=r-9;b=g-12;
      }else if(band===2){
        r=208-51*v+11*sin(y*.317+sin(.43*x))-(n<.12?61:0);
        g=r-5;b=g-8;
      }else if(band===3){
        r=169+v*76-(n<.12?99:0)+(n>.931?73:0);
        g=r;b=g+1;
      }else if(band===4){
        const edge=Math.min(x-256,319-x,y,63-y);
        r=221+25*n-(v<.04||n*15>edge+9?80:0);
        g=r-((v<.04)?51:0);b=r-((v<.04)?77:0);
      }else if(band===5){
        r=183+57*v+((x&2)^(y&2)?20:-12);
        g=r-6;b=g-10;
      }else if(band===6){
        r=209+34*sin(x*.8)+11*n-12*v;
        g=r;b=r+2;
      }else if(x<505){
        r=231-47*v-17*n;
        g=r-8;b=r-13;
      }else r=g=b=255;
      a[j]=r;a[j+1]=g;a[j+2]=b;a[j+3]=255;
    }
    if(y%8===7)yield;
  }
  const map=new T.DataTexture(new Uint8Array(a.buffer),512,64);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
