const {sin,cos}=Math;
export const stands=[[-1.224,.264,2.133],[1.145,.522,-2.461]];
export function motion(i,t,fall){
  const f=.5-.5*cos(t),raised=f*f*(3-2*f);
  if(fall){
    const pull=sin(t+.61*i),rock=sin(2*t+i)*.027;
    return {
      y:.682+.116*raised,lean:1.163-.356*raised,
      back:-.142+.038*raised,
      x:.031*pull,up:.088+.238*raised,
      z:.508-.016*raised,turn:.218*pull,bend:.364+rock
    };
  }
  return {
    y:.486+.166*raised,lean:1.427-.299*raised,
    back:-.199+.066*raised,
    x:-.092+.089*raised,up:.064+.318*raised,z:.467+.014*sin(t),
    turn:.05*sin(t),bend:.032
  };
}
