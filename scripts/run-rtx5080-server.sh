#!/usr/bin/env bash
set -euo pipefail

# One-command RTX 5080 workstation launcher for KO-OP Background Simulation Stack:
# Supervises research/seoulsim/macro-service.mjs (:8788),
# research/seoulsim/society/mind-service.mjs (:8787),
# and research/nationsim/backbone.py (:8765).

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

NSIM_PROFILE="${NSIM_PROFILE:-rtx5080-balanced}"
SHARED_WORLD=0
for arg in "$@"; do
  if [[ "$arg" == --shared-world ]]; then SHARED_WORLD=1; fi
done
if [[ "$SHARED_WORLD" == 1 ]]; then
  # A private clock, inbox, minds and macro checkpoint must stay together.
  NSIM_HOST="${NSIM_HOST:-127.0.0.1}"
  NSIM_STATE_DIR="${NSIM_STATE_DIR:-.cache/nationsim-shared}"
  for arg in "$@"; do
    if [[ "$arg" == --state-dir* ]]; then
      echo "Use NSIM_STATE_DIR to set the directory for all three services." >&2
      exit 2
    fi
  done
  umask 077
else
  NSIM_HOST="${NSIM_HOST:-0.0.0.0}"
fi
NSIM_PORT="${NSIM_PORT:-8765}"
MINDS_PORT="${MINDS_PORT:-8787}"
MACRO_PORT="${MACRO_PORT:-8788}"
NSIM_STATE_DIR="${NSIM_STATE_DIR:-.cache/nationsim-state}"
NSIM_TOKEN="${NSIM_TOKEN:-}"
ENABLE_MINDS="${ENABLE_MINDS:-1}"
ENABLE_MACRO="${ENABLE_MACRO:-1}"
LLM_ENDPOINT="${LLM_ENDPOINT:-}"
LLM_MODEL="${LLM_MODEL:-}"
PYTHON_BIN="${PYTHON_BIN:-python3}"
NODE_BIN="${NODE_BIN:-node}"

MACRO_PID=""
MINDS_PID=""
BACKBONE_PID=""

cleanup() {
  local rc=$?
  trap - INT TERM EXIT
  if [[ -n "$BACKBONE_PID" ]] && kill -0 "$BACKBONE_PID" 2>/dev/null; then
    kill -TERM "$BACKBONE_PID" 2>/dev/null || true
    wait "$BACKBONE_PID" 2>/dev/null || true
  fi
  if [[ -n "$MINDS_PID" ]] && kill -0 "$MINDS_PID" 2>/dev/null; then
    kill -TERM "$MINDS_PID" 2>/dev/null || true
    wait "$MINDS_PID" 2>/dev/null || true
  fi
  if [[ -n "$MACRO_PID" ]] && kill -0 "$MACRO_PID" 2>/dev/null; then
    kill -TERM "$MACRO_PID" 2>/dev/null || true
    wait "$MACRO_PID" 2>/dev/null || true
  fi
  exit "$rc"
}
trap cleanup INT TERM EXIT

mkdir -p "$NSIM_STATE_DIR"
if [[ "$SHARED_WORLD" == 1 ]]; then
  # Take the lock before *either* Node process can write a checkpoint.
  # The descriptor belongs to this launcher and its children. A normal
  # server must not adopt a world left between first boot and SQL setup.
  if [[ ! -e "$NSIM_STATE_DIR/community.sqlite3" && ! -e "$NSIM_STATE_DIR/.shared-launch" &&
        ( -e "$NSIM_STATE_DIR/backbone-state.json" || -e "$NSIM_STATE_DIR/minds-cold.jsonl" || -e "$NSIM_STATE_DIR/macro-state.json" ) ]]; then
    echo "Choose a new NSIM_STATE_DIR for a shared world." >&2
    exit 2
  fi
  exec 9>>"$NSIM_STATE_DIR/.shared-launch"
  if ! flock -n 9; then
    echo "Cannot lock NSIM_STATE_DIR for this shared world." >&2
    exit 2
  fi
  if [[ "$ENABLE_MINDS" != 0 || "$ENABLE_MACRO" != 0 ]]; then
    command -v "$NODE_BIN" >/dev/null || { echo "Cannot start shared services without Node." >&2; exit 2; }
  fi
  # A pre-existing server might answer a readiness probe for another world.
  "$PYTHON_BIN" - "$NSIM_HOST" "$NSIM_PORT" "$ENABLE_MINDS" "$MINDS_PORT" "$ENABLE_MACRO" "$MACRO_PORT" <<'PY'
import socket, sys
host, port, minds, mind_port, macro, macro_port = sys.argv[1:]
endpoints = [(host, port)]
if minds != "0":
    endpoints.append(("127.0.0.1", mind_port))
