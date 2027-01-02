"""Compile the actual Custom node expressions with DXC, outside the editor.

This checks the HLSL for two backends. UE material translation and target shader
permutations still require a real editor bake, render review and platform cook.
"""
import ast
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

HEADER = Path(__file__).resolve().parents[1] / "Source/KOOPWorldEditor/KoopMaterials.h"
SHARED = {
    "Tint": "float3", "Pcm": "float3", "Ribbon": "float2", "RoadTag": "float2",
    "SecondsInScene": "float", "NightAmount": "float",
    "Wetness": "float", "SnowCover": "float",
}
VERTEX = {"Road strokes", "Road controls", "Road interruptions", "Road surveys", "Skyline span"}
VERTEX_STAGE = VERTEX | {"Fountain pressure", "Star motion", "Skyline motion", "Weather motion", "Windbreak shear", "Windbreak normals",
                         "Bridge spread", "Banpo launch", "Sports motion", "Sports normals",
                         "Sports body", "Sports facing"}
MOTION = {"Bank wind", "Meadow wind", "Weather motion", "Tree wind", "Wire view", "Passer pigment", "Passer pose",
          "Turbine motion", "Turbine normal", "Turf motion", "Turf pigment"}
LIBRARY = {"ScanTint", "ScanRelief", "Turf", "StreetGrain", "StreetPBR",
           "StreetWear", "RoadAge", "ShopRooms", "ExteriorFinish"}
VERTEX_STAGE |= MOTION
STRIP = {"Metric":"float2", "Eye":"float3", "Ribbon":"float2", "RoadTag":"float2", "PixelSpread":"float"}
PACKED = {"Bronze patina", "Boxwood cuticle", "Fountain droplets", "Channel masonry", "Garden waterline", "Gyeonghoeru rain", "Lunar disc", "Supporter atlas", "Bridge light", "Banpo veil", "Facade", "Sign ink", "Coastal relief", "Rain film", "Pane sampling", "Pane depth", "Pane finish", "Seat mould", "Windbreak weather",
          "Lobby trace", "Office trace", "Office horizontal", "Office vertical",
          "Turned grain", "Turned pigment", "Turned finish",
          "Shop weather", "Shop pigment", "Shop finish",
          "Unsealed ribbon",
          "Giwa relief", "Giwa gradients", "Giwa pigment", "Giwa finish",
          "Yard deposits", "Yard pigment", "Yard finish", "Brook current", "Paper fibres"}
FACADE = {"Eye": "float3", "ClassCode": "float", "ShopDetail":"float", "PaneDetail":"float", "SashDetail":"float"}
COAST = {"SurfDepth":"float2", "Beach":"float2", "SeaBed":"float3", "SeaAir":"float3",
         "LandCover":"float", "CoverSeason":"float3", "SurfaceNormal":"float3", "GroundEye":"float3"}
