"""Meso traffic coupling on a coarse grid (optional).

Agents on motorised trips at an update time T add load to the 1 km cell under their current position
(scatter add / bincount on the GPU). A BPR style multiplier per cell,
    mult = min(max_mult, 1 + alpha * (load / capacity) ** beta),
scales the duration of trips that START after T (until the next update). Trips already running keep their
times, which keeps every state change event driven. All parameters are ASSUMPTIONS for a prototype; real
values need link capacities (road network) and calibration against travel time data (for example TOPIS speeds).
"""
from __future__ import annotations

from dataclasses import dataclass

from .backend import Backend


@dataclass
class TrafficParams:
    cell_m: float = 1000.0
    x0: float = -230000.0       # grid covers the national atlas bounds (x -220 km .. 440 km, z -124 km .. 504 km)
    z0: float = -130000.0
    nx: int = 680
    nz: int = 640
    alpha: float = 0.15
    beta: float = 4.0
    capacity: float = 6000.0    # people in motorised transit per km2 at which mult = 1 + alpha (ASSUMED)
    max_mult: float = 3.0


class Traffic:
    def __init__(self, B: Backend, params: TrafficParams | None = None, agent_scale: float = 1.0):
        self.B = B
        self.p = params or TrafficParams()
        self.agent_scale = agent_scale  # real people represented by one agent
        self.mult = B.full(self.p.nx * self.p.nz, 1.0, "f32")
        self.load = B.zeros(self.p.nx * self.p.nz, "f32")

    def cell(self, x, z):
        B, p = self.B, self.p
        cx = B.clip(B.cast(B.floor((x - p.x0) / p.cell_m), "i64"), 0, p.nx - 1)
        cz = B.clip(B.cast(B.floor((z - p.z0) / p.cell_m), "i64"), 0, p.nz - 1)
        return cz * p.nx + cx

    def update(self, x, z):
        """x, z: positions of agents currently on motorised trips."""
        B, p = self.B, self.p
        n = p.nx * p.nz
        if x.shape[0] == 0:
            self.load = B.zeros(n, "f32")
        else:
            self.load = B.cast(B.bincount(self.cell(x, z), minlength=n), "f32") * float(self.agent_scale)
        ratio = self.load / p.capacity
        self.mult = B.cast(B.minimum(1.0 + p.alpha * B.power(B.cast(ratio, "f64"), p.beta), p.max_mult), "f32")

    def multiplier(self, fx, fz, tx, tz):
        """Mean multiplier of origin and destination cells (float64)."""
        B = self.B
        return 0.5 * (B.cast(self.mult[self.cell(fx, fz)], "f64") + B.cast(self.mult[self.cell(tx, tz)], "f64"))