if macro != "0":
    endpoints.append(("127.0.0.1", macro_port))
listeners = []
for address, port in endpoints:
    try:
        family, kind, _, _, addr = socket.getaddrinfo(address, int(port), type=socket.SOCK_STREAM)[0]
        s = socket.socket(family, kind)
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        s.bind(addr)
        s.listen()
        listeners.append(s)
    except (OSError, ValueError, OverflowError) as exc:
        sys.exit(f"Cannot serve shared world on {address}:{port}: {exc}")
PY
elif [[ -e "$NSIM_STATE_DIR/community.sqlite3" || -e "$NSIM_STATE_DIR/.shared-launch" ]]; then
  echo "This directory belongs to a shared world. Start it with --shared-world." >&2
  exit 2
fi

# 1. GPU detection
EXTRA_BACKBONE_ARGS=()
if command -v nvidia-smi >/dev/null 2>&1; then
  GPU_LINE="$(nvidia-smi --query-gpu=name,memory.total,driver_version,compute_cap --format=csv,noheader 2>/dev/null | head -n 1 || true)"
  if [[ -n "$GPU_LINE" ]]; then
    echo "[rtx5080] GPU detected: $GPU_LINE"
  else
    echo "[rtx5080] nvidia-smi returned no GPU; enabling CPU fallback"
    EXTRA_BACKBONE_ARGS+=(--allow-cpu-fallback)
  fi
else
  echo "[rtx5080] nvidia-smi not found; enabling CPU fallback"
  EXTRA_BACKBONE_ARGS+=(--allow-cpu-fallback)
fi

# 2. Local OpenAI-compatible LLM auto-detection (vLLM/SGLang :8000, Ollama :11434)
probe_llm_models() {
  local base="$1"
  local url="${base%/}/models"
  local body=""
  if command -v curl >/dev/null 2>&1; then
    body="$(curl -fsS --max-time 1 "$url" 2>/dev/null || true)"
  else
    body="$("$PYTHON_BIN" -c 'import sys,urllib.request; print(urllib.request.urlopen(sys.argv[1], timeout=1).read().decode())' "$url" 2>/dev/null || true)"
  fi
  if [[ -z "$body" ]]; then
    return 1
  fi
  "$PYTHON_BIN" -c '
import json, sys
try:
    d = json.loads(sys.stdin.read())
    items = d.get("data") or d.get("models") or []
    if items and isinstance(items[0], dict):
        print(items[0].get("id") or items[0].get("name") or "")
except Exception:
    pass
' <<< "$body"
}

if [[ -z "$LLM_ENDPOINT" && "$SHARED_WORLD" == 0 ]]; then
  for cand in "http://127.0.0.1:8000/v1" "http://127.0.0.1:11434/v1"; do
    detected_model="$(probe_llm_models "$cand" || true)"
    if [[ -n "$detected_model" ]]; then
      LLM_ENDPOINT="$cand"
      if [[ -z "$LLM_MODEL" ]]; then
        LLM_MODEL="$detected_model"
      fi
      echo "[rtx5080] Local LLM detected at $LLM_ENDPOINT (model: $LLM_MODEL)"
      break
    fi
  done
elif [[ -n "$LLM_ENDPOINT" && -z "$LLM_MODEL" ]]; then
  detected_model="$(probe_llm_models "$LLM_ENDPOINT" || true)"
  if [[ -n "$detected_model" ]]; then
    LLM_MODEL="$detected_model"
  else
    LLM_MODEL="local-model"
  fi
fi

# 3. Start macro-service.mjs (Seoul 25-gu + Korea 17-sido/228-sigungu macro engine, enabled by default)
MACRO_URL=""
if [[ "$ENABLE_MACRO" != "0" ]] && command -v "$NODE_BIN" >/dev/null 2>&1; then
  MACRO_ARGS=(
    "research/seoulsim/macro-service.mjs"
    "--host" "127.0.0.1"
    "--port" "$MACRO_PORT"
    "--state-dir" "$NSIM_STATE_DIR"
    "--checkpoint-every" "60"
  )
  if [[ "$SHARED_WORLD" == 1 ]]; then MACRO_ARGS+=("--served-only"); fi
  echo "[rtx5080] Starting macro-service on :$MACRO_PORT (state=$NSIM_STATE_DIR)"
  if [[ -n "$NSIM_TOKEN" ]]; then
    NSIM_TOKEN="$NSIM_TOKEN" "$NODE_BIN" "${MACRO_ARGS[@]}" &
  else
    "$NODE_BIN" "${MACRO_ARGS[@]}" &
  fi
  MACRO_PID=$!

  MACRO_READY=0
  for _ in $(seq 1 40); do
    if ! kill -0 "$MACRO_PID" 2>/dev/null; then
      echo "[rtx5080] warning: macro-service exited early" >&2
      break
    fi
    if "$PYTHON_BIN" -c 'import sys,urllib.request; urllib.request.urlopen(sys.argv[1], timeout=1).read()' "http://127.0.0.1:${MACRO_PORT}/healthz" >/dev/null 2>&1; then
      MACRO_READY=1
      break
    fi
    sleep 0.25
  done

  if [[ "$SHARED_WORLD" == 1 ]] && { [[ "$MACRO_READY" != 1 ]] || ! kill -0 "$MACRO_PID" 2>/dev/null; }; then
    echo "Shared macro-service failed to start. Check its port and checkpoint." >&2
    exit 2
  fi
  if [[ "$MACRO_READY" == "1" ]]; then
    MACRO_URL="http://127.0.0.1:${MACRO_PORT}"
    echo "[rtx5080] macro-service ready at $MACRO_URL"
  else
    echo "[rtx5080] warning: macro-service did not become ready within 10s; continuing without --macro" >&2
  fi