TURBINE = {"RotorA":"float3", "RotorB":"float3", "RotorC":"float3", "RotorPhase":"float", "RotorClass":"float"}
EXTRA = {
    "Hangang basins": {"DeckUV":"float2", "DeckTag":"float2", "DeckInk":"float3", "EyeTS":"float3",
                       "DeckTime":"float", "DeckNight":"float", "DeckSnow":"float", "DeckWet":"float",
                       "DeckRain":"float", "DeckFilled":"float", "WaterDye":"float3", "WaterGlow":"float3",
                       "WaterRough":"float", "WaterMetal":"float"},
    "Bronze patina": {"CastUV":"float2", "CastDepth":"float2", "CastFacing":"float3", "CastWet":"float", "CastSnow":"float"},
    "Bronze colour": {"CastInk":"float3", "CastFinish":"float4"},
    "Bronze conductivity": {"CastFinish":"float4"},
    "Boxwood cuticle": {"BladeUV":"float2", "BladeInk":"float3", "BladeFacing":"float3",
                         "BladeRain":"float", "BladeSnow":"float"},
    "Boxwood transmission": {"BladeUV":"float2", "BladeInk":"float3"},
    "Fountain pressure": {"JetUV":"float2", "JetFlow":"float2", "JetTime":"float", "JetStill":"float"},
    "Fountain droplets": {"JetUV":"float2", "JetFlow":"float2", "JetTime":"float", "JetEye":"float3",
                          "JetNight":"float", "JetWet":"float", "JetSnow":"float"},
    "Star motion": {"Corner":"float2", "Profile":"float2", "Facing":"float3", "Across":"float3", "Above":"float3"},
    "Star light": {"Corner":"float2", "Profile":"float2", "Flicker":"float2", "Cadence":"float2", "Night":"float3", "Tint":"float3"},
    "Lunar disc": {"DiscUV":"float2", "Sunward":"float3", "Spin":"float3", "Ready":"float"},
    "Rainbow dispersion": {"Disc":"float2", "First":"float3", "Second":"float3", "Plane":"float3"},
    "Cloud water": {"Here":"float3", "Relative":"float3", "Current":"float3", "Fine":"float"},
    "Yeouido glazing": {"Profile":"float", "Chart":"float2", "FaceNormal":"float3", "Eye":"float3",
                        "Day":"float3", "Light":"float3", "Coated":"float", "OriginalRough":"float"},
    "Jamsil lens": {"Module":"float2", "Eye":"float3", "Day":"float3", "Light":"float3",
                    "Coated":"float", "OriginalRough":"float"},
    "Lantern optic": {"Chart":"float2", "Section":"float2", "Eye":"float3", "Day":"float3",
                      "Light":"float3", "Coated":"float", "OriginalRough":"float"},
    "Jamsil room": {"Trim":"float2", "Eye":"float3"},
    "Jamsil coating": {"Trim":"float2", "Gain":"float2", "Day":"float3", "Light":"float3",
                       "Coated":"float", "OriginalRough":"float", "Bump":"float3",
                       "Chart":"float2", "Upward":"float", "Wetness":"float", "SnowCover":"float",
                       "RainRate":"float", "SecondsInScene":"float", "Eye":"float3"},
    "Tower wash": {"Original": "float3", "SpotTint": "float3", "Mount": "float2", "Optics": "float3"},
    "Sports motion": {"Joint":"float2", "RowStart":"float", "RestPosition":"float3"},
    "Sports normals": {"Joint":"float2", "RowStart":"float", "Facing":"float3"},
    "Sports body": {"Joint":"float2", "Other":"float2", "Third":"float2", "Fourth":"float2", "RowStart":"float", "RestPosition":"float3"},
    "Sports facing": {"Joint":"float2", "Other":"float2", "Third":"float2", "Fourth":"float2", "RowStart":"float", "Facing":"float3"},
    "Sports spill": {"Joint":"float2", "Tint":"float3", "NightAmount":"float"},
    "Gate lettering": {"Paint":"float3", "Finish":"float", "Metal":"float"},
    "Gate tiles": {"Paint":"float3", "Finish":"float"},
    "Jeongjeon pine": {"Chart":"float2", "Strip":"float2", "Wetness":"float", "Paint":"float3", "Finish":"float", "Light":"float3", "Metal":"float"},
    "Jeongjeon giwa": {"Chart":"float2", "Strip":"float2", "Wetness":"float", "Paint":"float3", "Finish":"float", "Light":"float3", "Metal":"float"},
    "Channel masonry": {"ChannelTint":"float3", "ChannelRough":"float", "ChannelNormal":"float3",
                        "ChannelWorld":"float3", "ChannelEye":"float3", "ChannelLevel":"float2",
                        "ChannelTime":"float", "ChannelRain":"float", "ChannelSnow":"float"},
    "Gyeonghoeru rain": {"Paint":"float3", "Gain":"float3", "Layer":"float3", "Contact":"float3", "WorldN":"float3",
                         "Finish":"float", "Wetness":"float", "SnowCover":"float"},
    "Jeongjeon bounce": {"WorldN":"float3", "Direction":"float3", "Weights":"float2", "Light":"float3"},
    "Injeongjeon tablet": {"LocalCm":"float3", "Carving":"float2", "Paint":"float3", "Glow":"float3", "Lamp":"float3", "Finish":"float", "Metal":"float"},
    "Injeongjeon pigments": {"LocalCm":"float3", "LocalN":"float3", "Kind":"float", "Day":"float3", "Light":"float3"},
    "Observatory wash": {"LocalCm":"float3", "FaceNormal":"float3", "Wear":"float2", "Day":"float3", "Light":"float3"},
    "Survey pine": {"Board":"float2", "Pigment":"float3", "Varnish":"float", "DetailN":"float3", "GrainWet":"float"},
    "Survey granite": {"StoneWorld":"float3", "StoneEye":"float3", "StoneColour":"float3", "StoneFinish":"float", "StoneWet":"float", "StoneSnow":"float"},
    "Carved relief": {"Carving":"float3", "TextureSlope":"float3"},
    "Garden waterline": {"StoneCm":"float2", "HeightCm":"float", "PoolCm":"float", "Day":"float3", "Finish":"float"},
    "Gate granite": {"StoneCm":"float2", "FaceNormal":"float3", "Wear":"float2", "Wetness":"float", "SnowCover":"float",
                     "Day":"float3", "Light":"float3", "Finish":"float"},
    "Gate timber": {"Paint":"float3", "Finish":"float", "Lamps":"float3"},
    "Ballpark turf": {"Carpet":"float3", "Light":"float3",
                      "Detail":"float", "Finish":"float", "Spec":"float"},
    "Han deck": {"Eye": "float3", "Detail": "float", "SkyGlow": "float3", "Facing": "float3"},
    "Han steel": {"Eye": "float3", "Detail": "float", "SkyGlow": "float3", "Facing": "float3"},
    "Han water": {"Eye": "float3", "Detail": "float", "Deep": "float3", "BodyColour": "float3",
                  "uWave": "float", "Drops": "float", "Cloud": "float", "Shade": "float"},
    "Street lettering": {"Eye": "float3", "Course": "float2", "MaskHeight": "float", "Detail": "float"},
    "Windbreak shear": {"LocalCm":"float2", "GradeN":"float", "GradeE":"float"},
    "Windbreak normals": {"Facing":"float3", "GradeN":"float", "GradeE":"float"},
    "Windbreak atlas": {"Ribbon":"float2", "Season":"float"},
    "Windbreak weather": {"Paint":"float3", "Tint":"float3", "Ribbon":"float2", "DyeR":"float", "DyeG":"float",
                          "DyeB":"float", "SurfaceNormal":"float3", "Wetness":"float", "SnowCover":"float"},
    "Windbreak transmission": {"Ribbon":"float2", "Colour":"float3", "Season":"float"},
    "Skyline span": STRIP,
    "Skyline motion": STRIP | {"NightAmount":"float"},
    "Bridge spread": {"Eye":"float3", "uv":"float2", "Along":"float2", "Metric":"float2", "Tint":"float3"},
    "Bridge light": {"vTube":"float3", "vColour":"float3", "NightAmount":"float"},
    "Banpo launch": {"uv":"float2", "aO":"float2", "uT":"float"},
    "Banpo veil": {"Ribbon":"float2", "Flight":"float3", "Metric":"float2", "NightAmount":"float", "Coverage":"float"},
    "Skyline radiance": {"Metric":"float2", "Span":"float4", "Tint":"float3", "NightAmount":"float"},
    "Shop weather": {"SurfaceNormal":"float3", "DepthM":"float", "WidthM":"float", "HeightM":"float"},
    "Shop pigment": {"DyeR":"float", "DyeG":"float", "DyeB":"float", "Film":"float4", "Metal":"float"},
    "Shop finish": {"Film":"float4", "SurfaceNormal":"float3", "Finish":"float", "MetallicCoat":"float"},
    "Shop spill": {name:"float" for name in ("SpillR","SpillG","SpillB","DyeR","DyeG","DyeB")} | {"Paint":"float3"},
    "Turned pigment": {"Cut":"float4", "Metal":"float"},
    "Turned finish": {"Cut":"float4", "Finish":"float"},
    "Paper tangent": {"Sheet":"float4"},
    "Paper pigment": {"Sheet":"float4", "Paint":"float3"},
    "Paper transmission": {"Sheet":"float4", "Light":"float3"},
    "Weather motion": {name: "float3" for name in ("NearPhase","FarPhase","Breeze","ViewRay","ViewRise","Fall")},
    "Weather opacity": {"Fall":"float3","Visibility":"float"},
    "Landmark frontage": {"FrontEye":"float3","Outward":"float3","SourceLight":"float3","Dry":"float"},
    "Sky access": {"CanopyAnchor":"float3", "CanopyAmount":"float"},
    "Turf motion": {"TurfEye":"float3", "TurfLocal":"float3", "TurfLimit":"float",
                    "PlantScale":"float", "TurfPhase":"float", "PlantKind":"float"},
    "Turf pigment": {"PlantKind":"float", "TurfPhase":"float"},
    "Passer pigment": {"Tint":"float3"} | {"Pass"+v:"float" for v in ("Top","Legs","Skin","Hair","Flags","Count")},
    "Passer pose": {"PassLocal":"float3"} | {"Pass"+v:"float" for v in
                    ("Flags","Count","Yaw","Bind","Row","Old","Mix","Sin","Cos","Scale","Width","Fade")},
    "Turbine motion": TURBINE | {"TurbineLocal":"float3", "TurbineEye":"float3", "RotorLight":"float",
                                 "BladeRadius":"float", "HubHeight":"float", "Offshore":"float"},
    "Turbine normal": TURBINE | {"TurbineFace":"float3"},
    "Turbine beacon": {"RotorLight":"float"},
    "Wire view": {"WireEye":"float3", "WireAxis":"float3", "WireViewport":"float2", "WireTan":"float2"},
    "Wire opacity": {"WireEye":"float3"},
    "Meadow wind": {"Phase":"float2", "MeadowEye":"float3"},
    "Traffic paint": {"PaintR":"float", "PaintG":"float", "PaintB":"float"},
    "Regional finish": {"SiteEye":"float3", "SiteOutward":"float3", "SiteFacing":"float", "RailDelta":"float2"},
    "Railway finish": {"SiteEye":"float3", "SiteOutward":"float3", "SiteFacing":"float", "RailDelta":"float2",
                       "RailFocus":"float3", "RailEye":"float3", "RailRadius":"float", "RailHeight":"float"},
    "Tree wind": {"TreeLocal":"float3", "TreeEye":"float3", "TreeSpan":"float", "TreePhase":"float",
                  "TreeNorth":"float", "TreeEast":"float", "TreeLens":"float"},
    "Night horizon": {k:"float3" for k in ("ToEye", "Scattered", "MoonRay", "SunRay", "SkyState")} |
                     {"City":"float", "Darkness":"float"},
    "Visible stars": {"Phase":"float2", "Visibility":"float"},
    "Sign ink": {"SignBH": "float2"},
    "Sign finish": {"Ink": "float4", "SignRG": "float2", "SignBH": "float2", "Face": "float3", "Eye": "float3"},
    "Bank roughness": {"Dry":"float"},
    "Bank normal": {"BankOutward":"float3", "BankSide":"float"},
    "Portrait pigment": {"SourceFinish":"float", "Outward":"float3", "ToViewer":"float3"},
    "Alluvial bank": COAST | {"SeaDeep":"float3", "SeaFade":"float3"},
    "Coastal relief": COAST | {"RainRate":"float"},
    "Tree transmission": {"LeafColour":"float3", "LeafAlpha":"float", "DrySpecular":"float", "LeafSun":"float3"},
    "Seat enamel": {name: "float" for name in ("SeatR", "SeatG", "SeatB", "Plate", "ChairWidth")},
    "Supporter atlas": {"Tint":"float3", "RoadTag":"float2", "Ribbon":"float2", "SeatU":"float", "SeatV":"float", "HeightRatio":"float"},
    "Supporter colours": {name: "float" for name in ("SeatR", "SeatG", "SeatB")},
    "Seat mould": {"SurfaceNormal": "float3", "Resin": "float"},
    "Seat hardware": {"Metal": "float"},
    "Yard deposits": {"SurfaceNormal": "float3"},
    "Yard pigment": {"Coat": "float3", "Metal": "float"},
    "Yard finish": {"Coat": "float3", "Grain": "float", "SurfaceNormal": "float3", "Finish": "float"},
    "Picnic occupancy": {"Seats": "float", "Ink": "float"},
    "Brook current": {"Phase": "float"},
    "Lobby trace": {"Eye":"float3", "Amount":"float"},
    "Lobby sample": {"Path":"float4"},
    "Plaza aluminium": {"Eye":"float3", "Paint":"float3", "NMap":"float3", "LightMap":"float3",
                        "MapStrength":"float", "Finish":"float", "Metal":"float", "Lights":"float3",
                        "Mask0":"float4", "Mask1":"float4", "Mask2":"float4", "Mask3":"float4"},
    "Brook ripples": {"Current": "float4"},
    "Pane sampling": {"Grid":"float3", "Band":"float", "Divider":"float", "Metal":"float"},
    "Office trace": {"Eye":"float3", "Amount":"float", "UpperA":"float4", "UpperB":"float4",
                     "LowerA":"float4", "LowerB":"float4"},
    "Pane depth": {"Eye":"float3", "Pane":"float3", "Paint":"float3"},
    "Pane finish": {"Pane":"float3", "Finish":"float", "RainRate":"float"},
    "Giwa relief": {"Eye":"float3"},
    "Giwa pigment": {"Paint":"float3", "Deposit":"float"},
    "Giwa finish": {"Relief":"float3", "Powder":"float", "Finish":"float", "NMap":"float3"},
    "Facade": FACADE | {"SunRay":"float3", "WallNormal":"float3"} |
              {name:"float" for name in ("HomeBase","HomeSpread","OfficeRate","RetailRate")},
    "Pavement sample": {"Centre":"float3", "Enabled":"float"},
    "Unsealed ribbon": {"TileKm":"float3"},
    "Rain film": {"Control":"float4", "RoadFinish":"float3", "RainRate":"float", "SurfaceNormal":"float3", "HighDetail":"float", "LocalSnow":"float3", "Track":"float4"},
    "Ui Stream bed": {"LakeOrigin":"float3"},
    "Moving ripple normal": {f"Hit{i}": "float3" for i in range(6)} | {"RainRate":"float", "LakeOrigin":"float3"},
    "Lake optics": {"BedColour":"float3", "Clarity":"float", "WaveNormal":"float3", "WaterDepth":"float2",
                    "Flow":"float2", "RainRate":"float"},
    "Lane and crossing paint": {name: "float4" for name in ("Stroke", "Control", "Breaks", "Survey", "Track")} | {"LocalSnow":"float3"},
    "Street light pools": {"Paint": "float3", "HighDetail": "float"},
    "Lens": {"LensR": "float", "LensG": "float", "LensB": "float", "VertexLight": "float", "LensOff": "float"},
    "District stone": {"Paint": "float3"},
    "District lights": {"Windows": "float3", "Levels": "float3", "TrimR": "float", "TrimG": "float", "TrimB": "float"},
    "District roughness": {"Stone": "float", "Trim": "float"},
    "District metal": {"Stone": "float", "Trim": "float"},
    "Albedo": {"ColourMap": "float3"},
    "Tangent relief": {"NMap": "float3", "NormalScale": "float"},
    "Roughness": {"RM": "float3", "Factor": "float"},
    "Metalness": {"RM": "float3", "Factor": "float"},
    "Occlusion": {"OcclusionMap": "float3", "Amount": "float"},
    "Emission": {"LensRGB": "float3", "GlowMap": "float3"},
}
SCALAR = {"Bronze conductivity", "District roughness", "District metal", "Weather opacity", "Roughness", "Metalness", "Occlusion", "Wire opacity", "Arcade sheet", "Bank roughness", "Sky access", "Water roughness",
          "Station roughness", "Station metal",
          "Passenger contact", "Seat hardware", "Picnic occupancy"}


