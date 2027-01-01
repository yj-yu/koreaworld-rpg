// A vertex light map for Changwon and Gangneung bus terminals. Bake only
// the visible wash, not the lamps. The existing night pass controls both.
import { bakeEntryLight, glass } from './entry-light.mjs';

const { abs, max, min, exp, cos } = Math;
const pool = (d, r) => exp(-(d*d)/(r*r));
const range = (v, l, h, falloff) => pool(max(0, l-v, v-h), falloff);

// Reflected light from the concourse and its round end lanterns. Coordinates
// in metres in Blender's station axes. Brightness and colour are estimates.
function changwon(x,y,z,r,g,b) {
  const dx = abs(x-2), front = range(z,7.25,10.45,1.1);
  const lobby = range(y,.33,3.18,.41)*front;
  const bay = cos((x+.5)*Math.PI/5)**2;
  const door = pool(dx,6.8);
  const sheen = glass(r,g,b);
  let warm = lobby * (.038*bay+.032*door);
  let cool = lobby * .021;
  if (sheen && z>7.3 && z<8.14) {
    warm += lobby * (.067 + .124*bay + .109*door) * (.51+.49*pool(y-2.5,1.1));
  }
  // The blue upper wall is a screen behind sunshades, not one luminous sign.
  const screen = front*range(y,4,10.24,.4)*range(dx,0,20,.56);
  cool += screen * (sheen ? .062+.032*bay : .021) * (.31+.69*pool(y-4.1,3.3));
  const towers = pool(dx-21.67,2.23)*front;
  cool += towers*(.033*pool(y-9,5.8)+.126*pool(y-12.5,.79));
  warm += towers*.071*pool(y-12.1,.97);
  // Under the canopy, on the front treads and by the rear departure bays.
  warm += .096*pool(y-3.19,.32)*range(z,7.8,12.4,.8)*range(dx,0,8.4,.75);
  warm += (.012+.075*door)*pool(y-.35,.45)*range(z,8.2,12,.95);
  const rear = range(z,-16.2,-11,1.1)*range(y,0,3.8,1.13);
  return [warm + .034*rear, cool + .018*rear];
}

// Two glazed wings face each other across the court. Keep the counter and
// the path between them legible, with cooler light reflected on the blue arc.
function gangneung(x,y,z,r,g,b) {
  const dx = abs(x+.7), side = dx<14.8 ? 1 : 0;
  const wing = range(z,14,29.3,.6) * pool(dx-14.8,1.1);
  const porch = range(z,15,29,.83) * range(dx,8.14,15.5,.8);
  const door = pool(z-18.2,3.47)*pool(y-2.83,1.67);
  const wash = pool(y-1.16,.26)*range(z,12,36.8,1.4);
  const signs = range(dx,7.3,9.4,.59)*range(z,20,29.2,.78)*pool(y-10.2,.62);
  let warm = .039*wing + .088*signs + .078*pool(y-9.46,.59)*porch;
  let cool = .039*wing;
  const sheen = glass(r,g,b);
  if (sheen) {
    warm += wing*(.281*door + .111*pool(y-3.6,1.09) + .052*pool(y-6.2,2.2));
    cool += wing*(.046+.057*pool(y-6.6,1.98));
  }
  const counter = range(x,-2.98,1.56,.49)*range(z,12.75,13.41,.36);
  warm += counter*((sheen ? .214 : .036)*pool(y-3.04,1.52));
  cool += .029*counter;
  cool += .045*range(z,6.7,11,1.3)*pool(y-5.1,6.1)*side;
  const frontage = range(z,27.7,29.4,.28)*range(y,1.08,4.1,.52);
  warm += frontage*(sheen ? .142 : .015)*(.62+.38*cos(x*.81)**2);
  warm += .046*porch*pool(y-5,4) + wash*(.018+.041*porch);
  cool += wash*.009;
  return [warm,cool];
}

export function bakeTerminalLight(doc,id,angle=0) {
  const cw=id==='terminal-changwon';
  if (!cw && id!=='terminal-gangneung') throw Error('Unknown terminal '+id);
  return bakeEntryLight(doc,cw ? id+'_panel' : 'matte',cw ? changwon : gangneung,angle);
}