fi

# 4. Start mind-service.mjs (citizen psyche, social encounters, memories & chat, enabled by default)
MINDS_URL=""
if [[ "$ENABLE_MINDS" != "0" ]] && command -v "$NODE_BIN" >/dev/null 2>&1; then
  MINDS_ARGS=(
    "research/seoulsim/society/mind-service.mjs"
    "--port" "$MINDS_PORT"
    "--state-file" "${NSIM_STATE_DIR}/minds-cold.jsonl"
    "--checkpoint-every" "60"
  )
  if [[ "$SHARED_WORLD" == 1 ]]; then MINDS_ARGS+=("--host" "127.0.0.1" "--served-only"); fi
  if [[ -n "$LLM_ENDPOINT" ]]; then
    MINDS_ARGS+=("--brain" "llm" "--endpoint" "$LLM_ENDPOINT" "--model" "${LLM_MODEL:-local-model}")
    echo "[rtx5080] Starting mind-service on :$MINDS_PORT with LLM brain ($LLM_ENDPOINT, ${LLM_MODEL:-local-model})"
  else
    MINDS_ARGS+=("--brain" "rule")
    echo "[rtx5080] Starting mind-service on :$MINDS_PORT with deterministic rule brain"
  fi

  "$NODE_BIN" "${MINDS_ARGS[@]}" &
  MINDS_PID=$!

  MINDS_READY=0
  for _ in $(seq 1 40); do
    if ! kill -0 "$MINDS_PID" 2>/dev/null; then
      echo "[rtx5080] warning: mind-service exited early" >&2
      break
    fi
    if "$PYTHON_BIN" -c 'import sys,urllib.request; urllib.request.urlopen(sys.argv[1], timeout=1).read()' "http://127.0.0.1:${MINDS_PORT}/stats" >/dev/null 2>&1; then
      MINDS_READY=1
      break
    fi
    sleep 0.25
  done

  if [[ "$SHARED_WORLD" == 1 ]] && { [[ "$MINDS_READY" != 1 ]] || ! kill -0 "$MINDS_PID" 2>/dev/null; }; then
    echo "Shared mind-service failed to start. Check its port and checkpoint." >&2
    exit 2
  fi
  if [[ "$MINDS_READY" == "1" ]]; then
    MINDS_URL="http://127.0.0.1:${MINDS_PORT}"
    echo "[rtx5080] mind-service ready at $MINDS_URL"
  else
    echo "[rtx5080] warning: mind-service did not become ready within 10s; continuing without --minds" >&2
  fi
fi

# 5. Launch unified RTX 5080 NationSim backbone
BACKBONE_ARGS=(
  "research/nationsim/backbone.py"
  "--profile" "$NSIM_PROFILE"
  "--host" "$NSIM_HOST"
  "--port" "$NSIM_PORT"
  "--state-dir" "$NSIM_STATE_DIR"
)
if [[ -n "$MINDS_URL" ]]; then
  BACKBONE_ARGS+=("--minds" "$MINDS_URL")
fi
if [[ -n "$MACRO_URL" ]]; then
  BACKBONE_ARGS+=("--macro" "$MACRO_URL")
fi
if [[ -n "$NSIM_TOKEN" ]]; then
  export NSIM_TOKEN
fi
if [[ ${#EXTRA_BACKBONE_ARGS[@]} -gt 0 ]]; then
  BACKBONE_ARGS+=("${EXTRA_BACKBONE_ARGS[@]}")
fi

echo "[rtx5080] Launching NationSim backbone (profile=$NSIM_PROFILE, port=$NSIM_PORT)"
"$PYTHON_BIN" "${BACKBONE_ARGS[@]}" "$@" &
BACKBONE_PID=$!
wait "$BACKBONE_PID"
