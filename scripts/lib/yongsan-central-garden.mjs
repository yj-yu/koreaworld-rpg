// The two low south blocks follow Seobinggo-ro. Their planted roofs
// meet over a gap in the street frontage. Use one datum for both roofs
// and keep the way at grade open. Floor heights and details are estimates.
const white=0xded8ce,stone=0xb89d84,metal=0x64544c,trim=0x827664;
const {ceil,cos,sin,atan2}=Math;

export function terrace(k){
  const {site:{wing,x,z,ry,base,ground,landing,floors},uv}=k;
  const west=wing==='101';
  if(!west && wing!=='102')return;
  const angle=atan2(-.6,.8)-ry,c=cos(angle),s=sin(angle);
  const x0=(-944-x)*cos(ry)-(4525-z)*sin(ry);
  const z0=(-944-x)*sin(ry)+(4525-z)*cos(ry);
  const at=([u,v])=>[x0+u*c+v*s,z0+v*c-u*s];
  const level=(u,v)=>ground(-944+u*.8-v*.6,4525+u*.6+v*.8)-ground(x,z);
  const rect=(...a)=>k.rect(...a).map(at);
  const y=base-.083,low=y-6.14;

  function outline(l,r,t,b,foot=low,top=y,color=stone,wall=-14){
    const [u,v]=at([(l+r)/2,(t+b)/2]);
    const a=(r-l)/2,d=(b-t)/2;
    k.far.push([u-a,u+a,v-d,v+d,foot,top,color,angle]);
    k.walls.push(wall);
  }

  function front(w,a,b,bridge=false){
    const {extrusion:rib,surface}=w;
    const n=ceil((b-a)/5.71),dx=(b-a)/n;
    for(let j=0;j<n;j++){
      const p=a+dx*j;
      surface(p,p+dx,low,y,0,uv('lobby',(j%3)/3,(j%3+1)/3));
      rib(p-.085,p+.12,low,y,-.06,.28,white,white,trim);
      k.detail(()=>{
        for(const d of [dx/3,dx*2/3])surface(p+d-.045,p+d+.045,low,y,.037,metal);
      });
    }
    for(const t of [low,low+2.94,y-.56]){
      rib(a,b,t,t+.55,-.073,.34,bridge?trim:stone,white,metal);
      surface(a,b,t+.39,t+.49,.36,white);
    }
    rib(a,b,low-.29,low+.067,-.24,.88,metal,trim,metal);
    surface(a,b,low-.13,low-.06,.897,uv('light'));
    k.edge(w,a,b,y,.89);
  }

  function colonnade(u,v){
    const foot=level(u,v)-.38;
    // Leave the same route open after the shop tile unloads.
    outline(u-.49,u+.49,v-.49,v+.49,foot,low,stone,0);
    for(const w of k.tier(rect(u-.49,u+.49,v-.49,v+.49),foot,low,stone)){
      w.surface(0,.98,foot,low,0,stone);
      w.surface(.143,.837,foot+.6,low-.62,.026,metal);
      w.surface(.442,.538,foot+1.22,low-.87,.046,uv('light'));
    }
  }

  function wingRoof(plan,shared,opening){
    const sides=k.tier(plan.map(at),low,y,0xb4a593);
    for(const [i,w] of sides.entries()){
      const l=w.length;
      if(i!==shared)front(w,0,l);
      else{
        front(w,0,opening);
        front(w,opening+7.4,l);
      }
    }
    return sides;
  }

  function bed(u,v,n){
    const shape=rect(u-1,u+1.47*n-1,v-.83,v+.83);
    for(const w of k.tier(shape,y,y+.53,0x455644))w.surface(0,w.length,y,y+.53,0,metal);
    for(let i=0;i<n;i++){
      const [p,q]=at([u+1.47*i-.28,v]);
      const color=i%2?0x557347:0x6c8554;
      const h=y+1.29+i%3*.124;
      const bush=k.circle(p,q,.844,5),tips=k.circle(p+.084,q-.082,.49,5);
      for(const [j,a] of bush.entries()){
        const next=(j+1)%5,b=bush[next],t=tips[j],u=tips[next];
        k.face([[a[0],y+.48,a[1]],[t[0],h,t[1]],[u[0],h,u[1]],[b[0],y+.48,b[1]]],
          j%3===0?0x445f41:color);
      }
      k.roof(tips,h,i%2?0x728b50:0x80986a);
    }
  }

  // Recessed lines of light and the joints between soffit panels
  // remain visible on foot under the two overhangs.
  function ceiling(l,r,back,front){
    const panel=(a,b,v,w,d,m)=>k.face(rect(a,b,v,w).map(([p,q])=>[p,low-d,q]),m);
    for(let i=0;i<2;i++){
      const v=i?front-.48:back+.48;
      panel(l,r,v-.27,v+.27,.037,trim);
      panel(l,r,v-.11,v+.11,.053,uv('light'));
    }
    k.detail(()=>{
      for(let u=l+.72;u<r;u+=1.68)panel(u-.024,u+.024,back,front,.02,metal);
      for(let v=back+.24;v<front;v+=1.62)panel(l,r,v-.024,v+.024,.023,metal);
    });
  }
  function seat(u,v){
    const base=rect(u,u+3.23,v,v+.62);
    for(const w of k.tier(base,y,y+.46,0x956449))w.surface(0,w.length,y,y+.46,0,trim);
    k.detail(()=>{
      for(const d of [.21,.42])k.roof(rect(u,u+3.23,v+d-.014,v+d+.014),y+.471,metal);
    });
  }
  function path(l,r,t,b){k.roof(rect(l,r,t,b),y+.031,0xdfcbb3);}

  if(!west){
    // The street corner turns before the side road and the plaza.
    wingRoof([[48,-12],[65,-12],[74,-26],[97,-26],
      [97,1.3],[76.8,23.4],[48,23.4]],6,14.6);
    outline(48,81,-12,23.4);
    outline(74,97,-26,9.8);
    for(const p of [[50,-8],[50,18.7],[60,21],[69.5,21],[81,15.7],
      [90,6.5],[95,-2.5],[95,-16],[91,-23]])colonnade(...p);
    path(48,51.2,3.75,6.43);
    path(49.11,51.2,6.43,18.7);
    path(51.2,69,16.44,18.7);
    bed(53,21.17,6);
    bed(64,21.17,4);
    bed(93.76,-21.4,2);
    bed(93.76,-8.8,2);
    ceiling(49,76,17,23.3);
    seat(55,19.71);
    seat(65,19.71);
    return;
  }

  const sides=wingRoof([[-37,-5],[-23,-5],[-17,3],[11,3],[17,-11],
    [32,-11],[32,26.3],[-37,26.3]],5,12.4);
  outline(-37,32,-4.8,26.3);
  outline(18,32,-11,-4.8);
  for(const p of [[-34,-2],[-34,19],[-16,24],[-7,24],[5,24],
    [12,24],[26,24],[30,12],[30,-8],[23,-8],[-24,8]])colonnade(...p);
  // Only the two long faces of the bridge are glazed. Both ends open
  // directly into the garden and have continuous collision beneath them.
  const link=k.tier(rect(31.94,48.06,1.4,8.8),low,y,0xb4a593);
  for(const i of [0,2])front(link[i],0,link[i].length,true);
  outline(32,48,1.4,8.8);
  path(25,48,3.75,6.43);
  path(25,27.58,6.43,22.89);
  path(9,25,20.71,22.89);
  path(-28,9,22.8,24.87);
  path(7,9,20.71,22.8);
  path(-28,-25.9,16.21,22.8);
  for(const [u,v,n] of [[-34,2,6],[-30,6,5],[-34,17,3],[-34,21,3],
    [-23,20,8],[13,24.4,6],[30,12,1],[30,17,1],[23,-7,5],[23,-3,4]])bed(u,v,n);

  ceiling(-36.8,31.85,18.2,26.19);
  ceiling(8.6,31.85,10.5,18.1);
  ceiling(32,48,1.55,8.65);
  seat(-22,20.83);
  seat(-17,20.83);
  seat(18,22.95);

  // The garden lobby is distinct from the doorway to apartment 101.
  const floor=level(-27,25.85),shell=rect(-34,-20,16.72,24);
  outline(-34,-20,16.72,24,floor-.6,low,metal,0);
  for(const w of k.tier(shell,floor-.6,low,metal)){
    w.surface(0,w.length,floor-.6,low,0,metal);
    w.surface(.44,w.length-.44,floor+.18,low-.38,.028,uv('lobby',0,.7));
  }
  const portal=k.entry(at([-20.83,24.093]),at([-33.17,24.093]),floor,low,'정원');
  for(const b of portal)k.volume(b.pts,b.low,b.h,1);
  k.nameplate(sides[6],59,low+1.26,.61,1.51,'정원');
  k.nameplate(sides[6],11.3,low+1.26,.61,1.42,'101');
  const pad=rect(-31,-23,10.31,16.63);
  k.roof(pad,y+.058,0x96ad98);
  k.volume(pad,y,y+.058,1);
  return [[...landing,floors],[...at([-27,13.47]),4,+(y+.058).toFixed(3)]];
}
