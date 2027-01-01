// Reuse the game's real construction data, including its pivot, shell order,
// colour regions, bevel ratios and asymmetry. Smooth only the offline detail.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, ShapeUtils, Vector2 } from 'three';

const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const bezier=(a,b,c,t)=>mix(mix(a,b,t),mix(b,c,t),t);
const ease=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
const sum=rows=>rows.reduce((a,row)=>a.map((n,i)=>n+row[i]/rows.length),rows[0].map(()=>0));
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const powderCoat=new Map([[0x101927,0x303b47],[0x233756,0x395571],[0x557298,0x7b96ae],
  [0x06101e,0x10263b],[0xc4d5df,0xe1ecf0]]);
function corners(a,b,c,r,n) {
  const x=mix(b,a,Math.min(.36,r/Math.max(distance(a,b),1e-6)));
  const y=mix(b,c,Math.min(.36,r/Math.max(distance(b,c),1e-6)));
  return Array.from({length:n+1},(_,i)=>bezier(x,b,y,i/n));
}

export function detailShell(material,draw){
  const xyz=[],colours=[],indices=[];
  const tint=new Color();
  const vertex=p=>{
    xyz.push(...p);
    colours.push(tint.r,tint.g,tint.b);
    return xyz.length/3-1;
  };
  // Keep a separate cap normal. The round lip and the shell share normals.
  const sheet=(colour,rings,up)=>{
    tint.setHex(powderCoat.get(colour)??colour);
    const n=rings[0].length;
    let previous;
    for(const ring of rings){
      const next=ring.map(vertex);
      if(previous) for(let j=0;j<n;j++){
        const k=(j+1)%n;
        indices.push(previous[j],previous[k],next[k],next[k],next[j],previous[j]);
      }
      previous=next;
    }
    for(const last of [false,true]){
      const row=last?rings.at(-1):rings[0];
      const border=(last?row:row.slice().reverse()).map(vertex);
      if(up){
        const centre=vertex(sum(row));
        for(let i=0;i<n;i++) indices.push(centre,border[i],border[(i+1)%n]);
      } else {
        const loop=row.map(([x,y])=>new Vector2(x,y));
        for(const tri of ShapeUtils.triangulateShape(loop,[])){
          const [a,b,c]=tri;
          const map=i=>last?i:n-1-i;
          const face=[border[map(a)],border[map(b)],border[map(c)]];
          indices.push(...(last ? face : face.reverse()));
        }
      }
    }
  };
  function band(colour,rows,n=8){
    const source=rows.map(([y,w,d,z=0,x=0])=>[y,w,d,z,x]);
    const jet=material.transparent;
    const radius=jet ? .0008:material.isMeshBasicMaterial ? .0016:.004;
    const lip=([y,w,d,z,x])=>[y,Math.max(w*.7,w-2*radius),Math.max(d*.7,d-2*radius),z,x];
    const line=[lip(source[0]),...source,lip(source.at(-1))];
    const contour=[line[0]];
    for(let i=1;i<line.length-1;i++)
      contour.push(...corners(line[i-1],line[i],line[i+1],radius*1.75,4));
    contour.push(line.at(-1));
    const steps=n===6?24:n===8?40:56;
    // Preserve the cardinal extremities of the low-poly bands. They start
    // half a segment off-axis. A direct circle with the same radius clips
    // the surrounding plates and exceeds the actor's registration envelope.
    const depth=Math.cos(Math.PI/n), width=n%4===0?depth:1;
    const power=jet?1:colour===0x101927 ? .93:n>=12 ? .94:.82;
    sheet(colour,contour.map(([y,w,d,z,x])=>Array.from({length:steps},(_,j)=>{
      const a=j*2*Math.PI/steps;
      return [x+w*width*ease(Math.sin(a),power),y,z+d*depth*ease(Math.cos(a),power)];
    })),true);
  }
  function plate(colour,z,depth,xy,side=1,bevel=.88){
    const points=[];
    for(let i=0;i<xy.length;i+=2) points.push([xy[i]*side,xy[i+1]]);
    if(ShapeUtils.isClockWise(points.map(([x,y])=>new Vector2(x,y)))) points.reverse();
    const middle=sum(points);
    const radius=Math.min(.009,Math.abs(depth)*.19);
    const outline=points.flatMap((p,i)=>corners(points.at(i-1),p,points[(i+1)%points.length],radius,5));
    const layers=[[0,1],[.07,1],[.2,1-.12*(1-bevel)],[.83,bevel+.27*(1-bevel)],[.964,bevel+.11*(1-bevel)],[1,bevel]];
    const rows=layers.map(([t,k])=>outline.map(p=>[...mix(middle,p,k),z+depth*t]));
    sheet(colour,depth>0?rows:rows.reverse(),false);
  }
  draw(band,plate);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new Float32BufferAttribute(colours,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return new Mesh(g,material);
}
