"""Validate and select developer inspection scenes from a native atlas."""
from __future__ import annotations

import hashlib
import json
import math
import re
import shutil
import struct
import zlib


def require(valid, message):
    if not valid:
        raise ValueError(message)


def checked(path, digest):
    raw = path.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == digest, "Changed inspection input " + path.name)
    return raw


def check_lights(layout):
    """A lamp may light its own fixture only. Check the metre to cm transform."""
    offsets = {"fixtures/street-led": (220.,991.,0), "fixtures/alley-led": (-160.,625.,1)}
    fixtures = [row for row in layout["instances"] if row["asset"] in offsets]
    lights = layout.get("lights", [])
    require(len(fixtures) == len(lights), "Streetlight count")
    for item,led in zip(fixtures,lights):
        require(isinstance(led,list) and len(led) == 4 and all(math.isfinite(v) for v in led)
                and -100000 <= led[0] <= 0 and 0 <= led[1] <= 100000 and abs(led[2]) < 400000,
                "Streetlight outside its tile")
        x,y,z = item["location"]
        angle = math.radians(item["yaw"])
        arm,height,kind = offsets[item["asset"]]
        require(item["scale"] == [1,1,1] and led[3] == kind and
                math.dist(led[:3],[x-arm*math.sin(angle),y+arm*math.cos(angle),z+height]) < .2,
                "Streetlight moved away from the lens")


def check_signs(path, digest, tile):
    if digest is None:
        return None
    require(32 < path.stat().st_size <= 48*1024*1024, "Invalid sign file size")
    data = checked(path, digest)
    magic, x, y, n, faces, h, size, crc = struct.unpack_from("<4sii5I", data)
    require(magic == b"KSG2" and [x, y] == tile and 0 < n <= 20000 and n <= faces <= 500000
            and 0 < h <= 4096 and not h % 64 and size == 16*n + 44*faces + h*4096,
            "Invalid sign header")
    decoder = zlib.decompressobj()
    try:
        raw = decoder.decompress(data[32:], size+1)
    except zlib.error as error:
        raise ValueError("Damaged sign sheet") from error
    require(decoder.eof and not decoder.unused_data and len(raw) == size and zlib.crc32(raw) == crc,
            "Damaged sign sheet")
    at, left = 0, faces
    for _ in range(n):
        north, east, up, count = struct.unpack_from("<iiiI", raw, at)
        require(-1200000 <= north <= 200000 and -200000 <= east <= 1200000 and
                -1000000 <= up <= 5000000 and 0 < count <= min(2048, left), "Invalid sign bounds")
        at += 16 + 44*count
        left -= count
    require(not left and raw[at + 32*4096 + 32] == 255, "Incomplete sign sheet")
    return path


