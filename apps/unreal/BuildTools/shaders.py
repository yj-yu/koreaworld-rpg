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
VERTEX = {"Road strokes", "Road controls", "Road interruptions", "Road surveys"}
MOTION = {"Bank wind", "Meadow wind", "Weather motion", "Tree wind", "Wire view", "Passer pigment", "Passer pose",
          "Turbine motion", "Turbine normal", "Turf motion", "Turf pigment"}
LIBRARY = {"ScanTint", "ScanRelief", "Turf", "StreetGrain", "StreetPBR",
           "StreetWear", "RoadAge", "ShopRooms", "ExteriorFinish"}
PACKED = {"Sign ink", "Facade", "Rain film", "Coastal relief"}  # float4 outputs of the pixel stage
FACADE = {"Eye": "float3", "ClassCode": "float", "ShopDetail":"float", "PaneDetail":"float", "SashDetail":"float"}
COAST = {"SurfDepth":"float2", "Beach":"float2", "SeaBed":"float3", "SeaAir":"float3",
         "LandCover":"float", "CoverSeason":"float3", "SurfaceNormal":"float3", "GroundEye":"float3"}
TURBINE = {"RotorA":"float3", "RotorB":"float3", "RotorC":"float3", "RotorPhase":"float", "RotorClass":"float"}
EXTRA = {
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
    "Weather motion": {name: "float3" for name in ("NearPhase","FarPhase","Breeze","ViewRay","ViewRise","Fall")},
    "Weather opacity": {"Fall":"float3","Visibility":"float"},
    "Portrait pigment": {"SourceFinish":"float", "Outward":"float3", "ToViewer":"float3"},
    "Facade": FACADE | {"SunRay":"float3", "WallNormal":"float3"} |
              {name:"float" for name in ("HomeBase","HomeSpread","OfficeRate","RetailRate")},
    "Rain film": {"RainRate":"float", "SurfaceNormal":"float3", "HighDetail":"float", "Control":"float4",
                  "RoadFinish":"float3"},
    "Alluvial bank": COAST | {"SeaDeep":"float3", "SeaFade":"float3"},
    "Coastal relief": COAST | {"RainRate":"float"},
    "Street light pools": {"HighDetail":"float"},
    "Moving ripple normal": {f"Hit{i}": "float3" for i in range(6)} | {"RainRate":"float"},
    "Lane and crossing paint": {name: "float4" for name in ("Stroke", "Control", "Breaks", "Survey")},
    "Lens": {"LensR": "float", "LensG": "float", "LensB": "float", "VertexLight": "float", "LensOff": "float"},
    "District stone": {"Paint": "float3"},
    "District lights": {"Windows": "float3", "Levels": "float3", "TrimR": "float", "TrimG": "float", "TrimB": "float"},
    "District roughness": {"Stone": "float", "Trim": "float"},
    "District metal": {"Stone": "float", "Trim": "float"},
    "Albedo": {"ColourMap": "float3"},
    "Tree transmission": {"LeafColour":"float3", "LeafAlpha":"float", "DrySpecular":"float", "LeafSun":"float3"},
    "Tangent relief": {"NMap": "float3", "NormalScale": "float"},
    "Roughness": {"RM": "float3", "Factor": "float"},
    "Metalness": {"RM": "float3", "Factor": "float"},
    "Occlusion": {"OcclusionMap": "float3", "Amount": "float"},
    "Emission": {"LensRGB": "float3", "GlowMap": "float3"},
}
SCALAR = {"Wire opacity", "Arcade sheet", "Bank roughness", "District roughness", "District metal", "Weather opacity", "Roughness", "Metalness", "Occlusion", "Water roughness",
          "Station roughness", "Station metal",
          "Passenger contact", "Sky access"}


def expressions(header=HEADER):
    text = header.read_text(encoding="utf-8")
    text += header.with_name("KoopPasserMaterial.h").read_text(encoding="utf-8")
    strings = r'\s*((?:"(?:[^"\\]|\\.)*"\s*)+)'
    def decode(literal):
        return ast.literal_eval("(" + literal + ")")
    blocks = {k: decode(s) for k, s in re.findall(r'const FString (\w+) = TEXT\(' + strings + r'\);', text)}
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
            method = {"Sign finish":"Output", "Portrait pigment":"Pin", "Regional finish":"SiteOutput",
                      "Railway finish":"SiteOutput", "Landmark frontage":"OutputFront",
                      "Facade":"SurfacePort"}[name]
            for key, size in re.findall(r'\b' + method + r'\(TEXT\("(\w+)"\),CMOT_Float([13])\);', text):
                ty = "float3" if size == "3" else "float"
                params += f", inout {ty} {key}"
                init += f"{ty} {key}=0.; "
                outputs += ", " + key
                combine += f" + float4({key},0.f)" if name in PACKED and size == "3" else " + " + key
        ret = "float4" if name in VERTEX | PACKED else "float" if name in SCALAR else "float3"
        output = "SV_Position" if name in MOTION | VERTEX else "SV_Target"
        if name == "Railway finish":
            globals_hlsl += "\nstruct PixelParams { float4 SvPosition; };\n"
            params += ", PixelParams Parameters"
            inputs += ", float4 pixel : SV_Position"
            init += "PixelParams Parameters; Parameters.SvPosition = pixel; "
            outputs += ", Parameters"
        source = f"""
#define KOOP_SHOP_PASS 1
#define Texture2DSampleGrad(tex,samp,uv,dx,dy) tex.SampleGrad(samp,uv,dx,dy)
#define Texture2DSampleLevel(tex,samp,uv,lod) tex.SampleLevel(samp,uv,lod)
{globals_hlsl}
{ret} Expression({params})
{{
{body}
}}
float4 main({inputs}) : {output}
{{
    {init}{ret} result = Expression({', '.join(args)}{outputs}){combine};
    return {"result" if name in VERTEX | PACKED else "float4(result.xxx, 1)" if name in SCALAR else "float4(result, 1)"};
}}
"""
        yield name, source
        if name == "Railway finish":
            yield "Railway shadow", "#define SHADOW_DEPTH_SHADER 1\n" + source


def main():
    shaders = list(expressions())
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
                stage = "vert" if name in VERTEX | MOTION else "frag"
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
            profile = 'vs_6_0' if name in VERTEX | MOTION else 'ps_6_0'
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
