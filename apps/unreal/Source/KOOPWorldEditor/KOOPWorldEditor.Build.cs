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
        // Track the original web shaders in UBT. Emit literals under Intermediate,
        // so an editor opened directly and a commandlet see the same source.
        string[] inputs = KoopSignSource.Inputs(ModuleDirectory);
        foreach (string input in inputs) ExternalDependencies.Add(input);
        string[] han = KoopHanSource.Inputs(ModuleDirectory);
        foreach (string input in han) ExternalDependencies.Add(input);
        string dir = Path.GetFullPath(Path.Combine(ModuleDirectory, "..", "..", "Intermediate", "KOOP", "Ink"));
        Directory.CreateDirectory(dir);
        string path = Path.Combine(dir, "KoopStreetInk.inl");
        string header = KoopSignSource.Header(inputs) + KoopHanSource.Header(han);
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

    public static string Literal(string name, string text)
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

// Shader families in this list come only from the checkout or its source
// archive. Do not run the JS modules in the build rules or read from World.
internal static class KoopHanSource
{
    public static string[] Inputs(string module)
    {
        string project = Path.GetFullPath(Path.Combine(module, "..", ".."));
        bool zip = File.Exists(Path.Combine(project, "Inputs", "Unreal", "World.json"));
        string snapshot = Path.Combine(project, "BuildTools", "StreetShaders");
        string root = Path.GetFullPath(Path.Combine(project, "..", ".."));
        string shaders = zip ? snapshot : Path.Combine(root, "data", "shaders", "streamer-shaders");
        string app = zip ? snapshot : Path.Combine(root, "public", "app-ext");
        return new[] {
            Path.Combine(shaders, "hanWater.concrete.0.glsl"), Path.Combine(shaders, "hanWater.concrete.1.glsl"),
            Path.Combine(shaders, "hanWater.concrete.2.glsl"), Path.Combine(shaders, "hanWater.concrete.3.glsl"),
            Path.Combine(app, "han-river.js"), Path.Combine(app, "mapo-bridge.js"),
            Path.Combine(shaders, "hanWater.f.glsl"),
            Path.Combine(shaders, "hanWater.beam.0.glsl"), Path.Combine(shaders, "hanWater.beam.1.glsl")
        };
    }

    static string Roadway(string river, string mapo)
    {
        // Match the one template literal, including the four substitutions
        // used by the actual cycle track and lane survey. Reject a new form.
        string body = Regex.Match(river, @"\bconst\s+ROADWAY\s*=\s*`([^`]*)`").Groups[1].Value;
        foreach (var key in new[] { "mapoLanes.first", "mapoLanes.step", "mapoLanes.count", "mapoPath.half" })
        {
            string[] path = key.Split('.');
            string value = Regex.Match(mapo, @"\b" + path[0] + @"\s*=\s*\{[^}]*?\b" + path[1] +
                @":\s*(\d+(?:\.\d+)?)(?=\s*[,}])").Groups[1].Value;
            if (value.Length == 0) throw new BuildException("Check the shared Mapo cross section " + key);
            body = body.Replace("${" + key + "}", value);
        }
        if (!body.Contains("vCast.z") || body.Contains("${"))
            throw new BuildException("Check the Han roadway shader template");
        return body;
    }

    static string Adapt(string text, bool body)
    {
        foreach (var pair in new (string, string)[] {
            ("vec2(1)", "float2(1,1)"),
            ("vec2(.001)", "float2(.001,.001)"),
            ("vec3(1.)", "float3(1.,1.,1.)"),
            ("vec2", "float2"),
            ("vec3", "float3"),
            ("mix(", "lerp("),
            ("fract(", "frac("),
        }) text = text.Replace(pair.Item1, pair.Item2);
        if (body) text = Regex.Replace(text, @"\b(cast(?:Hash|Noise|Line))\(", "Cast.$1(");
        return Regex.Replace(text, @"(?<![\w.])((?:[0-9]*\.[0-9]+|[0-9]+\.)(?:e-?[0-9]+)?)(?![\w.])", "$1f");
    }

    // Use the same analytic lattice fallback as browser play. Sampling the
    // screen, reflected light and integration through the water belong to
    // UE's Single Layer Water pass. Only extract the common wave and bed.
    static string Slice(string shader, string pattern)
    {
        var found = Regex.Match(shader, pattern, RegexOptions.Singleline);
        if (!found.Success || found.Groups[1].Length == 0)
            throw new BuildException("Check the shared Han water shader " + pattern);
        return found.Groups[1].Value;
    }

