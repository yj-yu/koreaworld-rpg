// The house fronts and trunks are followed by leaves, then fruit.
// Keep the distinct UVs in the same draw. Restore from the original
// colours so switching months never builds up rounding errors.
export function season(mesh,wood,leaves,limit,site,collider,people,move){
  const g=mesh.geometry,ink=g.attributes.color;
  const first=g.index.getX(wood)*3,ripe=g.index.getX(leaves)*3;
  const copy=ink.array.slice(first,g.index.getX(limit)*3);
  let last,end=limit,visible=false;
  function clear(){
    if(visible){
      collider?.removeExtra(people);
      move.reset();
    }
    visible=false;
  }
  function show(light,pos){
    const game=globalThis.__game,hour=light??game?.clockH?.()??12;
    const mode=game?.weather?.mode;
    if(last==='autumn'&&hour>=8&&hour<17&&mode!=='rain'&&mode!=='snow'){
      if(!visible&&pos){
        const near=people.some(b=>pos.x>=b.x0-.53&&pos.x<=b.x1+.53&&
          pos.z>=b.z0-.53&&pos.z<=b.z1+.53);
        if(!near){
          collider?.addExtra(people);visible=true;
        }
      }
    }else clear();
    const count=visible?g.index.count:end;
    if(g.drawRange.count!==count)g.setDrawRange(0,count);
    return visible;
  }
  function watch(read,light,pos){
    const k=(typeof read==='function'?read(Date.now(),site.lat,site.y):read)?.k||'summer';
    end=k==='bare'?wood:k==='spring'?leaves:limit;
    if(k!==last&&k!=='bare'){
      for(let j=0;j<copy.length;j+=3){
        const i=j+first;
        const a=copy[j],b=copy[j+1],c=copy[j+2];
        if(i>=ripe&&k==='summer'&&a>=150){
          ink.array[i]=Math.round(.414*a);
          ink.array[i+1]=Math.round(.565*a);
          ink.array[i+2]=Math.round(.052*a);
        }else if(i<ripe&&k==='spring'){
          ink.array[i]=Math.min(255,Math.round(a*1.19));
          ink.array[i+1]=Math.min(255,Math.round(b*1.29));
          ink.array[i+2]=c;
        }else if(i<ripe&&k==='autumn'){
          ink.array[i]=Math.min(255,Math.round(a*(a>b*.78?1.746:1.053)));
          ink.array[i+1]=Math.round(b*.967);
          ink.array[i+2]=Math.round(c*.716);
        }else{
          ink.array[i]=a;ink.array[i+1]=b;ink.array[i+2]=c;
        }
      }
      ink.clearUpdateRanges();ink.addUpdateRange(first,copy.length);ink.needsUpdate=true;
    }
    last=k;
    show(light,pos);
  }
  g.setDrawRange(0,limit);
  return {watch,show,clear};
}
