"""Non-blocking HTTP clients and closed-loop coupler between nationsim backbone,
macro-service (:8788), and mind-service (:8787).

Uses only Python 3.12 stdlib (urllib.request, json, threading, time) so it
requires zero extra pip dependencies and never raises into the simulation loop.
All network calls are designed to run on a background worker thread / executor
so the GPU simulation tick thread is never blocked.
"""
from __future__ import annotations

import json
import math
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from .kr_calibrator import KoreanStatsCalibrator
from .sim_audit import RealityAuditor


_MAX_HTTP_JSON_BYTES = 4 * 1024 * 1024  # 4 MiB response cap
_PERSONA_SAMPLE_FORMATS = ("prose", "nemotron", "full")
_DANGEROUS_KEYS = frozenset(("__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty"))
_BANNED_PUNCT = ("\u2013", "\u2014", "\u00b7")


def _has_lone_surrogate(text: str) -> bool:
    return any(0xD800 <= ord(ch) <= 0xDFFF for ch in text)


def _reject_json_constant(token: str) -> Any:
    raise ValueError(f"Non-standard JSON constant rejected: {token}")


def _normalize_timeout_value(
    timeout: Any,
    default_timeout: float | None,
    max_s: float = 60.0,
) -> float | None:
    if timeout is None or isinstance(timeout, bool):
        return default_timeout
    try:
        t_val = float(timeout)
    except (TypeError, ValueError, OverflowError):
        return default_timeout
    if not math.isfinite(t_val):
        return default_timeout
    return max(0.1, min(max_s, t_val))


def _json_request_detailed(
    url: str,
    method: str,
    *,
    payload: dict | list | None = None,
    token: str = "",
    timeout: float = 3.0,
) -> tuple[bool, int | None, Any, str]:
    """Perform a JSON HTTP GET or POST returning (ok, status_code, parsed_json, err). Never raises."""
    headers = {"Accept": "application/json"}
    data: bytes | None = None
    if payload is not None:
        try:
            data = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
        except (TypeError, ValueError) as exc:
            msg = f"encode error: {type(exc).__name__}: {exc}"
            return False, 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    req_timeout = _normalize_timeout_value(timeout, 3.0, 90.0)
    try:
        with urllib.request.urlopen(req, timeout=req_timeout) as resp:
            status = int(getattr(resp, "status", 200) or 200)
            raw_bytes = resp.read(_MAX_HTTP_JSON_BYTES + 1)
            if len(raw_bytes) > _MAX_HTTP_JSON_BYTES:
                return False, status, None, f"response body exceeds {_MAX_HTTP_JSON_BYTES} bytes"
            raw = raw_bytes.decode("utf-8", errors="replace")
            if not raw.strip():
                return True, status, {}, ""
            try:
                parsed = json.loads(raw, parse_constant=_reject_json_constant)
            except (json.JSONDecodeError, ValueError) as exc:
                return False, status, None, f"json decode error: {exc}"
            return True, status, parsed, ""
    except urllib.error.HTTPError as exc:
        status = int(exc.code)
        err_body: Any = None
        if status in (400, 404):
            try:
                raw_err = exc.read(4096).decode("utf-8", errors="replace")
                if raw_err.strip():
                    parsed_err = json.loads(raw_err, parse_constant=_reject_json_constant)
                    if isinstance(parsed_err, dict):
                        err_body = parsed_err
            except Exception:
                err_body = None
        return False, status, err_body, f"HTTP {exc.code}: {exc.reason}"
    except Exception as exc:
        return False, None, None, f"{type(exc).__name__}: {exc}"


def _json_request(
    url: str,
    method: str,
    *,
    payload: dict | list | None = None,
    token: str = "",
    timeout: float = 3.0,
) -> tuple[bool, Any, str]:
    """Perform a JSON HTTP GET or POST using urllib.request. Never raises."""
    ok, _status, data, err = _json_request_detailed(
        url,
        method,
        payload=payload,
        token=token,
        timeout=timeout,
    )
    return ok, (data if ok else None), err


class _BaseJsonClient:
    """Shared stdlib JSON HTTP client with connection/error telemetry. Never raises."""

    def __init__(self, url: str = "", *, token: str = "", timeout: float = 3.0):
        self.url = str(url or "").strip().rstrip("/")
        self.token = str(token or "")
        self.timeout = self._normalize_timeout(timeout, 2.0, 90.0)
        self.connected = False
        self.errors = 0
        self.last_ok_mono = 0.0
        self.last_error = ""
        self._lock = threading.Lock()

    def _call_detailed(
        self,
        method: str,
        path: str,
        payload: dict | list | None = None,
        *,
        optional_404: bool = False,
        preserve_conn_on_400: bool = False,
        return_error_on_404: bool = False,
        timeout: float | None = None,
    ) -> tuple[int | None, Any, str]:
        if not self.url:
            with self._lock:
                self.connected = False
                self.last_error = "client url not configured"
            return None, None, "client url not configured"
        target = self.url + (path if path.startswith("/") else "/" + path)
        base_timeout = self._normalize_timeout(self.timeout, 2.0, 90.0)
        req_timeout = self._normalize_timeout(timeout, base_timeout, 90.0)
        ok, status, data, err = _json_request_detailed(
            target,
            method,
            payload=payload,
            token=self.token,
            timeout=req_timeout,
        )
        now = time.monotonic()
        with self._lock:
            if ok:
                self.connected = True
                self.last_ok_mono = now
                self.last_error = ""
            elif optional_404 and status == 404:
                # Optional endpoint or missing entity on peer; non-empty JSON 404 proves peer is online
                err_data = data if (return_error_on_404 and isinstance(data, dict) and bool(data)) else None
                if return_error_on_404 and isinstance(data, dict) and bool(data):
                    self.connected = True
                    self.last_ok_mono = now
                return 404, err_data, err
            elif preserve_conn_on_400 and status == 400:
                if not err.startswith("encode error:"):
                    # HTTP 400 proves peer is online and rejected the request payload; keep connected=True
                    self.connected = True
                    self.last_ok_mono = now
                err_msg = (
                    str(data.get("detail") or data.get("error")).strip()
                    if isinstance(data, dict) and (data.get("detail") or data.get("error"))
                    else err
                )
                self.last_error = err_msg
                return 400, data, err_msg
            else:
                self.connected = False
                self.errors += 1
                self.last_error = err
        return status, (data if ok else None), err

    def _call(
        self,
        method: str,
        path: str,
        payload: dict | list | None = None,
        *,
        optional_404: bool = False,
    ) -> Any:
        _status, data, _err = self._call_detailed(
            method,
            path,
            payload=payload,
            optional_404=optional_404,
            preserve_conn_on_400=False,
        )
        return data

    def _finalize_strict_json_response(
        self,
        label: str,
        status: int | None,
        data: Any,
        err: str,
        *,
        allow_404: bool = False,
        unavailable_error: str = "service_unavailable",
    ) -> tuple[int, dict | None, str]:
        if status is not None and 200 <= status < 300 and not err:
            if status == 200 and isinstance(data, dict) and data:
                return 200, data, ""
            msg = (
                f"unexpected {label} JSON payload"
                if status == 200
                else f"unexpected {label} HTTP {status}"
            )
            with self._lock:
                self.connected = False
                self.errors += 1
                self.last_error = msg
            return 503, None, msg
        if status == 400:
            err_dict = (
                dict(data)
                if isinstance(data, dict)
                else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400", "estimated": True}
            )
            return 400, err_dict, err
        if allow_404 and status == 404:
            err_dict = (
                dict(data)
                if isinstance(data, dict)
                else {"ok": False, "error": "not_found", "detail": err or "HTTP 404", "estimated": True}
            )
            return 404, err_dict, err
        return 503, None, err or self.last_error or unavailable_error

    @staticmethod
    def _normalize_timeout(timeout: Any, default_timeout: float | None, max_s: float = 60.0) -> float | None:
        return _normalize_timeout_value(timeout, default_timeout, max_s)

    def status(self) -> dict:
        with self._lock:
            return {
                "configured": bool(self.url),
                "url": self.url,
                "connected": bool(self.connected),
                "errors": int(self.errors),
                "last_ok_mono": round(float(self.last_ok_mono), 3),
                "last_error": self.last_error,
            }


