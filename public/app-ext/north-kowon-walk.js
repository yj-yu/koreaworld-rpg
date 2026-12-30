import {slab,stone} from './north-kowon-paint.js';

// A shallow rise towards the curb joins the existing raised paving
// that runs along the road. The tree grates follow this same slope.
export function height(v){
  return .082+.177*Math.max(0,Math.min(1,(v+9.576)/1.912));
}

export function* walk(k,read){
  k.place(0,0,0,0);
  const u=-91.44,b=-18.087,v=-6.686,count=101,l=2.133;
  // Only the two end slabs abut the unpaved cross paths. The
  // shoulder runs at a slight angle across the width of the block.
  const shoulder=x=>x<0?-6.90032-.00329*(x-u):-7.57212-.00309*(x-u-count*l);
  const deck=(x,z)=>{
    const edge=Math.min(x-u,u+count*l-x);
    let rise=height(z);
    if(edge<l&&z> -9.576){
      const outer=z<shoulder(x)?.133:.26;
      rise+=(outer-rise)*Math.min(1,Math.max(0,1-edge/l));
    }
    return read(x,z)+rise-.008;
  };
  const pt=(x,z,y=0)=>[x,deck(x,z)+y,z];
  // The joint lines are narrow enough for tyres and the entrances
  // have their own steps. The curb stops short of the carriageway.
  for(let i=0;i<count;i++){
    const a=u+i*l,f=a+l;
    const rows=[b,b+2.1,b+4.2,b+6.3,-9.576,-7.664];
    if(!i||i===count-1){
      const end=shoulder(i?f:a);
      rows.push(end-.021,end+.017);
    }
    rows.push(v);
    for(let j=0;j<rows.length-1;j++){
      const z=rows[j],t=rows[j+1];
      const shade=[0xc1b9af,0xc7c2b5,0xc5bdae,0xb8b7ae,0xc7beb3][(j+j*i+13*i)%5];
      k.face(pt(a,t,.008),pt(f,t,.008),
        pt(f,z,.008),pt(a,z,.008),shade,slab);
    }
    k.face(pt(a,v,-.139),pt(f,v,-.139),pt(f,v,.008),pt(a,v,.008),0x978d7c,stone);
    if(!i||i===count-1){
      const x=i?f:a;
      k.face(pt(x,b,-.123),pt(x,v,-.123),pt(x,v),pt(x,b),0x867c68);
    }
    if(i%6===0)yield;
  }
  return (x,z)=>x>=u&&x<=u+count*l&&z>=b&&z<=v?deck(x,z)+.008:undefined;
}
