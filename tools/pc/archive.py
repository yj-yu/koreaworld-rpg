"""Create offline review archives from known inputs. No deployment or signing."""
import argparse
import hashlib
import json
import plistlib
import re
import stat
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "out"
APP = "KO-OP-Beon"
TARGETS = {"macOS": "Mac", "Windows": "Windows", "Linux": "Linux", "Unreal": "Unreal"}


def check(ok, message):
    if not ok:
        raise ValueError(message)


class Archive:
    def __init__(self, z, folder):
        self.z = z
        self.folder = folder
        self.digests = {}
        self.assets = {}  # World.json hashes logical inputs. SHA256SUMS covers the actual ZIP entries.

    def put(self, path, data, executable=False, packed=False):
        path = str(path)
        name = PurePosixPath(path)
        check(path and not name.is_absolute() and ".." not in name.parts and "\\" not in path and ":" not in path
              and name.as_posix() == path and path not in self.digests, "Invalid or duplicate entry " + path)
        check(not any(p.startswith(".") and p != ".gdignore" for p in name.parts), "Hidden file " + path)
        info = zipfile.ZipInfo(self.folder + "/" + path, (2020, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = (stat.S_IFREG | (0o755 if executable else 0o644)) << 16
        if packed:
            self.z.writestr(info, data, compress_type=zipfile.ZIP_STORED)
        else:
            self.z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
        self.digests[path] = hashlib.sha256(data).hexdigest()

    def add(self, folder, path, dest=None, executable=False, expected=None, decode=None):
        file = folder / path
        check(file.is_file() and not file.is_symlink() and file.resolve().is_relative_to(folder.resolve()),
              "Missing or invalid input " + path)
        data = file.read_bytes()
        payload = decode(data) if decode else data
        if expected is not None:
            check(hashlib.sha256(payload).hexdigest() == expected, "Changed input " + path)
            if decode:
                self.assets[dest or path] = expected
        self.put(dest or path, data, executable, packed=payload is not data)

    def checksums(self):
        self.put("SHA256SUMS", "".join(f"{digest}  {name}\n" for name, digest in sorted(self.digests.items())).encode())


def app_bundle(bundle, arc):
    # Keep authorities and signatures from the Godot export. Place extra
    # packages beside the app instead of changing anything in Contents.
    prefix = APP + ".app/Contents/"
    with zipfile.ZipFile(bundle) as z:
        plist = plistlib.loads(z.read(prefix + "Info.plist"))
        check(plist["CFBundleExecutable"] == APP, "Incorrect executable name")
        exe = prefix + "MacOS/" + APP
        check(exe in z.namelist() and prefix + "Resources/" + APP + ".pck" in z.namelist(),
              "Incomplete app bundle")
        for info in z.infolist():
            if info.is_dir():
                continue
            check(info.filename.startswith(prefix) and not stat.S_ISLNK(info.external_attr >> 16), "Invalid Mac entry")
            arc.put(info.filename, z.read(info), info.filename == exe)


def rules(source, arc, prefix):
    # The staging command copies only these shared modules. No user records,
    # shell environment, credentials or local tools are part of an archive.
    files = json.loads(subprocess.check_output(["node", "tools/pc/runtime-index.mjs"], cwd=ROOT))
    for item in files:
        path = "simulation/" + item
        arc.add(source, path, prefix + path, expected=hashlib.sha256((ROOT / item).read_bytes()).hexdigest())
    for item in ["package.json", ".gdignore", "tools/pc/area.json"]:
        path = "simulation/" + item
        arc.add(source, path, prefix + path)


def preview(target, arc):
    source = OUT / "pc-export" / target
    if target == "macOS":
        app_bundle(source / (APP + ".zip"), arc)
    else:
        arc.add(source, APP + (".exe" if target == "Windows" else ".x86_64"), executable=True)
        arc.add(source, APP + ".pck")
    for path in ("README.md", "data/scene.json", "data/.gdignore", "licenses/Godot.txt"):
        arc.add(source, path)
    for file in sorted((source / "source").iterdir()):
        if file.suffix in {".gd", ".gdshader", ".tscn", ".godot"} or file.name == "export_presets.cfg":
            arc.add(source, "source/" + file.name)
    scene = json.loads((source / "data/scene.json").read_bytes())
    entries = [scene[k] for k in ("tile", "context", "banks", "props", "replay")]
    entries.extend(asset for variants in scene["assets"].values() for asset in variants.values())
    for item in entries:
        arc.add(source / "data", item["path"], "data/" + item["path"], expected=item["sha256"])
    rules(source, arc, "")
    runtime = "simulation/" + ("node.exe" if target == "Windows" else "node")
    if (source / runtime).exists():
        arc.add(source, runtime, executable=True)
        arc.add(source, "licenses/Node.txt")


def inspection_inputs(pack, arc):
    # This is the same reader as the editor launcher's. No arbitrary files
    # under Visits, recordings or private sessions can enter a release.
    sys.path.insert(0, str(ROOT / "apps/unreal/BuildTools"))
    try:
        import visits
        places = visits.validate(pack / "Unreal")
    finally:
        sys.path.pop(0)
    path = "Unreal/Visits/Index.json"
    arc.add(pack, path, "Inputs/" + path)
    for row in json.loads((pack / path).read_bytes())["places"]:
        place = places[row["key"]]
        for asset, expected in [(place["layout"], row["layout"]), (place["geometry"], row["geometry"]),
                                *((v, row["frames"][k]["hash"]) for k, v in place["frames"].items())]:
            name = asset.relative_to(pack).as_posix()
            if "Inputs/" + name not in arc.digests:
                arc.add(pack, name, "Inputs/" + name, expected=expected)
            check(arc.digests["Inputs/" + name] == expected, "Changed inspection input")


def surface_inputs(pack, arc, part, decode):
    # These two masks are shared by parts and live outside the PBR slots.
    textures = list(part.get("maps", {}).values())
    textures.extend(part[key] for key in ("towerLight", "palaceInk") if key in part)
    for item in textures:
        digest = item["hash"]
        tex = item["name"]
        check(re.fullmatch("[a-f0-9]{64}", digest) and tex == "T_1_" + digest[:24], "Invalid texture name")
        file = "Unreal/Textures/" + tex + ".kwt"
        dest = "Inputs/" + file
        if dest not in arc.digests:
            arc.add(pack, file, dest, expected=digest, decode=decode)
        check(arc.assets[dest] == digest, "Texture content mismatch")

    if "seatPlan" in part:
        seats = part["seatPlan"]
        check(isinstance(seats, str) and re.fullmatch("[a-f0-9]{64}", seats), "Invalid seat plan")
        file = "Unreal/Meshes/" + seats + ".kst"
        if "Inputs/" + file not in arc.digests:
            arc.add(pack, file, "Inputs/" + file, expected=seats)


# A Markdown link to a file: [text](path) or [text](path#section). Web addresses and sections of the same page are left alone.
LINK = re.compile(r"\]\((?![a-z][a-z0-9+.-]*:|#)([^)#\s]+)(?:#[^)\s]*)?\)")


def guide(arc, source):
    """Keep links in the two project guides inside the standalone folder.

    Reference sources are readable offline. They are separate from the staged
    game rules and cannot supply C++ includes or scripts to the editor.
    """
    guides = ("README.md", "LANDMARKS.md")

    def local(match):
        link = match[1]
        if link.startswith("../../"):
            item = link[6:]
            check(re.fullmatch(r"(?:(?:public|src|tools/pc|scripts|data/shaders|contributions/assets|docs)/"
                               r"[a-zA-Z0-9_./-]+\.(?:glsl|js|json|md|mjs|py|webp)|LICENSE-DATA\.md)", item)
                  and not any(p.startswith(".") for p in PurePosixPath(item).parts), "Invalid guide source " + link)
            if item.startswith("docs/"):
                target = item
            elif item == "LICENSE-DATA.md":
                target = "licenses/" + item
            else:
                target = "References/" + item
            if target not in arc.digests:
                arc.add(ROOT, item, target)
        else:
            target = link
            if target not in guides and target not in arc.digests:
                arc.add(source, target)
        return match[0].replace(link, target, 1)

    for name in guides:
        text = (source / name).read_text(encoding="utf-8")
        arc.put(name, LINK.sub(local, text).encode("utf-8"))


def unreal(arc):
    source = ROOT / "apps/unreal"
    sys.path.insert(0, str(source / "BuildTools"))
    try:
        from editor_input import unpack_input
    finally:
        sys.path.pop(0)
    arc.add(source, "KOOPWorld.uproject")
    # Source-only editor dependencies from the game's shader and bridge builders.
    # No paths are taken from the model pack.
    for i in range(3):
        name = f"lettering.{i}.glsl"
        arc.add(ROOT, "data/shaders/streamer-shaders/" + name, "BuildTools/StreetShaders/" + name)
    han = [f"hanWater.concrete.{i}.glsl" for i in range(4)] + ["hanWater.f.glsl"] + [
        f"hanWater.beam.{i}.glsl" for i in range(2)]
    for name in han:
        arc.add(ROOT, "data/shaders/streamer-shaders/" + name, "BuildTools/StreetShaders/" + name)
    for name in ("han-river.js", "mapo-bridge.js"):
        arc.add(ROOT, "public/app-ext/" + name, "BuildTools/StreetShaders/" + name)
    for sub in ("BuildTools", "Source", "Config"):
        for file in sorted((source / sub).rglob("*")):
            if file.suffix in {".h", ".inl", ".cpp", ".cs", ".py", ".ini"} or file.name in ("skips.mjs", "graphics.json", "cinematic.json"):
                arc.add(source, file.relative_to(source).as_posix())
    guide(arc, source)
    pack = OUT / "pc-ue"
    arc.add(pack, "Unreal/World.json", "Inputs/Unreal/World.json")
    world = json.loads((pack / "Unreal/World.json").read_bytes())
    if world.get("profile") == "atlas":
        inspection_inputs(pack,arc)
    arc.add(pack, "Unreal/Skips.kws", "Inputs/Unreal/Skips.kws", expected=world["skipTable"])
    for service in world.get("liveries", []) + world.get("districtPaint", []):
        surface_inputs(pack, arc, service, unpack_input)
    for group in world["groups"]:
        for variant in group["variants"]:
            for part in variant["parts"]:
                surface_inputs(pack, arc, part, unpack_input)
                name = part["name"]
                check(re.fullmatch(r"SM_[A-Za-z0-9_]+", name), "Invalid mesh name")
                file = "Unreal/Meshes/" + name + ".kwm"
                dest = "Inputs/" + file
                if dest not in arc.digests:
                    arc.add(pack, file, dest, expected=part["hash"], decode=unpack_input)
                check(arc.assets[dest] == part["hash"], "Overlapping mesh name")
    # Local authored art requires its own clearance. Only converted models ship here.
    rules(pack, arc, "Inputs/")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("target", choices=TARGETS.keys())
    args = parser.parse_args()
    label = TARGETS[args.target]
    folder = "KO-OP-Unreal" if label == "Unreal" else APP + "-" + label
    if label == "Unreal" and json.loads((OUT / "pc-ue/Unreal/World.json").read_bytes()).get("profile") == "atlas":
        folder += "-Korea"
    directory = OUT / "pc-export"
    directory.mkdir(parents=True, exist_ok=True)
    final = directory / (folder + ".zip")
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        output = Path(tmp) / final.name
        with zipfile.ZipFile(output, "w") as z:
            arc = Archive(z, folder)
            if label == "Unreal":
                unreal(arc)
            else:
                preview(args.target, arc)
            for name in ("LICENSE", "LICENSE-DATA.md", "NOTICE", "docs/ASSETS.md"):
                if "licenses/" + name not in arc.digests:
                    arc.add(ROOT, name, "licenses/" + name)
            if "docs/CLIENTS.md" not in arc.digests:
                arc.add(ROOT, "docs/CLIENTS.md")
            arc.checksums()
        with zipfile.ZipFile(output) as z:
            check(z.testzip() is None, "Invalid ZIP")
        output.replace(final)
    print("Verified", final.name, final.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