def validate(pack):
    raw = (pack / "World.json").read_bytes()
    world = json.loads(raw)
    if world.get("profile") != "atlas":
        return {}
    folder = pack / "Visits"
    registry = json.loads((folder / "Index.json").read_bytes())
    require(registry["world"] == world["world"] and registry["schema"] == 1 and registry["estimated"] is True
            and registry["source"] == hashlib.sha256(raw).hexdigest(), "Regenerate inspection inputs for this pack")
    models = {g["id"] for g in world["groups"]}
    landmarks = {item["id"]: item for item in world["landmarks"]}
    require(len(landmarks) == len(world["landmarks"]) and all(row["asset"] in models for row in landmarks.values()),
            "Missing model or duplicate landmark")
    places = {}
    for row in registry["places"]:
        name, tile = row["key"], row["tile"]
        require(re.fullmatch(r"[a-z0-9_-]+", name) and name not in places and len(tile) == 2 and
                all(type(n) is int and abs(n) < 1000 for n in tile), "Invalid location")
        stem = f"{tile[0]}_{tile[1]}"
        geometry = folder / "Regions" / (stem + ".kwr")
        layout = geometry.with_suffix(".json")
        meta = json.loads(checked(layout, row["layout"]))
        rows = meta["layout"]["instances"]
        require(meta["tile"] == tile and meta["world"] == world["world"] and meta.get("neighbours") == 1 and
                meta["layout"]["axes"] == world["coordinates"] and meta["layout"]["units"] == "cm" and
                len(rows) == row["instances"], "Mismatched layout")
        check_lights(meta["layout"])
        found = set()
        for item in rows:
            require(item["asset"] in models and len(item["location"]) == 3 and len(item["scale"]) == 3 and
                    all(math.isfinite(x) for x in [*item["location"], *item["scale"], item["yaw"]]) and
                    min(item["scale"]) > 0, "Missing or invalid placement")
            if "id" in item:
                site = landmarks.get(item["id"])
                require(site and site["asset"] == item["asset"] and site["id"] not in found and
                        all(abs(a-b) <= 1 for a,b in zip(site["tile"],tile)) and
                        (site["id"] != row["site"] or site["tile"] == tile),
                        "Mismatched landmark identity or tile")
                found.add(site["id"])
        require(row["site"] in found, "Missing inspection target")
        data = checked(geometry, row["geometry"])
        magic, east, south, count = struct.unpack_from("<4siiI", data)
        require(magic == b"KWR1" and [east,south] == tile and count, "Invalid region header")
        at, terrain = 16, 0
        for _ in range(count):
            kind, length, magic, nv, ni, stride = struct.unpack_from("<II4sIII", data, at)
            require(kind < 8 and magic == b"KWM1" and stride == 14 and nv and ni and not ni % 3 and
                    length == 16+nv*56+ni*4, "Invalid native section")
            terrain += kind == 0
            at += length + 8
        require(at == len(data) and terrain == 9, "Missing context or incorrect region size")
        require(set(row["frames"]) == {"day", "evening", "night"}, "Missing lighting reference")
        frames = {}
        for period, frame in row["frames"].items():
            path = folder / (name + "-" + period + ".kwf")
            values = checked(path, frame["hash"])
            require(len(values) == 224 and values[:4] == b"KWF4" and
                    struct.unpack_from("<f",values,212)[0] == 1.0 and
                    struct.unpack_from("<If",values,216) == (0,0.) and
                    struct.unpack_from("<iiII",values,12) == (*tile,3,0), "Invalid inspection frame")
            frames[period] = path
        signs = check_signs(geometry.with_suffix(".ksg"), row.get("signs"), tile)
        places[name] = {"geometry": geometry, "layout": layout, "signs": signs,
                        "frames": frames, "site": row["site"],
                        "source": registry["source"]}
    require(len({t["province"] for t in registry["places"]}) == 17, "Incomplete provincial coverage")
    return places


def install(places, key, period, target):
    """Only ever write in a new private folder. Never touch the original pack."""
    require(key in places, "Unknown inspection scene. Options are " + ", ".join(places))
    selected = places[key]
    regions = target / "Regions"
    regions.mkdir()
    for kind in ("geometry", "layout", "signs"):
        if selected.get(kind):
            shutil.copyfile(selected[kind], regions / selected[kind].name)
    shutil.copyfile(selected["frames"][period], target / "Latest.kwf")


