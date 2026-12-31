import {frame,source} from './north-kimchaek-kit.js';
import {straw,rice} from './north-songo-cloth.js';

const {cos,sin,PI}=Math;
const colours=[0xffefa3,0xc89440,0xe8ae4d,0xf8cc74,0xd89942];

// The cut end fans out under the binding. Bent grain heads cross
// the silhouette at the other end, also on the load in the cart.
export function sheaf(k,r,h,fine=false){
  const count=fine?10:7,step=2*PI/count;
  const shift=r(),tilt=.079*r(),s=.871+r()*.25;
  const point=(a,v,w)=>[s*cos(a)*w+v*tilt,v*h,s*sin(a)*w];
  const ring=(v,w,n=0)=>Array.from({length:count},(_,j)=>{
    const a=j*step+shift;
    return point(a,v+n*r(),w*(.927+.143*r()));
  });
  let last=ring(0,.163,.041);
  const end=[0,0,0];
  for(let j=0;j<count;j++)k.face(last[j],last[(j+1)%count],end,null,0xac7842);
  for(const [v,w,col,n] of [[.316,.117,0xfdf7ce,0],[.352,.118,0x9d8649,0],
    [.438,.133,0xf5dea7,0],[.833,.202,0xfff6c8,.159]]){
    const row=ring(v,w,n);
    for(let j=0;j<count;j++){
      const l=(j+1)%count;
      k.face(last[l],last[j],row[j],row[l],col,straw,.747+.227*r());
    }
    last=row;
  }
  const top=point(0,.95,0);
  for(let j=0;j<count;j++)
    k.face(last[(j+1)%count],last[j],top,null,0xffebb3,rice);
  const m=fine?18:8;
  for(let j=0;j<m;j++){
    const a=j*2.4+shift,p=.111+r()*.123;
    const v=.914+r()*.258,u=.243+r()*.121;
    const col=colours[j%5];
    const l=point(a-.036,v-.068,p),b=point(a+.032,v-.068,p);
    k.face(point(a-.071,.335,.115),l,b,point(a+.081,.335,.115),col);
    const m=point(a-.034,v-.037,u),n=point(a+.029,v-.037,u);
    if(fine){
      const w=p*.51+u*.49;
      const c=point(a-.029,v,w),d=point(a+.03,v,w);
      k.face(l,c,d,b,col);k.face(c,m,n,d,col);
    }else k.face(l,m,n,b,col);
    if(j%3){
      const d=v-.146-r()*.103;
      const e=point(a-.047,d+.061,u+.045),f=point(a+.027,d+.051,u+.045);
      k.face(m,e,f,n,col);
      k.face(e,point(a-.01,d,u+.054),f,null,col);
    }
  }
}

export function* stooks(k,floor,block){
  const r=source(21782);
  const sets=[[-6.392,-3.692,6],[-2.862,-3.548,7],[-9.377,-6.281,5],
    [-9.994,-6.569,6],[.552,-8.059,5],[.128,-8.9,7]];
  for(const [x,z,n] of sets){
    const h=floor(x,z);
    for(let j=0;j<n;j++){
      const a=j*PI*2/(n-1),d=j===0?0:.328;
      const u=x+cos(a)*d,v=z+sin(a)*d;
      const q=frame(k,[u,floor(u,v)-.027,v],a*180/PI,.091*r(),d*.552);
      sheaf(q,r,.869+.352*r(),z> -4);
      if(j%2===0)yield;
    }
    for(let j=0;j<34;j++){
      const a=2*PI*r(),u=x+.552*cos(a),v=z+.55*sin(a);
      const tilt=a+1.21*r()-.601,len=.157+r()*.345;
      const b=u+cos(tilt)*len,d=v+sin(tilt)*len;
      const pt=(x,z)=>[x,floor(x,z)+.013+.004*r(),z];
      k.face(pt(u,v),pt(u+.017,v-.017),pt(b,d),null,colours[j%5]);
    }
    block(x,h,z,1.019,.991,1.124);
  }
}
