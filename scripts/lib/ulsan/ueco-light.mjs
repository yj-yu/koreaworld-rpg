// UECO after dusk. Light levels are estimates. Keep the entrance warmer
// than the inclined facade, with cooler spill along the public ramp.
import { bakeEntryLight, glass } from '../entry-light.mjs';
import { U, lowerFloor, deck, stair, walk, columns } from './ueco-walk.mjs';

const { abs, min, max, exp, cos, sin } = Math;
const pool = (d, r) => exp(-((d/r)**2));
const band = (n,l,h,r) => pool(max(0,l-n,n-h),r);
const distance = (x, lamps) => min(...lamps.map(k=>abs(x-k)));
const doors = [-24,-12,0,12];
const turn = stair.angle*Math.PI/180;
const stepWash = (u,v) => {
  const x=u-stair.u, z=v-stair.v;
  const t=x*cos(turn)+z*sin(turn), w=z*cos(turn)-x*sin(turn);
  const run=stair.run*stair.count;
  const bays=t>run ? t-run-stair.landing : t;
  const spot=cos((bays-stair.run)*Math.PI/(stair.run*3))**2;
  return band(t,0,2*run+stair.landing,.41)*band(abs(w),0,stair.half,.26)*(.038+.034*spot);
};

function sample(u,y,v,r,g,b) {
  y += lowerFloor;
  if (v>-53 || y < -1.45) return [0,0];
  const pane = glass(r,g,b);
  const door = pool(distance(u,doors),2.82);
  const lobby = band(u,-30,14,1)*band(y,deck,6.79,.54)*pool(v+60.78,.54);
  // The paired sliders sit 17 cm in front of the glass infill. Let
  // the warm light reach the pavement but keep the metal framing dark.
  let warm = lobby*((pane ? .055+.205*door : .046*door)*(.51+.49*pool(y-5,1.8)));
  let cool = lobby*(pane ? .032 : .01);
  const canopy = band(u,-31.5,15.5,.73)*pool(y-6.74,.25)*band(v,-64.42,-60.3,.86);
  warm += canopy*(.088+.047*door);
  // A few high bays receive reflected light. Keep long dark stretches
  // along the eaves and the shadow of each aluminium fin.
  const bay = .5+.5*cos(.267*u+.75*sin(.087*u));
  const upper = band(v,-62.37,-58.18,.47)*band(y,7.22,21,.66);
  const sill = pool(y-8,5.1);
  cool += upper*(pane ? .052+.055*bay : .021)*(.13+.87*sill);
  warm += upper*(pane ? .099 : .021)*pool(y-9.7,2.15)*bay**3;
  const gallery = pool(v+54.4,.66)*band(y,deck,6.85,.35);
  const piers = pool(v+58.25,.8)*pool(distance(u,columns),.6)*band(y,deck,7,.35);
  warm += gallery*(pane ? .058 : .021)*(.48+.52*bay) + .044*piers;
  cool += .025*gallery + .03*piers;
  // Light the stair noses, level landing and edge of the ramp.
  const floor = pool(y-deck,.31)*band(v,-68,-60.6,.72);
  warm += floor*(.011+.089*door*pool(v+61.75,2.72)) + stepWash(u,v);
  const ramp = band(u,walk.left,walk.right,.36)*band(v,walk.start,walk.end,.59);
  cool += .025*floor+.045*ramp*pool(y-deck+.11,.49);
  return [warm,cool];
}

export function lightUeco(doc,id) {
  bakeEntryLight(doc,id+'_panel',sample,Math.atan2(U[1],U[0])*180/Math.PI);
}
