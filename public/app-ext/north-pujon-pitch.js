// The broad end facing the field is a timber gable. Fold the sheet
// around the two eaves so that it also reads from beneath the verge.
export const white=0xf6efdc,grey=0x797669,soot=0x493a31;
export const both=[-1,1];
export function pitch(m,x,z,a,b,low,high,roof,wall,across=false){
  const at=(u,h,v)=>across?[x+v,h,z-u]:[x+u,h,z+v];
  const r=a+.47,f=b+.62,rise=(high-low)/a;
  const y=low-.47*rise;
  const under=([u,h,v])=>[u,h-.17,v];
  function slope(s,pts,colour){
    m.face(s===1?pts:pts.reverse(),colour);
  }
  for(const s of both){
    const p=at(0,high,-f),q=at(0,high,f);
    const l=at(r*s,y,-f),k=at(r*s,y,f);
    slope(s,[p,q,k,l],roof);
    slope(s,[p,l,k,q].map(under),soot);
    slope(s,[l,k,under(k),under(l)],soot);
    slope(s,[at(-a,low,s*b),at(a,low,s*b),at(0,high,s*b)],wall);
    const v=f*s;
    for(const sign of both){
      const L=at(r*sign,y,v),H=at(0,high,v);
      slope(sign*s,[H,under(H),under(L),L],white);
    }
  }
  m.block(x,high-.068,z,across?2*f+.12:.23,.168,across?.23:2*f+.12,soot);
}