def stage_boards(samples, row, base, packet, target):
    """Verify the exact assets referenced by this frame, including optional grass."""
    expected = {}
    meadow = None
    nearby, faces, poses, walks = {}, set(), set(), set()
    if packet[:4] == b"KXL1":
        count = struct.unpack_from("<I", packet, 8)[0]
        offset = 16 + len(base)
        require(0 < count <= 16, "Unexpected street layers")
        street = False
        for _ in range(count):
            require(offset + 8 <= len(packet), "Short street layer")
            tag, size = struct.unpack_from("<4sI", packet, offset)
            offset += 8
            require(0 < size <= 524288 and offset + size <= len(packet), "Invalid street layer length")
            if tag == b"STR1":
                street = size == 16 + 28 * row["shelters"] and row["shelters"] > 0
            if tag == b"MEA1":
                require(meadow is None and size == 16, "Invalid meadow header")
                meadow = packet[offset:offset+16]
            if tag in (b"FAC1", b"GAI1"):
                stride, indices = (44, faces) if tag == b"FAC1" else (20, poses)
                require(not indices and size % stride == 0, "Invalid pose table")
                indices.update(struct.unpack_from("<I", packet, i)[0]
                               for i in range(offset, offset + size, stride))
            if tag == b"WLK1":
                require(not walks and size % 8 == 0, "Invalid walking clip count")
                last = -1
                for actor, clip, old, weight in struct.iter_unpack("<IBBH", packet[offset:offset+size]):
                    require(last < actor < struct.unpack_from("<I", base, 24)[0] and 0 < clip <= 24
                            and old <= 24 and old != clip and bool(old) == bool(weight),
                            "Invalid walking clip")
                    model = base[256 + actor*84:288 + actor*84].partition(b"\0")[0]
                    require(re.fullmatch(rb"kr-[a-z-]+_(?:[0-9]|1[0-5])", model),
                            "Walking clip on a non-walking pose")
                    walks.add(actor)
                    last = actor
            if tag == b"NAR1":
                require(not nearby and size in (16, 32), "Invalid inspection close-up count")
                last = -1
                for actor, slot, revision, serial in struct.iter_unpack("<IIII", packet[offset:offset+size]):
                    require(last < actor < struct.unpack_from("<I", base, 24)[0] and serial
                            and struct.unpack_from("<II", base, 224 + 84*actor) == (serial, 1)
                            and slot < 2 and slot not in nearby and revision == 1,
                            "Invalid close-up binding")
                    nearby[slot], last = actor, actor
            if tag == b"SGN1":
                require(not expected and size >= 16, "Invalid stop lettering layer")
                flags, n, ambient, key = struct.unpack_from("<IIff", packet, offset)
                require(flags == 1 and 0 < n <= 48 and size == 16 + 64*n
                        and ambient == key == 0, "Invalid stop lettering header")
                for i in range(n):
                    mesh, image, style = struct.unpack_from("<III", packet, offset + 20 + 64*i)
                    require(style == 3 and mesh != image and mesh not in expected and image not in expected
                            and 0 < min(mesh, image) <= max(mesh, image) <= 0x7fffffff,
                            "Invalid stop plate reference")
                    expected[mesh] = b"KWM1"
                    expected[image] = b"KSG1"
            offset += size
        require(offset == len(packet) and (not expected or street), "Unfitted stop lettering")
        require(set(nearby.values()) <= faces & poses, "Missing pose for close-up")
    require(walks <= poses and len(walks) == row.get("walks", 0), "Unbound walking clip")
    require((meadow is not None) == ("meadow" in row), "Unreferenced meadow asset")
    if meadow is not None:
        east, south = struct.unpack_from("<ii", base, 12)
        north_cm, east_cm = struct.unpack_from("<ff", base, 48)
        x, z, count, epoch = struct.unpack("<iiII", meadow)
        require((east*1000+east_cm*.01-x)**2 + (south*1000-north_cm*.01-z)**2 < 1
                and 0 < count <= 6912 and not count % 12 and epoch, "Invalid meadow bounds")
        digest = row["meadow"]
        require(isinstance(digest, str) and re.fullmatch("[0-9a-f]{64}", digest), "Invalid meadow identifier")
        path = samples / "layers" / (digest + ".kme")
        require(not path.is_symlink() and not path.parent.is_symlink() and path.is_file()
                and path.stat().st_size == 16+20*count, "Invalid meadow file")
        raw = checked(path, digest)
        require(raw[:16] == meadow and (zlib.crc32(raw[16:], zlib.crc32(raw[:12])) or 1) == epoch,
                "Invalid meadow payload")
        if target is not None:
            dest = target / f"Meadow_{epoch}.kme"
            if dest.exists():
                require(dest.read_bytes() == raw, "Conflicting meadow reference")
            else:
                with dest.open("xb") as out:
                    out.write(raw)
    assets = row.get("boards", [])
    require(isinstance(assets, list) and len(assets) == len(expected), "Missing or extra stop resources")
    for asset in assets:
        require(isinstance(asset, dict) and type(asset.get("id")) is int and asset["id"] in expected,
                "Unknown stop resource")
        name = f"Scene_{asset['id']}.ksb"
        path = samples / "layers" / name
        require(not path.is_symlink() and not path.parent.is_symlink() and path.is_file()
                and 16 < path.stat().st_size <= 16 + 4*2097152, "Invalid stop resource")
        raw = checked(path, asset.get("hash"))
        tag, a, b, stride = struct.unpack_from("<4sIII", raw)
        require(tag == expected.pop(asset["id"]), "Mismatched stop resource")
        if tag == b"KWM1":
            require(0 < a <= 80000 and a % 4 == 0 and 2*b == 3*a and stride == 14
                    and len(raw) == 16 + 56*a + 4*b, "Invalid stop mesh")
        else:
            require(0 < a <= 4096 and 0 < b <= 2048 and not a % 64 and not b % 64
                    and stride == 4 and a*b <= 2097152 and len(raw) == 16 + 4*a*b, "Invalid stop image")
        if target is not None:
            with (target / name).open("xb") as destination:
                destination.write(raw)
    return nearby


