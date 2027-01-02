function draw(parent,name,attributes,content) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',name);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,String(value));
  if (content!=null) node.textContent=String(content);
  parent.appendChild(node);
  return node;
}

function draftingPaper(parent,height) {
  const svg=draw(parent,'svg',{viewBox:'0 0 320 '+height,'aria-hidden':true});
  draw(svg,'rect',{width:320,height,rx:10,fill:'#123746'});
  const grid=draw(svg,'g',{stroke:'#245061','stroke-width':0.6});
  for (let x=10;x<320;x+=15) draw(grid,'path',{d:'M'+x+' 0v'+height});
  for (let y=10;y<height;y+=15) draw(grid,'path',{d:'M0 '+y+'h320'});
  return svg;
}

function note(svg,x,y,value,fill='#f4fbef') {
  draw(svg,'text',{x,y,fill,'text-anchor':'middle','font-size':13,'font-weight':700},value);
}

function plank(svg,j,placed) {
  const {x1,y1,x2,y2,thickness}=j;
  const span=Math.hypot(x2-x1,y2-y1);
  const angle=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
  const shape=draw(svg,'g',{transform:'translate('+x1+' '+y1+') rotate('+angle+')'});
  const box={width:span,height:thickness,y:-thickness/2,rx:1};
  if (!placed) {
    draw(shape,'rect',{...box,fill:'#133a46',stroke:'#8cc8d1','stroke-dasharray':'4 3'});
    return;
  }
  draw(shape,'rect',{...box,fill:'#744727',y:-thickness/2+3});
  draw(shape,'rect',{...box,fill:j.index%2?'#edb677':'#f6d496',stroke:'#96653e'});
  for (const y of [-3,2]) {
    draw(shape,'path',{d:'M4 '+y+' q'+span/3+' 3 '+span/2+' 0 T'+(span-4)+' '+y,
      fill:'none',stroke:'#aa784c','stroke-width':0.8});
  }
  for (const x of [6,span-6]) draw(shape,'circle',{cx:x,cy:0,r:2,fill:'#533e2e'});
}

export function sketch(parent,job,installed) {
  const svg=draftingPaper(parent,193);
  const complete=installed.length===job.joints.length;
  draw(svg,'ellipse',{cx:160,cy:175,rx:119,ry:8,fill:'#102c36'});
  for (const j of job.joints) plank(svg,j,installed.includes(j.index));
  for (const j of job.joints) {
    if (installed.includes(j.index)) continue;
    const x=(j.x1+j.x2)/2,y=(j.y1+j.y2)/2;
    draw(svg,'circle',{cx:x,cy:y,r:10,fill:'#e4f3ed',stroke:'#142f37'});
    note(svg,x,y+4,j.index+1,'#142f37');
  }
  if (!complete) return;
  if (job.kind===0) {
    for (const row of job.joints.slice(2,-1)) {
      const left=83+(row.index%2)*69;
      for (let i=0;i<5;i++) {
        const h=17+i%3*4;
        draw(svg,'rect',{x:left+i*9,y:row.y1-7-h,width:8,height:h,
          fill:['#e78767','#99d0a0','#6ebfc9'][i%3]});
      }
    }
  }
  if (job.kind===1) {
    for (const x of [151,204]) {
      draw(svg,'path',{d:'M'+(x-18)+' 68h36l-5 28h-26Z',fill:'#d96e4d',stroke:'#6a3423'});
      draw(svg,'path',{d:'M'+x+' 68q-26 -6 -23 -24q22 3 23 24q0 -23 18 -36q7 26 -18 36',fill:'#a1da91'});
    }
  }
  if (job.kind===2) {
    for (const j of job.joints.slice(4)) {
      const vine=draw(svg,'g',{transform:'translate('+j.x1+' 167)'});
      draw(vine,'path',{d:'M0 0q-25 -42 0 -63t0 -64',fill:'none',stroke:'#8acc85','stroke-width':4});
      for (const [x,y] of [[-11,-28],[4,-68],[9,-109]]) {
        draw(vine,'ellipse',{cx:x-6,cy:y,rx:10,ry:5,fill:'#bde89b',transform:'rotate(40 '+x+' '+y+')'});
      }
    }
  }
}

export function jigView(parent,jig,pads) {
  const svg=draftingPaper(parent,163);
  const pitch=286/pads.length;
  const line=135-jig.target*10;
  for (const [i,count] of pads.entries()) {
    const x=17+pitch*(i+0.5);
    const width=pitch*0.72;
    const base=jig.base[i];
    const h=base+count;
    draw(svg,'rect',{x:x-width/2,y:135-base*10,width,height:base*10,fill:'#688a99'});
    for (let p=0;p<count;p++) {
      draw(svg,'rect',{x:x-width/2,y:135-(base+p+1)*10,width,height:9,rx:2,fill:'#ffcf81'});
    }
    note(svg,x,126-h*10,h,h===jig.target?'#a8efc4':'#fff2d8');
    note(svg,x,153,String.fromCharCode(65+i));
  }
  draw(svg,'path',{d:'M9 '+line+'h302',stroke:'#a8efc4','stroke-width':2,'stroke-dasharray':'5 4'});
}
