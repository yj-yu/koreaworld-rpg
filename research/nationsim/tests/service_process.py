"""Loopback service tests own child processes and require graceful shutdown."""
from collections import deque
import os
import signal
import subprocess
import sys
import threading


def start_service(args, *, pipe=False, **options):
    # Windows terminate() kills the process before it can flush a checkpoint.
    # Keep the SIGTERM path on POSIX and exercise the pipe there separately.
    pipe = pipe or os.name == "nt"
    flags = ["--stop-on-stdin-close"] if pipe else []
    return subprocess.Popen(
        [sys.executable, *args, *flags],
        stdin=subprocess.PIPE if pipe else None,
        stdout=subprocess.PIPE,
        text=True,
        **options,
    )


def request_stop(proc):
    if proc.stdin is not None:
        proc.stdin.close()
    else:
        proc.send_signal(signal.SIGTERM)


def close_service(proc):
    if proc is None:
        return
    try:
        if proc.poll() is None:
            request_stop(proc)
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
    finally:
        for stream in (proc.stdin, proc.stdout, proc.stderr):
            if stream is not None:
                stream.close()


def ready_line(proc, marker, timeout):
    """Read only up to the ready line, even when the child never prints."""
    lines = deque(maxlen=20)

    def read():
        for line in proc.stdout:
            lines.append(line)
            if marker in line:
                return

    # Checking a deadline before a blocking readline cannot bound the wait.
    # Pipes on Windows do not support select().
    reader = threading.Thread(target=read, daemon=True)
    reader.start()
    reader.join(timeout)
    if reader.is_alive():
        raise TimeoutError(f"timed out waiting for {marker}")
    if lines and marker in lines[-1]:
        return lines[-1].strip()
    if proc.stderr and proc.poll() is not None:
        lines.extend(proc.stderr)
    raise RuntimeError(f"process exited before {marker}:\n" + "".join(lines))
