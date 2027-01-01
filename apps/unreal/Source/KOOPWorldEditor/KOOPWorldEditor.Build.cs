using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using UnrealBuildTool;

public class KOOPWorldEditor : ModuleRules
{
    public KOOPWorldEditor(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        // Track the three web shaders in UBT. Emit literals under Intermediate,
        // so an editor opened directly and a commandlet see the same source.
        string[] inputs = KoopSignSource.Inputs(ModuleDirectory);
        foreach (string input in inputs) ExternalDependencies.Add(input);
        string dir = Path.GetFullPath(Path.Combine(ModuleDirectory, "..", "..", "Intermediate", "KOOP", "Ink"));
        Directory.CreateDirectory(dir);
        string path = Path.Combine(dir, "KoopStreetInk.inl");
        string header = KoopSignSource.Header(inputs);
        if (!File.Exists(path) || File.ReadAllText(path) != header)
        {
            string temp = path + "." + Guid.NewGuid().ToString("N");
            File.WriteAllText(temp, header, new UTF8Encoding(false));
            File.Move(temp, path, true);
        }
        PrivateIncludePaths.Add(dir);
        PrivateDependencyModuleNames.AddRange(new[] {
            "KOOPWorld", "Core", "CoreUObject", "Engine", "Json", "UnrealEd", "AssetRegistry",
            "MeshDescription", "StaticMeshDescription", "RenderCore", "RHI"
        });
    }
}

// Compile the original shop-sign finish into the editor. The input paths
// are fixed here. No shader text, paths or shader commands come from art packs.
internal static class KoopSignSource
{
    public static string[] Inputs(string module)
    {
        string project = Path.GetFullPath(Path.Combine(module, "..", ".."));
        // The standalone source ZIP contains this exact snapshot beside
        // its build tools. The checkout always follows the web originals.
        string folder = File.Exists(Path.Combine(project, "Inputs", "Unreal", "World.json"))
            ? Path.Combine(project, "BuildTools", "StreetShaders")
            : Path.GetFullPath(Path.Combine(project, "..", "..", "data", "shaders", "streamer-shaders"));
        return new[] { Path.Combine(folder, "lettering.0.glsl"), Path.Combine(folder, "lettering.1.glsl"),
            Path.Combine(folder, "lettering.2.glsl") };
    }

    static string Adapt(string text, bool body)
    {
        // ROIs in the PC texture are white RGB with linear coverage in A.
        // Coordinate axes change handedness from the street to UE.
        foreach (var pair in new (string, string)[] {
            ("dFdx(panel)", "alongX"),
            ("dFdy(panel)", "alongY"),
            ("dFdx(vViewPosition)", "vx"),
            ("dFdy(vViewPosition)", "vy"),
            ("dFdx(vMapUv)", "deltaX"),
            ("dFdy(vMapUv)", "deltaY"),
            ("normalize(vViewPosition)", "(vViewPosition*rsqrt(max(dot(vViewPosition,vViewPosition),1.e-12f)))"),
            ("vec2(textureSize(map,0))", "float2(4096.f,MaskHeight)"),
            ("textureGrad(map,", "Sheet.SampleGrad(SheetSampler,"),
            ("textureLod(map,", "Sheet.SampleLevel(SheetSampler,"),
            ("vec3 up=viewMatrix[1].xyz", "float3 up=float3(0.f,0.f,1.f)"),
            ("cross(up,normal)", "cross(normal,up)"),
            ("vec2(0.)", "float2(0.f,0.f)"),
            ("vec2(3.)", "float2(3.f,3.f)"),
            ("vec2(r)", "float2(r,r)"),
            ("vec3(1.)", "float3(1.f,1.f,1.f)"),
            ("vec3(tone)", "float3(tone,tone,tone)"),
            ("vec2", "float2"),
            ("vec3", "float3"),
            ("mix(", "lerp("),
            ("fract(", "frac("),
            ("dFdx(", "ddx("),
            ("dFdy(", "ddy("),
        }) text = text.Replace(pair.Item1, pair.Item2);
        if (body) text = text.Replace("inkNoise(", "Ink.inkNoise(").Replace("inkHash(", "Ink.inkHash(");
        // Keep Metal and DXC on 32-bit literals in conditional expressions.
        return Regex.Replace(text, @"(?<![\w.])((?:[0-9]*\.[0-9]+|[0-9]+\.)(?:e-?[0-9]+)?)(?![\w.])", "$1f");
    }

    static string Literal(string name, string text)
    {
        var value = new StringBuilder("inline constexpr const TCHAR* " + name + " = TEXT(\n");
        foreach (var line in text.Split('\n'))
            value.Append("    \"").Append(line.Replace("\\", "\\\\").Replace("\"", "\\\"")).Append("\\n\"\n");
        return value.Append(");\n").ToString();
    }

    public static string Header(string[] inputs)
    {
        string[] text = Array.ConvertAll(inputs, p => File.ReadAllText(p).Replace("\r\n", "\n"));
        string key = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(string.Join("\n", text))));
        return "#pragma once\nnamespace KoopMaterials\n{\n" +
            "inline constexpr const TCHAR* InkRevision = TEXT(\"" + key.Substring(0, 16).ToLowerInvariant() + "\");\n" +
            Literal("ShopFunctions", Adapt(text[0], false)) +
            Literal("ShopLayer", Adapt(text[1] + "\n" + text[2], true)) + "}\n";
    }
}
