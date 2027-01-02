"""Bundle a PC launcher from a committed KO-OP revision, without game data."""
from argparse import ArgumentParser
from pathlib import Path
import re
from subprocess import check_output
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED


ROOT = Path(__file__).resolve().parents[3]
WINDOWS = "apps/unreal/Windows/"
MAC = "apps/unreal/Mac/"
CHECKOUT = "apps/unreal/BuildTools/starter_source.py"


def build(output, root=ROOT, *, mac=False):
    def git(*args):
        return check_output(["git", *args], cwd=root)

    revision = git("rev-parse", "--verify", "HEAD").strip().decode("ascii")
    if not re.fullmatch("[0-9a-f]{40}", revision):
        raise ValueError("Expected a committed game revision")

    def source(name):
        return git("show", revision + ":" + name)

    if mac:
        command = source(MAC + "start-mini.command")
        if command.count(b"\nrevision=''\n") != 1:
            raise ValueError("Commit the Mac starter first")
        command = command.replace(b"\nrevision=''\n", b"\nrevision='" + revision.encode() + b"'\n")
        # Keep the engine probe usable offline before any game download.
        helpers = (CHECKOUT, "apps/unreal/KOOPWorld.uproject",
                   "apps/unreal/BuildTools/prepare.py", "apps/unreal/BuildTools/review.py",
                   "apps/unreal/BuildTools/visits.py", "apps/unreal/BuildTools/editor_input.py", "LICENSE", "NOTICE")
        files = {name: source(name) for name in helpers}
        guide = source(MAC + "README.md") + f"\nhttps://github.com/yj-yu/koreaworld-rpg/tree/{revision}\n".encode()
        folder = f"KO-OP Mac mini {revision[:10]}/"
        executable = ZipInfo(folder + "Start.command")
        executable.create_system = 3
        executable.external_attr = 0o100755 << 16
        with ZipFile(output, "x", compression=ZIP_DEFLATED) as package:
            package.writestr(executable, command, compress_type=ZIP_DEFLATED)
            play = ZipInfo(folder + "Play-1080p.command")
            play.create_system = executable.create_system
            play.external_attr = executable.external_attr
            package.writestr(play, b'#!/bin/bash\nexec /bin/bash "$(dirname "$0")/Start.command" --realtime "$@"\n',
                             compress_type=ZIP_DEFLATED)
            package.writestr(folder + "README.txt", guide)
            for name, content in files.items():
                package.writestr(folder + name, content)
        return revision

    command = source(WINDOWS + "start-cinematic.cmd")
    launcher = source(WINDOWS + "start-unreal.ps1")
    if (command.count(b"-Cinematic %*") != 1 or b"$FirstRevision" not in launcher or
            b"starter_source.py" not in launcher or b"[switch]$Realtime" not in launcher):
        raise ValueError("Commit both Windows starter files first")
    command = command.replace(b"-Cinematic %*", b"-Cinematic -FirstRevision " + revision.encode() + b" %*")
    guide = source(WINDOWS + "README.md").decode("utf-8").replace("\r\n", "\n")
    guide += f"\nhttps://github.com/yj-yu/koreaworld-rpg/tree/{revision}\n"
    # An allowlist keeps local slots, build files, environment variables
    # and every optional art pack out of the download.
    with ZipFile(output, "x", compression=ZIP_DEFLATED) as package:
        package.writestr("KO-OP-PC.cmd", command)
        play = command.replace(b"-Cinematic -FirstRevision", b"-Cinematic -Realtime -FirstRevision")
        package.writestr("KO-OP-1080p.cmd", play.replace(b"title KO-OP Unreal Cinematic", b"title KO-OP Unreal 1080p"))
        package.writestr("start-unreal.ps1", launcher)
        package.writestr("starter_source.py", source(CHECKOUT))
        package.writestr("README.txt", guide.replace("\n", "\r\n").encode("utf-8-sig"))
        for name in ("LICENSE", "NOTICE"):
            package.writestr(name, source(name))
    return revision


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--mac", action="store_true", help="Build the Mac mini starter instead of the Windows starter")
    parser.add_argument("output", type=Path, help="New .zip file outside the checkout")
    args = parser.parse_args()
    print(build(args.output, mac=args.mac))
