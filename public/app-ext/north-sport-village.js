// Original procedural surfaces for the Chongchun Street sports halls.
// Each mask lines up with its daylight cell, including the entrance doors.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  const {PI,cos,sin}=Math;
  let seed=79*cell;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function circle(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();
  }
  function line(a,b,c,d,col,w){
    g.strokeStyle=col;g.lineWidth=w;
    g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
  }
  function text(word,x,y,size,width,colour){
    g.save();g.translate(x,y);g.font='bold '+size+'px "Noto Sans KR",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    const span=g.measureText(word)?.width||width;
    g.scale(width/span,1);g.fillStyle=colour;g.fillText(word,0,0);g.restore();
  }
  function wash(y,h,c,d){
    const gradient=g.createLinearGradient(0,y,0,y+h);
    gradient.addColorStop(0,c);gradient.addColorStop(1,d);
    box(0,y,256,h,gradient);
  }
  if(cell===1){
    // Emerald wall. A single reflection field under differently toned panes.
    if(!lamps){
      wash(0,256,'#459272','#185a3d');
      for(let i=0;i<22;i++){
        const x=rand()*256,y=42+rand()*70;
        for(let j=0;j<8;j++)circle(x+rand()*36,y+rand()*22,rand()*19,'rgba(202,247,228,.037)');
      }
      for(let i=0;i<62;i++){
        const x=i*4.28,y=219-41*sin(i*.14)-rand()*15;
        box(x,y,5,256-y,'#124936');
        circle(x,y,rand()*6,'#124936');
      }
    }
    for(let i=0;i<30;i++)for(let j=0;j<9;j++){
      const w=256/30,h=256/9,x=i*w,y=j*h,shade=rand();
      if(lamps){
        if(j===2||j===6||shade>.879)box(x+.35,y+.43,w-.64,h-1.4,shade>.88?'#77a897':'#214e46');
      }else{
        box(x,y,w,h,shade<.42?'rgba(9,32,21,.086)':'rgba(142,222,199,.074)');
        box(x,y,.39,h,'#194735');
        box(x,y,w,1.26,'#275040');
      }
    }
    return true;
  }
  if(cell===3||cell===5||cell===12||cell===14){
    if(lamps)return true;
    const stone=cell===12;
    const w=cell===3?8:cell===14?64:32,h=cell===3?16:cell===14?8:16;
    box(0,0,256,256,stone?'#775d57':'#aaa9a3');
    for(let j=0;j<256/h;j++)for(let i=-1;i<256/w;i++){
      const v=Math.floor((stone?162:225)+rand()*(stone?72:31));
      const u=w*(i+(j%2&&cell!==3&&cell!==14?.5:0));
      box(u+.39,h*j+.46,w-.69,h-.73,'rgb('+v+','+v+','+v+')');
    }
    return true;
  }
  if(cell===4||cell===6||cell===13){
    const cool=cell===13;
    if(!lamps){
      wash(0,256,cool?'#448e74':'#425254',cool?'#23614f':'#202e2e');
      box(0,0,256,22,'rgba(0,0,0,.17)');
      for(let i=0;i<19;i++){
        const x=i*14,t=138+rand()*46;
        box(x,t,15,256-t,'rgba(1,15,12,.25)');
        circle(x,t,12+rand()*13,'rgba(1,15,12,.18)');
      }
      for(let i=-100;i<220;i+=98)line(i,222,i+125,22,'rgba(175,202,212,.063)',18);
    }else{
      wash(0,256,cool?'#386457':'#644e38',cool?'#143839':'#39281c');
      for(const x of [35,165])box(x,38,57,6,'#ffd590');
      if(!cool)for(const x of [18,32,206,217])box(x,104,7,128,'#241b12');
    }
    const frame=lamps?'#080906':'#183434';
    if(cool){
      for(let i=1;i<5;i++)box(0,i*51,256,1.3,frame);
      box(127,0,3.4,256,frame);
    }else{
      box(0,0,256,9,frame);box(0,0,5,256,frame);box(251,0,5,256,frame);
      if(cell===6)box(124,0,8,256,frame);
    }
    return true;
  }
  if(cell===7){
    box(0,0,256,256,lamps?'#ffdb94':'#ffeed4');return true;
  }
  if(cell===8||cell===11){
    const pool=cell===8;
    if(!lamps){
      box(0,0,256,256,pool?'#edeade':'#4b9164');
      if(!pool){
        box(4,10,248,236,'#9fdaad');box(8,24,240,209,'#649969');
      }
    }
    // A short wayfinding caption in place of the pool's long inscription.
    text([...(pool?'수영경기관':'련습실')].join(' '),128,111,pool?182:138,pool?149:191,
      lamps?'#826044':pool?'#78512d':'#fff6df');
    return true;
  }
  if(cell===9){
    if(lamps)return true;
    const blue='#263e71',paper='#f0e8dd',red='#a53635';
    circle(128,128,128,'#a56949');circle(128,128,105,paper);
    circle(128,128,97,blue);circle(128,128,78,paper);circle(128,128,71,blue);
    circle(128,128,66,paper);
    for(const x of [36,220])circle(x,114,14,paper);
    box(36,99,184,31,blue);
    box(40,112,176,5,paper);
    box(56,118,144,23,blue);
    for(const s of [-1,1]){
      g.save();g.translate(128+s*39,88);g.rotate(s*.47);
      circle(0,-13,16,red);circle(0,-4,15,red);circle(-s*11,0,8,red);
      box(-13,2,26,15,red);box(-13,10,26,5,paper);g.restore();
    }
    text([...'중경기관'].join(' '),128,129,19,89,'#ffffff');
    const word='COMBAT SPORTS GYMNASIUM';
    for(let i=0;i<word.length;i++){
      const t=(i/(word.length-1)-.5)*2.58;
      g.save();g.translate(128+88*sin(t),128+88*cos(t));g.rotate(-t);
      text(word[i],0,1,13,8,paper);g.restore();
    }
    return true;
  }
  if(cell===10){
    if(lamps)return true;
    circle(128,128,128,'#eee3d2');circle(128,128,120,'#594339');
    circle(128,128,113,'#997560');circle(128,128,106,'#79584a');
    for(const off of [5,0]){
      const col=off?'#4d3d34':'#c09674';
      for(const [a,b,c,d,w]of [[51,164,88,131,13],[88,131,98,92,24],[95,96,140,126,12],
        [116,181,88,136,14],[189,173,159,135,14],[160,137,156,100,26],
        [158,100,110,124,12],[119,176,161,135,14]])line(a,b+off,c,d+off,col,w);
      circle(105,68+off,13,col);circle(148,77+off,12,col);
      box(63,192+off,130,5,col);
    }
    return true;
  }
  return true;
}