def lettering_text(header=HEADER):
    project = header.parents[2]
    folder = (project / "BuildTools/StreetShaders" if (project / "Inputs/Unreal/World.json").is_file()
              else project.parent.parent / "data/shaders/streamer-shaders")
    return [(folder / f"lettering.{i}.glsl").read_text(encoding="utf-8-sig") for i in range(3)]


def lettering_sources(header):
    # Read the build rules to exercise exactly the translations UBT uses,
    # without a second set of shader constants or a generated file in git.
    rules = header.with_name("KOOPWorldEditor.Build.cs").read_text(encoding="utf-8")
    rules = rules.split("internal static class KoopHanSource", 1)[0]
    code = lettering_text(header)
    pairs = re.findall(r'^\s*\("([^"]+)", "([^"]+)"\),$', rules, re.M)
    pattern = re.search(r'Regex\.Replace\(text, @"([^"]+)"', rules)
    if not pattern or not pairs:
        raise ValueError("Missing shop lettering build rules")

    def adapt(text, layer):
        for a, b in pairs:
            text = text.replace(a, b)
        if layer:
            text = text.replace("inkNoise(", "Ink.inkNoise(").replace("inkHash(", "Ink.inkHash(")
        return re.sub(pattern[1], r"\g<1>f", text) + "\n"
    return {"ShopFunctions": adapt(code[0], False), "ShopLayer": adapt("\n".join(code[1:]), True)}


