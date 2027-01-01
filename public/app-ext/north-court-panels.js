import { lime, stone, bond } from './north-court-paint.js';
import { cover } from './north-court-caps.js';

function inset(g,x,w,side,cream){
  // Octagonal face set back from its painted surround.
  function ring(h,v,z,k){
    return [[-h+k,-v],[h-k,-v],[h,-v+k],[h,v-k],
      [h-k,v],[-h+k,v],[-h,v-k],[-h,-v+k]]
      .map(([a,b])=>[x+side*a,.92+b,side*z]);
  }
  const a=ring(w/2,.51,.133,.108),b=ring(w/2-.049,.461,.152,.096);
  const c=ring(w/2-.071,.438,.139,.089);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    g.face(a[i],a[j],b[j],b[i],0x677675);
    g.face(b[i],b[j],c[j],c[i],i<3?0x9caaa4:0x515858);
  }
  g.face(c[0],c[1],c[4],c[5],cream,lime,.92);
  g.face(c[7],c[0],c[5],c[6],cream,null,.92);
  g.face(c[1],c[2],c[3],c[4],cream,null,.92);
}

function wicket(g,length,near,tint){
  const bays=Math.max(2,Math.round(length/2.62));
  const w=(length-.278)/bays;
  g.box(0,.105,0,length-.052,.562,.256,0xbe7946,stone,.49);
  g.box(0,.4,0,length-.04,.052,.282,0xb06b3b);
  g.box(0,.471,0,length-.111,.092,.158,tint);
  g.box(0,.977,0,length-.111,.129,.166,tint);
  for(let j=0;j<=bays;j++){
    const x=w*(j-bays/2);
    g.box(x,.492,0,.274,1.344,.312,tint,lime,.64);
    g.box(x,1.188,0,.321,.062,.351,tint,stone);
    if(near){
      g.box(x,1.237,0,.239,.047,.275,0xe4e0d0);
      g.box(x,.117,0,.304,.566,.331,0x908778,stone,.56);
      g.box(x,.905,0,.285,.048,.322,0xc3bda8);
    }
    if(!j)continue;
    const n=Math.round((w-.28)/.345),step=(w-.28)/n;
    for(let i=0;i<n;i++){
      const u=x-.14-(i+.5)*step;
      if(!near){
        for(const side of [-1,1])for(const face of [-1,1]){
          const a=u-face*.038,b=u+face*.038,d=side*.5*step,z=face*.049;
          g.face([a,.484,z],[b,.484,z],[b+d,.71,z],[a+d,.71,z],tint);
          g.face([a+d,.71,z],[b+d,.71,z],[b,.94,z],[a,.94,z],tint);
        }
        continue;
      }
      // Open diamonds in white cast panels. The holes go all the way through.
      for(const side of [-1,1])for(const dir of [-1,1]){
        // Each quarter owns its half of a diagonal with no coplanar join
        // over the middle or across the next diamond.
        const h=step/2,v=.235,t=.71;
        const p=(l,k,z)=>[u+side*l,t+dir*k,z];
        const band=z=>[p(0,v,z),p(h,0,z),p(h-.044,0,z),p(0,v-.065,z)];
        const [a,b,c,d]=band(.059),[e,f,k,m]=band(-.059);
        function quad(q,r,s,w){
          if(side*dir<0)g.face(q,r,s,w,tint);
          else g.face(w,s,r,q,tint);
        }
        quad(a,b,c,d);quad(m,k,f,e);
        quad(a,e,f,b);quad(c,k,m,d);
      }
    }
  }
}

// Rough stone footing. Its lower edge extends below even the lowest
// ground sample. The little chamfer runs into the verge on both sides.
function footing(g,length,seed){
  const h=length/2-.008;
  const lip=[0x817d6c,0x847b6e,0x767869,0x817d75][seed%4];
  const n=Math.ceil(length/.59);
  for(const side of [-1,1]){
    const p=(x,y,z)=>[x*side,y,z*side];
    for(let i=0;i<n;i++){
      const a=(2*i/n-1)*h,b=(2*(i+1)/n-1)*h;
      const dark=(seed+7*i)%11===3?0x646858:lip;
      g.face(p(a,-.208,.278),p(b,-.208,.278),p(b,.124,.171),p(a,.124,.171),dark,stone,.32);
      g.face(p(a,.124,.171),p(b,.124,.171),p(b,.149,.118),p(a,.149,.118),dark);
    }
    g.face(p(h,-.208,.278),p(h,-.208,-.278),p(h,.124,-.171),p(h,.124,.171),lip,stone,.32);
    g.face(p(h,.124,.171),p(h,.124,-.171),p(h,.149,-.118),p(h,.149,.118),lip);
  }
}

export function roadside(g,length,style,near,seed){
  const tint=[0xe6e5d7,0xf2eee2,0xe1e2da,0xf1ecdd][seed%4];
  if(near)footing(g,length,seed);
  if(style===3)return wicket(g,length,near,tint);
  const white=style===0;
  const bays=Math.max(2,Math.round((length-.34)/(white?3.9:2.73)));
  const w=(length-.344)/bays;
  const y=white?1.625:1.553;
  const foot=white?0x989d96:0x989286;
  const pier=white?tint:0xd1b5aa;
  g.box(0,.087,0,length-.042,.54,.292,foot,stone,.56);
  g.box(0,.363,0,length-.028,.054,.311,white?0x707c7b:0xd2c7b6);
  if(white)g.box(0,.948,0,length-.154,1.143,.254,0x677373,stone);
  for(let i=0;i<bays;i++){
    const x=(i+.5-bays*.5)*w;
    if(!white){
      g.box(x,.931,0,w-.009,1.102,.26,tint,bond[style-1],.79);
    }else if(near){
      for(const side of [-1,1])inset(g,x,w-.246,side,tint);
    }else{
      g.box(x,.92,0,w-.36,.89,.278,tint);
    }
  }
  g.box(0,y-.056,0,length-.077,.134,.293,tint,white?lime:stone,.72);
  if(near){
    g.box(0,y-.009,0,length,.042,.338,0xaaa89b);
    g.box(0,.323,0,length-.055,.035,.318,foot,null,.66);
  }
  for(let i=0;i<=bays;i++){
    if(i>0&&i<bays&&(!near||!white&&i%3))continue;
    const end=i===0||i===bays,x=(i-bays/2)*w;
    g.box(x,y*.5-.101,0,end ? .344 : .153,y+.171,end ? .34 : .315,pier,
      white?lime:[3,4,38,28],.71);
    if(near&&end)g.box(x,.135,0,.365,.615,.359,foot,stone,.63);
  }
  cover(g,length,y,white,near);
}
