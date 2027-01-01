const {sin,cos,abs,floor}=Math;
export const straw=[443,62,62,56],cloth=[364,62,72,61];

// Parallel bundles tie into three darker courses. A warped grid and
// hand painted diagonal highlights mark the weathered plastic drape.
export function* weave(paint){
  yield* paint(straw,(u,v,g)=>{
    const a=u*38+.366*cos(9*v+u*8);
    const b=v*4+.078*sin(18*u);
    const tie=b-floor(b);
    const seed=sin(81*floor(a)+.12*v);
    const light=24*seed+g+7*sin(a*6.28)+6*cos(17*v)
      +(tie<.13?-29:tie<.221?14:0)-15*v;
    return [189+light,155+light,105+.88*light];
  });
  yield* paint(cloth,(u,v,g)=>{
    const crease=u+v*.543+.072*sin(7*u-5*v);
    const fold=sin(19*crease+1)+.57*sin(33*crease);
    const b=g*.57+22*fold+31*cos(u*4-v)+5*cos(u*61+v);
    return [173+b,184+b,183+b];
  });
}
