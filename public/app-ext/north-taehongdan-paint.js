import {workshop} from './north-display-kit.js';

// The two triangles of a twisted strip need different normals. Keep
// their diagonal and UVs connected, even on a folded sack or earth bank.
export function fieldKit(T){
  const kit=workshop(T,256,[504,218,0,0]),flat=kit.face;
  const ab=new T.Vector3(),ac=new T.Vector3(),ad=new T.Vector3();
  kit.face=(a,b,c,d,col,art,shade)=>{
    if(d){
      ab.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      ac.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
      ad.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
      ab.cross(ac);ad.crossVectors(ac,ad);
      if(ab.dot(ad)<.994*sqrt(ab.lengthSq()*ad.lengthSq())){
        flat(a,b,c,null,col,art);
        const [u,v,w,h]=art??[504,218,0,0];
        flat(c,d,a,null,col,[u+w,v+h,-w,-h]);
        return;
      }
    }
    flat(a,b,c,d,col,art,shade);
  };
  return kit;
}

// An original 512 x 256 sheet for the potato field. All colours here
// are sRGB. The coordinates are also used on the crests of the rows.
const {PI,sin,cos,abs,min,max,floor,ceil,sqrt,hypot}=Math;
const tau=2*PI;
export const heap=[4,185,126,67],cloth=[142,185,96,67],mud=[4,129,504,46];
export const track=[247,185,234,66];
export function randomSource(seed){
  return ()=>((seed=seed*16807%2147483647)-1)/2147483646;
}

// Shallow impressions in loose soil keep tyres and boots grounded
// at graphics settings that turn off the sun's shadow map.
export function print(kit,ground,x,z,rx,rz,h=.038){
  const at=(p,q)=>{
    const u=x+rx*p,v=z+rz*q;
    return [u,ground(u,v)+h,v];
  };
  kit.face(at(-1,-1),at(-1,1),at(1,1),at(1,-1),0xf9f6f2,[493,229,17,24]);
}

export function* paint(T){
  const data=new Uint8ClampedArray(512*256*4).fill(255);
  const rnd=randomSource(26707);
  function dot(x,y,r,g,b,alpha=255){
    const n=(x+512*(255-y))*4;
    data[n]=r;data[n+1]=g;data[n+2]=b;data[n+3]=alpha;
  }
  // Border pixels under the mipmaps stay close to the root colours.
  for(let y=0;y<256;y++){
    for(let x=0;x<512;x++){
      const grit=(rnd()-.5)*35,u=x/512,v=(y-129)/46;
      if(y<123){
        const d=47+grit+9*cos(18*u-8*v);
        dot(x,y,d-6,d+6,d*.71,y<49+7*sin(33*u)+6*sin(94*u)?0:255);
      }else if(y<180){
        const vein=7*sin(46*u+7*v)+5*sin(163*u+25*v);
        const p=147+grit*1.6+vein+7*cos(u*70-v*4);
        dot(x,y,p,p*.779,p*.57);
      }else if(x<136)dot(x,y,108+grit,82+grit,52+grit);
      else if(x<243){
        const d=208+grit+18*sin(x*.37+cos(y*.12))+9*sin(x*.156-y*.08)
          +((y%3)&&(x%3)?0:-19);
        dot(x,y,d,d*.984,d*.944);
      }else if(x<488){
        const q=(x-247)/234,v=(y-185)/66;
        const line=abs(v-.5),a=(q*8+line*.808+2)%1;
        const p=134+grit-(line<.43&&(a<.37)?49:0)+13*sin(29*v);
        dot(x,y,p,p*.811,p*.615);
      }
    }
    if(!(y%10))yield;
  }
  function oval(x,y,width,height,angle,ink,leaf=false){
    const c=cos(angle),s=sin(angle),r=ceil(max(width,height));
    for(let j=max(0,floor(y)-r);j<=min(255,ceil(y)+r);j++)
      for(let i=floor(x)-r;i<=ceil(x)+r;i++){
        const u=((i-x)*c+(j-y)*s)/width,v=((j-y)*c-(i-x)*s)/height;
        const t=u*u+v*v;
        if(t>1)continue;
        const k=leaf ? .78+.16*abs(v)+.16*(v>0)+.24*(abs(v)<.095)
          :.41+.59*sqrt(1-t)-.197*v;
        dot((i+512)%512,j,ink[0]*k,ink[1]*k,ink[2]*k);
      }
  }
  for(let i=0;i<291;i++){
    const x=rnd()*508,y=127+rnd()*47;
    const a=75+rnd()*72;
    oval(x,y,1+2.23*rnd(),.8+1.247*rnd(),rnd()*PI,[a,a*.84,a*.69]);
  }
  // Several branches share a stem. The paired leaflets get narrower
  // towards the tip. Pale five-lobed flowers rise above the leaf axils.
  for(let i=0;i<224;i++){
    const x=rnd()*510,y=23+84*rnd(),angle=rnd()*tau;
    const gold=rnd(),shade=78+53*rnd()+min(y,123-y)*.49;
    const ink=[shade*(.55+.277*gold),shade,shade*(.356+.116*gold)];
    for(let j=-2;j<=2;j++)for(let side=1;side>=-1;side-=2){
      const t=j*5,s=angle+side*(1.128-.165*j);
      oval(x+t*cos(angle)+cos(s)*5,y+t*sin(angle)+sin(s)*5,
        6.65+rnd()*1.89,3.291+rnd(),s,ink,true);
    }
    if(i%12===0)yield;
  }
  for(let i=0;i<88;i++){
    const a=4+rnd()*506,b=23+rnd()*54;
    if(i%26===0)yield;
    for(let j=0;j<3;j++){
      const x=a+7*rnd(),y=b+7*rnd(),s=tau*rnd();
      for(let l=0;l<5;l++){
        const t=s+l*tau/5;
        oval(x+1.57*cos(t),y+1.57*sin(t),1.783,1.429,t,[318,311,325]);
      }
      oval(x,y,1.249,1.311,0,[252,190,68]);
    }
  }
  // At the scale of the full truck bed, roughly four texels to a tuber.
  // Stagger the runs and carry a few darker patches across the crown.
  for(let j=-1;j<18;j++)for(let i=0;i<31;i++){
    const x=1+4.32*i+3.1*rnd(),y=184+j*3.997+rnd()*2.9;
    if(x<1||x>131||y<183||y>254)continue;
    const bark=173+77*rnd()+13*cos(.112*x+.24*y),r=1.86+rnd();
    oval(x,y,r+.531,r*.839,PI*rnd(),[bark,bark*.823,bark*.579]);
  }
  for(let y=181;y<256;y++)for(let x=492;x<512;x++)dot(x,y,255,255,255);
  for(let y=227;y<256;y++)for(let x=491;x<512;x++){
    const d=hypot((x-501)/8.28,(y-241)/11.89);
    const c=44+89*min(1,d**1.891)+17*rnd();
    dot(x,y,c,c*.78,c*.589,d<.962?255:0);
  }
  const texture=new T.DataTexture(new Uint8Array(data.buffer),512,256);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=texture.needsUpdate=true;
  return texture;
}
