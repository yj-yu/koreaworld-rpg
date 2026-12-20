using UnrealBuildTool;

public class KOOPWorldEditor : ModuleRules
{
    public KOOPWorldEditor(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PrivateDependencyModuleNames.AddRange(new[] {
            "KOOPWorld", "Core", "CoreUObject", "Engine", "Json", "UnrealEd", "AssetRegistry",
            "MeshDescription", "StaticMeshDescription", "RenderCore", "RHI"
        });
    }
}
