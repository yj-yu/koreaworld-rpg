// Broad arch on the Wonsan road, shorter level roof across the
// bend, and a long flat deck parallel to the two-storey shop.
const courts=[
  [10.411,6.673,4.125,4.069,5.279,11.538,7.214,0x2979a8],
  [7.723,6.251,3.636,3.811,4.936,8.813,6.829,0x4587ab],
  [8.832,5.473,4.219,3.417,4.522,9.803,5.869,0x5486ae]
];
export function spans(i){
  const [width,depth,col,row,height,edge,end,blue]=courts[i];
  return {width,depth,col,row,height,edge,end,blue,arch:i===0,tiled:i===2};
}
