// Cabin z increases from the forward door to the tail. Use aircraft sides
// rather than screen arrows, which reverse when the passenger turns around.
export function seatDirection(seat,z,near,occupied){
  if(!seat || !Number.isFinite(z))return;
  if(occupied)return '사용 중 / 빈자리 선택';
  if(near?.row===seat.row || Math.abs(seat.z-z)<.36)return '이 줄';
  return z<seat.z?'기체 뒤쪽':'기체 앞쪽';
}

export function seatHint(seat,direction,tr){
  if(!direction)return '';
  if(direction==='사용 중 / 빈자리 선택')return seat.label+' / '+tr(direction);
  // First class has just the windows; business has no B or E.
  const kind=seat.letter==='A'||seat.letter==='F'?'창가':
    seat.letter==='C'||seat.letter==='D'?'통로':'가운데';
  return seat.label+' / '+tr(direction)+' / '+tr(seat.side>0?'기체 왼쪽':'기체 오른쪽')+' / '+tr(kind);
}
