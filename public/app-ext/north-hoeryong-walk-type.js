// A place label for the game, not a transcription of the period inscriptions.
// Each cell holds a letter of 함경북도 회령시. The small offset is the shadow
// where the enamel meets the stone. No font download at the junction.
export const slab=[6,62,113,92],ashlar=[132,62,93,92],grain=[239,62,78,92];
export const plain=[336,81,0,0],veil=[355,7,150,146];
export const letter=i=>[i*47+4,4,39,42];
const vowel='M29 3V22M22 9H29M22 16H29';
const round='M27 30A9.8 5.1 0 1 0 7.4 30A9.8 5.1 0 1 0 27 30Z';
const label=[
  'M9 4H18M4 9H22M19 16.5A5.8 5.1 0 1 0 7.4 16.5A5.8 5.1 0 1 0 19 16.5ZM27 3V22M27 13H33M9 26H27V35H9Z',
  'M5 6H17Q17 16 5 21'+vowel+round,
  'M9 4V15H27V4M9 9H27M4 20H32M18 20V25M9 28H27V36',
  'M28 6H9V20H28M18 23V31M4 31H32',
  'M8 5H17M4 10H21M18.5 18A6 5.3 0 1 0 6.5 18A6 5.3 0 1 0 18.5 18ZM12.5 23V30M3 30Q15 30 23 28M29 3V35',
  'M5 5H17V12H6V20Q15 20 20 19'+vowel+round,
  'M13 6Q13 21 4 29M12 16Q15 23 22 28M29 3V35'
];

export function lettering(p){
  p.save();
  p.lineJoin='round';
  for(let i=0;i<label.length;i++){
    const [x,y]=letter(i);
    p.save();p.translate(x+1,y+1);
    const path=new Path2D(label[i]);
    for(const [col,w,offset]of [['#786861',4.6,1.3],['#88342b',4.2,0],['#c03028',2.7,-.45]]){
      p.save();p.translate(offset*.38,offset);
      p.lineWidth=w;p.strokeStyle=col;p.stroke(path);p.restore();
    }
    p.restore();
  }
  p.restore();
}
