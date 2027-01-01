import {tint} from './model-kit.mjs';

// The rods use half widths. The rings of a turned section share their
// rims, so only the last one needs a lid.
export function metal(m,base,scale=1) {
  const pt=([x,y,z])=>[x*scale,base+y*scale,z*scale];
  return {
    rod(a,b,r,color){ m.beam(pt(a),pt(b),r*scale*2,color); },
    box(x,y,z,w,h,d,color){
      m.box(x*scale,z*scale,w*scale,d*scale,base+(y-h/2)*scale,base+(y+h/2)*scale,color);
    },
    face(a,b,c,d,color,shade=1){
      const paint=shade===1?color:tint(color,.5+shade*.5);
      if(d)m.face(pt(a),pt(b),pt(c),pt(d),paint);
      else m.tri(pt(a),pt(b),pt(c),paint);
    },
    barrel(x,z,sections,count=10){
      for(let i=1;i<sections.length;i++){
        const [h,r,color]=sections[i-1],[top,t]=sections[i];
        const radius=r*scale,end=t*scale;
        m.ring(x*scale,z*scale,radius,radius,base+h*scale,end,end,base+top*scale,
          color,count,i===sections.length-1?color:null);
      }
    }
  };
}

// Axles run across the wheel. The positive end faces the river.
const tau=Math.PI*2;
export const lacquer=0x3b827b,iron=0x465061,primer=0xa2624f;
export const shell=0xe6ceb0,cream=0xece2cb,blue=0x425d7c;

export function spindle(k,x,y,profile,n=10){
  const last=profile.length-1;
  const pt=(j,i)=>{
    const [z,r]=profile[j],a=tau*i/n;
    return [x+r*Math.cos(a),y+r*Math.sin(a),z];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<last;j++){
      k.face(pt(j,i),pt(j,i+1),pt(j+1,i+1),pt(j+1,i),profile[j][2],.896);
    }
    k.face([x,y,profile[0][0]],pt(0,i+1),pt(0,i),null,profile[0][2]);
    k.face([x,y,profile[last][0]],pt(last,i),pt(last,i+1),null,profile[last-1][2]);
  }
}

const fence=0x487b93;
function rail(k,a,b,i,sill,upper){
  const at=(t,h)=>[a[0]+t*(b[0]-a[0]),h,a[1]+t*(b[1]-a[1])];
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/.214);
  const paint=i%11===6?primer:fence;
  const [x,z]=a;
  k.rod(at(0,sill),at(0,upper+.026),.041,paint);
  k.box(x,upper+.064,z,.107,.057,.107,i%11===6?primer:cream);
  for(const h of [sill+.118,upper]){
    k.rod(at(0,h),at(1,h),.024,fence);
  }
  for(let j=1;j<n;j++){
    k.rod(at(j/n,sill+.118),at(j/n,upper),.013,(j+i)%6===0?primer:paint);
  }
}

export function enclosure(k,r,plinth){
  const n=24;
  const at=(i,y,d)=>[Math.cos(i*Math.PI*2/n)*d,y,Math.sin(i*Math.PI*2/n)*d];
  for(let i=0;i<n;i++){
    const a=at(i,0,r),b=at(i+1,0,r);
    const col=plinth?0xc6bca6:0x77a798;
    k.face([0,0,0],b,a,null,i%7===0?0xaea795:0xbab3a2,.886);
    k.face(a,b,at(i+1,-1.771,r),at(i,-1.771,r),col,.911);
    if(plinth){
      const P=at(i,-.641,r+.013),Q=at(i+1,-.641,r+.013);
      k.face(P,Q,at(i+1,-.821,r+.013),at(i,-.821,r+.013),0x825850);
      rail(k,[a[0],a[2]],[b[0],b[2]],i,0,.787);
    }else{
      for(const h of [.198,.347])k.rod(at(i,h,r),at(i+1,h,r),.023,blue);
      k.rod(at(i,0,r),at(i,.411,r),.043,iron);
    }
  }
}

export function yard(k){
  k.box(0,-.591,0,21.92,1.182,9.03,0xb1a894);
  for(const d of [-1,1]){
    const z=4.469*d;
    for(let j=-5;j<5;j++){
      rail(k,[j*2.183*d,z],[(j+1)*2.183*d,z],j+5,0,1.045);
    }
    for(let j=-2;j<2;j++){
      rail(k,[10.915*d,-2.2345*d*j],[10.915*d,-2.2345*d*(j+1)],j+2,0,1.045);
    }
    const u=2.183*d;
    k.rod([0,.918,z+d*.052],[u,.171,z+d*.052],.026,blue);
    k.box(.074*d,.82,z+d*.108,.17,.146,.08,iron);
    k.box(.074*d,.881,z+d*.108,.044,.083,.098,cream);
  }
}
