// Original baked display shelves, lighting and climbing foliage. No lettering,
// logos or photography. All six rooms and the lighting share a 512 px atlas.
import sharp from 'sharp';

export const tiles = {
  beauty: [0,0,170,136], fashion: [170,0,170,136], coffee: [340,0,170,136],
  bags: [0,136,170,136], shoes: [170,136,170,136], cosmetics: [340,136,170,136],
  leaf: [0,272,240,240], spot: [240,272,136,80], cool: [376,272,136,80],
  amber: [240,352,136,80], ivory: [376,352,136,80],
  cove: [240,432,136,80], etched: [376,432,136,80],
};

export async function displayAtlas() {
  sharp.concurrency(1);
  let seed = 412;
  const rand = () => ((seed=Math.imul(1664525,seed)+1013904223 | 0) >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand()*a.length)];
  const tag = (kind, attrs) => '<'+kind+' '+attrs+'/>';
  const box = (x,y,w,h,c,a=1,r=0) => tag('rect',
    `x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${a}" rx="${r}"`);
  const oval = (cx,cy,rx,ry,c,a=1) => tag('ellipse',
    `cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${a}"`);
  const poly = (p,c,a=1) => tag('polygon',`points="${p}" fill="${c}" opacity="${a}"`);
  const path = (d,c,a=1) => tag('path',`d="${d}" fill="${c}" opacity="${a}"`);
  const group = (t,body) => `<g transform="${t}">${body}</g>`;
  const grad = (id,colors,radial=false) => {
    const type=radial?'radialGradient':'linearGradient', attr=radial?'':'x2="0" y2="1"';
    return `<${type} id="${id}" ${attr}>`+colors.map(([c,a=1],i)=>
      tag('stop',`offset="${i/(colors.length-1)}" stop-color="${c}" stop-opacity="${a}"`)).join('')+`</${type}>`;
  };
  const dark='#151920', black='#080c11', warm='#fff6cf', bone='#fff9e9', cold='#e5faff';
  const beam='url(#spill)', halo='url(#halo)', shade='url(#shade)';
  const defs=[
    grad('spill',[[warm,.84],['#ffc15c',.28],['#f7ab40',.10],['#ef9941',0]],true),
    grad('halo',[[cold,.9],['#c5ecff',.22],['#9bd4ff',0]],true),
    grad('shade',[[black,.72],[black,0],[black,.12],[black,0],[black,.66]]),
    grad('contact',[[black,.92],[black,.48],[black,0]],true),
    grad('edge',[[cold,.75],[bone,.06],[black,.28]]),
    grad('falloff',[[black,0],[black,.03],[black,.50]]),
    grad('lamp', [['#1c1410'],['#8b5440'],['#cf9c72']]),
    grad('mirror',[['#7195b5',.48],['#7b9ab0',.19],['#6697bf',0],['#243b46',.46]]),
    grad('leaf', [['#354a25'],['#2f4f20'],['#415c1c'],['#22461f'],['#324722']]),
  ].join('');
  const contact='url(#contact)', edge='url(#edge)';
  function mannequin(colour,coat) {
    // Tapered fabric, lapels and seams. No facial features or people
    // baked into the scene, just the anonymous window display forms.
    const body=coat?
      'M-8 9 L-3 6 H3 L8 8 L6 21 L11 43 L0 45 L-10 43 L-6 21Z':
      'M-8 9 L-4 6 L0 7 L3 6 L8 8 L7 16 L8 31 L2 33 L-8 31 L-6 18Z';
    return oval(1,65,20,2.9,contact)+oval(0,64,14,1.6,'#bbc1c0')+oval(0,64,12,1,contact)+
      path('M-8 30 H7 L5 45 L10 61 L6 62 L0 44 L-1 37 L-2 50 L-5 62 L-8 62 L-6 45Z',dark)+
      path('M-8 61 L-5 61 L-4 64 L-10 64Z M6 61 L10 61 L13 63 H6Z',bone)+
      path('M-6 43 L-7 59 L-6 56 L-5 47Z M4 47 L8 60 L9 61Z',cold,.41)+
      oval(-.7,.8,3.8,5,'#d8c7b5')+oval(-1,.6,2.5,4.8,edge)+box(-2,4,4,5,bone)+
      path('M-11 28 L-8 29 L-9 34 L-11 35 Z M12 28 H15 L12 34 L11 33Z',bone)+
      path('M-9 9 L-6 8 L-6 18 L-8 30 H-12 L-12 24Z M7 8 L10 9 L11 18 L16 28 L12 31 L7 20Z',colour)+
      path('M-9 9 L-6 8 L-6 18 L-8 30 H-12 L-12 24Z M7 8 L10 9 L11 18 L16 28 L12 31 L7 20Z',edge)+
      path(body,colour)+path(body,edge,.77)+path('M-2 7 L0 17 L3 6Z',dark,.68)+
      path('M-6 8 L-3 6 L0 17 L-5 12 L-3 11Z M6 8 L3 6 L0 17 L5 11 L3 10Z',bone,.63)+
      path('M-6 9 L-5 19 L-7 30 L-4 28 L-4 15Z M5 16 L5 31 L7 29 L6 27Z',black,.21)+
      (coat ? path('M-7 23 L7 22 L7 24 L-7 25Z M4 24 L6 36 L4 35 L3 24Z M0 25 L1 45 L-2 45Z',dark,.34):
        path('M-8 27 L7 27 L7 29 L-8 29Z M0 16 L1 33 L0 33Z',bone,.54));
  }
  function plant(x,y) {
    let s=oval(0,0,14,3,contact)+path('M-5 -11H5L3 0H-3Z',bone)+path('M-5 -11H5L3 0H-3Z',edge);
    for(let i=0;i<12;i++){
      const t=183*i;
      s+=group('rotate('+((t%114)-54)+' 0 -10)',path('M0 -10 Q-3 -20 0 -'+(21+t%8)+' Q4 -18 0 -10Z',
        ['#355332','#819952','#546735'][i%3]));
    }
    return group('translate('+x+' '+y+')',s);
  }
  function showroom(kind) {
    const coffee=kind==='coffee', night=coffee||kind==='bags', sport=kind==='shoes',
      fashion=kind==='fashion', cool=sport||fashion, cosmetic=kind==='cosmetics';
    const light=cool?cold:bone, aura=cool?halo:beam;
    const wall=coffee?'#7b462b':night?'#594032':cool?'#b5c9cf':cosmetic?'#f7c6bd':'#f1daad';
    const ceil=cool?'#687d94':night?'#644e3d':'#d9b995';
    const colors=cool ? [dark,'#33598a','#bb4e2c','#608483',bone,'#415775'] :
      ['#ca7061','#edddd5','#eea08a','#d6c090','#914330','#f4e5af','#e7dfc8'];
    let s=box(0,0,170,136,black)+box(1,1,168,130,ceil);
    // Back wall, ceiling rails, fluted bay at each end and a floor reflection.
    s+=box(24,41,122,74,wall)+poly('0,6 24,41 24,112 0,131',wall)+
       poly('170,6 146,41 146,112 170,131',wall)+poly('0,136 25,111 145,111 170,136',ceil)+
       poly('0,5 24,41 24,112 0,133',dark,.36)+poly('170,5 146,41 146,112 170,133',dark,.21);
    for(let i=0;i<9;i++){
      const x=i*22-4;
      s+=poly([x,136,x+.6,136,29+i*14,111,28+i*14,111].join(' '),dark,.25);
    }
    s+=box(0,117,170,.6,dark,.22)+box(0,128,170,.7,dark,.33)+oval(85,111,91,14,contact,.67);
    for(let i=0;i<7;i++){
      const x=i*27+4;
      s+=poly([x,0,x+1,0,31+i*18,41,30+i*18,41].join(' '),dark,.24);
    }
    for(let i=0;i<3;i++){
      const y=[12,26,36][i],w=156-i*19;
      s+=box(85-w/2,y,w,1.8,dark,.72);
      if(sport || cosmetic) s+=box(85-w/2,y+2,w,1.9,light);
      else for(let j=0;j<6;j++){
        const x=85+w*((j+.5)/6-.5);
        s+=oval(x,y+1,14,8,aura,.63)+box(x-1.6,y,3.4,2,dark)+oval(x,y+2,1.2,.9,bone);
      }
    }
    for(const x of [29,125]) for(let j=0;j<7;j++)s+=box(x+j*2.35,41,.9,72,dark,.34);
    for(const x of [28,86,142]) s+=oval(x,50,28,39,aura,.61);
    const shelf=(x,y,w,sku)=>{
      s+=box(x-2,y-14,w+4,15,dark,.25)+box(x,y-14,w,14,light,.25)+box(x,y-14,w,14,edge)+
        box(x,y-15,w,1,light,.85)+oval(x+w*.5,y-13,w*.54,7,aura,.67);
      let k=x;
      while(k<x+w-4){
        const c=pick(colors),a=3+rand()*3,h=4+rand()*6;
        if(sport) {
          s+=poly([k,y-4,k+5,y-2,k+11,y-2,k+13,y,k,y].join(' '),c)+box(k,y-1,13,1,light); k+=16;
        } else if(kind==='bags') {
          s+=oval(k+4,y-6,2.8,4,warm,.8)+oval(k+4,y-6,2,3.4,dark)+
             box(k,y-7,8,6,pick(['#ae513e','#674034','#f6d59d','#423743']),1,1)+box(k+3.3,y-5,1,1,warm);
          k+=12;
        } else {
          s+=box(k,y-h,a,h,c,1,1)+box(k+.5,y-h+.7,.55,h-1,bone,.63)+box(k+.35,y-h*.52,a-.7,2,bone,.75);
          if(sku) s+=box(k+a*.25,y-h-1.9,a*.5,2,rand()<.5?bone:dark);
          k+=a+1.24;
        }
      }
      s+=box(x,y-4,w,4,'url(#falloff)')+box(x-1,y,w+2,2,dark,.8)+box(x-1,y+1,w+2,1.5,light)+box(x-1,y+3,w+2,3,light,.32);
    };
    for(const [x,w] of [[21,34],[61,48],[115,34]]){
      if(fashion || (coffee&&x===61) || (kind==='beauty'&&x===61)){
        s+=oval(x+w*.5,110,w,9,contact)+box(x,52,w,58,dark,.93)+box(x+2,54,w-4,53,fashion?'#899b9f':'#593725')+
           box(x+1,53,w-2,1.3,light);
        if(fashion){
          s+=box(x+2,63,w-4,1.6,dark);
          for(let k=x+4;k<x+w-6;k+=3.7){
            const y=87+rand()*15;
            s+=box(k+3,62,1,8,dark)+poly([k,70,k+3,66,k+7,70,k+8,y,k,y].join(' '),pick(colors))+
               box(k+1,72,1,y-72,bone,.3)+box(k+1,72,2,y-72,edge);
            s+=path('M'+k+' 70 l2 3 l-1 12 l2 4 l-1 3 l-1 -8Z',dark,.35);
          }
        } else if(coffee){
          s+=box(x+6,63,36,28,dark)+box(x+8,65,32,1,warm);
          for(let i=0;i<10;i++)s+=box(x+8+i*3.25,67,2.8,22,pick(colors),.4);
        } else {
          s+=oval(85,67,13,13,warm)+oval(85,67,11,11,'#bc9176')+oval(85,67,9,9,light);
          shelf(63,98,44,true);
        }
      } else {
        s+=oval(x+w*.5,110,w,9,contact)+box(x-2,50,w+4,62,dark,.6);
        for(const y of [65,81,97])shelf(x,y,w,!coffee);
      }
    }
    // Silhouettes are original fixtures. Display props are static and do
    // not stand in the pavement or substitute for the playable shop interior.
    if(coffee){
      for(const [x,y] of [[33,42],[94,65],[127,54]]){
        s+=box(x,0,.9,y,dark)+oval(x,y+4,34,27,beam)+oval(x,y+5,9,4,warm)+
           poly([x-11,y+4,x-5,y-4,x+5,y-4,x+11,y+4].join(' '),'url(#lamp)');
      }
      for(const x of [6,71,119]){
        s+=oval(x+23,129,32,7,contact)+oval(x+23,104,26,4,'#b89160')+oval(x+23,104,24,3,edge)+
          box(x,104,49,4,'#462719')+box(x+22,108,4,26,dark)+oval(x+22,102,5,1,contact)+
          box(x+21,98,4,5,bone,1,1)+oval(x+23,98,2,.8,'#855233');
        for(const d of [1,29])s+=box(x+d,95,17,21,'#a15b34',1,3)+box(x+d+3,97,11,10,'#482a20',.8)+box(x+d,113,2,16,dark)+box(x+d+15,113,2,16,dark)+
          box(x+d,95,17,21,edge,.47,3);
      }
      s+=plant(66,129);
    } else if(fashion || sport) {
      if(sport) {
        s+=group('translate(104 60) scale(1.01)',mannequin('#c1412c',false))+
          box(36,100,35,24,'#c0b7a1')+box(36,100,35,24,edge)+box(42,90,24,10,dark)+
          path('M40 85 L47 84 L53 86 L64 87 L66 90 H40Z','#be3323')+box(40,89,27,1.4,bone);
      } else {
        s+=group('translate(54 54) scale(1.07)',mannequin(bone,true))+
          group('translate(108 64) scale(-.96 .96)',mannequin('#273952',false));
      }
    } else {
      for(const [x,y] of [[5,99],[68,108],[119,96]]){
        s+=box(x,y,46,35,wall)+box(x,y,46,1.7,bone)+box(x+2,y+3,42,19,ceil)+
          box(x+3,y+4,40,17,light,.7)+box(x+2,y+23,42,4,dark,.4)+box(x,y,46,33,edge,.58);
        shelf(x+1,y-2,44,true);
      }
    }
    if(kind==='beauty'||kind==='bags')s+=plant(61,133);
    s+=box(0,0,170,136,shade,.53)+box(0,0,170,136,'url(#mirror)',.58)+
      poly('0,10 29,10 62,136 40,136',cold,.09)+poly('111,0 117,0 145,127 141,127',cold,.12);
    return s;
  }
  // Dark, densely layered ivy. Variations in the hanging clusters and larger
  // leaf colour fields should still read when seen across the intersection.
  function foliage() {
    let s=box(0,0,240,240,'url(#leaf)');
    for(let j=0;j<100;j++) {
      const x=rand()*240,y=rand()*240;
      s+=oval(x,y,2+rand()*15,9+rand()*42,rand()<.6?'#142814':'#678323',.33);
    }
    const greens=['#405921','#7b9028','#c0c640','#65782c','#93ad37','#497121','#5f8a24','#afbe38','#7d923b','#2e5320'];
    for(let j=0;j<4350;j++){
      const x=rand()*244-2,y=rand()*244-2,e=rand()*.63+.43;
      const bright=rand()>.78, c=pick(greens);
      const leaf=poly('-2,-2 1,-2 3,0 1,5 -2,1',black,.52)+poly('-2,-3 1,-3 3,-1 1,4 -2,0',c,.94)+
        (bright?poly('1,3 1,-3 3,-1',warm,.35):'');
      s+=group('translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+Math.round(160*rand()-80)+') scale('+e.toFixed(2)+')',leaf);
    }
    return s;
  }
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs>'+defs+'</defs>';
  for(const [name,[x,y,w,h]] of Object.entries(tiles)){
    const hot=name==='spot'||name==='amber'||name==='cove';
    let body;
    if(name==='leaf')body=foliage();
    else if(y<272)body=showroom(name);
    else if(name==='etched'){
      body=box(0,0,w,h,'#292d33');
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        let tile=box(0,0,34,40,i===j?'#4a4e53':'#383f44');
        for(let y=-40;y<80;y+=8)tile+=poly([0,y,34,y+34,34,y+37,0,y+3].join(' '),'#e6e8e1',.93);
        body+='<svg x="'+34*i+'" y="'+40*j+'" width="34" height="40" overflow="hidden">'+
          ((i+j)%2?group('translate(34 0) scale(-1 1)',tile):tile)+'</svg>';
      }
    } else if(name==='cove'){
      body=box(0,0,w,h,'#5f3623')+
        oval(68,8,87,74,beam,.78)+box(0,0,w,6,bone)+box(0,6,w,2,'#dd9a64');
    } else {
      body=box(0,0,w,h,hot?'#402313':'#20262e')+oval(68,40,70,40,hot?beam:halo,.9)+
        oval(68,40,48,32,hot?beam:halo,.97);
      if(name==='amber'||name==='ivory')body+=box(3,23,130,33,hot?'#ffe7ba':cold,1,4);
      else body+=oval(68,40,17,16,black)+oval(68,40,15,14,hot?warm:cold)+oval(68,40,10,10,'#fff');
    }
    svg+=`<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden">${body}</svg>`;
  }
  svg+='</svg>';
  return sharp(Buffer.from(svg),{density:144}).resize(512,512).removeAlpha()
    .jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer();
}
