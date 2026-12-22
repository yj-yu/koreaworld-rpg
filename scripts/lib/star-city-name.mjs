// Plain building names, drawn from strokes in a 16-unit square.
const names={
  롯:[[2,1,13,1,13,3.5,2,3.5,2,6,13,6],[7.5,6,7.5,8.7],[1,8.7,14,8.7],
    [7.5,10.5,6.8,12.1,2,15],[7.1,11.6,13.3,15]],
  데:[[7,2,1.4,2,1.4,13,7,13],[6.5,7,10,7],[10,1,10,15],[14,1,14,15]],
  백:[[1,1,1,9,7,9,7,1],[1,5,7,5],[10,1,10,9],[10,5,14,5],[14,1,14,9],[2,11.4,14,11.4,14,15]],
  화:[[3,1,7,1],[1,3.5,9,3.5],[3,5.6,7,5.6,8.4,7.5,7,9.6,3,9.6,1.6,7.5,3,5.6],
    [5,10,5,13],[.8,13,10,13],[12,1,12,15],[12,7.4,15,7.4]],
  점:[[1,1.5,9,1.5],[5,1.6,5,4,1,8.3],[5,4,9,8.3],[8.5,4.3,14,4.3],[14,1,14,9],
    [3,10.6,14,10.6,14,15,3,15,3,10.6]],
  L:[[3,1,3,15,13,15]],
  O:[[5,1,11,1,14,4,14,12,11,15,5,15,2,12,2,4,5,1]],
  T:[[1,1,15,1],[8,1,8,15]],
  E:[[14,1,3,1,3,15,14,15],[3,8,12,8]],
};

export function storeName(wall,face,uv,text,center,y,height,d=.12){
  const k=height/16,half=height*.048;
  for(const [j,ch] of [...text].entries()){
    const start=center+(text.length*.5-j)*height*1.12;
    for(const path of names[ch]){
      for(let i=2;i<path.length;i+=2){
        const a=path[i-2],b=path[i-1],dx=path[i]-a,dy=path[i+1]-b;
        const w=Math.hypot(dx,dy);
        const u=dx/w,v=dy/w;
        const at=(s,t,h)=>wall.p(start-k*a-u*s+v*t,y+height-k*b-v*s-u*t,h);
        const slab=h=>[at(-half,half,h),at(k*w+half,half,h),
          at(k*w+half,-half,h),at(-half,-half,h)];
        const front=slab(d+.18),back=slab(d);
        face(front,uv(height<1?'marquee':'letters'));
        for(let e=0;e<4;e++) {
          const n=(e+1)%4;
          face([front[n],front[e],back[e],back[n]],0x3f4c58);
        }
      }
    }
  }
}
