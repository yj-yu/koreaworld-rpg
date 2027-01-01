export function el(parent,tag,cls='',text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text!=null) node.textContent=text;
  parent.append(node);
  return node;
}
export function button(parent,text,click,cls='') {
  const b=el(parent,'button',cls,text);
  b.type='button';
  b.addEventListener('click',click);
  return b;
}
export function focus(node) {
  node.tabIndex=-1;
  node.focus({preventScroll:true});
}
