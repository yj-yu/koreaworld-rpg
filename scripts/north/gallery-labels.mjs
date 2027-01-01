// Exhibit modules ship both languages and the viewer reads each pair
// directly. Keep the authoring dictionary complete, but avoid downloading
// a second copy of exhibit-only captions when starting in English.
import { readFileSync } from 'node:fs';
import { parseAst } from 'rolldown/parseAst';

function pairs(text) {
  const result=new Map();
  function visit(node) {
    if(!node||typeof node!=='object')return;
    if(node.type==='ArrayExpression'||node.type==='CallExpression'){
      const list=node.elements??node.arguments;
      for(let i=1;i<list.length;i++){
        const ko=list[i-1]?.value, en=list[i]?.value;
        if(typeof ko==='string' && typeof en==='string' && /[가-힣]/.test(ko) && !/[가-힣]/.test(en))
          result.set(ko,en);
      }
    }
    for(const value of Object.values(node))visit(value);
  }
  visit(parseAst(text));
  return result;
}

export function embeddedCaptions(dict, references, root) {
  const skip=new Set(), files=new Map();
  for(const [ko,uses] of references){
    if(!dict[ko]||!uses.size)continue;
    const names=[...uses].map(file=>file.replaceAll('\\','/'));
    if(!names.every(f=>/^public\/app-ext\/north-[a-z]+-study\.js$/.test(f)))continue;
    const matches=names.every(file=>{
      if(!files.has(file))files.set(file,pairs(readFileSync(new URL(file,root),'utf8')));
      return files.get(file).get(ko)===dict[ko];
    });
    if(matches)skip.add(ko);
  }
  return skip;
}
