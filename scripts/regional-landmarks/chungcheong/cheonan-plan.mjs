// Plan in Cheonan Terminal's existing frame: u along Mannam-ro, v south.
// Positions come from the game outline and the operator's entrance diagram.
// The coach apron is an exterior walk. Coach pickup is still at the street.
export const id = 'terminal-cheonan', ry = .0471;
export const lon = 127.156267, lat = 36.819589;
const c = Math.cos(ry), s = Math.sin(ry);
export const turn = (u,v) => [u*c+v*s,v*c-u*s];
export const stops = [[-58.17,65.76],[22.84,65.17],[-45.45,65.66]];
export const doors = [
  {u:-24.5, v:47.67, w:2.78}, // beside the projecting glass corner of B
  {u:46, v:23.26, w:10.8},    // through the garden to A
];
export const posts = Array.from({length:18},(_,i)=>-35+7*i);
export const beds = [
  // Keep the two diagonals from the bus stops and the gallery walk clear.
  [ 4,16,32.3,37.2], [22,34,32.3,37.2],
  [59,70,32.3,37.2], [78,91,32.3,37.2],
  [61,70,44.1,48.9], [78,91,44.1,48.9],
];
export const footprint = [[-120.5,50.6],[-64,50.6],[-64,60],[96,60],[96,35],[113,35],[113,-30],
  [87,-30],[87,-32],[-45,-32],[-48,-24.8],[-60,-25],[-116,-28.5],[-120.5,-26]];
// Preserve the centre of the game terrain on both the online and overview
// tiles. Only constrain grid nodes inside the site. The North apron follows
// the crossfall of the coach yard. The busy street beside A slopes up.
const X=15730, Z=82870, dx=-.186865;
export const high=.4, trim=.048;
const apron = x => -.3 + x*(x<0 ? .04 : .01);
export const grade = (u,v) => apron(turn(u,v)[0]+dx);

export function pads() {
  const nodes=[[X,Z,0]];
  const add=(x,z,h)=>nodes.push([X+x,Z+z,Math.round(h*10)]);
  for(let x=-60;x<=100;x+=10) {
    for(let z=20;z<=50;z+=10) add(x,z,high);
    if(x>=-50) {
      for(let z=-30;z<=-20;z+=10) add(x,z,apron(x));
      if(x>=-10) add(x,-40,apron(x));
    }
  }
  return [{nodes,level:null}];
}
// Units are metres above the same anchor as the mesh. Keep the split of
// the narrow slot at B so a camera inside it can still see the front door.
export function walls() {
  return [
    [-115.5,-61,-24,49.6,38],[-58.4,-5,-23.25,31.6,36],[-58.4,-26,31.6,49.4,13],
    [-23,-4,32.4,49.8,11.4],[-5,98.4,-23.25,-6,24],[-5,107.8,-10.6,23.1,18],
    [-26,-23,31.6,47.92,10.5],[-23,-4,31.58,32.41,9.6],
    [-26.2,-22.8,47.25,50.3,4.74,null,4.42],
    [40.44,51.56,23.06,23.51,4.71],[39.5,52.5,23,25.7,4.82,null,4.47],
    [-38,87,-31.72,-22.84,10.88,null,5.41],[-23,-4,32.4,49.8,17.6,null,11.38],
    [-2.01,78.94,-29.45,-28.38,5.58,null,3.67],
    ...posts.map(u=>[u-.42,u+.42,-30.42,-29.58,5.65]),
    ...beds.map(([a,b,v,t])=>[a,b,v,t,1.64]),
    ...beds.map(([a,b,v,t])=>[(a+b)/2-.21,(a+b)/2+.21,(v+t)/2-.21,(v+t)/2+.21,5.5]),
  ];
}
export const square = [-2,97,23.04,49.52];
export const passage = [-25.98,-23.02,47.62,48.89];
export function pavement() {
  // Plats in the game are relative to the anchor, in world axes.
  const plate=([a,b,v,t],h)=>({pts:[[a,v],[b,v],[b,t],[a,t]].map(p=>turn(...p).map(x=>+x.toFixed(4))),slope:[h,0,0]});
  // Follow the two slopes from the concrete walk in the model in both
  // detail ranges. The join is within 7 mm of the surveyed grid crease.
  const covered=(a,b,d)=>({
    ...plate([a,b,-31.42,-22.92],0),slope:[-.254,0,0,d,dx],
  });
  return [plate(square,high+trim),plate(passage,high+trim),
    covered(-37.86,1.47,.04),covered(1.47,86.8,.01)];
}
