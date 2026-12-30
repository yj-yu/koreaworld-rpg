// 도로명 로마자 표기 (국어의 로마자 표기법 + 도로명주소 영문 표기 규칙)
// - 세종대로 -> Sejong-daero, 종로 -> Jong-ro, 관악로14길 -> Gwanak-ro 14-gil, 세종대로9가길 -> Sejong-daero 9ga-gil
// - OSM name:en 이 없는 도로에만 씁니다(빌드 스크립트와 런타임 공용, 외부 의존성 0)
const INI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MED = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
// 받침: [자음 앞/끝소리, 모음 앞 연음, 소리 부류 k/t/p/n/m/l/ng/'']
const FIN = [
  ['', '', ''], ['k', 'g', 'k'], ['k', 'kk', 'k'], ['k', 'ks', 'k'], ['n', 'n', 'n'], ['n', 'nj', 'n'], ['n', 'n', 'n'],
  ['t', 'd', 't'], ['l', 'r', 'l'], ['k', 'lg', 'k'], ['m', 'lm', 'm'], ['l', 'lb', 'l'], ['l', 'ls', 'l'], ['l', 'lt', 'l'],
  ['p', 'lp', 'p'], ['l', 'r', 'l'], ['m', 'm', 'm'], ['p', 'b', 'p'], ['p', 'ps', 'p'], ['t', 's', 't'], ['t', 'ss', 't'],
  ['ng', 'ng', 'ng'], ['t', 'j', 't'], ['t', 'ch', 't'], ['k', 'k', 'k'], ['t', 't', 't'], ['p', 'p', 'p'], ['t', '', 't'],
];

const syl = c => {
  const v = c.charCodeAt(0) - 0xac00;
  return v >= 0 && v < 11172 ? [(v / 588) | 0, ((v % 588) / 28) | 0, v % 28] : null;
};

export function romanizeKo(s) {
  const ch = [...String(s || '')], out = [];
  for (let i = 0; i < ch.length; i++) {
    const a = syl(ch[i]);
    if (!a) { out.push(ch[i]); continue; }
    const prev = i ? syl(ch[i - 1]) : null, next = syl(ch[i + 1] || '');
    let ini = INI[a[0]];
    if (prev && prev[2]) {
      const pf = prev[2], pk = FIN[pf][2];
      if (a[0] === 5) ini = pk === 'l' || pk === 'n' ? 'l' : 'n'; // ㄹ: ㄴ/ㄹ 뒤 l, 그 외 받침 뒤 n
      else if (a[0] === 2 && pk === 'l') ini = 'l'; // ㄹ + ㄴ 유음화 (별내 -> byeollae, 설날 -> seollal)
      else if (a[0] === 11) ini = ''; // 연음은 앞 받침에서 처리
      else if ((pf === 27 || pf === 6 || pf === 15) && (a[0] === 0 || a[0] === 3 || a[0] === 12)) ini = a[0] === 0 ? 'k' : a[0] === 3 ? 't' : 'ch'; // ㅎ/ㄶ/ㅀ + ㄱ/ㄷ/ㅈ 거센소리되기
    }
    let fin = '';
    if (a[2]) {
      const f = FIN[a[2]], ni = next ? next[0] : -1;
      if (ni === 11) {
        if (next[1] === 20 && (a[2] === 7 || a[2] === 25)) fin = a[2] === 7 ? 'j' : 'ch'; // ㄷ/ㅌ + 이 구개음화
        else fin = f[1];
      } else if (a[2] === 27 && (ni === 0 || ni === 3 || ni === 12)) fin = '';
      else if (ni === 2 || ni === 6) fin = f[2] === 'k' ? 'ng' : f[2] === 't' ? 'n' : f[2] === 'p' ? 'm' : f[2] === 'l' ? 'l' : f[0];
      else if (ni === 5) fin = f[2] === 'k' ? 'ng' : f[2] === 'p' ? 'm' : f[2] === 't' ? 'n' : f[2] === 'n' || f[2] === 'l' ? 'l' : f[0];
      else fin = f[0];
    }
    out.push(ini + MED[a[1]] + fin);
  }
  return out.join('');
}

// At the start of a word the initial and vowel are stable. The final
// consonant can change with the following syllable, so exclude it.
romanizeKo.leadingSounds = ch => {
  const a = syl(ch);
  return a ? INI[a[0]] + MED[a[1]] : '';
};

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const SUF = [['대로', '-daero'], ['로', '-ro'], ['길', '-gil']];
const TAIL = [
  ['도시고속도로', ' Urban Expressway'],
  ['고속도로', ' Expressway'],
  ['고가차도', ' Overpass'],
  ['지하차도', ' Underpass'],
  ['나들목', ' IC'],
  ['분기점', ' JC'],
  ['로터리', ' Rotary'],
  ['사거리', ' Intersection'],
  ['오거리', ' Five-way Intersection'],
  ['삼거리', ' Junction'],
  ['육거리', ' Six-way Intersection'],
  ['교차로', ' Intersection'],
  ['대교', ' Bridge'],
  ['터널', ' Tunnel'],
];

const DAE_RO = /(?:해운대|경희대|고려대|연세대|서강대|한양대|부산대|경북대|전남대|충남대|충북대|전북대|강원대|제주대|홍대|건대|서울대)로$/;

function base(s) {
  const ic = s.match(/^(.+?)(IC|JC)$/i);
  if (ic && ic[1]) return `${cap(romanizeKo(ic[1]))} ${ic[2].toUpperCase()}`;
  for (const [k, e] of TAIL) if (s.endsWith(k) && s.length > k.length) return cap(romanizeKo(s.slice(0, -k.length))) + e;
  if (s.endsWith('교') && s.length > 1 && !s.endsWith('학교')) return cap(romanizeKo(s.slice(0, -1))) + ' Bridge';
  if (DAE_RO.test(s)) return cap(romanizeKo(s.slice(0, -1))) + '-ro';
  for (const [k, e] of SUF) if (s.endsWith(k) && s.length > k.length) return cap(romanizeKo(s.slice(0, -k.length))) + e;
  return cap(romanizeKo(s));
}

export function romanizeRoadName(name) {
  const s = String(name || '').replace(/\s+/g, '');
  const m = s.match(/^(.+?(?:대로|로|길))(\d+)([가-힣])?(번)?(길|로)$/);
  if (m) return `${base(m[1])} ${m[2]}${m[3] ? romanizeKo(m[3]) : ''}${m[4] ? 'beon' : ''}-${m[5] === '로' ? 'ro' : 'gil'}`;
  const n = s.match(/^([가-힣]+)(\d+)([가-힣])?(번)?(길|로)$/);
  if (n) return `${cap(romanizeKo(n[1]))} ${n[2]}${n[3] ? romanizeKo(n[3]) : ''}${n[4] ? 'beon' : ''}-${n[5] === '로' ? 'ro' : 'gil'}`;
  return base(s);
}