def han_text(header=HEADER):
    project = header.parents[2]
    shaders = project.parent.parent / "data/shaders/streamer-shaders"
    app = project.parent.parent / "public/app-ext"
    if (project / "Inputs/Unreal/World.json").is_file():
        shaders = app = project / "BuildTools/StreetShaders"
    paths = [shaders / f"hanWater.concrete.{i}.glsl" for i in range(4)] + [
        app / "han-river.js", app / "mapo-bridge.js", shaders / "hanWater.f.glsl",
        shaders / "hanWater.beam.0.glsl", shaders / "hanWater.beam.1.glsl"]
    return [p.read_text(encoding="utf-8-sig") for p in paths]


def han_code(header):
    sources = han_text(header)
    return [s.removesuffix("\n").replace("\\\n", "") if i not in (4, 5) else s for i, s in enumerate(sources)]


def han_layers(header):
    text = han_code(header)
    rules = header.with_name("KOOPWorldEditor.Build.cs").read_text(encoding="utf-8")
    rules = rules.split("internal static class KoopHanSource", 1)[1]
    pattern = re.search(r'Regex\.Match\(river, @"([^"]+)"', rules)[1]
    road = re.search(pattern, text[4])[1]
    for group, name in re.findall(r'\$\{(\w+)\.(\w+)\}', road):
        prop = rf"\b{group}\s*=\s*\{{[^}}]*?\b{name}:\s*(\d+(?:\.\d+)?)(?=\s*[,}}])"
        road = road.replace("${" + group + "." + name + "}", re.search(prop, text[5])[1])
    if "${" in road or "vCast.z" not in road:
        raise ValueError("Check Han surface translation")
    return text[1] + road + text[2], "float castRough=.5;" + text[3] + text[2]


