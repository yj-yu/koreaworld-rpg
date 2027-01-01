// Serving hatches, stone slabs and janggi pieces share one small sheet.
// Draw the inscriptions locally so that no installed font is required.
export const paper=[4,4,124,124],tile=[136,4,101,87],wood=[136,99,139,30];
export const stone=[246,4,128,88],pancake=[382,4,82,82];
export const darkPan=[283,99,143,30],plain=[497,21,0,0];
export const faceOf=i=>[5+42*i,138,33,33];
export const height=176,pavers=[394,138,108,34];

const {abs,min,max,sin,cos,hypot}=Math;
// 車, 象, 馬, 包, 士, 卒, 兵, 楚 and 漢. Both sides use the same cuts.
const marks=[
  '2,3 16,3/4,6 14,6 14,12 4,12 4,6/5,9 14,9/1,15 17,15/9,1 9,18',
  '6,1 2,6/5,3 12,3 9,6/4,6 15,6 15,10 4,10 4,6/9,6 9,10 6,12 1,13/8,11 11,14 10,17 7,17/8,12 2,15/10,13 3,18/15,11 12,13 16,17',
  '15,2 4,2 4,12 16,12 15,17 13,17/4,5 14,5/4,9 14,9/9,2 9,12/3,14 1,17/6,14 7,16/9,14 10,16/12,14 13,15',
  '6,1 5,4 2,8/5,4 16,4 15,13 13,13/6,7 11,7 11,11 5,11 5,16 7,17 15,17 17,14',
  '1,7 17,7/9,1 9,16/3,16 15,16',
  '8,1 10,3/2,4 16,4/6,6 3,10/5,7 8,9/13,6 10,10/12,7 16,9/1,12 17,12/9,10 9,18',
  '14,1 5,3 5,12/6,7 16,7/12,7 12,12/1,12 17,12/7,14 3,17/12,14 16,17',
  '1,3 8,3/5,1 5,8/5,4 1,7/6,4 8,6/10,3 17,3/13,1 13,8/13,4 10,7/14,4 17,7/3,10 16,10 15,12/9,10 9,16/9,13 14,13/5,12 2,18/5,14 9,17 17,17',
  '2,2 4,4/1,7 3,8/2,17 5,11/6,3 17,3/9,1 9,5/14,1 14,5/7,6 16,6 16,9 7,9 7,6/6,11 17,11/5,13 17,13/11,6 11,13 9,16 6,18/12,14 17,18'
];
function strokes(code){
  const lines=[];
  for(const chain of code.split('/')){
    let last;
    for(const v of chain.split(' ')){
      const [x,y]=v.split(',').map(Number);
      if(last)lines.push([...last,x-last[0],y-last[1]]);
      last=[x,y];
    }
  }
  return (u,v)=>{
    let d=4;
    for(const [x,y,a,b]of lines){
      const i=18*u-x+.1*(v-.4),j=19*v-y-.32;
      const f=max(0,min(1,(a*i+b*j)/(a*a+b*b)));
      d=min(d,hypot(i-f*a,j-f*b));
    }
    const ink=max(0,min(1,1.12-1.4*d));
    return [255,255,255,255*ink];
  };
}

export function* paint(T){
  let seed=17611;
  const ink=new Uint8ClampedArray(512*height*4).fill(255);
  function* fill([x,y,w,h],draw){
    for(let v=-3;v<h+3;v++){
      for(let u=-3;u<w+3;u++){
        const a=max(.5,min(w-.5,u+.5))/w,b=max(.5,min(h-.5,v+.5))/h;
        const random=(seed=seed*16807%2147483647)/2147483647;
        const [r,g,blue,alpha=255]=draw(a,b,random);
        const k=((height-y-v-1)*512+x+u)*4;
        ink[k]=r;ink[k+1]=g;ink[k+2]=blue;ink[k+3]=alpha;
      }
      if(v%16===0)yield;
    }
  }
  yield* fill(paper,(u,v,n)=>{
    const i=abs(u*4%1-.5),j=abs(v*4%1-.5);
    const strip=min(.5-i,.5-j,abs(i-.211)+abs(j-.211)*.024,
      abs(j-.211)+abs(i-.211)*.024);
    if(strip<.031)return [67,42,27];
    if(strip<.064)return [129+17*n,81+13*n,48+11*n];
    const a=188+29*v+15*n-26*max(0,1-7*(strip-.064));
    return [a+17,a+2,a-28];
  });
  yield* fill(tile,(u,v,n)=>{
    const d=min(u*5%1,v*4%1);
    const a=(d<.062?119:d<.12?180:202)+n*7+21*cos(4*u+v);
    return [a+2,a+5,a];
  });
  yield* fill(wood,(u,v,n)=>{
    const t=v+.037*cos(u*6+v*9);
    const h=209+12*n+14*sin(t*73)+19*sin(t*49+u);
    return [h+15,h,h-22];
  });
  yield* fill(stone,(u,v,n)=>{
    const a=(n<.042?139:n<.133?189:215)+17*n+5*cos(4*u+8*v);
    return [a+4,a+3,a];
  });
  yield* fill(pancake,(u,v,n)=>{
    const r=hypot(u-.5,v-.5);
    const sear=15*sin(u*26+sin(v*23))+14*cos(u*7-v*11)+38*cos(r*17);
    const a=216+sear+80*(n-.5);
    return [a+31,a-14,a-116,r>.435+.029*n?0:255];
  });
  yield* fill(darkPan,(u,v,n)=>{
    const t=211+41*sin(v*2+11*u+(n-.5)*.14)+19*n;
    return [t,t,t];
  });
  // Pressed tiles with intersecting circles, in runs of three.
  yield* fill(pavers,(u,v,n)=>{
    const p=(3*u)%1,x=abs(p-.5),y=abs(v-.5);
    const a=hypot(x,y),b=hypot(.5-x,.5-y);
    const line=min(abs(a-.365),abs(b-.259),abs(b-.397),abs(x-.245),abs(y-.245));
    const base=max(x,y)>.47?147:line<.022?171:211;
    const c=base+22*n-8*max(x,y);
    return [c+9,c+6,c+2];
  });
  for(const [i,s]of marks.entries())yield* fill(faceOf(i),strokes(s));
  const map=new T.DataTexture(new Uint8Array(ink.buffer),512,height);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
