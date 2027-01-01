// Yeouiharyu. Only the road plan is surveyed. Connect the split, merge
// and portals at common estimated levels, including across the tile seam.
const { abs, hypot, max } = Math;
const u = .9323273456, v = -.361615432;
const key = ([x,z]) => Math.round(x*10) + ',' + Math.round(z*10);
const joints = {
  '-59900,37936':9.28, '-59685,37861':9.45, '-60120,37895':9.14,
  '-59727,37743':9.36,
};
const spans = new Set([
  '-60910,37883', '-60765,37827', '-60338,38498', '-60090,38543',
  '-59831,39549', '-59995,38655',
]);
export function yeouiGrade(P, Y, r, ht, lift) {
  const a = key(P[0]), b = key(P.at(-1));
  const y0 = joints[a], y1 = joints[b];
  if (a==='-59993,36920' && b==='-59955,37793') {
    const i=P.length-1;
    let s=0;
    for(let j=i;j>=0;j--) {
      if(j<i)s+=hypot(P[j][0]-P[j+1][0],P[j][1]-P[j+1][1]);
      Y[j]=Math.min(Y[j],9.24+.005*s+.029*max(0,s-16));
    }
    return true;
  }
  const north=a==='-60445,37701' && b==='-61273,36193';
  if (!north && y0 == null && y1 == null && !(r.c === 0 && spans.has(a))) return false;
  const start = y0 ?? (a === '-59955,37793' ? 9.24 : ht(...P[0])+lift);
  const end = y1 ?? ht(...P.at(-1))+lift;
  const d=[0];
  for (let i=1; i<P.length; i++) d.push(d[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const len = d.at(-1) || 1;
  for (let i=0; i<P.length; i++) Y[i] = start+(end-start)*d[i]/len;
  // Two strips may overlap before the noses diverge. The partial
  // widths there share one plane, including the far end of the loop.
  const loop = a === '-59900,37936' && b === '-59995,38655';
  const join = b === '-58772,39261';
  for (let i=0; i<P.length; i++) {
    const left = len-d[i];
    if (north) Y[i]=end+(start-end)*(1-(d[i]/len)**2);
    if (loop) Y[i]=Math.min(Y[i],9.28+.0075*d[i]+.04*max(0,d[i]-23));
    if (join) Y[i]=Math.min(Y[i],end+.043*max(0,left-32));
    if (join && left<32) Y[i]=end;
    if (!loop && !join && len>70) Y[i]+=.1*Math.sin(Math.PI*d[i]/len);
  }
  if (len > 100) {
    for (let i=1; i<P.length-1; i++) Y[i]=max(Y[i],ht(...P[i])+lift);
    for (let i=P.length-2; i>0; i--) Y[i]=max(Y[i],Y[i+1]-.048*(d[i+1]-d[i]));
    for (let i=2; i<P.length-1; i++) Y[i]=max(Y[i],Y[i-1]-.048*(d[i]-d[i-1]));
  }
  return true;
}

// The box carries all four carriageways, so individual piers would
// enter the tubes. Keep the separator between the two traffic streams.
export function insideYeoui(x,z) {
  if (x < -6100 || x > -6010 || z < 3780 || z > 3850) return false;
  const s=(x+6000)*u+(z-3797)*v, a=(z-3797)*u-(x+6000)*v;
  return s > -92 && s < -22 && abs(a+5) < 20;
}
export function yeouiPortal(B,box) {
  const concrete=[.36,.365,.35], wall=[.51,.515,.49], dark=[.038,.045,.048];
  const stripe=[.92,.54,.034], lamp=[1,.985,.83];
  const put=(s,a,y,l,h,d,c)=>box(B,-6000+s*u-a*v,y,3797+s*v+a*u,l,h,d,c,u,v,-1);
  put(-55,-4.8,14.52,60,1.04,24.3,concrete);
  for (const a of [-16.55,6.95]) {
    put(-55,a,8.75,60,5.8,.55,wall);
    put(-55,a,9,60,.96,.8,concrete);
    put(-55,a,12.6,60,.16,.6,[.19,.26,.29]);
  }
  for (let s=-84; s<=-26; s+=5.8) {
    put(s,-4.95,8.7,.85,5.85,.4,concrete);
    for (let j=0; j<7; j++) put(s,-4.95,9.64+j*.31,.91,.31,.42,j%2?stripe:dark);
    for (const t of [-14.5,-7.6,-2,5]) put(s,t,14.39,1.6,.15,.27,lamp);
  }
  for (const s of [-85,-25]) {
    put(s,-4.8,14.54,.28,.35,24.5,dark);
    put(s,-4.8,14.95,.28,.34,24.5,stripe);
  }
}
