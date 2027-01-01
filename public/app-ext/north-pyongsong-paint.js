import {sprays} from './north-pyongsong-spray.js';
import {cards} from './north-pyongsong-cards.js';
export const sheet=241,white=[506,187,0,0];
export const glass=[4,4,225,98],cloth=[237,4,146,98],grit=[4,110,223,76];
const {max,min,sin,cos,abs,round}=Math;
// Layers reflected in the windows. The curtains are tied just
// below the centre rail. A few are left drawn against the sun.
function wind(x,y,d){
  const t=.44*sin(x*4.2)+.21*sin(x*11);
  const sky=37*(1-y)+23*sin(x*6-y);
  const hood=Math.max(0,y-.84)*191;
  const blind=abs(x-.503)<.022||x<.104||x>.89;
  const seat=abs(x-.712)<.102&&y>.448-.085*cos((x-.712)*11);
  const head=abs(x-.71)<.071&&y>.371;
  const wheel=abs(Math.hypot((x-.703)/.147,(y-.803)/.082)-1)<.136;
  const cabin=(head||seat?31:63)+(blind?-24:0);
  const glass=y<.082?2:y>.912?-16:0;
  const bldg=y>.66+t*.061+round(x*5)*.017&&y<.83;
  const light=(.95-x-.648*y);
  const glint=abs(light)<.04||abs(light-.416)<.131;
  const k=wheel?29:cabin+sky-d*.37-hood+glass+(bldg?6:0)+(glint?18:0);
  return [k+5+t*9,k+20,k+33-t*5];
}
function view(x,y,d,side=false,closed=false){
  const n=.79-y,top=.469+.037*cos(9*x)+.018*sin(31*x);
  const edge=abs(x-.5);
  if(side&&(closed||edge>.452-.21*abs(y-.57))){
    const w=x<.5?x:1-x,fold=cos(47*w/(.195+abs(y-.57)));
    const t=d+fold*22+19*n;
    if(!closed&&abs(y-.568)<.033)return [96,74,55];
    return [153+t,134+t,114+t];
  }
  const wall=round(x*6),tree=sin(112*x)+cos(66*x)*.64+sin(286*x)*.32;
  const rail=y<top+.056&&y>.39+.082*sin(28*wall);
  const trees=y>top+tree*.033;
  const shade=trees?22*n+tree*7-16:rail?-4+23*sin(42*wall):39*n+26;
  const rim=cos(x*36-y*7);
  const k=d*.34+shade+max(0,rim)**8*4+11*sin(9*x-y);
  return [59+k,73+k,89+k];
}
const clamp=v=>min(255,max(0,v));
export function* finish(T){
  const data=new Uint8Array(512*sheet*4).fill(255);
  function* paint([x,y,w,h],fn){
    for(let j=-3;j<h+3;j++){
      for(let i=-3;i<w+3;i++){
        const n=((sheet-y-j-1)*512+x+i)*4;
        const g=((19*i*j+3621*i+2451*j+972577)%107-53)*.18;
        const rgb=fn(min(.999,max(.001,(i+.5)/w)),min(.999,max(.001,(j+.5)/h)),g);
        for(let a=0;a<3;a++)data[n+a]=clamp(rgb[a]);
        data[n+3]=rgb[3]??255;
      }
      if(j%6===0)yield;
    }
  }
  yield* paint(glass,wind);
  yield* paint(cloth,(u,v,g)=>view(u,v,g,true));
  yield* paint([391,4,114,98],(u,v,g)=>view(u,v,g,true,true));
  yield* cards(paint);
  yield* sprays(paint);
  yield* paint(grit,(u,v,g)=>{
    const a=sin(u*36+v*6)+cos(v*71-u*6);
    const b=sin(124*round(u*47)+67*round(v*17));
    const x=u*47-round(u*47)+.24*b,y=v*17-round(v*17)-b*.27;
    const f=x*x+y*y<.067*(b+1)?(y>.067?-41:34):0;
    const d=a*4+g*2+b*14+f;
    return [191+d,181+d,165+d];
  });
  const map=new T.DataTexture(data,512,sheet);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}
