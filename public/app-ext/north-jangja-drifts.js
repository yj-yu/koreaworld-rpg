import {at,level,round} from './north-jangja-course.js';

const {sin,cos,PI}=Math;
function ridge(r,n,j){
  const d=j%n,p=at({},r,d*round(r)/n),a=cos(p.yaw),b=sin(p.yaw);
  const w=.164+.037*cos(d*5.39)+.071*sin(d*.613);
  const h=.028+.087*(.63+sin(17.63*d))**2;
  const pt=(u,y)=>[p.x+a*u,y,p.z-b*u];
  const t=.066*sin(d*.717);
  return [pt(-w-.09,.031),pt(t-.041,level+.74*h),
    pt(t+.081,level+h),pt(w+.133,.018)];
}
function heap(k,x,z,n){
  const h=.061+.076*cos(n)**2,w=.068+.087*sin(n*.57)**2;
  const p=i=>[x+w*sin(PI*.4*i),.017,z+1.15*w*cos(PI*.4*i)];
  for(let j=0;j<5;j++){
    k.face(p(j),p(j+1),[x+.042,level+h,z],null,j%2?0xebf1ee:0xd3e0e4);
  }
}

export function* drifts(k){
  const tint=[0xd5e1e3,0xf0f0e8,0xc6d9e0];
  for(const [r,n,s]of [[19.55,193,1],[8.54,127,-1]]){
    let l=ridge(r,n,0);
    for(let i=1;i<=n;i++){
      const row=ridge(r,n,i);
      for(let a=0;a<3;a++){
        k.face(l[a],row[a],row[a+1],l[a+1],tint[a],null,.881+.109*cos(i*3.37));
      }
      l=row;
      if(i%5===3){
        const p=at({},r+.473*s,(i+.619)*round(r+.473*s)/n);
        heap(k,p.x,p.z,i);
      }
      if(i%6===5)yield;
    }
  }
}
