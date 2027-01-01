import { drawing, svg, rect, path, circle, text, gradient } from '../color/ui.js';
export { drawing, svg, rect, path, circle, text, gradient };
export const mint='#83f0dc', gold='#ffcd7e', blue='#8caeff', rose='#fb99b8', white='#f8f4e8';

export function node(tag,cls,value) {
  const item=document.createElement(tag);
  if (cls) item.className='wv-'+cls;
  if (value!=null) item.textContent=value;
  return item;
}

export function section(kind,...children) {
  const item=node('div',kind);
  item.append(...children.filter(Boolean));
  return item;
}

export function button(key,label,disabled=false) {
  const item=node('button','',label);
  item.type='button';
  item.disabled=disabled;
  item.dataset.wave=key;
  return item;
}

export function named(item,label) {
  item.setAttribute('aria-label',label);
  item.title=label;
  return item;
}

export function choice(key,label,pressed) {
  const item=button(key,label);
  item.setAttribute('aria-pressed',String(pressed));
  return item;
}

export function stroke(parent,d,colour,width=2,dash='') {
  const shape=path(parent,d,'none');
  shape.setAttribute('stroke',colour);
  shape.setAttribute('stroke-linecap','round');
  shape.setAttribute('stroke-linejoin','round');
  shape.setAttribute('stroke-width',width);
  if (dash) shape.setAttribute('stroke-dasharray',dash);
  return shape;
}

export function line(parent,x,y,x2,y2,colour,width=2,dash='') {
  return stroke(parent,'M'+x+' '+y+' L'+x2+' '+y2,colour,width,dash);
}

export function curve(parent,values,x,y,w,h,colour,width,dash) {
  const d=values.map((n,i)=>(i===0?'M':'L')+(x+i*w/(values.length-1)).toFixed(2)+' '+(y-h*n).toFixed(2));
  return stroke(parent,d.join(' '),colour,width,dash);
}

export function tag(label,colour) {
  const item=node('b','',label);
  item.style.color=colour;
  return item;
}

export function headings(t) {
  return section('read',node('span'),tag(t(['현재','Now']),mint),tag(t(['목표','Goal']),gold));
}

export function reading(label,now,goal,match) {
  return section('read',node('b','',label),tag(now,mint),tag(goal+(match?' ✓':''),gold));
}

export function slider(label,key,min,max,value) {
  const input=node('input','range');
  input.type='range';
  input.min=min;
  input.max=max;
  input.step=1;
  input.value=value;
  input.dataset.probe=key;
  const line=node('label','slider',label);
  line.append(input);
  return line;
}

export function shell(root,styles) {
  const wrapper=node('section','room');
  const body=section('body');
  const status=node('div','status');
  status.setAttribute('role','status');
  wrapper.append(node('style','',styles),body,status);
  root.replaceChildren(wrapper);
  function find(key) {
    return [...body.querySelectorAll('button[data-wave]')].find(b=>b.dataset.wave===key);
  }
  function show(parts,focus,fallback) {
    body.replaceChildren(...parts.filter(Boolean));
    if (!focus) return;
    const btn=find(focus);
    (btn&&!btn.disabled?btn:find(fallback))?.focus({preventScroll:true});
  }
  return {wrapper,body,status,find,show};
}
