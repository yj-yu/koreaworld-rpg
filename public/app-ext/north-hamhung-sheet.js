import {sprays} from './north-hamhung-leaves.js';
import {lettering,board} from './north-hamhung-letters.js';
export const sheet=171,white=[503,34,0,0];
export const jade=[271,4,111,63],stone=[470,4,23,63];
export const curtain=[4,75,108,89],glass=[120,75,108,89],slabs=[312,75,191,89];
const {min,max,abs,floor,sin,cos}=Math;
const clamp=v=>min(255,max(0,v));

function tile(u,v,g){
  const x=u*12,y=v*7,i=floor(x),j=floor(y);
  const left=x-i,top=y-j;
  const tone=sin(i*974+j*134.3)*7+g*.47+v*3;
  if(top<.092||left<.087)return [62+tone,96+tone,79+tone];
  const glint=top<.192||left>.86?11:top>.907?-19:0;
  const light=tone+glint+8*sin(left+top);
  return [67+light,114+light,94+light];
}
function view(u,v,g,draped){
  const sill=v>.875;
  const glass=34+33*(1-v)+17*sin(u*7.83-v*3.18);
  const reflection=cos(u*29+v*.83)>.9&&v<.61?22:0;
  const fold=19*sin(34*u+1.1*v)+9*cos(81*u+v);
  const shade=abs(u-.54)>.166+.243*sin(2.13*v);
  const lit=22+g*.23+glass+reflection;
  if(draped&&shade&&!sill){
    const t=lit*.64+fold+13*v;
    return [106+t,90+t,74+t];
  }
  const mirror=lit-(sill?31:0)+(u+v*.79>1.38?25:0);
  return [mirror-9,mirror+6,mirror+7];
}
function pavement(u,v,g){
  const y=v*4,i=floor(y),x=u*6+(i%2)*.5;
  const n=113*floor(x)+68*i;
  const a=x-floor(x),b=y-i,edge=min(a,b,1-a,1-b);
  const chip=edge<.038+.019*cos(29*x+36*y);
  const grit=(chip?-38:edge<.086?11:0)+11*sin(n)+g*1.34;
  return [153+grit,148+grit,136+grit];
}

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
  yield* paint(board,lettering);
  yield* paint(jade,tile);
  yield* paint(stone,(x,y,g)=>{
    const d=cos(19*x-17*y)*5+sin(85*x+36*y)*3+g*.67;
    return [228+d,218+d,197+d];
  });
  yield* paint(curtain,(x,y,g)=>view(x,y,g,true));
  yield* paint(glass,view);
  yield* paint(slabs,pavement);
  yield* sprays(paint);
  const map=new T.DataTexture(data,512,sheet);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}
