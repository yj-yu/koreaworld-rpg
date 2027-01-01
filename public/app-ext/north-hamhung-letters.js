// Four hand-drawn characters read 생선국집. Each pass widens
// at the shoulder of a stroke and thins at the trailing end.
export const board=[4,4,259,63];
const brush=[
  [[3.6,1.4,3,3.4,1.7,5,.6,5.54],[3.1,3,5.18,5.25],
   [6.7,1,6.7,6.13],[6.7,3.6,9.4,3.51],[9.6,.77,9.6,6.51]],
  [[4,1.2,3.7,3.1,2.79,4.48,.61,6],[3.8,3.03,6.24,5.78],
   [6,3.36,9.16,3.21],[9.16,.87,9.16,7.91],[3,7.78,3.14,10.6,10,10.41]],
  [[1.5,1.29,8.55,1.07,8.33,3.6],[.18,5.3,10.43,5],
   [5.62,5.34,5.64,7.44],[1.66,7.85,8.63,7.7,8.52,11.08]],
  [[1,1.8,6.78,1.53],[4.26,1.9,3.44,3.55,.66,5.55],[3.92,3.24,6.34,5.32],
   [9,.81,9,5.81],[2.42,7.18,2.4,10.8,8.87,10.68,9,7.16],[2.7,8.87,8.84,8.6]],
];
const {floor,max,min,hypot,sin,abs}=Math;

export function lettering(u,v,grain){
  const n=u*4.27-.135,j=floor(n),y=14*v-1;
  let d=99;
  for(let i=max(j-1,0);i<=min(j+1,3);i++){
    const x=(n-i)*14-1.72+(y-6)*.378;
    if(i===0)d=min(d,abs(hypot((x-6.07)*.797,y-9.39)-1.654)-.631);
    for(const p of brush[i]){
      for(let a=2;a<p.length;a+=2){
        const dx=x-p[a-2],dy=y-p[a-1],b=p[a]-p[a-2],c=p[a+1]-p[a-1];
        const t=min(1,max(0,(b*dx+c*dy)/(b*b+c*c)));
        d=min(d,hypot(dx-b*t,dy-c*t)-.649-.095*sin(5*t)+.08*t);
      }
    }
  }
  const g=grain*.626+v*12;
  if(d<0)return [156+g,33+g,29+g];
  if(d<.392)return [242+g,234+g,214+g];
  return [76+g,63+g,51+g];
}
