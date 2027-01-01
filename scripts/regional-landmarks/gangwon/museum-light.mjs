// One small warm/cool lookup. Fixtures are a visual estimate. The upper
// wall remains dark behind the brighter paired doors and portico.
import { hexToLinear } from '../../lib/heritage-park-kit.mjs';

const key = (r,g,b) => (Math.round(r*255)<<16)+(Math.round(g*255)<<8)+Math.round(b*255);
const bulb = key(...hexToLinear(0xffdaa0));
const bell = (v,w) => Math.exp(-((v/w)**2));
export function light(x,y,z,r,g,b) {
  if (key(r,g,b)===bulb) return [.498,.012];
  const glass = g>r*1.18 && b>r*1.22;
  const threshold = bell(x+15.17,2.8)+bell(x+8.83,2.8);
  const water = bell(z-13.2,3.4);
  const lamps = bell(x+18.18,4.7)+bell(x+5.82,4.7);
  if (y<.04) {
    const marks = r>g && g>b*2 && r>.4;
    const pools = .075*lamps*bell(z-29,5.24);
    return [.174*threshold*water+pools+(marks?.029:.002),.007*bell(z-33,11)];
  }
  if (z>11.4 && z<13.49 && x>=-28 && x<=4) {
    if (z>13.17 && y<3 && glass) {
      const middle = Math.abs(Math.abs(x+12)-3.2);
      const glow = middle < 1.59 ? .361 : .106;
      return [.006+glow*threshold*bell(y-1.82,1.04),.013+.065*bell(y-1.62,1.85)];
    }
    if (glass) {
      const w=.5+.5*sinus(x);
      return [.003+.059*w*bell(y-3,1.68),.007+.044*bell(y-7,3.71)];
    }
    if (y<3.3 && z>13.14) return [.022,.018];
  }
  if (z>11 && z<16.3 && x>-21 && x< -3 && y>2.85 && y<3.52)
    return [.078+.037*threshold,.019];
  if (z>13.55 && z<14.4 && x<=-28 && r>.66 && g>.64) return [.212,.038];
  if (z>12 && z<14.5 && y<12.9 && (x<=-28 || x>=4)) {
    const cove = Math.max(0,Math.cos((x+2)*.46));
    return [.007+(.018+.052*cove)*bell(y-2.6,5.15),.004];
  }
  if (glass && z<1 && y<10) return [.069,.032];
  return [.002,.004];
}
function sinus(x) { return Math.sin(.6*x+.81*Math.sin(x*.33)); }
