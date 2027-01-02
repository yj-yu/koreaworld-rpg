"""Run against a temporary micro pack only. No external network calls."""
import hashlib
import importlib.util
import json
import struct
import zlib
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

from archive import pack, verify
from play import LocalGame


class PackTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.source = self.folder / "dist"
        self.game = self.folder / "World.zip"
        self.manifest = self.folder / "Contents.json"
        self.items = {"index.html": b"<title>KO-OP</title>", "assets/game.js": b"function game(){}",
                      "chunks/manifest.json": b"{}", "music/song.ogg": bytes(range(256)),
                      "models/bus.glb": bytes(range(50)), "assets/empty": b"",
                      "data/parked-tiles.json": b'{"parking":"-1_0,0_1"}',
                      "data/parking/p_-1_0.bin": b"ALPK" + bytes(4)}
        for name, data in self.items.items():
            f = self.source / name
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(data)
        self.hashes = pack(self.source, self.game)
        self.write()

    def write(self, world="seoulworld-rpg"):
        self.manifest.write_text(json.dumps({"world": world, "schema": 1, "files": self.hashes}))

    def test_contents(self):
        verify(self.source, self.game, self.hashes)
        self.assertEqual(set(self.hashes), set(self.items))
        with LocalGame(self.folder) as host:
            host.verify()
        self.hashes["index.html"] = "0"*64
        self.write()
        with self.assertRaises(ValueError):
            verify(self.source, self.game, self.hashes)
        with LocalGame(self.folder) as host, self.assertRaises(ValueError):
            host.verify()
        self.hashes["index.html"] = "invalid"
        self.write()
        with self.assertRaises(ValueError):
            LocalGame(self.folder)
        self.write(world="another")
        with self.assertRaises(ValueError):
            LocalGame(self.folder)

    def test_reject_unindexed_file(self):
        with ZipFile(self.game, "a") as file:
            file.writestr("extra", "extra")
        with self.assertRaises(ValueError):
            LocalGame(self.folder)

    def test_private(self):
        (self.source / ".env").write_text("example")
        with self.assertRaises(ValueError):
            pack(self.source, self.game)

    def test_read_only(self):
        with LocalGame(self.folder) as host:
            self.assertEqual(host.server_address[0],"127.0.0.1")
            thread = threading.Thread(target=host.serve_forever, args=(0.02,), daemon=True)
            thread.start()

            def fetch(path, status=200, method="GET", **headers):
                conn = HTTPConnection(*host.server_address, timeout=5)
                try:
                    conn.request(method, path, headers=headers)
                    res = conn.getresponse()
                    body = res.read()
                    self.assertEqual(status, res.status, path)
                    return body, res.headers
                finally:
                    conn.close()

            try:
                body, headers = fetch("/?lang=ko")
                self.assertEqual(body, self.items["index.html"])
                self.assertIn("default-src 'self'", headers["Content-Security-Policy"])
                self.assertEqual(headers["Cross-Origin-Resource-Policy"], "same-origin")
                self.assertEqual(headers["X-Frame-Options"], "DENY")
                self.assertEqual(fetch("/", 304, **{"If-None-Match": headers["ETag"]})[0], b"")
                # A conditional 304 retains the previous document's connection policy.
                # Changing the launcher mode must replace it in both directions.
                offline = headers["ETag"]
                asset = fetch("/models/bus.glb")[1]["ETag"]
                host.offline = False
                _, opened = fetch("/", **{"If-None-Match": offline})
                self.assertIsNone(opened.get("Content-Security-Policy"))
                self.assertNotEqual(opened["ETag"], offline)
                fetch("/", 304, **{"If-None-Match": opened["ETag"]})
                fetch("/models/bus.glb", 304, **{"If-None-Match": asset})
                host.offline = True
                _, closed = fetch("/", **{"If-None-Match": opened["ETag"]})
                self.assertIn("default-src 'self'", closed["Content-Security-Policy"])
                self.assertEqual(closed["ETag"], offline)
                self.assertEqual(fetch("/assets/game.js", method="HEAD")[0], b"")
                self.assertIn("javascript", fetch("/assets/game.js")[1]["Content-Type"])
                self.assertEqual(fetch("/assets/empty")[0], b"")
                self.assertEqual(fetch("/data/parking/p_-1_0.bin")[0], b"ALPK" + bytes(4))
                self.assertEqual(fetch("/data/parking/p_91_134.bin", 204)[0], b"")
                self.assertEqual(fetch("/data/parking/p_-91_134.bin", 204, method="HEAD")[0], b"")
                for path in ["/data/parking/p_0_1.bin", "/data/parking-kr/p_91_134.bin",
                             "/data/parking/p_01_2.bin", "/data/parking/p_1_2.bin.bad"]:
                    fetch(path, 404)
                for name in ["music/song.ogg","models/bus.glb"]:
                    data = self.items[name]
                    body, headers = fetch("/"+name,206,Range="bytes=2-5")
                    self.assertEqual(body, data[2:6])
                    self.assertEqual(headers["Content-Range"], f"bytes 2-5/{len(data)}")
                    self.assertEqual(fetch("/"+name,206,Range="bytes=-4")[0], data[-4:])
                    self.assertEqual(fetch("/"+name,206,Range="bytes=7-")[0], data[7:])
                for span in ["bytes=-","bytes=-0","bytes=7-2","bytes=90-100","bytes=2-3,4-6","bytes=12e5-"]:
                    self.assertEqual(fetch("/models/bus.glb",416,Range=span)[1]["Content-Range"], "bytes */50")
                for path in ["/%2e%2e/private","/World.zip","/assets/../index.html","/models/%5cbus.glb",
                             "/assets/game.js%00","/%c0","/Contents.json","/play.py"]:
                    fetch(path,404)
                fetch("/",403,Host="foreign.invalid")
                fetch("/",501,method="POST")
            finally:
                host.shutdown()
                thread.join()


