"""Put many questions at once to an open language model on a computer without a graphics card.

Google publishes the Gemma 4 weights (Apache 2.0) in a storage bucket. This reads them layer by layer straight from there,
runs every question through one layer, throws the layer away and goes on, so that a model of any size needs little memory
and no disk. It answers with the probabilities of the next token; it does not write text one word after another.

Questions that begin alike share their beginning. A ``Pack`` is a tree: a trunk (the plan of an event) and branches (the
questions about it). Every branch sees the trunk and itself, never another branch.

The arithmetic follows the reference implementation (github.com/google-deepmind/gemma, Apache 2.0): float32 activations,
bfloat16 weights. Needs numpy, tensorstore, requests, sentencepiece, gcc and Intel's mkl, on a processor with AVX512-BF16.
"""
from __future__ import annotations

import collections
import concurrent.futures as cf
import ctypes
import functools
import hashlib
import http.server
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

os.environ.setdefault("KMP_BLOCKTIME", "0")                     # idle threads must not keep the cores busy
import numpy as np

BUCKET = "/gemma-data/checkpoints/"
HOST = "https://storage.googleapis.com"
#          layers, every nth is global, window, layers with their own keys, think: write an empty thought first
MODELS = {"e2b": ("gemma4-e2b-it", 35, 5, 512, 15, False), "e4b": ("gemma4-e4b-it", 42, 6, 512, 24, False),
          "26b": ("gemma4-26b-a4b-it", 30, 6, 1024, 30, True), "31b": ("gemma4-31b-it", 60, 6, 1024, 60, True)}
VOCABULARY = 262144
SOFTCAP = 30.0
AHEAD = {"e2b": 3, "e4b": 3, "26b": 1, "31b": 1}               # layers fetched before they are needed
PARTS = 1                                                       # 1: activations in bfloat16. 2: in two pieces, close to float32


@functools.lru_cache(1)
def fast():
    """The loops in openlm.c, compiled once per version of the file."""
    source = Path(__file__).with_name("openlm.c")
    lib = Path(tempfile.gettempdir()) / f"openlm-{hashlib.sha256(source.read_bytes()).hexdigest()[:12]}.so"
    if not lib.exists():
        o, new = f"{lib}.{os.getpid()}.o", f"{lib}.{os.getpid()}"
        root = next(Path(r) / "lib" for r in (sys.prefix, sys.base_prefix, "/usr/local") if (Path(r) / "lib/libmkl_rt.so.3").exists())
        subprocess.run(["gcc", "-Ofast", "-march=native", "-fopenmp", "-fPIC", "-c", source, "-o", o], check=True)
        subprocess.run(["gcc", "-shared", o, "-o", new, f"-L{root}", "-l:libmkl_rt.so.3", "-l:libiomp5.so", f"-Wl,-rpath,{root}", "-lmvec", "-lm"], check=True)
        os.replace(new, lib)
        os.remove(o)
    mkl = ctypes.CDLL("libmkl_rt.so.3", mode=ctypes.RTLD_GLOBAL)
    i, f, p = ctypes.c_int, ctypes.c_float, ctypes.c_void_p
    mkl.cblas_gemm_bf16bf16f32.argtypes, mkl.cblas_gemm_bf16bf16f32.restype = [i, i, i, i, i, i, f, p, i, p, i, f, p, i], None
    c = ctypes.CDLL(str(lib))
    c.gemm = mkl.cblas_gemm_bf16bf16f32
    return c


def call(name, *a):
    """Calls a loop: arrays by address, whole numbers as long, others as float."""
    getattr(fast(), name)(*[ctypes.c_void_p(v.ctypes.data) if isinstance(v, np.ndarray) else ctypes.c_long(int(v)) if isinstance(v, (int, np.integer))
                            else ctypes.c_float(v) if isinstance(v, float) else v for v in a])


def dense(x):
    return np.ascontiguousarray(x, np.float32)


def half(x):
    """float32 to bfloat16, as uint16, rounding half to even."""
    x = dense(x)
    out = np.empty(x.shape, np.uint16)
    call("half", x, out, x.size)
    return out


def parts(x):
    rest = dense(x)
    out = [half(rest)]
    for _ in range(PARTS - 1):
        rest = rest - (out[-1].astype(np.uint32) << 16).view(np.float32)
        out.append(half(rest))
    return out


