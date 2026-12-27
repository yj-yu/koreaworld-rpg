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
PACKED = {"Facade", "Facade normal", "Rain film"}  # float4 outputs of the pixel stage
FACADE = {"Eye": "float3", "ClassCode": "float"}
EXTRA = {
    "Weather motion": {name: "float3" for name in ("NearPhase","FarPhase","Breeze","ViewRay","ViewRise","Fall")},
    "Weather opacity": {"Fall":"float3","Visibility":"float"},
    "Portrait polish": {"SourceFinish": "float"},
    "Facade": FACADE | {"SunRay": "float3"}, "Facade normal": FACADE | {"WallNormal": "float3"},
    "Evening windows": FACADE | {name: "float" for name in ("HomeBase","HomeSpread","OfficeRate","RetailRate")},
    "Rain film": {"RainRate":"float", "SurfaceNormal":"float3", "HighDetail":"float"},
    "Street light pools": {"HighDetail":"float"},
    "Moving ripple normal": {f"Hit{i}": "float3" for i in range(6)} | {"RainRate":"float"},
    "Lane and crossing paint": {name: "float4" for name in ("Stroke", "Control", "Breaks", "Survey")},
    "Lens": {"LensR": "float", "LensG": "float", "LensB": "float", "VertexLight": "float"},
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
SCALAR = {"District roughness", "District metal", "Weather opacity", "Roughness", "Metalness", "Occlusion", "Wet gravel", "Water roughness",
          "Portrait polish", "Portrait reflection", "Portrait jewellery", "Station roughness", "Station metal",
          "Passenger contact"}


def expressions(header=HEADER):
    text = header.read_text(encoding="utf-8")
    strings = r'\s*((?:"(?:[^"\\]|\\.)*"\s*)+)'
    def decode(literal):
        return ast.literal_eval("(" + literal + ")")
    blocks = {k: decode(s) for k, s in re.findall(r'const FString (\w+) = TEXT\(' + strings + r'\);', text)}
    calls = r'Custom\(TEXT\("([^"]+)"\),\s*((?:\w+\s*\+\s*)*)TEXT\(' + strings + r'\),'
    shaders = {k: "".join(blocks[key] for key in re.findall(r'\w+',prefix)) + decode(s) for k, prefix, s in re.findall(calls, text)}
    if not shaders or len(shaders) != text.count("Custom(TEXT(") or not (set(EXTRA) | VERTEX) <= shaders.keys():
        raise ValueError("Unrecognized or duplicate custom expression")
    for name, body in shaders.items():
        args = ({"LaneCode": "float2", "MarkCode": "float2"} if name in VERTEX
                else SHARED | EXTRA.get(name, {}))
        if name.startswith("Weather "):
            args = {k:v for k,v in SHARED.items() if k == "Ribbon" or (k == "RoadTag" and name == "Weather motion")} | EXTRA[name]
        params = ", ".join(ty + " " + key for key, ty in args.items())
        inputs = ", ".join(ty + " " + key + f": TEXCOORD{i}" for i, (key, ty) in enumerate(args.items()))
        ret = "float4" if name in VERTEX | PACKED else "float" if name in SCALAR else "float3"
        output = "SV_Position" if name == "Weather motion" or name in VERTEX else "SV_Target"
        yield name, f"""
{ret} Expression({params})
{{
{body}
}}
float4 main({inputs}) : {output}
{{
    {ret} result = Expression({', '.join(args)});
    return {"result" if name in VERTEX | PACKED else "float4(result.xxx, 1)" if name in SCALAR else "float4(result, 1)"};
}}
"""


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
                stage = "vert" if name in VERTEX or name == "Weather motion" else "frag"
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
            profile = 'vs_6_0' if name in VERTEX or name == 'Weather motion' else 'ps_6_0'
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
