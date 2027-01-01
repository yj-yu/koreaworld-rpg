// The two projecting bays have a different pane pattern and depth
// from the brown door frames in the plaster wings.
export function tower({block,pane},x){
  const edge=0x425660,flash=0x82979e;
  block(x,.01,.667,6.981,10.506,1.35,edge);
  for(let j=0;j<6;j++){
    const h=j*1.718+.114;
    pane(x,h,1.426,6.816,1.573,j<2?0x384853:j%2?0x638292:0x607882);
    for(const s of [-1,1]){
      pane(x+3.558*s,h,.695,1.268,1.573,0x506777,0,-s);
      block(x+s*3.527,h-.065,.676,.078,.075,1.436,flash,true);
    }
    block(x,h-.075,1.491,7.12,.081,.11,flash);
  }
  for(let j=-3;j<=3;j++)block(x+1.163*j,0,1.492,.102,10.48,.136,edge);
  block(x,10.471,.734,7.17,.123,1.711,flash);
}
