// Finely detailed public buildings: painted rooms behind real panes of glass,
// slatted bands, frames, walkways and struts. Every wall keeps a flat drawing of
// its parts, and the solid parts are marked as detail that ends some way off.
import { civicTexture } from './civic-texture.mjs';
import { hash } from './namsan-hotels.mjs';
import { kit, mix, pair } from './severance-towers.mjs';

const {floor,round,max,min,hypot,sin,cos,PI,abs}=Math;
const grain=(i,j,k=0)=>.94+.12*hash(i*7+k,j*13+5);

export function civicKit(site,extra=[],{rows=1024,opacity=.3,within=170,units=300,glass=0x8cc4ac,lights=1,bare=false,rough=.55,panes:clear=true,...more}={}) {
  const k=kit(site,extra,rough,rows,units,{...(clear&&{panelOpacity:opacity}),detailWithin:within,...more});
  // A bare kit draws none of the shared pictures. The building brings its own on a smaller sheet.
  const {uv,strip,face,put,tiled}=k, cell=bare?()=>{}:k.cell, ceiling=j=>j<9;
  // Rooms of one storey, 12 m long and 4.1 m high, seen through the glass. lights makes up for dense glass at night.
  for(let n=0;n<8;n++)cell('room'+n,n%2*252,n<4?(n>>1)*88:828+(n-4>>1)*88,248,84,(u,v,i,j)=>{
    const bay=floor(i/41), a=i%41, room=bay+n*23, lamp=j>4&&j<8&&a>6&&a<34&&hash(room,3)>.3;
    const blind=hash(room,8)>.6?.18+.34*hash(room,9):0, open=hash(room,11)>.5;
    let day=ceiling(j)?[134,150,144]:mix([112,140,132],[56,76,72],v*1.15);
    if(!ceiling(j)&&v<blind+.1)day=mix([172,184,178],[140,156,152],(j%4)/4);
    else if(!ceiling(j)){
      const shelf=hash(room,13)>.55&&a>4&&a<17&&v>.45, desk=v>.7&&v<.78, screen=v>.56&&v<.7&&(a%13)>3&&(a%13)<10&&hash(room*3+floor(a/13),4)>.4;
      if(shelf)day=[96,84,68].map(c=>c*(j%9<2?.6:.8+.4*hash(floor(a/2)+room,floor(j/9))));
      if(desk)day=[150,140,120]; if(screen)day=[26,34,42];
      if(v>.78)day=mix(day,[24,30,32],.6);
    }
    if(a<2&&!ceiling(j))day=mix(day,[120,128,126],.55);
    if(lamp)day=[232,236,226];
    const on=hash(room,21)>.6, night=on?lamp?[236,230,208]:mix(day.map(c=>c*1.05),[120,108,84],.4).map(c=>c*(1.02-.45*v)*lights):day.map(c=>c*.09+2);
    return pair(day,open?night:night.map(c=>c*.8));
  });
  // Bands of long metal slats, 12 m by 2 m.
  cell('slats',0,176,248,42,(u,v,i,j)=>{const a=j%4.2, joint=i%62<1;return pair([176,164,148].map(c=>c*(a<1.2?.5:a<2?1.08:.92)*(joint?.82:1)*grain(floor(i/62),floor(j/4.2))),[5,5,5]);});
  // Narrow boards of cedar with downlights, 12 m by 8 m.
  cell('cedar',0,222,248,166,(u,v,i,j)=>{
    const row=floor(j/3.1), seam=j%3.1<.8, butt=(i+floor(hash(row,2)*90))%92<1, d=hypot(i%62-31,j%55-27);
    let day=mix([196,128,70],[168,102,52],hash(row,floor((i+floor(hash(row,2)*90))/92))).map(c=>c*(.93+.12*hash(i>>2,row))*(seam?.72:butt?.75:1));
    if(d<3.6)day=d<2.2?[236,232,214]:[120,112,100];
    return pair(day,d<2.2?[250,232,190]:day.map(c=>c*(.12+.75*max(0,1-d/26))));
  });
  // Upright dark battens, 12 m by 6 m.
  cell('batten',252,176,248,124,(u,v,i,j)=>{const a=i%5, row=floor(j/20.6);return pair([84,60,49].map(c=>c*(a<1?.5:a<2?1.16:.95)*(j%20.6<1.4?.45:1)*grain(floor(i/5),row,2)),[4,3,3]);});
  // Granite paving, 6 m square, 60 cm slabs.
  cell('granite',252,304,124,124,(u,v,i,j)=>{const a=floor(i/12.4),b=floor(j/12.4),line=i%12.4<.9||j%12.4<.9;return pair([172,168,160].map(c=>c*(line?.74:.9+.16*hash(a,b*3+1))*(.96+.08*hash(i,j))),[5,5,5]);});
  cell('slate',380,304,120,124,(u,v,i,j)=>{const a=floor(i/12.4),b=floor(j/12.4),line=i%12.4<.9||j%12.4<.9;return pair([112,112,114].map(c=>c*(line?.74:.86+.24*hash(a+9,b*3+1))*(.95+.1*hash(i,j))),[4,4,4]);});
  // Leaves of a clipped hedge, and flowers.
  const leaf=(i,j,k)=>{const n=hash(i,j+k*31),m=hash(i>>2,(j>>2)+k);return mix([38,54,26],[96,116,58],.55*n+.45*m);};
  cell('leaves',0,392,120,90,(u,v,i,j)=>pair(leaf(i,j,1),[4,6,3]));
  cell('flowers',124,392,124,60,(u,v,i,j)=>{const n=hash(i>>1,j>>1);return pair(n>.66?mix([190,66,70],[224,168,84],hash(i>>1,(j>>1)+40)):leaf(i,j,2),[5,5,3]);});
  cell('deck',124,456,124,40,(u,v,i,j)=>pair([164,162,154].map(c=>c*(i%31<1||j%20<1?.86:.94+.1*hash(i>>2,j>>2))),[4,4,4]));
  cell('grate',0,486,120,24,(u,v,i,j)=>pair(i%5<2||j%6<1?[112,116,112]:[46,52,50],[6,7,7]));
  cell('concrete',252,432,124,60,(u,v,i,j)=>pair([164,162,155].map(c=>c*(i%31<1||j%30<1?.84:.95+.08*hash(i>>2,j>>2))),[4,4,4]));
  // A lobby with doors, 12 m by 4.3 m.
  cell('lobby',0,516,248,88,(u,v,i,j)=>{
    const a=i%41, post=a<2, lamp=j<12&&j>7&&a>8&&a<32; let day=j<12?[120,124,118]:mix([104,112,106],[52,56,54],v);
    if(v>.35&&hash(floor(i/14),6)>.6&&v<.9)day=mix(day,[122,92,58],.65); if(v>.9)day=[84,82,76];
    if(lamp)day=[240,238,226]; if(post)day=[150,156,154];
    return pair(day,post?[30,30,28]:lamp?[250,238,206]:mix([170,152,118],[70,62,50],v));
  });
  // Panes are plain colours: the green inner glass, the pale outer skin, dark doors.
  const panes={glass,skin:0xe2f6ee,dim:0x24302f}, pane=(points,name)=>k.pane(points,panes[name]??name), end=(s,l,r)=>[max(0,l),min(s.length,r)];
  // Beam of square section between two points.
  function beam(p,q,w,name,sides=4) {
    const d=q.map((v,i)=>v-p[i]), n=hypot(...d), t=d.map(v=>v/n), up=abs(t[1])>.95?[1,0,0]:[0,1,0];
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=v=>{const m=hypot(...v);return v.map(c=>c/m);};
    const a=unit(cross(up,t)), b=cross(t,a), at=(o,i)=>{const f=2*PI*(i+.5)/sides,r=w/2/cos(PI/sides);return o.map((v,m)=>v+a[m]*r*cos(f)+b[m]*r*sin(f));}, c=uv(name);
    for(let i=0;i<sides;i++)face([at(p,i),at(p,i+1),at(q,i+1),at(q,i)],c);
  }
  // Closed ring of walls round a flat top. pts clockwise on the map.
  const box=(pts,y,Y,name,top=name)=>{pts.forEach((p,i)=>{const s=strip(p,pts[(i+1)%pts.length]);s.surface(0,s.length,y,Y,0,uv(name));});k.roof(pts,Y,uv(top).slice(0,3));};
  // One storey of office wall: slats below, a band of windows with frames above, rooms behind.
  function office(s,l,r,y,h,{band=1.95,seed=0,frame='trim',slats=9,tint='glass',back=.42,sash=1.5,skin='slats'}={}) {
    const Y=y+h, m=y+band, top=Y-.06;
    tiled(s,l,r,y,m,0,skin,12,band);
    for(let a=l,i=0;a<r-.02;a+=12,i++)k.put(s,a,min(r,a+12),m,Y,-back,'room'+floor(hash(seed+i,floor(y))*8),0,(min(r,a+12)-a)/12,.1,.64);
    s.cap(l,r,m,-back,0,uv('trim')); s.cap(l,r,Y,0,-back,uv('grey'));
    pane([s.p(l,m,-.05),s.p(l,Y,-.05),s.p(r,Y,-.05),s.p(r,m,-.05)],tint);
    const n=max(1,round((r-l)/sash));
    k.detail(()=>{
      for(let i=0;i<slats;i++){const b=y+.05+(band-.1)*i/slats;s.surface(l,r,b,b+.13,.1,uv('slat'));s.cap(l,r,b,.1,0,uv('grey'));s.cap(l,r,b+.13,0,.1,uv('slat'));}
      for(const b of [m,m+.46,top-.36])s.extrusion(l,r,b,b+.07,-.05,.06,uv(frame));
      for(let i=0;i<=n;i++){const a=l+(r-l)*i/n;s.surface(max(l,a-.03),min(r,a+.03),m,Y,.03,uv(frame));}
    });
  }
  // Clear curtain wall between upright bars and long rails.
  function glassy(s,l,r,y,h,{seed=0,rails=3,sash=1.45,back=.5,tint='glass',room='room',deep=.16}={}) {
    const Y=y+h, n=max(1,round((r-l)/sash));
    for(let a=l,i=0;a<r-.02;a+=12,i++)k.put(s,a,min(r,a+12),y,Y,-back,room==='room'?'room'+floor(hash(seed+i,floor(y)+3)*8):room,0,(min(r,a+12)-a)/12);
    s.cap(l,r,Y,0,-back,uv('grey'));
    pane([s.p(l,y,0),s.p(l,Y,0),s.p(r,Y,0),s.p(r,y,0)],tint);
    s.extrusion(l,r,y-.07,y+.07,-.1,deep+.05,uv('trim'));
    k.detail(()=>{
      for(let i=1;i<rails;i++)s.extrusion(l,r,y+h*i/rails-.045,y+h*i/rails+.045,0,deep,uv('trim'));
      for(let i=0;i<=n;i++){const a=l+(r-l)*i/n;s.surface(max(l,a-.03),min(r,a+.03),y,Y,.03,uv('frame'));}
    });
  }
  // Column behind the glass of an outer corner. Without it one looks past both rooms into the sky.
  // before, at, after: plan points clockwise on the map.
  function corner(before,at,after,y,Y,w=.62,name='trim') {
    const to=p=>{const d=hypot(p[0]-at[0],p[1]-at[1]);return at.map((v,i)=>v+(p[i]-v)*w/d);}, s=strip(to(before),to(after));
    s.surface(0,s.length,y,Y,0,uv(name));
  }
  // Hedge with a lumpy top.
  function hedge(q,y,h,seed=1,leaf='leaves') {
    const n=7,m=3, at=(i,j)=>{const u=i/n,v=j/m,e=(i%n===0||j%m===0)?.35:0,w=(a,b,t)=>a+(b-a)*t;const x=w(w(q[0][0],q[1][0],u),w(q[3][0],q[2][0],u),v),z=w(w(q[0][1],q[1][1],u),w(q[3][1],q[2][1],u),v);return [x+.18*(hash(i+seed,j)-.5),y+h*(1-e*.5)+.22*(hash(i*3+seed,j+7)-.5),z+.18*(hash(i,j+seed)-.5)];};
    const c=(i,j)=>uv(leaf,(i%4)/4,(i%4+1)/4,(j%3+1)/3,(j%3)/3);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const [a,b,d,e]=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],w=c(i,j);face([a,e,d],[w[0],w[1],w[2]]);face([a,d,b],[w[0],w[2],w[3]]);}
    const skirt=(a,b,i)=>face([[a[0],y,a[2]],a,b,[b[0],y,b[2]]],c(i,1));
    for(let i=0;i<n;i++){skirt(at(i,0),at(i+1,0),i);skirt(at(i+1,m),at(i,m),i);} for(let j=0;j<m;j++){skirt(at(n,j),at(n,j+1),j);skirt(at(0,j+1),at(0,j),j);}
  }
  // Round bowl or column. r at the foot, R at the top.
  function drum(x,z,y,Y,r,R,name,top,n=10) {
    const at=(i,q,h)=>[x+q*cos(2*PI*i/n),h,z+q*sin(2*PI*i/n)];
    for(let i=0;i<n;i++)face([at(i,r,y),at(i,R,Y),at(i+1,R,Y),at(i+1,r,y)],uv(name,i/n,(i+1)/n));
    if(top)for(let i=0;i<n;i++)face([[x,Y,z],at(i+1,R,Y),at(i,R,Y)],uv(top,.2,.8).slice(0,3));
  }
  const png=async options=>civicTexture(await k.png(options));
  return {...k,png,pane,beam,box,office,glassy,corner,hedge,drum,end};
}
