import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';
import {twig,stone} from './north-changgwang-art.js';

const {PI,sin,cos}=Math;
const line=[-132,-114,-97,-83,-66,-52,-38,-23,-9.7,14.7,31,45,62,78,96,111,127,139];
const bark=0x604b42;

function trunk(k,x,y,z,h,t,r){
  const w=.163+.033*r();
  k.barrel(x,z,[[y-.117,w*1.513,0xd9d7cd],[y+.17,w*1.11,0xede8d9],
    [y+1.034,w,0x614c3c],[y+h*.408,w*.773,bark],[y+h*.55,w*.493]],8);
  const sprigs=[];
  for(let j=0;j<6;j++){
    const a=j*2.398+r()*.356,c=cos(a),s=sin(a),d=h*(.429-.028*j);
    const base=[x,y+h*(.344+j*.031),z];
    const elbow=[x+d*.411*c+s*.24,y+h*(.489+.04*j),z+.411*d*s+c*.344];
    const tip=[x+d*c,y+h*(.704+.048*j),z+d*s];
    rod(k,base,elbow,.078-j*.005,bark);rod(k,elbow,tip,.036,0x543d31);
    for(const side of [-1,1]){
      const off=side*(.68+r()*.51);
      const p=[tip[0]-s*off-.469*c,tip[1]+.376*r(),tip[2]+c*off-.469*s];
      rod(k,elbow,p,.024,0x5d4438);
      const b=[p[0]+.409*c-off*.217,p[1]+.576,p[2]+.423*s+off*.134];
      rod(k,p,b,.014,0x584038);
      const e=[p[0]+s*.255+off*.26,p[1]+.441,p[2]+c*.137-off*.511];
      rod(k,p,e,.012,0x645046);
    }
    sprigs.push([tip,h*.239,a]);
  }
  t.push(sprigs);
}

function crown(k,p,w,a){
  const [x,y,z]=p;
  for(let i=0;i<5;i++){
    const d=a+i*PI*.4,c=cos(d),s=sin(d);
    const q=(u,b,v)=>[x+w*(c*u-s*v),y+w*b,z+w*(c*v+s*u)];
    const col=[0xc6c0b3,0xf2efd8,0xc6c5bf,0xd7d3ba,0xf2eed6][i];
    k.face(q(-1,-.238,.42),q(1,-.238,.42),q(.923,.514,.039),
      q(-.923,.514,.039),col,twig,.65);
    k.face(q(-1.21,-.404,-.388),q(1.21,-.404,-.388),q(.831,.435,-.051),
      q(-.831,.435,-.051),col,twig,.82);
    k.face(q(-1.13,-.358,.368),q(1.13,-.358,.368),q(1.124,-.193,-.75),
      q(-1.124,-.193,-.75),col,twig);
  }
}

export function* trees(k,floor,block){
  const r=source(161318),tips=[];
  for(const x of line){
    const z=8.553+r()*.122,y=floor(x,z);
    const h=5.537+r()*1.486;
    k.box(x,y+.026,z,1.231,.038,1.229,0x624c3a,stone);
    for(const a of [-1,1]){
      k.box(x+a*.647,y+.012,z,.127,.169,1.422,0xd0c6b6,stone);
      k.box(x,y+.012,z+a*.647,1.168,.169,.127,0xd0c6b6,stone);
    }
    trunk(k,x,y,z,h,tips,r);
    block(x,y,z,.361,.356,3.35);
    yield;
  }
  const cut=k.count;
  for(const tuft of tips){
    for(const p of tuft)crown(k,...p);
    yield;
  }
  return cut;
}

export function colours(mesh,start,bare){
  const g=mesh.geometry,c=g.attributes.color,source=c.array.slice(start*3);
  let last;
  return k=>{
    if(last===k)return;
    last=k;
    const cold=k==='winter'||k==='bare';
    g.setDrawRange(0,cold?bare:g.index.count);
    if(cold)return;
    const tint=k==='autumn'?[.557,.278,.039]:
      k==='spring'?[.224,.383,.083]:[.078,.246,.059];
    for(let i=0;i<source.length;i++)c.array[start*3+i]=Math.round(source[i]*tint[i%3]);
    c.clearUpdateRanges();c.addUpdateRange(start*3,source.length);c.needsUpdate=true;
  };
}