_CAST = {"Citizens.kgc": (b"KGC1", 8), "Faces.kgf": (b"KGF1", 2), "Outfit.kwo": (b"KWO1", 96),
         "Palette.kwp": (b"KWP1", 4), "Expression.kwe": (b"KWE1", 18)}
_WEAR = {name: _CAST[name] for name in ("Outfit.kwo", "Palette.kwp", "Expression.kwe")}
_WITH_PHONE = {**_WEAR, "Handset.kph": (b"KPH1", 1)}


def _bind_wardrobe(samples, files, layout, session, target):
    require(isinstance(files, dict) and files.keys() == layout.keys(), "Incomplete inspection wardrobe")
    counts = []
    shape = None
    if target is not None:
        target.mkdir()
    for name, (tag, limit) in layout.items():
        digest = files[name]
        require(isinstance(digest, str) and re.fullmatch("[a-f0-9]{64}", digest), "Bad cast digest")
        source = samples / "layers" / (digest + "-" + name)
        require(source.is_file() and not source.is_symlink() and not source.parent.is_symlink()
                and 16 <= source.stat().st_size <= limit*1048576,
                "Unexpected cast resource size")
        raw = checked(source, digest)
        magic, template, number = struct.unpack_from("<4sII", raw)
        if magic == b"KWC1" and tag == b"KWO1" and (layout is _WEAR or layout is _WITH_PHONE):
            require(len(raw) >= 36, "Missing compact wardrobe dimensions")
            body, indices, head, triangles, poses = struct.unpack_from("<5I", raw, 12)
            offset = 32 + 4*(body+indices+head+triangles) + 24*head
            require(0 < body <= 48000 and head <= 950000 and poses == 48 and offset+4 <= len(raw),
                    "Invalid compact wardrobe dimensions")
            joints = struct.unpack_from("<I", raw, offset)[0]
            expanded = offset + 48*(48+24*body)
            require(0 < joints <= 256 and len(raw) == offset+4+body*32+48*(48+48*joints)
                    and len(raw) < expanded and expanded+len(raw)-offset <= limit*1048576,
                    "Invalid compact wardrobe size")
            tag = magic
        require(magic == tag and template == 1, "Not an inspection resource")
        if tag in (b"KGC1", b"KGF1", b"KGW1"):
            counts.append(number)
            if tag == b"KGW1":
                require(struct.unpack_from("<I", raw, 12)[0] == 24
                        and len(raw) == 16 + number*(36+24*16*20*24), "Invalid walking table")
        else:
            require(number == 1, "Bad wardrobe revision")
            if tag in (b"KWO1", b"KWC1"):
                require(len(raw) >= 32, "Missing outfit dimensions")
                shape = raw[12:28]
            elif tag == b"KWP1":
                require(raw[12:28] == shape, "Mismatched outfit palette")
            elif tag == b"KWE1":
                require(shape and raw[12:20] == shape[8:], "Mismatched outfit expression")
            elif tag == b"KPH1":
                require(shape and len(raw) == 800 and raw[12:28] == shape
                        and struct.unpack_from("<I", raw, 28)[0] in (15, 16, 17)
                        and all(abs(x) <= 500 for x in struct.unpack_from("<192f", raw, 32)),
                        "Invalid fitted phone grip")
        if target is not None:
            with (target / name).open("xb") as dest:
                dest.write(struct.pack("<4sI", tag, session))
                dest.write(memoryview(raw)[8:])
    if counts:
        require(1 <= counts[0] <= 32 and len(set(counts)) == 1, "Mismatched crowd rig count")


