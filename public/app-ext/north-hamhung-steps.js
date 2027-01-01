import {lane} from './north-hamhung-roll.js';
const {PI,sin,cos,floor,min,max,sqrt,atan2}=Math;
export const offsets=[1.113,-1.14];
export const stride=[.881,.921];

export function walk(i,level){
  const base=offsets[i],step=stride[i],clock=i*.359;
  function target(at,lateral){
    const [x,z,a]=lane(at),s=sin(a),c=cos(a);
    const u=x+base*c+lateral*s,v=z+base*s-lateral*c;
    return [u,v,a];
  }
  return (d,p,body,j,still)=>{
    const {x,z,a,s,c}=p;
    const q=d/step+clock,rock=still?0:.013*cos(q*2*PI);
    const u=x+c*base+s*rock,v=z+s*base-c*rock,h=level(u,v);
    body.position.set(u,h,v);
    body.rotation.y=PI*.5-a;
    let hip=.861-(i?.016:0)+(still?0:.015*sin(2*PI*q)**2);
    for(const e of [-1,1]){
      const shoe=j['shoe'+e];
      const t=q+(e===1?.5:0),phase=t-floor(t);
      const at=d+(.291-phase)*step;
      const f=still?0:max(0,(phase-.582)/.418),k=f*f*(3-2*f);
      const left=target(still?d:at,e*.118),right=target(still?d:at+step,e*.118);
      const sample=n=>left[n]*(1-k)+right[n]*k;
      const X=sample(0),Z=sample(1),dx=X-u,dz=Z-v;
      const lat=dx*s-dz*c,fwd=dx*c+dz*s;
      // Roll over the ball of the front foot. Let the heel take the
      // weight on landing. Both end points follow the jointed slabs.
      const t0=sample(2)+e*.073,tx=cos(t0),tz=sin(t0);
      const toe=level(X+tx*.172,Z+tz*.172);
      const heel=level(X-tx*.086,Z-tz*.086);
      const pitch=.154*sin(2*PI*f)-atan2(toe-heel,.258);
      const roll=atan2(level(X+.062*tz,Z-.062*tx)-level(X-.062*tz,Z+.062*tx),.124);
      const pad=max(level(X,Z),toe+.172*sin(pitch),heel-.086*sin(pitch));
      const y=pad-h+.072+.082*sin(f*PI)**2;
      shoe.position.set(lat,y,fwd);
      shoe.rotation.set(pitch,a-t0,roll,'YXZ');
      hip=min(hip,y+sqrt(max(0,.819**2-(lat-e*.099)**2-fwd*fwd)));
    }
    return hip;
  };
}
