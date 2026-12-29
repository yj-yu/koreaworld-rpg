// Let adjacent tufts share the colour of a corner. Keep the
// silhouette, faceted normals, the joints and fine detail of the face.
// No two parts share dye, even where they meet in the binding pose.
export function* dye(geometry,parts,count){
  const {color,position}=geometry.attributes;
  const p=position.array,c=color.array,n=position.count;
  const corners=new Map(),tint=new Float32Array(4*n);
  const ids=new Uint16Array(n);
  for(let j=0;j<count;j++){
    const lo=parts[j][2],end=parts[j+1]?.[2]??n;
    corners.clear();
    for(let i=lo;i<end;i++){
      const u=i*3;
      // All the joints of a sheep are modelled within a metre of
      // their pivots. Use three signed 16 bit coordinates for a key.
      const key=(Math.round(p[u]*32767)*65536+Math.round(p[u+1]*32767))*65536+
        Math.round(p[u+2]*32767);
      const tag=corners.get(key);
      const a=tag??i;
      if(tag===undefined)corners.set(key,a);
      ids[i]=a;
      for(let d=0;d<3;d++)tint[a*4+d]+=c[u+d];
      tint[a*4+3]++;
    }
    for(let i=lo;i<end;i++){
      const a=ids[i]*4;
      for(let d=0;d<3;d++)c[i*3+d]=Math.round(tint[a+d]/tint[a+3]);
    }
    if(!(j%5))yield;
  }
}
