// The number drums are parked at zero. No prices or live sales data.
export const dial=[5,92,172,84];
export const ribs=[185,92,103,84],rust=[296,92,99,84];
const {cos,sin,abs,min,max,hypot,floor}=Math;
export function counters(u,v,grain){
  const y=(v*2)%1,x=u*6.67-.331,q=floor(x);
  const k=58+grain+76*(1-v)+6*sin(u*14);
  const bright=k+12;
  if(y<.14||y>.86||x<0||x>=6)return [k-19,k,bright];
  const a=2*(x-q)-1,b=(y-.5)*3.11;
  const line=abs(hypot(a*1.29,b)-.641)<.145;
  const pale=(v>.5&&q>3)||(v<=.5&&q>4);
  const light=abs(a)>.92?0:15*cos(2*b)+35;
  if(pale===line)return [light*.55,light*.71,light*.73];
  const t=(pale?153:206)+light*(pale?.51:1);
  return [t,t-7,t-26];
}
export function steel(u,v,g){
  const a=u*13-floor(u*13);
  const d=cos(u*4.71+v*.42)*16+g*.51;
  const seam=a<.142?-28:a<.238?12:0;
  const base=191+seam+d-19*v;
  return [base,base+7,base+5];
}
export function paintwork(u,v,g){
  const t=cos(u*6.28),b=188+42*t+g*.87;
  const scale=min(v,1-v);
  const a=max(0,cos(51*u-3*v)*sin(28*v+12*u)+.05*g);
  const heat=(sin(75*u+11*v)+sin(27*u-4*v))*.127;
  const f=scale-.038-.024*heat<.033*a||a+heat>1.179;
  return f?[123+g,74+g,43+g]:[b,b-2,b-13];
}
