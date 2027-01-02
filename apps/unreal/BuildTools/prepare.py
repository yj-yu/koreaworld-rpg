"""Local KO-OP Unreal development tools. No network, credentials or elevated access."""
from __future__ import annotations

import argparse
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
        "metalCompiler": bool(probe("xcrun", "--find", "metal")) if SYSTEM == "Darwin" else None,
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
    if SYSTEM == "Darwin" and (not info["xcode"] or not info["metalCompiler"]):
        notes.append("Verify Xcode and its matching Metal toolchain before building.")
    if not info["node"] or not info["rules"]:
        notes.append("Live experiments need the simulation folder and Node. Two sample days remain available.")
    if profile in ("full", "cinematic") and 0 < (info["memoryGiB"] or 0) < 32:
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
    ensure(set(maps) == set(specs), "Incomplete surface library")
    revision = []
    for name in sorted(specs):
        w,h,mode,address = specs[name]
        entry = maps[name]
        digest = entry["hash"]
        ensure(re.fullmatch("[a-f0-9]{64}", digest) and entry["name"] == "T_1_" + digest[:24],
               "Invalid surface library name")
        path = directory / "Textures" / (entry["name"] + ".kwt")
        raw = path.read_bytes()
        ensure(len(raw) == 24 + 4*w*h and hashlib.sha256(raw).hexdigest() == digest and
               struct.unpack_from("<4sIIIII",raw) == (b"KWT1",w,h,mode,address,address),
               "Incorrect surface library texture " + name)
        textures[path] = (digest, mode)
        revision.append(name + "/" + digest)
    key = hashlib.sha256("|".join(revision).encode()).hexdigest()[:24]
    ensure(data.get("libraryKey") == key, "Stale surface library revision")
    return key


def check_surface(directory, part, textures):
    slots = {"albedo": 0, "glow": 0, "normal": 2, "orm": 1, "ao": 1}
    maps = part.get("maps")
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
            payload = path.read_bytes()
            ensure(hashlib.sha256(payload).hexdigest() == digest, "Texture changed " + path.name)
            magic, w, h, kind, s, t = struct.unpack_from("<4sIIIII", payload)
            ensure(magic == b"KWT1" and 0 < w <= 8192 and 0 < h <= 8192 and
                   s <= 2 and t <= 2 and len(payload) == 24 + 4*w*h, "Invalid texture data")
            textures[path] = (digest, kind)
        ensure(textures[path] == (digest, mode), "Incorrect colour space or normal convention")
    key = hashlib.sha256("|".join(signature).encode()).hexdigest()[:24]
    ensure(part["surfaceKey"] == key, "Outdated material binding")
    return "_P" + key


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


