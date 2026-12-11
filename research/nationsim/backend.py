"""Tiny array backend shim so the same vectorized code runs on torch (CUDA or CPU) and on numpy.

Only the handful of operations the simulator needs are wrapped. Arithmetic, comparison, bit operators and
fancy indexing work identically on numpy arrays and torch tensors, so model code uses them directly and calls
the backend only for construction, casting, sorting, searching and scatter.

Integer hashing is done in int64 with every multiplier below 2**31 and values masked to 32 bits, so products
never overflow and results are bit identical on every backend.
"""
from __future__ import annotations

import numpy as np

try:  # torch is optional
    import torch
except Exception:  # pragma: no cover - environment without torch
    torch = None

_NP = {"f32": np.float32, "f64": np.float64, "i64": np.int64, "i32": np.int32, "i16": np.int16,
       "u8": np.uint8, "bool": np.bool_}


class Backend:
    """Array namespace. kind is 'numpy' or 'torch'; device is a torch device string for torch."""

    def __init__(self, kind: str = "auto", device: str | None = None):
        if kind == "auto":
            kind = "torch" if torch is not None else "numpy"
        if kind == "torch" and torch is None:
            raise RuntimeError("torch backend requested but torch is not installed")
        self.kind = kind
        if kind == "torch":
            if device is None:
                device = "cuda" if torch.cuda.is_available() else "cpu"
            self.device = torch.device(device)
            self._T = {"f32": torch.float32, "f64": torch.float64, "i64": torch.int64, "i32": torch.int32,
                       "i16": torch.int16, "u8": torch.uint8, "bool": torch.bool}
        else:
            self.device = None

    def __repr__(self) -> str:
        return f"Backend({self.kind}{', ' + str(self.device) if self.device is not None else ''})"

    @property
    def is_cuda(self) -> bool:
        return self.kind == "torch" and self.device.type == "cuda"

    # construction -------------------------------------------------------------------------------
    def asarray(self, a, dtype: str | None = None):
        if self.kind == "numpy":
            a = a.cpu().numpy() if torch is not None and isinstance(a, torch.Tensor) else np.asarray(a)
            return a.astype(_NP[dtype], copy=False) if dtype else a
        if isinstance(a, torch.Tensor):
            t = a.to(self.device)
        else:
            t = torch.as_tensor(np.ascontiguousarray(a), device=self.device)
        return t.to(self._T[dtype]) if dtype else t

    def zeros(self, n, dtype: str):
        if self.kind == "numpy":
            return np.zeros(n, _NP[dtype])
        return torch.zeros(n, dtype=self._T[dtype], device=self.device)

    def full(self, n, value, dtype: str):
        if self.kind == "numpy":
            return np.full(n, value, _NP[dtype])
        return torch.full(n if isinstance(n, tuple) else (n,), value, dtype=self._T[dtype], device=self.device)

    def arange(self, n, dtype: str = "i64"):
        if self.kind == "numpy":
            return np.arange(n, dtype=_NP[dtype])
        return torch.arange(n, dtype=self._T[dtype], device=self.device)

    def empty_i64(self):
        return self.zeros(0, "i64")

    # conversion ---------------------------------------------------------------------------------
    def cast(self, a, dtype: str):
        if self.kind == "numpy":
            return a.astype(_NP[dtype], copy=False)
        return a.to(self._T[dtype])

    def to_numpy(self, a) -> np.ndarray:
        if self.kind == "numpy":
            return np.asarray(a)
        return a.detach().cpu().numpy()

    def copy(self, a):
        return a.copy() if self.kind == "numpy" else a.clone()

    # elementwise helpers ------------------------------------------------------------------------
    def where(self, c, a, b):
        if self.kind == "numpy":
            return np.where(c, a, b)
        # Python scalars are passed to torch.where as scalars: torch.as_tensor(scalar, device=cuda) would be a
        # pageable host to device copy, i.e. a hidden stream sync per call. A scalar takes the dtype of the
        # tensor operand (same as before).
        at, bt = isinstance(a, torch.Tensor), isinstance(b, torch.Tensor)
        if at and bt:
            return torch.where(c, a, b)
        if at or bt:
            t = a if at else b
            conv = float if t.is_floating_point() else (bool if t.dtype == torch.bool else int)
            return torch.where(c, a, conv(b)) if at else torch.where(c, conv(a), b)
        dt = torch.float64 if isinstance(a, float) or isinstance(b, float) else torch.int64
        return torch.where(c, torch.full_like(c, a, dtype=dt), b)

    def maximum(self, a, b):
        if self.kind == "numpy":
            return np.maximum(a, b)
        if not isinstance(b, torch.Tensor):
            return torch.clamp(a, min=b)
        return torch.maximum(a, b)

    def minimum(self, a, b):
        if self.kind == "numpy":
            return np.minimum(a, b)
        if not isinstance(b, torch.Tensor):
            return torch.clamp(a, max=b)
        return torch.minimum(a, b)

    def clip(self, a, lo, hi):
        return np.clip(a, lo, hi) if self.kind == "numpy" else torch.clamp(a, lo, hi)

    def floor(self, a):
        return np.floor(a) if self.kind == "numpy" else torch.floor(a)

    def sqrt(self, a):
        return np.sqrt(a) if self.kind == "numpy" else torch.sqrt(a)

    def power(self, a, p):
        return np.power(a, p) if self.kind == "numpy" else torch.pow(a, p)

    def isinf(self, a):
        return np.isinf(a) if self.kind == "numpy" else torch.isinf(a)

    # reductions, search, sort -------------------------------------------------------------------
    def nonzero(self, mask):
        if self.kind == "numpy":
            return np.flatnonzero(mask).astype(np.int64)
        return torch.nonzero(mask, as_tuple=False).squeeze(1)

    def sum_axis1(self, a):
        return a.sum(1) if self.kind == "numpy" else a.sum(dim=1)

    def argsort(self, a, axis: int = -1):
        if self.kind == "numpy":
            return np.argsort(a, axis=axis, kind="stable")
        return torch.argsort(a, dim=axis, stable=True)

    def take_along1(self, a, idx):
        if self.kind == "numpy":
            return np.take_along_axis(a, idx, axis=1)
        return torch.gather(a, 1, idx)

    def cumsum1(self, a):
        return np.cumsum(a, axis=1) if self.kind == "numpy" else torch.cumsum(a, dim=1)

    def scatter_along1(self, pos, src):
        """out[r, pos[r, j]] = src[r, j]; pos must be a permutation of each row."""
        if self.kind == "numpy":
            out = np.empty_like(src)
            np.put_along_axis(out, pos, src, axis=1)
            return out
        return torch.empty_like(src).scatter_(1, pos, src)

    def searchsorted(self, sorted_a, v, side: str = "left"):
        if self.kind == "numpy":
            return np.searchsorted(sorted_a, v, side=side)
        if not isinstance(v, torch.Tensor):
            v = torch.as_tensor(v, dtype=sorted_a.dtype, device=self.device)
        return torch.searchsorted(sorted_a, v, right=(side == "right"))

    def cat(self, parts):
        return np.concatenate(parts) if self.kind == "numpy" else torch.cat(parts)

    def stack0(self, parts):
        return np.stack(parts, axis=0) if self.kind == "numpy" else torch.stack(parts, dim=0)

    def sum0(self, a):
        """Sum over axis 0 (bool counts as int64)."""
        return a.sum(0) if self.kind == "numpy" else a.sum(dim=0)

    def stack1(self, parts):
        return np.stack(parts, axis=1) if self.kind == "numpy" else torch.stack(parts, dim=1)

    def isin(self, a, b):
        return np.isin(a, b) if self.kind == "numpy" else torch.isin(a, b)

    def bincount(self, idx, minlength: int, weights=None):
        if self.kind == "numpy":
            return np.bincount(idx, weights=weights, minlength=minlength)
        return torch.bincount(idx, weights=weights, minlength=minlength)

    def scatter_add(self, out, idx, values):
        """out[idx] += values with repeated indices accumulated (vectorized)."""
        if self.kind == "numpy":
            np.add.at(out, idx, values)
            return out
        return out.index_add_(0, idx, values)

    def unique_counts(self, sorted_keys):
        """Unique values and counts of an already sorted 1D array."""
        if self.kind == "numpy":
            return np.unique(sorted_keys, return_counts=True)
        return torch.unique_consecutive(sorted_keys, return_counts=True)

    def item(self, a):
        return a.item() if hasattr(a, "item") else a

    def synchronize(self):
        if self.is_cuda:
            torch.cuda.synchronize()


# 32 bit hashing in int64 (bit identical on numpy and torch) -------------------------------------
M32 = 0xFFFFFFFF


def hmix(h, v):
    """Mix value v into hash h. h, v: int64 arrays or ints with values in [0, 2**32)."""
    h = ((h ^ (v & M32)) * 0x01000193) & M32
    h = h ^ (h >> 13)
    h = (h * 0x5BD1E995) & M32
    h = h ^ (h >> 15)
    h = (h * 0x27D4EB2F) & M32
    return h ^ (h >> 16)


def uniform(B: Backend, h):
    """Map a 32 bit hash to a float64 in [0, 1)."""
    return B.cast(h, "f64") * (1.0 / 4294967296.0)