def han_water(shader, rules):
    """Mirror the UBT excerpts. A source edit must pass DXC and the live brush comparison."""
    patterns = re.findall(r'Slice\(shader, @"([^"]+)"\)', rules)
    rain, corners, noise, slope, width, bed, loss = (re.search(p, shader, re.S)[1] for p in patterns)
    fallback = re.search(r'Regex.Replace\(noise, @"([^"]+)"', rules)[1]
    waves = rain + "\n" + corners + "\n" + re.sub(fallback, r"\1", noise)
    current = f"{slope}\n{width}\n{bed}\nWaveLoss={loss};\n"
    return waves, current


def han_replace(body, rules):
    for a, b in re.findall(r'^\s*\("([^"]+)", "([^"]*)"\),$', rules, re.M):
        body = body.replace(a, b)
    return body


def han_show_source(text, rules, adapt):
    common, cuts = rules.split("static string Shows(", 1)
    src = {"river": text[4], "vert": text[7], "frag": text[8]}
    for name, key, pattern in re.findall(r'string (\w+) = Slice\((\w+), @"([^"]+)"\);', cuts):
        src[name] = re.search(pattern, src[key], re.S)[1]
    src["shift"] = han_replace(src["shift"], cuts)
    src["launch"] = (src["launch"].replace("vec3 p=position;", "vec3 p=vec3(0.,0.,0.);")
                     .replace("dance(", "Show.dance("))
    src["spray"] = re.sub(r"\b(n|mod)\(", r"Mist.\1(", src["spray"])
    if "modelViewMatrix" in src["shift"] or "position" in src["launch"]:
        raise ValueError("Check the river coordinate transforms")
    names = re.findall(r'Literal\("(\w+)", DisplayTypes\((\w+)\)\)', cuts)
    return {key: adapt(han_replace(src[var], common), True) for key, var in names}


def han_sources(header):
    text = han_code(header)
    deck, steel = han_layers(header)
    rules = header.with_name("KOOPWorldEditor.Build.cs").read_text(encoding="utf-8")
    rules = rules.split("internal static class KoopHanSource", 1)[1]
    rules, water = rules.split("static string Tide(", 1)
    water, shows = water.split("static string DisplayTypes(", 1)
    slope, common = water.split("static string TideTypes(", 1)
    waves, current = han_water(text[6], water)
    current = han_replace(current, slope)
    if not all(t in current for t in ("uWave", "mul(R,", "Drops")):
        raise ValueError("Check the Han wind and rain signature")
    call, number = re.findall(r'Regex\.Replace\(text, @"([^"]+)"', rules)

    def adapt(body, functions=False):
        body = han_replace(body, rules)
        if not functions:
            body = re.sub(call, r"Cast.\1(", body)
        return re.sub(number, r"\g<1>f", body) + "\n"

    return {"HanFunctions": adapt(text[0][text[0].index("float castHash"):], True),
            **han_show_source(text, shows, adapt),
            "HanWaves": adapt(han_replace(waves, common), True),
            "HanCurrent": adapt(han_replace(current, common), True),
            "HanDeck": adapt(deck), "HanSteel": adapt(steel)}


