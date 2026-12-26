// 보신각 (종로구 관철동 종로네거리, 1979 중건 정면 5칸,측면 4칸 중층 팔작지붕 종루 + 보신각종)

export const make = ({ BOSINGAK_SPEC, localFrame }) => {
  function buildBosingak(A) {
    const o = BOSINGAK_SPEC;
    const { V, box, col, stairs } = localFrame(A, o.ry);
    const timber = (x,y,z,w,h,d,color) => A.box('heritage', ...V(x,y,z), w,h,d, o.ry,color,0,0,true);
    const D = o.D, SK = o.skirt;

    // 1) 화강석 장대석 기단 (지반 경사 대응 −2.4m 스커트) + 갑석 + 전,후면 화강석 계단 및 소맷돌
    box('stone', 0, SK, 0, o.baseW, D - SK, o.baseD, 0xc5beb0);
    box('stone', 0, D - 0.22, 0, o.baseW + 0.5, 0.25, o.baseD + 0.5, 0xdad3c6);
    // 2단 기단 테두리 화강석 띠
    box('stone', 0, D * 0.45, 0, o.baseW + 0.18, 0.14, o.baseD + 0.18, 0xb8b0a1);
    // Seoul City, mediahub.seoul.go.kr/archives/2006911, front view from
    // Jonggak. One roof over two storeys. Relative sizes and colours are
    // estimates within the OSM envelope, not survey or conservation drawings.
    const hz = o.baseD / 2, [half, run, count, rise] = o.steps;
    for (let i=0; i<count; i++) {
      const top=D-i*rise, z=hz+.2+run*(i+.5);
      box('stone',0,SK,z,half*2,top-SK,run,i%2 ? 0xb8b5ad : 0xc5c2ba);
      for(const sign of [-1,1]) box('stone',sign*(half+.2),SK,z,.4,top+.17-SK,run,0xd3cfc5);
    }
    // 후면(−Z) 보조 계단
    stairs(-3.2, 3.2, -(hz + 0.2), -1, D, -0.75, 0.42, 0xcbc4b7);

    // 기단 가장자리 전통 석조 난간대 (전면 계단 개구부 제외)
    for (const sx of [-1, 1]) {
      box('stone', sx * (o.baseW * 0.5 - 0.35), D, 0, 0.36, 0.72, o.baseD - 0.8, 0xd4cdc0);
      // The front stone balustrade has open bays and waisted supports.
      // Profiles and spacing are visual estimates within the existing span.
      const railZ = hz - 0.35;
      const inner=half+.4, outer=10.46, span=outer-inner;
      for(const [h,thick] of [[0,.12],[.56,.16]])
        box('stone',sx*(inner+span/2),D+h,railZ,span,thick,.36,0xd4cdc0);
      for(const lx of [inner+.18,outer-.18]) {
        box('stone',sx*lx,D,railZ,.36,.87,.36,0xcac3b7);
        box('stone',sx*lx,D+.87,railZ,.43,.12,.43,0xd4cdc0);
      }
      for(let i=1;i<=7;i++) {
        const [x,,z]=V(sx*(inner+span*i/8),0,railZ);
        A.frustum('stone',x,D+.12,z,.39,.22,.17,.13,.22,6,o.ry,0xcac3b7,0,0,false,false);
        A.frustum('stone',x,D+.34,z,.17,.13,.39,.22,.22,6,o.ry,0xd0c9bd,0,0,false,false);
      }
    }
    box('stone', -6.8, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);
    box('stone', 6.8, D, -(hz - 0.35), 7.2, 0.72, 0.36, 0xd4cdc0);

    // 2) 1층 개방 주랑 (정면 5칸 × 측면 4칸 주홍 원기둥 + 화강석 주초석 + 단청 창방)
    const L1H = 4.1, y1Top = D + L1H;
    for (const [i, x] of o.c1x.entries()) for (const [j, z] of o.c1z.entries()) {
      const core = (i === 2 || i === 3) && (j === 1 || j === 3);
      if (!core && i > 0 && i < 5 && j > 0 && j < 4) continue; // 외주 18본 + 종가 지지 내진주 4본
      box('stone', x, D, z, .86, .34, .86, 0xd3ccc0);
      col(x, D + .32, z, core ? .34 : .30, L1H - .32, 0x7f3a2c);
    }
    // 1층 외주 창방,평방 단청 보
    for (const lz of [o.c1z[0], o.c1z[4]]) timber(0, y1Top - 0.46, lz, o.c1x[5] * 2 + 0.8, 0.46, 0.44, 0x355e52);
    for (const lx of [o.c1x[0], o.c1x[5]]) timber(lx, y1Top - 0.46, 0, 0.44, 0.46, o.c1z[4] * 2 + 0.8, 0x355e52);
    // Projecting balcony and continuous rail. The lower colonnade stays open.
    const y2 = y1Top + .35, L2H = 4.99, y2Top = y2 + L2H;
    const red = 0x874034, pine = 0x315a4f, jade = 0x5f8d80, cream = 0xd8bd86;
    const rx=10.1, rz=7.54;
    timber(0,y2-.4,0,rx*2+.36,.42,rz*2+.36,0x773023);
    // Painted faces only. Avoid modelling tiny solid caps on every picket.
    const paint = (x,y,z,dx,dz,h,color) => {
      A.b.heritage.pushQuad(...V(x-dx,y,z-dz),...V(x+dx,y,z+dz),
        ...V(x+dx,y+h,z+dz),...V(x-dx,y+h,z-dz),...A.rgb(color));
    };
    for(const s of [-1,1]) {
      for(const [dy,h,w,color] of [[-.23,.28,.26,red],[.29,.09,.11,pine],[.73,.13,.17,red]]) {
        timber(0,y2+dy,s*rz,2*rx+w,h,w,color);
        timber(s*rx,y2+dy,0,w,h,2*rz-w,color);
      }
      const post = (x,z,side) => {
        box('heritage',x,y2+.02,z,.104,.91,.104,red);
        for(const [y,h,color] of [[.64,.09,jade],[.86,.07,cream]]) {
          if(side) paint(x+s*.056,y2+y,z,0,-s*.061,h,color);
          else paint(x,y2+y,z+s*.056,s*.061,0,h,color);
        }
      };
      for(let i=-12;i<=12;i++) post(i*rx/12,s*rz,false);
      for(let i=-8;i<=8;i++) post(s*rx,i*rz/9,true);
    }
    const eaves = y2Top + .69;
    // Cover the bell chamber from below. Carry the painted beams along the column grid.
    timber(0,eaves-.87,0,20.4,.17,15.1,pine);
    for (const x of o.c2x) timber(x,eaves-1.18,0,.26,.36,13.4,red);
    for (const z of o.c2z) timber(0,eaves-1.02,z,18.6,.21,.21,jade);
    for(const x of o.c2x) for(const z of o.c2z) {
      if(Math.abs(x)<o.c2x[5] && Math.abs(z)<o.c2z[4]) continue;
      col(x,y2,z,.35,L2H, 0x7f3a2c);
      const [u,,v]=V(x,0,z);
      for(const [offset,h,color] of [[0,.47,pine],[.12,.21,jade],[.35,.045,cream]]) {
        A.frustum('heritage',u,y2Top-1.24+offset,v,.345+offset*.026,.345+offset*.026,
          .345+offset*.026,.345+offset*.026,h,10,0,color,0,0,false,false);
      }
      timber(x,y2Top-.83,z,.92,.23,.92,0x274a42);
      timber(x,y2Top-.60,z,1.44,.23,1.44,pine);
      timber(x,y2Top-.37,z,1.8,.12,1.8,red);
    }
    for(const s of [-1,1]) {
      for(const [offset,h,col] of [[-.78,.35,pine],[-.52,.07,cream],[-.43,.14,red]]) {
        timber(0,y2Top+offset,s*6.6,19.4,h,.48,col);
        timber(s*9.2,y2Top+offset,0,.48,h,13.2,col);
      }
      // Paired bracket arms beneath the rafters, with painted end grain.
      for(let i=-10;i<=10;i++) {
        const x=i*.98;
        timber(x,eaves-.78,s*7.9,.29,.29,1.72,i%2 ? pine : red);
        paint(x,eaves-.68,s*8.77,s*.09,0,.096,cream);
      }
    }

    // 서울문화포털 200147. 현 종은 1985년 주조. 종가와 당목 치수는 외관 추정.
    // The cornice buries the inner ends of the rafters. Cut the exposed ends
    // from the same sections as the shafts so oblique views stay closed.
    const member = (a,b,color,end,both=false) => {
      const g=A.b.heritage, n=b.length, wood=A.rgb(color), grain=A.rgb(end);
      for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        g.pushQuad(...a[i],...a[j],...b[j],...b[i],...wood);
      }
      const cap = p => {
        for(let j=1;j<n-1;j+=2) g.pushQuad(...p[0],...p[j],...p[j+1],...p[j+2],...grain);
      };
      cap(b);
      if(both) cap(a.reverse());
    };
    timber(0, y2 + 3.36, 0, 10.2, .52, .55, 0x6b2f25);
    for (const sx of [-4.8, 4.8]) col(sx, y2, 0, .28, L2H, 0x7f3a2c);
    // 청동 범종 (용뉴 + 견부 + 유곽 몸통 + 하대 구연, metal 버킷으로 청동 광택)
    const bell = (y, r, t, h, hex, top = false, base = false, n = 14) =>
      A.frustum('metal', 0, y2 + y, 0, r, r, t, t, h, n, 0, hex, 0, 0, top, base);
    bell(.48, 1.16, 1.02, .72, 0x967348, false, true);
    bell(1.20, 1.02, .86, 1.25, 0xb0905a);
    bell(2.45, .86, .56, .52, 0x856438, true);
    bell(2.97, .24, .16, .48, 0x8f7744, true, false, 8); // 용뉴 고리
    // 타종 당목 (범종 옆 수평 매달린 나무 막대)
    const log = x => Array.from({length:8}, (_,i) => V(x,y2+1.25+.18*Math.cos(i*Math.PI/4),.18*Math.sin(i*Math.PI/4)));
    member(log(1.65),log(4.2),0x7a4a28,0xac814e,true);
    for (const lx of [2.1, 3.6]) A.beam('heritage', ...V(lx, y2 + 1.3, 0), ...V(lx, y2 + 3.4, 0), 0.05, 0x3b322b);

    // One hipped and gabled roof (팔작지붕) covers both levels. The satellite picture shows a ridge 17 m long
    // over eaves of about 26 by 20 m. Pitch, curve and ridge sections are estimates.
    const {w,d}=o.roof, h=o.roof.h*1.28, hip=.43, gx=8.5; // hip: share of the slope below the gable, gx: half ridge
    const slate=0x4b5257, roll=0x687076, plasterC=0xd3d0c5, board=0x6d3428;
    const g=A.b.heritage;
    // Quad in local axes, turned to face the way of hint.
    const face=(a,b,c,e,hint,color,k=1)=>{
      const p=b.map((v,i)=>v-a[i]), q=e.map((v,i)=>v-a[i]);
      const out=(p[1]*q[2]-p[2]*q[1])*hint[0]+(p[2]*q[0]-p[0]*q[2])*hint[1]+(p[0]*q[1]-p[1]*q[0])*hint[2];
      const P=out>=0?[a,b,c,e]:[a,e,c,b];
      g.pushQuad(...P.flatMap(v=>V(...v)),...A.rgb(color,k));
    };
    const pitch=f=>h*(.64*f+.36*f*f), lift=s=>1.3*Math.abs(s)**2.6, bow=s=>.96+.04*s*s;
    const slopeY=(s,f)=>eaves+pitch(f)+(f<hip ? lift(s)*(1-f/hip) : .3*Math.abs(s)**3*(f-hip)/(1-hip));
    // s: -1 to 1 along the eave, f: 0 at the eave, 1 at the ridge
    const front=(side,s,f)=>[s*(f<hip ? w/2+(gx-w/2)*f/hip : gx),slopeY(s,f),side*d*.5*bow(s*(1-f))*(1-f)];
    const flank=(side,s,f)=>{const e=w/2*bow(s);return [side*(e+(gx-e)*f/hip),slopeY(s,f),s*d*.5*(1-f)]};
    const rows=[0,.14,.28,hip,.6,.8,1], low=rows.slice(0,4);
    for(const side of [-1,1]) for(const [at,levels,n,out] of [[front,rows,14,[0,1,side]],[flank,low,10,[side,1,0]]]) {
      const P=(i,f)=>at(side,i/n*2-1,f);
      for(let i=0;i<n;i++) {
        for(let j=1;j<levels.length;j++)
          face(P(i,levels[j-1]),P(i+1,levels[j-1]),P(i+1,levels[j]),P(i,levels[j]),out,slate,.9+.1*j/levels.length);
        // Edge of the tiles, and the boards seen from below. The rafters lie under them.
        const a=P(i,0), b=P(i+1,0), up=p=>[p[0],p[1]+.02,p[2]], inner=s=>at===front ? [s*9.9,eaves-.19,side*7.5] : [side*9.9,eaves-.19,s*7.5];
        face(up(a),up(b),b.map((v,k)=>k===1?v+.17:v),a.map((v,k)=>k===1?v+.17:v),[out[0],0,out[2]],0x3c4247);
        face(up(a),up(b),inner((i+1)/n*2-1),inner(i/n*2-1),[0,-1,0],0x8f4a35,1.1);
      }
      // Half round cover tiles run straight down the slope and end at the hip.
      const span=at===front ? w/2 : d/2, count=Math.floor(span/.46);
      for(let i=-count;i<=count;i++) {
        const c=i*.46, end=at===front ? (Math.abs(c)<gx ? 1 : hip*(w/2-Math.abs(c))/(w/2-gx)) : Math.min(hip,1-Math.abs(c)/(d/2));
        if(end<.03) continue;
        const pts=[0,...levels.filter(f=>f>0 && f<end-.02),end].map(f=>{
          const half=at===front ? (f<hip ? w/2+(gx-w/2)*f/hip : gx) : d/2*(1-f), p=at(side,Math.max(-1,Math.min(1,c/half)),f);
          return p;
        });
        const across=at===front ? [.105,0,0] : [0,0,.105], add=(p,k,y)=>[p[0]+across[0]*k,p[1]+y,p[2]+across[2]*k];
        for(let j=1;j<pts.length;j++) for(const k of [-1,1])
          face(add(pts[j-1],k,.01),add(pts[j],k,.01),add(pts[j],0,.12),add(pts[j-1],0,.12),[across[0]*k,.05,across[2]*k],roll,k<0?.92:1.04);
        const p=pts[0], o2=[out[0]*.015,0,out[2]*.015], q=(k,y)=>add(p,k,y).map((v,n2)=>v+o2[n2]);
        face(q(-.95,-.02),q(.95,-.02),q(.6,.13),q(-.6,.13),[out[0],0,out[2]],0x92979a);
      }
      // Rafter tails stay visible when looking up from the forecourt.
      const tails=at===front ? 23 : 17;
      for(let i=-tails;i<=tails;i++) {
        const s=i/(tails+1), e=at(side,s,0), dy=lift(s);
        const cut=(x,y,z)=>at===front
          ? [V(x-side*.095,y,z),V(x,y-.095,z),V(x+side*.095,y,z),V(x,y+.095,z)]
          : [V(x,y,z+side*.095),V(x,y-.095,z),V(x,y,z-side*.095),V(x,y+.095,z)];
        const root=at===front ? [s*w*.43,eaves-.29,e[2]*.79] : [e[0]*.79,eaves-.29,s*d*.41];
        member(cut(...root),cut(e[0],eaves+dy-.08,e[2]),i%2?jade:pine,0xcab88b);
      }
    }
    // Lime plastered ridges with a dark row of tiles on top.
    const crest=(line,half,high,cap)=>{
      for(let i=1;i<line.length;i++) {
        const a=line[i-1], b=line[i], L=Math.hypot(b[0]-a[0],b[2]-a[2])||1, n=[-(b[2]-a[2])/L,0,(b[0]-a[0])/L];
        const at=(p,k,y)=>[p[0]+n[0]*half*k,p[1]+y,p[2]+n[2]*half*k];
        for(const k of [-1,1]) {
          const out=[n[0]*k,.01,n[2]*k];
          face(at(a,k,-.12),at(b,k,-.12),at(b,k,high),at(a,k,high),out,plasterC,k<0?.92:1);
          face(at(a,k*1.35,high),at(b,k*1.35,high),at(b,0,high+cap),at(a,0,high+cap),[out[0],.6,out[2]],slate);
          face(at(a,k*1.35,high),at(b,k*1.35,high),at(b,k*.9,high),at(a,k*.9,high),[0,-1,0],0x33383c);
        }
      }
      for(const [p,q] of [[line[0],line[1]],[line.at(-1),line.at(-2)]]) {
        const L=Math.hypot(p[0]-q[0],p[2]-q[2])||1, u=[(p[0]-q[0])/L,0,(p[2]-q[2])/L], c=(k,y)=>[p[0]-u[2]*half*k,p[1]+y,p[2]+u[0]*half*k];
        face(c(-1,-.12),c(1,-.12),c(1,high),c(-1,high),u,plasterC,.96);
        face(c(-1.35,high),c(1.35,high),c(.1,high+cap),c(-.1,high+cap),u,slate);
      }
    };
    crest([-1,-.75,-.4,0,.4,.75,1].map(s=>[s*(gx+.05),slopeY(s,1),0]),.24,.62,.2);
    for(const side of [-1,1]) {
      // Ridge end tiles (취두)
      const top=slopeY(1,1);
      timber(side*(gx-.12),top+.5,0,.62,.78,.52,0x565d62); timber(side*(gx-.3),top+1.28,0,.34,.36,.36,0x565d62);
      // Gable: boards set back under the edge of the roof
      const x=side*(gx-.62), steps=[hip,.6,.8,1];
      const foot=slopeY(0,hip)-.2;
      for(let j=1;j<steps.length;j++) for(const k of [-1,1]) {
        const [f0,f1]=[steps[j-1],steps[j]], z0=k*d/2*(1-f0), z1=k*d/2*(1-f1);
        face([x,foot,z0],[x,foot,z1],[x,slopeY(1,f1),z1],[x,slopeY(1,f0),z0],[side,0,0],board);
        const bx=side*(gx+.02);
        face([bx,slopeY(1,f0)-.42,z0],[bx,slopeY(1,f1)-.42,z1],[bx,slopeY(1,f1)+.03,z1],[bx,slopeY(1,f0)+.03,z0],[side,0,0],0x7d4033);
      }
      for(let i=-5;i<=5;i++) { // battens
        const z=i*.82, f=1-Math.abs(z)/(d/2);
        face([x+side*.03,foot,z-.06],[x+side*.03,foot,z+.06],[x+side*.03,slopeY(1,f)-.1,z+.06],[x+side*.03,slopeY(1,f)-.1,z-.06],[side,0,0],0x4f251d);
      }
      face([side*gx,slopeY(0,hip),-d/2*(1-hip)],[side*gx,slopeY(0,hip),d/2*(1-hip)],[x,slopeY(0,hip)+.12,d/2*(1-hip)],[x,slopeY(0,hip)+.12,-d/2*(1-hip)],[0,1,0],slate);
      for(const k of [-1,1]) {
        crest([1,.8,.6,hip-.03].map(f=>[side*(gx-.24),slopeY(1,f),k*d/2*(1-f)]),.17,.42,.15);
        crest([hip,.28,.14,.02].map(f=>[side*(w/2+(gx-w/2)*f/hip),slopeY(1,f),k*d/2*(1-f)]),.16,.36,.14);
        for(let i=0;i<5;i++) { // small guardian figures (잡상)
          const f=.04+i*.035, p=[side*(w/2+(gx-w/2)*f/hip),slopeY(1,f)+.48,k*d/2*(1-f)], r=.1;
          for(const [a,b] of [[[-r,-r],[r,-r]],[[r,-r],[r,r]],[[r,r],[-r,r]],[[-r,r],[-r,-r]]])
            face([p[0]+a[0],p[1],p[2]+a[1]],[p[0]+b[0],p[1],p[2]+b[1]],[p[0]+.02,p[1]+.36,p[2]],[p[0],p[1]+.36,p[2]],[a[0]+b[0],.1,a[1]+b[1]],0x5d6468);
        }
      }
    }
    timber(0,eaves-.68,0,w*.80,.16,d*.76,0x7f3a2c);
    timber(0,eaves-.52,0,w*.82,.30,d*.78,pine);
    // Gilt right-to-left inscription. Original stroke diagram, not a copied
    // photograph or a font texture. Flush front-facing quads share the timber.
    timber(0,9.55,8.18,3.36,1.38,.20,0x743425);
    timber(0,9.62,8.29,3.22,1.24,.055,0x211817);
    const glyphs = [
      // 閣
      [[0,0,0,16],[0,0,6,0,6,5,0,5],[0,2.5,6,2.5],[10,0,16,0,16,16,14,15],[10,0,10,5,16,5],[10,2.5,16,2.5],
       [7,5,4,8],[6,6.5,11.5,6.5,8,9,3,11],[5.5,7.5,9,9,13,10.5],[5,11,11,11,11,15,5,15,5,11]],
      // 信
      [[5,0,3,5,0,8],[3,5,3,16],[9,0,11,2],[5,3,16,3],[7,5.5,14,5.5],[7,8,14,8],[6.5,16,6.5,10.5,14.5,10.5,14.5,16],[7,15,14,15]],
      // 普
      [[4,0,6,2.5],[12,0,10,2.5],[1,2.6,15,2.6],[6,3,6,8],[10,3,10,8],[2,4,4,6.5],[14,4,12,6.5],[0,8,16,8],
       [3,16,3,10,13,10,13,16],[3,12.6,13,12.6],[3,15.5,13,15.5]],
    ];
    glyphs.forEach((strokes,i)=>{
      for(const line of strokes) for(let j=2;j<line.length;j+=2) {
        const [a,b,x,y]=line.slice(j-2,j+2), angle=Math.atan2(y-b,x-a);
        const u=Math.cos(angle),v=Math.sin(angle);
        const pt=(l,t,k,end)=>V(i-1+(l-8)*.049-k*v*.034+end*u*.016,10.24+(8-t)*.055-k*u*.034-end*v*.016,8.324);
        A.b.heritage.pushQuad(...pt(a,b,1,-1),...pt(x,y,1,1),...pt(x,y,-1,1),...pt(a,b,-1,-1),...A.rgb(0xffcc68));
      }
    });
    // Concealed lights behind the balcony. No luminous stripe across the sign.
    for (const s of [-1,1]) {
      box('glow',0,y1Top-.19,s*6.36,18.7,.052,.08,0xffce86);
      box('glow',s*8.95,y1Top-.19,0,.08,.052,13.1,0xffce86);
    }
    // Bronze mouldings follow the bell instead of two floating light rings.
    for(const [y,r] of [[.55,1.16],[1.1,1.06],[2.34,.898]]) {
      bell(y, r, r - .01, .065, 0xb79860);
    }
    box('glow', 0, D + .035, hz + .08, half * 2, .035, .04, 0xffe0a4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box('glow', sx * (o.baseW * 0.5 - 0.7), D + 0.04, sz * (o.baseD * 0.5 - 0.7), 0.45, 0.28, 0.45, 0xffe4b4);
    }
  }

  return buildBosingak;
};