class MaterialTests(unittest.TestCase):
    @staticmethod
    def exporter(folder):
        path = Path(__file__).resolve().parents[1] / "archive.py"
        spec = importlib.util.spec_from_file_location("pc_export", path)
        exporter = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(exporter)
        exporter.OUT = Path(folder)
        exporter.rules = lambda *args: None
        return exporter

    def test_standalone_unreal(self):
        with tempfile.TemporaryDirectory() as folder:
            exporter = self.exporter(folder)
            pack = exporter.OUT / "pc-ue/Unreal"
            (pack / "Textures").mkdir(parents=True)
            (pack / "Meshes").mkdir()
            sha = lambda raw: hashlib.sha256(raw).hexdigest()
            seats = sha(b"seats")
            table = pack / "Meshes" / (seats + ".kst")
            table.write_bytes(b"seats")
            (pack / "Meshes" / (sha(b"unused") + ".kst")).write_bytes(b"unused")
            (pack / "Skips.kws").write_bytes(b"skips")
            frame = b"KWM1" + bytes(65536)
            stream = zlib.compress(frame)
            stored = struct.pack("<4s4sII", b"KZP1", b"KWM1", len(frame), len(stream)) + stream
            part = {"hash": sha(frame), "name": "SM_frame"}
            (pack / "Meshes/SM_frame.kwm").write_bytes(stored)
            masks = {}
            for key in ("towerLight", "palaceInk"):
                digest = sha(key.encode())
                name = "T_1_" + digest[:24]
                (pack / "Textures" / (name + ".kwt")).write_bytes(key.encode())
                masks[key] = {"name": name, "hash": digest}
            group = {"variants": [{"parts": [{**part, "seatPlan": seats}, {**part, **masks},
                                              {**part, "palaceInk": masks["palaceInk"]}]}]}
            scene = {"groups": [group], "skipTable": sha(b"skips")}
            world = pack / "World.json"
            world.write_text(json.dumps(scene))

            with patch.object(exporter.sys, "argv", ["archive.py", "Unreal"]):
                exporter.main()
                target = exporter.OUT / "pc-export/KO-OP-Unreal.zip"
                with ZipFile(target) as z:
                    names = z.namelist()
                    self.assertEqual(len(set(names)), len(names))
                    entry = "Inputs/Unreal/Meshes/SM_frame.kwm"
                    self.assertEqual(z.read("KO-OP-Unreal/" + entry), stored)
                    self.assertIn((sha(stored) + "  " + entry + "\n").encode(), z.read("KO-OP-Unreal/SHA256SUMS"))
                    self.assertIn("KO-OP-Unreal/BuildTools/editor_input.py", names)
                    self.assertEqual([p for p in names if p.endswith(".kst")],
                                     ["KO-OP-Unreal/Inputs/Unreal/Meshes/" + table.name])
                    self.assertEqual(len([p for p in names if p.endswith(".kwt")]), 2)
                    root = exporter.ROOT / "apps/unreal"
                    for file in (root / "Source").rglob("*.inl"):
                        self.assertEqual(z.read("KO-OP-Unreal/" + file.relative_to(root).as_posix()), file.read_bytes())
                    for guide in ("README.md", "LANDMARKS.md"):
                        text = z.read("KO-OP-Unreal/" + guide).decode()
                        for path in exporter.LINK.findall(text):
                            self.assertIn("KO-OP-Unreal/" + path, names)
                good = sha(target.read_bytes())
                table.write_bytes(b"wrong stand")
                with self.assertRaisesRegex(ValueError, "Changed input"):
                    exporter.main()
                self.assertEqual(good, sha(target.read_bytes()))
                group["variants"][0]["parts"][0]["seatPlan"] = "../other"
                world.write_text(json.dumps(scene))
                with self.assertRaisesRegex(ValueError, "Invalid seat plan"):
                    exporter.main()

    def test_shared_vehicle_paint(self):
        # A livery has no static mesh and may reuse both its textures.
        with tempfile.TemporaryDirectory() as folder:
            exporter = self.exporter(folder)
            pack = exporter.OUT / "pc-ue/Unreal"
            (pack / "Textures").mkdir(parents=True)
            maps = {}
            for key in ("albedo", "glow"):
                raw = key.encode()
                digest = hashlib.sha256(raw).hexdigest()
                name = "T_1_" + digest[:24]
                (pack / "Textures" / (name+".kwt")).write_bytes(raw)
                maps[key] = {"name": name, "hash": digest}
            (pack / "Skips.kws").write_bytes(b"")
            world = {"groups": [], "skipTable": hashlib.sha256(b"").hexdigest(),
                     "liveries": [{"maps": maps}, {"maps": maps}]}
            (pack / "World.json").write_text(json.dumps(world))
            def export():
                with ZipFile(exporter.OUT / "out.zip", "w") as z:
                    arc = exporter.Archive(z, "KOOP")
                    exporter.unreal(arc)
                    return {k:v for k,v in arc.digests.items() if k.endswith(".kwt")}
            self.assertEqual(export(), {"Inputs/Unreal/Textures/"+t["name"]+".kwt": t["hash"]
                                         for t in maps.values()})
            with ZipFile(exporter.OUT / "out.zip") as z:
                for i in range(3):
                    name = f"lettering.{i}.glsl"
                    self.assertEqual(z.read("KOOP/BuildTools/StreetShaders/" + name),
                                     (exporter.ROOT / "data/shaders/streamer-shaders" / name).read_bytes())
                for name in ("han-river.js", "mapo-bridge.js"):
                    self.assertEqual(z.read("KOOP/BuildTools/StreetShaders/" + name),
                                     (exporter.ROOT / "public/app-ext" / name).read_bytes())
                han = [f"hanWater.concrete.{i}.glsl" for i in range(4)] + ["hanWater.f.glsl"] + [
                    f"hanWater.beam.{i}.glsl" for i in range(2)]
                for name in han:
                    self.assertEqual(z.read("KOOP/BuildTools/StreetShaders/" + name),
                                     (exporter.ROOT / "data/shaders/streamer-shaders" / name).read_bytes())
                for preset in ("graphics.json", "cinematic.json"):
                    name = "KOOP/BuildTools/" + preset
                    self.assertEqual(z.namelist().count(name), 1)
                    self.assertEqual(z.read(name), (exporter.ROOT / "apps/unreal/BuildTools" / preset).read_bytes())
            (pack / "Textures" / (maps["glow"]["name"]+".kwt")).write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "Changed input"):
                export()


if __name__ == "__main__":
    unittest.main()
