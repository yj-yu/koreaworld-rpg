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
