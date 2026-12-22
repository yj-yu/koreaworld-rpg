// The A321 shell uses distances from the nose. Keep the lining inside the
// parallel part of the fuselage and leave both overwing exits unobstructed.
export const rows=30, cabinLength=29.45;
export const monitors=[4.65,14.4,22.6];
export function rowAt(i) {
  return i<3 ? 1.65+i*1.18 : 5.45+(i-3)*.78+(i>=13?1.85:0)+(i>=22?1.25:0);
}

// Local coordinates start at the front door, positive along the aisle.
export function cabinInterior(box,point,batch,airborne=false) {
  const navy=0x193557,ink=0x16283d, shell=0xe6e7e4, trim=0xa6b2bd, teal=0x137e86;
  const end=cabinLength, mid=(end-.65)/2, length=end+.65;
  // Sweep the cross section. The central strip is higher than the bins.
  function sweep(side,profile,start,stop) {
    const at=([x,y],z)=>point(side*x,z,y);
    for(let i=1;i<profile.length;i++){
      const a=profile[i-1],b=profile[i];
      if(b[2]!=null)batch.quad(at(a,start),at(a,stop),at(b,stop),at(b,start),b[2]);
    }
  }
  box(0,mid,3.54,length,-.14,.15,ink);
  box(0,mid,.86,length,.012,.008,0x405673);
  box(0,-.68,3.35,.09,0,2.03,shell);
  box(-1.66,.03,.12,1.46,0,1.96,shell);
  box(0,end,3.14,.11,0,2.13,0xb6c1ca);
  box(0,end-.07,.9,.05,0,1.97,shell);
  box(0,end-.11,.8,.035,1.78,.15,teal);
  box(0,end-.12,1.38,.055,1.29,.37,ink);
  box(0,mid,1.2,length,2.18,.05,shell);
  for(let z=.55;z<end;z+=1.6) {
    box(0,z,1.2,.018,2.162,.025,trim);
    box(0,z+.12,.41,.1,2.148,.025,0x637687);
    box(0,z+.12,.37,.06,2.14,.024,0xfff9df);
  }
  for(const side of [-1,1]) {
    const b=(x,...args)=>box(side*x,...args);
    b(.4,mid,.028,length,.022,.008,0xe8c57e);
    sweep(side,[[0,2.18],[.49,2.18,shell],[.63,2.1,0xb3c3d1],[.68,2.04,0xfff2cb],
      [.71,1.83,0x8b9cae],[.84,1.66,shell],[1.12,1.54,0xc8cdd1],
      [1.44,1.49,trim],[1.61,1.46,0xfff7df],[1.75,airborne?1.29:1.2,shell],[airborne?1.75:1.8,.4,airborne?null:shell],
      [1.72,.04,0xadb7c0]],.65,end);
    // Taper the rear lining beneath the painted tail section.
    sweep(side,[[1.38,1.49],[1.49,1.32,trim],[1.59,1.04,shell],[1.68,.05,shell]],25.4,end);
    for(let z=1.35;z<end-.5;z+=1.6) {
      b(.68,z,.07,1.565,1.82,.25,0xf4f3ee);
      b(.637,z,.024,.27,1.85,.046,0x485767);
      b(.63,z,.028,.155,1.849,.014,0x9ea9b4);
      b(1.16,z,.27,.88,1.52,.05,0x788895);
      for(const dz of [-.25,0,.25])b(1.16,z+dz,.18,.09,1.5,.04,0xfff9de);
    }
    // Recessed, chamfered window reveals follow the exterior window pitch.
    let edge=.65;
    const wall=(from,to)=>batch.quad(...[[from,.4],[to,.4],[to,1.29],[from,1.29]]
      .map(([z,y])=>point(side*1.75,z,y)),shell);
    for(let z=1.45;z<25.4;z+=.533) {
      if(Math.abs(z-22.6)<.6)continue;
      const ring=(x,w,h)=>[[-.58,-1],[.58,-1],[1,-.66],[1,.66],[.58,1],[-.58,1],[-1,.66],[-1,-.66]]
        .map(([u,v])=>point(side*x,z+u*w,.97+v*h));
      const outer=ring(1.68,.185,.275),inner=ring(1.73,.131,.191);
      if(airborne){
        // Leave a real aperture in the lining for the moving scenery.
        wall(edge,z-.205);
        const surround=[[-1,0],[1,0],[1,0],[1,1],[1,1],[-1,1],[-1,1],[-1,0]]
          .map(([u,v])=>point(side*1.75,z+u*.205,.4+v*.89));
        for(let i=0;i<8;i++) {
          const j=(i+1)%8;
          batch.quad(surround[i],surround[j],outer[j],outer[i],shell);
        }
        edge=z+.205;
      }
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        batch.quad(outer[i],outer[j],inner[j],inner[i],i<4?0xc2ccd2:0x96a6b6);
      }
      if(!airborne)for(let i=1;i<7;i+=2)batch.quad(inner[0],inner[i],inner[i+1],inner[(i+2)%8],0x91cde4);
    }
    if(airborne)wall(edge,end);
    for(const z of [14.4,22.6]) {
      b(1.63,z,.09,.85,.05,1.55,trim);
      b(1.57,z,.06,.74,.08,1.49,shell);
      b(1.52,z,.04,.26,.98,.28,0x6096aa);
      b(1.5,z,.06,.34,.81,.045,0xc24931);
      b(.74,z,.09,.47,1.65,.14,teal);
    }
    // Separate backrests, head cushions, folding tray edges and row armrests.
    for(let i=0;i<rows;i++) {
      const z=rowAt(i),premium=i<3,n=premium?2:3,pitch=premium ? .57:.422;
      const start=premium ? .5:.39, fabric=premium?0x185b65:i%6<3?0x2d5372:0x284864;
      const centre=start+n*pitch/2;
      b(centre,z,n*pitch-.02,.38,.16,.2,ink);
      b(centre,z+.22,n*pitch,.045,.41,.55,navy);
      for(let j=0;j<n;j++){
        const x=start+pitch*(j+.5),w=pitch-.035;
        b(x,z,w,.47,.33,.123,fabric);
        b(x,z+.184,w,.13,.45,.69,fabric);
        b(x,z+.164,w*.97,.18,1.035,.18,navy);
        b(x,z+.163,w*.79,.202,1.095,.137,premium?0xccab73:0xbac7d5);
        b(x,z+.26,w*.82,.032,.64,.32,0x627a90);
        b(x,z+.28,w*.28,.018,.91,.032,trim);
      }
      for(let j=0;j<=n;j++)b(start+pitch*j,z,.053,.44,.598,.069,navy);
      b(start,z+.13,.048,.12,.37,.26,trim);
    }
  }
  // Small downward-facing information monitors leave a clear aisle.
  for(const z of monitors){
    box(0,z,1.09,.12,1.865,.31,ink);
    box(0,z+.07,.99,.02,1.92,.18,0x335e75);
  }
}
