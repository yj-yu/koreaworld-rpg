import {tile} from './north-unbong-print.js';

// A pair of gables cut into the long slope. Start each course at
// its valley so the roof of the projection never disappears inside.
export const eaves=8.687;
const red=0xffefe5,fascia=0xf1ede2,underside=0x827977;
const rise=2.268,span=5.34,half=13.572,grey=0xaaa8a2;
const top=eaves+rise,width=2.335;
export const bays=[-6.48,5.845];

function cap(k,a,b,w,h,col){
  const x=b[0]-a[0],z=b[2]-a[2],len=Math.hypot(x,z);
  const at=([u,y,v],r,t)=>[u+r*w*z/len,y+h*t,v-r*w*x/len];
  for(const s of [-1,1]){
    if(s<0)k.face(at(a,s,0),at(b,s,0),at(b,0,1),at(a,0,1),col);
    else k.face(at(b,s,0),at(a,s,0),at(a,0,1),at(b,0,1),col);
    const p=s>0?b:a;
    k.face(at(p,-1,0),at(p,0,1),at(p,1,0),null,grey);
  }
}

function gable(k,x,tint,paint){
  const apex=top-.535,edge=eaves+.031;
  const side=(i,t,z,h=0)=>[x+i*width*t,apex-(apex-edge)*t+h,z];
  const crest=apex-.155;
  k.face([x-width,eaves-.239,5.499],[x+width,eaves-.239,5.499],
    [x,crest,5.499],null,paint,null,.896);
  k.face([x-width,eaves-.344,5.499],[x+width,eaves-.344,5.499],
    [x+width,eaves-.225,5.499],[x-width,eaves-.225,5.499],paint);
  // Recessed attic grille and two pale masonry bands.
  k.box(x,crest-.741,5.551,.452,.451,.137,fascia);
  k.front(x,crest-.741,5.625,.339,.34,0x4e4641);
  for(const h of [-.104,0,.104])k.box(x,crest-.741+h,5.638,.321,.03,.041,grey);
  for(const s of [-1,1]){
    const valley=t=>span*(top-apex+(apex-edge)*t)/rise-.111;
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4;
      const A=side(s,a,valley(a)),B=side(s,b,valley(b));
      const C=side(s,b,5.943),D=side(s,a,5.943);
      if(s>0)k.face(D,C,B,A,tint,tile,.962);
      else k.face(A,B,C,D,tint,tile,.968);
      const r=.185;
      k.face(D,C,side(s,b,5.943,-r),side(s,a,5.943,-r),fascia,null,.93);
    }
    const ends=h=>[side(s,1,valley(1),h),side(s,1,5.943,h)];
    k.face(...ends(0),...ends(-.185).reverse(),fascia);
    const soffit=(t,z)=>side(s,t,z,-.184);
    k.face(soffit(0,5.45),soffit(1,5.45),soffit(1,5.942),soffit(0,5.942),underside);
    cap(k,side(s,1,5.919,-.02),side(s,0,5.919,-.02),.086,.053,0xf5e7d3);
  }
  cap(k,[x,apex-.023,1.19],[x,apex-.023,5.969],.094,.099,0xffdbc1);
}

export function* roof(k,tint,paint){
  for(const s of [-1,1]){
    const point=(u,t,h=0)=>[u,top-rise*t+h,s*t*span];
    for(let i=0;i<6;i++){
      const a=half*(i/3-1),b=a+half/3;
      for(const j of [0,1,2]){
        const f=j/3,g=f+1/3;
        const rect=[point(a,g),point(b,g),point(b,f),point(a,f)];
        if(s<0)rect.reverse();
        k.face(...rect,tint??red,tile,.936);
      }
      k.face(point(a,1),point(b,1),point(b,1,-.185),point(a,1,-.185),fascia);
      k.face(point(a,1,-.185),point(a,.868,-.185),point(b,.868,-.185),point(b,1,-.185),underside);
      k.box((a+b)/2,eaves-.191,s*5.293,b-a,.091,.137,grey);
    }
    for(const end of [-half,half]){
      const p=(t,d)=>point(end,t,d);
      k.face(p(0,0),p(1,0),p(1,-.195),p(0,-.195),fascia);
      const v=Math.sign(end)*.61;
      k.face(p(1,-.19),p(0,-.19),point(end-v,0,-.19),point(end-v,1,-.19),underside);
    }
    yield;
  }
  cap(k,[-half,top-.01,0],[half,top-.01,0],.137,.123,0xffdfc8);
  for(const x of bays){gable(k,x,tint,paint);yield;}
  for(const x of [-8.672,-2.553,2.214,11.938]){
    k.box(x,top-.454,-1.926,.53,1.303,.544,0xe8e5d8);
    k.box(x,top+.186,-1.926,.625,.103,.63,grey);
    k.box(x,top+.331,-1.926,.465,.236,.413,0x615759);
    k.box(x,top+.471,-1.926,.667,.089,.618,0xd2cbbc);
  }
}
