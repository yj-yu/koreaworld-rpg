// uIce scales the lake shader's noise threshold. At .97 even its
// lower edge is above 1. No open patches remain in the shader.
export function frozen(bare,weather){
  if(!bare||!weather||weather.mode==='rain')return false;
  const amount=weather.lakeIce;
  return Number.isFinite(amount)&&amount>=.97&&amount<=1;
}

export function hours(t){
  return t>=9&&t<16.5;
}