    static string Tide(string shader)
    {
        string noise = Slice(shader, @"(vec2 rainSlope\(.*?vec2 windRipples\(.*?\n\})") + "\n" +
            Slice(shader, @"(vec4 corners\(.*?\n\})") + "\n" + Slice(shader, @"(vec3 vn\(.*?\n\})");
        noise = Regex.Replace(noise, @"(?s)#ifdef RIVER_LATTICE.*?#else(.*?)#endif", "$1");
        string slope = Slice(shader, @"void main\(\)\{\s*(float t=uF.x,dm=.*?vec3 N=normalize\(vec3\(g.x.*?;)");
        string width = Slice(shader, @"float waterGlint\([^{]+\{\s*(float a2=.*?;)");
        string bed = Slice(shader, @"(vec3 body=mix\(uC\[0\].*?float bank=.*?\n    \})");
        string loss = Slice(shader, @"vec3 transmission=exp\(-([^\*]+)\*depth");
        // The browser's waveHan applies uWave to x and z only.
        var body = slope + "\n" + width + "\n" + bed + "\nWaveLoss=" + loss + ";\n";
        foreach (var pair in new (string, string)[] {
            ("g.x*.16,1.,g.y*.16", "g.x*.16*uWave,1.,g.y*.16*uWave"),
            ("mat2 R=mat2(.8,-.6,.6,.8),M=mat2(1.);", "float2x2 R=float2x2(.8,.6,-.6,.8),M=float2x2(1.,0.,0.,1.);"),
            ("n.yz*M", "mul(n.yz,M)"),
            ("R*q", "mul(R,q)"),
            ("M=R*M", "M=mul(R,M)"),
            ("vn(R*vW.xz", "mul(vn(mul(R,vW.xz)"),
            (").yz*R;", ").yz,R);"),
            (",ea=S(-79.,-64.,min(vU,1.-vU)*length(vBank.xy)),wb=1.-ea", ""),
            ("uF.x", "SecondsInScene"),
            ("uF.z", "NightAmount"),
            ("uRiverLight.y", "Drops"),
            ("uC[0]", "Deep"),
            ("uC[1]", "BodyColour"),
            ("cameraPosition-vW", "ToEye"),
            ("vW.xz", "RoadTag"),
            ("vU", "Ribbon.x"),
            ("rainSlope(", "Waves.rainSlope("),
            ("windRipples(", "Waves.windRipples("),
            ("vn(", "Waves.vn("),
        }) body = body.Replace(pair.Item1, pair.Item2);
        if (!body.Contains("uWave") || !body.Contains("mul(R,") || !body.Contains("Drops"))
            throw new BuildException("Check the Han wind and rain signature");
        return KoopSignSource.Literal("HanWaves", TideTypes(noise)) +
            KoopSignSource.Literal("HanCurrent", TideTypes(body));
    }

    static string TideTypes(string body)
    {
        foreach (var pair in new (string, string)[] {
            ("mod(", "repeatAt("),
            ("vec3(.75)", "float3(.75,.75,.75)"),
            ("vec3(.72)", "float3(.72,.72,.72)"),
            ("vec3(3.)", "float3(3.,3.,3.)"),
            ("vec2(silt)", "float2(silt,silt)"),
            // Keep the intrinsic separate from Adapt's fract( replacement.
            ("refract(", "refract ("),
            ("vec4", "float4"),
            ("dFdx(", "ddx("),
            ("dFdy(", "ddy("),
            ("C(", "saturate("),
            ("S(", "smoothstep("),
        }) body = body.Replace(pair.Item1, pair.Item2);
        return Adapt(body, false);
    }

