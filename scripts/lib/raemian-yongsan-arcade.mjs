// A four-storey shared base in the footprint of way 1246006747.
// Keep the street entrances on the original shop parcels and return
// the stone screen behind the station stair at the southeastern edge.
const stone=0xc1b9a7,white=0xded9ce,shade=0x918879,steel=0x4a6269;
const {ceil,round}=Math;

function arcade(k,w,low,y){
  const {length:l,surface,extrusion:rib}=w;
  const panels=Math.max(2,round(l/1.48)),width=l/panels;
  const units=ceil(panels/34);
  for(let j=0;j<units;j++){
    const first=j*34,count=Math.min(panels-first,34);
    surface(first*width,(first+count)*width,low,y-.21,0,k.uv('arcade',0,count/34));
  }
  rib(0,l,low-.22,low+.19,-.14,.29,shade,white,steel);
  rib(0,l,y-.37,y+.087,-.18,.23,white);
  if(l>6.4){
    for(let u=0;u<panels;u+=6)rib(width*u-.081,width*u+.081,low+.18,y-.27,-.04,.21,stone,white);
    k.detail(()=>{
      for(let j=1;j<6;j++){
        const a=low+(y-.21-low)*j/6;
        w.cap(0,l,a+.06,-.03,.16,white);
        surface(0,l,a-.094,a+.06,.16,stone);
        w.cap(0,l,a-.094,.16,-.03,shade);
      }
    });
  }
}

function pier(k,x,z,low){
  const foot=k.grade(x,z)-.48;
  const plan=[x-.63,x+.63,z-.63,z+.63];
  for(const w of k.box(plan,foot,low,stone)){
    w.surface(.22,1.04,foot+.37,low-.43,.028,steel);
    w.surface(.552,.69,foot+1.21,low-.96,.055,k.uv('light'));
  }
  k.proxy(plan,foot,low,stone,0);
}

// A person under the common podium sees its underside at close range.
// Sweep between the exact corners so that the panels return around the
// transit stair. Both meshes use the same Z origin across the passage.
function ceiling(k,pts,y){
  const xs=[...new Set(pts.map(p=>p[0]))].sort((a,b)=>a-b);
  const [[u0,v0],,[u1,v1]]=k.uv('ceiling',0,1,0,1);
  for(let i=1;i<xs.length;i++){
    const l=xs[i-1],r=xs[i],mid=(l+r)/2;
    const cut=[];
    for(const [j,[x,z]] of pts.entries()){
      const [a,b]=pts[(j+1)%pts.length];
      if((x<mid)!==(a<mid))cut.push(t=>z+(b-z)*(t-x)/(a-x));
    }
    if(cut.length!==2)throw new Error('Check the arcade span at '+mid);
    cut.sort((a,b)=>a(mid)-b(mid));
    const [back,front]=cut,n=Math.ceil((r-l)/1.64);
    for(let j=0;j<n;j++){
      const a=l+(r-l)*j/n,b=l+(r-l)*(j+1)/n;
      const row=[[a,back(a),u0],[b,back(b),u1]];
      if(front(b)-back(b)>.01)row.push([b,front(b),u1]);
      if(front(a)-back(a)>.01)row.push([a,front(a),u0]);
      k.face(row.map(([x,z])=>[x,y,z]),row.map(([,z,u])=>[u,v0+(z+33)*(v1-v0)/64.8]));
      if(j%3!==1)continue;
      const m=(a+b)/2,x=m-.11,X=m+.11;
      const L=Math.max(back(x),back(X))+.53,R=Math.min(front(x),front(X))-.53;
      if(R-L>2)k.detail(()=>{
        k.block(x,X,L,R,y-.13,y,0x576164);
        k.face(k.rect(x,X,L,R).map(([u,v])=>[u,y-.13,v]),0x495556);
        const h=y-.144;
        for(let z=-30.3;z<R-.9;z+=5.4){
          if(z<L+.9)continue;
          k.face([[m-.082,h,z-.81],[m+.082,h,z-.81],[m+.082,h,z+.81],[m-.082,h,z+.81]],
            k.uv('light',.1,.9,.26,.74));
        }
      });
    }
  }
}

export function platform(k,low){
  const {wing,base:y}=k.site;
  const a=wing==='A',seam=49.61-(a?0:Math.hypot(49,66));
  const pts=a?[
    [-39,-31.3],[36,-33],[seam,-30],[seam,18.4],[38,19.2],
    [31,21.7],[19,28.8],[11,31.4],[-32.1,31.4],[-38.34,24.8],
  ]:[
    [seam,-30],[-18,-29.2],[37.1,-27.86],[36.4,30.88],[21.8,30.88],
    [18.9,18.9],[7.8,18.9],[5.78,31.4],[-14.2,31.4],
    [-19.71,23.75],[-25,20.19],[seam,18.4],
  ];
  k.volume(pts,low,y);
  ceiling(k,pts,low);
  k.roof(pts,y,0xaaa99d);
  const sides=k.sides(pts);
  for(let i=0;i<sides.length;i++){
    if(i===(a?2:sides.length-1))continue;
    const w=sides[i];
    arcade(k,w,low,y);
    k.edge(w,0,w.length,y,.58);
  }
  // The span belongs to both meshes but only one column run. No solid
  // collision box across the street or over the entrance to the subway.
  const supports=a?[
    [-35,-27],[-4,-26],[21,-24],[43,-25],[-34,23],[-26,28],[27,21],[43,15],
  ]:[
    [-27,-23],[9,-24],[33,-20],[-24,17],[34,24],[24,21],
  ];
  for(const [x,z] of supports)pier(k,x,z,low);
  if(a){
    k.proxy([-38.3,17,-31.3,31.4],low,y,stone,0);
    k.proxy([17,seam,-30,18.4],low,y,stone,0);
  }else{
    k.proxy([seam,36.4,-28,18.4],low,y,stone,0);
    k.proxy([-16,5.8,18.4,30.9],low,y,stone,0);
    k.proxy([21.8,36.4,18.4,30.9],low,y,stone,0);
  }
  // Service boxes face the back street. Leave the line of both curved
  // wings visible from above, as in the two aerial views.
  for(const u of a?[-30,8,28]:[-26,13,26])k.shed([u,u+6,-25,-20],y,y+2.45);
}
