using UnrealBuildTool;

public class KOOPWorldTarget : TargetRules
{
    public KOOPWorldTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("KOOPWorld");
    }
}
