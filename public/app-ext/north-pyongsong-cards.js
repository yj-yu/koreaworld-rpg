// Shinuiju and Haeju appear in the caption to the terminal photograph.
// Draw the placards on the same small sheet as the road and the glass.
export const signs=[[236,112,126,42],[370,112,92,42],[236,162,92,27]];
const {min,abs,floor,hypot}=Math;
const shin=[[4,1,4,3],[4,3,1,7],[4,3,7,6],[11,1,11,8],[3,9,3,12],[3,12,11,12]];
const ui=[[4,4,2.66],[1,10,8,10],[11,1,11,12]];
const ju=[[2,1,11,1],[6.5,1,6.5,2],[6.5,2,2,6],[6.5,2,11,6],
  [1,8,12,8],[6.5,8,6.5,12]];
const hae=[[2,2,5,2],[1,4,6,4],[3.54,8.6,2.4],
  [8,1,8,12],[8,6,11.5,6],[11.5,1,11.5,12]];
const pyong=[[1,1,7,1],[2,6,7,6],[3,1,3,6],[6,1,6,6],
  [8,2,11,2],[8,5,11,5],[11,1,11,7],[7,10,2.55]];
const song=[[4,1,4,3],[4,3,1,6.5],[4,3,7,6],[7.49,3,11,3],
  [11,1,11,7],[7,10,2.55]];

function ink(g,x,y){
  for(const [u,v,a,b] of g){
    if(b===undefined){
      if(abs(hypot(x-u,y-v)-a)<.78)return true;
    }else{
      const p=a-u,q=b-v;
      const t=Math.max(0,min(1,((x-u)*p+(y-v)*q)/(p*p+q*q)));
      if(hypot(x-u-p*t,y-v-q*t)<.821)return true;
    }
  }
  return false;
}

export function* cards(paint){
  const dest=[[shin,ui,ju],[hae,ju],[pyong,song]];
  for(const [i,w]of dest.entries())yield* paint(signs[i],(u,v)=>{
    const at=u*w.length;
    if(ink(w[floor(at)],(at-floor(at))*16-1.5,v*16-1.5))
      return i===1?[100,27,19]:[16,31,59];
    if(min(u,1-u)*w.length<.035||min(v,1-v)<.032)return[139,121,92];
    return [247,244,224];
  });
}
