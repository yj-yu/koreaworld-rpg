"""Deterministic tests for pack validation, local launch and review helpers."""
import hashlib
import json
import os
import re
import struct
import sys
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path
from unittest.mock import patch

import prepare
import review
import visits


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def image(seed, flat=False):
    header = struct.pack(">IIBBBBB", 640, 360, 8, 2, 0, 0, 0)
    rows = (b"\x00" + bytes(1920))*360 if flat else b"".join(
        b"\x00" + bytes([i % 255, seed, 32])*640 for i in range(360))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")


class LocalTools(unittest.TestCase):
    def test_sign_sheet(self):
        sheet = self.path / "2_3.ksg"
        self.assertIsNone(visits.check_signs(sheet, None, [2, 3]))
        pixels = bytearray(64*4096)
        pixels[32*4096+32] = 255
        quad = struct.pack("<12h4b4H4e", *([0]*12), 127, 0, 0, 0, 0, 0, 1023, 1023, .5, 1, .2, -1)
        body = struct.pack("<iiiI", -3100, 5400, 2800, 1) + quad + pixels
        header = struct.pack("<4sii5I", b"KSG2", 2, 3, 1, 1, 64, len(body), zlib.crc32(body))
        def check(data, tile=(2, 3)):
            sheet.write_bytes(data)
            return visits.check_signs(sheet, hashlib.sha256(data).hexdigest(), list(tile))
        good = header + zlib.compress(body)
        self.assertEqual(check(good), sheet)
        with self.assertRaises(ValueError):
            check(good, (3, 2))
        for damaged in (good[:-1], good + b"extra", header + zlib.compress(body+body),
                        header + zlib.compress(body[:-1]+b"x"), good[:20]+bytes(4)+good[24:]):
            with self.assertRaises(ValueError):
                check(damaged)

    def test_presentation(self):
        mini, full, movie = map(prepare.presentation, ("mini", "full", "cinematic"))
        self.assertIn("-KoopCentre", mini)
        self.assertIn("-ResX=2560", full)
        for args in (mini, full):
            self.assertNotIn("-KoopCinematic", args)
        self.assertIn("-KoopCinematic", movie)
        self.assertNotIn("-KoopCentre", movie)
        self.assertIn("-ResY=2160", movie)
        self.assertIn("-NoVSync", movie)
        commands, = [arg.split("=", 1)[1] for arg in movie if arg.startswith("-ExecCmds=")]
        self.assertTrue(all(re.fullmatch(r"[a-zA-Z.]+ [0-9.]+", item) for item in commands.split(",")))
        settings = dict(item.split() for item in commands.split(","))
        self.assertEqual(len(settings), len(commands.split(",")))
        self.assertEqual(settings["t.MaxFPS"], "0")
        self.assertEqual(settings["r.ScreenPercentage"], "100")
        self.assertEqual(settings["r.DynamicRes.OperationMode"], "0")
        for key in ("Shadow", "GlobalIllumination", "Reflection", "Texture", "AntiAliasing"):
            self.assertEqual(settings["sg." + key + "Quality"], "4")

    def test_cinematic_readback(self):
        expected = {key: float(value) for key, value in (item.split() for item in prepare.cinematic()["commands"])}
        runtime = (prepare.PROJECT / "Source/KOOPWorld/KoopGameMode.cpp").read_text(encoding="utf-8")
        for name in expected:
            self.assertIn('TEXT("' + name + '")', runtime)
        log = "KOOP_VIEWPORT 3840x2160\n" + "".join(f"KOOP_CVAR {k}={v:.6f}\n" for k, v in expected.items())
        self.assertEqual(prepare.read_graphics(log + "KOOP_CVAR secret=1.0\n"),
                         {"width": 3840, "height": 2160, **expected})
        with patch("builtins.print") as warnings:
            result = prepare.read_graphics(log.replace("3840x2160", "2560x1440").replace("t.MaxFPS=0.", "t.MaxFPS=60."))
            self.assertEqual(warnings.call_count, 3)
            self.assertEqual((result["width"], result["t.MaxFPS"]), (2560, 60))
        with self.assertRaisesRegex(ValueError, "viewport"):
            prepare.read_graphics("")

    def test_balanced(self):
        args = prepare.presentation("balanced")
        self.assertIn("-KoopCinematic", args)
        commands, = [arg.split("=", 1)[1] for arg in args if arg.startswith("-ExecCmds=")]
        values = dict(item.split() for item in commands.split(","))
        self.assertEqual(len(values), len(commands.split(",")))
        self.assertEqual(values["sg.GlobalIlluminationQuality"], "3")
        self.assertEqual(values["sg.TextureQuality"], "4")
        self.assertEqual(values["r.ScreenPercentage"], "75")
        self.assertEqual(values["r.VolumetricRenderTarget.Mode"], "0")
        self.assertEqual(values["r.VolumetricCloud.ShadowMap.MaxResolution"], "128")
        self.assertEqual(values["r.VolumetricCloud.ShadowMap.RaySampleMaxCount"], "16")
        # Keep the default weight. Reusing shadow history across distant
        # scene changes can invalidate its Metal render target in UE 5.9.
        self.assertEqual(values.get("r.VolumetricCloud.ShadowMap.TemporalFiltering.NewFrameWeight", "1"), "1")
        self.assertEqual(values["t.MaxFPS"], "0")
        code = (prepare.PROJECT / "Source/KOOPWorld/KoopGameMode.cpp").read_text(encoding="utf-8")
        for key in values:
            self.assertIn(f'TEXT("{key}")', code)
        log = "KOOP_VIEWPORT 1600x900\n" + "".join(f"KOOP_CVAR {key}={val}\n" for key, val in values.items())
        with patch("builtins.print") as warnings:
            self.assertEqual(len(prepare.read_graphics(log, "balanced")), len(values)+2)
            warnings.assert_not_called()

    def test_scene_materials(self):
        # A stale shader can leave valid World.json and mesh files behind.
        table = self.path / "Source/KOOPWorld/Public/KoopSurfaces.h"
        graph = self.path / "Source/KOOPWorldEditor/KoopMaterials.h"
        passer = graph.with_name("KoopPasserMaterial.h")
        for target in (table, graph, passer):
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes((prepare.PROJECT / target.relative_to(self.path)).read_bytes())
        paths = prepare.scene_materials(self.path)
        self.assertEqual(len(paths), 21)
        source = passer.read_bytes()
        passer.write_bytes(source + b"// changed walk shader\n")
        self.assertTrue(set(paths).isdisjoint(prepare.scene_materials(self.path)))
        passer.write_bytes(source)
        for style in ("siteRoof", "vehicleTint", "meadow", "powerWire", "localSite", "siteMask", "beacon",
                      "passers", "windTurbine", "turf"):
            self.assertTrue(any(f"{style}_Both" in p.name for p in paths))
        self.assertTrue(any("siteMask_Front" in p.name for p in paths))
        self.assertTrue(any("localSite_Front" in p.name for p in paths))
        self.assertTrue(any("sign1_Both_Mask500000" in p.name for p in paths))
        self.assertTrue(any("footshade" in p.name for p in paths))
        with self.assertRaisesRegex(ValueError, "bake"):
            prepare.check_scene_materials(self.path)
        paths[0].parent.mkdir(parents=True)
        for asset in paths:
            asset.write_bytes(b"fixture")
        text = graph.read_text(encoding="utf-8-sig")
        graph.write_bytes(text.replace("\n", "\r\n").encode("utf-8-sig"))
        self.assertEqual(paths, prepare.scene_materials(self.path))
        prepare.check_scene_materials(self.path)
        paths[-1].write_bytes(b"")
        with self.assertRaisesRegex(ValueError, "bake"):
            prepare.check_scene_materials(self.path)
        paths[-1].write_bytes(b"fixture")
        graph.write_bytes((text + "// different coating\n").encode("utf-8"))
        with self.assertRaisesRegex(ValueError, "bake"):
            prepare.check_scene_materials(self.path)

    def test_landmark_lighting(self):
        prepare.check_light({})
        prepare.check_light({}, site=True)
        prepare.check_light({"light": {"ramp": [0, .55, 1]}}, site=True)
        prepare.check_light({"light": {"ramp": [.11, .55, 1], "power": 1.23}}, site=True)
        prepare.check_light({"lampTint": [.76, .72, .68], "lampPower": 1})
        bucket = {"lampTint": [1, .8, .7], "lampPower": 1, "lampRamp": [.18, 1.15, 1.85]}
        prepare.check_light({**bucket, "vertexLight": "night"})
        for edit in ({"lampRamp": [0, 1]}, {"lampRamp": [0, -1, 1]}, {"vertexLight": "invalid"},
                     {"lampRamp": [1, 2, 3], "lampTint": [2e38, 0, 0]}):
            with self.assertRaises(ValueError):
                prepare.check_light({**bucket, **edit})
        for record in ({"lampTint": [0, 1, 1]}, {"lampPower": 1},
                       {"lampPower": 1, "lampTint": [1, 1, -1]}):
            with self.assertRaises(ValueError):
                prepare.check_light(record)
        for power in (False, -1, 1e39, float("nan"), float("inf"), "1", 3e38):
            with self.assertRaises(ValueError):
                prepare.check_light({"light": {"ramp": [0, .55, 2], "power": power}}, site=True)

    def setUp(self):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.path = Path(td.name) / "KO-OP test"
        self.path.mkdir()

    def test_flight_art(self):
        group = dict(id="crowd/sky_suit", category="actor")
        def mount(kind, point):
            return dict(material="prop", flight=dict(kind=kind, pivot=point))
        parts = [mount("jet", [24.5, v*12.2, 94]) for v in (-1, 1)]
        parts += [mount("shoulder", [0, v*28.3, 143.5]) for v in (-1, 1)]
        parts += [mount("hip", [0, v*11.5, 89.3]) for v in (-1, 1)]
        variant = dict(parts=parts + [dict(material="prop", powered=True)], tier="detail")
        prepare.check_flight(group, variant)
        for invalid in [dict(variant, tier="base"), dict(variant, parts=parts[:-1]),
                        dict(variant, parts=parts+[mount("jet", [24.5, 12, 90])]),
                        dict(variant, parts=parts+[mount("jet", [24.5, 12, float("nan")])])]:
            with self.assertRaises(ValueError):
                prepare.check_flight(group, invalid)
        with self.assertRaises(ValueError):
            prepare.check_flight(dict(group, id="fleet/car"), variant)

    def test_vehicle_art(self):
        group = dict(id="fleet/city", category="actor")
        def wheel(x, spin=True, steer=False):
            return dict(material="prop", wheel=dict(pivot=[x, 67, 32], spin=spin, steer=steer))
        parts = [wheel(-108, steer=True), wheel(-108, False, True), wheel(122)]
        front = dict(material="prop", vehicleLamp="head")
        def verify(extra, tier="detail", model=group):
            prepare.check_vehicle(model, dict(tier=tier, parts=parts + [extra]))
        verify(front)
        for bad in [wheel(float("nan")), wheel(999999), wheel(11, 1), wheel(12, False),
                    wheel(-108), dict(front, vehicleLamp="unknown"), dict(front, **wheel(2))]:
            with self.assertRaises(ValueError):
                verify(bad)
        with self.assertRaises(ValueError):
            verify(front, tier="base")
        with self.assertRaises(ValueError):
            verify(front, model=dict(id="traffic/car", category="actor"))

    def test_vehicle_optics(self):
        rig = dict(head=[-210., 53., 60.], tail=[200., 55., 70.], power=1.)
        for key in ("fleet/city", "traffic/taxi"):
            vehicle = dict(id=key, category="actor")
            prepare.check_lenses(vehicle)
            prepare.check_lenses(dict(vehicle, lenses=rig))
            prepare.check_lenses(dict(vehicle, lenses=dict(rig, head=[-50, 0, 80], power=.45)))
            for bad in (dict(rig, head=rig["tail"]), dict(rig, tail=[1, -30, 1]),
                        dict(rig, tail=[20, 0, 3000]), dict(rig, head=[-30, 1, float("nan")]),
                        dict(rig, power=True), dict(rig, power=0), dict(rig, power=1.1), None, {}):
                with self.assertRaises(ValueError):
                    prepare.check_lenses(dict(vehicle, lenses=bad))
        with self.assertRaises(ValueError):
            prepare.check_lenses(dict(id="crowd/doctor", category="actor", lenses=rig))

    def test_timing(self):
        path = self.path / "sample.csv"
        header = "frame,frame_ms,view\n"
        rows = [f"{i},{10 if i < 799 else 90},{i//100}\n" for i in range(800)]
        path.write_text(header + "".join(rows))
        report = prepare.check_stats(path)
        self.assertEqual(report["slowest1PercentFPS"], 50)
        self.assertEqual(report["poses"][7]["worstMs"], 90)
        self.assertEqual(report["poses"][4]["kst"], "18:30")
        self.assertEqual(report["over33ms"], 1)
        for bad in [rows[100:], rows[:-100], [*rows, "800,nan,7\n"], rows[::-1]]:
            path.write_text(header + "".join(bad))
            with self.assertRaises(ValueError):
                prepare.check_stats(path)

    def test_review(self):
        for i, name in enumerate(review.VIEWS):
            (self.path / (name + ".png")).write_bytes(image(i))
        self.assertEqual(len(review.check_capture(self.path)), len(review.VIEWS))
        for candidate in [image(0), image(6)[:-12], image(7, True), bytes(256)]:
            (self.path / "night.png").write_bytes(candidate)
            with self.assertRaises(ValueError):
                review.check_capture(self.path)

    def test_local_bundle(self):
        # Test with artificial images and timings, never used as engine results.
        csv = self.path / "samples.csv"
        csv.write_text("frame,frame_ms,view\n" + "".join(f"{i},16.67,{i}\n" for i in range(8)))
        report = {"unreal": [5, 6, 1], "scene": "test", "base": False, "profile": "mini",
                  "frames": 8, "unknown": str(self.path)}
        views = {}
        for lang in ("ko", "en"):
            folder = self.path / lang
            folder.mkdir()
            views[lang] = folder
            for i, name in enumerate(review.VIEWS):
                (folder / (name + ".png")).write_bytes(image(i + (10 if lang == "en" else 0)))
            (folder / "editor.log").write_text("excluded")
            meta = {**report, "language": lang, "frames": review.check_capture(folder)}
            (folder / "Review.json").write_text(json.dumps(meta))
        target = self.path / "result.zip"
        prepare.bundle_results(views, report, csv, target)
        with zipfile.ZipFile(target) as result:
            self.assertEqual(len(result.namelist()), 2*len(review.VIEWS) + 3)
            self.assertNotIn("ko/editor.log", result.namelist())
            self.assertNotIn(b"unknown", result.read("Benchmark.json"))
            self.assertNotIn(b"unknown", result.read("Review.json"))
            self.assertEqual(result.read("en/city.png"), image(10))
        with self.assertRaisesRegex(ValueError, "mismatch"):
            prepare.bundle_results(views, {**report, "scene": "other"}, csv, self.path / "bad.zip")
        (views["ko"] / "river.png").write_bytes(image(31))
        with self.assertRaisesRegex(ValueError, "Stale"):
            prepare.bundle_results(views, report, csv, self.path / "bad.zip")

    def test_texture_binding(self):
        folder = self.path / "Textures"
        folder.mkdir()
        payload = struct.pack("<4sIIIII4B", b"KWT1", 1, 1, 2, 0, 1, 255, 127, 128, 255)
        digest = hashlib.sha256(payload).hexdigest()
        key = hashlib.sha256(("||" + digest + "/0||").encode()).hexdigest()[:24]
        entry = {"hash": digest, "name": "T_1_" + digest[:24], "uv": 0}
        target = folder / (entry["name"] + ".kwt")
        target.write_bytes(payload)
        part = {"material": "prop", "maps": {"normal": entry}, "surfaceKey": key, "normalScale": 1, "occlusion": 1}
        self.assertEqual(prepare.check_surface(self.path, part, {}), "_P" + key)
        for bad in [{"surfaceKey": "f"*24}, {"maps": {"ao": entry}}, {"maps": {"normal": {**entry, "uv": 1}}},
                    {"occlusion": 1.1}, {"normalScale": float("nan")}]:
            with self.assertRaises(ValueError):
                prepare.check_surface(self.path, {**part, **bad}, {})
        target.write_bytes(payload[:-1] + b"\x7f")
        with self.assertRaisesRegex(ValueError, "Texture changed"):
            prepare.check_surface(self.path, part, {})

    def test_current(self):
        def mesh(depth, x, z):
            return bytes(16) + struct.pack("<14f", 350, 425, 3000, 0, 0, 1, depth, 1, x, z, 1, 1, 1, 1)
        seams = {}
        for _ in range(2):
            prepare.check_water(mesh(.25, .14, .35), 1, seams)
        self.assertEqual(len(seams), 1)
        with self.assertRaisesRegex(ValueError, "boundary"):
            prepare.check_water(mesh(.25, .14, -.35), 1, seams)
        for row in [mesh(0, .14, .35), mesh(.25, 0, 1)]:
            with self.assertRaisesRegex(ValueError, "Invalid surface"):
                prepare.check_water(row, 1, {})

    def test_detection(self):
        with patch.dict(os.environ, {"UE_ROOT": ""}), patch.object(prepare, "TARGET", "Mac"), \
                patch.object(prepare, "install_candidates", side_effect=lambda: self.path.glob("UE_5.*")):
            for minor in (9, 10, 11):
                root = self.path / ("UE_5." + str(minor))
                binary = root / "Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor"
                binary.parent.mkdir(parents=True)
                binary.touch()
                if minor == 11:
                    continue
                version = root / "Engine/Build/Build.version"
                version.parent.mkdir()
                version.write_text(json.dumps({"MajorVersion": 5, "MinorVersion": minor, "PatchVersion": 0}))
            self.assertEqual(prepare.find_engine(None), (self.path / "UE_5.10").resolve())
            self.assertEqual(prepare.find_engine(self.path / "UE_5.9"), (self.path / "UE_5.9").resolve())

    def test_mac_diagnosis(self):
        root = self.path / "UE_5.6"
        build = root / "Engine/Build"
        (build / "BatchFiles/Mac").mkdir(parents=True)
        (build / "Build.version").write_text(json.dumps({"MajorVersion": 5, "MinorVersion": 6, "PatchVersion": 1}))
        (build / "BatchFiles/Mac/Build.sh").touch()
        hw = {"xcode": "Xcode", "metalCompiler": False, "node": None, "memoryGiB": 16}
        with patch.object(prepare, "SYSTEM", "Darwin"), patch.object(prepare, "TARGET", "Mac"), \
                patch.object(prepare, "hardware", return_value=hw):
            result = prepare.diagnose(root, self.path, "full")
            self.assertEqual(result["unreal"], [5, 6, 1])
            self.assertTrue(result["builder"])
            self.assertFalse(result["packager"])
            self.assertIn("Metal", str(result["notes"]))
            self.assertIn("--profile mini", str(result["notes"]))
            self.assertNotIn(str(self.path), str(result))
            self.assertIsNone(prepare.diagnose(None, self.path, "mini")["unreal"])

    def test_custom_scene_is_data_only(self):
        script = self.path / "simulation/tools/pc/day.mjs"
        script.parent.mkdir(parents=True)
        script.write_text("throw Error('never run from custom data')")
        self.assertFalse(prepare.has_rule(self.path / "Unreal", "day.mjs"))
        with patch.object(prepare, "INPUT", self.path / "Unreal"):
            self.assertTrue(prepare.has_rule(self.path / "Unreal", "day.mjs"))
            self.assertFalse(prepare.has_rule(self.path / "Unreal", "stone.mjs"))

    def test_stale_log(self):
        # A no-op editor cannot reuse success from a preceding run.
        pack = self.path / "Inputs/Unreal"
        pack.mkdir(parents=True)
        world = pack / "World.json"
        world.write_bytes(b"{}")
        log = self.path / "Saved/Koop-bake.log"
        log.parent.mkdir()
        log.write_bytes(b"KOOP_BAKE_OK")
        args = ["prepare.py", "bake", "--scene", str(pack)]
        with patch.object(prepare, "PROJECT", self.path), patch.object(prepare, "find_engine", return_value=self.path), \
                patch.object(prepare, "engine_version", return_value=[5, 6, 0]), patch.object(prepare, "check_pack"), \
                patch.object(sys, "argv", args), patch.object(prepare.subprocess, "run") as launch:
            with self.assertRaises(FileNotFoundError):
                prepare.main()
            self.assertEqual(launch.call_args.kwargs["env"]["KOOP_SCENE"], str(pack.resolve()))
            self.assertEqual(log.with_suffix(".previous.log").read_bytes(), b"KOOP_BAKE_OK")


if __name__ == "__main__":
    unittest.main()
