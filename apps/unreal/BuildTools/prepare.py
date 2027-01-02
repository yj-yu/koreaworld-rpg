"""Local KO-OP Unreal development tools. No network, credentials or elevated access."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import math
import os
import platform
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import uuid
import zipfile
import zlib
from pathlib import Path

from editor_input import LIMIT as PACK_LIMIT, read_input
from review import VIEWS, check_capture, image_info
import visits

PROJECT = Path(__file__).resolve().parents[1]
UPROJECT = PROJECT / "KOOPWorld.uproject"
SYSTEM = platform.system()
TARGET = {"Darwin": "Mac", "Linux": "Linux", "Windows": "Win64"}.get(SYSTEM)
INPUT = PROJECT / "Inputs" / "Unreal"
if not INPUT.exists():
    INPUT = PROJECT.parents[1] / "out/pc-ue/Unreal"


def ensure(valid, reason):
    if not valid:
        raise ValueError(reason)


# The low seven bits of the top byte of a float32. 0x7f there says its exponent may be all ones.
TOP_BITS = bytes(b & 0x7f for b in range(256))


def finite_floats(data):
    """True if no little-endian float32 in data is infinite or NaN.

    A pack holds hundreds of millions of them. A Python step for each took half a minute before
    every launch. Only a number of 2**127 or more has 0x7f in the low bits of its top byte, so
    look at those bytes together and read the numbers themselves only where one shows up.
    """
    if b"\x7f" not in bytes(memoryview(data)[3::4]).translate(TOP_BITS):
        return True
    return all(math.isfinite(v) for v, in struct.iter_unpack("<f", data))


def indices_below(data, limit):
    """True if every little-endian uint32 in data is less than limit."""
    if sys.byteorder == "little" and len(data):
        return max(memoryview(data).cast("I")) < limit
    return all(i < limit for i, in struct.iter_unpack("<I", data))


def probe(*args):
    if not shutil.which(args[0]):
        return None
    try:
        result = subprocess.run(args, capture_output=True, text=True, timeout=12, check=True)
    except (OSError, subprocess.SubprocessError):
        return None
    return result.stdout.strip()


def hardware():
    ram = ""
    gpu = ""
    if SYSTEM == "Darwin":
        ram = probe("sysctl", "-n", "hw.memsize")
        gpu = probe("sysctl", "-n", "machdep.cpu.brand_string")
    elif SYSTEM == "Linux":
        info = Path("/proc/meminfo")
        if info.exists():
            ram = int(info.read_text().split("MemTotal:")[1].split()[0]) * 1024
        gpu = probe("nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader")
        if not gpu:
            pci = probe("lspci") or ""
            gpu = ", ".join(line for line in pci.splitlines() if "VGA" in line or "3D controller" in line)
    elif SYSTEM == "Windows":
        ram = probe("powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory")
        gpu = probe("powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_VideoController).Name")
    return {
        "system": SYSTEM, "architecture": platform.machine(), "cores": os.cpu_count(),
        "memoryGiB": round(int(ram) / 2**30, 1) if ram else None,
        "projectFreeGiB": round(shutil.disk_usage(PROJECT).free / 2**30, 1),
        "gpuOrChip": gpu or "unknown", "node": probe("node", "--version"),
        "xcode": probe("xcodebuild", "-version") if SYSTEM == "Darwin" else None,
        # Xcode ships a stand-in that is found even while the Metal Toolchain component is missing. Run it.
        "metalCompiler": probe("xcrun", "metal", "--version") is not None if SYSTEM == "Darwin" else None,
    }


def engine_bin(folder):
    candidates = {
        "Mac": ["Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor"],
        "Linux": ["Linux/UnrealEditor"],
        "Win64": ["Win64/UnrealEditor-Cmd.exe", "Win64/UnrealEditor.exe"],
    }
    for name in candidates.get(TARGET, ()):
        path = folder / "Engine/Binaries" / name
        if path.is_file():
            return path


def install_candidates():
    for base in [Path.home(), Path("/opt"), Path("/Users/Shared/Epic Games"),
                 Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Epic Games"]:
        for pattern in ("UE_5*", "UnrealEngine*", "Linux_Unreal_Engine*"):
            if base.exists():
                yield from base.glob(pattern)
    found = shutil.which("UnrealEditor")
    if found:
        # On Mac the executable is inside an app bundle.
        for ancestor in Path(found).resolve().parents:
            if ancestor.name == "Engine":
                yield ancestor.parent
                break


def find_engine(option):
    preferred = option or os.environ.get("UE_ROOT")
    if preferred:
        paths = [Path(preferred).expanduser()]
    else:
        paths = sorted(set(install_candidates()))
    candidates = []
    for folder in paths:
        if not (folder.is_dir() and engine_bin(folder)):
            continue
        try:
            version = engine_version(folder)
        except (OSError, ValueError, KeyError, TypeError):
            if preferred:
                raise
            continue
        if preferred:
            return folder.resolve()
        # Select numerically, so 5.10 takes precedence over 5.9. Prefer a
        # supported version to an incompatible or partial installation.
        candidates.append(((version[0] == 5 and version[1] >= 6, version), folder.resolve()))
    if candidates:
        return max(candidates, key=lambda row: row[0])[1]


def engine_version(root):
    ver = json.loads((root / "Engine/Build/Build.version").read_text(encoding="utf-8-sig"))
    return [int(ver[k]) for k in ("MajorVersion", "MinorVersion", "PatchVersion")]


def build_tools(root):
    batch = root / "Engine/Build/BatchFiles"
    return (batch / "Build.bat" if SYSTEM == "Windows" else batch / TARGET / "Build.sh",
            batch / ("RunUAT.bat" if SYSTEM == "Windows" else "RunUAT.sh"))


def release(text):
    return tuple(int(n) for n in (text.split(".") + ["0", "0"])[:3])


def xcode_limits(root):
    # The engine's build tool refuses an Xcode outside this range before it compiles anything.
    try:
        table = json.loads((root / "Engine/Config/Apple/Apple_SDK.json").read_text(encoding="utf-8-sig"))
        return table["MinVersion"], table["MaxVersion"], release(table["MinVersion"]), release(table["MaxVersion"])
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None


def has_rule(pack, name):
    # A custom --scene can supply data, never an adjacent program to execute.
    return (pack.resolve() == INPUT.resolve() and
            (INPUT.parent / "simulation/tools/pc" / name).is_file())


def diagnose(root, pack, profile):
    version = engine_version(root) if root else None
    builder, automation = build_tools(root) if root and TARGET else (None, None)
    info = {**hardware(), "unreal": version, "sceneReady": (pack / "World.json").is_file(),
            "profile": profile, "builder": bool(builder and builder.is_file()),
            "packager": bool(automation and automation.is_file()),
            "rules": has_rule(pack, "day.mjs")}
    notes = []
    if not info["sceneReady"]:
        notes.append("Run npm run pc:unreal in the checkout or extract the complete project.")
    if not version or version[0] != 5 or version[1] < 6:
        notes.append("Install UE 5.6 or newer 5.x or set UE_ROOT to its parent of Engine/.")
    elif not info["builder"]:
        notes.append("Check the installed engine build tools.")
    if SYSTEM == "Darwin" and not info["xcode"]:
        notes.append("Verify Xcode and its matching Metal toolchain before building.")
    elif SYSTEM == "Darwin" and not info["metalCompiler"]:
        notes.append("The Metal compiler does not run, so the editor closes at start. "
                     "Install it with xcodebuild -downloadComponent MetalToolchain.")
    found = re.match(r"Xcode (\d+(?:\.\d+){0,2})\b", info["xcode"] or "") if SYSTEM == "Darwin" else None
    limits = xcode_limits(root) if found and info["builder"] else None
    if limits and not limits[2] <= release(found.group(1)) <= limits[3]:
        notes.append(f"Xcode {found.group(1)} is outside the range this engine builds with, {limits[0]} to {limits[1]}. "
                     "Select a matching Xcode with xcode-select or install an engine that supports it.")
    if not info["node"] or not info["rules"]:
        notes.append("Live experiments need the simulation folder and Node. Two sample days remain available.")
    if profile in ("full", "realtime", "balanced", "cinematic") and 0 < (info["memoryGiB"] or 0) < 32:
        notes.append("Consider --profile mini first for this memory size.")
    return {**info, "notes": notes}


def check_districts(directory, paints, textures):
    ensure(isinstance(paints, list) and len(paints) <= 256, "Invalid district paint list")
    surfaces, codes = set(), set()
    for paint in paints:
        ensure(paint["twoSided"] is True and set(paint["maps"]) == {"albedo", "glow"} and
               all(m["uv"] == 0 for m in paint["maps"].values()) and
               paint["surfaceKey"] not in surfaces, "Invalid district paint")
        check_surface(directory, paint, textures)
        surfaces.add(paint["surfaceKey"])
        properties = paint["properties"]
        ensure(isinstance(properties, list) and len(properties) == 4, "Missing district finishes")
        for item in properties:
            rgb = item["emissive"]
            ensure(isinstance(rgb, list) and len(rgb) == 3 and
                   all(type(v) in (int, float) and 0 <= v <= 1 for v in [*rgb, item["metal"], item["rough"]]),
                   "Invalid district material")
        ensure(isinstance(paint["sites"], list) and 0 < len(paint["sites"]) <= 4096,
               "Invalid district count")
        for site in paint["sites"]:
            key, code, sheen = site["key"], site["code"], site["sheen"]
            ensure(re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", key) and type(code) is int and
                   code == int(hashlib.sha256(("district/" + key).encode()).hexdigest()[:6], 16) and
                   code not in codes and type(sheen) is int and 1 <= sheen <= 3 and len(codes) < 4096,
                   "Invalid district site")
            codes.add(code)


def check_palace_trees(trees, north_cm=0):
    ensure(isinstance(trees, list) and len(trees) <= 128, "Invalid palace tree list")
    for tree in trees:
        ensure(isinstance(tree, list) and len(tree) == 5 and all(type(n) in (float, int) for n in tree)
               and -100000 <= tree[0] <= north_cm and 0 <= tree[1] <= 100000 and abs(tree[2]) <= 400000
               and 0 < tree[3] <= 100 and abs(tree[4]) <= 180, "Invalid palace tree")


def check_bridge_grounds(slot, grounds, shell):
    ensure(slot != "gyeonghoeru" and isinstance(grounds, dict), "Unexpected bridge grounds")
    channel, axis, trees = (grounds.get(k) for k in ("channel", "axis", "trees"))
    ensure(isinstance(channel, list) and len(channel) == 3
           and all(type(n) in (float, int) and 0 < n < 32 for n in channel)
           and isinstance(axis, list) and len(axis) == 2
           and all(type(n) in (float, int) and abs(n) <= 1 for n in axis)
           and abs(sum(n*n for n in axis)-1) < 1e-5, "Invalid bridge frame")
    ensure(isinstance(trees, dict) and trees and trees.keys() <= {"zelk", "pine"}, "Unknown bridge trees")
    for rows in trees.values():
        check_palace_trees(rows)
        ensure(rows, "Empty bridge planting")
    deep = "cut" in grounds or "level" in grounds
    if deep:
        cut, level = grounds.get("cut"), grounds.get("level")
        ensure(isinstance(cut, list) and len(cut) == 10 and all(type(n) in (float, int) for n in cut)
               and all(type(n) is int and abs(n) <= 10000 for n in cut[:2])
               and type(level) in (float, int) and 0 < level < 4000
               and -100000 <= cut[6] <= 0 <= cut[7] <= 100000 and abs(cut[9]) <= 360
               and 0 < cut[8] - level*100 < 1400 and abs(cut[8]) <= 400000, "Invalid bridge cut")
        n, e, length, width = cut[2:6]
        c, s = axis
        dx, dz = abs(c)*length+abs(s)*width+1, abs(s)*length+abs(c)*width+1
        ensure(100 <= length <= 6000 and 100 <= width <= 2000 and -100000+dz <= n <= -dz
               and dx <= e <= 100000-dx and abs(channel[0]*100+1462-length) < 1
               and abs(channel[1]*100-16-width) < 1, "Channel outside palace cell")
    roles = ["bank", "path", "shrubs", "stream"] + (["lining"] if deep else [])
    names = ["palace-" + key + "-" + slot for key in roles]
    if slot != "changdeok-bridge" and grounds.get("names") == names + ["palace-label-" + slot]:
        names = grounds["names"]
    ensure(grounds.get("names") == names and len(shell) > len(names), "Incomplete bridge grounds")
    parts = shell[-len(names):]
    for i, (part, name) in enumerate(zip(parts, names)):
        label = i == len(roles)
        ensure(part.get("sourceNode") == name and part.get("material") == "prop"
               and part.get("twoSided") is (not deep or i != 3)
               and not ({"alpha", "palaceSurface", "surveyPaint", "pond", "lampTint", "vertexLight"} & part.keys())
               and isinstance(part.get("maps", {}), dict) and (not label or part["indices"] == 6)
               and set(part.get("maps", {})) == ({"albedo"} if label else set()), "Unexpected ground surface")
    ensure(parts[3]["indices"] == (72*20*6 if deep else 2*14*5*6), "Incomplete bridge water")
    if deep:
        ensure(parts[3].get("bridgeSurface") == "stream" and parts[4].get("bridgeSurface") == "lining"
               and parts[3].get("vertices") == 73*21 and parts[4]["indices"] >= parts[3]["indices"],
               "Incomplete bridge lining")
    return shell[:-len(names)]


def check_gate_grounds(slot, grounds, parts):
    ensure(isinstance(grounds, dict) and set(grounds) == {"trees", "names"}, "Unexpected gate grounds")
    don = slot == "donhwamun"
    kinds = {"zelk": 8} if don else {"zelk": 6, "gink": 6}
    trees = grounds["trees"]
    ensure(isinstance(trees, dict) and trees.keys() == kinds.keys(), "Unknown gate trees")
    for key, n in kinds.items():
        check_palace_trees(trees[key])
        ensure(len(trees[key]) == n, "Incomplete gate planting")
    roles = ["wall", "terrace" if don else "path"]
    if len(parts) == 3:
        roles.append("label")
    names = ["palace-" + role + "-" + slot for role in roles]
    ensure(grounds["names"] == names and len(parts) == len(names), "Incomplete gate approach")
    for name, role, part in zip(names, roles, parts):
        label = role == "label"
        ensure(part.get("sourceNode") == name and part.get("material") == "prop" and part.get("twoSided") is True
               and not ({"alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & part.keys())
               and isinstance(part.get("maps", {}), dict)
               and set(part.get("maps", {})) == ({"albedo"} if label else set())
               and (part["indices"] == 6 if label else part["indices"] >= 3*1000), "Unexpected gate ground surface")
    return []


def check_garden_grounds(slot, grounds, shell):
    ensure(slot == "seokjojeon" and isinstance(grounds, dict) and
           set(grounds) in ({"trees", "names"}, {"trees", "names", "flight"}), "Unexpected Seokjojeon garden")
    trees = grounds["trees"]
    ensure(isinstance(trees, dict) and set(trees) == {"pine", "zelk"}, "Unknown garden trees")
    for key, rows in trees.items():
        check_palace_trees(rows, 800 if key == "pine" else 0)
        ensure(len(rows) == 8, "Incomplete garden planting")
    ensure(isinstance(grounds["names"], list), "Invalid planting")
    hedge = "boxwood" if "palace-boxwood-" + slot in grounds["names"] else "shrubs"
    cast = "seals" if "palace-seals-" + slot in grounds["names"] else "bronze"
    names = ["palace-" + key + "-" + slot for key in (cast, hedge)]
    spray = "palace-spray-" + slot
    basin = "palace-basin-" + slot
    fixtures = grounds["names"]
    rim = "palace-coping-" + slot
    court = "palace-court-" + slot
    portico = "palace-portico-" + slot
    ashlar = "palace-ashlar-" + slot
    casements = "palace-casements-" + slot
    if fixtures == names + [spray, basin, rim, court, portico, ashlar, casements]:
        ensure(len(shell) > len(fixtures), "Missing museum behind the stonework")
        # One batch per finish. A stone has the open back of the
        # terrace variant. Each frame includes four mitred beads.
        for part, label, stride, triangles, limit in ((shell[-2], ashlar, 77, 84, 4800),
                                                       (shell[-1], casements, 288, 248, 128)):
            verts, count = part.get("vertices"), part.get("indices")
            ensure(type(verts) is int and type(count) is int, "Missing gallery section")
            units, rem = divmod(verts, stride)
            ensure(not rem and 0 < units <= limit and count == units * 3 * triangles
                   and part.get("sourceNode") == label and part.get("material") == "prop"
                   and part.get("nanite") is True and part.get("twoSided") is True
                   and part.get("metal") == (.68 if label == casements else 0)
                   and not ({"maps", "alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                             "vertexLight"} & part.keys()), "Incomplete gallery section")
        shell, fixtures = shell[:-2], fixtures[:-2]
    if fixtures == names + [spray, basin, rim, court, portico]:
        ensure(len(shell) > len(fixtures) and "flight" in grounds, "Missing museum front")
        shaft = shell[-1]
        verts, count = shaft.get("vertices"), shaft.get("indices")
        # One turned shaft, two courses of twelve leaves and eight
        # scrolls per column. Each part is a closed sphere topology.
        ensure(type(verts) is int and type(count) is int and 96000 < verts <= 220000
               and 6*verts-count == 12*6*(1+24+8) and verts % 6 == 0
               and shaft.get("sourceNode") == portico and shaft.get("material") == "prop"
               and shaft.get("nanite") is True and shaft.get("twoSided") is True
               and not ({"maps", "alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & shaft.keys()), "Incomplete museum columns")
        shell, fixtures = shell[:-1], fixtures[:-1]
    if "flight" in grounds:
        flight = grounds["flight"]
        ensure(fixtures == names + [spray, basin, rim, court] and isinstance(flight, list)
               and 4 <= len(flight) <= 32, "Missing stair support")
        for i, step in enumerate(flight):
            ensure(isinstance(step, list) and len(step) == 2 and all(type(n) in (float, int) for n in step)
                   and 1200 <= step[0] <= 2800 and 8 <= step[1] <= 400, "Invalid tread")
            if i:
                ensure(21 < step[0]-flight[i-1][0] < 42 and 8 < flight[i-1][1]-step[1] < 24,
                       "Broken stair flight")
        ensure(flight[-1][1] < 24, "Missing bottom step")
    if fixtures == names + [spray, basin, rim, court]:
        ensure(len(shell) > len(names) + 4, "Missing palace landing")
        top = shell[-1]
        count = top.get("indices")
        ensure(type(count) is int, "Missing landing stones")
        blocks, rem = divmod(count, 86 * 3)
        ensure(not rem and 100 <= blocks <= 4096 and top.get("vertices") == blocks * 81
               and top.get("sourceNode") == court and top.get("material") == "prop"
               and top.get("nanite") is True and top.get("twoSided") is True
               and not ({"maps", "alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & top.keys()), "Incomplete landing")
        shell, fixtures = shell[:-1], fixtures[:-1]
    coping = None
    if fixtures == names + [spray, basin, rim]:
        ensure(len(shell) > len(names) + 3, "Missing garden coping")
        coping = shell[-1]
        ensure(coping.get("sourceNode") == rim and coping.get("material") == "prop"
               and coping.get("nanite") is True and coping.get("twoSided") is True
               and not ({"maps", "alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & coping.keys()), "Unexpected garden coping")
        shell, fixtures = shell[:-1], fixtures[:-1]
    if fixtures == names + [spray, basin]:
        ensure(cast == "seals" and len(shell) > len(names) + 2, "Missing garden basin")
        part = shell[-1]
        # A simple N-corner pool with shared midpoints has 3N-3 vertices
        # and 4(N-2) faces. Two 160-sided dishes complete the same batch.
        vertices = part.get("vertices")
        ensure(type(vertices) is int, "Missing basin geometry")
        corners, tail = divmod(vertices - 319, 3)
        ensure(not tail and 3 <= corners < 50 and part.get("indices") == (4 * corners + 312) * 3
               and part.get("sourceNode") == basin and part.get("material") == "prop"
               and part.get("twoSided") is False and part.get("nanite") is False
               and not ({"maps", "alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & part.keys()), "Unexpected garden water")
        if coping is not None:
            # Three quads per run, plus one or more 84-face capstones.
            count = coping.get("indices")
            ensure(type(count) is int, "Missing coping indices")
            stones, rem = divmod(count - 18 * corners, 252)
            ensure(not rem and corners <= stones <= 1024 and coping.get("vertices") == 12 * corners + 77 * stones,
                   "Incomplete garden coping")
        shell, fixtures = shell[:-1], fixtures[:-1]
    if fixtures == names + [spray]:
        ensure(len(shell) > len(names) + 1, "Missing fountain")
        part = shell[-1]
        # Every nozzle has 33 rings of 11 vertices, with an optional
        # 24-sided splash disk. Accept changes to the web nozzle layout.
        verts, count = part.get("vertices"), part.get("indices")
        ensure(type(verts) is int and type(count) is int, "Missing spray geometry")
        streams, rem = divmod(25 * count - 72 * verts, 25 * 1920 - 72 * 363)
        disks, tail = divmod(verts - streams * 363, 25)
        ensure(not rem and not tail and 0 < streams <= 256 and 0 <= disks <= streams,
               "Incomplete garden spray")
        ensure(part.get("sourceNode") == spray and part.get("material") == "prop" and part.get("twoSided") is False
               and part.get("nanite") is False and part.get("alpha") == "Blend"
               and not ({"maps", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & part.keys()), "Unexpected garden spray")
        shell = shell[:-1]
    else:
        ensure(fixtures == names, "Unknown garden fixtures")
    ensure(len(shell) > len(names), "Incomplete garden")
    for name, part in zip(names, shell[-len(names):]):
        ensure(part.get("sourceNode") == name and part.get("material") == "prop" and part.get("twoSided") is True
               and part.get("nanite") is True and part["indices"] >= 1536
               and not ({"maps", "alpha", "bridgeSurface", "palaceSurface", "surveyPaint", "pond", "lampTint",
                         "vertexLight"} & part.keys()), "Unexpected garden surface")
    if cast == "seals":
        # The turned plinths, fittings and figures are sealed shells.
        bronze = shell[-len(names)]
        verts, count = bronze.get("vertices"), bronze["indices"]
        ensure(type(verts) is int and type(count) is int and 0 < verts <= 160000,
               "Missing fountain casting")
        components, rem = divmod(6 * verts - count, 12)
        ensure(not rem and 0 < components <= 1024 and bronze.get("metal") == .68,
               "Incomplete fountain casting")
    if hedge == "boxwood":
        # Each closed ring bed has twice as many triangles as vertices.
        # A blade adds five vertices and four triangles, at most one per root.
        verts, count = shell[-1].get("vertices"), shell[-1]["indices"]
        ensure(type(verts) is int and type(count) is int, "Missing garden geometry")
        blades, rem = divmod(6 * verts - count, 18)
        ensure(not rem and 0 < blades <= verts - 5 * blades <= 230000, "Incomplete garden hedge")
    return shell[:-len(names)]


def check_garden_entry(entrance, shell, art):
    # The display and stone, wood and brass are the browser exhibition.
    # The last three KHS parts are unquantised fragments of the real door.
    fields = {"hinges", "lamp", "reach", "removed", "names"}
    ensure(isinstance(entrance, dict) and set(entrance) in (fields, fields | {"captions"})
           and type(entrance["removed"]) is int and 0 < entrance["removed"] <= 65536,
           "Missing palace entrance")
    if "captions" in entrance:
        cues = entrance["captions"]
        names = {"title", "story", "climb", "approach", "pass", "open", "close", "hide", "read"}
        ensure(isinstance(cues, dict) and set(cues) == {"ko", "en"}, "Missing hall captions")
        for lang in cues.values():
            ensure(isinstance(lang, dict) and set(lang) == names, "Incomplete hall guide")
            for key, text in lang.items():
                ensure(isinstance(text, str) and 0 < len(text) <= (300 if key == "story" else 90)
                       and text.isprintable(), "Invalid hall caption")
    pins = entrance["hinges"]
    ensure(isinstance(pins, list) and len(pins) == 2, "Missing door hinge")
    for at in [*pins, entrance["lamp"]]:
        ensure(isinstance(at, list) and len(at) == 3
               and all(type(x) in (int, float) and abs(x) < 8000 for x in at), "Invalid entrance placement")
    ensure(120 < math.dist(*pins) < 500 and pins[0][1] < pins[1][1] and abs(pins[0][2]-pins[1][2]) < .1
           and type(entrance["reach"]) in (int, float) and 0 < entrance["reach"] <= 2400,
           "Invalid entrance dimensions")
    names = ["palace-entry-" + k + "-seokjojeon" for k in ("stone", "wood", "brass", "panels")]
    count = 4 if entrance["names"] == names else 3
    ensure(entrance["names"] == names[:count] and len(shell) > count and len(art) >= 4,
           "Missing vestibule")
    for i, (name, part) in enumerate(zip(names, shell[-count:])):
        n, v = part.get("indices"), part.get("vertices")
        ensure(part.get("sourceNode") == name and part.get("material") == "prop"
               and part.get("twoSided") is True and part.get("nanite") is False
               and type(n) is int and type(v) is int and 0 < n < 1536 and n * 2 == v * 3
               and not ({"alpha", "surveyPaint", "vertexLight", "pond", "bridgeSurface", "lampTint"} & part.keys()),
               "Invalid vestibule surface")
        if i == 3:
            ensure(n == 18 and isinstance(part.get("maps"), dict) and set(part["maps"]) == {"albedo"},
                   "Invalid exhibition")
        else:
            ensure(n % 36 == 0 and "maps" not in part, "Invalid room joinery")
    for side, part in zip(("reveal", "left", "right"), art[-3:]):
        n = part.get("indices")
        ensure(part.get("sourceNode") == "palace-door-" + side + "-seokjojeon"
               and part.get("nanite") is False and part.get("material") == "prop"
               and type(n) is int and 0 < n < 65536 and not n % 3 and part.get("vertices") == n
               and "alpha" not in part and part.get("surveyPaint") == art[-1].get("surveyPaint")
               and part.get("maps") == art[-1].get("maps"), "Invalid doorway")
    ensure(sum(p["indices"] for p in art[-3:]) >= 3 * entrance["removed"], "Incomplete doorway cut")
    return shell[:-count]


def check_palace_survey(group, variant):
    parts = variant["parts"]
    marked = [i for i, part in enumerate(parts) if "surveyPaint" in part]
    channel = [p.get("bridgeSurface") for p in parts if "bridgeSurface" in p]
    if not marked and "palaceSurvey" not in variant:
        ensure(not channel, "Unexpected bridge surface")
        return
    survey = variant.get("palaceSurvey")
    base = group["variants"][-1]
    slots = {"models/procedural/seokjojeon": "seokjojeon",
             "models/heroes/palace-gate-daehanmun": "daehanmun",
             "models/heroes/palace-gate-donhwamun": "donhwamun",
             "models/heroes/palace-gyeongbokgung": "gyeonghoeru",
             "models/heroes/palace-changdeokgung": "changdeok-bridge",
             "models/heroes/changgyeonggung": "okcheongyo",
             "models/heroes/palace-deoksugung": "deoksu-bridge"}
    slot = slots.get(group.get("id"))
    ensure(slot and group.get("category") == "prop"
           and variant["tier"] == "detail" and not ({"package", "baseHash"} & variant.keys())
           and base["tier"] == "base" and isinstance(survey, dict) and survey.get("name") == slot
           and isinstance(survey.get("model"), str) and re.fullmatch("[a-f0-9]{64}", survey["model"])
           and survey.get("base") == base["sourceHash"] and "KOGL Type 1" in variant.get("license", "")
           and "Korea Heritage Service" in variant.get("credit", ""), "Invalid palace survey")
    gate = slot in ("daehanmun", "donhwamun")
    complete_gate = gate and "grounds" not in survey
    count, removed = survey.get("count"), survey.get("removed")
    ensure(type(count) is int and count > 0 and (count == len(parts) if complete_gate else count < len(parts))
           and marked == list(range(len(parts)-count, len(parts)))
           and type(removed) is int, "Invalid survey ranges")
    shell, art = parts[:-count], parts[-count:]
    doors = [p for p in parts if str(p.get("sourceNode", "")).startswith("palace-door-")]
    if "entrance" in survey:
        ensure(slot == "seokjojeon" and "grounds" in survey and len(doors) == 3, "Unexpected palace door")
        shell = check_garden_entry(survey["entrance"], shell, art)
    else:
        ensure(not doors, "Missing palace hinges")
    if "grounds" in survey:
        verify_grounds = check_gate_grounds if gate else check_bridge_grounds
        if slot == "seokjojeon":
            verify_grounds = check_garden_grounds
        shell = verify_grounds(slot, survey["grounds"], shell)
    if slot == "deoksu-bridge":
        # This site adds a bridge with a single batch of 70 approach slabs.
        # No original mesh should be cut or interchanged in this palace.
        ensure(removed == 0 and len(shell) == len(base["parts"]) + 1
               and all(a["hash"] == b["hash"] for a, b in zip(shell, base["parts"]))
               and shell[-1].get("sourceNode") == "palace-join-deoksu-bridge"
               and shell[-1]["indices"] == 70*36, "Incomplete Deoksugung approach")
    else:
        ensure(removed > 0 and sum(p["indices"] for p in shell) + 3*removed ==
               sum(p["indices"] for p in base["parts"]), "Incomplete survey cut")
    ensure(channel == (["stream", "lining"] if "cut" in survey.get("grounds", {}) else []),
           "Unexpected bridge channel")
    ensure(len({p["hash"] for p in art}) == count, "Duplicated survey geometry")
    bridge = not gate and slot not in ("gyeonghoeru", "seokjojeon")
    for part in art:
        paint, maps = part["surveyPaint"], part.get("maps")
        ensure(isinstance(paint, dict) and isinstance(paint.get("name"), str)
               and isinstance(maps, dict) and "albedo" in maps, "Missing survey paint")
        if slot == "seokjojeon":
            name = paint["name"]
            ensure(set(paint) == {"name", "tint", "hall"} and paint["hall"] == slot
                   and re.fullmatch(r"MI_SJJ_[A-Za-z0-9_]{1,89}", name)
                   and {"albedo", "orm"} <= maps.keys() <= {"albedo", "normal", "orm", "ao", "glow"}
                   and ("normal" in maps or name == "MI_SJJ_Roof01b")
                   and maps.get("glow", maps["albedo"]) == maps["albedo"]
                   and part.get("alpha") == ("Mask460000" if name == "MI_SJJ_Lamp01a" else None)
                   and part.get("nanite") is (part["indices"] >= 1536 and part not in doors), "Invalid Seokjojeon finish")
        elif gate:
            ensure(set(paint) == {"gate", "name", "tint"} and paint["gate"] == slot
                   and re.fullmatch(r"MI_(?!KHL_|SJJ_)[A-Za-z0-9_]{1,93}", paint["name"])
                   and (set(maps) == {"albedo"} or
                        {"albedo", "normal", "orm"} <= maps.keys() <= {"albedo", "normal", "orm", "ao"})
                   and "alpha" not in part and part.get("nanite") is (part["indices"] >= 1536),
                   "Invalid measured palace gate")
        elif bridge:
            ensure(not ({"gate", "hall"} & paint.keys()) and paint.get("bridge") == slot and re.fullmatch(r"MI_(?!KHL_|SJJ_)[A-Za-z0-9_]{1,93}", paint["name"])
                   and {"normal", "orm"} <= maps.keys() <= {"albedo", "normal", "orm", "ao"}
                   and "alpha" not in part, "Invalid palace bridge surface")
        else:
            ensure(not ({"bridge", "gate", "hall"} & paint.keys()) and re.fullmatch(r"MI_KHL_[A-Za-z0-9_]{1,89}", paint["name"])
                   and set(maps) <= {"albedo", "normal", "glow"}
                   and maps.get("glow", maps["albedo"]) == maps["albedo"]
                   and part.get("alpha") == ("Blend" if "Doorpaper" in paint["name"] else None),
                   "Invalid Gyeonghoeru surface")
        ensure(isinstance(paint.get("tint"), list) and len(paint["tint"]) == 3
               and all(type(v) in (float, int) and 0 <= v <= 4 for v in paint["tint"])
               and part.get("material") == "prop" and part.get("twoSided") is True
               and not ({"palaceSurface", "shrineBounce", "lampRamp", "vertexLight", "seatPlan",
                         "paneGrid", "yardSlot", "officeBands", "lobby", "lettering"} & part.keys()),
               "Invalid survey material")


def check_palace_ink(directory, model, variant, textures):
    marked = [part for part in variant["parts"] if "palaceInk" in part]
    if not marked:
        return
    ensure(len(marked) == 2 and all(part.get("nanite") is True for part in marked)
           and sorted(str(p.get("palaceSurface")) for p in marked) == ["Bronze_Gold", "Timber_Dancheong"],
           "Missing palace tablet or frame")
    for part in marked:
        check_palace(model, variant["tier"], part)
    entry = marked[0]["palaceInk"]
    ensure(isinstance(entry, dict) and set(entry) == {"name", "hash"} and entry == marked[1]["palaceInk"]
           and isinstance(entry["hash"], str) and re.fullmatch("[a-f0-9]{64}", entry["hash"])
           and entry["name"] == "T_1_" + entry["hash"][:24], "Invalid palace ink")
    path = directory / "Textures" / (entry["name"] + ".kwt")
    header = struct.pack("<4sIIIII", b"KWT1", 1024, 256, 1, 1, 1)
    expected = len(header) + 4*1024*256
    data = read_input(path, expected)
    ensure(len(data) == expected, "Invalid palace tablet dimensions")
    ensure(data.startswith(header) and hashlib.sha256(data).hexdigest() == entry["hash"]
           and textures.setdefault(path, (entry["hash"], 1)) == (entry["hash"], 1), "Invalid palace mask")


def check_tower_light(directory, part, textures):
    entry = part["towerLight"]
    maps = part.get("maps", {})
    ensure(isinstance(entry, dict) and set(entry) == {"name", "hash"} and
           isinstance(entry["hash"], str) and re.fullmatch("[a-f0-9]{64}", entry["hash"]) and
           entry["name"] == "T_1_" + entry["hash"][:24] and part.get("nanite") is True and
           part.get("twoSided") is False and part["material"] == "prop" and
           not ({"paneGrid", "alpha"} & part.keys()) and set(maps) == {"albedo", "glow", "normal", "orm"}
           and all(m.get("uv") == 0 for m in maps.values()), "Invalid tower light")
    path = directory / "Textures" / (entry["name"] + ".kwt")
    header = struct.pack("<4sIIIII", b"KWT1", 16, 2048, 1, 1, 1)
    expected = len(header) + 4*16*2048
    data = read_input(path, expected)
    ensure(len(data) == expected, "Invalid tower mask dimensions")
    ensure(data.startswith(header) and hashlib.sha256(data).hexdigest() == entry["hash"] and
           textures.setdefault(path, (entry["hash"], 1)) == (entry["hash"], 1), "Invalid tower mask")


def check_library(directory, data, textures):
    if "surfaceLibrary" not in data and "libraryKey" not in data:
        return None
    # width, height, KWT decoder mode and address mode. Only the store
    # interiors are colour images. Never gamma-correct the packed channels.
    specs = {"ScanTint": (2048,2048,1,1), "ScanRelief": (2048,2048,1,1),
             "Turf": (512,512,1,0), "StreetGrain": (512,512,1,0),
             "StreetPBR": (256,256,1,0), "StreetWear": (512,512,1,0),
             "RoadAge": (1024,1024,1,0), "ShopRooms": (864,800,0,1),
             "ExteriorFinish": (1024,1024,1,1)}
    maps = data.get("surfaceLibrary", {})
    ensure(isinstance(maps, dict) and set(maps) == set(specs), "Incomplete surface library")
    revision = []
    for name in sorted(specs):
        w,h,mode,address = specs[name]
        entry = maps[name]
        digest = entry["hash"]
        ensure(re.fullmatch("[a-f0-9]{64}", digest) and entry["name"] == "T_1_" + digest[:24],
               "Invalid surface library name")
        path = directory / "Textures" / (entry["name"] + ".kwt")
        # KZP1 stores the same KWT1 bytes. The address and revision use
        # the decoded texture, including its sampler modes.
        raw = read_input(path, 24 + 4*w*h)
        ensure(len(raw) == 24 + 4*w*h and hashlib.sha256(raw).hexdigest() == digest and
               struct.unpack_from("<4sIIIII",raw) == (b"KWT1",w,h,mode,address,address),
               "Incorrect surface library texture " + name)
        textures[path] = (digest, mode)
        revision.append(name + "/" + digest)
    key = hashlib.sha256("|".join(revision).encode()).hexdigest()[:24]
    ensure(data.get("libraryKey") == key, "Stale surface library revision")
    return key


def check_surface(directory, part, textures):
    slots = {"albedo": 3 if "lettering" in part else 0, "glow": 0, "normal": 2, "orm": 1, "ao": 1}
    maps = part.get("maps")
    if "lobby" in part:
        ensure(part["lobby"] is True and part.get("material") == "prop" and part.get("sourceNode") == "Jamsil_Curtain"
               and not ({"officeBands", "paneGrid", "alpha", "seatPlan", "yardSlot", "windbreak"} & part.keys())
               and set(maps or {}) == {"albedo", "glow", "normal", "orm"}
               and all(isinstance(m, dict) and m.get("uv") == 0 for m in maps.values())
               and maps["albedo"].get("hash") != maps["glow"].get("hash"), "Invalid lobby surface")
    if "officeBands" in part:
        bands = part["officeBands"]
        ensure(isinstance(bands, list) and len(bands) == 48 and
               all(type(v) is int and 0 <= v < 128 and ((v & 63) == 9 or 20 <= (v & 63) <= 51) for v in bands)
               and "alpha" not in part and "paneGrid" not in part and set(maps or {}) == {"albedo", "glow"}
               and maps["albedo"]["uv"] == 0 and maps["glow"]["uv"] == 1
               and maps["albedo"]["hash"] == maps["glow"]["hash"], "Invalid office strip")
    if "paneRail" in part:
        ensure("paneGrid" in part and type(part["paneRail"]) in (int, float), "Invalid pane rail")
    if "paneGrid" in part:
        grid = part["paneGrid"]
        ensure(isinstance(grid, list) and len(grid) == 4 and
               all(type(v) in (float, int) and 0 < v <= .5 for v in grid) and
               "alpha" not in part and set(maps or {}) == {"albedo", "glow"} and
               all(item.get("uv") == 0 for item in maps.values()), "Invalid pane grid")
        if "paneRail" in part:
            ensure(2*grid[3] < part["paneRail"] < 1-2*grid[3], "Invalid pane rail")
    if maps is None:
        ensure("surfaceKey" not in part, "Unexpected surface key")
        return ""
    ensure(part["material"] == "prop" and maps and not set(maps).difference(slots) and
           math.isfinite(part["normalScale"]) and 0 <= part["occlusion"] <= 1, "Invalid PBR inputs")
    signature = []
    for slot, mode in slots.items():
        if slot not in maps:
            signature.append("")
            continue
        entry = maps[slot]
        digest, uv = entry["hash"], entry["uv"]
        ensure(re.fullmatch("[a-f0-9]{64}", digest) and entry["name"] == "T_1_" + digest[:24]
               and uv in (0, 1) and (slot != "normal" or not uv), "Invalid PBR map")
        signature.append(digest + "/" + str(uv))
        path = directory / "Textures" / (entry["name"] + ".kwt")
        if path not in textures:
            payload = read_input(path)
            ensure(hashlib.sha256(payload).hexdigest() == digest, "Texture changed " + path.name)
            magic, w, h, kind, s, t = struct.unpack_from("<4sIIIII", payload)
            if kind == 3:
                ensure(w == 4096 and h in (4096, 8192) and s == t == 1, "Invalid lettering sheet")
            ensure(magic == b"KWT1" and 0 < w <= 8192 and 0 < h <= 8192 and
                   s <= 2 and t <= 2 and len(payload) == 24 + (1 if kind == 3 else 4)*w*h, "Invalid texture data")
            textures[path] = (digest, kind)
        ensure(textures[path] == (digest, mode), "Incorrect colour space or normal convention")
        if (("officeBands" in part or "windbreak" in part) and slot == "albedo") or (
                "lobby" in part and slot in ("albedo", "glow")):
            ensure(read_input(path).startswith(struct.pack("<4sII", b"KWT1", 1024, 1024)), "Invalid atlas dimensions")
    key = hashlib.sha256("|".join(signature).encode()).hexdigest()[:24]
    ensure(part["surfaceKey"] == key, "Outdated material binding")
    return "_P" + key


def check_pane_tags(payload, nv):
    """UV1 uses positive bay coordinates. Other islands must be exactly zero."""
    flags = bytearray()
    view = memoryview(payload)
    for x, y in struct.iter_unpack("<32x2f16x", view[16:16+56*nv]):
        ensure((x == 0 and y == 0) or (1 < x <= 131 and 1 < y <= 131), "Invalid pane tag")
        flags.append(int(x > 0))
    seen = False
    for a, b, c in struct.iter_unpack("<III", view[16+56*nv:]):
        ensure(flags[a] == flags[b] == flags[c], "Mixed pane triangle")
        seen |= bool(flags[a])
    ensure(seen, "Missing pane triangles")


def check_water(payload, nv, seams):
    for row in struct.iter_unpack("<14f", memoryview(payload)[16:16+56*nv]):
        north, east, elevation = row[:3]
        depth = row[6]
        drift = row[8:10]
        speed = math.hypot(*drift)
        ensure(speed <= .581 and (not speed or depth > 0), "Invalid surface drift")
        if depth <= 0:
            continue
        point = (round(north), round(east), round(elevation))
        ensure(seams.setdefault(point, drift) == drift, "Inconsistent flow on tile boundary")


def check_lenses(group):
    if "lenses" not in group:
        return
    lens = group["lenses"]
    ensure(group["category"] == "actor" and group["id"].startswith(("fleet/", "traffic/"))
           and isinstance(lens, dict) and set(lens) == {"head", "tail", "power"}, "Invalid vehicle optics")
    ensure(type(lens["power"]) in (int, float) and 0 < lens["power"] <= 1, "Invalid lamp power")
    for kind, direction in (("head", -1), ("tail", 1)):
        p = lens[kind]
        ensure(isinstance(p, list) and len(p) == 3 and
               all(type(v) in (int, float) and abs(v) < 3000 for v in p) and math.hypot(*p) < 3000 and
               p[0]*direction > 0 and p[1] >= 0 and p[2] > 0, "Invalid " + kind + " lamp position")


def check_flight(group, variant):
    anchors = {}
    for part in variant["parts"]:
        if "flight" not in part and "powered" not in part:
            continue
        ensure(group["category"] == "actor" and group["id"] == "crowd/sky_suit"
               and variant["tier"] in ("detail", "ultra") and part["material"] == "prop"
               and "vehicleLamp" not in part and "wheel" not in part
               and type(part.get("powered", False)) is bool, "Unexpected suit part")
        if "flight" not in part:
            continue
        joint = part["flight"]
        ensure(isinstance(joint, dict) and set(joint) == {"kind", "pivot"}
               and joint["kind"] in ("jet", "shoulder", "hip"), "Invalid suit joint")
        p = joint["pivot"]
        ensure(isinstance(p, list) and len(p) == 3 and
               all(type(n) in (int, float) and math.isfinite(n) for n in p), "Invalid flight pivot")
        target = {"jet": [24.5, 12.2, 94], "shoulder": [0, 28.3, 143.5], "hip": [0, 11.5, 89.3]}[joint["kind"]]
        ensure(math.dist([p[0], abs(p[1]), p[2]], target) <= .2, "Flight pivot moved")
        key = joint["kind"], p[1] > 0
        ensure(anchors.setdefault(key, p) == p, "Inconsistent flight pivot")
    ensure(not anchors or len(anchors) == 6, "Incomplete sky suit rig")


def check_vehicle(group, variant):
    wheels = {}
    for part in variant["parts"]:
        if "vehicleLamp" not in part and "wheel" not in part:
            continue
        key = group["id"]
        ensure(group["category"] == "actor" and key.startswith(("fleet/", "traffic/")) and
               variant["tier"] != "base" and part["material"] == "prop", "Misplaced vehicle part")
        if "vehicleLamp" in part:
            ensure(key.startswith("fleet/") and "wheel" not in part
                   and part["vehicleLamp"] in ("head", "tail"), "Invalid vehicle lamp")
            continue
        joint = part["wheel"]
        ensure(isinstance(joint, dict) and set(joint) == {"pivot", "spin", "steer"}
               and type(joint["spin"]) is bool and type(joint["steer"]) is bool,
               "Bad wheel definition")
        p = joint["pivot"]
        ensure(isinstance(p, list) and len(p) == 3 and all(
            type(x) in (int, float) and math.isfinite(x) and abs(x) < 10000 for x in p)
            and 0 < p[2] < 500, "Expected a local wheel pivot in cm")
        row = wheels.setdefault(tuple(p), [joint["steer"], False])
        ensure(row[0] == joint["steer"], "Wheel and caliper disagree on steering")
        row[1] |= joint["spin"]
    if wheels:
        ensure(len(wheels) >= 2 and all(row[1] for row in wheels.values()), "Missing rolling parts")


def light_level(x):
    return type(x) in (float, int) and 0 <= x <= 3.4028234663852886e38


def check_palace(model, tier, part):
    names = ("Stone_Granite", "Timber_Dancheong", "Roof_Giwa", "Bronze_Gold", "Night_Emissive")
    ensure(model == "models/heroes/changdeokgung" and tier == "base" and part.get("material") == "prop"
           and part.get("twoSided") is True and part.get("palaceSurface") in names
           and "lampTint" in part and "lampPower" in part
           and not ({"maps", "vertexLight", "lampRamp", "alpha", "shrineBounce"} & part.keys()),
           "Invalid Injeongjeon material")
    check_light(part)


def check_shrine_light(model, tier, part):
    if part.get("shrineSurface") == "Stone_Granite":
        ensure(model == "models/heroes/jongmyo" and tier == "base" and part.get("material") == "prop"
               and part.get("twoSided") is True and not ({"alpha", "maps", "lampTint", "lampRamp",
               "vertexLight", "palaceSurface", "shrineBounce"} & part.keys()), "Invalid Jongmyo paving")
        return
    values = part.get("shrineBounce")
    if "shrineSurface" in part:
        ensure(part["shrineSurface"] in ("Timber_Dancheong", "Roof_Giwa"), "Invalid Jeongjeon surface")
    ensure(model == "models/heroes/jongmyo" and tier == "base" and part.get("material") == "prop"
           and part.get("twoSided") is True and part.get("vertexLight") == "always"
           and not ({"alpha", "maps", "lampRamp"} & part.keys())
           and isinstance(values, list) and len(values) == 5
           and all(type(v) in (int, float) and -8 <= v <= 8 for v in values)
           and math.hypot(*values[:3]) >= .001 and min(values[3:]) >= 0, "Invalid Jongmyo bounce")


def check_light(record, site=False, *, placements=()):
    if site:
        if "light" not in record:
            return
        light = record["light"]
        ensure(isinstance(light, dict), "Missing landmark lighting")
        values, power = light.get("ramp"), light.get("power", 1)
    else:
        if not any(key in record for key in ("lampTint", "lampPower", "lampRamp", "vertexLight")):
            return
        values, power = record.get("lampTint"), record.get("lampPower")
        if "vertexLight" in record:
            ensure(record["vertexLight"] in ("always", "night"), "Invalid vertex lighting")
        if "lampRamp" in record:
            check_light({"light": {"ramp": record["lampRamp"], "power": power}}, site=True)
    ensure(isinstance(values, list) and len(values) == 3 and all(light_level(v) for v in values)
           and light_level(power) and all(light_level(v * power) for v in values),
           "Invalid landmark lighting")
    if not site and "lampRamp" in record:
        ensure(all(light_level(v * power * k) for v in values for k in record["lampRamp"]),
               "Invalid landmark lighting")
    elif not site and "vertexLight" in record:
        # BindSiteLight uses the placement clock for vertex paint without
        # a procedural lampRamp. Every instance must supply a valid clock.
        ensure(placements and record["vertexLight"] == "always" and record.get("material") == "prop"
               and "maps" not in record, "Invalid vertex lighting")
        for placement in placements:
            ensure("light" in placement, "Missing vertex lighting schedule")
            check_light(placement, site=True)
            light = placement["light"]
            strength = light.get("power", power)
            ensure(all(light_level(v * (strength * k)) for v in values for k in light["ramp"]),
                   "Invalid vertex lighting")


def check_supporters(rows, part, groups):
    seated = part.get("seated")
    ensure(isinstance(seated, list) and len(seated) == 1
           and all(isinstance(k, str) and re.fullmatch("[0-9a-f]{24}", k) for k in seated), "Invalid seated group")
    known = {p["hash"][:24] for g in groups if re.fullmatch("crowd/[a-z0-9-]+_2[4-7]", g.get("id", ""))
             for v in g["variants"] if v["tier"] == "base" for p in v["parts"]
             if p.get("sourceNode") == g["id"] and p.get("twoSided") and p.get("material") == "prop"}
    ensure(set(seated) <= known and part.get("wardrobe") == hashlib.sha256("/".join(seated).encode()).hexdigest()[:24],
           "Stale seated citizen")

    ensure(isinstance(rows, str) and 0 < len(rows) <= 436908, "Invalid supporter batch")
    data = base64.b64decode(rows, validate=True)
    ensure(0 < len(data) <= 20*16384 and len(data) % 20 == 0, "Invalid supporter count")
    for x, y, z, _, u, v, rise in struct.iter_unpack("<fffHHHH", data):
        ensure(u < 512 and u % 64 == 32 and v < 512 and v % 128 == 64 and 1400 <= rise <= 1800, "Invalid supporter atlas")
        ensure(abs(x) < 16000 and abs(y) < 16000 and 0 <= z < 6000, "Invalid supporter pose")


def check_seats(directory, digest, expected=None):
    ensure(isinstance(digest, str) and re.fullmatch(r"[a-f0-9]{64}", digest), "Invalid seat plan")
    path = directory / "Meshes" / (digest + ".kst")
    ensure(path.is_file() and 40 <= path.stat().st_size <= 16 + 8*4096 + 18*131072 + 2*65540,
           "Missing seat plan")
    data = path.read_bytes()
    magic, count, blocks, stride = struct.unpack_from("<4sIII", data)
    start = 16 + 8*blocks
    end = start + stride*count
    ensure(hashlib.sha256(data).hexdigest() == digest and (magic, stride) in ((b"KST1", 16), (b"KST2", 18))
           and 0 < count <= 131072 and (expected is None or count == expected)
           and 0 < blocks <= 4096 and end <= len(data),
           "Broken seat plan")
    seen = set()
    cursor = start
    for x, y, z, n in struct.iter_unpack("<hhhH", data[16:start]):
        ensure(0 < n <= 4096 and -16 <= min(x, y, z) and max(x, y, z) < 16
               and cursor + stride*n <= end and (x, y, z) not in seen, "Invalid seating block")
        seen.add((x, y, z))
        positions = set()
        fmt = "<HHH8xHH" if stride == 18 else "<HHH8xH"
        for a, b, c, plate, *width in struct.iter_unpack(fmt, data[cursor:cursor+stride*n]):
            ensure(not width or 16384 <= width[0] <= 49152, "Invalid chair width")
            ensure(plate < 64 and (a, b, c) not in positions, "Invalid or duplicate chair")
            positions.add((a, b, c))
        cursor += stride*n
    ensure(cursor == end, "Incomplete seat plan")
    if magic == b"KST2":
        previous = 65536
        for _ in range(2):
            ensure(cursor + 20 <= len(data), "Missing chair level")
            size, tag, nv, ni, fields = struct.unpack_from("<I4sIII", data, cursor)
            cursor += 4
            ensure(size <= 65536 and size == 16 + 56*nv + 4*ni and cursor + size <= len(data)
                   and tag == b"KWM1" and fields == 14 and nv and 0 < ni < previous and ni % 3 == 0,
                   "Invalid chair level")
            indices = cursor + 16 + 56*nv
            ensure(finite_floats(data[cursor+16:indices])
                   and indices_below(memoryview(data)[indices:cursor+size], nv), "Invalid chair geometry")
            previous = ni
            cursor += size
    ensure(cursor == len(data), "Unexpected seat data")
    return magic


def check_dome_signs(payload, nv):
    # In the game, paint callbacks also assign the atlas rectangles.
    # Missing callbacks leave a valid PNG but every sign samples one pixel.
    ensure(nv > 0 and nv % 4 == 0, "Missing dome signage")
    for i in range(0, nv, 4):
        corners = {struct.unpack_from("<ff", payload, 40 + (i+j)*56) for j in range(4)}
        ensure(len(corners) == 4 and all(0 < u < 1 and 0 < v < 1 for u, v in corners)
               and len({u for u, v in corners}) == len({v for u, v in corners}) == 2,
               "Invalid dome signage atlas")


OUTDOOR_PARTS = {
    "models/procedural/bongeunsa-yard": [(1, "yard-bell-log"), (2, "yard-bell-ladle"),
                                         (3, "yard-bell-lamp"), (4, "yard-bell-chime")],
    "models/procedural/forest-park": [(5, "place-forest-park-levels"), (6, "place-forest-park-water")],
}


# SHP1 slot order. Keep this independent of tier names and of whichever
# hand-made native assets a particular installation has registered.
SHOP_MODELS = tuple("fixtures/shop-" + k for k in (
    "box", "shutter", "table", "door", "produce", "flowers", "rail-a", "rail-b",
    "sale-a", "sale-b", "snack", "glass", "salon", "surround"))


WINDBREAK_MODELS = ("fixtures/windbreak-road", "fixtures/windbreak-field")


def lettering_revision():
    import shaders
    return hashlib.sha256("\n".join(shaders.lettering_text()).encode()).hexdigest()[:16]


def check_lettering(group):
    match = re.fullmatch(r"exhibits/seoul-([np])([0-9]{1,4})-([np])([0-9]{1,4})/0", group["id"])
    ensure(match and len(group["variants"]) == 1, "Invalid shop sign location")
    def coordinate(sign, number):
        value = int(number)
        ensure(number == str(value) and (value or sign == "p"), "Invalid sign cell")
        return value if sign == "p" else -value
    tx, tz = coordinate(*match.group(1, 2)), coordinate(*match.group(3, 4))
    ensure(group["display"] == [tx//2, tz//2, -25000-50000*(tz % 2), 25000+50000*(tx % 2), 0],
           "Incorrect sign origin")
    base = group["variants"][0]
    ensure(base.get("tier") == "base" and "package" not in base and len(base.get("parts", [])) == 1,
           "Invalid shop sign mesh")
    part = base["parts"][0]
    maps = part.get("maps", {})
    ensure(part.get("sourceNode") == "Seoul shop lettering" and part.get("material") == "prop" and
           part.get("alpha") == "Mask420000" and part.get("twoSided") is False and part.get("nanite") is False and
           part.get("lettering") == lettering_revision() and isinstance(maps, dict) and set(maps) == {"albedo"}
           and isinstance(maps["albedo"], dict) and maps["albedo"].get("uv") == 0
           and not ({"baseHash", "package", "shopFinish", "paneGrid", "seatPlan", "yardSlot", "lampRamp",
                     "officeBands", "lobby", "windbreak", "vertexLight", "vehicleLamp"} & part.keys()),
           "Unexpected shop lettering material")


def check_letter_vertices(payload, nv):
    ensure(0 < nv <= 500000 and nv % 4 == 0, "Invalid lettering count")
    for u, v, lamp, age in struct.iter_unpack("<24x4f16x", memoryview(payload)[16:16+56*nv]):
        ensure(0 <= u <= 1 and 0 <= v <= 1 and -1 <= lamp <= 4 and 0 <= age <= 1,
               "Invalid lettering coordinates")


def han_revision():
    import shaders
    return hashlib.sha256("\n".join(shaders.han_text()).encode()).hexdigest()[:16]


def check_river_shows(shows, revision):
    ensure(isinstance(shows, dict) and shows.get("revision") == revision and
           isinstance(shows.get("lamps"), list) and len(shows["lamps"]) <= 256,
           "Invalid Han show source")

    def decode(row, count):
        ensure(isinstance(row, list) and len(row) == count and
               all(type(i) is int and abs(i) <= 1024 for i in row[:2]) and
               isinstance(row[-1], str) and 0 < len(row[-1]) <= 120152, "Invalid Han light batch")
        try:
            payload = base64.b64decode(row[-1], validate=True)
        except ValueError:
            raise ValueError("Invalid Han strip encoding") from None
        return row[0], row[1], payload

    seen = set()
    total = 0
    for row in shows["lamps"]:
        tx, tz, blob = decode(row, 3)
        total += len(blob) // 44
        ensure((tx, tz) not in seen and 0 < len(blob) <= 2048 * 44 and len(blob) % 44 == 0 and
               total <= 8192, "Invalid Han strip count")
        seen.add((tx, tz))
        for x, y, z, u, v, w, a, b, c, size, _, _, _, pad in struct.iter_unpack("<10f4B", blob):
            ensure(all(abs(value) < 1e6 for value in (x, u, z, w)) and -10 <= y <= 500 and -10 <= v <= 500 and
                   (x + u) // 2000 == tx and (z + w) // 2000 == tz and
                   .0001 <= a*a + b*b + c*c <= 1e6 and 0 < size <= 2 and not pad and
                   all(abs(d) <= .008 for d in (u-x-a, v-y-b, w-z-c)), "Invalid Han light axis")
    if "jets" in shows:
        tx, tz, blob = decode(shows["jets"], 5)
        n, m = shows["jets"][2:4]
        ensure(type(n) is int and type(m) is int and 0 < n <= 512 and 2 <= m <= 48 and
               len(blob) == 40 * (n+1), "Invalid Banpo curtain")
        for x, y, z, dx, dz in struct.iter_unpack("<5f", blob):
            ensure(abs(x) < 1e6 and abs(z) < 1e6 and -10 <= y <= 500 and x // 1000 == tx and z // 1000 == tz and
                   abs(dx*dx + dz*dz - 1) < .001, "Invalid Banpo nozzle")


def check_river(data):
    present = any(group["id"].startswith("exhibits/han-") for group in data["groups"])
    ensure(("river" in data) == present, "Incomplete Han artwork")
    if not present:
        return
    river = data["river"]
    # Legacy geometry-only packs retain the simple material. Never accept
    # a mixture of old and new paint or a shader from another revision.
    parts = [p for group in data["groups"] if group["id"].startswith("exhibits/han-")
             for v in group["variants"] for p in v.get("parts", [])]
    if any("hanSource" in p for p in parts):
        key = han_revision()
        ensure(all(p.get("hanSource") == key for p in parts), "Outdated Han artwork")
    ensure(isinstance(river, dict) and type(river.get("bridges")) is int and 0 < river["bridges"] <= 512 and
           light_level(river.get("level")) and river["level"] <= 100 and
           isinstance(river.get("palette"), list) and len(river["palette"]) == 3, "Invalid Han palette")
    if "shows" in river:
        ensure(all(p.get("hanSource") for p in parts), "Missing Han strip revision")
        check_river_shows(river["shows"], han_revision())
    for phase in river["palette"]:
        if "shows" in river:
            ensure(isinstance(phase, dict) and isinstance(phase.get("jet"), list) and len(phase["jet"]) == 2 and
                   all(light_level(c) and c <= 1 for c in phase["jet"]), "Invalid Banpo spray palette")
        ensure(isinstance(phase, dict) and isinstance(phase.get("water"), list) and len(phase["water"]) == 4 and
               isinstance(phase.get("light"), list) and len(phase["light"]) == 2 and
               all(light_level(c) and c <= 4 for c in phase["light"]),
               "Missing Han water colours")
        for rgb in phase["water"] + [phase.get("emission")]:
            ensure(isinstance(rgb, list) and len(rgb) == 3 and all(light_level(c) and c <= 1 for c in rgb),
                   "Invalid Han colour")


def check_crossing(group):
    tx, tz = group["display"][:2]
    def code(n):
        return f"n{-n}" if n < 0 else f"p{n}"
    prefix = f"exhibits/han-{code(tx)}-{code(tz)}/"
    name = group["id"]
    layers = [["han-water"], ["han-bridge-decks", "han-bridge-steel"], ["han-bridge-near"]]
    ensure(name.startswith(prefix) and name[len(prefix):] in ("0", "1", "2") and
           group["display"][2:] == [-50000, 50000, 0] and len(group["variants"]) == 1,
           "Wrong Han placement")
    allowed = layers[int(name[-1])]
    base = group["variants"][0]
    parts = base.get("parts", [])
    nodes = [p.get("sourceNode") for p in parts]
    ensure(base.get("tier") == "base" and "package" not in base and
           nodes and nodes == [node for node in allowed if node in nodes], "Wrong Han layers")
    for part in parts:
        ensure(part.get("han") is True and part.get("material") == "prop" and
               part.get("twoSided") is False and part.get("recalcNormals") is False and
               0 < part["vertices"] <= 500000 and part.get("nanite") is (part["indices"] >= 1536) and
               not ({"alpha", "maps", "lampRamp", "lampTint", "seatPlan", "vehicleLamp", "shopFinish",
                     "windbreak", "yardSlot", "paneGrid", "lobby", "officeBands"} & part.keys()),
               "Invalid river surface")


def check_river_vertices(payload, nv, water):
    for x, y, z in struct.iter_unpack("<3f44x", memoryview(payload)[16:16+56*nv]):
        ensure(abs(x) <= 50000 and abs(y) <= 50000 and abs(z) <= 50000 and
               (water is None or abs(z - water*100) <= .01), "River surface outside its cell")


# These base nodes are addressed by name by the outdoor state stream.
# Reject a changed split or shader input before the editor bakes the tiles.
SEASON_DISPLAYS = {
    "exhibits/kuju-yard/0": {"KP Kuju stonework": "Mask500000", "KP Kuju leaves": "Mask500000"},
    "exhibits/hoeryong-walk-street/0": {"KP Hoeryong piers": None, "KP Hoeryong willows": "Mask410000",
                                       "KP Hoeryong crowns": "Mask410000"},
    "exhibits/onsong-park/0": {"KP practice streets": None},
}


def check_garden(group):
    variants = group["variants"]
    if not group["id"].startswith("exhibits/pond-"):
        ensure(not any("garden" in v or any("pond" in p for p in v.get("parts", [])) for v in variants),
               "Unexpected garden binding")
        return
    ensure(len(variants) == 1 and variants[0]["tier"] == "base" and group["display"][-1] == 0
           and group["id"].endswith("/0") and isinstance(variants[0].get("garden"), dict),
           "Invalid palace garden")
    base = variants[0]
    garden = base["garden"]
    level, trees, own = garden.get("level"), garden.get("trees"), garden.get("own")
    ensure(isinstance(garden.get("owner"), str) and re.fullmatch(r"palace-[a-z0-9-]+", garden["owner"])
           and type(own) is bool and type(level) in (float, int) and 0 < level < 4000
           and isinstance(trees, list) and len(trees) <= 128
           and "OpenStreetMap" in base.get("credit", ""), "Invalid palace pond plan")
    check_palace_trees(trees)
    roles = ["stone", "earth", "water"] if own else ["stone", "earth"]
    ensure([p.get("pond") for p in base["parts"]] == roles, "Incomplete or duplicate pond")
    for part in base["parts"]:
        role = part["pond"]
        ensure(part.get("sourceNode") == "KP palace-pond-" + role and part.get("twoSided") is False
               and set(part.get("maps", {})) == ({"albedo"} if role == "stone" else set())
               and (role != "stone" or part["maps"]["albedo"].get("uv") == 0)
               and not ({"alpha", "lampTint", "vertexLight", "palaceSurface", "surveyPaint"} & part.keys()),
               "Invalid palace pond surface")


def check_pool(group):
    paint = group.get("pool")
    name = group["id"]
    ensure(re.fullmatch(r"exhibits/hangang-pool-[a-f0-9-]{36}/(0|[1-9][0-9]?)", name) and
           type(paint) is list and len(paint) == 10 and
           all(type(n) is int for n in paint[:2]) and 0 < paint[0] <= 0xffffffff and paint[0] & 0x7ffffff and
           0 <= paint[1] <= paint[0] >> 27 and name.endswith("/" + str(paint[1])) and
           all(light_level(n) and n <= 1 for n in paint[2:]), "Invalid outdoor pool selection")
    variants = group["variants"]
    ensure(group["display"][2:] == [-50000, 50000, 0] and len(variants) == 1 and
           variants[0].get("tier") == "base" and "package" not in variants[0] and
           len(variants[0].get("parts", [])) == 1, "Invalid outdoor pool display")
    part = variants[0]["parts"][0]
    # Each outline point supplies a floor vertex and three four-corner
    # edge faces. Wet and empty are finishes of the same top triangles.
    n = part.get("vertices", 0)
    ensure(type(n) is int and n % 13 == 0 and n >= 39 and part.get("indices") == (n//13*7-2)*3 and
           part.get("sourceNode") == "hangang-pool" and part.get("material") == "prop" and
           part.get("twoSided") is False and part.get("recalcNormals") is False and
           not ({"maps", "alpha", "lampRamp", "yardSlot", "seatPlan", "han", "shopFinish", "windbreak",
                 "paneGrid", "officeBands"} & part.keys()), "Invalid outdoor pool surface")


def check_display(group):
    name = group["id"]
    pool = name.startswith("exhibits/hangang-pool-")
    ensure(pool == ("pool" in group), "Missing or misplaced pool metadata")
    if not pool:
        ensure(not any(p.get("sourceNode") == "hangang-pool" for v in group["variants"] for p in v.get("parts", [])),
               "Unexpected pool binding")
    crossing = name.startswith("exhibits/han-")
    if not crossing:
        ensure(not any("han" in p or "hanSource" in p for v in group["variants"] for p in v.get("parts", [])),
               "Unexpected river binding")
    street = name.startswith("exhibits/seoul-")
    if "raisedLetters" in group:
        ensure(street and group["raisedLetters"] is True, "Invalid channel letter binding")
    if not street:
        ensure(not any("lettering" in p for v in group["variants"] for p in v.get("parts", [])),
               "Unexpected shop sign binding")
    if not name.startswith("exhibits/") and "display" not in group:
        return
    point = group.get("display")
    ensure(re.fullmatch(r"exhibits/[a-z0-9-]+/(?:0|[1-9][0-9]{0,2})", name)
           and group["category"] == "prop" and type(point) is list and len(point) == 5
           and all(type(t) is int and abs(t) < 1000 for t in point[:2])
           and all(type(n) in (int, float) and math.isfinite(n) for n in point[2:])
           and -100000 < point[2] <= 0 and 0 <= point[3] < 100000 and abs(point[4]) <= 400000,
           "Incorrect street display anchor")
    if pool:
        return check_pool(group)
    if street:
        return check_lettering(group)
    if crossing:
        return check_crossing(group)
    for variant in group["variants"]:
        if "baseHash" in variant:
            parts = variant.get("parts", [])
            ensure(name == "exhibits/taebong/0" and variant.get("tier") == "detail" and len(parts) == 2
                   and parts[0].get("sourceNode") == "KP Taebong Pavilion"
                   and parts[1].get("sourceNode") == "Taebong cover tiles" and parts[1].get("material") == "prop"
                   and parts[1].get("nanite") is True and not parts[1].get("maps")
                   and not ({"alpha", "shopFinish", "paneGrid", "seatPlan", "yardSlot", "lampRamp",
                             "officeBands", "windbreak", "lobby"} & parts[1].keys()), "Unexpected pavilion detail")
        if variant.get("tier") != "base":
            continue
        parts = variant.get("parts", [])
        ensure("package" not in variant and 1 <= len(parts) <= 8, "Missing street display fallback")
        expected = SEASON_DISPLAYS.get(name)
        if expected:
            ensure(len(parts) == len(expected) and {p.get("sourceNode") for p in parts} == expected.keys(),
                   "Incorrect seasonal display nodes")
            for p in parts:
                alpha = expected[p["sourceNode"]]
                ensure(p.get("alpha") == alpha and p.get("twoSided") is bool(alpha)
                       and set(p.get("maps", {})) == {"albedo"} and p["maps"]["albedo"].get("uv") == 0,
                       "Incorrect seasonal display surface")
        for part in parts:
            ensure(part.get("sourceNode", "").startswith("KP ") and part.get("material") == "prop"
                   and not ({"shopFinish", "paneGrid", "seatPlan", "yardSlot", "lampRamp", "officeBands",
                             "windbreak"} & part.keys()), "Incorrect street display finish")


def check_onsong(group):
    if group["id"] != "fixtures/onsong":
        ensure("onsongWire" not in group, "Unexpected overhead wire")
        return
    wire = group.get("onsongWire")
    ensure(group["category"] == "prop" and isinstance(wire, dict), "Missing overhead wire")
    points, faces, colour = (wire.get(k) for k in ("points", "triangles", "linear"))
    ensure(isinstance(points, list) and len(points) == 52 * 3 and all(
        type(v) in (int, float) and -2 <= v <= 2 for v in points), "Invalid wire section")
    ensure(isinstance(faces, list) and len(faces) == 96 * 3 and all(
        type(i) is int and 0 <= i < 52 for i in faces)
        and all(len(set(faces[i:i+3])) == 3 for i in range(0, len(faces), 3)), "Invalid wire face")
    ensure(isinstance(colour, list) and len(colour) == 3 and all(
        type(v) in (int, float) and 0 <= v <= 1 for v in colour), "Invalid wire finish")
    base = next((v for v in group["variants"] if v["tier"] == "base"), {})
    parts = base.get("parts", [])
    ensure([p.get("sourceNode") for p in parts] == ["tower", "opal"]
           and all(p.get("twoSided") and "albedo" in p.get("maps", {}) for p in parts)
           and not any(parts[0]["emission"]) and all(v > 0 for v in parts[1]["emission"]),
           "Incorrect lamp or lens")


def check_windbreak(group):
    name = group["id"]
    match = name in WINDBREAK_MODELS
    if match or "windbreakSlot" in group:
        slot = group.get("windbreakSlot")
        ensure(match and group["category"] == "prop" and type(slot) is int
               and slot == WINDBREAK_MODELS.index(name), "Incorrect windbreak binding")
    for variant in group["variants"]:
        parts = variant.get("parts", [])
        marked = [p for p in parts if "windbreak" in p]
        if not marked and not (match and variant.get("tier") == "base"):
            continue
        ensure(match and variant.get("tier") == "base" and "package" not in variant
               and len(parts) == len(marked) == 1, "Unexpected windbreak model")
        p = marked[0]
        ensure(p["windbreak"] is True and p.get("sourceNode") == name.split("/")[1]
               and p["material"] == "prop" and p.get("twoSided") is True and p.get("nanite") is False
               and p.get("alpha") == "Mask386000" and set(p.get("maps", {})) == {"albedo"}
               and p["maps"]["albedo"].get("uv") == 0
               and not ({"shopFinish", "paneGrid", "seatPlan", "yardSlot", "lampRamp", "officeBands"} & p.keys()),
               "Invalid windbreak material")


def check_shop(group):
    name = group["id"]
    shop = name in SHOP_MODELS
    if shop or "shopSlot" in group:
        slot = group.get("shopSlot")
        ensure(shop and group["category"] == "prop" and type(slot) is int and 0 <= slot < len(SHOP_MODELS)
               and SHOP_MODELS[slot] == name, "Incorrect shop binding")
    for variant in group["variants"]:
        parts = variant.get("parts", [])
        marked = [p for p in parts if "shopFinish" in p]
        if not marked and not (shop and variant["tier"] == "base"):
            continue
        ensure(shop and variant["tier"] in ("base", "detail") and len(marked) == len(parts) == 1
               and "package" not in variant, "Unexpected shop finish")
        part = marked[0]
        ensure(type(part["shopFinish"]) is int and part["shopFinish"] == slot + 1
               and part.get("sourceNode") == name.split("/")[1] and part["material"] == "prop"
               and not ({"maps", "alpha", "paneGrid", "yardSlot", "seatPlan", "officeBands"} & part.keys()),
               "Invalid shop surface")


def check_pack(directory):
    data = json.loads((directory / "World.json").read_bytes())
    skips = (directory / "Skips.kws").read_bytes()
    ensure(hashlib.sha256(skips).hexdigest() == data["skipTable"] and skips[:4] == b"KWS1",
           "Incorrect or stale stone table")
    ensure(data["schema"] == 1 and data["world"] == "seoulworld-rpg", "Unknown scene")
    ensure(data["unit"] == "cm" and data["coordinates"] == ["north", "east", "up"], "Incorrect axes")
    shore = data["metadata"]["shore"]
    ensure(shore["place"] == "seoul" and len(shore["origin"]) == len(shore["direction"]) == 3 and
           abs(sum(d*d for d in shore["direction"]) - 1) < 1e-6 and
           len(shore["surface"]) * shore["spacing"] >= 52 and shore["limit"] > 0 and shore["period"] > 0 and
           all(math.isfinite(v) for v in shore["origin"] + shore["surface"]), "Invalid shore profile")
    layout = data["layout"]
    ensure(layout["axes"] == data["coordinates"] and layout["anchorMetres"] == data["metadata"]["anchor"]
           and layout["tile"] == data["metadata"]["tile"] and layout["units"] == "cm"
           and layout["world"] == data["world"] and layout["yawUnits"] == "degrees", "Bad layout")
    ids = set()
    paths = set()
    textures = {}
    library = check_library(directory, data, textures)
    check_districts(directory, data.get("districtPaint", []), textures)
    liveries = data.get("liveries", [])
    ensure(isinstance(liveries, list) and len(liveries) <= 64, "Invalid vehicle paints")
    seen_paint = set()
    for paint in liveries:
        code = paint["id"]
        ensure(type(code) is int and 1 < code <= 0x7fffffff and code not in seen_paint and
               paint["kind"] in (2, 3, 4) and paint["twoSided"] is False and
               set(paint["maps"]) == {"albedo", "glow"} and all(m["uv"] == 0 for m in paint["maps"].values()),
               "Invalid vehicle paint")
        check_surface(directory, paint, textures)
        seen_paint.add(code)
    seams = {}
    triangles = 0
    transport_keys = set()
    check_river(data)
    pool_slots, pool_plan = set(), None
    placements = {}
    for site in data.get("landmarks", []):
        placements.setdefault(site["asset"], []).append(site)
    for group in data["groups"]:
        name = group["id"]
        ensure(name not in ids, "Duplicate model")
        ids.add(name)
        check_lenses(group)
        check_shop(group)
        check_windbreak(group)
        check_onsong(group)
        check_display(group)
        if "pool" in group:
            plan, slot = group["pool"][:2]
            ensure(pool_plan in (None, plan) and slot not in pool_slots, "Inconsistent pool catalogue")
            pool_plan = plan
            pool_slots.add(slot)
        check_garden(group)
        variants = group["variants"]
        ensure(variants and variants[-1]["tier"] == "base", "The model requires a fallback")
        ranks = [{"ultra": 0, "detail": 1, "base": 2}.get(v["tier"], -1) for v in variants]
        ensure(ranks == sorted(ranks) and ranks.count(2) == 1, "Incorrect model priority")
        transport = group.get("transport")
        if name.startswith("transport/") or transport is not None:
            ensure(name.startswith("transport/") and group["category"] == "actor"
                   and isinstance(transport, str) and re.fullmatch("[a-f0-9]{40}", transport)
                   and transport not in transport_keys and len(variants[-1]["parts"]) == 1,
                   "Invalid or duplicated transport key")
            transport_keys.add(transport)
        base = variants[-1]
        if "gateCook" in base:
            gates = [p for p in base["parts"] if p.get("sourceNode") == "Jamsil east gates"]
            ensure(name == "models/heroes/jamsil-stadium" and group["category"] == "prop"
                   and re.fullmatch(r"[a-f0-9]{64}", base["gateCook"]) and len(gates) == 1,
                   "Missing or duplicated stadium entrance")
            maps = set(gates[0].get("maps", {}))
            ensure((not maps and "lampRamp" not in gates[0])
                   or (maps == {"albedo", "glow"} and "lampRamp" in gates[0]),
                   "Incomplete stadium entrance paint")
        park = "parkCook" in base
        if park:
            surfaces = {"Stadium shell", "Approach", "Grass and infield", "Backstop",
                        "Terraces", "Signs", "Floodlights"}
            ensure(group["category"] == "prop" and name.startswith(("models/heroes/", "models/procedural/"))
                   and re.fullmatch(r"[a-f0-9]{64}", base["parkCook"])
                   and type(base.get("parkSeats")) is int and 0 < base["parkSeats"] <= 131072
                   and len(base["parts"]) == len(surfaces)
                   and {p.get("sourceNode") for p in base["parts"]} == surfaces,
                   "Incomplete ballpark")
        if "parkCut" in base:
            ensure(all(p.get("sourceNode") != base["parkCut"] for p in base["parts"]),
                   "Retired stadium still present")
        for variant in variants:
            ensure(variant["tier"] in data["tiers"], "Unknown tier")
            seats = [p for p in variant["parts"] if "seatPlan" in p]
            hall = name == "halls/gocheok-dome"
            additions = 2 if seats and not (hall or park) else 1
            moulds = [p for p in variant["parts"] if p.get("sourceNode") == "Jamsil supporters"]
            linked = [p for p in variant["parts"] if "seated" in p or "wardrobe" in p]
            if "supporters" in variant or moulds or linked:
                ensure(name == "models/heroes/jamsil-stadium" and seats and len(moulds) == 20 and linked == moulds
                       and moulds == variant["parts"][-22:-2] and len({p["name"] for p in moulds}) == 1
                       and len({p.get("wardrobe") for p in moulds}) == 20
                       and all(not p["nanite"] and set(p.get("maps", {})) == {"albedo"} and p.get("alpha") == "Mask360000"
                               and p["vertices"] == 4 and p["indices"] == 6 for p in moulds), "Invalid supporter mould")
                for mould in moulds:
                    check_supporters(variant.get("supporters"), mould, data["groups"])
                additions += len(moulds)
            yard = variant.get("yardFinish")
            live = [p for p in variant["parts"] if "yardSlot" in p]
            if live or (name in OUTDOOR_PARTS and (variant is base or yard)):
                ensure((variant is base or yard) and group["category"] == "prop"
                       and all(type(p["yardSlot"]) is int and p["material"] == "prop" for p in live)
                       and [(p["yardSlot"], p.get("sourceNode")) for p in live] == OUTDOOR_PARTS.get(name),
                       "Incomplete outdoor bindings")
            if "yardFinish" in variant:
                temple = name == "models/procedural/bongeunsa-yard"
                expected_parts = ["yard-ceramics", "yard-timber"] if temple else [
                    "yard-ceramics", "yard-forged", "yard-timber"]
                # Old packs and replacement bell geometry have no cast layer.
                if isinstance(yard, dict) and "bosses" in yard:
                    ensure(temple and type(yard["bosses"]) is int and yard["bosses"] == 4,
                           "Incomplete temple casting")
                    expected_parts.append("yard-bronze")
                additions = len(expected_parts)
                extra = variant["parts"][-additions:]
                ensure(isinstance(yard, dict) and "baseHash" in variant and not seats and not park
                       and group["category"] == "prop" and (temple or name == "models/procedural/hyochang-park")
                       and [p.get("sourceNode") for p in extra] == expected_parts
                       and all(p.get("nanite") is True and not p.get("maps") for p in extra)
                       and all(type(yard.get(k)) is int and yard[k] > 0
                               for k in ("courses", "caps", "rafters", "triangles"))
                       and all(type(yard.get(k)) is int and (yard[k] == 0 if temple else yard[k] > 0)
                               for k in ("handles", "studs", "ends"))
                       and sum(p["indices"] for p in extra) == 3 * yard["triangles"],
                       "Incomplete outdoor detail")
            if park and "baseHash" in variant:
                ensure(seats and seats[0].get("sourceNode") == "park-chair"
                       and variant.get("parkCook") == base["parkCook"]
                       and variant.get("parkSeats") == base["parkSeats"], "Stale ballpark stand")
            if "pitchLights" in variant:
                banks = variant["pitchLights"]
                ensure(park and seats and "baseHash" in variant and variant["tier"] == "detail"
                       and 0 < len(banks) <= 8, "Unexpected pitch lighting")
                centres = set()
                for bank in banks:
                    pos, aim, colour = bank["at"], bank["aim"], bank["color"]
                    ensure(len(pos) == len(aim) == len(colour) == 3 and tuple(pos) not in centres
                           and all(abs(v) < 20000 for v in pos) and 2500 <= pos[2] < 10000
                           and -1 <= aim[2] < -.1 and abs(sum(v*v for v in aim)-1.) < .0001
                           and all(0 <= v <= 1 for v in colour) and 0 < bank["area"] <= 100
                           and type(bank["lenses"]) is int and 8 <= bank["lenses"] <= 256,
                           "Invalid pitch light")
                    centres.add(tuple(pos))
            if hall:
                lights = variant.get("floods", [])
                ensure({"gocheok-boards", "gocheok-vault", "gocheok-lenses", "gocheok-floodlights",
                        "gocheok-turf"} <= {p.get("sourceNode") for p in variant["parts"]},
                       "Incomplete dome")
                ensure(len(lights) == 8 and lights == variants[-1]["floods"] and
                       (variant["tier"] == "base" or seats), "Missing hall or roof lights")
                for lamp in lights:
                    pos, direction = lamp["at"], lamp["aim"]
                    ensure(len(pos) == len(direction) == 3 and all(abs(v) < 20000 for v in pos) and
                           0 < pos[2] < 10000 and -1 <= direction[2] < 0 and
                           abs(sum(v*v for v in direction)-1.) < .0001, "Invalid dome light")
            if seats:
                ensure(len(seats) == 1 and seats[0] is variant["parts"][-1] and "baseHash" in variant
                       and group["category"] == "prop" and not seats[0]["nanite"]
                       and all(p["material"] == "prop" and p["twoSided"] and
                               (p in moulds or "maps" not in p and "alpha" not in p)
                               for p in variant["parts"][-additions:]), "Invalid seating layer")
                formats = {"models/heroes/jamsil-stadium": b"KST1", "models/heroes/worldcup": b"KST2",
                           "halls/gocheok-dome": b"KST2"}
                expected = b"KST2" if park else formats.get(group["id"])
                ensure(expected == check_seats(directory, seats[0]["seatPlan"], base.get("parkSeats")),
                       "Seat plan belongs to a different stand")
            if "baseHash" in variant:
                ensure((hall or park or yard or name.startswith("models/heroes/") or name == "exhibits/taebong/0")
                       and variant["tier"] == "detail" and
                       variant["baseHash"] == base["sourceHash"] and variant["parts"][:-additions] == base["parts"] and
                       all(part not in base["parts"] for part in variant["parts"][-additions:]),
                       "Stale or duplicated landmark detail")
            check_palace_survey(group, variant)
            if "package" in variant:
                ensure(variant["tier"] != "base" and re.fullmatch(r"/Game/KOOP/Art/(?:[A-Za-z0-9_]+/)*[A-Za-z0-9_]+", variant["package"])
                       and variant["sourceHash"] == variants[-1]["sourceHash"] and variant["credit"] and variant["license"],
                       "Invalid native override")
                ensure(not variant["parts"] and len(variant["min"]) == len(variant["max"]) == 3 and
                       all(math.isfinite(lo) and math.isfinite(hi) and lo <= hi
                           for lo, hi in zip(variant["min"], variant["max"])), "Invalid native bounds")
                continue
            ensure(variant["parts"], "Empty variant")
            check_vehicle(group, variant)
            check_flight(group, variant)
            check_palace_ink(directory, name, variant, textures)
            for part in variant["parts"]:
                check_light(part, placements=placements.get(name, ()))
                if "palaceSurface" in part:
                    check_palace(name, variant["tier"], part)
                if "shrineBounce" in part or "shrineSurface" in part:
                    check_shrine_light(name, variant["tier"], part)
                digest = part["hash"]
                material = part["material"]
                uses_maps = material in ("terrain", "road", "wall", "shop", "glass")
                if material == "prop" and "libraryKey" in part:
                    front_maps = part.get("maps", {})
                    terminal = name == "models/heroes/terminal-cheongju" and \
                        part.get("sourceNode") == "terminal-cheongju_panel" and set(front_maps) == {"albedo", "glow", "orm"}
                    ensure(library and variant["tier"] == "detail" and group["id"].startswith("models/heroes/") and
                           part.get("sourceNode") in [group["id"][14:] + suffix for suffix in ("_panel", "_glow")] and
                           not part.get("treeWind") and "alpha" not in part and
                           all((terminal or k in ("glow", "orm")) and v["uv"] == 0 for k, v in front_maps.items()),
                           "Invalid landmark frontage")
                    uses_maps = True
                ensure(part.get("libraryKey") == (library if uses_maps else None), "Stale map material")
                if "fixtureTint" in part:
                    ensure(part["fixtureTint"] is True and not uses_maps and material == "prop"
                           and group["id"] in ("models/wall-ac-unit", "fixtures/wall-unit-pipes",
                                               "fixtures/wall-unit-hoses", "fixtures/kp-park-bench",
                                               "fixtures/kp-park-bin") and not part.get("treeWind"),
                           "Unexpected wall fixture tint")
                ensure(material in ("prop", "terrain", "road", "wall", "shop", "glass", "det", "water"), "Invalid surface")
                mesh_name = "SM_1_" + material + ("_Both_" if part["twoSided"] else "_Front_") + digest[:24]
                mesh_name += check_surface(directory, part, textures)
                if "towerLight" in part:
                    ensure(group["category"] == "prop" and name == "models/heroes/namsan-tower"
                           and variant["tier"] == "base", "Unexpected tower light")
                    check_tower_light(directory, part, textures)
                if "lobby" in part:
                    ensure(group["category"] == "prop" and name == "models/heroes/lotte-tower" and
                           part in variants[-1]["parts"], "Unexpected lobby surface")
                if "officeBands" in part:
                    ensure(group["category"] == "prop" and name.startswith("models/heroes/") and
                           part.get("sourceNode") == name.rsplit("/", 1)[1] + "-windows" and
                           part in variants[-1]["parts"], "Unexpected office surface")
                if "alpha" in part:
                    alpha = part["alpha"]
                    ensure(material == "prop" and ((alpha == "Blend" and not part["nanite"]) or
                           (re.fullmatch(r"Mask(0|[1-9][0-9]{0,6})", alpha) and int(alpha[4:]) <= 1000000)),
                           "Invalid opacity binding")
                    mesh_name += "_" + alpha
                ensure(re.fullmatch(r"[a-f0-9]{64}", digest) and part["name"] == mesh_name,
                       "Invalid geometry name")
                path = directory / "Meshes" / (part["name"] + ".kwm")
                payload = read_input(path)
                ensure(hashlib.sha256(payload).hexdigest() == digest, "Geometry changed: " + path.name)
                if transport and variant is variants[-1]:
                    ensure(variant["sourceHash"] == digest and material == "prop"
                           and hashlib.sha1(payload, usedforsecurity=False).hexdigest() == transport,
                           "Transport reference changed")
                magic, nv, ni, stride = struct.unpack_from("<4sIII", payload)
                ensure(magic == b"KWM1" and stride == 14 and 0 < nv == part["vertices"] and
                       0 < ni == part["indices"] and ni % 3 == 0 and len(payload) == 16 + 56*nv + 4*ni,
                       "Invalid geometry layout")
                ensure(indices_below(memoryview(payload)[16+56*nv:], nv), "Invalid index")
                if "lettering" in part:
                    check_letter_vertices(payload, nv)
                if part.get("pond") == "water":
                    check_river_vertices(payload, nv, variant["garden"]["level"])
                if "han" in part:
                    level = data["river"]["level"] if part["sourceNode"] == "han-water" else None
                    check_river_vertices(payload, nv, level)
                if hall and part.get("sourceNode") == "gocheok-boards":
                    ensure(set(part.get("maps", {})) == {"albedo", "glow"}, "Missing dome painting")
                    check_dome_signs(payload, nv)
                if "paneGrid" in part:
                    ensure(group["id"].startswith("models/heroes/") and group["category"] == "prop",
                           "Unexpected pane surface")
                    check_pane_tags(payload, nv)
                ensure(finite_floats(memoryview(payload)[16:16+56*nv]), "Non-finite geometry")
                if material == "water":
                    check_water(payload, nv, seams)
                paths.add(path)
                triangles += ni // 3
    shops = ids.intersection(SHOP_MODELS)
    ensure(not shops or len(shops) == len(SHOP_MODELS), "Incomplete shop kit")
    windbreaks = ids.intersection(WINDBREAK_MODELS)
    ensure(not windbreaks or len(windbreaks) == len(WINDBREAK_MODELS), "Incomplete windbreak kit")
    ensure({"centre", "context", data["light"], data["entrance"]}.issubset(ids), "Missing views")
    for site in data.get("landmarks", []):
        ensure(site["asset"] in ids, "Unresolved landmark model")
        check_light(site, site=True)
    poses = layout["instances"] + layout["trees"] + layout.get("banks", [])
    ensure(sorted(r["row"] for r in layout["instances"]) == list(range(len(layout["instances"]))), "Missing placement")
    for row in poses:
        ensure(row["asset"] in ids and len(row["location"]) == len(row["scale"]) == 3 and
               all(math.isfinite(n) for n in row["location"] + row["scale"] + [row["yaw"]]) and
               min(row["scale"]) > 0, "Bad instance")
    ensure(len(data["days"]) == 2, "Missing dates")
    for d in data["days"]:
        ensure(len(d["samples"]) == 48 and d["residents"] and all(len(r["activity"]) == 48 for r in d["residents"]),
               "Missing simulation samples")
        track = d["sun"]["track"]
        ensure(len(track) == 48 and all(0 <= frame["phase"] <= 1 and all(
            0 <= frame[key]["az"] < 360 and -90 <= frame[key]["alt"] <= 90
            for key in ("sun", "moon")) for frame in track), "Bad sky data")
        for i, frame in enumerate(d["samples"]):
            ensure(frame["schema"] == 1 and frame["world"] == data["world"] and frame["kst"]["hour"] == i / 2 and
                   frame["utcMs"] == d["samples"][0]["utcMs"] + 1800000*i, "Mismatched KST")
    print(f"River drift checked on {len(seams)} unique wet vertices")
    if data.get("profile") == "atlas":
        places = visits.validate(directory)
        print(f"Atlas verified: {len(data['landmarks'])} sites and {len(places)} inspection scenes")
    print(f"Pack verified: {len(paths)} meshes, {len(textures)} PBR maps, {triangles} source faces, {len(poses)} placements, 96 time samples")
    return sorted(paths) + sorted(textures)


def scene_materials(project):
    """Mirror the build rule's source digest and the commandlet's material table."""
    source = project / "Source"
    graph = "\n".join((source / "KOOPWorldEditor" / name).read_bytes().decode("utf-8-sig")
                      for name in ("KoopMaterials.h", "KoopPasserMaterial.h"))
    revision = hashlib.sha256(graph.replace("\r\n", "\n").encode("utf-8")).hexdigest()[:16].upper()
    table = (source / "KOOPWorld/Public/KoopSurfaces.h").read_text(encoding="utf-8-sig")
    body = re.search(r"\bSceneStyles\s*\[\s*\]\s*=\s*\{([^}]*)\}", table)
    ensure(body, "Missing secondary scene material table")
    names = re.findall(r'TEXT\("([A-Za-z0-9_]+)"\)', body.group(1))
    ensure(names and len(set(names)) == len(names), "Invalid secondary scene material table")
    root = project / "Content/KOOP/Generated/V4"
    paths = [root / f"M_V4_{style}_Front_G{revision}.uasset" for style in names]
    paths.append(root / f"M_V4_localSite_Front_G{revision}.uasset")
    paths.append(root / f"M_V4_siteMask_Front_G{revision}.uasset")
    paths.append(root / f"M_V4_sign1_Both_Mask500000_G{revision}.uasset")
    paths.extend(root / f"M_V4_{style}_Both_G{revision}.uasset"
                 for style in ("nightSky", "star", "siteRoof", "vehicleTint", "meadow", "powerWire",
                               "localSite", "siteMask", "beacon", "passers", "windTurbine", "turf"))
    runtime = project / "Content/KOOP/Runtime/World.json"
    if runtime.is_file():
        key = json.loads(runtime.read_bytes()).get("libraryKey")
        if key is not None:
            ensure(isinstance(key, str) and re.fullmatch("[0-9a-f]{24}", key), "Invalid runtime surface key")
            for style in ("road", "terrain", "wall", "shop", "glass"):
                paths.append(root / f"M_V4_{style}_Front_G{revision}_L{key}.uasset")
    # The field is live, with a two-sided puppet shared by both teams.
    paths.append(root / f"M_V4_match_Both_G{revision}.uasset")
    return paths


def has_scene_materials(pack):
    # The commandlet bakes the live materials only for a pack with the fitted citizen.
    # The compact scene from pc:unreal has none and never needs them.
    groups = json.loads((pack / "World.json").read_bytes()).get("groups", [])
    return any(group.get("id") == "crowd/kr-youth-m_16" for group in groups)


def check_scene_materials(project):
    for asset in scene_materials(project):
        ensure(asset.is_file() and asset.stat().st_size > 0,
               "Rebuild the editor and bake the current scene material " + asset.name)


def visual_studio():
    """cl.exe and its environment. A Windows PC with Visual Studio has no c++, and cl.exe is on no PATH."""
    home = Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")) / "Microsoft Visual Studio/Installer"
    if SYSTEM != "Windows" or not (home / "vswhere.exe").is_file():
        return None
    try:
        found = subprocess.run([str(home / "vswhere.exe"), "-latest", "-products", "*", "-requires",
                                "Microsoft.VisualStudio.Component.VC.Tools.x86.x64", "-property", "installationPath", "-utf8"],
                               capture_output=True, encoding="utf-8", timeout=30, check=True).stdout.splitlines()
        setup = Path(found[0]) / "VC/Auxiliary/Build/vcvars64.bat" if found else None
        if not setup or not setup.is_file():
            return None
        # vcvars64.bat looks for vswhere on the PATH.
        env = {**os.environ, "PATH": f"{home};{os.environ.get('PATH', '')}"}
        text = subprocess.run(f'cmd.exe /d /s /c "chcp 65001 >nul & call "{setup}" >nul && set"', env=env,
                              capture_output=True, encoding="utf-8", errors="replace", timeout=60, check=True).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    env = dict(line.split("=", 1) for line in text.splitlines() if "=" in line[1:])
    path = next((value for key, value in env.items() if key.upper() == "PATH"), "")
    compiler = shutil.which("cl.exe", path=path)
    return (compiler, env) if compiler else None


def cxx():
    """Returns compile(source, executable), or None without a C++ compiler."""
    compiler = shutil.which("c++")
    if compiler:
        return lambda source, exe: subprocess.run([compiler, "-std=c++17", "-O2", str(source), "-o", str(exe)], check=True)
    studio = visual_studio()
    if not studio:
        return None
    compiler, env = studio
    # The sources hold Korean, which cl.exe reads in the code page of the PC unless told otherwise.
    return lambda source, exe: subprocess.run(
        [compiler, "/nologo", "/utf-8", "/std:c++17", "/EHsc", "/O2", "/D_CRT_SECURE_NO_WARNINGS",
         f"/Fo{exe.parent}\\", f"/Fe{exe}", str(source)], env=env, check=True, stdout=subprocess.DEVNULL)


def stream_reader(exe, root, files, supporters=False):
    """Feed the portable C++ checks without another expanded copy on disk."""
    mode = "--supporters-decoded" if supporters else "--decoded"
    with subprocess.Popen([str(exe), mode], cwd=root, stdin=subprocess.PIPE) as process:
        if not supporters:
            # Names are relative ASCII asset IDs. No shell or Win32 command length limit.
            for path in files:
                process.stdin.write(path.relative_to(root).as_posix().encode("ascii") + b"\n")
            process.stdin.write(b"\n")
        else:
            ensure(len(files) == 2, "Expected supporter pair")
        for path in files:
            # Huge, unwrapped KWM1 files retain the original file reader and its limits.
            if not supporters and path.stat().st_size > PACK_LIMIT:
                process.stdin.write(bytes(4))
                continue
            data = read_input(path, 2*1024*1024 if supporters else None)
            process.stdin.write(struct.pack("<I", len(data)))
            process.stdin.write(data)
            del data
        process.stdin.close()
        if process.wait():
            raise subprocess.CalledProcessError(process.returncode, process.args)


def check_reader(meshes):
    build = cxx()
    if not build:
        print("C++ reader check unavailable. The Unreal build will compile it with the editor.")
        return
    with tempfile.TemporaryDirectory() as work:
        exe = Path(work) / ("check.exe" if SYSTEM == "Windows" else "check")
        root = meshes[0].parents[1]
        for name in ("pace", "overlay", "skips", "check"):
            build(PROJECT / "BuildTools" / (name + ".cpp"), exe)
            if name in ("pace", "overlay"):
                subprocess.run([str(exe)], check=True)
            if name == "skips":
                if shutil.which("node") and has_rule(root, "stone.mjs"):
                    shots = Path(work) / "cases.bin"
                    subprocess.run([str(exe), str(shots)], cwd=root, check=True)
                    subprocess.run(["node", str(PROJECT / "BuildTools/skips.mjs"), str(shots)], cwd=root, check=True)
                else:
                    subprocess.run([str(exe)], cwd=root, check=True)
                    print("No bundled JS runtime or rules. Skipped the independent JavaScript comparison.")
        stream_reader(exe, root, meshes)
        for group in json.loads((root / "World.json").read_bytes())["groups"]:
            for variant in group["variants"]:
                if "supporters" in variant:
                    for part in variant["parts"][-22:-2]:
                        paths = [part["name"]] + ["SM_1_prop_Both_" + k for k in part["seated"]]
                        stream_reader(exe, root, [root / "Meshes" / (n + ".kwm") for n in paths], supporters=True)
        places = visits.validate(root)
        if places:
            build(PROJECT / "BuildTools/world.cpp", exe)
            for entry in places.values():
                for frame in entry["frames"].values():
                    subprocess.run([str(exe), str(frame.resolve()), str(entry["geometry"].resolve())],
                                   check=True, stdout=subprocess.PIPE)
            print("C++ reader checked every regional frame and mesh")
            sheets = [entry["signs"] for entry in places.values() if entry.get("signs")]
            if sheets:
                build(PROJECT / "BuildTools/signs.cpp", exe)
                output = Path(work) / "signs.bin"
                for sheet in sheets:
                    raw = sheet.read_bytes()
                    output.write_bytes(raw[:32] + zlib.decompress(raw[32:]))
                    subprocess.run([str(exe), str(output), *sheet.stem.split("_")], check=True)
                print(f"C++ reader checked {len(sheets)} sign sheets")


def graphics(profile):
    """Window size and console commands of a hardware profile.

    graphics.json is also read by the live launcher, tools/pc/world/unreal-client.mjs, so that
    pc:drive and pc:link draw with the settings that play, visit and benchmark use.
    """
    entry = json.loads(Path(__file__).with_name("graphics.json").read_text(encoding="utf-8"))[profile]
    width, height = entry["window"]
    ensure(type(width) is int and type(height) is int and 320 <= width <= 7680 and 200 <= height <= 4320 and
           all(re.fullmatch(r"[A-Za-z][\w.]* -?\d+(?:\.\d+)?", command) for command in entry["commands"]),
           "Invalid graphics profile")
    return [f"-ResX={width}", f"-ResY={height}", "-ExecCmds=" + ",".join(entry["commands"])]


def metrics(values):
    ensure(values and all(math.isfinite(t) and t > 0 for t in values), "Invalid frame samples")
    times = sorted(values)
    p = lambda q: times[math.ceil(q*len(times))-1]
    tail = times[-math.ceil(len(times)/100):]
    return {"frames": len(times), "elapsedSeconds": round(sum(times)/1000, 3),
            "averageFPS": round(1000*len(times)/sum(times), 2),
            "slowest1PercentFPS": round(1000*len(tail)/sum(tail), 2),
            "p50ms": p(.5), "p95ms": p(.95), "p99ms": p(.99), "worstMs": times[-1],
            "over33ms": sum(t > 1000/30 for t in times)}


def check_stats(csv):
    lines = csv.read_text(encoding="utf-8-sig").splitlines()
    ensure(lines and lines[0] == "frame,frame_ms,view", "Incorrect frame data")
    views = [[] for _ in range(8)]
    last = -1
    for i, line in enumerate(lines[1:]):
        frame, value, view = line.split(",")
        j = int(view)
        ensure(int(frame) == i and 0 <= j < 8 and last <= j <= last+1, "Frames out of order")
        views[j].append(float(value))
        last = j
    ensure(all(views), "One or more camera poses did not complete")
    return {**metrics([t for pose in views for t in pose]), "poses": [
        {"camera": i%4, "kst": "12:30" if i < 4 else "18:30", **metrics(pose)} for i, pose in enumerate(views)
    ]}


# Keep editor output local. Only these bounded counters can enter a review archive.
BAKE_FIELDS = {
    "MEMORY": ("meshes", "passes", "inputMiB", "targetMiB", "peakMiB"),
    "DETAIL": ("requested", "originals", "eaves", "paper", "moving"),
    "OK": ("parts",),
}


def bake_values(values):
    keys = [key for fields in BAKE_FIELDS.values() for key in fields]
    ensure(isinstance(values, dict) and all(type(values.get(key)) is int and
           0 <= values[key] <= 0xffffffff for key in keys), "Invalid bake counters")
    parts = values["parts"]
    ensure(0 < parts <= 0x7fffffff and values["originals"] <= values["requested"] <= parts and
           all(values[key] <= parts for key in ("eaves", "paper", "moving", "passes")) and
           values["targetMiB"] > 0, "Inconsistent bake counters")
    return {key: values[key] for key in keys}


def read_bake(log):
    if "KOOP_BAKE_DETAIL" not in log:
        # Older editors report only completion or memory. Their fallback count is unknown.
        return {}
    values = {}
    for marker, fields in BAKE_FIELDS.items():
        row = "KOOP_BAKE_" + marker + " "
        pattern = row + " ".join(key + r"=([0-9]{1,10})" for key in fields)
        hits = list(re.finditer(r"(?<!\w)" + pattern + r"[ \t\r]*$", log, re.M))
        ensure(len(hits) == 1, "Missing or ambiguous bake report " + marker)
        values.update(zip(fields, map(int, hits[0].groups())))
    return bake_values(values)


def save_bake(path, values, world):
    if not values:
        print("이전 변환 도구입니다. 세부 형상 적용 수를 확인하려면 다시 빌드하세요. / "
              "Rebuild the editor to report detail coverage.")
        return {}
    counts = bake_values(values)
    parts = sum(len(v["parts"]) for group in json.loads(world)["groups"] for v in group["variants"])
    ensure(parts == counts["parts"], "Baked part count differs from this scene")
    path.write_text(json.dumps({"scene": hashlib.sha256(world).hexdigest(), **counts}, indent=2))
    ready = counts["requested"] - counts["originals"]
    print(f"세부 표면 준비 / Detail surfaces ready {ready}/{counts['requested']}, "
          f"최대 메모리 / Peak memory {counts['peakMiB']} MiB")
    if any(counts[key] for key in ("originals", "eaves", "paper", "moving")):
        print(f"원본 사용 / Original parts retained   표면 / surfaces {counts['originals']}, "
              f"처마 / eaves {counts['eaves']}, 등 / lanterns {counts['paper']}, "
              f"가동부 / moving {counts['moving']}   Saved/Koop-bake.log")
    return {"bake": counts}


def bundle_results(views, report, csv, output):
    """Collect just this run. Never include project files, editor logs or save games."""
    ensure(set(views) == {"ko", "en"}, "Missing language")
    ensure(check_stats(csv)["frames"] == report["frames"], "Frame data changed")
    safe = ("unreal", "profile", "base", "scene", "language", "system", "architecture",
            "cores", "memoryGiB", "gpuOrChip", "node", "xcode", "metalCompiler")
    common = {key: report[key] for key in safe if key in report}
    if "graphics" in report:
        # Keep only numeric observations. A log or an arbitrary report key
        # must never become part of the local review archive.
        common["graphics"] = graphics_values(report["graphics"])
    if "bake" in report:
        common["bake"] = bake_values(report["bake"])
    series = {}
    for lang, folder in views.items():
        item = json.loads((folder / "Review.json").read_text())
        for key in ("scene", "unreal", "profile", "base"):
            ensure(item[key] == report[key], "Capture and benchmark mismatch")
        ensure(item["language"] == lang and item["frames"] == check_capture(folder), "Stale review")
        series[lang] = item["frames"]
    with zipfile.ZipFile(output, "x", zipfile.ZIP_DEFLATED) as bundle:
        bundle.writestr("Benchmark.json", json.dumps({**common, **check_stats(csv)}, indent=2))
        bundle.write(csv, "Frames.csv")
        bundle.writestr("Review.json", json.dumps(series, indent=2))
        for lang, folder in views.items():
            for view in VIEWS:
                bundle.write(folder / (view + ".png"), f"{lang}/{view}.png")
    with zipfile.ZipFile(output) as bundle:
        ensure(bundle.testzip() is None, "Invalid local result archive")


def cinematic():
    return json.loads((PROJECT / "BuildTools/cinematic.json").read_text(encoding="utf-8"))


def balanced():
    return json.loads((PROJECT / "BuildTools/balanced.json").read_text(encoding="utf-8"))


def graphics_values(values):
    names = ["width", "height"] + [item.split()[0] for preset in (cinematic(), balanced()) for item in preset["commands"]]
    return {key: values[key] for key in names if type(values.get(key)) in (int, float) and math.isfinite(values[key])}


def read_graphics(log, profile="cinematic"):
    size = re.search(r"KOOP_VIEWPORT (\d+)x(\d+)", log)
    ensure(size, "No game viewport measurement. Rebuild the cinematic client.")
    actual = {"width": int(size[1]), "height": int(size[2])}
    actual.update((name, float(value)) for name, value in
                  re.findall(r"KOOP_CVAR ([a-zA-Z.]+)=(-?\d+(?:\.\d+)?)", log))
    preset = balanced() if profile == "balanced" else cinematic()
    expected = {key: float(value) for key, value in (item.split() for item in preset["commands"])}
    for flag in preset["flags"]:
        if flag.startswith(("-ResX=", "-ResY=")):
            expected["width" if flag.startswith("-ResX=") else "height"] = int(flag.split("=")[1])
    # A small display can constrain a window. Keep the measurements usable
    # but never label the requested dimensions as the observed dimensions.
    for key, value in expected.items():
        if actual.get(key) != value:
            print(profile.title(), "override", key, "requested", value, "observed", actual.get(key, "unavailable"))
    return graphics_values(actual)


def presentation(profile):
    preview = ["-windowed"]
    if profile in ("cinematic", "balanced"):
        preset = balanced() if profile == "balanced" else cinematic()
        preview.extend(preset["flags"])
        preview.append("-ExecCmds=" + ",".join(preset["commands"]))
    else:
        if profile == "mini":
            preview.append("-KoopCentre")
        elif profile == "realtime":
            preview.append("-KoopRealtime")
        preview.extend(graphics(profile))
    return preview


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["doctor", "editor", "verify", "build", "bake", "smoke", "play", "review",
                                           "benchmark", "package", "all", "evaluate", "visit", "survey"])
    parser.add_argument("--place", help="Atlas key, or a comma-separated list for survey (default all)")
    parser.add_argument("--period", choices=["day","evening","night"], default="day")
    parser.add_argument("--live-samples", type=Path, help="Local survey-live directory with walking snapshots")
    parser.add_argument("--engine", type=Path, help="Installed Unreal root containing Engine/")
    parser.add_argument("--scene", type=Path, default=INPUT)
    parser.add_argument("--profile", choices=["mini", "full", "realtime", "balanced", "cinematic"], default="mini" if SYSTEM == "Darwin" else "full")
    parser.add_argument("--base", action="store_true")
    parser.add_argument("--english", action="store_true")
    args = parser.parse_args()
    pack = args.scene.resolve()
    config = json.loads(UPROJECT.read_text())
    ensure([m["Type"] for m in config["Modules"]] == ["Runtime", "Editor"], "Incorrect module configuration")
    root = find_engine(args.engine) if args.action != "verify" else None
    version = engine_version(root) if root else None
    if args.action == "editor":
        ensure(root and TARGET and version[0] == 5 and version[1] >= 6,
               "UE 5.6 or newer 5.x required. Set UE_ROOT to the folder containing Engine/.")
        executable = engine_bin(root).with_name("UnrealEditor.exe" if TARGET == "Win64" else "UnrealEditor")
        ensure(executable.is_file(), "Install the interactive editor to start a development session")
        print(json.dumps({"exe": str(executable), "root": str(root), "version": version}))
        return
    evaluate = args.action == "evaluate"
    if args.action == "doctor" or evaluate:
        print(json.dumps(diagnose(root, pack, args.profile), ensure_ascii=False, indent=2))
    if args.action == "doctor":
        return
    if args.action != "build":
        meshes = check_pack(pack)
        if args.action == "verify" or evaluate:
            check_reader(meshes)
        if args.action == "verify":
            return
    ensure(root and TARGET, "Unreal Editor unavailable. Set UE_ROOT to an installed engine folder.")
    ensure(version[:2] >= [5, 6] and version[0] == 5, "This project targets UE 5.6 or newer 5.x")
    builder, automation = build_tools(root)
    env = os.environ.copy()
    env["KOOP_SCENE"] = str(pack)
    js = pack.parent / "simulation/tools/pc/day.mjs"
    if has_rule(pack, "day.mjs") and shutil.which("node"):
        env.update(KOOP_NODE=shutil.which("node"), KOOP_DAY_SCRIPT=str(js))
    else:
        env.pop("KOOP_DAY_SCRIPT", None)
        env.pop("KOOP_NODE", None)
        print("Local runtime unavailable. Two precomputed days remain accessible.")
    flags = ["-nop4", "-nosplash", "-NoLiveCoding", "-NoSound"]
    preview = presentation(args.profile)
    if args.base:
        preview.append("-KoopBase")
    shared = preview.copy()
    if args.english:
        preview.append("-KoopEnglish")
    def run(*cmd, timeout=None):
        subprocess.run([str(v) for v in cmd], env=env, check=True, cwd=PROJECT, timeout=timeout)
    def editor(action, *cmd):
        log = PROJECT / "Saved" / ("Koop-" + action + ".log")
        log.parent.mkdir(exist_ok=True)
        if log.is_file():
            log.replace(log.with_suffix(".previous.log"))
        # Bounded captures do not need their own local editor tool server.
        # Leave the interactive editor's listener and preferences alone.
        isolated = ["-ini:EditorPerProjectUserSettings:[/Script/ModelContextProtocol.ModelContextProtocolSettings]:bAutoStartServer=False"] \
            if action in ("smoke", "review", "benchmark", "survey") and version[:2] >= [5, 9] else []
        run(engine_bin(root), UPROJECT, *flags, *isolated, *cmd, "-abslog=" + str(log),
            timeout=3600 if action in ("smoke", "review", "benchmark", "survey") else None)
        if action != "play":
            marker = {"bake": "KOOP_BAKE_OK", "smoke": "KOOP_VIEW_OK",
                      "review": "KOOP_CAPTURE_OK", "benchmark": "KOOP_BENCH_OK",
                      "survey": "KOOP_ATLAS_OK"}[action]
            text = log.read_text(errors="replace")
            ensure(marker in text and "KOOP_FAILED" not in text, "Missing success marker in " + log.name)
            ensure(not re.search(r"Failed to compile Material.*M_V[0-9]+_", text, re.I), "Material compilation failed")
            if action == "bake":
                return read_bake(text)
            if args.profile in ("cinematic", "balanced"):
                return {"graphics": read_graphics(text, args.profile)}
        return {}
    if evaluate or args.action in ("all", "build"):
        # A running editor with the same target name in another workspace can
        # trigger hot reload on Mac. That leaves UnrealEditor.modules pointing
        # at an older dylib when the standalone capture process starts.
        run(builder, "KOOPWorldEditor", TARGET, "Development", "-Project=" + str(UPROJECT), "-WaitMutex",
            *(["-NoHotReload"] if TARGET == "Mac" else []),
            *(["-MaxParallelActions=2"] if args.profile == "mini" else []))
    bake = {}
    baking = evaluate or args.action in ("all", "bake")
    if baking:
        receipt = PROJECT / "Saved/KOOP-Bake.json"
        if receipt.is_file():
            receipt.replace(receipt.with_suffix(".previous.json"))
        counts = editor("bake", "-run=KoopBake", "-unattended", "-AllowCommandletRendering")
    needs_runtime = evaluate or args.action in ("all", "bake", "smoke", "play", "review", "benchmark", "package", "visit", "survey")
    if needs_runtime and has_scene_materials(pack):
        check_scene_materials(PROJECT)
    if needs_runtime:
        runtime = PROJECT / "Content/KOOP/Runtime/World.json"
        ensure(runtime.is_file() and runtime.read_bytes() == (pack / "World.json").read_bytes(),
               "Run bake first for this revision")
        table = runtime.with_name("Skips.kws")
        ensure(table.is_file() and table.read_bytes() == (pack / table.name).read_bytes(),
               "Run bake to stage the matching stone table")
    if baking:
        bake = save_bake(receipt, counts, runtime.read_bytes())
    if evaluate or args.action in ("all", "smoke"):
        editor("smoke", "-game", "-KoopVerify", "-unattended", *preview)
    if args.action == "play":
        editor("play", "-game", *preview)
    if args.action == "visit":
        with tempfile.TemporaryDirectory(prefix="KOOP-Visit-") as folder:
            visits.install(visits.validate(pack),args.place or "seoul",args.period,Path(folder))
            env.update(KOOP_LINK=folder,KOOP_RADIUS="0")
            editor("play","-game","-KoopLink","-KoopInspect",*preview)
    if args.action == "survey":
        tag = uuid.uuid4().hex
        directory = PROJECT / "Saved" / "KOOP-Atlas" / tag
        with tempfile.TemporaryDirectory(prefix="KOOP-Atlas-") as folder:
            views = visits.survey(visits.validate(pack), args.place or "all", args.period, Path(folder), args.live_samples)
            env.update(KOOP_LINK=folder, KOOP_RADIUS="0")
            measured = editor("survey", "-game", "-KoopLink", "-KoopInspect", "-unattended",
                              "-KoopSurvey=" + tag, f"-KoopSurveyCount={len(views)}", *preview)
        log = (PROJECT / "Saved" / "Koop-survey.log").read_text(errors="replace")
        rows = re.findall(r"KOOP_ATLAS_FRAME (\d+) tile=(-?\d+),(-?\d+) batches=(\d+) frames=(\d+) "
                          r"samples=(\d+) meanMs=([\d.]+) p95Ms=([\d.]+) gpuMs=([\d.]+) gpuSamples=(\d+) signs=(\d+)", log)
        ensure(len(rows) == len(views), "Incomplete atlas review")
        forests = re.findall(r"KOOP_FOREST (\d+) near=(\d+) block=(\d+) far=(\d+) fixed=(\d+)", log)
        ensure(len(forests) == len(views), "Missing forest inspection")
        people = re.findall(r"KOOP_PEOPLE (\d+) outfit=(\d+) rigs=(\d+) faces=(\d+) posed=(\d+) motions=(\d+)", log)
        ensure(len(people) == len(views), "Missing crowd inspection")
        for index, (key, record) in enumerate(views.items()):
            seq, east, south, batches, frames, samples = map(int, rows[index][:6])
            mean, p95, gpu = map(float, rows[index][6:9])
            gpu_samples = int(rows[index][9])
            ensure(samples == frames - 16 and 0 <= gpu_samples <= samples and mean > 0 and p95 > 0,
                   "Invalid atlas timing for " + key)
            ensure(seq == index and [east, south] == record["tile"] and batches > 0 and frames >= 50,
                   "Missing model batches or wrong atlas tile for " + key)
            path = directory / (key + ".png")
            (directory / f"View{index:02d}.png").rename(path)
            ensure(int(forests[index][0]) == index, "Forest sample out of order")
            record["trees"] = dict(zip(("near", "block", "far", "fixed"), map(int, forests[index][1:])))
            seq, outfit, rigs, faces, posed, motions = map(int, people[index])
            ensure(seq == index and posed <= motions, "Invalid crowd sample")
            if "motions" in record and not args.base:
                ensure(motions == record["motions"] and outfit and rigs and faces, "Unfitted people at " + key)
            record.update(outfit=bool(outfit), rigs=bool(rigs), faces=bool(faces), posed=posed)
            record.update(image_info(path), batches=batches, frames=frames, samples=samples, signs=int(rows[index][10]),
                          meanMs=mean, p95Ms=p95, gpuMs=gpu if gpu_samples else None, gpuSamples=gpu_samples)
        ensure(len({v["scanlines"] for v in views.values()}) == len(views), "Repeated atlas frame")
        report = {**measured, "unreal": version, "profile": args.profile, "period": args.period,
                  "base": args.base, "views": views, "scene": hashlib.sha256(runtime.read_bytes()).hexdigest(),
                  "walking": bool(args.live_samples)}
        (directory / "Survey.json").write_text(json.dumps(report, indent=2) + "\n")
        print("Atlas review", len(views), directory)
    language = "en" if args.english else "ko"
    captures = {}
    for lang in (["ko", "en"] if evaluate else [language] if args.action == "review" else []):
        tag = uuid.uuid4().hex
        directory = PROJECT / "Saved" / "KOOP-Review" / tag
        measured = editor("review", "-game", "-KoopCapture=" + tag, "-unattended", *shared,
                          *(["-KoopEnglish"] if lang == "en" else []))
        report = {**measured, "unreal": version, "profile": args.profile, "base": args.base,
                  "language": lang, "frames": check_capture(directory),
                  "scene": hashlib.sha256(runtime.read_bytes()).hexdigest()}
        (directory / "Review.json").write_text(json.dumps(report, indent=2))
        print(len(VIEWS), "game frames checked in", directory.relative_to(PROJECT))
        captures[lang] = directory
    if evaluate or args.action == "benchmark":
        csv = PROJECT / "Saved/KOOP-Frames.csv"
        if csv.is_file():
            csv.replace(csv.with_suffix(".previous.csv"))
        if "-NoVSync" not in preview:
            preview.append("-NoVSync")
        measured = editor("benchmark", "-game", "-KoopBenchmark", "-unattended", *preview)
        report = {**hardware(), **measured, **bake, "unreal": version, "profile": args.profile, "base": args.base,
                  "scene": hashlib.sha256(runtime.read_bytes()).hexdigest(),
                  "language": "en" if args.english else "ko", **check_stats(csv)}
        (PROJECT / "Saved/KOOP-Benchmark.json").write_text(json.dumps(report, indent=2))
        print(json.dumps(report, indent=2))
        if evaluate:
            output = PROJECT / "Saved" / ("KOOP-Results-" + uuid.uuid4().hex[:12] + ".zip")
            bundle_results(captures, report, csv, output)
            print("Local results:", output.relative_to(PROJECT))
    if args.action == "package":
        run(automation, "BuildCookRun", "-project=" + str(UPROJECT), "-platform=" + TARGET, "-nop4",
            "-clientconfig=Development", "-build", "-cook", "-stage", "-pak", "-iostore", "-package", "-archive",
            "-archivedirectory=" + str(PROJECT / "Saved/Evaluation" / TARGET))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, TypeError, IndexError, struct.error, zlib.error, OSError, subprocess.SubprocessError) as exc:
        sys.exit("KO-OP: " + str(exc))
