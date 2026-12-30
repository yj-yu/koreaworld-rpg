// One page for cast concrete, wet soil, the small wakes and the
// different depths of a reed stand. Nothing is taken from a photograph.
export const chalk=[5,5,157,61],mud=[173,5,150,61],water=[335,5,171,61];
export const reeds=[5,78,141,170],thin=[157,77,73,171],plume=[242,77,85,75];
export const cane=[242,165,85,83],road=[339,78,167,73],grass=[339,166,97,83];
export const foam=[443,165,63,61],blank=[489,243,0,0];
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216;
}
export function* print(T){
  const page=document.createElement('canvas'),rand=random(1292285199);
  page.width=512;page.height=256;
  const g=page.getContext('2d');
  function fill(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function stroke(x,y,u,v,size,col){
    g.strokeStyle=col;g.lineWidth=size;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  fill(478,235,24,15,'white');
  for(const b of [chalk,mud,water,road]){
    const [x,y,w,h]=b;
    fill(x-3,y-3,w+6,h+6,b===chalk?'#d4c8af':b===mud?'#85745a':b===road?'#cabca4':'#7e9689');
    for(let i=0;i<847;i++){
      const u=x+rand()*w,z=y+rand()*h;
      const a=.5+rand()*(b===water?9:2.8);
      stroke(u,z,u+a,z+rand()*.93,rand()*1.3,
        i%2?'#442b1c3c':b===water?'#dceff472':'#f5ecce62');
    }
    if(b===road){
      stroke(x,y+1,x+w,y+1,2.1,'#756952');
      stroke(x,y,x,y+h,1.5,'#635844');
      stroke(x+w/2,y,x+w/2,y+h,1.5,'#83755f');
    }
    if(b===chalk)for(let i=0;i<134;i++){
      const u=x+w*rand(),v=y+h*rand();
      stroke(u,v,u+rand()*.95,v+.8+rand()*6.1,.99,'#5c493e29');
    }
    yield;
  }
  for(const art of [reeds,thin,grass]){
    const [x,y,w,h]=art,n=art===grass?19:art===reeds?14:5;
    for(let j=0;j<n;j++){
      const u=x+4+(w-8)*(j+.42+rand()*.33)/n;
      const top=y+7+rand()*h*.318,l=rand()*12-3;
      const mid=u+.22*l,col=[245,194,229,255,177][j%5];
      const tone='rgb('+col+','+col+','+col+')';
      stroke(u,y+h+2,mid,y+h*.55,art===grass?1.9:1.61,'#a59c87');
      stroke(mid,y+h*.55,u+l,top,1.269,tone);
      for(let i=0;i<9;i++){
        const f=(9-i)/10,a=mid+l*f*f*.7,b=top+(y+h*.923-top)*(1-f);
        const k=i%2?1:-1,d=(5+rand()*12)*k;
        const z=Math.max(y+1,b-h*(.064+.082*rand()));
        const q=Math.min(x+w+1,Math.max(x-1,a+d));
        stroke(a,b,q,z,1.83+rand()*1.14,tone);
        stroke(q,z,q+.24*d,z+rand()*6-2,1.28,tone);
      }
    }
    yield;
  }
  for(let i=0;i<8;i++){
    const u=249+i*10,v=84+rand()*31;
    stroke(u,153,u+2,v+6,1.09,'#e3d3a1');
    for(let j=0;j<41;j++){
      const b=v+rand()*19,d=rand()*9-4;
      stroke(u+2,b,u+d,b-2.4-rand()*3,1.23,j%2?'#fbebc1':'#c9a76a');
    }
  }
  fill(239,162,91,89,'#cba161');
  for(let i=0;i<59;i++){
    const u=243+rand()*85;
    stroke(u,164,u+rand()*2-1,249,.96+rand(),i%2?'#856636':'#ecd292');
  }
  for(let i=0;i<89;i++){
    const u=446+rand()*53,z=169+rand()*52;
    stroke(u,z,u+.6+rand()*5,z+.83,.61+rand(),i%3?'#efefddcb':'#c4d5e1a4');
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return map;
}
