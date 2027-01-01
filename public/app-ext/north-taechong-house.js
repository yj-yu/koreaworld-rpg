import {red,boards,stone,panes,oak,slats} from './north-taechong-paint.js';

const milk=0xfff9ef,ash=0xcdc7bb,rim=0xefe5cb,soffit=0xded3bf,sill=0xb3afa7;
const {hypot}=Math;

// The two pitches meet along the diagonals running to the ends of the
// short gable. Tile courses follow each plane right up to that diagonal.
function roof({face,box},near,remap){
  const L=-6.06,R=6.06,C=2.8,W=-.46,F=1.41,B=-6.41,E=3.98,H=4.95,K=3.34;
  const a=[L,K,B],b=[R,K,B],c=[L,H,-2.5],d=[C,H,-2.5],e=[R,H,-2.5];
  const f=[L,K,F],g=[W,K,F],h=[R,K,F],k=[W,K,E],l=[C,H,E],m=[R,K,E];
  const white=0xfffbf7;
  function slope(A,U,V,D,span,direction,tint){
    const [x,y,w,t]=red;
    const uv=[A,U,V,...(D?[D]:[])].map(([u,v,z])=>{
      const p=direction?direction*(z+2.5):u-L;
      return [x+w*(span+p)/12.12,y+t*(H-v)/(H-K)];
    });
    remap(uv);
    face(A,U,V,D,tint||white,red,.919);
    if(near){
      const under=([x,y,z])=>[x,y-.146,z];
      face(...[V,U,A].map(under),D?under(D):null,soffit);
    }
  }
  slope(b,a,c,e,0,0,0xffefea);
  slope(f,g,d,c,0,0);
  slope(k,l,d,g,6.48,-1);
  slope(h,d,l,m,0,1,0xffede4);
  // Place the painted side outwards on every end of the bargeboards.
  function rake(A,B){
    const below=(p,q)=>[p[0],p[1]-q,p[2]];
    face(below(A,.153),below(B,.153),B,A,milk,null,.87);
    if(!near)return;
    const dx=B[0]-A[0],dz=B[2]-A[2],len=hypot(dx,dz);
    const lip=p=>[p[0]-.023*dz/len,p[1]+.039,p[2]+.023*dx/len];
    const a=lip(A),b=lip(B);
    face(below(a,.076),below(b,.076),b,a,ash);
    face(a,b,B,A,rim);
  }
  for(const [A,Z]of [[b,a],[a,c],[c,f],[f,g],[g,k],[k,l],[l,m],[m,h],[h,e],[e,b]])rake(A,Z);
  // Seams are narrow folded metal, with a pair draining into the valleys.
  function seam(A,B,w,col){
    const dx=B[0]-A[0],dz=B[2]-A[2],h=hypot(dx,dz);
    const side=(p,t)=>[p[0]+t*dz/h,p[1]+.058+(t?0:.079),p[2]-t*dx/h];
    const a=side(A,0),b=side(B,0);
    face(side(A,w),a,b,side(B,w),col);
    face(a,side(A,-w),side(B,-w),b,col);
    if(near)face(side(A,-w),side(A,w),a,null,rim);
  }
  seam(c,e,.143,0xedc3aa);seam(l,d,.12,0xf3dcc3);
  if(near){
    seam(g,d,.084,0xb66a58);seam(h,d,.089,0xa55b49);
  }
  for(const x of [-3.66,3.31]){
    box(x,5,-3.09,.34,1.06,.36,0xf5f1e2);
    if(!near)continue;
    box(x,4.86,-3.09,.479,.12,.49,0xa07e6d);
    box(x,5.44,-3.09,.373,.083,.39,0xc2bcb0);
    box(x,5.56,-3.09,.481,.104,.484,ash);
    box(x,5.615,-3.09,.219,.021,.238,0x554835);
  }
}

// Window boards face local +z. The dark returns are recessed behind
// the top trim so the glazing stays visible with sun shadows disabled.
function windowFrame({box,front},x,y,width,type,near){
  const h=1.453;
  front(x,y,.035,width,h,0xffffff,panes[type],.93);
  if(!near)return;
  for(const k of [-1,1]){
    box(x+k*(width/2+.029),y,.057,.095,h+.15,.169,rim);
    box(x+k*width*.165,y,.062,.049,h,.083,milk);
  }
  box(x,y+h/2+.042,.063,width+.202,.108,.19,milk);
  box(x,y-h/2-.064,.089,width+.269,.127,.242,sill);
  box(x,y+.401,.068,width,.043,.083,milk);
}