class MacroHttpClient(_BaseJsonClient):
    """Stdlib JSON HTTP client for macro-service.mjs (default :8788). Never raises."""

    def __init__(self, url: str = "http://127.0.0.1:8788", *, token: str = "", timeout: float = 3.0):
        super().__init__(url, token=token, timeout=timeout)

    def healthz(self) -> dict | None:
        return self._call("GET", "/healthz")

    def get_state(self) -> dict | None:
        return self._call("GET", "/state")

    def get_news(self, limit: int = 20) -> dict | list | None:
        n = max(1, min(int(limit), 200))
        q = urllib.parse.urlencode({"limit": n})
        return self._call("GET", f"/news?{q}")

    def get_directives(self) -> dict | None:
        return self._call("GET", "/directives")

    def post_micro(self, payload: dict) -> dict | None:
        return self._call("POST", "/micro", payload=payload)

    def post_tick(self, payload: dict) -> dict | None:
        return self._call("POST", "/tick", payload=payload)

    def post_policy(self, payload: dict) -> dict | None:
        return self._call("POST", "/policy", payload=payload)

    def post_shock_detailed(self, payload: dict) -> tuple[int | None, dict | None, str]:
        body = dict(payload) if isinstance(payload, dict) else {}
        status, data, err = self._call_detailed(
            "POST",
            "/shock",
            payload=body,
            optional_404=False,
            preserve_conn_on_400=True,
        )
        return status, (data if isinstance(data, dict) else None), err

    def post_shock(self, payload: dict) -> dict | None:
        status, data, _err = self.post_shock_detailed(payload)
        if status == 200 and isinstance(data, dict):
            return data
        return None

    def get_calibration(self) -> dict | None:
        return self._call("GET", "/calibration", optional_404=True)

    def post_calibrate(self, payload: dict) -> dict | None:
        return self._call("POST", "/calibrate", payload=payload, optional_404=True)

    def post_anchors_reload_detailed(self, payload: dict | None = None) -> tuple[int | None, dict | None, str]:
        body = dict(payload) if isinstance(payload, dict) else {}
        status, data, err = self._call_detailed(
            "POST",
            "/anchors/reload",
            payload=body,
            optional_404=True,
            preserve_conn_on_400=True,
        )
        return status, (data if isinstance(data, dict) else None), err

    def post_anchors_reload(self, payload: dict | None = None) -> dict | None:
        status, data, err = self.post_anchors_reload_detailed(payload)
        if status == 200 and isinstance(data, dict):
            return data
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": err or "HTTP 400"}
            out["_http_status"] = 400
            return out
        return None

    def post_experiment(self, payload: dict, *, timeout: float = 15.0) -> tuple[int, dict | None, str]:
        body = dict(payload) if isinstance(payload, dict) else {}
        req_timeout = self._normalize_timeout(timeout, 15.0, 90.0)
        status, data, err = self._call_detailed(
            "POST",
            "/experiment",
            payload=body,
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        if status == 200 and isinstance(data, dict):
            return 200, data, ""
        if status == 400:
            err_dict = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400", "estimated": True}
            return 400, err_dict, err
        return 503, None, err or self.last_error or "macro_unavailable"

    def get_social_problems(self) -> dict | None:
        return self._call("GET", "/social-problems", optional_404=True)

    def get_epidemiology(self) -> dict | None:
        return self._call("GET", "/epidemiology", optional_404=True)

    def get_climate_energy(self) -> dict | None:
        return self._call("GET", "/climate-energy", optional_404=True)

    def get_housing_credit(self) -> dict | None:
        return self._call("GET", "/housing-credit", optional_404=True)

    def get_transit_logistics(self) -> dict | None:
        return self._call("GET", "/transit-logistics", optional_404=True)

    def post_policy_advise(self, payload: dict, *, timeout: float = 25.0) -> tuple[int, dict | None, str]:
        body = dict(payload) if isinstance(payload, dict) else {}
        req_timeout = self._normalize_timeout(timeout, 25.0, 90.0)
        status, data, err = self._call_detailed(
            "POST",
            "/policy-advise",
            payload=body,
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        if status == 200 and isinstance(data, dict):
            return 200, data, ""
        if status == 400:
            err_dict = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400", "estimated": True}
            return 400, err_dict, err
        return 503, None, err or self.last_error or "macro_unavailable"

    def get_paper_protocol_detailed(self, *, timeout: float | None = None) -> tuple[int, dict | None, str]:
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        status, data, err = self._call_detailed(
            "GET",
            "/paper-protocol",
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response(
            "paper-protocol",
            status,
            data,
            err,
            allow_404=False,
            unavailable_error="macro_unavailable",
        )

    def get_paper_protocol(self, *, timeout: float | None = None) -> dict | None:
        status, data, _err = self.get_paper_protocol_detailed(timeout=timeout)
        return data if status == 200 and isinstance(data, dict) else None

    def post_paper_experiments_detailed(
        self,
        payload: dict | None = None,
        *,
        timeout: float | None = None,
    ) -> tuple[int, dict | None, str]:
        if payload is None:
            body: dict = {}
        elif isinstance(payload, dict):
            body = payload
        else:
            msg = "paper experiments payload must be a JSON object"
            return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
        base_t = self._normalize_timeout(self.timeout, 2.0, 90.0)
        default_t = max(30.0, base_t)
        req_timeout = self._normalize_timeout(timeout, default_t, 90.0)
        status, data, err = self._call_detailed(
            "POST",
            "/paper-experiments",
            payload=body,
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response(
            "paper-experiments",
            status,
            data,
            err,
            allow_404=False,
            unavailable_error="macro_unavailable",
        )


class MindSocialClient(_BaseJsonClient):
    """Stdlib JSON HTTP client for mind-service.mjs background social endpoints (:8787)."""

    def __init__(self, url: str = "http://127.0.0.1:8787", *, token: str = "", timeout: float = 3.0):
        super().__init__(url, token=token, timeout=timeout)

    def post_world_brief(self, brief: dict | str) -> dict | None:
        body = brief if isinstance(brief, dict) else {"brief": str(brief)}
        return self._call("POST", "/world-brief", payload=body)

    def post_social_tick(self, t: float, opts: dict | None = None) -> dict | None:
        body: dict[str, Any] = {"t": float(t)}
        if isinstance(opts, dict):
            for k, v in opts.items():
                if k != "t":
                    body[k] = v
        return self._call("POST", "/social-tick", payload=body)

    def get_sentiment(self) -> dict | None:
        return self._call("GET", "/sentiment")

    def get_grounding(self, mid: str) -> dict | None:
        q = urllib.parse.urlencode({"id": str(mid)})
        return self._call("GET", f"/grounding?{q}", optional_404=True)

    def get_reflections(self, mind_id: str) -> dict | None:
        q = urllib.parse.urlencode({"id": str(mind_id)})
        return self._call("GET", f"/reflections?{q}", optional_404=True)

    def get_cognition(self, mind_id: str | None = None) -> dict | None:
        if mind_id is not None and str(mind_id).strip():
            q = urllib.parse.urlencode({"id": str(mind_id).strip()})
            return self._call("GET", f"/cognition?{q}", optional_404=True)
        return self._call("GET", "/cognition", optional_404=True)

    def _finalize_strict_json_response(
        self,
        label: str,
        status: int | None,
        data: Any,
        err: str,
        *,
        allow_404: bool = False,
        unavailable_error: str = "minds_unavailable",
    ) -> tuple[int, dict | None, str]:
        return super()._finalize_strict_json_response(
            label,
            status,
            data,
            err,
            allow_404=allow_404,
            unavailable_error=unavailable_error,
        )

    def get_behavioral_history_detailed(
        self,
        mind_id: str | None = None,
        *,
        timeout: float | None = None,
    ) -> tuple[int, dict | None, str]:
        if mind_id is not None:
            if not isinstance(mind_id, str):
                return 400, {"ok": False, "error": "bad_request", "detail": "valid id required", "estimated": True}, "valid id required"
            if len(mind_id) > 512 or (len(mind_id.encode("utf-16-le", "surrogatepass")) // 2) > 512:
                return 400, {"ok": False, "error": "bad_request", "detail": "id exceeds maximum raw length", "estimated": True}, "id exceeds maximum raw length"
            if any(ord(ch) < 0x20 or 0x7F <= ord(ch) <= 0x9F or ch == "\ufeff" for ch in mind_id):
                return 400, {"ok": False, "error": "bad_request", "detail": "id contains control characters", "estimated": True}, "id contains control characters"
            mid = mind_id.strip()
            if (
                not mid
                or len(mid) > 128
                or (len(mid.encode("utf-16-le", "surrogatepass")) // 2) > 128
                or mid in ("__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty")
                or any(ch in mid for ch in ("\u2013", "\u2014", "\u00b7"))
                or ".." in mid
                or "/" in mid
                or "\\" in mid
            ):
                return 400, {"ok": False, "error": "bad_request", "detail": "valid id required", "estimated": True}, "valid id required"
            q = urllib.parse.urlencode({"id": mid})
            path = f"/behavioral-history?{q}"
        else:
            path = "/behavioral-history"
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        status, data, err = self._call_detailed(
            "GET",
            path,
            optional_404=True,
            preserve_conn_on_400=True,
            return_error_on_404=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response("behavioral-history", status, data, err, allow_404=True)

    def get_behavioral_history(self, mind_id: str | None = None) -> dict | None:
        status, data, _err = self.get_behavioral_history_detailed(mind_id)
        return data if status == 200 and isinstance(data, dict) else None

    def get_personas_stats_detailed(self, *, timeout: float | None = None) -> tuple[int, dict | None, str]:
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        status, data, err = self._call_detailed(
            "GET",
            "/personas/stats",
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response("personas-stats", status, data, err, allow_404=False)

    def get_personas_stats(self) -> dict | None:
        status, data, _err = self.get_personas_stats_detailed()
        return data if status == 200 and isinstance(data, dict) else None

    def get_persona_sample_detailed(
        self,
        persona_id: str | None = None,
        *,
        fmt: str | None = None,
        timeout: float | None = None,
    ) -> tuple[int, dict | None, str]:
        params: dict[str, str] = {}
        if persona_id is not None:
            if not isinstance(persona_id, str):
                msg = "valid id required"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            if len(persona_id) > 512 or (len(persona_id.encode("utf-16-le", "surrogatepass")) // 2) > 512:
                msg = "id exceeds maximum length"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            if (
                any(ord(ch) < 0x20 or 0x7F <= ord(ch) <= 0x9F or ch == "\ufeff" for ch in persona_id)
                or _has_lone_surrogate(persona_id)
                or any(ch in persona_id for ch in _BANNED_PUNCT)
            ):
                msg = "id contains invalid characters"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            pid = persona_id.strip()
            if (
                not pid
                or len(pid) > 128
                or (len(pid.encode("utf-16-le", "surrogatepass")) // 2) > 128
                or pid in _DANGEROUS_KEYS
                or ".." in pid
                or "/" in pid
                or "\\" in pid
            ):
                msg = "valid id required"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            params["id"] = pid

        if fmt is not None:
            if not isinstance(fmt, str):
                msg = "format must be one of: prose, nemotron, full"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            if len(fmt) > 512 or (len(fmt.encode("utf-16-le", "surrogatepass")) // 2) > 512:
                msg = "format exceeds maximum length"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            if (
                any(ord(ch) < 0x20 or 0x7F <= ord(ch) <= 0x9F or ch == "\ufeff" for ch in fmt)
                or _has_lone_surrogate(fmt)
                or any(ch in fmt for ch in _BANNED_PUNCT)
            ):
                msg = "format contains invalid characters"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            clean_fmt = fmt.strip()
            if clean_fmt not in _PERSONA_SAMPLE_FORMATS:
                msg = "format must be one of: prose, nemotron, full"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            params["format"] = clean_fmt

        path = f"/personas/sample?{urllib.parse.urlencode(params)}" if params else "/personas/sample"
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        status, data, err = self._call_detailed(
            "GET",
            path,
            optional_404=True,
            preserve_conn_on_400=True,
            return_error_on_404=True,
            timeout=req_timeout,
        )
        f_status, f_data, f_err = self._finalize_strict_json_response(
            "personas-sample", status, data, err, allow_404=True
        )
        if f_status == 200 and isinstance(f_data, dict) and f_data.get("ok") is not True:
            msg = "unexpected personas-sample ok!=true payload"
            with self._lock:
                self.connected = False
                self.errors += 1
                self.last_error = msg
            return 503, None, msg
        return f_status, f_data, f_err

    def get_persona_sample(
        self,
        persona_id: str | None = None,
        *,
        fmt: str | None = None,
    ) -> dict | None:
        status, data, _err = self.get_persona_sample_detailed(persona_id, fmt=fmt)
        return data if status == 200 and isinstance(data, dict) else None

    def get_twin_audit_detailed(
        self,
        *,
        source: str | None = None,
        seed: int | None = None,
        max_sample: int | None = None,
        refresh: bool = False,
        timeout: float | None = None,
    ) -> tuple[int, dict | None, str]:
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        params: dict[str, str] = {}
        if source is not None:
            if not isinstance(source, str):
                msg = "source must be a string"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            params["source"] = source
        if seed is not None:
            if isinstance(seed, bool) or not isinstance(seed, int) or abs(seed) > 9007199254740991:
                msg = "seed must be a safe integer"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            params["seed"] = str(seed)
        if max_sample is not None:
            if isinstance(max_sample, bool) or not isinstance(max_sample, int) or max_sample < 12 or max_sample > 360:
                msg = "max_sample must be an integer in [12, 360]"
                return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
            params["maxSample"] = str(max_sample)
        if refresh:
            params["refresh"] = "1"
        path = f"/twin-audit?{urllib.parse.urlencode(params)}" if params else "/twin-audit"
        status, data, err = self._call_detailed(
            "GET",
            path,
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response(
            "twin-audit",
            status,
            data,
            err,
            allow_404=False,
            unavailable_error="minds_unavailable",
        )

    def get_twin_audit(
        self,
        *,
        source: str | None = None,
        seed: int | None = None,
        max_sample: int | None = None,
        refresh: bool = False,
        timeout: float | None = None,
    ) -> dict | None:
        status, data, _err = self.get_twin_audit_detailed(
            source=source,
            seed=seed,
            max_sample=max_sample,
            refresh=refresh,
            timeout=timeout,
        )
        return data if status == 200 and isinstance(data, dict) else None

    def post_decision_studio_detailed(
        self,
        payload: dict | None = None,
        *,
        timeout: float | None = None,
    ) -> tuple[int, dict | None, str]:
        if payload is None:
            body: dict = {}
        elif isinstance(payload, dict):
            body = payload
        else:
            msg = "decision studio payload must be a JSON object"
            return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        status, data, err = self._call_detailed(
            "POST",
            "/decision-studio",
            payload=body,
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response("decision-studio", status, data, err, allow_404=False)

    def post_ppi_calibrate_detailed(
        self,
        payload: dict | None = None,
        *,
        timeout: float | None = None,
    ) -> tuple[int, dict | None, str]:
        if payload is None:
            body: dict = {}
        elif isinstance(payload, dict):
            body = payload
        else:
            msg = "ppi calibrate payload must be a JSON object"
            return 400, {"ok": False, "error": "bad_request", "detail": msg, "estimated": True}, msg
        default_t = self._normalize_timeout(self.timeout, 2.0, 60.0)
        req_timeout = self._normalize_timeout(timeout, default_t, 60.0)
        status, data, err = self._call_detailed(
            "POST",
            "/ppi-calibrate",
            payload=body,
            optional_404=False,
            preserve_conn_on_400=True,
            timeout=req_timeout,
        )
        return self._finalize_strict_json_response("ppi-calibrate", status, data, err, allow_404=False)

    def post_panel_survey(self, opts: dict | None = None) -> dict | None:
        body = dict(opts) if isinstance(opts, dict) else {}
        return self._call("POST", "/panel-survey", payload=body, optional_404=True)

    def get_panel_survey_latest(self) -> dict | None:
        return self._call("GET", "/panel-survey/latest", optional_404=True)

    def post_calibrate(self, payload: dict) -> dict | None:
        return self._call("POST", "/calibrate", payload=payload, optional_404=True)

    def get_calibration(self) -> dict | None:
        return self._call("GET", "/calibration", optional_404=True)


def _extract_world_brief(obj: Any) -> dict | str | None:
    if not isinstance(obj, dict):
        return None
    brief = obj.get("worldBrief")
    if brief is None:
        brief = obj.get("world_brief")
    if isinstance(brief, dict) and brief:
        return brief
    if isinstance(brief, str) and brief.strip():
        return brief.strip()
    return None


def _extract_schedule_overrides(obj: Any) -> list[dict]:
    """Normalize scheduleOverrides from list or dict shapes into a list of override entries."""
    if not isinstance(obj, dict):
        return []
    raw = obj.get("scheduleOverrides")
    if raw is None:
        raw = obj.get("schedule_overrides")
    if raw is None:
        return []

    entries: list[dict] = []
    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, dict):
                entries.append(dict(item))
    elif isinstance(raw, dict):
        top_day = raw.get("day")
        if "national" in raw and isinstance(raw["national"], dict):
            e = dict(raw["national"])
            if "day" not in e and top_day is not None:
                e["day"] = top_day
            e["region"] = ""
            entries.append(e)
        regions_map = raw.get("regions") if isinstance(raw.get("regions"), dict) else None
        if regions_map is not None:
            for rname, spec in regions_map.items():
                if isinstance(spec, dict):
                    e = dict(spec)
                    if "day" not in e and top_day is not None:
                        e["day"] = top_day
                    e["region"] = str(rname)
                    entries.append(e)
        else:
            # Flat map: {"national": {...}, "서울": {...}}
            for k, v in raw.items():
                if k in ("day", "national", "regions"):
                    continue
                if isinstance(v, dict):
                    e = dict(v)
                    if "day" not in e and top_day is not None:
                        e["day"] = top_day
                    e["region"] = "" if k in ("*", "all", "전국") else str(k)
                    entries.append(e)
    return entries


def _clean_str_or_none(val: Any) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    return s if s else None


def _clean_more(val: Any) -> tuple[tuple[str, str], ...]:
    if not isinstance(val, (list, tuple)):
        return ()
    out: list[tuple[str, str]] = []
    for item in val:
        if isinstance(item, (list, tuple)) and len(item) >= 2:
            out.append((str(item[0]), str(item[1])))
        elif isinstance(item, dict):
            ev = str(item.get("event") or "")
            evn = str(item.get("event_name") or item.get("eventName") or "")
            if ev or evn:
                out.append((ev, evn))
    return tuple(out)


class MacroCoupler:
    """Closed-loop orchestrator coupling nationsim backbone, macro-service, and mind-service."""

    def __init__(
        self,
        macro_client: MacroHttpClient | None,
        *,
        mind_social_client: MindSocialClient | None = None,
        auditor: RealityAuditor | None = None,
        calibrator: KoreanStatsCalibrator | None = None,
        macro_every_s: float = 15.0,
        social_every_s: float = 20.0,
        audit_every_s: float = 30.0,
        calibrate_every_s: float = 60.0,
        panel_every_s: float = 45.0,
        twin_audit_every_s: float = 90.0,
        auto_calibrate: bool = True,
        news_limit: int = 20,
    ):
        self.macro_client = macro_client
        self.mind_social_client = mind_social_client
        self.auditor = auditor
        self.calibrator = calibrator
        self.macro_every_s = max(0.0, float(macro_every_s))
        self.social_every_s = max(0.0, float(social_every_s))
        self.audit_every_s = max(0.0, float(audit_every_s))
        self.calibrate_every_s = max(0.0, float(calibrate_every_s))
        self.panel_every_s = max(0.0, float(panel_every_s))
        self.twin_audit_every_s = max(0.0, float(twin_audit_every_s))
        self.auto_calibrate = bool(auto_calibrate)
        self.news_limit = max(1, int(news_limit))

        # Cached latest state
        self.macro_state: dict | None = None
        self.directives: dict | None = None
        self.news: dict | list | None = None
        self.sentiment: dict | None = None
        self.cognition: dict | None = None
        self.behavioral_history: dict | None = None
        self.personas_stats: dict | None = None
        self.twin_audit: dict | None = None
        self.paper_protocol: dict | None = None
        self.audit_report: dict | None = None
        self.panel_survey: dict | None = None
        self.calibration_result: dict | None = None

        # Telemetry counters
        self.sync_count = 0
        self.policy_calls = 0
        self.shock_calls = 0
        self.experiment_calls = 0
        self.policy_advise_calls = 0
        self.decision_studio_calls = 0
        self.ppi_calibrate_calls = 0
        self.twin_audit_calls = 0
        self.paper_experiments_calls = 0
        self.social_ticks = 0
        self.briefs_pushed = 0
        self.schedule_updates = 0
        self.calibration_cycles = 0
        self.panel_runs = 0

        # Cadence and deduplication tracking
        self._last_macro_mono: float | None = None
        self._macro_receipt = None
        self.macro_sync_error = ""
        self._last_social_mono: float | None = None
        self._last_audit_mono: float | None = None
        self._last_panel_mono: float | None = None
        self._last_twin_audit_mono: float | None = None
        self._last_calibrate_mono: float | None = None
        self._last_game_day: int = 0
        self._applied_overrides: dict[tuple[int, str], tuple] = {}
        self._lock = threading.Lock()

    def _apply_schedule_overrides(self, schedule: Any, source_obj: Any, *, default_day: int = 0) -> int:
        """Apply scheduleOverrides safely to a DaySchedule without redundant version bumps."""
        if schedule is None:
            return 0
        entries = _extract_schedule_overrides(source_obj)
        if not entries:
            return 0

        applied = 0
        index = getattr(schedule, "index", {}) or {}
        for entry in entries:
            try:
                day = int(entry.get("day", default_day))
            except (TypeError, ValueError):
                day = int(default_day)

            region_raw = entry.get("region")
            if region_raw is None:
                region_raw = entry.get("sido", entry.get("group", ""))
            region = str(region_raw or "").strip()
            is_national = region in ("", "national", "all", "*", "전국")

            weather = _clean_str_or_none(entry.get("weather"))
            event = _clean_str_or_none(entry.get("event"))
            event_name = _clean_str_or_none(entry.get("event_name", entry.get("eventName")))
            more = _clean_more(entry.get("more"))
            merge = bool(entry.get("merge", False))

            if weather is None and event is None and event_name is None and not more:
                continue

            if not is_national and region not in index:
                # Unknown region group: skip safely instead of raising KeyError
                continue

            key = (day, "" if is_national else region)
            sig = (weather, event, event_name, more, merge if not is_national else False)
            with self._lock:
                if self._applied_overrides.get(key) == sig:
                    continue

            try:
                if is_national:
                    schedule.set_day(day, weather=weather, event=event, event_name=event_name, more=more)
                else:
                    schedule.set_region(
                        day,
                        region,
                        weather=weather,
                        event=event,
                        event_name=event_name,
                        more=more,
                        merge=merge,
                    )
            except Exception:
                continue

            with self._lock:
                self._applied_overrides[key] = sig
                self.schedule_updates += 1
            applied += 1
        return applied

    def _push_world_brief_if_present(self, *sources: Any) -> bool:
        if self.mind_social_client is None:
            return False
        brief = None
        for src in sources:
            brief = _extract_world_brief(src)
            if brief is not None:
                break
        if brief is None:
            return False
        res = self.mind_social_client.post_world_brief(brief)
        if res is not None:
            with self._lock:
                self.briefs_pushed += 1
            return True
        return False

    def run_panel_survey(self, opts: dict | None = None) -> dict:
        """Trigger a panel survey on mind-service and cache the result without raising."""
        if self.mind_social_client is None:
            return {"ok": False, "error": "mind social client not configured", "panel_survey": None}
        res = self.mind_social_client.post_panel_survey(opts)
        if isinstance(res, dict):
            with self._lock:
                self.panel_survey = res
                self.panel_runs += 1
                runs = self.panel_runs
            return {"ok": True, "panel_survey": res, "panel_runs": runs}
        with self._lock:
            cached = self.panel_survey
            runs = self.panel_runs
        return {
            "ok": False,
            "error": self.mind_social_client.last_error or "mind service panel survey unavailable",
            "panel_survey": cached,
            "panel_runs": runs,
        }

    def run_calibration(
        self,
        world_snapshot: dict,
        *,
        audit_report: dict | None = None,
        force: bool = False,
    ) -> dict:
        """Run one closed-loop Korean-statistics calibration cycle across macro and mind services."""
        if self.calibrator is None:
            return {"ok": False, "error": "calibrator not configured"}

        snap = world_snapshot if isinstance(world_snapshot, dict) else {}
        with self._lock:
            m_state = self.macro_state
            c_sent = self.sentiment
            p_survey = self.panel_survey
            aud_before = audit_report if isinstance(audit_report, dict) else self.audit_report

        try:
            plan = self.calibrator.plan_calibration(
                aud_before,
                macro_state=m_state,
                sentiment=c_sent,
                panel_survey=p_survey,
                force=force,
            )
        except Exception as exc:
            return {"ok": False, "error": f"plan error: {type(exc).__name__}: {exc}"}

        macro_res = None
        if self.macro_client is not None:
            macro_res = self.macro_client.post_calibrate(plan["macro_payload"])
            if macro_res is not None:
                refreshed_state = self.macro_client.get_state()
                if isinstance(refreshed_state, dict):
                    with self._lock:
                        self.macro_state = refreshed_state

        mind_res = None
        if self.mind_social_client is not None:
            mind_res = self.mind_social_client.post_calibrate(plan["mind_payload"])
            if mind_res is not None:
                refreshed_sent = self.mind_social_client.get_sentiment()
                if isinstance(refreshed_sent, dict):
                    with self._lock:
                        self.sentiment = refreshed_sent

        audit_after = None
        if self.auditor is not None and snap:
            with self._lock:
                post_m = self.macro_state
                post_s = self.sentiment
                post_p = self.panel_survey
                post_ta = self.twin_audit
            try:
                audit_after = self.auditor.evaluate(
                    snap,
                    macro_state=post_m,
                    sentiment=post_s,
                    panel_survey=post_p,
                    twin_audit=post_ta,
                )
            except Exception:
                audit_after = None

        entry = self.calibrator.record_cycle(
            plan,
            macro_result=macro_res,
            mind_result=mind_res,
            audit_before=aud_before,
            audit_after=audit_after,
        )

        result = {
            "ok": True,
            "cycle": entry["cycle"],
            "gain_k": entry["gain_k"],
            "shock_dampened": entry["shock_dampened"],
            "macro_applied": entry["macro_applied"],
            "mind_applied": entry["mind_applied"],
            "plan": plan,
            "entry": entry,
            "macro_result": macro_res,
            "mind_result": mind_res,
            "estimated": True,
        }
        with self._lock:
            self.calibration_result = result
            self.calibration_cycles += 1
            if audit_after is not None:
                self.audit_report = audit_after
        return result

    def _post_served(self, current, weeks):
        """Replay only complete, ordered week boundaries before the latest observation."""
        frame = current["served"]
        rev, span = frame["rev"], 96 * 7
        cursor = self._macro_receipt
        # The macro process can restart independently after acknowledging the
        # boundary but before saving it. Check once more on leaving that slot.
        leaving_boundary = cursor and cursor["rev"] % span == 0 and cursor["rev"] < rev
        if rev >= span and (not cursor or cursor["rev"] // span != rev // span or leaving_boundary):
            state = self.macro_client.get_state()
            if not isinstance(state, dict):
                return "unsynced_world"
            cursor = state.get("served")
        self._macro_receipt = None
        if cursor is not None and (
            not isinstance(cursor, dict) or cursor.get("instance") != frame["instance"]
            or type(cursor.get("rev")) is not int or not 0 <= cursor["rev"] <= rev
        ):
            return "unsynced_world"

        def accepted(body):
            reply = self.macro_client.post_micro(body)
            return isinstance(reply, dict) and reply.get("ok") is True and reply.get("served") == body["served"]

        start = (cursor["rev"] // span + 1) * span if cursor else span
        # Polls within the closing quarter hour must resend the same sealed
        # inputs, even if the last ACK is cached. Live sentiment can already
        # have changed by the time a restored macro engine receives a retry.
        if rev >= span and rev % span == 0 and weeks is not None:
            start = min(start, rev)
        for end in range(start, rev + 1, span):
            # A direct caller at the exact boundary already has that window.
            if end == rev and weeks is None:
                break
            week = (weeks or {}).get(end)
            if not week:
                return "missing_week"
            counts = {k: round(v, 4) for k, v in week["activities"].items()}
            report = {
                "served": {**frame, "rev": end}, "gameDay": end // 96, "hour": 0,
                "agents": current["agents"], "activities": counts,
                "avgCongestion": round(min(1.0, counts["transit"] * 3.0), 3),
                "hotTiles": [], "sentiment": week.get("sentiment", {}),
            }
            if not accepted(report):
                return "unsynced_world"
            if end == rev:
                self._macro_receipt = frame
                return None
        if not accepted(current):
            return "unsynced_world"
        self._macro_receipt = frame
        return None

    def sync_step(
        self,
        world_snapshot: dict,
        *,
        schedule: Any = None,
        engine: Any = None,
        regions_obj: Any = None,
        now_mono: float | None = None,
        force: bool = False,
    ) -> dict:
        """Run one cadence-aware closed-loop sync cycle without raising."""
        now = time.monotonic() if now_mono is None else float(now_mono)
        snap = world_snapshot if isinstance(world_snapshot, dict) else {}
        clock = snap.get("clock") if isinstance(snap.get("clock"), dict) else {}

        try:
            game_day = int(clock.get("day", self._last_game_day))
        except (TypeError, ValueError):
            game_day = self._last_game_day
        try:
            game_s = float(clock.get("game_s", 0.0))
        except (TypeError, ValueError):
            game_s = 0.0
        t_hours = game_s / 3600.0 if game_s > 0 else float(clock.get("hour", 0.0) or 0.0)

        with self._lock:
            self._last_game_day = game_day
            social_due = force or self._last_social_mono is None or (now - self._last_social_mono >= self.social_every_s)
            macro_due = force or self._last_macro_mono is None or (now - self._last_macro_mono >= self.macro_every_s)
            audit_due = force or self._last_audit_mono is None or (now - self._last_audit_mono >= self.audit_every_s)
            panel_due = force or self._last_panel_mono is None or (now - self._last_panel_mono >= self.panel_every_s)
            twin_audit_due = (
                force or self._last_twin_audit_mono is None or (now - self._last_twin_audit_mono >= self.twin_audit_every_s)
            )
            calibrate_due = (
                force or self._last_calibrate_mono is None or (now - self._last_calibrate_mono >= self.calibrate_every_s)
            )

        # 1. Mind-service background social tick, sentiment fetch & periodic panel survey
        if self.mind_social_client is not None:
            if social_due:
                tick_opts = {
                    "day": game_day,
                    "hour": clock.get("hour"),
                    "weekday": clock.get("weekday"),
                    "weekend": clock.get("weekend"),
                }
                tick_res = self.mind_social_client.post_social_tick(t_hours, opts=tick_opts)
                with self._lock:
                    if tick_res is not None:
                        self.social_ticks += 1
                    self._last_social_mono = now
            if social_due or macro_due:
                sent = self.mind_social_client.get_sentiment()
                if isinstance(sent, dict) or snap.get("community"):
                    # A failed poll must not seal last week's feelings again.
                    with self._lock:
                        self.sentiment = sent if isinstance(sent, dict) else None
                cog = self.mind_social_client.get_cognition()
                if isinstance(cog, dict):
                    with self._lock:
                        self.cognition = cog
            if panel_due:
                panel_res = self.mind_social_client.post_panel_survey()
                with self._lock:
                    if isinstance(panel_res, dict):
                        self.panel_survey = panel_res
                        self.panel_runs += 1
                    self._last_panel_mono = now
            if twin_audit_due:
                ta_res = self.mind_social_client.get_twin_audit()
                with self._lock:
                    if isinstance(ta_res, dict) and ta_res.get("ok") is not False:
                        self.twin_audit = ta_res
                        self.twin_audit_calls += 1
                    self._last_twin_audit_mono = now

        # 2-5. Macro-service micro push, state/directives pull, world brief & schedule overrides
        schedule_applied = 0
        brief_pushed = False
        if self.macro_client is not None and macro_due:
            with self._lock:
                cur_sentiment = dict(self.sentiment) if isinstance(self.sentiment, dict) else None
                cur_cognition = dict(self.cognition) if isinstance(self.cognition, dict) else None
            raw_acts = snap.get("activities") if isinstance(snap.get("activities"), dict) else {}
            # Weekly policy updates often arrive just after midnight. Use one
            # observation per served slot, not only the last sleeping population.
            window = snap.get("activityWindow")
            if isinstance(window, dict) and isinstance(window.get("activities"), dict) and window["activities"]:
                raw_acts = window["activities"]
            act_total = sum(float(v) for v in raw_acts.values() if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0)
            if act_total > 1.5:
                act_shares = {str(k): round(float(v) / act_total, 4) for k, v in raw_acts.items() if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0}
            else:
                act_shares = {str(k): round(float(v), 4) for k, v in raw_acts.items() if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0}
            raw_hot = snap.get("hotTiles") if isinstance(snap.get("hotTiles"), list) else (snap.get("hot_tiles") if isinstance(snap.get("hot_tiles"), list) else [])
            hot_tiles_norm = []
            for item in raw_hot[:20]:
                if isinstance(item, dict):
                    hot_tiles_norm.append({"tile": str(item.get("tile", item.get("id", ""))), "count": int(item.get("count", item.get("agents", 0)) or 0)})
                elif isinstance(item, (list, tuple)) and len(item) >= 2:
                    hot_tiles_norm.append({"tile": str(item[0]), "count": int(item[1] or 0)})
            transit_share = float(act_shares.get("transit", 0.0))
            micro_payload = {
                "gameDay": int(game_day),
                "hour": round(float(clock.get("hour", 0.0) or 0.0), 2),
                "agents": int(snap.get("agents", 0) or 0),
                "activities": act_shares,
                "hotTiles": hot_tiles_norm,
                "avgCongestion": round(min(1.0, max(0.0, transit_share * 3.0)), 3),
            }
            if cur_sentiment is not None:
                micro_payload["sentiment"] = cur_sentiment
            if cur_cognition is not None:
                micro_payload["cognition"] = cur_cognition

            frame = snap.get("community")
            if frame:
                # Only the clock crosses this boundary. Realized visits already
                # contribute through activities, never as a second demand bonus.
                rev = frame["rev"]
                micro_payload["served"] = {"v": frame["v"], "instance": frame["instance"], "rev": rev}
                micro_payload["gameDay"] = rev // 96
                micro_payload["hour"] = (rev % 96) / 4
                self.macro_sync_error = self._post_served(micro_payload, snap.get("_closed_weeks")) or ""
                if self.macro_sync_error:
                    return {"ok": False, "error": self.macro_sync_error, "estimated": True}
            else:
                self.macro_client.post_micro(micro_payload)
            state = self.macro_client.get_state()
            directives = self.macro_client.get_directives()
            news = self.macro_client.get_news(limit=self.news_limit)

            with self._lock:
                if isinstance(state, dict):
                    self.macro_state = state
                if isinstance(directives, dict):
                    self.directives = directives
                if news is not None:
                    self.news = news
                self._last_macro_mono = now
                active_directives = self.directives

            if active_directives is not None:
                brief_pushed = self._push_world_brief_if_present(active_directives)
                if schedule is not None:
                    schedule_applied = self._apply_schedule_overrides(
                        schedule,
                        active_directives,
                        default_day=game_day,
                    )

        # 6. Calibration audit on cadence
        if self.auditor is not None and audit_due:
            with self._lock:
                m_state = self.macro_state
                c_sent = self.sentiment
                p_survey = self.panel_survey
                t_audit = self.twin_audit
            try:
                report = self.auditor.evaluate(
                    snap,
                    macro_state=m_state,
                    sentiment=c_sent,
                    panel_survey=p_survey,
                    twin_audit=t_audit,
                    engine=engine,
                    regions_obj=regions_obj,
                )
            except Exception as exc:
                report = {
                    "ok": False,
                    "status": "alert",
                    "score": 0,
                    "error": f"{type(exc).__name__}: {exc}",
                    "estimated": True,
                }
            with self._lock:
                self.audit_report = report
                self._last_audit_mono = now

        # 7. Closed-loop periodic Korean-statistics calibration on cadence
        if self.auto_calibrate and self.calibrator is not None and calibrate_due:
            try:
                with self._lock:
                    cur_audit = self.audit_report
                self.run_calibration(snap, audit_report=cur_audit, force=force)
            except Exception:
                pass
            with self._lock:
                self._last_calibrate_mono = now

        with self._lock:
            self.sync_count += 1
            return {
                "ok": True,
                "sync_count": self.sync_count,
                "macro_due": macro_due,
                "social_due": social_due,
                "audit_due": audit_due,
                "panel_due": panel_due,
                "calibrate_due": calibrate_due,
                "macro_connected": bool(self.macro_client and self.macro_client.connected),
                "mind_connected": bool(self.mind_social_client and self.mind_social_client.connected),
                "brief_pushed": brief_pushed,
                "schedule_applied": schedule_applied,
                "macro_state": self.macro_state,
                "directives": self.directives,
                "sentiment": self.sentiment,
                "panel_survey": self.panel_survey,
                "audit_report": self.audit_report,
                "calibration_result": self.calibration_result,
            }

    def apply_policy(self, payload: dict, *, schedule: Any = None, default_day: int | None = None) -> dict:
        """Forward a policy action to macro-service, refresh state/directives, and push worldBrief."""
        with self._lock:
            self.policy_calls += 1
            day = self._last_game_day if default_day is None else int(default_day)
        if self.macro_client is None:
            return {"ok": False, "error": "macro client not configured"}

        res = self.macro_client.post_policy(payload)
        if res is None:
            return {"ok": False, "error": self.macro_client.last_error or "macro service unreachable"}

        state = self.macro_client.get_state()
        directives = self.macro_client.get_directives()
        news = self.macro_client.get_news(limit=self.news_limit)
        with self._lock:
            if isinstance(state, dict):
                self.macro_state = state
            if isinstance(directives, dict):
                self.directives = directives
            if news is not None:
                self.news = news
            cur_directives = self.directives
            cur_state = self.macro_state

        brief_pushed = self._push_world_brief_if_present(cur_directives, res)
        schedule_applied = 0
        if schedule is not None:
            schedule_applied = self._apply_schedule_overrides(
                schedule,
                cur_directives if cur_directives is not None else res,
                default_day=day,
            )

        return {
            "ok": True,
            "result": res,
            "macro_state": cur_state,
            "directives": cur_directives,
            "brief_pushed": brief_pushed,
            "schedule_applied": schedule_applied,
        }

    def apply_shock(self, payload: dict, *, schedule: Any = None, default_day: int | None = None) -> dict:
        """Forward a shock event to macro-service, apply schedule overrides, and push worldBrief."""
        with self._lock:
            self.shock_calls += 1
            fallback_day = self._last_game_day
        def _safe_day(val: Any, fallback: int) -> int:
            if isinstance(val, bool) or val is None:
                return fallback
            try:
                f = float(val)
                if not math.isfinite(f):
                    return fallback
                return int(f)
            except (TypeError, ValueError, OverflowError):
                return fallback

        if default_day is not None:
            day = _safe_day(default_day, fallback_day)
        elif isinstance(payload, dict) and payload.get("day") is not None:
            day = _safe_day(payload.get("day"), fallback_day)
        else:
            day = fallback_day

        if self.macro_client is None:
            return {"ok": False, "error": "macro client not configured"}

        status, res, err = self.macro_client.post_shock_detailed(payload)
        if status == 400:
            detail = ""
            if isinstance(res, dict):
                detail = str(res.get("detail") or res.get("error") or err or "HTTP 400")
            else:
                detail = str(err or "HTTP 400")
            return {
                "ok": False,
                "error": "bad_request",
                "detail": detail,
                "_http_status": 400,
            }
        if status != 200 or res is None:
            return {"ok": False, "error": err or self.macro_client.last_error or "macro service unreachable"}

        state = self.macro_client.get_state()
        directives = self.macro_client.get_directives()
        news = self.macro_client.get_news(limit=self.news_limit)
        with self._lock:
            if isinstance(state, dict):
                self.macro_state = state
            if isinstance(directives, dict):
                self.directives = directives
            if news is not None:
                self.news = news
            cur_directives = self.directives
            cur_state = self.macro_state

        schedule_applied = 0
        if schedule is not None:
            schedule_applied += self._apply_schedule_overrides(schedule, cur_directives, default_day=day)
            if schedule_applied == 0 and isinstance(res, dict):
                schedule_applied += self._apply_schedule_overrides(schedule, res, default_day=day)

        brief_pushed = self._push_world_brief_if_present(cur_directives, res)

        return {
            "ok": True,
            "result": res,
            "macro_state": cur_state,
            "directives": cur_directives,
            "schedule_applied": schedule_applied,
            "brief_pushed": brief_pushed,
        }

    def run_experiment(self, payload: dict, *, timeout: float = 15.0) -> tuple[int, dict]:
        """Run a read-only counterfactual A/B experiment on macro-service without mutating live cached state."""
        with self._lock:
            self.experiment_calls += 1
        if self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        status, data, err = self.macro_client.post_experiment(payload, timeout=timeout)
        if status == 200 and isinstance(data, dict):
            out = dict(data)
            out["available"] = True
            out["estimated"] = True
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.macro_client.last_error or "macro_unavailable",
            "estimated": True,
        }

    def run_policy_advise(self, payload: dict, *, timeout: float = 25.0) -> tuple[int, dict]:
        """Run a read-only Pareto counterfactual policy search on macro-service without mutating live cached state."""
        with self._lock:
            self.policy_advise_calls += 1
        if self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        status, data, err = self.macro_client.post_policy_advise(payload, timeout=timeout)
        if status == 200 and isinstance(data, dict):
            out = dict(data)
            out["available"] = True
            out["estimated"] = True
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.macro_client.last_error or "macro_unavailable",
            "estimated": True,
        }

    def run_decision_studio(self, payload: dict, *, timeout: float = 15.0) -> tuple[int, dict]:
        """Run a read-only multi-wave cohort RCT on mind-service without mutating live cached state."""
        with self._lock:
            self.decision_studio_calls += 1
        if self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        status, data, err = self.mind_social_client.post_decision_studio_detailed(payload, timeout=timeout)
        if status == 200 and isinstance(data, dict):
            if data.get("ok") is False:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": str(data.get("error") or "minds_upstream_not_ok"),
                    "estimated": True,
                }
            out = dict(data)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.mind_social_client.last_error or "minds_unavailable",
            "estimated": True,
        }

    def run_ppi_calibrate(self, payload: dict, *, timeout: float = 10.0) -> tuple[int, dict]:
        """Run stateless PPI / PPI++ calibration on mind-service without mutating live cached state."""
        with self._lock:
            self.ppi_calibrate_calls += 1
        if self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        status, data, err = self.mind_social_client.post_ppi_calibrate_detailed(payload, timeout=timeout)
        if status == 200 and isinstance(data, dict):
            if data.get("ok") is False:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": str(data.get("error") or "minds_upstream_not_ok"),
                    "estimated": True,
                }
            out = dict(data)
            out["ok"] = True
            out["available"] = True
            out["estimated"] = True
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.mind_social_client.last_error or "minds_unavailable",
            "estimated": True,
        }

    def get_twin_audit(
        self,
        *,
        source: str | None = None,
        seed: int | None = None,
        max_sample: int | None = None,
        refresh: bool = False,
        timeout: float | None = None,
    ) -> tuple[int, dict]:
        """Fetch read-only 5-distortion and psychometric twin audit from mind-service."""
        with self._lock:
            self.twin_audit_calls += 1
        if self.mind_social_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "minds_not_configured",
                "estimated": True,
            }
        status, data, err = self.mind_social_client.get_twin_audit_detailed(
            source=source,
            seed=seed,
            max_sample=max_sample,
            refresh=refresh,
            timeout=timeout,
        )
        if status == 200 and isinstance(data, dict):
            if data.get("ok") is False:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": str(data.get("error") or "minds_upstream_not_ok"),
                    "estimated": True,
                }
            out = dict(data)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            if source in (None, "deep_personas") and seed in (None, 2026) and max_sample in (None, 360):
                with self._lock:
                    self.twin_audit = out
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.mind_social_client.last_error or "minds_unavailable",
            "estimated": True,
        }

    def get_paper_protocol(self, *, timeout: float | None = None) -> tuple[int, dict]:
        """Fetch read-only paper protocol metadata and cached summary from macro-service."""
        if self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        status, data, err = self.macro_client.get_paper_protocol_detailed(timeout=timeout)
        if status == 200 and isinstance(data, dict):
            if data.get("ok") is False:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": str(data.get("error") or "macro_upstream_not_ok"),
                    "estimated": True,
                }
            out = dict(data)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            with self._lock:
                self.paper_protocol = out
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.macro_client.last_error or "macro_unavailable",
            "estimated": True,
        }

    def run_paper_experiments(self, payload: dict, *, timeout: float = 30.0) -> tuple[int, dict]:
        """Run read-only City and National paper protocol counterfactuals on macro-service."""
        with self._lock:
            self.paper_experiments_calls += 1
        if self.macro_client is None:
            return 503, {
                "ok": False,
                "available": False,
                "error": "macro_not_configured",
                "estimated": True,
            }
        status, data, err = self.macro_client.post_paper_experiments_detailed(payload, timeout=timeout)
        if status == 200 and isinstance(data, dict):
            if data.get("ok") is False:
                return 503, {
                    "ok": False,
                    "available": False,
                    "error": str(data.get("error") or "macro_upstream_not_ok"),
                    "estimated": True,
                }
            out = dict(data)
            out["ok"] = True
            out["available"] = True
            out["liveMutated"] = False
            out["estimated"] = True
            return 200, out
        if status == 400:
            out = dict(data) if isinstance(data, dict) else {"ok": False, "error": "bad_request", "detail": err or "HTTP 400"}
            out["ok"] = False
            out["available"] = True
            out["estimated"] = True
            return 400, out
        return 503, {
            "ok": False,
            "available": False,
            "error": err or self.macro_client.last_error or "macro_unavailable",
            "estimated": True,
        }

    def status(self) -> dict:
        """Compact telemetry summary suitable for /api/stats and /healthz."""
        with self._lock:
            audit_status = self.audit_report.get("status") if isinstance(self.audit_report, dict) else None
            audit_score = self.audit_report.get("score") if isinstance(self.audit_report, dict) else None
            return {
                "macro": self.macro_client.status()
                if self.macro_client is not None
                else {"configured": False, "connected": False},
                "mind_social": self.mind_social_client.status()
                if self.mind_social_client is not None
                else {"configured": False, "connected": False},
                "sync_count": int(self.sync_count),
                "macro_sync_error": self.macro_sync_error,
                "policy_calls": int(self.policy_calls),
                "shock_calls": int(self.shock_calls),
                "experiment_calls": int(self.experiment_calls),
                "policy_advise_calls": int(self.policy_advise_calls),
                "decision_studio_calls": int(self.decision_studio_calls),
                "ppi_calibrate_calls": int(self.ppi_calibrate_calls),
                "twin_audit_calls": int(self.twin_audit_calls),
                "paper_experiments_calls": int(self.paper_experiments_calls),
                "social_ticks": int(self.social_ticks),
                "briefs_pushed": int(self.briefs_pushed),
                "schedule_updates": int(self.schedule_updates),
                "calibration_cycles": int(self.calibration_cycles),
                "panel_runs": int(self.panel_runs),
                "audit_status": audit_status,
                "audit_score": audit_score,
                "has_macro_state": self.macro_state is not None,
                "has_directives": self.directives is not None,
                "has_news": self.news is not None,
                "has_sentiment": self.sentiment is not None,
                "has_cognition": self.cognition is not None,
                "has_behavioral_history": self.behavioral_history is not None,
                "has_personas_stats": self.personas_stats is not None,
                "has_twin_audit": self.twin_audit is not None,
                "has_paper_protocol": self.paper_protocol is not None,
                "has_panel_survey": self.panel_survey is not None,
                "auto_calibrate": bool(self.auto_calibrate),
                "cadence_s": {
                    "macro": self.macro_every_s,
                    "social": self.social_every_s,
                    "audit": self.audit_every_s,
                    "panel": self.panel_every_s,
                    "twin_audit": self.twin_audit_every_s,
                    "calibrate": self.calibrate_every_s,
                },
            }

