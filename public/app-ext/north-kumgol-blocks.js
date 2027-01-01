// u runs uphill along the cross street. The long elevations follow
// the north to south lanes. Lengths omit eaves and staircase hoods.
export const lots=[
  [18,-142,32,4,0],
  [17.8,-80.5,35.4,5,2],
  [18,-30,36.4,4,1],
  [18.1,24,32,4,0],
  [54.4,-137.5,33,5,1],
  [54.4,-78,27,4,3],
  [54.6,-28,32.4,5,0],
  [54.2,28,35,4,4],
  [88.5,-135.1,32,4,3],
  [88,25,29,4,2],
  [124.2,-134.3,21.6,4,2],
  [152.78,-137.24,18.87,4,4],
  [152.9,-90.2,35.8,5,1]
];
export const sides=[-1,1];
export const snow=0xf2f6fa,plaster=0xf2eddd;
const palettes=[
  [0xd88d76,0xf0d4b1,0xa95442,0x976659],
  [0xc6b68e,0xf4e7c9,0x8e4a39,0x8e796a],
  [0xcf9c7b,0xeee2d3,0x914d41,0x96685b],
  [0x96aaa7,0xe1e0ce,0x54636b,0x75777c],
  [0xd09c91,0xf1dfcf,0x884742,0x835753],
];
export function rise([x,z,w,n,style],i,read){
  const top=read(x+6.26,z+w*.5);
  const y=top+.106;
  const low=read(x-6.53,z-w*.5)-.391;
  const [stripe,stucco,tin,brick]=palettes[style];
  return {x,z,w,n,i,style,y,base:low-y,h:n*2.91,stripe,stucco,tin,brick};
}
