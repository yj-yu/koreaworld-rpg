using UnrealBuildTool;

public class KOOPWorldEditorTarget : TargetRules
{
    public KOOPWorldEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("KOOPWorld");
        ExtraModuleNames.Add("KOOPWorldEditor");
    }
}
