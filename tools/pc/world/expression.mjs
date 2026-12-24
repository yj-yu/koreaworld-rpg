// Facial motion is evaluated locally. The fitted identity, controls and
// gameplay never depend on the frequency at which the view is drawn.

export const channels=Object.freeze(['LidHalf','Blink','Look','Joy','BrowUp']);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));

// The two lid samples follow a curved cornea. A single linear displacement
// from fully open to closed would cut across the eye halfway through.
export function weights(blink=0,look=0,joy=0,brow=0) {
  const lid=clamp(blink+.105*joy*(1-blink));
  return [1-Math.abs(2*lid-1),Math.max(0,2*lid-1),Math.max(-1,Math.min(1,look)),clamp(joy),clamp(brow)];
}

// Time since the local portrait became visible, in seconds. The isolated
// double blink and short gaze shifts avoid a fixed mechanical interval.
export function expression(seconds) {
  if (!(seconds>=0 && Number.isFinite(seconds))) return weights();
  const t=seconds%18;
  let blink=0;
  for (const at of [1.85,5.93,9.12,9.53,14.27,17.16]) {
    const u=t-at;
    if (u>=0 && u<.244) blink=ease(u/.079)*(1-ease((u-.098)/.146));
  }
  const hold=(a,b,rise,fall)=>ease((t-a)/rise)*(1-ease((t-b)/fall));
  const gaze=.71*hold(2.91,3.83,.083,.098)-.92*hold(6.03,7.54,.075,.096)+.48*hold(11.45,12.39,.1,.08);
  const joy=.42*hold(2.06,4.48,.69,.99)+.58*hold(9.86,13.15,1.43,1.22);
  const brow=.38*hold(2.36,2.77,.24,.37)+.31*hold(8.82,9.67,.18,.56)+.19*hold(13.05,13.87,.35,.35);
  return weights(blink,gaze,joy,brow);
}
