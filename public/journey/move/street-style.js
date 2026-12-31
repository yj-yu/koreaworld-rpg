export const streetStyle = `
#moving-day .mv-street {
  position:relative;
  isolation:isolate;
  overflow:hidden;
  border-radius:14px;
  aspect-ratio:700/560;
  container-type:inline-size;
  background:linear-gradient(#9dcddd,#f6e8c5 79%,#677278 79%);
}
#moving-day .mv-wall {
  position:absolute;
  inset:0;
  background:
    linear-gradient(90deg,transparent 12%,#7a473720 12% 13%,transparent 13% 87%,#7a473720 87% 88%,transparent 88%),
    linear-gradient(transparent 30%,#bb805e 30% 32%,#71351e55 32% 34%,transparent 34% 66%,#b27555 66% 69%,#71351e55 69% 71%,transparent 71%),
    repeating-linear-gradient(#e4ab82 0 3%,#efbb92 3% 3.6%);
  background-clip:content-box;
  padding:0 8% 16.8%;
}
#moving-day .mv-window {
  position:absolute;
  width:12.57%;
  height:23.21%;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  padding:0;
  min-height:0;
  border:3px solid #633e35;
  border-radius:6px 6px 1px 1px;
  background:#33495c;
  color:#f5f5f0;
  font-size:clamp(12px,3.1cqw,16px);
  line-height:1.12;
  box-shadow:0 4px #ffe4b8;
}
#moving-day .mv-window > * {position:relative;z-index:1}
#moving-day .mv-window strong {font-size:clamp(13px,4.1cqw,21px)}
#moving-day .mv-window[data-gate=open] {
  background:linear-gradient(#ffe8ac,#ffd564);
  color:#482d24;
}
#moving-day .mv-window[data-gate=shut] {
  background:repeating-linear-gradient(#78483a 0 4px,#875545 4px 6px);
}
#moving-day .mv-window[data-gate=down] {background:#305852;color:#d9f9d3}
#moving-day .mv-window[aria-pressed=true] {
  background:#105a59;
  color:white;
  box-shadow:0 0 0 3px white,inset 0 0 0 1px #bafde8;
}
#moving-day .mv-cycle {display:flex;width:88%;gap:5%;margin-top:8%}
#moving-day .mv-light {flex:1;aspect-ratio:1;border-radius:50%;background:#996651}
#moving-day .mv-lit {background:#fff4c2;box-shadow:inset 0 0 0 1px #794b2c}
#moving-day .mv-now {outline:1px solid white;box-shadow:inset 0 0 0 1px #241510}
#moving-day .mv-rails {position:absolute;inset:0;pointer-events:none}
#moving-day .mv-rail {
  position:absolute;
  top:86.79%;
  height:3%;
  transform-origin:left center;
  translate:0 -50%;
  border-block:2px solid #154846;
  background:repeating-linear-gradient(90deg,#236e68 0 3px,#d2fbda66 3px 10px);
  opacity:.67;
}
#moving-day .mv-blocked {
  border-color:#a03015;
  background:repeating-linear-gradient(90deg,#af371c 0 4px,#ffac7766 4px 9px);
}
#moving-day .mv-canopy {
  position:absolute;
  width:9.43%;
  top:67.65%;
  height:4%;
  border-radius:3px 3px 6px 6px;
  background:repeating-linear-gradient(90deg,#aa3329 0 6px,#fff0c0 6px 12px);
  box-shadow:0 3px #57291c77;
  pointer-events:none;
}
#moving-day .mv-road {
  position:absolute;
  inset:79% 0 0;
  display:grid;
  grid-template-columns:repeat(7,1fr);
  align-items:center;
  color:white;
  text-align:center;
  background:linear-gradient(transparent 80%,#fff1c46b 80% 83%,transparent 83%);
}
#moving-day .mv-car {height:80%;position:relative}
#moving-day .mv-car::before {
  content:"";
  position:absolute;
  inset:43% 2% 18%;
  background:#ffbf43;
  border-radius:4px;
  box-shadow:inset 0 -5px #db722b;
}
#moving-day .mv-car::after {
  content:"";
  position:absolute;
  inset:66% 0 0;
  background:radial-gradient(circle at 24% 50%,#c4caca 5%,#142c37 6% 17%,transparent 18%),
    radial-gradient(circle at 77% 50%,#c4caca 5%,#142c37 6% 17%,transparent 18%);
}
#moving-day .mv-axle {position:absolute;inset:29% 36% 37%;background:#314851;border-radius:50%}
#moving-day .mv-booth {
  position:absolute;
  inset:15% 4% 31% 62%;
  border-radius:3px 9px 0 0;
  background:#b7e6f0;
  border:3px solid #ffbd48;
  border-bottom-width:6px;
}
#moving-day .mv-history {font-size:14px;line-height:1.7;margin:8px 0;padding-left:28px}
@media(max-width:360px) {
  #moving-day .mv-window {border-width:1px}
  #moving-day .mv-cycle {margin-top:2%}
  #moving-day .mv-street + .mv-legend + .mv-row button {font-size:12px;padding:5px}
}
`;
