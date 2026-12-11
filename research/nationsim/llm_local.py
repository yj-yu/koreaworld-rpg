"""Local LLM backend for LLMArchetypeBrain (transformers, a model already in the Hugging Face cache).

Default model: Qwen/Qwen2.5-VL-7B-Instruct used text only (the vision tower stays on the CPU and is never run).
No download: HF_HUB_OFFLINE=1 is set before transformers is imported. On the shared GPU the VRAM budget is
min(--max-vram-gb, free VRAM - --headroom-gb); decoder layers that do not fit are kept in host RAM and
streamed by accelerate, so the job never fills the card. Greedy decoding (deterministic), batched prompts.

Generate the example cache (shared machine: always through the guard):
    tools/gpu-run.sh <gpu python> research/nationsim/llm_local.py \
        --out research/nationsim/data/llm_archetypes_example.json

The three example contexts: weekday clear, weekend rain, and a big festival in one region (weekend, Busan).
LocalChatBackend.close() frees the model and the CUDA cache. Tests never import torch or transformers here.
"""
from __future__ import annotations

import argparse
import gc
import json
import os
import sys
import time
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from nationsim.archetypes import (MIN_FACTORS, USED, ArchetypeBrain, Context, LLMArchetypeBrain,  # noqa: E402
                                  archetype_name)

DEFAULT_MODEL = "Qwen/Qwen2.5-VL-7B-Instruct"
EXAMPLE_CONTEXTS = (
    Context(2, "clear"),                                                    # Wednesday, clear
    Context(5, "rain"),                                                     # Saturday, rain
    Context(5, "clear", "festival", "Busan International Fireworks Festival", "Busan"),
)


