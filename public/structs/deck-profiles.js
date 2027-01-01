// Store chainage and absolute deck elevation as integer millimetres.
// The road profile is shared by collision, traffic, guardrails and paint.
// Only explicit Seoul roads participate. Clipped endpoints can be fractions.
export function deckKey(P,r) {
  const a=P[0], b=P[P.length-1];
  return Math.round(10*a[0])+','+Math.round(10*a[1])+','+
    Math.round(10*b[0])+','+Math.round(10*b[1])+','+Math.round(r.w*10)+','+r.f;
}

export function applyProfile(P,Y,profile) {
  let s=0,j=2;
  Y[0]=profile[1]/1000;
  for (let i=1;i<P.length-1;i++) {
    s+=1000*Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
    while (j+2<profile.length && profile[j]<s) j+=2;
    const t=Math.min(1,(s-profile[j-2])/(profile[j]-profile[j-2]));
    Y[i]=(profile[j-1]*(1-t)+profile[j+1]*t)/1000;
  }
  Y[Y.length-1]=profile[profile.length-1]/1000;
}
