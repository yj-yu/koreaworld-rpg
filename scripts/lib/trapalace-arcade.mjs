// SIAPLAN's courtyard view shows continuous red parking floors on each
// side. Fit just the upper part over the gap between each pair of
// parcels, retaining the worker's shop entrances at street level.
const red=0xa16551,tile=0xb97d65,joint=0x654b40,stone=0xd2b494;
const granite=0x726e63,slate=0x525c59;
const fixed=v=>+v.toFixed(3);

export function arcadeLink(kit,coll,far,walls){
  const {strip,roof,face,uv}=kit;
  const x=-24.25,z=21.6,k=Math.SQRT1_2;
  const point=(u,v)=>[fixed(x+(u+v)*k),fixed(z+(v-u)*k)];
  const box=(a,b,c,d)=>[point(a,c),point(b,c),point(b,d),point(a,d)];
  const w=20.36,d=11,low=8.03,top=29.37;
  const outline=box(-w,w,-d,d);
  const add=(pts,y,h)=>coll.push({pts,low:y,h,lift:false});
  add(outline,low,top);
  roof(outline,top,granite);
  face(outline.map(([x,z])=>[x,low,z]),joint);
  far.push([x-w,x+w,z-d,z+d,low,top+.72,red,Math.PI/4]);
  walls.push(-9);

  for(const dir of [-1,1]){
    const edge=d*dir,a=point(w*dir,edge),b=point(-w*dir,edge);
    const {length:l,extrusion:rib,surface}=strip(a,b);
    surface(0,l,low,top,0,uv('shop'));
    // Framed ventilation openings at the car park and slender vertical
    // ribs rising to the open roof terrace.
    for(let j=0;j<=10;j++){
      const s=l*j/10;
      rib(s-.22,s+.22,low,top,-.14,.34,red,tile,joint);
      surface(s-.115,s+.115,low+.38,top-.45,.36,tile);
      if(j===0)continue;
      for(let n=1;n<5;n++){
        const t=low+(top-low)*n/6;
        surface(s-l/10+.23,s-.23,t-.65,t+.52,.07,uv('vent'));
      }
    }
    for(let n=0;n<6;n++){
      const y=low+(top-low)*n/6;
      rib(0,l,y,y+.235,-.1,.249,red,tile,joint);
    }
    rib(0,l,top-.65,top,-.13,.407,red,tile,joint);
    surface(0,l,top-.59,top-.48,.44,uv('liner'));
    rib(0,l,top,top+.72,-.3,.32,red,stone,joint);
    surface(l,0,top,top+.72,-.3,joint);
    add(box(-w,w,edge-.3,edge+.32),top,top+.72);
  }
  // The short ends disappear inside the neighbouring buildings.
  for(const u of [-w,w]){
    const side=strip(point(u,-d),point(u,d));
    side.surface(0,side.length,low,top,0,red);
    side.surface(side.length,0,low,top,0,red);
  }
  const soffit=strip(point(-w,0),point(w,0));
  for(const a of [0,10.18,20.36,30.54]){
    for(const n of [-1,1]){
      const v=n*5.8;
      soffit.cap(a+.54,a+8.55,low-.024,v+.083,v-.083,uv('liner'));
    }
  }
  for(const q of [-1,0,1]){
    const beam=strip(point(10.08*q,-d-.12),point(10.08*q,d+.12));
    beam.extrusion(0,beam.length,low-.27,low+.04,-.22,.22,joint,red);
    beam.surface(beam.length,0,low-.27,low,-.22,slate);
    add(box(10.08*q-.22,10.08*q+.22,-d-.12,d+.12),low-.27,low);
  }
}
