// The three sashes share a mullion rhythm. Their curtains, depth and
// opening lights vary so adjacent classrooms do not mirror each other.
export const white=[499,51,0,0];
export const panes=[[4,4,81,56],[91,4,81,56],[178,4,81,56]];
export const tile=[265,4,102,56],rock=[373,4,76,56],door=[455,4,30,56];

export function finish(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=64;
  const ctx=canvas.getContext('2d');
  const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
  rect(0,0,512,64,'#ffffff');
  for(const [i,[x]] of panes.entries()){
    rect(x-2,2,85,60,'#325665');
    rect(x,4,81,56,i===0?'#eff1e1':'#d4e9e9');
    for(let j=0;j<4;j++){
      const u=x+3+j*19,dark=(j+i)%3===1;
      rect(u,7,17,11,'#476571');
      rect(u+1,8,16,8,'#739399');
      rect(u,20,17,37,'#28363b');
      rect(u+1,21,16,35,dark?'#5e797e':'#456167');
      rect(u+1,34,16,22,dark?'#48656a':'#344f55');
      rect(u+1,51,16,5,'#273b40');
      if(i===1||j===3-i){
        for(let m=0;m<3;m++)rect(u+1+m*3,21,3,(m+i)%3+30,
          ['#aabfbd','#859d9f','#9db4b2'][m]);
      }
      if((3*j+2*i)%5===0)rect(u+9,41,7,10,'#71908d');
    }
  }
  rect(263,2,106,60,'#526467');
  let seed=307;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  for(let i=0;i<7;i++){
    const x=264+i*15;
    rect(x,2,12,60,i%2?'#4a5f61':'#43595c');
    rect(x,2,1,60,'#829193');
    rect(x+12,2,1,60,'#2f4547');
    for(let j=0;j<6;j++){
      rect(x,6+j*10,13,1,'#304845');
      rect(x,7+j*10,12,1,'#627173');
    }
  }
  rect(371,2,80,60,'#566060');
  for(let y=2;y<61;y+=12)for(let x=373;x<447;){
    const w=Math.min(450-x,11+Math.floor(rand()*24));
    rect(x,y,w-1,11,['#aca697','#918f83','#a29e94','#86877d'][Math.floor(rand()*4)]);
    rect(x,y,w-1,1,'#bfb9aa');x+=w;
  }
  rect(453,2,34,60,'#153633');
  rect(455,4,30,56,'#45706c');
  for(let j=0;j<3;j++){
    const x=458+j*8;
    rect(x,7,7,31,'#1d3f41');
    rect(x+1,8,5,27,'#749ba0');
    rect(x+1,23,5,12,'#43676c');
  }
  rect(458,41,24,15,'#244945');rect(459,43,23,13,'#3e645d');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
