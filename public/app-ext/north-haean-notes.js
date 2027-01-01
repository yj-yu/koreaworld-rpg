import { stone, worn } from './north-haean-sheet.js';
import { tube } from './north-haean-tube.js';

// Pair the two lips with a continuous open throat. The hole sits
// above the equator, leaving a heavier chin below the opening.
function shell(g,r){
  // Depth, width, height, lift and tint around a meridian.
  const profile=[
    [.81,.515,.402,.123,0x8f8068],
    [.847,.549,.455,.117,0xfffbec],
    [.804,.642,.548,.105,0xeee7d2],
    [.675,.771,.704,.074,0xefe7d4],
    [.480,.889,.864,.041,0xece5d3],
    [.252,.975,.966,.01,0xf4ead9],
    [0,1,1,0,0xf4ebd9],
    [-.252,.975,.966,.01,0xf4ebd9],
    [-.480,.889,.864,.041,0xece5d3],
    [-.675,.771,.704,.074,0xefe7d4],
    [-.804,.642,.548,.105,0xfffbec],
    [-.847,.549,.455,.117,0x8f8068],
    [-.81,.515,.402,.123,0x6c604e],
    [-.633,.515,.402,.123,0x494131],
    [0,.515,.402,.123,0x544a3c],
    [.633,.515,.402,.123,0x786950]
  ];
  const n=24;
  const rings=profile.map(([z,w,h,y])=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n;
    return [r*w*Math.cos(a),r*(y+h*Math.sin(a)),r*z];
  }));
  for(let j=0;j<rings.length;j++){
    const p=rings[j],q=rings[(j+1)%rings.length];
    const col=profile[j][4];
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      const art=[stone[0]+j*19,stone[1]+(23-i)*4.81,19,4.81];
      g.face(p[i],q[i],q[k],p[k],col,art,i>12 ? .83 : .98);
    }
  }
}

export function notes(g,put,stop){
  // A stepped group of four on the left and a taller paired arch.
  for(const [x,y,z,r,a] of [
    [-4.4,1,.08,.678,96],[-3.09,1.39,0,.82,-9],
    [-1.77,.97,-.06,.708,47],[-.43,.91,.09,.642,-8],
    [2.14,1.53,.04,.891,-13],[3.83,1.14,.04,.708,4]
  ]){
    put(x,0,z,a);
    g.barrel(0,0,[[-.12,.207,0x867d68],[.144,.205,0xb6aa8f],[.21,.176,0xcac0a8],[y,.174]],12);
    put(x,y,z,a);
    shell(g,r);
    stop(x,z,r*.973,y+r);
  }
  put(0,0,0);
  for(let j=0;j<3;j++){
    const w=1.02-.265*j;
    g.box(-2.18-.118*j,1.737+j*.218,-.075,w,.115,.245,0xeee8da,stone,.8);
  }
  g.box(-2.448,1.827,-.085,.156,.895,.189,0xc2b9a5,worn);
  const arc=[[2.14,2.15,.04]];
  for(let j=0;j<=16;j++){
    const t=j*Math.PI/16;
    arc.push([2.985-.845*Math.cos(t),3.334+.845*Math.sin(t),.04]);
  }
  arc.push([3.83,1.666,.04]);
  tube(g,arc,.187,0xf2e7d0,14,worn);
}
