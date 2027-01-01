// Match the existing lane centrelines, taper the two ends which
// continue beyond the houses. Narrow paths lead to the garden plots.
const lanes=[
  [[-4.81,14.19],[-14.81,7.69],[-23.19,-3.31],[-28.41,-19.09],[-36.69,-39.19]],
  [[-0.69,56.09],[-4,34],[-6.31,21.59],[-4.81,14.19],[-4,10.09],[3.59,5.69],
    [17.41,0],[24.31,-7.41],[28.59,-24.5],[46.19,-53],[60.31,-73.59],[77.91,-76.5],[104,-83.69]],
  [[-126.61,87.59],[-97.19,73.81],[-32.91,44.59],[-4,34],[25.41,28.69],[63.69,29.09]],
  [[-21,-49],[6,-56.09],[23.5,-57.81],[35.31,-56.09],[46.19,-53],[78.41,-32.69]]
];
const dust=[0x92924a,0xb1a37a,0xbfa887,0xd0b693,0xddc5a0,0xceb898,
  0xdbc29b,0xd3b792,0xbca688,0xb4a877,0x9a995b];
const offsets=[-5.82,-4.86,-3.04,-2.17,-1.21,-.697,.697,1.21,2.17,3.04,4.86,5.82];

function normals(pts){
  const sides=pts.slice(1).map(([x,z],j)=>{
    const dx=x-pts[j][0],dz=z-pts[j][1],l=Math.hypot(dx,dz);
    return [-dz/l,dx/l];
  });
  return pts.map((_,j)=>{
    if(!j)return sides[0];
    if(j===sides.length)return sides[j-1];
    const [a,b]=sides[j-1],[x,z]=sides[j];
    const d=1+x*a+z*b;
    return [(a+x)/d,(b+z)/d];
  });
}

function end(row,c,s,sign,land,patch){
  const fall=row.map(([x,y,z],j)=>{
    const l=(3.74-Math.abs(offsets[j])*.354)*sign;
    const a=x+s*l,b=z-c*l;
    return [a,land(a,b)+.012,b];
  });
  for(let i=0;i<dust.length;i++){
    if(sign===1)patch(row[i],row[i+1],fall[i+1],fall[i],dust[i]);
    else patch(fall[i],fall[i+1],row[i+1],row[i],dust[i]);
  }
}

export function* tracks(land,patch){
  for(const [line,pts] of lanes.entries()){
    const side=normals(pts);
    let prev,m=0;
    for(let j=1;j<pts.length;j++){
      const [a,b]=pts[j-1],[x,z]=pts[j];
      const [c,s]=side[j-1],[u,v]=side[j];
      const n=Math.ceil(Math.hypot(x-a,z-b)/2.74);
      for(let i=j===1?0:1;i<=n;i++){
        const t=i/n;
        const row=offsets.map((width,l)=>{
          const edge=l===0||l===offsets.length-1;
          const o=width+(edge?.368:.062)*Math.sin(m*1.87+l*2.05);
          const p=a+(x-a)*t+(c+(u-c)*t)*o,q=b+(z-b)*t+(s+(v-s)*t)*o;
          const lift=edge?.013:Math.abs(width)>2.92?.321:.187;
          return [p,land(p,q)+lift+line*.007,q];
        });
        if(!prev&&line!==0)end(row,c,s,-1,land,patch);
        if(j===pts.length-1&&i===n)end(row,u,v,1,land,patch);
        if(prev)for(let l=0;l<dust.length;l++){
          patch(prev[l],prev[l+1],row[l+1],row[l],dust[l]);
        }
        prev=row;
        if(++m%15===0)yield;
      }
    }
  }
}
