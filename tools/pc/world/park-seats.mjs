// Measured on the base, hi and far GLBs from scripts/lib/park-props/
// furniture.mjs. The slatted seat faces +Z. The granite variant in the
// square has no armrests or back. Keep the original top and heading.
export const benchAsset='models/park-bench-illustrative-front-stretcher-gussets-vc';
export const stoneAsset='models/seoul-park-seat-block-illustrative-tapered-supports';

function supports(xs,zs) {
  return xs.flatMap(x=>zs.map(z=>[x,z]));
}
const wood={
  asset:benchAsset,width:1.8,depth:.464,seat:.467,foot:.004,
  // Backrest envelope and six cast-iron feet including hi footplates.
  probes:[[0,0],...supports([-.9,.9],[-.33207,.232]),
    ...supports([-.67,0,.67],[-.225,.2]),
    ...supports([-.7125,-.6275,-.0425,.0425,.6275,.7125],[-.2525,-.1775,.1525,.2275])]
};
const stone={
  asset:stoneAsset,width:1.6,depth:.435,seat:.462,foot:.014,
  probes:[[0,0],...supports([-.8,.8],[-.2175,.2175]),
    ...supports([-.68,-.54,-.4,.4,.54,.68],[-.19,0,.19])]
};

export function parkSeat(ctx,seat,backed=true) {
  const {tx,tz,heightAt}=ctx,{x,y,z,s,yaw}=seat;
  // Some source parks cross into the next kilometre. Their solid
  // geometry stays with the park, a street instance may not change owner.
  if(Math.floor(x/1000)!==tx || Math.floor(z/1000)!==tz) return;
  const model=backed?wood:stone,w=s[0]/model.width,d=s[2]/model.depth;
  const u=Math.sin(yaw),v=Math.cos(yaw);
  let lo=Infinity,hi=-Infinity;
  for(const [a,b] of model.probes) {
    const h=heightAt(x+v*w*a+u*d*b,z-u*w*a+v*d*b);
    lo=Math.min(lo,h);
    hi=Math.max(hi,h);
  }
  if(!Number.isFinite(lo+hi) || hi-lo>.075) return;
  // Sink even the highest point on the bottom rim by at least 4 mm.
  // Rescale vertically so that the seat top remains at its source Y.
  const top=y+s[1]/2,h=(top-lo+.004)/(model.seat-model.foot);
  if(h<.91 || h>1.22) return;
  const base=top-model.seat*h;
  return {asset:model.asset,location:[(tz*1000-z)*100,(x-tx*1000)*100,base*100],
    yaw:-yaw*180/Math.PI,scale:[d,w,h]};
}
