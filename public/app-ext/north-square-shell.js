const {sin,cos,PI}=Math;
const shell=[0xfa640b,0xd8181e,0xbe1018],dark=[0xb44112,0x90151b,0x871318];
const glint=[0xff9c43,0xf44546,0xec3539];
export const slope=.612;
export const lid=z=>Math.min(.1338,.105-slope*z);

// Four rounded corners separated by straight sides. The top breaks
// just behind the dial so the handset rests on a flat cradle.
function outline(width,front,rear,y){
  const points=[],radius=.016;
  for(const [a,b,base] of [[1,1,0],[1,-1,1],[-1,-1,2],[-1,1,3]]){
    for(let i=0;i<=3;i++){
      const t=(base-1+i/3)*PI*.5;
      const x=a*(width-radius)+radius*cos(t);
      const z=(b>0?front-radius:rear+radius)-radius*sin(t);
      points.push([x,y(z),z]);
    }
    if(a===b)points.push([a*width,y(-.047),-.047]);
  }
  return points;
}

export function shellAt(k,id){
  const c=shell[id],base=dark[id];
  const levels=[
    [outline(.086,.106,-.109,()=>.004),base],
    [outline(.089,.11,-.113,()=>.01),c],
    [outline(.089,.11,-.113,()=>.029),base],
    [outline(.0884,.1095,-.1125,()=>.031),c],
    [outline(.088,.108,-.111,z=>lid(z)-.007),c],
    [outline(.085,.103,-.106,z=>lid(z)-.0015),glint[id]],
    [outline(.082,.099,-.103,lid),c]
  ];
  for(let n=1;n<levels.length;n++){
    const [p,col]=levels[n-1],[q]=levels[n];
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length;
      k.face(p[i],p[j],q[j],q[i],col,null,n===4 ? .65:.853);
    }
  }
  const roof=levels.at(-1)[0];
  // Split the cap at the change of slope.
  for(const ring of [roof.slice(4,14),[...roof.slice(13),...roof.slice(0,5)]]){
    for(let i=2;i<ring.length;i++)k.face(ring[0],ring[i-1],ring[i],null,c);
  }
  for(const d of [-1,1]){
    k.box(.06*d,.142,-.074,.012,.02,.054,base);
    k.box(.06*d,.153,-.074,.013,.006,.047,c);
  }
  k.box(0,.0045,0,.158,.009,.2,0x45342b);
  k.box(0,.023,.1104,.069,.013,.001,base);
  k.box(0,.023,.111,.055,.008,.001,c);
}

// A shallow arch between two flared bells. Section heights and
// widths are independent so the middle can flatten into a grip.
export function receiver(k,id){
  const half=[
    [.103,.116,.028,.029],[.103,.12,.034,.035],[.103,.124,.036,.036],
    [.103,.129,.036,.036],[.102,.14,.035,.035],[.1,.15,.034,.035],
    [.095,.164,.031,.034],[.087,.177,.025,.032],[.076,.186,.018,.029],
    [.061,.193,.0145,.026],[.039,.198,.014,.0255],[.017,.201,.014,.025]
  ];
  const path=half.map(([x,...q])=>[-x,...q]).concat(half.slice().reverse());
  const c=shell[id],rim=dark[id];
  const sides=12;
  const ring=path.map(([x,y,a,b],j)=>{
    const l=path[Math.max(j-1,0)],r=path[Math.min(j+1,path.length-1)];
    const dx=r[0]-l[0],dy=r[1]-l[1],d=Math.hypot(dx,dy);
    return Array.from({length:sides},(_,i)=>{
      const t=i*2*PI/sides;
      return [x-dy*a*cos(t)/d,y+dx*a*cos(t)/d,-.074+b*sin(t)];
    });
  });
  for(let i=0;i<sides;i++){
    const n=(i+1)%sides;
    for(let j=0;j<ring.length-1;j++){
      const a=ring[j],b=ring[j+1],step=Math.min(j,ring.length-2-j);
      const tint=step===2?rim:i===1?glint[id]:i===5?rim:c;
      k.face(a[i],a[n],b[n],b[i],tint);
    }
    k.face([-.103,.116,-.074],ring[0][n],ring[0][i],null,rim);
    k.face([.103,.116,-.074],ring.at(-1)[i],ring.at(-1)[n],null,rim);
  }
}
