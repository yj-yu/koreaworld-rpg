// Slender rust courses, much narrower than the white corner bands.
const chalk=0xfff4df;
export function* plaster(k){
  const segments=[
    [0,0,90,6.22],[16.75,6.22,-90,6.22],[16.75,0,180,16.75],
    [0,6.22,0,1.78],[14.97,6.22,0,1.78],
    [1.78,6.22,90,3.14],[15.2,9.36,-90,3.14],
    [1.78,9.36,0,4.255],[10.43,9.36,0,4.77],
    [6.035,9.36,-90,1.21],[10.43,8.15,90,1.21],[6.035,8.15,0,4.395],
  ];
  for(const [x,z,angle,w]of segments){
    k.place(x,0,z,angle);
    const u=w/2;
    for(const h of [.464,1.505,2.536]){
      k.front(u,h,.012,w,.029,0xb56040);
    }
    k.box(u,.026,.012,w,.145,.122,0xdad4bf);
    k.box(u,2.842,.012,w,.213,.14,chalk);
    k.front(u,2.711,.018,w,.054,0xb6966c);
    if(w>3.3){
      k.front(u,1.012,.012,w,.032,0xe6c9a8);
      k.front(u,2.011,.012,w,.032,0xe6c9a8);
    }
    for(const a of [.07,w-.07])k.box(a,1.399,.031,.155,2.843,.131,chalk);
    yield;
  }
  k.place(0,0,0,0);
  for(const [x,w]of [[3.9075,4.255],[12.815,4.77]]){
    k.box(x,2.97,9.406,w+.154,.119,.195,0xeee4cf);
    k.box(x,3.119,9.39,w-.194,.178,.107,0xf7ebd0);
    k.box(x,3.356,9.394,w-1.915,.034,.071,0xd2b996);
  }
  for(const x of [0,16.75]){
    k.place(0,0,0,0);
    k.box(x,2.968,4.07,.224,.141,8.36,0xefe4cf);
    k.box(x,3.135,4.07,.117,.184,7.37,0xf6eaca);
    k.place(x,0,4.07,x?-90:90);
    for(const y of [3.54,3.67,3.8])k.box(0,y,.027,.446,.063,.057,0x766451);
  }
  k.place(0,0,0,0);
}
