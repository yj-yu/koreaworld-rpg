using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using UnrealBuildTool;

public class KOOPWorld : ModuleRules
{
    public KOOPWorld(ReadOnlyTargetRules Target) : base(Target)
    {
        // Revision key for live graphs and the static meshes that bind them.
        // A checkout on Windows and a bake on Mac can share the revision.
        string Graph = Path.GetFullPath(Path.Combine(ModuleDirectory, "..", "KOOPWorldEditor", "KoopMaterials.h"));
        string Passers = Path.GetFullPath(Path.Combine(ModuleDirectory, "..", "KOOPWorldEditor", "KoopPasserMaterial.h"));
        ExternalDependencies.Add(Graph);
        ExternalDependencies.Add(Passers);
        byte[] Text = Encoding.UTF8.GetBytes((File.ReadAllText(Graph) + "\n" + File.ReadAllText(Passers)).Replace("\r\n", "\n"));
        string Digest = Convert.ToHexString(SHA256.HashData(Text));
        PublicDefinitions.Add("KOOP_SURFACE_KEY=0x" + Digest.Substring(0, 16) + "ULL");

        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "InputCore", "Json" });
        PrivateDependencyModuleNames.AddRange(new[] { "Slate", "SlateCore", "ApplicationCore", "ProceduralMeshComponent", "RHI" });
    }
}