def expressions(header=HEADER):
    text = header.read_text(encoding="utf-8")
    # These three material blocks sit in the same namespace. Compile
    # their actual source even though their cook keys are independent.
    for gate in ("Timber", "Tiles", "Tablet"):
        name = f"KoopGate{gate}.inl"
        directive = f'#include "{name}"'
        if text.count(directive) != 1:
            raise ValueError(f"Missing gate material {name}")
        text = text.replace(directive, header.with_name(name).read_text(encoding="utf-8"))
    text += header.with_name("KoopBeaconFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopPalaceFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopJeongjeonFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopJeongjeonGiwa.h").read_text(encoding="utf-8")
    text += header.with_name("KoopSurveyGranite.h").read_text(encoding="utf-8")
    text += header.with_name("KoopSurveyTimber.h").read_text(encoding="utf-8")
    text += header.with_name("KoopSurveyFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopHallLight.h").read_text(encoding="utf-8")
    text += header.with_name("KoopObservatoryWash.h").read_text(encoding="utf-8")
    text += header.with_name("KoopGateStoneFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopChannelFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopGardenSpray.h").read_text(encoding="utf-8")
    text += header.with_name("KoopPoolFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopGardenBronze.h").read_text(encoding="utf-8")
    text += header.with_name("KoopBoxwood.h").read_text(encoding="utf-8")
    text += header.with_name("KoopLakeFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopGardenFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopYeouidoFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopJamsilLenses.h").read_text(encoding="utf-8")
    text += header.with_name("KoopStarMaterial.h").read_text(encoding="utf-8")
    text += header.with_name("KoopMoonMaterial.h").read_text(encoding="utf-8")
    text += header.with_name("KoopRainbowMaterial.h").read_text(encoding="utf-8")
    text += header.with_name("KoopCloudMaterial.h").read_text(encoding="utf-8")
    text += header.with_name("KoopJamsilFinish.h").read_text(encoding="utf-8")
    text += header.with_name("KoopTowerLightMaterial.h").read_text(encoding="utf-8")
    text += header.with_name("KoopRosterSkin.h").read_text(encoding="utf-8")
    text += header.with_name("KoopSupportMould.h").read_text(encoding="utf-8")
    text += header.with_name("KoopPasserMaterial.h").read_text(encoding="utf-8")
    strings = r'\s*((?:"(?:[^"\\]|\\.)*"\s*)+)'
    def decode(literal):
        return ast.literal_eval("(" + literal + ")")
    blocks = {k: decode(s) for k, s in re.findall(r'const FString (\w+) = TEXT\(' + strings + r'\);', text)}
    blocks.update(lettering_sources(header))
    blocks.update(han_sources(header))
    # Only the two-sided masked rail material receives the lens inputs.
    masks = r'const FString (\w+)\s*=\s*bRailMask\s*\?\s*TEXT\(' + strings + r'\)\s*:\s*TEXT\(""\);'
    blocks.update({k: decode(s) for k, s in re.findall(masks, text)})
    calls = r'Custom\(TEXT\("([^"]+)"\),\s*((?:\w+\s*\+\s*)*)TEXT\(' + strings + r'\),'
    shaders = {k: "".join(blocks[key] for key in re.findall(r'\w+',prefix)) + decode(s) for k, prefix, s in re.findall(calls, text)}
    if not shaders or len(shaders) != text.count("Custom(TEXT(") or not (set(EXTRA) | VERTEX) <= shaders.keys():
        raise ValueError("Unrecognized or duplicate custom expression")
    for name, body in shaders.items():
        args = ({"LaneCode": "float2", "MarkCode": "float2"} if name in VERTEX
                else SHARED | EXTRA.get(name, {}))
        if name.startswith("Weather "):
            args = {k:v for k,v in SHARED.items() if k == "Ribbon" or (k == "RoadTag" and name == "Weather motion")} | EXTRA[name]
        if name in ("Hangang basins", "Channel masonry", "Survey pine", "Survey granite", "Carved relief", "Lake optics", "Lunar disc", "Rainbow dispersion", "Garden waterline", "Gyeonghoeru rain", "Jeongjeon bounce", "Injeongjeon tablet", "Injeongjeon pigments", "Observatory wash", "Jeongjeon pine", "Jeongjeon giwa", "Gate granite", "Yeouido glazing", "Cloud water", "Supporter atlas", "Tower wash", "Jamsil coating", "Jamsil lens", "Lantern optic", "Jamsil room") or name.startswith(("Bronze ", "Boxwood ", "Fountain ", "Star ", "Skyline ", "Windbreak ", "Banpo ", "Bridge ", "Sports ")):
            args = EXTRA[name]
        if name == "Gate timber":
            swatches = re.search(r"GateDyes\[\]=\{([^;]+)\};", text)
            pins = re.findall(r'\{TEXT\("(\w+)"\),(\d+),(\d+)\}', swatches[1]) if swatches else []
            if not pins or any(int(x) >= 1024 or int(y) >= 1024 for key, x, y in pins):
                raise ValueError("Invalid timber palette")
            args.update({key: "float4" for key, _, _ in pins})
        if name.startswith("Passer "):
            args = {"Ribbon":"float2","RoadTag":"float2"} | EXTRA[name]
        maps = sorted(slot for slot in LIBRARY if re.search(r"\b" + slot + r"\b", body))
        if maps:
            args = args | {"LibraryReady":"float"}
        if name == "Sign ink":
            maps.append("Lettering")
        if name == "Passer pose":
            maps.append("WalkLibrary")
        if name == "Sky access":
            maps.append("CanopyData")
        globals_hlsl = "\n".join(f"Texture2D {key}; SamplerState {key}Sampler;" for key in maps)
        params = ", ".join(ty + " " + key for key, ty in args.items())
        inputs = ", ".join(ty + " " + key + f": TEXCOORD{i}" for i, (key, ty) in enumerate(args.items()))
        init, outputs, combine = "", "", ""
        if name == "Tree transmission":
            params += ", inout float LeafSpecular"
            init = "float LeafSpecular=0.; "
            outputs, combine = ", LeafSpecular", " + LeafSpecular"
        if name == "Lane and crossing paint":
            params += ", inout float3 RoadFinish"
            init = "float3 RoadFinish=0.; "
            outputs, combine = ", RoadFinish", " + RoadFinish"
        if name == "Alluvial bank":
            params += ", inout float ShoreFilm, inout float ShoreFoam"
            init = "float ShoreFilm=0., ShoreFoam=0.; "
            outputs, combine = ", ShoreFilm, ShoreFoam", " + ShoreFilm + ShoreFoam"
        if name in ("Sign finish", "Portrait pigment", "Regional finish", "Railway finish", "Facade", "Landmark frontage"):
            if name == "Sign finish":
                globals_hlsl += blocks["SignNoise"]
            method = {"Sign finish":"SignPort", "Portrait pigment":"Pin", "Regional finish":"SiteOutput",
                      "Railway finish":"SiteOutput", "Landmark frontage":"OutputFront",
                      "Facade":"SurfacePort"}[name]
            for key, size in re.findall(r'\b' + method + r'\(TEXT\("(\w+)"\),CMOT_Float([13])\);', text):
                ty = "float3" if size == "3" else "float"
                params += f", inout {ty} {key}"
                init += f"{ty} {key}=0.; "
                outputs += ", " + key
                combine += f" + float4({key},0.f)" if name in PACKED and size == "3" else " + " + key
        if name == "Railway finish":
            globals_hlsl += "\nstruct PixelParams { float4 SvPosition; };\n"
            params += ", PixelParams Parameters"
            inputs += ", float4 pixel : SV_Position"
            init += "PixelParams Parameters; Parameters.SvPosition = pixel; "
            outputs += ", Parameters"
        ret = "float4" if name in VERTEX | PACKED else "float" if name in SCALAR else "float3"
        if name in ("Windbreak atlas", "Jamsil room"):
            ret = "float2"
        output = "SV_Position" if name in VERTEX_STAGE else "SV_Target"
        resources = ("Texture2D GridTex; SamplerState GridTexSampler;" if name == "Pavement sample" else "")
        if name == "Injeongjeon tablet":
            resources = "Texture2D Brush; SamplerState BrushSampler;"
        if name in ("Jeongjeon pine", "Survey pine"):
            resources = "Texture2D Wood; SamplerState WoodSampler;"
        if name in ("Survey granite", "Gate granite", "Garden waterline"):
            resources = "Texture2D Rock; SamplerState RockSampler;"
        if name in ("Gate tiles", "Jeongjeon giwa"):
            resources = "Texture2D Pressed; SamplerState PressedSampler;"
        if name == "Lunar disc":
            resources = "Texture2D Plate; SamplerState PlateSampler;"
        if name == "Cloud water":
            resources = "Texture3D<float4> Cells; SamplerState CellsSampler;"
        if name == "Supporter atlas":
            resources = "Texture2D Sheet; SamplerState SheetSampler;"
        if name in ("Sports motion", "Sports normals", "Sports body", "Sports facing"):
            resources = "Texture2D<float4> BoneMap;"
        arguments = ", ".join(args)
        declarations = ""
        pixel = {"float4":"result", "float3":"float4(result, 1)", "float2":"float4(result, 0, 1)", "float":"float4(result.xxx, 1)"}[ret]
        if name in ("Bridge spread", "Banpo launch"):
            code = "Shift" if name == "Bridge spread" else "Launch"
            pins = re.findall(r'Output\('+code+r',TEXT\("(\w+)"\),CMOT_Float3\);', text)
            if pins != (["vTube", "vColour"] if code == "Shift" else ["Flight"]):
                raise ValueError("Missing Han motion outputs")
            for key in pins:
                params += ", out float3 " + key
                arguments += ", " + key
                declarations += "float3 " + key + ";\n    "
            pixel = "float4(result + " + " + ".join(pins) + ", 1)"
        if name in ("Lobby sample", "Street lettering"):
            resources = "Texture2D Sheet; SamplerState SheetSampler;"
        if name == "Plaza aluminium":
            resources = ("Texture2D Day; SamplerState DaySampler;\n"
                         "Texture2D Behind; SamplerState BehindSampler;")
        if name == "Ballpark turf":
            resources = ("Texture2D Pile; SamplerState PileSampler;\n"
                         "Texture2D Earth; SamplerState EarthSampler;")
        if name in ("Hangang basins", "Survey pine", "Survey granite", "Lake optics", "Street lettering", "Plaza aluminium", "Han deck", "Han steel", "Han water",
                    "Ballpark turf", "Gate lettering", "Gate tiles", "Gate timber", "Jeongjeon pine", "Jeongjeon giwa", "Gate granite", "Injeongjeon tablet", "Injeongjeon pigments", "Observatory wash", "Jamsil coating", "Jamsil lens", "Lantern optic", "Yeouido glazing"):
            code = {"Hangang basins":"Basin", "Survey pine":"LacquerGrain", "Survey granite":"Granules", "Lake optics": "Pool", "Street lettering": "Ink", "Plaza aluminium": "Alloy", "Han water": "Tide",
                    "Ballpark turf":"Infield", "Gate lettering":"Leaf",
                    "Gate tiles":"Clay", "Gate timber":"Lacquer", "Jeongjeon pine":"Pine", "Jeongjeon giwa":"Kiln", "Gate granite":"Block", "Injeongjeon tablet":"Tablet", "Injeongjeon pigments":"Palace", "Observatory wash":"Wash", "Jamsil coating":"Glazing", "Jamsil lens":"Optic",
                    "Lantern optic":"Barrel", "Yeouido glazing":"Gold"}.get(name, "Crossing")
            pins = re.findall(r'Output\('+code+r',TEXT\("(\w+)"\),CMOT_Float([13])\);', text)
            if len(pins) != {"LacquerGrain":2, "Granules":2, "Clay":3, "Lacquer":4, "Pine":5, "Kiln":5, "Block":4, "Tablet":3, "Palace":1, "Wash":1, "Leaf":4, "Glazing":4, "Optic":3, "Barrel":3, "Gold":3}.get(code, 5):
                raise ValueError("Missing outputs for " + name)
            for key, channels in pins:
                field = ("float" if channels == "1" else "float3") + " " + key
                params += ", out " + field
                arguments += ", " + key
                declarations += field + ";\n    "
            pixel = ("float4(result + DeckNormal + DeckEmissive, DeckMetalness + DeckRough + DeckSpecular)" if code == "Basin" else
                     "float4(result + LakeNormal + LakeScatter + LakeLoss, LakeOpacity + LakeRough)" if code == "Pool" else
                     "float4(result + GrainNormal, GrainFinish)" if code == "LacquerGrain" else
                     "float4(result + ChiselSlope, ChiselRough)" if code == "Granules" else
                     "float4(result + GoldLight, GoldMetal + GoldRough)" if code == "Gold" else
                     "float4(result + InkNormal + InkGlow, InkMask + InkRough + InkMetal)" if code == "Ink" else
                     "float4(result + LeafNormal, LeafRough + LeafAO + LeafMetal)" if code == "Leaf" else
                     "float4(result + BoardLight, BoardRough + BoardMetal)" if code == "Tablet" else
                     "float4(result + PalaceLight, 1.f)" if code == "Palace" else
                     "float4(result + Amber, 1.f)" if code == "Wash" else
                     "float4(result + KilnNormal + KilnLight, KilnRough + KilnAO + KilnMetal)" if code == "Kiln" else
                     "float4(result + PineNormal + PineLight, PineRough + PineAO + PineMetal)" if code == "Pine" else
                     "float4(result + BlockNormal + BlockLight, BlockRough + BlockAO)" if code == "Block" else
                     "float4(result + ClayNormal, ClayRough + ClayAO)" if code == "Clay" else
                     "float4(result + LacquerNormal + LacquerGlow, LacquerRough + LacquerAO)" if code == "Lacquer" else
                     "float4(result + DrumLight, DrumRough + DrumMetal)" if code == "Barrel" else
                     "float4(result + CapsuleLight, CapsuleRough + CapsuleMetal)" if code == "Optic" else
                     "float4(result + SheetNormal + SheetLight, SheetRough + SheetMetal)" if code == "Glazing" else
                     "float4(result + GroundNormal + GroundGlow, GroundRough + GroundAO + GroundSpec)" if code == "Infield" else
                     "float4(result + WaveNormal + WaveScatter + WaveLoss, WaveRough + WaveOpacity)" if code == "Tide" else
                     "float4(result + SpanNormal + SpanGlow, SpanAO + SpanRough + SpanMetal)" if code == "Crossing" else
                     "float4(result + FoldNormal + FoldGlow, FoldAO + FoldRough + FoldMetal)")
        source = f"""
#define KOOP_SHOP_PASS 1
#define Texture2DSampleGrad(tex,samp,uv,dx,dy) tex.SampleGrad(samp,uv,dx,dy)
#define Texture2DSampleLevel(tex,samp,uv,lod) tex.SampleLevel(samp,uv,lod)
{globals_hlsl}
{resources}
{ret} Expression({params})
{{
{body}
}}
float4 main({inputs}) : {output}
{{
    {declarations}{init}{ret} result = Expression({arguments}{outputs}){combine};
    return {pixel};
}}
"""
        yield name, source
        if name == "Railway finish":
            yield "Railway shadow", "#define SHADOW_DEPTH_SHADER 1\n" + source


