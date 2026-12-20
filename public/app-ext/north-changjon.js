// Ribbon windows, rendered end walls and glazed stairs on Changjon Street.
// Paint and night mask follow identical divisions. Distant windows use
// sixteen floors per tile to keep each wall in fewer strips.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  if(cell>=5&&cell<=9){
    const lampsAt=['#ff8d31','#a1d4ff','#f8707c','#28f3cb','#f6ca59'];
    box(0,0,256,256,lamps?lampsAt[cell-5]:'#ffffff');
    return true;
  }
  // At street level use two tall bays across the square. The lower
  // window reflects a row of buildings below the cream transom.
  if(cell===4){
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const x=i*128,y=j*128;
      const rect=(u,v,w,h,c)=>box(x+u,y+v,w,h,c);
      if(lamps){
        rect(7,32,114,82,i===j?'#554733':'#262c34');
        rect(11,38,104,2,i===j?'#a89472':'#474135');
        rect(61,31,6,84,'#0b0e0e');
        for(let k=0;k<5;k++)rect(8+k*22,96+(k*11)%7,22,11,'#191e1d');
        continue;
      }
      rect(0,0,128,128,'#c8c9c3');
      const pane=g.createLinearGradient(0,y,0,y+120);
      for(const [stop,c] of [[0,'#142838'],[.28,'#39556e'],[.56,'#607e91'],[.91,'#243e4c'],[1,'#152b38']])
        pane.addColorStop(stop,c);
      rect(5,0,118,121,pane);
      // A few dim shapes seen through the glass.
      rect(8,37,112,4,'#d6d9bf50');
      for(let k=0;k<8;k++){
        const u=5+k*15,v=73+(i*13+j*17+k*k)%18;
        rect(u,v,15,112-v,'#162a3c62');
        for(let a=0;a<2;a++)rect(u+3+a*7,v+3,4,6,'#a6a9a33c');
      }
      rect(6,98,113,13,'#364446');
      if(i!==j){
        rect(17,55,27,42,'#cec2a01f');
        for(let k=0;k<5;k++)rect(22,63+k*5,14,1,'#c8bcac4d');
      }
      rect(6,108,116,4,'#9eacb1');
      rect(6,112,116,7,'#5d727a');
      rect(6,113,116,1.5,'#2b4354');
      rect(6,2,116,4,'#1e3043');
      for(const k of [6,65])rect(k,6,6,102,'#bad4e027');
      for(const k of [6,29]){
        rect(4,k,119,4,'#1c3749');
        rect(4,k,119,2.6,'#b4c3c5');
        rect(4,k,119,.8,'#f5f5ed');
      }
      for(const u of [3,61,119]){
        rect(u,0,6,119,'#1c3043');
        rect(u,0,4,119,'#becacd');
        rect(u,0,1.4,119,'#f4f6f5');
      }
      rect(0,119,128,1,'#444f54');
      rect(0,120,128,1,'#f2eee3');
      rect(0,126,128,2,'#98958a');
      rect(76,121,1,5,'#8c9394');
    }
    return true;
  }
  const distant=cell>=10,n=distant?16:8;
  const type=distant?Math.max(1,cell-12):cell;
  const punched=type===2,shaft=type===3;
  if(distant)g.scale(.5,.5);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const seed=((i+2)*(i+7)*17+j*(31+j*5)+i*j*19)%109;
    const x=i*32,y=j*32;
    const rect=(u,v,w,h,c)=>box(x+u,y+v,w,h,c);
    const left=punched?8:1,width=32-2*left;
    const head=shaft?1:punched?8:5;
    const pane=shaft?29:punched?14:18;
    if(lamps){
      if((!shaft&&(seed%13===3||seed%19===8))||(shaft&&seed%8===4)){
        const c=seed%5===1?'#9fb8bf':seed%3===0?'#f0b374':'#f8e1b6';
        g.globalAlpha=.21+seed%5*.079;
        rect(left,head,width,pane,c);
        rect(left+2,head+1,width-5,2,'#f8e8ce');
        rect(16,head,1.5,pane,'#131920');
        g.globalAlpha=1;
      }
      if(cell>=10&&cell<=12){
        const upper=j>=2&&j<=8;
        const ice='#a1d4ff';
        if(cell===12&&upper)rect(0,29,32,3,['#f6ca59','#f8707c',ice,'#f6ca59','#f8707c','#28f3cb','#f6ca59'][j-2]);
        else if(cell===10&&upper)rect(0,29,32,3,'#28f3cb');
        else if(cell!==10&&(cell===11||j>=11)&&j%2===1)rect(0,29,32,3,ice);
      }
      continue;
    }
    if(shaft){
      rect(0,0,32,32,'#89a3b4');
      rect(1,2,30,28,seed%3===1?'#487089':'#55788f');
      rect(2,2,4,28,'#6789a2');
      rect(5,3,25,7,'#6086a2');
      rect(2,20,24,7,'#527084');
      rect(15,2,1.35,28,'#7d96ab');
      rect(0,29,32,3,'#b8c3c4');
      continue;
    }
    rect(0,0,32,32,punched?'#faf9f2':'#f5f4ea');
    rect(0,head-1,32,pane+1,punched?'#f5f3ef':'#728592');
    rect(left,head,width,pane,seed%3===0?'#456378':seed%3===1?'#4b626f':'#465664');
    rect(left,head,width,3,'#283c48');
    if(seed%8>3){
      rect(left+1,head+2,3+seed%5,pane-3,seed%5?'#b6bbb4':'#bfaa91');
      rect(28-left,head+2,3,pane-3,'#afb8b6');
    }
    rect(left,head+5,width,1.1,'#8094a0');
    if(!punched){
      rect(0,18,32,5,'#667785');
      rect(0,18,32,1,'#d4d6cf');
      for(let k=3;k<32;k+=5)rect(k,19,1,4,'#8c999d');
      rect(0,23,32,1.35,'#fffcf0');
      rect(0,3,32,1,'#c8c5bd');
    }else{
      rect(left-1,head+pane,18,1,'#b9b8b6');
    }
    rect(15,head,1.25,pane,'#bcc6c4');
    rect(left+1,head+2,1.63,9,'#b8c0c462');
    rect(18,head+1,5,1.7,'#a4c2c744');
  }
  return true;
}
