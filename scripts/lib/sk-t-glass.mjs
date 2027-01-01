// A row is a storey in both UV sets. A raised casement reflects a
// slightly different patch of sky, but the room behind it stays put.
const {min,max,exp,floor,round}=Math;
const shade=(rgb,k)=>rgb.map(q=>max(0,min(255,round(q*k))));
const mix=(a,b,t)=>a.map((q,i)=>round(q+(b[i]-q)*t));
const peak=(d,w)=>exp(-(d*d)/(w*w));
export function noise(x,y){
  let h=Math.imul(x+31,0x7feb352d)^Math.imul(y+43,0x846ca68b);
  h=Math.imul(h^(h>>>16),0x9e3779b1);
  return ((h^(h>>>15))>>>0)/4294967296;
}
export function skWindows(cell){
  const dark=[2,5,9],deep=[18,47,92],sky=[154,208,245],silver=[217,233,247];
  // Each facet spans a complete bay, with two narrow fins at each joint.
  cell('office',0,0,44*9+4,29*11+4,(u,v,i,j)=>{
    const x=i%9,y=j%11,c=floor(i/9),r=28-floor(j/11);
    const k=noise(c,r),g=noise(floor((c+r%3)/4),r+123);
    const pivot=noise(c+51,floor((r+1)/2));
    const a=u+(k-.5)*.009;
    const horizon=a<.17?.71:a<.27?.49:a<.4?.58:a<.73?.76:a<.81?.51:.48;
    const glow=.25*peak(a-.72,.09)+.18*peak(a-.13,.045)+.28*peak(a-.313,.018);
    const tilt=(pivot-.5)*(r>20?.095:r<9?.45:.28);
    let tint=.424+.231*(1-v)+tilt+.095*(k-.5)+glow;
    if(v>horizon)tint=.13+.44*tint+((j%5===1 || i%7===1)?.17:0);
    let day=mix(deep,sky,min(1,tint)),night=[3,10,23];
    if(g>.66 && k>.087)night=shade(g>.91?[246,205,147]:[119,201,241],.66+.29*k);
    if(y===2 && x>1 && x<8)night=shade(night,1.36);
    if(x>4 && y>4 && g<.87)night=shade(night,.54);
    if(k>.83 && y<(k-.83)*42){
      day=mix(day,silver,.21);
      night=shade(night,.33);
    }
    if(y===0 || y===10)return [shade(day,y===0?.64:1.04),dark];
    if(x===0 || x===8)return [x===0?mix(day,silver,.78):shade(day,.82),dark];
    if(pivot<.4 && (x===2 || y===9))day=mix(day,silver,.24);
    if(pivot>.66 && (x===1 || y===9))return [mix(day,deep,.61),dark];
    if(y===8)night=shade(night,.44);
    if(y===9)night=dark;
    return [day,night];
  });
  // The lit end cores form vertical stacks, distinct from the offices.
  cell('stairs',400,0,24,323,(u,v,i,j)=>{
    const y=j%11,k=noise(45,floor(j/11));
    const on=k>.095;
    if(!i || i===19 || !y || y>8)return [[69,95,114],dark];
    const landing=y===7 || y===2;
    const stringer=Math.abs(y-(i>9?i-10:9-i)*.5-2)<.66;
    const day=mix(deep,sky,((landing || stringer)?.21:.41)+.08*k-.09*v);
    if(i===9 || i===10)return [silver,dark];
    const light=on?shade([109,224,241],.49+.49*k):[4,14,18];
    return [day,landing||stringer?shade(light,.16):light];
  });
  cell('foyer',0,324,388,86,(u,v,i,j)=>{
    const c=floor(i/16),x=i%16,y=j%27;
    const ridge=peak(u-.32,.17)+peak(u-.84,.07);
    let day=mix([28,64,83],[184,228,246],.52-.31*v+.28*ridge+.14*noise(c,14));
    let night=mix([91,154,152],[231,183,108],noise(c,31));
    if(x===0 || y===0)return [shade(day,.52),dark];
    if(y===3 || y===5 || y===23)return [shade(day,.82),shade(night,.35)];
    if(x===7 || x===8)return [mix(day,sky,.31),shade(night,.54)];
    if(y===6 && x%5===3)return [silver,[255,241,212]];
    if(y>17 && x>2 && x<12)night=shade(night,.31);
    return [day,shade(night,.68)];
  });
  // A programmable LED band with a warm sweep around the corner.
  cell('led',390,324,32,86,(u,v,i,j)=>{
    const t=min(1,max(0,(u-.38)*2.8+v*.51));
    const glow=mix([252,91,43],[255,219,160],t);
    return [shade(glow,i%3 && j%4?.98:.79),shade(glow,i%3?.96:.8)];
  });
}