NUMBER = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")


def choice(text):
    """The two results of `test ? first : second` at bracket depth zero."""
    depth = inner = 0
    ask = -1
    for i, c in enumerate(text):
        if c in "([":
            depth += 1
        elif c in ")]":
            depth -= 1
        elif depth == 0 and c == "?":
            inner += ask >= 0
            if ask < 0:
                ask = i
        elif depth == 0 and c == ":" and ask >= 0:
            if not inner:
                return text[ask+1:i], text[i+1:]
            inner -= 1


def results(text, level=0):
    text = text.strip()
    while text.startswith("(") and text.endswith(")"):
        depth = 0
        for i, c in enumerate(text):
            depth += (c == "(") - (c == ")")
            if not depth:
                break
        if i != len(text) - 1:
            break
        text = text[1:-1].strip()
    parts = choice(text)
    if not parts:
        yield text, level
        return
    for part in parts:
        yield from results(part, level + 1)


def wide_choices(body):
    """Nested ?: whose every result is a bare number, such as a ? (b ? 1. : 2.) : 3.

    DXC types such a literal as a 64-bit float. One level is folded back to 32 bits.
    A nested one can reach DXIL as a double, depending on the code around it, and
    Apple's Metal converter aborts on it. The editor then closes while compiling shaders.
    """
    found = []
    for statement in re.split(r"[;{}]", re.sub(r"//[^\n]*", "", body)):
        seen = set()
        for at in (m.start() for m in re.finditer(r"\?", statement)):
            # ?: binds loosest, so the whole choice is what lies between the nearest
            # open bracket, comma or assignment on the left and their match on the right.
            depth = start = 0
            for i in range(at - 1, -1, -1):
                c = statement[i]
                if c in ")]":
                    depth += 1
                elif c in "([" and depth:
                    depth -= 1
                elif not depth and (c in "([," or (c == "=" and statement[i+1] != "=" and statement[i-1:i] not in ("=", "!", "<", ">"))):
                    start = i + 1
                    break
            depth = 0
            end = len(statement)
            for i in range(at + 1, len(statement)):
                c = statement[i]
                if c in "([":
                    depth += 1
                elif c in ")]" and depth:
                    depth -= 1
                elif not depth and c in ")],":
                    end = i
                    break
            if (start, end) in seen:
                continue
            seen.add((start, end))
            leaves = list(results(statement[start:end]))
            if max(level for _, level in leaves) > 1 and all(NUMBER.fullmatch(leaf) for leaf, _ in leaves) \
                    and any(re.search(r"[.eE]", leaf) for leaf, _ in leaves):
                found.append(" ".join(statement[start:end].split()))
    return found


