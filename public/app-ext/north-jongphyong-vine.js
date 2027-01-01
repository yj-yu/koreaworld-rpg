const {sin,cos,abs}=Math;
// A stem and three broad, pointed leaflets. Thicker side veins
// break up the highlights even a few paces from the bank.
export const bean=[283,62,74,61];

function leaf(x,y,s,g){
  const a=s*.989,c=cos(a),d=sin(a);
  const u=(x*d+y*c)/(s?.429:.51),w=x*c-y*d;
  if(u<0||u>=1)return;
  const width=.21*sin(Math.PI*(u**.724))**.795;
  const t=Math.abs(w);
  if(t>width)return;
  const vein=abs(((u-t*.962+1)*6)%1-.5);
  const edge=t/width;
  const v=114+g+u*28-22*edge+12*sin(17*u-24*t+s)
    +(vein<.061&&edge<.8?12:0)+(t<.0088?32:0)+13*s;
  return [v*.688,v,v*.524];
}

export function* beans(paint){
  yield* paint(bean,(u,v,g)=>{
    const b=u-.501,h=1-v;
    for(const [dx,dy,size]of [[-.146,.39,.719],[.182,.236,.662],[-.158,.117,.581],[.053,.676,.592]]){
      const x=(b-dx)/size,y=(h-dy)/size;
      const rgb=leaf(x,y,0,g)||leaf(x-.031,y+.034,1,g)||leaf(x+.031,y+.028,-1,g);
      if(rgb)return rgb;
      if(y<.04&&y>-.273&&abs(x-y*dx*4)<.016)return [103+g,141+g,68+g];
    }
    if(abs(b+.033*sin(h*13))<.013&&h<.719)return [139+g,151+g,68+g];
  });
}
