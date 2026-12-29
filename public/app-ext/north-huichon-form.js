// Frame at the front of way 544613471. Four storeys, a recessed
// ground floor and a blue stair. Dimensions and back are estimates.
// See NORTH_PHOTOS.md#huichon.
export const hotel={x:-64828.89,z:-291320.115,y:141.5,angle:-17.31,lat:40.192188283};
export const lobby=5.87,shaft=14.48,shaftWidth=4.29;
export const balcony=6.12,storey=3.34,roof=17.54;
export const level=i=>balcony+storey*i;
export const run=[
  // Left edge, wall depth, width of a bay, room count
  [-19.31,0,3.158,10],
  [19.5,-3.017,3.11,6]
];
export const posts=[lobby-3.57,lobby+3.57];
export const canopy=5.32,deck=1.36;
