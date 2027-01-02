"""Deterministic tests for pack validation, local launch and review helpers."""
import gzip
import hashlib
import json
import os
import re
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path
from unittest.mock import patch

import editor_input
import live_stats
import prepare
import review
import shaders
import starter
import starter_source
import visits


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def image(seed, flat=False):
    header = struct.pack(">IIBBBBB", 640, 360, 8, 2, 0, 0, 0)
    rows = (b"\x00" + bytes(1920))*360 if flat else b"".join(
        b"\x00" + bytes([i % 255, seed, 32])*640 for i in range(360))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")


class LocalTools(unittest.TestCase):
    def test_mini_checkout(self):
        self.check_starter(starter_source.MAC)

    def test_windows_checkout(self):
        self.check_starter(starter_source.WINDOWS)

    def check_starter(self, platform):
        # Use Git's local transport to exercise filtering and fast forwards.
        # Never fetch from the project or use a personal working directory.
        source = self.path / "origin"
        source.mkdir()
        git = starter_source.git

        def install(path, revision, update=False):
            starter_source.prepare(path, revision, update, platform)

        git(source, "init", "-q")
        for key, value in (("user.name", "KO-OP fixture"), ("user.email", "local@example.invalid"),
                           ("commit.gpgsign", "false"), ("uploadpack.allowfilter", "true"),
                           ("uploadpack.allowanysha1inwant", "true")):
            git(source, "config", key, value)
        git(source, "commit", "--allow-empty", "-qm", "prehistory")
        for name in (*starter_source.REQUIRED, "research/extra/file", "audit/report", "public/car"):
            file = source / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(b"first")
        git(source, "add", "-f", ".")
        git(source, "commit", "-qm", "first")
        first = git(source, "rev-parse", "HEAD")
        player = self.path / "새 게임"
        local = player / "public/car"
        with patch.object(starter_source, "SOURCE", source.as_uri()):
            with patch.object(starter_source, "fetch", side_effect=OSError("offline")), self.assertRaises(OSError):
                install(player, first)
            self.assertFalse(player.exists())
            install(player, first)
            self.assertEqual(starter_source.installed(player, platform), (first, False))
            other = starter_source.MAC if platform == starter_source.WINDOWS else starter_source.WINDOWS
            self.assertIsNone(starter_source.installed(player, other))
            if platform == starter_source.WINDOWS:
                self.assertEqual(git(player, "config", "--local", "core.longpaths"), "true")
            self.assertFalse((player / "audit").exists())
            self.assertFalse((player / "research/extra").exists())
            self.assertEqual(local.read_bytes(), b"first")
            (source / "public/car").write_bytes(b"second")
            git(source, "commit", "-qam", "second")
            second = git(source, "rev-parse", "HEAD")
            with patch.object(starter_source, "fetch", side_effect=AssertionError("unexpected network")):
                install(player, first)
                install(player, second)
                self.assertEqual(git(player, "rev-parse", "HEAD"), first)
                local.write_bytes(b"team work")
                with self.assertRaises(ValueError):
                    install(player, second, True)
                self.assertEqual(local.read_bytes(), b"team work")
                local.write_bytes(b"first")
                git(player, "checkout", "-qb", "collaboration")
                with self.assertRaises(ValueError):
                    install(player, second, True)
                git(player, "checkout", "-q", platform.branch)
                git(player, "config", "--local", "remote.origin.url", self.path.as_uri())
                with self.assertRaises(ValueError):
                    install(player, second, True)
                git(player, "config", "--local", "remote.origin.url", source.as_uri())
            # A collaborator can save an edit during a large download.
            fetch = starter_source.fetch

            def concurrent_edit(*args):
                fetch(*args)
                local.write_bytes(b"saved during update")

            with patch.object(starter_source, "fetch", side_effect=concurrent_edit), self.assertRaises(ValueError):
                install(player, second, True)
            self.assertEqual(local.read_bytes(), b"saved during update")
            self.assertEqual(git(player, "rev-parse", "HEAD"), first)
            local.write_bytes(b"first")
            saved = player / "keep.txt"
            saved.write_bytes(b"local")
            install(player, second, True)
            self.assertEqual(local.read_bytes(), b"second")
            with self.assertRaises(ValueError):
                install(player, first, True)
            self.assertEqual(git(player, "rev-parse", "HEAD"), second)
            self.assertEqual(saved.read_bytes(), b"local")
            git(source, "rm", "-q", "apps/unreal/BuildTools/cinematic.json")
            git(source, "commit", "-qm", "incomplete build")
            with self.assertRaises(ValueError):
                install(player, git(source, "rev-parse", "HEAD"), True)
            self.assertEqual(starter_source.installed(player, platform), (second, False))
            with self.assertRaises(ValueError):
                install(self.path, first)
            # Migrate the first ZIP's exact shape without moving its branch.
            old = self.path / "previous"
            old.mkdir()
            git(old, "init", "-q")
            git(old, "remote", "add", "origin", source.as_uri())
            git(old, "fetch", "--no-tags", "--depth=1", "origin", first)
            git(old, "checkout", "-qb", platform.legacy_branch, first)
            with self.assertRaises(ValueError):
                install(old, second, True)
            previous = platform._replace(legacy=first)
            starter_source.prepare(old, second, starter=previous)
            self.assertEqual(git(old, "rev-parse", "HEAD"), first)
            starter_source.prepare(old, second, True, previous)
            self.assertEqual(git(old, "rev-parse", platform.legacy_branch), first)
            self.assertEqual(starter_source.installed(old, platform), (second, False))

    def test_starter_archives(self):
        revision = "abc1" * 10

        def committed(command, cwd):
            self.assertEqual(cwd, self.path)
            if command[1] == "rev-parse":
                return revision.encode()
            self.assertEqual(command[:2], ["git", "show"])
            commit, name = command[2].split(":")
            self.assertEqual(commit, revision)
            if name == "apps/unreal/Mac/start-mini.command":
                return b"#!/bin/bash\nrevision=''\n"
            if name.startswith(starter.WINDOWS) and name.endswith((".cmd", ".ps1")):
                return (Path(__file__).parents[1] / "Windows" / Path(name).name).read_bytes()
            return name.encode()

        target = self.path / "starter.zip"
        with patch.object(starter, "check_output", committed):
            self.assertEqual(starter.build(target, self.path, mac=True), revision)
            with self.assertRaises(FileExistsError):
                starter.build(target, self.path, mac=True)
        with zipfile.ZipFile(target) as package:
            folder = "KO-OP Mac mini " + revision[:10] + "/"
            command = folder + "Start.command"
            self.assertEqual(package.getinfo(command).external_attr >> 16, 0o100755)
            self.assertIn(f"revision='{revision}'".encode(), package.read(command))
            self.assertIn(revision.encode(), package.read(folder + "README.txt"))
            play = folder + "Play-1080p.command"
            self.assertEqual(package.getinfo(play).external_attr >> 16, 0o100755)
            self.assertIn(b'/Start.command" --realtime "$@"', package.read(play))
            allow = ("Start.command", "Play-1080p.command", "README.txt", "LICENSE", "NOTICE", "apps/unreal/KOOPWorld.uproject",
                     "apps/unreal/BuildTools/starter_source.py", "apps/unreal/BuildTools/prepare.py",
                     "apps/unreal/BuildTools/review.py", "apps/unreal/BuildTools/visits.py",
                     "apps/unreal/BuildTools/editor_input.py")
            self.assertCountEqual(package.namelist(), [folder + name for name in allow])
        target = self.path / "windows.zip"
        with patch.object(starter, "check_output", committed):
            self.assertEqual(starter.build(target, self.path), revision)
        with zipfile.ZipFile(target) as package:
            self.assertCountEqual(package.namelist(), ["KO-OP-PC.cmd", "KO-OP-1080p.cmd", "start-unreal.ps1", "starter_source.py",
                                                       "README.txt", "LICENSE", "NOTICE"])
            self.assertIn(b"-Cinematic -FirstRevision " + revision.encode() + b" %*", package.read("KO-OP-PC.cmd"))
            play = package.read("KO-OP-1080p.cmd")
            self.assertIn(b"-Cinematic -Realtime -FirstRevision " + revision.encode() + b" %*", play)
            self.assertEqual(play.count(revision.encode()), 1)
            self.assertIn(b"[switch]$Realtime", package.read("start-unreal.ps1"))
            self.assertIn(b"[switch]$Update", package.read("start-unreal.ps1"))
            self.assertEqual(package.read("starter_source.py"), starter.CHECKOUT.encode())

    def test_live_play_intervals(self):
        # Streaming capture with later columns, an unfocused gap and private
        # engine metadata. The summary is numeric and focus-scoped.
        header = "Events,KOOP/PlayIntervalMs,KOOP/FrameBytesRead"
        complete = (header + ",KOOP/SkippedFrames,KOOP/TrafficShadows,KOOP/SourceAgeMs"
                    ",KOOP/ActorBatchWrites,KOOP/ActorBatchReuses")
        content = (header + '\n"first,frame",10,256\n,0,4096,0,12,990,88,9\n,20,28,1,3,500\n'
                   ',40,28,1,2,501\n,15,256,0,2,0,10,7\n' + complete + '\n[Platform],private,hidden\n')
        capture = self.path / "live.csv"
        capture.write_text(content, encoding="utf-8-sig")
        result = live_stats.summarize(capture)
        self.assertEqual(result, {"foreground": prepare.metrics([10, 20, 40, 15]),
                                  "totals": {"FrameBytesRead": 568, "SkippedFrames": 2,
                                             "ActorBatchWrites": 10, "ActorBatchReuses": 7},
                                  "peaks": {"TrafficShadows": 3}, "sourceOlderThan500ms": 1})
        compressed = self.path / "live.csv.gz"
        compressed.write_bytes(gzip.compress(content.encode("utf-8")))
        self.assertEqual(result, live_stats.summarize(compressed))
        for data in ("frame,frame_ms,view\n0,20,0\n", header + "\n,0,28\n",
                     header + "\n,NaN,28\n", header + "\n,20,-1\n", header + ",KOOP/PlayIntervalMs\n"):
            capture.write_text(data, encoding="utf-8")
            with self.assertRaises(ValueError):
                live_stats.summarize(capture)

    def test_realtime_capture(self):
        capture = self.path / "realtime.csv"
        header = "Events,KOOP/PlayIntervalMs,KOOP/SourceAgeMs"
        complete = header + ",KOOP/PrimaryPercent,KOOP/RenderGpuMs"
        # The added columns start mid-session. A focus gap, a stale packet
        # and a manual override each interrupt the transition counter.
        data = (header + "\n,16,8\n,15,8,83,11\n,19,8,83,18\n,20,8,77,19\n,0,0,67,123\n"
                ",16,4,72,0\n,28,501,67,99\n,16,500,88,15\n,12,5,0,0\n,13,0,100,12\n" + complete + "\n")
        capture.write_text(data, encoding="utf-8")
        stats = live_stats.summarize(capture)
        self.assertEqual(stats["foreground"]["frames"], 9)
        self.assertEqual(stats["sourceOlderThan500ms"], 1)
        self.assertEqual(stats["realtime"], {"framesByPrimaryPercent": {"83": 2, "77": 1, "72": 1, "88": 1, "100": 1},
                                            "changes": 1, "gpuSamples": 5, "gpuP50ms": 15.,
                                            "gpuP95ms": 19., "gpuOverBudget": 2})
        capture.write_text(complete + "\n,16,3,83,0\n", encoding="utf-8")
        self.assertEqual(live_stats.summarize(capture)["realtime"],
                         {"framesByPrimaryPercent": {"83": 1}, "changes": 0, "gpuSamples": 0})
        for row in (",16,0,101,10", ",16,0,67.25,9", ",16,0,88,nan", ",16,0,72,250"):
            capture.write_text(complete + "\n" + row, encoding="utf-8")
            with self.assertRaises(ValueError):
                live_stats.summarize(capture)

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
        self.assertEqual(mini[2:], prepare.graphics("mini"))
        self.assertEqual(full[1:], prepare.graphics("full"))
        for args in (mini, full):
            self.assertNotIn("-KoopCinematic", args)
        play = prepare.presentation("realtime")
        self.assertEqual(play[:2], ["-windowed", "-KoopRealtime"])
        self.assertEqual(play[2:], prepare.graphics("realtime"))
        self.assertEqual(play[2:4], ["-ResX=1920", "-ResY=1080"])
        self.assertIn("t.MaxFPS 60", play[-1])
        self.assertIn("r.AntiAliasingMethod 4", play[-1])
        self.assertNotIn("r.ScreenPercentage ", play[-1])
        self.assertNotIn("r.DynamicRes.", play[-1])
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
        self.assertEqual(len(set(paths)), 22)
        self.assertEqual(len(paths), 22)
        runtime = self.path / "Content/KOOP/Runtime/World.json"
        runtime.parent.mkdir(parents=True)
        key = "ab" * 12
        runtime.write_text(json.dumps({"libraryKey": key}))
        library = set(prepare.scene_materials(self.path)) - set(paths)
        self.assertEqual(len(library), 5)
        self.assertEqual({p.name.split("_")[2] for p in library}, {"terrain", "road", "wall", "shop", "glass"})
        self.assertTrue(all(p.name.endswith("_L" + key + ".uasset") for p in library))
        for bad in (key.upper(), key[:-1], 42):
            runtime.write_text(json.dumps({"libraryKey": bad}))
            with self.assertRaisesRegex(ValueError, "surface key"):
                prepare.scene_materials(self.path)
        runtime.unlink()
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
        self.assertIn("match_Both_G", paths[-1].name)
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

    def test_compact_scene_needs_no_live_materials(self):
        # pc:unreal stages no citizens, so the bake writes none of the live materials.
        world = self.path / "World.json"
        world.write_text(json.dumps({"groups": [{"id": "centre"}, {"id": "crowd/sky_suit"}]}))
        self.assertFalse(prepare.has_scene_materials(self.path))
        world.write_text(json.dumps({"groups": [{"id": "centre"}, {"id": "crowd/kr-youth-m_16"}]}))
        self.assertTrue(prepare.has_scene_materials(self.path))
        world.write_text("{}")
        self.assertFalse(prepare.has_scene_materials(self.path))

    def test_wide_literals(self):
        # Which of these DXC leaves as a double depends on the surrounding code, so none may stay.
        for code in ("float a=c?(d?1.:2.):3.;", "float b=step(x,k==7?.30:o?.61:.34)*y;",
                     "x+=a?(b?-1.:1e-3):.5;", "float q=lerp(a?(b?1.:2.):3.,4.,t);",
                     "float w = outer ? (flakes ? 160. : 96.) : (flakes ? 32. : 28.);"):
            self.assertEqual(len(shaders.wide_choices(code)), 1, code)
        for code in ("float a=c?(d?1.f:2.f):3.f;", "float a=c?1.:2.;", "float a=c?(d?1.:x):3.;",
                     "int a=c?(d?1:2):3;", "// float a=c?(d?1.:2.):3.;\nfloat z=1.;",
                     "float q=f(a?1.:2.,b?3.:4.);",
                     "float3 t=!s?(z<.3?float3(.36,.37,.38):float3(.05,.053,.058)):float3(1,1,1);"):
            self.assertEqual(shaders.wide_choices(code), [], code)
        for name, source in shaders.expressions():
            self.assertEqual(shaders.wide_choices(source), [], name)

    def test_derivative_components(self):
        # ddx(x) is 0 in some compute passes, and 0.z is not HLSL.
        for code in ("float a=ddx(Eye).z;", "float2 d=float2(dot(ddy( Eye ),side),ddy(Eye) .z);",
                     "float w=fwidth(q*f(2.)).x;", "float s=ddx(f(g(p))).y;"):
            self.assertTrue(shaders.SLOPE_PART.search(code), code)
        for code in ("float3 e=ddx(Eye); float a=e.z;", "float w=length(fwidth(Pcm.xy))*.01;",
                     "float2 per=(dx*ddx(q)+dy*ddy(q))/max(dx*dx+dy*dy,.1);", "float3 g=cross(ddx(Eye),ddy(Eye));"):
            self.assertIsNone(shaders.SLOPE_PART.search(code), code)

    def test_dome_signs(self):
        payload = bytearray(16+4*56)
        for i, (u, v) in enumerate(((.1, .2), (.3, .2), (.3, .4), (.1, .4))):
            struct.pack_into("<ff", payload, 40+i*56, u, v)
        prepare.check_dome_signs(payload, 4)
        for uv in ((.1, .2), (float("nan"), .2), (0, 1)):
            struct.pack_into("<ff", payload, 40+56, *uv)
            with self.assertRaisesRegex(ValueError, "signage"):
                prepare.check_dome_signs(payload, 4)
        with self.assertRaisesRegex(ValueError, "signage"):
            prepare.check_dome_signs(bytes(len(payload)), 4)

    def test_palace_material(self):
        model = "models/heroes/changdeokgung"
        p = {"palaceSurface": "Timber_Dancheong", "material": "prop", "twoSided": True,
             "lampTint": [.72, .49, .29], "lampPower": 1}
        prepare.check_palace(model, "base", p)
        for patch in ({"twoSided": False}, {"maps": {}}, {"palaceSurface": "Bronze_Hardware"},
                      {"vertexLight": "always"}, {"lampPower": -1}, {"lampTint": []}):
            with self.assertRaises(ValueError):
                prepare.check_palace(model, "base", {**p, **patch})
        for other, tier in ((model, "detail"), ("models/heroes/jongmyo", "base")):
            with self.assertRaises(ValueError):
                prepare.check_palace(other, tier, p)

    def test_shrine_light_parameters(self):
        model = "models/heroes/jongmyo"
        p = {"shrineBounce": [-.25, -.38, .89, .24, .76], "twoSided": True,
             "vertexLight": "always", "material": "prop"}
        stone = {"shrineSurface": "Stone_Granite", "twoSided": True, "material": "prop"}
        prepare.check_shrine_light(model, "base", stone)
        for change in ({"lampTint": []}, {"shrineBounce": []}, {"maps": {}}, {"twoSided": False}):
            with self.assertRaisesRegex(ValueError, "paving"):
                prepare.check_shrine_light(model, "base", {**stone, **change})
        with self.assertRaisesRegex(ValueError, "paving"):
            prepare.check_shrine_light(model, "detail", stone)
        prepare.check_shrine_light(model, "base", p)
        prepare.check_shrine_light(model, "base", {**p, "shrineSurface": "Timber_Dancheong"})
        with self.assertRaises(ValueError):
            prepare.check_shrine_light(model, "base", {**p, "shrineSurface": "Bronze_Gold"})
        for fields in ({"twoSided": False}, {"alpha": "BLEND"}, {"maps": {}}, {"lampRamp": [0, 1, 2]},
                       {"shrineBounce": [0, 0, 0, 1, 0]}, {"shrineBounce": [1, 0, 0, 1]},
                       {"shrineBounce": [1, 0, 0, 1, -1]}, {"shrineBounce": [False, 0, 1, 0, 1]},
                       {"shrineBounce": [float("nan"), 1, 0, 0, 1]}):
            with self.assertRaises(ValueError):
                prepare.check_shrine_light(model, "base", {**p, **fields})
        for id_, tier in ((model, "ultra"), ("other", "base")):
            with self.assertRaises(ValueError):
                prepare.check_shrine_light(id_, tier, p)

    def test_vertex_light_uses_every_placement_clock(self):
        part = {"material": "prop", "lampTint": [1, .42, .078], "lampPower": 1, "vertexLight": "always"}
        place = {"light": {"ramp": [0, .55, 1]}}
        prepare.check_light(part, placements=[place])
        override = {"light": {"ramp": [0, 1, 2], "power": .5}}
        prepare.check_light({**part, "lampPower": 2e38}, placements=[place, override])
        for clocks in ([], [place, {}], [place, {"light": {"ramp": [0, 1]}}],
                       [place, {"light": {"ramp": [0, 1, 2]}}]):
            with self.assertRaises(ValueError):
                prepare.check_light({**part, "lampPower": 2e38}, placements=clocks)
        for edit in ({"vertexLight": "night"}, {"material": "road"}, {"maps": {}},
                     {"lampTint": [0, 1, -1]}, {"lampPower": float("inf")}):
            with self.assertRaises(ValueError):
                prepare.check_light({**part, **edit}, placements=[place])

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

    def test_graphics_profiles(self):
        # One file holds the hardware profiles for prepare.py and for the live launcher.
        mini, full = prepare.graphics("mini"), prepare.graphics("full")
        self.assertEqual(mini[:2], ["-ResX=1440", "-ResY=900"])
        self.assertEqual(full[:2], ["-ResX=2560", "-ResY=1440"])
        # Temporal super resolution took a quarter of the frame on a Mac. The light profile
        # draws at full size with plain temporal anti-aliasing instead, which costs less.
        self.assertIn("r.AntiAliasingMethod 2", mini[2].split("=", 1)[1].split(","))
        self.assertIn("r.ScreenPercentage 100", mini[2].split("=", 1)[1].split(","))
        # Nothing in the light profile's scenes lies beyond 2.6 km, the render thread need not wait
        # for the last frame's occlusion answers, and no light here uses distance field shadows.
        for command in ("r.Shadow.Virtual.Clipmap.LastLevel 18", "r.Shadow.Virtual.NonNanite.IncludeInCoarsePages 0",
                        "r.DistanceFieldShadowing 0", "r.NumBufferedOcclusionQueries 2"):
            self.assertIn(command, mini[2].split("=", 1)[1].split(","))
        self.assertNotIn("r.AntiAliasingMethod", full[2])
        with self.assertRaises(KeyError):
            prepare.graphics("cinema")
        table = (prepare.PROJECT / "BuildTools/graphics.json").read_text(encoding="utf-8")
        with patch.object(prepare.Path, "read_text", return_value=table.replace("sg.ShadowQuality 2", "quit")):
            with self.assertRaisesRegex(ValueError, "graphics"):
                prepare.graphics("mini")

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

    def test_geometry_numbers(self):
        # The quick checks of a mesh must agree with a plain reading of every number,
        # wherever the bad one sits and whatever its sign or payload.
        isfinite = prepare.math.isfinite
        plain = lambda raw: all(isfinite(v) for v, in struct.iter_unpack("<f", raw))
        good = struct.pack("<10f", 0., -0., 1.5, -3.25e9, 1e-45, 3.4e38, -3.4e38, 1.7e38, 2.**127, -(2.**127))
        self.assertTrue(plain(good) and prepare.finite_floats(good))
        for bad in (0x7f800000, 0xff800000, 0x7fc00000, 0xffc00000, 0x7f800001, 0xffffffff):
            for at in range(11):
                raw = good[:4*at] + struct.pack("<I", bad) + good[4*at:]
                self.assertFalse(prepare.finite_floats(raw), (hex(bad), at))
                self.assertFalse(prepare.finite_floats(memoryview(bytes(16) + raw)[16:]))
        # Every pattern of the sign, the exponent and the top of the fraction.
        for high in range(65536):
            raw = struct.pack("<I", high << 16 | 1)
            self.assertEqual(prepare.finite_floats(raw), plain(raw), hex(high))
        long = struct.pack("<f", 12.5)*100000
        self.assertTrue(prepare.finite_floats(long))
        self.assertFalse(prepare.finite_floats(long + struct.pack("<f", float("inf"))))
        corners = struct.pack("<6I", 0, 3, 1, 2, 3, 0)
        self.assertTrue(prepare.indices_below(corners, 4))
        self.assertFalse(prepare.indices_below(corners, 3))
        self.assertFalse(prepare.indices_below(corners + struct.pack("<I", 0xffffffff), 4))
        self.assertTrue(prepare.indices_below(memoryview(bytes(16) + corners)[16:], 4))

    def test_review(self):
        for i, name in enumerate(review.VIEWS):
            (self.path / (name + ".png")).write_bytes(image(i))
        self.assertEqual(len(review.check_capture(self.path)), len(review.VIEWS))
        for candidate in [image(0), image(6)[:-12], image(7, True), bytes(256)]:
            (self.path / "night.png").write_bytes(candidate)
            with self.assertRaises(ValueError):
                review.check_capture(self.path)

    def test_readme_links(self):
        # The standalone archive ships this folder without the checkout around it. Every file the
        # README names must be there too, in the archive as in the checkout.
        text = (prepare.PROJECT / "README.md").read_text(encoding="utf-8")
        links = set(prepare.re.findall(r"\]\((?![a-z][a-z0-9+.-]*:|#)([^)#\s]+)(?:#[^)\s]*)?\)", text))
        self.assertTrue(any(link.endswith("start-unreal.cmd") for link in links))
        self.assertEqual([link for link in sorted(links) if not (prepare.PROJECT / link).is_file()], [])

    def test_bake_report(self):
        # Synthetic UE output. Include missing optional geometry and a warm cache.
        log = ("[000]LogTemp: Display: KOOP_BAKE_MEMORY meshes=0 passes=0 inputMiB=0 targetMiB=384 peakMiB=2345\r\n"
               "LogTemp: Display: KOOP_BAKE_DETAIL requested=2 originals=1 eaves=0 paper=0 moving=1\r\n"
               "[001]LogTemp: Display: KOOP_BAKE_OK parts=3\r\n")
        self.assertEqual(prepare.read_bake("KOOP_BAKE_OK parts=3"), {})
        values = prepare.read_bake(log)
        self.assertEqual((values["originals"], values["peakMiB"], values["meshes"]), (1, 2345, 0))
        for bad in (log + log, log.replace("meshes=0", "meshes=-1"), log.replace("parts=3", "parts=1"),
                    log.replace("originals=1", "originals=3"), log.replace("moving=1", "moving=1 extra"),
                    log.replace("384", "4294967296"), log.split("KOOP_BAKE_OK")[0]):
            with self.assertRaises(ValueError):
                prepare.read_bake(bad)
        with self.assertRaises(ValueError):
            prepare.bake_values({**values, "passes": False})
        path = self.path / "KOOP-Bake.json"
        world = b'{"groups":[{"variants":[{"parts":[{},{}]},{"parts":[{}]}]}]}'
        with self.assertRaisesRegex(ValueError, "part count"):
            prepare.save_bake(path, values, world.replace(b"{},{}", b"{}"))
        self.assertFalse(path.exists())
        with patch("builtins.print") as display:
            report = prepare.save_bake(path, {**values, "local": str(self.path)}, world)
        self.assertIn("Original parts retained", str(display.call_args))
        self.assertEqual(report, {"bake": values})
        self.assertEqual(json.loads(path.read_text()), {"scene": hashlib.sha256(world).hexdigest(), **values})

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
        report["bake"] = {k: 1 for group in prepare.BAKE_FIELDS.values() for k in group}
        report["bake"]["unknown"] = str(self.path)
        target = self.path / "result.zip"
        prepare.bundle_results(views, report, csv, target)
        with zipfile.ZipFile(target) as result:
            self.assertEqual(len(result.namelist()), 2*len(review.VIEWS) + 3)
            self.assertNotIn("ko/editor.log", result.namelist())
            self.assertNotIn(b"unknown", result.read("Benchmark.json"))
            self.assertEqual(json.loads(result.read("Benchmark.json"))["bake"]["parts"], 1)
            self.assertNotIn(b"unknown", result.read("Review.json"))
            self.assertEqual(result.read("en/city.png"), image(10))
        with self.assertRaisesRegex(ValueError, "mismatch"):
            prepare.bundle_results(views, {**report, "scene": "other"}, csv, self.path / "bad.zip")
        (views["ko"] / "river.png").write_bytes(image(31))
        with self.assertRaisesRegex(ValueError, "Stale"):
            prepare.bundle_results(views, report, csv, self.path / "bad.zip")

    def test_palace_pair(self):
        model = "models/heroes/changdeokgung"
        folder = self.path / "Textures"
        folder.mkdir()
        payload = struct.pack("<4sIIIII", b"KWT1", 1024, 256, 1, 1, 1) + bytes(4*1024*256)
        key = hashlib.sha256(payload).hexdigest()
        entry = {"hash": key, "name": "T_1_" + key[:24]}
        target = folder / (entry["name"] + ".kwt")
        target.write_bytes(payload)
        frame, board = (dict(material="prop", twoSided=True, nanite=True, palaceInk=entry,
                             palaceSurface=role, lampTint=[.72, .49, .29], lampPower=1)
                        for role in ("Bronze_Gold", "Timber_Dancheong"))
        variant = {"tier": "base", "parts": [board, frame]}
        textures = {}
        prepare.check_palace_ink(self.path, model, variant, textures)
        self.assertEqual(textures, {target: (key, 1)})
        for parts in ([frame], [frame, frame], [board, {**frame, "palaceInk": {}}]):
            with self.assertRaises(ValueError):
                prepare.check_palace_ink(self.path, model, {**variant, "parts": parts}, textures)
        for bad in (payload[:-1], payload[:-1]+b"x"):
            target.write_bytes(bad)
            with self.assertRaises(ValueError):
                prepare.check_palace_ink(self.path, model, variant, textures)

    def test_palace_ponds(self):
        def surface(role, **fields):
            return dict(sourceNode="KP palace-pond-" + role, material="prop", pond=role, twoSided=False, **fields)

        bank = surface("stone", maps={"albedo": {"uv": 0}})
        path, water = surface("earth"), surface("water")
        trees = [[-46000, 82500, 4050, 6, -33]]
        garden = dict(owner="palace-sample", level=39.5, own=True, trees=trees)
        base = dict(tier="base", parts=[bank, path, water], garden=garden, credit="OpenStreetMap")
        pond = dict(id="exhibits/pond-sample/0", category="prop", variants=[base], display=[-1, -2, -47000, 82000, 0])
        prepare.check_display(pond)
        prepare.check_garden(pond)
        prepare.check_garden(dict(pond, variants=[dict(base, parts=[bank, path], garden=dict(garden, own=False))]))
        for changes in (dict(garden=None), dict(parts=[path, bank, water]), dict(parts=[bank, path]),
                        dict(parts=[dict(bank, maps={"albedo": {"uv": 1}}), path, water]),
                        dict(garden=dict(garden, own=False)), dict(garden=dict(garden, trees=[trees[0][:-1]])),
                        dict(garden=dict(garden, trees=[[123, 4, 5, 6, 7]])),
                        dict(garden=dict(garden, level=float("nan"))), dict(parts=[bank, path, dict(water, alpha="Blend")])):
            with self.assertRaises(ValueError):
                prepare.check_garden(dict(pond, variants=[dict(base, **changes)]))
        with self.assertRaises(ValueError):
            prepare.check_garden(dict(pond, id="exhibits/other/0"))

    def test_gyeonghoeru(self):
        base = dict(tier="base", sourceHash="c"*64, parts=[dict(indices=30)])
        cut = dict(indices=18)
        survey = dict(name="gyeonghoeru", base=base["sourceHash"], model="f"*64, removed=4, count=2)
        paint = dict(name="MI_KHL_Giwa01A", tint=[.84, 1, 1.7])
        roof = dict(hash="a"*64, material="prop", twoSided=True, surveyPaint=paint, maps={"albedo": {}}, indices=6)
        paper = dict(roof, hash="b"*64, alpha="Blend", surveyPaint=dict(paint, name="MI_KHL_Doorpaper01A"))
        detail = dict(tier="detail", license="KOGL Type 1", credit="Korea Heritage Service",
                      palaceSurvey=survey, parts=[cut, roof, paper])
        group = dict(id="models/heroes/palace-gyeongbokgung", category="prop", variants=[detail, base])
        prepare.check_palace_survey(group, base)
        prepare.check_palace_survey(group, detail)
        for changes in (dict(package="/Game/KOOP/Art/Other"), dict(tier="base"), dict(license=""),
                        dict(palaceSurvey=None), dict(palaceSurvey=dict(survey, base="0"*64)),
                        dict(palaceSurvey=dict(survey, count=True)), dict(palaceSurvey=dict(survey, removed=5)),
                        dict(parts=[roof, cut, paper]), dict(parts=[cut, roof]), dict(parts=[cut, roof, roof]),
                        dict(parts=[cut, roof, dict(paper, alpha=None)])):
            with self.assertRaises(ValueError):
                prepare.check_palace_survey(group, {**detail, **changes})
        for bad in (dict(surveyPaint=None), dict(surveyPaint=dict(paint, name="../x")),
                    dict(surveyPaint=dict(paint, tint=[1, float("nan"), 0])), dict(twoSided=False),
                    dict(paneGrid=[]), dict(maps={"normal": {}})):
            with self.assertRaises(ValueError):
                prepare.check_palace_survey(group, dict(detail, parts=[cut, dict(roof, **bad), paper]))
        with self.assertRaises(ValueError):
            prepare.check_palace_survey(group, {k: v for k, v in detail.items() if k != "palaceSurvey"})

    def test_surveyed_gates(self):
        for name in ("daehanmun", "donhwamun"):
            base = dict(tier="base", sourceHash="c"*64, parts=[dict(hash="a"*64, indices=30)])
            survey = dict(name=name, base=base["sourceHash"], model="f"*64, removed=10, count=2)
            paint = dict(name="MI_Gongpo01d", gate=name, tint=[1.27, 1.24, 1.1])
            part = dict(hash="b"*64, material="prop", twoSided=True, surveyPaint=paint,
                        maps=dict(albedo={}, normal={}, orm={}, ao={}), indices=3000, nanite=True)
            small = dict(part, hash="a"*64, maps={"albedo": {}}, indices=96, nanite=False)
            detail = dict(tier="detail", license="KOGL Type 1", credit="Korea Heritage Service",
                          palaceSurvey=survey, parts=[part, small])
            group = dict(id="models/heroes/palace-gate-" + name, category="prop", variants=[detail, base])
            prepare.check_palace_survey(group, detail)
            for fields in (dict(parts=[part]), dict(parts=base["parts"] + [part, small]),
                           dict(palaceSurvey=dict(survey, grounds={})), dict(palaceSurvey=dict(survey, removed=9)),
                           dict(palaceSurvey=dict(survey, name="okcheongyo"))):
                with self.assertRaises(ValueError):
                    prepare.check_palace_survey(group, dict(detail, **fields))
            for fields in (dict(surveyPaint=dict(paint, gate="other")), dict(surveyPaint=dict(paint, bridge="okcheongyo")),
                           dict(maps={"normal": {}}), dict(maps={"albedo": {}, "orm": {}}), dict(nanite=False),
                           dict(alpha="Blend"), dict(surveyPaint=dict(paint, name="MI_KHL_Roof01"))):
                with self.assertRaises(ValueError):
                    prepare.check_palace_survey(group, dict(detail, parts=[dict(part, **fields), small]))

            trees = {"zelk": [[-2200, 5010, 4100, 10, -130]]*(8 if name == "donhwamun" else 6)}
            if name == "daehanmun":
                trees["gink"] = trees["zelk"][:]
            names = ["palace-wall-" + name, "palace-" + ("terrace" if name == "donhwamun" else "path") + "-" + name]
            grounds = dict(trees=trees, names=names)
            court = [dict(material="prop", twoSided=True, sourceNode=key, indices=30000) for key in names]
            ready = dict(detail, palaceSurvey=dict(survey, grounds=grounds), parts=court + detail["parts"])
            prepare.check_palace_survey(group, ready)
            for bad in (dict(grounds, trees=dict(trees, zelk=trees["zelk"][1:])),
                        dict(grounds, cut=[0]*10), dict(grounds, names=names[::-1])):
                with self.assertRaises(ValueError):
                    prepare.check_palace_survey(group, dict(ready, palaceSurvey=dict(survey, grounds=bad)))
            for wrong in (court[:-1], court[::-1], court + court, [dict(court[0], alpha="Blend"), court[1]]):
                with self.assertRaises(ValueError):
                    prepare.check_palace_survey(group, dict(ready, parts=wrong + detail["parts"]))

    def test_western_surveys(self):
        base = dict(tier="base", sourceHash="a"*64, parts=[dict(indices=90)])
        survey = dict(name="seokjojeon", base=base["sourceHash"], model="c"*64, removed=20, count=1)
        shell = dict(indices=30)
        maps = dict(albedo={}, normal={}, orm={}, ao={})
        paint = dict(name="MI_SJJ_Lamp01a", hall="seokjojeon", tint=[1, 1, 1])
        lamp = dict(material="prop", twoSided=True, hash="b"*64, indices=2136, nanite=True, alpha="Mask460000",
                    surveyPaint=paint, maps=maps)
        detail = dict(tier="detail", license="KOGL Type 1", credit="Korea Heritage Service",
                      palaceSurvey=survey, parts=[shell, lamp])
        group = dict(id="models/procedural/seokjojeon", category="prop", variants=[detail, base])
        prepare.check_palace_survey(group, detail)
        for part in (dict(lamp, alpha="Blend"), dict(lamp, alpha="Mask500000"), dict(lamp, nanite=False),
                     dict(lamp, maps=dict(albedo={})), dict(lamp, surveyPaint=dict(paint, hall="other")),
                     dict(lamp, surveyPaint=dict(paint, name="MI_SJJ_Wall07a"))):
            with self.assertRaises(ValueError):
                prepare.check_palace_survey(group, dict(detail, parts=[shell, part]))
        stone = dict(lamp, surveyPaint=dict(paint, name="MI_SJJ_Stair02a"), maps=dict(maps, glow={}))
        del stone["alpha"]
        prepare.check_palace_survey(group, dict(detail, parts=[shell, stone]))
        names = ["palace-bronze-seokjojeon", "palace-shrubs-seokjojeon"]
        plant = [-80, 120, 3500, 13, -75]
        pine = [[740, 120, 3500, 12, 40]] + [plant]*7
        trees = dict(pine=pine, zelk=[plant]*8)
        grounds = dict(trees=trees, names=names)
        parts = [dict(material="prop", twoSided=True, sourceNode=n, nanite=True, indices=4098) for n in names]
        def verify(g, extra):
            variant = dict(detail, palaceSurvey=dict(survey, grounds=g), parts=[shell, *extra, lamp])
            prepare.check_palace_survey(group, variant)
        verify(grounds, parts)
        wet = dict(grounds, names=names + ["palace-spray-seokjojeon"])
        spray = dict(sourceNode=wet["names"][-1], material="prop", vertices=15758, indices=81240,
                     alpha="Blend", twoSided=False, nanite=False)
        verify(wet, parts + [spray])
        hedge = dict(parts[1], sourceNode="palace-boxwood-seokjojeon", vertices=689542, indices=2214996)
        live = dict(wet, names=[names[0], hedge["sourceNode"], spray["sourceNode"]])
        verify(live, [parts[0], hedge, spray])
        verify(live, [parts[0], dict(hedge, vertices=689547, indices=2215008),
                      dict(spray, vertices=16146, indices=83232)])
        cast = dict(parts[0], sourceNode="palace-seals-seokjojeon", vertices=60440, indices=360768, metal=.68)
        figures = dict(live, names=[cast["sourceNode"], hedge["sourceNode"], spray["sourceNode"]])
        verify(figures, [cast, hedge, spray])
        water = dict(material="prop", sourceNode="palace-basin-seokjojeon", vertices=397, indices=1248,
                     nanite=False, twoSided=False)
        filled = dict(figures, names=figures["names"] + [water["sourceNode"]])
        verify(filled, [cast, hedge, spray, water])
        rim = dict(material="prop", sourceNode="palace-coping-seokjojeon", vertices=5779, indices=18360,
                   nanite=True, twoSided=True)
        complete = dict(filled, names=filled["names"] + [rim["sourceNode"]])
        verify(complete, [cast, hedge, spray, water, rim])
        court = dict(rim, sourceNode="palace-court-seokjojeon", vertices=622 * 81, indices=622 * 258)
        dressed = dict(complete, names=complete["names"] + [court["sourceNode"]])
        finished = [cast, hedge, spray, water, rim, court]
        verify(dressed, finished)
        flight = [[1990, 64], [2022, 48], [2055, 32], [2088, 16]]
        verify(dict(dressed, flight=flight), finished)
        colonnade = dict(rim, sourceNode="palace-portico-seokjojeon", vertices=144588, indices=288384*3)
        museum = dict(dressed, flight=flight, names=dressed["names"] + [colonnade["sourceNode"]])
        verify(museum, finished + [colonnade])
        courses = dict(rim, sourceNode="palace-ashlar-seokjojeon", vertices=135597, indices=443772, metal=0)
        frames = dict(rim, sourceNode="palace-casements-seokjojeon", vertices=12096, indices=31248, metal=.68)
        dressed_wall = dict(museum, names=museum["names"] + [courses["sourceNode"], frames["sourceNode"]])
        verify(dressed_wall, finished + [colonnade, courses, frames])
        for bad in ([courses], [frames, courses], [courses, dict(frames, metal=0)],
                    [dict(courses, vertices=135596), frames], [courses, dict(frames, indices=31245)]):
            with self.assertRaises(ValueError):
                verify(dressed_wall, finished + [colonnade] + bad)
        for wrong in (dict(colonnade, nanite=False), dict(colonnade, alpha="Blend"),
                      dict(colonnade, vertices=144587), dict(colonnade, indices=288383*3)):
            with self.assertRaises(ValueError):
                verify(museum, finished + [wrong])
        with self.assertRaises(ValueError):
            verify(museum, finished)
        for invalid in ([], flight[::-1], flight + flight, flight[:3] + [[2088, True]],
                        flight[:3] + [[2056, 16]], flight[:3] + [[2088, 36]], flight[:3] + [None],
                        [[a, b+16] for a, b in flight]):
            with self.assertRaises(ValueError):
                verify(dict(dressed, flight=invalid), finished)
        with self.assertRaises(ValueError):
            verify(dict(complete, flight=flight), finished[:-1])
        for broken in (dict(court, vertices=622 * 81 - 1), dict(court, indices=622 * 258 - 3),
                       dict(court, twoSided=False), dict(court, nanite=False), dict(court, alpha="Blend")):
            with self.assertRaises(ValueError):
                verify(dressed, [cast, hedge, spray, water, rim, broken])
        for broken in (dict(rim, vertices=5778), dict(rim, indices=18357), dict(rim, twoSided=False),
                       dict(rim, alpha="Blend"), dict(rim, nanite=False), dict(rim, maps={})):
            with self.assertRaises(ValueError):
                verify(complete, [cast, hedge, spray, water, broken])
        joinery = [dict(sourceNode="palace-entry-" + n + "-seokjojeon",
                        material="prop", twoSided=True, nanite=False, vertices=24, indices=36)
                   for n in ("stone", "wood", "brass")]
        panels = dict(joinery[0], sourceNode="palace-entry-panels-seokjojeon", vertices=12, indices=18,
                      maps=dict(albedo={}))
        door = [dict(stone, sourceNode="palace-door-" + n + "-seokjojeon",
                     nanite=False, indices=1800, vertices=1800, hash=str(i+1)*64)
                for i, n in enumerate(("reveal", "left", "right"))]
        pins = [[-1300, -80, 300], [-1292, 124, 300]]
        entry = dict(hinges=pins, lamp=[-1196, 20, 565], reach=1200, removed=1066,
                     names=[p["sourceNode"] for p in joinery])
        def entrance(e, frame, leaves):
            v = dict(detail, palaceSurvey=dict(survey, grounds=complete, count=4, entrance=e),
                     parts=[shell, cast, hedge, spray, water, rim, *frame, lamp, *leaves])
            prepare.check_palace_survey(group, v)
        entrance(entry, joinery, door)
        lines = {name: "Guide" for name in ("title", "story", "climb", "approach", "pass", "open", "close", "hide", "read")}
        entrance(dict(entry, captions=dict(ko=lines, en=lines)), joinery, door)
        for bad in (None, dict(ko=lines), dict(ko=lines, en=dict(lines, hide="")), dict(ko=lines, en=dict(lines, title=2))):
            with self.assertRaises(ValueError):
                entrance(dict(entry, captions=bad), joinery, door)
        labelled = dict(entry, names=entry["names"] + [panels["sourceNode"]])
        entrance(labelled, joinery + [panels], door)
        for bad in (dict(entry, hinges=pins[::-1]), dict(entry, hinges=pins[:1]), dict(entry, removed=1824),
                    dict(entry, reach=1e20), dict(entry, lamp=[0, 0, float("nan")]), labelled):
            with self.assertRaises(ValueError):
                entrance(bad, joinery, door)
        for bad in (door[::-1], door[:2] + [door[1]], [dict(door[0], nanite=True)] + door[1:]):
            with self.assertRaises(ValueError):
                entrance(entry, joinery, bad)
        for broken in (dict(water, vertices=396), dict(water, indices=1245), dict(water, alpha="Blend"),
                       dict(water, twoSided=True), dict(water, nanite=True), dict(water, maps={})):
            with self.assertRaises(ValueError):
                verify(filled, [cast, hedge, spray, broken])
        with self.assertRaises(ValueError):
            verify(filled, [cast, hedge, spray])
        for broken in (parts[0], dict(cast, vertices=60439), dict(cast, indices=360765),
                       dict(cast, metal=0), dict(cast, twoSided=False)):
            with self.assertRaises(ValueError):
                verify(figures, [broken, hedge, spray])
        for broken in (parts[1], dict(hedge, nanite=False), dict(hedge, vertices=32768),
                       dict(hedge, indices=2214993), dict(hedge, vertices=689543)):
            with self.assertRaises(ValueError):
                verify(live, [parts[0], broken, spray])
        for broken in (dict(spray, vertices=15757), dict(spray, indices=1000), dict(spray, nanite=True),
                       dict(spray, alpha="Mask500000"), dict(spray, twoSided=True), dict(spray, maps={})):
            with self.assertRaises(ValueError):
                verify(wet, parts + [broken])
        with self.assertRaises(ValueError):
            verify(wet, parts)
        for broken in (dict(trees, pine=pine[:-1]), dict(trees, zelk=pine),
                       dict(trees, pine=[[801, 120, 3500, 12, 40]] + [plant]*7)):
            with self.assertRaises(ValueError):
                verify(dict(grounds, trees=broken), parts)
        for broken in (parts[::-1], parts[1:], [dict(parts[0], maps={}), parts[1]]):
            with self.assertRaises(ValueError):
                verify(grounds, broken)
        with self.assertRaises(ValueError):
            prepare.check_palace_trees(pine)

    def test_palace_bridges(self):
        for palace, name in (("changgyeonggung", "okcheongyo"), ("palace-changdeokgung", "changdeok-bridge"),
                             ("palace-deoksugung", "deoksu-bridge")):
            base = dict(tier="base", sourceHash="c"*64, parts=[dict(hash="a"*64, indices=30)])
            insert = name == "deoksu-bridge"
            shell = base["parts"] + [dict(sourceNode="palace-join-" + name, indices=70*36)] if insert else [dict(indices=18)]
            survey = dict(name=name, base=base["sourceHash"], model="f"*64, removed=0 if insert else 4, count=1)
            paint = dict(name="MI_Weir", bridge=name, tint=[1.34, 1, 1.7])
            maps = dict(albedo={}, normal={}, orm={}, ao={})
            part = dict(hash="b"*64, material="prop", twoSided=True, surveyPaint=paint, maps=maps, indices=6)
            detail = dict(tier="detail", license="KOGL Type 1", credit="Korea Heritage Service",
                          palaceSurvey=survey, parts=shell + [part])
            group = dict(id="models/heroes/" + palace, category="prop", variants=[detail, base])
            prepare.check_palace_survey(group, detail)
            with self.assertRaises(ValueError):
                prepare.check_palace_survey(dict(group, id="models/heroes/palace-gyeongbokgung"), detail)
            for bad in (dict(surveyPaint=dict(paint, bridge=None)), dict(surveyPaint=dict(paint, name="MI_KHL_Giwa")),
                        dict(maps=dict(maps, glow={})), dict(maps=dict(albedo={})), dict(alpha="Blend")):
                with self.assertRaises(ValueError):
                    prepare.check_palace_survey(group, dict(detail, parts=shell + [dict(part, **bad)]))
            names = ["palace-" + role + "-" + name for role in ("bank", "path", "shrubs", "stream")]
            grounds = dict(channel=[3.5, 5.4, 2], axis=[0, 1], trees=dict(zelk=[[-4, 5, 12, 6, 60]]), names=names)
            bank = [dict(material="prop", twoSided=True, sourceNode=n, indices=840) for n in names]
            def with_grounds(plan, blocks=bank):
                prepare.check_palace_survey(group, dict(detail, palaceSurvey=dict(survey, grounds=plan),
                                                       parts=shell + blocks + [part]))
            with_grounds(grounds)
            cut = [1, -2, -63122, 59374, 1812, 524, -63387, 55483, 3686, -94]
            deep = dict(grounds, cut=cut, level=31.73, names=names+["palace-lining-" + name])
            bed = dict(bank[-1], sourceNode=deep["names"][-1], bridgeSurface="lining", indices=32000)
            water = dict(bank[-1], bridgeSurface="stream", indices=72*20*6, vertices=73*21, twoSided=False)
            complete = bank[:-1] + [water, bed]
            with_grounds(deep, complete)
            for bad in (dict(deep, level=-1), dict(deep, cut=None), dict(deep, cut=cut[:-1]),
                        dict(deep, cut=cut[:2]+[-400]+cut[3:]), dict(deep, cut=cut[:4]+[1600]+cut[5:]),
                        dict(deep, cut=cut[:-1]+[float("nan")])):
                with self.assertRaises(ValueError):
                    with_grounds(bad, complete)
            for bad in (complete[:-1], bank[:-1]+[dict(water, twoSided=True), bed],
                        bank[:-1]+[dict(water, vertices=4), bed], complete[:-1]+[dict(bed, bridgeSurface="stream")]):
                with self.assertRaises(ValueError):
                    with_grounds(deep, bad)
            for bad in (None, dict(grounds, channel=[1, 3, -4]), dict(grounds, axis=[1, 1]),
                        dict(grounds, axis=[0, float("nan")]), dict(grounds, names=names[:-1]),
                        dict(grounds, trees={}), dict(grounds, trees={"oak": grounds["trees"]["zelk"]}),
                        dict(grounds, trees={"zelk": [[4, 5, 12, 6, 60]]})):
                with self.assertRaises(ValueError):
                    with_grounds(bad)
            for bad in (bank[::-1], bank[:-1], bank[:-1] + [dict(bank[-1], indices=834)]):
                with self.assertRaises(ValueError):
                    with_grounds(grounds, bad)
            if name != "changdeok-bridge":
                label = dict(bank[-1], sourceNode="palace-label-" + name, maps=dict(albedo={}), indices=6)
                with_grounds(dict(grounds, names=names + [label["sourceNode"]]), bank + [label])
            if insert:
                for bad in ([shell[0]], [dict(shell[0], hash="d"*64), shell[1]],
                            [shell[0], dict(shell[1], indices=69*36)]):
                    with self.assertRaises(ValueError):
                        prepare.check_palace_survey(group, dict(detail, parts=bad + [part]))

    def test_tower_light(self):
        folder = self.path / "Textures"
        folder.mkdir()
        payload = struct.pack("<4sIIIII", b"KWT1", 16, 2048, 1, 1, 1) + bytes(4*16*2048)
        key = hashlib.sha256(payload).hexdigest()
        entry = {"hash": key, "name": "T_1_" + key[:24]}
        target = folder / (entry["name"] + ".kwt")
        target.write_bytes(payload)
        part = dict(material="prop", twoSided=False, nanite=True, towerLight=entry,
                    maps={k: {"uv": 0} for k in ("albedo", "glow", "normal", "orm")})
        textures = {}
        prepare.check_tower_light(self.path, part, textures)
        stream = zlib.compress(payload)
        target.write_bytes(struct.pack("<4s4sII", b"KZP1", b"KWT1", len(payload), len(stream)) + stream)
        prepare.check_tower_light(self.path, part, textures)
        self.assertEqual(textures, {target: (key, 1)})
        for edit in ({"towerLight": {}}, {"nanite": False}, {"twoSided": True}, {"alpha": "Blend"},
                     {"maps": {**part["maps"], "glow": {"uv": 1}}}):
            with self.assertRaisesRegex(ValueError, "Invalid tower light"):
                prepare.check_tower_light(self.path, {**part, **edit}, textures)
        for bad in (payload[:-1], payload[:-1]+b"A", b"BAD!"+payload[4:]):
            target.write_bytes(bad)
            with self.assertRaisesRegex(ValueError, "Invalid tower mask"):
                prepare.check_tower_light(self.path, part, textures)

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

    def test_seat_plan(self):
        folder = self.path / "Meshes"
        folder.mkdir(exist_ok=True)
        data = struct.pack("<4sIIIhhhH8H", b"KST1", 1, 1, 16, -3, 4, 0, 1, 33, 22, 67, 0, 1, 2, 3, 63)

        def sample(payload):
            key = hashlib.sha256(payload).hexdigest()
            (folder / (key + ".kst")).write_bytes(payload)
            prepare.check_seats(self.path, key)

        sample(data)
        def level(indices):
            mesh = struct.pack("<4sIII", b"KWM1", 4, len(indices), 14)
            mesh += bytes(56 * 4) + struct.pack("<" + "I"*len(indices), *indices)
            return struct.pack("<I", len(mesh)) + mesh

        middle, far = level([0, 1, 2, 0, 2, 3]), level([0, 1, 2])
        plan = struct.pack("<4sIII", b"KST2", 1, 1, 18) + data[16:] + struct.pack("<H", 32768)
        sample(plan + middle + far)
        for bad in (plan, plan + middle, plan + far + middle, plan + far * 2, plan + middle + far + b"x",
                    plan + middle + level([0, 1, 4]), plan[:-2] + bytes(2) + middle + far,
                    plan + middle + far[:-1], plan + struct.pack("<I", 0xffffffff) + middle[4:] + far):
            with self.assertRaises(ValueError):
                sample(bad)
        for at in (0, 4, 8, 12, 16, 22, 38):
            changed = bytearray(data)
            changed[at] ^= 128
            with self.assertRaises(ValueError):
                sample(changed)
        for bad in ("../seats", "a"*64, "a"*24, None):
            with self.assertRaises(ValueError):
                prepare.check_seats(self.path, bad)

    def test_pane_surface(self):
        blob = struct.pack("<4sIIIII4B", b"KWT1", 1, 1, 0, 0, 1, 65, 52, 30, 255)
        digest = hashlib.sha256(blob).hexdigest()
        key = hashlib.sha256((digest + "/0|" + digest + "/0|||").encode()).hexdigest()[:24]
        entry = {"hash": digest, "name": "T_1_" + digest[:24], "uv": 0}
        folder = self.path / "Textures"
        folder.mkdir()
        (folder / (entry["name"] + ".kwt")).write_bytes(blob)
        part = {"material": "prop", "maps": {"albedo": entry, "glow": entry}, "surfaceKey": key,
                "normalScale": 1, "occlusion": 1, "paneGrid": [8/512, 12/512, 1/16, 1/24]}
        self.assertEqual(prepare.check_surface(self.path, part, {}), "_P" + key)
        self.assertEqual(prepare.check_surface(self.path, {**part, "paneRail": .3}, {}), "_P" + key)
        for split in (False, 0, .03, .94, 1, float("nan")):
            with self.assertRaisesRegex(ValueError, "pane rail"):
                prepare.check_surface(self.path, {**part, "paneRail": split}, {})
        with self.assertRaisesRegex(ValueError, "pane rail"):
            prepare.check_surface(self.path, {"paneRail": .3}, {})
        for edit in ({"maps": None}, {"alpha": "Blend"}, {"paneGrid": []}, {"paneGrid": [1, 2, 3, 4]},
                     {"paneGrid": [.2, .1, .2, float("nan")]}, {"maps": {"albedo": entry}},
                     {"maps": {"albedo": entry, "glow": {**entry, "uv": 1}}}):
            with self.assertRaisesRegex(ValueError, "pane grid"):
                prepare.check_surface(self.path, {**part, **edit}, {})

        def triangle(points):
            tags = b"".join(struct.pack("<32x2f16x", *p) for p in points)
            prepare.check_pane_tags(bytes(16) + tags + struct.pack("<III", 0, 1, 2), 3)
        triangle([(2, 2), (2, 5), (4, 5)])
        for bad in ((0, 0), (0, 2), (1, 1), (800, 1), (float("nan"), 2)):
            with self.assertRaises(ValueError):
                triangle([(2, 2), (2, 5), bad])
        with self.assertRaisesRegex(ValueError, "Missing"):
            triangle([(0, 0)] * 3)

    def test_shops(self):
        base = {"tier": "base", "parts": [{"shopFinish": 4, "sourceNode": "shop-door", "material": "prop"}]}
        detail = {"tier": "detail", "parts": [{"sourceNode": "artist", "maps": {}}]}
        ultra = {"tier": "ultra", "package": "/Game/KOOP/Art/Door"}
        g = {"id": "fixtures/shop-door", "shopSlot": 3, "category": "prop", "variants": [ultra, detail, base]}
        prepare.check_shop(g)
        for edit in ({"shopSlot": 2}, {"shopSlot": 3.0}, {"shopSlot": -11}, {"shopSlot": 14},
                     {"category": "actor"}, {"id": "fixtures/shop-glass"}, {"id": "ordinary"},
                     {"variants": [{**base, "tier": "ultra"}, base]}, {"variants": [{**detail, "tier": "base"}]}):
            with self.assertRaises(ValueError):
                prepare.check_shop({**g, **edit})
        for edit in ({"shopFinish": True}, {"shopFinish": 4.0}, {"shopFinish": 5}, {"maps": {}},
                     {"sourceNode": "shop-glass"}, {"alpha": "Blend"}, {"seatPlan": "outside"}):
            with self.assertRaises(ValueError):
                prepare.check_shop({**g, "variants": [{**base, "parts": [{**base["parts"][0], **edit}]}]})
        with self.assertRaises(ValueError):
            prepare.check_shop({"id": "ordinary", "variants": [base]})

    def test_han_shows(self):
        import base64
        encode = lambda data: base64.b64encode(data).decode("ascii")
        line = struct.pack("<10f4B", 980, 6, -3, 1040, 8, -4, 60, 2, -1, .25, 134, 172, 215, 0)
        nozzle = struct.pack("<5f", 1520, 22, 5730, 1, 0)
        row = [1, -1, encode(line)]
        jets = [1, 5, 2, 12, encode(nozzle * 6)]
        valid = dict(lamps=[row], jets=jets, revision="known")
        prepare.check_river_shows(valid, "known")
        for patch in (dict(lamps=[row, row]), dict(lamps=[[0, -1, row[-1]]]), dict(lamps=[[1, -1, "bad!"]]),
                      dict(lamps=[[1, -1, encode(line[:-1])]]), dict(revision="other"),
                      dict(jets=[1, 5, 2, 0, jets[-1]]), dict(jets=[1, 5, 1, 12, jets[-1]]),
                      dict(jets=[1, 5, 2, 12, encode(nozzle[:12] + b"\0" * 8 + nozzle * 5)])):
            with self.assertRaises(ValueError):
                prepare.check_river_shows(valid | patch, "known")

    def test_pool(self):
        part = dict(sourceNode="hangang-pool", material="prop", vertices=52, indices=78,
                    twoSided=False, recalcNormals=False)
        group = dict(id="exhibits/hangang-pool-" + "a"*36 + "/0", category="prop",
                     display=[-8, 0, -50000, 50000, 0], variants=[dict(tier="base", parts=[part])],
                     pool=[1, 0, .03, .38, .7, .08, .002, .01, .03, .1])
        prepare.check_display(group)
        for patch in [dict(pool=[]), dict(pool=[0, 0] + [0]*8), dict(pool=[1, 0] + [True]*8),
                      dict(id="exhibits/other/0"), dict(pool=[1, 1] + [0]*8), dict(pool=[1, 0] + [2]*8)]:
            with self.assertRaises(ValueError):
                prepare.check_display(group | patch)
        for patch in [dict(twoSided=True), dict(indices=84), dict(maps={}), dict(vertices=26)]:
            with self.assertRaises(ValueError):
                prepare.check_display(group | dict(variants=[dict(tier="base", parts=[part | patch])]))

    def test_han(self):
        part = dict(material="prop", sourceNode="han-water", han=True, twoSided=False, nanite=False,
                    recalcNormals=False, vertices=3, indices=3)
        group = dict(id="exhibits/han-n2-p5/0", category="prop", display=[-2, 5, -50000, 50000, 0],
                     variants=[dict(tier="base", parts=[part])])
        phase = dict(light=[1, 0], water=[[.1, .2, .3]] * 4, emission=[0, 0, 0])
        pack = dict(groups=[group], river=dict(bridges=27, level=3.55, palette=[phase] * 3))
        prepare.check_river(pack)
        part["hanSource"] = "0000000000000000"
        with self.assertRaises(ValueError):
            prepare.check_river(pack)
        part["hanSource"] = prepare.han_revision()
        prepare.check_river(pack)
        prepare.check_display(group)
        row = bytes(16) + struct.pack("<3f44x", 50000, -50000, 355)
        prepare.check_river_vertices(row, 1, 3.55)
        with self.assertRaises(ValueError):
            prepare.check_river_vertices(row, 1, 3.5)
        for patch in (dict(id="exhibits/han-n2-p5/1"), dict(display=[-2, 4, -50000, 50000, 0]),
                      dict(id="models/foreign"), dict(display=[-2, 5, -50000, 50000, 1])):
            with self.assertRaises(ValueError):
                prepare.check_display({**group, **patch})
        for patch in (dict(bridges=-1), dict(level=float("nan")), dict(palette=[phase]),
                      dict(palette=[phase, phase, {**phase, "emission": [0, -1, 2]}])):
            with self.assertRaises(ValueError):
                prepare.check_river({**pack, "river": {**pack["river"], **patch}})

    def test_seoul_letters(self):
        pack = self.path
        (pack / "Textures").mkdir()
        pixels = bytes(4096*4096)
        raw = struct.pack("<4sIIIII", b"KWT1", 4096, 4096, 3, 1, 1) + pixels
        digest = hashlib.sha256(raw).hexdigest()
        name = "T_1_" + digest[:24]
        sheet = pack / "Textures" / (name + ".kwt")
        sheet.write_bytes(raw)
        page = dict(hash=digest, name=name, uv=0)
        key = hashlib.sha256((digest + "/0||||").encode()).hexdigest()[:24]
        part = dict(material="prop", sourceNode="Seoul shop lettering", maps={"albedo": page},
                    surfaceKey=key, normalScale=1, occlusion=1, twoSided=False, nanite=False,
                    lettering=prepare.lettering_revision(), alpha="Mask420000")
        base = dict(tier="base", parts=[part])
        group = dict(id="exhibits/seoul-p7-n3/0", category="prop", display=[3, -2, -75000, 75000, 0], variants=[base])
        prepare.check_display(group)
        prepare.check_display({**group, "id": "exhibits/seoul-n11-n10/0", "display": [-6, -5, -25000, 75000, 0]})
        textures = {}
        self.assertEqual(prepare.check_surface(pack, part, textures), "_P" + key)
        with self.assertRaises(ValueError):
            prepare.check_surface(pack, {k:v for k,v in part.items() if k != "lettering"}, textures)
        for patch in (dict(alpha="Blend"), dict(twoSided=True), dict(nanite=True), dict(lettering="0"*16),
                      dict(officeBands=[]), dict(sourceNode="KP foreign"), dict(maps={}),
                      dict(maps={"albedo": {**page, "uv": 1}})):
            with self.assertRaises(ValueError):
                prepare.check_display({**group, "variants": [{**base, "parts": [{**part, **patch}]}]})
        for patch in (dict(id="exhibits/seoul-p07-n3/0"), dict(id="exhibits/seoul-n0-n3/0"),
                      dict(id="exhibits/seoul-p7-n3/1"), dict(id="exhibits/posters/0"),
                      dict(id="models/sign"), dict(display=[3, -2, -25000, 75000, 0]),
                      dict(variants=[base, base]), dict(variants=[{**base, "parts": [part, part]}])):
            with self.assertRaises(ValueError):
                prepare.check_display({**group, **patch})
        for at, value in [(24, -1), (28, 1.1), (32, 5), (36, -.2), (36, float("nan"))]:
            data = bytearray(16+4*56)
            prepare.check_letter_vertices(data, 4)
            struct.pack_into("<f", data, 16+at, value)
            with self.assertRaises(ValueError):
                prepare.check_letter_vertices(data, 4)

    def test_seasonal_displays(self):
        for name, nodes in prepare.SEASON_DISPLAYS.items():
            parts = [dict(sourceNode=node, material="prop", twoSided=bool(alpha), maps={"albedo": {"uv": 0}},
                          **({"alpha": alpha} if alpha else {})) for node, alpha in nodes.items()]

            def check(rows):
                prepare.check_display(dict(id=name, category="prop", display=[2, -1, -1, 2, 0],
                                           variants=[dict(tier="base", parts=rows)]))

            check(parts)
            for patch in [dict(sourceNode="KP other"), dict(twoSided=not parts[-1]["twoSided"]),
                          dict(alpha="Mask400000"), dict(maps={}), dict(maps={"albedo": {"uv": 1}})]:
                with self.assertRaises(ValueError):
                    check([*parts[:-1], {**parts[-1], **patch}])
            with self.assertRaises(ValueError):
                check(parts + [parts[-1]])

    def test_display(self):
        part = dict(material="prop", sourceNode="KP street posters")
        base = dict(tier="base", parts=[part])
        g = dict(id="exhibits/posters/0", category="prop", display=[-1, 2, 0, 99875.5, 3200], variants=[base])
        prepare.check_display(g)
        prepare.check_display({**g, "variants": [dict(tier="detail", package="local"), base]})
        pavilion = dict(material="prop", sourceNode="KP Taebong Pavilion")
        tile = dict(material="prop", sourceNode="Taebong cover tiles", nanite=True)
        roof = dict(tier="detail", baseHash="a"*64, parts=[pavilion, tile])
        site = {**g, "id": "exhibits/taebong/0", "variants": [roof, dict(tier="base", parts=[pavilion])]}
        prepare.check_display(site)
        with self.assertRaises(ValueError):
            prepare.check_display({**site, "id": g["id"]})
        for bad in [[], [tile, pavilion], [pavilion, {**tile, "maps": {"color": 1}}],
                    [pavilion, {**tile, "nanite": False}], [pavilion, {**tile, "yardSlot": 1}]]:
            with self.assertRaises(ValueError):
                prepare.check_display({**site, "variants": [{**roof, "parts": bad}, site["variants"][-1]]})
        for position in [None, [], [0, 0, 0, 0], [False, 0, 0, 0, 0], [0, 1.5, 0, 0, 0],
                         [0, -1000, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, -100000, 0, 0],
                         [0, 0, 0, 100000, 0], [0, 0, 0, -1, 0], [0, 0, 0, 0, float("nan")]]:
            with self.assertRaises(ValueError):
                prepare.check_display({**g, "display": position})
        for edit in [dict(id="foreign"), dict(id="exhibits/../1"), dict(category="actor"),
                     dict(variants=[{**base, "parts": []}]), dict(variants=[{**base, "package": "native"}])]:
            with self.assertRaises(ValueError):
                prepare.check_display({**g, **edit})
        for edit in [dict(material="road"), dict(sourceNode="foreign"), dict(officeBands=[])]:
            with self.assertRaises(ValueError):
                prepare.check_display({**g, "variants": [{**base, "parts": [{**part, **edit}]}]})

    def test_windbreak(self):
        name = prepare.WINDBREAK_MODELS[0]
        part = dict(windbreak=True, material="prop", sourceNode=name.split("/")[1], twoSided=True, nanite=False,
                    alpha="Mask386000", maps={"albedo": {"uv": 0}})
        base = dict(tier="base", parts=[part])
        g = dict(id=name, category="prop", windbreakSlot=0, variants=[base])
        prepare.check_windbreak(g)
        for edit in [dict(id="foreign"), dict(windbreakSlot=1), dict(windbreakSlot=False), dict(category="actor"),
                     dict(variants=[{**base, "parts": []}]), dict(variants=[{**base, "tier": "ultra"}])]:
            with self.assertRaises(ValueError):
                prepare.check_windbreak({**g, **edit})
        for edit in [dict(twoSided=False), dict(nanite=True), dict(alpha="Blend"), dict(windbreak=1),
                     dict(maps={"albedo": {"uv": 1}}), dict(sourceNode="foreign"), dict(paneGrid=[])]:
            with self.assertRaises(ValueError):
                prepare.check_windbreak({**g, "variants": [{**base, "parts": [{**part, **edit}]}]})
        with self.assertRaises(ValueError):
            prepare.check_windbreak({"id": "ordinary", "variants": [base]})

    def test_lobby_surface(self):
        folder = self.path / "Textures"
        folder.mkdir()
        maps = {}
        for index, (role, mode) in enumerate([("albedo", 0), ("glow", 0), ("normal", 2), ("orm", 1)]):
            size = 1024 if not mode else 4
            blob = struct.pack("<4sIIIII", b"KWT1", size, size, mode, 1, 1) + bytes([index]) * (4*size*size)
            digest = hashlib.sha256(blob).hexdigest()
            maps[role] = {"hash": digest, "name": "T_1_" + digest[:24], "uv": 0}
            (folder / (maps[role]["name"] + ".kwt")).write_bytes(blob)
        key = hashlib.sha256(("|".join(row["hash"] + "/0" for row in maps.values()) + "|").encode()).hexdigest()[:24]
        part = {"lobby": True, "material": "prop", "sourceNode": "Jamsil_Curtain",
                "maps": maps, "surfaceKey": key, "normalScale": 1, "occlusion": 1}
        self.assertEqual(prepare.check_surface(self.path, part, {}), "_P" + key)
        for edit in [{"lobby": 1}, {"sourceNode": "Jamsil_Crown"}, {"alpha": "Blend"}, {"officeBands": []},
                     {"paneGrid": []}, {"maps": None}, {"maps": {**maps, "glow": maps["albedo"]}},
                     {"maps": {**maps, "normal": {**maps["normal"], "uv": 1}}}]:
            with self.assertRaisesRegex(ValueError, "Invalid lobby surface"):
                prepare.check_surface(self.path, {**part, **edit}, {})

    def test_office_surface(self):
        blob = struct.pack("<4sIIIII", b"KWT1", 1024, 1024, 0, 1, 1) + bytes(4*1024*1024)
        digest = hashlib.sha256(blob).hexdigest()
        key = hashlib.sha256((digest + "/0|" + digest + "/1|||").encode()).hexdigest()[:24]
        entry = {"hash": digest, "name": "T_1_" + digest[:24], "uv": 0}
        folder = self.path / "Textures"
        folder.mkdir()
        (folder / (entry["name"] + ".kwt")).write_bytes(blob)
        part = {"material": "prop", "maps": {"albedo": entry, "glow": {**entry, "uv": 1}}, "surfaceKey": key,
                "normalScale": 1, "occlusion": 1, "officeBands": [73, 9, 40, 106, 91, 103]*8}
        self.assertEqual(prepare.check_surface(self.path, part, {}), "_P" + key)
        for edit in ({"maps": None}, {"alpha": "Blend"}, {"paneGrid": []}, {"officeBands": [9]*47},
                     {"officeBands": [10]*48}, {"officeBands": [128]*48}, {"officeBands": [9.5]*48},
                     {"maps": {"albedo": entry, "glow": entry}},
                     {"maps": {"albedo": entry, "glow": {**entry, "hash": "a"*64, "uv": 1}}}):
            with self.assertRaisesRegex(ValueError, "office strip"):
                prepare.check_surface(self.path, {**part, **edit}, {})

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

    def test_xcode_range(self):
        # A newer Xcode than the engine accepts stops the build in seconds with an unrelated message.
        root = self.path / "UE_5.7"
        build = root / "Engine/Build"
        (build / "BatchFiles/Mac").mkdir(parents=True)
        (build / "Build.version").write_text(json.dumps({"MajorVersion": 5, "MinorVersion": 7, "PatchVersion": 4}))
        (build / "BatchFiles/Mac/Build.sh").touch()
        table = root / "Engine/Config/Apple/Apple_SDK.json"
        table.parent.mkdir(parents=True)
        table.write_text(json.dumps({"//1": "Xcode versions:", "MinVersion": "15.2.0", "MaxVersion": "26.9.0"}))
        def notes(xcode):
            hw = {"xcode": xcode, "metalCompiler": True, "node": None, "memoryGiB": 24}
            with patch.object(prepare, "SYSTEM", "Darwin"), patch.object(prepare, "TARGET", "Mac"), \
                    patch.object(prepare, "hardware", return_value=hw):
                return str(prepare.diagnose(root, self.path, "mini")["notes"])
        late = notes("Xcode 27.3\nBuild version 27C47")
        self.assertIn("Xcode 27.3 is outside", late)
        self.assertIn("15.2.0 to 26.9.0", late)
        self.assertNotIn(str(self.path), late)
        self.assertIn("outside", notes("Xcode 15.1"))
        for fine in ("Xcode 15.2", "Xcode 16.4\nBuild version 16F6", "Xcode 26.9", "Xcode", None):
            self.assertNotIn("outside", notes(fine))
        table.write_text("not json")
        self.assertNotIn("outside", notes("Xcode 27.3"))
        table.unlink()
        self.assertNotIn("outside", notes("Xcode 27.3"))

    def test_metal_stand_in(self):
        # Finding the tool is not enough. Without the component it only prints how to install it.
        def missing(*args):
            if args[0] != "xcrun":
                return ""
            return None if args[1:] == ("metal", "--version") else "/usr/bin/" + args[-1]
        def installed(*args):
            return "32023.830" if args[0] == "xcrun" else ""
        with patch.object(prepare, "SYSTEM", "Darwin"), patch.object(prepare, "probe", side_effect=missing):
            self.assertIs(prepare.hardware()["metalCompiler"], False)
        with patch.object(prepare, "SYSTEM", "Darwin"), patch.object(prepare, "probe", side_effect=installed):
            self.assertIs(prepare.hardware()["metalCompiler"], True)
        hw = {"xcode": "Xcode 27.3", "metalCompiler": False, "node": None, "memoryGiB": 24}
        with patch.object(prepare, "SYSTEM", "Darwin"), patch.object(prepare, "hardware", return_value=hw):
            self.assertIn("downloadComponent MetalToolchain", str(prepare.diagnose(None, self.path, "mini")["notes"]))

    def test_editor_inputs(self):
        for tag in (b"KWT1", b"KWM1"):
            raw = tag + bytes(65532)
            stream = zlib.compress(raw, 1)

            def wrap(contents=stream, size=len(raw), kind=tag):
                return struct.pack("<4s4sII", b"KZP1", kind, size, len(contents)) + contents

            self.assertIs(editor_input.unpack_input(raw), raw)
            self.assertEqual(editor_input.unpack_input(wrap()), raw)
            for bad in (b"KZP1", wrap()[:-1], wrap(stream[:-3]), wrap(stream + stream), wrap(stream + b"0"),
                        wrap(size=len(raw)+1), wrap(size=2**32-1), wrap(kind=b"KST1"),
                        wrap(zlib.compress(b"KST1" + raw[4:])), wrap(zlib.compress(raw + b"\n"))):
                with self.assertRaises(ValueError):
                    editor_input.unpack_input(bad)

    def test_two_sided_sheets(self):
        # A sheet seen from both sides stores each face twice under one normal. The copies that
        # face away must not be taken for a mirrored model, and a mirrored one must be named.
        build = prepare.cxx()
        if not build:
            self.skipTest("No C++ compiler")
        exe = self.path / ("check.exe" if prepare.SYSTEM == "Windows" else "check")
        build(prepare.PROJECT / "BuildTools/check.cpp", exe)
        corners = [(0, 0, 0), (100, 0, 0), (100, 100, 0), (0, 100, 0)]
        front, back = [0, 2, 1, 0, 3, 2], [0, 1, 2, 0, 2, 3]

        def mesh(name, faces, lift=0):
            rows = b"".join(struct.pack("<14f", x, y, lift, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1) for x, y, _ in corners)
            data = b"KWM1" + struct.pack("<3I", len(corners), len(faces), 14) + rows + struct.pack(f"<{len(faces)}I", *faces)
            (self.path / name).write_bytes(data)
            return name

        def run(*names):
            return subprocess.run([str(exe)], cwd=self.path, input="\n".join(names), text=True, capture_output=True)

        ground, sheet = mesh("ground.kwm", front), mesh("sheet.kwm", front + back, 50)
        many = self.path / mesh("large.kwm", front*3000)
        data = many.read_bytes()
        compressed = zlib.compress(data, 1)
        many.write_bytes(struct.pack("<4s4sII", b"KZP1", b"KWM1", len(data), len(compressed)) + compressed)
        prepare.stream_reader(exe, self.path, [many, self.path / sheet])
        with self.assertRaises(subprocess.CalledProcessError):
            prepare.stream_reader(exe, self.path, [self.path / sheet, self.path / sheet], supporters=True)
        done = run(ground, sheet)
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("2 non-orthogonal normal samples, opposing 0. Left out 4 faces", done.stdout)
        # The same sheet as two separate sets of corners is still one sheet.
        doubled = b"".join(struct.pack("<14f", x, y, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1) for x, y, _ in corners)*2
        (self.path / "copied.kwm").write_bytes(b"KWM1" + struct.pack("<3I", 8, 12, 14) + doubled +
                                               struct.pack("<12I", *front, *(i + 4 for i in back)))
        self.assertEqual(run(ground, "copied.kwm").returncode, 0)
        failed = run(ground, mesh("mirrored.kwm", back))
        self.assertEqual(failed.returncode, 5)
        self.assertIn("2 faces in mirrored.kwm", failed.stderr)
        self.assertNotIn("ground.kwm", failed.stderr)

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
        receipt = log.with_name("KOOP-Bake.json")
        receipt.write_text("old")
        args = ["prepare.py", "bake", "--scene", str(pack)]
        with patch.object(prepare, "PROJECT", self.path), patch.object(prepare, "find_engine", return_value=self.path), \
                patch.object(prepare, "engine_version", return_value=[5, 6, 0]), patch.object(prepare, "check_pack"), \
                patch.object(sys, "argv", args), patch.object(prepare.subprocess, "run") as launch:
            with self.assertRaises(FileNotFoundError):
                prepare.main()
            self.assertEqual(launch.call_args.kwargs["env"]["KOOP_SCENE"], str(pack.resolve()))
            self.assertEqual(log.with_suffix(".previous.log").read_bytes(), b"KOOP_BAKE_OK")
            self.assertFalse(receipt.exists())
            self.assertEqual(receipt.with_suffix(".previous.json").read_text(), "old")


if __name__ == "__main__":
    unittest.main()