def check_light(record, site=False):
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
            ensure("lampRamp" in record and record["vertexLight"] in ("always", "night"), "Invalid vertex lighting")
        if "lampRamp" in record:
            check_light({"light": {"ramp": record["lampRamp"], "power": power}}, site=True)
    ensure(isinstance(values, list) and len(values) == 3 and all(light_level(v) for v in values)
           and light_level(power) and all(light_level(v * power) for v in values),
           "Invalid landmark lighting")
    if not site and "lampRamp" in record:
        ensure(all(light_level(v * power * k) for v in values for k in record["lampRamp"]),
               "Invalid landmark lighting")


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
    for group in data["groups"]:
        name = group["id"]
        ensure(name not in ids, "Duplicate model")
        ids.add(name)
        check_lenses(group)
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
        for variant in variants:
            ensure(variant["tier"] in data["tiers"], "Unknown tier")
            if "baseHash" in variant:
                base = variants[-1]
                ensure(name.startswith("models/heroes/") and variant["tier"] == "detail" and
                       variant["baseHash"] == base["sourceHash"] and variant["parts"][:-1] == base["parts"] and
                       variant["parts"][-1] not in base["parts"], "Stale or duplicated landmark detail")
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
            for part in variant["parts"]:
                check_light(part)
                digest = part["hash"]
                material = part["material"]
                uses_maps = material in ("terrain", "road", "wall", "shop", "glass")
                if material == "prop" and "libraryKey" in part:
                    ensure(library and variant["tier"] == "detail" and group["id"].startswith("models/heroes/") and
                           part.get("sourceNode") in [group["id"][14:] + suffix for suffix in ("_panel", "_glow")] and
                           not part.get("treeWind") and "alpha" not in part and
                           all(k in ("glow", "orm") and v["uv"] == 0 for k, v in part.get("maps", {}).items()),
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
                name = "SM_1_" + material + ("_Both_" if part["twoSided"] else "_Front_") + digest[:24]
                name += check_surface(directory, part, textures)
                if "alpha" in part:
                    alpha = part["alpha"]
                    ensure(material == "prop" and ((alpha == "Blend" and not part["nanite"]) or
                           (re.fullmatch(r"Mask(0|[1-9][0-9]{0,6})", alpha) and int(alpha[4:]) <= 1000000)),
                           "Invalid opacity binding")
                    name += "_" + alpha
                ensure(re.fullmatch(r"[a-f0-9]{64}", digest) and part["name"] == name,
                       "Invalid geometry name")
                path = directory / "Meshes" / (part["name"] + ".kwm")
                payload = path.read_bytes()
                ensure(hashlib.sha256(payload).hexdigest() == digest, "Geometry changed: " + path.name)
                if transport and variant is variants[-1]:
                    ensure(variant["sourceHash"] == digest and material == "prop"
                           and hashlib.sha1(payload, usedforsecurity=False).hexdigest() == transport,
                           "Transport reference changed")
                magic, nv, ni, stride = struct.unpack_from("<4sIII", payload)
                ensure(magic == b"KWM1" and stride == 14 and 0 < nv == part["vertices"] and
                       0 < ni == part["indices"] and ni % 3 == 0 and len(payload) == 16 + 56*nv + 4*ni,
                       "Invalid geometry layout")
                ensure(all(i < nv for i, in struct.iter_unpack("<I", memoryview(payload)[16+56*nv:])), "Invalid index")
                ensure(all(math.isfinite(v) for v, in struct.iter_unpack("<f", memoryview(payload)[16:16+56*nv])),
                       "Non-finite geometry")
                if material == "water":
                    check_water(payload, nv, seams)
                paths.add(path)
                triangles += ni // 3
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
            ensure(re.fullmatch("[0-9a-f]{24}", key), "Invalid runtime surface key")
            for style in ("road", "terrain", "wall", "shop", "glass"):
                paths.append(root / f"M_V4_{style}_Front_G{revision}_L{key}.uasset")
    return paths


def check_scene_materials(project):
    for asset in scene_materials(project):
        ensure(asset.is_file() and asset.stat().st_size > 0,
               "Rebuild the editor and bake the current scene material " + asset.name)


def check_reader(meshes):
    compiler = shutil.which("c++")
    if not compiler:
        print("C++ reader check unavailable. The Unreal build will compile it with the editor.")
        return
    with tempfile.TemporaryDirectory() as work:
        exe = Path(work) / ("check.exe" if SYSTEM == "Windows" else "check")
        root = meshes[0].parents[1]
        for name in ("overlay", "skips", "check"):
            subprocess.run([compiler, "-std=c++17", "-O2", str(PROJECT / "BuildTools" / (name + ".cpp")),
                            "-o", str(exe)], check=True)
            if name == "overlay":
                subprocess.run([str(exe)], check=True)
            if name == "skips":
                if shutil.which("node") and has_rule(root, "stone.mjs"):
                    shots = Path(work) / "cases.bin"
                    subprocess.run([str(exe), str(shots)], cwd=root, check=True)
                    subprocess.run(["node", str(PROJECT / "BuildTools/skips.mjs"), str(shots)], cwd=root, check=True)
                else:
                    subprocess.run([str(exe)], cwd=root, check=True)
                    print("No bundled JS runtime or rules. Skipped the independent JavaScript comparison.")
        # Send only verified local names. A large pack can exceed Win32's command length.
        names = "\n".join(f.relative_to(root).as_posix() for f in meshes)
        subprocess.run([str(exe)], cwd=root, input=names, text=True, check=True)
        places = visits.validate(root)
        if places:
            subprocess.run([compiler, "-std=c++17", "-O2", str(PROJECT / "BuildTools/world.cpp"),
                            "-o", str(exe)], check=True)
            for entry in places.values():
                for frame in entry["frames"].values():
                    subprocess.run([str(exe), str(frame.resolve()), str(entry["geometry"].resolve())],
                                   check=True, stdout=subprocess.PIPE)
            print("C++ reader checked every regional frame and mesh")
            sheets = [entry["signs"] for entry in places.values() if entry.get("signs")]
            if sheets:
                subprocess.run([compiler, "-std=c++17", "-O2", str(PROJECT / "BuildTools/signs.cpp"),
                                "-o", str(exe)], check=True)
                output = Path(work) / "signs.bin"
                for sheet in sheets:
                    raw = sheet.read_bytes()
                    output.write_bytes(raw[:32] + zlib.decompress(raw[32:]))
                    subprocess.run([str(exe), str(output), *sheet.stem.split("_")], check=True)
                print(f"C++ reader checked {len(sheets)} sign sheets")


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
    elif profile == "mini":
        preview.extend(["-KoopCentre", "-ResX=1440", "-ResY=900", "-ExecCmds=sg.ShadowQuality 2,sg.GlobalIlluminationQuality 1,sg.ReflectionQuality 1,r.ScreenPercentage 75"])
    else:
        preview.extend(["-ResX=2560", "-ResY=1440", "-ExecCmds=sg.ShadowQuality 3,sg.GlobalIlluminationQuality 3,sg.ReflectionQuality 3,r.ScreenPercentage 100"])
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
    parser.add_argument("--profile", choices=["mini", "full", "balanced", "cinematic"], default="mini" if SYSTEM == "Darwin" else "full")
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
            if args.profile in ("cinematic", "balanced") and action != "bake":
                return {"graphics": read_graphics(text, args.profile)}
        return {}
    if evaluate or args.action in ("all", "build"):
        # A running editor with the same target name in another workspace can
        # trigger hot reload on Mac. That leaves UnrealEditor.modules pointing
        # at an older dylib when the standalone capture process starts.
        run(builder, "KOOPWorldEditor", TARGET, "Development", "-Project=" + str(UPROJECT), "-WaitMutex",
            *(["-NoHotReload"] if TARGET == "Mac" else []),
            *(["-MaxParallelActions=2"] if args.profile == "mini" else []))
    if evaluate or args.action in ("all", "bake"):
        editor("bake", "-run=KoopBake", "-unattended", "-AllowCommandletRendering")
    if evaluate or args.action in ("all", "bake", "smoke", "play", "review", "benchmark", "package", "visit", "survey"):
        check_scene_materials(PROJECT)
    if evaluate or args.action in ("all", "smoke", "play", "review", "benchmark", "package", "visit", "survey"):
        runtime = PROJECT / "Content/KOOP/Runtime/World.json"
        ensure(runtime.is_file() and runtime.read_bytes() == (pack / "World.json").read_bytes(),
               "Run bake first for this revision")
        table = runtime.with_name("Skips.kws")
        ensure(table.is_file() and table.read_bytes() == (pack / table.name).read_bytes(),
               "Run bake to stage the matching stone table")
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
        report = {**hardware(), **measured, "unreal": version, "profile": args.profile, "base": args.base,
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
