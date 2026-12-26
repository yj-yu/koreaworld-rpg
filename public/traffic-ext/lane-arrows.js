// Direction arrows on the lanes, one 5 m mark for each point of the city survey of Seoul (A055_P) and each arrow of the
// NGII HD road map elsewhere (B3). The survey gives the place, the heading and the kind. The outline of each kind is an estimate.
export const LENGTH=5;
// Where each surveyed kind points: 1 ahead, 2 left, 4 right, 8 back. Yield signs and bicycles are not drawn yet.
const WAYS=[1,2,4,3,5,8,10,6,7,9];
// 12 and 13 send traffic into the lane on the left or right (B3 5431, 5432): one straight arrow, painted across the lane at an
// angle. In the survey half of them lean by 28 to 36 degrees to the left, or 26 to 29 to the right. Degrees, right is positive.
export const LEAN={12:-32,13:28};
function leaning(degrees) {
  const s=Math.sin(degrees*Math.PI/180),c=Math.cos(degrees*Math.PI/180),half=LENGTH/2;
  const at=(x,y)=>[x*c+(y-half)*s,half-x*s+(y-half)*c];
  return [[at(-.1,.1),at(.1,.1),at(.1,3.3),at(-.1,3.3)],[at(-.33,3.3),at(.33,3.3),at(0,4.9)]];
}

// Convex outlines in metres as the driver sees them, across to the right and up the lane from the near end.
export function arrowShapes(kind) {
  if(LEAN[kind])return leaning(LEAN[kind]);
  const ways=WAYS[kind];
  if(!ways)return [];
  const on=way=>(ways&way)>0, shapes=[], pen=.1;
  const bar=(x,y,X,Y)=>shapes.push([[x,y],[X,y],[X,Y],[x,Y]]);
  // Leave room for the side the arrow bends to.
  const s=on(4)===(on(2)||on(8)) ? 0 : on(4) ? -.3 : .3;
  const turn=on(1) ? 2.35 : on(8) ? 4 : 3.3, back=on(1)||on(2) ? 1.9 : 4.5;
  const top=on(1) ? 3.2 : on(2)||on(4) ? turn-.55 : back;
  bar(s-pen,0,s+pen,top);
  if(on(1))shapes.push([[s-.3,3.2],[s+.3,3.2],[s,LENGTH]]);
  for(const [way,d] of [[2,-1],[4,1]])if(on(way)) {
    // The stem leans over before the head, which is long because drivers see it at a low angle.
    const low=turn-.55, a=s+d*pen, b=s+d*.55;
    if(on(1))shapes.push([[a,low-.3],[b,turn-.16],[b,turn+.16],[a,low+.2]]);
    else shapes.push([[s-d*pen,low],[a,low],[b,turn-.16],[b,turn+.16],[s-d*pen,turn+.16-.35]]);
    shapes.push([[b,turn-.75],[b,turn+.75],[s+d*1.15,turn]]);
  }
  if(on(8)) {
    const x=s-.75, a=s-pen;
    if(on(1)||on(2))shapes.push([[a,back-.2],[a,back],[x-pen,back],[x-pen,back-.2]]);
    else shapes.push([[s+pen,back],[s-.1,back+.3],[x+.1,back+.3],[x-pen,back]]);
    bar(x-pen,back-(on(1)||on(2)?.6:1.6),x+pen,back-(on(1)||on(2)?.2:0));
    const y=back-(on(1)||on(2)?.6:1.6);
    shapes.push([[x-.3,y],[x+.3,y],[x,y-1.25]]);
  }
  return shapes;
}

// The same outlines as boxes around an arrow's middle, cut by the planes of their slanted sides.
const cache=[];
export function arrowParts(kind) {
  return cache[kind]??=arrowShapes(kind).map(points=>{
    const P=points.map(([x,y])=>[-x,y-LENGTH/2]); // hd-paint.js measures to the left
    const u=P.map(p=>p[0]), v=P.map(p=>p[1]);
    const u0=Math.min(...u),u1=Math.max(...u),v0=Math.min(...v),v1=Math.max(...v);
    const cu=(u0+u1)/2, cv=(v0+v1)/2;
    let turn=0;
    P.forEach(([x,y],i)=>{const [X,Y]=P[(i+1)%P.length];turn+=x*Y-X*y;});
    const planes=[];
    P.forEach(([x,y],i)=>{
      const [X,Y]=P[(i+1)%P.length], l=Math.hypot(X-x,Y-y);
      if(X===x || Y===y || !(l>0))return;
      const a=Math.sign(turn)*(Y-y)/l, b=-Math.sign(turn)*(X-x)/l;
      planes.push([a,b,a*(x-cu)+b*(y-cv)]);
    });
    return {u:cu,v:cv,w:(u1-u0)/2,h:(v1-v0)/2,planes,area:Math.abs(turn)/2};
  });
}
