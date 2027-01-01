import {rod} from './north-moorings.js';

const coal=0x262527,brass=0xb7ab8d,chrome=0xb6b6af;
const {PI,cos,sin}=Math;
function lip(q,axle,c){
  for(let j=0;j<14;j++){
    const p=(n,r,z)=>[axle+r*cos(n*PI/14),.511+r*sin(n*PI/14),z];
    q.face(p(j,.572,.019),p(j+1,.572,.019),p(j+1,.572,-.216),p(j,.572,-.216),coal);
    q.face(p(j,.572,.019),p(j+1,.572,.019),p(j+1,.608,.019),p(j,.608,.019),brass);
    const a=p(j,.609,0),b=p(j+1,.609,0);
    q.face(a,b,[b[0],1.139,0],[a[0],1.139,0],c);
  }
}
export function* skirt(q,{axle,paint,band,l,i},f){
  for(const x of [-axle,axle]){
    lip(q,x,paint);
    yield;
  }
  const panel=(a,b)=>{
    q.face([a,.345,-.054],[b,.345,-.054],[b,.511,0],[a,.511,0],chrome);
    q.face([a,.511,0],[b,.511,0],[b,1.139,0],[a,1.139,0],paint,null,.795);
    q.box((a+b)/2,.489,-.013,b-a,.051,.041,band);
  };
  const w=l-.147,r=axle-.609,s=axle+.609;
  panel(-w,-s);panel(-r,r);panel(s,i===0&&f>0?l-1.409:w);
  for(let m=0;m<(i===2?2:3);m++){
    const n=i===2?2:3;
    const x=-r+(m+.5)*2*r/n;
    q.box(x,.795,.004,2*r/n-.051,.537,.018,0x666761);
    q.box(x,.795,.018,2*r/n-.077,.507,.017,paint);
    q.box(x,.949,.034,.175,.066,.024,coal);
    q.box(x,.961,.045,.147,.026,.023,brass);
    yield;
  }
  const z=-(l-1.042)*f;
  q.box(z,.814,.012,1.355,.442,.039,0x454441);
  for(let j=0;j<6;j++)q.box(z,.64+j*.069,.039,1.338,.028,.035,chrome);
  rod(q,[-w,1.194,.011],[i===0&&f>0?l-1.432:w,1.194,.011],.034,band);
}
