// The lower left of the sheet is reserved for room numbers.
export const pepper=[276,183,66,28],maize=[276,218,66,32];
export const seeds=[487,125,21,62],fence=[370,74,89,34];
export const leaves=[441,214,65,36],petals=[465,73,40,34];

export function* print({rect,g},rand){
  rect('#bc7928',...seeds);
  for(let i=0;i<7;i++)for(let j=0;j<9;j++){
    const x=487+i*2.994,y=125+j*6.84;
    rect(rand()>.27?'#ffce57':'#f9b933',x,y,2.566,6.335);
    rect('#ffed95',x+.296,y+1.072,1.815,1.754);
  }
  for(const [x,y,w,h] of [maize,pepper]){
    const red=y<200;
    rect(red?'#781909':'#965321',x-1,y-1,w+2,h+2);
    for(let j=0;j<12;j++){
      for(let i=0;i<9;i++){
        const u=x+4+i*7.2+rand()*1.953,v=y+2+j*(h-3)/12;
        g.fillStyle=red?(rand()<.53?'#e24823':'#ba2714'):rand()<.4?'#ef9a27':'#ffc240';
        g.beginPath();
        const t=rand()*Math.PI;
        g.ellipse(u,v,4,red?1.435:1.766,t,0,Math.PI*2);g.fill();
        const c=Math.cos(t),s=Math.sin(t);
        for(let i=-1;i<=1;i++)rect(red?'#fc6841':'#ffe591',u+c*i*2,v+s*i*2,1.141,1.043);
        if(red)rect('#627031',u-2*c,v-2*s,1.5,1.119);
      }
      yield;
    }
  }
  for(const a of [fence,leaves,petals])g.clearRect(a[0]-1,a[1]-1,a[2]+2,a[3]+2);
  for(let i=0;i<13;i++){
    rect('#d3c5ad',371+i*6.81,78,3.855,30);
    rect('#fcf4dd',371.65+i*6.81,76,2.19,27);
  }
  for(const y of [86,102])rect('#c8bfa3',370,y,89,2.79);
  yield;
  // Several small rosettes share a ridge.
  for(let j=0;j<3;j++)for(let i=0;i<15;i++){
    const u=451+21.85*j,d=5.8+rand()*4.7,v=237+rand()*6.5;
    const t=(i*.645+.758)*Math.PI,x=u+Math.sin(t)*d,y=v+Math.cos(t)*d;
    g.fillStyle=['#9ebb53','#728f32','#c6cf70','#a6bd64'][i%4];
    g.beginPath();g.ellipse(x,y-5,2.48,6.25,-Math.sin(t)*.632,0,2*Math.PI);g.fill();
  }
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8;
    g.fillStyle=i%2?'#ffcc18':'#ffb21a';
    g.beginPath();g.ellipse(485+12*Math.sin(t),90-10.6*Math.cos(t),2.51,6.266,t,0,2*Math.PI);g.fill();
  }
  g.fillStyle='#5b371c';g.beginPath();g.arc(485,90,7.972,0,2*Math.PI);g.fill();
  for(let i=0;i<26;i++)rect('#ab6922',480+10*rand(),85+10*rand(),1.115,1.279);
}
