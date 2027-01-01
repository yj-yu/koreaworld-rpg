import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))  # research/ so that "import nationsim" works

from nationsim.backend import Backend, torch  # noqa: E402


def backends():
    out = [("numpy", None)]
    if torch is not None:
        out.append(("torch", "cpu"))
        if os.environ.get("NSIM_TEST_CUDA") == "1" and torch.cuda.is_available():
            out.append(("torch", "cuda"))
    return out


@pytest.fixture(params=backends(), ids=lambda p: f"{p[0]}-{p[1] or 'host'}")
def B(request):
    return Backend(*request.param)


@pytest.fixture(scope="session")
def personas_10pct():
    """Exercise the real sample once per session without writing to a clean checkout."""
    import subprocess
    import tempfile

    root = Path(__file__).resolve().parents[3]
    if (root / "data" / "ko-personas-10pct").exists():
        # Keep the alias and surface incomplete or stale local files.
        yield "10pct"
        return
    with tempfile.TemporaryDirectory(prefix="nationsim-personas-") as td:
        out = Path(td) / "시민's sample"
        subprocess.run([sys.executable, str(root / "scripts/build_ko_personas_10pct.py"), "--out", str(out)],
                       cwd=root, check=True)
        yield str(out)