# A component read straight off a derivative, such as ddx(Eye).z.
SLOPE_PART = re.compile(r"\b(?:ddx|ddy|fwidth)\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*\.")


def main():
    shaders = list(expressions())
    for name, source in shaders:
        # The engine defines ddx(x), ddy(x) and fwidth(x) as 0 where a compute pass has no
        # neighbouring pixels, as when Lumen captures a Nanite mesh. Then 0.z does not compile
        # and the whole material is replaced by the default one.
        part = SLOPE_PART.search(re.sub(r"//[^\n]*", "", source))
        if part:
            raise ValueError(name + " reads a component of a derivative. Store it in a variable first: " + part.group(0))
        wide = wide_choices(source)
        if wide:
            raise ValueError(name + " chooses between 64-bit literals. Write them as 1.f: " + wide[0])
    compiler = shutil.which(os.environ.get("DXC", "dxc"))
    if not compiler:
        # A second front end finds most mistakes where DXC is missing, but accepts some HLSL that UE refuses.
        glslang = shutil.which("glslangValidator")
        if not glslang:
            print(f"{len(shaders)} Custom expressions found. Set DXC to also test DXIL and SPIR-V.")
            return
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "node.hlsl"
            for name, source in shaders:
                path.write_text(source)
                stage = "vert" if name in VERTEX_STAGE else "frag"
                result = subprocess.run([glslang, "-D", "-V", "-e", "main", "-S", stage, "-o", str(path) + ".spv", str(path)],
                                        capture_output=True, text=True)
                if result.returncode:
                    raise ValueError(name + " failed: " + result.stdout)
        print(f"glslang: {len(shaders)} Custom expressions compiled. Set DXC for the rules of the engine.")
        return
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        for i, (name, source) in enumerate(shaders):
            path = root / f"node{i}.hlsl"
            profile = 'vs_6_0' if name in VERTEX_STAGE else 'ps_6_0'
            path.write_text(source)
            for suffix, options in [("dxil", []), ("spv", ["-spirv", "-fspv-target-env=vulkan1.2"])]:
                output = path.with_suffix("." + suffix)
                result = subprocess.run([compiler, "-HV", "2021", "-Ges", "-WX", "-T", profile, "-E", "main",
                                         *options, "-Fo", str(output), str(path)], capture_output=True, text=True)
                if result.returncode or not output.is_file() or not output.stat().st_size:
                    raise ValueError(name + " " + suffix + " failed: " + result.stderr)
    print(f"DXC: {len(shaders)} Custom expressions compiled for DXIL and SPIR-V")


if __name__ == "__main__":
    main()
