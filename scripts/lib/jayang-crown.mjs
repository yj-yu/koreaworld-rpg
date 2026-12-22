// Circular landing deck above the stepped head of each T-shaped tower.
// The small square and inner circle are paint. Separate perimeter rings
// leave sky visible between their outer edges from the street.
const bone=0xe3e3df,edge=0x84919a,steel=0x626d75;
export function starCrown(kit,site,base,coll){
  const {circle,sides,uv,roof,rect,face,strip}=kit;
  const {h,landing:[x,z],wing}=site;
  const n=40;
  const ring=r=>circle(x,z,r,n);
  function band(a,b,y,color,bottom=false){
    const A=ring(a),B=ring(b);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const row=[A[i],B[i],B[j],A[j]];
      face((bottom?row.reverse():row).map(([u,v])=>[u,y,v]),color);
    }
  }
  const cylinder=ring(8.75);
  roof(cylinder,h-.78,steel);
  for(const [i,w] of sides(cylinder).entries()){
    const l=w.length;
    w.surface(0,l,base,h-.78,0,i%5===0?bone:uv('vent'));
    if(i%5===0)w.extrusion(.09,l-.09,base,h-.68,-.15,.59,edge,bone);
    w.surface(0,l,h-1.76,h-1.49,.06,uv('liner'));
  }
  coll.push({pts:cylinder,low:base,h:h-.78});
  for(let i=0;i<n;i+=2){
    const a=i*Math.PI*2/n;
    strip([x+8.43*Math.cos(a),z+8.43*Math.sin(a)],[x+13.31*Math.cos(a),z+13.31*Math.sin(a)])
      .extrusion(0,4.88,h-.62,h-.18,-.082,.082,edge);
  }
  const deck=ring(11.49);
  roof(deck,h-.037,wing==='A'?0xb6b6ae:0xc1b1a0);
  band(11.49,.09,h-.64,steel,true);
  for(const [r,width,drop] of [[11.49,.41,.64],[12.34,.16,.36],[13.23,.2,.44]]){
    for(const [i,w] of sides(ring(r)).entries()){
      w.surface(0,w.length,h-drop,h-.03,0,edge);
      w.surface(0,w.length,h-.21,h-.04,.023,i%10===0?uv('obstruction'):bone);
      if(r>12)w.surface(w.length,0,h-drop,h-.03,-width,steel);
    }
    if(r>12)band(r,r-width,h-drop,steel,true);
    band(r,r-width,h-.025,bone);
  }
  coll.push({pts:deck,low:h-.64,h});
  const white=0xf6f4df;
  band(3.74,3.46,h,white);
  for(const sign of [-1,1]){
    const u=x+sign*1.42;
    roof(rect(u-.26,u+.26,z-2.24,z+2.24),h,white);
  }
  roof(rect(x-1.16,x+1.16,z-.24,z+.24),h,white);
  for(const side of sides(rect(x-7.14,x+7.14,z-7.14,z+7.14)))
    side.cap(0,side.length,h,-.23,0,white);
}
