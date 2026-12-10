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
      const pk = FIN[prev[2]][2];
      if (a[0] === 5) ini = pk === 'l' || pk === 'n' ? 'l' : 'n'; // ㄹ: ㄴ/ㄹ 뒤 l, 그 외 받침 뒤 n
      else if (a[0] === 11) ini = ''; // 연음은 앞 받침에서 처리
    }
    let fin = '';
    if (a[2]) {
      const f = FIN[a[2]], ni = next ? next[0] : -1;
      if (ni === 11) fin = f[1];
      else if (ni === 2 || ni === 6) fin = f[2] === 'k' ? 'ng' : f[2] === 't' ? 'n' : f[2] === 'p' ? 'm' : f[2] === 'l' ? 'l' : f[0];
      else if (ni === 5) fin = f[2] === 'k' ? 'ng' : f[2] === 'p' ? 'm' : f[2] === 't' ? 'n' : f[2] === 'n' || f[2] === 'l' ? 'l' : f[0];
      else fin = f[0];
    }
    out.push(ini + MED[a[1]] + fin);
  }
  return out.join('');
}

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const SUF = [['대로', '-daero'], ['로', '-ro'], ['길', '-gil']];
const TAIL = [['도시고속도로', ' Urban Expressway'], ['고속도로', ' Expressway'], ['대교', ' Bridge'], ['고가차도', ' Overpass'], ['지하차도', ' Underpass'], ['터널', ' Tunnel']];

function base(s) {
  for (const [k, e] of TAIL) if (s.endsWith(k) && s.length > k.length) return cap(romanizeKo(s.slice(0, -k.length))) + e;
  for (const [k, e] of SUF) if (s.endsWith(k) && s.length > k.length) return cap(romanizeKo(s.slice(0, -k.length))) + e;
  return cap(romanizeKo(s));
}

export function romanizeRoadName(name) {
  const s = String(name || '').replace(/\s+/g, '');
  const m = s.match(/^(.+?(?:대로|로|길))(\d+)([가-힣])?(?:번)?(길|로)$/);
  if (m) return `${base(m[1])} ${m[2]}${m[3] ? romanizeKo(m[3]) : ''}-${m[4] === '로' ? 'ro' : 'gil'}`;
  return base(s);
}
