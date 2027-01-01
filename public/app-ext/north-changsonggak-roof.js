// The wings have their ridges at right angles to the central roof.
// Ribs and distant roof panels share the corner rise and drip edge.
export const halls=[
  [-.167,-.151,11.351,10.653,5.289,2.723,6.235,false],
  [17.073,.017,13.187,7.989,5.547,2.679,7.735,true],
  [-17.033,.017,13.187,7.989,5.547,2.679,7.735,true]
];
const {abs}=Math;
export function planes(roof){
  const [u,v,w,d,lip,lift,ridge,turn]=roof;
  const faces=[];
  for(const sign of [1,-1])for(const end of [true,false]){
    function point(t,f,h=0){
      const a=w-(w-ridge)*f,b=d-(d-.236)*f;
      const x=(end?sign:t)*a,z=(end?t:sign)*b;
      const corner=(.474*(1-f)**2+.201*f**3);
      const y=lip+h+lift*f*(.51+.49*f)+corner*(end?1-(1-abs(t)**5)*(1-f):abs(t)**5);
      return turn?[u-z,y,v+x]:[u+x,y,v+z];
    }
    faces.push({point,forward:end?sign<0:sign>0,width:end?d:w,end});
  }
  return faces;
}

export function roof(m,section){
  const cuts=[-1,-.877,-.59,0,.59,.877,1],rise=[0,.36,.723,1];
  for(const {point,forward} of planes(section)){
    const face=(p,c)=>m.face(forward?p:p.reverse(),c);
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],b=cuts[j];
      for(let i=1;i<rise.length;i++){
        const f=rise[i-1],g=rise[i];
        face([point(a,f),point(b,f),point(b,g),point(a,g)],0x708f86);
      }
      face([point(a,.25,-.162),point(b,.25,-.162),point(b,0,-.162),point(a,0,-.162)],0xc3b493);
      face([point(a,0,-.162),point(b,0,-.162),point(b,0),point(a,0)],0x537066);
    }
  }
  const s=planes(section),p=s[1].point,q=s[3].point;
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i];
    m.face([p(a,1),p(b,1),q(b,1),q(a,1)],0x435d54);
  }
}
