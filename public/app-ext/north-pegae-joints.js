// Intersect two spheres and bend the joint towards the guide vector.
// Legs start at the boot cuff and point forward. Elbows open out.
export function joint(a,b,L,R,g){
  const d=b.map((n,i)=>n-a[i]),len=Math.hypot(...d);
  const t=d.map(n=>n/len),m=t[0]*g[0]+t[1]*g[1]+t[2]*g[2];
  const v=g.map((n,i)=>n-t[i]*m);
  const h=(L*L-R*R+len*len)/(2*len);
  const r=Math.sqrt(Math.max(0,L*L-h*h))/Math.hypot(...v);
  return t.map((n,i)=>a[i]+n*h+v[i]*r);
}

export function stance(turn,side){
  const edge=Math.abs(turn),inside=side*turn;
  const ankle=[.176*side,.194,.026];
  const hip=[.257*turn+.101*side,.941-.103*edge-.019*inside,-.101-.047*edge];
  const knee=joint(ankle,hip,.435,.424,[.534*turn+.063*side,0,1]);
  const shoulder=[.446*turn+.191*side,1.365-.152*edge-.035*inside,.116+.042*edge];
  const grip=[.368*turn+side*(.374+.143*edge),1.016-.183*edge-.093*inside,.483-.084*inside];
  const elbow=joint(shoulder,grip,.35,.338,[.827*side,-.683,-.661]);
  const height=grip[1]-.021;
  const tail=Math.sqrt(1.204**2-height**2);
  const tip=[grip[0]+.277*side*tail,.021,grip[2]-.961*tail];
  return {ankle,hip,knee,shoulder,elbow,grip,tip};
}
