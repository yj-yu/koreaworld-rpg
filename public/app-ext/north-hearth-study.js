// Northern Hamgyong. A teaching section, entered from the Chilbo village.
// Local metres. The front yard is +Z. The four rooms lie west of the kitchen.
// The raised room floor and stove lip share a datum, 0.35 above the entry.
export function build(T) {
  const {abs,min,max,floor,round,pow,hypot,sin,cos,PI} = Math;
  const tau=2*PI, signs=[-1,1], root=new T.Group(), groups=new Map();
  const X=[-6.7,-3.9,-1.1,1.7,3.9,6.7], back=-2.93, front=2.93;
  const room=.35, middle=-.24, porch=2.16, slot=.24;
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
  const mix=(a,b,t)=>add(a,mul(sub(b,a),t));
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const norm=a=>mul(a,1/hypot(...a));
  let seed=260308;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>lerp(a,b,rand());
  const pick=a=>a[floor(rand()*a.length)];
  const wood=0, mud=1, stone=2, soil=3, reed=4, mat=5, weave=6, grain=7;
  const ink=8, cloth=9, glaze=10, ash=11, paper=12, iron=13, shade=14, smoke=15;
  const black=0x281f1b, ochre=0xb77942, brass=0xd6a454, porcelain=0xf3ecda;
  const cell=384;
  function palette(){
    const page=document.createElement('canvas');
    page.width=page.height=cell*4;
    const g=page.getContext('2d');
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const egg=(x,y,w,h,c,a=0)=>{
      g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fillStyle=c;g.fill();
    };
    const line=(p,c,w=1)=>{
      g.beginPath();g.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
      g.lineWidth=w;g.strokeStyle=c;g.stroke();
    };
    function swatch(index,c,work){
      g.save();g.translate(index%4*cell,floor(index/4)*cell);
      g.beginPath();g.rect(0,0,cell,cell);g.clip();
      if(c)fill(0,0,cell,cell,c);
      work();g.restore();
    }
    function scatter(n,w,h){
      for(let i=0;i<n;i++)fill(rand()*cell,rand()*cell,range(.6,w),range(.6,h),rand()<.48?'#2e190e1e':'#fff1c522');
    }
    function wash(horizontal,stops){
      const d=g.createLinearGradient(0,0,horizontal?cell:0,horizontal?0:cell);
      for(const [offset,c] of stops)d.addColorStop(offset,c);
      fill(0,0,cell,cell,d);
    }
    function edge(power=1){
      g.globalAlpha=power;
      const colors=[[0,'#250d0075'],[.12,'#4d1e0006'],[.86,'#75340200'],[1,'#35210d55']];
      wash(true,colors);wash(false,colors);g.globalAlpha=1;
    }
    swatch(wood,'#9d6339',()=>{
      for(let i=0;i<510;i++){
        const y=rand()*390,x=range(-92,323),l=range(70,508);
        const p=[];
        for(let j=0;j<16;j++){
          const u=x+l*j/15,d=hypot((u-122)*.3,y-195),q=hypot((u-300)*.2,y-83);
          p.push(u,y+2*sin(u*.024+y*.023)+.6*rand()+159*(y-195)/(110+d*d)+87*(y-83)/(65+q*q));
        }
        line(p,pick(['#42180540','#56280c55','#4a27111e','#ffd29336']),range(.6,3));
      }
      for(const [x,y] of [[122,195],[300,83]])for(let i=0;i<7;i++)
        egg(x,y,22-i*3.2,9-i*1.4,i%2?'#c99566':'#693619',.02);
      scatter(1700,6,1);
    });
    swatch(mud,'#e9d4ab',()=>{
      for(let i=0;i<264;i++)egg(rand()*384,rand()*384,range(7,38),range(3,18),i%2?'#fcf0d315':'#93582908',rand()-.5);
      scatter(5700,2.5,2);
      for(let i=0;i<100;i++){
        const x=rand()*384,y=rand()*384;
        line([x,y,x+rand()*14-7,y+range(-7,7)],'#8f5b2b42',.72);
      }
      edge(.79);
    });
    swatch(stone,'#928477',()=>{
      for(let i=0;i<450;i++)egg(rand()*384,rand()*384,range(4,52),range(1,17),i%2?'#402a201c':'#ddd4c822',-.25*rand());
      scatter(6300,5,3);
      for(let i=0;i<23;i++){
        const x=rand()*384,y=rand()*384;
        line([x,y,x+9,y-3,x+15,y-2,x+27,y-8],'#4d433848',1.4);
      }
      edge(.76);
    });
    swatch(soil,'#ae845b',()=>{
      for(let i=0;i<230;i++)egg(rand()*384,rand()*384,range(4,36),range(4,27),i%2?'#673c201e':'#f3cc8a19',range(-1,1));
      for(let i=0;i<185;i++)egg(rand()*384,rand()*384,range(1,4),range(1,4),i%2?'#f9d19658':'#503b2f4c',range(-1.3,1.3));
      scatter(7000,2.8,2.7);
    });
    swatch(reed,'#b98944',()=>{
      for(let i=0;i<1150;i++){
        const x=range(-12,397),y=range(-198,315),h=range(41,385);
        line([x,y,x+range(-3,3),y+h*.44,x+range(-5,5),y+h],
          pick(['#e7bc72b0','#5c381868','#a566216a','#ffde99a0','#754e2966']),range(.65,3.7));
      }
      for(let y=12;y<364;y+=68)for(let i=0;i<142;i++){
        const x=rand()*384,v=y+range(-6,7)+2*cos(x/22);
        line([x,v+5,x+2,v,x+2,v-18],'#4f311d52',2);
      }
      scatter(2200,1,6);
    });
    swatch(mat,'#deb779',()=>{
      for(let i=0;i<384;i+=4){
        fill(0,i,384,1,'#7851228a');fill(0,i+2,384,1,'#fde8acbd');
        for(let j=0;j<384;j+=38)fill(j+6,i,32,3,rand()<.5?'#8750211e':'#fdefb81c');
      }
      for(let x=10;x<384;x+=24)for(let y=0;y<384;y+=8){
        line([x,y,x+2,y+4,x,y+8],'#906339a6',2.45);
        line([x-1,y,x+1,y+4],'#fff3bfea',1.22);
      }
      scatter(1000,4,1);edge(.35);
    });
    swatch(weave,'#744525',()=>{
      for(let y=0;y<394;y+=13)for(let x=-12;x<384;x+=18){
        const a=x+(y%26?9:0);
        line([a+7,y-3,a+10,y+11],rand()<.5?'#b88b4f':'#d19e5b',9);
        line([a-7,y+6,a+4,y+5],'#dcaf67',9);
        line([a-8,y+3,a+3,y+2],'#ffe1a5',2);
      }
      scatter(1380,2,2);
    });
    swatch(grain,'#dea465',()=>{
      for(let i=47;i>0;i--){
        const r=i*6;
        egg(183,187,r*(1+.015*cos(i)),r,i%2?'#a86c38':'#e6bb7d',-.32);
      }
      line([81,39,106,104,155,148,126,116,113,132],'#4b2715ca',4);
      line([301,376,242,296,232,256],'#6f421db9',3);scatter(2900,2,2);
    });
    // An imaginary ink landscape on the scroll above the writing desk.
    swatch(ink,'#ead8ad',()=>{
      egg(249,89,26,22,'#b25033');
      for(const [j,c]of ['#818c80','#657976','#405656','#253736'].entries()){
        const p=[];
        for(let i=0;i<=96;i++){
          const q=2.7*j+i*.085,x=i*4;
          const y=105+j*55+41*sin(q)+7*sin(q*3.3)+12*rand()+24*sin(2.1*q);
          p.push(x,y);
          line([x,y,x-5,y+range(6,88)],c+'82',6);
        }
        line(p,c,2);
      }
      for(let i=0;i<9;i++){
        const x=range(33,134),y=range(249,302),h=range(36,103);
        line([x,y,x+9,y-h*.6,x+7,y-h],'#182b28',4);
        for(let j=0;j<7;j++)egg(x+range(-13,21),y-h+rand()*32,11,4,'#26332d',-.21);
      }
      for(let i=0;i<53;i++)fill(range(91,354),range(284,352),range(4,36),1.6,'#6b776d');
      fill(328,318,17,23,'#9e3a23');scatter(1700,1.4,2);edge(.45);
    });
    swatch(cloth,'#5c8488',()=>{
      for(let y=0;y<420;y+=36){
        fill(0,y,384,2,'#354f56');fill(0,y+2,384,1.5,'#9ebbb3');
        for(let x=-12;x<408;x+=36){
          const u=x+(y%72?18:0),v=y+18;
          for(let a=0;a<4;a++)egg(u+cos(a*PI/2)*6,v+sin(a*PI/2)*6,4,2.4,'#fcdfae',a*PI/2);
          egg(u,v,2.4,2.4,'#a03822');
        }
      }
      for(const y of [0,357]){
        fill(0,y,384,27,'#923920');
        for(let x=0;x<384;x+=4)fill(x,y+8,2,10,'#eed789');
      }
      scatter(1600,1,5);edge(.5);
    });
    for(const [tile,color,dark]of [[glaze,'#75432d','#482112'],[iron,'#484344','#1a1f25']]){
      swatch(tile,color,()=>{
        for(let y=0;y<384;y+=2)fill(0,y,384,range(.4,2.4),rand()<.49?dark+'4d':'#fff2d019');
        wash(true,[[0,dark+'a6'],[.1,dark+'51'],[.23,'#fff1d228'],[.28,'#fff4cf72'],[.306,'#fff2d009'],[.63,dark+'6a'],[.85,'#d8ecfa3e'],[1,dark+'a6']]);
        if(tile===glaze)for(let x=0;x<384;x+=8)egg(x,35,6,range(6,34),'#66341940');
        scatter(2210,2,2);
      });
    }
    swatch(ash,'#402c24',()=>{
      for(let i=0;i<2800;i++){
        const x=rand()*384,y=rand()*384;
        egg(x,y,range(2,9),range(1,4.6),pick(['#553727','#1b1b1b','#493d37','#706458','#23201e']),rand()*2);
      }
      scatter(3400,3,3);edge();
    });
    swatch(paper,'#f5e7c8',()=>{
      scatter(4700,1.1,5);edge(.8);
    });
    swatch(shade,null,()=>{
      const d=g.createRadialGradient(192,192,18,192,192,186);
      d.addColorStop(0,'#2b1405a7');d.addColorStop(.54,'#2c180d67');d.addColorStop(1,'#331c0d00');
      fill(0,0,384,384,d);
    });
    swatch(smoke,'#ecdab6',()=>{
      for(let i=0;i<250;i++){
        const a=rand()*tau,d=rand()*149;
        egg(189+cos(a)*d,347+sin(a)*d,range(3,71),range(4,135),i%2?'#5f43281c':'#34291d1a',range(-.46,.53));
      }
      const d=g.createRadialGradient(193,404,42,190,389,211);
      d.addColorStop(0,'#221b18e1');d.addColorStop(.48,'#42251288');d.addColorStop(1,'#46220700');
      fill(0,0,384,384,d);
      scatter(5200,3,2);
      fill(0,0,8,8,'#fff');
    });
    const atlas=new T.CanvasTexture(page);
    atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
    return atlas;
  }

  // Every cut has its own indexed mesh. Small objects share both buffers and
  // material with their surroundings. The painted contact shadows use one
  // extra sheet of triangles per floor, so removing a shelf leaves no ghost.
  let layer;
  function select(name){
    if(!groups.has(name))groups.set(name,{name,p:[],c:[],n:[],t:[],i:[]});
    layer=groups.get(name);
  }
  const atlas=palette();
  const clay=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide});
  const soft=new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false,vertexColors:true});
  function close(){
    for(const {name,p,n,c,t,i} of groups.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(n),3,true));
      g.setAttribute('color',new T.BufferAttribute(new Uint8Array(c),3,true));
      g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(t),2,true));
      g.setIndex(i);
      const o=new T.Mesh(g,name.startsWith('contact')?soft:clay);
      o.name=name;root.add(o);
    }
  }
  const channel=seq(256,i=>255*pow((i/255+.055)/1.055,2.4));
  function vertex(a,n,u,v,c,s){
    const tag=c<=15?c:15,k=65535/4;
    if(c>15){u=-.015;v=-.015;}
    layer.p.push(...a);layer.n.push(round(127*n[0]),round(127*n[1]),round(127*n[2]));
    layer.t.push(round((tag%4+.025+.95*u)*k),round((3-floor(tag/4)+.975-.95*v)*k));
    if(c>15){
      layer.c.push(min(255,round(s*channel[c>>16])),min(255,round(s*channel[c>>8&255])),min(255,round(s*channel[c&255])));
    }else{
      const b=round(255*min(1,s));layer.c.push(b,b,b);
    }
  }
  const flat=[[0,0],[1,0],[1,1],[0,1]],across=[[0,1],[1,1],[1,0],[0,0]];
  const vertical=[[1,0],[1,1],[0,1],[0,0]];
  function face(points,c,s=1,uv=flat,normals){
    const n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    const b=layer.p.length/3;
    for(let i=0;i<points.length;i++){
      vertex(points[i],normals?normals[i]:n,uv[i][0],uv[i][1],c,Array.isArray(s)?s[i]:s);
      if(i>1)layer.i.push(b,b+i-1,b+i);
    }
  }
  const quad=(a,b,c,d,id,s,uv,ns)=>face([a,b,c,d],id,s,uv,ns);
  function join(a,b,c,s=1,flip=false,loop=true){
    for(let i=0;i<a.length-(loop?0:1);i++){
      const j=(i+1)%a.length;
      quad(a[i],a[j],b[j],b[i],c,s,flip?vertical:across);
    }
  }
  function block(x0,y0,z0,x1,y1,z1,c,s=1,axis){
    const up=axis==='y'||(!axis&&c===wood&&y1-y0>max(x1-x0,z1-z0));
    const end=axis==='z'||(!axis&&c===wood&&z1-z0>x1-x0);
    const a=[x0,y0,z0],b=[x1,y0,z0],d=[x0,y0,z1],e=[x1,y0,z1];
    const f=[x0,y1,z0],h=[x1,y1,z0],j=[x0,y1,z1],k=[x1,y1,z1];
    const side=up?vertical:across,top=end?vertical:flat;
    if(c===mud&&y1-y0>.58){
      const panel=(a,b,f,h)=>{
        const stops=[[0,.68],[.17,.96],[.64,.988],[1,.65]];
        for(let i=1;i<4;i++){
          const [p,u]=stops[i-1],[q,v]=stops[i];
          quad(mix(a,f,p),mix(b,h,p),mix(b,h,q),mix(a,f,q),mud,[u*s,u*s,v*s,v*s],
            [[0,1-p],[1,1-p],[1,1-q],[0,1-q]]);
        }
      };
      panel(d,e,j,k);panel(b,a,h,f);
    }else{
      quad(d,e,k,j,c,s,side);quad(b,a,f,h,c,s,side);
    }
    quad(a,d,j,f,c,s,side);quad(e,b,h,k,c,s,side);
    if(axis==='yard'){
      // Mirror adjacent patches to avoid stretching one rectangle of soil
      // into streaks along the full front and rear yards.
      const nx=max(1,round((x1-x0)/2.373)),nz=max(1,round((z1-z0)/2.373));
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
        const loc=flat.map(([a,b])=>[lerp(x0,x1,(i+a)/nx),y1,lerp(z0,z1,(j+b)/nz)]);
        const uv=flat.map(([a,b])=>[i%2?1-a:a,j%2?1-b:b]);
        face(loc,c,s,uv);
      }
    }else quad(j,k,h,f,c,s,top);
    quad(a,b,e,d,c,s*.82,top);
  }
  function box(x,y,z,w,h,d,c,s,axis){
    block(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,c,s,axis);
  }
  function shadow(x,y,z,w,d,a=.86,group='contactHome'){
    const prior=layer;select(group);y+=.0016;
    quad([x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d],shade,a);
    layer=prior;
  }
  function basis(a,b){
    const n=norm(sub(b,a)),u=norm(cross(abs(n[1])>.98?[0,0,1]:[0,1,0],n));
    return [u,cross(n,u)];
  }
  function beam(a,b,w,h,c=wood,s=1){
    const [u,v]=basis(a,b);
    const ends=p=>flat.map(([i,j])=>add(add(p,mul(u,(i-.5)*w)),mul(v,(j-.5)*h)));
    const A=ends(a),B=ends(b);
    join(A,B,c,s,true);face(A,c===wood?grain:c,s*.84);face(B,c===wood?grain:c,s*.84);
  }
  const circles=new Map();
  function ring(n){
    if(!circles.has(n))circles.set(n,seq(n,i=>[cos(tau*i/n),sin(tau*i/n)]));
    return circles.get(n);
  }
  const diskUV=n=>ring(n).map(([u,v])=>[.5+.48*u,.5+.48*v]);
  function rod(a,b,r,c=wood,s=1,n=8,r2=r,ends=true){
    const [u,v]=basis(a,b),rim=ring(n).map(([i,j])=>add(mul(u,i),mul(v,j)));
    const A=rim.map(p=>add(a,mul(p,r))),B=rim.map(p=>add(b,mul(p,r2)));
    const bend=(r-r2)/hypot(...sub(b,a)),slope=mul(norm(sub(b,a)),bend);
    const N=rim.map(p=>norm(add(slope,p)));
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      quad(A[i],A[j],B[j],B[i],c,s,vertical,[N[i],N[j],N[j],N[i]]);
    }
    if(ends){
      const tag=c===wood?grain:c;
      face(A,tag,s*.85,diskUV(n));face(B,tag,s*.85,diskUV(n));
    }
  }
  function path(points,r,c,s=1,n=6){
    for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,c,s,n,r,false);
  }
  // A section through a vessel can pass across its lip and into the cavity.
  // Profiles run from the foot upwards on the outside, down on the inside.
  function turn(x,y,z,r,h,profile,c,s=1,n=12,caps=3){
    let last;
    const uv=diskUV(n),co=ring(n);
    for(let j=0;j<profile.length;j++){
      const [radius,height,t=1]=profile[j];
      const points=co.map(([u,v])=>[x+r*radius*u,y+h*height,z+r*radius*v]);
      if(j){
        const [oldR,oldH]=profile[j-1];
        const dr=(oldR-radius)*r,dh=(height-oldH)*h;
        const normal=co.map(([u,v])=>norm([dh*u,dr,dh*v]));
        const k=layer.p.length/3;
        for(let i=0;i<=n;i++){
          const q=i%n;
          vertex(last[q],normal[q],i/n,1-oldH,c,t*s);
          vertex(points[q],normal[q],i/n,1-height,c,t*s);
          const a=k+i*2;
          if(i)layer.i.push(a-2,a-1,a,a,a-1,a+1);
        }
      }else if(caps&1)face(points,c,s*.76,uv);
      last=points;
    }
    if(caps&2)face(last,c,s*(profile[profile.length-1][2]??1),uv);
  }
  const disk=(x,y,z,r,h,c,s=1,n=12,r2=r)=>turn(x,y,z,r,h,[[1,0],[r2/r,1]],c,s,n);
  function hoop(x,y,z,r,t,c,s=1,n=12){
    turn(x,y-t,z,r,2*t,[[1-t/r,0],[1,.35],[1,.74],[1-t/r,1],[1-2*t/r,.5],[1-t/r,0]],c,s,n,0);
  }
  function rubble(x,y,z,w,h,d,s=1,c=stone,n=7){
    const rim=ring(n).map(([u,v])=>[u*range(.79,1.03),v*range(.8,1.06)]);
    const layer=(f,q)=>rim.map(([u,v])=>[x+w*.5*u*q,y+h*f,z+d*.5*v*q]);
    const a=layer(0,.87),b=layer(.67,1),e=layer(1,.82);
    join(a,b,c,s*.79);join(b,e,c,s);
    face(e,c,s,diskUV(n));face(a,c,s*.64,diskUV(n));
  }
  function plank(x,y,z,w,h,d,c=wood,s=1){
    const cut=min(.015,h/3,w/7,d/7);
    const edge=(y,f)=>flat.map(([a,b])=>[x+(a-.5)*(w-f),y,z+(b-.5)*(d-f)]);
    const a=edge(y,0),b=edge(y+h-cut,0),e=edge(y+h,cut);
    join(a,b,c,s*.84);join(b,e,c,s);face(e,c,s,w<d?vertical:flat);face(a,c,s*.7);
  }

  // The entire flue lies below the living floor. West is cooler and higher.
  // The front of the heating section is cut along the axis of a firebox.
  const invert=x=>-.09-.011*x, bearing=x=>.171-.006*x;
  const stack=-8.076;
  function ramp(l,r,z0,z1,bottom,top,c,s=1,flare=0,open=false,base=true,openFront=false){
    const y=(f,x)=>typeof f==='number'?f:f(x);
    const bound=f=>[[l,y(f,l),z0],[r,y(f,r),z0+flare],[r,y(f,r),z1-flare],[l,y(f,l),z1]];
    const a=bound(bottom),b=bound(top);
    face(b,c,s);
    if(base)face(a,c,s*.71);
    for(let i=0;i<4;i++){
      if((i===1&&open)||(i===2&&openFront))continue;
      const j=(i+1)%4;
      quad(a[i],a[j],b[j],b[i],c,[s*.63,s*.63,s*.85,s*.85],across);
    }
  }
  function lip(x,z,l,rise,dir){
    const n=z===slot?slot:z+.23,b=invert(x);
    const rim=v=>[[x,b-.004,v],[x+dir*.13,b+rise,v],[x+dir*.22,b-.007,v]];
    const a=rim(z-l),d=rim(n);
    face(a,soil,.58);face(d,soil,.58);join(a,d,soil,.54);
  }
  function hearthBase(){
    // A second, transverse cut along a slab joint leaves just the stove
    // and the inlet in the small orbit. Its camera never enters the floor.
    const joint=-6.855+8.372*10/12;
    function course(l,r,z0,z1,bottom,top,c,s,flare=0,far='flues',near='mouth',base=true){
      const d=(joint-l)/(r-l)*flare;
      // In the small orbit also cut the rear bed at the last bank. The
      // two exposed channels then sit beside the first pot in close-up.
      if(near==='mouth'&&z0< -1.484){
        select('mouthCap');
        if(z1> -1.484){
          ramp(joint,r,z0,-1.484,bottom,top,c,s,0,false,base,true);
          select('mouth');
          ramp(joint,r,-1.484,z1,bottom,top,c,s,0,false,base);
        }else ramp(joint,r,z0+d,z1-d,bottom,top,c,s,flare-d,false,base);
      }else{
        select(near);
        ramp(joint,r,z0+d,z1-d,bottom,top,c,s,flare-d,false,base);
      }
      select(far);
      ramp(l,joint,z0,z1,bottom,top,c,s,d,true,base);
    }
    course(-6.85,1.517,-3.06,slot,-.376,-.215,soil,.94);
    course(-6.85,1.517,-3.06,slot,-.215,-.206,ash,.55,0,'flues','mouth',false);
    course(-6.14,1.52,-2.74,slot-.002,-.206,invert,ash,.83);
    ramp(-6.86,-6.53,-3.055,slot-.147,-.21,bearing,soil,.79);
    ramp(-6.86,-6.53,slot-.147,slot,-.206,-.065,ash,.49);
    ramp(-6.86,-6.53,slot-.147,slot,.103,bearing,stone,.66);
    course(-6.53,1.52,-3.06,-2.64,-.209,bearing,soil,.77);
    for(let i=1;i<=4;i++){
      const z=-2.64+.64*i;
      course(-6.14,.955,z-.109,z+.109,invert,bearing,soil,.8,.048);
      for(let j=0;j<10;j++){
        const x=-5.8+j*.706,t=.216-.095*(j+.5)/10;
        select(x>joint?(z< -1.484?'mouthCap':'mouth'):'flues');
        const a=invert(x);
        rubble(x,a,z,.74,bearing(x)-a-.005,t+.049,range(.43,.71),stone,6);
      }
    }
    for(let i=0;i<5;i++){
      const z=slot-(4-i)*.64;
      select(z< -1.484?'mouthCap':'mouth');lip(.959,z,.248,.102,-1);
      select('flues');lip(-6.15,z,.205,.063,1);
    }
    for(let i=0;i<27;i++){
      const x=range(-6.46,-6.21),z=range(-2.48,.22);
      rubble(x,-.206,z,range(.047,.17),range(.01,.055),.082,.59,ash,5);
    }
    // Each slab spans two banks. Upper surfaces are level but thickness varies.
    for(let j=0;j<4;j++)for(let i=0;i<12;i++){
      select(i<10?(j<2?'cover':'slabs'):(j<2?'mouthCap':'mouthFloor'));
      const x=-6.855+8.372*i/12,z=-2.64+j*.64;
      ramp(x,x+.694,j===0?-3.058:z,z+.639,bearing,.269,stone,range(.71,.99));
    }
    for(const [l,r,name]of [[-3.06,-1.364,'cover'],[-1.361,-.081,'slabs']]){
      const near=name==='cover'?'mouthCap':'mouthFloor';
      course(-6.859,1.519,l,r,.269,.306,soil,.95,0,name,near);
      course(-6.859,1.519,l,r,.306,.341,mud,.83,0,name,near,false);
    }
    select('frontBed');
    // Portions hidden in the open floor view.
    block(-6.857,-.375,slot,1.517,-.205,2.251,soil,.86);
    ramp(-6.14,1.518,slot,2.249,-.208,invert,ash,.83);
    ramp(-6.852,-6.53,slot+.147,2.247,-.214,bearing,soil,.76);
    ramp(-6.851,-6.53,slot,slot+.147,-.214,-.065,ash,.53);
    ramp(-6.853,-6.53,slot,slot+.147,.103,bearing,stone,.68);
    for(const z of [.56,1.2,1.84])ramp(-6.14,.94,z-.108,z+.108,invert,bearing,soil,.8,.04);
    ramp(-6.53,1.518,1.934,2.25,-.21,bearing,soil,.95);
    for(let i=0;i<12;i++){
      const x=-6.855+8.372*i/12;
      ramp(x,x+.694,-.081,2.251,bearing,.269,stone,.91);
    }
    block(-6.855,.269,-.081,1.519,.341,2.251,soil,.9);
    block(-1.154,-.118,2.251,1.52,.341,3.018,soil,.97);
    block(1.519,-.149,.655,1.774,.345,3.018,soil,.93);
    block(1.519,-.13,-3.014,1.774,.34,-1.746,soil,.95);
    for(const a of [-1,1]){
      const q=a>0?.65:-3.02;
      block(1.735,-.036,q,1.786,.338,a>0?3.013:-1.744,mud,.85);
    }
    // Split reed runners leave a narrow border of plaster at the walls.
    block(-6.771,.341,-2.976,1.49,room,2.18,mud,.97);
    block(-1.13,.341,2.18,1.743,room,2.961,mud,.96);
    for(let i=0;i<2;i++){
      const x=-5.3+i*2.8;
      for(const [a,b]of [[-2.84,-.34],[-.142,2.08]]){
        for(let j=0;j<2;j++){
          const z=lerp(a,b,(j+.5)*.5);
          box(x,room,z,2.627,.009,(b-a)*.5-.008,mat,range(.82,.96));
          for(const dx of signs)box(x+1.281*dx,room+.009,z,.034,.0027,(b-a)*.5-.012,0x8e522d,.75);
        }
      }
    }
    for(let i=0;i<5;i++){
      const z=-2.236+i*1.114;
      box(.185,room,z,2.374,.011,1.11,mat,i%2?.87:.97);
      for(const x of [-.96,1.328])box(x,.361,z,.038,.003,1.107,0x935430,.92);
    }
  }
  function chimney(){
    // Low, separately footed stack. Its eastern inlet opens directly into
    // the transverse soot trap. The two halves close over the smoke chamber.
    for(const side of signs){
      const left=side===-1;
      select(left?'smoke':'frontStack');
      const part=(x0,y0,z0,x1,y1,z1,c,s)=>{
        const a=slot+side*z0,b=slot+side*z1;
        block(x0,y0,min(a,b),x1,y1,max(a,b),c,s);
      };
      part(stack-.36,-.375,.003,-6.856,-.226,.343,soil,.95);
      part(stack+.35,-.226,0,-6.856,-.065,.344,ash,.55);
      part(stack+.35,.103,0,-6.856,.177,.344,stone,.78);
      part(stack+.18,-.09,.147,-6.856,.118,.34,soil,.62);
      part(stack-.35,-.226,.003,stack-.153,2.081,.344,soil,.88);
      part(stack+.16,.102,.003,stack+.35,2.083,.344,soil,.88);
      part(stack+.16,-.225,0,stack+.35,-.081,.344,soil,.71);
      part(stack-.18,-.227,.146,stack+.196,2.082,.345,ash,.78);
      part(stack-.153,-.226,0,stack+.16,-.207,.147,ash,.44);
      for(const x of [stack-.151,stack+.151])
        part(x-.008,.105,0,x+.008,2.078,.15,ash,.6);
      part(stack-.237,.007,.335,stack+.243,2.094,.357,soil,.96);
      part(stack-.32,2.081,0,stack-.153,2.22,.321,stone,.9);
      part(stack+.158,2.083,0,stack+.32,2.22,.321,stone,.9);
      part(stack-.154,2.082,.147,stack+.159,2.22,.323,ash,.8);
      // Split fieldstones leave the mud pointing legible.
      for(let j=0;j<9;j++){
        const y=j*.223;
        for(let i=0;i<=1;i++)
          rubble(stack+(i-.5)*.364+(j%2?.041:-.026),y,slot+side*.343,.412,.217,.151,range(.69,.98));
        for(const dx of signs)if(dx===-1||j>0)
          rubble(stack+.343*dx,y,slot+side*.182,.185,.211,.368,range(.68,.91));
      }
      // A straw rain jacket protects earth and fieldstone beneath the cap.
      // It is split through the centre of the shaft, just like the masonry.
      const section=[[-1,0],[-1,.36],[-1,.738],[-.936,.902],[-.763,1],[-.392,1],[0,1],[.407,1],[.761,1],[.933,.908],[1,.742],[1,.366],[1,0]];
      function straw(y,r,rag=0){
        return section.map(([u,v],j)=>{
          const a=sin(j*2.6+side),b=cos(j*7.31);
          return [stack+u*(r+.007*a),y+rag*.016*b,slot+side*v*(r-.004*a)];
        });
      }
      for(const [top,bottom,w,d] of [[1.237,.297,.454,.527],[2.065,1.046,.44,.492]]){
        const rings=[straw(top,.397),straw(top-.057,w),straw(top-.15,w-.007),straw(bottom+.074,d-.021,1),straw(bottom,d,1)];
        for(let j=0;j<4;j++){
          const l=rings[j],n=rings[j+1],p=[0,.062,.167,.913,1];
          for(let i=0;i+1<l.length;i++){
            const v=i%4*.25,a=p[j],b=p[j+1];
            quad(l[i],l[i+1],n[i+1],n[i],reed,[.64,.813,.656,.589][j],[[v,a],[v+.25,a],[v+.25,b],[v,b]]);
          }
          for(const i of [0,l.length-1]){
            const x=stack+(i?1:-1)*.335,z=slot+side*.0015;
            quad(l[i],n[i],[x,n[i][1],z],[x,l[i][1],z],reed,.49);
          }
        }
        const hem=rings[4],under=straw(bottom+.029,.36);
        join(hem,under,reed,.51,false,false);
        path(straw(top-.142,w+.002),.015,0x734329,.8,5);
        for(let i=0;i+1<hem.length;i++)for(let j=0;j<7;j++){
          const t=(j+.226)/7,p=mix(hem[i],hem[i+1],t),q=mix(rings[3][i],rings[3][i+1],t);
          const m=mix(hem[i],hem[i+1],t+.088);
          face([q,add(p,[.009*sin(i+j),-.018-.041*abs(sin(i+2*j)),side*.012]),m],0xb3864d,.75);
        }
      }
      for(const x of [stack-.22,stack+.22])
        box(x,2.216,slot+.23*side,.135,.197,.136,stone,.82);
    }
    for(const q of signs){
      select(q<0?'smoke':'frontStack');
      plank(stack,2.411,slot+.21*q,.856,.105,.42,stone,.82);
      plank(stack,2.515,slot+.155*q,.619,.059,.31,stone,.76);
    }
  }

  function stove(){
    const seatX=1.968;
    const fires=[[-1.746,-1.026,-1.386,.244],[-1.026,-.175,-.602,.231],[-.175,.655,slot,.306]];
    function vessel(z,r,sign,cut){
      const curves=seq(13,i=>{
        const a=PI*i/12;
        return [cos(a),sign*sin(a)];
      });
      const ringAt=(rho,h)=>curves.map(([u,v])=>[seatX+r*rho*u,h,z+r*rho*v]);
      const outer=curves.map(([u,v])=>{
        const t=1/max(abs(u),abs(v));
        return [seatX+.449*t*u,.35,z+r*1.123*t*v];
      });
      const rim=ringAt(.94,.35),under=ringAt(.94,.159),lower=outer.map(([x,,v])=>[x,.159,v]);
      join(outer,rim,soil,[.97,.97,.39,.39],false,false);
      join(lower,under,ash,.42,false,false);
      join(under,rim,ash,.53,false,false);
      join(lower,outer,mud,[.42,.42,.89,.89],false,false);
      for(const i of [0,12])if(cut&&sign<0)
        quad(outer[i],rim[i],under[i],lower[i],soil,.92);
      // A thick iron cooking vessel, including the underside seen in section.
      const profile=[[.092,.096],[.28,.104],[.56,.146],[.763,.214],[.89,.313],[.932,.355],[1.1,.355],[1.1,.374],[.932,.375],[.92,.435],[.97,.443],[.961,.457],[.885,.457],[.842,.324],[.72,.223],[.55,.166],[.279,.123],[.092,.119]];
      const rings=profile.map(([k,y])=>ringAt(k,y));
      for(let j=1;j<profile.length;j++){
        const a=rings[j-1],b=rings[j];
        const h=profile[j][1]-profile[j-1][1],w=r*(profile[j-1][0]-profile[j][0]);
        const n=curves.map(([u,v])=>mul(norm([u*h,w,v*h]),sign));
        for(let i=0;i<12;i++){
          const u=sign>0?i/24:1-i/24,v=u+sign/24;
          quad(a[i],b[i],b[i+1],a[i+1],iron,j===8||j===11?1:.68,
            [[u,1],[u,0],[v,0],[v,1]],[n[i],n[i],n[i+1],n[i+1]]);
        }
      }
      const low=rings[0],high=rings.at(-1);
      for(const a of [low,high]){
        const p=[seatX,a[0][1],z];
        for(let i=0;i<12;i++)face([a[i],a[i+1],p],iron,.58);
      }
      if(cut&&sign<0)for(const i of [0,12]){
        for(const [a,b,d,e]of [[0,1,16,17],[1,2,15,16],[2,3,14,15],[3,4,13,14],[4,5,8,13],[5,6,7,8],[8,9,12,13],[9,10,11,12]])
          quad(rings[a][i],rings[b][i],rings[d][i],rings[e][i],0x8d8983,.9);
        quad(low[i],[seatX,.096,z],[seatX,.119,z],high[i],0x766c63,.88);
      }
    }
    for(const [k,[a,b,z,r]]of fires.entries()){
      const cut=z===slot;
      for(const side of signs){
        select(cut&&side===1?'stoveFront':'fire');
        const l=side<0?a:z,u=side<0?z:b;
        block(1.517,-.379,l,2.417,-.15,u,soil,.91);
        block(1.515,-.15,l,2.42,-.128,u,ash,.81);
        const a0=side<0?l+.004:l,a1=side>0?u-.004:u;
        ramp(1.52,1.54,a0,a1,-.128,invert,ash,.68);
        ramp(1.54,1.94,a0,a1,-.128,x=>lerp(invert(1.54),-.125,(x-1.54)/.4),ash,.79);
        const opening=k===2?.23:.19;
        const low=side<0?l:z+opening,high=side<0?z-opening:u;
        block(1.52,-.128,low,2.404,.159,high,soil,.7);
        const faceZ=side<0?high+.001:low-.001;
        quad([1.52,-.128,faceZ],[2.404,-.128,faceZ],[2.404,.159,faceZ],[1.52,.159,faceZ],ash,[.53,.44,.36,.31]);
        const foot=side>0?low:high;
        block(2.404,-.128,low+.002,2.435,.158,high-.002,stone,.65);
        block(1.519,.159,side<0?a:z+r*1.123,2.417,.35,side<0?z-r*1.123:b,soil,.89);
        block(2.418,.122,l+.001,2.445,.193,u-.001,stone,.48);
        block(2.418,.193,l+.002,2.441,.337,u-.002,mud,.8);
        // Soot around the fire mouth fades towards the upper edge.
        const t=side>0?.5:0,f=t+.5;
        quad([2.446,.128,foot],[2.446,.128,z],[2.446,.196,z],[2.446,.196,foot],ash,[.84,.72,.49,.63]);
        quad([2.442,.193,l],[2.442,.193,u],[2.442,.339,u],[2.442,.339,l],smoke,.78,[[t,1],[f,1],[f,0],[t,0]]);
        vessel(z,r,side,cut);
        for(let i=0;i<28;i++){
          const x=range(1.61,2.399),v=z+side*range(.031,opening-.026),lit=k===2&&i%4!==1;
          rubble(x,-.127,v,range(.047,.149),range(.018,.072),.058,
            lit?1:range(.38,.96),lit?pick([0xef5c22,0xff9625,0xf8ad35,0xbe3317]):ash,5);
        }
        if(cut){
          // Charred pieces and small hot fissures show the embers in section.
          for(let j=0;j<18;j++){
            const x=1.694+.223*(j%3)+.057*sin(j*4),t=z+side*(.042+.024*floor(j/3));
            const h=-.094+.014*sin(j*.67),p=[x,h,t],q=[x+.135,h+.021*sin(j*3),t+side*.039];
            rod(p,q,.032,j%4?ash:0x91270b,.86,5,.023);
            if(j%3)rod(add(p,[.009,.024,.005]),add(q,[-.028,.019,.007]),.008,j%2?0xff9229:0xffce58,1,4,.005);
          }
        }
        // Split firewood lies partly inside the lowered, ash-lined mouth.
        const v=z+side*(.092+.023*k);
        rod([1.88,-.081,v*.998],[2.67,-.176,v+side*.047],.046,wood,.56,7,.059);
        rod([1.865,-.076,v],[2.259,-.119,v+side*.017],.048,ash,.87,7,.055);
      }
      select(cut?'stoveFront':'fire');
      if(k===1){
        disk(seatX,.405,z,r*.84,.018,0x765636,.91,20);
        for(let j=0;j<16;j++){
          const x=range(-.105,.105),d=range(-.086,.09);
          disk(seatX+x,.423,z+d,.021,.004+.0004*j,pick([0xd49142,0x997547,0x79805a]),.9,6);
        }
      }else{
        turn(seatX,.455,z,r*1.015,.086,[[.98,0],[1,.07],[.98,.215],[.87,.23],[.72,.59],[.36,.8],[.22,.83],[.18,.94]],iron,1,20);
        turn(seatX,.533,z,.041,.055,[[.97,0],[.65,.37],[.62,.71],[1,.86],[1,1]],iron,.96,12);
        hoop(seatX,.495,z,r*.806,.005,0x847969,.93,20);
      }
    }
    select('range');
    // A board covers the back edge of the stoking recess.
    for(let j=0;j<2;j++)plank(3.036,.001,-1.792+.181*j,1.271,.046,.177,wood,.73+.11*j);
    // Water jar next to the back door, on the end of a log.
    rod([2.315,0,-2.358],[2.315,.274,-2.358],.286,wood,.73,12,.274);
    turn(2.315,.274,-2.358,.354,.571,[[.55,0],[.69,.06],[.89,.43],[1,.76],[.96,.93],[.99,.96],[.99,1],[.92,1],[.9,.945],[.92,.765],[.72,.31]],glaze,.78,18);
    disk(2.315,.694,-2.358,.325,.006,0x537072,.76,18);
    hoop(2.315,.761,-2.358,.35,.011,0x9f6a45,.82,18);
    rod([2.258,.838,-2.27],[2.765,1.014,-2.32],.017,wood,.86,7,.022);
    turn(2.258,.744,-2.268,.092,.097,[[.45,0],[.91,.46],[1,1],[.9,1],[.72,.43],[.23,.15]],ochre,1,10);
    shadow(2.315,0,-2.358,.54,.509);
  }

  function terrain(){
    select('yard');
    const corners=[[-9.046,-4.14],[-8.536,-4.7],[8.17,-4.7],[8.68,-4.14],[8.68,4.07],[8.16,4.68],[-8.516,4.68],[-9.046,4.07]];
    const edge=(y,t)=>corners.map(([x,z])=>[x-Math.sign(x)*t,y,z-Math.sign(z)*t]);
    const a=edge(-.77,.11),b=edge(-.65,0),d=edge(-.4,0),e=edge(-.38,.032);
    const uv=corners.map(([x,z])=>[.5+x/18,.5+z/10]);
    join(a,b,0x403731,1);join(b,d,soil,.62);join(d,e,soil,.89);
    face(a,0x352922,1,uv);face(e,soil,.9,uv);
    // Street level is interrupted only by the stoking pit and buried flue.
    const pad=(l,r,p,q,y=0)=>block(l,-.389,p,r,y,q,soil,.97,'yard');
    pad(-8.502,8.127,-4.654,-3.06);
    pad(-8.502,8.127,3.017,4.627);
    pad(-8.502,-8.432,-3.062,3.016);
    pad(-8.432,-6.856,-3.06,slot-.341);
    pad(-8.432,-6.856,slot+.341,3.017);
    pad(-6.858,-1.15,2.245,3.017);
    pad(1.513,2.417,.651,3.017);
    pad(1.515,2.417,-3.06,-1.742);
    pad(2.417,3.594,-3.06,-1.862);
    pad(2.417,3.594,.772,3.017);
    pad(2.417,3.594,-1.866,.774,-.238);
    pad(3.594,8.127,-3.06,3.017);
    const outside=edge(0,.032),inner=corners.map(([x,z])=>[x<0?-8.502:8.127,0,z<0?-4.654:4.627]);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      if(i%2)quad(outside[i],outside[j],inner[j],inner[i],soil,.86);
      else face([outside[i],outside[j],inner[i]],soil,.85);
      quad(outside[i],outside[j],e[j],e[i],soil,.79);
    }
    box(3.548,-.239,-.539,.078,.237,2.619,stone,.69);
    box(3.002,-.237,.735,1.014,.235,.079,stone,.77);
    box(2.97,-.238,-.548,1.12,.005,2.517,ash,.64);
    for(let i=0;i<74;i++){
      const x=range(2.59,3.444),z=range(-1.513,.616);
      rubble(x,-.233,z,.073,range(.013,.052),.057,.9,i%7?ash:stone,5);
    }
    // A compact stone curb supports the earth panels, with posts on pads.
    for(const x of [6.69,-6.69])for(let i=0;i<13;i++){
      const z=-2.785+i*.441;
      if(x<0&&z>2.15)continue;
      // The two stones spanning the flue sit above its lintel.
      const over=x<0&&abs(z-slot)<.48;
      rubble(x,over?.169:-.026,z,.42,over?.139:.217,.557,range(.73,1));
    }
    for(const [x,z,h]of [[-5.3,3.392,.16],[-2.5,3.407,.164],[.06,3.281,.136],[2.996,3.211,.063],[-2.94,-3.291,.14]]){
      shadow(x,0,z,.947,.54,.82,'contactYard');
      rubble(x,-.016,z,1.278,h,.621,.85,stone,9);
    }
    for(let j=0;j<13;j++){
      const x=-4.68+.565*j,z=range(3.85,4.22);
      rubble(x,-.018,z,range(.34,.638),range(.032,.061),range(.29,.601),range(.74,.99),stone,7);
    }
    for(let i=0;i<62;i++){
      const x=range(-8.02,7.97),z=rand()<.5?range(-4.466,-3.46):range(3.68,4.439);
      if(z>3.4&&x>-5.7&&x<4)continue;
      rubble(x,-.008,z,range(.04,.213),range(.011,.047),.089,.9,i%2?stone:soil,6);
    }
    for(const [x,z,n] of [[-7.42,-2.47,22],[-7.139,2.26,14],[7.21,1.52,28],[6.873,-3.369,15],[-5.49,-3.646,12],[4.264,-3.535,14],[6.961,3.831,16],[-6.173,3.595,11]]){
      for(let j=0;j<n;j++){
        const u=x+range(-.442,.473),v=z+range(-.378,.38),h=range(.069,.307);
        for(let i=0;i<5;i++){
          const a=rand()*tau,q=h*rand(),c=pick([0x807839,0xa78e3e,0x9c9545,0x818344,0x9d7447]);
          const m=cos(a),t=sin(a),b=[u+.28*m*q,h*.67,v+.28*t*q];
          const k=[.018*t,0,-.018*m],p=[u,0,v];
          quad(sub(p,k),add(p,k),add(b,k),sub(b,k),c,[.47,.47,.87,.87]);
          face([sub(b,k),add(b,k),[u+m*q,h,v+t*q]],c);
        }
      }
    }
    for(const [x,z]of [[-3.744,3.12],[4.03,3.054],[-2.137,-3.043],[-4.899,-3.022]])
      shadow(x,0,z,3.37,.307,.91,'contactYard');
    shadow(-6.827,0,1.193,.38,2.624,.74,'contactYard');
    shadow(6.818,0,.303,.419,3.282,.82,'contactYard');
    shadow(stack,0,slot,.919,.838,.93,'contactYard');
    // Short, split lengths of fuel sheltered by the east eave.
    for(let i=0;i<4;i++)for(let j=0;j<10-i;j++){
      const x=7.073+i*.021,z=-2.49+j*.192+.095*i,y=.101+i*.155;
      rod([x+.275+rand()*.075,y,z],[x-.249,y,z],.095,wood,range(.66,.96),8,.103);
    }
    for(const x of [6.9,7.278])for(const z of [-2.627,-.613])
      rod([x,0,z],[x+.018,.779,z],.034,wood,.73);
  }

  function local(x,z,a,draw){
    const k=layer.p.length;
    draw();
    const u=cos(a),v=sin(a);
    for(let i=k;i<layer.p.length;i+=3){
      const {p,n}=layer,px=p[i],pz=p[i+2],nx=n[i],nz=n[i+2];
      p[i]=x+px*u-pz*v;p[i+2]=z+pz*u+px*v;
      n[i]=round(nx*u-nz*v);n[i+2]=round(nz*u+nx*v);
    }
  }
  function pull(x,y,z,s=1){
    box(x,y-.017*s,z,.041*s,.045*s,.011,iron,.88);
    rod([x,y,z],[x,y,z+.036],.008*s,brass,.77,7);
    const p=seq(11,i=>[x+.027*cos(tau*i/10)*s,y-.025*s+.033*sin(tau*i/10)*s,z+.033]);
    path(p,.0047*s,0x6d5134,1,5);
  }
  function leaves(w,y,h,kind,swing=0,right=false){
    const half=w*.5,side=right?-1:1;
    const mixed=kind==='kitchen'||kind==='rear';
    const boarded=kind==='barn'||mixed;
    const boardH=mixed?h*(kind==='kitchen'?.6:2/3):h;
    const px=side*half*(cos(swing)-1),pz=swing?.012+half*sin(swing):0;
    local(px,pz,side*swing,()=>{
      for(const sign of signs){
        const x=sign*(half-.029);
        box(x,y,0,.06,h,.068,wood,.67);
      }
      for(const v of [0,h-.066])box(0,y+v,0,w-.091,.066,.065,wood,.72);
      if(boarded){
        const n=max(3,round(w/.152)),d=(w-.107)/n;
        box(0,y+.044,0,w-.104,boardH-.09,.039,wood,.46);
        for(let i=0;i<n;i++)
          box(d*(i-(n-1)/2),y+.046,0,d-.006,boardH-.094,.056,wood,range(.56,.93));
        for(const t of [.19,.785]){
          box(0,y+boardH*t,-.043,w-.068,.084,.039,wood,.63);
          box(side*(-half+.092),y+boardH*t,.037,.178,.052,.008,iron,.53);
          for(const u of [.024,.143])
            rod([side*(-half+u),y+boardH*t+.027,.038],[side*(-half+u),y+boardH*t+.027,.052],.006,black,1,6);
        }
        pull(side*(half-.092),y+h*.475,.043,1.45);
        if(!mixed)return;
        box(0,y+boardH-.059,0,w-.092,.074,.069,wood,.69);
      }
      // Fine vertical strips at about 38 mm centres. The shorter transverse
      // strips form four-bar families separated by a much larger clear space.
      const base=mixed?y+boardH:y+.049,top=y+h-.058;
      block(-half+.039,base,-.006,half-.04,top,.006,paper,.97);
      const count=max(4,round((w-.096)/.0385));
      for(let i=1;i<count;i++){
        const x=lerp(-half+.048,half-.048,i/count);
        box(x,base+.005,0,.0105,top-base-.01,.030,wood,.658);
      }
      const sets=max(2,1+round((top-base-.23)/.39));
      for(let i=0;i<sets;i++){
        const v=lerp(base+.102,top-.102,i/(sets-1));
        for(let j=-1.5;j<=1.5;j++)
          box(0,v+.0365*j-.006,0,w-.093,.011,.037,wood,.707);
      }
      if(h>1&&!mixed)pull(side*(half-.032),y+h*.48,.037);
    });
  }
  // Sliding paper screens ride inside the pair of hinged lattice doors.
  // The short returns on the room side house the panels when slid open.
  function doubleScreens(w,k,h){
    for(const side of signs){
      local(side*w*.25,-.088,0,()=>leaves(w*.5-.004,k+.012,h-.025,'paper',0,side>0));
      local(side*w*.25,.101,0,()=>leaves(w*.5-.009,k+.012,h-.025,'paper',2.394,side>0));
      const edge=side*w*.5;
      for(const v of [.244,h-.231]){
        rod([edge,k+v-.044,.054],[edge,k+v+.044,.054],.014,iron,.69);
        rod([edge,k+v,.05],[edge,k+v,.122],.014,iron,.73);
      }
      const u=edge+.337*side;
      box(u,k,-.154,.576,h,.027,paper,.83);
      for(const v of [-.278,.278])
        box(u+v,k,-.155,.051,h,.062,wood,.69);
      for(const t of [0,h*.252,h-.043])box(u,k+t,-.156,.586,.045,.052,wood,.75);
    }
    for(const v of [k-.026,k+h-.01])box(0,v,-.106,w+1.254,.038,.109,wood,.65);
  }
  // Wall planes are assembled around real apertures. Parameter d is width
  // inside the stiles and k is the sill elevation above the incoming floor.
  function wall(x,z,angle,l,y,d=0,k=0,h=0,kind='',offset=0,open=0,tint=.92){
    local(x,z,angle,()=>{
      const left=-l/2,right=l/2,top=2.446,a=offset-d/2,b=offset+d/2;
      const panel=(u,v,p,q)=>{
        if(v-u<.006||q-p<.006)return;
        block(u,p,-.058,v,q,.058,mud,tint);
        if(p===y&&q-p>.147){
          block(u+.003,p,-.064,v-.003,p+.087,.064,soil,.79);
          block(u+.002,p+.086,-.068,v-.002,p+.142,.068,wood,.48);
        }
      };
      if(!d){
        panel(left,right,y,top);
        if(l>2.42)box(0,y+.131,0,.076,top-y-.134,.132,wood,.61);
        return;
      }
      panel(left,a,y,top);panel(b,right,y,top);
      panel(a,b,y,k);panel(a,b,k+h,top);
      for(const t of [a-.036,b+.036])box(t,max(y,k-.297),0,.075,k+h-max(y,k-.297)+.054,.151,wood,.74);
      if(k-y>.011)box(offset,k-.045,0,d+.172,.051,.167,wood,.54);
      box(offset,k+h-.004,0,d+.212,.078,.165,wood,.65);
      if(kind==='pass')return;
      if(kind==='slats'){
        for(let i=0;i<7;i++)box(offset+d*(i-3)/7,k,0,.026,h,.057,wood,.5);
        return;
      }
      if(kind==='screens'){
        doubleScreens(d,k,h);
        return;
      }
      const twin=kind==='pair'||kind==='barn'||kind==='kitchen';
      if(twin){
        for(const sign of signs)local(offset+sign*d*.25,0,0,()=>{
          const swing=sign<0?open:kind==='kitchen'?open*.47:0;
          leaves(d*.5-.005,k+.005,h-.011,kind,swing,sign>0);
        });
      }else local(offset,0,0,()=>leaves(d-.004,k+.005,h-.012,kind,open));
    });
  }

  function house(){
    // Recessed porch on the front two rooms. The working side has its
    // own low doors so animals and fuel need not pass through the rooms.
    for(let i=0;i<2;i++){
      const x=X[i]+1.4;
      select('front');
      wall(x,porch,0,2.675,.35,1.384,.414,1.57,i?'screens':'pair',0,i?0:.25);
      select('porchDeck');
      box(x,.019,2.272,2.75,.139,.163,wood,.57);
      box(x,.157,2.912,2.76,.128,.165,wood,.63);
      for(let j=0;j<6;j++){
        const u=x+(j-2.5)*.451;
        box(u,.158,2.571,.108,.13,.728,wood,.59);
        for(let k=0;k<3;k++)plank(u,.286,2.333+.231*k,.446,.059,.224,wood,range(.67,.91));
      }
      for(const q of signs)box(x+q*1.339,.112,2.583,.124,.15,.8,wood,.56);
    }
    select('front');
    wall(.3,front,0,2.668,.345,.927,.399,1.608,'paper',-.183);
    wall(2.8,front,0,2.059,0,1.183,.06,1.911,'kitchen',.15,1.061,.89);
    wall(5.3,front,0,2.679,0,1.416,.11,1.476,'barn',.162,0,.77);
    wall(-1.108,2.562,PI/2,.806,.317);
    select('frontPosts');
    for(const x of X){
      const west=x<-1.16,y=west?.162:x<2?.171:.123;
      if(x!==-1.1)rubble(x,-.021,front,.472,y+.049,.429,.76,stone,8);
      else rubble(x,-.01,front,.468,.272,.503,.75);
      box(x,y,front,.156,2.451-y,.157,wood,.74);
      if(x<0)box(x,.298,porch,.153,2.16,.151,wood,.7);
    }
    select('porchDeck');
    // Stiles and feet of the exposed veranda.
    for(const x of [-6.7,-3.9,-1.1]){
      box(x,.193,2.566,.152,.147,.776,wood,.63);
      box(x,.294,2.974,.193,.086,.153,wood,.6);
    }
    select('shell');
    wall(-5.3,back,PI,2.682,.349);
    wall(-2.5,back,PI,2.67,.35,.93,.418,1.521,'paper',0);
    wall(.3,back,PI,2.673,.335);
    wall(2.8,back,PI,2.064,0,.867,.062,1.83,'rear',-.244,0,.84);
    wall(5.3,back,PI,2.685,0,0,0,0,'',0,0,.76);
    for(const x of X){
      rubble(x,-.025,back,.444,.233,.461,.8);
      box(x,.175,back,.153,2.275,.153,wood,.74);
    }
    wall(-6.7,(back+middle)/2,PI/2,2.561,.318,.613,1.367,.494,'paper',-.236);
    wall(-6.7,(middle+porch)/2,PI/2,2.316,.313);
    wall(6.7,(back+middle)/2,-PI/2,2.572,0,.867,1.323,.604,'slats',.063,0,.82);
    wall(6.7,(middle+front)/2,-PI/2,3.045,0,.783,1.413,.46,'slats',-.441,0,.73);
    for(const x of [-6.7,6.7]){
      rubble(x,-.026,middle,.456,.228,.457,.81);
      box(x,.185,middle,.156,2.266,.162,wood,.71);
    }
    for(let i=0;i<31;i++){
      const x=-6.564+i*.441;
      rubble(x,-.016,-3.018,.539,x<-1.1?.341:.151,.268,range(.75,.98));
    }
    select('rooms');
    // Paired doors off the hot floor and later cross doors between rooms.
    for(const [l,r,k]of [[back,middle,0],[middle,porch,1]]){
      wall(-3.9,(l+r)*.5,PI/2,r-l-.082,.35,k?.856:0,.418,1.514,'paper',0);
      wall(-1.1,(l+r)*.5,-PI/2,r-l-.085,.347,.835,.42,1.535,'paper',k?.147:-.01);
    }
    for(const x of [-5.3,-2.5])wall(x,middle,0,2.675,.35,.855,.406,1.539,'paper',x<-3?.451:-.543);
    for(const x of [-3.9,-1.1]){
      box(x,.323,middle,.166,2.136,.166,wood,.69);
      for(const z of [porch,back])box(x,.351,z+(z<0?.105:-.098),.109,2.094,.084,wood,.7);
    }
    // Short door from the kitchen straight to the pounding room.
    wall(5.3,middle,0,2.67,0,0,0,0,'',0,0,.77);
    wall(3.9,(back+middle)/2,PI/2,2.57,0,.938,.063,1.846,'pass',-.346);
    box(3.9,.116,middle,.163,2.337,.163,wood,.68);
    rubble(3.9,-.028,middle,.389,.19,.386,.77);
    // Pair of ceiling boards over the sleeping rooms. Kitchen and work bays
    // remain open to the purlins when inspected from below.
    select('ceilings');
    for(let i=0;i<2;i++)for(const [z0,z1]of [[back,middle],[middle,porch]]){
      const x=X[i]+1.4,z=(z0+z1)/2;
      box(x,2.356,z,2.707,.058,z1-z0-.097,paper,.8);
      for(const sign of signs){
        box(x+sign*1.298,2.285,z,.088,.103,z1-z0-.102,wood,.65);
        box(x,2.289,z+sign*((z1-z0)*.5-.094),2.53,.086,.084,wood,.67);
      }
    }
  }

  function basin(x,y,z,r,h,c,s=1,n=12){
    turn(x,y,z,r,h,[[.55,0,.64],[.55,.093],[.71,.223],[.979,.8],[1,1],[.913,1],[.877,.791],[.725,.392],[.496,.181,.79]],c,s,n);
  }
  function jar(x,y,z,r,h,lid=true,s=.82,n=12){
    turn(x,y,z,r,h,[[.56,0],[.62,.109],[.88,.45],[1,.693],[.957,.795],[.696,.892],[.647,.926],[.703,.943],[.731,.992],[.61,1]],glaze,s,n);
    hoop(x,y+h*.694,z,r*1.02,r*.026,0x9e6941,s,n);
    if(lid){
      turn(x,y+.988*h,z,r*.801,h*.109,[[.998,0],[1,.41],[.778,.864],[.5,1]],glaze,s*.83,n);
      disk(x,y+1.094*h,z,r*.14,r*.113,0x61351e,.83,8,r*.185);
    }else disk(x,y+h,z,r*.59,.0018,black,.52,n);
  }
  function sieve(x,y,z,r,c=weave){
    turn(x,y,z,r,r*.324,[[.86,0],[.948,.73],[1,.95],[.992,1],[.934,.98],[.811,.131]],c,.96,16);
    hoop(x,y+r*.318,z,r*1.007,r*.032,wood,.91,16);
  }
  function bowlStack(x,y,z,r,n,c=porcelain){
    for(let i=0;i<n;i++)basin(x,y+i*r*.467,z,r,r*.759,c,1,i===n-1?12:9);
    const a=y+r*((n-1)*.467+.61),tone=c===porcelain?0x527b83:0x8d6134;
    turn(x,a,z,r,r*.035,[[.987,0],[.991,1]],tone,1,12,0);
    if(c===porcelain)turn(x,a+r*.065,z,r,r*.021,[[.995,0],[.998,1]],tone,.93,12,0);
  }
  function legs(x,y,z,w,d,h,c=wood){
    for(const s of signs)for(const q of signs){
      const u=x+s*w*.396,v=z+q*d*.34;
      box(u,y,v,.042,h,.042,c,.71);
      box(u,y,v,.064,.025,.061,c,.8);
    }
    for(const q of signs)box(x,y+h-.063,z+q*d*.344,w*.837,.056,.033,c,.73);
    for(const s of signs)box(x+s*w*.39,y+h-.071,z,.034,.061,d*.667,c,.68);
  }
  function table(x,y,z,w,d,h){
    legs(x,y,z,w,d,h-.026);
    plank(x,y+h-.033,z,w,.033,d,wood,.96);
    for(const s of signs){
      box(x,y+h,z+s*(d*.5-.014),w-.017,.018,.023,wood,.6);
      box(x+s*(w*.5-.015),y+h,z,.023,.017,d-.04,wood,.63);
    }
  }
  function meal(){
    const x=-.017,z=.081,y=.361;
    shadow(x,y,z,.84,.653);
    table(x,y,z,.819,.622,.237);
    const board=y+.237;
    for(const sign of signs){
      const u=x+sign*.273;
      basin(u,board,z+.081,.1,.058,porcelain);
      disk(u,board+.049,z+.081,.088,.016,0xece0bb,1,12,.067);
      for(let j=0;j<25;j++){
        const t=rand()*tau,v=range(.018,.061);
        disk(u+sin(t)*v,board+.065,z+.081+cos(t)*v,.007,.002,0xfff4d3,1,5);
      }
      basin(u,board,z-.104,.081,.058,brass);
      disk(u,board+.042,z-.104,.067,.004,0x78412a,.94);
      for(let i=0;i<2;i++)rod([u+.058,board+.007,z+.226+i*.014],[u-.176,board+.007,z+.207+i*.014],.0046,brass,.87,6,.003);
      for(const v of [.081,-.104])shadow(u,board,z+v,.124,.122,.98);
    }
    for(const v of [-.15,.043]){
      basin(x,board,z+v,.084,.042,porcelain);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        box(x+.029*sin(a),board+.012+j*.002,z+v+.029*cos(a),.039,.022,.04,
          pick(v>0?[0xc14e21,0xf6c471,0xcf7b32]:[0x83974d,0x698452,0x415534]));
      }
    }
  }

  function kitchen(){
    select('supper');
    meal();
    // A clay fire bowl at the edge where the family steps out of the shoes.
    const x=1.086,z=1.946;
    shadow(x,.361,z,.411,.423);
    turn(x,.361,z,.245,.166,[[.75,0],[.867,.138],[1,.86],[.956,1],[.791,1],[.638,.357]],soil,.96,16);
    disk(x,.422,z,.164,.018,ash,.73,14);
    for(let i=0;i<33;i++){
      const a=rand()*tau,d=range(.021,.138);
      rubble(x+d*cos(a),.438,z+d*sin(a),.063,range(.033,.066),.049,.96,
        pick([ash,ash,0xc4451d,0xe57529,0xffad46]),5);
    }
    for(let j=0;j<3;j++){
      const a=j*tau/3;
      rubble(x+.127*cos(a),.46,z+.127*sin(a),.109,.091,.099,.66,soil,6);
    }
    turn(x,.54,z,.145,.124,[[.84,0],[.98,.45],[.86,.805],[.99,.825],[1,1],[.85,1],[.801,.38]],glaze,.52,15);
    disk(x,.618,z,.123,.012,0x704326,.86);
    for(const side of signs)box(x+.15*side,.624,z,.05,.021,.036,iron,.84);
    for(let j=0;j<18;j++){
      const a=rand()*tau,r=range(.007,.097);
      disk(x+cos(a)*r,.629,z+sin(a)*r,.013,.004,pick([0x8a8e44,0xdc8033,0xedcf87]),.95,6);
    }
    select('drying');
    // Circular bent twig with crossed cords and slender strips of pitch pine.
    // The ties are lashed directly around a short cross rail over the brazier.
    rod([1.08,2.47,1.946],[1.695,2.514,1.946],.032,wood,.72,8);
    const tray=1.614;
    for(let j=0;j<3;j++){
      const a=tau*j/3;
      rod([x+.314*cos(a),tray+.005,z+.314*sin(a)],[1.105,2.478,1.946],.009,ochre,.84,5);
    }
    hoop(x,tray,z,.33,.016,wood,.9,20);
    for(let i=-4;i<=4;i++){
      const u=i*.066,v=Math.sqrt(.313*.313-u*u);
      rod([x+u,tray-.004,z-v],[x+u,tray-.004,z+v],.006,ochre,.91,5);
      rod([x-v,tray+.004,z+u],[x+v,tray+.004,z+u],.006,ochre,.96,5);
    }
    for(let j=0;j<11;j++){
      const u=(j%6-2.5)*.043,y=tray+.024+floor(j/6)*.034+.0003*(j%6);
      beam([x-.193,y,z+u],[x+range(.165,.224),y,z+u+range(-.006,.006)],.035,.035,wood,range(.65,1));
    }
    select('shelf');
    // Four levels of the Jowang storage shelf, from jars to wooden bowls.
    const a=-.888,b=1.474,c=(a+b)*.5,backZ=-2.632;
    for(const u of [a,b,c])for(const v of [-2.813,-2.424]){
      box(u,.361,v,.054,1.401,.054,wood,.83);
      box(u,.349,v,.074,.068,.074,wood,.74);
    }
    for(const [i,y] of [.498,.928,1.309,1.707].entries()){
      plank(c,y-.038,backZ,b-a+.157,.038,.464,wood,.93);
      box(c,y-.033,-2.393,b-a+.181,.073,.023,wood,.73);
      for(const u of [a,b,c])rod([u,y,-2.391],[u,y,-2.376],.008,black,.8,6);
      box(c,y,-2.851,b-a,.069,.031,wood,.64);
      for(const u of [a,b])box(u,y-.026,backZ,.028,.073,.427,wood,.66);
      if(i===0){
        for(const [u,r,h]of [[-.663,.133,.253],[-.31,.171,.326],[.054,.143,.269],[.543,.151,.291],[.909,.166,.319],[1.253,.14,.236]]){
          shadow(u,y,backZ,r*1.38,r*1.21);
          jar(u,y,backZ,r,h,true,range(.6,1));
        }
      }else if(i===1){
        for(let j=0;j<5;j++){
          const u=-.746+j*.222,r=range(.081,.102);
          jar(u,y,backZ+.058,r,range(.173,.241),true,.88,10);
          shadow(u,y,backZ+.058,r*1.32,r*1.37);
        }
        for(let j=0;j<4;j++)bowlStack(.471+j*.266,y,backZ,.113,j===1?4:3,j%2?0xbe8c59:porcelain);
      }else if(i===2){
        for(const [j,u] of [-.694,-.357,.015,.525,.83,1.201].entries()){
          const r=j===1||j===5?.147:.118;
          bowlStack(u,y,backZ,r,(j%3)+2,j===2||j===4?brass:porcelain);
          shadow(u,y,backZ,r*1.31,r*1.31);
        }
      }else{
        basin(-.614,y,backZ,.206,.145,wood,.85);
        sieve(-.134,y,backZ,.212);
        table(.84,y,backZ,.762,.361,.189);
        basin(.788,y+.189,backZ,.137,.104,wood,.84);
      }
    }
    shadow(c,.361,backZ,1.48,.469,.88);
    // The higher rack spans the two doorways into the living quarters.
    plank(-.829,2.024,-.301,.354,.043,3.696,wood,.74);
    for(const z of [-2.068,-.245,1.352]){
      box(-.851,1.97,z,.39,.066,.051,wood,.61);
      beam([-1.022,1.82,z],[-.718,1.988,z],.035,.046,wood,.64);
    }
    for(const z of [-1.38,.702]){
      table(-.833,2.067,z,.318,.58,.177);
      basin(-.835,2.245,z,.117,.083,wood,.83,10);
    }
    for(const z of [-.78,-.397,.028])sieve(-.836,2.067,z,.169);
    // Wood and gourd utensils hang on pegs just beside the water jar.
    box(1.994,1.644,-2.819,.786,.066,.075,wood,.72);
    for(const [i,u] of [1.723,1.938,2.168].entries()){
      const bottom=1.216+i*.044;
      rod([u,1.673,-2.811],[u,1.681,-2.66],.015,wood,.95,6);
      path([[u-.014,1.603,-2.701],[u-.02,1.681,-2.683],[u,1.702,-2.676],[u+.017,1.682,-2.676],[u+.015,1.594,-2.69]],.005,ochre,1,4);
      rod([u,bottom,-2.637],[u,1.61,-2.693],.017,wood,.94,7,.019);
      turn(u,bottom-.091,-2.622,.084,.105,[[.37,0],[.77,.23],[1,.63],[.96,.952],[.913,1],[.82,.74],[.59,.324]],ochre,.95,10);
    }
    // Fuel, bellows-free. Clear of the walking strip past the hearth.
    select('range');
    for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
      const z=.929+i*.107+j*.054;
      rod([1.79,.06+j*.095,z],[range(2.151,2.313),.061+j*.095,z],.055,wood,range(.63,.91),7,.053);
    }
    shadow(2,0,1.09,.498,.31);
    sieve(2.096,0,2.412,.271);
    for(let j=0;j<13;j++){
      const t=tau*j/13;
      rubble(2.096+.16*cos(t),.009,2.41+.164*sin(t),.091,.092,.082,.92,ochre,7);
    }
    shadow(2.096,0,2.412,.4,.376);
  }
  function trunk(x,y,z,w,h,d){
    const f=z+d/2;
    box(x,y+.049,z,w,h-.092,d,wood,.64);
    for(const side of signs){
      const u=x+side*w*.469;
      for(const v of [z-d*.384,z+d*.384])box(u,y,v,.057,.091,.059,wood,.6);
      box(x+side*w*.453,y+.087,f+.005,.046,h-.16,.034,wood,.49);
      box(x+side*w*.265,y+.219,f+.017,.095,.062,.021,iron,.83);
      pull(x+side*w*.265,y+.244,f+.023,.93);
    }
    for(const v of [y+.06,y+h-.106])box(x,v,f+.008,w+.008,.041,.029,wood,.45);
    for(const u of [x-.063,x+.063])box(u,y+h-.167,f+.031,.01,.143,.009,brass,.71);
    box(x,y+h-.145,f+.024,.116,.139,.013,iron,.92);
    rod([x,y+h-.082,f+.042],[x,y+h-.082,f+.057],.03,brass,.88,10);
    plank(x,y+h-.048,z,w+.039,.048,d+.027,wood,.87);
  }
  function quilt(x,y,z,w,h,d,c){
    function ring(y,k){
      const a=w/2-k,b=d/2-k,r=h*.366;
      return [[-a+r,b],[a-r,b],[a,b-r],[a,-b+r],[a-r,-b],[-a+r,-b],[-a,-b+r],[-a,b-r]].map(([u,v])=>[x+u,y,z+v]);
    }
    const a=ring(y,h*.216),b=ring(y+h*.266,0),e=ring(y+h*.711,0),f=ring(y+h,h*.225);
    const uv=f.map(([u,,v])=>[.5+(u-x)/w,.5+(v-z)/d]);
    join(a,b,c,.72);join(b,e,c,.91);join(e,f,c,.99);
    face(a,c,.67,uv);face(f,c,1,uv);
    for(const dx of signs)rod([x+dx*(w*.5-.086),y+h*.463,z+d*.498],[x+dx*(w*.5-.086),y+h*.463,z-d*.49],.006,0xdabc83,.92,5);
  }
  function living(){
    select('settled');
    const f=.359;
    // Folded bedding on the chest. The back storeroom keeps grain and pots.
    for(const [x,z]of [[-5.959,.146],[-1.899,-.701]]){
      shadow(x,f,z,1.157,.73,.92);
      trunk(x,f,z,1.245,.515,.584);
      for(const [i,c]of [0xba7341,0x832f2b,cloth].entries())
        quilt(x+.024*i,f+.516+.133*i,z,1.057,.133,.561,c);
      quilt(x+.21,f+.915,z,.452,.146,.267,0xe2c37c);
      quilt(x-.273,f+.915,z,.417,.128,.251,cloth);
    }
    for(const [x,z,r]of [[-6.142,-2.412,.296],[-5.415,-2.414,.319],[-4.767,-2.421,.228],[-6.235,-1.78,.239],[-6.23,-1.18,.267]]){
      jar(x,f,z,r,1.72*r,true,.77,12);shadow(x,f,z,r*1.55,r*1.39);
    }
    for(const [x,z]of [[-4.324,-.733],[-4.329,-1.342],[-4.325,-1.955]]){
      turn(x,f,z,.259,.445,[[.918,0],[.999,.216],[.94,.797],[.85,.967],[.782,1]],weave,.86,12);
      sieve(x,f+.443,z,.235);
      shadow(x,f,z,.375,.375);
    }
    // A low desk facing a quiet, hand-painted mountain scroll.
    const x=-1.953,z=.229;
    const y=f+.246;
    table(x,f,z,.98,.488,.246);shadow(x,f,z,.821,.439);
    box(x,1.011,-.161,.637,1.168,.015,0x685748,.92);
    box(x,1.079,-.15,.58,.979,.008,paper,.99);
    quad([x-.247,1.156,-.139],[x+.247,1.156,-.139],[x+.247,1.984,-.139],[x-.247,1.984,-.139],ink,.98,across);
    for(const h of [1.012,2.17])rod([x-.387,h,-.143],[x+.387,h,-.143],.023,wood,.68,9);
    path([[x-.255,2.18,-.141],[x,2.337,-.162],[x+.255,2.18,-.141]],.005,ochre,.86,5);
    for(let i=0;i<3;i++){
      const u=x-.271+.012*i,v=z+.047;
      box(u,y+i*.033,v,.291,.032,.241,0xe9d5aa,.91);
      box(u,y+i*.033+.026,v,.299,.007,.249,i%2?0x49616a:0x9a6d3c,.95);
      for(let j=0;j<5;j++)box(u-.129,y+i*.033+.027,v-.094+j*.047,.043,.008,.005,0xf7d9a8,.96);
    }
    plank(x+.112,y,z+.112,.223,.026,.121,0x353633);
    disk(x+.154,y+.025,z+.111,.044,.005,0x111722,1,11);
    turn(x+.309,y,z-.063,.057,.134,[[.93,0],[1,.94],[.89,1],[.787,.91]],wood,.77,10);
    for(let i=0;i<5;i++){
      const a=i*tau/5,d=.041+rand()*.035,b=.247+rand()*.074;
      const top=[x+.309+d*cos(a),y+b,z-.063+d*sin(a)];
      rod([x+.309+.013*cos(a),y+.115,z-.063+.013*sin(a)],top,.0057,ochre,1,5);
      rod(top,add(top,[.021*cos(a),.044,.021*sin(a)]),.009,black,.89,5,.0016);
    }
    quilt(-1.983,f,.927,.586,.056,.483,cloth);
    for(const j of [0,1,2]){
      plank(-3.648,f+.028+j*.243,.129,.315,.027,.47,wood,.78);
      for(let i=0;i<4;i++){
        if(j===2)break;
        const c=pick([0x9b6441,0xbc9459,0x52645f]);
        box(-3.647,f+.056+j*.243+i*.037,.121,.216,.034,.333,0xe5d6ba);
        box(-3.647,f+.084+j*.243+i*.037,.121,.224,.008,.345,c);
      }
    }
    for(const u of [-3.776,-3.519])for(const v of [-.072,.33])box(u,f,v,.031,.548,.031,wood,.61);
  }

  function byre(){
    select('byre');
    // Riven boards fall slightly towards the outer wall of the byre.
    const height=x=>.162-(x-3.99)*.032;
    for(const x of [4.12,5.38,6.49])
      box(x,.007,1.328,.167,height(x)-.057,2.934,wood,.54);
    for(let j=0;j<14;j++){
      const z=-.143+j*.21;
      ramp(3.994,6.604,z,z+.202,x=>height(x)-.059,height,wood,range(.56,.88));
    }
    for(let j=0;j<5;j++){
      const z=.257+j*.453;
      ramp(4.39,6.316,z-.23,z+.224,height,x=>height(x)+.014+.008*sin(j+1),reed,range(.69,.86));
    }
    for(let i=0;i<287;i++){
      const x=range(4.39,6.274),z=range(.1,2.243),a=range(-1.4,1.4),l=range(.05,.239);
      const u=l*cos(a),v=l*sin(a),c=pick([0xc5a354,0xa47837,0xd6b765,0x96672d]);
      const y=height(x)+.015;
      quad([x-u,y+.032*u,z-v],[x-u+.024,y+.032*u+.004,z-v-.01],
        [x+u+.024,y-.032*u+.009,z+v-.01],[x+u,y-.032*u+.012,z+v],c,.91);
    }
    // The log trough is the boundary with the kitchen. Its two saddles,
    // hollowed centre and taller animal side remain visible from either end.
    for(const z of [.106,2.62]){
      rubble(3.928,-.016,z,.636,.209,.522,.72);
      box(3.925,.174,z,.486,.174,.168,wood,.65);
      for(const sign of signs)box(3.925+sign*.199,.293,z,.079,.176,.137,wood,.7);
    }
    const shape=[[-.235,.665],[-.224,.492],[-.169,.39],[-.11,.337],[.122,.337],[.191,.415],[.248,.56],[.25,.747],[.183,.742],[.156,.543],[.094,.465],[-.078,.465],[-.152,.551],[-.175,.659]];
    const trough=z=>shape.map(([dx,y])=>[3.921+dx,y,z]);
    const ends=[trough(-.062),trough(2.788)];
    join(...ends,wood,.72,true);
    for(const [j,p]of ends.entries()){
      const t=trough(j?2.697:.029);
      for(let i=8;i<13;i++){
        const a=[3.921,.59,p[i][2]],b=[3.921,.59,t[i][2]];
        face([p[i],p[i+1],a],grain,.84);face([t[i],t[i+1],b],wood,.61);
      }
      face([p[13],p[8],[3.921,.59,p[8][2]]],grain,.89);
      face([t[13],t[8],[3.921,.59,t[8][2]]],wood,.71);
      quad(p[13],p[8],t[8],t[13],wood,.89);
      for(const [u,v,a,b]of [[0,13,12,1],[1,12,11,2],[2,11,10,5],[2,5,4,3],[5,10,9,6],[6,9,8,7]])
        quad(p[u],p[v],p[a],p[b],grain,.74);
    }
    for(let j=0;j<43;j++){
      const x=3.898+range(-.05,.061),z=range(.13,2.198);
      rubble(x,.464,z,.142,range(.036,.086),.144,.76,reed,5);
    }
    for(const z of [.248,1.321,2.423]){
      rod([4.162,.674,z],[4.193,.674,z],.026,iron,.64,8);
      const loop=seq(13,j=>[4.184+.013*sin(j*PI/6),.609+.077*cos(j*PI/6),z+.05*sin(j*PI/6)]);
      path(loop,.008,0x503723,.92,5);
    }
    select('farmRack');
    // A rack spanning the two walls holds a wooden fork and a rake.
    for(const z of [.456,1.437,2.22])
      rod([3.88,2.01,z],[6.699,2.01,z],.036,wood,.62,8);
    for(const z of [.46,2.226]){
      rod([3.947,2.009,z],[3.946,2.489,z],.014,wood,.86,6);
      box(6.615,1.922,z,.093,.068,.168,wood,.6);
    }
    box(3.941,2.012,1.346,.109,.068,3.114,wood,.66);
    for(const [j,x]of [5.78,6.092].entries()){
      rod([x,2.061,.257],[x+.041,2.061,2.361],.021,wood,.85,7);
      rod([x-.127,2.066,.306],[x+.139,2.066,.306],.027,wood,.71,7);
      for(let i=0;i<5;i++){
        const p=x+(i-2)*.055;
        rod([p,2.065,.306],[p,j?2.049:2.164,j?-.011:.251],.012,iron,.89,6,.007);
      }
    }
    select('byre');
    // Coiled straw tether on the parting wall.
    rod([5.417,1.65,-.191],[5.417,1.65,-.034],.024,wood,.95,8);
    for(let j=0;j<4;j++){
      const loop=seq(15,i=>[5.417+(.138+j*.009)*sin(i*PI/7),1.404+.262*cos(i*PI/7),-.114+.012*j]);
      path(loop,.011,ochre,.83,5);
    }
    path([[5.439,1.662,-.07],[5.536,1.539,-.069],[5.532,.873,-.051],[5.573,.854,-.057]],.011,ochre,.87);
  }
  function mill(){
    select('millet');
    // The pestle (far end), transverse axle and twin treads are one lever.
    const z=-1.544,axis=5.138,x=6.042;
    const y=q=>.427+.163*(q-axis);
    shadow(x,0,z,.541,.507);
    turn(x,0,z,.373,.169,[[.918,0],[1,.395],[.898,.892],[.774,1],[.651,.985],[.545,.786],[.337,.184]],stone,.92,15);
    disk(x,.043,z,.163,.009,0xc4a666,.9,13);
    for(let i=0;i<49;i++){
      const a=i*tau/49,r=range(.091,.155);
      disk(x+cos(a)*r,.051,z+sin(a)*r,.009,.007,0xf1ce86,.86,5);
    }
    for(const sign of signs){
      const v=z+sign*.231;
      rubble(axis,-.013,v,.351,.104,.298,.82);
      box(axis,.057,v,.208,.37,.141,wood,.65);
      for(const u of [-.073,.073])box(axis+u,.392,v,.064,.126,.145,wood,.7);
      beam([axis,y(axis),z],[4.157,y(4.157),z+sign*.313],.133,.141,wood,.82);
      rod([axis-.01,y(axis)+.097,z+sign*.342],[axis+.008,y(axis)-.068,z+sign*.342],.015,wood,.66,5);
      plank(4.281,y(4.281)+.061,z+sign*.278,.236,.027,.161,wood,.75);
    }
    rod([axis,y(axis),z-.396],[axis,y(axis),z+.396],.054,wood,.94,10);
    rod([axis-.104,y(axis-.104),z],[x+.147,y(x+.147),z],.117,wood,.83,10,.135);
    rod([x,.052,z],[x,y(x)+.19,z],.073,wood,.98,10,.061);
    rod([x,.052,z],[x,.181,z],.077,iron,.85,10);
    for(const u of [x-.168,x-.205])hoop(u,y(u)+.118,z,.021,.006,wood,.83,8);
    // A raised handhold leaves both feet free.
    for(const v of [z-.579,z+.575]){
      rod([4.522,0,v],[4.522,1.28,v],.043,wood,.76,9,.036);
      rubble(4.522,-.009,v,.243,.1,.241,.87);
    }
    rod([4.522,1.246,z-.671],[4.522,1.246,z+.668],.044,wood,.91,9);
    plank(5.267,1.397,-2.633,2.246,.045,.431,wood,.83);
    for(const u of [4.454,5.401,6.096]){
      box(u,1.344,-2.656,.047,.064,.441,wood,.66);
      beam([u,1.087,-2.882],[u,1.377,-2.489],.051,.057,wood,.71);
    }
    for(const [u,r]of [[4.53,.174],[4.992,.216],[5.504,.231],[6.049,.199]]){
      sieve(u,1.442,-2.611,r);
      shadow(u,1.442,-2.611,r*1.28,r*1.19);
    }
    for(let j=0;j<2;j++){
      const u=5.443+j*.445,v=-2.581;
      turn(u,0,v,.197,.392,[[.683,0],[1,.19],[.91,.68],[.425,.819],[.366,.856],[.496,1]],weave,.87,10);
      hoop(u,.333,v,.081,.014,wood,.76,8);shadow(u,0,v,.318,.267);
    }
  }

  // A five-purlin frame is one documented option for a broad roof.
  // All four hips are straight over the posts. Slight waves are limited to
  // the thatch where the straw has settled, leaving the rafter seats level.
  const ridge=3.77,dip=.452,mid=1.465,eave=3.78;
  const beamY=s=>2.73+dip*(front-s),rafterY=s=>beamY(s)+.159;
  function assembly(){
    select('purlins');
    const pole=(s,x0,z0,x1,z1,r)=>{
      const y=beamY(s);
      rod([x0,y,z0],[x1,y,z1],r,wood,.83,12);
    };
    pole(0,-3.998,0,3.998,0,.108);
    for(const q of signs){
      pole(front,-6.862,front*q,6.862,front*q,.098);
      pole(mid,-5.287,mid*q,5.287,mid*q,.099);
      pole(front,q*6.7,-3.051,q*6.7,3.051,.097);
      pole(mid,q*(ridge+mid),-1.561,q*(ridge+mid),1.561,.098);
      box(0,2.407,q*front,13.523,.096,.153,wood,.66);
      box(q*6.7,2.397,0,.156,.108,5.904,wood,.66);
      box(q*(ridge+mid),3.142,0,.156,.17,3.206,wood,.71);
      beam([q*3.851,2.552,0],[q*6.773,2.552,0],.174,.217,wood,.76);
      box(q*(ridge+mid),2.655,0,.153,.544,.161,wood,.83);
      box(q*(ridge+mid),3.067,0,.174,.083,.491,wood,.69);
      for(const s of signs)
        beam([q*(ridge+mid),2.857,s*.068],[q*(ridge+mid),3.162,s*.578],.095,.099,wood,.77);
    }
    for(const x of X){
      beam([x,2.545,-3.146],[x,2.545,3.146],.201,.216,wood,.87);
      for(const side of signs){
        const z=side*front;
        box(x,2.358,z,.172,.081,.532,wood,.68);
        box(x,2.425,z,.513,.088,.184,wood,.83);
        box(x,2.501,side*3.151,.119,.089,.03,wood,.81);
        rod([x-.115,2.53,z],[x+.115,2.53,z],.021,wood,.83,6);
      }
      if(abs(x)>4)continue;
      for(const sign of signs){
        const z=sign*mid;
        box(x,2.65,z,.15,.504,.151,wood,.88);
        box(x,3.076,z,.176,.085,.396,wood,.74);
        beam([x,2.659,z+sign*.462],[x,2.959,z+sign*.062],.093,.089,wood,.76);
      }
      beam([x,3.229,-1.692],[x,3.229,1.692],.165,.171,wood,.89);
      box(x,3.31,0,.154,.589,.156,wood,.79);
      box(x,3.878,0,.22,.091,.356,wood,.91);
      for(const q of signs)
        beam([x,3.301,.694*q],[x,3.765,q*.06],.118,.115,wood,.77);
    }
    // The lath supporting the back edge of the fodder rack is housed in
    // the transverse beam, above the separate door to the pounding room.
    box(3.936,2.391,1.369,.164,.081,3.241,wood,.75);
    for(const q of signs){
      select(q<0?'backRafters':'frontRafters');
      const rafter=(x0,z0,x1,z1,t,r=.059)=>{
        const y=rafterY(t),yt=rafterY(eave-.072),n=8;
        rod([x0,y,z0],[x1,yt,z1],r,wood,range(.73,.89),n,r*.942);
      };
      for(let j=-12;j<=12;j++){
        const x=j*.302;
        rafter(x,-.012*q,x,(eave-.072)*q,0);
      }
      for(const u of signs){
        rafter(u*ridge,0,u*(ridge+eave-.072),q*(eave-.072),0,.085);
        for(let i=0;i<12;i++){
          const t=.151+i*.297;
          rafter(u*(ridge+t),q*(t-.024),u*(ridge+t),q*(eave-.072),t);
          rafter(u*(ridge+t-.024),q*t,u*(ridge+eave-.072),q*t,t);
        }
      }
      // A narrow eaves board and crossed strips that carry the packed roof bed.
      select(q<0?'backLaths':'frontLaths');
      // Packed infill below the rafter seats seals the deep eaves.
      box(0,2.419,q*2.861,13.323,.531,.091,mud,.54);
      for(const u of signs)box(u*6.644,2.422,q*1.43,.092,.521,2.859,mud,.51);
      for(let j=0;j<13;j++){
        const s=.181+.287*j,t=rafterY(s)+.07,r=ridge+s;
        beam([-r,t,q*s],[r,t,q*s],.051,.043,wood,.76);
        for(const u of signs)beam([u*r,t,q*.0015],[u*r,t,q*s],.045,.041,wood,.76);
      }
      const e=3.638,r=ridge+e,t=rafterY(e)+.07;
      box(0,t-.026,e*q,r*2+.066,.057,.16,wood,.67);
      for(const u of signs)box(u*r,t-.024,q*e*.5,.16,.058,e+.03,wood,.71);
    }
  }
  function roof(){
    // Each half is complete in section, down to the lath and packed clay.
    const wave=(x,z)=>.017*sin(6*x-1.2*z)+.008*cos(11*z+2*x)+.007*sin(13*x+9*z);
    const height=(x,z,s)=>{
      const d=max(0,(s-3.386)/.394);
      return rafterY(s)+.39+.093*sin(PI*s/eave)-.107*pow(d,2.8)+wave(x,z);
    };
    function roofSide(q,side){
      const wide=side===0,parts=wide?10:3,div=10,count=parts*div;
      const index=(p,s)=>{
        const t=p/count;
        return wide?[(ridge+s)*(2*t-1),q*s]:[side*(ridge+s),q*s*t];
      };
      const across=(s,mode)=>seq(count+1,i=>{
        const [x,z]=index(i,s),f=wave(x*2,z*2);
        const low=rafterY(s);
        if(mode===0)return [x,low+.086,z];
        if(mode===1)return [x,low+.168,z];
        if(mode===2)return [x,low+.193-abs(f),z];
        const y=height(x,z,s);
        return [x,y,z];
      });
      const coords=(i,v,w)=>[[i%div/div,v],[(i%div+1)/div,v],[(i%div+1)/div,w],[i%div/div,w]];
      function strip(a,b,v,w,tile,light){
        for(let i=0;i<count;i++){
          const s=typeof light==='function'?light(i):light;
          quad(a[i],a[i+1],b[i+1],b[i],tile,s,coords(i,v,w));
        }
      }
      const start=wide?0:.022;
      const edge=across(eave,3),fold=across(eave-.019,2),foot=across(eave-.113,1);
      const under=across(eave-.128,0),top=across(start,0),brow=across(start,1);
      const rows=[start,.235,.58,.927,1.33,1.682,2.092,2.445,2.847,3.189,3.427,3.591,3.697,eave];
      const strips=rows.map(s=>across(s,3));
      for(let j=1;j<strips.length;j++){
        const c=rows[j]/eave,b=rows[j-1]/eave;
        strip(strips[j-1],strips[j],b,c,reed,i=>{
          const center=.903+.063*sin(i*.4)+.025*cos(i*1.7);
          const level=j===strips.length-1?.73:1;
          return [center,center,center*level,center*level];
        });
      }
      strip(edge,fold,.61,.99,reed,[.79,.79,.47,.47]);
      strip(fold,foot,.72,.99,reed,.535);
      strip(foot,under,.56,.84,soil,.73);
      strip(under,top,1,0,weave,.45);
      if(wide){
        if(q<0){
          strip(top,brow,0,.42,soil,.76);
          strip(brow,strips[0],.07,.6,reed,.81);
        }
      }else{
        const layers=[top,brow,strips[0]];
        const points=[[side*ridge,rafterY(0)+.086,0],[side*ridge,rafterY(0)+.168,0],[side*ridge,height(side*ridge,0,0),0]];
        for(const j of [0,2])for(let i=0;i<count;i++)face([points[j],layers[j][i],layers[j][i+1]],j?reed:soil,.87);
        if(q>0)return fringe();
        quad(points[0],layers[0][0],layers[1][0],points[1],soil,.79);
        quad(points[1],layers[1][0],layers[2][0],points[2],reed,.9);
        const trace=[...strips.map(p=>p[0]),fold[0],foot[0],under[0]];
        const core=[side*(ridge+start),rafterY(start)+.168,0];
        for(let j=1;j<trace.length;j++)face([core,trace[j-1],trace[j]],reed,.77);
        face([core,under[0],top[0]],soil,.81);
      }
      // Small, uneven bundles at the edge break up the silhouette.
      function fringe(){
        for(let i=0;i<count*4;i++){
          const a=rand()*count,p=floor(a),t=a-p;
          const b=mix(edge[p],edge[p+1],t),f=mix(fold[p],fold[p+1],t);
          const dx=wide?range(-.021,.019):side*.023,dz=wide?q*.026:range(-.029,.019);
          const k=wide?[.023,0,0]:[0,0,.024];
          face([add(b,[dx,-.005,dz]),add(f,[dx,range(-.075,.009),dz]),add(add(f,k),[dx,-.017,dz])],
            pick([0xb58248,0xb88947,0xcead63,0xa27239]),range(.66,1));
        }
      }
      fringe();
    }
    for(const q of signs){
      select(q<0?'thatchBack':'thatchFront');
      roofSide(q,0);roofSide(q,-1);roofSide(q,1);
      // Lengthwise binding courses and down-slope lashings on both hips.
      const cord=0x75542e;
      function bind(x0,z0,x1,z1,s0,s1,n,c=cord,extra=0){
        const points=seq(n+1,i=>{
          const t=i/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t),s=lerp(s0,s1,t);
          return [x,height(x,z,s)+.013+extra,z];
        });
        path(points,.014,c,.95,5);
        // The downward ties wrap around the eaves board. Their free end
        // turns back into the straw instead of projecting into the air.
        if(s1===eave&&s0<s1){
          const a=points[n],dx=abs(x1)>ridge+eave-.01?Math.sign(x1):0;
          const dz=abs(z1)>eave-.01?Math.sign(z1):0;
          const pass=(offset,y)=>[x1+dx*offset,y,z1+dz*offset];
          const y=rafterY(3.638);
          path([a,pass(.015,a[1]-.023),pass(.009,y+.112),pass(-.042,y+.044),pass(-.083,y+.038),pass(-.099,y+.068)],.012,cord,.89,5);
        }
      }
      for(const s of [.539,1.247,2.025,2.768,3.455]){
        const r=ridge+s;
        bind(-r,q*s,r,q*s,s,s,round(r*6));
        for(const u of signs)bind(u*r,0,u*r,q*s,s,s,round(s*3+.5));
      }
      for(let j=-4;j<=4;j++){
        const x=j*.824;
        bind(x,.06*q,x*1.059,eave*q,.06,eave,17,0x89673e,.013);
      }
      for(const u of signs){
        bind(u*ridge,0,u*(ridge+eave),q*eave,0,eave,19,0x936137,.011);
        for(let i=1;i<=4;i++){
          const d=i*.744;
          bind(u*(ridge+d),d*q,u*(ridge+d),q*eave,d,eave,11,cord,.009);
          bind(u*(ridge+d),d*q,u*(ridge+eave),d*q,d,eave,11,cord,.01);
        }
      }
    }
    select('crown');
    // Two sloping skirts meet in the braided ridge cap.
    const crest=(x,a)=>{
      const z=.309*sin(a),y=height(x,0,0)+.127-.259*(1-cos(a))-.244*max(0,abs(x)-3.655);
      return [x,y,z];
    };
    let last;
    for(let j=0;j<=52;j++){
      const x=lerp(-4.011,4.011,j/52);
      const p=seq(9,k=>crest(x,(k-4)*.352));
      if(j)join(last,p,reed,j%2?.853:1,true,false);
      else face(p,reed,.78,p.map((_,i)=>[i/8,.5-.43*sin(i/8*PI)]));
      if(j%5===1)path(p.map(v=>add(v,[0,.013,0])),.017,0x7e5b32,.9,5);
      last=p;
    }
    face(last,reed,.78,last.map((_,i)=>[i/8,.5-.43*sin(i/8*PI)]));
  }

  terrain();
  hearthBase();
  chimney();
  stove();
  house();
  living();
  kitchen();
  byre();
  mill();
  assembly();
  roof();
  close();

  const views=[];
  const view=(label,note,position,target,fov,hide=[],mode='orbit')=>{
    views.push({label,note,position,target,fov,hide,mode});
  };
  const exposed=['thatchFront','frontLaths','frontRafters','front','ceilings'];
  const opened=[...exposed,'contactYard','thatchBack','crown','backRafters','backLaths','purlins','frontPosts','drying','farmRack'];
  const section=groupsToShow=>[...groups.keys()].filter(name=>!groupsToShow.includes(name));
  const heated=['flues','mouth','smoke','cover','mouthCap','fire'];
  view(['한 지붕 아래','Under one roof'],
    ['함경도 북부의 겹집입니다. 툇마루가 있는 살림방부터 낮은 외양간 문까지 한 지붕이 덮습니다.',
     'One roof spans this northern Hamgyong house, from the rooms along the porch to the low byre door.'],
    [-11.083,7.264,20.317],[-.133,1.282,0],35.75);
  view(['두 줄로 놓인 방','Two rows of rooms'],
    ['왼쪽 앞줄에 윗방과 새방, 뒤에 고방과 안방을 놓았습니다. 가운데 열린 공간 건너편에 외양간과 방앗간이 있습니다.',
     'On the left, two front rooms back onto a storeroom and an inner room. The byre and mill face them across the open centre.'],
    [-.063,23.26,10.98],[-.133,.654,0],32.6,opened);
  view(['지붕 속 다섯 도리','Five purlins'],
    ['앞쪽 이엉과 서까래를 걷었습니다. 긴 보 위에 짧은 기둥을 세워 지붕을 받치는 오량 구조로 추정해 꾸몄습니다.',
     'The front thatch and rafters lift away. In this proposed five-purlin frame, short posts on the beams carry the roof.'],
    [10.726,9.46,19.84],[-.074,.482,.13],33.94,exposed);
  view(['정주간의 밥상','A meal in the jeongjugan'],
    ['부뚜막과 높이가 같은 정주간에 밥상을 폈습니다. 왼쪽 흙화로인 등디 위에는 둥근 어렁태를 매달아 땔감을 말렸습니다.',
     'The family ate on the warm floor level with the stove. A round rack on the left holds kindling over a clay brazier to dry.'],
    [3.373,1.726,2.713],[.18,.912,-.37],52.7,[],'look');
  view(['조왕덕대의 그릇','The dish shelves'],
    ['뒤벽 선반 아래에 항아리, 그 위에 양념 단지와 사발을 놓고 맨 위에 나무 그릇과 소반을 올렸습니다.',
     'Storage jars sit low on the rear shelves. Condiment pots and stacked bowls fill the middle tiers, with wooden bowls and a low table above.'],
    [.95,1.515,.196],[.388,1.21,-2.52],38,[],'look');
  view(['부뚜막과 아궁이','Tending the fire'],
    ['부엌 바닥보다 한 단 낮은 곳에서 불을 땝니다. 뒷문 옆 통나무 위에는 아가리가 넓은 물드무를 올렸습니다.',
     'A recess below the kitchen floor gives access to the fireboxes. A broad water jar rests on a log by the back door.'],
    [3.496,.819,.84],[1.734,.296,-.389],48,[],'look');
  view(['구들 속 고래','Beneath the floor'],
    ['오른쪽 아궁이에서 나온 열기가 구들장 밑 고래를 따라 흐릅니다. 끝에서 가로로 파 놓은 개자리가 굴뚝과 이어집니다.',
     'Hot gases travel from the fireboxes on the right through channels beneath the stone floor. A cross trench leads to the chimney.'],
    [-1.573,5.852,8.236],[-3.056,.257,-1.027],47.45,section(heated));
  view(['솥 아래 불목','Under the cauldron'],
    ['첫 번째 솥을 반으로 자른 모습입니다. 불목 옆에 흙을 쌓은 턱을 부넘기라 하며, 열기가 구들장 쪽으로 오르게 합니다.',
     'The nearest pot is shown in section. A low ridge of clay beside the fire chamber directs heat up towards the stone slabs.'],
    [3.188,1.015,2.932],[1.373,.049,-.747],33.5,section(['mouth','mouthFloor','fire']));
  view(['새방의 낮은 책상','A writing desk'],
    ['툇마루와 맞닿은 새방에서 손님을 맞기도 했습니다. 낮은 책상과 문방구는 기록을 바탕으로 배치했습니다.',
     'The saebang, a room opening onto the porch, could receive guests. A low desk and writing tools recall descriptions of its furnishings.'],
    [-3.372,1.405,1.888],[-2.009,1.201,.201],55.1,[],'look');
  view(['외양간과 구시','The byre and trough'],
    ['통나무를 파낸 구유를 함경도에서는 구시라고도 불렀습니다. 부엌과 외양간 사이에서 이 구유가 두 공간을 가릅니다.',
     'A hollowed log divides the byre from the kitchen. In Hamgyong this feed trough was also called a gusi.'],
    [5.89,1.54,2.458],[3.764,.739,1.291],59,[],'look');
  view(['디딜방아','The foot-powered mill'],
    ['두 갈래로 갈라진 다리를 밟으면 가로로 끼운 굴대를 중심으로 공이가 들립니다. 발을 떼면 돌확에 담긴 낟알을 찧습니다.',
     'Treading on the forked end raises the pestle as the beam pivots on a cross shaft. Releasing it pounds grain in the stone mortar.'],
    [5.155,1.682,-.394],[5.104,.467,-1.598],61,[],'look');
  return {root,views,caption:[
    '해칠보 민박촌에서 여는 별도 전시입니다. 함경도 민가 기록과 두만강 유역 이주민 주택의 평면도를 바탕으로 옛 겹집을 추정해 만들었습니다.',
    'This separate regional exhibit opens at the Chilbo guesthouses. It interprets Hamgyong housing records and a migrant household plan from the Tumen valley.'
  ]};
}