export function* dwelling(kit,near,remap){
  const {place,box,face,front}=kit;
  roof(kit,near,remap);
  yield;
  function wall(x,z,angle,w,sashes=[],door=false,wide=false){
    place(x,0,z,angle);
    front(0,.059,0,w,1.034,0xc3c8cf,stone,.74);
    front(0,2.008,0,w,2.894,milk,null,.92);
    // Clapboard surrounds the paired windows. Leave a rendered band at
    // the entry, continuing under the little canopy.
    if(door)front(-1.207,2.041,.012,2.62,2.277,0xfffbf5,boards,.963);
    else front(0,2.06,.012,w-(wide?1.237:.73),2.252,0xfffaf2,boards,.966);
    if(near){
      box(0,.559,.015,w+.054,.095,.14,sill);
      box(0,3.231,.023,w,.055,.142,rim);
      front(0,3.28,.026,w,.243,0xd9cbb8);
    }
    for(const p of sashes)windowFrame(kit,...p,near);
    if(door){
      const dx=.5;
      front(dx,1.677,.045,1.16,2.227,0xfff7f0,oak);
      if(near){
        for(const q of [-1,1])box(dx+q*.618,1.693,.054,.103,2.35,.2,milk);
        box(dx,2.84,.08,1.34,.132,.218,rim);
        box(dx+.424,1.48,.082,.092,.248,.05,0x986828);
        box(dx+.362,1.53,.149,.179,.032,.055,0xf0cd82);
        box(dx,2.331,.082,.366,.045,.059,0x604437);
        box(dx,2.368,.118,.402,.04,.093,0xbb903d);
      }
    }
  }
  function gable(x,z,angle,r){
    place(x,0,z,angle);
    face([-r,3.431,0],[r,3.431,0],[0,4.83,0],null,milk);
    front(0,3.885,.039,.261,.612,milk,slats);
    if(near){
      box(0,4.238,.053,.42,.083,.154,rim);
      box(0,3.542,.083,.391,.075,.209,sill);
      for(const q of [-1,1])box(.16*q,3.898,.049,.047,.681,.105,ash);
    }
  }
  wall(0,-6,180,11.3,[[-3.52,2,1.27,2],[.27,2,1.26,1],[3.62,2,1.49,0]]);
  wall(-5.65,-2.5,90,7,[[-1.14,2.14,1.02,2]]);
  gable(-5.65,-2.5,90,3.5);
  yield;
  wall(5.65,-1.19,-90,9.62,[[-2.52,2,1.24,1],[2.811,2,1.42,0]]);
  gable(5.65,-2.5,-90,3.5);
  wall(-.05,2.31,90,2.62,[[.234,2.06,.823,1]]);
  wall(-2.85,1,0,5.6,[[-1.482,2.016,1.541,0]],true,true);
  wall(2.8,3.62,0,5.7,[[0,2,2.07,2]],false,true);
  gable(2.8,3.62,0,2.85);
  yield;
  place(0,0,0,0);
  const x=-2.35;
  // A shallow landing, three lower treads and one square post.
  box(x,.193,1.812,2.532,.743,1.623,0xaba298,stone);
  box(x-1.097,1.799,2.371,.207,2.495,.228,0xeee7dc);
  box(x,3.057,1.89,2.98,.194,2.134,milk);
  if(near){
    box(x,3.189,1.916,3.137,.091,2.233,0xc38670);
    box(x,3.129,2.987,3.08,.143,.173,milk);
    box(x-1.097,2.814,2.376,.317,.241,.35,rim);
    box(x-1.097,.687,2.376,.318,.249,.351,rim);
  }
  for(let i=0;i<3;i++){
    const h=.421-i*.145;
    box(x,h*.5-.086,2.81+.368*i,2.51,h+.174,.368,0xb6afa3);
    if(near)box(x,h+.008,2.814+.368*i,2.565,.049,.387,0xd1c7b6);
  }
}
