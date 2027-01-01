// All moving parts share one small dynamic mesh. Each range moves rigidly
// in the terminal's local axes and uses the original coordinates at rest.
export const scanSeconds=1.3, beltSeconds=2.65;
export const claimLine=12.37;
const unit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
export function checkpoint(stand,{b,trim,panes,light,security}) {
  const navy=0x203348,aluminium=0x9aaeb9,white=0xe6edf1,dark=0x17212c;
  const parts=[];
  let claimTray,bagStart;
  function moving(dx,dz,draw) {
    const first=security.count;
    draw();
    parts.push({first,end:security.count,dx,dz,offset:0});
  }
  // Two nested detector frames, an illuminated stop line and a clear lane.
  b(0,10.55,4.52,.21,2.49,1.21,navy);
  b(0,10.54,4.57,.24,2.43,.06,0xffbf43,light);
  b(0,13.06,2.22,.12,.138,.014,0xfbd26e,light);
  b(0,9.87,2.75,2.15,.123,.014,0x334456);
  for(const z of [9.2,10.57]){
    b(0,z,3.46,.27,2.29,.18,navy);
    b(0,z,2.8,.19,2.26,.035,0xb2f4ff,light);
  }
  for(const side of [-1,1]) {
    const a=(x,...args)=>b(side*x,...args);
    a(1.59,9.88,.32,1.7,.12,2.22,white);
    for(const z of [9.2,10.57]){
      a(1.55,z,.26,.29,.12,2.2,navy);
      a(1.411,z,.032,.18,.22,2.04,0x71dded,light);
    }
    for(let i=0;i<9;i++)a(1.56,10.729,.13,.02,.32+i*.21,.12,0x689ba7);
    a(1.42,11.2,.34,.73,.12,1.02,aluminium);
    a(1.42,11.2,.37,.75,1.14,.09,navy);
    a(1.42,11.34,.26,.27,1.231,.019,0x8effc9,light);
    a(1.42,11.57,.24,.03,.75,.18,dark);
    // Sliding leaves enter the slots under the scanner portals.
    moving(side*1.43,0,()=>{
      a(.715,10.93,1.38,.078,.18,.99,0x356176,security);
      a(.063,10.93,.054,.108,.15,1.14,aluminium,security);
      for(const y of [.16,1.17])a(.715,10.93,1.38,.11,y,.062,navy,security);
      a(.715,10.993,1.35,.025,1.18,.039,0xffb32b,security);
      for(let i=0;i<3;i++)a(.72,10.978,.44,.018,.62+i*.079,.026,0xb2d6dc,security);
    });

    // Baggage tunnel, flexible strips on both ends and a lit maintenance panel.
    a(2.84,9.93,2.03,2.17,.15,.66,navy);
    a(2.84,9.93,2.14,2.14,1.69,.25,white);
    for(const x of [1.96,3.72])a(x,9.93,.35,2.14,.81,.94,0x7893a2);
    for(const z of [8.93,10.94]){
      for(let i=-6;i<=6;i++)a(2.84+i*.109,z,.103,.041,.89,.82,i%2?dark:0x303841);
      a(2.84,z,1.5,.17,1.71,.073,navy);
    }
    for(let i=0;i<7;i++)a(3.72,11.008,.2,.02,1.15+i*.05,.022,navy);
    a(2.84,11.017,1.32,.039,1.83,.04,0x57ebcf,light);
    for(const z of [7.84,12.02]) {
      a(2.84,z,1.59,2.18,.73,.13,navy);
      for(const x of [2.08,3.6]){
        a(x,z,.08,2.22,.82,.13,aluminium);
        for(const dz of [-.82,.82])a(x,z+dz,.085,.09,.12,.62,navy);
      }
      for(let i=-8;i<=8;i++)a(2.84,z+i*.126,1.45,.103,.854,.043,0x9dabb0);
    }
    // Raised tray rims, ribbed carry-on, tag, handle and wheels.
    moving(0,-4.84,()=>{
      a(2.84,claimLine,1.08,.87,.9,.052,0x6493a8,security);
      for(const i of [-1,1]){
        a(2.84+i*.52,claimLine,.046,.88,.93,.1,0x9ac7d6,security);
        a(2.84,claimLine+i*.417,1.08,.04,.93,.1,0x9ac7d6,security);
      }
      // The orange bag is the last object in this batch. Keep the tray
      // visible when the passenger collects the bag on the way outside.
      if(side>0)bagStart=security.count/4*6;
      for(const i of [-1,1])a(2.84+i*.31,12.67,.07,.1,.96,.08,dark,security);
      const shell=side>0?0xb95c34:0x24638f;
      a(2.84,claimLine,.81,.57,.96,.275,shell,security);
      a(2.84,claimLine,.82,.58,1.055,.028,dark,security);
      for(let i=-3;i<=3;i++)a(2.84+i*.091,claimLine,.045,.47,1.23,.024,shell,security);
      a(2.84,12.69,.23,.068,1.115,.046,dark,security);
      a(2.66,12.57,.13,.22,1.258,.012,white,security);
    });
    if(side>0)claimTray=parts[parts.length-1];
    // Inspection station with a small monitor and a stack of spare trays.
    a(4.57,9.88,1.25,1.86,.13,.85,navy);
    a(4.57,9.88,1.31,1.92,.98,.085,white);
    a(4.57,10.46,.12,.11,1.06,.52,aluminium);
    a(4.57,10.46,.86,.115,1.32,.56,dark);
    a(4.57,10.524,.78,.03,1.37,.46,0x2b6274,light);
    for(let i=0;i<5;i++)a(4.57,10.548,.52-i*.064,.012,1.45+i*.066,.027,0x8fded2,light);
    for(let i=0;i<4;i++)a(4.58,9.42,1.08,.82,1.08+i*.08,.064,aluminium);
    a(6.4,9.72,2.27,.09,1.17,1.24,0x7398aa,panes);
    for(const x of [5.3,7.5])a(x,9.72,.077,.09,.12,2.34,navy,trim);
  }

  const mesh=security.finish(),g=mesh.geometry,attr=g.attributes.position;
  // Every moving box is above the floor. render.box emits its four top
  // corners, the reversed bottom and four upright sides. All six copies
  // of each X/Z pair move together, including when a scan is reversed.
  const verticesPerBox=6*4,boxStride=verticesPerBox*3,restStride=4*2;
  const xyz=attr.array,rest=new Float32Array(attr.count/verticesPerBox*restStride),{u,v}=stand.t;
  for(let box=0,j=0;box<xyz.length;box+=boxStride)for(let i=box;i<box+12;i+=3) {
    rest[j++]=xyz[i];
    rest[j++]=xyz[i+2];
  }
  const upload={start:0,count:0};
  stand.security=mesh;
  g.computeBoundingSphere();
  g.boundingSphere.radius+=5;
  let last=-1, previousReturn=false, hidden=false;
  stand.moveCheckpoint=(seconds,arrival=false,reclaim=false)=>{
    const progress=unit(seconds/beltSeconds);
    // Pickup changes only the visible index range, never the vertex data.
    if(hidden!==(arrival&&!reclaim)) {
      hidden=arrival&&!reclaim;
      g.setDrawRange(0,hidden?bagStart:Infinity);
    }
    if(last===progress && previousReturn===arrival)return;
    previousReturn=arrival;
    last=progress;
    const door=smooth(unit((seconds-.86)/(scanSeconds-.86))),belt=smooth(progress);
    let start=xyz.length,stop=0;
    for(const part of parts) {
      const {first,end,dx,dz}=part;
      const offset=dx?door:arrival&&part===claimTray?0:belt;
      if(offset===part.offset)continue;
      part.offset=offset;
      start=Math.min(start,first*3);
      stop=end*3;
      const along=dx*offset,across=dz*offset;
      const x=along*u-across*v,z=along*v+across*u;
      for(let box=first*3,j=first/verticesPerBox*restStride;box<stop;box+=boxStride) {
        for(let k=0;k<4;k++) {
          // Each corner joins the outside pair of this face to the middle pair of the preceding face.
          const top=box+3*k,bottom=box+21-3*k;
          const side=box+24+12*k,prev=box+24+12*((k+3)%4);
          xyz[top]=xyz[bottom]=xyz[side]=xyz[side+9]=xyz[prev+3]=xyz[prev+6]=rest[j++]+x;
          xyz[top+2]=xyz[bottom+2]=xyz[side+2]=xyz[side+11]=xyz[prev+5]=xyz[prev+8]=rest[j++]+z;
        }
      }
    }
    if(!stop)return;
    // Three clears ranges after uploading. If the mesh was culled,
    // include any still-pending changes in the same buffer transfer.
    if(attr.updateRanges.length) {
      start=Math.min(start,upload.start);
      stop=Math.max(stop,upload.start+upload.count);
    } else attr.updateRanges.push(upload);
    upload.start=start;
    upload.count=stop-start;
    attr.needsUpdate=true;
  };
}