class LocalChatBackend:
    def __init__(self, model_id: str = DEFAULT_MODEL, max_vram_gb: float = 16.0, headroom_gb: float = 3.0,
                 batch_size: int = 16, max_new_tokens: int = 320, log=print):
        self.model_id, self.max_vram_gb, self.headroom_gb = model_id, max_vram_gb, headroom_gb
        self.batch_size, self.max_new_tokens, self.log = batch_size, max_new_tokens, log
        self.name = model_id.split("/")[-1]
        self.model = self.proc = None
        self.timing = {"load_s": 0.0, "gen_s": 0.0, "prompts": 0, "new_tokens": 0, "batches": 0}
        self.device_map: dict = {}

    def _plan(self, torch, cfg) -> dict:
        free_gb = torch.cuda.mem_get_info()[0] / 2**30
        budget = min(self.max_vram_gb, free_gb - self.headroom_gb)
        if budget < 4.0:
            raise RuntimeError(f"not enough free VRAM: {free_gb:.1f} GB free")
        tc = getattr(cfg, "text_config", cfg)
        n_layers, hid = tc.num_hidden_layers, tc.hidden_size
        kv = hid * tc.num_key_value_heads // tc.num_attention_heads
        layer_gb = 2 * (2 * hid * hid + 2 * hid * kv + 3 * hid * tc.intermediate_size) / 2**30
        head_gb = 2 * hid * tc.vocab_size / 2**30
        act_gb = 1.5  # KV cache and activations for one batch
        fit = int(max(0.0, budget - head_gb - act_gb) // layer_gb)
        on_gpu = min(n_layers, fit)
        dm = {"model.visual": "cpu", "model.language_model.embed_tokens": 0, "model.language_model.norm": 0,
              "model.language_model.rotary_emb": 0, "lm_head": 0}
        if on_gpu < n_layers:
            dm["model.language_model.embed_tokens"] = "cpu"
            on_gpu = min(n_layers, int(max(0.0, budget - head_gb - act_gb) // layer_gb))
        for i in range(n_layers):
            dm[f"model.language_model.layers.{i}"] = 0 if i < on_gpu else "cpu"
        self.log(f"[llm_local] free {free_gb:.1f} GB, budget {budget:.1f} GB, {on_gpu}/{n_layers} layers on GPU")
        self.plan = {"free_gb": round(free_gb, 2), "budget_gb": round(budget, 2), "layers_on_gpu": on_gpu,
                     "layers": n_layers}
        return dm

    def load(self):
        if self.model is not None:
            return
        os.environ.setdefault("HF_HUB_OFFLINE", "1")
        t0 = time.perf_counter()
        import torch
        from transformers import AutoConfig, AutoProcessor
        try:
            from transformers import Qwen2_5_VLForConditionalGeneration as M
        except ImportError:  # other cached text models
            from transformers import AutoModelForCausalLM as M
        cfg = AutoConfig.from_pretrained(self.model_id)
        self.device_map = self._plan(torch, cfg)
        self.proc = AutoProcessor.from_pretrained(self.model_id)
        self.tok = getattr(self.proc, "tokenizer", self.proc)
        self.tok.padding_side = "left"
        kw = dict(dtype=torch.bfloat16, device_map=self.device_map)
        try:  # transformers 5 enables hub kernels by default and fails when the kernels package is missing
            self.model = M.from_pretrained(self.model_id, use_kernels=False, **kw).eval()
        except TypeError:
            self.model = M.from_pretrained(self.model_id, **kw).eval()
        self.torch = torch
        self.timing["load_s"] = round(time.perf_counter() - t0, 2)
        self.log(f"[llm_local] loaded {self.model_id} in {self.timing['load_s']} s, "
                 f"VRAM {torch.cuda.memory_allocated() / 2**30:.1f} GB")

    def complete_many(self, batch: list[list[dict]]) -> list[str | None]:
        try:
            self.load()
        except Exception as e:
            self.log(f"[llm_local] load failed: {type(e).__name__}: {e}")
            raise
        torch = self.torch
        out: list[str | None] = []
        for i in range(0, len(batch), self.batch_size):
            part = batch[i:i + self.batch_size]
            texts = [self.tok.apply_chat_template(m, tokenize=False, add_generation_prompt=True) for m in part]
            enc = self.tok(texts, return_tensors="pt", padding=True).to("cuda")
            t0 = time.perf_counter()
            try:
                with torch.inference_mode():
                    gen = self.model.generate(**enc, max_new_tokens=self.max_new_tokens, do_sample=False,
                                              pad_token_id=self.tok.pad_token_id)
            except Exception as e:  # OOM or anything else: these prompts fall back to rule rows
                self.log(f"[llm_local] batch failed: {type(e).__name__}: {e}")
                out.extend([None] * len(part))
                torch.cuda.empty_cache()
                continue
            dt = time.perf_counter() - t0
            new = gen[:, enc["input_ids"].shape[1]:]
            n_new = int((new != self.tok.pad_token_id).sum())
            self.timing["gen_s"] += dt
            self.timing["prompts"] += len(part)
            self.timing["new_tokens"] += n_new
            self.timing["batches"] += 1
            self.timing["peak_vram_gb"] = round(torch.cuda.max_memory_allocated() / 2**30, 2)
            self.log(f"[llm_local] batch {len(part)} prompts, {enc['input_ids'].shape[1]} prompt tokens, "
                     f"{n_new} new tokens, {dt:.1f} s")
            out.extend(self.tok.batch_decode(new, skip_special_tokens=True))
        return out

    def close(self):
        if self.model is not None:
            del self.model
            self.model = None
            gc.collect()
            self.torch.cuda.empty_cache()


def main(argv=None):
    ap = argparse.ArgumentParser(description="generate the archetype LLM cache with a local model")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--out", default="research/nationsim/data/llm_archetypes_example.json")
    ap.add_argument("--max-vram-gb", type=float, default=16.0)
    ap.add_argument("--headroom-gb", type=float, default=3.0)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--report", default="", help="optional JSON with timings and validation report")
    a = ap.parse_args(argv)
    be = LocalChatBackend(a.model, a.max_vram_gb, a.headroom_gb, a.batch, log=lambda m: print(m, flush=True))
    brain = LLMArchetypeBrain(cache_path=a.out, backend=be)
    rule = ArchetypeBrain()
    summary = {"model": a.model, "contexts": {}}
    try:
        for ctx in EXAMPLE_CONTEXTS:
            t = brain.table(ctx)
            r = rule.table(ctx)
            diff = abs(t[:USED] - r[:USED]).max(axis=0)
            reps = {k: v for k, v in brain.report.items() if k.startswith(ctx.key + "/")}
            summary["contexts"][ctx.key] = {
                "cached_rows": sum(1 for v in reps.values() if v["valid"] >= MIN_FACTORS),
                "fallback_rows": sum(1 for v in reps.values() if v["valid"] < MIN_FACTORS),
                "factors_clamped": sum(len(v["clamped"]) for v in reps.values()),
                "trust_region_clamped": sum(len(v.get("trust_clamped", [])) for v in reps.values()),
                "max_abs_diff_vs_rule": {c: round(float(d), 3) for c, d in zip(
                    ("dep_mean_h", "end_mean_h", "commute_p", "lunch_out_p", "evening_p", "outing_p"),
                    diff[[0, 2, 4, 5, 6, 9]])},
                "sample": {archetype_name(a_): [round(float(v), 3) for v in t[a_]] for a_ in (0, 24)},
            }
    finally:
        be.close()
    summary["timing"] = be.timing
    summary["plan"] = getattr(be, "plan", {})
    if be.timing["prompts"]:
        summary["timing"]["s_per_prompt"] = round(be.timing["gen_s"] / be.timing["prompts"], 3)
    print(json.dumps(summary, indent=1), flush=True)
    if a.report:
        Path(a.report).write_text(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main()
