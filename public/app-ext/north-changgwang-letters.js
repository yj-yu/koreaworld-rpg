// Raised strokes, supported on narrow horizontal rails. The hollow
// loops have closed sides and a separate face for the tubes at night.
const {cos,sin,PI,hypot}=Math;
function loop(x,y,w,h){
  return Array.from({length:15},(_,j)=>[x+w*cos(j*PI/7),y+h*sin(j*PI/7)]).flat();
}
const end=loop(10,15.7,6.2,3.04);
const s=[[6,1,5,5,1,9],[5.4,4.3,9.9,8.7]];
const a=[[14,1,14,10.3],[14.2,5.9,19,5.9]];
const words={
  승:[[10,1,8.4,4,3,6.8],[9.1,3.4,17.1,6.8],[1,9.7,19,9.7],end],
  리:[[1.5,2.7,10,2.7,10,8.6,2,8.6,2,15.3,12,14.7],[16.7,1.3,16.7,18.7]],
  식:[...s,[15.6,1,15.6,10],[3,12.6,16,12.6,16,19]],
  당:[[10,1.8,2,1.8,2,9,10.4,9],...a,end],
  약:[loop(5.9,5.6,4.1,4.1),a[0],[14,3.1,18.8,3.1],[14,7.7,18.8,7.7],[3,12.7,14,12.7,14,19]],
  산:[...s,...a,[4,12,4,18,16,18]]
};
function sign(k,lit,x,y,z,text,pitch,col,edge){
  const scale=pitch*.041;
  const w=text.length*pitch;
  for(const v of [-.288,.291])k.box(x,y+v,z-.182,w,.052,.063,0x635f51);
  for(let i=0;i<text.length;i++){
    const left=x+(i+.5-text.length*.5)*pitch;
    k.box(left,y,z-.218,.074,.74,.069,0x817c73);
    let q=0;
    for(const points of words[text[i]]){
      const at=(a,b,d)=>[left+(a-10+(10-b)*.124)*scale,y+(10-b)*scale,z+d];
      // Offset intersecting strokes so that their polished faces stay separate.
      const top=.046+q++*.012;
      const run=[],n=points.length;
      for(let j=0;j<n;j+=2){
        const p=j?j-2:n-4,r=j+2<n?j+2:2;
        const dir=(a,b)=>{
          const u=points[b]-points[a],v=points[b+1]-points[a+1],t=hypot(u,v);
          return [u/t,v/t];
        };
        let [dx,dy]=dir(p,j),[ex,ey]=dir(j,r);
        const open=points[0]!==points[n-2]||points[1]!==points[n-1];
        if(open&&j===0){dx=ex;dy=ey;}
        if(open&&j===n-2){ex=dx;ey=dy;}
        const f=1.084/(1+dx*ex+dy*ey);
        const h=open?(j===0?-.69:j===n-2?.49:0):0;
        const point=(t,d)=>at(points[j]+dx*h-t*(dy+ey)*f,points[j+1]+dy*h+t*(dx+ex)*f,d);
        run.push(point);
      }
      for(let j=1;j<run.length;j++){
        const l=run[j-1],r=run[j],f=top+.016;
        k.face(l(1,top),r(1,top),r(-1,top),l(-1,top),col);
        lit.face(l(1,f),r(1,f),r(-1,f),l(-1,f),col);
        for(const t of [-1,1])k.face(l(t,-.135),r(t,-.135),r(t,top),l(t,top),edge);
      }
      if(points[0]!==points[n-2]||points[1]!==points[n-1]){
        for(const p of [run[0],run[run.length-1]])
          k.face(p(-1,-.135),p(1,-.135),p(1,top),p(-1,top),edge);
      }
    }
  }
}

export function names(k,lit){
  sign(k,lit,-6.89,6.42,-2.918,'승리식당',1.631,0xff4c37,0x903329);
  sign(k,lit,8.37,6.42,-2.918,'약산식당',1.631,0x51bcfb,0x21619e);
}