    // A screen-facing strip and a ballistic sheet leave the browser
    // builder collapsed. Their source programs supply the motion, falloff
    // and colour. Hand the remaining clip transform and blending to UE.
    static string DisplayTypes(string body)
    {
        foreach (var pair in new (string, string)[] {
            ("vec2(.0001)", "float2(.0001,.0001)"),
            ("vec4", "float4"),
            ("inversesqrt(", "rsqrt("),
            ("mod(", "wrapTime("),
            ("uF.z", "NightAmount"),
            ("vec2 point=", "vec2 spotXY="),
            ("dot(point,point)", "dot(spotXY,spotXY)"),
            ("gl_FragColor=", "return "),
            ("return;", ""),
            ("discard;", "return float4(0,0,0,0);"),
            ("vY-uW", "Metric.x+Flight.z"),
            ("uN)", "NightAmount)"),
            ("uN*", "NightAmount*"),
            ("uA*", "Coverage*"),
        }) body = body.Replace(pair.Item1, pair.Item2);
        return Adapt(body, false);
    }

    static string Shows(string river, string vert, string frag)
    {
        string jet = Slice(river, @"\bconst jetMat\s*=.*?vertexShader:\s*\x60([^\x60]+)\x60,");
        string foam = Slice(river, @"\bconst jetMat\s*=.*?fragmentShader:\s*\x60([^\x60]+)\x60,");
        string shift = Slice(vert, @"void main\(\)\{\s*(.*?)(?=\s*gl_Position=)");
        string lamp = Slice(frag, @"void main\(\)\{\s*(.*)\}\s*$");
        string dance = Slice(jet, @"(float dance\(.*?)\s*void main");
        string launch = Slice(jet, @"void main\(\)\{(.*?)(?=\s*v=vec3)");
        string random = Slice(foam, @"(float h\(.*?)\s*void main");
        string spray = Slice(foam, @"void main\(\)\{\s*(.*)\}\s*$");
        foreach (var pair in new (string, string)[] {
            ("(modelViewMatrix*vec4(position,1.)).xyz", "float3(Eye.y,Eye.z,-Eye.x)*.01"),
            ("line=mat3(modelViewMatrix)*axis, side=cross(q,line)", "side=cross(q,axis)"),
            ("q+=", "q="),
            ("vColour=color", "vColour=Tint"),
        }) shift = shift.Replace(pair.Item1, pair.Item2);
        launch = launch.Replace("vec3 p=position;", "vec3 p=vec3(0.,0.,0.);").Replace("dance(", "Show.dance(");
        spray = Regex.Replace(spray, @"\b(n|mod)\(", "Mist.$1(");
        if (shift.Contains("modelViewMatrix") || launch.Contains("position"))
            throw new BuildException("Check the river coordinate transforms");
        return KoopSignSource.Literal("HanStrip", DisplayTypes(shift)) +
            KoopSignSource.Literal("HanLamp", DisplayTypes(lamp)) +
            KoopSignSource.Literal("HanDance", DisplayTypes(dance)) +
            KoopSignSource.Literal("HanLaunch", DisplayTypes(launch)) +
            KoopSignSource.Literal("HanDroplets", DisplayTypes(random)) +
            KoopSignSource.Literal("HanSpray", DisplayTypes(spray));
    }

    public static string Header(string[] inputs)
    {
        string[] raw = Array.ConvertAll(inputs, p => File.ReadAllText(p).Replace("\r\n", "\n"));
        string key = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(string.Join("\n", raw))));
        // scripts/shaders.mjs removes one terminal LF and joins wrapped lines.
        for (int i = 0; i < raw.Length; ++i)
        {
            if (!inputs[i].EndsWith(".glsl", StringComparison.Ordinal)) continue;
            if (raw[i].EndsWith("\n", StringComparison.Ordinal)) raw[i] = raw[i].Substring(0, raw[i].Length-1);
            raw[i] = raw[i].Replace("\\\n", "");
        }
        string methods = raw[0].Substring(raw[0].IndexOf("float castHash", StringComparison.Ordinal));
        string deck = raw[1] + Roadway(raw[4], raw[5]) + raw[2];
        string frame = "float castRough=.5;" + raw[3] + raw[2];
        return "namespace KoopMaterials\n{\n" +
            "inline constexpr const TCHAR* HanRevision = TEXT(\"" + key.Substring(0, 16).ToLowerInvariant() + "\");\n" +
            KoopSignSource.Literal("HanFunctions", Adapt(methods, false)) +
            KoopSignSource.Literal("HanDeck", Adapt(deck, true)) +
            KoopSignSource.Literal("HanSteel", Adapt(frame, true)) + Tide(raw[6]) +
            Shows(raw[4],raw[7],raw[8]) + "}\n";
    }
}