def stage_people(samples, row, base, target, nearby=None):
    """Bind immutable game templates to a private, single-frame session."""
    slots = dict(nearby or {})
    people = row.get("closeups", [])
    require(isinstance(people, list) and len(people) == len(slots), "Incomplete inspection close-ups")
    files = row.get("cast")
    if files is None:
        require(not slots and not struct.unpack_from("<I", base, 216)[0], "Missing inspection wardrobe")
        return
    session = struct.unpack_from("<I", base, 4)[0]
    require(session and struct.unpack_from("<I", base, 216)[0] == 1, "Incomplete inspection wardrobe")
    layout = _CAST
    if row.get("walks") and isinstance(files, dict) and "Walks.kgw" in files:
        layout = {**_CAST, "Walks.kgw": (b"KGW1", 6)}
    _bind_wardrobe(samples, files, layout, session, target)
    for item in people:
        require(isinstance(item, dict) and item.keys() == {"actor", "slot", "files"}
                and type(item["slot"]) is int and type(item["actor"]) is int
                and slots.pop(item["slot"], None) == item["actor"], "Unknown inspection close-up")
        folder = target / f"Close{item['slot']}" if target is not None else None
        with_phone = isinstance(item["files"], dict) and "Handset.kph" in item["files"]
        require(not with_phone or "Walks.kgw" in layout, "Phone grip requires walking poses")
        _bind_wardrobe(samples, item["files"], _WITH_PHONE if with_phone else _WEAR, session, folder)


def street_frame(samples, selected, key, period, reference, tile, target=None, slot=0):
    """Only local, digest-checked snapshots for this exact art and reference."""
    index = json.loads((samples / "Index.json").read_bytes())
    require(index.get("schema") == 1 and index.get("kind") == "pc-street-survey"
            and index.get("units") == "m" and index.get("axes") == ["east", "up", "south"],
            "Unknown street survey format")
    found = [r for r in index["views"] if r["place"] == key and r["period"] == period]
    require(len(found) == 1, "Missing or duplicate street sample for " + key)
    row = found[0]
    require(row["pack"] == selected["source"] and row["site"] == selected["site"]
            and row["reference"] == hashlib.sha256(reference).hexdigest() and row["tile"] == tile,
            "Street sample and atlas differ for " + key)
    name = key + "-" + period + ".kwf"
    base = checked(samples / name, row["hash"])
    require(len(base) >= 224 and base[:4] == b"KWF4" and
            struct.unpack_from("<iiI", base, 12) == (*tile, 1), "Not a walking frame")
    actors = struct.unpack_from("<I", base, 24)[0]
    require(len(base) == 224 + 84 * actors and actors == row["cars"] + row["people"],
            "Unexpected street actor count")
    packet = base
    if row.get("layers"):
        packet = checked(samples / "layers" / name, row["layerHash"])
        require(packet[:4] == b"KXL1" and struct.unpack_from("<I", packet, 4)[0] == len(base)
                and packet[16:16+len(base)] == base, "Street layer replaced the original frame")
    require(len(packet) <= 8 * 1024 * 1024, "Street frame too large")
    nearby = stage_boards(samples, row, base, packet, target)
    stage_people(samples, row, base, target / f"View{slot:02d}" if target is not None else None, nearby)
    return packet, {k: row[k] for k in ("utc", "weather", "cars", "people", "shelters", "motions") if k in row}


def survey(places, selection, period, target, samples=None):
    """Stage only the selected regions for a finite review, in atlas order."""
    keys = list(places) if selection == "all" else selection.split(",")
    require(0 < len(keys) <= 64 and len(set(keys)) == len(keys)
            and all(key in places for key in keys), "Expected distinct atlas keys or all")
    regions = target / "Regions"
    regions.mkdir()
    views = {}
    for index, key in enumerate(keys):
        selected = places[key]
        for kind in ("geometry", "layout", "signs"):
            source = selected.get(kind)
            if not source:
                continue
            dest = regions / source.name
            if not dest.exists():
                shutil.copyfile(source, dest)
        source = selected["frames"][period]
        raw = source.read_bytes()
        tile = list(struct.unpack_from("<ii", raw, 12))
        metadata = {}
        if samples:
            raw, metadata = street_frame(samples, selected, key, period, raw, tile, target, index)
        (target / f"View{index:02d}.kwf").write_bytes(raw)
        views[key] = {"tile": tile, "camera": hashlib.sha256(raw).hexdigest(), **metadata}
    return views
