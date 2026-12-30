// Summer stands near the Nampho station boulevard. The two shades and
// their colours follow a street photo. Dimensions and contents are estimates.
import {cloth} from './north-nampho-day.js';
import {rod} from './north-moorings.js';

const {PI,cos,sin}=Math;
const canvas=0xebeae1,shadow=0x939db5,trim=0xc3cad2,blue=0x455eae,indigo=0x344c8f;
const pipe=0xd0d0c6,metal=0x808b91,black=0x444c52,cream=0xf1dfbd;
const pole=3.26;
const corners=[[-1.347,1.041],[1.347,1.041],[1.347,-1.041],[-1.347,-1.041]];

// A four-sided tent with valleys between the poles. The skirts hang
// in scallops and the lower panels pull in towards the laces at each end.
export function awning(kit){
  const {face,box}=kit;
  const peak=[0,2.728,0];
  rod(kit,[0,1.96,0],peak,.022,metal);
  box(0,2.746,0,.082,.045,.081,blue);
  corners.forEach(([x,z],j)=>{
    const [a,b]=corners[(j+1)%4],u=x*.968,v=z*.96;
    box(u,.018,v,.157,.036,.135,black);
    rod(kit,[u,.03,v],[u,.934,v],.026,indigo);
    rod(kit,[u,.914,v],[u,2.204,v],.019,blue);
    box(u,1.026,v,.061,.061,.061,trim);
    rod(kit,[u,2.109,v],[0,2.67,0],.016,metal);
    rod(kit,[u,2.071,v],[a*.968,2.071,b*.96],.015,trim);
    const n=j%2?6:8,outer=j%2?blue:canvas,hem=j%2?shadow:blue;
    const point=(t,r=1,f=0)=>{
      const gap=.061*sin(PI*t);
      const y=peak[1]-(.553+gap)*r-.068*sin(PI*r);
      return [(x+(a-x)*t)*r,y-f,(z+(b-z)*t)*r];
    };
    rod(kit,point(0),peak,.006,trim);
    // Vertical folds have a very small phase difference from the hem.
    for(let i=0;i<6*n;i++){
      const t=i/(6*n),e=(i+1)/(6*n);
      const skirt=(q,d=0)=>point(q,1,.091+.069*Math.abs(sin(PI*q*n))-d);
      const mid=q=>point(q,.613,.007*sin(2*n*PI*q+.26));
      const A=mid(t),B=mid(e),L=point(t),R=point(e);
      face(peak,A,B,null,outer,null,.97);
      cloth(kit,A,L,R,B,outer);
      face(L,skirt(t,.017),skirt(e,.017),R,outer,null,.8);
      face(skirt(t,.017),skirt(t),skirt(e),skirt(e,.017),hem);
    }
    if(j===2)return; // Open at the back.
    const screen=(t,k)=>{
      const q=(.988+.007*cos(14*PI*t+k)+.003*sin(21*t));
      return [(x+(a-x)*t)*q,.167+.714*k-.037*sin(PI*t)*(1-.4*k),(z+(b-z)*t)*q];
    };
    for(let i=0;i<3*n;i++){
      const t=i/(3*n),e=(i+1)/(3*n);
      for(const [l,h,c]of [[0,.041,indigo],[.041,.473,blue],[.473,.94,blue],[.94,1,indigo]]){
        face(screen(t,l),screen(e,l),screen(e,h),screen(t,h),c,null,.865);
      }
    }
    for(const k of [.079,.875])rod(kit,screen(0,k),[u,.173+.702*k,v],.009,trim);
  });
}

// Ribs, sliding collar and a folded edge on a second, rounded shade.
export function parasol(kit){
  const {face,box,barrel}=kit;
  const colours=[0xaac6cd,0xe59d8c,0xeabc70,0x638eb1,0xdbc6aa,0x9dbf9f,0xe49083,0xf1cf79];
  const x=pole,z=-.171,h=2.493;
  barrel(x,z,[[0,.302,0x96948a],[.076,.279,metal],[.095,.082,black],[.209,.057,pipe],
    [1.664,.021,metal],[1.801,.045,black],[1.825,.026,pipe],[h+.07,.022]],12);
  box(x,h+.062,z,.083,.04,.083,cream);
  const hoop=(v,r,off=0)=>{
    const t=v*PI*.25-.288;
    return [x+r*1.147*cos(t),h-.114*r-.329*r*r-.043*sin(PI*v)**2*r-off,z-r*1.147*sin(t)];
  };
  for(let j=0;j<8;j++){
    const col=colours[j];
    rod(kit,hoop(j,.049,.025),hoop(j,.523,.018),.007,metal);
    rod(kit,hoop(j,.523,.018),hoop(j,1,.011),.007,metal);
    rod(kit,[x,1.797,z],hoop(j,.526,.022),.008,pipe);
    for(let i=0;i<6;i++){
      const a=j+i/6,b=a+1/6,drop=v=>.092+.041*sin(PI*v)**2;
      face([x,h,z],hoop(a,.32),hoop(b,.32),null,col);
      for(const [lo,hi]of [[.32,.672],[.672,1]])
        face(hoop(a,lo),hoop(a,hi),hoop(b,hi),hoop(b,lo),col,null,.907);
      const edge=(t,n)=>hoop(t,1,drop(t)-n);
      face(hoop(a,1),edge(a,.013),edge(b,.013),hoop(b,1),col,null,.78);
      face(edge(a,.013),edge(a,0),edge(b,0),edge(b,.013),cream);
    }
  }
}
