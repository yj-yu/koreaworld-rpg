"""Bundle the Windows launcher from a committed KO-OP revision, without game data."""
from argparse import ArgumentParser
from pathlib import Path
import re
from subprocess import check_output
from zipfile import ZipFile, ZIP_DEFLATED


ROOT = Path(__file__).resolve().parents[3]
WINDOWS = "apps/unreal/Windows/"


def build(output, root=ROOT):
    def git(*args):
        return check_output(["git", *args], cwd=root)

    revision = git("rev-parse", "--verify", "HEAD").strip().decode("ascii")
    if not re.fullmatch("[0-9a-f]{40}", revision):
        raise ValueError("Expected a committed game revision")

    def source(name):
        return git("show", revision + ":" + name)

    command = source(WINDOWS + "start-cinematic.cmd")
    launcher = source(WINDOWS + "start-unreal.ps1")
    if command.count(b"-Cinematic %*") != 1 or b"$FirstRevision" not in launcher:
        raise ValueError("Commit both Windows starter files first")
    command = command.replace(b"-Cinematic %*", b"-Cinematic -FirstRevision " + revision.encode() + b" %*")
    guide = source(WINDOWS + "README.md").decode("utf-8").replace("\r\n", "\n")
    guide += f"\nhttps://github.com/yj-yu/koreaworld-rpg/tree/{revision}\n"
    # An allowlist keeps local slots, build files, environment variables
    # and every optional art pack out of the download.
    with ZipFile(output, "x", compression=ZIP_DEFLATED) as package:
        package.writestr("KO-OP-PC.cmd", command)
        package.writestr("start-unreal.ps1", launcher)
        package.writestr("README.txt", guide.replace("\n", "\r\n").encode("utf-8-sig"))
        for name in ("LICENSE", "NOTICE"):
            package.writestr(name, source(name))
    return revision


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New .zip file outside the checkout")
    print(build(parser.parse_args().output))
