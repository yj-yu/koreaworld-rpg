// What is written on the boards, drawn on a canvas: place, days and hours, fee (programme.js names the sources). Signs in the game stay Korean, so nothing
// here is translated. The board is a plain wooden notice, not a copy of a real one.
const WORDS = {
  anseong: { place: '안성 남사당공연장', when: '4월~11월 토, 일 14:00' },
  yongin: { place: '한국민속촌 공연장', when: '삼도판굿 매일 12:00\n풍물한가락 월~목 11:00, 16:00\n금, 토, 일, 공휴일 16:00', winter: '삼도판굿 월~목 12:30\n풍물한가락 월~목 11:30, 16:00\n금, 토, 일, 공휴일 12:00, 16:00' },
  pyeongtaek: { place: '평택무형유산전수교육관', when: '4월~6월, 9월~10월 공연일 16:00\n4월 11일, 10월 31일 14:00' },
  yangju: { place: '양주별산대놀이마당', when: '4월~6월 둘째 토요일 15:00' },
  incheon: { place: '수봉민속놀이마당', when: '은율탈춤 10월 10일 17:00\n초청 공연 10월 4일, 18일 15:00' },
  miryang: { place: '밀양 영남루 마당', when: '4월~6월, 9월~10월 토 15:00' },
  gangneung: { place: '강릉 오죽헌', when: '7월 18일~8월 22일 금, 토 19:00' },
  imsil: { place: '임실 필봉문화촌', when: '7월 4일~9월 5일 토 20:00' },
  buyeo: { place: '부여 국악의전당', when: '3월~10월 토 14:00 (8월 쉼)' },
};

/** The picture of the board: name, place, days and hours, fee. Signs in the game stay Korean */
export function boardPicture(THREE, stage, carried, cold) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const x = c.getContext('2d'), text = (s, y, size, colour, bold = '') => { x.fillStyle = colour; x.font = `${bold} ${size}px "Noto Sans KR", "Malgun Gothic", sans-serif`; x.fillText(s, 256, y, 470); };
  x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, 512, 384);
  x.fillStyle = '#7c2f26'; x.fillRect(0, 0, 512, 86);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  text(stage.name, 46, 42, '#fff6e2', 'bold');
  const words = WORDS[stage.id], { place } = words, when = cold && words.winter || words.when;
  text(place, 116, 25, '#5a4632');
  const lines = when.split('\n'), size = lines.length > 2 ? 29 : 33;
  lines.forEach((l, i) => text(l, 172 + i * (size + 15), size, '#241a12', 'bold'));
  text(stage.fee ? `관람료 ${String(stage.fee).replace(/\B(?=(\d{3})+$)/g, ',')}원 (성인)` : stage.id === 'yongin' ? '민속촌 입장객 무료' : '무료 관람', 314, 25, '#7c2f26');
  text(carried ? `${stage.year}년 일정 기준, 올해 날짜는 추정` : stage.rain === 'hall' ? '비가 와도 공연장 안에서 공연' : '날씨에 따라 바뀔 수 있음', 353, 21, '#6a5a48');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
