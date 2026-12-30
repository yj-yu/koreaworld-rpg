"""Manage only the private checkout created by the downloadable Mac starter."""
from __future__ import annotations

import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


SOURCE = "https://github.com/yj-yu/koreaworld-rpg.git"
BRANCH = "pc-mini"
STAMP = "koop.miniRevision"
# The earlier Mac mini ZIP made a single-commit shallow branch without
# a receipt. Keep that branch at its original commit during migration.
LEGACY = "b93a0ceb54ac7a9a4ec53f8824cefb81c531e1ee"
LEGACY_BRANCH = "feat/unreal-photoreal"
REQUIRED = ("package-lock.json", "tools/pc/develop.mjs", "apps/unreal/KOOPWorld.uproject",
            "research/seoulsim/society/mind-service.mjs")

# The local citizen brain imports seoulsim. The rest of the research,
# source datasets, audit output and contributor history are not game assets.
PATHS = """/*
!/audit/
!/research/
/research/seoulsim/
!/contributions/
!/data/npc-4m/
!/design-principle/changes/
!/data/ko-personas-10pct/
!/data/ko-personas-51m/
"""


def git(folder: Path, *args, data=None):
    env = os.environ.copy()
    for name in ("GIT_DIR", "GIT_COMMON_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY"):
        env.pop(name, None)
    return subprocess.check_output(["git", "-C", str(folder), *args], env=env,
                                   text=True, input=data).strip()


def fetch(folder, revision, depth):
    git(folder, "fetch", "--filter=blob:none", "--no-tags", "--no-recurse-submodules",
        f"--depth={depth}", "origin", revision)
    paths = git(folder, "ls-tree", "-r", "--name-only", revision, "--", *REQUIRED)
    if set(paths.splitlines()) != set(REQUIRED):
        raise ValueError("실행 파일이 빠진 버전입니다. / Incomplete game revision.")


def verify(folder, revision):
    if git(folder, "rev-parse", "HEAD") != revision or not all((folder / f).is_file() for f in REQUIRED):
        raise ValueError("소스 버전과 파일을 확인하세요. / Unexpected checkout revision or missing files.")


def installed(folder):
    meta = folder / ".git"
    if not meta.is_dir() or meta.is_symlink() or (meta / "worktrees").exists():
        return None
    if (git(folder, "config", "--local", "--get-all", "remote.origin.url") != SOURCE or
            git(folder, "status", "--porcelain", "--untracked-files=no")):
        return None
    branch = git(folder, "branch", "--show-current")
    current = git(folder, "rev-parse", "HEAD")
    stamp = git(folder, "config", "--local", "--default", "", "--get", STAMP)
    if branch == BRANCH and stamp == current:
        return current, False
    if (branch == LEGACY_BRANCH and current == LEGACY and
            git(folder, "for-each-ref", "--format=%(refname)", "refs/heads") == "refs/heads/" + LEGACY_BRANCH):
        if stamp == current or (not stamp and git(folder, "rev-parse", "--is-shallow-repository") == "true"
                                and git(folder, "rev-list", "--count", "HEAD") == "1"):
            return current, True
    return None


def prepare(folder: Path, revision: str, update=False):
    if not folder.is_absolute() or folder.is_symlink() or not re.fullmatch("[0-9a-f]{40}", revision):
        raise ValueError("절대 경로와 버전을 확인하세요. / Check the absolute folder and revision.")
    if not folder.exists():
        # Publish a complete checkout only. A failed download can be retried
        # without removing or repairing a folder belonging to the player.
        folder.parent.mkdir(parents=True, exist_ok=True)
        print("처음 받는 버전 / First download", revision, flush=True)
        with tempfile.TemporaryDirectory(prefix=".koop-mini-", dir=folder.parent) as stage:
            work = Path(stage) / "game"
            work.mkdir()
            git(work, "init", "-q")
            git(work, "config", "core.autocrlf", "false")
            git(work, "remote", "add", "origin", SOURCE)
            git(work, "config", "remote.origin.promisor", "true")
            git(work, "config", "remote.origin.partialclonefilter", "blob:none")
            git(work, "sparse-checkout", "set", "--no-cone", "--stdin", data=PATHS)
            fetch(work, revision, 1)
            git(work, "checkout", "-q", "-b", BRANCH, revision)
            verify(work, revision)
            git(work, "config", "--local", STAMP, revision)
            if os.path.lexists(folder):
                raise FileExistsError(folder)
            work.rename(folder)
        return

    # Never adopt a developer repository, linked worktree or another remote.
    active = installed(folder)
    if not active:
        raise ValueError("기존 폴더를 보존합니다. / Use apps/unreal/Mac/start-mini.command there "
                         "or choose another KOOP_DIRECTORY.")
    current, legacy = active
    verify(folder, current)
    if current == revision:
        return
    if not update:
        print("현재 버전 유지 / Keeping", current, "\nZIP 버전으로 갱신 / To update, use --update")
        return
    print("새 버전 확인 / Checking", revision, flush=True)
    if legacy:
        # A depth-limited fetch can extend the shallow history even if a
        # later download fails. Record the verified starting point first.
        git(folder, "config", "--local", STAMP, current)
    fetch(folder, revision, 128)
    try:
        git(folder, "merge-base", "--is-ancestor", current, revision)
    except subprocess.CalledProcessError as error:
        raise ValueError("기존 버전을 유지합니다. / Cannot verify a forward update within 128 commits.") from error
    if installed(folder) != active:
        raise ValueError("받는 동안 폴더가 변경됐습니다. / Checkout changed during download.")
    if legacy:
        git(folder, "checkout", "-q", "--no-overwrite-ignore", "-b", BRANCH, revision)
    else:
        git(folder, "merge", "--ff-only", "--no-overwrite-ignore", "--no-edit", revision)
    verify(folder, revision)
    git(folder, "config", "--local", STAMP, revision)


if __name__ == "__main__":
    try:
        prepare(Path(sys.argv[2]), sys.argv[1], sys.argv[3] == "1")
    except (OSError, ValueError, subprocess.CalledProcessError) as reason:
        sys.exit(f"설치 중단 / Setup stopped. {reason}")
