// One local print sheet. Mip levels carry the stubble and uncut
// edges beyond walking distance without thousands of small stalks.
const {abs,min,max,sin,cos,PI,round,floor,exp}=Math;
const width=512,height=240;
export const thatch=[4,4,124,142],stand=[136,4,122,142];
export const straw=[4,154,124,82],stubble=[136,154,122,82];
export const paddy=[266,4,142,111],flow=[266,123,142,34];
export const sod=[266,165,142,71],track=[416,4,92,185];
export const weeds=[416,197,78,39],blank=[504,211,0,0];
export function seeds(id){
  return ()=>((id=(Math.imul(1664525,id)+1013904223)>>>0)/4294967296);
}

export function* paper(T){
  const pixels=new Uint8Array(width*height*4).fill(255);
  const random=seeds(446);
  const byte=x=>min(255,max(0,x));
  function fill([x,y,w,h],mix){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const u=max(.5,min(w-.5,i+.5))/w,v=max(.5,min(h-.5,j+.5))/h;
      const k=((height-y-j-1)*width+x+i)*4;
      const [r,g,b,a=255]=mix(u,v,random()-.5);
      pixels[k]=byte(r);pixels[k+1]=byte(g);
      pixels[k+2]=byte(b);pixels[k+3]=a;
    }
  }
  // Ink strokes in pixel space. The vertical tufts have transparent
  // backs and the same mask from one season to another.
  function ink([x,y,w,h],a,b,c,d,tone,radius=1){
    const n=max(1,round(1.4*max(abs(c-a),abs(d-b)))),r=radius*radius;
    for(let i=0;i<=n;i++){
      const u=a+(c-a)*i/n,v=b+(d-b)*i/n;
      for(let j=max(0,floor(v-radius));j<=min(h-1,v+radius);j++)
        for(let t=max(0,floor(u-radius));t<=min(w-1,u+radius);t++){
          if((t-u)**2+(j-v)**2>r)continue;
          const k=((height-y-j-1)*width+x+t)*4;
          pixels[k]=pixels[k+1]=pixels[k+2]=byte(tone);
          pixels[k+3]=255;
        }
    }
  }
  fill(thatch,(u,v,g)=>{
    const w=u+.011*sin(17*v+u*18);
    const d=173+26*sin(151*w)+19*cos(319*w)+17*cos(251*w)+36*g-37*v;
    return [d+21,d+14,d];
  });
  fill(straw,(u,v,g)=>{
    const d=166+29*sin(212*v+1.198*sin(7*u))+22*cos(101*v+2*u)+61*g;
    return [d+19,d+12,d];
  });
  for(let i=0;i<181;i++){
    const u=122*random(),v=123*random(),x=114*random(),y=85*random();
    ink(thatch,u,v,u+6*random()-3,v+8+76*random(),97+155*random(),.765);
    ink(straw,x,y,x+78*random(),y+6*random()-3,115+138*random(),.7);
  }
  yield;
  fill(stand,()=>[184,184,184,0]);
  fill(stubble,()=>[160,160,160,0]);
  for(let n=0;n<8;n++){
    const base=7+n*15;
    for(let i=0;i<21;i++){
      let x=base+6*random()-3,y=142;
      const h=48+random()*84,lean=52*random()-26,c=109+136*random();
      for(let m=1;m<=5;m++){
        const u=m/5,a=base+lean*u*u,b=142-h*u;
        ink(stand,x,y,a,b,c*(.665+.384*u),2.28-1.33*u);
        x=a;y=b;
      }
      if(i%3===0){
        const y=18+44*random(),u=base+6*random()-3;
        ink(stubble,u,82,u+19*random()-9,y,117+119*random(),.96);
      }
    }
    for(let i=0;i<3;i++){
      const side=(i%2===0?1:-1)*(n%2?1:-1),len=18+random()*25;
      const h=10+random()*28;
      ink(stand,base,91,base+side*4,h,192,1.1);
      for(let m=0;m<20;m++){
        const t=m/20,x=base+side*(4+t*len*.4),y=h-6*sin(t*PI)+t*t*24;
        ink(stand,x-.7,y,x+1.8*side,y+2.6,191+62*random(),1.3);
      }
    }
    if(n%2)yield;
  }
  fill(weeds,()=>[115,115,115,0]);
  for(const [x,h] of [[5,14],[24,29],[32,33],[53,12],[64,23],[67,29]]){
    for(let i=0;i<11;i++){
      const u=x+random()*5-2,v=h*(.33+.73*random()),d=25*random()-12;
      ink(weeds,u,39,u+d*.33,39-v*.58,124+93*random(),1.1);
      ink(weeds,u+d*.33,39-v*.58,u+d,39-v,148+107*random(),.82);
    }
  }
  fill(paddy,(u,v,g)=>{
    const d=179+24*sin(PI*14*u+.31*sin(PI*8*v))+11*sin(PI*28*u)+39*g+13*sin(44*v);
    return [d,d,d];
  });
  fill(sod,(u,v,g)=>{
    const d=167+13*cos(41*u+9*v)+7*cos(64*v)+59*g;
    return [d,d,d];
  });
  yield;
  fill(flow,(u,v,g)=>{
    const t=cos(81*v+2*sin(14*u));
    const d=131+8*t+15*g+(t>.86&&g>.07?57:0)+52*sin(PI*v);
    return [d-9,d+4,d+9];
  });
  fill(track,(u,v,g)=>{
    const w=abs(2*u-1)+.018*sin(2*PI*v);
    const rut=exp(-((w-.493)**2)/.013),edge=w>.864||w<.086;
    const dirt=166+32*rut+6*sin(107*w)+47*g-9*cos(19*v+w*31);
    const grass=edge?(w<.086?.35:.55)*(g+.6):0;
    return [dirt+11-grass*82,dirt-8-grass*29,dirt-34-grass*83];
  });
  yield;
  const map=new T.DataTexture(pixels,width,height);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
