// The three southern rows meet a raised sidewalk. The five
// inner walks cross grass. Do not flatten the ground under either.
const edges=new Map([[0,[12.278,.001]],[1,[11.39,-.0424]],[7,[12.26,-.0612]]]);
const run=1.777,lip=.418,near=13.748,far=15.965;
const sand=0xcab69c,mortar=0xc8c0ad;
const pale=[0xd4c8af,0xc9bca5,0xd2c3a9,0xd7c9b1];
const clamp=t=>Math.max(0,Math.min(1,t));

function* ribbon(k,read,a,b,cut,width,inks,n){
  const point=(i,back)=>{
    const u=a+(b-a)*i/n,v=cut(u)+(back?width:0);
    return [u,read(u,v),v];
  };
  for(let j=0;j<n;j++){
    const A=point(j,1),B=point(j+1,1),C=point(j+1,0),D=point(j,0);
    k.face(A,B,C,D,inks[j%inks.length]);
    if(j%16===15)yield;
  }
}

export function ramp(p,height){
  const spec=edges.get(p.index);
  const line=spec?u=>spec[0]+u*spec[1]:()=>far;
  function floor(u,v){
    if(Math.abs(u)>p.w+.03)return;
    if(!spec){
      if(v<near||v>far)return;
      return height(u,v)+.043;
    }
    const d=v-line(u);
    if(d< -run-.001||d>lip+.001)return;
    return height(u,v)+.048+.232*clamp(1+d/run);
  }
  // Long stairs can end on the raised walk beyond the ramp.
  const level=(u,v)=>floor(u,v)??(height(u,v)+(spec&&v>line(u)+lip&&v<line(u)+2.95?.254:0));
  function* paving(k){
    const n=Math.ceil(p.w*1.34);
    if(spec){
      yield* ribbon(k,level,-p.w,p.w,u=>line(u)-run,run,pale,n);
      yield* ribbon(k,level,-p.w,p.w,line,lip,[mortar],n);
    }else{
      yield* ribbon(k,level,-p.w,p.w,()=>near,far-near,pale,n);
      yield* ribbon(k,level,-p.w,p.w,()=>far,.242,[sand],n);
    }
  }
  return {floor,level,paving};
}
