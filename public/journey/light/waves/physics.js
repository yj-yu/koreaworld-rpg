// Monochromatic models throughout. Intensities are relative units.
export const tau = 2 * Math.PI;
export const radians = degrees => degrees * Math.PI / 180;

export function phasor(amplitude, step) {
  const phase = radians(45 * step);
  return [amplitude * Math.cos(phase), amplitude * Math.sin(phase)];
}

export function combine([a, p, b, q]) {
  const first = phasor(a,p);
  const second = phasor(b,q);
  return first.map((value,i)=>value + second[i]);
}

export const energy = ([x,y]) => x*x + y*y;
export const sample = ([x,y], time) => x * Math.sin(time) + y * Math.cos(time);

export function sinc(x) {
  return Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x;
}

// Fraunhofer diffraction. The observation coordinate is sin(theta).
// Every slit has width a and pitch d, and each new slit carries the
// previous phase plus a fixed phase step. λ and lengths use micrometres.
// Normalize to the coherent maximum for the same number and width of slits.
export function envelope([a,,,ticks], u) {
  return sinc(Math.PI * a * u / (ticks / 10)) ** 2;
}

export function diffraction(state,u) {
  const [,d,n,ticks,delay]=state;
  const v = Math.PI * (d*u/(ticks/10) + delay/4);
  // Sum of n unit phasors, evaluated as a geometric series.
  const denominator = Math.sin(v);
  const grating = Math.abs(denominator) < 1e-10 ? 1 : Math.sin(n*v)/(n*denominator);
  return Math.min(1,envelope(state,u)*grating*grating);
}

export const coordinates = Array.from({length:145},(_,i)=>(i-72)/200);
export const pattern = state => coordinates.map(u=>diffraction(state,u));
export const tolerance = .005;

export function fitsPattern(state, goal) {
  for(let i=0;i<coordinates.length;i++) {
    if (Math.abs(diffraction(state,coordinates[i])-goal[i])>tolerance) return false;
  }
  return true;
}

// A beam starts linearly polarized. Each ideal sheet transmits the
// projection onto its new axis. Angles use units of 15 degrees.
export function transmission(from, to) {
  const diff = Math.abs(from-to)%12;
  if (diff===6) return 0;
  return Math.cos(radians(15*diff))**2;
}

export function ray(input, axes, analyzer=null) {
  return {input,axes,analyzer};
}

export function through(beam, state) {
  const steps = [{angle:beam.input, light:1}];
  const sequence = beam.axes.map(index=>state[index]);
  if (beam.analyzer!=null) sequence.push(beam.analyzer);
  for(const angle of sequence) {
    const prev=steps.at(-1);
    steps.push({angle,light:prev.light*transmission(prev.angle,angle)});
  }
  return steps;
}

export function detectors(beams,state) {
  return beams.map(b=>through(b,state).at(-1).light);
}

export const tenths = flux => Math.round(1000*flux);
export const percent = flux => (tenths(flux)/10).toFixed(1)+'%';
export const fixed = n => (Math.round(n*100)/100).toFixed(2);
