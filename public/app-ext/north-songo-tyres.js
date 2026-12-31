const {cos,sin,PI}=Math;
const casing=0x433f38,rubber=0x36322e,black=0x252420,dust=0x635846;
const rim=0x767060,edge=0xaba287,steel=0x6a6157;

export function* gear(k,x,r){
  // The two leading wheels are smaller. The tongue turns this axle.
  const n=21;
  k.box(x,r,0,.131,.147,1.788,black);
  for(const d of [-1,1]){
    const p=(i,w,t)=>{
      const a=i*2*PI/n;
      return [x+r*w*cos(a),r+r*w*sin(a),d*(.801+t*r)];
    };
    const tyre=[[-.311,.092,black],[-.302,.674,rubber],[-.227,.917,casing],
      [-.168,.965,black],[.176,.965,casing],[.252,.894,dust],
      [.306,.702,casing],[.302,.593,rubber],[.288,.539,rim],
      [.317,.509,edge],[.276,.434,black],[.222,.379,steel],
      [.269,.242,rim],[.31,.162,black],[.358,.141,steel]];
    for(let j=1;j<tyre.length;j++){
      const [a,b,col]=tyre[j-1],[e,f]=tyre[j];
      for(let i=0;i<n;i++)k.face(p(i,b,a),p(i+1,b,a),
        p(i+1,f,e),p(i,f,e),col,null,j===4&&i%2?.723:.914);
      if(j%8===0)yield;
    }
    for(let j=0;j<n;j++){
      k.face(p(j,.141,.358),p(j+1,.141,.358),p(0,0,.358),null,black);
      if(j%3===0)k.box(...p(j,.279,.277),.034,.036,.044,edge);
      k.face(p(j,.092,-.311),p(j+1,.092,-.311),p(0,0,-.311),null,black);
      for(const s of [-1,1]){
        const a=.014*s,b=.197*s;
        const u=p(j,1,a),v=p(j+.22,1,b),w=p(j+.54,1,b),q=p(j+.33,1,a);
        k.face(u,v,w,q,dust);
        k.face(p(j,.956,a),p(j+.22,.956,b),v,u,black);
        k.face(q,w,p(j+.54,.956,b),p(j+.33,.956,a),casing);
        k.face(w,v,p(j+.22,.948,b),p(j+.54,.948,b),casing);
      }
    }
    yield;
    // Leaf springs and a pair of bands just inside each hub.
    const z=d*.497;
    k.box(x,(r+1.058)/2,z,.123,1.058-r,.167,black);
    for(let j=0;j<3;j++)
      k.box(x,r+.124+.039*j,z,.883-.131*j,.036,.119,steel);
    for(const s of [-1,1])k.box(x+.178*s,r+.174,z,.041,.153,.127,black);
  }
}
