// Cut lettering and a pair of birds above the fanlights. Each
// stroke has a dark edge so it can be read from the side as well.
export function motif(k){
  const blue=0x225683,red=0x91392f,iron=0x355348;
  function line(x,y,u,v,w,col,z=.042){
    const t=w*.5/Math.hypot(u-x,v-y),dx=(v-y)*t,dy=(x-u)*t;
    const a=[x+dx,y+dy,z],b=[u+dx,v+dy,z],c=[u-dx,v-dy,z],d=[x-dx,y-dy,z];
    k.face(a,b,c,d,col);
    const back=p=>[p[0],p[1],z-.038];
    k.face(a,back(a),back(b),b,iron);
    k.face(c,back(c),back(d),d,iron);
  }
  function path(col,w,z,...pairs){
    for(let i=2;i<pairs.length;i+=2)line(pairs[i-2],pairs[i-1],pairs[i],pairs[i+1],w,col,z);
  }
  function loop(x,y,r,w,n){
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
      const colour=n>20&&j>=n/4&&j<.75*n?0xcf9e30:red;
      line(x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),w,colour);
    }
  }
  for(const h of [.596,.752])k.box(0,h,-.054,4.04,.033,.057,iron);
  for(const d of [-1,1])k.box(d*.198,.877,-.07,.036,1.762,.052,iron);
  // Blue sign for cold sweet drinks. The short red word to
  // the right is interpreted as shaved ice.
  const glyph=(x,col)=>(...p)=>path(col,.051,.064,...p.map((v,i)=>.046*v+(i%2?.552:x)));
  const a=glyph(-1.91,blue),b=glyph(-1.423,blue),c=glyph(-.948,blue);
  a(2,9,4,9);a(0,7,6,7);a(3,7,1,3);a(3,6,6,3);
  for(const f of [a,b]){
    f(7,9,7,2);f(7,5,9,5);f(2,2,2,0,8,0);
  }
  b(6,8,1,8,1,4,6,4);
  c(1,9,7,9,7,6.4,1,6.4,1,9);c(0,5,9,5);c(4.5,5,4.5,3.6);
  c(1,3,7,3,7,1.5,1,1.5,1,0,7.5,0);
  const f=glyph(.709,red),g=glyph(1.289,red);
  f(0,9,0,4.8,5,4.8,5,9);f(0,7,5,7);f(7.6,9,7.6,4.4);
  loop(.901,.629,.09,.049,12);
  g(.5,4.8,4.5,9,8.5,4.8);g(0,3,9,3);g(4.5,3,4.5,0);
  loop(0,1.392,.487,.081,32);
  const ivory=0xf2ecde;
  for(const [x,y,r]of [[-.232,1.426,.766],[.222,1.617,1]]){
    path(ivory,.076,.103,x-.331*r,y-.11*r,x-.181*r,y+.05*r,x-.098*r,y+.081*r,
      x+.011*r,y-.061*r,x+.169*r,y+.099*r,x+.391*r,y+.148*r);
  }
}
