// Clip the two faces of each ten metre ground cell to the yard. This
// keeps the thresholds on grade even where neighbouring plots differ
// in elevation. The lane runs through two open gates.
function clip(poly,axis,limit,sign){
  const out=[];
  let a=poly.at(-1);
  for(const b of poly){
    const left=(a[axis]-limit)*sign,right=(b[axis]-limit)*sign;
    if((left>0)!==(right>0)){
      const t=left/(left-right);
      out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
    if(right>0)out.push(b);
    a=b;
  }
  return out;
}
export function earth(B,{id,x,y,z,c,s},height){
  const local=(u,v)=>[(u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s];
  const cx=x+c*8.375-s*6.58,cz=z+s*8.375+c*6.58;
  function part(q){
    q=clip(q,0,id<6?-2.814:2.946,1);
    q=clip(q,0,id<6?19.564:15.62,-1);
    q=clip(q,1,-.465,1);
    q=clip(q,1,id===11||id===14||id===17?9.797:13.517,-1);
    if(q.length<3)return;
    let a,b;
    for(const [u,v]of q){
      const X=Math.fround(x+u*c-v*s),Z=Math.fround(z+u*s+v*c);
      const h=height(X,Z);
      const value=.94+.033*Math.sin(3*u+v+y)-.06*Math.cos(u-v);
      const index=B.v(X,h+.022,Z,0,1,0,[.508*value,.355*value,.208*value],5000);
      if(a===undefined)a=index;
      else if(b!==undefined)B.t(a,b,index);
      b=index;
    }
  }
  for(let i=Math.floor((cx-14)/10);i*10<cx+14;i++){
    for(let j=Math.floor((cz-14)/10);j*10<cz+14;j++){
      const u=i*10,v=j*10;
      const A=local(u,v),B=local(u+10,v),C=local(u+10,v+10),D=local(u,v+10);
      const f=height(u+5,v+5)*2;
      const main=Math.abs(height(u,v)+height(u+10,v+10)-f);
      if(main<.0001){part([A,B,C]);part([A,C,D]);}
      else{part([A,B,D]);part([B,C,D]);}
    }
  }
}
