// Trampled earth inside the surveyed rectangle. Mottled edges leave
// tufts of the actual underlying cover visible between worn patches.
export const apron=[6,394,245,111],wheel=[262,394,244,111];
export function scuffs(c,art,rand,rut){
  const [u,v,w,h]=art;
  c.save();c.translate(u,v);
  c.beginPath();c.rect(-4,-4,w+8,h+8);c.clip();
  c.clearRect(-4,-4,w+8,h+8);
  function mark(x,y,a,b,k){
    c.fillStyle=k;
    c.fillRect(x,y,a,b);
  }
  const dot=(x,y,r,col)=>{
    c.fillStyle=col;
    c.beginPath();c.ellipse(x,y,r,r*(.4+rand()*.52),rand()*1.3-.65,0,Math.PI*2);c.fill();
  };
  // A short uneven strip swept back from the edge of the road.
  for(let i=0;i<h;i++){
    const t=i/h*2-1;
    const side=w*.5*(1-Math.pow(Math.max(0,1-t*t*t*t),.25));
    const x=side+5+3*Math.sin(i*.18)+rand()*6;
    const a=w-side-11+4*Math.sin(3+i*.24)+rand()*6;
    if(a>x)mark(x,i,a-x,1.5,rut?'#b59b73':'#bba077');
  }
  for(let i=0;i<410;i++){
    const x=rand()*w,y=rand()*h;
    if((x*.0082-1)**4+(y*.018-1)**4<1.026)dot(x,y,1+rand()*6,'#99805b');
  }
  c.globalCompositeOperation='source-atop';
  for(let i=0;i<305;i++){
    dot(rand()*w,rand()*h,4+rand()*17,i%3?'#f7cf921f':'#73503924');
  }
  if(rut){
    for(let i=0;i<2;i++)for(let j=0;j<142;j++){
      const x=j+18,y=16+9*i+14*Math.sin(j*.018+.9);
      mark(x,y,1.3,1.6,'#6c543971');
      if(j%4)mark(x,y+1.7,1,.73,'#e9d2a3a1');
    }
  }
  // Scuffed strips between the sack ends and the edge of a mat.
  for(let i=0;i<12;i++){
    const x=111+12*(i%2)+Math.sin(i*.15)*21,y=i*9;
    dot(x,y,5,'#6b513439');
  }
  for(let i=0;i<1700;i++){
    const x=rand()*w,y=rand()*h;
    mark(x,y,.6+rand()*1.6,.85,i%2?'#75552a64':'#fff2ce77');
    if(i%19===0)mark(x,y-1,1.8,1.1,'#e9e1b8');
  }
  c.restore();
}

const {sin,cos}=Math;
export function apronFloor(g,kind,year,seed){
  const tint=[0xfff6eb,0xece9dc,0xf4eddc,0xfffcfb][(seed>>>4)&3];
  const a=1.99,b=1.445,y=.015;
  g.face([-a,y,b],[a,y,b],[a,y,-b],[-a,y,-b],tint,kind===0?wheel:apron);
  let s=seed;
  const rand=()=>((s=Math.imul(s,1103515245)+12345>>>0)>>>8)/16777216;
  const dry=year==='bare',ripe=year==='autumn';
  const grass=dry?[0xa58153,0xd9bd89]:ripe?[0xc89444,0x968647]:[0x698034,0x9caa4f];
  // Clumps survive behind the sheaves and under the outer corners,
  // where the rake and the two wheels seldom reach.
  for(let i=0;i<9;i++){
    const x=i<6?(i%2?-1.846:1.846):-.76+rand()*1.85;
    const z=i<6?rand()*2.22-1.06:1.293;
    const h=(.075+rand()*.08)*(dry ? .69 : 1);
    for(let j=0;j<8;j++){
      const angle=2.40*j+i,u=cos(angle),v=sin(angle);
      const r=.011+rand()*.05,height=h*(1.1-.062*j);
      const l=x+u*r,n=z+v*r,tx=l+u*.032,tz=n+v*.032;
      const p=[tx+v*.008,height*.69,tz-u*.008],q=[tx-v*.008,height*.69,tz+u*.008];
      const color=grass[j%2];
      g.face([l-v*.011,-.02,n+u*.011],[l+v*.011,-.02,n-u*.011],p,q,color,null,.44);
      g.face(q,p,[tx+u*.061,height,tz+v*.061],null,color);
    }
  }
  for(let i=0;i<(ripe?20:7);i++){
    const x=.844+rand()*.945,z=rand()*2.16-1.16;
    const u=.072+rand()*.106,v=rand()*.18-.09;
    const w=.015+rand()*.022;
    const p=[x,.022,z],q=[x+u,.027,z+v];
    g.face(p,[x+.47*u,.048,z+v*.45-w],q,null,0xd6b378);
    g.face(p,q,[x+.51*u,.049,z+v*.43+w],null,0xe1c188);
  }
}
