// Low irregularity in the clay, denser in the wheel ruts. This patch
// is also used in the openings between the garden walls.
export const clay=[314,73,92,52];
export function* grit(g,r){
  g.fillStyle='#e3d9cb';g.fillRect(310,70,100,58);
  for(let i=0;i<1000;i++){
    g.fillStyle=['#f4eade','#d2c7b8','#d8cfc2','#e8ded4','#ebe7da'][i%5];
    g.fillRect(311+r()*98,70+r()*58,.4+r()*3,.6+r()*1.4);
    if(i%256===0)yield;
  }
  for(let i=0;i<48;i++){
    g.fillStyle='#b8a895';g.fillRect(312+r()*96,71+r()*55,.7+r()*2,.82);
  }
}

// A small grid for the pressed earth and front steps. Record geometry
// as we draw it so the same diagonals support people on the incline.
export function paving(k,land,paths){
  const cells=new Map();
  const key=(x,z)=>Math.floor(x/5)*1024+Math.floor(z/5);
  function top(a,b,c){
    const [x,y,z]=a,u=b[0]-x,v=b[2]-z,w=c[0]-x,t=c[2]-z,d=u*t-v*w;
    if(Math.abs(d)<.00001)return;
    const read=(l,h)=>{
      const r=((l-x)*t-(h-z)*w)/d,s=((h-z)*u-(l-x)*v)/d;
      if(r>=-1e-6&&s>=-1e-6&&r+s<=1.000001)return y+r*(b[1]-y)+s*(c[1]-y);
    };
    const left=Math.floor(Math.min(x,b[0],c[0])/5),right=Math.floor(Math.max(x,b[0],c[0])/5);
    const lo=Math.floor(Math.min(z,b[2],c[2])/5),hi=Math.floor(Math.max(z,b[2],c[2])/5);
    for(let i=left;i<=right;i++)for(let j=lo;j<=hi;j++){
      const id=i*1024+j;
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(read);
    }
  }
  function patch(a,b,c,d,color,art=clay){
    k.face(a,b,c,d,color,art);
    top(a,b,c);top(a,c,d);
  }
  function read(x,z){
    const group=cells.get(key(x,z));
    if(!group)return;
    let h;
    for(const at of group){
      const value=at(x,z);
      if(value!=null&&(h==null||value>h))h=value;
    }
    return h;
  }
  paths.push(read);
  return {patch,floor:(x,z)=>read(x,z)??land(x,z)};
}
