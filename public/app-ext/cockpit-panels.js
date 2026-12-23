// Switch panels, radios and circuit breakers for the three cockpits, painted once on one texture.
// Generic layouts that follow the usual grouping of controls. No maker's panel or lettering is copied.
// Laid out on a 1024 grid and drawn smaller, without mipmaps, to stay under 2 MB of graphics memory.
const W=1024,H=1024,scale=.6875;
export const PANEL_CELLS={over:[0,0,512,640],pedestal:[512,0,320,640],fcu:[0,640,832,72],breakers:[832,0,192,384],switches:[0,712,512,96],radio:[832,384,192,256],side:[512,712,256,176],
  gauges:[768,712,256,88],cdu:[832,640,192,72],quadrant:[0,808,256,200],plate:[256,808,256,40],heliover:[512,888,384,136],compass:[768,800,96,88]};
export const panelCell=name=>{const [x,y,w,h]=PANEL_CELLS[name],i=1;return [(x+i)/W,(y+i)/H,(x+w-i)/W,(y+h-i)/H];};
export function paintPanels(T) {
  const canvas=globalThis.document?.createElement?.('canvas'),g=canvas&&(canvas.width=W*scale,canvas.height=H*scale,canvas.getContext('2d'));
  if(!g)return null;
  g.scale?.(scale,scale);
  let seed=9;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const round=(x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fill();};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
  const text=(s,x,y,size=9,c='#dfe6ea')=>{g.font='bold '+size+'px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y);};
  const frame=(x,y,w,h,title,c='#4d5b66')=>{round(x,y,w,h,5,c);g.strokeStyle='#26303a';g.lineWidth=2;g.stroke();for(const [a,b] of [[6,6],[w-6,6],[6,h-6],[w-6,h-6]])dot(x+a,y+b,2,'#2a333b');if(title)text(title,x+w/2,y+9,10);};
  const press=(x,y,lit)=>{round(x-10,y-9,20,18,3,'#12161a');round(x-8,y-7,16,14,2,'#232a30');if(lit)text(lit==='#ffb347'?'FAULT':'ON',x,y,6,lit);else box(x-5,y-1,10,2,'#3b464f');};
  const toggle=(x,y,up=true)=>{dot(x,y,8,'#20262c');dot(x,y,5,'#75808a');g.fillStyle='#cdd4d9';g.beginPath();g.roundRect?.(x-2.5,up?y-13:y-1,5,14,2.5);g.fill();};
  const knob=(x,y,r=11,a=-.6)=>{dot(x,y,r+3,'#1a2026');dot(x,y,r,'#3a444d');dot(x,y,r*.6,'#4c5862');g.strokeStyle='#eef3f6';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*r,y-Math.cos(a)*r);g.stroke();};
  const led=(x,y,w,s,c='#ffb347')=>{round(x,y,w,18,2,'#090c0e');text(s,x+w/2,y+10,14,c);};
  const cell=(name,draw)=>{const [x,y,w,h]=PANEL_CELLS[name];g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw(w,h);g.restore();};
  cell('over',(w,h)=>{
    box(0,0,w,h,'#2e3942');
    const groups=['IRS','FIRE','HYD','FUEL','ELEC','AIR COND','ANTI ICE','CABIN PRESS','EXT LT','INT LT','CALLS','EVAC','OXYGEN','WIPER','GPWS','RCDR','APU','ENG','CARGO','VENT','SIGNS'];
    let i=0;
    for(const [x,cw] of [[8,158],[174,164],[346,158]])for(let r=0;r<7;r++) {
      const y=8+r*90;frame(x,y,cw,84,groups[i%groups.length]);
      const n=cw>160?6:5;
      if(i===4||i===7||i===13)for(let j=0;j<3;j++)knob(x+30+j*48,y+52,13,(j-1)*.8);
      else if(i===1)for(let j=0;j<3;j++){round(x+14+j*50,y+24,38,46,3,'#7d1d1b');text(['1','APU','2'][j],x+33+j*50,y+47,13);}
      else if(i===8||i===20)for(let j=0;j<n;j++)toggle(x+20+j*(cw-36)/(n-1),y+52,j%3>0);
      else for(let k=0;k<2;k++)for(let j=0;j<n;j++)press(x+18+j*(cw-36)/(n-1),y+34+k*28,rnd()<.12?'#7fe3ff':rnd()<.03?'#ffb347':0);
      i++;
    }
  });
  cell('pedestal',(w,h)=>{
    box(0,0,w,h,'#2e3942');
    for(const x of [6,w-112]) { // display units with keys
      frame(x,6,106,176,'');round(x+10,14,86,66,3,'#05090b');
      ['F-PLN','ALT 0600','DIST','FUEL','ETA'].forEach((s,j)=>text(s,x+53,23+j*12,9,j%2?'#ffb347':'#74e59b'));
      for(let r=0;r<6;r++)for(let j=0;j<6;j++)round(x+9+j*15,88+r*15,12,11,2,'#1a2127');
    }
    frame(116,6,88,176,'');for(let r=0;r<6;r++)for(let j=0;j<3;j++)press(134+j*26,28+r*26,rnd()<.1&&'#7fe3ff');
    frame(60,190,200,196,'');for(let i=0;i<9;i++){box(76,206+i*19,16,2,'#dfe6ea');box(228,206+i*19,16,2,'#dfe6ea');}
    ['TOGA','FLX','CL','','0','','REV'].forEach((s,j)=>text(s,160,212+j*26,9));box(118,204,10,170,'#0b0e11');box(192,204,10,170,'#0b0e11');
    for(const x of [6,266]){frame(x,190,48,196,'');led(x+4,204,40,'2.5');knob(x+24,262,14);knob(x+24,330,14,.8);}
    for(const [x,s] of [[6,'121.90'],[166,'118.10']]){frame(x,394,148,92,'COM');led(x+8,412,62,s);led(x+78,412,62,'124.20');for(let j=0;j<5;j++)press(x+20+j*27,446);knob(x+118,468,9);}
    frame(6,494,96,140,'FLAPS');box(48,512,12,112,'#0b0e11');['0','1','2','3','FULL'].forEach((s,j)=>text(s,28,520+j*24,10));
    frame(110,494,100,140,'PARK BRK');knob(160,560,24,1.2);
    frame(218,494,96,140,'SPEED BRK');box(260,512,12,112,'#0b0e11');['RET','1/2','FULL'].forEach((s,j)=>text(s,238,520+j*48,9));
  });
  cell('fcu',(w,h)=>{
    box(0,0,w,h,'#3b4751');
    for(const x of [6,w-170]){frame(x,4,164,h-8,'');led(x+10,14,58,'1013');knob(x+38,50,9);for(let j=0;j<4;j++)press(x+88+j*21,22);knob(x+98,50,8);knob(x+138,50,8);}
    frame(176,4,w-352,h-8,'','#46535e');
    [['SPD','250'],['HDG','069'],['ALT','10000'],['V/S','----']].forEach(([s,v],i)=>{const x=192+i*116;led(x,10,86,v,'#ffd08a');text(s,x+98,19,9);knob(x+42,49,12,i*.7);press(x+80,49,i<2&&'#7fe38f');});
  });
  cell('breakers',(w,h)=>{box(0,0,w,h,'#333d46');for(let r=0;r<17;r++){if(r%4===0){box(6,12+r*22-11,w-12,1.5,'#7d8a94');}for(let j=0;j<9;j++){const x=16+j*20,y=14+r*22;dot(x,y,6,'#1b2126');dot(x,y,4,'#0c0f12');dot(x-1,y-1,1.5,'#77838d');text((r*9+j)%25+1,x,y+10,5,'#a9b4bc');}}});
  cell('switches',(w,h)=>{box(0,0,w,h,'#20262c');['MASTER','ALT','PUMP','BCN','LAND','TAXI','NAV','STROBE','PITOT','AVN'].forEach((s,j)=>{const x=30+j*50;round(x-13,34,26,40,3,j<2?'#a3241d':'#e3e6e4');box(x-13,j%3?34:54,26,20,'rgba(0,0,0,.22)');text(s,x,22,9);});for(let j=0;j<10;j++)text(j%2?'5A':'10A',30+j*50,84,8,'#93a0a9');});
  cell('radio',(w,h)=>{box(0,0,w,h,'#181c20');[['COM 1','121.900','118.100'],['COM 2','126.200','129.400'],['NAV 1','110.300','113.600'],['XPDR','1200','ALT']].forEach(([s,a,b],i)=>{const y=4+i*63;round(4,y,w-8,58,4,'#262c32');text(s,28,y+10,9);led(10,y+18,76,a,'#7df0a6');led(92,y+18,62,b,'#ffd08a');knob(w-18,y+40,10,i);for(let j=0;j<6;j++)round(12+j*22,y+42,17,10,2,'#0f1316');});});
  cell('side',(w,h)=>{box(0,0,w,h,'#3a454e');frame(6,6,116,h-12,'AUDIO');for(let r=0;r<4;r++)for(let j=0;j<4;j++)r%2?knob(22+j*28,34+r*36,8,j-1):press(22+j*28,34+r*36,!r&&!j&&'#7fe3ff');frame(130,6,120,78,'OXY');round(150,26,80,48,4,'#262e35');text('PRESS TO TEST',190,50,9);frame(130,92,120,78,'LIGHT');for(let j=0;j<3;j++)knob(155+j*36,134,11,j-1);});
  cell('gauges',(w,h)=>{box(0,0,w,h,'#1a1f24');for(let i=0;i<3;i++){const x=43+i*85,y=h/2;dot(x,y,39,'#4b555d');dot(x,y,35,'#07090b');for(let a=0;a<12;a++){g.save();g.translate(x,y);g.rotate(a*Math.PI/6);box(-1,-33,2,a%3?5:9,'#eef3f6');g.restore();}if(i===1){g.save();g.beginPath();g.arc(x,y,24,0,7);g.clip();box(x-25,y-25,50,25,'#2f7fc4');box(x-25,y,50,25,'#7a4c2a');g.restore();}else{g.save();g.translate(x,y);g.rotate(i?2.1:-1);box(-1.5,-26,3,30,'#fff');g.restore();}dot(x,y,3,'#c9d0d5');}});
  cell('cdu',(w,h)=>{box(0,0,w,h,'#12161a');for(let r=0;r<3;r++)for(let j=0;j<9;j++)round(6+j*20,6+r*21,16,16,3,'#2a323a');});
  cell('quadrant',(w,h)=>{box(0,0,w,h,'#262c32');['THROTTLE','PROP','MIX'].forEach((s,i)=>{const x=45+i*83;text(s,x,14,11);box(x-5,26,10,140,'#07090b');for(let j=0;j<7;j++)box(x-22,30+j*21,12,2,'#dfe6ea');});text('FRICTION LOCK',w/2,186,10);});
  cell('plate',(w,h)=>{box(0,0,w,h,'#16191d');text('KO-OP   HL 2026',w/2,h/2,18,'#e6ecef');});
  cell('heliover',(w,h)=>{
    box(0,0,w,h,'#2a333b');frame(4,4,120,h-8,'ENG 1  2');for(let j=0;j<2;j++){knob(36+j*56,58,17,j?.5:-.5);toggle(36+j*56,108);}
    frame(130,4,124,h-8,'FUEL  HYD');for(let r=0;r<3;r++)for(let j=0;j<4;j++)press(148+j*29,34+r*32,rnd()<.15&&'#7fe3ff');
    frame(260,4,120,h-8,'LIGHT  ROTOR BRK');for(let j=0;j<4;j++)toggle(278+j*28,56,j%2);knob(320,102,14,.9);
  });
  cell('compass',(w,h)=>{box(0,0,w,h,'#101418');round(6,h/2-15,w-12,30,3,'#1d2329');for(let i=0;i<13;i++)box(10+i*6.3,h/2+(i%3?6:2),1.5,i%3?6:10,'#f1f4f5');text('N',30,h/2-5,13);text('3',66,h/2-5,13);box(w/2-1,h/2-15,2,30,'#ff6b4a');});
  const map=new T.CanvasTexture(canvas);
  map.generateMipmaps=false;map.minFilter=map.magFilter;
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
