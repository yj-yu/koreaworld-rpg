const {PI,sin,cos,floor,max,min}=Math;
const radius=14.954,first=.436,arc=radius*(PI*.5-first);
const walk=29,turn=2,halt=2,half=walk+turn+halt;
export const stride=1.024,cycle=2*half;
export function route(time){
  const lap=floor(time/half),back=lap%2!==0,t=time-lap*half;
  const progress=max(0,min(1,(t-walk)/turn));
  const a=progress*progress*(3-2*progress);
  const v=min(walk,t),s=(back?walk-v:v)*stride;
  const bend=max(0,(arc-s)/radius);
  const u=s<arc?-radius*sin(bend):s-arc;
  const z=radius*cos(bend);
  const spin=(back?1-a:a)*PI;
  return [u,z,bend-spin,t>=walk&&t<walk+turn,
    t>=walk+turn&&t<half-.061?0:1];
}
export function passing(ms,still){
  const time=still?6.28:ms*.000943+3.33;
  const point=route(time);
  return {time,point,still};
}
