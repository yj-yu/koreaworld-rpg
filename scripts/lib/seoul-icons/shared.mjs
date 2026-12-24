// Helpers of the seoul-icons modules.
export const each=(strip,ring,fn)=>ring.forEach((p,i)=>fn(strip(p,ring[(i+1)%ring.length]),i));
export const fix=v=>+v.toFixed(2);
// A far block over a rectangle given clockwise, local metres. low must lie under the ground at every corner.
export function farBlock([a,b,,d],h,color,low=-6) {
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,low,(b[1]+d[1])/2,w,h-low,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
}
