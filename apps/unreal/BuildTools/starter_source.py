"""Install or advance the private checkout created by a downloadable UE starter."""
from __future__ import annotations

import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
from typing import NamedTuple


SOURCE = "https://github.com/yj-yu/koreaworld-rpg.git"


class Starter(NamedTuple):
    branch: str
    stamp: str
    legacy_branch: str
    legacy: str
    update_flag: str


# The original ZIPs made single-commit shallow checkouts without receipts.
# Preserve their branch tips when migrating to the respective managed branch.
MAC = Starter("pc-mini", "koop.miniRevision", "feat/unreal-photoreal",
              "b93a0ceb54ac7a9a4ec53f8824cefb81c531e1ee", "--update")
WINDOWS = Starter("pc-windows", "koop.windowsRevision", "pc-cinematic",
                  "081a6d4abe1a0ee076d4ff7a200a50b572742385", "-Update")
REQUIRED = ("package.json", "package-lock.json", "tools/pc/develop.mjs", "apps/unreal/KOOPWorld.uproject",
            "apps/unreal/BuildTools/prepare.py", "apps/unreal/BuildTools/cinematic.json",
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


def linked(folder):
    # A directory junction on Windows can point at another working copy.
    return folder.is_symlink() or (os.name == "nt" and folder.exists() and
                                   bool(folder.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT))


def installed(folder, starter=MAC):
    meta = folder / ".git"
    if linked(folder) or not meta.is_dir() or linked(meta) or (meta / "worktrees").exists():
        return None
    if (git(folder, "config", "--local", "--get-all", "remote.origin.url") != SOURCE or
            git(folder, "status", "--porcelain", "--untracked-files=no")):
        return None
    branch = git(folder, "branch", "--show-current")
    current = git(folder, "rev-parse", "HEAD")
    stamp = git(folder, "config", "--local", "--default", "", "--get", starter.stamp)
    if branch == starter.branch and stamp == current:
        return current, False
    if (branch == starter.legacy_branch and current == starter.legacy and
            git(folder, "for-each-ref", "--format=%(refname)", "refs/heads") == "refs/heads/" + starter.legacy_branch):
        if stamp == current or (not stamp and git(folder, "rev-parse", "--is-shallow-repository") == "true"
                                and git(folder, "rev-list", "--count", "HEAD") == "1"):
            return current, True
    return None


def prepare(folder: Path, revision: str, update=False, starter=MAC):
    if not folder.is_absolute() or linked(folder) or not re.fullmatch("[0-9a-f]{40}", revision):
        raise ValueError("절대 경로와 버전을 확인하세요. / Check the absolute folder and revision.")
    if not folder.exists():
        # Publish a complete checkout only. A failed download can be retried
        # without removing or repairing a folder belonging to the player.
        folder.parent.mkdir(parents=True, exist_ok=True)
        print("처음 받는 버전 / First download", revision, flush=True)
        with tempfile.TemporaryDirectory(prefix=".koop-ue-", dir=folder.parent) as stage:
            work = Path(stage) / "game"
            work.mkdir()
            git(work, "init", "-q")
            git(work, "config", "core.autocrlf", "false")
            if starter.branch == WINDOWS.branch:
                git(work, "config", "core.longpaths", "true")
            git(work, "remote", "add", "origin", SOURCE)
            git(work, "config", "remote.origin.promisor", "true")
            git(work, "config", "remote.origin.partialclonefilter", "blob:none")
            git(work, "sparse-checkout", "set", "--no-cone", "--stdin", data=PATHS)
            fetch(work, revision, 1)
            git(work, "checkout", "-q", "-b", starter.branch, revision)
            verify(work, revision)
            git(work, "config", "--local", starter.stamp, revision)
            if os.path.lexists(folder):
                raise FileExistsError(folder)
            work.rename(folder)
        return

    # Never adopt a developer repository, linked worktree or another remote.
    active = installed(folder, starter)
    if not active:
        raise ValueError("기존 폴더의 변경과 브랜치를 보존합니다. 해당 저장소의 실행기를 쓰세요. "
                         "/ Use the launcher in that checkout or choose a different folder.")
    current, legacy = active
    verify(folder, current)
    if current == revision:
        return
    if not update:
        print("현재 버전 유지 / Keeping", current, "\nZIP 버전으로 갱신 / To update, use", starter.update_flag)
        return
    print("새 버전 확인 / Checking", revision, flush=True)
    if legacy:
        # A depth-limited fetch can extend the shallow history even if a
        # later download fails. Record the verified starting point first.
        git(folder, "config", "--local", starter.stamp, current)
    fetch(folder, revision, 128)
    try:
        git(folder, "merge-base", "--is-ancestor", current, revision)
    except subprocess.CalledProcessError as error:
        raise ValueError("기존 버전을 유지합니다. / Cannot verify a forward update within 128 commits.") from error
    if installed(folder, starter) != active:
        raise ValueError("받는 동안 폴더가 변경됐습니다. / Checkout changed during download.")
    if legacy:
        git(folder, "checkout", "-q", "--no-overwrite-ignore", "-b", starter.branch, revision)
    else:
        git(folder, "merge", "--ff-only", "--no-overwrite-ignore", "--no-edit", revision)
    verify(folder, revision)
    git(folder, "config", "--local", starter.stamp, revision)


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5) or sys.argv[3] not in ("0", "1") or sys.argv[4:] not in ([], ["--windows"]):
        sys.exit("Expected REVISION FOLDER 0|1 [--windows]")
    try:
        prepare(Path(sys.argv[2]), sys.argv[1], sys.argv[3] == "1", WINDOWS if sys.argv[4:] else MAC)
    except (OSError, ValueError, subprocess.CalledProcessError) as reason:
        sys.exit(f"설치 중단 / Setup stopped. {reason}")
