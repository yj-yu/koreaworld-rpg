// The roof follows the footprint even where the end building steps back.
// Divide each edge at the ridge before spanning the two roof planes.
const fascia=0xc2c0b8,soffit=0x565955;
export function roof(m,poly,centre,D,H,rise,colour,wall,near){
  const {face}=m,peak=H+rise;
  const y=v=>peak-rise*Math.abs((v+D)/D);
  const over=([u,v],h=0)=>[centre+(u-centre)*1.027,y(-D+(v+D)*1.036)+h,-D+(v+D)*1.036];
  const pin=([u,v],h)=>[u,h,v];
  function span(a,b){
    const [u,v]=a,[x,z]=b,h=y(v),k=y(z);
    face([pin(a,H-.238),pin(b,H-.238),pin(b,k),pin(a,h)],wall);
    const l=over(a),r=over(b),p=over(a,-.145),q=over(b,-.145);
    face([[centre,peak,-D],l,r],colour[0]);
    face([l,p,q,r],fascia);
    face([pin(a,h-.145),pin(b,k-.145),q,p],soffit);
    if(!near)return;
    if(poly.length===4&&Math.abs(z-v)<3){
      const n=Math.floor(Math.hypot(x-u,z-v)/.65);
      for(let j=1;j<n;j++){
        const mid=t=>over([u+(x-u)*t,v+(z-v)*t],.032);
        const A=mid(j/n),B=mid(j/n+.0022);
        // Add standing seams only on the full uninterrupted spans.
        const X=[A[0],peak+.032,-D],Y=[B[0],peak+.032,-D];
        face([A,B,Y,X],colour[1],true);
      }
    }
  }
  for(let j=0;j<poly.length;j++){
    const A=poly[j],B=poly[(j+1)%poly.length],t=(-D-A[1])/(B[1]-A[1]);
    if(t>0&&t<1){
      const P=[A[0]+(B[0]-A[0])*t,-D];
      span(A,P);span(P,B);
    }else span(A,B);
  }
}
