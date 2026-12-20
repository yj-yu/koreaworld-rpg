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
}
EXTRA = {
    "Moving ripple normal": {f"Hit{i}": "float3" for i in range(6)},
    "Lens": {"LensR": "float", "LensG": "float", "LensB": "float"},
    "Albedo": {"ColourMap": "float3"},
    "Tangent relief": {"NMap": "float3", "NormalScale": "float"},
    "Roughness": {"RM": "float3", "Factor": "float"},
    "Metalness": {"RM": "float3", "Factor": "float"},
    "Occlusion": {"OcclusionMap": "float3", "Amount": "float"},
    "Emission": {"LensRGB": "float3", "GlowMap": "float3"},
}
SCALAR = {"Roughness", "Metalness", "Occlusion", "Wet gravel", "Water roughness"}


def expressions(header=HEADER):
    text = header.read_text(encoding="utf-8")
    strings = r'\s*((?:"(?:[^"\\]|\\.)*"\s*)+)'
    def decode(literal):
        return ast.literal_eval("(" + literal + ")")
    blocks = {k: decode(s) for k, s in re.findall(r'const FString (\w+) = TEXT\(' + strings + r'\);', text)}
    calls = r'Custom\(TEXT\("([^"]+)"\),\s*(?:(\w+)\s*\+\s*)?TEXT\(' + strings + r'\),'
    shaders = {k: (blocks[prefix] if prefix else "") + decode(s) for k, prefix, s in re.findall(calls, text)}
    if not shaders or len(shaders) != text.count("Custom(TEXT(") or not set(EXTRA) <= shaders.keys():
        raise ValueError("Unrecognized or duplicate custom expression")
    for name, body in shaders.items():
        args = SHARED | EXTRA.get(name, {})
        params = ", ".join(ty + " " + key for key, ty in args.items())
        inputs = ", ".join(ty + " " + key + f": TEXCOORD{i}" for i, (key, ty) in enumerate(args.items()))
        ret = "float" if name in SCALAR else "float3"
        yield name, f"""
{ret} Expression({params})
{{
{body}
}}
float4 main({inputs}) : SV_Target
{{
    float3 result = Expression({', '.join(args)});
    return float4(result, 1);
}}
"""


def main():
    shaders = list(expressions())
    compiler = shutil.which(os.environ.get("DXC", "dxc"))
    if not compiler:
        print(f"{len(shaders)} Custom expressions found. Set DXC to also test DXIL and SPIR-V.")
        return
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        for i, (name, source) in enumerate(shaders):
            path = root / f"node{i}.hlsl"
            path.write_text(source)
            for suffix, options in [("dxil", []), ("spv", ["-spirv", "-fspv-target-env=vulkan1.2"])]:
                output = path.with_suffix("." + suffix)
                result = subprocess.run([compiler, "-HV", "2021", "-Ges", "-WX", "-T", "ps_6_0", "-E", "main",
                                         *options, "-Fo", str(output), str(path)], capture_output=True, text=True)
                if result.returncode or not output.is_file() or not output.stat().st_size:
                    raise ValueError(name + " " + suffix + " failed: " + result.stderr)
    print(f"DXC: {len(shaders)} Custom expressions compiled for DXIL and SPIR-V")


if __name__ == "__main__":
    main()
