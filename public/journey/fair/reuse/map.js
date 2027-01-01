const colors=['#f88059','#efb44b','#53bea8'];
export function draw(parent,plan,clients,log,t) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 360 214');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',t('배달 지도. 위쪽 세 집과 아래쪽 세 집 사이에 다리가 하나 있어요.','Delivery map with a single bridge between the two rows of houses.'));
  function shape(tag,attrs,text) {
    const node=document.createElementNS(svg.namespaceURI,tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    if(text)node.textContent=text;
    svg.appendChild(node);
  }
  const X=x=>28+x*38,Y=y=>y*33;
  const line=(d,stroke,width)=>shape('path',{d,stroke,'stroke-width':width,fill:'none','stroke-linejoin':'round'});
  shape('rect',{width:360,height:214,rx:14,fill:'#d5e6cd'});
  for(let x=14;x<356;x+=22){
    for(const y of [12,197]){
      shape('circle',{cx:x,cy:y+(x%5),r:6,fill:'#95be98'});
      shape('circle',{cx:x-2,cy:y-2+(x%5),r:4,fill:'#669975'});
    }
  }
  for(const y of [55,99,185])line('M0 '+y+'H360','#fff7db',12);
  for(const x of [1,4,7])line('M'+X(x)+' 32V187','#fff7db',10);
  line('M0 132H360','#75c5d6',34);
  for(let x=9;x<350;x+=36)line('M'+x+' 132q6 4 12 0t12 0','#ceefef',2);
  line('M'+X(plan.bridge)+' 108V156','#7d654c',27);
  line('M'+X(plan.bridge)+' 108V156','#ffdd99',20);
  for(const {from:a,to:b,late} of log) {
    let d='M'+X(a.x)+' '+Y(a.y);
    d+=(a.y>3)!==(b.y>3)?'H'+X(plan.bridge)+'V'+Y(b.y):'V'+Y(b.y);
    line(d+'H'+X(b.x),late?'#b63e40':'#166455',4);
  }
  for(const c of [...plan.customers,plan.depot]){
    const x=X(c.x), y=Y(c.y),k=clients.indexOf(c.id);
    const paint=c===plan.depot?'#234559':k<0?'#687879':colors[k];
    shape('rect',{x:x-17,y:y-9,width:34,height:25,rx:4,fill:paint});
    shape('path',{d:'M'+(x-22)+' '+(y-7)+'l22 -14 22 14Z',fill:paint});
    shape('text',{x,y:y+9,fill:k<0?'white':'#172831','text-anchor':'middle','font-size':16,'font-weight':800},c===plan.depot?'★':String(c.id+1));
  }
  parent.appendChild(svg);
}
