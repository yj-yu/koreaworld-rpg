#!/usr/bin/env python3
"""Example agent as an external program (standard library only).

The kit starts this program and talks to it with one JSON object per line:
  kit -> agent: {"v": 1, "id": 7, "type": "ask", "kind": "survey", "key": "...", "messages": [...], "fallback": {...}}
  agent -> kit: {"id": 7, "out": {...}}   or   {"id": 7, "out": null} to keep the rule answer
Message types: hello (once at start), ask (AI society tier), decide (daily life tier).
Replace answer() with a call to your own model.

  node research/kit/bench.mjs --agent "cmd:python3 research/kit/examples/python_agent.py" --out out/kit/python-example
"""
import json
import sys


def answer(req):
    if req["type"] == "hello":
        return {"name": "example-python"}
    if req["type"] == "ask":
        kind, fb = req["kind"], req["fallback"]
        if kind == "survey":
            # lean one step toward agreement, keep the scale 1 to 5
            return {"answer": min(5, fb["answer"] + 1)}
        return None  # rule answer for everything else
    if req["type"] == "decide":
        return None
    return None


for line in sys.stdin:
    line = line.strip()
    if not line:
        continue
    req = json.loads(line)
    sys.stdout.write(json.dumps({"id": req["id"], "out": answer(req)}, ensure_ascii=False) + "\n")
    sys.stdout.flush()
