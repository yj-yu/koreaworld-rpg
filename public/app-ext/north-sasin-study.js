// Great Tomb at Kangso. Local metres with east at +x, north at -z.
// Survey dimensions from NRICH 2690 and NAHF isea.d_0002_0040_0020_0060_0010.
// The painted surfaces are interpretations made for this study.
export function build(T) {
  const root=new T.Group()
  root.name='sasin-study'
  let seed=661
  const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296)
  const pi = Math.PI, tau = 2*pi, tiles = []
  const ink='#2b2324', black='#19191f', edge='#44282a', ash='#524947', iris='#f1d99a'
  const red='#a63828', deep='#752925', cinnabar='#d34f2e', coral='#ea7546', rust='#9a5031'
  const ivory='#f4e7c7', flax='#e4c28d', ochre='#c98b42', bronze='#966033', straw='#ecc773'
  const blue='#296068', teal='#568782', pine='#414e43', mint='#8db299', mist='#c6c6af'
  const wine='#6a363b', plum='#985058', flesh='#e7b787'
  let g
  function at(x,y,sx,sy,fn,angle=0){
    g.save()
    g.translate(x,y)
    if(angle)g.rotate(angle)
    g.scale(sx,sy)
    fn()
    g.restore()
  }
  function alpha(a,fn){g.save();g.globalAlpha*=a;fn();g.restore()}
  function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function brush(p,c,s,w){
    if(c){g.fillStyle=c;g.fill(p)}
    if(s&&w){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}
  }
  const paths=new Map()
  function path(c,d,s=ink,w=1.5){
    let p=paths.get(d)
    if(!p){p=new Path2D(d);paths.set(d,p)}
    brush(p,c,s,w)
  }
  function pen(c,w,d){path(null,d,c,w)}
  function stroke(c,w,...xy){
    const p=new Path2D()
    p.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)p.lineTo(xy[i],xy[i+1])
    brush(p,null,c,w)
  }
  function oval(c,x,y,w,h=w,s=null,l=1,a=0){
    const p=new Path2D()
    p.ellipse(x,y,w,h,a,0,tau)
    brush(p,c,s,l)
  }
  function blend(x,y,u,v,...stops){
    const d=g.createLinearGradient(x,y,u,v)
    for(let i=0;i<stops.length;i+=2)d.addColorStop(stops[i],stops[i+1])
    return d
  }
  function both(fn){for(const i of [-1,1])at(0,0,i,1,()=>fn(i))}
  function tile(id,w,h,art,kind='mural'){tiles.push({id,w,h,art,kind})}

  // Reusable grain. Paint and masonry use the same mineral surface.
  function stoneGrain(){
    const n=384, canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const ctx=canvas.getContext('2d'), data=ctx.createImageData(n,n)
    const lum=new Float32Array(n*n)
    // The lattice wraps at both edges. A running sum along each cell
    // avoids interpolation divisions per pixel on lower powered devices.
    for(let d=64;d>=2;d/=2){
      const size=n/d+1, a=new Float32Array(size*size)
      const power=40+d*.2
      for(let i=0;i<a.length;i++)a[i]=rand()-.5
      for(let i=0;i<size;i++){
        a[(i+1)*size-1]=a[i*size]
        a[(size-1)*size+i]=a[i]
      }
      for(let j=0;j<n;j++){
        const r=Math.floor(j/d)*size, v=j%d/d
        let l=j*n, f=(a[r]*(1-v)+a[r+size]*v)*power
        for(let i=r+1;i<r+size;i++){
          const t=(a[i]*(1-v)+a[i+size]*v)*power, step=(t-f)/d
          for(let k=0;k<d;k++)lum[l++]+=f+step*k
          f=t
        }
      }
    }
    for(let i=0;i<n*n;i++){
      const l=lum[i]+(rand()-.5)*103, c=128+l+(l<-49?-19:l>53?22:0)
      data.data[i*4]=c+2
      data.data[i*4+1]=c
      data.data[i*4+2]=c-4
      data.data[i*4+3]=255
    }
    ctx.putImageData(data,0,0)
    return canvas
  }
  function weather(t,noise){
    const {w,h,kind}=t, mural=kind==='mural', stone=kind==='stone', trim=kind==='trim'
    const scale=Math.min(450,Math.max(100,w*.68))
    g.save()
    g.globalCompositeOperation='overlay'
    g.globalAlpha=mural ? .42:.44
    g.drawImage(noise,0,0,w,h)
    g.restore()
    // Speckling, mineral deposits and small chips stop at the edges of a stone.
    for(let i=0;i<w*h/945;i++){
      const x=rand()*w,y=rand()*h,r=rand()**5*4+.38
      const rim=Math.min(x,w-x,y,h-y)<.09*Math.min(w,h)
      const c=rand()<.52?'#25212a':'#fff4d8'
      g.globalAlpha=(rim ? .27:.13)*rand()+.025
      if(r<1.7)fill(c,x,y,r*1.8,r)
      else oval(c,x,y,r,.28*r+.52,null,0,rand()*.7-.2)
    }
    g.globalAlpha=1
    if(stone){
      for(let i=0;i<125;i++){
        const x=w*rand(),y=h*rand(), r=4+rand()*17
        stroke('#231b1714',rand()+.45,x,y,x+r,y-r*.42)
        stroke('#fff4cf18',rand()+.31,x,y+1,x+r,y-r*.43+1)
      }
    }
    if(!trim){
      for(let i=0;i<w/250+1;i++){
        const x=w*rand(), y=rand()<.5?0:h, f=y===0?1:-1, bend=(rand()-.5)*3
        let a=x,b=y
        for(let j=0;j<6;j++){
          const u=a+bend+(rand()-.5)*scale*.046,v=b+f*rand()*scale*.052
          stroke('#2d242554',.9,a,b,u,v)
          stroke('#fff9d948',.8,a+1,b,u+1,v)
          a=u;b=v
        }
      }
    }
    if(mural){
      // Translucent, irregular remnants of deposits over the pigments.
      for(let j=0;j<w*h/12400;j++){
        const x=rand()*w,y=rand()*h,r=rand()**2*scale*.12
        at(x,y,1,.45+rand(),()=>{
          const d=g.createRadialGradient(0,0,0,0,0,r+.001)
          d.addColorStop(0,j%4?'#efe2ca62':'#381e1c37')
          d.addColorStop(1,'#d6d8d500')
          fill(d,-r,-r,r*2,r*2)
        },rand())
      }
    }
    if(mural||kind==='slab'){
      fill(blend(0,0,0,h,0,'#1f151082',.075,'#25140712',.22,'#00000000',.73,'#00000000',.96,'#29140935',1,'#20150783'),0,0,w,h)
      fill(blend(0,0,w,0,0,'#1b120a7c',.053,'#210b0711',.2,'#00000000',.84,'#00000000',.968,'#24181021',1,'#20150976'),0,0,w,h)
    }
  }
  function atlas(){
    const canvas=document.createElement('canvas'), noise=stoneGrain(), rects={}, shelves=[]
    const W=3488, pad=6
    let H=0
    tiles.sort((a,b)=>b.h-a.h)
    for(const t of tiles){
      const w=t.w+2*pad,h=t.h+2*pad
      let row=shelves.find(r=>r.x+w<=W)
      if(!row){row={x:0,y:H};shelves.push(row);H+=h}
      t.x=row.x+pad;t.y=row.y+pad
      row.x+=w
    }
    const limit=(globalThis.innerWidth||1200)<660?2040:3072
    const ratio=Math.min(1,limit/H,limit*1.055/W)
    canvas.width=Math.round(W*ratio)
    canvas.height=Math.round(H*ratio)
    g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    g.scale(canvas.width/W,canvas.height/H)
    g.lineCap='round'
    g.lineJoin='round'
    fill('#9a8a78',0,0,W,H)
    for(const t of tiles){
      const {id,x,y,w,h,art,kind}=t
      rects[id]=[(x+.55)/W,1-(y+.55)/H,(w-1.1)/W,-(h-1.1)/H]
      g.save()
      g.translate(x,y)
      g.beginPath()
      g.rect(-pad,-pad,w+2*pad,h+2*pad)
      g.clip()
      const m=kind==='mural'
      fill(m?'#a99785':kind==='slab'?(id==='floor'?'#8b8279':'#938879'):kind==='trim'?'#a18d78':'#a2998c',-pad,-pad,w+2*pad,h+2*pad)
      if(m){
        const b=g.createRadialGradient(w*.47,h*.43,0,w*.46,h*.49,Math.max(w,h)*.63)
        b.addColorStop(0,'#f5e9cd97')
        b.addColorStop(1,'#33211f5e')
        fill(b,-pad,-pad,w+pad*2,h+pad*2)
      }
      g.save()
      if(m)g.globalAlpha=.91
      if(m)granite(w,h)
      art?.(w,h)
      g.restore()
      weather(t,noise)
      g.restore()
    }
    g.globalCompositeOperation='overlay'
    g.globalAlpha=.48
    g.fillStyle=g.createPattern(noise,'repeat')
    g.fillRect(0,0,W,H)
    g.globalCompositeOperation='source-over'
    g.globalAlpha=.058
    g.fillRect(0,0,W,H)
    g=null
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=limit<2600?2:4
    tex.name='sasin-mineral'
    return [tex,rects]
  }
  function granite(w,h){
    for(let i=0;i<25;i++){
      const x=w*rand(),y=h*rand()
      const r=Math.min(w,h)*(.09+rand()*.31)
      at(x,y,.65+rand()*.6,1+rand()*.65,()=>{
        const d=g.createRadialGradient(0,0,0,0,0,r)
        d.addColorStop(0,['#96441f40','#f8ede249','#36455245','#eee3be3e','#32233d24'][i%5])
        d.addColorStop(1,'#bbae9700')
        fill(d,-r,-r,r*2,r*2)
      },-.24+rand()*.42)
    }
  }
  function seam(x,y,X,Y,w=1){
    const t=(Y-y)/(Math.hypot(X-x,Y-y)||1)
    const dx=-t,dy=Math.sqrt(1-t*t)
    stroke('#2e201c78',w*2.4,x,y,X,Y)
    stroke('#201d1da2',w*.9,x,y,X,Y)
    stroke('#fff3dca1',w*.82,x+dx*w,y+dy*w,X+dx*w,Y+dy*w)
  }
  // Variable-width strokes in the scale of a mural, with an arc-length frame
  // for the individual stripes, feather filaments and rows of scales.
  function lineOf(nodes){
    const p=[]
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-2]||nodes[0],b=nodes[i-1],c=nodes[i],d=nodes[i+1]||c
      const n=Math.ceil(Math.hypot(b[0]-c[0],b[1]-c[1])/5)+2
      for(let j=0;j<n;j++){
        const t=j/n,u=t*t,v=u*t
        p.push(b.map((q,k)=>q+.5*((c[k]-a[k])*t+(2*a[k]-5*q+4*c[k]-d[k])*u+(3*(q-c[k])+d[k]-a[k])*v)))
      }
    }
    p.push([...nodes[nodes.length-1]])
    let length=0
    for(let i=0;i<p.length;i++){
      const a=p[i-1]||p[0], b=p[i],c=p[i+1]||b
      const dx=c[0]-a[0],dy=c[1]-a[1],len=Math.hypot(dx,dy)||1
      length+=Math.hypot(b[0]-a[0],b[1]-a[1])
      b[2]=Math.max(.03,b[2])
      b.push(-dy/len,dx/len,length)
    }
    return p
  }
  const off=(p,v)=>[p[0]+p[3]*p[2]*v,p[1]+p[4]*p[2]*v]
  function sample(p,s){
    let a=0,b=p.length-1
    if(s<=0)return p[a]
    if(s>=p[b][5])return p[b]
    while(b-a>1){
      const k=a+b>>1
      if(p[k][5]>s)b=k
      else a=k
    }
    const t=(s-p[a][5])/(p[b][5]-p[a][5])
    return p[a].map((q,i)=>q+(p[b][i]-q)*t)
  }
  function band(p,u,v,c,outline=null,w=1){
    const a=new Path2D()
    a.moveTo(...off(p[0],u))
    for(let i=1;i<p.length;i++)a.lineTo(...off(p[i],u))
    for(let i=p.length-1;i>=0;i--)a.lineTo(...off(p[i],v))
    a.closePath()
    brush(a,c,outline,w)
  }
  function strokeOf(nodes,c=ink,line=null,w=1){
    const p=lineOf(nodes)
    band(p,-1,1,c,line,w)
    return p
  }
  function stripe(p,s,a,b,c=ink,w=1){
    const q=sample(p,s)
    stroke(c,w,...off(q,a),...off(q,b))
  }
  function shortGrid(p,a,b,step,u,v){
    for(let s=a;s<b;s+=step){
      const q=sample(p,s), k=step*.82
      const mid=off(sample(p,s+k*.43),(u+v)/2)
      const arc=new Path2D()
      arc.moveTo(...off(q,u))
      arc.quadraticCurveTo(...mid,...off(q,v))
      brush(arc,null,edge,1.1)
      stripe(p,s+.95,u,u+.35*(v-u),'#f4d992a3',.96)
    }
  }
  function scales(p,u,v,size=16,fade=1){
    const length=p[p.length-1][5], cells=(v-u)/6
    function vertex(x,y){
      const q=sample(p,x)
      return off(q,u+y*cells)
    }
    alpha(fade,()=>{
      for(let s=3;s<length;s+=size){
        const q=sample(p,s)
        if(q[2]<8)continue
        for(let j=0;j<6;j++){
          const x=s, y=j
          const a=vertex(x,y),b=vertex(x+size,j+1)
          const c=vertex(x+size,y),d=vertex(x,j+1)
          const dx=(b[0]-a[0])*.05,dy=(b[1]-a[1])*.05
          stroke('#ffedc05c',1.3,a[0]+dx,a[1]+dy,b[0]+dx,b[1]+dy)
          stroke(ink,1.05,...a,...b)
          stroke(black,1.05,...d,...c)
        }
      }
    })
  }
  function plumes(nodes,c1=ink,c2=red,c3=flax,barbs=5){
    const a=strokeOf(nodes,c1,ink,1.65)
    band(a,-.63,-.16,c2)
    band(a,-.16,.13,c3)
    for(let i=0;i<barbs;i++){
      const y=.2+i*.69/barbs
      band(a,y,y+.038,i%2?c2:c3)
    }
    return a
  }
  function eye(x,y,r,angle=0,c=iris){
    at(x,y,r,r,()=>{
      path(c,'M-1.2 .1Q-.59-1.08 .33-.93Q1-.82 1.15 .09Q.11 1.33-1.2 .1Z',black,.17)
      oval(red,.08,-.07,.68,.79,edge,.09)
      oval(black,.24,.01,.49,.59)
      oval(ivory,.32,-.3,.16,.11)
      pen(ink,.14,'M-1.38-.15Q-.18-2.27 1.53-.13')
      pen(flax,.096,'M-.97 .61Q.25 1.42 1.06 .4')
    },angle)
  }
  function onWall(id,width,fn){
    tile(id,Math.round(width*1.28),902,(w,h)=>at(0,0,w/width,h/704,fn))
  }
  // Local translucent washes pick out the more weathered areas without
  // suggesting that modern observers can read every one of the feet or eyes.
  function wash(x,y,w,h,tone='#d4be9561',a=0){
    at(x,y,w,h,()=>{
      const deposit=g.createRadialGradient(-.05,.09,0,0,0,1)
      deposit.addColorStop(0,tone)
      deposit.addColorStop(1,'#e5dbc600')
      fill(deposit,-1,-1,2,2)
    },a)
  }
  // North. The serpent passes between the forelegs, above the shell,
  // between the hind legs, then through its own tail loop.
  function over(x,y,w,h,fn){
    g.save()
    g.beginPath()
    g.rect(x,y,w,h)
    g.clip()
    fn()
    g.restore()
  }
  function serpent(nodes,back=false){
    const p=strokeOf(nodes,back?ash:edge,black,1.6)
    band(p,-.82,.72,back?'#826355':rust)
    band(p,-.62,.14,back?'#b4664d':cinnabar)
    band(p,-.51,-.38,coral)
    band(p,.02,.57,back?mist:teal)
    band(p,.19,.28,flax)
    band(p,.47,.70,ivory)
    band(p,.76,.93,blue)
    for(let i=4;i<p[p.length-1][5];i+=6){
      const q=sample(p,i)
      if(q[2]>6)stroke('#39242386',.86,...off(q,.5),...off(sample(p,i+.8),.85))
    }
  }
  function tortoiseFoot(x,y,r,a){
    at(x,y,r,r,()=>{
      path(mist,'M-10-7 Q-2-12 8-6 Q10-3 6 3 L2 10 Q-3 12-11 7 Q-19 7-21 11 Q-24 3-19-4Z',ink,1.75)
      for(let i=0;i<3;i++)at(-17,i*6-5,1-.1*i,1,()=>{
        path(flax,'M8-1Q-9-6-12 6Q-8 3-3 5Q4 5 8 1',ink,1.35)
        pen(ash,.69,'M0 0Q-3 0-4 4')
      })
      pen(edge,1,'M-5-4Q-7 2-2 3M-2-5Q-.3 1 4 2')
    },a)
  }
  function tortoiseHead(){
    path(ink,'M-65 51Q-39 34-32 12Q-35 26-67 23Q-39 17-28-2Q-14-24 9-29L32-37L48-51Q44-29 28-27L11-2Z')
    path(mist,'M-57 57Q-29 40-33 27L-14 16Q-23 9-17-4Q-12-18 9-20Q29-26 43-44Q42-33 31-28L33-24L4 4Q-1 12 10 8Q45-5 60-29Q55-4 34 13L11 24Q-14 51-57 57',ink,2.15)
    path(ivory,'M-42 52Q-24 37-21 25L-12 18Q-2 24 14 16Q-15 49-42 52Z',null)
    path(teal,'M-23 8Q-27-12 8-24Q-12 1-8 7L-34 22Q-37 25-52 24Q-34 21-23 8',ink,1.5)
    path(red,'M-6 12Q5 8 12-3L38-30Q24-9 13-4Q3 5 18 4Z',edge,1)
    pen(ink,1.8,'M-13 11Q0 20 27 7M-27 25L-10 15Q-4 24-11 24')
    eye(.5,-8,8,-.68,ivory)
    oval(ink,28,-26,2.3,1.72,null,0,-.47)
    pen(black,1.5,'M17-25Q24-21 29-23')
    for(let i=0;i<5;i++)stroke(ash,.95,5+i*3,24-i*1.25,9+i*3,22-i*1.4)
  }
  function darkTortoise(){
    // Long strokes behind the shell and the far pair of limbs.
    const tail=[[610,390,10],[651,403,13],[715,446,14],[803,446,13],[881,411,11],[925,344,10],[930,260,9],[884,194,9],[827,177,8],[776,196,8],[763,238,9],[782,269,8],[827,282,7],[885,263,7],[947,227,7],[1004,218,6],[1075,228,4],[1106,215,.2]]
    // Separate the two strands at the self-crossing, with the tail on top.
    const round=tail.slice(0,11),strand=tail.slice(11)
    round.push([780,268,8],[800,277,4],[815,281,.1])
    strand[0]=[772,256,.1]
    strand.splice(1,0,[791,272,6.5])
    serpent(round,true)
    serpent(strand,true)
    const a=strokeOf([[361,419,24],[310,446,21],[249,438,12],[190,433,7],[144,452,5],[123,468,7]],pine,ink,2)
    band(a,.13,.76,flax)
    band(a,-.56,-.12,rust)
    shortGrid(a,128,247,9,-.43,.7)
    tortoiseFoot(126,466,.92,-.58)
    const b=strokeOf([[601,406,25],[638,455,26],[699,480,15],[704,490,8],[672,503,5.7],[615,527,6],[588,547,5]],pine,ink,2)
    band(b,-.85,.03,red)
    band(b,-.6,-.31,coral)
    band(b,.18,.58,mist)
    tortoiseFoot(595,544,.91,-.62)
    path(mist,'M699 489Q723 494 747 528L731 518L730 523L717 512Q731 538 764 546Q728 542 710 523Z',edge,1.3)
    // Recurved neck, turquoise crest and stippled margins.
    const neck=strokeOf([[402,401,54],[358,391,54],[327,365,45],[331,328,30],[371,307,21],[448,295,14],[489,276,12],[513,256,13]],pine,ink,2.6)
    band(neck,-.84,-.48,teal)
    band(neck,-.68,-.54,mint)
    band(neck,-.42,.62,ivory)
    band(neck,-.32,-.04,cinnabar)
    band(neck,.07,.17,flax)
    band(neck,.45,.72,red)
    for(let i=25;i<162;i+=23){
      const q=sample(neck,i)
      for(const side of [-.67,.81])oval(edge,...off(q,side),3.6,3.8,flax,1)
    }
    at(524,238,.94,.94,tortoiseHead,-.11)
    // Near limb and long tapering tail return over the rear loop.
    const rear=strokeOf([[693,377,35],[749,389,32],[776,425,24],[813,480,20],[844,496,15],[865,509,7],[912,544,5],[916,557,5],[893,561,4]],pine,ink,2.2)
    band(rear,-.8,.39,red)
    band(rear,-.64,-.26,ivory)
    band(rear,-.19,.05,coral)
    band(rear,.28,.56,blue)
    shortGrid(rear,210,295,8,-.5,.54)
    tortoiseFoot(896,563,.86,-.2)
    path(blend(706,335,701,413,0,deep,.5,cinnabar,.82,coral,1,ivory),'M639 341C715 337 774 352 831 372Q878 391 898 369Q881 394 844 390C805 386 779 362 760 404Q724 415 685 401L645 397Z',ink,2.7)
    pen(ivory,3,'M734 398Q750 363 799 380M771 377Q808 387 837 387')
    path(blend(527,344,545,461,0,'#9b3e2c',.4,'#b85236',.7,'#ce6443',1,ochre),'M383 336C475 362 533 323 661 340Q690 343 715 356Q692 387 694 397Q673 427 643 438Q530 483 393 447Q359 433 364 393Q366 360 383 336Z',edge,3.8)
    // Individual scutes are wider at the centre of the curved carapace.
    function scute(x,y){
      const u=x/8
      return [389+286*u+Math.sin(pi*y)*7+2*y-14*(1-u)*y,346+(1-u)*4-12*u+6*Math.sin(2*pi*u)+y*(79+22*Math.sin(pi*u))]
    }
    for(let j=0;j<4;j++){
      let pts=[]
      for(let i=0;i<=8;i++){
        const p=scute(i,j/3)
        pts.push(...p)
        if(i<8&&j<3){
          const q=scute(i+.13,j/3+.13),r=scute(i,(j+1)/3)
          const s=scute(i+.09,(j+1)/3-.12)
          stroke(edge,1.93,...p,...q,...s,...r)
          stroke('#f2b9777a',1.5,q[0]+2,q[1],s[0]+2,s[1])
          const m=scute(i+.56,(j+.51)/3)
          oval((i+j)%3?'#d260373c':'#6826213c',...m,13,10)
          pts.push(...scute(i+.18,j/3+.031),...scute(i+.79,j/3+.03))
        }
      }
      stroke(edge,1.96,...pts)
    }
    pen(flax,3,'M379 412Q429 456 551 448Q613 446 677 417')
    pen(ink,1.2,'M382 419Q521 489 685 416')
    const saddle=[[469,344,6],[500,320,13],[547,306,14],[595,313,15],[637,342,14],[663,405,12],[693,436,13],[715,446,14],[803,446,13]]
    over(439,278,298,199,()=>serpent(saddle,true))
    // Neck and body of the serpent weave over the knot, then below it.
    serpent([[370,443,5],[347,443,12],[287,420,12],[245,377,12],[220,292,12],[234,229,13],[287,163,13],[366,116,13],[466,88,13],[585,86,14],[692,112,12],[763,154,11],[796,193,10],[807,241,10],[798,287,10],[766,317,10],[715,325,10],[673,302,9],[659,268,10],[654,237,10]])
    over(759,168,57,49,()=>serpent(round,true))
    path(blue,'M650 253Q642 244 645 233Q639 215 636 201Q652 224 661 226Q671 242 668 268L680 299Q658 284 651 264Q640 264 629 254Q621 244 622 226L636 248Z',ink,2.2)
    path(ink,'M667 261Q665 244 656 237Q647 227 646 220Q676 241 668 281Z',null)
    path(ivory,'M638 248Q644 260 649 254Q656 273 673 298Q652 284 648 267Q629 261 622 230Z',null)
    path(cinnabar,'M647 256L638 216L647 246L659 246Q663 262 655 270Z',deep,1)
    eye(658,242,5.3,1.17,mint)
    // Converging vapours rise just above both open mouths.
    strokeOf([[556,228,.2],[574,207,3.7],[581,187,2],[596,169,3],[600,151,.1]],cinnabar)
    strokeOf([[638,246,.2],[622,220,3],[618,198,2],[605,178,2.9],[600,151,.1]],red)
    pen(flax,1.7,'M569 217Q594 201 592 183Q593 167 599 163M625 211Q618 206 616 187Q616 177 601 162')
    // The near foreleg completes the loop.
    path(blend(410,429,460,522,0,deep,.26,cinnabar,.5,flax,1,ivory),'M386 418Q418 440 444 441Q419 463 440 484L496 549Q521 581 492 591Q468 599 463 588Q514 583 482 552L419 499Q396 482 392 468Q369 451 386 418Z',ink,2.65)
    oval(bronze,424,469,12,13,ink,2)
    oval(mist,424,468,7,6,ash,1)
    pen(black,1.6,'M433 490Q459 524 483 544')
    tortoiseFoot(477,589,.9,-.06)
    wash(669,540,430,125,'#dbbe8f4d')
    wash(502,326,263,166,'#85472137')
    wash(419,626,240,88,'#83603c4a')
    seam(3,154,1197,155,1.08)
    seam(1074,0,1072,155,1.32)
  }
  onWall('north',1200,darkTortoise)
  function talon(x,y,s,a,mirror=1,tiger=false){
    at(x,y,mirror*s,s,()=>{
      path(tiger?ivory:mint,'M-15-4Q-13-11-3-11Q7-13 13-8L19-6L19 5L9 12L-8 10Q-17 10-15-4Z',ink,2)
      path(tiger?flax:teal,'M-16 0Q-3 7 8 3L12 12L-9 8Z',null)
      for(let i=-1;i<=1;i++)at(4,i*7,1-.15*Math.abs(i),1,()=>{
        path(tiger?flax:ochre,'M-1-4Q1-12 11-10Q19-9 20-3Q21 4 16 7L11 4Q7-1 4 2L0 3Z',ink,2.1)
        path(ivory,'M12-9Q32-11 29 5Q28 12 18 17Q25 4 13 2Z',ink,1.75)
        pen(bronze,1.15,'M0-6L6-3M6-9L10-5')
      },i*.61-.25)
      pen(edge,1.55,'M-14-5L-12 4M-9-7L-7 5')
    },a)
  }
  function tassel(x,y,sx,sy,angle=0,color=pine){
    at(x,y,sx,sy,()=>{
      for(let j=5;j>=0;j--){
        const y=j*4.25,u=-115+9*j
        const a=strokeOf([[0,0,2.21],[-35,-18+y,1.85],[-67,-17+y*1.3,1.13],[u-8,-46+y*2.1,.07]],j%3?color:rust)
        band(a,.14,.4,flax)
      }
    },angle)
  }
  function flame(x,y,r,a=0){
    at(x,y,r,r,()=>{
      path(ink,'M-9 5C-16 1-36-25-22-45Q-21-32-11-34C-22-59 10-66 3-89Q24-75 14-51Q8-41 20-44Q26-47 23-54C43-39 16-18 17-5Q11 3-9 5Z')
      path(cinnabar,'M-5 2C-11-6-24-25-20-37Q-17-26-6-29C-18-53 12-63 6-79Q16-67 9-46Q4-32 18-39L28-46Q25-28 17-24Q10-18 13-6Z',deep,1)
      path(straw,'M4-3C-1-15-16-21-12-27Q-11-22-5-23Q-6-40 6-47Q2-21 16-29Q10-21 4-3Z',null)
      path(ivory,'M-5 0Q-13-12-7-18Q3-26 6-16Q10-7 3 0Z',edge,1.55)
    },a)
  }
  function tripleCollar(x,y,sx,sy,a=0){
    at(x,y,sx,sy,()=>{
      for(const [u,v,c] of [[-19,-12,red],[-12,-2,teal],[-2,8,ivory],[8,11,mist],[11,17,deep]]){
        path(c,'M'+u+' -19q8 19 0 38l'+(v-u)+' 0q9-18 0-38Z',ink,1.1)
        stroke('#fff4d078',.9,u+.8,-17,u+4,0,u+.8,16)
      }
    },a)
  }
  function antler(x,y,s,a){
    at(x,y,s,s,()=>{
      path(blend(-35,-5,-16,-57,0,ash,.46,bronze,1,mist),'M-9 0Q-4-12-14-26Q-18-27-17-32Q-19-39-27-44C-55-59-105-65-98-94Q-96-106-90-99C-103-77-64-72-25-55L-16-55Q-12-50-12-44L-9-40Q-2-48 2-37L1-29Q5-21 6-10L10 1Z',ink,2.3)
      pen(flax,1.62,'M-5-4L-8-18L-15-37L-24-48Q-44-60-83-72')
      pen(ink,1.84,'M-6-11L4-15M-10-24L0-27M-16-35L-11-41M-23-44L-17-53')
    },a)
  }
  function dragonFace(){
    // Curled horns, cupped ears, raised eyes, cheek flares and a long red tongue.
    antler(13,-25,.85,.18)
    antler(-30,-21,.98,-.04)
    path(blend(9,-70,53,-34,0,ivory,.5,teal,1,pine),'M25-16Q12-52 59-68Q47-54 47-34Q44-15 31-8Z',ink,2)
    path(plum,'M28-14Q23-44 52-59Q44-50 43-38Q39-21 28-14Z',edge,1)
    pen(ink,2.1,'M31-19Q29-38 45-49')
    path(blue,'M-89-7Q-59-26-54-21Q-40-52-18-33Q-2-43 9-40Q25-38 32-13L41 6L22 20L-59 17L-75 11Q-89 22-102 28Q-93 17-92 9L-113 11Q-109 0-89-7Z',ink,2.9)
    path(mint,'M-69 1Q-85-21-88-50Q-81-32-68-40Q-53-39-51-15L-46-11Q-60-1-69 1Z',ink,2.1)
    path(red,'M-70-5L-84-37Q-57-20-57-11Z',edge,1.36)
    pen(flax,1.8,'M-60-8Q-62-24-79-32Q-75-19-69-17')
    path(blend(-2,-25,12,36,0,teal,.67,mist,1,ivory),'M-70 6Q-53-2-48-19Q-26-41-14-19L5-20Q19-24 27-7Q46-6 46 10L38 24L19 26L12 37L-6 40Q-23 27-29 20L-65 16Z',ink,2.45)
    path(deep,'M-50 12Q-28 10 15 15L31 11L34 28L22 43Q-2 36-24 23L-50 17Z',ink,2)
    path(ivory,'M9 10L26 10Q16 18 21 29Q8 22 9 10Z',edge,1.8)
    path(ivory,'M-37 14L-27 14Q-35 19-28 26Q-38 25-37 14Z',edge,1.3)
    for(let j=0;j<5;j++)at(-22+j*5,15,1,.8,()=>path(ivory,'M0 0L2 7L5 0Z',edge,.83))
    path(blend(-11,19,7,54,0,blue,1,mist),'M-51 17C-15 19 1 36 34 37L41 44L31 51Q25 64 13 65Q-4 65-10 46Q-34 44-51 17Z',ink,2.1)
    path(ivory,'M19 45L32 46Q29 36 37 29Q24 29 19 45Z',edge,1.51)
    pen(ink,1.85,'M-22 36Q3 35 13 47Q31 57 23 63M-11 49Q-4 46 3 51')
    path(cinnabar,'M-54 6Q-23 8 1 8Q8 7 18 3Q38-10 45 6Q50 19 37 18Q27 16 21 8Q-9 21-54 6Z',edge,2)
    oval(black,34,5,4.8,2.1,coral,1.1,.11)
    path(pine,'M-41-5C-49-14-52-32-70-27Q-84-19-74-11Q-89-9-91-29Q-85-52-64-46Q-44-43-37-23Z',ink,1.68)
    pen(black,1.65,'M-76-12Q-80-14-79-20Q-83-25-78-34Q-65-48-45-24')
    path(ink,'M-47-4Q-45-44-25-45Q-4-46 1-17Q5-53 21-42Q31-40 34-18Q25-24 17-17L3-7Q-5-7-4-1L-36 0Z')
    path(mint,'M-44-5Q-41-35-26-36Q-9-39-6-18L-1-5Q-10-23-33-13Z',null)
    path(cinnabar,'M-44 4Q-43-27-30-24Q-13-32-6-13Q1-5-8 2Z',edge,1.1)
    path(cinnabar,'M1-15Q1-38 14-32Q25-35 31-17Q14-21 5-8Z',edge,1.35)
    eye(-23,-7,12,-.27,flax)
    eye(16,-17,9.4,-.07,ivory)
    oval(blue,-4,-7,6.5,5.6,ink,1.55)
    pen(black,1.3,'M-7-6L-2-2L-8 1M-42 10L-51 7L-46 1')
    // The exhalation curls clear of the forward horn.
    const tongue=strokeOf([[1,28,2],[35,32,7.5],[91,26,5],[148,8,7],[173,-26,9],[188,-74,7],[209,-96,4],[228,-99,.2]],cinnabar,ink,1.75)
    band(tongue,-.71,-.35,coral)
    band(tongue,.56,1,deep)
    for(const [dx,dy,s,a] of [[-3,-1,1,-.29],[-8,3,.74,.15]]){
      at(dx,dy,s,s,()=>{
        strokeOf([[31,8,.4],[60,7,2.6],[64,-11,1.1],[80,-49,1.9],[104,-68,.77],[129,-70,.1]],ink)
      },a)
    }
    pen(ivory,1.4,'M-33 18Q-55 24-57 8L-49-4M25 1Q32-5 45 1')
  }
  function crestTines(x,y,sx,sy,a=0){
    at(x,y,sx,sy,()=>{
      for(let i=0;i<3;i++)at(i*6,i*5,1-i*.08,1-i*.08,()=>{
        path(i===0?pine:i===1?red:ivory,'M-3 2C-29-12-55 24-84-7C-54 2-44-14-21-14Q-5-14 2-6Z',ink,1.35)
        pen(flax,.97,'M-5-5Q-15-14-41-6')
      },.24-i*.24)
    },a)
  }
  function dragonWing(){
    const fan=blend(476,284,880,469,0,teal,.36,blue,.73,'#332633',1,'#4a2830')
    // The shoulder flames consist of three recurved lobes over a long fan.
    path(fan,'M816 525C862 502 879 445 848 411C832 389 798 380 755 376C648 369 654 317 568 300Q632 324 645 354Q657 377 698 392C636 390 607 346 546 336C619 368 615 374 666 410C610 404 546 354 479 348C569 367 597 427 707 450Q775 468 782 500L816 525Z',ink,2.8)
    path(blend(596,334,852,462,0,coral,.64,red,1,cinnabar),'M814 517C894 441 830 394 769 391Q661 392 631 340Q679 376 745 372C848 367 891 428 857 478Q845 504 814 517Z',edge,1.72)
    pen(coral,2.3,'M821 510Q875 470 852 425Q829 378 752 379Q657 370 651 358')
    path(cinnabar,'M641 348Q682 387 753 392C807 395 828 404 829 422Q830 442 809 438Q792 433 798 419Q805 411 810 418Q812 426 816 426Q829 423 810 410Q800 404 757 401C713 398 660 382 641 348Z',deep,1.1)
    path(red,'M560 337C627 352 668 393 718 400Q810 413 795 444Q809 430 820 448C829 465 813 481 797 476Q783 472 778 451Q775 424 721 411C663 396 609 357 560 337Z',edge,1.65)
    pen(coral,2.25,'M600 352Q690 402 726 403C771 409 806 422 790 442C783 456 800 476 812 460Q816 451 805 447')
    path(cinnabar,'M538 366Q595 381 655 418C683 432 760 436 764 463Q757 481 743 466C737 458 725 454 709 451C632 436 592 384 538 366Z',edge,1.4)
    pen(coral,1.65,'M589 390Q649 426 704 434Q749 441 760 461')
    pen(ivory,1.5,'M788 498Q772 480 749 474M783 436Q774 420 744 418M840 417Q825 390 776 387')
    path(ink,'M803 519Q786 513 789 495Q797 483 807 496Q790 499 807 505Q827 499 813 486L799 479Q810 477 820 477Q838 491 827 511Z',red,2)
    // Fine vanes at the trailing edges.
    for(let i=0;i<7;i++){
      const x=689+17*i,y=392+8*i
      pen(i%2?ash:blue,1.1,'M'+x+' '+y+'q-47-8-86-39t-67-38')
    }
    plumes([[831,397,.3],[811,367,16],[761,351,13],[687,343,12],[623,304,6],[581,272,.15]],ink,cinnabar,mint,3)
    pen(cinnabar,2.83,'M786 353Q833 365 824 381Q817 390 810 377')
    for(let j=0;j<3;j++){
      const a=strokeOf([[752-j*76,363+j*24,1],[676-j*57,339+j*17,2],[635-j*45,291+j*21,3],[612-j*60,289+j*22,2],[573-j*59,269+j*33,1.5],[512-j*44,228+j*30,.14]],j===1?cinnabar:pine)
      band(a,.51,.76,flax)
    }
  }
  function azureDragon(){
    // Hair streams behind each outstretched limb. Recessive contours are kept
    // lighter than the shoulder and face, where more of the pigment survives.
    alpha(.88,()=>{
      tassel(274,448,1.47,1.29,.29)
      const p=strokeOf([[481,354,24],[420,383,20],[355,422,19],[290,448,17],[230,447,9],[172,480,7],[122,522,7],[101,516,6]],blue,ink,2.6)
      band(p,-.73,-.37,ivory)
      band(p,-.3,.26,red)
      band(p,.09,.34,cinnabar)
      band(p,.68,.92,teal)
      shortGrid(p,272,380,8,-.75,.5)
      talon(114,520,1.13,-.44,-1)
      tassel(451,466,1.29,1.16,-.35)
      const p2=strokeOf([[473,364,28],[500,407,22],[544,453,19],[546,470,17],[504,457,14],[463,433,12],[446,447,9],[464,514,8],[495,572,6],[538,611,9]],blue,ink,2.3)
      band(p2,-.81,-.49,cinnabar)
      band(p2,-.32,.29,teal)
      band(p2,.6,.82,ivory)
      scales(p2,-.28,.99,16,.7)
      shortGrid(p2,205,382,8,-.38,.7)
      talon(547,611,1.42,-.5,1)
      // The high foreleg projects to the right of the chest.
      tassel(958,437,.96,.86,-.23)
      const fore=strokeOf([[917,399,19],[952,441,22],[968,428,13],[985,389,10],[1043,342,8],[1107,341,7],[1124,352,8]],pine,ink,2.4)
      band(fore,-.83,-.28,cinnabar)
      band(fore,-.14,.37,mint)
      band(fore,.31,.62,flax)
      shortGrid(fore,93,266,8,-.57,.5)
      talon(1139,363,1.18,1.06)
    })
    // Stepped tail, breast, throat and flame-shaped ascent ornament.
    flame(731,220,.62,-1.22)
    crestTines(768,208,1.17,1,.29)
    const p=strokeOf([[21,136,.1],[35,161,4],[74,173,8],[100,217,11],[127,228,12],[189,232,16],[237,255,21],[300,302,26],[356,311,28],[428,305,29],[485,321,29],[579,379,33],[681,427,43],[795,458,59],[854,447,64],[885,405,63],[883,365,50],[850,329,33],[816,315,22],[761,297,19],[730,273,17],[721,240,13],[739,217,10],[795,209,11]],blue,ink,3.35)
    band(p,-.98,-.81,ash)
    band(p,-.8,-.5,teal)
    band(p,-.47,-.25,pine)
    band(p,-.2,.03,red)
    band(p,-.05,.09,cinnabar)
    band(p,.1,.39,mint)
    band(p,.42,.69,teal)
    band(p,.72,.94,flax)
    band(p,.83,.9,ivory)
    scales(p,-.87,.64,18,.89)
    shortGrid(p,206,1229,11,.68,.97)
    const near=strokeOf([[821,494,37],[803,528,22],[753,558,16],[696,590,9],[661,628,9],[677,644,6]],pine,ink,2.7)
    band(near,-.89,-.48,cinnabar)
    band(near,-.16,.54,mist)
    band(near,.2,.31,ivory)
    shortGrid(near,75,202,9,-.27,.6)
    tassel(788,533,1.27,.86,.06)
    talon(686,642,1.56,-.28)
    // Along the outside edge the crimson vanes taper into two hooked tips.
    plumes([[856,300,1],[907,325,10],[936,352,9],[960,394,11],[969,404,3],[977,395,.3]],edge,cinnabar,coral,4)
    plumes([[927,359,1],[949,401,10],[954,429,7],[969,437,4],[974,421,.1]],pine,deep,mint,2)
    dragonWing()
    tripleCollar(815,314,1.04,1.15,.24)
    // Fan of small scales on the left side of the neck.
    for(let i=0;i<4;i++){
      at(739+i*7,269+i*7,1,.85,()=>path(i%2?red:flax,'M-8-8Q8-4 16 11L1 4L-1 10Q-7 2-8-8Z',edge,1.2),.22)
    }
    at(864,190,1.115,1.12,dragonFace,-.052)
    wash(602,619,338,163,'#ead0a279',.14)
    wash(1032,384,197,175,'#e1ca9569')
    wash(121,511,227,151)
    wash(476,216,256,82,'#eae0cd51',.24)
    wash(591,352,135,47,'#dbb68874',.36)
    wash(808,239,172,42,'#e0cfa557',-.06)
    seam(1,224,1198,223,.98)
    seam(1,531,1198,531,1.13)
    seam(132,0,132,224,.95)
  }
  onWall('east',1200,azureDragon)
  // West. The tiger's lightly barred flank, raised paw and peak-edged wings
  // differ from the dragon's scale net, wing vanes and curling horns.
  function tigerHead(){
    // Rounded far ear, swept head tuft and the flame at the nape.
    path(pine,'M-42-9Q-70-48-44-50Q-31-54-20-30Z',ink,2.7)
    path(plum,'M-46-16Q-62-37-46-42Q-37-46-30-29Z',ink,1.9)
    const lock=strokeOf([[-21,-25,12],[-17,-44,15],[0,-54,12],[29,-58,11],[59,-78,5],[101,-91,.34]],pine,ink,1.9)
    band(lock,-.67,.04,mint)
    band(lock,.36,.6,flax)
    strokeOf([[6,-39,.4],[32,-46,3.2],[71,-73,2],[114,-80,.1]],black)
    path(blend(1,-45,3,31,0,ash,.4,mist,.65,flax,1,ivory),'M-46-38Q-22-52-9-33Q10-52 27-29Q39-15 39-2Q48 18 65 20L43 31L39 23Q32 36 17 37Q9 49-5 54Q-32 53-42 25Q-58 8-58-7Q-66-28-46-38Z',ink,2.9)
    // Open jaw and crimson breath.
    path(deep,'M-55-2Q-23 9-13 35Q-16 44-27 48Q-37 52-58 39Q-42 27-51 22Q-60 15-55-2Z',ink,2)
    path(blend(-19,45,-137,30,0,red,.45,cinnabar,1,coral),'M-31 32Q-47 22-62 20Q-92 17-120 37Q-132 46-159 36Q-139 57-100 52Q-75 69-51 52Q-37 51-31 32Z',edge,2.1)
    path(coral,'M-55 32Q-75 20-114 38Q-92 35-99 44Q-86 42-80 49Q-70 38-60 37Z',null)
    path(mist,'M-66 48Q-35 47-31 32Q-13 24-12 16Q10 20 21 32Q16 45-1 53Q-12 70-34 60Q-63 58-66 48Z',ink,2)
    pen(black,2.2,'M-50 51Q-23 60-8 38Q-3 44-11 48Q-15 52-3 51')
    path(ivory,'M-36 44Q-39 28-28 20Q-30 34-21 38L-23 43Z',ink,1.55)
    path(ivory,'M-62 1Q-62 20-48 26Q-53 16-44 11Z',ink,1.55)
    for(let j=0;j<4;j++)at(-48+j*4.8,16+j*3,1,1,()=>path(ivory,'M-2-1L0 5L4 0Z',edge,1.1),.4)
    path(ivory,'M-60-13C-83-7-69 8-54 14Q-49 20-38 19Q-27 34-10 23Q-12 9-22 4Q-29-5-43-4Z',ink,2.2)
    for(let i=0;i<8;i++)oval(edge,-53+5*i,6+i%3*4+i*.9,1.12)
    path(cinnabar,'M-68-24Q-46-27-36-8Q-42-2-48 1L-65-5Q-71-13-68-24Z',ink,2.3)
    path(black,'M-67-16Q-54-19-57-9L-47-6Q-55-3-61-6Z',null)
    path(ash,'M-41-24Q-31-40-14-26Q-2-43 9-29Q17-4 7 13Q-8 13-11 9L-8-5Q-21-15-27 0Z',ink,2.65)
    path(ivory,'M-47-10Q-36-31-27-27Q-15-23-18-9Q-30 4-47-10Z',edge,1.2)
    path(cinnabar,'M-13-7Q-9-28 4-28Q13-23 13-8Q6 10-10 6Z',ink,1.75)
    eye(-33,-13,8.7,.18,flax)
    eye(1,-8,11.2,.08,ivory)
    path(ink,'M-32-31C-35-56-7-59-2-44Q9-68 36-39Q11-52-1-26Q-9-52-25-37L-9-31Z',black,1.3)
    path(mist,'M18-4C23-32 61-31 68-6Q50-13 48 3C41 17 22 19 18-4Z',ink,2.8)
    path(plum,'M24-3Q35-24 56-10Q48-11 44 1Q34 10 24-3Z',edge,1.55)
    pen(ivory,1.67,'M26-4Q40-9 48-6')
    for(let i=0;i<3;i++)strokeOf([[14,5+i*5,.33],[25,15+i*3,2],[46-i*5,8+i*5,.12]],ink)
    pen(ink,1.72,'M-8 21Q12 28 16 15M-8 28Q2 31 3 40')
    pen(ash,1.06,'M-31 10Q-6 3 21 20M-27 16Q-4 19 13 31M-23 22Q-4 26-2 38')
  }
  function tigerWing(){
    // Paired tapering flares, turned-in roots and three longer flourishes.
    path(blend(328,420,630,292,0,deep,.35,cinnabar,.7,coral,1,flax),'M330 508C278 466 302 443 310 403C326 343 406 393 491 348Q589 293 646 241Q604 290 544 334C489 377 409 362 368 381Q335 396 359 406Q381 414 362 440Q347 456 337 440Q316 414 347 396Q310 417 328 453Q341 474 365 469Q405 452 399 479Q395 493 372 485Q342 479 352 498Q359 518 392 531C364 532 342 519 330 508Z',edge,2.4)
    pen(coral,3.6,'M368 519Q343 511 326 482Q278 380 343 371Q372 365 428 365Q507 366 582 294')
    path('#edd3a2','M329 431Q328 411 348 406Q340 412 346 425Q348 434 358 432Q334 450 329 431Z',edge,1.22)
    path(cinnabar,'M302 378C265 309 335 320 410 322Q471 324 519 297Q433 353 366 337Q298 322 310 368Q314 386 323 369Q301 377 315 349Q338 338 336 366Q331 394 310 387Z',deep,1.72)
    path(red,'M306 339Q279 291 386 304Q373 305 356 308Q309 312 306 339Z',edge,1.3)
    plumes([[361,306,.1],[426,304,6],[527,275,7],[574,239,11],[597,237,6],[631,188,.27]],pine,cinnabar,ivory)
    plumes([[365,336,.2],[453,330,7],[517,305,6],[570,272,13],[609,266,11],[648,234,4],[658,202,.13]],deep,coral,ivory)
    plumes([[397,358,.1],[489,351,6],[571,316,6],[598,288,9],[627,292,5],[664,255,.2]],pine,cinnabar,flax,3)
    for(let i=0;i<3;i++)strokeOf([[457,340-i*11,.1],[544,325-i*20,1.4],[596,298-i*21,1.2],[643,289-i*29,.1]],ash)
  }
  function whiteTiger(){
    alpha(.93,()=>{
      // The stretched left paw sits in the darker part of the lower slab.
      tassel(204,473,-1.1,.83,.54)
      const fore=strokeOf([[325,461,20],[265,467,19],[222,456,13],[171,419,9],[140,421,7]],mist,ink,2.35)
      band(fore,-.86,-.42,ivory)
      band(fore,.13,.5,rust)
      shortGrid(fore,98,196,7,-.84,-.22)
      talon(138,422,1.03,-.36,-1,true)
      tassel(669,458,-1,1.08,-.4)
      const h=strokeOf([[719,408,26],[677,437,22],[636,461,20],[605,494,15],[622,507,13],[666,495,10],[699,490,12],[673,511,9],[593,568,7],[578,600,10]],flax,ink,2.3)
      band(h,-.94,-.58,red)
      band(h,-.45,.56,ivory)
      band(h,.7,.85,ash)
      legBars(h,65,11)
      talon(588,603,1.24,.45,1,true)
    })
    // The S curve of the neck is steeper here than on the east side.
    crestTines(361,221,-1.07,.95,-.31)
    const t=strokeOf([[1133,80,.1],[1122,127,3],[1087,159,5],[1072,207,8],[1020,239,10],[979,303,13],[936,326,15],[884,341,17],[844,378,21],[774,387,23],[692,380,31],[585,433,36],[477,456,45],[364,467,52],[293,449,55],[267,395,39],[283,345,25],[344,303,20],[382,259,18],[370,225,15],[314,215,13],[278,221,12]],ivory,ink,2.9)
    band(t,-.96,-.69,flax)
    band(t,-.68,-.63,bronze)
    band(t,-.51,.34,'#fff1d3')
    band(t,.24,.48,mist)
    band(t,.57,.79,ash)
    band(t,.8,.94,teal)
    band(t,-.92,-.85,cinnabar)
    // Narrow red border of the stepped tail and sparse, hook-shaped bars.
    const tail=t.slice(0,Math.round(t.length*.405))
    band(tail,-.96,-.55,cinnabar)
    band(tail,-.7,-.64,coral)
    for(let s=382;s<885;s+=44){
      const p=sample(t,s),v=off(p,.92)
      at(...v,1,1,()=>{
        path(ash,'M-7 0Q-9 7-1 13Q6 19-2 30Q10 25 5 12L1 9L6-1Z',ink,1.08)
        pen(blue,1,'M11-1Q2 11 14 18')
      },Math.atan2(-p[3],-p[4]))
    }
    // Bands and linked marks along the throat.
    for(let s=1023;s<1252;s+=23){
      const q=sample(t,s), v=off(q,-.41)
      at(...v,.92,.98,()=>{
        path('#7964439c','M-7 1Q-7-8-1-5L6-9L5-3Q3 2 9 5Q4 8-3 4Z',ash,1.15)
        pen(flax,1.72,'M-3-3L0 2L4-1')
      },Math.atan2(-q[3],q[4])-.1)
    }
    for(let s=1006;s<1266;s+=19){
      const q=sample(t,s), v=off(q,.48)
      at(...v,1.19,.92,()=>{
        path(mist,'M-6 0Q-13-14-2-16Q-8-10-2-10Q6-15 6-2L12 3Q7 9 2 4Q-4 0-10 5Z',ash,1.14)
        pen(ink,1.18,'M-5-7Q2-9 3 1L-4 0')
      },Math.atan2(-q[3],q[4])+.15)
    }
    // Back leg with a thin red border and two folded tufts.
    tassel(784,434,-1.3,.91,-.16)
    const h=strokeOf([[682,375,.28],[712,383,13],[737,404,25],[777,438,19],[841,479,19],[924,490,16],[1008,493,12],[1076,514,9],[1102,539,7],[1095,561,6],[1073,562,7]],ivory,ink,2.45)
    band(h,-.89,-.52,mint)
    band(h,.55,.87,red)
    band(h,.76,.92,cinnabar)
    band(h,.39,.48,flax)
    legBars(h,52,24)
    pen(deep,3.2,'M711 375Q772 373 778 421Q816 485 900 496Q924 496 919 488Q911 484 918 481Q926 479 925 493Q952 488 954 505Q944 497 927 504Q758 496 740 405Z')
    talon(1066,563,1.24,.14,-1,true)
    const f=strokeOf([[345,476,29],[374,520,18],[471,582,13],[502,623,9],[499,643,8],[481,642,6]],ivory,ink,2.4)
    band(f,-.92,-.64,red)
    band(f,.18,.62,flax)
    band(f,.69,.82,ash)
    shortGrid(f,148,220,9,-.45,.82)
    tassel(386,534,1.3,.96,.23)
    talon(464,638,1.49,.24,-1,true)
    path(cinnabar,'M242 388Q211 424 227 484Q237 504 258 502Q243 515 232 504Q216 490 218 463Z',edge,2)
    tigerWing()
    at(252,192,1.11,1.11,tigerHead,-.09)
    tripleCollar(370,276,.72,.95,2.19)
    wash(210,264,274,164,'#2b1a2338')
    wash(639,233,245,127,'#eee5cf58',-.65)
    wash(946,511,232,118,'#dbc79c5d',.14)
    wash(476,627,205,104,'#debd9049')
    wash(565,127,60,100,'#7f4c2d5c')
    seam(1,229,1199,230,1.11)
    seam(1,482,1199,484,1.04)
    seam(1099,0,1082,230,1.26)
    function legBars(a,start,step){
      for(let s=start;s<a[a.length-1][5]-14;s+=step){
        const q=sample(a,s)
        stroke(ash,.94,...off(q,-.82),...off(sample(a,s+3),-.15))
      }
    }
  }
  onWall('west',1200,whiteTiger)
  // South wall. The paler eastern and darker western birds differ in comb,
  // beak, wattles, tail fan, legs and the lotus shoots in their bills.
  function birdWing(x,y,sx,sy,dark,a=0){
    at(x,y,sx,sy,()=>{
      const feather=blend(-8,0,-83,-149,0,dark?pine:teal,.36,dark?blue:mint,.7,dark?mist:ivory,1,dark?ash:flax)
      path(feather,'M10 8C-6 39-83 43-111-24C-139-99-108-162-64-199C-113-145-99-92-87-74Q-72-55-61-60Q-58-41-37-41Q-25-22-3-23Z',black,2.28)
      // The longest flight feathers lead into two tiers of curved coverts.
      for(let i=0;i<8;i++){
        const t=i/7,f=t*9
        const p=strokeOf([[9-12*t,14+t*15,1.1],[-38-t*10,8+f,6],[-81-t*6,-17+f*1.55,6.4],[-100-t*2,-70+f,4.8],[-94-t*2,-128+f*1.15,3.7],[-62-t*4,-195+f*1.15,.12]],i%2?ivory:flax,ash,.9)
        band(p,-.95,-.41,i%3?mist:teal)
        band(p,-.32,-.04,dark?pine:mint)
        pen('#fff3c98e',1.1,'M'+(-18-t*11)+' '+(10+f)+'q-33-7-59-31')
      }
      for(let i=0;i<8;i++){
        const d=i/7
        const p=strokeOf([[-29-6*d,-8+5*d,.3],[-54,-12+d*26,5],[-96+d*7,-45+d*46,5+2*d],[-119+d*8,-99+d*77,.11]],dark?ash:mist,ink,1.15)
        band(p,-.75,-.41,ivory)
        band(p,.33,.6,dark?pine:mint)
      }
      path(dark?red:coral,'M10 6Q-9 13-22 3Q-90-22-91-66Q-74-62-67-72Q-66-51-51-54Q-44-53-41-59Q-38-39-19-45Q-15-33 2-34Q14-17 10 6Z',ink,2.25)
      path(dark?teal:ivory,'M10 4Q-23 6-43-9Q-77-29-88-62Q-72-65-70-69Q-65-49-47-53L-41-56Q-31-38-19-42Q-15-23 1-30L4-23Q-5-14-21-25Q-34-24-43-39Q-49-34-64-42Q-58-28-38-18Q-10-6 10-3Z',edge,1.6)
      pen(wine,2,'M-68-50Q-61-31-46-26Q-28-14-17-14Q-4-5 10-7')
      for(let i=0;i<7;i++){
        at(-68+8*i,-39+i*3.35,1,1,()=>{
          pen(edge,1.1,'M-5-2L-5-10M-2 2L-1-8M1 5L2-7')
        },-.44+i*.08)
      }
      for(let i=0;i<4;i++)at(-73+i*17,-28+9*i,1,1,()=>{
        path(dark?mist:ivory,'M-9-4Q-1-6 9 2Q9 11-3 6Q-10 4-9-4Z',ink,1.02)
        pen(ochre,.91,'M-5-1L1 3L3-1')
      },.28)
    },a)
  }
  function birdTail(male){
    const tone=male?deep:cinnabar
    const x=male?204:172
    plumes([[181,405,5],[116,390,12],[71,347,14],[50,277,10],[60,203,9],[91,128,3],[118,87,.14]],edge,tone,flax,5)
    plumes([[192,401,8],[106,393,11],[62,349,13],[45,285,13],[49,223,10],[76,169,8],[99,140,4],[118,93,.11]],blue,tone,coral,7)
    plumes([[181,402,6],[123,380,15],[81,339,11],[78,266,10],[114,206,7],[152,185,4],[184,156,.15]],ink,red,male?ochre:ivory,4)
    plumes([[180,393,6],[110,379,11],[61,323,10],[59,258,13],[82,201,10],[137,136,10],[x-15,100,8],[x,51,6],[x+12,6,.13]],ink,cinnabar,male?coral:ivory,5)
    for(let i=0;i<3;i++){
      const q=strokeOf([[84+i*9,206-i*7,.33],[129,159+i*7,2.4],[160,118+i*11,2.65],[x+5,73+i*8,.18]],i===1?coral:ink)
      band(q,-.2,.31,ivory)
    }
  }
  function avianFoot(x,y,sx,sy,a){
    at(x,y,sx,sy,()=>{
      path(mist,'M-4-9L4-9L7-5L12 1L11 8Q6 5 3 8L-4 5L-14 9L-20 7L-13 1L-4-1Z',ink,1.9)
      for(let k=0;k<3;k++)at(2+k*1.5,k*3,1-.12*k,1,()=>{
        const p=strokeOf([[0,0,2.9],[10,-4,3],[19,-3,2.9],[25,1,2.1],[23,7,.2]],bronze,ink,1.25)
        band(p,-.54,.04,ivory)
        stripe(p,9,-1,1)
        stripe(p,15,-1,1)
      },-.29+k*.22)
      path(ivory,'M-9 2Q-24 2-22 16Q-17 9-11 9Z',edge,1.2)
    },a)
  }
  function avianLeg(nodes,s,a){
    const p=strokeOf(nodes,mist,ink,1.6)
    band(p,-.84,-.34,flax)
    shortGrid(p,54,137,6,-.74,.91)
    const [x,y]=nodes[nodes.length-1]
    avianFoot(x,y,s,s,a)
  }
  function avianHead(male){
    path(male?deep:teal,'M-15-6Q-49-19-74-66Q-72-40-86-43Q-60-5-43 4Q-69 3-88-21Q-79 18-25 19Z',ink,1.86)
    path(male?cinnabar:ivory,'M-10-10Q-36-5-72-48Q-62-18-43-11Q-56-9-74-18Q-47 3-23 9Z',ash,1.3)
    pen(flax,1.55,'M-27 3Q-63-2-70-19M-22 8Q-56 8-69-4')
    path(red,'M-6-11Q-18-15-13-27Q-8-42-14-53Q-3-47-1-31Q4-46-6-71Q8-63 11-46Q16-37 11-19L7-9Z',edge,2.1)
    path(coral,'M-8-11Q-11-24-6-30Q-4-23-1-23Q9-40 2-61Q17-36 4-12Z',null)
    path(male?ochre:ivory,'M-26 8Q-19-18-6-17Q15-19 16-7Q26-3 20 6Q16 11 1 13L-20 18L-31 35L-44 31L-39 17Z',ink,2.3)
    if(male){
      path(black,'M10-9Q31-22 46-6L54 8Q36-3 32 4Q28 14 17 7Q28 4 18 1L9-1Z',ink,2.3)
      pen(flax,1.5,'M14-6Q28-14 45-5M17 5Q23 7 35 0')
    }else{
      path(ochre,'M11-6Q28-10 41 1Q29-2 25 2Q24 10 14 8Q22 4 13 3Z',ink,1.83)
      pen(black,1.26,'M15 0Q32 0 34 1')
    }
    for(let i=0;i<(male?4:3);i++)at(5-9*i,8+i*2,1-i*.09,1-i*.05,()=>{
      const y=male?27:19
      path(blend(-6,3,4,y,0,deep,.43,cinnabar,.71,coral,1,red),'M2 0Q12 15 1 '+y+'Q-14 23-7 1Z',ink,1.45)
      pen(flax,1.13,'M0 5Q4 13 1 17')
    },.45+i*.14)
    eye(3,-4,5.4,-.24,ivory)
    pen(blue,1.33,'M-19 5Q-9-14-1-8M-8 3Q-14 8-22 8')
    for(let j=0;j<4;j++)stroke('#503322',1.1,-8-j*4,1+j*.9,-17-j*4,5+j)
  }
  function lotusShoot(male){
    const end=male?-155:-194,tx=male?21:17
    const p=strokeOf([[21,0,2],[52,-9,5.5],[66,-35,8],[62,-59,8],[29,male?-83:-106,8],[12,male?-105:-130,6],[tx-5,end+29,4],[tx,end+8,.91]],ivory,ink,1.6)
    band(p,-.92,-.57,teal)
    band(p,.21,.73,male?deep:cinnabar)
    pen(pine,1.75,'M42-4C91-18 108-73 64-103M30-9Q57-41 41-65')
    path(male?blue:ivory,'M19-2Q58-26 42-50C32-69 8-42 20-34Q14-46 30-39Q42-31 36-20Z',ink,1.41)
    path(male?teal:mist,'M47-17Q50-52 22-70Q42-91 22-93Q7-87 18-80Q-2-94 16-101Q50-93 53-56Z',edge,1.45)
    path(male?coral:ivory,'M18 0C31 5 66 11 42 31Q27 29 38 18Q41 24 44 20Q38 7 17 2Z',ink,1.46)
    if(!male){
      path(mist,'M31 1Q70 0 69 20Q65 34 56 23Q53 18 59 18Q65 12 31 1Z',edge,1.3)
      pen(cinnabar,1.5,'M72-20Q99-55 77-85')
    }
    at(tx,end,1,1,()=>{
      path(cinnabar,'M0 9Q-21-4-10-24L-4-19L0-34L6-21L13-27Q19-3 0 9Z',ink,1.8)
      path(coral,'M0 6Q-7-4 0-28Q11-10 0 6Z',deep,1.16)
      path(mint,'M0 10Q-10 8-14-8Q-7 1 0 2Q10-2 16-12Q16 3 0 10Z',edge,1.33)
    },male?-.22:.22)
  }
  function mountain(x,y,sx,sy,a=0,color=deep){
    at(x,y,sx,sy,()=>{
      path(ash,'M-78 14Q-48 6-32-15L-19-12L8-54L21-41L38-17L50-21Q65-6 89 10Q58 8 34 3Q0-5-22 6Q-45 15-78 14Z',ink,1.53)
      path(color,'M-77 13Q-53 5-32-14L-18-10L9-51L36-14L50-17Q68 4 85 9Q67 7 44-3L29-3L6-31L-14-6L-27-7Q-53 13-77 13Z',edge,1.21)
      path(ivory,'M-65 11Q-35 6 2-14Q24-14 48 3Q26-1 11-3Q-24-2-65 11Z',edge,1.3)
      pen(ochre,1.52,'M-31-6Q-19 2-5-13L8-38L17-25')
    },a)
  }
  function vermilionBird(male){
    const shade=male?deep:red
    // Left foot gathered and right foot extended above broken mountain ridges.
    mountain(124,male?642:610,.81,.88,.04,red)
    mountain(264,male?617:597,.82,.77,-.06,male?rust:pine)
    mountain(315,male?633:605,.52,.54,-.12,red)
    mountain(225,male?646:667,.78,.5,-.19,pine)
    mountain(108,male?660:627,.52,.42,-.17,bronze)
    avianLeg([[213,386,7],[199,433,10],[154,475,6],[191,518,2.9],[male?247:213,546,4]],1.03,.11)
    avianLeg([[257,387,9],[236,459,8],[255,486,3.75],[male?302:272,male?526:525,4]],.98,-.1)
    birdWing(271,male?359:354,male?-.87:-.91,male ? .9:.96,male,-.02)
    birdTail(male)
    path(blend(185,367,211,488,0,pine,.35,male?deep:blue,.73,male?teal:mist,1,ivory),'M243 333C312 359 239 469 157 484Q138 485 113 468Q163 461 166 440Q119 441 71 416Q134 428 185 376Z',ink,2)
    // Down-feathers on both folded thighs.
    for(let i=0;i<8;i++){
      const t=i*5
      const p=strokeOf([[228+t*.6,397,.7],[207+t*.7,434,6],[181+t,465,5],[142+t*1.3,481+t*.03,.1]],i%2?ivory:mist,pine,.86)
      band(p,-.85,-.5,male?blue:flax)
      shortGrid(p,48,105,5,-.45,.72)
    }
    path(male?teal:mist,'M210 392Q204 469 80 468Q135 469 145 433Q163 414 210 392Z',edge,1.64)
    for(let i=0;i<13;i++){
      strokeOf([[197-i*2,405,.5],[155-i,444,1.52],[100+i*2,448+i*2,.12]],i%3?ivory:pine)
    }
    pen(shade,3,'M201 397Q197 410 187 426Q181 444 153 456Q154 469 126 474M253 416Q243 446 224 456Q222 471 187 475')
    // Stepped throat stripes and the circular rise of the breast.
    const head=male?239:229
    const q=strokeOf([[169,397,14],[214,393,26],[251,377,29],[267,350,22],[256,313,17],[229,293,13],[209,281,12],[204,255,11],[224,241,10],[242,head,9]],male?teal:mint,ink,2.35)
    band(q,-.96,-.71,ash)
    band(q,-.61,-.34,male?deep:pine)
    band(q,-.23,.31,male?cinnabar:red)
    band(q,-.16,.06,coral)
    band(q,.38,.98,ivory)
    shortGrid(q,31,283,8,.42,.96)
    at(238,head,.91,.91,()=>lotusShoot(male))
    at(238,head,.89,.89,()=>avianHead(male),male ? .11:-.09)
    plumes([[241,361,.1],[224,377,11],[192,393,11],[142,399,9],[81,411,9],[44,403,7],[15,352,.08]],ash,shade,ivory,4)
    birdWing(232,349,male ? .78:.81,male ? .96:.97,male,male ? .13:.04)
  }
  for(const [id,male] of [['vermEast',false],['vermWest',true]])onWall(id,400,()=>{
    at(male?400:0,male?3:8,male?-1:1,.98,()=>vermilionBird(male))
    wash(male?208:173,224,165,193,'#e5d7b651',-.32)
    wash(249,538,132,87,'#d4ae7155')
    wash(male?76:335,636,132,101,'#8267475b')
    seam(0,136,400,134,.84)
    seam(male?173:215,0,male?173:216,135,.79)
  })
  // Flower scrolls of the first course. The west lintel has six curls and no
  // central jewel. The other three scrolls turn back from a central bloom.
  function painting(id,w,h,W,H,fn,kind='trim'){
    tile(id,w,h,(u,v)=>at(0,0,u/W,v/H,()=>{
      if(kind==='trim'){
        granite(W,H)
        fill(blend(0,0,0,H,0,'#2c202651',.19,'#f2e7ca0f',.73,'#edd9b760',1,'#2f29291c'),0,0,W,H)
        g.globalAlpha=.91
      }
      fn()
    }),kind)
  }
  function edgeBand(w,h,lower=true){
    fill(blend(0,0,0,6,0,ink,.36,deep,.82,red,1,flax),0,0,w,6)
    if(lower)fill(blend(0,h-10,0,h,0,ivory,.28,flax,.44,red,.72,cinnabar,.92,deep,1,ink),0,h-10,w,10)
    else fill(edge,0,h-3,w,3)
  }
  function lobe(x,y,w,h,a=0,c=red,light=ivory){
    at(x,y,w,h,()=>{
      path(blend(-.65,-.45,.61,-.4,0,edge,.28,c,.54,light,.8,c,1,edge),'M0 0C.12-.37.74-.73.06-1C-.54-.9-.32-.41 0 0Z',ink,.054)
      pen(edge,.029,'M0-.1L.04-.76')
    },a)
  }
  function spray(x,y,w,h,a=0,c=rust,light=ivory){
    at(x,y,w,h,()=>{
      for(let i=-2;i<=2;i++)lobe(0,4,21,62-Math.abs(i)*11,.58*i,i%2?c:pine,light)
      both(()=>path(c,'M0 3Q-11-10-34-5C-39 1-28 4-29 9Q-7 8 0 3Z',edge,1.5))
      oval(flax,0,4,4.1,3.7,edge,1.6)
    },a)
  }
  function lotus(x,y,r,kind=0,petals=6){
    at(x,y,r,r,()=>{
      for(let i=0;i<petals;i++)at(0,0,1,1,()=>{
        path(blend(-.26,-.2,.29,-.8,0,rust,.41,ivory,.81,kind?teal:red,1,edge),'M-.32-.36Q-.59-.71 .0-1Q.59-.71 .32-.36L0-.23Z',ink,.045)
        pen(mist,.029,'M0-.39Q.12-.63 0-.85M-.18-.55Q0-.66 .18-.55')
      },(2*i+1)*pi/petals)
      for(let i=0;i<petals;i++)at(0,0,1,1,()=>{
        path(blend(0,-.3,0,-.67,0,kind?red:blue,.52,ivory,1,flax),'M-.2-.21Q-.48-.51 0-.69Q.48-.51 .2-.21Z',edge,.042)
        oval(kind?red:pine,0,-.56,.046,.054)
      },i*tau/petals)
      oval(ochre,0,0,.37,.37,ink,.05)
      oval(kind?ink:deep,0,0,.28,.28,ivory,.031)
      oval(flax,0,0,.095,.095)
      for(let i=0;i<7;i++)oval(ivory,.185*Math.cos(i*tau/7),.185*Math.sin(i*tau/7),.022)
    })
  }
  function pennant(x,y,s,side,tint=teal){
    at(x,y,s*side,s,()=>{
      const p=strokeOf([[1,4,3],[19,2,4],[33,-15,3.4],[26,-26,3.8],[21,-22,.1]],tint,edge,1.23)
      band(p,-.81,-.16,ivory)
      path(tint,'M9-4Q35-10 47 4Q17 5 9-4Z',edge,1.2)
      pen(flax,1.2,'M14-2L43 3')
    })
  }
  function scrollBloom(kind,tone){
    const c=tone?red:teal
    if(kind===0){
      spray(0,21,1.1,1.27,0,c)
      both(i=>{
        const p=strokeOf([[0,30,.6],[24,29,3],[39,39,6],[34,51,5],[26,44,.1]],i>0?c:pine,ink,1.34)
        band(p,-.64,-.16,ivory)
        pennant(0,5,.97,1,tone?pine:red)
      })
    }else if(kind===1){
      both(()=>{
        const p=strokeOf([[0,25,2.8],[29,4,4],[53,-10,4],[46,-38,4],[26,-43,6],[25,-31,1.3]],c,ink,1.57)
        band(p,-.63,-.15,flax)
      })
      path(blend(0,0,0,-46,0,c,.38,ivory,.82,red,1,edge),'M0 19C-8 4-31 0-22-16Q-10-13-15-33Q-7-31 0-46Q14-37 12-27L20-24Q13-16 25-14Q22 1 0 19Z',edge,1.81)
      both(()=>{
        path(c,'M0 17Q-6-4-24-15Q-23-1-7 9L0 14Z',ink,1.23)
        pen(ochre,1.2,'M0 6Q-11-13-9-23')
        pennant(0,26,.95,1)
      })
      lobe(0,30,14,27,pi,red)
    }else{
      // A little jewel emerges above the downward-facing lotus.
      spray(0,-28,.84,.77,0,c)
      for(let i=-2;i<=2;i++)lobe(0,-11,24,60-Math.abs(i)*9,pi-i*.57,c)
      both(()=>{
        path(c,'M-1-2Q-23-19-50-8Q-40 7-12 5Z',ink,1.37)
        path(mist,'M-23 5C-17 19-42 31-38 43Q-60 21-49 6Z',edge,1.63)
        pennant(0,-17,1.05,1)
      })
      oval(flax,0,-16,13,12,edge,2)
      path(deep,'M-7-17Q0-35 7-17Q2-8-7-17Z',ink,1.34)
      lobe(0,43,19,31,pi,c)
    }
  }
  function vineRow(W,styles,side){
    edgeBand(W,180,false)
    const n=styles.length,d=W/n
    const vine=[]
    for(let i=0;i<=n;i++){
      const x=i*d,u=i%2?1:-1
      vine.push([x,90,3.3])
      if(i<n)vine.push([x+d*.23,90+u*57,4],[x+d*.49,90+u*72,4.5],[x+d*.79,90+u*46,3])
      if(i>0&&i<n){
        spray(x,91+u*23,.62,.87,u>0?pi:0,i%2?pine:rust)
        lobe(x,90-u*25,17,42,u>0?0:pi,cinnabar)
      }
    }
    const p=strokeOf(vine,side===0||side===2?rust:pine,edge,1.5)
    band(p,-.64,-.33,ivory)
    for(let i=0;i<n;i++)at((i+.5)*d,92,d/178,i%2?-1:1,()=>{
      const c=(i+side)%2?deep:pine
      both(()=>{
        const q=strokeOf([[82,39,.3],[68,7,3.5],[44,-31,4.5],[43,-51,1.5],[54,-58,2],[64,-46,5],[57,-42,.33]],c,ink,1.2)
        band(q,-.71,-.24,flax)
        lobe(60,34,14,33,.96,c)
      })
      at(0,4,.96,styles[i]===2&&i%2?-.97:.97,()=>scrollBloom(styles[i],(i+side)%2))
    })
  }
  const order=['N','E','S','W']
  for(const [i,pattern] of [[0,[1,1,2,1,1]],[1,[0,0,2,0,0]],[2,[0,0,2,0,0]],[3,[0,0,0,1,0,1]]]){
    painting('vine'+order[i],920,172,954,180,()=>vineRow(954,pattern,i))
  }
  painting('vineCorner',423,142,640,180,()=>vineRow(640,[1,0,1,0],1))
  painting('vineBuds',423,142,640,180,()=>vineRow(640,[0,1,0,1],2))
  // Three six-petalled flowers on each exposed soffit of the second course.
  function soffitFlowers(kind){
    edgeBand(1000,132,false)
    for(let i=0;i<3;i++){
      const x=500+286*(i-1)
      both(j=>at(x*j,70,1,1,()=>{
        spray(37,0,.68,.94,pi/2,kind?red:teal)
        pennant(41,-3,.59,1,deep)
      }))
      lotus(x,68,49,i%2===kind)
    }
  }
  for(const k of [0,1])painting('flowers'+k,970,129,1000,132,()=>soffitFlowers(k))
  // The second course. Each of the four landscapes has its own direction,
  // attendants and attributes. Human figures are only a few centimetres high.
  function cloud(x,y,sx,sy,c=red,a=0){
    at(x,y,sx,sy,()=>{
      for(let j=0;j<3;j++){
        const p=strokeOf([[19*j+8,-4,.1],[19*j,-15,3.2],[19*j-4,-4,4],[19*j+10,3,3],[59+j*14,3,2],[138+j*4,-16,.1]],j===2?c:pine,edge,.88)
        band(p,-.63,.1,j===1?mist:ivory)
      }
    },a)
  }
  function streamer(nodes,c,shade=flax){
    const p=strokeOf(nodes,c,ink,1.2)
    band(p,-.71,-.23,shade)
    band(p,.51,.65,deep)
  }
  function attendantHead(x,y,s,style=0){
    at(x,y,s,s,()=>{
      path(ink,'M-7-3Q-9-13 3-13Q16-10 12 4L17 14Q8 16 5 11L-3 8Z')
      if(style===2){
        path(black,'M-9-10L-5-22L5-17L20-26L14-12L6-8Z')
        pen(flax,1,'M-6-14L8-13L14-19')
      }else{
        oval(black,7,-13,7,5,ink,1)
        pen(mist,1.1,'M0-13Q8-18 12-14')
        strokeOf([[8,-12,.4],[20,-14,2.5],[29,-22,.1]],ink)
        if(style===1)strokeOf([[9,-2,.7],[21,3,2.4],[35,-1,2.1],[48,5,.16]],red)
      }
      path(flesh,'M-8-7L-8-1L-11 3L-9 4Q-6 16 3 8L6 4Q11 1 8-3L5-2L4-8Z',ink,1.45)
      path(black,'M-9-7Q-1-8 1-16Q16-7 9-3L5-4L2-8Q-3-5-9-7Z')
      pen(ink,.9,'M-8-4L-3-3M-7 0L-4 0M4 2L6 1')
      pen(red,1.23,'M-8 5L-4 6')
      oval(straw,7,5,1.2)
    },-.07)
  }
  function arm(nodes,c,angle){
    const [x,y]=nodes[nodes.length-1]
    streamer(nodes,c)
    at(x,y,1,1,()=>{
      path(flesh,'M4-3L-5-5Q-12-4-12 1L-8 6L-6 0Q-3 4 4 2Z',ink,1.19)
      pen(edge,.82,'M-10-2L-9 2M-7-3L-6 0')
    },angle)
  }
  function windborne(x,y,s,task,coat,tilt=0){
    at(x,y,s,s,()=>{
      const flower=task==='petals', flute=task==='flute',pipe=task==='pipe',music=flute||pipe
      const gown=task==='robe', white=coat===ivory
      // Ribbons fall and rise from the shoulders and knees in separate arcs.
      for(let i=0;i<6;i++){
        const y=i*8.6,dir=white?-.45:.83
        streamer([[11,2+y*.53,2.7],[42,12+y,6],[83,-16+y,6],[119,-12+y,5],[153,-30+y,4.1],[179-i*5+dir*12,-34+y*.88+dir*8,.1]],[red,teal,flax,coat,deep,mint][i],i%2?ivory:flax)
      }
      path(white?red:blue,'M-9 24C-17 52 26 61 41 84Q60 94 58 68Q93 53 126 57Q94 49 65 37L43 27Z',ink,1.8)
      path(white?flax:mist,'M-6 43Q8 53 27 54Q42 59 49 81Q24 78 10 58Z',edge,1.1)
      pen(ink,1.37,'M46 45Q45 54 59 70M14 47L28 64M22 48L36 58')
      if(gown){
        path(red,'M1 28C21 33 62 54 48 102Q32 112 26 82L8 99L10 64Z',ink,1.76)
        pen(ivory,1.8,'M32 56L26 79M43 70L39 94')
      }
      path(blend(-10,4,35,36,0,mist,.41,coat,.74,white?flax:ochre,1,coat),'M-4-1C-18 9-18 29-6 43Q11 43 33 30Q16 21 16 7L8-2Z',edge,1.73)
      path(white?blue:flax,'M-8 1Q-4 10-1 17L15 0L7 0L-1 7L-4 1Z',edge,1.2)
      path(white?deep:teal,'M-12 36L25 24L34 30L-8 44Z',ink,1.4)
      attendantHead(-1,-9,.97,1)
      if(flower){
        arm([[-7,7,5],[-16,19,5],[-31,15,3.4]],ivory,.07)
        arm([[11,8,6],[23,22,6],[-3,41,3.7]],coat,-.76)
        path(ink,'M-26 36L-2 32Q-1 47-19 45Z',pine,1.3)
        pen(straw,1.5,'M-22 38L-6 35')
        for(let j=0;j<6;j++){
          lobe(-38-j*2,19+j*5,7.7,9.5,j*.8,j%2?red:teal)
          oval(j%2?cinnabar:mist,-13+j*2,33-j%2,2.2,1.7,edge,.77)
        }
      }else if(music){
        const X=flute?-54:-27,Y=flute?5:31
        stroke(ink,4,-6,-4,X,Y)
        stroke(ochre,2,-6,-4,X,Y)
        arm([[-8,8,6],[-18,23,6],[flute?-32:-17,flute?3:19,4]],mist,1.11)
        arm([[11,8,6],[7,24,5],[-11,4,4]],coat,.71)
        for(let j=1;j<5;j++)oval(black,-6+(X+6)*j*.195,-4+(Y+4)*j*.195,.85)
      }else{
        arm([[8,8,6],[17,21,5],[32,18,4]],flesh,2.6)
        arm([[-6,10,6],[-17,24,5],[-12,35,3]],coat,-1.35)
      }
      streamer([[12,36,1],[48,50,4.2],[84,43,3],[121,51,2],[146,39,.13]],cinnabar)
    },tilt)
  }
  function runner(x,y,s,kind,coat){
    at(x,y,s,s,()=>{
      const wing=kind===0, bowl=kind===1
      streamer([[5,26,5],[54,31,7],[91,24,6],[143,26,2.7],[169,14,.2]],coat)
      streamer([[18,17,3],[54,23,6.1],[88,4,5.2],[146,-2,3],[166,9,.28]],mint)
      path(mist,'M-4 28Q-53 43-43 59L-19 73L3 88L10 83L-16 53L3 57Q29 68 68 60L80 63L84 59L65 51L25 33Z',edge,1.89)
      path(flesh,'M-19 69L2 86L13 86L10 91L1 91L-8 86Z',ink,1.18)
      path(flesh,'M63 50L80 51L89 48L80 57L66 60Z',ink,1.18)
      pen(ink,1.36,'M-17 54L13 44M19 56L41 60M-31 58L-19 69')
      path(coat,'M-16 19Q-19 4-4-1L9-3Q11 12 32 21L57 31L45 32L83 44L49 43L53 49L12 37L-5 35Z',ink,1.71)
      pen(ivory,2.11,'M-10 2L-7 14L5-1M-3 31L17 22M26 30L52 41')
      if(wing){
        for(let i=0;i<6;i++)at(5,14,1,1,()=>{
          path(i%2?mist:teal,'M0 2Q9-21 75-23Q46-22 31-12Q21 3 0 2Z',edge,1.22)
        },-.48+i*.13)
      }
      arm([[-7,4,5],[-21,21,5],[-33,8,3]],coat,1)
      arm([[8,6,6],[29,19,4],[bowl?33:53,bowl?4:16,3.2]],coat,bowl?1.9:2.78)
      if(bowl)path(bronze,'M16-7L47-11Q48 1 35 3Q21 2 16-7Z',ink,1.41)
      attendantHead(-4,-9,.94,kind===2?2:0)
      strokeOf([[-4,22,1],[10,25,3],[45,37,2],[80,32,2],[127,43,.12]],cinnabar)
    },kind===0?-.13:.02)
  }
  function airBird(x,y,sx,sy,style=0,a=0){
    at(x,y,sx,sy,()=>{
      const rider=style===1, animal=style===2, long=style===3
      const color=animal?teal:rider?red:deep
      for(let i=0;i<3;i++){
        const w=i*8
        streamer([[21,16,4],[73,20+w,8],[109,-15+w,6],[172,-54+w,4],[long?284:227,-71+w-i*.6,.1]],i===1?color:i?pine:rust,i===0?ivory:flax)
      }
      path(blend(-5,0,45,17,0,red,.37,flax,.54,mist,1,color),'M-6-29Q15-18 5-4Q-7 12 20 9L61 2Q69 25 101 25L72 33L45 29Q32 32 17 29Q-20 17-11-6L-6-21Z',ink,1.86)
      pen(ink,1.28,'M-3-12Q-8 21 49 22L70 19M-3-7Q3 16 21 13')
      for(let i=0;i<2;i++){
        const l=strokeOf([[27+i*22,23,3],[42+i*17,40,2],[36+i*15,54,1.5],[49+i*13,59,.35]],color,ink,.85)
        band(l,-.61,-.11,ivory)
      }
      if(animal){
        path(mist,'M-16-46L-9-37L3-38L9-21Q-2-8-15-14L-29-16L-29-22L-19-30Z',ink,2.13)
        eye(-12,-26,3)
        pen(red,1.5,'M-30-21L-16-19')
        pen(ink,1.55,'M1-34Q14-39 18-49M-16-30L-22-40')
      }else{
        path(ochre,'M-18-31L-39-27L-28-31L-25-35Q-5-42-4-33Q8-36 31-53Q16-30 0-27L-2-18L-9-9Q-15-14-13-24Z',ink,1.72)
        path(red,'M-14-36Q-17-50-24-47Q-13-55-5-38Q3-51-6-63Q11-56 0-35Z',ink,1.23)
        eye(-14,-31,3.23)
        pen(red,1.77,'M-21-23Q-19-9-9-18Q-6-14-4-26')
        if(style===4)streamer([[-34,-29,2],[-26,-48,2.6],[-44,-57,4],[-59,-43,3],[-84,-52,.1]],red)
      }
      if(rider){
        path(red,'M39-31L49-29Q63-21 64-10L62 2L79 15L43 11Q28 6 33-11Z',ink,1.6)
        pen(ochre,1.7,'M40-25L47-20L55-28M48-19L42 1M62-12L57 5')
        attendantHead(43,-39,.8)
        arm([[54,-22,4],[51,-9,4],[34,-3,2.8]],coral,-.5)
      }else{
        for(let i=0;i<7;i++){
          const d=i*6
          const p=strokeOf([[15,10,1.7],[33,-6+d*.28,6],[57,-22+d*.7,5.7],[99,-68+d*1.43,.33]],i%2?color:teal,ink,1.36)
          band(p,.15,.57,i%2?flax:ivory)
        }
        for(let i=0;i<4;i++)lobe(28,19-i*5,11,29,1.16,red)
      }
    },a)
  }
  function pinePeak(){
    mountain(605,147,1.48,1.76,.03,red)
    mountain(550,158,.68,.62,-.06,pine)
    path(rust,'M601 102Q609 80 601 74Q610 66 601 51L609 40L606 30L620 40Q608 55 619 76L613 83L614 107Z',ink,1.41)
    for(let j=0;j<5;j++)at(610,86-j*12,j%2?-1:1,1,()=>{
      pen(pine,2.5,'M0 0Q13-15 27-9Q37-8 43-17')
      for(let i=0;i<6;i++)lobe(22+i*3.3,-10,13,14+(i%3)*2.5,(i-2.5)*.33,teal,mint)
    })
  }
  function landscape(i){
    edgeBand(1200,192)
    if(i===0){
      const acts=['petals','petals','flute','pipe']
      for(let j=0;j<4;j++){
        const x=92+j*288
        windborne(x,[52,59,66,61][j],[1.04,1.1,1,.99][j],acts[j],[mist,ivory,blue,teal][j],[.12,-.046,-.085,.009][j])
        cloud(x+6,145+j%2*6,.94,1.03,j%2?teal:deep)
        cloud(x-43,123,.67,.74,rust,-.2)
        spray(x+177,133,.48,.52,-.8,red)
      }
    }else if(i===1){
      alpha(.75,()=>runner(93,53,1.05,2,teal))
      cloud(40,144,.97,1.3)
      cloud(201,93,.96,.83,teal,-.29)
      cloud(269,52,.75,.67,rust)
      mountain(600,143,1.72,1.21,.02,red)
      mountain(588,161,.72,.64,-.09,deep)
      mountain(685,147,.55,.66,.2,pine)
      windborne(806,56,.91,'robe',red,.06)
      airBird(991,100,.83,.94,0)
      cloud(824,156,1,.8)
      cloud(1007,161,.88,.88,red)
      spray(331,120,.6,.73,-.48,red)
    }else if(i===2){
      for(let j=0;j<4;j++){
        const x=86+j*291
        runner(x,j%2?65:56,.99,2,[teal,red,pine,mist][j])
        cloud(x,151,.9,.97,red)
        cloud(x-13,35,1.29,.78,j%2?deep:blue,.08)
        cloud(x+104,103,.95,.8,rust)
        spray(x+172,128,.43,.48,.57,teal)
      }
    }else{
      runner(107,79,.78,0,teal)
      runner(391,73,.81,1,ochre)
      pinePeak()
      airBird(758,101,.85,.83,1)
      airBird(1025,105,.67,.78,2)
      for(let i=0;i<4;i++){
        cloud(42+i*273,153,.93,1.12,i%2?teal:deep)
        cloud(38+i*244,31,.85,.77,pine,.14)
      }
      spray(291,138,.79,1.1,.17,cinnabar)
      spray(964,77,.53,.59,-.25,rust)
    }
  }
  for(let i=0;i<4;i++)painting('air'+order[i],1344,214,1200,192,()=>landscape(i))
  // The full circles at the soffits give way to quarter-lotuses in the
  // triangular corners. Buds alternate with leaves, opening towards the room.
  function cornerBloom(x,y,r,kind=0,a=0){
    at(x,y,r,r,()=>{
      for(const [j,c] of [[-2,deep],[-1,teal],[0,bronze],[1,teal],[2,deep]]){
        at(0,0,1,1,()=>{
          const d=Math.abs(j)
          spray(0,-94,.61,.93-d*.15,0,c,d?mist:flax)
          lobe(0,-113,14,58-11*d,0,d?red:bronze,flax)
        },j*.27)
      }
      g.save()
      g.beginPath()
      g.moveTo(0,0)
      g.lineTo(-134,-134)
      g.lineTo(134,-134)
      g.closePath()
      g.clip()
      for(let j=-2;j<=2;j++)at(0,0,1,1,()=>{
        path(blend(0,-57,0,-99,0,kind?teal:blue,.47,ivory,.77,flax,1,red),'M-17-60Q-35-93 0-105Q35-93 17-60Z',edge,1.55)
        pen(kind?teal:red,2.2,'M-15-86Q-7-94 0-92Q9-94 15-86')
        lobe(0,-80,11,15,0,kind?red:teal)
      },j*.31)
      for(let j=-3;j<=3;j++)at(0,0,1,1,()=>{
        path(blend(0,-32,0,-75,0,kind?red:rust,.46,flax,.88,ivory,1,pine),'M-10-38Q-22-66 0-74Q22-66 10-38Z',ink,1.72)
        pen(kind?red:rust,1.45,'M-5-54L0-62L5-54')
      },j*.279)
      oval(deep,0,0,49,49,ink,2.5)
      oval(ochre,0,0,43,43,ivory,3.6)
      oval(kind?mint:mist,0,0,32,32,ink,3.4)
      oval(ivory,0,0,23,23,ash,1.1)
      g.restore()
    },a)
  }
  function soffitBird(x,y,sx,sy,tint,a){
    at(x,y,sx,sy,()=>{
      const p=strokeOf([[0,-6,1],[-17,10,7],[-10,28,7],[16,24,8],[57,2,7],[95,0,6],[141,19,4],[185,17,.2]],tint,ink,1.63)
      band(p,-.71,-.2,ivory)
      streamer([[8,20,2],[33,27,5],[62,17,2.8],[102,8,.1]],deep)
      path(tint,'M14 3Q52 0 76-42Q74 10 35 21Q17 25 6 21Z',edge,2)
      pen(ink,2.1,'M24 22Q49 15 70-22M13 6Q50 3 57-21')
      path(mist,'M-17 5Q-29-17-4-24Q10-32 20-20L12-14Q5-6-7-9L-12 6Z',edge,1.4)
      eye(5,-17,3.5)
      path(ochre,'M12-19Q20-18 25-11L12-14Z',ink,1.1)
      streamer([[16,-14,1],[34,-19,4],[55,-22,2],[65,-11,.08]],red)
      streamer([[23,-16,.5],[31,-33,3],[25,-42,2.4],[17,-36,.1]],teal)
      streamer([[8,26,1],[2,41,3],[-13,56,2],[-13,63,.17]],ink)
      streamer([[14,25,1],[7,39,3],[9,54,2],[5,65,.17]],tint)
    },a)
  }
  function thirdUnderside(k){
    cornerBloom(400,400,1.41,k)
    soffitBird(301,109,-1.13,1.09,k?deep:teal,.32)
    soffitBird(499,109,1.13,1.09,k?teal:deep,-.32)
    stroke(ink,5,0,0,400,400,800,0)
    stroke('#efe2bcaa',2,0,0,800,0)
    fill(blend(0,0,0,14,0,ivory,.27,flax,.44,cinnabar,.77,red,1,deep),0,0,800,13)
  }
  function fourthUnderside(k){
    cornerBloom(300,300,1.47,k)
    stroke(edge,6,0,0,300,300,600,0)
    fill(blend(0,0,0,9,0,ivory,.26,flax,.48,cinnabar,.83,deep,1,ink),0,0,600,10)
  }
  for(const k of [0,1]){
    painting('wingCorner'+k,809,405,800,400,()=>thirdUnderside(k))
    painting('budCorner'+k,518,259,600,300,()=>fourthUnderside(k))
  }
  function earthDeer(x,y,sx,sy){
    at(x,y,sx,sy,()=>{
      // One upturned horn, ruff, cloven hoofs and a split, tasselled tail.
      streamer([[-101,-22,.2],[-134,-47,5],[-158,-64,3.4],[-201,-70,.2]],deep)
      const q=strokeOf([[-101,-8,5],[-144,-41,4],[-159,-72,3],[-172,-76,1]],pine,ink,1.86)
      band(q,-.66,.02,flax)
      for(let i=-1;i<=1;i++)lobe(-177,-75,13,23,-.8+i*.86,i?deep:teal)
      for(const j of [-1,1]){
        const f=strokeOf([[-81,-6,14],[-115+3*j,10+j*9,10],[-150,17+j*14,6],[-173,11+j*19,3],[-206,j*21+10,2]],j>0?red:teal,ink,1.8)
        band(f,-.22,.53,ivory)
        const h=strokeOf([[16,1,10],[48,13,8],[74,4+j*18,4.7],[101,21*j+6,2]],j>0?red:teal,edge,1.85)
        band(h,.11,.51,flax)
        path(ink,'M94 '+(21*j+3)+'l17-4 -5 6 7 3 -16 0Z')
        path(ink,'M-200 '+(21*j+6)+'l-13-5 3 7 -5 3 14 0Z')
      }
      const p=strokeOf([[-121,-17,4],[-93,-7,19],[-54,1,17],[-20,6,21],[12,2,18],[9,-24,11],[1,-51,7],[11,-63,8]],red,ink,2)
      band(p,-.86,-.43,wine)
      band(p,.11,.73,flax)
      path(mist,'M-16-8Q-46-9-58-58Q-31-28-9-34L0-18Z',edge,1.48)
      pen(ink,1.3,'M-6-17Q-36-32-39-32M-21-12Q-48-27-51-40')
      path(ivory,'M2-48L-4-60L-23-72Q-17-74-5-69L10-70L21-67L43-58L39-52L18-52L6-38Z',ink,2.17)
      path(ink,'M4-67Q-5-85 12-92Q8-80 21-65Z')
      eye(13,-60,3.2)
      pen(red,1.95,'M24-56L41-56')
      streamer([[37,-54,1],[55,-42,4],[60,-21,2],[72,-12,.2]],pine)
    })
  }
  function highBird(x,y,sx,sy,form){
    at(x,y,sx,sy,()=>{
      const plume=form===2,scarlet=form===1
      streamer([[18,9,4],[-72,16,13],[-125,-20,10],[-158,-49,8],[-208,-62,5],[-247,-76,.11]],plume?teal:red)
      streamer([[-15,19,5],[-84,32,6],[-147,7,4],[-173,11,.07]],scarlet?red:blue)
      if(scarlet)flame(-76,14,.42,-.41)
      const p=strokeOf([[-81,19,3],[-43,17,13],[-3,6,14],[16,2,12],[25,-16,10],[1,-35,6],[5,-47,4],[23,-47,4]],red,edge,1.75)
      band(p,-.77,-.26,mist)
      band(p,.37,.79,ivory)
      path(flax,'M8-46Q19-61 26-52L40-48L30-45Q21-32 10-42Z',ink,1.8)
      eye(20,-47,3.96)
      streamer([[12,-46,.4],[19,-70,5],[1,-78,4],[-50,-78,2.5],[-70,-86,.1]],plume?teal:rust)
      if(plume){
        for(let j=0;j<6;j++)streamer([[4,0,3],[-59,-6+j*2,8],[-127,-36+j*8,6],[-145,-68+j*17,.14]],j%2?red:pine)
      }else{
        path(mist,'M-12 1Q-44-45-73-47Q-74-19-51-6Q-79-11-86-35Q-75 8-22 10Z',ink,1.57)
        pen(red,2.44,'M-22 3Q-65-15-67-39')
      }
      for(const i of [-1,1])streamer([[-3+i*15,17,2],[2+i*18,33,3],[-22+i*20,53,2.3],[1+i*22,53,.13]],ink)
      pen(edge,1.31,'M-58 31L-74 34M-36 33L-42 39')
    })
  }
  function diagonalGuard(k){
    edgeBand(940,188)
    if(k===0){
      earthDeer(302,112,1,1.05)
      earthDeer(648,99,-.99,.92)
      spray(492,79,1.24,.97,.23,red)
      at(479,102,.87,1.06,()=>scrollBloom(0,1),-.28)
      pennant(546,55,.77,1,deep)
    }else{
      highBird(263,106,1,.97,k)
      highBird(677,116,-1,.92,k)
      if(k===1){
        flame(470,67,.58)
        both(j=>at(j*470,142,.81,.95,()=>spray(27,-29,.77,1,.43,red)))
      }else at(470,106,.9,.99,()=>scrollBloom(k===2?1:2,k===2))
      for(const [x,y] of [[153,123],[312,46],[576,147],[844,64]])spray(x,y,.49,.44,.72,teal)
    }
  }
  for(let k=0;k<4;k++)painting('pair'+k,865,173,940,188,()=>diagonalGuard(k))
  function flyingFish(){
    const q=strokeOf([[213,88,8],[246,103,23],[301,100,24],[354,83,17],[394,85,6],[448,58,.11]],red,edge,2.05)
    band(q,-.67,-.25,teal)
    band(q,.11,.81,ivory)
    scales(q,-.91,.83,12,.94)
    path(red,'M393 80Q432 88 439 59Q437 75 476 56Q446 107 393 91Z',ink,1.4)
    for(let i=0;i<4;i++)streamer([[244,85,1],[276,82,5],[351,79-i*11,7],[412,87-i*17,.17]],i%2?pine:rust)
    path(ochre,'M218 110Q181 103 174 76Q149 70 139 84Q151 59 176 60Q183 44 202 49L239 83Z',edge,1.8)
    path(red,'M174 63Q158 45 168 25Q170 42 194 39Q204 47 204 51Z',ink,1.36)
    eye(191,65,6.1,.25)
    pen(deep,1.7,'M196 78L182 80L166 76')
    streamer([[198,47,.94],[238,38,6],[304,51,6],[331,33,.4]],red)
    spray(325,41,.54,.51,1.35,red)
    for(let i=0;i<2;i++){
      const x=240+i*66
      streamer([[x,118,2],[x+19,136,4],[x+36,141,.09]],deep)
    }
  }
  function topGuard(i){
    edgeBand(704,178)
    if(i===0){
      flyingFish()
      cloud(55,113,.8,.91,red)
      cloud(482,112,.99,.82,teal)
      spray(551,71,.42,.46,.73,rust)
    }else if(i===1)airBird(243,100,1.18,.87,2)
    else if(i===2){
      cloud(137,116,1.2,1.07,rust)
      airBird(428,98,1.04,.93,3)
    }else{
      airBird(157,96,.9,1,4)
      airBird(432,107,1.1,.86)
    }
  }
  for(let i=0;i<4;i++)painting('top'+order[i],577,149,704,178,()=>topGuard(i))
  // The yellow dragon on the closing stone survives as a coil, a long
  // undulating tail and vestiges of claws. The head is especially uncertain.
  function coiledDragon(){
    for(let i=0;i<4;i++){
      const x=i===1||i===2?720:0,y=i>=2?720:0
      at(x,y,1,1,()=>{
        for(let j=-2;j<=2;j++){
          at(0,0,1,1,()=>{
            const base=j%2?teal:red
            path(blend(0,-38,0,-116,0,ochre,.47,red,.72,cinnabar,1,base),'M-13-55Q-26-78-12-95L0-107Q24-98 19-76Q18-62 7-51Z',edge,1.36)
            path(i%2?flax:mist,'M-11-67Q-16-76-7-83L0-95Q13-84 10-71Q0-75-11-67Z',edge,1.33)
            pen(flax,1.33,'M-16-65Q-20-82-11-91L-3-97')
          },j*.297)
        }
        for(let j=-2;j<=2;j++)at(0,0,1,1,()=>{
          path(ivory,'M-12-30Q-22-56 0-68Q22-55 12-30Z',red,2.14)
          pen(ochre,2,'M-4-44Q-8-51-2-58L4-51')
        },j*.305)
        oval(ash,0,0,43,43,edge,1.75)
        oval(mist,0,0,38,38,flax,2.5)
      },3*pi/4+i*pi/2)
    }
    const amber=blend(148,124,555,422,0,ochre,.37,red,.77,bronze,1,deep)
    function fireCloud(x,y,sx,sy,a){
      at(x,y,sx,sy,()=>{
        const c=strokeOf([[-21,-10,.13],[0,-25,5],[28,-10,9],[80,6,7],[162,6,4],[217,-5,2],[271,-30,.16]],amber,edge,1.7)
        band(c,.13,.74,coral)
        band(c,.32,.42,flax)
        path(ochre,'M4-19Q-17-14-7-3Q1 4 2-6Q-18-8 3-23Z',ink,1.5)
        const q=strokeOf([[25,5,.2],[8,14,6],[49,28,6],[134,25,2.4],[204,12,.11]],pine,edge,1.5)
        band(q,-.7,-.14,mint)
      },a)
    }
    fireCloud(306,639,1.09,.95,-.19)
    fireCloud(535,92,.94,.76,pi+.18)
    fireCloud(102,141,.58,.6,1.75)
    // Paired haunches and the faint, far foot.
    const h=strokeOf([[271,222,13],[240,194,18],[281,138,16],[328,122,9],[306,145,5],[265,181,4],[247,167,4]],rust,ink,1.93)
    band(h,-.7,-.29,ivory)
    band(h,.1,.64,ochre)
    alpha(.67,()=>talon(245,165,.64,-1.16))
    const f=strokeOf([[271,184,12],[242,283,20],[231,389,16],[221,475,13],[211,514,8],[176,530,5],[119,607,4]],teal,ink,2)
    band(f,-.55,-.21,ochre)
    band(f,.42,.8,flax)
    scales(f,-.83,.7,16,.69)
    talon(115,603,.81,-.34,-1)
    for(let i=0;i<4;i++)streamer([[224,374+i*24,3],[186,434+i*21,4],[155,431+i*27,2],[126,385+i*28,.1]],i%2?teal:ochre)
    // The inner coils are lower in contrast where the image is abraded.
    const body=strokeOf([[62,599,.13],[79,556,4],[73,495,6],[90,453,10],[81,422,13],[39,356,16],[42,315,18],[104,272,19],[196,270,21],[252,235,26],[323,168,31],[419,140,33],[502,151,31],[557,213,29],[568,301,27],[511,413,32],[443,455,35],[355,435,33],[304,389,26],[281,324,21],[286,266,17],[332,215,14],[395,202,12],[451,223,11],[491,269,10],[472,309,12],[448,319,13],[423,323,11],[399,329,.21]],amber,edge,2.73)
    band(body,-.95,-.72,ochre)
    band(body,-.7,-.38,coral)
    band(body,-.36,-.19,ivory)
    band(body,-.15,.09,straw)
    band(body,.13,.61,rust)
    band(body,.68,.89,pine)
    band(body,.8,.94,ochre)
    scales(body,.02,.88,17,.95)
    shortGrid(body,342,1485,13,-.89,-.51)
    // The descending forelegs and curled brush-like wing ends.
    alpha(.54,()=>{
      const a=strokeOf([[554,355,.2],[547,449,19],[497,511,28],[401,538,35],[340,529,30],[284,558,18],[266,552,14],[285,520,7]],ochre,edge,2.36)
      band(a,-.88,-.55,rust)
      band(a,-.04,.68,ivory)
      band(a,.78,.87,deep)
      for(let j=0;j<3;j++)at(283-j*9,425+j*37,.78,.93,()=>{
        path(mist,'M-18-56Q-26-8-14 2Q-4-9 9-3Q22 2 23 13Q24 33 8 37Q-18 35-29 7Q-36-22-18-56Z',edge,1.35)
        pen(red,2,'M-24-27Q-25 9 0 16Q17 19 12 7')
      },.14)
    })
    const arm=strokeOf([[382,457,11],[343,472,14],[314,501,10],[285,535,6],[247,628,6],[212,655,7],[198,637,5]],red,edge,2.1)
    band(arm,-.69,-.18,ochre)
    band(arm,.21,.74,ivory)
    talon(198,625,.88,-.91,-1)
    const far=strokeOf([[507,414,16],[555,445,11],[559,486,6],[530,506,5],[469,496,4.8]],bronze,edge,1.9)
    band(far,-.47,.26,ivory)
    alpha(.42,()=>talon(458,493,.75,.11,-1))
    for(const [x,y,s,a] of [[320,468,.89,.09],[542,419,.62,pi-.24]]){
      at(x,y,s,s,()=>{
        path(teal,'M14-38C-19-43-55 1-37 39Q-35 13-13 6Q-22 36-5 59Q15 47 51 45C5 41 23 25 59 7Q88 0 94-26C48-17 38-30 14-38Z',edge,1.8)
        pen(ochre,5.8,'M-17 4Q23-19 34 4Q42 21 20 15Q-2 15 1 34Q4 43 13 40M-33 19Q-31-15 8-30M35 24Q78 1 83-17')
        pen(flax,2.1,'M-14 5Q23-16 34 5M42 28Q68 6 74 6')
      },a)
    }
    wash(257,496,157,203,'#e4db9d5a')
    wash(526,470,177,127,'#dbc684a1',-.33)
    wash(548,147,156,84,'#e7c49b56')
    // Muted outlines suggest the face without asserting a complete reading.
    alpha(.65,()=>at(411,323,-.71,.65,()=>{
      antler(7,-25,.9,.04)
      antler(-27,-19,.81,-.21)
      path(ochre,'M-69-37Q-34-34-23-16Q-13-46 11-41Q35-37 35-6L63 1L49 19Q14 47-49 29L-61 2Z',edge,2.2)
      path(mist,'M24 3Q41 1 52 10L47 18Q25 22 6 10Z',ink,1.92)
      path(deep,'M-31 9Q4 4 36 16Q14 23 30 31Q-6 34-31 9Z',edge,1.74)
      path(ivory,'M20 16L29 17L24 27Z',ink,1.1)
      eye(-4,-7,10.5)
      eye(20,-14,7)
      streamer([[19,23,1.5],[63,28,6],[94,13,4],[107,-22,.15]],cinnabar)
      crestTines(-43,-9,.86,.65,.14)
    },-.31))
    // Mineral veil through the centre. The visible joins follow the divisions
    // of the fractured stone in the survey photographs.
    const haze=g.createRadialGradient(407,279,12,418,299,142)
    haze.addColorStop(0,'#c8b28a79')
    haze.addColorStop(1,'#edddba00')
    fill(haze,220,116,390,377)
    seam(0,61,600,356,1.39)
    seam(600,356,720,403,2.12)
    seam(600,356,573,465,1.57)
    seam(573,465,576,578,1.68)
    seam(576,578,553,636,2.21)
    seam(553,636,497,690,1.73)
    seam(497,690,436,720,1.61)
    path('#716d68ad','M721 402L677 382L650 374L635 357L600 349L596 361L626 367L639 379L671 389L721 417Z',ash,.96)
    path('#6a6864a3','M509 673L554 614L579 582L580 617L571 635L593 634L616 620L649 629L720 598L720 619L649 639L614 636L589 644L568 659Z',ash,.91)
  }
  painting('dragonStone',830,830,720,720,coiledDragon,'mural')
  // Unpainted slabs. Soft occlusion below the bier supports, the rebates
  // of the doorway and the two floor stones is painted into the same atlas.
  function chisel(w,h){
    granite(w,h)
    for(let i=0;i<h*.43;i++){
      const x=rand()*w,y=rand()*h,l=rand()*w*.061+1
      const a=rand()-.45
      stroke('#3428242d',.62+rand(),x,y,x+l,y-a*l)
      stroke('#faf0c52c',.9,x,y+.85,x+l,y+.85-a*l)
    }
  }
  tile('stone',456,352,chisel,'stone')
  tile('slab',212,516,(w,h)=>{
    chisel(w,h)
    fill(blend(0,0,w,h,0,'#c4b29244',.19,'#e2cdb447',.83,'#f9e4c928',1,'#56454033'),0,0,w,h)
    for(let i=0;i<3;i++){
      g.strokeStyle=i===0?'#ddd5bb99':i===1?'#443226aa':'#54453855'
      g.lineWidth=i===1?2:1
      g.strokeRect(2+i*1.8,2+i*1.8,w-5-i*3.6,h-5-i*3.6)
    }
  },'slab')
  tile('floor',507,507,(w,h)=>{
    granite(w,h)
    fill('#e4d4ae1f',0,0,w*.501,h)
    seam(w*.501,0,w*.501,h,2.14)
    for(const x of [w*.237,w*.763]){
      for(const z of [h*.245,h*.753]){
        at(x,z,.75,.255,()=>{
          const sh=g.createRadialGradient(0,0,9,0,0,166)
          sh.addColorStop(0,'#16142036')
          sh.addColorStop(.61,'#241b161f')
          sh.addColorStop(1,'#48302500')
          fill(sh,-167,-167,334,334)
        })
      }
      const l=x-113,r=x+113
      fill(blend(l,0,r,0,0,'#281e1d00',.18,'#1e141613',.27,'#170f1421',.8,'#180f141f',1,'#180e0900'),l,50,r-l,h-97)
    }
    fill(blend(w*.5,h*.67,w*.5,h,0,'#e2d09c00',1,'#edd5b32e'),0,h*.67,w,h*.33)
  },'slab')
  tile('shaft',564,390,(w,h)=>{
    chisel(w,h)
    seam(0,h*.56,w,h*.555,1.66)
    seam(w*.48,0,w*.48,h*.556,1.26)
    seam(w*.59,h*.556,w*.59,h,1.26)
  },'slab')
  tile('hallFloor',270,360,(w,h)=>{
    chisel(w,h)
    seam(0,h*.498,w,h*.495,1.54)
    fill(blend(0,h*.36,0,h,0,'#261e1a00',1,'#1f1918a5'),0,0,w,h)
  },'slab')
  tile('rockWall',444,222,(w,h)=>{
    chisel(w,h)
    fill(blend(0,0,0,h,0,'#f4ebcab5',.08,'#e9d2a7a0',.17,'#e8cba826',.94,'#37251429',1,'#20140f61'),0,0,w,h)
    fill(blend(0,0,w,0,0,'#54483c6b',.032,'#2d201a21',.2,'#2d332b00',.68,'#1b192200',.986,'#3a251849',1,'#f0cc975d'),0,0,w,h)
    seam(0,h*.24,w,h*.24,1.2)
    seam(0,h*.70,w,h*.71,1.28)
    for(const x of [.14,.81])seam(x*w,0,x*w,h*.24,1)
  },'stone')
  tile('shade',104,93,(w,h)=>{
    fill(blend(0,0,0,h,0,'#19191f',.45,'#2e2726',.82,'#382e2b',1,'#161515'),0,0,w,h)
  },'trim')

  // One sRGB atlas, three batches. Shading is baked on the stone, including the
  // underside of the roof. No lights, shadows or texture files are required.
  const [map,rects]=atlas()
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
  let xyz=[],uv=[],rgb=[]
  function flush(name){
    const geo=new T.BufferGeometry()
    for(const [id,a,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])
      geo.setAttribute(id,new T.Float32BufferAttribute(a,n))
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mat)
    mesh.name=name
    root.add(mesh)
    xyz=[];uv=[];rgb=[]
  }
  const quadUV=[[0,0],[1,0],[1,1],[0,1]]
  function facet(points,surface,value=1,coords=quadUV){
    let [x,y,w,h]=rects[surface]
    if(surface==='stone'&&points.length===4&&coords===quadUV){
      // Preserve the grain scale on very long headers and narrow reveals.
      const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const aspect=d(points[1],points[0])/d(points[3],points[0])
      const sw=Math.min(1,Math.max(.06,aspect*.75)),sh=Math.min(1,Math.max(.06,1.333/aspect))
      x+=rand()*w*(1-sw)
      y+=rand()*h*(1-sh)
      w*=sw
      h*=sh
    }
    const order=points.length===4?[0,2,1,0,3,2]:[0,2,1]
    for(const i of order){
      xyz.push(...points[i])
      uv.push(x+w*coords[i][0],y+h*coords[i][1])
      const exposure=typeof value==='number'?value:value[i]
      const rock=surface==='stone'||surface==='floor'||surface==='shaft'||surface==='slab'||surface==='rockWall'
      rgb.push(exposure,exposure*(rock?1.011:.999),exposure*(rock?1.069:1.012))
    }
  }
  function wall(x,z,X,Z,b,t,surface='stone',value=1){
    facet([[x,t,z],[X,t,Z],[X,b,Z],[x,b,z]],surface,value)
  }
  function level(x,X,z,Z,y,surface,value,underside=false){
    if(underside)facet([[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]],surface,value)
    else facet([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],surface,value)
  }
  // Slabs use world-facing side names. North faces are viewed looking south.
  function block(x,X,z,Z,b,t,faces={},v=1){
    function side(s,x0,z0,x1,z1,d){
      if(faces[s]===false)return
      const k=faces[s]||'stone'
      const f=k==='stone'?v*d:k==='slab'?v*.82:v
      wall(x0,z0,x1,z1,b,t,k,[f*.82,f*.86,f*.98,f*.94])
    }
    side('S',x,Z,X,Z,1.01)
    side('E',X,Z,X,z,.83)
    side('N',X,z,x,z,.68)
    side('W',x,z,x,Z,.75)
    if(faces.U!==false)level(x,X,z,Z,t,faces.U||'stone',v*1.22)
    if(faces.D!==false)level(x,X,z,Z,b,faces.D||'stone',v*(faces.D ? .94:.46),true)
  }
  // Room 3.15 by 3.18, granite biers on separate supports. The passage
  // rises 0.15 above the floor, restricted to the surviving doorway at its end.
  const R=1.575,D=1.59,stretch=D/R,outer=1.796,outZ=outer*stretch
  const lintel=1.59,hallHalf=.9,hallOut=1.105,portal=.524,throat=2.12,end=D+3
  const wallH=1.85,topR=1.527,cut=.243,angleStart=1.49
  function axis(i,u,r,y){
    switch(i%4){
      case 0:return [u,y,-r*stretch]
      case 1:return [r,y,u*stretch]
      case 2:return [-u,y,r*stretch]
      default:return [-r,y,-u*stretch]
    }
  }
  function patchUV(u,v,U,V){return [[u,v],[U,v],[U,V],[u,V]]}
  function cheek(i,s,course){
    const [y,r,c]=course
    const relief=y===wallH&&s>0&&s<1 ? .013:0
    return axis(i,r-c+c*s+relief,r-c*s+relief,y)
  }
  const divisions=[0,.295,.705,1]
  function flatFrame(x,X,z,Z,cut,y){
    return [[x+cut,y,z],[X-cut,y,z],[X,y,z+cut],[X,y,Z-cut],[X-cut,y,Z],[x+cut,y,Z],[x,y,Z-cut],[x,y,z+cut]]
  }
  function bier(x0,w,i){
    const x=x0-w/2,X=x0+w/2,z=-1.24,Z=1.24
    for(const cz of [-.791,.791]){
      const h=.12
      block(x+.047,X-.047,cz-h,cz+h,0,.288,{U:false,D:false},.56)
      for(const ux of [x+.047,X-.047]){
        const side=ux===x+.047?-1:1
        const t=ux+side*.001
        wall(t,cz-h,t,cz+h,.006,.048,'stone',[.38,.38,.17,.17])
      }
    }
    const a=flatFrame(x+.018,X-.018,z+.018,Z-.018,.025,.288)
    const b=flatFrame(x,X,z,Z,.021,.303)
    const c=flatFrame(x,X,z,Z,.021,.451)
    const d=flatFrame(x+.016,X-.016,z+.016,Z-.016,.015,.47)
    for(let k=0;k<8;k++){
      const h=(k+1)%8,v=k%2 ? .92:k===4 ? .98:k===0 ? .61:.8
      facet([a[k],a[h],b[h],b[k]],'stone',.34)
      facet([b[k],b[h],c[h],c[k]],'stone',[v*.63,v*.67,v*.95,v])
      facet([c[k],c[h],d[h],d[k]],'stone',[v,v,1.13,1.08])
      facet([[x0,.288,0],a[k],a[h]],'stone',.32)
      const coords=[ [x0,.47,0],d[k],d[h] ]
      facet(coords,'slab',[1.34,1.08,1.04],coords.map(([u,,r])=>[(u-x)/w,i?(r-z)/(Z-z):1-(r-z)/(Z-z)]))
    }
  }
  block(-outer,outer,-outZ,outZ,-.19,0,{U:false,S:false},.52)
  block(-hallOut,hallOut,outZ,end,-.19,0,{N:false,U:false},.52)
  // Two large floor slabs. Bevels in the central joint catch the light.
  const join=.501,joints=[0,join-.00082,join,join+.00082,1]
  const yFloor=[0,0,-.0016,0,0], light=[.68,.72,.36,.62,.71]
  for(let i=1;i<joints.length;i++){
    const a=joints[i-1],b=joints[i],x=R*(2*a-1),X=R*(2*b-1)
    const y=yFloor[i-1],Y=yFloor[i],l=light[i-1],r=light[i]
    facet([[x,y,-D],[X,Y,-D],[X,Y,D],[x,y,D]],'floor',[l,r,r*1.26,l*1.25],patchUV(a,0,b,1))
  }
  for(const z of [-D,D]){
    const x=i=>R*(2*joints[i]-1)
    facet([[x(1),0,z],[x(2),yFloor[2],z],[x(3),0,z]],'stone',.26,[[0,0],[.5,1],[1,0]])
  }
  const start=[wallH,topR,cut]
  // Large slabs with a slight inward batter. The diagonal cheeks begin as
  // points below the cornice. Their upper edges carry the octagonal course.
  const layers=[[0,R,0,.33],[.45,R,0,.84],[1.23,R,0,1.18],[angleStart,1.566,0,1.07],[wallH,topR,cut,.77]]
  for(let i=0;i<4;i++){
    const south=i===2
    for(let k=0;k+1<layers.length;k++){
      const [b,r,c,shade]=layers[k],[t,A,C,upper]=layers[k+1]
      const extent=r-c,higher=A-C
      for(const j of [-1,1]){
        const x=south?portal:0
        const q=[
          axis(i,j*x,south&&k<3?R:A,t),axis(i,j*higher,A,t),
          axis(i,j*extent,r,b),axis(i,j*x,south?R:r,b)
        ]
        // Keep the stone joints straight and the paintings at their full
        // scale when the upper corners slope in to support the next course.
        const u=south?(j<0?1:0):.5
        const edgeU=d=>u+j*(d-x)/(south?R-portal:2*R)
        const id=south?(j<0?'vermEast':'vermWest'):['north','east','','west'][i]
        const v=1-t/wallH,V=1-b/wallH
        facet(q,id,[upper,upper*.84,shade*.84,shade],[[u,v],[edgeU(higher),v],[edgeU(extent),V],[u,V]])
      }
    }
    const corner=axis(i,1.566,1.566,angleStart)
    const L=axis(i,topR-cut,topR,wallH)
    // Three inverted triangles share a lower vertex. Their shallow
    // changes of angle suggest the cut of the pentagonal corner block.
    const outerPoint=axis(i,outer,outer,wallH)
    for(let j=1;j<divisions.length;j++){
      const a=divisions[j-1],b=divisions[j]
      const c=cheek(i,a,start),d=cheek(i,b,start)
      const v=[0,.68,.56,.65][j]
      facet([c,d,corner],'stone',[v,v*.97,v*1.26],[[a,0],[b,0],[.5,.91]])
      facet([c,outerPoint,d],'stone',.94,[[a,.83],[.5,0],[b,.83]])
    }
    // A dressed rim around the open cutaway.
    const highL=axis(i,outer,outer,wallH), highR=axis(i,-outer,outer,wallH)
    if(!south)facet([highR,highL,L,axis(i,cut-topR,topR,wallH)],'stone',[1.04,1.14,.94,.91])
    else for(const j of [-1,1]){
      facet([axis(i,j*portal,outer,wallH),axis(i,j*outer,outer,wallH),axis(i,j*(topR-cut),topR,wallH),axis(i,j*portal,topR,wallH)],
        'stone',[1.17,1.1,.91,.87])
    }
    if(!south){
      facet([axis(i,-outer,outer,wallH),axis(i,outer,outer,wallH),
        axis(i,outer,outer,0),axis(i,-outer,outer,0)],'rockWall',[.7,.68,.45,.4])
    }
  }
  // Southern return shoulders. There are traces of a pair of doors, but no
  // door leaves or conjectural wall painting in the passage.
  const passageLiner=1.85
  for(const j of [-1,1]){
    wall(j*hallOut,outZ,j*outer,outZ,-.19,0,'stone',.44)
    wall(j*hallOut,outZ,j*outer,outZ,0,wallH,'rockWall',[.74,.68,.42,.51])
    wall(j*hallOut,outZ,j*hallOut,end,0,passageLiner,'rockWall',[.78,.71,.46,.4])
    wall(j*portal,D,j*portal,throat,.15,lintel,'stone',[.52,.38,.28,.46])
    wall(j*portal,throat,j*hallHalf,throat,.15,passageLiner,'stone',[.34,.26,.15,.3])
    wall(j*hallHalf,throat,j*hallHalf,end,.15,passageLiner,'shaft',[.58,.19,.13,.56])
    wall(j*hallHalf,end,j*hallOut,end,0,passageLiner,'stone',.73)
    level(Math.min(j*hallHalf,j*hallOut),Math.max(j*hallHalf,j*hallOut),throat,end,passageLiner,'stone',1.04)
    // The rebates indicate the narrower opening without reconstructing doors.
    const X=portal*j
    const dx=j*.025
    block(Math.min(X-dx,X),Math.max(X-dx,X),throat-.077,throat-.032,.15,lintel,
      {U:false,D:false,[j===1?'E':'W']:false},.49)
  }
  // The upper jamb returns run from the vertical reveal to the inclined walls.
  const sill=D-(D-topR*stretch)*(lintel-angleStart)/(wallH-angleStart)
  for(const j of [-1,1]){
    facet([[j*portal,lintel,sill],[j*portal,lintel,D],[j*portal,angleStart,D]],'stone',.51)
  }
  // Lift off the lintel with the ceiling to show how the passage joins the room.
  for(const j of [-1,1]){
    facet([[j*portal,wallH,topR*stretch],[j*portal,wallH,throat],[j*portal,lintel,throat],[j*portal,lintel,sill]],'stone',.59)
    level(Math.min(j*hallOut,j*portal),Math.max(j*hallOut,j*portal),outZ,throat,wallH,'stone',1.07)
  }
  level(-portal,portal,D,throat,.15,'stone',[.78,.76,.52,.53])
  wall(-portal,D,portal,D,0,.15,'stone',[.67,.62,.4,.44])
  level(-hallHalf,hallHalf,throat,end,.15,'hallFloor',[.64,.62,.21,.19])
  wall(-hallOut,end,hallOut,end,0,.15,'stone',.64)
  // Shadow at the limit of the survey, not a modern barrier or an invented gate.
  wall(-hallHalf,end,hallHalf,end,.15,passageLiner,'shade',.5)
  flush('chamber')
  bier(-.83,1.03,0)
  bier(.83,1.02,1)
  flush('platforms')
  facet([[-portal,wallH,topR*stretch],[portal,wallH,topR*stretch],[portal,lintel,sill],[-portal,lintel,sill]],'stone',[.56,.58,.72,.64])
  level(-portal,portal,sill,throat,lintel,'stone',.42,true)
  wall(-portal,throat,portal,throat,lintel,passageLiner,'stone',.3)
  level(-portal,portal,topR*stretch,throat,wallH,'stone',.97)

  // Parallel corbels. The vine stones return around the clipped corners,
  // leaving four trapezoidal soffits for the three-flower groups.
  const cornice=[[1.867,1.487,.273],[2.006,1.48,.315],[2.134,1.464,.374],[2.224,1.449,.424]]
  const squareStart=[2.265,1.197]
  const crown=[[2.265,1.197],[2.408,1.193],[2.553,1.171],[2.681,1.145]]
  const diamond=[[2.681,1.145],[2.697,1.126],[2.766,1.12],[2.94,1.103],[3.071,1.073]]
  const last=[[3.071,.5365],[3.093,.524],[3.199,.519],[3.353,.504],[3.483,.49],[3.50,.485]]
  function sideAt(i,course,k){
    const [y,r,c]=course
    return axis(i,k*(r-c),r,y)
  }
  function trimTier(i){
    const c0=cornice[0],ct=cornice[cornice.length-1],next=(i+1)%4
    facet([sideAt(i,start,-1),sideAt(i,start,1),sideAt(i,c0,1),sideAt(i,c0,-1)],'stone',.46)
    for(let j=1;j<divisions.length;j++){
      const a=divisions[j-1],b=divisions[j]
      facet([cheek(i,a,start),cheek(i,b,start),cheek(i,b,c0),cheek(i,a,c0)],'stone',.52)
    }
    for(let k=1;k<cornice.length;k++){
      const a=cornice[k-1],b=cornice[k]
      const v=1-(a[0]-c0[0])/(ct[0]-c0[0]),V=1-(b[0]-c0[0])/(ct[0]-c0[0])
      const edge=course=>{
        const [y,r,c]=course,d=r-c
        return [axis(i,-d,r,y),axis(i,.155-d,r,y),axis(i,d-.155,r,y),axis(i,d,r,y),sideAt(next,course,-1)]
      }
      const p=edge(a),q=edge(b)
      const ramp=[.94,1.19,1.09,.74]
      const shade=[ramp[k],ramp[k],ramp[k-1],ramp[k-1]]
      for(const [j,l,h,s] of [[0,.83,1,i-1],[1,0,1,i],[2,0,.17,i],[3,.17,.83,i]]){
        facet([q[j],q[j+1],p[j+1],p[j]],j===1?'vine'+order[i]:s%2?'vineBuds':'vineCorner',shade,patchUV(l,V,h,v))
      }
    }
    const [y,r]=squareStart
    const near=axis(i,-r,r,y),far=axis(i,r,r,y)
    facet([near,far,sideAt(i,ct,1),sideAt(i,ct,-1)],'flowers'+i%2,[1.08,1.05,.72,.73],[[0,0],[1,0],[.921,1],[.079,1]])
    facet([sideAt(i,ct,1),far,sideAt(next,ct,-1)],'stone',[.63,.79,.63])
  }
  // The third course spans the four corners. The fourth crosses its joints
  // so the final opening is once again parallel to the walls below.
  function span(i,ring,sign,oblique){
    const [y,r]=ring
    return oblique?axis(i,(1+sign)*r/2,(1-sign)*r/2,y):axis(i,sign*r,r,y)
  }
  function faceBand(i,steps,id,oblique,levels){
    const max=steps[steps.length-1][0],min=steps[0][0]
    for(let k=1;k<steps.length;k++){
      const a=steps[k-1],b=steps[k],p=levels[k-1],q=levels[k]
      facet([span(i,b,-1,oblique),span(i,b,1,oblique),span(i,a,1,oblique),span(i,a,-1,oblique)],
        id,[q,q,p,p],patchUV(0,(max-b[0])/(max-min),1,(max-a[0])/(max-min)))
    }
  }
  const cornerUV=[[0,0],[1,0],[.5,1]]
  for(let i=0;i<4;i++){
    trimTier(i)
    faceBand(i,crown,'air'+order[i],false,[.94,1.19,1.14,.83])
    facet([span(i,diamond[0],-1,true),span(i,diamond[0],1,true),span(i,crown[3],1,false)],
      'wingCorner'+i%2,[1.04,1.04,.76],cornerUV)
    // Clockwise from the northeast. Only the northwest pair are qilin.
    faceBand(i,diamond,'pair'+[2,3,1,0][i],true,[.91,1.08,1.1,1.09,.87])
    facet([span(i,last[0],-1,false),span(i,last[0],1,false),span(i,diamond[4],-1,true)],
      'budCorner'+i%2,[1.03,1.03,.86],cornerUV)
    faceBand(i,last,'top'+order[i],false,[.9,1.08,1.14,1.14,.91,.68])
  }
  // Three fragments of a nearly square closing slab. The published
  // capstone view has west at the top and north on the left.
  const [capY,capR]=last[last.length-1]
  function fragment(fan,shine){
    for(let k=2;k<fan.length;k++){
      const uv=[fan[0],fan[k-1],fan[k]].map(([u,v])=>[u/720,v/720])
      const points=uv.map(([u,v])=>[capR*(2*v-1),capY,capR*(2*u-1)*stretch])
      facet(points,'dragonStone',shine,uv)
    }
  }
  const junction=[600,356],left=[0,61],right=[720,403]
  const split=[junction,[573,465],[576,578],[553,636],[497,690],[436,720]]
  fragment([[720,0],right,junction,left,[0,0]],1.13)
  fragment([[0,720],left,...split],1.16)
  fragment([[720,720],...split.slice().reverse(),right],1.04)
  block(-hallOut,hallOut,throat,end,passageLiner,2.03,{D:'shaft'},.44)
  flush('ceiling')

  const caption=[
    '강서대묘 널방의 화강암 벽에 남은 사신과 천장 벽화를 다시 그렸습니다. 훼손된 선과 색은 추정입니다.',
    'The guardians and ceiling paintings of the Great Tomb at Kangso. Missing lines and colours have been interpreted.'
  ]
  const views=[
    {
      label:['널방과 널길','Chamber and passage'],
      note:['남쪽 널길에서 널방으로 들어서면 바닥이 15cm 낮아집니다. 동서로 나란한 두 돌관대는 높이가 47cm입니다.',
        'The chamber floor lies 15 cm below the passage to the south. The two stone coffin platforms stand 47 cm high.'],
      position:[-5.324,9.554,3.6],target:[.04,.849,1.212],fov:32.6,mode:'orbit',hide:['ceiling']
    },
    {
      label:['널방 한가운데','At the centre'],
      note:['벽화는 다듬은 화강암 위에 곧바로 그렸습니다. 사신을 정면에서 보는 네 장면에서는 벽 아래가 보이도록 관대를 숨겼습니다.',
        'Paint lies directly on dressed granite. The four straight-on views omit the coffin platforms to show the lower walls.'],
      position:[0,1.091,0],target:[1.56,1.47,.795],fov:77,mode:'look'
    },
    {
      label:['동벽 청룡','Azure Dragon, east'],
      note:['세 빛깔 띠를 두른 목 아래로 그물 같은 비늘이 이어집니다. 어깨의 붉은 날개는 불꽃처럼 뒤로 뻗습니다.',
        'A band of three colours circles the neck above a mesh of scales. Red wings trail like flames from the shoulders.'],
      position:[-1.188,.967,0],target:[1.565,.931,0],fov:44,mode:'look',hide:['platforms']
    },
    {
      label:['서벽 백호','White Tiger, west'],
      note:['백호와 청룡은 모두 남쪽 입구를 향합니다. 백호의 목은 더 가파르게 굽고 꼬리는 계단처럼 치솟습니다.',
        'Like the dragon, the tiger faces the south entrance. Its neck bends more sharply and its tail rises in steps.'],
      position:[1.188,.97,0],target:[-1.565,.934,0],fov:44,mode:'look',hide:['platforms']
    },
    {
      label:['북벽 현무','Black Tortoise, north'],
      note:['등을 한 바퀴 감은 뱀이 거북의 다리 사이로 빠져나와 제 꼬리와 얽힙니다. 고개를 돌린 거북과 뱀이 마주 봅니다.',
        'The snake winds once over the shell, passes between the legs and loops around its own tail. The tortoise turns to face it.'],
      position:[0,.98,1.117],target:[0,.943,-1.577],fov:44,mode:'look',hide:['platforms']
    },
    {
      label:['남벽의 두 주작','Vermilion Birds, south'],
      note:['널길 양옆에 연꽃 가지를 문 두 새가 마주 봅니다. 오른쪽 새의 검은 부리 밑에는 붉은 고기수염 네 가닥이 늘어집니다.',
        'The birds face each other across the doorway, lotus stems in their bills. Four red wattles hang below the black beak on the right.'],
      position:[0,.941,-1.154],target:[0,.925,1.567],fov:44,mode:'look',hide:['platforms']
    },
    {
      label:['꽃과 음악','Flowers and music'],
      note:['북쪽 둘째 고임돌에 천인 네 명이 날아갑니다. 앞의 둘은 꽃잎을 뿌리고 뒤의 둘은 대금과 피리를 붑니다.',
        'Four figures fly along the second north corbel. Two scatter petals and two play a transverse flute and a reed pipe.'],
      position:[0,2.076,.765],target:[0,2.464,-1.17],fov:43,mode:'look'
    },
    {
      label:['모줄임천장','Corbelled ceiling'],
      note:['평행하게 쌓은 두 단 위로 삼각형 돌을 엇갈려 걸쳤습니다. 좁아지는 귀퉁이마다 연꽃이 피어납니다.',
        'Two courses of triangular stones cross above two parallel courses. Lotus blossoms open in each narrowing corner.'],
      position:[0,.72,0],target:[.041,3.49,0],fov:77,mode:'look'
    },
    {
      label:['천장석 황룡','Yellow Dragon above'],
      note:['세 조각으로 갈라진 천장석에 황룡이 몸을 둥글게 말았습니다. 가늘게 굽이친 꼬리가 남고 머리 부분은 희미합니다.',
        'A yellow dragon coils on the capstone. The stone has split in three. The sinuous tail is clearer than the head.'],
      position:[0,2.348,0],target:[.012,3.5,0],fov:51,mode:'look'
    }
  ]
  return {root,views,caption}
}
