// A post has one joint and two differently lit faces. Keep the
// print coordinates when welding, including at the openwork seams.
export function* pack(T,g){
  const {position,skinIndex,color,uv}=g.attributes;
  const n=position.count,src=position.array,c=color.array,v=uv.array,ids=skinIndex.array;
  const table=new Int32Array(32768),chain=new Int32Array(n),remap=new Uint16Array(n);
  const xyz=new Float32Array(n*3),tone=new Uint8Array(n*3),map=new Uint16Array(n*2);
  const joint=new Uint8Array(n*4),weight=new Uint8Array(n*4);
  let count=0;
  for(let i=0;i<n;i++){
    const p=3*i,a=src[p],b=src[p+1],d=src[p+2],id=ids[4*i];
    const u=v[2*i],w=v[2*i+1];
    const R=Math.round(c[p]/257),G=Math.round(c[p+1]/257),B=Math.round(c[p+2]/257);
    const hash=(Math.imul(a*2048,28643)^Math.imul(b*2048,7373)^
      Math.imul(d*2048,9931)^id*211^u^w^R)&32767;
    let j=table[hash]-1;
    while(j>=0){
      const k=j*3;
      if(xyz[k]===a&&xyz[k+1]===b&&xyz[k+2]===d&&joint[j*4]===id&&
        tone[k]===R&&tone[k+1]===G&&tone[k+2]===B&&map[2*j]===u&&map[2*j+1]===w)break;
      j=chain[j]-1;
    }
    if(j<0){
      if(count>=65535)throw new RangeError('Kangbuk vertex limit');
      j=count++;
      const k=j*3;
      xyz[k]=a;xyz[k+1]=b;xyz[k+2]=d;
      tone[k]=R;tone[k+1]=G;tone[k+2]=B;map[2*j]=u;map[2*j+1]=w;
      joint[4*j]=id;weight[4*j]=255;
      chain[j]=table[hash];table[hash]=j+1;
    }
    remap[i]=j;
    if(i%1536===1535)yield;
  }
  const index=new Uint16Array(g.index.count);
  for(let j=0;j<index.length;j++)index[j]=remap[g.index.array[j]];
  g.setIndex(new T.BufferAttribute(index,1));
  const set=(key,a,n,unit)=>g.setAttribute(key,new T.BufferAttribute(a.slice(0,count*n),n,unit));
  g.deleteAttribute('normal');
  set('position',xyz,3,false);set('color',tone,3,true);set('uv',map,2,true);
  set('skinIndex',joint,4,false);set('skinWeight',weight,4,true);
}
