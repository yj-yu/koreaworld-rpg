// Local +Z faces the road north of the first building. All three edges
// merge back into the existing ground inside the old arrival court.
export const id = 'civic-jeju-office';
const round = a => +a.toFixed(6);
const ry = 3.0866, c = Math.cos(ry), s = Math.sin(ry);
const sill = .025, rise = .17, toe = sill - 4*rise;
const rectangle = (a,b,p,q,y,z=y) => [[a,p,y],[b,p,y],[b,q,z],[a,q,z]];
const steps = Array.from({length:4},(_,i) =>
  rectangle(-7.3,12.1,26+i*.5,26.5+i*.5,round(sill-rise*(i+1))));
const drive = [rectangle(-7.3,12.1,28,30.2,toe,-.905),
  rectangle(-7.3,12.1,30.2,35.4,-.905,-2.14)];
const ramps = [rectangle(-9.4,-7.3,26,35.4,sill,-1.59),
  rectangle(12.1,14.2,26,35.4,sill,-2.14)];
const landing = rectangle(-9.4,14.2,22,26,sill);
const posts = [[-4.7,32],[.2,32],[4.6,32],[9.5,32],[-4.7,25.6],[9.5,25.6]];
export const plan = { sill, landing, steps, ramps, drive, posts };
function floor(pts) {
  const [[,v,h],,,[,q,y]] = pts;
  const dz = (y-h)/(q-v);
  return {pts:pts.map(([u,v])=>[round(u*c+v*s),round(v*c-u*s)]),
    slope:[round(h-dz*v),round(dz*c),0,round(dz*s),0]};
}
// The rail falls with the tread. Split it near the middle so the camera
// looking across its low end does not hit a wall as tall as the landing.
const rails = ramps.flatMap((r,i) => r.slice(0,2).flatMap(([x]) => {
  const a=round(x-.065), b=round(x+.065);
  const outer=x===-9.4 || x===14.2;
  return [[a,b,outer ? 25.76 : 25.96,29.8,.92],[a,b,29.8,i ? 33.2 : 33.8,i ? .17 : .36]];
}));
export function officeAccess() {
  const coll = [
    [-20.3,28.1,-24.5,-10.8,22.7],[-16.6,25.4,-10.8,12.4,19.2],
    [25.4,35.4,-9.6,11.57,14.5],[-24.7,-16.6,-10.8,10.16,14.5],
    {pts:[[-23.6,12.4],[30.4,12.4],[30.4,23.22],[14.2,23.22],
      [14.2,22.43],[13.75,22.43],[13.75,23.22],[13.03,23.22],
      [13.03,22.43],[6.4,22.43],[6.4,22.18],[-1.6,22.18],
      [-1.6,22.43],[-6.24,22.43],
      [-6.24,23.22],[-6.96,23.22],[-6.96,22.43],[-9.4,22.43],[-9.4,23.22],[-23.6,23.22]],h:13.3},
    [-5.8,10.6,22.4,33.4,5.32,null,3.97],
    [-1.75,6.55,22.27,22.75,2.92,null,2.62], // lintel above the glass
    [-1.6,6.4,22.15,22.35,4.26,null,3.83], // upper transom
    ...posts.map(([u,v])=>[round(u-.5),round(u+.5),v-.5,v+.5,4.08]),
    [-21.6,-9.4,22.7,25.84,1.25],[14.2,28,22.7,25.84,1.25],
    ...rails,
    ...[15.4,17.4,19.4].map(u=>[round(u-.5),round(u+.5),30.5,31.5,1.7]),
    [.19,.41,-27.21,-26.99,3.6],[7.39,7.61,-27.21,-26.99,3.6],
    [.7,7.1,-25.13,-24.5,3.6],[-.3,8.1,-27.5,-24.5,4.01,null,3.6],
  ];
  return {coll,viewColl:coll.map((_,i)=>i),walkSlope:true,
    groundOffset:[-2.528506,-28.625,-1.08], yOff:-5.5, emissiveNight:1.25,
    plat:[landing,...steps,...drive,...ramps].map(floor)};
}