def times(a, w, transpose=False):
    """a @ w or a @ w.T: a in float32 or already cut into parts, w halved."""
    if not isinstance(a, list):
        a = parts(a)
    n, k = a[0].shape
    m = w.shape[0] if transpose else w.shape[1]
    out = np.empty((n, m), np.float32)
    if n:
        for i, p in enumerate(a):
            fast().gemm(101, 111, 112 if transpose else 111, n, m, k, 1.0, p.ctypes.data, k, w.ctypes.data, w.shape[1],
                        float(i > 0), out.ctypes.data, m)
    return out


def norm(x, scale=1.0):
    x = dense(x)
    flat, out = x.reshape(-1, x.shape[-1]), np.empty(x.shape, np.float32)
    call("norm", flat, np.broadcast_to(np.float32(scale), x.shape[-1:]).copy(), out, *flat.shape)
    return out


def gated(g):
    out = np.empty((len(g), g.shape[1] // 2), np.float32)
    call("gated", g, out, *out.shape)
    return out


@functools.lru_cache(4)
def turns(base, share, size, longest):
    """cos and sin of the rotary position code, for every position."""
    n = int(share * size // 2)
    a = np.zeros((longest, size // 2))
    a[:, :n] = np.arange(longest)[:, None] / base ** (2.0 / size * np.arange(n))
    return np.cos(a).astype(np.float32), np.sin(a).astype(np.float32)


def rope(x, pos, base, share):                                  # x: [tokens, heads, size], changed in place
    c, s = turns(base, share, x.shape[-1], 1024 * (1 + int(pos.max()) // 1024))
    call("rope", x, pos, c, s, *x.shape)
    return x


class Faster(http.server.BaseHTTPRequestHandler):
    """A single long download is slow. This stands between tensorstore and the bucket and fetches a long stretch in pieces."""
    protocol_version = "HTTP/1.1"
    PIECE, LINES = 16 << 20, 32
    pool = cf.ThreadPoolExecutor(LINES)
    web = threading.local()

    @classmethod
    def fetch(cls, path, a, b):
        import requests
        s = getattr(cls.web, "s", None) or requests.Session()
        cls.web.s = s
        for wait in (1, 2, 4, 8, 16, 0):
            try:
                r = s.get(HOST + path, headers={"Range": f"bytes={a}-{b}"} if a is not None else {}, timeout=120)
                if r.status_code < 500 and r.status_code != 429 and (a is None or r.status_code != 206 or len(r.content) == b - a + 1):
                    return r
            except requests.RequestException:
                pass
            time.sleep(wait)
        raise IOError(path)

    def do_GET(self):
        want = self.headers.get("Range")
        if want and re.fullmatch(r"bytes=\d+-\d+", want):
            a, b = map(int, want[6:].split("-"))
            cuts = list(range(a, b + 1, self.PIECE))
            jobs = [self.pool.submit(self.fetch, self.path, c, min(b, c + self.PIECE - 1)) for c in cuts]
            head = jobs[0].result()
            length = b - a + 1 if head.status_code == 206 else len(head.content)
        else:
            head, jobs = self.fetch(self.path, None, None), []
            length = len(head.content)
        self.send_response(head.status_code)
        for k in ("Content-Range", "ETag", "Last-Modified"):
            if k in head.headers:
                self.send_header(k, head.headers[k] if k != "Content-Range" else f"bytes {a}-{b}/{head.headers[k].split('/')[-1]}")
        self.send_header("Content-Length", str(length))
        self.end_headers()
        if head.status_code == 206 and jobs:
            head = None
            for i in range(len(jobs)):                          # let go of every piece once it is passed on
                self.wfile.write(jobs[i].result().content)
                jobs[i] = None
        else:
            self.wfile.write(head.content)

    def log_message(self, *_):
        pass


@functools.lru_cache(1)
def faster():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Faster)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}"


class Weights:
    def __init__(self, name):
        import tensorstore as ts
        self.ts = ts
        self.base = {"driver": "ocdbt", "base": {"driver": "http", "base_url": faster(), "path": f"{BUCKET}{name}/"}}
        self.context = ts.Context({"cache_pool": {"total_bytes_limit": 0}})
        kv = ts.KvStore.open(self.base, context=self.context).result()
        self.names = {k.decode()[:-len("/.zarray")] for k in kv.list().result() if k.endswith(b"/.zarray")}
        self.bytes = 0

    def open(self, name):
        return self.ts.open({"driver": "zarr", "kvstore": {**self.base, "path": name + "/"}}, open=True, read=True, context=self.context)

    def layer(self, i):
        """All arrays of a layer: matrices halved, vectors in float32."""
        head = f"layer_{i}."
        names = sorted(n for n in self.names if n.startswith(head))
        opened = {n: self.open(n) for n in names}
        opened = {n: f.result() for n, f in opened.items()}
        out, some, now = {}, {}, 0

        def finish():
            for n, f in some.items():
                r = f.result()
                out[n] = r.view(np.uint16) if r.ndim > 1 else np.asarray(r)
            some.clear()

        for n, f in sorted(opened.items(), key=lambda k: -np.prod(k[1].shape)):     # at most about a gigabyte on the way at once
            size = int(np.prod(f.shape)) * 4
            self.bytes += size
            if now and now + size > 1 << 30:
                finish()
                now = 0
            some[n[len(head):]] = (self.ts.cast(f, self.ts.bfloat16) if f.rank > 1 else f).read()
            now += size
        finish()
        return out

    def vector(self, name):
        return np.asarray(self.open(name).result().read().result())

    def matrix(self, name):
        f = self.open(name).result()
        self.bytes += int(np.prod(f.shape)) * 4
        return self.ts.cast(f, self.ts.bfloat16).read().result().view(np.uint16)

    def rows(self, name, wanted):
        """Some rows of a large table, read one piece at a time."""
        f = self.open(name).result()
        step = f.chunk_layout.read_chunk.shape[0]
        out = np.empty((len(wanted),) + tuple(f.shape[1:]), np.float32)
        for a in range(0, f.shape[0], step):
            here = np.flatnonzero((wanted >= a) & (wanted < a + step))
            if len(here):
                piece = f[a:a + step].read().result()
                self.bytes += piece.nbytes
                out[here] = piece[wanted[here] - a]
                del piece
        return out


class Pack:
    """A tree of token strings. ``say(tokens, after)`` adds a string after a node and returns the new node."""

    def __init__(self, trunk):
        self.tokens, self.node, self.pos = list(trunk), [0] * len(trunk), list(range(len(trunk)))
        self.parent, self.end = [-1], [len(trunk)]

    def say(self, tokens, after=0):
        me = len(self.parent)
        self.parent.append(after)
        self.tokens += list(tokens)
        self.node += [me] * len(tokens)
        self.pos += list(range(self.end[after], self.end[after] + len(tokens)))
        self.end.append(self.end[after] + len(tokens))
        return me

    def last(self, node):
        """Index of the last token of a node."""
        return max(i for i, n in enumerate(self.node) if n == node)

    def sees(self):
        n = len(self.parent)
        up = np.eye(n, dtype=bool)
        for i in range(1, n):
            up[i] |= up[self.parent[i]]
        node = np.array(self.node)
        return np.tril(up[node][:, node])


def ask(model, common, packs, wanted, chunk=4096, top=0, ids=None, log=print):
    """Runs common + pack for every pack. wanted: a list of (pack, token index). Returns the log-probabilities of the token that
    follows: of the whole vocabulary, of the tokens ``ids`` only, or as (tokens, values) of the ``top`` most likely ones."""
    name, layers, every, window, own, _ = MODELS[model]
    w = Weights(name)
    began = time.time()
    n0 = len(common)
    tokens = np.concatenate([np.asarray(common, np.int64)] + [np.asarray(p.tokens, np.int64) for p in packs])
    pos = np.concatenate([np.arange(n0)] + [n0 + np.asarray(p.pos) for p in packs])
    first = np.cumsum([n0] + [len(p.tokens) for p in packs])[:-1]
    order = sorted(range(len(packs)), key=lambda i: len(packs[i].tokens))   # packs of one length together
    groups, now, size = [], [], 0
    for i in order:
        n = len(packs[i].tokens)
        if now and (len(now) + 1) * n > chunk:
            groups.append(now)
            now = []
        now.append(i)
    if now:
        groups.append(now)
    log(f"{model}: {len(packs)} packs, {len(tokens)} tokens, {len(groups)} groups")

    used, where = np.unique(tokens, return_inverse=True)
    table = w.rows("embedder.input_embedding", used)
    d = table.shape[1]
    x = (table[where] * np.float32(np.sqrt(d))).astype(np.float32)
    extra = None                                                # what every layer adds for a token: depends on the token alone
    if "embedder.per_layer_embeddings" in w.names:
        y = w.rows("embedder.per_layer_embeddings", used)
        proj = w.matrix("embedder.per_layer_model_projection.w")
        z = times(table * np.float32(np.sqrt(d)), proj.reshape(d, -1)).reshape(y.shape) * np.float32(d ** -0.5)
        z = norm(z, w.vector("embedder.per_layer_projection_norm.scale"))
        extra = (z + y * np.float32(np.sqrt(y.shape[-1]))) * np.float32(2 ** -0.5)
        del y, z, proj
    del table
    log(f"  read the tables, {time.time() - began:.0f} s")

    index = [np.concatenate([np.arange(first[i], first[i] + len(packs[i].tokens)) for i in g]) for g in groups]
    cuts = [np.cumsum([0] + [len(packs[i].tokens) for i in g]) for g in groups]
    sees = [[packs[i].sees().view(np.uint8) for i in g] for g in groups]
    look = [(ctypes.c_void_p * len(g))(*[m.ctypes.data for m in g]) for g in sees]
    start = np.tril(np.ones((n0, n0), np.uint8))
    pos = pos.astype(np.int32)
    kept = {}                                                   # keys and values that later layers read again

    def attention(L, i, h, at, group):
        """h: normed input of the tokens ``at``; group None for the common beginning."""
        is_global = i % every == every - 1
        size = L["attn.query_norm.scale"].shape[0]
        heads = L["attn.q_einsum.w"].shape[0]
        code = (1_000_000, 0.25) if is_global else (10_000, 1.0)
        p = pos[at]
        hh = parts(h)
        q = rope(norm(times(hh, L["q"]).reshape(-1, heads, size), L["attn.query_norm.scale"]), p, *code)
        if i < own:
            if "k" in L:
                k = v = times(hh, L["k"]).reshape(len(at), -1, size)
            else:
                kv = times(hh, L["kv"]).reshape(len(at), 2, -1, size)
                k, v = kv[:, 0], kv[:, 1]
            k, v = rope(norm(k, L["attn.key_norm.scale"]), p, *code), norm(v)
            if own < layers and i >= own - 2:
                kept[(i, group)] = (k, v)
        else:
            k, v = kept[(own - 1 if is_global else own - 2, group)]
        out = np.empty((len(at), heads, size), np.float32)
        if group is None:
            k0 = v0 = np.empty((0,) + k.shape[1:], np.float32)
            cut, see = np.array([0, len(at)]), (ctypes.c_void_p * 1)(start.ctypes.data)
        else:
            (k0, v0), cut, see = common_kv, cuts[group], look[group]
        call("attend", q, k, v, k0, v0, p, len(k0), cut.astype(np.int64), see, len(cut) - 1, heads, k.shape[1], size, 10 ** 9 if is_global else window, out)
        return times(out.reshape(len(at), -1), L["o"]), (k, v)

    def forward(L, h, prefix):
        """gated feed-forward"""
        w = L[prefix + "gating_einsum.w"]
        return times(gated(times(h, w.reshape(-1, w.shape[-1]), True)), L[prefix + "linear.w"])

    def experts(L, h):
        size = np.float32(h.shape[1] ** -0.5)
        r = times(norm(h, L["mlp.router_scale"]) * size, L["mlp.router_logits.w"])
        r -= r.max(1, keepdims=True)
        prob = np.exp(r)
        prob /= prob.sum(1, keepdims=True)
        best = np.argpartition(-r, 8, 1)[:, :8]
        share = np.take_along_axis(prob, best, 1)
        share /= share.sum(1, keepdims=True)
        gate, line, scale = L["mlp.gating_einsum.w"], L["mlp.linear.w"], L["mlp.per_expert_scale"]
        flat = best.ravel()
        by = np.argsort(flat, kind="stable")                    # token and rank, sorted by expert
        cut = np.searchsorted(flat[by], np.arange(len(gate) + 1))
        token, weight, hh, out = by // 8, dense(share.ravel()[by] * scale[flat[by]]), parts(h), np.zeros_like(h)
        for e in range(len(gate)):
            a, b = cut[e], cut[e + 1]
            if b > a:
                t, mine = token[a:b], []
                for p in hh:
                    mine.append(np.empty((b - a, h.shape[1]), p.dtype))
                    call("take", p, t, mine[-1], b - a, h.shape[1] * p.itemsize // 2)
                y = times(gated(times(mine, gate[e].reshape(-1, h.shape[1]), True)), line[e])
                call("put", y, t, weight[a:b], out, b - a, h.shape[1])      # a token never picks one expert twice
        return out

    def block(L, i, at, group):
        h = x[at]
        a, kv = attention(L, i, norm(h, L["pre_attention_norm.scale"]), at, group)
        h += norm(a, L["post_attention_norm.scale"])
        if "mlp.router_logits.w" in L:
            f = norm(forward(L, norm(h, L["pre_ffw2_norm.scale"]), "mlp2."), L["post_ffw2_norm.scale"])
            f += norm(experts(L, norm(h, L["pre_ffw_norm.scale"])), L["post_ffw1_norm.scale"])
        else:
            f = forward(L, norm(h, L["pre_ffw_norm.scale"]), "mlp.")
        h += norm(f, L["post_ffw_norm.scale"])
        if extra is not None:
            u = times(h, L["per_layer_input_gate.w"])
            call("curve", u, u.size)
            h += norm(times(u * extra[where[at], i], L["per_layer_projection.w"]), L["post_per_layer_input_norm.scale"])
        x[at] = h * L["skip_scale"]
        return kv

    def ready(i):
        L = w.layer(i)
        q = L["attn.q_einsum.w"]
        L["q"] = np.ascontiguousarray(q.transpose(1, 0, 2).reshape(q.shape[1], -1))
        if "attn.k_einsum.w" in L:
            k = L["attn.k_einsum.w"]
            L["k"] = np.ascontiguousarray(k.transpose(1, 0, 2).reshape(k.shape[1], -1))
        else:
            k = L["attn.kv_einsum.w"]
            L["kv"] = np.ascontiguousarray(k.transpose(2, 0, 1, 3).reshape(k.shape[2], -1))
        o = L["attn.attn_vec_einsum.w"]
        L["o"] = o.reshape(-1, o.shape[-1])
        return L

    ahead = AHEAD[model]
    with cf.ThreadPoolExecutor(ahead) as pool:
        coming = collections.deque(pool.submit(ready, i) for i in range(min(ahead, layers)))
        wait = 0.0
        for i in range(layers):
            t = time.time()
            L = coming.popleft().result()
            wait += time.time() - t
            if i + ahead < layers:
                coming.append(pool.submit(ready, i + ahead))
            common_kv = block(L, i, np.arange(n0), None) if n0 else (np.zeros((0, 1, 1), np.float32),) * 2
            for g, at in enumerate(index):
                block(L, i, at, g)
            del L
            if i % 5 == 0 or i == layers - 1:
                log(f"  layer {i + 1}/{layers}, {time.time() - began:.0f} s, waited {wait:.0f} s for {w.bytes / 1e9:.0f} GB")
    at = np.array([n0 + 0 if p is None else first[p] + j for p, j in wanted])
    h = norm(x[at], w.vector("final_norm.scale"))
    e = w.matrix("embedder.input_embedding")
    out = []
    for a in range(0, len(at), 512):
        z = times(h[a:a + 512], e, True)
        call("chances", z, len(z), z.shape[1], SOFTCAP)
        out.append(z[:, ids] if ids is not None else z if top == 0 else _best(z, top))
    log(f"  done, {time.time() - began:.0f} s")
    if top == 0:
        return np.concatenate(out)
    return np.concatenate([o[0] for o in out]), np.concatenate([o[1] for o in out])


def _best(z, top):
    i = np.argpartition(-z, top, 1)[:, :top]
    v = np.take_along_axis(z, i, 1)
    o = np.argsort(-v, 1)
    return np.take_along_axis(i, o, 1), np.take_along_axis(v, o, 1)


class Tokens:
    def __init__(self, path=None):
        """path: Gemma 4's vocabulary, 5 MB. Without one it is fetched once and kept in the folder for temporary files."""
        import sentencepiece
        path = Path(path) if path else Path(tempfile.gettempdir()) / "tokenizer_gemma4.model"
        if not path.exists():
            import requests
            r = requests.get(HOST + "/gemma-data/tokenizers/tokenizer_gemma4.model", timeout=60)
            r.raise_for_status()
            path.write_bytes(r.content)
        self.sp = sentencepiece.SentencePieceProcessor(model_file=str(path))

    def __call__(self, text):
        return self.sp.encode(text)

    def one(self, piece):
        i = self.sp.piece_to_id(piece)
        assert i != self.sp.unk_id(), piece
        return i

    def text(self, ids):
        return self.sp.decode([int(i) for i in np.atleast_1d(ids)])
