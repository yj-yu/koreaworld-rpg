import {rod} from './north-moorings.js';

const oak=0x593d2a,sail=0x407457,line=0x9c906d;
export function cover(k){
  rod(k,[.283,.378,0],[.271,3.177,0],.059,oak);
  k.box(.273,3.189,0,.18,.084,.174,0x916b4b);
  k.box(.278,2.903,0,.076,.064,.608,oak);
  for(const dir of [-1,1]){
    rod(k,[.279,2.562,0],[-.61,1.014,dir*1.16],.012,line);
    const q=(i,l)=>{
      const t=i*.125,b=l*.25,crease=(i%2?.03:-.021)*b;
      return [.38+2.825*t,1.349-.391*b+.106*t+crease,
        dir*b*(1.173-t*t*.443)];
    };
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      k.face(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),i%3===1?0x467f63:sail,null,.897);
      if(j===3&&!(i%2)){
        const [x,y,z]=q(i,4);
        rod(k,[x,y,z],[x,y-.14,z+dir*.061],.019,line);
      }
    }
    const a=q(0,0),b=q(0,4);
    k.face(a,b,[b[0],.762,b[2]],[a[0],.762,0],sail);
  }
  for(let i=0;i<2;i++){
    const u=-1.31-.573*i;
    k.barrel(u,-.337,[[.724,.149,0x31555b],[1.038,.186,0x9caaa4],[1.071,.179,0x253735]],9);
  }
  // Spare oars and a mooring line coiled behind the mast.
  for(const d of [-1,1]){
    const x=-1.493+d*.069;
    rod(k,[x-1.634,.782,.287+d*.093],[x+1.19,.793,.529+d*.091],.031,0xbc915d);
    k.box(x-1.619,.793,.287+d*.093,.579,.056,.121,0x956c3d);
  }
  for(let j=0;j<3;j++){
    const y=.769+j*.046;
    const loop=i=>[-.025+.235*Math.cos(i*Math.PI/6),y,.193*Math.sin(i*Math.PI/6)];
    for(let i=0;i<12;i++)rod(k,loop(i),loop(i+1),.021,line);
  }
  k.place(0,0,0,0);
}
