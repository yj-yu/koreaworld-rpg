// Species as the councils write them -> the five street trees the game draws, the codes of the Seoul grid (src/street-trees.js):
// 1 ginkgo, 2 other broadleaf, 3 conifer, 4 plane, 5 cherry. 0: not one of them (shrubs, hedges, bamboo, palms, empty pits, unknown).
// Councils misspell a lot (메타쉐콰이어, 메타세퀘이아, 메타), so the rules look for the root of the name.
const RULES = [
  [0, /^$|공분|없음|미상|기타|혼합|철쭉|회양목|영산홍|사철|쥐똥|화살나무|남천|황매|개나리|장미|조팝|수국|대나무|맥문동|눈향|눈주목|블루애로|에메랄드|에매랄드|서니|써니|잔디|관목|초화|라일락|병꽃|낙상홍|광나무|꽝꽝|피라칸|야자|종려/],
  [2, /구실|후피향/], // 구실잣밤나무 and 후피향나무 are broadleaf, whatever their names say
  [1, /은행|^은$/],
  [4, /버즘|버짐|플라타|플러타|프라타/],
  [5, /벚|벗나무|벗꽃|^왕벗/],
  [3, /소나무|^솔|해송|곰솔|반송|적송|육송|리기다|금송|잣|스트로브|메타|메세|낙우송|향나무|가이즈까|가이스|주목|측백|편백|화백|삼나무|전나무|구상|가문비|히말라야|개잎갈|시다$|독일/],
];
export const speciesClass = text => {
  const name = text.replace(/\(.*?\)|[\s.]/g, '');
  for (const [code, rule] of RULES) if (rule.test(name)) return code;
  return 2;
};
