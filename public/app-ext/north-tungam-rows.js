// From the track on the south-west side there are two climbing
// paths and a narrower turn halfway up. Give the first pickers
// a little room between the first and second ridges.
export const lane=u=>-4.07+.291*Math.sin(.122*u);
export const trailX=v=>-5.112+.026*v+1.413*Math.sin(.154*v);
export const forkX=v=>-35.43-.035*v+.862*Math.cos(.116*v);
export const divide=u=>-34.582+bend(u,11.5);
export const bend=(u,i)=>.361*Math.sin(u*.109+i*.053)+.18*Math.sin(u*.167+.82+i*.096);
export const level=i=>i===0?-7.192:i<12?-7.944-2.248*i:-9.52-2.248*i;
export function runs(i){
  const v=level(i),a=trailX(v),b=forkX(v);
  const left=-74.61+.446*Math.cos(i*.616)-i*.331;
  const right=51.446+.699*Math.sin(i*.497)-Math.max(0,i-11)*.766;
  return [[left,b-1.39],[b+1.39,a-1.584],[a+1.584,right]];
}

export const ridges=30;
export function* plots(){
  for(let i=0;i<ridges;i++){
    for(const [u,w]of runs(i))yield [i,u,w];
  }
}
