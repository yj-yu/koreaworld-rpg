// Viewed facing the nose, like the aircraft sides in the cabin hints.
// The kiosk prints a preference, so draw no occupancy or reservation state.
export function drawTicketRow(ctx,seat,x,y){
  const letters=seat.cls.letters, half=letters.length/2;
  for(let i=0;i<letters.length;i++){
    const left=x+(i-half)*32+(i<half?-14:14);
    const chosen=letters[i]===seat.letter;
    ctx.fillStyle=chosen?'#65f3c1':'#91a7bc';
    ctx.fillRect(left,y,26,16);
    // Distinguish the selected cushion by shape even without colour.
    if(!chosen){
      ctx.fillStyle='#19354c';
      ctx.fillRect(left+4,y+4,18,8);
    }
  }
}

// Cabin z increases from the forward door to the tail. Use aircraft sides
// rather than screen arrows, which reverse when the passenger turns around.
export function seatDirection(seat,z,near,occupied){
  if(!seat || !Number.isFinite(z))return;
  if(occupied)return '사용 중 / 빈자리 선택';
  if(near?.row===seat.row || Math.abs(seat.z-z)<.36)return '이 줄';
  return z<seat.z?'기체 뒤쪽':'기체 앞쪽';
}

export function seatLocation(seat,tr){
  // First class has just the windows; business has no B or E.
  const kind=seat.letter==='A'||seat.letter==='F'?'창가':
    seat.letter==='C'||seat.letter==='D'?'통로':'가운데';
  return tr(seat.side>0?'기체 왼쪽':'기체 오른쪽')+' / '+tr(kind);
}

export function seatHint(seat,direction,tr){
  if(!direction)return '';
  if(direction==='사용 중 / 빈자리 선택')return seat.label+' / '+tr(direction);
  return seat.label+' / '+tr(direction)+' / '+seatLocation(seat,tr);
}
