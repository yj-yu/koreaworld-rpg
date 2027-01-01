import {floor,trim,white,green,teal,dark,sides} from './north-unhung-palette.js';
import {metal,screen,wall,pane,lit,sign} from './north-unhung-paper.js';
import {rod} from './north-moorings.js';

export function* shed(k,x,z,w,d,h,id,block){
  const y=floor(x),a=w/2,f=d/2,r=h+a*.253;
  k.place(x,y,z,-90);
  k.box(0,(h-1.379)/2,0,w,h+1.379,d,green,wall);
  k.box(0,-.436,0,w+.127,1.627,d+.138,0x79867f);
  k.box(0,h-.196,0,w+.49,.439,d+.426,trim);
  for(const s of sides){
    const u=(a+.445)*s;
    for(const end of sides){
      const p=(v,t)=>[v,t,end*(f+.071)],q=s===end;
      k.face(p(q?0:u,h),p(q?u:0,h),p(0,r),null,green);
      rod(k,[0,r,(f+.494)*end],[u,h,(f+.494)*end],.124,white);
    }
    const b=(f+.412)*s;
    const P=[0,r,b],Q=[u,h,b],R=[u,h,-b],S=[0,r,-b];
    k.face(P,Q,R,S,id?0xa5bdb9:teal,metal);
    k.face([0,r-.154,-b],[u,h-.154,-b],[u,h-.154,b],[0,r-.154,b],0x617d72);
    k.box(u,h-.16,0,.141,.358,d+.91,white);
    if(!id)for(let j=0;j<5;j++){
      const v=-d*.398+j*d*.199;
      rod(k,[u*.213,r+.073-(r-h)*.213,v],[u*.823,r+.073-(r-h)*.823,v],.11,0xc6deda);
    }
    yield;
  }
  k.box(0,r+.027,0,.291,.164,d+1.039,trim);
  const n=Math.floor(d/4.112);
  for(let j=0;j<n;j++){
    const v=d*((j+.5)/n-.5);
    for(const s of sides){
      k.box(a*s,2.94,v,.294,2.008,2.937,white);
      k.place(x+v,y,z-s*a,0);
      k.box(0,2.921,-.207*s,2.548,1.637,.111,0xffffff,(id+j)%5?pane:lit);
      k.place(x,y,z,-90);
    }
    if(j%4===0)yield;
  }
  for(const s of sides){
    if(id&&s>0){
      const g=5.37;
      k.box(0,2.871,f+.167,w+.477,6.353,.431,white);
      k.box(0,2.866,f+.448,w-1.024,5.869,.233,0x4b835a,screen);
      for(const d of sides){
        const a=[0,7.276,f+.866],b=[d*g,6.154,f+.866];
        rod(k,a,b,.147,white);
        k.box(d*g,3.022,f+.872,.279,6.263,.272,white);
        const l=d>0?0:-g,p=d>0?g:0;
        k.face([l,5.868,f+.622],[p,5.868,f+.622],
          [p,p?6.154:7.262,f+.622],[l,l?6.154:7.262,f+.622],0x50976b);
      }
      k.box(0,2.946,f+.741,10.536,6.102,.159,0x68af79,screen);
      if(z<40){
        k.front(0,5.044,f+.846,5.616,1.164,0xffffff,sign);
        k.box(0,6.222,f+.852,.579,.331,.109,0xf1bf7d);
      }
      k.box(0,1.458,f+.918,.048,3.191,.104,0x476d58);
      continue;
    }
    k.box(0,2.737,f*s,w*.64,5.497,.429,white);
    k.box(0,2.664,(f+.231)*s,w*.591,5.193,.118,dark);
    for(const d of sides){
      k.box(d*w*.146,2.673,(f+.328)*s,w*.281,5.078,.127,id?0x46775a:teal,screen);
      k.box(d*.225,1.512,(f+.442)*s,.147,.59,.099,0xb6bd9d);
    }
    k.box(0,5.705,(f+.512)*s,w*.69,.162,1.516,trim);
    k.box(0,5.816,(f+.519)*s,w*.704,.112,1.573,teal);
  }
  block(x,y-1.248,z,d+.755,w+.383,r+1.376);
}
