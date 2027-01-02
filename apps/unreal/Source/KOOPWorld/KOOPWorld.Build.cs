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

        // The cap and its row format change independently of the source
        // buildings and their materials. Keep the previous bake usable.
        string Rows = Path.Combine(ModuleDirectory, "Public", "KoopEaves.h");
        string Cap = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopEaveMould.h");
        ExternalDependencies.Add(Rows);
        ExternalDependencies.Add(Cap);
        byte[] Shape = Encoding.UTF8.GetBytes((File.ReadAllText(Rows) + File.ReadAllText(Cap)).Replace("\r\n", "\n"));
        string Stamp = Convert.ToHexString(SHA256.HashData(Shape));
        PublicDefinitions.Add("KOOP_EAVE_KEY=0x" + Stamp.Substring(0, 16) + "ULL");

        string Field = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopFieldFinish.h");
        ExternalDependencies.Add(Field);
        byte[] Turf = Encoding.UTF8.GetBytes(File.ReadAllText(Field).Replace("\r\n", "\n"));
        PublicDefinitions.Add("KOOP_FIELD_KEY=0x" + Convert.ToHexString(SHA256.HashData(Turf)).Substring(0, 16) + "ULL");

        string Badge = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopClubInk.h");
        ExternalDependencies.Add(Badge);
        byte[] Ink = Encoding.UTF8.GetBytes(File.ReadAllText(Badge).Replace("\r\n", "\n"));
        PublicDefinitions.Add("KOOP_CLUB_KEY=0x" + Convert.ToHexString(SHA256.HashData(Ink)).Substring(0, 16) + "ULL");

        string Roster = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopRosterSkin.h");
        ExternalDependencies.Add(Roster);
        byte[] Jerseys = Encoding.UTF8.GetBytes(File.ReadAllText(Roster).Replace("\r\n", "\n"));
        PublicDefinitions.Add("KOOP_ROSTER_KEY=0x" + Convert.ToHexString(SHA256.HashData(Jerseys)).Substring(0, 16) + "ULL");

        string Tailor = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopSupportMould.h");
        ExternalDependencies.Add(Tailor);
        byte[] Coat = Encoding.UTF8.GetBytes(File.ReadAllText(Tailor).Replace("\r\n", "\n"));
        PublicDefinitions.Add("KOOP_STAND_KEY=0x" + Convert.ToHexString(SHA256.HashData(Coat)).Substring(0, 16) + "ULL");

        string Paper = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopLanternMould.h");
        string Plan = Path.Combine(ModuleDirectory, "Public", "KoopLanternPlan.h");
        string Canopy = Path.Combine(ModuleDirectory, "Public", "KoopCanopy.h");
        ExternalDependencies.Add(Paper);
        ExternalDependencies.Add(Plan);
        ExternalDependencies.Add(Canopy);
        byte[] Pattern = Encoding.UTF8.GetBytes((File.ReadAllText(Paper) + File.ReadAllText(Plan) +
            File.ReadAllText(Canopy)).Replace("\r\n", "\n"));
        string Print = Convert.ToHexString(SHA256.HashData(Pattern));
        PublicDefinitions.Add("KOOP_PAPER_KEY=0x" + Print.Substring(0, 16) + "ULL");

        string Turning = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopYardMould.h");
        ExternalDependencies.Add(Turning);
        byte[] Profiles = Encoding.UTF8.GetBytes((File.ReadAllText(Turning) + File.ReadAllText(Paper)).Replace("\r\n", "\n"));
        string Shapes = Convert.ToHexString(SHA256.HashData(Profiles));
        PublicDefinitions.Add("KOOP_TURNING_KEY=0x" + Shapes.Substring(0, 16) + "ULL");

        string Fold = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopPlazaFold.h");
        ExternalDependencies.Add(Fold);
        byte[] Skin = Encoding.UTF8.GetBytes(File.ReadAllText(Fold).Replace("\r\n", "\n"));
        string Panel = Convert.ToHexString(SHA256.HashData(Skin));
        PublicDefinitions.Add("KOOP_PLAZA_KEY=0x" + Panel.Substring(0, 16) + "ULL");

        string Gate = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopGateRelief.h");
        ExternalDependencies.Add(Gate);
        byte[] Carving = Encoding.UTF8.GetBytes(File.ReadAllText(Gate).Replace("\r\n", "\n"));
        string Tablet = Convert.ToHexString(SHA256.HashData(Carving));
        string Returns = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopChannelLetters.h");
        ExternalDependencies.Add(Returns);
        string Contours = Tablet + File.ReadAllText(Returns).Replace("\r\n", "\n");
        string LetterKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Contours)));
        PublicDefinitions.Add("KOOP_LETTER_KEY=0x" + LetterKey.Substring(0, 16) + "ULL");
        string Foliage = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopSeasonPaint.h");
        ExternalDependencies.Add(Foliage);
        string Season = File.ReadAllText(Foliage).Replace("\r\n", "\n");
        string SeasonKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Season)));
        PublicDefinitions.Add("KOOP_SEASON_KEY=0x" + SeasonKey.Substring(0, 16) + "ULL");
        string Curtain = Tablet;
        foreach (string Name in new[] {"KoopJamsilCurtain.h", "KoopJamsilFinish.h"})
        {
            string Source = Path.Combine(Path.GetDirectoryName(Graph)!, Name);
            ExternalDependencies.Add(Source);
            Curtain += File.ReadAllText(Source).Replace("\r\n", "\n");
        }
        string CurtainKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Curtain)));
        PublicDefinitions.Add("KOOP_JAMSIL_CURTAIN_KEY=0x" + CurtainKey.Substring(0, 16) + "ULL");
        string ReliefKey(params string[] Names)
        {
            string Frame = Tablet;
            foreach (string Name in Names)
            {
                string Source = Path.Combine(Path.GetDirectoryName(Graph)!, Name);
                ExternalDependencies.Add(Source);
                Frame += File.ReadAllText(Source).Replace("\r\n", "\n");
            }
            return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Frame))).Substring(0, 16);
        }
        // Cloud textures are independent of the city. A change to the
        // extinction shader must not rebake a volume or a world mesh.
        string EditorSource(string Name)
        {
            string FileName = Path.Combine(Path.GetDirectoryName(Graph)!, Name);
            ExternalDependencies.Add(FileName);
            return File.ReadAllText(FileName).Replace("\r\n", "\n");
        }
        string Cells = EditorSource("KoopCloudField.h");
        string Clouds = Cells + EditorSource("KoopCloudMaterial.h");
        string SourceKey(string Code) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Code))).Substring(0, 16);
        PublicDefinitions.Add("KOOP_CLOUD_VOLUME_KEY=0x" + SourceKey(Cells) + "ULL");
        PublicDefinitions.Add("KOOP_CLOUD_MATERIAL_KEY=0x" + SourceKey(Clouds) + "ULL");
        PublicDefinitions.Add("KOOP_LAKE_KEY=0x" + SourceKey(EditorSource("KoopLakeFinish.h")) + "ULL");
        string Rainbow = EditorSource("KoopRainbowMaterial.h");
        PublicDefinitions.Add("KOOP_RAINBOW_KEY=0x" + SourceKey(Rainbow) + "ULL");
        PublicDefinitions.Add("KOOP_MOON_KEY=0x" + SourceKey(EditorSource("KoopMoonMaterial.h")) + "ULL");
        PublicDefinitions.Add("KOOP_STARS_KEY=0x" + SourceKey(EditorSource("KoopStarMaterial.h")) + "ULL");

        string Stations = Path.Combine(ModuleDirectory, "Public", "KoopBeaconSites.h");
        string BeaconKey = ReliefKey("KoopCoastalLods.h", "KoopLatheCells.h", "KoopBeaconDrum.h", "KoopBeaconFinish.h", Stations);
        string GalleryKey = ReliefKey("KoopCoastalLods.h", "KoopLatheCells.h", "KoopGalleryRail.h", Stations);
        PublicDefinitions.Add("KOOP_GALLERY_KEY=0x" + GalleryKey + "ULL");
        PublicDefinitions.Add("KOOP_BEACON_KEY=0x" + BeaconKey + "ULL");
        string YeouidoKey = ReliefKey("KoopYeouidoGlass.h", "KoopYeouidoFinish.h");
        PublicDefinitions.Add("KOOP_YEOUIDO_KEY=0x" + YeouidoKey + "ULL");
        string SteelKey = ReliefKey("KoopJamsilPanels.h", "KoopJamsilSteel.h");
        string LensKey = ReliefKey("KoopJamsilPanels.h", "KoopJamsilLights.h", "KoopJamsilLenses.h");
        PublicDefinitions.Add("KOOP_JAMSIL_STEEL_KEY=0x" + SteelKey + "ULL");
        PublicDefinitions.Add("KOOP_JAMSIL_LENS_KEY=0x" + LensKey + "ULL");
        string Tower = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopNamsan.h");
        ExternalDependencies.Add(Tower);
        string Lattice = Tablet + File.ReadAllText(Tower).Replace("\r\n", "\n");
        foreach (string Light in new[] {Path.Combine(ModuleDirectory, "Public", "KoopTowerLight.h"),
                                        Path.Combine(Path.GetDirectoryName(Graph)!, "KoopTowerLightMaterial.h")})
        {
            ExternalDependencies.Add(Light);
            Lattice += File.ReadAllText(Light).Replace("\r\n", "\n");
        }
        string NamsanKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Lattice)));
        PublicDefinitions.Add("KOOP_NAMSAN_KEY=0x" + NamsanKey.Substring(0, 16) + "ULL");
        // Refresh only the affected gate parts for a change to one
        // material. All three also use the common KOOP_SURFACE_KEY.
        string GatePaint(string Part)
        {
            string FileName = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopGate" + Part + ".inl");
            ExternalDependencies.Add(FileName);
            return File.ReadAllText(FileName).Replace("\r\n", "\n");
        }
        string Sign = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Tablet + GatePaint("Tablet") + EditorSource("KoopTabletLods.h"))));
        PublicDefinitions.Add("KOOP_GATE_KEY=0x" + Sign.Substring(0, 16) + "ULL");

        string Roof = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopGateTiles.h");
        string Timber = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopGateTimber.h");
        string Panels = Path.Combine(Path.GetDirectoryName(Graph)!, "KoopGatePanels.h");
        ExternalDependencies.Add(Roof);
        ExternalDependencies.Add(Timber);
        ExternalDependencies.Add(Panels);
        string GatePanels = Tablet + File.ReadAllText(Panels).Replace("\r\n", "\n");
        string Granite = EditorSource("KoopGranite.h");
        PublicDefinitions.Add("KOOP_GRANITE_KEY=0x" + SourceKey(Granite) + "ULL");
        PublicDefinitions.Add("KOOP_GARDEN_KEY=0x" + SourceKey(Tablet + Granite +
            EditorSource("KoopGateStoneFinish.h") + EditorSource("KoopGardenFinish.h") +
            EditorSource("KoopGardenStone.h")) + "ULL");
        string Survey = EditorSource("KoopSurveyFinish.h");
        PublicDefinitions.Add("KOOP_POOL_KEY=0x" + SourceKey(EditorSource("KoopPoolFinish.h")) + "ULL");
        PublicDefinitions.Add("KOOP_GARDEN_BRONZE_KEY=0x" + SourceKey(EditorSource("KoopGardenBronze.h")) + "ULL");
        PublicDefinitions.Add("KOOP_BOXWOOD_KEY=0x" + SourceKey(EditorSource("KoopBoxwood.h")) + "ULL");
        PublicDefinitions.Add("KOOP_GARDEN_SPRAY_KEY=0x" + SourceKey(EditorSource("KoopGardenSpray.h")) + "ULL");
        PublicDefinitions.Add("KOOP_CHANNEL_KEY=0x" + SourceKey(Granite +
            EditorSource("KoopSurveyGranite.h") + EditorSource("KoopChannelFinish.h")) + "ULL");
        PublicDefinitions.Add("KOOP_SURVEY_KEY=0x" + SourceKey(Survey) + "ULL");
        PublicDefinitions.Add("KOOP_SURVEY_GRANITE_KEY=0x" + SourceKey(Survey + Granite +
            EditorSource("KoopSurveyGranite.h")) + "ULL");
        PublicDefinitions.Add("KOOP_PALACE_KEY=0x" + SourceKey(EditorSource("KoopPalaceFinish.h") +
            EditorSource("KoopPalaceFrame.h")) + "ULL");
        PublicDefinitions.Add("KOOP_PALACE_CARVING_KEY=0x" + SourceKey(Tablet + EditorSource("KoopTabletLods.h") +
            EditorSource("KoopPalaceRelief.h")) + "ULL");
        string Pine = Granite + EditorSource("KoopPine.h");
        PublicDefinitions.Add("KOOP_PINE_KEY=0x" + SourceKey(Pine) + "ULL");
        PublicDefinitions.Add("KOOP_SURVEY_PINE_KEY=0x" + SourceKey(Survey + Pine +
            EditorSource("KoopSurveyGrain.h") + EditorSource("KoopSurveyTimber.h")) + "ULL");
        string Press = EditorSource("KoopTilePress.h");
        string Shrine = Tablet + EditorSource("KoopShrinePieces.h") + EditorSource("KoopShrineFinish.h");
        string Lap = EditorSource("KoopTileLap.h");
        PublicDefinitions.Add("KOOP_SHRINE_ROOF_KEY=0x" + SourceKey(Shrine + Lap + Press +
            EditorSource("KoopJeongjeonGiwa.h") +
            EditorSource("KoopJeongjeonRoof.h") + EditorSource("KoopJeongjeonEaves.inl")) + "ULL");
        PublicDefinitions.Add("KOOP_JEONGJEON_KEY=0x" + SourceKey(Pine + Shrine + EditorSource("KoopJeongjeon.h") +
            EditorSource("KoopJeongjeonDoors.inl") + EditorSource("KoopJeongjeonBlinds.inl") +
            EditorSource("KoopJeongjeonFinish.h")) + "ULL");
        PublicDefinitions.Add("KOOP_SHRINE_LIGHT_KEY=0x" + SourceKey(EditorSource("KoopHallLight.h")) + "ULL");
        string Masonry = GatePanels + Granite + EditorSource("KoopGateStoneFinish.h");
        PublicDefinitions.Add("KOOP_BAKSEOK_KEY=0x" + SourceKey(Tablet + Granite +
            EditorSource("KoopGateStoneFinish.h") + EditorSource("KoopGraniteWear.h") +
            EditorSource("KoopShrinePieces.h") + EditorSource("KoopBakseokFit.h") +
            EditorSource("KoopBakseok.h")) + "ULL");
        string Observatory = Masonry + EditorSource("KoopGraniteWear.h") +
            EditorSource("KoopDressedStone.h") +
            EditorSource("KoopObservatory.h") + EditorSource("KoopObservatoryWash.h");
        PublicDefinitions.Add("KOOP_OBSERVATORY_KEY=0x" + SourceKey(Observatory) + "ULL");
        string Stone = Masonry + EditorSource("KoopGateCourses.h") + EditorSource("KoopGateStone.h");
        PublicDefinitions.Add("KOOP_GATE_STONE_KEY=0x" + SourceKey(Stone) + "ULL");
        PublicDefinitions.Add("KOOP_TILE_PRESS_KEY=0x" + SourceKey(Press) + "ULL");
        string Tiles = GatePanels + Lap + Press + GatePaint("Tiles") + File.ReadAllText(Roof).Replace("\r\n", "\n");
        string RoofKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Tiles)));
        PublicDefinitions.Add("KOOP_TILE_KEY=0x" + RoofKey.Substring(0, 16) + "ULL");
        string Carved = GatePanels + GatePaint("Timber") + File.ReadAllText(Timber).Replace("\r\n", "\n");
        string TimberKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Carved)));
        PublicDefinitions.Add("KOOP_TIMBER_KEY=0x" + TimberKey.Substring(0, 16) + "ULL");

        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "InputCore", "Json" });
        PrivateDependencyModuleNames.AddRange(new[] { "Slate", "SlateCore", "ApplicationCore", "ProceduralMeshComponent", "RHI", "RenderCore" });
    }
}
