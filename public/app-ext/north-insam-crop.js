// From the road most beds read as one layer of foliage. On the
// open row, model the stalks, five leaflets, umbels and berries.
import {seed} from './north-insam-paint.js';
import {plant,stem,leaf,fruit} from './north-insam-shoot.js';
import {beds} from './north-insam-beds.js';

const {sin,cos,PI}=Math;
function* stems(r){
  for(let i=0;i<21;i++){
    const x=-16.467+i*.463+r()*.066;
    yield [x,-3.156+.113*sin(4*i),.588+.144*r()];
    yield [x+.133,-3.631+.077*sin(3*i),.533+.128*r()];
  }
}
function leaflets(k,x,y,z,a,w){
  for(let j=-2;j<=2;j++){
    const t=a+j*.701,c=cos(t),s=sin(t);
    const l=w*(.98-.147*Math.abs(j));
    const p=(m,d)=>[x+l*(m*c-.291*d*s),y+.052*m+.034*d*cos(a),z+l*(m*s+.291*d*c)];
    k.face(p(0,-1),p(1,-1),p(1,1),p(0,1),j%2?0x80ac43:0xa2bc58,leaf,.816);
  }
}

export function* greens(k,read){
  const r=seed(7162);
  for(const {i,lo,hi,v}of beds()){
    const n=Math.ceil((hi-lo)/2.47);
    for(let j=0;j<n;j++){
      const a=lo+(hi-lo)*j/n,b=lo+(hi-lo)*(j+1)/n;
      for(const d of [-1,1]){
        const point=(x,t)=>{
          const z=v+(.169+.284*t)*d;
          return [x,read(x,z)+.163+t*(.641+.127*r()),z];
        };
        k.face(point(a,0),point(b,0),point(b,1),point(a,1),0x8caf56,plant,.43);
      }
      if(i===18||i===19){
        for(let m=0;m<5;m++){
          const x=a+(m+.38)*(b-a)/5;
          k.front(x,read(x,v)+.555,v+.32,.411,.644,0x84ab45,stem,.629);
        }
      }
    }
    yield;
  }
  for(const [x,z,h]of stems(seed(15634))){
    const y=read(x,z)+.237;
    k.face([x-.009,y,z],[x+.009,y,z],[x+.01,y+h,z],[x,y+h,z],0x647632);
    for(let i=0;i<3;i++){
      const a=2*PI*i/3+x*.713,p=x+.153*cos(a),q=z+.153*sin(a);
      k.face([x,y+h-.249,z],[x+.013,y+h-.249,z],[p,y+h-.177,q],
        [p-.009,y+h-.177,q],0x93a83a);
      leaflets(k,p,y+h-.177,q,a,.175);
    }
    yield;
  }
}

export function* crowns(k,read){
  for(const [x,z,h]of stems(seed(15634))){
    const y=read(x,z)+h+.24;
    k.front(x,y,z,.122,.103,0xffecbb,fruit);
    k.face([x,y-.053,z-.056],[x,y-.054,z+.056],
      [x,y+.053,z+.056],[x,y+.053,z-.056],0xedcaaf,fruit);
    yield;
  }
}

// Keep one set of blades. Only the colour buffer changes on the
// transition to or from autumn. Fruit has its own draw range.
export function foliage(g,first,last){
  const a=g.attributes.color,start=first*3;
  const green=a.array.slice(start,last*3);
  let gold=false;
  return season=>{
    const next=season==='autumn';
    if(gold===next)return;
    gold=next;
    if(gold){
      for(let i=0;i<green.length;i+=3){
        a.array[start+i]=Math.min(250,green[i]*2.21+green[i+1]*.79);
        a.array[start+i+1]=green[i+1]*.782;
        a.array[start+i+2]=green[i+2]*.622;
      }
    }else a.array.set(green,start);
    a.needsUpdate=true;
  };
}
