// Hierarchical reflection trees (Park et al. 2023/2024, Generative Agents & Simile)
// and bounded 24/7 memory compaction for citizen minds.
//
// Strict 3-level hierarchy:
//   L0: raw observations, chats, news, and biographical anchors in MemoryStream.items
//   L1: 1st-order reflections (level 1, kind 'reflection') linked to valid L0 evidenceIds
//   L2: 2nd-order life-theme beliefs (level 2, kind 'reflection_l2') linked to valid L1
//       evidenceNodeIds and their corresponding L1 memIds (evidenceIds)
//
// Pure Node 22 ESM, zero external dependencies, deterministic with RuleBrain,
// optional LLMBrain path with strict JSON validation and punctuation scrubbing.
// All outputs are model estimates (estimated: true), not measured human psychology.
import { jo } from './memory.mjs';

export const REFLECTION_THEMES = Object.freeze([
  'social',
  'work_economy',
  'housing_place',
  'wellbeing',
  'civic_trust',
]);

export const DEFAULT_TREE_OPTIONS = Object.freeze({
  l1Threshold: 40,
  l2Threshold: 3,
  maxMemories: 96,
  maxL1Nodes: 24,
  maxL2Nodes: 10,
  maxBioAnchors: 8,
  protectedImportance: 8,
});

const THEME_SET = new Set(REFLECTION_THEMES);

const THEME_LABELS_KO = Object.freeze({
  social: '인간관계와 이웃',
  work_economy: '일과 생활경제',
  housing_place: '주거와 동네',
  wellbeing: '마음과 일상 회복',
  civic_trust: '도시 정책과 신뢰',
});

const KIND_LABELS_KO = Object.freeze({
  chat: '대화',
  news: '소식',
  media: '뉴스',
  meet: '만남',
  obs: '관찰',
  bio: '생애 기억',
});

// Scrub en dash (U+2013), em dash (U+2014), and middle dot (U+00B7) using char codes.
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');

