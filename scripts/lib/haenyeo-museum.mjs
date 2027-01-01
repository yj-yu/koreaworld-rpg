// Haenyeo Museum, Gujwa-eup. Model +Z faces the entrance court.
// Keep the original 0.27 rad bearing and the footprint from the aerial survey.
export const id = 'jeju-haenyeo-museum';
const round = x => +x.toFixed(6), c = Math.cos(.27), s = Math.sin(.27);
export const world = (u,v) => [round(u*c + v*s), round(v*c - u*s)];
const court = .075, sill = .235, toe = -.955;
const roofs = [[-27,27.5,21.8,26.2,5.66, null,4.765]];
const posts = [-2.1,6.1], rails = [-7.12,-5.16];
const pots = [[-3.53,25.29],[7.62,25.29]];
const beds = [[-5.14,-2.62,25.98,27.72,.97],[9.9,12.54,25.33,26.72,.95]];
// The original exhibit is a model of a bulteok, not a documented outdoor
// placement of the museum's exhibits. Leave a clear gap on the east.
const stone = (i,r) => {
  const a = .63 + (Math.PI*2 - 1.02)*i/12;
  return [round(-15.5+r*Math.cos(a)),round(28.4+r*Math.sin(a))];
};
const ring = r => Array.from({length:13}, (_,i)=>stone(i,r));
const shelter = [...ring(3.02),...ring(2.35).reverse()];
// Three adjoining trapezoids return the paving to the terrain even when
// only the 2 km overview is available. The short ramp at left is separate.
const edges = [
  [[-21.5,22.4,court],[-21.5,33,court],[-27,41,toe],[-27,22.4,toe]],
  [[-21.5,33,court],[23.5,33,court],[29,41,toe],[-27,41,toe]],
  [[23.5,33,court],[23.5,22.4,court],[29,22.4,toe],[29,41,toe]],
  [[-7.12,25.98,sill],[-5.16,25.98,sill],[-5.16,28.18,court],[-7.12,28.18,court]],
];
const rectangle = (a,b,u,v,h) => [[a,u,h],[b,u,h],[b,v,h],[a,v,h]];
const floor = rectangle(-21.5,23.5,22.4,33,court);
const porch = rectangle(-7.5,10,21.9,25.98,sill);
export const plan = { posts, rails, pots, beds, edges, floor, porch, shelter, court, sill };
export const demY = 11.31; // Overview only. The two streamed levels differ by over 5 m.

// A single relative pad, wholly inside the site. The flat court is tied
// to one cell under the portico. Only the actual hillside needs the blend.
export const pads = [
  [-11,448,6392,[-103,-2,-1,1,2,3,103,104,105,106,107].map(i=>[i,0]),0,[],[],null],
  [-11,448,6392,[[-4,-17],[-3,-8],[4,10],[101,-17],[102,-8],[108,10],[207,-8],[211,8],[212,11]],1,[],[],null],
];

function platform(pts) {
  const [[x,z,h],[u,v,k],[a,b,l]]=pts;
  const det=(u-x)*(b-z)-(a-x)*(v-z);
  const dx=((k-h)*(b-z)-(l-h)*(v-z))/det;
  const dz=((l-h)*(u-x)-(k-h)*(a-x))/det;
  return {pts:pts.map(([x,z])=>world(x,z)),
    slope:[round(h-dx*x-dz*z),round(-dx*s+dz*c),0,round(dx*c+dz*s),0]};
}

export function museumAccess() {
  const drum = (u,v,r,h,n=20) => ({pts:Array.from({length:n},(_,i)=>{
    const a = Math.PI*2*i/n;
    return [round(u+Math.cos(a)*r),round(v+Math.sin(a)*r)];
  }),h});
  // The slightly recessed glass has pull handles and a projecting header.
  const coll = [
    {pts:[[-27,-14.5],[8,-14.5],[8,0],[27.5,0],[27.5,22.4],[6.1,22.4],
      [6.1,22.12],[-2.1,22.12],[-2.1,22.4],[-27,22.4]],h:5.66},
    drum(19,-2.2,9.32,12.94),drum(-11.2,8.3,9.6,9.74),
    [-1.6,11,-2,7.2,8.2],[-50.3,-30.4,-8,12.4,9.48],
    [-30.4,-27,-10.5,-6.6,5.35],[-51,-37,19,25,1.8],
    ...roofs,
    [-30.42,-29.97,6.2,12.45,9.64],[-27.5,-27.04,6.5,7.05,3.87],
    [-30.2,-27.03,6.5,7.05,4.35,null,3.84],
    ...posts.map(x=>drum(x,25.06,.33,4.78,12)),
    ...rails.map(x=>[round(x-.06),round(x+.06),25.93,28.22,.96]),
    ...beds,
    ...pots.map(([x,z])=>drum(x,z,.53,1.8,8)),
    {pts:shelter,h:1.24},
  ];
  return {
    coll, viewColl:coll.map((_,i)=>i), groundOffset:[10.239074,23.7954,0],
    yOff:-6.565, emissiveNight:1.24,
    plat:[floor,porch,...edges].map(platform), walkSlope:true,
  };
}
