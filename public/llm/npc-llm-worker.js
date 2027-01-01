// 브라우저 내장 NPC 대화 모델 워커 (선택 기능, 기본 꺼짐).
// 게임 번들에 포함되지 않고, 사용자가 설정에서 "브라우저 내장 AI"를 고를 때만 불러온다.
// transformers.js(Apache-2.0)를 CDN에서 받고, 모델 가중치는 Hugging Face에서 받아 브라우저 Cache API에 저장한다.
const TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/+esm';
let gen = null, cur = '', busy = Promise.resolve();

const clean = s => String(s || '').replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').replace(/[\u2013\u2014\u00B7]/g, ',').replace(/\s+/g, ' ').trim();

async function load(model) {
  if (gen && cur === model) return;
  if (gen) { try { await gen.dispose?.(); } catch {} gen = null; }
  const { pipeline, env } = await import(TJS);
  env.allowLocalModels = false;
  const ad = await navigator.gpu?.requestAdapter?.();
  if (!ad) throw Error('webgpu');
  const files = new Map();
  gen = await pipeline('text-generation', model, {
    device: 'webgpu',
    dtype: ad.features?.has('shader-f16') ? 'q4f16' : 'q4',
    progress_callback: p => {
      if (p.status !== 'progress' || !p.total) return;
      files.set(p.file, [p.loaded, p.total]);
      let a = 0, b = 0; for (const [l, t] of files.values()) { a += l; b += t; }
      postMessage({ t: 'p', a, b });
    },
  });
  cur = model;
}

async function chat({ messages, max_tokens = 140, temperature = .6 } = {}) {
  if (!gen) throw Error('not_loaded');
  const maxNew = Number.isFinite(max_tokens) ? Math.max(16, Math.min(200, Math.floor(max_tokens))) : 140;
  const temp = Number.isFinite(temperature) ? Math.max(.1, Math.min(1.5, temperature)) : .6;
  const out = await gen(messages, {
    max_new_tokens: maxNew, do_sample: true, temperature: temp, top_p: .9,
    repetition_penalty: 1.1, tokenizer_encode_kwargs: { enable_thinking: false },
  });
  const g = out?.[0]?.generated_text;
  return clean(Array.isArray(g) ? g.at(-1)?.content : g);
}

onmessage = ({ data: m }) => {
  busy = busy.then(async () => {
    try {
      if (m.t === 'load') { await load(m.model); postMessage({ id: m.id, ok: 1 }); }
      else postMessage({ id: m.id, ok: 1, text: await chat(m.body) });
    } catch (e) { postMessage({ id: m.id, ok: 0, err: String(e?.message || e) }); }
  });
};
