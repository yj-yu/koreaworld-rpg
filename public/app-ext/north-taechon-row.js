// Front centres in street coordinates, then yaw, width, depth,
// threshold, number of upper bays, shop paint and balcony paint.
// Heights and finishes are estimates. Each block has its own slope.
export const row=[
  [-17.68,15.30,-177.13,39.99,13.76,.134,7,0xe3a38a,0x358875],
  [26.08,15.64,-179.38,39.63,14.52,-.279,7,0xc5dacd,0x78ac64],
  [7.17,-23.88,.04,51.36,13.50,.147,9,0xc8dbe1,0x638ca2],
  [-50.18,-23.49,1.64,45.78,14.56,.793,8,0xe0d1a5,0x729457]
];

export const centre={x:-130777.672,z:-260817.257,angle:71.46,y:40};

export function site(i){
  const [u,v,turn,,,y]=row[i],a=centre.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return {x:centre.x+c*u-s*v,y:centre.y+y,z:centre.z+s*u+c*v,angle:centre.angle+turn};
}