function scrubText(v, maxLen = 200) {
  if (typeof v !== 'string') return '';
  const cleaned = v
    .replace(AI_P, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  if (!cleaned || /^[\s,.;:!?'"`~()[\]{}\-_/\\|]+$/.test(cleaned)) return '';
  return cleaned;
}

function scrubOwner(v) {
  if (typeof v === 'string') return scrubText(v, 128) || 'unknown';
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return 'unknown';
}

function isL0Kind(kind) {
  return kind !== 'reflection' && kind !== 'reflection_l2' && kind !== 'belief';
}

function safeFiniteNumber(v, fallback) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function finiteInt(v, fallback, min = 0) {
  const n = safeFiniteNumber(v, NaN);
  if (!Number.isFinite(n)) return fallback;
  const k = Math.floor(n);
  return k < min ? min : k;
}

function uniqueInts(arr) {
  const seen = new Set();
  const out = [];
  if (!Array.isArray(arr)) return out;
  for (const x of arr) {
    if (Number.isInteger(x) && x >= 0 && !seen.has(x)) {
      seen.add(x);
      out.push(x);
    }
  }
  return out;
}

function uniqueStrings(arr) {
  const seen = new Set();
  const out = [];
  if (!Array.isArray(arr)) return out;
  for (const x of arr) {
    if (typeof x !== 'string') continue;
    const s = x.trim();
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  return {
    l1Threshold: finiteInt(o.l1Threshold, DEFAULT_TREE_OPTIONS.l1Threshold, 1),
    l2Threshold: finiteInt(o.l2Threshold, DEFAULT_TREE_OPTIONS.l2Threshold, 1),
    maxMemories: finiteInt(o.maxMemories, DEFAULT_TREE_OPTIONS.maxMemories, 4),
    maxL1Nodes: finiteInt(o.maxL1Nodes, DEFAULT_TREE_OPTIONS.maxL1Nodes, 2),
    maxL2Nodes: finiteInt(o.maxL2Nodes, DEFAULT_TREE_OPTIONS.maxL2Nodes, 1),
    maxBioAnchors: finiteInt(o.maxBioAnchors, DEFAULT_TREE_OPTIONS.maxBioAnchors, 1),
    protectedImportance: finiteInt(o.protectedImportance, DEFAULT_TREE_OPTIONS.protectedImportance, 1),
  };
}

export function classifyTheme(text, kind = 'obs', who = []) {
  const s = typeof text === 'string' ? text.toLowerCase() : '';
  const k = typeof kind === 'string' ? kind : 'obs';

  if (/월세|전세|집|주거|동네|이사|아파트|빌라|재개발|상권|공원|근처|골목|부동산|임대/.test(s)) {
    return 'housing_place';
  }
  if (/물가|금리|임금|월급|취업|일자리|직장|회사|출근|퇴근|통근|재택|장사|가게|매출|소득|생활비|경제|알바|자영업|근무/.test(s)) {
    return 'work_economy';
  }
  if (/세금|정책|정부|시청|구청|뉴스|보도|예산|교통|지하철|버스|요금|파업|복지|신뢰|제도|규제|선거|행정|공공/.test(s) || k === 'news' || k === 'media') {
    return 'civic_trust';
  }
  if (/피곤|스트레스|힘들|외로|지쳐|휴식|건강|병원|잠|불안|우울|폭염|비|미세먼지|날씨|마음|회복|여유|산책/.test(s)) {
    return 'wellbeing';
  }
  if (/친구|이웃|가족|식구|만났|대화|이야기|인사|반갑|다퉜|어색|고마|같이|모임|플레이어|사람/.test(s) || k === 'meet' || k === 'chat' || (Array.isArray(who) && who.length > 0)) {
    return 'social';
  }
  return 'wellbeing';
}

function normalizeNode(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const level = raw.level === 2 ? 2 : raw.level === 1 ? 1 : 0;
  if (level !== 1 && level !== 2) return null;
  if (typeof raw.id !== 'string' || typeof raw.text !== 'string') return null;
  const id = scrubText(raw.id, 64);
  const text = scrubText(raw.text, 200);
  if (!id || !text) return null;
  const theme = typeof raw.theme === 'string' && THEME_SET.has(raw.theme)
    ? raw.theme
    : classifyTheme(text, level === 2 ? 'reflection_l2' : 'reflection', []);
  const memId = Number.isInteger(raw.memId) && raw.memId >= 0 ? raw.memId : -1;
  const t = safeFiniteNumber(raw.t, 0);
  const importance = finiteInt(raw.importance, level === 2 ? 9 : 7, 1);
  const evidenceIds = uniqueInts(raw.evidenceIds);
  const evidenceKinds = uniqueStrings(raw.evidenceKinds).slice(0, 6);
  const archivedEvidenceCount = finiteInt(raw.archivedEvidenceCount, 0, 0);
  const node = {
    id,
    memId,
    level,
    t,
    theme,
    text,
    importance,
    evidenceIds,
    evidenceKinds,
    archivedEvidenceCount,
  };
  if (level === 2) {
    node.evidenceNodeIds = uniqueStrings(raw.evidenceNodeIds);
  }
  return node;
}

function computeCompactionBudgets(cfg, bioCount = 0) {
  const maxMem = cfg.maxMemories;
  const minWorkingL0 = maxMem >= 16
    ? Math.max(4, Math.floor(maxMem * 0.25))
    : Math.max(1, Math.min(maxMem - 1, Math.max(2, Math.floor(maxMem * 0.25))));
  const tier1Cap = Math.max(1, maxMem - minWorkingL0);
  const bioCap = Math.min(cfg.maxBioAnchors, Math.max(1, tier1Cap - 2));
  const reservedBio = Math.min(Math.max(0, bioCount), bioCap);
  const nonBioTier1 = Math.max(0, tier1Cap - reservedBio);

  let l2Cap = cfg.maxL2Nodes;
  let l1Cap = cfg.maxL1Nodes;
  if (l2Cap + l1Cap > nonBioTier1) {
    if (nonBioTier1 <= 1) {
      l2Cap = Math.min(cfg.maxL2Nodes, nonBioTier1);
      l1Cap = 0;
    } else {
      const ratio = cfg.maxL2Nodes / Math.max(1, cfg.maxL2Nodes + cfg.maxL1Nodes);
      l2Cap = Math.min(cfg.maxL2Nodes, Math.max(1, Math.round(nonBioTier1 * Math.max(ratio, 0.35))));
      if (l2Cap >= nonBioTier1) l2Cap = nonBioTier1 - 1;
      l1Cap = Math.min(cfg.maxL1Nodes, Math.max(1, nonBioTier1 - l2Cap));
    }
  }
  return { minWorkingL0, tier1Cap, bioCap, l2Cap, l1Cap };
}

function capTreeNodes(tree, cfg) {
  const l1 = tree.nodes
    .filter(n => n.level === 1)
    .sort((a, b) => b.t - a.t || b.memId - a.memId || b.id.localeCompare(a.id))
    .slice(0, cfg.maxL1Nodes);
  const l2 = tree.nodes
    .filter(n => n.level === 2)
    .sort((a, b) => b.importance - a.importance || b.t - a.t || b.memId - a.memId || b.id.localeCompare(a.id))
    .slice(0, cfg.maxL2Nodes);
  tree.nodes = [...l1, ...l2].sort((a, b) => a.t - b.t || a.level - b.level || a.memId - b.memId || a.id.localeCompare(b.id));
}

export function reconcileArchivedEvidence(tree, liveIdSet) {
  if (!tree || !Array.isArray(tree.nodes) || !(liveIdSet instanceof Set)) return;
  for (const n of tree.nodes) {
    if (n && n.level === 1 && Array.isArray(n.evidenceIds)) {
      let missing = 0;
      for (const eid of n.evidenceIds) {
        if (!liveIdSet.has(eid)) missing++;
      }
      n.archivedEvidenceCount = missing;
    }
  }
}

export function restoreReflectionTree(owner, raw) {
  const base = {
    owner: scrubOwner(owner),
    l1Seq: 0,
    l2Seq: 0,
    l1Count: 0,
    l2Count: 0,
    l1SinceL2: 0,
    compactions: 0,
    evictedTotal: 0,
    lastReflectT: -1,
    lastCompactT: -1,
    nodes: [],
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const nodes = [];
  const seenNodeIds = new Set();
  if (Array.isArray(raw.nodes)) {
    for (const item of raw.nodes) {
      const n = normalizeNode(item);
      if (!n || seenNodeIds.has(n.id)) continue;
      seenNodeIds.add(n.id);
      nodes.push(n);
    }
  }
  let maxL1 = 0;
  let maxL2 = 0;
  for (const n of nodes) {
    const m = /^l([12]):(\d+)$/.exec(n.id);
    if (m) {
      const seq = Number(m[2]);
      if (m[1] === '1' && seq > maxL1) maxL1 = seq;
      if (m[1] === '2' && seq > maxL2) maxL2 = seq;
    }
  }
  const l1Live = nodes.filter(n => n.level === 1).length;
  const l2Live = nodes.filter(n => n.level === 2).length;
  base.l1Seq = Math.max(maxL1, finiteInt(raw.l1Seq, l1Live, 0));
  base.l2Seq = Math.max(maxL2, finiteInt(raw.l2Seq, l2Live, 0));
  base.l1Count = Math.max(l1Live, finiteInt(raw.l1Count, l1Live, 0));
  base.l2Count = Math.max(l2Live, finiteInt(raw.l2Count, l2Live, 0));
  base.l1SinceL2 = finiteInt(raw.l1SinceL2, 0, 0);
  base.compactions = finiteInt(raw.compactions, 0, 0);
  base.evictedTotal = finiteInt(raw.evictedTotal, 0, 0);
  base.lastReflectT = safeFiniteNumber(raw.lastReflectT, -1);
  base.lastCompactT = safeFiniteNumber(raw.lastCompactT, -1);
  base.nodes = nodes;
  capTreeNodes(base, DEFAULT_TREE_OPTIONS);
  return base;
}

export function createReflectionTree(owner, saved = null) {
  return restoreReflectionTree(owner, saved);
}

export function serializeReflectionTree(tree) {
  if (!tree || typeof tree !== 'object') return null;
  const nodes = Array.isArray(tree.nodes)
    ? tree.nodes.map(n => {
        const out = {
          id: n.id,
          memId: n.memId,
          level: n.level,
          t: n.t,
          theme: n.theme,
          text: scrubText(n.text, 200),
          importance: n.importance,
          evidenceIds: uniqueInts(n.evidenceIds),
          evidenceKinds: uniqueStrings(n.evidenceKinds).slice(0, 6),
          archivedEvidenceCount: finiteInt(n.archivedEvidenceCount, 0, 0),
        };
        if (n.level === 2) {
          out.evidenceNodeIds = uniqueStrings(n.evidenceNodeIds);
        }
        return out;
      })
    : [];
  return {
    l1Seq: finiteInt(tree.l1Seq, 0, 0),
    l2Seq: finiteInt(tree.l2Seq, 0, 0),
    l1Count: finiteInt(tree.l1Count, 0, 0),
    l2Count: finiteInt(tree.l2Count, 0, 0),
    l1SinceL2: finiteInt(tree.l1SinceL2, 0, 0),
    compactions: finiteInt(tree.compactions, 0, 0),
    evictedTotal: finiteInt(tree.evictedTotal, 0, 0),
    lastReflectT: safeFiniteNumber(tree.lastReflectT, -1),
    lastCompactT: safeFiniteNumber(tree.lastCompactT, -1),
    nodes,
  };
}

function ensureTree(mind) {
  if (!mind.reflectionTree) {
    mind.reflectionTree = createReflectionTree(mind.id ?? mind.mem?.owner ?? 'unknown');
  }
  return mind.reflectionTree;
}

export async function synthesizeL1Reflections(mind, now, brain, opts = {}) {
  const cfg = resolveOpts(opts);
  const tree = ensureTree(mind);
  const mem = mind.mem;
  const recent = mem.items.filter(m => isL0Kind(m.kind)).slice(-60);
  mem.acc = 0;
  if (!recent.length) return [];

  mem.reflections++;
  tree.lastReflectT = now;

  const byId = new Map(recent.map(m => [m.id, m]));
  const byTheme = new Map(REFLECTION_THEMES.map(th => [th, []]));
  const byWho = new Map();
  const byKind = new Map();
  for (const m of recent) {
    const th = classifyTheme(m.text, m.kind, m.who);
    byTheme.get(th).push(m);
    if (Array.isArray(m.who)) {
      for (const w of m.who) {
        const key = String(w || '').trim();
        if (key) byWho.set(key, (byWho.get(key) || 0) + 1);
      }
    }
    byKind.set(m.kind, (byKind.get(m.kind) || 0) + 1);
  }

  const fb = () => {
    const ins = [];
    const topWho = [...byWho.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 1);
    if (topWho.length && topWho[0][1] >= 2) {
      const [w, c] = topWho[0];
      const ev = recent.filter(m => Array.isArray(m.who) && m.who.includes(w)).slice(-3).map(m => m.id);
      if (ev.length) {
        ins.push({
          text: `${jo(w, '와', '과')} 자주 시간을 보낸다 (${c}번)`,
          theme: 'social',
          evidence: ev,
        });
      }
    }

    const neg = recent.filter(m => /어색|다퉜|힘들|스트레스|피곤|불안|막혀|부담/.test(m.text));
    if (neg.length >= 2) {
      ins.push({
        text: '요즘 일상과 주변 일로 마음이 꽤 쓰인다',
        theme: 'wellbeing',
        evidence: neg.slice(-3).map(m => m.id),
      });
    }

    const topThemes = [...byTheme.entries()]
      .filter(([, arr]) => arr.length > 0)
      .sort((a, b) => b[1].length - a[1].length || REFLECTION_THEMES.indexOf(a[0]) - REFLECTION_THEMES.indexOf(b[0]));

    for (const [th, arr] of topThemes) {
      if (ins.length >= 3) break;
      if (ins.some(x => x.theme === th)) continue;
      const label = Object.hasOwn(THEME_LABELS_KO, th) ? THEME_LABELS_KO[th] : '일상';
      const ev = arr.slice(-3).map(m => m.id);
      if (ev.length) {
        ins.push({
          text: `최근 ${label} 쪽 일이 자주 마음에 남는다 (${arr.length}건)`,
          theme: th,
          evidence: ev,
        });
      }
    }

    if (ins.length < 2) {
      const topKind = [...byKind.entries()]
        .filter(([k]) => Object.hasOwn(KIND_LABELS_KO, k))
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
      if (topKind) {
        const label = KIND_LABELS_KO[topKind[0]];
        const ev = recent.filter(m => m.kind === topKind[0]).slice(-3).map(m => m.id);
        const th = classifyTheme(recent[recent.length - 1].text, topKind[0], recent[recent.length - 1].who);
        if (ev.length) {
          ins.push({
            text: `요즘 ${jo(label, '가', '이')} 이어지며 생각이 쌓였다`,
            theme: th,
            evidence: ev,
          });
        }
      }
    }

    if (!ins.length) {
      const tail = recent.slice(-2);
      const th = classifyTheme(tail[tail.length - 1].text, tail[tail.length - 1].kind, tail[tail.length - 1].who);
      ins.push({
        text: '최근 겪은 일들을 차분히 되돌아보게 된다',
        theme: th,
        evidence: tail.map(m => m.id),
      });
    }
    return { insights: ins.slice(0, 3) };
  };

  const name = mind.p?.name || '';
  const askKey = `${tree.owner}:l1:${tree.l1Seq + 1}:${recent[recent.length - 1].id}:${recent.length}`;
  const messages = [
    {
      role: 'system',
      content:
        'Given numbered memories of a Korean city resident, write 1 to 3 concise 1st-order reflections in Korean with evidence ids and a theme from [social, work_economy, housing_place, wellbeing, civic_trust]. Use commas, never dashes. JSON {"insights":[{"text":"","theme":"social","evidence":[ids]}]}',
    },
    {
      role: 'user',
      content: `${name}\n` + recent.map(m => `${m.id}. [${m.kind}] ${m.text}`).join('\n'),
    },
  ];

  const check = j =>
    Boolean(
      j &&
        typeof j === 'object' &&
        Array.isArray(j.insights) &&
        j.insights.length > 0 &&
        j.insights.every(x => x && typeof x === 'object' && typeof x.text === 'string' && scrubText(x.text).length > 0),
    );

  let out = null;
  if (brain && typeof brain.ask === 'function') {
    try {
      out = await brain.ask('reflect_l1', askKey, messages, fb, check);
    } catch {
      out = fb();
    }
  } else {
    out = fb();
  }

  const created = [];
  const ingestInsights = list => {
    for (const item of list.slice(0, 3)) {
      const text = scrubText(item?.text, 200);
      if (!text) continue;

      let evidenceIds = uniqueInts(item?.evidence).filter(id => byId.has(id));
      const theme = typeof item?.theme === 'string' && THEME_SET.has(item.theme)
        ? item.theme
        : classifyTheme(text, 'reflection', []);

      if (!evidenceIds.length) {
        const themeMatches = byTheme.get(theme) || [];
        const fallbackPool = themeMatches.length ? themeMatches : recent;
        evidenceIds = fallbackPool.slice(-2).map(m => m.id);
      }

      const evidenceKinds = uniqueStrings(evidenceIds.map(id => byId.get(id)?.kind).filter(Boolean)).slice(0, 6);
      const memItem = mem.add(now, text, 'reflection', [], 7, evidenceIds);
      const node = {
        id: `l1:${++tree.l1Seq}`,
        memId: memItem.id,
        level: 1,
        t: now,
        theme,
        text,
        importance: 7,
        evidenceIds,
        evidenceKinds,
        archivedEvidenceCount: 0,
      };
      tree.nodes.push(node);
      tree.l1Count += 1;
      tree.l1SinceL2 += 1;
      created.push(node);
    }
  };

  const rawInsights = Array.isArray(out?.insights) && out.insights.length ? out.insights : fb().insights;
  ingestInsights(rawInsights);
  if (!created.length) {
    ingestInsights(fb().insights);
  }

  const bioCount = mem.items.filter(m => m.kind === 'bio').length;
  const budgets = computeCompactionBudgets(cfg, bioCount);
  capTreeNodes(tree, { ...cfg, maxL2Nodes: budgets.l2Cap });
  return created;
}

function buildL2RuleText(theme, count, psyche, bias) {
  const label = Object.hasOwn(THEME_LABELS_KO, theme) ? THEME_LABELS_KO[theme] : '일상';
  const highLoss = safeFiniteNumber(bias?.lossAversion, 0) >= 0.65;
  const lowTrust = safeFiniteNumber(bias?.trustPrior, 0.5) < 0.45;
  const highTrust = safeFiniteNumber(bias?.trustPrior, 0.5) >= 0.62;

  if (theme === 'social') {
    if (psyche?.lonely) {
      return `최근 ${label} 경험을 돌아보면 혼자 지내는 시간이 길어질수록 가까운 사람과의 대화가 더 소중하게 느껴진다 (${count}건 회고 종합)`;
    }
    return `반복된 ${label} 기억을 통해 꾸준한 만남과 작은 배려가 일상을 버티게 해 준다는 믿음이 자리 잡았다 (${count}건 회고 종합)`;
  }
  if (theme === 'work_economy') {
    if (highLoss) {
      return `${label} 관련 회고가 쌓이면서 무리한 변화보다 생활비와 일자리의 안정이 우선이라는 생각이 단단해졌다 (${count}건 회고 종합)`;
    }
    return `${label} 흐름을 지켜보며 일과 수입의 균형을 꾸준히 관리해야 한다는 신념이 생겼다 (${count}건 회고 종합)`;
  }
  if (theme === 'housing_place') {
    return `${label} 경험을 거듭하며 편하게 머물 수 있는 주거 환경과 동네 분위기가 삶의 만족을 좌우한다고 느끼게 되었다 (${count}건 회고 종합)`;
  }
  if (theme === 'civic_trust') {
    if (lowTrust) {
      return `${label} 소식을 여러 번 접하며 제도와 정책의 실제 체감 효과를 꼼꼼히 따져 보아야 한다는 태도가 굳어졌다 (${count}건 회고 종합)`;
    }
    if (highTrust) {
      return `${label} 변화를 겪으며 공공 서비스와 지역 협력이 일상의 안전망이 된다는 신뢰가 커졌다 (${count}건 회고 종합)`;
    }
    return `${label} 이슈를 꾸준히 지켜보며 도시 정책이 일상에 미치는 영향을 현실적으로 바라보게 되었다 (${count}건 회고 종합)`;
  }
  if (psyche?.stress) {
    return `${label} 회고가 쌓이면서 피로가 커질수록 스스로 속도를 조절하고 휴식을 챙겨야 한다는 원칙이 분명해졌다 (${count}건 회고 종합)`;
  }
  return `${label} 경험을 종합해 보니 작은 일상 리듬을 지키는 일이 마음의 안정을 지켜 준다는 믿음이 생겼다 (${count}건 회고 종합)`;
}

export async function synthesizeL2Beliefs(mind, now, brain, opts = {}) {
  const cfg = resolveOpts(opts);
  const tree = ensureTree(mind);
  const mem = mind.mem;
  const l1Nodes = tree.nodes.filter(n => n.level === 1);
  if (l1Nodes.length < 2) return [];

  const byNodeId = new Map(l1Nodes.map(n => [n.id, n]));
  const byMemId = new Map(l1Nodes.filter(n => n.memId >= 0).map(n => [n.memId, n]));
  const byTheme = new Map(REFLECTION_THEMES.map(th => [th, []]));
  for (const n of l1Nodes) {
    const th = THEME_SET.has(n.theme) ? n.theme : 'wellbeing';
    byTheme.get(th).push(n);
  }

  const rankedThemes = [...byTheme.entries()]
    .filter(([, arr]) => arr.length > 0)
    .sort((a, b) => {
      if (b[1].length !== a[1].length) return b[1].length - a[1].length;
      const tB = b[1][b[1].length - 1].t;
      const tA = a[1][a[1].length - 1].t;
      if (tB !== tA) return tB - tA;
      return REFLECTION_THEMES.indexOf(a[0]) - REFLECTION_THEMES.indexOf(b[0]);
    });

  const psyche = mind.psyche || null;
  const bias = mind.grounding?.biasProfile || null;

  const fb = () => {
    const beliefs = [];
    for (const [th, arr] of rankedThemes) {
      if (beliefs.length >= 2) break;
      const pickNodes = arr.length >= 2 ? arr.slice(-4) : l1Nodes.slice(-2);
      const text = scrubText(buildL2RuleText(th, pickNodes.length, psyche, bias), 200);
      beliefs.push({
        theme: th,
        text,
        importance: pickNodes.length >= 3 ? 9 : 8,
        evidenceNodeIds: pickNodes.map(n => n.id),
      });
      if (rankedThemes.length === 1 || (beliefs.length === 1 && rankedThemes[1][1].length < 2)) {
        break;
      }
    }
    return { beliefs: beliefs.slice(0, 2) };
  };

  const name = mind.p?.name || '';
  const latestL1 = l1Nodes[l1Nodes.length - 1];
  const askKey = `${tree.owner}:l2:${tree.l2Seq + 1}:${latestL1.id}:${l1Nodes.length}`;
  const messages = [
    {
      role: 'system',
      content:
        'Given 1st-order reflections of a Korean city resident, synthesize 1 to 2 enduring 2nd-order life-theme beliefs in Korean citing valid reflection ids (like "l1:1") and a theme from [social, work_economy, housing_place, wellbeing, civic_trust]. Use commas, never dashes. JSON {"beliefs":[{"text":"","theme":"social","evidenceNodeIds":["l1:1","l1:2"]}]}',
    },
    {
      role: 'user',
      content: `${name}\n` + l1Nodes.slice(-12).map(n => `${n.id} [${n.theme}]: ${n.text}`).join('\n'),
    },
  ];

  const check = j =>
    Boolean(
      j &&
        typeof j === 'object' &&
        Array.isArray(j.beliefs) &&
        j.beliefs.length > 0 &&
        j.beliefs.every(x => x && typeof x === 'object' && typeof x.text === 'string' && scrubText(x.text).length > 0),
    );

  let out = null;
  if (brain && typeof brain.ask === 'function') {
    try {
      out = await brain.ask('reflect_l2', askKey, messages, fb, check);
    } catch {
      out = fb();
    }
  } else {
    out = fb();
  }

  const created = [];
  const ingestBeliefs = list => {
    for (const item of list.slice(0, 2)) {
      const text = scrubText(item?.text, 200);
      if (!text) continue;

      const theme = typeof item?.theme === 'string' && THEME_SET.has(item.theme)
        ? item.theme
        : classifyTheme(text, 'reflection_l2', []);
      const matchedNodes = [];
      const seenNodeIds = new Set();

      const rawRefs = [
        ...(Array.isArray(item?.evidenceNodeIds) ? item.evidenceNodeIds : []),
        ...(Array.isArray(item?.evidence) ? item.evidence : []),
      ];
      for (const ref of rawRefs) {
        let node = null;
        if (typeof ref === 'string' && byNodeId.has(ref.trim())) {
          node = byNodeId.get(ref.trim());
        } else if (Number.isInteger(ref) && byMemId.has(ref)) {
          node = byMemId.get(ref);
        }
        if (node && !seenNodeIds.has(node.id)) {
          seenNodeIds.add(node.id);
          matchedNodes.push(node);
        }
      }

      if (!matchedNodes.length) {
        const themeNodes = byTheme.get(theme) || [];
        const fallbackNodes = themeNodes.length >= 2 ? themeNodes.slice(-3) : l1Nodes.slice(-2);
        for (const node of fallbackNodes) {
          if (!seenNodeIds.has(node.id)) {
            seenNodeIds.add(node.id);
            matchedNodes.push(node);
          }
        }
      }

      const evidenceNodeIds = matchedNodes.map(n => n.id);
      const evidenceIds = uniqueInts(matchedNodes.map(n => n.memId));
      const importance = item?.importance === 8 ? 8 : 9;

      const memItem = mem.add(now, text, 'reflection_l2', [], importance, evidenceIds);
      const node = {
        id: `l2:${++tree.l2Seq}`,
        memId: memItem.id,
        level: 2,
        t: now,
        theme,
        text,
        importance,
        evidenceIds,
        evidenceNodeIds,
        evidenceKinds: ['reflection'],
        archivedEvidenceCount: 0,
      };
      tree.nodes.push(node);
      tree.l2Count += 1;
      created.push(node);
    }
  };

  const rawBeliefs = Array.isArray(out?.beliefs) && out.beliefs.length ? out.beliefs : fb().beliefs;
  ingestBeliefs(rawBeliefs);
  if (!created.length) {
    ingestBeliefs(fb().beliefs);
  }

  tree.l1SinceL2 = 0;
  const bioCount = mem.items.filter(m => m.kind === 'bio').length;
  const budgets = computeCompactionBudgets(cfg, bioCount);
  capTreeNodes(tree, { ...cfg, maxL2Nodes: budgets.l2Cap });
  return created;
}

export function compactMemoryStream(mind, now, opts = {}) {
  const cfg = resolveOpts(opts);
  const tree = ensureTree(mind);
  const mem = mind.mem;
  const items = mem.items;
  const bioAnchors = items
    .filter(m => m.kind === 'bio')
    .sort((a, b) => b.importance - a.importance || a.id - b.id);
  const budgets = computeCompactionBudgets(cfg, bioAnchors.length);

  if (items.length <= cfg.maxMemories) {
    capTreeNodes(tree, { ...cfg, maxL2Nodes: budgets.l2Cap });
    reconcileArchivedEvidence(tree, new Set(items.map(m => m.id)));
    return {
      compacted: false,
      evicted: 0,
      remaining: items.length,
    };
  }

  const kept = [];
  const keptIdSet = new Set();

  const tryKeep = (candidates, limit, ceiling = cfg.maxMemories) => {
    let added = 0;
    for (const m of candidates) {
      if (kept.length >= ceiling || kept.length >= cfg.maxMemories || added >= limit) break;
      if (keptIdSet.has(m.id)) continue;
      keptIdSet.add(m.id);
      kept.push(m);
      added++;
    }
  };

  // Tier 1 (strictly bounded by tier1Cap = maxMemories - minWorkingL0 so L0/chat never starve)
  // Tier 1.1: Biographical anchors (protected first up to bioCap)
  tryKeep(bioAnchors, budgets.bioCap, budgets.tier1Cap);

  // Tier 1.2: 2nd-order life-theme beliefs (strictly capped by budgets.l2Cap <= cfg.maxL2Nodes)
  const l2Items = items
    .filter(m => m.kind === 'reflection_l2')
    .sort((a, b) => b.importance - a.importance || b.t - a.t || b.id - a.id);
  tryKeep(l2Items, budgets.l2Cap, budgets.tier1Cap);

  // Tier 1.3: 1st-order reflections (capped by budgets.l1Cap inside remaining Tier 1 budget)
  const l1Items = items
    .filter(m => m.kind === 'reflection')
    .sort((a, b) => b.importance - a.importance || b.t - a.t || b.id - a.id);
  tryKeep(l1Items, budgets.l1Cap, budgets.tier1Cap);

  // Tier 1.4: High-importance L0 memories ONLY (never re-admitting pruned reflection_l2 / reflection)
  const tier1Rem = Math.max(0, budgets.tier1Cap - kept.length);
  if (tier1Rem > 0) {
    const highImp = items
      .filter(m => !keptIdSet.has(m.id) && isL0Kind(m.kind) && m.kind !== 'bio' && m.importance >= cfg.protectedImportance)
      .sort((a, b) => b.importance - a.importance || b.t - a.t || b.id - a.id);
    tryKeep(highImp, tier1Rem, budgets.tier1Cap);
  }

  // Tier 2: Working L0 window (guaranteed recent L0 + scored L0 observations, never re-admitting pruned L1/L2)
  const remainingBudget = cfg.maxMemories - kept.length;
  if (remainingBudget > 0) {
    const l0Pool = items.filter(m => !keptIdSet.has(m.id) && isL0Kind(m.kind));

    // Guarantee freshest L0 observations and chat turns survive even when older L1-cited memories exist.
    const recentGuaranteed = Math.min(remainingBudget, Math.max(2, Math.ceil(budgets.minWorkingL0 / 2)));
    const newestL0 = l0Pool
      .slice()
      .sort((a, b) => b.t - a.t || b.id - a.id);
    tryKeep(newestL0, recentGuaranteed, cfg.maxMemories);

    const scoredBudget = cfg.maxMemories - kept.length;
    if (scoredBudget > 0) {
      const citedByL1 = new Set();
      for (const n of tree.nodes) {
        if (n.level === 1 && Array.isArray(n.evidenceIds)) {
          for (const eid of n.evidenceIds) citedByL1.add(eid);
        }
      }
      const decay = Number.isFinite(mem.decay) ? mem.decay : 0.995;
      const nowNum = safeFiniteNumber(now, 0);
      const routine = l0Pool
        .filter(m => !keptIdSet.has(m.id))
        .map(m => {
          const dt = Math.max(0, nowNum - safeFiniteNumber(m.last ?? m.t, 0));
          const recency = decay ** dt;
          const impScore = safeFiniteNumber(m.importance, 0) / 10;
          const citeBonus = citedByL1.has(m.id) ? 0.35 : 0;
          return { m, score: recency + impScore + citeBonus };
        })
        .sort((a, b) => b.score - a.score || b.m.t - a.m.t || b.m.id - a.m.id);

      for (const entry of routine.slice(0, scoredBudget)) {
        keptIdSet.add(entry.m.id);
        kept.push(entry.m);
      }
    }
  }

  const evictedIds = new Set();
  for (const m of items) {
    if (!keptIdSet.has(m.id)) evictedIds.add(m.id);
  }

  // Keep MemoryStream.items chronologically sorted by monotonic id asc.
  kept.sort((a, b) => a.id - b.id);
  mem.items = kept;

  tree.compactions += 1;
  tree.evictedTotal += evictedIds.size;
  tree.lastCompactT = safeFiniteNumber(now, 0);

  capTreeNodes(tree, { ...cfg, maxL2Nodes: budgets.l2Cap });
  reconcileArchivedEvidence(tree, keptIdSet);

  return {
    compacted: true,
    evicted: evictedIds.size,
    remaining: mem.items.length,
  };
}

export async function stepReflectionTree(mind, now, brain, opts = {}) {
  const cfg = resolveOpts(opts);
  const tree = ensureTree(mind);
  let reflectedL1 = 0;
  let reflectedL2 = 0;

  if (opts.force === true || mind.mem.due()) {
    const l1 = await synthesizeL1Reflections(mind, now, brain, cfg);
    reflectedL1 = l1.length;
  }

  const liveL1Count = tree.nodes.filter(n => n.level === 1).length;
  if ((opts.forceL2 === true && liveL1Count >= 2) || (tree.l1SinceL2 >= cfg.l2Threshold && liveL1Count >= 2)) {
    const l2 = await synthesizeL2Beliefs(mind, now, brain, cfg);
    reflectedL2 = l2.length;
  }

  let compacted = false;
  let evicted = 0;
  if (opts.compact !== false && mind.mem.items.length > cfg.maxMemories) {
    const cRes = compactMemoryStream(mind, now, cfg);
    compacted = cRes.compacted;
    evicted = cRes.evicted;
  } else {
    const bioCount = mind.mem.items.filter(m => m.kind === 'bio').length;
    const budgets = computeCompactionBudgets(cfg, bioCount);
    capTreeNodes(tree, { ...cfg, maxL2Nodes: budgets.l2Cap });
    reconcileArchivedEvidence(tree, new Set(mind.mem.items.map(m => m.id)));
  }

  return {
    reflectedL1,
    reflectedL2,
    compacted,
    evicted,
    l1Count: tree.nodes.filter(n => n.level === 1).length,
    l2Count: tree.nodes.filter(n => n.level === 2).length,
    memoriesCount: mind.mem.items.length,
  };
}

export function beliefContextSummary(tree, maxItems = 2) {
  if (!tree || !Array.isArray(tree.nodes)) return '';
  const limit = finiteInt(maxItems, 2, 1);
  const l2 = tree.nodes
    .filter(n => n.level === 2 && typeof n.text === 'string' && n.text.trim())
    .sort((a, b) => b.importance - a.importance || b.t - a.t || b.memId - a.memId)
    .slice(0, limit);
  if (!l2.length) return '';
  return scrubText(l2.map(n => n.text).join(', '), 110);
}

export function inspectReflectionTree(mind, opts = {}) {
  const cfg = resolveOpts(opts);
  const tree = ensureTree(mind);
  const items = mind.mem?.items || [];
  const liveMemIds = new Set(items.map(m => m.id));
  const liveNodeIds = new Set(tree.nodes.map(n => n.id));

  const l0Count = items.filter(m => isL0Kind(m.kind)).length;
  const l1 = tree.nodes
    .filter(n => n.level === 1)
    .map(n => ({
      id: n.id,
      memId: n.memId,
      level: 1,
      t: n.t,
      theme: n.theme,
      text: n.text,
      importance: n.importance,
      evidenceIds: [...n.evidenceIds],
      evidenceKinds: [...n.evidenceKinds],
      archivedEvidenceCount: n.archivedEvidenceCount,
    }));
  const l2 = tree.nodes
    .filter(n => n.level === 2)
    .map(n => ({
      id: n.id,
      memId: n.memId,
      level: 2,
      t: n.t,
      theme: n.theme,
      text: n.text,
      importance: n.importance,
      evidenceIds: [...n.evidenceIds],
      evidenceNodeIds: [...(n.evidenceNodeIds || [])],
      evidenceKinds: [...n.evidenceKinds],
      archivedEvidenceCount: n.archivedEvidenceCount,
    }));

  const edges = [];
  for (const n of l1) {
    for (const eid of n.evidenceIds) {
      edges.push({
        from: `l0:${eid}`,
        to: n.id,
        fromLevel: 0,
        toLevel: 1,
        live: liveMemIds.has(eid),
      });
    }
  }
  for (const n of l2) {
    for (const nid of n.evidenceNodeIds) {
      edges.push({
        from: nid,
        to: n.id,
        fromLevel: 1,
        toLevel: 2,
        live: liveNodeIds.has(nid),
      });
    }
  }

  const themes = Object.fromEntries(REFLECTION_THEMES.map(th => [th, 0]));
  for (const n of tree.nodes) {
    if (Object.hasOwn(themes, n.theme)) {
      themes[n.theme] += 1;
    }
  }

  const bioAnchorsRetained = items.filter(m => m.kind === 'bio').length;
  const protectedRetained = items.filter(
    m => m.kind === 'bio' || m.kind === 'reflection_l2' || m.kind === 'reflection' || m.importance >= cfg.protectedImportance,
  ).length;

  return {
    owner: scrubOwner(tree.owner),
    levels: {
      l0Count,
      l1Count: l1.length,
      l2Count: l2.length,
    },
    l1,
    l2,
    edges,
    themes,
    compaction: {
      compactions: tree.compactions,
      evictedTotal: tree.evictedTotal,
      maxMemories: cfg.maxMemories,
      currentMemories: items.length,
      bioAnchorsRetained,
      protectedRetained,
    },
    estimated: true,
    disclaimer: 'Model estimate of citizen memory reflections and beliefs, not measured human psychology.',
  };
}
